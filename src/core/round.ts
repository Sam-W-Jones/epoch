import type { Heritage } from '../data/heritage';
import type { MatterDef } from '../data/matters';
import type { Bundle, ResourceId } from '../data/resources';
import type { TechId } from '../data/techs';
import type { FoeDef } from '../data/units';
import { YIELD, type WayId } from '../data/ways';
import type { CityState } from './city';
import type { ContestRecord } from './contest';
import { kindOf, tierOf } from './region';
import { Rng, mix32 } from './rng';

/**
 * The round: the city's calendar. There is no clock. Each round the yield
 * comes in, fortune deals its cards, the player builds, the city contends with
 * one neighbour, and the result is told (section 2 of the round brief). City
 * runs the round; this file holds its shapes and the pure rules of who comes,
 * when, and over what.
 */

/** A round's yield is this many of the old "minutes": the economy's rates are per minute. */
export const ROUND_MINUTES = 1.5;
/** How many of the latest matters are kept, so the same quarrel does not come straight back. */
export const RECENT_MATTERS = 4;
/** A neighbour of the city's epoch shows itself this many rounds after the one before it. */
export const ARRIVAL_STEP = 2;

/** In the day the player acts; in the reckoning the contest has been told and only the next round is left. */
export type Phase = 'day' | 'reckoning';
/** How the city meets its neighbour: a way's id, or giving way. */
export type Choice = WayId | typeof YIELD;

/** Every choice a people has, whether open to the city or not: its ways in the registry's order, then giving way. */
export function choicesOf(heritage: Heritage): Choice[] {
  return [...heritage.wayList.map((w) => w.id), YIELD];
}

/** A neighbour, by its foe id, and the matter it comes over, by id. */
export interface Meeting {
  foe: string;
  matter: string;
}

/** What a dawn brought. It counts the yield, the army, knowledge, crews and tribute, and nothing a card did. */
export interface DawnReport {
  /** What each store changed by in the yield, knowledge and crew steps and by tribute, after caps. */
  stores: Record<ResourceId, number>;
  /** The part of that which was tribute. */
  tribute: Bundle;
  /** Knowledge gained. */
  knowledge: number;
  /** Change in whole people. */
  people: number;
  /** Wanted discoveries bought at this dawn. */
  learned: TechId[];
  /** The goods those discoveries cost, each at the rank it was bought at. */
  spent: Bundle;
  /** Plots mended at this dawn, each with one of the day's crew-days. */
  mended: string[];
  /** Wounded who returned to the ranks. */
  back: number;
}

export interface RoundState {
  /** The round being played, from 1. It is the calendar: "day" everywhere means this. */
  no: number;
  phase: Phase;
  /** Crew-days used today: builds, and buildings mended at dawn. */
  built: number;
  /** Part of a crew-day brought into today from earlier rounds, 0 <= carry < 1. */
  carry: number;
  /** The round in which the city entered its present epoch (1 for the first). */
  epochAt: number;
  /** Whom the city meets today, and over what. */
  meets: Meeting;
  /** And tomorrow. */
  next: Meeting;
  /** The last RECENT_MATTERS matter ids, today's included, newest last. */
  recent: string[];
  /** Null in round 1. */
  dawn: DawnReport | null;
  /** Today's, once it has been fought. */
  contest: ContestRecord | null;
}

/**
 * Whole crew-days in a day: what is carried in, and what the crews do. The
 * small allowance is for sums like 3 × 1.15 that come out a hair short.
 */
export function crewDays(carry: number, crews: number, buildSpeed: number): number {
  return Math.floor(carry + crews * buildSpeed + 1e-9);
}

/**
 * The round in which a neighbour shows itself to a city: 0 for a foe of an
 * earlier epoch than the city's, which it has always known; for a foe of its
 * epoch, `epochAt`, then every ARRIVAL_STEP rounds after, in the order the
 * pack lists them; null for a foe of a later epoch.
 */
export function arrivalOf(heritage: Heritage, foeId: string, epoch: number, epochAt: number): number | null {
  const foe = heritage.foes[foeId];
  if (!foe || foe.epoch > epoch) return null;
  if (foe.epoch < epoch) return 0;
  const index = heritage.foeList.filter((f) => f.epoch === epoch).indexOf(foe);
  return epochAt + ARRIVAL_STEP * index;
}

/** Does the city know this neighbour by this round? */
export function isKnown(heritage: Heritage, foeId: string, epoch: number, epochAt: number, round: number): boolean {
  const at = arrivalOf(heritage, foeId, epoch, epochAt);
  return at !== null && at <= round;
}

/** Could this matter be brought by a neighbour of this kind, to a city of this epoch? */
export function fits(matter: MatterDef, kind: 'city' | 'band', epoch: number): boolean {
  if (matter.with !== 'any' && matter.with !== kind) return false;
  return !matter.epoch || (epoch >= matter.epoch[0] && epoch <= matter.epoch[1]);
}

/** The seed of a round's meeting. */
function meetingRng(seed: number, round: number): Rng {
  return new Rng(mix32(seed ^ Math.imul(round * 97 + 13, 0x27d4eb2f)));
}

/**
 * Who comes in a round, and over what. Pure and seeded: the same city in the
 * same round always meets the same neighbour over the same matter.
 *
 * The neighbour is drawn from those the city knows by then and does not hold
 * in its orbit: a band weighs 1, or 0.5 once any city can come; a city 2 if it
 * is an enemy, 1.5 a rival, 1 respectful. Whoever came the round before
 * (`round.meets`, as it stands when this is called) stays away if two or more
 * others can come. The matter is any that fits it, other than the recent ones
 * while another fits.
 */
export function pickMeeting(heritage: Heritage, state: Pick<CityState, 'seed' | 'epoch' | 'region' | 'round'>, round: number): Meeting {
  const rng = meetingRng(state.seed, round);
  const { epochAt, meets, recent } = state.round;
  const inOrbit = (id: string): boolean => !!state.region.rivals[id]?.hold;
  let candidates = heritage.foeList.filter((f) => isKnown(heritage, f.id, state.epoch, epochAt, round) && !(heritage.rivals[f.id] && inOrbit(f.id)));
  const anyCity = candidates.some((f) => kindOf(heritage, f.id) === 'city');
  const others = candidates.filter((f) => f.id !== meets.foe);
  if (others.length >= 2) candidates = others;

  let foe: FoeDef = heritage.foeList[0] as FoeDef;
  if (candidates.length > 0) {
    const weight = (f: FoeDef): number => {
      const st = state.region.rivals[f.id];
      if (!heritage.rivals[f.id] || !st) return anyCity ? 0.5 : 1;
      const tier = tierOf(st);
      return tier === 'enemy' ? 2 : tier === 'rival' ? 1.5 : 1;
    };
    let total = 0;
    for (const f of candidates) total += weight(f);
    let at = rng.next() * total;
    foe = candidates[candidates.length - 1] as FoeDef;
    for (const f of candidates) {
      at -= weight(f);
      if (at < 0) {
        foe = f;
        break;
      }
    }
  } else {
    rng.next();
  }

  const kind = kindOf(heritage, foe.id);
  const fitting = heritage.matterList.filter((m) => fits(m, kind, state.epoch));
  const fresh = fitting.filter((m) => !recent.includes(m.id));
  const pool = fresh.length > 0 ? fresh : fitting;
  const roll = rng.next();
  const matter = pool.length > 0 ? (pool[Math.floor(roll * pool.length)] as MatterDef) : heritage.matterList[0];
  return { foe: foe.id, matter: matter?.id ?? '' };
}

/**
 * Pick today's meeting and tomorrow's afresh, as a new city does and as a
 * save that had none does: today's matter goes into `recent`, then tomorrow's
 * is drawn.
 */
export function openMeetings(heritage: Heritage, state: Pick<CityState, 'seed' | 'epoch' | 'region' | 'round'>): void {
  const r = state.round;
  r.meets = pickMeeting(heritage, state, r.no);
  r.recent = [...r.recent, r.meets.matter].slice(-RECENT_MATTERS);
  r.next = pickMeeting(heritage, state, r.no + 1);
}
