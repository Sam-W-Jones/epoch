import type { BuildingDef, BuildingId, LegendId, LevelDef } from '../data/buildings';
import type { AspectId, CardDef, Grade, Outcome } from '../data/cards/types';
import { EPOCHS, LAST_PLAYABLE_EPOCH, epochDef, type EpochDef } from '../data/epochs';
import { pairingOf, underOf, type PairingId, type Under } from '../data/ground';
import type { Heritage, HeritageId } from '../data/heritage';
import type { MapDef, PlotDef } from '../data/map';
import { QUARTER_IDS, QUARTER_LEVEL, QUARTERS, type QuarterId } from '../data/quarters';
import { BASE_STORAGE, RESOURCES, emptyBundle, type Bundle, type ResourceId } from '../data/resources';
import type { BandDef, Hold, RivalDef, Tier } from '../data/rivals';
import { TREES, masteryKey, techCost, type MasteryKey, type TechId, type TreeId } from '../data/techs';
import { STANCES, WINGS, rankOf, type FoeDef, type Sector, type Stance, type UnitId, type Wing } from '../data/units';
import { YIELD, type Has, type WayDef, type WayId } from '../data/ways';
import { MEND_SHARE, MIN_CIVILIANS, battleSeed, canStand, companyName, fieldArmy, firstPost, isReady, newArmy, nextNo, roomIn, soldiersOf, type ArmyState, type BattleRecord, type Company } from './army';
import { simulate } from './battle/sim';
import type { BattleLog, BattleSetup, SquadSetup } from './battle/types';
import { ANNALS_MAX, FIRST_DAMAGE_ROUND, TRIALS, WEIGHT_SPOILS, damageRoll, forecastOf, has, isOpen, lacksOf, lossesOf, overwhelming, planContest, settlersOf, spoilsBy, weighty, type Annal, type Beat, type ContestRecord, type Forecast, type Plan } from './contest';
import { CHRONICLE_MAX, LOOM_DAYS, OWED_MAX, aspects, deal, effectMods, judge, newFortune, outcomeAt, priceOf, realise, strikeRoll, type FortuneState, type Realised } from './fortune';
import {
  FEAR_NEEDS, FEAR_SHAKEN, FEAR_SLIP, GROW_DAYS, MAX_GROWN, ORBIT, driftOf, figuresOf, hostOf, lentBy, lost as lostTo, newRegion, nudge, regardOf, swayOf, themOf, tierOf,
  tributeOf, won as wonOver, worthOf, type RegionState, type RivalState, type Shift,
} from './region';
import { RECENT_MATTERS, ROUND_MINUTES, arrivalOf, crewDays, isKnown, openMeetings, pickMeeting, type Choice, type DawnReport, type RoundState } from './round';
import { addMods, totalMods, type Totals } from './tech';

/**
 * The city simulation: plots, buildings, people and stores.
 *
 * Pure and deterministic. It knows nothing about rendering or the browser. It
 * is played in rounds (`core/round.ts`): at each dawn the round's yield comes
 * in and fortune deals; in the day the player builds, learns and musters;
 * then the city contends with one neighbour (`core/contest.ts`), and in the
 * reckoning waits for the next dawn. Nothing takes time. The game reads back
 * events to animate. The same actions in the same order always give the same
 * city.
 */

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
/** Knowledge a city can keep before it learns to keep more: the dearest discovery at its last rank. */
export const BASE_INSIGHT = 160;
/** What the founders arrive knowing: about what one dawn would have brought. */
export const START_INSIGHT = 45;
/** How many discoveries the city can want at once. */
export const QUEUE_MAX = 5;
/** Discounts never take more than half off. */
const MIN_COST = 0.5;
/** However good the market, something is lost in every exchange. */
export const MAX_BARTER = 0.95;
/** What each further market with its hands adds to the rate. */
const MARKET_STEP = 0.03;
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

export interface PlotState {
  building: BuildingId | null;
  /** The level that stands, 0 if nothing does. */
  level: number;
  /**
   * Damaged by a rout: it yields nothing and employs nobody, but still houses,
   * stores and counts toward aspects. A crew mends it at the next dawn.
   */
  damaged?: true;
}

export interface CityState {
  /** Whose city this is. It decides everything the city can build, learn and be dealt. */
  heritage: HeritageId;
  map: string;
  seed: number;
  epoch: number;
  population: number;
  resources: Record<ResourceId, number>;
  plots: Record<string, PlotState>;
  starving: boolean;
  /** Discoveries made, and the rank reached in each. */
  techs: Partial<Record<TechId, number>>;
  /** Which of the two perks was taken for each mastered tier of a tree. */
  mastery: Partial<Record<MasteryKey, 0 | 1>>;
  /** Discoveries the city wants, in order: bought at each dawn while it can pay. */
  queue: TechId[];
  /** The city's store of knowledge. */
  insight: number;
  /** The deck: the hand in play, what is still running, what looms, and what has been. */
  fortune: FortuneState;
  /** The companies under arms, and what they have done. */
  army: ArmyState;
  /** The neighbours, and where each rival city stands toward this one. */
  region: RegionState;
  /** Where the city is in its day. */
  round: RoundState;
  /** Every contest, newest last, at most ANNALS_MAX. */
  annals: Annal[];
}

/** A neighbour as the city sees it now. */
export interface NeighbourView {
  id: string;
  /** The host it sends. */
  foe: FoeDef;
  kind: 'city' | 'band';
  /** The city's name, or the foe's. */
  name: string;
  /** How it is named inside a sentence. */
  them: string;
  rival: RivalDef | null;
  band: BandDef | null;
  /** Cities only. */
  state: RivalState | null;
  tier: Tier | null;
  /** It has shown itself, and can come to the city. */
  known: boolean;
  /** The round it shows itself; 0 for a foe of an earlier epoch; null if its epoch has not come. */
  arrives: number | null;
  grown: number;
  weight: number;
  strengths: Record<AspectId, number>;
  ear: { awe: number; terms: number };
  tally: { met: number; won: number; lost: number };
  /** Cities: how far its standing will move at the next dawn by what the city is. 0 for bands. */
  drift: number;
  /** Cities: how great this city looks to it. 0 for bands. */
  regard: number;
  /** Cities: what it sends each dawn while in the city's orbit. */
  tribute: Bundle | null;
  /** Cities: the city's host is strong enough to keep it afraid. It matters only to a city held by fear. */
  cowed: boolean;
}

export type CityEvent =
  /** A new round has begun. Everything its dawn brings comes after this. */
  | { type: 'dawn'; round: number }
  /** A building or a new level of one stands. `from` is the level that stood before. */
  | { type: 'built'; plot: string; building: BuildingId; level: number; from: number; rebuild: boolean }
  | { type: 'demolished'; plot: string; building: BuildingId }
  /** A rout has left a building damaged. */
  | { type: 'damaged'; plot: string; building: BuildingId }
  /** A quarter has come to a new rank, or lost one: `from` is the rank it held before, 0 for none. */
  | { type: 'quarter'; quarter: QuarterId; rank: number; from: number }
  /** A crew mended a damaged building at dawn. */
  | { type: 'mended'; plot: string; building: BuildingId }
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
  | { type: 'legend'; building: LegendId }
  | { type: 'mustered'; company: number; unit: UnitId }
  | { type: 'disbanded'; unit: UnitId }
  /** Soldiers have gone home because the city could not keep them. */
  | { type: 'deserted'; men: number }
  /** The city has met its neighbour. The record is in `state.round.contest`. */
  | { type: 'contest'; foe: string; matter: string; choice: Choice; result: ContestRecord['result'] }
  /** A rival city has come into the city's orbit, or has left it. */
  | { type: 'orbit'; rival: string; hold: Hold }
  | { type: 'broke'; rival: string }
  /** What the cities in the city's orbit sent at dawn. */
  | { type: 'tribute'; from: string[]; goods: Bundle }
  /** A rival left alone has grown stronger. */
  | { type: 'grew'; rival: string; grown: number }
  /** Every rival city is in the city's orbit. */
  | { type: 'hegemony' };

/** `tech` names the discovery that would lift the refusal, when there is one. */
export type Result = { ok: true } | { ok: false; reason: string; tech?: TechId };
const OK: Result = { ok: true };
const no = (reason: string, tech?: TechId): Result => (tech ? { ok: false, reason, tech } : { ok: false, reason });
const DAY_DONE = 'The day is done.';

export interface Staffing {
  assigned: number;
  needed: number;
}

/** What could be asked for on a plot, as the panel lists it. */
export interface GroundOption {
  building: BuildingId;
  /** At home here, allowed here, or not allowed here. */
  group: 'home' | 'away' | 'closed';
  /** The share of its home yield it gives here: 1 at home, 0 when closed. */
  share: number;
  /** The named pairing it makes here, or null. */
  pairing: PairingId | null;
  /** What it stands on here, or null. */
  under: Under | null;
  /** Why it may not stand here, as Heritage.refusal says it; '' when it may. */
  reason: string;
  /** canBuild(plotId, building), whatever it answers. On open, empty ground a closed row's answer is the ground's refusal; on locked or occupied ground canBuild says that first. */
  can: Result;
}

/** A quarter as the city holds it now. */
export interface QuarterHeld {
  id: QuarterId;
  /** Buildings of the lineage at QUARTER_LEVEL or above. */
  count: number;
  /** 0 when the count is below the first rank. */
  rank: number;
  /** The count at which the next rank comes, or null at the last. */
  next: number | null;
}

/**
 * Everything about the city's economy now. Rates are per minute; anything
 * shown to the player is multiplied by ROUND_MINUTES and called "a round".
 */
export interface Economy {
  housing: number;
  /** People free to work: everyone who is not under arms. */
  workforce: number;
  soldiers: number;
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
  /** Building crews the city can field. */
  crews: number;
  /** How much a crew does in a day: 1.2 is a fifth more than a new city's. */
  buildSpeed: number;
  /** Crew-days left today: each build, upgrade or mending takes one. */
  crewsLeft: number;
  /** Knowledge gained a minute. */
  knowledge: number;
  /** Knowledge the city can keep. */
  insightCap: number;
}

/** How many crews a city of an epoch fields. */
export function crewsFor(epoch: number): number {
  return 2 + epoch;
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

/** What a city in the player's orbit sends at a dawn: the old tribute, scaled to a round. */
function tributeToday(foe: FoeDef, hold: Hold): Bundle {
  const out: Bundle = {};
  for (const [r, n] of Object.entries(tributeOf(foe, hold)) as [ResourceId, number][]) {
    const k = Math.round((n * ROUND_MINUTES) / 5);
    if (k > 0) out[r] = k;
  }
  return out;
}

export class City {
  readonly heritage: Heritage;
  readonly map: MapDef;
  state: CityState;
  private readonly plotDefs = new Map<string, PlotDef>();
  private events: CityEvent[] = [];
  private cached: Economy | null = null;
  private totals: Totals | null = null;
  /** Contests as they would be fought, and their forecasts, by way, day and trials. Thrown away on every change. */
  private readonly plans = new Map<string, Plan>();
  private readonly forecasts = new Map<string, Forecast>();

  constructor(heritage: Heritage, state?: CityState) {
    this.heritage = heritage;
    const map = (this.map = heritage.map);
    for (const p of map.plots) this.plotDefs.set(p.id, p);
    if (state && state.heritage !== heritage.id) throw new Error(`A city of ${state.heritage} cannot be run as one of ${heritage.id}`);
    this.state = state ?? City.found(heritage);
  }

  /**
   * A newly founded city of a heritage, on its home ground: round 1, in the
   * day, with a hand already dealt and its first neighbour at the door.
   */
  static found(heritage: Heritage, seed = 1): CityState {
    const map = heritage.map;
    const plots: Record<string, PlotState> = {};
    for (const p of map.plots) plots[p.id] = { building: null, level: 0 };
    for (const b of map.start.buildings) plots[b.plot] = { building: b.building, level: b.level };
    const blank = { foe: '', matter: '' };
    const state: CityState = {
      heritage: heritage.id,
      map: map.id,
      seed,
      epoch: 1,
      population: map.start.population,
      resources: { ...map.start.resources },
      plots,
      starving: false,
      techs: {},
      mastery: {},
      queue: [],
      insight: START_INSIGHT,
      fortune: newFortune(1),
      army: newArmy(),
      region: newRegion(heritage, 1),
      round: { no: 1, phase: 'day', built: 0, carry: 0, epochAt: 1, meets: blank, next: blank, recent: [], dawn: null, contest: null },
      annals: [],
    };
    const city = new City(heritage, state);
    city.arrive(new Set());
    // A new city does not wait to learn what fortune is.
    city.dealHand(false);
    openMeetings(heritage, state);
    return state;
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

  /** The level of the highest building of a kind, 0 if none. */
  highest(building: BuildingId): number {
    let best = 0;
    for (const p of Object.values(this.state.plots)) if (p.building === building && p.level > best) best = p.level;
    return best;
  }

  /** How many plots hold a building of this kind. */
  count(building: BuildingId): number {
    let n = 0;
    for (const p of Object.values(this.state.plots)) if (p.building === building) n++;
    return n;
  }

  /** How many buildings of a kind stand at `level` or above. */
  finished(building: BuildingId, level = 1): number {
    let n = 0;
    for (const p of Object.values(this.state.plots)) if (p.building === building && p.level >= level) n++;
    return n;
  }

  /** Every quarter, held or not, in QUARTER_IDS order. A quarter is a reading of what stands, damaged or not, with hands or without: nothing of it is saved. */
  quarters(): QuarterHeld[] {
    return QUARTER_IDS.map((id) => {
      const count = this.finished(id, QUARTER_LEVEL), ranks = QUARTERS[id];
      const rank = ranks.filter((r) => r.at <= count).length;
      return { id, count, rank, next: ranks[rank]?.at ?? null };
    });
  }

  get economy(): Economy {
    if (!this.cached) this.cached = this.computeEconomy();
    return this.cached;
  }

  /**
   * Everything that changes the numbers the city runs on: its discoveries and
   * mastery choices, its legendary buildings, the quarters it holds, and
   * whatever the cards have set going that has not yet run its course.
   */
  get mods(): Totals {
    if (!this.totals) {
      const totals = totalMods(this.heritage, this.state.techs, this.state.mastery);
      for (const p of Object.values(this.state.plots)) {
        if (p.building && p.level > 0) addMods(totals, this.heritage.level(p.building, p.level)?.mods);
      }
      // A higher rank replaces the one below: only the held rank's mods are added.
      for (const q of this.quarters()) if (q.rank > 0) addMods(totals, QUARTERS[q.id][q.rank - 1]?.mods);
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

    // Who works where: the most vital trades are staffed first, and within a staffing order the building that gives most where it stands.
    // A damaged building houses and stores, and nobody works in it. `ground` is the share of its home yield it gives on its plot.
    const working: { id: string; building: BuildingId; def: LevelDef; order: number; index: number; ground: number }[] = [];
    this.map.plots.forEach((p, index) => {
      const ps = s.plots[p.id];
      if (!ps || !ps.building || ps.level < 1) return;
      const def = this.heritage.level(ps.building, ps.level);
      if (!def) return;
      if (def.housing) housing += def.housing + mods.perHouse;
      if (def.storage) for (const r of ['food', 'timber', 'brick'] as const) caps[r] += def.storage;
      caps.favour += def.favourCap ?? 0;
      growth += def.growth ?? 0;
      barter = Math.max(barter, def.barter ? def.barter + (pairingOf(ps.building, p.kind)?.barter ?? 0) : 0);
      if (!ps.damaged) working.push({ id: p.id, building: ps.building, def, order: this.heritage.buildings[ps.building].staffOrder, index, ground: this.heritage.yieldOn(ps.building, p.kind) });
    });
    working.sort((a, b) => a.order - b.order || b.ground - a.ground || a.index - b.index);

    // Whoever carries a spear is not in the fields.
    const soldiers = soldiersOf(s.army);
    const workforce = Math.max(0, Math.floor(s.population) - soldiers);
    let free = workforce, wanted = 0, traders = 0;
    const staff: Record<string, Staffing> = {};
    for (const w of working) {
      const needed = w.def.workers ?? 0;
      const assigned = Math.min(needed, free);
      free -= assigned;
      wanted += needed;
      if (needed > 0) staff[w.id] = { assigned, needed };
      const share = needed > 0 ? assigned / needed : 1;
      if (w.def.barter) traders += share;
      const more = Math.max(MIN_OUTPUT, 1 + mods.output[w.building]), extra = mods.yields[w.building];
      for (const r of RESOURCES) gross[r] += ((w.def.output?.[r] ?? 0) * more + extra[r]) * share * w.ground;
      knowledge += extra.knowledge * share * w.ground;
    }

    const eaten = s.population * EAT * Math.min(1.5, Math.max(0.5, 1 + mods.eat));
    const net = { ...gross };
    net.food -= eaten;
    const crews = Math.max(1, crewsFor(s.epoch) + mods.crews), buildSpeed = Math.max(MIN_BUILD_SPEED, 1 + mods.buildSpeed);
    return {
      housing, workforce, soldiers, employed: workforce - free, wanted, staff, gross, eaten, net, caps,
      growth: Math.max(MIN_GROWTH, growth),
      // The best market's own rate, and a step for each further market's worth of hands.
      barter: barter > 0 ? Math.min(MAX_BARTER, Math.max(MIN_BARTER, barter + MARKET_STEP * Math.max(0, traders - 1) + mods.barter)) : 0,
      crews, buildSpeed,
      crewsLeft: Math.max(0, crewDays(s.round.carry, crews, buildSpeed) - s.round.built),
      knowledge: Math.max(0, knowledge) * Math.max(MIN_OUTPUT, 1 + mods.knowledgePct),
      insightCap: Math.max(0, BASE_INSIGHT + mods.insight),
    };
  }

  /** In the reckoning nothing more can be done today. */
  private closed(): Result | null {
    return this.state.round.phase === 'reckoning' ? no(DAY_DONE) : null;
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
    const closed = this.closed();
    if (closed) return closed;
    const def = this.plotDefs.get(plotId), ps = this.state.plots[plotId];
    if (!def || !ps) return no('There is no such plot.');
    if (!this.unlocked(plotId)) return no(`This ground opens in the ${epochDef(def.epoch).name} epoch.`);
    if (ps.building) return no('Something already stands here.');
    const b = this.heritage.buildings[building];
    if (!b) return no('These people build no such thing.');
    const why = this.heritage.refusal(building, def.kind);
    if (why) return no(why);
    if (b.unique && this.count(building) > 0) return no(b.legend ? `${b.name} already stands.` : `The city already has a ${b.name.toLowerCase()}.`);
    if (b.legend && !this.state.fortune.legends.includes(building as LegendId)) return no('Only fortune can offer this.');
    return this.canRaise(building, 1);
  }

  /** Everything that could be asked for on a plot, in the panel's order: home, then away, then closed. Empty for an unknown plot. */
  options(plotId: string): GroundOption[] {
    const def = this.plotDefs.get(plotId);
    if (!def) return [];
    const h = this.heritage, k = def.kind, rights = this.state.fortune.legends;
    const kept = k === 'wall' || k === 'monument';
    const ids = h.buildingIds.filter((id) => {
      const b = h.buildings[id] as BuildingDef;
      // The wall's site and the monument's offer only what is at home there, and nowhere else offers either.
      if (kept || b.kind === 'wall' || b.kind === 'monument') return b.kind === k;
      // A legend only once fortune has given the right to raise it, and only once.
      return !b.legend || (rights.includes(id as LegendId) && this.count(id) === 0);
    });
    const order = { home: 0, away: 1, closed: 2 } as const;
    const legend = (id: BuildingId): number => Number(!!h.buildings[id]?.legend);
    return ids
      .map((id): GroundOption => ({
        building: id,
        group: h.buildings[id]?.kind === k ? 'home' : h.standsOn(id, k) ? 'away' : 'closed',
        share: h.yieldOn(id, k),
        pairing: pairingOf(id, k)?.id ?? null,
        under: underOf(id, k),
        reason: h.refusal(id, k) ?? '',
        can: this.canBuild(plotId, id),
      }))
      .sort((a, b) => order[a.group] - order[b.group] || legend(b.building) - legend(a.building));
  }

  /** What stands in the way of raising a plot's building one level, or OK. */
  canUpgrade(plotId: string): Result {
    const closed = this.closed();
    if (closed) return closed;
    const ps = this.state.plots[plotId];
    if (!ps || !ps.building) return no('Nothing stands here.');
    if (ps.damaged) return no('It must be mended first.');
    if (ps.level >= this.heritage.maxLevel(ps.building)) return no('This is as far as it goes for now.');
    return this.canRaise(ps.building, ps.level + 1);
  }

  private canRaise(building: BuildingId, level: number): Result {
    const def = this.heritage.level(building, level);
    if (!def) return no('This is as far as it goes for now.');
    if (def.epoch > this.state.epoch) return no(`Needs the ${epochDef(def.epoch).name} epoch.`);
    const gate = this.heritage.gateOf(building, level);
    if (gate && !this.knows(gate)) return no(`Needs the discovery of ${this.heritage.techs[gate].name}.`, gate);
    if (this.economy.crewsLeft <= 0) return no("The crews have done their day's work.");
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
    const closed = this.closed();
    if (closed) return closed;
    const ps = this.state.plots[plotId];
    if (!ps || !ps.building) return no('Nothing stands here.');
    if (ps.damaged) return no('It must be mended first.');
    if (this.heritage.buildings[ps.building].unique) return no('This cannot be pulled down.');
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
    const closed = this.closed();
    if (closed) return closed;
    const next = this.nextEpoch;
    if (!next) return no('The city stands at the end of history.');
    if (next.id > LAST_PLAYABLE_EPOCH || !next.playable || !next.gate) return no(`The ${next.name} epoch is not built yet.`);
    const unmet = this.epochChecks().find((c) => !c.met);
    if (unmet) return no(`Still needed: ${unmet.label}.`);
    return OK;
  }

  canBarter(give: ResourceId, get: ResourceId, amount: number): Result {
    const closed = this.closed();
    if (closed) return closed;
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

  /** Found a building. It stands at once, and takes one crew-day. */
  build(plotId: string, building: BuildingId): Result {
    const check = this.canBuild(plotId, building);
    if (!check.ok) return check;
    this.raise(plotId, building, 1);
    return this.ok();
  }

  /** Raise a building one level. It stands at once, and takes one crew-day. */
  upgrade(plotId: string): Result {
    const check = this.canUpgrade(plotId);
    if (!check.ok) return check;
    const ps = this.state.plots[plotId] as PlotState;
    this.raise(plotId, ps.building as BuildingId, ps.level + 1);
    return this.ok();
  }

  private raise(plotId: string, building: BuildingId, level: number): void {
    const def = this.heritage.level(building, level) as LevelDef;
    const held = this.quarters();
    this.pay(this.cost(building, level));
    const ps = this.state.plots[plotId] as PlotState;
    const from = ps.level;
    ps.building = building;
    ps.level = level;
    this.state.round.built += 1;
    this.changed();
    this.events.push({ type: 'built', plot: plotId, building, level, from, rebuild: !!def.rebuild && from > 0 });
    this.quarterEvents(held);
    // Finishing something great earns a hand.
    const b = this.heritage.buildings[building];
    if (b && (b.kind === 'monument' || b.legend)) this.earnDraw();
  }

  demolish(plotId: string): Result {
    const check = this.canDemolish(plotId);
    if (!check.ok) return check;
    const ps = this.state.plots[plotId] as PlotState;
    const building = ps.building as BuildingId;
    const caps = this.economy.caps, held = this.quarters();
    for (let l = 1; l <= ps.level; l++) {
      const cost = this.cost(building, l);
      for (const r of RESOURCES) {
        if (r === 'favour') continue;
        this.state.resources[r] = Math.min(caps[r], this.state.resources[r] + Math.floor((cost[r] ?? 0) * REFUND));
      }
    }
    ps.building = null;
    ps.level = 0;
    delete ps.damaged;
    this.changed();
    this.clampToCaps();
    this.events.push({ type: 'demolished', plot: plotId, building });
    this.quarterEvents(held);
    return this.ok();
  }

  /** A `quarter` event for each quarter whose rank is not what it was. */
  private quarterEvents(before: readonly QuarterHeld[]): void {
    for (const q of this.quarters()) {
      const from = before.find((b) => b.id === q.id)?.rank ?? 0;
      if (q.rank !== from) this.events.push({ type: 'quarter', quarter: q.id, rank: q.rank, from });
    }
  }

  advanceEpoch(): Result {
    const check = this.canAdvance();
    if (!check.ok) return check;
    const next = this.nextEpoch as EpochDef;
    const known = this.knownCities();
    this.pay(next.gate?.cost ?? {});
    this.state.epoch = next.id;
    this.state.round.epochAt = this.state.round.no;
    this.cached = null;
    this.events.push({ type: 'epoch', epoch: next.id });
    this.arrive(known);
    this.earnDraw();
    return this.ok();
  }

  // ------------------------------------------------------------ discoveries

  /** The rank reached in a discovery, 0 if it has not been made. */
  techRank(id: TechId): number {
    return this.state.techs[id] ?? 0;
  }

  knows(id: TechId): boolean {
    return this.techRank(id) > 0;
  }

  /** Is a discovery in the list of those wanted? */
  planned(id: TechId): boolean {
    return this.state.queue.includes(id);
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

  /** The checks a discovery's next rank must pass to be learned or wanted at all. */
  private canLearn(id: TechId): Result {
    const def = this.heritage.techs[id];
    // A discovery of some other people, or of none: this city has never heard of it.
    if (!def) return no('Not something these people could discover.');
    if (def.tier > this.state.epoch) return no(`Belongs to the ${epochDef(def.tier).name} epoch.`);
    if (this.techRank(id) >= def.ranks) return no('Already known.');
    return OK;
  }

  /** What stands in the way of buying a discovery now, with knowledge and goods, or OK. */
  canResearch(id: TechId): Result {
    const closed = this.closed();
    if (closed) return closed;
    const check = this.canLearn(id);
    if (!check.ok) return check;
    const def = this.heritage.techs[id];
    for (const need of def.needs) if (!this.knows(need)) return no(`Needs ${this.heritage.techs[need].name} first.`, need);
    const { knowledge, cost } = techCost(def, this.techRank(id) + 1);
    if (this.state.insight + 1e-9 < knowledge) return no(`Needs ${knowledge} knowledge. The city has ${Math.floor(this.state.insight)}.`);
    return this.canPay(cost);
  }

  /** Buy a discovery outright. It is known at once, and takes no crew. */
  research(id: TechId): Result {
    const check = this.canResearch(id);
    if (!check.ok) return check;
    this.learn(id);
    return this.ok();
  }

  private learn(id: TechId): void {
    const s = this.state, rank = this.techRank(id) + 1;
    const { knowledge, cost } = techCost(this.heritage.techs[id], rank);
    this.pay(cost);
    s.insight = Math.max(0, s.insight - knowledge);
    s.techs[id] = rank;
    s.queue = s.queue.filter((q) => q !== id);
    this.changed();
    this.events.push({ type: 'researched', tech: id, rank });
  }

  /** What stands in the way of adding a discovery to the list of those wanted, or OK. */
  canWant(id: TechId): Result {
    const closed = this.closed();
    if (closed) return closed;
    const check = this.canLearn(id);
    if (!check.ok) return check;
    const s = this.state;
    if (s.queue.includes(id)) return no('Already wanted.');
    for (const need of this.heritage.techs[id].needs) {
      if (!this.knows(need) && !s.queue.includes(need)) return no(`Needs ${this.heritage.techs[need].name} first.`, need);
    }
    if (s.queue.length >= QUEUE_MAX) return no(`Only ${QUEUE_MAX} discoveries can be wanted at once.`);
    return OK;
  }

  /** Want a discovery: it is bought at a dawn, in its turn, once the city can pay for it. */
  want(id: TechId): Result {
    const check = this.canWant(id);
    if (!check.ok) return check;
    this.state.queue.push(id);
    return this.ok();
  }

  /** Stop wanting a discovery, and everything in the list that needed it. */
  unwant(id: TechId): Result {
    const closed = this.closed();
    if (closed) return closed;
    const s = this.state;
    if (!s.queue.includes(id)) return no('That is not wanted.');
    s.queue = s.queue.filter((q) => q !== id);
    for (let again = true; again; ) {
      again = false;
      for (const [i, q] of s.queue.entries()) {
        const earlier = s.queue.slice(0, i);
        if (this.heritage.techs[q].needs.every((n) => this.knows(n) || earlier.includes(n))) continue;
        s.queue = s.queue.filter((x) => x !== q);
        again = true;
        break;
      }
    }
    return this.ok();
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
    const closed = this.closed();
    if (closed) return closed;
    const key = masteryKey(tree, tier);
    if (!(key in this.heritage.mastery)) return no('There is nothing to master there.');
    if (!this.mastered(tree, tier)) return no('Learn every discovery of the tier first.');
    if (this.state.mastery[key] !== undefined) return no('That choice has been made.');
    this.state.mastery[key] = pick;
    this.changed();
    this.events.push({ type: 'mastery', tree, tier, pick });
    this.earnDraw();
    return this.ok();
  }

  /** What the city knows or has has changed: everything worked out from it is stale. */
  private changed(): void {
    this.totals = null;
    this.cached = null;
  }

  /** Anything the player does throws away every forecast. */
  private fresh(): void {
    this.plans.clear();
    this.forecasts.clear();
  }

  private ok(): Result {
    this.fresh();
    return OK;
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
    return this.ok();
  }

  private pay(cost: Bundle): void {
    for (const r of RESOURCES) this.state.resources[r] = Math.max(0, this.state.resources[r] - (cost[r] ?? 0));
  }

  private clampToCaps(): void {
    const caps = this.economy.caps;
    for (const r of RESOURCES) this.state.resources[r] = Math.min(caps[r], Math.max(0, this.state.resources[r]));
  }

  // -------------------------------------------------------------------- war

  /** People under arms, fit or wounded. */
  get soldiers(): number {
    return soldiersOf(this.state.army);
  }

  /** People the city could still put under arms. */
  get spare(): number {
    return Math.max(0, Math.floor(this.state.population) - this.soldiers - MIN_CIVILIANS);
  }

  /** The discoveries that decide how this city's soldiers are armed. */
  get arms(): TechId[] {
    return this.heritage.techList.filter((t) => this.knows(t.id)).map((t) => t.id);
  }

  company(id: number): Company | undefined {
    return this.state.army.companies.find((c) => c.id === id);
  }

  /** Can the city muster this kind at all, whatever it would cost? */
  unitKnown(unit: UnitId): boolean {
    return this.heritage.units[unit].needs.every((t) => this.knows(t));
  }

  canMuster(unit: UnitId): Result {
    const closed = this.closed();
    if (closed) return closed;
    const def = this.heritage.units[unit];
    for (const need of def.needs) if (!this.knows(need)) return no(`Needs the discovery of ${this.heritage.techs[need].name}.`, need);
    if (!firstPost(this.state.army, unit)) return no('The army has no room for another company.');
    if (this.spare < def.stats.men) return no(`Needs ${def.stats.men} people the city can spare. It has ${this.spare}.`);
    return this.canPay(def.cost);
  }

  /** Raise a new company. Its men leave their work at once, and it is ready to march. */
  muster(unit: UnitId): Result {
    const check = this.canMuster(unit);
    if (!check.ok) return check;
    const def = this.heritage.units[unit], army = this.state.army;
    this.pay(def.cost);
    const c: Company = { id: army.seq++, unit, no: nextNo(army, unit), men: def.stats.men, wounded: 0, xp: 0, sector: firstPost(army, unit) as Sector, battles: 0, kills: 0 };
    army.companies.push(c);
    this.cached = null;
    this.events.push({ type: 'mustered', company: c.id, unit });
    return this.ok();
  }

  /** Men a company is short of, counting its wounded as present. */
  missing(c: Company): number {
    return Math.max(0, this.heritage.units[c.unit].stats.men - c.men - c.wounded);
  }

  reinforceCost(c: Company): Bundle {
    const def = this.heritage.units[c.unit];
    const share = this.missing(c) / def.stats.men;
    const out: Bundle = {};
    for (const r of RESOURCES) if (def.cost[r]) out[r] = Math.ceil((def.cost[r] as number) * share);
    return out;
  }

  canReinforce(id: number): Result {
    const closed = this.closed();
    if (closed) return closed;
    const c = this.company(id);
    if (!c) return no('There is no such company.');
    const short = this.missing(c);
    if (short <= 0) return no('The company is at full strength.');
    if (this.spare < short) return no(`Needs ${short} people the city can spare. It has ${this.spare}.`);
    return this.canPay(this.reinforceCost(c));
  }

  /** Fill a company's gaps with recruits. What it knew is shared out among more men. */
  reinforce(id: number): Result {
    const check = this.canReinforce(id);
    if (!check.ok) return check;
    const c = this.company(id) as Company;
    const short = this.missing(c), had = c.men + c.wounded;
    this.pay(this.reinforceCost(c));
    c.xp *= had / (had + short);
    c.men += short;
    this.cached = null;
    return this.ok();
  }

  /** Send a company home. Its people go back to work; what was spent on them is spent. */
  disband(id: number): Result {
    const closed = this.closed();
    if (closed) return closed;
    const army = this.state.army;
    const c = this.company(id);
    if (!c) return no('There is no such company.');
    army.companies = army.companies.filter((x) => x !== c);
    this.cached = null;
    this.events.push({ type: 'disbanded', unit: c.unit });
    return this.ok();
  }

  canPost(id: number, sector: Sector): Result {
    const closed = this.closed();
    if (closed) return closed;
    const c = this.company(id);
    if (!c) return no('There is no such company.');
    if (c.sector === sector) return OK;
    if (!canStand(this.heritage.units[c.unit], sector)) return no('Only troops with something to throw stand out in front.');
    if (roomIn(this.state.army, sector, c.id) <= 0) return no('There is no room there.');
    return OK;
  }

  /** Move a company to another part of the line. */
  post(id: number, sector: Sector): Result {
    const check = this.canPost(id, sector);
    if (!check.ok) return check;
    (this.company(id) as Company).sector = sector;
    return this.ok();
  }

  setStance(wing: Wing, stance: Stance): Result {
    const closed = this.closed();
    if (closed) return closed;
    if (!WINGS.includes(wing) || !STANCES.includes(stance)) return no('There is no such order.');
    if (wing === 'centre' && stance === 'flank') return no('The centre cannot go round: it is what the others go round.');
    this.state.army.stances[wing] = stance;
    return this.ok();
  }

  /**
   * What stands behind the city's host that is not on the field: how much the
   * city believes, and how well it is ruled. These are two of its aspects,
   * and they decide how well its singers and envoys are heard.
   */
  get temper(): { faith: number; order: number } {
    const all = aspects(this);
    return { faith: all.faith, order: all.order };
  }

  /** The battle that would be fought against a neighbour's host as it stands today. */
  battleSetup(foeId: string): BattleSetup | null {
    const index = this.heritage.foeList.findIndex((f) => f.id === foeId);
    if (index < 0) return null;
    const army = this.state.army, temper = this.temper;
    const grown = figuresOf(this.heritage, this.state.region, foeId, this.state.round.no).grown;
    return {
      seed: battleSeed(this.state.seed, army.fought, index),
      sides: [fieldArmy(this.heritage, army, this.arms, temper.faith, temper.order, this.allies(foeId)), hostOf(this.heritage, foeId, grown)],
    };
  }

  /** What the companies that could march now are worth, counted as the battle counts a host. */
  get hostWorth(): number {
    return worthOf(fieldArmy(this.heritage, this.state.army, this.arms, 0, 0));
  }

  /**
   * The companies that cities in this one's orbit would lend to a host
   * marching now. It takes heralds to call them: a host without a company
   * of heralds ready marches alone.
   */
  allies(against?: string): Omit<SquadSetup, 'sector'>[] {
    if (!this.state.army.companies.some((c) => isReady(c) && this.heritage.units[c.unit].stats.parley > 0)) return [];
    const out: Omit<SquadSetup, 'sector'>[] = [];
    for (const def of this.heritage.rivalList) {
      const st = this.state.region.rivals[def.id];
      if (!st?.hold || def.id === against) continue;
      const q = lentBy(this.heritage, def, st);
      if (q) out.push(q);
    }
    return out;
  }

  /** Soldiers go home when the city can no longer hold them. */
  private desert(): void {
    const army = this.state.army;
    let over = soldiersOf(army) - Math.floor(this.state.population);
    if (over <= 0) return;
    const gone = over;
    while (over > 0) {
      const c = army.companies.reduce((a, b) => (b.men + b.wounded > a.men + a.wounded ? b : a));
      if (c.wounded > 0) c.wounded -= 1;
      else c.men -= 1;
      over -= 1;
    }
    army.companies = army.companies.filter((c) => c.men + c.wounded > 0);
    this.cached = null;
    this.events.push({ type: 'deserted', men: gone });
  }

  // ------------------------------------------------------------- neighbours

  /** Does the city know this neighbour by a round (today, unless it says)? */
  knowsNeighbour(foeId: string, round = this.state.round.no): boolean {
    return isKnown(this.heritage, foeId, this.state.epoch, this.state.round.epochAt, round);
  }

  /** Every neighbour, cities and bands, in the order the pack lists them, and where each stands with this city. */
  neighbours(): NeighbourView[] {
    const s = this.state, h = this.heritage, all = aspects(this), mine = this.hostWorth;
    return h.foeList.map((foe): NeighbourView => {
      const rival = h.rivals[foe.id] ?? null, band = h.bands[foe.id] ?? null;
      const state = rival ? (s.region.rivals[foe.id] ?? null) : null;
      const fig = figuresOf(h, s.region, foe.id, s.round.no);
      const arrives = arrivalOf(h, foe.id, s.epoch, s.round.epochAt);
      const known = arrives !== null && arrives <= s.round.no;
      const tally = s.region.tally[foe.id];
      return {
        id: foe.id, foe, kind: fig.kind, name: rival ? rival.city : foe.name, them: themOf(h, foe.id), rival, band, state, tier: state ? tierOf(state) : null,
        known, arrives, grown: fig.grown, weight: fig.weight, strengths: fig.strengths, ear: fig.ear,
        tally: tally ? { ...tally } : { met: 0, won: 0, lost: 0 },
        drift: rival && state && known ? driftOf(rival, state, all) : 0,
        regard: rival ? regardOf(rival, all) : 0,
        tribute: state?.hold ? tributeToday(foe, state.hold) : null,
        cowed: !!state && mine >= FEAR_NEEDS * worthOf(hostOf(h, foe.id, fig.grown)),
      };
    });
  }

  /** One neighbour, as `neighbours()` lists it. */
  neighbour(id: string): NeighbourView | undefined {
    return this.neighbours().find((n) => n.id === id);
  }

  /** The rival cities the city knows now. */
  private knownCities(): Set<string> {
    return new Set(this.heritage.rivalList.filter((d) => this.knowsNeighbour(d.id)).map((d) => d.id));
  }

  /** Cities that have shown themselves since `before` was taken start to grow from now. */
  private arrive(before: ReadonlySet<string>): void {
    for (const id of this.knownCities()) {
      const st = this.state.region.rivals[id];
      if (st && !before.has(id)) st.growAt = this.state.round.no + GROW_DAYS;
    }
  }

  private told(def: RivalDef, shift: Shift, st: RivalState): void {
    if (shift.entered && st.hold) this.events.push({ type: 'orbit', rival: def.id, hold: st.hold });
    if (shift.left) this.events.push({ type: 'broke', rival: def.id });
  }

  /** A host that has been beaten is feared less, by every city it holds that way. */
  private shakeFear(except?: string): void {
    for (const def of this.heritage.rivalList) {
      const st = this.state.region.rivals[def.id];
      if (!st || st.hold !== 'arms' || def.id === except) continue;
      this.told(def, nudge(st, FEAR_SHAKEN), st);
    }
  }

  private checkHegemony(): void {
    const region = this.state.region, list = this.heritage.rivalList;
    if (region.hegemony || !list.length || !list.every((d) => region.rivals[d.id]?.hold)) return;
    region.hegemony = true;
    this.events.push({ type: 'hegemony' });
  }

  /**
   * The region's share of a dawn. Every rival city the city knows grows,
   * drifts, slips if held by fear and no longer feared, and pays tribute if in
   * orbit. Returns what the tribute put into the stores.
   */
  private turnRegion(before: ReadonlySet<string>): Bundle {
    const s = this.state, region = s.region, day = s.round.no;
    region.day = day;
    this.arrive(before);
    const all = aspects(this), mine = this.hostWorth;
    const sent = emptyBundle(), from: string[] = [];
    for (const def of this.heritage.rivalList) {
      const foe = this.heritage.foes[def.id] as FoeDef, st = region.rivals[def.id];
      if (!st || !this.knowsNeighbour(def.id)) continue;
      if (st.hold) st.growAt = day + GROW_DAYS;
      else if (st.grown < MAX_GROWN && day >= st.growAt) {
        st.grown += 1;
        st.growAt = day + GROW_DAYS;
        this.events.push({ type: 'grew', rival: def.id, grown: st.grown });
      }
      const drift = driftOf(def, st, all);
      if (drift !== 0) this.told(def, nudge(st, drift), st);
      if (st.hold === 'arms' && mine < FEAR_NEEDS * worthOf(hostOf(this.heritage, def.id, st.grown))) this.told(def, nudge(st, -FEAR_SLIP), st);
      if (st.hold) {
        const goods = tributeToday(foe, st.hold);
        for (const r of RESOURCES) sent[r] += goods[r] ?? 0;
        from.push(def.id);
      }
    }
    const put: Bundle = {};
    if (from.length) {
      const caps = this.economy.caps, goods: Bundle = {};
      for (const r of RESOURCES) {
        if (sent[r] <= 0) continue;
        goods[r] = sent[r];
        const had = s.resources[r];
        s.resources[r] = Math.min(Math.max(caps[r], had), had + sent[r]);
        if (s.resources[r] > had) put[r] = s.resources[r] - had;
      }
      this.events.push({ type: 'tribute', from, goods });
    }
    this.checkHegemony();
    return put;
  }

  // ------------------------------------------------------------------ round

  /** Move on to the next round. Only in the reckoning: the city must have met its neighbour first. */
  nextRound(): Result {
    if (this.state.round.phase === 'day') return no('The city has not yet met its neighbour.');
    this.dawn();
    return OK;
  }

  /**
   * The dawn of the next round (section 2.1 of the round brief). The game
   * reaches it through `nextRound()`; it does not check the phase. One
   * economy, taken before anything changes, is what the yield, knowledge and
   * crews are reckoned on.
   */
  dawn(): void {
    const s = this.state, r = s.round, h = this.heritage;
    const eco = this.economy, known = this.knownCities();

    // 1. The new round.
    r.no += 1;
    r.phase = 'day';
    r.contest = null;
    s.fortune.day = r.no;
    s.region.day = r.no;
    this.events.push({ type: 'dawn', round: r.no });
    const stores = { ...s.resources }, people = Math.floor(s.population), insight = s.insight;
    const m = ROUND_MINUTES;

    // 2. The yield. Food is settled net: what is eaten comes out of what comes in.
    for (const res of RESOURCES) {
      if (res === 'food') continue;
      const have = s.resources[res];
      s.resources[res] = Math.max(0, Math.min(Math.max(eco.caps[res], have), have + eco.gross[res] * m));
    }
    const food = s.resources.food, f = food + (eco.gross.food - eco.eaten) * m;
    s.resources.food = f <= food ? Math.max(0, f) : Math.min(Math.max(eco.caps.food, food), f);
    if (f < 0) {
      // No food and none coming: people drift away until the city can feed itself.
      if (!s.starving) {
        s.starving = true;
        this.events.push({ type: 'starving' });
      }
      s.population = Math.max(MIN_POPULATION, s.population - (1 + STARVE_RATE * s.population) * m);
    } else {
      if (s.starving) {
        s.starving = false;
        this.events.push({ type: 'fed' });
      }
      if (s.population < eco.housing) s.population = Math.min(eco.housing, s.population + (GROW_BASE + GROW_RATE * s.population) * eco.growth * m);
      // More people than roofs: the surplus moves on.
      else if (s.population > eco.housing) s.population = Math.max(eco.housing, s.population - (1 + 0.1 * s.population) * m);
    }
    if (Math.floor(s.population) !== people) this.cached = null;

    // 3. The army: half the wounded come back, and soldiers the city cannot hold go home.
    let back = 0;
    for (const c of s.army.companies) {
      const n = Math.ceil(c.wounded * MEND_SHARE);
      c.wounded -= n;
      c.men += n;
      back += n;
    }
    this.desert();

    // 4. Knowledge, and the discoveries wanted, bought in order while the city can.
    s.insight = Math.min(eco.insightCap, s.insight + eco.knowledge * m);
    const knowledge = s.insight - insight;
    const learned: TechId[] = [], spent: Bundle = {};
    while (s.queue.length > 0) {
      const id = s.queue[0] as TechId;
      if (!this.canResearch(id).ok) break;
      // Priced at the rank it is bought at, before learning it moves the rank on.
      const { cost } = techCost(this.heritage.techs[id], this.techRank(id) + 1);
      for (const res of RESOURCES) if ((cost[res] ?? 0) > 0) spent[res] = (spent[res] ?? 0) + (cost[res] ?? 0);
      this.learn(id);
      learned.push(id);
    }

    // 5. Crews: yesterday's fraction of a crew-day is carried, and damaged buildings are mended first.
    const x = r.carry + eco.crews * eco.buildSpeed, n = Math.floor(x + 1e-9);
    r.carry = Math.max(0, x - n);
    r.built = 0;
    const today = crewDays(r.carry, eco.crews, eco.buildSpeed), mended: string[] = [];
    for (const p of this.map.plots) {
      const ps = s.plots[p.id];
      if (!ps?.damaged || !ps.building) continue;
      if (r.built >= today) break;
      delete ps.damaged;
      r.built += 1;
      mended.push(p.id);
      this.events.push({ type: 'mended', plot: p.id, building: ps.building });
    }
    // The crew-days just changed, and so may the buildings at work: nothing worked out before this holds.
    this.changed();
    const changes = emptyBundle();
    for (const res of RESOURCES) changes[res] = s.resources[res] - stores[res];
    const grew = Math.floor(s.population) - people;

    // 6. Fortune.
    this.turnFortune();

    // 7. The region.
    const tribute = this.turnRegion(known);
    for (const res of RESOURCES) changes[res] += tribute[res] ?? 0;

    // 8. Tidings: today's neighbour was named yesterday, unless it has since come into the city's orbit.
    let meets = r.next;
    if (h.rivals[meets.foe] && s.region.rivals[meets.foe]?.hold) meets = pickMeeting(h, s, r.no);
    r.meets = meets;
    r.recent = [...r.recent, meets.matter].slice(-RECENT_MATTERS);
    r.next = pickMeeting(h, s, r.no + 1);

    // 9. What the dawn brought.
    r.dawn = { stores: changes, tribute, knowledge, people: grew, learned, spent, mended, back } satisfies DawnReport;
    this.changed();
    this.fresh();
  }

  // ---------------------------------------------------------------- contest

  /**
   * The ways of meeting a neighbour that the city's epoch lists, in the
   * registry's order: whether each is open, what it still lacks if not, and
   * whether it can be sent today.
   */
  ways(): { def: WayDef; open: boolean; lacks: Has[]; can: Result }[] {
    return this.heritage.wayList
      .filter((def) => def.epoch <= this.state.epoch)
      .map((def) => ({ def, open: isOpen(this, def), lacks: lacksOf(this, def), can: this.canContend(def.id) }));
  }

  /** What stands in the way of meeting today's neighbour this way, or OK. Giving way is never refused but in the reckoning. */
  canContend(choice: Choice): Result {
    const closed = this.closed();
    if (closed) return closed;
    const way = choice !== YIELD && Object.hasOwn(this.heritage.ways, choice) ? this.heritage.ways[choice] : undefined;
    if (choice !== YIELD && !way) return no('There is no such way.');
    if (this.state.fortune.hand) return no("Fortune's hand is still on the table.");
    if (way && !isOpen(this, way)) return no('That way is not open to the city yet.');
    if (way?.needs && !way.needs.has.every((h) => has(this, h))) return no(way.needs.refusal);
    return OK;
  }

  /** Today's contest (or tomorrow's, against the city as it stands now) as it would be fought. */
  private plan(choice: Choice, when: 'today' | 'tomorrow', trials: number): Plan {
    const key = `${choice}:${when}:${trials}`;
    let plan = this.plans.get(key);
    if (!plan) {
      const r = this.state.round;
      plan = planContest(this, when === 'today' ? r.meets : r.next, choice, when === 'today' ? r.no : r.no + 1, trials);
      this.plans.set(key, plan);
    }
    return plan;
  }

  /**
   * The beats a contest would have and the chances of each result, worked
   * through every way the beats can fall. By arms it rests on trial battles.
   * It changes nothing.
   */
  forecast(way: Choice, when: 'today' | 'tomorrow' = 'today', trials = TRIALS): Forecast {
    const key = `${way}:${when}:${trials}`;
    let f = this.forecasts.get(key);
    if (!f) {
      f = forecastOf(this, this.plan(way, when, trials));
      this.forecasts.set(key, f);
    }
    return f;
  }

  /**
   * Meet today's neighbour. The beats are rolled (by arms, the battle is
   * fought), the result is reckoned, and the round moves to the reckoning.
   */
  contend(choice: Choice): { ok: true; record: ContestRecord; log: BattleLog | null } | { ok: false; reason: string } {
    const check = this.canContend(choice);
    if (!check.ok) return check;
    const s = this.state, r = s.round, army = s.army, h = this.heritage;
    const plan = this.plan(choice, 'today', TRIALS), way = plan.way;
    const foe = h.foes[plan.meeting.foe] as FoeDef, matter = plan.matter, w = plan.figures.weight;
    const rival = h.rivals[foe.id], st = rival ? s.region.rivals[foe.id] : undefined;

    // The beats.
    let log: BattleLog | null = null, battle: BattleRecord | null = null;
    const beats: Beat[] = [];
    for (const b of plan.beats) {
      if (b.decisive && way?.throws.kind === 'host') {
        const fought = this.fight(foe, plan.setup as BattleSetup);
        log = fought.log;
        battle = fought.record;
        beats.push({ ...b, result: battle.winner === 0 ? 'won' : battle.winner === 1 ? 'lost' : 'held' });
      } else {
        beats.push({ ...b, result: b.roll < b.chance ? 'won' : 'lost' });
      }
    }
    const points: [number, number] = [0, 0];
    for (const b of beats) {
      if (b.result === 'won') points[0] += b.weight;
      else if (b.result === 'lost') points[1] += b.weight;
    }
    let result: ContestRecord['result'] = choice === 'yield' ? 'yielded' : points[0] > points[1] ? 'won' : points[0] < points[1] ? 'lost' : 'even';
    const sweep = beats.length > 0 && beats.every((b) => b.result === 'won');
    const rout = beats.length > 0 && beats.every((b) => b.result === 'lost');
    // An even day with its trial won is carried by the weight of a city that is one thing, and overwhelming in it.
    const trial = beats.find((b) => b.decisive);
    const byWeight = result === 'even' && !!way && weighty(this, way) && trial?.result === 'won' && overwhelming(trial.mine, trial.theirs);
    if (byWeight) result = 'won';
    let how: WayId | null = null;
    if (result === 'won' && way) how = way.throws.kind === 'host' && battle?.winner === 0 && (battle.ending === 'awe' || battle.ending === 'terms') ? battle.ending : choice;
    this.events.push({ type: 'contest', foe: foe.id, matter: matter.id, choice, result });

    // What changes hands.
    const spoils: Bundle = {}, spilt: Bundle = {};
    let losses: Bundle = {}, favour = 0, settlers = 0, knowledge = 0, renown = 0, first = false, damaged: string | null = null, standing: Shift | null = null;
    if (how) {
      // What the win brings, by the way it is reckoned as.
      const brings = (h.ways[how] as WayDef).brings;
      first = !army.beaten[foe.id];
      // A day won by weight brings WEIGHT_SPOILS of it, the goods floored.
      const k = byWeight ? WEIGHT_SPOILS : 1;
      const gain = spoilsBy(matter, w, brings.share, sweep), extra = Math.round((brings.favour ?? 0) * w * k);
      if (byWeight) for (const res of RESOURCES) if (gain[res]) gain[res] = Math.floor((gain[res] ?? 0) * k);
      if (extra > 0) gain.favour = (gain.favour ?? 0) + extra;
      const caps = this.economy.caps;
      for (const res of RESOURCES) {
        const got = gain[res] ?? 0;
        if (got <= 0) continue;
        // Spoils fill a store to its cap and no further.
        const put = Math.min(got, Math.max(0, Math.floor(caps[res] - s.resources[res] + 1e-9)));
        if (put > 0) {
          s.resources[res] += put;
          spoils[res] = put;
        }
        if (got > put) spilt[res] = got - put;
      }
      favour = Math.min(extra, spoils.favour ?? 0);
      // Nobody comes to live in a city that won by weight alone.
      if (brings.settlers && !byWeight) {
        const room = Math.floor(this.economy.housing - s.population);
        settlers = Math.min(Math.max(0, room), Math.round(brings.settlers * settlersOf(w, room)));
        s.population += settlers;
        this.cached = null;
      }
      if (brings.knowledge) {
        // Knowledge comes in up to what the city can keep, as a dawn's does.
        knowledge = Math.max(0, Math.min(Math.round(brings.knowledge * w * k), this.economy.insightCap - s.insight));
        s.insight += knowledge;
      }
      if (first) {
        renown = foe.renown;
        army.renown += renown;
      }
      army.beaten[foe.id] = (army.beaten[foe.id] ?? 0) + 1;
      army.how[foe.id] = brings.hold;
      if (rival && st) {
        // By weight a rival that is not held is brought no nearer than one short of the orbit: a full win, or drift, has to finish it.
        let worth = brings.standing * k;
        if (byWeight && st.hold === null) {
          const sway = swayOf(rival, { ...brings, standing: worth });
          const room = Math.max(0, ORBIT - 1 - st.standing);
          if (sway > room) worth = sway > 0 ? (worth * room) / sway : 0;
        }
        standing = wonOver(rival, st, { ...brings, standing: worth }, r.no);
      }
    } else if (result === 'lost' || result === 'yielded') {
      losses = lossesOf(matter, w, s.resources);
      for (const res of RESOURCES) s.resources[res] = Math.max(0, s.resources[res] - (losses[res] ?? 0));
      if (rout && r.no >= FIRST_DAMAGE_ROUND) damaged = this.damage();
      if (rival && st) standing = lostTo(st);
    }
    if (rival && st && standing) this.told(rival, standing, st);
    // A battle lost shakes every city held by fear.
    if (battle?.winner === 1) this.shakeFear(foe.id);
    this.checkHegemony();

    const tally = (s.region.tally[foe.id] ??= { met: 0, won: 0, lost: 0 });
    tally.met += 1;
    if (result === 'won') tally.won += 1;
    else if (result === 'lost' || result === 'yielded') tally.lost += 1;

    const record: ContestRecord = {
      round: r.no, foe: foe.id, matter: matter.id, choice, how, beats, points, result, sweep, byWeight, rout, first,
      spoils, spilt, losses, favour, settlers, renown, damaged, standing, battle, seed: s.seed,
      sent: plan.sent, leans: plan.leans, knowledge,
    };
    r.contest = record;
    r.phase = 'reckoning';
    s.annals.push({ round: r.no, foe: foe.id, matter: matter.id, choice, result, points: [points[0], points[1]] });
    if (s.annals.length > ANNALS_MAX) s.annals.splice(0, s.annals.length - ANNALS_MAX);
    this.fresh();
    return { ok: true, record, log };
  }

  /**
   * The decisive beat by arms. The battle is decided here, at once; whoever
   * wants to watch plays the log back. What it does to the companies and the
   * dead is what any battle does.
   */
  private fight(foe: FoeDef, setup: BattleSetup): { log: BattleLog; record: BattleRecord } {
    const s = this.state, army = s.army;
    const log = simulate(setup);
    const res = log.result;
    const promoted: [number, number][] = [], lost: string[] = [];
    let dead = 0;
    log.squads.forEach((info, i) => {
      const c = info.side === 0 && info.company !== undefined ? this.company(info.company) : undefined;
      const q = res.squads[i];
      if (!c || !q) return;
      const before = rankOf(c.xp);
      c.men = q.standing;
      c.wounded += q.wounded;
      c.xp += q.xp;
      c.battles += 1;
      c.kills += q.kills;
      dead += q.dead;
      if (c.men + c.wounded <= 0) lost.push(companyName(this.heritage, c));
      else if (rankOf(c.xp) > before) promoted.push([c.id, rankOf(c.xp)]);
    });
    army.companies = army.companies.filter((c) => c.men + c.wounded > 0);
    // The dead were people of the city.
    s.population = Math.max(Math.min(s.population, MIN_POPULATION), s.population - dead);
    army.fought += 1;
    this.cached = null;
    return { log, record: { setup, foe: foe.id, round: s.round.no, winner: res.winner, verdict: res.verdict, ending: res.ending, promoted, lost } };
  }

  /** A rout leaves one ordinary building damaged, chosen by the round's roll. */
  private damage(): string | null {
    const s = this.state, list: string[] = [];
    for (const p of this.map.plots) {
      const ps = s.plots[p.id];
      if (!ps?.building || ps.level < 1 || ps.damaged) continue;
      const def = this.heritage.buildings[ps.building];
      if (!def || def.unique || def.legend) continue;
      list.push(p.id);
    }
    if (!list.length) return null;
    const id = list[damageRoll(s.seed, s.round.no, list.length)] as string, ps = s.plots[id] as PlotState;
    ps.damaged = true;
    this.changed();
    this.events.push({ type: 'damaged', plot: id, building: ps.building as BuildingId });
    return id;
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
    const closed = this.closed();
    if (closed) return closed;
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
    return this.ok();
  }

  /** May the hand be let go unanswered? Only when the city can pay for none of its answers. */
  canPass(): Result {
    const closed = this.closed();
    if (closed) return closed;
    if (!this.state.fortune.hand) return no('There is no hand to pass.');
    const hand = this.hand;
    for (let i = 0; i < hand.length; i++) {
      for (let o = 0; o < (hand[i] as { card: CardDef }).card.options.length; o++) if (this.canPlay(i, o).ok) return no('Choose one of the cards.');
    }
    return OK;
  }

  /** Let the hand go, playing nothing: only when the city can pay for none of its answers. */
  passHand(): Result {
    const check = this.canPass();
    if (!check.ok) return check;
    const hand = this.hand;
    this.state.fortune.hand = null;
    for (const h of hand) this.passOver(h.card);
    this.dealOwed();
    return this.ok();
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
      if ((outcome.days ?? 0) > 0) f.effects.push({ card: card.id, option, grade, until: s.round.no + (outcome.days as number) });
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
    if (result.knowledge > 0) s.insight = Math.min(this.economy.insightCap, s.insight + result.knowledge);
    this.events.push({ type: 'card', card: card.id, option, grade, how, result });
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

  /** The deck's share of a dawn: what has run its course ends, a hand left lying is passed, what was due strikes, and a new hand is dealt. */
  private turnFortune(): void {
    const s = this.state, f = s.fortune, day = s.round.no;
    if (f.effects.some((e) => e.until <= day)) {
      for (const e of f.effects) if (e.until <= day) this.events.push({ type: 'ended', card: e.card });
      f.effects = f.effects.filter((e) => e.until > day);
      this.changed();
      this.clampToCaps();
    }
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
    this.fresh();
    this.events = [];
  }
}
