import type { Color } from 'three';
import type { Rng } from '../../core/rng';
import { Geo, Surf, type V3 } from '../geo';
import { Pal, blend, tint, vary } from '../palette';

export type { BuildingModel as WorkModel } from '../buildings/model';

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
  /** The river's surface, relative to the origin. */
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

/** A sheep, facing +z before it is turned. */
export function sheep(g: Geo, x: number, y: number, z: number, rotY: number, rng: Rng, grazing = false): void {
  const wool = vary(Pal.wool, 0.08, rng.next());
  const dark = rng.chance(0.25) ? Pal.timberDark : Pal.bitumen;
  g.at(x, y, z, rotY, () => {
    g.box(0, 0.26, 0, 0.44, 0.38, 0.76, wool, { taper: 0.86, surf: Surf.Cloth });
    g.box(0, grazing ? 0.08 : 0.42, 0.46, 0.19, 0.2, 0.26, dark, { taper: 0.85 });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.box(sx * 0.13, 0, sz * 0.25, 0.07, 0.3, 0.07, dark);
  });
}

/** A donkey (or an onager), facing +z before it is turned, with or without a pack. */
export function donkey(g: Geo, x: number, y: number, z: number, rotY: number, rng: Rng, pack = false): void {
  const coat = vary(blend(Pal.timberLight, Pal.limestone, 0.4), 0.1, rng.next());
  const shade = tint(coat, 0.78);
  g.at(x, y, z, rotY, () => {
    g.box(0, 0.6, 0, 0.36, 0.42, 1.02, coat, { taper: 0.9 });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.box(sx * 0.12, 0, sz * 0.38, 0.09, 0.62, 0.1, shade);
    g.strut([0, 0.92, 0.42], [0, 1.22, 0.68], 0.2, coat);
    g.box(0, 1.12, 0.84, 0.17, 0.19, 0.36, coat, { taper: 0.85 });
    g.box(0, 1.12, 1.05, 0.14, 0.15, 0.1, Pal.wool);
    for (const s of [-1, 1]) g.box(s * 0.07, 1.3, 0.72, 0.05, 0.22, 0.05, shade);
    g.strut([0, 0.98, -0.5], [0, 0.5, -0.6], 0.05, Pal.timberDark);
    if (pack) {
      g.box(0, 1.02, -0.04, 0.44, 0.05, 0.54, rng.pick([Pal.madder, Pal.indigo, Pal.saffron]), { surf: Surf.Cloth });
      for (const s of [-1, 1]) g.box(s * 0.3, 0.66, -0.04, 0.22, 0.38, 0.5, vary(Pal.wool, 0.12, rng.next()), { surf: Surf.Cloth, taper: 0.8 });
    }
  });
}

const BRIGHT: readonly Color[] = [Pal.madder, Pal.saffron, Pal.indigo, Pal.wool, Pal.olive];

/** A sagging rope of triangular pennants from one point to another. */
export function pennants(g: Geo, a: V3, b: V3, count: number, sag: number, start = 0): void {
  const at = (t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t];
  for (let i = 0; i < count; i++) {
    const p = at(i / count), q = at((i + 1) / count);
    g.strut(p, q, 0.03, Pal.wool);
    // Leave a little rope bare between flags.
    const u = at((i + 0.12) / count), v = at((i + 0.88) / count);
    // Each flag hangs a little off the line, so a rope seen end-on still shows its colours.
    const len = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1;
    const off = (i % 2 ? 0.16 : -0.16);
    const tip: V3 = [(u[0] + v[0]) / 2 - ((b[2] - a[2]) / len) * off, Math.min(u[1], v[1]) - 0.55, (u[2] + v[2]) / 2 + ((b[0] - a[0]) / len) * off];
    const cloth = BRIGHT[(i + start) % BRIGHT.length] as Color;
    g.tri(u, v, tip, cloth, Surf.Cloth);
    g.tri(v, u, tip, cloth, Surf.Cloth);
  }
}

/** A line strung between two posts with long cloths hung over it. */
export function clothLine(g: Geo, a: readonly [number, number], b: readonly [number, number], y: number, height: number, cloths: readonly Color[], rng: Rng): void {
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const len = Math.hypot(dx, dz), ux = dx / len, uz = dz / len;
  g.strut([a[0], y, a[1]], [a[0], y + height + 0.1, a[1]], 0.09, Pal.timber);
  g.strut([b[0], y, b[1]], [b[0], y + height + 0.1, b[1]], 0.09, Pal.timber);
  g.strut([a[0], y + height, a[1]], [b[0], y + height, b[1]], 0.05, Pal.timberLight);
  const n = Math.max(2, Math.floor(len / 0.72));
  for (let i = 0; i < n; i++) {
    const t0 = (i + 0.14) / n, t1 = (i + 0.86) / n;
    const drop = rng.range(0.95, 1.6);
    const p: V3 = [a[0] + ux * len * t0, y + height - 0.03, a[1] + uz * len * t0];
    const q: V3 = [a[0] + ux * len * t1, y + height - 0.03, a[1] + uz * len * t1];
    g.quad([p[0], p[1] - drop, p[2]], [q[0], q[1] - drop, q[2]], q, p, cloths[rng.int(0, cloths.length - 1)] as Color, Surf.Cloth, true);
  }
}

/** The turn that lays a box's length along a direction on the ground. */
export function heading(dx: number, dz: number): number {
  return Math.atan2(-dz, dx);
}
