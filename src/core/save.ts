import type { BuildingDef } from '../data/buildings';
import { LAST_PLAYABLE_EPOCH } from '../data/epochs';
import type { Heritage } from '../data/heritage';
import { FIRST_HERITAGE, HERITAGES, isHeritageId } from '../data/heritages';
import { RESOURCES, emptyBundle } from '../data/resources';
import type { MasteryKey, TechId } from '../data/techs';
import { STANCES, UNIT_IDS, SECTORS, SECTOR_ROOM, VETERANCY, WINGS, type Sector, type Stance, type UnitId } from '../data/units';
import { canStand, newArmy, type ArmyState, type BattleRecord, type Company } from './army';
import type { ArmySetup, BattleSetup, SquadSetup } from './battle/types';
import { QUEUE_MAX, START_INSIGHT, type CityState, type Job, type PlotState } from './city';
import { dayAt } from './clock';
import { CHRONICLE_MAX, HAND_SIZE, OWED_MAX, newFortune, type FortuneState } from './fortune';

/**
 * Saved games: versioned JSON. Loading never trusts the file. Everything is
 * checked against the current content, so a save that names a building or a
 * plot that no longer exists still loads, minus that piece.
 *
 * A save says whose city it is, and is read against that heritage's content.
 * Saves from before there were heritages (versions 1 to 3) are cities of the
 * Land of Two Rivers. Saves from before there were armies (versions 1 to 4)
 * are cities with nobody under arms.
 */
export const SAVE_VERSION = 5;
const SHARE_PREFIX = 'EPOCH1:';

export interface SaveFile {
  game: 'epoch';
  version: number;
  /** ISO timestamp, for the player's benefit only. */
  savedAt: string;
  city: CityState;
}

export type LoadResult = { ok: true; state: CityState; savedAt: string } | { ok: false; reason: string };

export function serialize(state: CityState, savedAt: string): string {
  const file: SaveFile = { game: 'epoch', version: SAVE_VERSION, savedAt, city: state };
  return JSON.stringify(file);
}

export function parseSave(text: string): LoadResult {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, reason: 'That is not a saved city.' };
  }
  if (!isObject(raw) || raw.game !== 'epoch' || !isObject(raw.city)) return { ok: false, reason: 'That is not a saved city.' };
  const version = num(raw.version, 0);
  if (version < 1) return { ok: false, reason: 'That save has no version.' };
  if (version > SAVE_VERSION) return { ok: false, reason: 'That city was saved by a newer version of the game.' };
  const c = raw.city;
  if (c.heritage !== undefined && !isHeritageId(c.heritage)) return { ok: false, reason: 'That city belongs to a people this version of the game does not know.' };
  const heritage = HERITAGES[isHeritageId(c.heritage) ? c.heritage : FIRST_HERITAGE];
  const map = heritage.map;
  if (c.map !== map.id) return { ok: false, reason: 'That city stands on a different map.' };

  const resources = emptyBundle();
  const savedRes = isObject(c.resources) ? c.resources : {};
  for (const r of RESOURCES) resources[r] = Math.max(0, num(savedRes[r], 0));

  const plots: Record<string, PlotState> = {};
  const savedPlots = isObject(c.plots) ? c.plots : {};
  let seq = 0;
  for (const def of map.plots) {
    const p = savedPlots[def.id];
    plots[def.id] = { building: null, level: 0, job: null };
    if (!isObject(p) || !heritage.has(p.building)) continue;
    const building = p.building;
    if ((heritage.buildings[building] as BuildingDef).kind !== def.kind) continue;
    const top = heritage.maxLevel(building);
    const level = clampInt(num(p.level, 0), 0, top);
    let job: Job | null = null;
    if (isObject(p.job)) {
      const jl = clampInt(num(p.job.level, 0), 1, top);
      const total = Math.max(1, num(p.job.total, 1));
      if (jl === level + 1) {
        job = { level: jl, total, done: Math.min(total, Math.max(0, num(p.job.done, 0))), seq: Math.max(0, Math.floor(num(p.job.seq, 0))), active: p.job.active === true };
        seq = Math.max(seq, job.seq + 1);
      }
    }
    if (level === 0 && !job) continue;
    plots[def.id] = { building, level, job };
  }

  // Version 1 had no discoveries: anything could be built. Such a city is taken
  // to have learned whatever its buildings needed.
  const techs = version < 2 ? impliedTechs(heritage, plots) : readTechs(heritage, c.techs);
  const mastery: Partial<Record<MasteryKey, 0 | 1>> = {};
  if (isObject(c.mastery)) {
    for (const [key, pick] of Object.entries(c.mastery)) if (heritage.isMasteryKey(key) && (pick === 0 || pick === 1)) mastery[key as MasteryKey] = pick;
  }
  const epoch = clampInt(num(c.epoch, 1), 1, LAST_PLAYABLE_EPOCH);
  const rankOf = (id: TechId): number => heritage.techs[id]?.ranks ?? 0;
  const workable = (id: unknown): id is TechId => heritage.isTech(id) && (heritage.techs[id]?.tier ?? Infinity) <= epoch && (techs[id] ?? 0) < rankOf(id);
  let research: CityState['research'] = null;
  if (isObject(c.research) && workable(c.research.tech)) research = { tech: c.research.tech, done: Math.max(0, num(c.research.done, 0)) };
  const queue: TechId[] = [];
  if (Array.isArray(c.queue)) {
    for (const id of c.queue) if (workable(id) && id !== research?.tech && !queue.includes(id) && queue.length < QUEUE_MAX) queue.push(id);
  }

  const time = Math.max(0, num(c.time, 0));
  const state: CityState = {
    heritage: heritage.id,
    map: map.id,
    seed: Math.floor(num(c.seed, 1)),
    time,
    epoch,
    population: Math.max(0, num(c.population, map.start.population)),
    resources,
    plots,
    seq: Math.max(seq, Math.floor(num(c.seq, 0))),
    starving: c.starving === true,
    techs,
    mastery,
    research,
    queue,
    insight: Math.max(0, num(c.insight, version < 2 ? START_INSIGHT : 0)),
    // Version 2 had no deck. Such a city is dealt its first hand at the next dawn.
    fortune: readFortune(heritage, c.fortune, time),
    army: readArmy(heritage, c.army, time),
  };
  // Nobody is under arms who does not live in the city.
  let over = state.army.companies.reduce((n, co) => n + co.men + co.wounded, 0) - Math.floor(state.population);
  while (over > 0 && state.army.companies.length) {
    const last = state.army.companies[state.army.companies.length - 1] as Company;
    over -= last.men + last.wounded;
    state.army.companies.pop();
  }
  return { ok: true, state, savedAt: typeof raw.savedAt === 'string' ? raw.savedAt : '' };
}

function readTechs(heritage: Heritage, saved: unknown): Partial<Record<TechId, number>> {
  const out: Partial<Record<TechId, number>> = {};
  if (!isObject(saved)) return out;
  for (const [id, rank] of Object.entries(saved)) {
    if (!heritage.isTech(id)) continue;
    const r = clampInt(num(rank, 0), 0, heritage.techs[id]?.ranks ?? 0);
    if (r > 0) out[id] = r;
  }
  return out;
}

/** The deck as it was saved, minus anything that names a card or a building that no longer exists. */
function readFortune(heritage: Heritage, saved: unknown, time: number): FortuneState {
  const today = dayAt(time);
  const out = newFortune(today);
  if (!isObject(saved)) return out;
  const card = (id: unknown): id is string => typeof id === 'string' && !!heritage.cards[id];
  const grade = (g: unknown): 0 | 1 | 2 => (g === 1 || g === 2 ? g : 0);
  const days = (from: unknown): Record<string, number> => {
    const into: Record<string, number> = {};
    if (isObject(from)) for (const [key, day] of Object.entries(from)) if (key.length <= 60 && typeof day === 'number' && Number.isFinite(day)) into[key] = Math.floor(day);
    return into;
  };
  out.day = clampInt(num(saved.day, today), 1, today);
  out.draws = Math.max(0, Math.floor(num(saved.draws, 0)));
  out.owed = clampInt(num(saved.owed, 0), 0, OWED_MAX);
  out.flags = days(saved.flags);
  out.dealt = Object.fromEntries(Object.entries(days(saved.dealt)).filter(([id]) => card(id)));
  out.played = Object.fromEntries(Object.entries(days(saved.played)).filter(([id]) => card(id)));
  if (isObject(saved.hand) && Array.isArray(saved.hand.cards)) {
    const cards: { id: string; roll: number }[] = [];
    for (const c of saved.hand.cards) {
      if (isObject(c) && card(c.id) && cards.length < HAND_SIZE && !cards.some((x) => x.id === c.id)) cards.push({ id: c.id, roll: Math.min(1, Math.max(0, num(c.roll, 0.5))) });
    }
    if (cards.length > 0) out.hand = { day: clampInt(num(saved.hand.day, out.day), 1, out.day), extra: saved.hand.extra === true, cards };
  }
  if (Array.isArray(saved.effects)) {
    for (const e of saved.effects) {
      if (!isObject(e) || !card(e.card) || out.effects.some((x) => x.card === e.card)) continue;
      const option = clampInt(num(e.option, 0), 0, (heritage.cards[e.card] as { options: readonly unknown[] }).options.length - 1);
      const until = num(e.until, 0);
      if (until > time) out.effects.push({ card: e.card, option, grade: grade(e.grade), until });
    }
  }
  if (Array.isArray(saved.looming)) {
    for (const l of saved.looming) {
      if (isObject(l) && card(l.card) && !out.looming.some((x) => x.card === l.card)) out.looming.push({ card: l.card, due: Math.max(out.day + 1, Math.floor(num(l.due, out.day + 1))) });
    }
  }
  if (Array.isArray(saved.legends)) {
    for (const id of saved.legends) if (heritage.isLegend(id) && !out.legends.includes(id)) out.legends.push(id);
  }
  if (Array.isArray(saved.chronicle)) {
    for (const e of saved.chronicle.slice(-CHRONICLE_MAX)) {
      if (!isObject(e) || !card(e.card)) continue;
      const option = clampInt(num(e.option, 0), 0, (heritage.cards[e.card] as { options: readonly unknown[] }).options.length - 1);
      out.chronicle.push({ day: Math.max(1, Math.floor(num(e.day, 1))), card: e.card, option, grade: grade(e.grade), how: e.how === 'struck' ? 'struck' : 'chosen' });
    }
  }
  return out;
}

const isUnit = (v: unknown): v is UnitId => typeof v === 'string' && (UNIT_IDS as readonly string[]).includes(v);
const isSector = (v: unknown): v is Sector => typeof v === 'string' && (SECTORS as readonly string[]).includes(v);
const isStance = (v: unknown): v is Stance => typeof v === 'string' && (STANCES as readonly string[]).includes(v);

/** The army as it was saved, minus anything this version of the game does not know how to field. */
function readArmy(heritage: Heritage, saved: unknown, time: number): ArmyState {
  const out = newArmy();
  if (!isObject(saved)) return out;
  const used: Record<Sector, number> = { skirmish: 0, left: 0, centre: 0, right: 0, reserve: 0 };
  if (Array.isArray(saved.companies)) {
    for (const c of saved.companies) {
      if (!isObject(c) || !isUnit(c.unit)) continue;
      const def = heritage.units[c.unit];
      const men = clampInt(num(c.men, 0), 0, def.stats.men);
      const wounded = clampInt(num(c.wounded, 0), 0, def.stats.men - men);
      if (men + wounded <= 0) continue;
      const id = Math.max(1, Math.floor(num(c.id, 0)));
      if (out.companies.some((x) => x.id === id)) continue;
      // A company whose place is taken or is not one it can stand in goes wherever there is room.
      let sector = isSector(c.sector) && canStand(def, c.sector) && used[c.sector] < SECTOR_ROOM[c.sector] ? c.sector : null;
      sector ??= SECTORS.find((s) => canStand(def, s) && used[s] < SECTOR_ROOM[s]) ?? null;
      if (!sector) continue;
      used[sector] += 1;
      let no = clampInt(num(c.no, 1), 1, 99);
      while (out.companies.some((x) => x.unit === c.unit && x.no === no)) no += 1;
      out.companies.push({
        id, unit: c.unit, no, men, wounded, sector,
        xp: Math.min(VETERANCY[VETERANCY.length - 1].xp * 4, Math.max(0, num(c.xp, 0))),
        drill: Math.min(def.drill, Math.max(0, num(c.drill, 0))),
        battles: Math.max(0, Math.floor(num(c.battles, 0))),
        kills: Math.max(0, Math.floor(num(c.kills, 0))),
        mend: Math.max(0, num(c.mend, 0)),
      });
      out.seq = Math.max(out.seq, id + 1);
    }
  }
  out.seq = Math.max(out.seq, Math.floor(num(saved.seq, 1)));
  if (isObject(saved.stances)) {
    for (const w of WINGS) {
      const st = saved.stances[w];
      if (isStance(st) && !(w === 'centre' && st === 'flank')) out.stances[w] = st;
    }
  }
  out.renown = Math.max(0, Math.floor(num(saved.renown, 0)));
  if (isObject(saved.beaten)) {
    for (const [id, n] of Object.entries(saved.beaten)) if (heritage.foes[id] && num(n, 0) >= 1) out.beaten[id] = Math.floor(num(n, 0));
  }
  out.fought = Math.max(0, Math.floor(num(saved.fought, 0)));
  out.restUntil = Math.min(time + 600, Math.max(0, num(saved.restUntil, 0)));
  out.last = readRecord(heritage, saved.last);
  return out;
}

/** The last battle, if every part of it still makes sense. A record that does not is dropped whole. */
function readRecord(heritage: Heritage, saved: unknown): BattleRecord | null {
  if (!isObject(saved) || typeof saved.foe !== 'string' || !heritage.foes[saved.foe] || !isObject(saved.setup)) return null;
  const sides = saved.setup.sides;
  if (!Array.isArray(sides) || sides.length !== 2) return null;
  const armies: ArmySetup[] = [];
  for (const a of sides) {
    if (!isObject(a) || !isHeritageId(a.heritage) || !Array.isArray(a.squads) || !isObject(a.stances) || a.squads.length > 24) return null;
    const theirs = HERITAGES[a.heritage];
    const squads: SquadSetup[] = [];
    for (const q of a.squads) {
      if (!isObject(q) || !isUnit(q.unit) || !isSector(q.sector)) return null;
      const men = clampInt(num(q.men, 0), 0, theirs.units[q.unit].stats.men);
      if (men <= 0) continue;
      const squad: SquadSetup = { unit: q.unit, men, rank: clampInt(num(q.rank, 0), 0, VETERANCY.length - 1), sector: q.sector };
      if (typeof q.company === 'number' && Number.isFinite(q.company)) squad.company = Math.floor(q.company);
      if (typeof q.name === 'string') squad.name = q.name.slice(0, 40);
      squads.push(squad);
    }
    const stances = { left: 'advance', centre: 'advance', right: 'advance' } as ArmySetup['stances'];
    for (const w of WINGS) {
      const st = a.stances[w];
      if (isStance(st)) stances[w] = st;
    }
    armies.push({
      heritage: a.heritage, name: typeof a.name === 'string' ? a.name.slice(0, 60) : '', squads, stances,
      arms: Array.isArray(a.arms) ? a.arms.filter((t): t is TechId => theirs.isTech(t)) : [],
    });
  }
  const setup: BattleSetup = { seed: Math.floor(num(saved.setup.seed, 1)) >>> 0, sides: [armies[0] as ArmySetup, armies[1] as ArmySetup] };
  const spoils = emptyBundle();
  if (isObject(saved.spoils)) for (const r of RESOURCES) spoils[r] = Math.max(0, num(saved.spoils[r], 0));
  const winner = saved.winner === 0 || saved.winner === 1 ? saved.winner : -1;
  const verdicts = ['crushing', 'clear', 'hard', 'pyrrhic', 'draw'] as const;
  const verdict = verdicts.find((v) => v === saved.verdict) ?? 'draw';
  const promoted: [number, number][] = [];
  if (Array.isArray(saved.promoted)) {
    for (const p of saved.promoted.slice(0, 24)) if (Array.isArray(p) && typeof p[0] === 'number' && typeof p[1] === 'number') promoted.push([Math.floor(p[0]), clampInt(p[1], 0, VETERANCY.length - 1)]);
  }
  const lost = Array.isArray(saved.lost) ? saved.lost.filter((n): n is string => typeof n === 'string').slice(0, 24).map((n) => n.slice(0, 40)) : [];
  return {
    setup, foe: saved.foe, day: Math.max(1, Math.floor(num(saved.day, 1))), winner, verdict, first: saved.first === true,
    spoils: Object.fromEntries(RESOURCES.filter((r) => spoils[r] > 0).map((r) => [r, spoils[r]])), renown: Math.max(0, Math.floor(num(saved.renown, 0))), promoted, lost,
  };
}

/** The discoveries a city must have made to have built what stands in it. */
function impliedTechs(heritage: Heritage, plots: Record<string, PlotState>): Partial<Record<TechId, number>> {
  const out: Partial<Record<TechId, number>> = {};
  const learn = (id: TechId): void => {
    if (out[id]) return;
    out[id] = 1;
    for (const need of heritage.techs[id]?.needs ?? []) learn(need);
  };
  for (const p of Object.values(plots)) {
    if (!p.building) continue;
    const top = Math.max(p.level, p.job?.level ?? 0);
    for (let level = 1; level <= top; level++) {
      const gate = heritage.gateOf(p.building, level);
      if (gate) learn(gate);
    }
  }
  return out;
}

/** A save as one line of text that survives being pasted into a chat or an email. */
export function encodeShare(json: string): string {
  const bytes = new TextEncoder().encode(json);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return SHARE_PREFIX + btoa(bin);
}

/** The JSON inside a shared save, or null if the text is not one. Plain JSON is passed through. */
export function decodeShare(text: string): string | null {
  const t = text.trim();
  if (t.startsWith('{')) return t;
  if (!t.startsWith(SHARE_PREFIX)) return null;
  try {
    const bin = atob(t.slice(SHARE_PREFIX.length));
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  } catch {
    return null;
  }
}

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function num(v: unknown, fallback: number): number {
  return typeof v === 'number' && Number.isFinite(v) ? v : fallback;
}

function clampInt(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, Math.floor(v)));
}
