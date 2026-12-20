import { createStore } from 'zustand/vanilla';
import type { BattleRecord } from '../core/army';
import type { BattleLog } from '../core/battle/types';
import type { Realised } from '../core/fortune';
import type { Grade } from '../data/cards/types';
import type { TechId } from '../data/techs';

export interface Toast {
  id: number;
  text: string;
  tone: 'good' | 'bad' | 'plain';
}

/** Something a card has done, waiting to be read. */
export interface Report {
  id: number;
  day: number;
  card: string;
  option: number;
  grade: Grade;
  how: 'chosen' | 'struck';
  result: Realised;
}

/** A battle being watched. It is over, and its cost paid, before it is shown. */
export interface BattleShow {
  /** Counts up, so the field is laid out afresh even for the same battle. */
  id: number;
  log: BattleLog;
  record: BattleRecord;
  /** An old battle, watched again: nothing came of it this time. */
  again: boolean;
}

/**
 * What the interface needs that the city itself does not hold. `tick` changes
 * whenever the city has moved on enough to be worth redrawing; components read
 * the city directly when it does.
 */
export interface UiState {
  tick: number;
  selected: string | null;
  hover: string | null;
  /** `found` is the founding screen: whose city the next one will be. */
  panel: 'none' | 'epoch' | 'menu' | 'tech' | 'hand' | 'chronicle' | 'found' | 'war';
  /** The discovery in focus on the discoveries screen. */
  tech: TechId | null;
  toasts: Toast[];
  /** What the cards have done that the player has not yet read, oldest first. */
  reports: Report[];
  /** Stop the clock and lay out the hand whenever one is dealt at dawn. */
  pauseAtDawn: boolean;
  /** A line shown large across the screen for a few seconds. */
  banner: { title: string; text: string } | null;
  speed: number;
  fps: number;
  /** The battle on screen, if there is one. */
  battle: BattleShow | null;
}

export const ui = createStore<UiState>(() => ({
  tick: 0,
  selected: null,
  hover: null,
  panel: 'none',
  tech: null,
  toasts: [],
  reports: [],
  pauseAtDawn: true,
  banner: null,
  speed: 1,
  fps: 0,
  battle: null,
}));

export type FieldRate = 0 | 1 | 2 | 4;

/** What the interface can ask of a battle being played. */
export interface Transport {
  setRate(rate: FieldRate): void;
  seek(time: number): void;
  skip(): void;
  replay(): void;
  setFollow(on: boolean): void;
}

/** The battlefield's own clock, published a few times a second while a battle is watched. */
export interface FieldState {
  time: number;
  duration: number;
  rate: FieldRate;
  /** The battle has been watched to its end: time for the report. */
  report: boolean;
  /** The turn the battle has just taken, for a few seconds after it takes it. */
  caption: string | null;
  /** Time is dragging: the battle is being decided. */
  slow: boolean;
  /** The camera is keeping the fighting in view by itself. */
  follow: boolean;
  transport: Transport | null;
}

export const field = createStore<FieldState>(() => ({ time: 0, duration: 0, rate: 1, report: false, caption: null, slow: false, follow: true, transport: null }));
