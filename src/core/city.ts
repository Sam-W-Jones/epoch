import { BUILDINGS, levelDef, maxLevel, type BuildingId, type LevelDef } from '../data/buildings';
import { EPOCHS, LAST_PLAYABLE_EPOCH, epochDef, type EpochDef } from '../data/epochs';
import type { MapDef, PlotDef } from '../data/map';
import { BASE_STORAGE, RESOURCES, RESOURCE_INFO, emptyBundle, type Bundle, type ResourceId } from '../data/resources';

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
}

export type CityEvent =
  | { type: 'queued'; plot: string; building: BuildingId; level: number }
  | { type: 'started'; plot: string; building: BuildingId; level: number; from: number; rebuild: boolean }
  | { type: 'built'; plot: string; building: BuildingId; level: number }
  | { type: 'demolished'; plot: string; building: BuildingId }
  | { type: 'epoch'; epoch: number }
  | { type: 'starving' }
  | { type: 'fed' };

export type Result = { ok: true } | { ok: false; reason: string };
const OK: Result = { ok: true };
const no = (reason: string): Result => ({ ok: false, reason });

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
  readonly map: MapDef;
  state: CityState;
  private readonly plotDefs = new Map<string, PlotDef>();
  private events: CityEvent[] = [];
  private cached: Economy | null = null;

  constructor(map: MapDef, state?: CityState) {
    this.map = map;
    for (const p of map.plots) this.plotDefs.set(p.id, p);
    this.state = state ?? City.found(map);
  }

  /** A newly founded city on a map. */
  static found(map: MapDef, seed = 1): CityState {
    const plots: Record<string, PlotState> = {};
    for (const p of map.plots) plots[p.id] = { building: null, level: 0, job: null };
    for (const b of map.start.buildings) plots[b.plot] = { building: b.building, level: b.level, job: null };
    return {
      map: map.id,
      seed,
      time: 0,
      epoch: 1,
      population: map.start.population,
      resources: { ...map.start.resources },
      plots,
      seq: 0,
      starving: false,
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

  private computeEconomy(): Economy {
    const s = this.state;
    const gross = emptyBundle();
    const caps: Record<ResourceId, number> = { ...BASE_STORAGE };
    let housing = CAMP_HOUSING, growth = 1, barter = 0;
    for (const r of RESOURCES) gross[r] += FORAGE[r] ?? 0;

    // Who works where: the most vital trades are staffed first.
    const working: { id: string; def: LevelDef; order: number; index: number }[] = [];
    this.map.plots.forEach((p, index) => {
      const ps = s.plots[p.id];
      if (!ps || !ps.building || ps.level < 1) return;
      const def = levelDef(ps.building, ps.level);
      if (!def) return;
      housing += def.housing ?? 0;
      if (def.storage) for (const r of ['food', 'timber', 'brick'] as const) caps[r] += def.storage;
      caps.favour += def.favourCap ?? 0;
      growth += def.growth ?? 0;
      barter = Math.max(barter, def.barter ?? 0);
      working.push({ id: p.id, def, order: BUILDINGS[ps.building].staffOrder, index });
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
      if (w.def.output) for (const r of RESOURCES) gross[r] += (w.def.output[r] ?? 0) * share;
    }

    const eaten = s.population * EAT;
    const net = { ...gross };
    net.food -= eaten;
    return { housing, workforce, employed: workforce - free, wanted, staff, gross, eaten, net, caps, growth, barter, crews: crewsFor(s.epoch) };
  }

  /** What stands in the way of founding a building on a plot, or OK. */
  canBuild(plotId: string, building: BuildingId): Result {
    const def = this.plotDefs.get(plotId), ps = this.state.plots[plotId];
    if (!def || !ps) return no('There is no such plot.');
    if (!this.unlocked(plotId)) return no(`This ground opens in the ${epochDef(def.epoch).name} epoch.`);
    if (ps.building) return no('Something already stands here.');
    const b = BUILDINGS[building];
    if (b.kind !== def.kind) return no(`A ${b.name.toLowerCase()} cannot be built on this ground.`);
    if (b.unique && this.count(building) > 0) return no(`The city already has a ${b.name.toLowerCase()}.`);
    return this.canRaise(building, 1);
  }

  /** What stands in the way of raising a plot's building one level, or OK. */
  canUpgrade(plotId: string): Result {
    const ps = this.state.plots[plotId];
    if (!ps || !ps.building) return no('Nothing stands here.');
    if (ps.job) return no('Builders are already at work here.');
    if (ps.level >= maxLevel(ps.building)) return no('This is as far as it goes for now.');
    return this.canRaise(ps.building, ps.level + 1);
  }

  private canRaise(building: BuildingId, level: number): Result {
    const def = levelDef(building, level);
    if (!def) return no('This is as far as it goes for now.');
    if (def.epoch > this.state.epoch) return no(`Needs the ${epochDef(def.epoch).name} epoch.`);
    const caps = this.economy.caps;
    for (const r of RESOURCES) {
      if ((def.cost[r] ?? 0) > caps[r]) return no(`Needs room to store ${def.cost[r]} ${RESOURCE_INFO[r].name.toLowerCase()}. Build or enlarge a ${r === 'favour' ? 'shrine' : 'storehouse'}.`);
    }
    const short = shortfall(this.state.resources, def.cost);
    if (short) return no(`Not enough ${RESOURCE_INFO[short].name.toLowerCase()}.`);
    return OK;
  }

  canDemolish(plotId: string): Result {
    const ps = this.state.plots[plotId];
    if (!ps || !ps.building) return no('Nothing stands here.');
    if (ps.job) return no('Builders are at work here.');
    if (BUILDINGS[ps.building].unique && ps.building !== 'market') return no('This cannot be pulled down.');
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
      const b = BUILDINGS[g.keystone.building as BuildingId];
      const lvl = b.levels[g.keystone.level - 1];
      out.push({ label: `${b.name}: ${lvl ? lvl.name.toLowerCase() : `level ${g.keystone.level}`}`, met: this.highest(b.id) >= g.keystone.level });
    }
    for (const r of RESOURCES) {
      const need = g.cost[r] ?? 0;
      if (need > 0) out.push({ label: `${need} ${RESOURCE_INFO[r].name.toLowerCase()}`, met: this.state.resources[r] >= need });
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
    if (this.state.resources[give] < amount) return no(`Not enough ${RESOURCE_INFO[give].name.toLowerCase()}.`);
    if (this.economy.caps[get] - this.state.resources[get] < 1) return no(`No room to store more ${RESOURCE_INFO[get].name.toLowerCase()}.`);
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
    const def = levelDef(building, level) as LevelDef;
    this.pay(def.cost);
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
      const cost = levelDef(building, l)?.cost ?? {};
      for (const r of RESOURCES) {
        if (r === 'favour') continue;
        this.state.resources[r] = Math.min(caps[r], this.state.resources[r] + Math.floor((cost[r] ?? 0) * REFUND));
      }
    }
    ps.building = null;
    ps.level = 0;
    ps.job = null;
    this.cached = null;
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
    for (const r of RESOURCES) s.resources[r] = Math.min(eco.caps[r], s.resources[r] + eco.gross[r] * minutes);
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

    // Building crews work the oldest jobs first.
    let finished = false;
    for (const p of this.map.plots) {
      const ps = s.plots[p.id];
      const job = ps?.job;
      if (!ps || !job || !job.active) continue;
      job.done += dt;
      if (job.done >= job.total) {
        ps.level = job.level;
        ps.job = null;
        finished = true;
        this.events.push({ type: 'built', plot: p.id, building: ps.building as BuildingId, level: ps.level });
      }
    }
    if (finished) {
      this.cached = null;
      this.assignCrews();
    }
  }

  /** Put free crews on the longest-waiting jobs. */
  private assignCrews(): void {
    const jobs: { id: string; ps: PlotState; job: Job }[] = [];
    for (const p of this.map.plots) {
      const ps = this.state.plots[p.id];
      if (ps?.job) jobs.push({ id: p.id, ps, job: ps.job });
    }
    jobs.sort((a, b) => a.job.seq - b.job.seq);
    let free = crewsFor(this.state.epoch) - jobs.filter((j) => j.job.active).length;
    for (const j of jobs) {
      if (free <= 0) break;
      if (j.job.active) continue;
      j.job.active = true;
      free--;
      const building = j.ps.building as BuildingId;
      this.events.push({ type: 'started', plot: j.id, building, level: j.job.level, from: j.ps.level, rebuild: !!levelDef(building, j.job.level)?.rebuild && j.ps.level > 0 });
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
    this.cached = null;
    this.events = [];
  }
}
