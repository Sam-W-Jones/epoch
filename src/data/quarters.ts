import type { Mods } from './techs';

/** A quarter is named for the lineage that makes it. */
export const QUARTER_IDS = ['shrine', 'storehouse', 'market', 'woodcutter', 'brickyard', 'farm', 'house'] as const;
export type QuarterId = (typeof QUARTER_IDS)[number];

/** A building counts toward its quarter from this level. */
export const QUARTER_LEVEL = 2;

export interface QuarterRank {
  /** How many buildings of the lineage, at QUARTER_LEVEL or above, make this rank. */
  at: number;
  /** Everything the rank gives. A higher rank replaces the one below: it is not added to it. */
  mods: Mods;
}

export const QUARTERS: Readonly<Record<QuarterId, readonly QuarterRank[]>> = {
  shrine: [
    { at: 4, mods: { growth: 0.15, favourCap: 100 } },
    { at: 7, mods: { growth: 0.15, favourCap: 100, yields: { shrine: { food: 4 } } } },
    { at: 10, mods: { growth: 0.25, favourCap: 200, yields: { shrine: { food: 4 } }, crews: 1 } },
  ],
  storehouse: [
    { at: 5, mods: { eat: -0.05, insight: 40 } },
    { at: 8, mods: { eat: -0.1, insight: 80, knowledgePct: 0.1 } },
  ],
  market: [
    { at: 3, mods: { barter: 0.05, forage: { food: 6, timber: 6 } } },
    { at: 6, mods: { barter: 0.1, growth: 0.2, forage: { food: 12, timber: 12, brick: 6 } } },
  ],
  woodcutter: [{ at: 4, mods: { buildSpeed: 0.08 } }],
  brickyard: [{ at: 3, mods: { cost: -0.04 } }],
  farm: [
    { at: 5, mods: { output: { farm: 0.1 } } },
    { at: 7, mods: { output: { farm: 0.2 }, growth: 0.2 } },
  ],
  house: [
    { at: 11, mods: { perHouse: 1 } },
    { at: 14, mods: { perHouse: 2, crews: 1 } },
  ],
};

/** What a people calls its quarters: a name for each rank, and one line of words. */
export interface QuarterWords {
  ranks: readonly string[];
  words: string;
}
