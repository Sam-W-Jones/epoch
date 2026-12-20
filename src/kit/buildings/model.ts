import type { BufferGeometry } from 'three';
import type { V3 } from '../geo';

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
