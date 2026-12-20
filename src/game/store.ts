import { createStore } from 'zustand/vanilla';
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
  panel: 'none' | 'epoch' | 'menu' | 'tech' | 'hand' | 'chronicle' | 'found';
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
}));
