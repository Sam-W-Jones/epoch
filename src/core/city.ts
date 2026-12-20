import type { BuildingId, LegendId, LevelDef } from '../data/buildings';
import type { CardDef, Grade, Outcome } from '../data/cards/types';
import { EPOCHS, LAST_PLAYABLE_EPOCH, epochDef, type EpochDef } from '../data/epochs';
import type { Heritage, HeritageId } from '../data/heritage';
import type { MapDef, PlotDef } from '../data/map';
import { BASE_STORAGE, RESOURCES, emptyBundle, type Bundle, type ResourceId } from '../data/resources';
import { TREES, masteryKey, techCost, type MasteryKey, type TechId, type TreeId } from '../data/techs';
import { DAY_SECONDS, dayAt } from './clock';
import { CHRONICLE_MAX, FIRST_HAND_AT, LOOM_DAYS, OWED_MAX, deal, effectMods, judge, newFortune, outcomeAt, priceOf, realise, strikeRoll, type FortuneState, type Realised } from './fortune';
import { addMods, totalMods, type Totals } from './tech';

/**
 * The city simulation: plots, buildings, people and stores.
 *
 * Pure and deterministic. It knows nothing about rendering or the browser; the
 * game advances it in fixed steps and reads back events to animate. The same
 * actions applied at the same times always give the same city.
 */

/** Seconds of game time in a minute. Production is quoted per minute. */
export const MINUTE = 60;
/** The step the game advances the city by. */
export const STEP = 0.1;

/** Food each person eats per minute. */
export const EAT = 1.2;
/** What the people gather for themselves with no buildings at all. Keeps a city from ever being stuck. */
export const FORAGE: Bundle = { food: 8, timber: 6 };
/** Housing the founders' camp provides. */
export const CAMP_HOUSING = 6;
/** People never abandon the city entirely. */
export const MIN_POPULATION = 4;
/** People arriving per minute: a base trickle plus a share of those already here. */
const GROW_BASE = 2;
const GROW_RATE = 0.15;
/** Share of the population that leaves per minute when there is no food. */
const STARVE_RATE = 0.12;
/** Share of what was spent that demolition gives back. */
export const REFUND = 0.5;
/** Knowledge a minute from talk round the fire, before anything is built or learned… */
export const BASE_KNOWLEDGE = 24;
/** …and from every person in the city. */
export const KNOWLEDGE_PER_HEAD = 0.2;
/** Unspent knowledge a city can keep before it learns to keep more. */
export const BASE_INSIGHT = 40;
/** What the founders arrive knowing: enough for a first discovery at once. */
export const START_INSIGHT = 15;
/** How many discoveries can be lined up behind the one in hand. */
export const QUEUE_MAX = 5;
/** Discounts never take more than half off. */
const MIN_COST = 0.5;
/** However good the market, something is lost in every exchange. */
const MAX_BARTER = 0.95;
/**
 * Floors under what misfortune can do. Cards take away as well as give, and
 * several may run at once; none of it can stop a city working altogether.
 */
const MIN_OUTPUT = 0.25;
const MIN_GROWTH = 0.1;
const MIN_BUILD_SPEED = 0.3;
const MIN_BARTER = 0.2;
const MIN_STORE = 100;
/** Surcharges never add more than half. */
const MAX_COST = 1.5;

export interface Job {
  /** The level being built. */
  level: number;
  /** Seconds of work done, of `total`. */
  done: number;
  total: number;
  /** Order in which jobs were queued. */
  seq: number;
  /** A crew is on site. */
  active: boolean;
}

export interface PlotState {
  building: BuildingId | null;
  /** The level that stands, 0 if nothing is finished yet. */
  level: number;
  job: Job | null;
}

export interface CityState {
  /** Whose city this is. It decides everything the city can build, learn and be dealt. */
  heritage: HeritageId;
  map: string;
  seed: number;
  /** Game seconds since the founding. */
  time: number;
  epoch: number;
  population: number;
  resources: Record<ResourceId, number>;
  plots: Record<string, PlotState>;
  seq: number;
  starving: boolean;
  /** Discoveries made, and the rank reached in each. */
  techs: Partial<Record<TechId, number>>;
  /** Which of the two perks was taken for each mastered tier of a tree. */
  mastery: Partial<Record<MasteryKey, 0 | 1>>;
  /** The discovery being worked on, and the knowledge put into it so far. */
  research: { tech: TechId; done: number } | null;
  /** Discoveries to take up next, in order. */
  queue: TechId[];
  /** Knowledge gathered while nothing was being worked on. */
  insight: number;
  /** The deck: the hand in play, what is still running, what looms, and what has been. */
  fortune: FortuneState;
}

export type CityEvent =
  | { type: 'queued'; plot: string; building: BuildingId; level: number }
  | { type: 'started'; plot: string; building: BuildingId; level: number; from: number; rebuild: boolean }
  | { type: 'built'; plot: string; building: BuildingId; level: number }
  | { type: 'demolished'; plot: string; building: BuildingId }
  | { type: 'epoch'; epoch: number }
  | { type: 'researched'; tech: TechId; rank: number }
  | { type: 'mastery'; tree: TreeId; tier: number; pick: 0 | 1 }
  | { type: 'starving' }
  | { type: 'fed' }
  /** A hand has been dealt and waits for an answer. */
  | { type: 'hand'; extra: boolean }
  /** A card has been played, or has happened by itself. */
  | { type: 'card'; card: string; option: number; grade: Grade; how: 'chosen' | 'struck'; result: Realised }
  /** A card was passed over and will happen by itself at the dawn of `due`. */
  | { type: 'looms'; card: string; due: number }
  /** What a card set going has run its course. */
  | { type: 'ended'; card: string }
  /** The right to raise a legendary building. */
  | { type: 'legend'; building: LegendId };

/** `tech` names the discovery that would lift the refusal, when there is one. */
export type Result = { ok: true } | { ok: false; reason: string; tech?: TechId };
const OK: Result = { ok: true };
const no = (reason: string, tech?: TechId): Result => (tech ? { ok: false, reason, tech } : { ok: false, reason });

export interface Staffing {
  assigned: number;
  needed: number;
}

/** Everything about the city's economy at this instant. Rates are per minute. */
export interface Economy {
  housing: number;
  workforce: number;
  employed: number;
  wanted: number;
  staff: Record<string, Staffing>;
  /** Produced, before anyone eats. */
  gross: Record<ResourceId, number>;
  eaten: number;
  net: Record<ResourceId, number>;
  caps: Record<ResourceId, number>;
  /** Multiplier on how fast people settle. */
  growth: number;
  /** Units received per unit given at the market; 0 with no market. */
  barter: number;
  /** Building crews the city can field at once. */
  crews: number;
  /** How fast crews work: 1.2 is a fifth faster than a new city's. */
  buildSpeed: number;
  /** Knowledge gained a minute. */
  knowledge: number;
  /** Unspent knowledge the city can keep. */
  insightCap: number;
}

/** How many jobs can be worked on at once. */
export function crewsFor(epoch: number): number {
  return 1 + epoch;
}

export function hasAll(have: Record<ResourceId, number>, cost: Bundle): boolean {
  for (const r of RESOURCES) if ((cost[r] ?? 0) > have[r] + 1e-6) return false;
  return true;
}

/** The first resource the city is short of for a cost, or null. */
export function shortfall(have: Record<ResourceId, number>, cost: Bundle): ResourceId | null {
  for (const r of RESOURCES) if ((cost[r] ?? 0) > have[r] + 1e-6) return r;
  return null;
}

export class City {
  readonly heritage: Heritage;
  readonly map: MapDef;
  state: CityState;
  private readonly plotDefs = new Map<string, PlotDef>();
  private events: CityEvent[] = [];
  private cached: Economy | null = null;
  private totals: Totals | null = null;

  constructor(heritage: Heritage, state?: CityState) {
    this.heritage = heritage;
    const map = (this.map = heritage.map);
    for (const p of map.plots) this.plotDefs.set(p.id, p);
    if (state && state.heritage !== heritage.id) throw new Error(`A city of ${state.heritage} cannot be run as one of ${heritage.id}`);
    this.state = state ?? City.found(heritage);
  }

  /** A newly founded city of a heritage, on its home ground. */
  static found(heritage: Heritage, seed = 1): CityState {
    const map = heritage.map;
    const plots: Record<string, PlotState> = {};
    for (const p of map.plots) plots[p.id] = { building: null, level: 0, job: null };
    for (const b of map.start.buildings) plots[b.plot] = { building: b.building, level: b.level, job: null };
    return {
      heritage: heritage.id,
      map: map.id,
      seed,
      time: 0,
      epoch: 1,
      population: map.start.population,
      resources: { ...map.start.resources },
      plots,
      seq: 0,
      starving: false,
      techs: {},
      mastery: {},
      research: null,
      queue: [],
      insight: START_INSIGHT,
      fortune: newFortune(dayAt(0)),
    };
  }

  // ---------------------------------------------------------------- queries

  plotDef(id: string): PlotDef | undefined {
    return this.plotDefs.get(id);
  }

  plot(id: string): PlotState | undefined {
    return this.state.plots[id];
  }

  /** Has the plot opened up yet? */
  unlocked(id: string): boolean {
    const def = this.plotDefs.get(id);
    return !!def && def.epoch <= this.state.epoch;
  }

  /** The level of the highest finished building of a kind, 0 if none. */
  highest(building: BuildingId): number {
    let best = 0;
    for (const p of Object.values(this.state.plots)) if (p.building === building && p.level > best) best = p.level;
    return best;
  }

  /** How many plots hold (or are raising) a building of this kind. */
  count(building: BuildingId): number {
    let n = 0;
    for (const p of Object.values(this.state.plots)) if (p.building === building) n++;
    return n;
  }

  /** How many finished buildings of a kind stand at `level` or above. */
  finished(building: BuildingId, level = 1): number {
    let n = 0;
    for (const p of Object.values(this.state.plots)) if (p.building === building && p.level >= level) n++;
    return n;
  }

  get economy(): Economy {
    if (!this.cached) this.cached = this.computeEconomy();
    return this.cached;
  }

  /**
   * Everything that changes the numbers the city runs on: its discoveries and
   * mastery choices, its legendary buildings, and whatever the cards have set
   * going that has not yet run its course.
   */
  get mods(): Totals {
    if (!this.totals) {
      const totals = totalMods(this.heritage, this.state.techs, this.state.mastery);
      for (const p of Object.values(this.state.plots)) {
        if (p.building && p.level > 0) addMods(totals, this.heritage.level(p.building, p.level)?.mods);
      }
      for (const e of this.state.fortune.effects) addMods(totals, effectMods(this.heritage.cards[e.card], e));
      this.totals = totals;
    }
    return this.totals;
  }

  private computeEconomy(): Economy {
    const s = this.state, mods = this.mods;
    const gross = emptyBundle();
    const caps: Record<ResourceId, number> = { ...BASE_STORAGE };
    for (const r of ['food', 'timber', 'brick'] as const) caps[r] = Math.max(MIN_STORE, caps[r] + mods.storage);
    caps.favour = Math.max(MIN_STORE / 4, caps.favour + mods.favourCap);
    let housing = CAMP_HOUSING, growth = 1 + mods.growth, barter = 0;
    let knowledge = BASE_KNOWLEDGE + KNOWLEDGE_PER_HEAD * s.population + mods.forage.knowledge;
    for (const r of RESOURCES) gross[r] += (FORAGE[r] ?? 0) + mods.forage[r];

    // Who works where: the most vital trades are staffed first.
    const working: { id: string; building: BuildingId; def: LevelDef; order: number; index: number }[] = [];
    this.map.plots.forEach((p, index) => {
      const ps = s.plots[p.id];
      if (!ps || !ps.building || ps.level < 1) return;
      const def = this.heritage.level(ps.building, ps.level);
      if (!def) return;
      if (def.housing) housing += def.housing + mods.perHouse;
      if (def.storage) for (const r of ['food', 'timber', 'brick'] as const) caps[r] += def.storage;
      caps.favour += def.favourCap ?? 0;
      growth += def.growth ?? 0;
      barter = Math.max(barter, def.barter ?? 0);
      working.push({ id: p.id, building: ps.building, def, order: this.heritage.buildings[ps.building].staffOrder, index });
    });
    working.sort((a, b) => a.order - b.order || a.index - b.index);

    const workforce = Math.floor(s.population);
    let free = workforce, wanted = 0;
    const staff: Record<string, Staffing> = {};
    for (const w of working) {
      const needed = w.def.workers ?? 0;
      const assigned = Math.min(needed, free);
      free -= assigned;
      wanted += needed;
      if (needed > 0) staff[w.id] = { assigned, needed };
      const share = needed > 0 ? assigned / needed : 1;
      const more = Math.max(MIN_OUTPUT, 1 + mods.output[w.building]), extra = mods.yields[w.building];
      for (const r of RESOURCES) gross[r] += ((w.def.output?.[r] ?? 0) * more + extra[r]) * share;
      knowledge += extra.knowledge * share;
    }

    const eaten = s.population * EAT * Math.min(1.5, Math.max(0.5, 1 + mods.eat));
    const net = { ...gross };
    net.food -= eaten;
    return {
      housing, workforce, employed: workforce - free, wanted, staff, gross, eaten, net, caps,
      growth: Math.max(MIN_GROWTH, growth),
      barter: barter > 0 ? Math.min(MAX_BARTER, Math.max(MIN_BARTER, barter + mods.barter)) : 0,
      crews: Math.max(1, crewsFor(s.epoch) + mods.crews),
      buildSpeed: Math.max(MIN_BUILD_SPEED, 1 + mods.buildSpeed),
      knowledge: Math.max(0, knowledge) * Math.max(MIN_OUTPUT, 1 + mods.knowledgePct),
      insightCap: Math.max(0, BASE_INSIGHT + mods.insight),
    };
  }

  /** What a level of a building costs this city, after whatever it has learned. */
  cost(building: BuildingId, level: number): Bundle {
    const def = this.heritage.level(building, level);
    if (!def) return {};
    const k = Math.min(MAX_COST, Math.max(MIN_COST, 1 + this.mods.cost + this.mods.costOf[building]));
    const out: Bundle = {};
    for (const r of RESOURCES) {
      const n = def.cost[r] ?? 0;
      if (n > 0) out[r] = Math.max(1, Math.round(n * k));
    }
    return out;
  }

  /** What stands in the way of founding a building on a plot, or OK. */
  canBuild(plotId: string, building: BuildingId): Result {
    const def = this.plotDefs.get(plotId), ps = this.state.plots[plotId];
    if (!def || !ps) return no('There is no such plot.');
    if (!this.unlocked(plotId)) return no(`This ground opens in the ${epochDef(def.epoch).name} epoch.`);
    if (ps.building) return no('Something already stands here.');
    const b = this.heritage.buildings[building];
    if (!b) return no('These people build no such thing.');
    if (b.kind !== def.kind) return no(`A ${b.name.toLowerCase()} cannot be built on this ground.`);
    if (b.unique && this.count(building) > 0) return no(b.legend ? `${b.name} already stands.` : `The city already has a ${b.name.toLowerCase()}.`);
    if (b.legend && !this.state.fortune.legends.includes(building as LegendId)) return no('Only fortune can offer this.');
    return this.canRaise(building, 1);
  }

  /** What stands in the way of raising a plot's building one level, or OK. */
  canUpgrade(plotId: string): Result {
    const ps = this.state.plots[plotId];
    if (!ps || !ps.building) return no('Nothing stands here.');
    if (ps.job) return no('Builders are already at work here.');
    if (ps.level >= this.heritage.maxLevel(ps.building)) return no('This is as far as it goes for now.');
    return this.canRaise(ps.building, ps.level + 1);
  }

  private canRaise(building: BuildingId, level: number): Result {
    const def = this.heritage.level(building, level);
    if (!def) return no('This is as far as it goes for now.');
    if (def.epoch > this.state.epoch) return no(`Needs the ${epochDef(def.epoch).name} epoch.`);
    const gate = this.heritage.gateOf(building, level);
    if (gate && !this.knows(gate)) return no(`Needs the discovery of ${this.heritage.techs[gate].name}.`, gate);
    return this.canPay(this.cost(building, level));
  }

  /** Can the city find these goods, and could it ever hold that many? */
  private canPay(cost: Bundle): Result {
    const caps = this.economy.caps;
    for (const r of RESOURCES) {
      if ((cost[r] ?? 0) > caps[r]) return no(`Needs room to store ${cost[r]} ${this.heritage.resources[r].name.toLowerCase()}. Build or enlarge a ${r === 'favour' ? 'shrine' : 'storehouse'}.`);
    }
    const short = shortfall(this.state.resources, cost);
    if (short) return no(`Not enough ${this.heritage.resources[short].name.toLowerCase()}.`);
    return OK;
  }

  canDemolish(plotId: string): Result {
    const ps = this.state.plots[plotId];
    if (!ps || !ps.building) return no('Nothing stands here.');
    if (ps.job) return no('Builders are at work here.');
    if (this.heritage.buildings[ps.building].unique && ps.building !== 'market') return no('This cannot be pulled down.');
    return OK;
  }

  /** The epoch after this one, if it exists. */
  get nextEpoch(): EpochDef | null {
    return EPOCHS[this.state.epoch] ?? null;
  }

  /** Each requirement for the next epoch and whether it is met. */
  epochChecks(): { label: string; met: boolean }[] {
    const next = this.nextEpoch;
    if (!next || !next.gate) return [];
    const g = next.gate;
    const out: { label: string; met: boolean }[] = [];
    out.push({ label: `${g.population} people`, met: Math.floor(this.state.population) >= g.population });
    if (g.keystone) {
      const b = this.heritage.buildings[g.keystone.building as BuildingId];
      const lvl = b.levels[g.keystone.level - 1];
      out.push({ label: `${b.name}: ${lvl ? lvl.name.toLowerCase() : `level ${g.keystone.level}`}`, met: this.highest(b.id) >= g.keystone.level });
    }
    if (g.techs) {
      const found = this.discoveries();
      out.push({ label: `${g.techs.count} discoveries (${found.count} so far)`, met: found.count >= g.techs.count });
      out.push({ label: `Discoveries in ${g.techs.trees} different fields (${found.trees} so far)`, met: found.trees >= g.techs.trees });
    }
    for (const r of RESOURCES) {
      const need = g.cost[r] ?? 0;
      if (need > 0) out.push({ label: `${need} ${this.heritage.resources[r].name.toLowerCase()}`, met: this.state.resources[r] >= need });
    }
    return out;
  }

  canAdvance(): Result {
    const next = this.nextEpoch;
    if (!next) return no('The city stands at the end of history.');
    if (next.id > LAST_PLAYABLE_EPOCH || !next.playable || !next.gate) return no(`The ${next.name} epoch is not built yet.`);
    const unmet = this.epochChecks().find((c) => !c.met);
    if (unmet) return no(`Still needed: ${unmet.label}.`);
    return OK;
  }

  canBarter(give: ResourceId, get: ResourceId, amount: number): Result {
    const rate = this.economy.barter;
    if (rate <= 0) return no('The city has no market.');
    if (give === get) return no('Choose two different goods.');
    if (give === 'favour' || get === 'favour') return no('The favour of the gods is not for sale.');
    if (!(amount > 0)) return no('Nothing to trade.');
    if (this.state.resources[give] < amount) return no(`Not enough ${this.heritage.resources[give].name.toLowerCase()}.`);
    if (this.economy.caps[get] - this.state.resources[get] < 1) return no(`No room to store more ${this.heritage.resources[get].name.toLowerCase()}.`);
    return OK;
  }

  // ---------------------------------------------------------------- actions

  build(plotId: string, building: BuildingId): Result {
    const check = this.canBuild(plotId, building);
    if (!check.ok) return check;
    this.queue(plotId, building, 1);
    return OK;
  }

  upgrade(plotId: string): Result {
    const check = this.canUpgrade(plotId);
    if (!check.ok) return check;
    const ps = this.state.plots[plotId] as PlotState;
    this.queue(plotId, ps.building as BuildingId, ps.level + 1);
    return OK;
  }

  private queue(plotId: string, building: BuildingId, level: number): void {
    const def = this.heritage.level(building, level) as LevelDef;
    this.pay(this.cost(building, level));
    const ps = this.state.plots[plotId] as PlotState;
    ps.building = building;
    ps.job = { level, done: 0, total: def.seconds, seq: this.state.seq++, active: false };
    this.cached = null;
    this.events.push({ type: 'queued', plot: plotId, building, level });
    this.assignCrews();
  }

  demolish(plotId: string): Result {
    const check = this.canDemolish(plotId);
    if (!check.ok) return check;
    const ps = this.state.plots[plotId] as PlotState;
    const building = ps.building as BuildingId;
    const caps = this.economy.caps;
    for (let l = 1; l <= ps.level; l++) {
      const cost = this.cost(building, l);
      for (const r of RESOURCES) {
        if (r === 'favour') continue;
        this.state.resources[r] = Math.min(caps[r], this.state.resources[r] + Math.floor((cost[r] ?? 0) * REFUND));
      }
    }
    ps.building = null;
    ps.level = 0;
    ps.job = null;
    this.changed();
    this.clampToCaps();
    this.events.push({ type: 'demolished', plot: plotId, building });
    return OK;
  }

  advanceEpoch(): Result {
    const check = this.canAdvance();
    if (!check.ok) return check;
    const next = this.nextEpoch as EpochDef;
    this.pay(next.gate?.cost ?? {});
    this.state.epoch = next.id;
    this.cached = null;
    this.events.push({ type: 'epoch', epoch: next.id });
    this.assignCrews();
    this.earnDraw();
    return OK;
  }

  // --------------------------------------------------------------- research

  /** The rank reached in a discovery, 0 if it has not been made. */
  techRank(id: TechId): number {
    return this.state.techs[id] ?? 0;
  }

  knows(id: TechId): boolean {
    return this.techRank(id) > 0;
  }

  /** Is a discovery in hand or lined up? */
  planned(id: TechId): boolean {
    return this.state.research?.tech === id || this.state.queue.includes(id);
  }

  /** How many discoveries the city has made, and across how many fields. */
  discoveries(): { count: number; trees: number } {
    const trees = new Set<TreeId>();
    let count = 0;
    for (const t of this.heritage.techList) {
      if (!this.knows(t.id)) continue;
      count++;
      trees.add(t.tree);
    }
    return { count, trees: trees.size };
  }

  /** What stands in the way of taking up a discovery (or lining it up), or OK. */
  canResearch(id: TechId): Result {
    const def = this.heritage.techs[id], s = this.state;
    // A discovery of some other people, or of none: this city has never heard of it.
    if (!def) return no('Not something these people could discover.');
    if (def.tier > s.epoch) return no(`Belongs to the ${epochDef(def.tier).name} epoch.`);
    const rank = this.techRank(id);
    if (rank >= def.ranks) return no('Already known.');
    if (this.planned(id)) return no('Already being worked on.');
    for (const need of def.needs) {
      if (!this.knows(need) && !this.planned(need)) return no(`Needs ${this.heritage.techs[need].name} first.`, need);
    }
    if (s.research || s.queue.length > 0) {
      return s.queue.length >= QUEUE_MAX ? no(`Only ${QUEUE_MAX} discoveries can be lined up at once.`) : OK;
    }
    return this.canPay(techCost(def, rank + 1).cost);
  }

  /** Take up a discovery now, or line it up behind the one in hand. */
  research(id: TechId): Result {
    const check = this.canResearch(id);
    if (!check.ok) return check;
    if (this.state.research || this.state.queue.length > 0) this.state.queue.push(id);
    else this.beginResearch(id);
    return OK;
  }

  /** Drop a discovery that is in hand or lined up, and anything that was waiting on it. */
  cancelResearch(id: TechId): Result {
    const s = this.state;
    if (s.research?.tech === id) {
      const { cost } = techCost(this.heritage.techs[id], this.techRank(id) + 1);
      const caps = this.economy.caps;
      for (const r of RESOURCES) s.resources[r] = Math.min(caps[r], s.resources[r] + (cost[r] ?? 0));
      s.insight = Math.min(this.economy.insightCap, s.insight + s.research.done);
      s.research = null;
    } else if (s.queue.includes(id)) {
      s.queue = s.queue.filter((q) => q !== id);
    } else {
      return no('That is not being worked on.');
    }
    // Whatever was waiting on it has nothing to wait for now.
    for (let again = true; again; ) {
      again = false;
      for (const q of s.queue) {
        if (this.heritage.techs[q].needs.every((n) => this.knows(n) || this.planned(n))) continue;
        s.queue = s.queue.filter((x) => x !== q);
        again = true;
        break;
      }
    }
    this.startQueued();
    return OK;
  }

  /** The good the next discovery in line is waiting for, if it is waiting. */
  get researchWaiting(): ResourceId | null {
    const s = this.state, head = s.queue[0];
    if (s.research || !head) return null;
    return shortfall(s.resources, techCost(this.heritage.techs[head], this.techRank(head) + 1).cost);
  }

  /** Has the city learned everything in a tree's tier? */
  mastered(tree: TreeId, tier: number): boolean {
    const all = this.heritage.techsIn(tree, tier);
    return all.length > 0 && all.every((t) => this.knows(t.id));
  }

  /** The perk taken for a tree's tier, if one has been. */
  masteryPick(tree: TreeId, tier: number): 0 | 1 | undefined {
    return this.state.mastery[masteryKey(tree, tier)];
  }

  /** Tiers that have been learned through but whose perk has not been chosen. */
  masteryOpen(): { tree: TreeId; tier: number }[] {
    const out: { tree: TreeId; tier: number }[] = [];
    for (let tier = 1; tier <= this.state.epoch; tier++) {
      for (const tree of TREES) if (this.mastered(tree, tier) && this.masteryPick(tree, tier) === undefined) out.push({ tree, tier });
    }
    return out;
  }

  chooseMastery(tree: TreeId, tier: number, pick: 0 | 1): Result {
    const key = masteryKey(tree, tier);
    if (!(key in this.heritage.mastery)) return no('There is nothing to master there.');
    if (!this.mastered(tree, tier)) return no('Learn every discovery of the tier first.');
    if (this.state.mastery[key] !== undefined) return no('That choice has been made.');
    this.state.mastery[key] = pick;
    this.changed();
    this.events.push({ type: 'mastery', tree, tier, pick });
    this.earnDraw();
    return OK;
  }

  private beginResearch(id: TechId): void {
    const s = this.state;
    const { knowledge, cost } = techCost(this.heritage.techs[id], this.techRank(id) + 1);
    this.pay(cost);
    const head = Math.min(knowledge, s.insight);
    s.insight -= head;
    s.research = { tech: id, done: head };
  }

  /** Take up the next discovery in line, if the city can pay for it. */
  private startQueued(): void {
    const s = this.state;
    while (!s.research && s.queue.length > 0) {
      const id = s.queue[0] as TechId, def = this.heritage.techs[id];
      const stale = this.techRank(id) >= def.ranks || def.tier > s.epoch || def.needs.some((n) => !this.knows(n));
      if (stale) {
        s.queue.shift();
        continue;
      }
      if (!hasAll(s.resources, techCost(def, this.techRank(id) + 1).cost)) return;
      s.queue.shift();
      this.beginResearch(id);
    }
  }

  /** Put a stretch of thinking into the discovery in hand, or keep it for later. */
  private learn(amount: number): void {
    const s = this.state;
    if (!s.research) this.startQueued();
    const r = s.research;
    if (!r) {
      s.insight = Math.min(this.economy.insightCap, s.insight + amount);
      return;
    }
    r.done += amount;
    const rank = this.techRank(r.tech) + 1;
    const need = techCost(this.heritage.techs[r.tech], rank).knowledge;
    if (r.done < need - 1e-9) return;
    const over = Math.max(0, r.done - need);
    s.techs[r.tech] = rank;
    s.research = null;
    this.changed();
    this.events.push({ type: 'researched', tech: r.tech, rank });
    s.insight = Math.min(this.economy.insightCap, s.insight + over);
    this.assignCrews();
    this.startQueued();
  }

  /** What the city knows has changed: everything worked out from it is stale. */
  private changed(): void {
    this.totals = null;
    this.cached = null;
  }

  /** Give `amount` of one good at the market and receive the going rate of another. */
  barter(give: ResourceId, get: ResourceId, amount: number): Result {
    const check = this.canBarter(give, get, amount);
    if (!check.ok) return check;
    const eco = this.economy;
    const room = eco.caps[get] - this.state.resources[get];
    // Never take more than can be turned into goods there is room for.
    const given = Math.min(amount, room / eco.barter);
    this.state.resources[give] -= given;
    this.state.resources[get] += given * eco.barter;
    return OK;
  }

  private pay(cost: Bundle): void {
    for (const r of RESOURCES) this.state.resources[r] = Math.max(0, this.state.resources[r] - (cost[r] ?? 0));
  }

  private clampToCaps(): void {
    const caps = this.economy.caps;
    for (const r of RESOURCES) this.state.resources[r] = Math.min(caps[r], Math.max(0, this.state.resources[r]));
  }

  // ------------------------------------------------------------------- time

  /** Advance the city by dt seconds of game time. Call with small, fixed steps. */
  step(dt: number): void {
    const s = this.state;
    const eco = this.economy;
    const minutes = dt / MINUTE;
    s.time += dt;

    // Stores fill and people eat.
    for (const r of RESOURCES) s.resources[r] = Math.max(0, Math.min(eco.caps[r], s.resources[r] + eco.gross[r] * minutes));
    const hunger = eco.eaten * minutes;
    const fed = s.resources.food >= hunger;
    s.resources.food = Math.max(0, s.resources.food - hunger);

    const before = Math.floor(s.population);
    if (!fed && eco.net.food < 0) {
      // No food and none coming: people drift away until the city can feed itself.
      if (!s.starving) {
        s.starving = true;
        this.events.push({ type: 'starving' });
      }
      s.population = Math.max(MIN_POPULATION, s.population - (1 + STARVE_RATE * s.population) * minutes);
    } else {
      if (s.starving && s.resources.food > 0) {
        s.starving = false;
        this.events.push({ type: 'fed' });
      }
      if (s.population < eco.housing && !s.starving) {
        s.population = Math.min(eco.housing, s.population + (GROW_BASE + GROW_RATE * s.population) * eco.growth * minutes);
      } else if (s.population > eco.housing) {
        // More people than roofs: the surplus moves on.
        s.population = Math.max(eco.housing, s.population - (1 + 0.1 * s.population) * minutes);
      }
    }
    if (Math.floor(s.population) !== before) this.cached = null;

    this.learn(eco.knowledge * minutes);

    // Building crews work the oldest jobs first.
    const work = dt * eco.buildSpeed;
    let finished = false, great = false;
    for (const p of this.map.plots) {
      const ps = s.plots[p.id];
      const job = ps?.job;
      if (!ps || !job || !job.active) continue;
      job.done += work;
      if (job.done >= job.total) {
        ps.level = job.level;
        ps.job = null;
        finished = true;
        great ||= this.heritage.buildings[ps.building as BuildingId].kind === 'monument' || !!this.heritage.buildings[ps.building as BuildingId].legend;
        this.events.push({ type: 'built', plot: p.id, building: ps.building as BuildingId, level: ps.level });
      }
    }
    if (finished) {
      this.changed();
      this.assignCrews();
      if (great) this.earnDraw();
    }

    this.turnFortune();
  }

  // ---------------------------------------------------------------- fortune

  /** The hand waiting for an answer, as cards. */
  get hand(): { card: CardDef; roll: number }[] {
    const out: { card: CardDef; roll: number }[] = [];
    for (const c of this.state.fortune.hand?.cards ?? []) {
      const card = this.heritage.cards[c.id];
      if (card) out.push({ card, roll: c.roll });
    }
    return out;
  }

  /** What stands in the way of answering the hand with a card's option, or OK. */
  canPlay(index: number, option: number): Result {
    const held = this.hand[index];
    if (!held) return no('That card is not in the hand.');
    const opt = held.card.options[option];
    if (!opt) return no('That is not one of the ways to answer it.');
    const short = shortfall(this.state.resources, priceOf(this, opt));
    if (short) return no(`Not enough ${this.heritage.resources[short].name.toLowerCase()}.`);
    return OK;
  }

  /** Answer the hand: play one card, one way. The rest go back, and any that loom are on their way. */
  playCard(index: number, option: number): Result {
    const check = this.canPlay(index, option);
    if (!check.ok) return check;
    const hand = this.hand;
    const { card, roll } = hand[index] as { card: CardDef; roll: number };
    const opt = card.options[option] as CardDef['options'][number];
    this.pay(priceOf(this, opt));
    const grade = judge(this, card, opt)?.grade ?? 0;
    this.state.fortune.hand = null;
    hand.forEach((h, i) => i !== index && this.passOver(h.card));
    this.apply(card, option, grade, outcomeAt(opt, grade), roll, 'chosen');
    this.dealOwed();
    return OK;
  }

  /** Answer the hand by playing nothing. */
  passHand(): Result {
    const hand = this.hand;
    if (!this.state.fortune.hand) return no('There is no hand to pass.');
    this.state.fortune.hand = null;
    for (const h of hand) this.passOver(h.card);
    this.dealOwed();
    return OK;
  }

  /** A card left on the table. Most go back into the deck; one that looms is now on its way. */
  private passOver(card: CardDef): void {
    if (!card.looms) return;
    const f = this.state.fortune;
    if (f.looming.some((l) => l.card === card.id)) return;
    const due = f.day + LOOM_DAYS;
    f.looming.push({ card: card.id, due });
    this.events.push({ type: 'looms', card: card.id, due });
  }

  /** Make an outcome happen. */
  private apply(card: CardDef, option: number, grade: Grade, outcome: Outcome, roll: number, how: 'chosen' | 'struck'): void {
    const s = this.state, f = s.fortune;
    const result = realise(this, outcome, roll, how === 'chosen' && card.looms ? card.braved : undefined);
    if (outcome.mods || outcome.sky) {
      f.effects = f.effects.filter((e) => e.card !== card.id);
      if ((outcome.days ?? 0) > 0) f.effects.push({ card: card.id, option, grade, until: s.time + (outcome.days as number) * DAY_SECONDS });
    }
    for (const flag of outcome.clears ?? []) delete f.flags[flag];
    for (const flag of outcome.sets ?? []) f.flags[flag] = f.day;
    if (outcome.legend && !f.legends.includes(outcome.legend as LegendId)) {
      f.legends.push(outcome.legend as LegendId);
      this.events.push({ type: 'legend', building: outcome.legend as LegendId });
    }
    f.played[card.id] = f.day;
    f.chronicle.push({ day: f.day, card: card.id, option, grade, how });
    if (f.chronicle.length > CHRONICLE_MAX) f.chronicle.splice(0, f.chronicle.length - CHRONICLE_MAX);
    // The stores are measured as they will be once whatever was set going is counted.
    this.changed();
    const caps = this.economy.caps;
    for (const r of RESOURCES) s.resources[r] = Math.max(0, Math.min(caps[r], s.resources[r] + result.gain[r]) - result.lose[r]);
    if (result.people !== 0) s.population = Math.max(MIN_POPULATION, s.population + result.people);
    this.changed();
    this.clampToCaps();
    this.events.push({ type: 'card', card: card.id, option, grade, how, result });
    if (result.knowledge > 0) this.learn(result.knowledge);
    this.assignCrews();
  }

  /** Finishing something great earns a hand over and above the one at dawn. */
  private earnDraw(): void {
    const f = this.state.fortune;
    f.owed = Math.min(OWED_MAX, f.owed + 1);
    this.dealOwed();
  }

  private dealOwed(): void {
    const f = this.state.fortune;
    if (f.hand || f.owed <= 0) return;
    f.owed--;
    this.dealHand(true);
  }

  private dealHand(extra: boolean): void {
    const f = this.state.fortune;
    const hand = deal(this, f.day, extra);
    f.draws++;
    if (!hand) return;
    f.hand = hand;
    for (const c of hand.cards) f.dealt[c.id] = f.day;
    this.events.push({ type: 'hand', extra });
  }

  /** The deck's share of a step: what has run its course ends, and each dawn brings what was due and a new hand. */
  private turnFortune(): void {
    const s = this.state, f = s.fortune;
    if (f.effects.length > 0 && f.effects.some((e) => e.until <= s.time)) {
      for (const e of f.effects) if (e.until <= s.time) this.events.push({ type: 'ended', card: e.card });
      f.effects = f.effects.filter((e) => e.until > s.time);
      this.changed();
      this.clampToCaps();
    }
    const day = dayAt(s.time);
    // A new city does not wait for its first dawn to learn what fortune is.
    if (f.draws === 0 && f.day === dayAt(0) && day === f.day && s.time >= FIRST_HAND_AT) this.dealHand(false);
    if (day <= f.day) return;
    // A hand nobody answered has been passed, on the day it was dealt.
    if (f.hand) {
      const left = this.hand;
      f.hand = null;
      for (const h of left) this.passOver(h.card);
    }
    f.day = day;
    const due = f.looming.filter((l) => l.due <= day);
    f.looming = f.looming.filter((l) => l.due > day);
    due.forEach((l, i) => {
      const card = this.heritage.cards[l.card];
      const opt = card?.options[0];
      if (!card || !opt) return;
      const grade = judge(this, card, opt)?.grade ?? 0;
      this.apply(card, 0, grade, outcomeAt(opt, grade), strikeRoll(s.seed, day, i), 'struck');
    });
    this.dealHand(false);
  }

  /** Put free crews on the longest-waiting jobs. */
  private assignCrews(): void {
    const jobs: { id: string; ps: PlotState; job: Job }[] = [];
    for (const p of this.map.plots) {
      const ps = this.state.plots[p.id];
      if (ps?.job) jobs.push({ id: p.id, ps, job: ps.job });
    }
    jobs.sort((a, b) => a.job.seq - b.job.seq);
    let free = Math.max(1, crewsFor(this.state.epoch) + this.mods.crews) - jobs.filter((j) => j.job.active).length;
    for (const j of jobs) {
      if (free <= 0) break;
      if (j.job.active) continue;
      j.job.active = true;
      free--;
      const building = j.ps.building as BuildingId;
      this.events.push({ type: 'started', plot: j.id, building, level: j.job.level, from: j.ps.level, rebuild: !!this.heritage.level(building, j.job.level)?.rebuild && j.ps.level > 0 });
    }
  }

  /** Events since the last call, oldest first. */
  drain(): CityEvent[] {
    const out = this.events;
    this.events = [];
    return out;
  }

  /** Replace the whole state (loading a save). */
  load(state: CityState): void {
    this.state = state;
    this.changed();
    this.events = [];
  }
}
