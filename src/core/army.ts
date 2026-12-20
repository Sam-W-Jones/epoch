import type { Heritage } from '../data/heritage';
import { heritageOf } from '../data/heritages';
import type { Bundle } from '../data/resources';
import type { TechId } from '../data/techs';
import { SECTORS, SECTOR_ROOM, rankOf, type FoeDef, type Sector, type Stance, type UnitDef, type UnitId, type Wing } from '../data/units';
import type { ArmySetup, BattleSetup, Verdict } from './battle/types';

/**
 * The city's army.
 *
 * Soldiers are people. A company takes its men out of the workforce for as
 * long as it stands, they go on eating, and the ones who do not come back from
 * a battle are gone from the city. What a company has learned belongs to the
 * company: recruits who fill its gaps thin it out.
 */

/** People who must stay out of the army whatever happens. */
export const MIN_CIVILIANS = 4;
/** Seconds of game time before an army that has fought can march again. */
export const ARMY_REST = 90;
/** Seconds for one wounded man of a company to return to the ranks. */
export const MEND_SECONDS = 9;
/** The share of a foe's prize that beating it again brings. */
export const REPEAT_PRIZE = 0.35;
/** How many companies an army has room for, all told. */
export const ARMY_ROOM = SECTORS.reduce((n, s) => n + SECTOR_ROOM[s], 0);

export interface Company {
  id: number;
  unit: UnitId;
  /** Its number among companies of its kind: the 2nd Spearmen. */
  no: number;
  /** Fit to fight. */
  men: number;
  /** Mending. They come back a man at a time. */
  wounded: number;
  xp: number;
  sector: Sector;
  /** Seconds of drill left before it can take the field. */
  drill: number;
  battles: number;
  kills: number;
  /** Seconds toward the next wounded man's return. */
  mend: number;
}

/** What is kept of the last battle: enough to watch it again and to read the report. */
export interface BattleRecord {
  setup: BattleSetup;
  foe: string;
  day: number;
  winner: 0 | 1 | -1;
  verdict: Verdict;
  /** Whether this was the first time the foe was beaten. */
  first: boolean;
  spoils: Bundle;
  renown: number;
  /** Companies that came out of it a rank higher, as `[company id, new rank]`. */
  promoted: [number, number][];
  /** Names of companies that did not come out of it at all. */
  lost: string[];
}

export interface ArmyState {
  seq: number;
  companies: Company[];
  stances: Record<Wing, Stance>;
  renown: number;
  /** How many times each foe has been beaten. */
  beaten: Record<string, number>;
  /** Battles fought, won or lost. */
  fought: number;
  /** The game time at which the army can next march. */
  restUntil: number;
  last: BattleRecord | null;
}

export function newArmy(): ArmyState {
  return { seq: 1, companies: [], stances: { left: 'advance', centre: 'advance', right: 'advance' }, renown: 0, beaten: {}, fought: 0, restUntil: 0, last: null };
}

/** Everyone under arms, fit or mending. */
export function soldiersOf(army: ArmyState): number {
  let n = 0;
  for (const c of army.companies) n += c.men + c.wounded;
  return n;
}

export function isReady(c: Company): boolean {
  return c.drill <= 0 && c.men > 0;
}

const ORDINALS = ['', '1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', '10th', '11th', '12th'];

export function companyName(heritage: Heritage, c: Pick<Company, 'unit' | 'no'>): string {
  return `${ORDINALS[c.no] ?? `${c.no}th`} ${heritage.units[c.unit].name}`;
}

/** Only troops with something to throw stand out in front. */
export function canStand(def: UnitDef, sector: Sector): boolean {
  return sector !== 'skirmish' || def.stats.range > 0;
}

/** Places left in a part of the line. */
export function roomIn(army: ArmyState, sector: Sector, except = -1): number {
  let used = 0;
  for (const c of army.companies) if (c.sector === sector && c.id !== except) used++;
  return SECTOR_ROOM[sector] - used;
}

/** Where each kind would rather stand, best first. */
const POSTS: Readonly<Record<UnitId, readonly Sector[]>> = {
  spear: ['centre', 'left', 'right', 'reserve'],
  skirmish: ['skirmish', 'reserve', 'left', 'right', 'centre'],
  shock: ['right', 'left', 'centre', 'reserve'],
  archer: ['reserve', 'skirmish', 'centre', 'left', 'right'],
  cart: ['right', 'left', 'reserve', 'centre'],
  guard: ['centre', 'reserve', 'right', 'left'],
};

/** The best place with room for a new company of a kind, or null if the army is full. */
export function firstPost(army: ArmyState, unit: UnitId): Sector | null {
  for (const s of POSTS[unit]) if (roomIn(army, s) > 0) return s;
  return null;
}

/** The lowest number no company of this kind is using. */
export function nextNo(army: ArmyState, unit: UnitId): number {
  for (let no = 1; ; no++) if (!army.companies.some((c) => c.unit === unit && c.no === no)) return no;
}

/** The city's army as it would take the field now: every company that is drilled and has men. */
export function fieldArmy(heritage: Heritage, army: ArmyState, arms: readonly TechId[]): ArmySetup {
  return {
    heritage: heritage.id,
    name: 'Your host',
    stances: { ...army.stances },
    arms,
    squads: army.companies.filter(isReady).map((c) => ({ unit: c.unit, men: c.men, rank: rankOf(c.xp), sector: c.sector, company: c.id, name: companyName(heritage, c) })),
  };
}

/** A foe's army, at full strength. */
export function foeArmy(foe: FoeDef): ArmySetup {
  const heritage = heritageOf(foe.heritage);
  const count: Partial<Record<UnitId, number>> = {};
  return {
    heritage: foe.heritage,
    name: foe.name,
    stances: { ...foe.stances },
    arms: foe.arms,
    squads: foe.squads.map(([unit, sector, rank, men]) => {
      const no = (count[unit] = (count[unit] ?? 0) + 1);
      const full = heritage.units[unit].stats.men;
      return { unit, men: Math.min(full, men ?? full), rank: rank ?? 0, sector, name: companyName(heritage, { unit, no }) };
    }),
  };
}

/** A seed for the next battle: the same city fighting the same foe again gets a different day. */
export function battleSeed(citySeed: number, fought: number, foeIndex: number): number {
  let h = (citySeed ^ 0x9e3779b9) >>> 0;
  h = Math.imul(h ^ (fought + 1), 0x85ebca6b) >>> 0;
  h = Math.imul(h ^ (h >>> 13) ^ (foeIndex + 1), 0xc2b2ae35) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
}
