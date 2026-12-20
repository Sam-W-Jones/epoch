import type { Color, Mesh } from 'three';
import type { BuildingId } from '../data/buildings';
import type { MapDef } from '../data/map';
import type { WorkId } from '../data/works';
import type { BuildingModel, ModelSite, WorkCtx, WorkModel } from './model';

/** The colours of a heritage's home ground. */
export interface GroundLook {
  earth: Color;
  sand: Color;
  /** Dark patches in open ground, and tilled soil under the fields. */
  soil: Color;
  dryGrass: Color;
  /** What high ground bleaches toward. */
  rock: Color;
  /** The green of ground near water. */
  grass: Color;
  /** Wet ground at the water's edge, and dug clay. */
  wet: Color;
  /** The bed under shallow water. */
  bed: Color;
  path: Color;
  /** The cut sides of the slab, top band to bottom. */
  strata: readonly [Color, Color, Color, Color];
  waterShallow: Color;
  waterDeep: Color;
  /** Bare rock, shown wherever the ground is steep. Without it steep ground is coloured like any other. */
  cliff?: Color;
  /** The floor of a pit or quarry. Wet clay if it is not given. */
  dug?: Color;
}

/** What a heritage's people wear. */
export interface DressLook {
  tunics: readonly Color[];
  kilts: readonly Color[];
  /** The first few, who pitched the camp. */
  founders: { tunic: Color; kilt: Color };
}

/**
 * A heritage's art kit: every recipe that draws something of its own. The
 * scene asks the kit for whatever the simulation says is there, and never
 * names a recipe itself.
 */
export interface Kit {
  /**
   * The model of a building at a level.
   *
   * @param prevLevel the level that stood before, so that only new parts
   *   animate. Pass 0 to animate everything.
   */
  building(id: BuildingId, level: number, seed: number, prevLevel: number, site: ModelSite): BuildingModel;
  /**
   * The model of a public work.
   *
   * @param prevRank the rank that stood before, so that only the new length of
   *   a ranked work animates. Pass 0 to animate everything.
   */
  work(id: WorkId, rank: number, prevRank: number, ctx: WorkCtx): WorkModel;
  /** Where the founders live: it is rebuilt when the settlement becomes a city. */
  camp(epoch: number, seed: number, prevEpoch?: number): BuildingModel;
  /** What the streets gain when the settlement becomes a city. Not a work: it comes with the epoch. */
  kerbs(ctx: WorkCtx): WorkModel;
  /** Visitors halted outside the gate, while a card has them stay. */
  halt(seed: number): BuildingModel;
  /** Everything on the map that is there before the city and stays when it grows. */
  dressing(map: MapDef): Mesh;
  ground: GroundLook;
  dress: DressLook;
  /** Buildings that keep their scaffolding up for every level, not only a rebuild. */
  scaffolded: readonly BuildingId[];
  /** Public works whose fires burn brighter than a hearth after dark, with their power. */
  beacons: Readonly<Record<WorkId, number>>;
}
