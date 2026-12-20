import { createStore } from 'zustand/vanilla';

/** What the look-dev control panel shows. The scene writes it; React reads it. */
export interface LookdevState {
  hour: number;
  playing: boolean;
  houseLevel: number;
  houseBusy: boolean;
  zigguratLevel: number;
  zigguratBusy: boolean;
  wallTier: number;
  wallBusy: boolean;
  townBusy: boolean;
  drill: boolean;
  fps: number;
}

export const store = createStore<LookdevState>(() => ({
  hour: 15.5,
  playing: false,
  houseLevel: 1,
  houseBusy: false,
  zigguratLevel: 1,
  zigguratBusy: false,
  wallTier: 1,
  wallBusy: false,
  townBusy: false,
  drill: true,
  fps: 0,
}));
