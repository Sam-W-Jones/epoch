import type { HeritageId } from '../../data/heritage';
import type { TechId } from '../../data/techs';
import type { MissileKind, Sector, Stance, UnitId, Wing } from '../../data/units';

/**
 * A battle is simulated first and played back afterwards. `simulate` takes a
 * setup and returns a log; the renderer animates the log and never asks the
 * simulation anything. The same setup always gives the same log, so a battle
 * can be watched again from nothing but its setup.
 */

/** One company as it takes the field. */
export interface SquadSetup {
  unit: UnitId;
  men: number;
  /** Veterancy, 0 for recruits. */
  rank: number;
  sector: Sector;
  /** The company of the city's army this is, when it is one. */
  company?: number;
  name?: string;
  /** An allied company: the rival city that lent it. It fights in its own people's arms. */
  ally?: string;
  /** Its people and its arms, where they are not the host's own. */
  heritage?: HeritageId;
  arms?: readonly TechId[];
}

export interface ArmySetup {
  heritage: HeritageId;
  name: string;
  squads: SquadSetup[];
  stances: Record<Wing, Stance>;
  /** The discoveries that decide how its soldiers are armed. */
  arms: readonly TechId[];
  /**
   * What stands behind the host that is not on the field: how much the city
   * that sent it believes, and how well it is ruled. On the scale of a city's
   * aspects. A host's singers are as strong as its faith is greater than the
   * faith of those who hear them; its envoys, as its order is.
   */
  faith: number;
  order: number;
}

export interface BattleSetup {
  seed: number;
  /** Side 0 deploys in the west and faces east; side 1 faces it. */
  sides: [ArmySetup, ArmySetup];
}

/** The ground a battle is fought on, in metres from its middle. */
export const FIELD = { halfX: 54, halfZ: 40 } as const;

/** What a company is doing, as the log records it. */
export const S = {
  stand: 0, march: 1, charge: 2, melee: 3, shoot: 4, evade: 5, wheel: 6, rout: 7, off: 8, dead: 9, cheer: 10,
  /** Singing at the enemy. */
  chant: 11,
  /** Its nerve gone to the singers: arms laid down, out of the fight, and nobody's enemy. */
  kneel: 12,
  /** Standing in talk: an envoy company, or the company it is holding. */
  parley: 13,
  /** Going home in good order, talked out of the fight or under terms. */
  depart: 14,
} as const;
export type SquadState = (typeof S)[keyof typeof S];

/** What never changes about a company during the battle. */
export interface SquadInfo {
  side: 0 | 1;
  unit: UnitId;
  heritage: HeritageId;
  name: string;
  rank: number;
  sector: Sector;
  company?: number;
  /** The rival city that lent it, for an allied company. */
  ally?: string;
  /** Men when the battle began, and in a full company. */
  men: number;
  full: number;
  morale: number;
  files: number;
  gap: number;
  depth: number;
  crew: number;
  missile?: MissileKind;
  arms: readonly TechId[];
}

export type Phase = 'deploy' | 'skirmish' | 'clash' | 'break' | 'pursuit' | 'chant' | 'kneel' | 'parley' | 'terms';
export const PHASE_NAME: Readonly<Record<Phase, string>> = {
  deploy: 'The lines are drawn', skirmish: 'Skirmish', clash: 'The clash', break: 'The line breaks', pursuit: 'Pursuit',
  chant: 'The singing begins', kneel: 'They kneel', parley: 'A parley', terms: 'Terms',
};

export type HitSide = 'front' | 'flank' | 'rear';

export type BattleEvent =
  | { t: number; type: 'phase'; phase: Phase }
  /** Missiles leave `from` and come down on `to` after `flight` seconds. */
  | { t: number; type: 'volley'; from: number; to: number; kind: MissileKind; n: number; flight: number }
  /** A charge goes home. */
  | { t: number; type: 'impact'; from: number; to: number; side: HitSide; cart: boolean }
  | { t: number; type: 'rout'; squad: number }
  /** A company's nerve goes to the singers, and it lays down its arms. */
  | { t: number; type: 'kneel'; squad: number }
  /** Envoys `from` stop company `to` and talk; `ends` when they are done, one way or another. */
  | { t: number; type: 'parley'; from: number; to: number }
  | { t: number; type: 'parted'; from: number; to: number }
  /** A company turns for home in good order. */
  | { t: number; type: 'depart'; squad: number }
  /** `side` offers terms and they are taken: the day is over without a rout. */
  | { t: number; type: 'terms'; side: 0 | 1 }
  | { t: number; type: 'rally'; squad: number }
  /** A broken company gets clear of the field. */
  | { t: number; type: 'left'; squad: number }
  | { t: number; type: 'end'; winner: 0 | 1 | -1 };

/** Numbers recorded for each company in each frame, in this order. */
export const FRAME = { x: 0, z: 1, heading: 2, men: 3, morale: 4, state: 5, target: 6, size: 7 } as const;

export interface SquadResult {
  /** Men at the start, and still with the standards at the end. */
  men: number;
  standing: number;
  dead: number;
  /** Carried off the field alive: they return in time. */
  wounded: number;
  /** Casualties it inflicted. */
  kills: number;
  /** Men of companies it sang or talked out of the fight. */
  turned: number;
  routed: boolean;
  /** What became of it. */
  fate: Fate;
  xp: number;
}

/**
 * How a company's day ended: still with its standard, run from the field,
 * on its knees, gone home in good order, or no longer a company.
 */
export type Fate = 'stood' | 'routed' | 'knelt' | 'withdrew' | 'destroyed';

export interface SideResult {
  men: number;
  standing: number;
  dead: number;
  wounded: number;
  /** Companies that ran, that knelt, and that went home. */
  routed: number;
  knelt: number;
  withdrew: number;
}

/**
 * What decided the day: the loser was broken by arms, won over by awe, or
 * came to terms. A draw is decided by nothing.
 */
export type Ending = 'arms' | 'awe' | 'terms' | 'none';

export type Verdict = 'crushing' | 'clear' | 'hard' | 'pyrrhic' | 'draw';

export interface BattleResult {
  winner: 0 | 1 | -1;
  /** How the winner came out of it. */
  verdict: Verdict;
  ending: Ending;
  /** Seconds from the first horn to the last man leaving. */
  time: number;
  squads: SquadResult[];
  sides: [SideResult, SideResult];
}

export interface BattleLog {
  setup: BattleSetup;
  squads: SquadInfo[];
  /** Seconds between frames. */
  frameTime: number;
  /** One per frame: FRAME.size numbers for each company. */
  frames: Float32Array[];
  events: BattleEvent[];
  result: BattleResult;
}
