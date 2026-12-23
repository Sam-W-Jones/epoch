import { ASPECTS, type AspectId } from '../data/cards/types';
import type { Heritage } from '../data/heritage';
import { heritageOf } from '../data/heritages';
import { RESOURCES, type Bundle } from '../data/resources';
import { TEMPERS, type Hold, type RivalDef, type Tier } from '../data/rivals';
import { VETERANCY, isPeaceful, unitWorth, type FoeDef } from '../data/units';
import type { Answers, Brings } from '../data/ways';
import { companyName, foeArmy } from './army';
import type { ArmySetup, SquadSetup } from './battle/types';

/**
 * The region: the city's neighbours, and where each rival city stands toward
 * it. Pure rules on plain state; the city calls them at each dawn and after
 * each contest.
 *
 * Every foe of a people is a neighbour: a rival city, or a band with no city.
 * Both grow while they are left alone, and both are met in contests (see
 * `core/contest.ts`). Only a city has a standing.
 *
 * Standing runs from -100 to 100. A rival is brought into the player's orbit
 * by a contest won that takes its standing to 100, and what holds it there is
 * the way that contest was won. Between rounds standing drifts toward the city
 * that is greater in what the rival values, but drifting alone never brings a
 * city in: the matter has to be forced.
 */

/** Standing at which a rival enters the player's orbit, and below which it leaves again. */
export const ORBIT = 100;
export const ORBIT_KEEP = 60;
/** How far the city can pull a rival, or lose it, without a contest. */
export const DRIFT_MOST = 60;
export const DRIFT_LEAST = -60;
/** At or below this a rival is an enemy. At or above the other it is respectful. */
export const ENEMY_AT = -40;
export const RESPECT_AT = 25;

/** What a contest lost to a rival, or given up, costs with it. */
export const LOST = -10;
/** What any lost battle costs with every city held by fear. */
export const FEAR_SHAKEN = -25;
/** What a city held by fear slips each dawn the player's host could not face it, and the share of its strength that host must have. */
export const FEAR_SLIP = 4;
export const FEAR_NEEDS = 0.5;
/** Standing moved each dawn for each point the city is ahead in what a rival values, and the most in a dawn. */
export const DRIFT_RATE = 0.5;
export const DRIFT_STEP = 3;

/** A neighbour left alone grows: every so many rounds its host gains a rank, to a limit. A defeat in arms sets a city back. */
export const GROW_DAYS = 8;
export const MAX_GROWN = 3;
/** What each time it has grown adds to a neighbour's weight. */
export const GROWN_WEIGHT = 1.5;
/** A neighbour's strength in an aspect is its weight times one of these: the first for the two things it values, the second for the rest. */
export const STRONG = 1.3;
export const WEAK = 0.8;

/** The share of its prize a city in orbit sends each dawn, by what holds it. */
export const TRIBUTE: Readonly<Record<Hold, number>> = { arms: 0.15, terms: 0.12, awe: 0.08 };
/** Favour a dawn, for each point of its renown, from a city held by admiration. */
export const ADMIRERS_FAVOUR = 2;

export interface RivalState {
  /** From -100 to 100. */
  standing: number;
  /** What holds it, while it is in the player's orbit. */
  hold: Hold | null;
  /** How many times it has grown. */
  grown: number;
  /** The round at whose dawn it next grows. Set when it first shows itself; 0 until then. */
  growAt: number;
}

/** How often the city has met a neighbour, and how those contests went. Giving way is a loss. */
export interface Tally {
  met: number;
  won: number;
  lost: number;
}

export interface RegionState {
  /** The round the city is in: always `state.round.no`. */
  day: number;
  rivals: Record<string, RivalState>;
  /** By foe id: every neighbour the city has met. */
  tally: Record<string, Tally>;
  /** Every rival is in the player's orbit, and the city has been told so. */
  hegemony: boolean;
}

export function newRegion(heritage: Heritage, day = 1): RegionState {
  const rivals: Record<string, RivalState> = {};
  for (const r of heritage.rivalList) rivals[r.id] = { standing: r.standing, hold: null, grown: 0, growAt: 0 };
  return { day, rivals, tally: {}, hegemony: false };
}

export function tierOf(st: Pick<RivalState, 'standing' | 'hold'>): Tier {
  if (st.hold) return 'orbit';
  if (st.standing <= ENEMY_AT) return 'enemy';
  return st.standing >= RESPECT_AT ? 'respectful' : 'rival';
}

/** How great a neighbour is now, on the scale of a city's aspects. */
export function weightOf(def: { weight: number }, st: Pick<RivalState, 'grown'>): number {
  return def.weight + GROWN_WEIGHT * st.grown;
}

/** How great the player's city looks to a rival: the mean of the two things it values. */
export function regardOf(def: RivalDef, aspects: Readonly<Record<AspectId, number>>): number {
  const [a, b] = TEMPERS[def.temper].values;
  return (aspects[a] + aspects[b]) / 2;
}

/**
 * How far a rival's standing moves at the next dawn by what the city is,
 * with no contest fought. Toward the player when the city is the greater in
 * what the rival values. It stops short of the orbit on the way up and of
 * open war on the way down, and a city held in peace is slow to lose.
 */
export function driftOf(def: RivalDef, st: RivalState, aspects: Readonly<Record<AspectId, number>>): number {
  const raw = Math.max(-DRIFT_STEP, Math.min(DRIFT_STEP, DRIFT_RATE * (regardOf(def, aspects) - weightOf(def, st))));
  if (st.hold) return raw >= 0 ? Math.min(raw, ORBIT - st.standing) : st.hold === 'arms' ? raw : raw / 2;
  if (raw >= 0) return Math.min(raw, Math.max(0, DRIFT_MOST - st.standing));
  return Math.max(raw, Math.min(0, DRIFT_LEAST - st.standing));
}

/**
 * What a contest won this way is worth with this rival: what the way is worth
 * in standing, as its temper takes the way it would be held. A city is met one
 * round in three at most, so each meeting has to count.
 */
export function swayOf(def: RivalDef, brings: Pick<Brings, 'standing' | 'hold'>): number {
  return brings.standing * TEMPERS[def.temper].sway[brings.hold];
}

export interface Shift {
  before: number;
  after: number;
  /** It came into the player's orbit by this. */
  entered: boolean;
  /** It left the player's orbit by this. */
  left: boolean;
}

function settle(st: RivalState, before: number, hold: Hold | null): Shift {
  st.standing = Math.max(-100, Math.min(ORBIT, st.standing));
  const was = st.hold !== null;
  if (!was && hold && st.standing >= ORBIT) st.hold = hold;
  if (was && st.standing < ORBIT_KEEP) st.hold = null;
  return { before, after: st.standing, entered: !was && st.hold !== null, left: was && st.hold === null };
}

/** The player has bested this rival in a contest, and it is reckoned as won this way: it is held as the way holds what it wins. */
export function won(def: RivalDef, st: RivalState, brings: Pick<Brings, 'standing' | 'hold'>, day: number): Shift {
  const before = st.standing;
  st.standing += swayOf(def, brings);
  if (brings.hold === 'arms') {
    // A city that has buried its soldiers is years in raising more.
    st.grown = Math.max(0, st.grown - 1);
    st.growAt = day + GROW_DAYS;
  }
  return settle(st, before, brings.hold);
}

/** The player has lost a contest to this rival, or given way to it. */
export function lost(st: RivalState): Shift {
  const before = st.standing;
  st.standing += LOST;
  // Whatever held it, a city that has beaten its master is its own again.
  if (st.hold) st.standing = Math.min(st.standing, ORBIT_KEEP - 1);
  return settle(st, before, null);
}

/** A change to standing that is not a contest with this rival. */
export function nudge(st: RivalState, by: number): Shift {
  const before = st.standing;
  st.standing += by;
  return settle(st, before, null);
}

// -------------------------------------------------------------- neighbours

/** Whether a neighbour is a rival city or a band with no city. */
export function kindOf(heritage: Heritage, foeId: string): 'city' | 'band' {
  return heritage.rivals[foeId] ? 'city' : 'band';
}

/** How many times a band has grown by a round: it grows every `GROW_DAYS` rounds from the first, to the limit. */
export function bandGrown(round: number): number {
  return Math.min(MAX_GROWN, Math.max(0, Math.floor((round - 1) / GROW_DAYS)));
}

/** The two things a neighbour is strong in: a city's are its temper's, a band's its own. */
export function valuesOf(heritage: Heritage, foeId: string): readonly [AspectId, AspectId] {
  const rival = heritage.rivals[foeId];
  if (rival) return TEMPERS[rival.temper].values;
  return heritage.bands[foeId]?.values ?? ['might', 'plenty'];
}

/** A neighbour's strength in each aspect, from its weight now and the two things it is strong in. */
export function strengthsOf(weight: number, values: readonly AspectId[]): Record<AspectId, number> {
  const out = {} as Record<AspectId, number>;
  for (const a of ASPECTS) out[a] = weight * (values.includes(a) ? STRONG : WEAK);
  return out;
}

/**
 * How hard a neighbour is to move without a fight: by awe, how sure it is of
 * its own gods; by terms, how firmly it is held to what it came for. The same
 * figures its host carries onto the field.
 */
export function earOf(foe: FoeDef, grown: number, way: 'awe' | 'terms'): number {
  return (way === 'awe' ? (foe.faith ?? 0) : (foe.order ?? 0)) + grown;
}

/** How a neighbour answers a way's own trial when it is proud of what the way throws, and when it is not. */
export const PLAIN = 1.1, PROUD = 1.3;

/** How sure of itself a neighbour is: the mean of its two ears. */
export function firmnessOf(f: Pick<NeighbourFigures, 'ear'>): number {
  return (f.ear.awe + f.ear.terms) / 2;
}

/**
 * What a neighbour sets against a way's own trial: nothing by arms, where the
 * battle answers; its ear for song or for talk; or how sure of itself it is,
 * the more so when the way throws what it is proud of.
 */
export function resistanceOf(answers: Answers, f: NeighbourFigures): number {
  switch (answers.kind) {
    case 'host':
      return 0;
    case 'ear':
      return f.ear[answers.ear];
    case 'pride':
      return firmnessOf(f) * (answers.aspect !== null && f.values.includes(answers.aspect) ? PROUD : PLAIN);
  }
}

/** The host a neighbour sends now: its pack's host, a rank better for each time it has grown, and as much surer of itself. */
export function hostOf(heritage: Heritage, foeId: string, grown: number): ArmySetup {
  const foe = heritage.foes[foeId];
  if (!foe) throw new Error(`${heritage.id} has no neighbour ${foeId}`);
  const base = foeArmy(foe);
  if (grown <= 0) return base;
  const top = VETERANCY.length - 1;
  return { ...base, faith: base.faith + grown, order: base.order + grown, squads: base.squads.map((q) => ({ ...q, rank: Math.min(top, q.rank + grown) })) };
}

/** How a neighbour is named inside a sentence: a city's name, with a leading "The " lowered ("the Landing"), or what a band is called. */
export function themOf(heritage: Heritage, foeId: string): string {
  const rival = heritage.rivals[foeId];
  if (rival) return rival.city.replace(/^The /, 'the ');
  return heritage.bands[foeId]?.called ?? heritage.foes[foeId]?.name ?? foeId;
}

/** What a neighbour is now, as a contest reads it. */
export interface NeighbourFigures {
  kind: 'city' | 'band';
  grown: number;
  /** Its base weight and what growing has added. */
  weight: number;
  values: readonly [AspectId, AspectId];
  strengths: Record<AspectId, number>;
  ear: { awe: number; terms: number };
}

/** A neighbour as it stands in a round: a city by its own state, a band by the round. */
export function figuresOf(heritage: Heritage, region: RegionState, foeId: string, round: number): NeighbourFigures {
  const rival = heritage.rivals[foeId], band = heritage.bands[foeId], foe = heritage.foes[foeId];
  if (!foe) throw new Error(`${heritage.id} has no neighbour ${foeId}`);
  const grown = rival ? (region.rivals[foeId]?.grown ?? 0) : bandGrown(round);
  const weight = weightOf(rival ?? band ?? { weight: 0 }, { grown });
  const values = valuesOf(heritage, foeId);
  return { kind: rival ? 'city' : 'band', grown, weight, values, strengths: strengthsOf(weight, values), ear: { awe: earOf(foe, grown, 'awe'), terms: earOf(foe, grown, 'terms') } };
}

/** What a city in the player's orbit sends at each dawn, at the rates written for a five-minute day. */
export function tributeOf(foe: FoeDef, hold: Hold): Bundle {
  const out: Bundle = {};
  for (const r of RESOURCES) {
    const n = Math.round((foe.prize[r] ?? 0) * TRIBUTE[hold]) + (r === 'favour' && hold === 'awe' ? ADMIRERS_FAVOUR * foe.renown : 0);
    if (n > 0) out[r] = n;
  }
  return out;
}

/**
 * The company a city in the player's orbit lends when the player's heralds
 * call on it: its first company of foot, in its own people's arms and at its
 * own rank. It stands in the reserve unless there is no room there.
 */
export function lentBy(heritage: Heritage, def: RivalDef, st: Pick<RivalState, 'grown'>): Omit<SquadSetup, 'sector'> | null {
  const foe = heritage.foes[def.id];
  if (!foe) return null;
  const theirs = heritageOf(foe.heritage);
  const pick = foe.squads.find(([unit]) => !isPeaceful(theirs.units[unit].stats) && theirs.units[unit].stats.crew <= 1 && theirs.units[unit].stats.range <= 0);
  if (!pick) return null;
  const [unit, , rank] = pick;
  return {
    unit, men: theirs.units[unit].stats.men, rank: Math.min(VETERANCY.length - 1, (rank ?? 0) + st.grown),
    heritage: foe.heritage, arms: foe.arms, ally: def.id, name: `${companyName(theirs, { unit, no: 1 }).replace(/^1st /, '')} of ${def.city}`,
  };
}

/** What a host is worth, counted company by company as the battle counts it. */
export function worthOf(setup: ArmySetup): number {
  let sum = 0;
  for (const q of setup.squads) {
    const arms = q.arms ?? setup.arms;
    sum += unitWorth(heritageOf(q.heritage ?? setup.heritage).units[q.unit], (t) => arms.includes(t), q.rank, q.men);
  }
  return sum;
}
