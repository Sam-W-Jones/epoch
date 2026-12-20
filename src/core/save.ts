import { BUILDINGS, maxLevel, type BuildingId } from '../data/buildings';
import { LAST_PLAYABLE_EPOCH } from '../data/epochs';
import type { MapDef } from '../data/map';
import { RESOURCES, emptyBundle } from '../data/resources';
import type { CityState, Job, PlotState } from './city';

/**
 * Saved games: versioned JSON. Loading never trusts the file. Everything is
 * checked against the current content, so a save that names a building or a
 * plot that no longer exists still loads, minus that piece.
 */
export const SAVE_VERSION = 1;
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

export function parseSave(text: string, map: MapDef): LoadResult {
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
    if (!isObject(p) || typeof p.building !== 'string' || !(p.building in BUILDINGS)) continue;
    const building = p.building as BuildingId;
    if (BUILDINGS[building].kind !== def.kind) continue;
    const top = maxLevel(building);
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

  const state: CityState = {
    map: map.id,
    seed: Math.floor(num(c.seed, 1)),
    time: Math.max(0, num(c.time, 0)),
    epoch: clampInt(num(c.epoch, 1), 1, LAST_PLAYABLE_EPOCH),
    population: Math.max(0, num(c.population, map.start.population)),
    resources,
    plots,
    seq: Math.max(seq, Math.floor(num(c.seq, 0))),
    starving: c.starving === true,
  };
  return { ok: true, state, savedAt: typeof raw.savedAt === 'string' ? raw.savedAt : '' };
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
