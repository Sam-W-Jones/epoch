import type { BuildingDef } from '../data/buildings';
import { LAST_PLAYABLE_EPOCH } from '../data/epochs';
import type { Heritage } from '../data/heritage';
import { FIRST_HERITAGE, HERITAGES, isHeritageId } from '../data/heritages';
import { RESOURCES, emptyBundle } from '../data/resources';
import type { MasteryKey, TechId } from '../data/techs';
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
 * Land of Two Rivers.
 */
export const SAVE_VERSION = 4;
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
  };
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
