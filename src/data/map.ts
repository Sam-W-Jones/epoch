import type { BuildingId, PlotKind } from './buildings';
import type { ResourceId } from './resources';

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
  /** Where the river road meets the water. */
  landing: { x: number; z: number };
  /** What the opening camera frames: a centre and the screen-space extent to fit. */
  view: { x: number; z: number; width: number; height: number };
  start: {
    population: number;
    resources: Record<ResourceId, number>;
    buildings: readonly { plot: string; building: BuildingId; level: number }[];
  };

  heightAt(x: number, z: number): number;
  riverCentre(x: number): number;
  riverHalfWidth(x: number): number;
  /** Distance from the river's edge: negative in the channel. */
  riverDistance(x: number, z: number): number;
  /** 1 inside the built-up area, falling to 0 outside it. */
  townMask(x: number, z: number): number;
  /** Distance to the nearest road as a fraction of its half width (<1 = on it). */
  roadness(x: number, z: number): number;
  /** 0–1: tilled soil. */
  soil(x: number, z: number): number;
  /** 0–1: dug clay. */
  clay(x: number, z: number): number;
}

/** A plot's ground rectangle in world space: centre, size and turn. */
export function plotRect(p: PlotDef): { x: number; z: number; w: number; d: number; rot: number } {
  const cos = Math.cos(p.rot), sin = Math.sin(p.rot);
  return { x: p.x + p.cx * cos + p.cz * sin, z: p.z - p.cx * sin + p.cz * cos, w: p.w, d: p.d, rot: p.rot };
}

/** A point in a plot's own frame, in world space. */
export function plotToWorld(p: PlotDef, lx: number, lz: number): [number, number] {
  const cos = Math.cos(p.rot), sin = Math.sin(p.rot);
  return [p.x + lx * cos + lz * sin, p.z - lx * sin + lz * cos];
}

/** A world point in a plot's own frame. */
export function worldToPlot(p: PlotDef, x: number, z: number): [number, number] {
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
