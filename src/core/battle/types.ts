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
}

export interface ArmySetup {
  heritage: HeritageId;
  name: string;
  squads: SquadSetup[];
  stances: Record<Wing, Stance>;
  /** The discoveries that decide how its soldiers are armed. */
  arms: readonly TechId[];
}

export interface BattleSetup {
  seed: number;
  /** Side 0 deploys in the west and faces east; side 1 faces it. */
  sides: [ArmySetup, ArmySetup];
}

/** The ground a battle is fought on, in metres from its middle. */
export const FIELD = { halfX: 54, halfZ: 40 } as const;

/** What a company is doing, as the log records it. */
export const S = { stand: 0, march: 1, charge: 2, melee: 3, shoot: 4, evade: 5, wheel: 6, rout: 7, off: 8, dead: 9, cheer: 10 } as const;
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

export type Phase = 'deploy' | 'skirmish' | 'clash' | 'break' | 'pursuit';
export const PHASE_NAME: Readonly<Record<Phase, string>> = {
  deploy: 'The lines are drawn', skirmish: 'Skirmish', clash: 'The clash', break: 'The line breaks', pursuit: 'Pursuit',
};

export type HitSide = 'front' | 'flank' | 'rear';

export type BattleEvent =
  | { t: number; type: 'phase'; phase: Phase }
  /** Missiles leave `from` and come down on `to` after `flight` seconds. */
  | { t: number; type: 'volley'; from: number; to: number; kind: MissileKind; n: number; flight: number }
  /** A charge goes home. */
  | { t: number; type: 'impact'; from: number; to: number; side: HitSide; cart: boolean }
  | { t: number; type: 'rout'; squad: number }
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
  routed: boolean;
  xp: number;
}

export interface SideResult {
  men: number;
  standing: number;
  dead: number;
  wounded: number;
  routed: number;
}

export type Verdict = 'crushing' | 'clear' | 'hard' | 'pyrrhic' | 'draw';

export interface BattleResult {
  winner: 0 | 1 | -1;
  /** How the winner came out of it. */
  verdict: Verdict;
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
