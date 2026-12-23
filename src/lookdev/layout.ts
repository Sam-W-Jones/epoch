import { clamp, fbm2, lerp, smoothstep } from '../core/noise';
import type { Ground } from '../render/terrain';

/**
 * The look-dev diorama: where everything sits. One source of truth shared by
 * the terrain, the dressing, the buildings and the people.
 *
 * Axes: +x east, +z south, +y up. The default camera looks from the
 * south-east, so faces pointing +x and +z are the ones you see.
 */
export const SLAB = { x0: -44, x1: 40, z0: -30, z1: 30, floor: -6 };
export const WATER_Y = -0.42;

export const ZIGGURAT = { x: -31, z: -3 };
export const WALL = { x: 14, z: -7.5, length: 39, gateZ: 3.5 }; // gate at world z = WALL.z + gateZ
export const GATE = { x: WALL.x, z: WALL.z + WALL.gateZ };
export const PLAZA = { x: -6, z: -4 };
export const JETTY = { x: -6, z: 13.4 };
export const DRILL = { x: 29, z: -9 };
export const POTTERY = { x: 8.6, z: 4.6 };
export const WELL = { x: -16.9, z: -6.6 };

/** House plots: position, starting level, seed. The first is the one you upgrade. */
export const PLOTS = [
  { x: -8.5, z: -13.5, level: 1, seed: 11 },
  { x: 3.5, z: -13.5, level: 3, seed: 23 },
  { x: -13, z: 6, level: 2, seed: 37 },
  { x: 0.6, z: 6.5, level: 4, seed: 41 },
  { x: -19.5, z: -18, level: 3, seed: 67 },
] as const;

export type Path = readonly (readonly [number, number])[];

/** Trodden paths, drawn on the ground and walked by villagers. */
export const ROADS: readonly { pts: Path; width: number }[] = [
  { pts: [[SLAB.x1, GATE.z + 1.5], [GATE.x + 7, GATE.z], [GATE.x, GATE.z], [PLAZA.x, PLAZA.z], [ZIGGURAT.x + 18.6, ZIGGURAT.z]], width: 2.4 },
  { pts: [[PLAZA.x, PLAZA.z], [JETTY.x, JETTY.z]], width: 1.7 },
  { pts: [[-8.3, -4], [-8.3, -9.2]], width: 1.2 },
  { pts: [[3.7, -4], [3.7, -9.2]], width: 1.2 },
  { pts: [[-13, -4], [-13.2, 1.6]], width: 1.2 },
  { pts: [[1.0, -4], [0.8, 2.2]], width: 1.2 },
  { pts: [[8.4, -4], [8.6, 2.0]], width: 1.3 },
  { pts: [[-12.6, -4.6], [-16.2, -8.2], [-19.2, -12.9]], width: 1.2 },
];

/** Barley fields: centre, size. Rows run along x. */
export const FIELDS = [
  { x: 28.5, z: 9.6, w: 19, d: 5.0 },
  { x: -30.5, z: 8.3, w: 12.5, d: 4.4 },
  { x: -24, z: 27.5, w: 26, d: 3.2 },
] as const;

export function riverCentre(x: number): number {
  return 19.4 + 2.3 * Math.sin(x * 0.085 + 0.6);
}

export function riverHalfWidth(x: number): number {
  return 4.0 + 0.7 * Math.sin(x * 0.05 + 2.0);
}

/** Distance from the river's centre line, minus its half width: negative in the channel. */
export function riverDistance(x: number, z: number): number {
  return Math.abs(z - riverCentre(x)) - riverHalfWidth(x);
}

/** 1 inside the built-up area, falling to 0 outside it. */
export function townMask(x: number, z: number): number {
  const mx = smoothstep(SLAB.x0 + 1, SLAB.x0 + 7, x) * (1 - smoothstep(34, 39.5, x));
  const mz = smoothstep(-25, -19, z) * (1 - smoothstep(12.5, 15, z));
  return mx * mz;
}

/** Ground height at a point. */
export function heightAt(x: number, z: number): number {
  let h = (fbm2(x * 0.05, z * 0.05, 4, 3) - 0.5) * 1.2;
  // Low hills along the northern edge.
  h += smoothstep(-19, -30, z) * (1.3 + 1.9 * fbm2(x * 0.07 + 10, z * 0.07, 3, 5));
  h = Math.max(h, -0.12);
  // The town stands on levelled ground.
  h = lerp(h, 0, townMask(x, z) * 0.94);
  // The river channel.
  const d = riverDistance(x, z);
  const cut = smoothstep(2.2, -1.3, d);
  h = lerp(h, -1.8, cut);
  return h;
}

/** Shortest distance from (x, z) to any road, as a fraction of that road's half width (<1 = on it). */
export function roadness(x: number, z: number): number {
  let best = Infinity;
  for (const road of ROADS) {
    for (let i = 0; i + 1 < road.pts.length; i++) {
      const a = road.pts[i] as readonly [number, number], b = road.pts[i + 1] as readonly [number, number];
      const d = segmentDistance(x, z, a[0], a[1], b[0], b[1]) / (road.width / 2);
      if (d < best) best = d;
    }
  }
  return best;
}

export function segmentDistance(px: number, pz: number, ax: number, az: number, bx: number, bz: number): number {
  const dx = bx - ax, dz = bz - az;
  const len2 = dx * dx + dz * dz;
  const t = len2 > 0 ? clamp(((px - ax) * dx + (pz - az) * dz) / len2, 0, 1) : 0;
  return Math.hypot(px - (ax + dx * t), pz - (az + dz * t));
}

/** Is the point inside (or within margin of) a field? */
export function inField(x: number, z: number, margin = 0): boolean {
  for (const f of FIELDS) {
    if (Math.abs(x - f.x) < f.w / 2 + margin && Math.abs(z - f.z) < f.d / 2 + margin) return true;
  }
  return false;
}

/** The look-dev diorama as ground the shared terrain builder can draw. */
export const LOOKDEV_GROUND: Ground = {
  slab: SLAB,
  waterY: WATER_Y,
  heightAt,
  waterDistance: riverDistance,
  townMask,
  roadness,
  soil: (x, z) => (inField(x, z, 0.4) ? 0.85 : 0),
};
