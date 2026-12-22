import type { HeritageId } from './heritage';
import type { Bundle } from './resources';
import type { TechId } from './techs';

/**
 * The host: eight kinds of company.
 *
 * Like the building lineages, these are slots that every heritage fills with
 * its own people. The `shock` slot is axemen in the Land of Two Rivers and
 * swordsmen on the Aegean; the `cart` slot is a four-wheeled battle wagon
 * behind onagers in one and a two-horse chariot in the other. The simulation
 * and the interface speak of slots; names, numbers and looks come from a pack.
 *
 * Six of the eight are soldiers, raised by Warfare. The other two are how a
 * city that has put itself into something else takes the same field (section
 * 11.6 of the plan): `priest` is raised by Faith & Culture and takes an
 * enemy's nerve without touching him; `envoy` is raised by Statecraft and
 * holds an enemy company in talk.
 */
export const UNIT_IDS = ['spear', 'skirmish', 'shock', 'archer', 'cart', 'guard', 'priest', 'envoy'] as const;
export type UnitId = (typeof UNIT_IDS)[number];
/** The kinds that come to fight. */
export const SOLDIER_IDS: readonly UnitId[] = ['spear', 'skirmish', 'shock', 'archer', 'cart', 'guard'];

export type MissileKind = 'javelin' | 'stone' | 'arrow';

/** The numbers a company fights with. Distances in metres, times in seconds. */
export interface UnitStats {
  /** People under arms in a full company. */
  men: number;
  /** How many stand abreast. */
  files: number;
  /** Metres between files, and between ranks. */
  gap: number;
  depth: number;
  /** Marching and running speed. */
  speed: number;
  run: number;
  attack: number;
  defence: number;
  /** What a missile has to get through: 1 is bare skin. */
  armour: number;
  morale: number;
  /** Multiplies its attack for the first moments after a charge goes home. */
  charge: number;
  /** The share of a charge's shock it turns aside, standing in order and facing it. */
  brace: number;
  /** Missiles: how far, how hard, how often and how many. Range 0 is none. */
  range: number;
  shot: number;
  reload: number;
  ammo: number;
  /** Men struck down by each cart that drives into an unready company. */
  impact: number;
  /** Fights in open order: hard to hit with missiles, and gives ground rather than stand. */
  loose: boolean;
  /** How close it lets heavy troops come before it gives ground. */
  evade: number;
  /** Men to a vehicle: 1 is men on foot. */
  crew: number;
  /** Nerve a second it takes from the company it sings at, at full strength and at the edge of its voice. 0 is none. */
  awe: number;
  /** How far its voice carries, in metres. */
  sway: number;
  /** Nerve a second it gives back to every company of its own side that can hear it. */
  calm: number;
  /** Seconds it can hold an enemy company in talk. 0 cannot. `ammo` is how many times. */
  parley: number;
  /** Nerve a second it talks out of a company it is holding. */
  talk: number;
  /** Nerve a company loses for each of these it strikes down. */
  sacred: number;
  /** Multipliers against particular kinds, in melee. */
  vs: Partial<Record<UnitId, number>>;
}

/** What a discovery does for a kind of company once the city knows it. */
export interface UnitUpgrade {
  tech: TechId;
  /** Said in the war council. */
  text: string;
  /** Added to the stats (multipliers in `vs` are replaced). */
  add: Partial<Omit<UnitStats, 'loose' | 'vs' | 'crew'>>;
}

export interface UnitDef {
  id: UnitId;
  /** "Spearmen": a company of them. */
  name: string;
  /** "spearman". */
  one: string;
  text: string;
  missile?: MissileKind;
  /** Discoveries the city must have made to muster it. */
  needs: readonly TechId[];
  /** Goods paid to muster a full company. */
  cost: Bundle;
  /** Seconds of drill before a new company can take the field. */
  drill: number;
  stats: UnitStats;
  upgrades: readonly UnitUpgrade[];
}

const NONE = { range: 0, shot: 0, reload: 0, ammo: 0, impact: 0, loose: false, evade: 0, crew: 1, awe: 0, sway: 0, calm: 0, parley: 0, talk: 0, sacred: 0, vs: {} } as const;

/**
 * The six kinds as every heritage starts from them. A pack names them and may
 * lean a few numbers its own way; it never changes what a kind is for.
 *
 * What beats what: spears stop carts; carts run down skirmishers and archers;
 * archers wear down men without shields; shock troops cut through spears; the
 * guard beats anything it can reach, and there is never much of it.
 *
 * Priests and envoys beat nobody. Priests take the nerve of whoever walks
 * toward them, most of all in the last few paces, and a company that loses
 * its nerve that way kneels where a beaten one would run. What gets at them
 * is whatever does not have to walk: stones, arrows, and carts.
 */
export const BASE_STATS: Readonly<Record<UnitId, UnitStats>> = {
  spear: { ...NONE, men: 16, files: 8, gap: 0.95, depth: 1.15, speed: 2.0, run: 3.6, attack: 9, defence: 10, armour: 1.15, morale: 68, charge: 1.15, brace: 0.55, vs: { cart: 1.6 } },
  skirmish: { ...NONE, men: 10, files: 5, gap: 1.9, depth: 1.7, speed: 2.9, run: 4.8, attack: 5, defence: 5, armour: 1, morale: 50, charge: 1, brace: 0, range: 15, shot: 1.2, reload: 3.2, ammo: 6, loose: true, evade: 9 },
  shock: { ...NONE, men: 12, files: 6, gap: 1.05, depth: 1.2, speed: 2.2, run: 4.2, attack: 15, defence: 10, armour: 1, morale: 80, charge: 1.45, brace: 0.2, vs: { spear: 1.5 } },
  archer: { ...NONE, men: 10, files: 5, gap: 1.3, depth: 1.3, speed: 2.1, run: 3.8, attack: 4, defence: 5, armour: 1, morale: 54, charge: 1, brace: 0, range: 36, shot: 1.15, reload: 3.4, ammo: 12, evade: 7 },
  cart: { ...NONE, men: 6, files: 3, gap: 4.2, depth: 4, speed: 4.6, run: 7.6, attack: 7, defence: 8, armour: 1.6, morale: 74, charge: 1, brace: 0.25, impact: 1.25, crew: 2 },
  guard: { ...NONE, men: 12, files: 6, gap: 1.0, depth: 1.15, speed: 2.0, run: 3.6, attack: 15, defence: 15, armour: 2.3, morale: 92, charge: 1.25, brace: 0.6, vs: { cart: 1.3 } },
  priest: { ...NONE, men: 8, files: 4, gap: 1.5, depth: 1.6, speed: 1.7, run: 3.0, attack: 1, defence: 3, armour: 1, morale: 96, charge: 1, brace: 0, awe: 1.2, sway: 30, calm: 0.3, sacred: 3 },
  envoy: { ...NONE, men: 6, files: 3, gap: 1.6, depth: 1.6, speed: 2.6, run: 4.4, attack: 2, defence: 4, armour: 1, morale: 84, charge: 1, brace: 0, parley: 11, talk: 1.4, ammo: 2, sacred: 5 },
};

/** A kind that does not fight: it sings, or it talks. */
export const isPeaceful = (s: Pick<UnitStats, 'awe' | 'parley'>): boolean => s.awe > 0 || s.parley > 0;

/** A pack's entry for one kind: everything but the numbers, which it may adjust. */
export type UnitSpec = Omit<UnitDef, 'id' | 'stats' | 'upgrades'> & {
  /** Added to the base numbers for this kind. */
  lean?: Partial<Omit<UnitStats, 'loose' | 'vs' | 'crew'>>;
  upgrades?: readonly UnitUpgrade[];
};

export function defineUnits(specs: Record<UnitId, UnitSpec>): UnitDef[] {
  return UNIT_IDS.map((id) => {
    const { lean, upgrades, ...rest } = specs[id];
    const stats = addStats({ ...BASE_STATS[id], vs: { ...BASE_STATS[id].vs } }, lean);
    return { ...rest, id, stats, upgrades: upgrades ?? [] };
  });
}

function addStats(stats: UnitStats, add: UnitUpgrade['add'] | undefined): UnitStats {
  if (!add) return stats;
  const out = stats as unknown as Record<string, number>;
  for (const [k, v] of Object.entries(add)) out[k] = (out[k] ?? 0) + (v as number);
  return stats;
}

// ----------------------------------------------------------------- veterancy

/**
 * Veterancy: what a company has learned by living through battles. It belongs
 * to the company, so recruits who fill its gaps thin it out.
 */
export const VETERANCY = [
  { name: 'Recruits', xp: 0 },
  { name: 'Seasoned', xp: 10 },
  { name: 'Veterans', xp: 26 },
  { name: 'Elite', xp: 50 },
  { name: 'Legendary', xp: 85 },
] as const;

export const TOP_RANK = VETERANCY.length - 1;

/** A company's rank, 0 for recruits. */
export function rankOf(xp: number): number {
  let rank = 0;
  for (let i = 1; i < VETERANCY.length; i++) if (xp >= VETERANCY[i].xp) rank = i;
  return rank;
}

/** Each rank fights this much better, hand to hand and at range. */
export const RANK_SKILL = 0.05;
/** Each rank stands this much longer. */
export const RANK_MORALE = 5;
/** Each rank of a company that sings or talks is heard this much better. */
export const RANK_VOICE = 0.08;

/**
 * The numbers a company of a kind fights with, given what its city has
 * discovered and how much it has been through.
 */
export function unitStats(def: UnitDef, knows: (tech: TechId) => boolean, rank = 0): UnitStats {
  const stats: UnitStats = { ...def.stats, vs: { ...def.stats.vs } };
  for (const u of def.upgrades) if (knows(u.tech)) addStats(stats, u.add);
  const skill = 1 + RANK_SKILL * rank;
  stats.attack *= skill;
  stats.defence *= skill;
  stats.shot *= 1 + (RANK_SKILL * rank) / 2;
  // A voice the enemy has heard of carries further than it sounds.
  stats.awe *= 1 + RANK_VOICE * rank;
  stats.talk *= 1 + RANK_VOICE * rank;
  stats.morale += RANK_MORALE * rank;
  return stats;
}

/** A rough measure of what a company is worth in a fight, for comparing armies. */
export function unitWorth(def: UnitDef, knows: (tech: TechId) => boolean, rank: number, men: number): number {
  const s = unitStats(def, knows, rank);
  const melee = (s.attack + s.defence) / 20;
  const missiles = s.range > 0 ? (s.shot * s.ammo * Math.sqrt(s.range)) / 48 : 0;
  const shock = s.impact * 1.3;
  const voice = (s.awe * s.sway) / 55 + (s.talk * s.parley * s.ammo) / 45;
  const staying = (s.morale / 70) * (0.75 + s.armour / 4);
  const share = men / Math.max(1, s.men);
  return (melee + missiles + shock + voice) * staying * s.men * share * (s.crew > 1 ? 1.5 : 1);
}

// --------------------------------------------------------------------- foes

export type Sector = 'skirmish' | 'left' | 'centre' | 'right' | 'reserve';
export const SECTORS: readonly Sector[] = ['skirmish', 'left', 'centre', 'right', 'reserve'];
/** How many companies each part of the line has room for. */
export const SECTOR_ROOM: Readonly<Record<Sector, number>> = { skirmish: 3, left: 2, centre: 3, right: 2, reserve: 2 };
export const SECTOR_NAME: Readonly<Record<Sector, string>> = { skirmish: 'Skirmish line', left: 'Left wing', centre: 'Centre', right: 'Right wing', reserve: 'Reserve' };

export type Wing = 'left' | 'centre' | 'right';
export const WINGS: readonly Wing[] = ['left', 'centre', 'right'];

/**
 * What a part of the line is told to do. `advance` goes at the enemy; `hold`
 * stands and lets them come, braced; `flank` swings wide and comes in from
 * the side, if nothing stops it on the way.
 */
export type Stance = 'advance' | 'hold' | 'flank';
export const STANCES: readonly Stance[] = ['advance', 'hold', 'flank'];
export const STANCE_INFO: Readonly<Record<Stance, { name: string; text: string }>> = {
  advance: { name: 'Advance', text: 'Go at them and charge home.' },
  hold: { name: 'Hold', text: 'Stand braced and let them come. Archers behind keep shooting.' },
  flank: { name: 'Flank', text: 'Swing wide and come in from the side. Best for fast troops; slow ones are caught on the way.' },
};

/** One company of an army someone else leads. `men` is for a company that is not at full strength. */
export type FoeSquad = readonly [unit: UnitId, sector: Sector, rank?: number, men?: number];

/**
 * An army to fight. Until there are rival cities on a map (Milestone M4), a
 * heritage lists the hosts its neighbours can put in the field, weakest first.
 */
export interface FoeDef {
  id: string;
  name: string;
  /** Who leads it and why it has come. */
  text: string;
  /** Whose soldiers these are: they fight in that heritage's gear. */
  heritage: HeritageId;
  /** The epoch in which it first shows itself. */
  epoch: number;
  squads: readonly FoeSquad[];
  stances: Readonly<Record<Wing, Stance>>;
  /** The discoveries its smiths have: these decide its soldiers' arms. */
  arms: readonly TechId[];
  /**
   * Its temper, on the scale of a city's aspects: how sure it is of its own
   * gods, and how firmly it is held to what it came for. A host sure of its
   * gods is hard to awe; one that is well held is hard to talk round. Left
   * out, both are what a city of its epoch would have.
   */
  faith?: number;
  order?: number;
  /** What beating it for the first time brings. Later wins bring a share. */
  prize: Bundle;
  renown: number;
}
