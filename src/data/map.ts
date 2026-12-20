import type { BuildingId, PlotKind } from './buildings';
import type { ResourceId } from './resources';
import type { WorkId } from './works';

/**
 * A map: the ground a city stands on and the plots it can build on.
 *
 * Axes: +x east, +z south, +y up, metres. The camera looks from the
 * south-east, so faces pointing +x and +z are the ones you see.
 */
export interface PlotDef {
  id: string;
  kind: PlotKind;
  /** Where the building's own origin sits. */
  x: number;
  z: number;
  /** The ground the plot claims, in the building's frame (w along its x, d along its z). */
  w: number;
  d: number;
  /** Offset of that rectangle's centre from the origin, in the building's frame. */
  cx: number;
  cz: number;
  /** Turn about the vertical axis. 0 = the front faces south (+z); π/2 = east (+x). */
  rot: number;
  /** The epoch in which the plot opens up. */
  epoch: number;
  seed: number;
  /** Walls only: how long the wall is and where the gate sits along it. */
  length?: number;
  gateZ?: number;
}

export type Polyline = readonly (readonly [number, number])[];

export interface RoadDef {
  pts: Polyline;
  width: number;
}

/**
 * Where a public work stands (see works.ts). A work is not built by the
 * player and takes no plot: it appears when its discovery is made.
 */
export interface WorkSpot {
  work: WorkId;
  /** The work's own origin, and its turn about the vertical axis. */
  x: number;
  z: number;
  rot: number;
  /** The ground it claims, centred on the origin, in its own frame. Nothing else is planted there. */
  w: number;
  d: number;
  /** land: open ground. street: on a road or the square. water: in the river or the sea. */
  ground: 'land' | 'street' | 'water';
  /** The work follows lines on the map (canals, paving) instead of standing on its spot. */
  lines?: boolean;
  /** People stop here on their rounds. */
  visit?: boolean;
  seed: number;
}

/** A length of canal, dug when the discovery that digs it reaches a rank. A map with no canals has none. */
export interface CanalDef {
  rank: number;
  pts: Polyline;
}

export interface MapDef {
  id: string;
  name: string;
  slab: { x0: number; x1: number; z0: number; z1: number; floor: number };
  waterY: number;
  plots: readonly PlotDef[];
  roads: readonly RoadDef[];
  /** The open square at the heart of the town. */
  plaza: { x: number; z: number; w: number; d: number };
  /** Where the founders pitched their tents. */
  camp: { x: number; z: number };
  /** Where visitors halt outside the gate: a strip of roadside, long and narrow, x along the road. */
  halt: { x: number; z: number; rot: number };
  /** Where the river road meets the water. */
  landing: { x: number; z: number };
  works: readonly WorkSpot[];
  canals: readonly CanalDef[];
  /** The streets that are paved when the city learns how. The square is paved with them. */
  paving: readonly RoadDef[];
  /** What the opening camera frames: a centre and the screen-space extent to fit. */
  view: { x: number; z: number; width: number; height: number };
  start: {
    population: number;
    resources: Record<ResourceId, number>;
    buildings: readonly { plot: string; building: BuildingId; level: number }[];
  };

  heightAt(x: number, z: number): number;
  /** Distance from the water's edge, river or sea: negative in the water. */
  waterDistance(x: number, z: number): number;
  /** 1 inside the built-up area, falling to 0 outside it. */
  townMask(x: number, z: number): number;
  /** Distance to the nearest road as a fraction of its half width (<1 = on it). */
  roadness(x: number, z: number): number;
  /** 0–1: tilled soil. */
  soil(x: number, z: number): number;
  /** 0–1: ground dug for building material: a clay bed, or the floor of a quarry. */
  clay(x: number, z: number): number;
}

/** A plot's ground rectangle in world space: centre, size and turn. */
export function plotRect(p: PlotDef): { x: number; z: number; w: number; d: number; rot: number } {
  const cos = Math.cos(p.rot), sin = Math.sin(p.rot);
  return { x: p.x + p.cx * cos + p.cz * sin, z: p.z - p.cx * sin + p.cz * cos, w: p.w, d: p.d, rot: p.rot };
}

/** Anything set down on the map at a point and turned about the vertical. */
export interface Placed {
  x: number;
  z: number;
  rot: number;
}

/** A point in a plot's (or a work's) own frame, in world space. */
export function plotToWorld(p: Placed, lx: number, lz: number): [number, number] {
  const cos = Math.cos(p.rot), sin = Math.sin(p.rot);
  return [p.x + lx * cos + lz * sin, p.z - lx * sin + lz * cos];
}

/** A world point in a plot's (or a work's) own frame. */
export function worldToPlot(p: Placed, x: number, z: number): [number, number] {
  const cos = Math.cos(p.rot), sin = Math.sin(p.rot);
  const dx = x - p.x, dz = z - p.z;
  return [dx * cos - dz * sin, dx * sin + dz * cos];
}

/** Signed distance from a world point to a plot's rectangle: negative inside. */
export function plotDistance(p: PlotDef, x: number, z: number): number {
  const [lx, lz] = worldToPlot(p, x, z);
  const ax = Math.abs(lx - p.cx) - p.w / 2, az = Math.abs(lz - p.cz) - p.d / 2;
  if (ax <= 0 && az <= 0) return Math.max(ax, az);
  return Math.hypot(Math.max(ax, 0), Math.max(az, 0));
}

/** Shortest distance from a point to a line segment. */
export function segmentDistance(px: number, pz: number, ax: number, az: number, bx: number, bz: number): number {
  const dx = bx - ax, dz = bz - az;
  const len2 = dx * dx + dz * dz;
  const t = len2 > 0 ? Math.min(1, Math.max(0, ((px - ax) * dx + (pz - az) * dz) / len2)) : 0;
  return Math.hypot(px - (ax + dx * t), pz - (az + dz * t));
}

/** Signed distance from a world point to the ground a work claims: negative inside. */
export function spotDistance(spot: WorkSpot, x: number, z: number): number {
  const [lx, lz] = worldToPlot(spot, x, z);
  const ax = Math.abs(lx) - spot.w / 2, az = Math.abs(lz) - spot.d / 2;
  if (ax <= 0 && az <= 0) return Math.max(ax, az);
  return Math.hypot(Math.max(ax, 0), Math.max(az, 0));
}

/** Half the width a canal takes, banks included. */
export const CANAL_REACH = 0.8;

/** Distance from a world point to the nearest public work or canal: negative inside one. */
export function workGap(map: Pick<MapDef, 'works' | 'canals'>, x: number, z: number): number {
  let best = Infinity;
  for (const spot of map.works) if (spot.w > 0) best = Math.min(best, spotDistance(spot, x, z));
  for (const canal of map.canals) {
    for (let i = 0; i + 1 < canal.pts.length; i++) {
      const a = canal.pts[i] as readonly [number, number], b = canal.pts[i + 1] as readonly [number, number];
      best = Math.min(best, segmentDistance(x, z, a[0], a[1], b[0], b[1]) - CANAL_REACH);
    }
  }
  return best;
}
