import { createStore } from 'zustand/vanilla';

export interface Toast {
  id: number;
  text: string;
  tone: 'good' | 'bad' | 'plain';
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
  panel: 'none' | 'epoch' | 'menu';
  toasts: Toast[];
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
  toasts: [],
  banner: null,
  speed: 1,
  fps: 0,
}));
