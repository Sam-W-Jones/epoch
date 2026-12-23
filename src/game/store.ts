import { createStore } from 'zustand/vanilla';
import type { BattleRecord } from '../core/army';
import type { BattleLog } from '../core/battle/types';
import type { Economy } from '../core/city';
import type { ContestRecord, Telling } from '../core/contest';
import type { Realised } from '../core/fortune';
import type { Grade } from '../data/cards/types';
import type { ResourceId } from '../data/resources';
import type { TechId } from '../data/techs';

export interface Toast {
  id: number;
  text: string;
  tone: 'good' | 'bad' | 'plain';
}

/** Something a card has done, waiting to be read. */
export interface Report {
  id: number;
  /** The round it happened in. */
  day: number;
  card: string;
  option: number;
  grade: Grade;
  how: 'chosen' | 'struck';
  result: Realised;
}

/** A battle being watched: the one fought in today's contest. It is over, and its cost paid, before it is shown. */
export interface BattleShow {
  /** Counts up, so the field is laid out afresh even for the same battle. */
  id: number;
  log: BattleLog;
  record: BattleRecord;
}

/** How long the party the city sends is seen setting out before the outcome shows, in milliseconds of real time. */
export const MARCH_MS = 5000;
/** Where the setting-out card ends, in CSS pixels from the canvas's left: the camera aims to the right of it. */
export const MARCH_CARD_PX = 332;

/**
 * The city's figures as they stood just before a contest was fought. A
 * contest changes them at once; the screens show these instead while the
 * party sets out, so that nothing gives the result away.
 */
export interface Before {
  resources: Record<ResourceId, number>;
  population: number;
  soldiers: number;
  renown: number;
  /** The knowledge in hand: a win by learning adds to it. */
  insight: number;
  /** The economy as it was: the city builds a new one whenever it changes, so this one stays as it stood. */
  economy: Economy;
}

/** Today's contest, once fought: what the setting-out and the outcome read. */
export interface ContestShow {
  /** Counts up, so a screen can tell one contest from the next. */
  id: number;
  record: ContestRecord;
  /** The contest in words, as `tell` gives it. */
  telling: Telling;
  /**
   * The battle, by arms, to play back. Null by any other way, and for a
   * battle loaded from a save that could not be fought again.
   */
  log: BattleLog | null;
  /** The party is still setting out: nothing of the result may show. */
  march: boolean;
  /** The city as it stood before the contest, while the party sets out; null once the outcome shows. */
  before: Before | null;
}

/**
 * What the interface needs that the city itself does not hold. `tick` changes
 * whenever the city has changed; components read the city directly when it
 * does.
 */
export interface UiState {
  tick: number;
  selected: string | null;
  hover: string | null;
  /**
   * The sheet on screen. `found` is the founding screen: whose city the next
   * one will be. `tidings` is where today's neighbour is met; `contest` is the
   * setting-out and then the outcome, and is only ever open with `contest` set.
   */
  panel: 'none' | 'epoch' | 'menu' | 'tech' | 'hand' | 'chronicle' | 'found' | 'war' | 'tidings' | 'contest';
  /** The discovery in focus on the discoveries screen. */
  tech: TechId | null;
  toasts: Toast[];
  /** What the cards have done that the player has not yet read, oldest first. */
  reports: Report[];
  /** A line shown large across the screen for a few seconds, under a small heading (`kicker`) that says what kind of news it is. */
  banner: { kicker: string; title: string; text: string } | null;
  fps: number;
  /** The battle on screen, if there is one. */
  battle: BattleShow | null;
  /** Today's contest, once fought: what the setting-out and the outcome read. */
  contest: ContestShow | null;
}

export const ui = createStore<UiState>(() => ({
  tick: 0,
  selected: null,
  hover: null,
  panel: 'none',
  tech: null,
  toasts: [],
  reports: [],
  banner: null,
  fps: 0,
  battle: null,
  contest: null,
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
