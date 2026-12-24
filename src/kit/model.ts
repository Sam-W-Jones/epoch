import type { BufferGeometry } from 'three';
import type { PlotKind } from '../data/buildings';
import type { V3 } from './geo';

/** What every building recipe returns. */
export interface BuildingModel {
  geometry: BufferGeometry;
  /**
   * The box that scaffolding should wrap: centre (x, z) on the ground, width
   * along x, depth along z, height. Optional y lifts the box off the ground
   * (an upper terrace, say).
   */
  core: { x: number; z: number; w: number; d: number; h: number; y?: number };
  /** Number of animated construction parts. */
  partCount: number;
  /** Where smoke rises from, in the building's own frame. */
  smoke?: readonly V3[];
  /** Where a fire glows after dark. */
  lamp?: V3;
}

/** Was a part introduced at level `since` built in this job (rather than already standing)? */
export type Fresh = (since: number) => boolean;

/**
 * Buildings come in stages of two levels: the odd level rebuilds in a new
 * material, the even one adds to it.
 */
export function stageOf(level: number): number {
  return Math.floor((level - 1) / 2);
}

/**
 * @param prevLevel the level that stood before. Parts that already existed are
 *   not re-animated. Pass 0 to animate everything.
 */
export function freshness(level: number, prevLevel: number): Fresh {
  const sameStage = prevLevel > 0 && stageOf(prevLevel) === stageOf(level);
  return (since) => !sameStage || prevLevel < since;
}

/** What a building's recipe may need to know about the ground it stands on. */
export interface ModelSite {
  /** The plot's size in the building's own frame. */
  w: number;
  d: number;
  /** Walls: length, and where the gate sits along it. */
  length?: number;
  gateZ?: number;
  /** Height of the water's surface relative to the plot's ground. */
  water?: number;
  /** How far out the far bank's waterline is, along the plot's own z, for what is built across a river. */
  far?: number;
  /** The kind of ground the plot is. Left out, the building is drawn as on its home ground. */
  ground?: PlotKind;
  /** The centre of the plot's rectangle in the plot's own frame: 0, 0 unless the map says otherwise. */
  cx?: number;
  cz?: number;
}

/** A public work is drawn the same way a building is. */
export type WorkModel = BuildingModel;

/** What a recipe that draws into a shared Geo hands back. */
export type Built = { core: BuildingModel['core']; smoke?: readonly V3[]; lamp?: V3 };

/** What a public work's recipe may ask about the place it stands. */
export interface WorkCtx {
  seed: number;
  /** Which of the work's spots this is, when it has several. */
  index: number;
  /** The ground the spot claims. */
  w: number;
  d: number;
  /** Ground height at a point in the work's own frame, relative to its origin. */
  ground(x: number, z: number): number;
  /** The water's surface, relative to the origin. */
  water: number;
  /** Is this point (in the work's frame) on a road? */
  onRoad(x: number, z: number): boolean;
  /** The square, in the work's frame. */
  plaza?: { x: number; z: number; w: number; d: number };
  /** The canal lines, for the work that digs them. */
  canals?: readonly { rank: number; pts: readonly (readonly [number, number])[] }[];
  /** The streets to pave, for the works that follow them. */
  streets?: readonly { pts: readonly (readonly [number, number])[]; width: number }[];
}

/** Flat, level ground: what the gallery and the tests stand works on. */
export function flatCtx(seed: number, w = 8, d = 6, extra: Partial<WorkCtx> = {}): WorkCtx {
  return { seed, index: 0, w, d, ground: () => 0, water: -0.42, onRoad: () => false, ...extra };
}
