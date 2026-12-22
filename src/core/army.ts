import type { Heritage } from '../data/heritage';
import { heritageOf } from '../data/heritages';
import type { TechId } from '../data/techs';
import { SECTORS, SECTOR_ROOM, SOLDIER_IDS, rankOf, type FoeDef, type Sector, type Stance, type UnitDef, type UnitId, type Wing } from '../data/units';
import type { ArmySetup, BattleSetup, Ending, SquadSetup, Verdict } from './battle/types';

/**
 * The city's army.
 *
 * Soldiers are people. A company takes its men out of the workforce for as
 * long as it stands, they go on eating, and the ones who do not come back from
 * a battle are gone from the city. What a company has learned belongs to the
 * company: recruits who fill its gaps thin it out. A company is ready the
 * moment it is raised, and its wounded come back at the dawns that follow.
 */

/** People who must stay out of the army whatever happens. */
export const MIN_CIVILIANS = 4;
/** The share of a company's wounded, rounded up, who return to the ranks at each dawn. */
export const MEND_SHARE = 0.5;
/**
 * How much of what is at stake each way of winning brings home. Arms take all
 * of it. Terms are tribute: less, and nobody had to die for it. A neighbour
 * won over by awe gives what it chooses to, and gives the rest in other coin.
 */
export const SPOILS_SHARE: Readonly<Record<Ending, number>> = { arms: 1, terms: 0.7, awe: 0.45, none: 0 };
/** Favour for each point of a neighbour's weight, when it is won over by awe. */
export const AWE_FAVOUR = 4;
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
  battles: number;
  kills: number;
}

/** What is kept of a battle fought in a contest: enough to watch it again and to read the report. */
export interface BattleRecord {
  setup: BattleSetup;
  foe: string;
  /** The round it was fought in. */
  round: number;
  winner: 0 | 1 | -1;
  verdict: Verdict;
  /** What decided it. */
  ending: Ending;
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
  /** How many times each neighbour has been bested in a contest, by any way. */
  beaten: Record<string, number>;
  /** How each neighbour that has been bested was last bested. */
  how: Record<string, Ending>;
  /** Battles fought, won or lost. */
  fought: number;
}

export function newArmy(): ArmyState {
  return { seq: 1, companies: [], stances: { left: 'advance', centre: 'advance', right: 'advance' }, renown: 0, beaten: {}, how: {}, fought: 0 };
}

/** Everyone under arms, fit or mending. */
export function soldiersOf(army: ArmyState): number {
  let n = 0;
  for (const c of army.companies) n += c.men + c.wounded;
  return n;
}

/** A company with anyone fit to march in it. */
export function isReady(c: Company): boolean {
  return c.men > 0;
}

/** Can the city send its host out? Only soldiers march alone: singers and heralds go with them. */
export function canMarch(army: ArmyState): boolean {
  return army.companies.some((c) => isReady(c) && SOLDIER_IDS.includes(c.unit));
}

const ORDINALS = ['', '1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', '10th', '11th', '12th'];

/** A company's name, "1st Spearmen": a unit named with "The" ("The chorus") drops it, "1st Chorus". */
export function companyName(heritage: Heritage, c: Pick<Company, 'unit' | 'no'>): string {
  const name = heritage.units[c.unit].name;
  const bare = name.startsWith('The ') ? name.charAt(4).toUpperCase() + name.slice(5) : name;
  return `${ORDINALS[c.no] ?? `${c.no}th`} ${bare}`;
}

/** Only troops with something to throw stand out in front, and envoys, who go first to talk. */
export function canStand(def: UnitDef, sector: Sector): boolean {
  return sector !== 'skirmish' || def.stats.range > 0 || def.stats.parley > 0;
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
  priest: ['reserve', 'centre', 'left', 'right'],
  envoy: ['skirmish', 'reserve', 'centre', 'left', 'right'],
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

/** The city's army as it would take the field now: every company that has men fit to march. */
export function fieldArmy(heritage: Heritage, army: ArmyState, arms: readonly TechId[], faith: number, order: number, lent: readonly Omit<SquadSetup, 'sector'>[] = []): ArmySetup {
  const squads: SquadSetup[] = army.companies.filter(isReady).map((c) => ({ unit: c.unit, men: c.men, rank: rankOf(c.xp), sector: c.sector, company: c.id, name: companyName(heritage, c) }));
  // Allies stand where there is room for them, behind the line for preference, and stay at home if there is none.
  const used: Record<Sector, number> = { skirmish: 0, left: 0, centre: 0, right: 0, reserve: 0 };
  for (const c of army.companies) used[c.sector] += 1;
  for (const q of lent) {
    const sector = ALLY_POSTS.find((s) => used[s] < SECTOR_ROOM[s]);
    if (!sector) break;
    used[sector] += 1;
    squads.push({ ...q, sector });
  }
  return { heritage: heritage.id, name: 'Your host', stances: { ...army.stances }, arms, faith, order, squads };
}

/** Where a lent company stands, best first. */
const ALLY_POSTS: readonly Sector[] = ['reserve', 'centre', 'left', 'right'];

/** What a host believes and how it is ruled, when its pack does not say: about what a city of its epoch would have. */
export function foeTemper(epoch: number): number {
  return 2 + 3 * (epoch - 1);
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
    faith: foe.faith ?? foeTemper(foe.epoch),
    order: foe.order ?? foeTemper(foe.epoch),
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
