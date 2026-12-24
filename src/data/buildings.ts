import type { AspectId } from './cards/types';
import type { Bundle } from './resources';
import type { Mods } from './techs';

/**
 * Buildings: what each level costs, does and looks like.
 *
 * A building is a lineage: one thing that is rebuilt in the materials of each
 * epoch, two levels per epoch. Odd levels rebuild the building; even levels
 * add to what is there. Outputs are per minute of game time at full staffing.
 *
 * The ten lineages are the same for every heritage, and so are their ids,
 * which name the slot rather than the thing: the `brickyard` is wherever a
 * people gets its building material (a quarry, for a people who build in
 * stone), and the `ziggurat` is its monument. What stands in each slot, what
 * it is called and what it costs belong to the heritage (see heritages/).
 */
export const LINEAGE_IDS = ['house', 'farm', 'fishery', 'woodcutter', 'brickyard', 'storehouse', 'shrine', 'market', 'wall', 'ziggurat'] as const;
export type LineageId = (typeof LINEAGE_IDS)[number];

/**
 * Legendary buildings. They are on no tech tree: the right to raise one comes
 * only from a card, so no run sees them all. Each belongs to one heritage.
 */
export const LEGEND_IDS = ['garden', 'tower', 'weir', 'labyrinth', 'beacon', 'tholos'] as const;
export type LegendId = (typeof LEGEND_IDS)[number];

export type BuildingId = LineageId | LegendId;

/** Every building id there is, whichever heritage it belongs to. */
export const BUILDING_IDS: readonly BuildingId[] = [...LINEAGE_IDS, ...LEGEND_IDS];

/** What kind of ground a plot is. What can stand on it, and what it gives there, is in ground.ts. */
export type PlotKind = 'lot' | 'field' | 'river' | 'grove' | 'clay' | 'wall' | 'monument';

export interface LevelDef {
  /** What the building is called at this level. */
  name: string;
  /** What reaching this level adds that you can see. */
  adds: string;
  cost: Bundle;
  /** Seconds of work at normal speed. */
  seconds: number;
  /** The epoch (see epochs.ts) the city must have reached. */
  epoch: number;
  /** True when the old structure is torn down and replaced. */
  rebuild?: boolean;
  housing?: number;
  workers?: number;
  /** Produced per minute when fully staffed. */
  output?: Bundle;
  /** Added to the storage cap of food, timber and brick. */
  storage?: number;
  /** Added to the storage cap of favour. */
  favourCap?: number;
  /** Units received per unit given when bartering. */
  barter?: number;
  /** Added to how fast people settle: 0.25 means a quarter faster. */
  growth?: number;
  /** Changes to the numbers the whole city runs on while this stands. */
  mods?: Mods;
}

export interface BuildingDef {
  id: BuildingId;
  name: string;
  /** How a sentence about all of them begins: "Farms", or "The wall" for something there is one of. */
  many: string;
  /** The ground it is at home on. Where else it may stand, and what it gives there, is in ground.ts. */
  kind: PlotKind;
  blurb: string;
  /** Lower numbers are staffed first when workers are short. */
  staffOrder: number;
  /** Only one of these may exist. */
  unique?: boolean;
  /** A legendary building: it can be raised only once fortune has offered it. */
  legend?: boolean;
  /** Legends: which aspect of the city it counts towards, and how much (see core/fortune.ts). Lineages have theirs by right. */
  aspect?: readonly [AspectId, number];
  levels: readonly LevelDef[];
}
