import { Matrix4, type Color } from 'three';
import type { Rng } from '../../core/rng';
import { Surf, type Geo, type SurfId } from '../geo';
import type { Built, WorkCtx } from '../model';
import { Pal, blend, tint, vary } from '../palette';
import { banner, basket, discX, discZ, doorway, ladder, shrub, windowSlit } from '../parts';
import { clothLine, donkey } from '../props';
import { column, cypress, drystone, olive, pitchedRoof, shedRoof, vineRow } from './parts';

/**
 * The Aegean public works outside the gate and out on the land: the chariot
 * shed, the mule yard and the drill ground; the goat fold, the chamber tombs,
 * the vineyard, the lookouts and the purple dye works.
 *
 * Works on rough ground stand every piece on ctx.ground at its own place and
 * sink their footings, so nothing floats on a slope.
 */

// ------------------------------------------------------------------ helpers

type Profile = readonly (readonly [number, number])[];
const JAR: Profile = [[0.1, 0], [0.2, 0.08], [0.26, 0.3], [0.22, 0.52], [0.13, 0.62], [0.15, 0.7]];
const AMPHORA: Profile = [[0.06, 0], [0.16, 0.16], [0.22, 0.45], [0.16, 0.72], [0.08, 0.82], [0.1, 0.95]];
const BOWL: Profile = [[0.08, 0], [0.2, 0.1], [0.26, 0.24]];

function pot(g: Geo, x: number, y: number, z: number, scale: number, color: Color, kind: 'jar' | 'amphora' | 'bowl' = 'jar'): void {
  const prof = kind === 'jar' ? JAR : kind === 'amphora' ? AMPHORA : BOWL;
  g.lathe(x, y, z, prof.map(([r, h]) => [r * scale, h * scale] as const), 7, color, { smooth: true });
}

const TURN_Z = new Matrix4().makeRotationZ(Math.PI / 2);

/** An upright disc facing along x, of any surface (discX in parts is always glazed). */
function discYZ(g: Geo, x: number, y: number, z: number, r: number, color: Color, thick: number, surf: SurfId): void {
  g.at(x, y, z, 0, () => g.with(TURN_Z, () => g.cyl(0, -thick / 2, 0, r, r, thick, 12, color, { surf })));
}

/** A light spoked wheel standing in the y–z plane at x: an eight-sided felloe, four spokes and a hub. */
function wheel(g: Geo, x: number, y: number, z: number, r: number, color: Color): void {
  const n = 8;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + Math.PI / 8, b = ((i + 1) / n) * Math.PI * 2 + Math.PI / 8;
    g.strut([x, y + Math.sin(a) * r, z + Math.cos(a) * r], [x, y + Math.sin(b) * r, z + Math.cos(b) * r], 0.065, color);
  }
  for (const a of [Math.PI / 4, (Math.PI * 3) / 4]) g.strut([x, y + Math.sin(a) * r, z + Math.cos(a) * r], [x, y - Math.sin(a) * r, z - Math.cos(a) * r], 0.04, tint(color, 1.1));
  discX(g, x, y, z, 0.08, Pal.bronze, 0.16);
}

/** A goat: a sheep's build in a dark or piebald coat, with swept-back horns, a beard and a cocked tail. */
function goat(g: Geo, x: number, y: number, z: number, rotY: number, rng: Rng, grazing = false): void {
  const k = rng.int(0, 3);
  const coat = vary([Pal.timberDark, Pal.bitumen, tint(Pal.timber, 0.9), Pal.wool][k] as Color, 0.08, rng.next());
  const patch = k === 3 ? Pal.timberDark : Pal.wool;
  const horn = tint(Pal.bayRock, 0.8);
  g.at(x, y, z, rotY, () => {
    g.box(0, 0.32, 0, 0.3, 0.32, 0.66, coat, { taper: 0.9 });
    if (rng.chance(0.6)) g.box(0.01, 0.4, -0.08, 0.31, 0.18, 0.26, patch);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.box(sx * 0.1, 0, sz * 0.24, 0.06, 0.34, 0.06, tint(coat, 0.85));
    const hy = grazing ? 0.1 : 0.7, hz = grazing ? 0.48 : 0.44;
    g.strut([0, 0.55, 0.27], [0, hy + 0.1, hz - 0.06], 0.13, coat);
    g.box(0, hy, hz, 0.13, 0.16, 0.26, coat, { taper: 0.8 });
    for (const s of [-1, 1]) g.strut([s * 0.04, hy + 0.15, hz - 0.06], [s * 0.08, hy + 0.32, hz - 0.24], 0.035, horn);
    g.box(0, hy - 0.1, hz + 0.08, 0.05, 0.1, 0.05, tint(coat, 0.7));
    g.strut([0, 0.6, -0.32], [0, 0.72, -0.38], 0.05, coat);
  });
}

/** A drystone run split into short lengths, each set on the ground under it and sunk into it. */
function fieldWall(g: Geo, ctx: WorkCtx, a: readonly [number, number], b: readonly [number, number], height: number, rng: Rng, piece = 1.3): void {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const n = Math.max(1, Math.round(len / piece));
  for (let i = 0; i < n; i++) {
    const p: [number, number] = [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n];
    const q: [number, number] = [a[0] + ((b[0] - a[0]) * (i + 1)) / n, a[1] + ((b[1] - a[1]) * (i + 1)) / n];
    const gm = ctx.ground((p[0] + q[0]) / 2, (p[1] + q[1]) / 2);
    const lo = Math.min(ctx.ground(p[0], p[1]), ctx.ground(q[0], q[1]), gm) - 0.3;
    drystone(g, p, q, lo, gm - lo + height, rng);
  }
}

/** The lowest ground under a set of points. */
function lowest(ctx: WorkCtx, pts: readonly (readonly [number, number])[]): number {
  return Math.min(...pts.map(([x, z]) => ctx.ground(x, z)));
}

/** The four corners and centre of a rectangle. */
function corners(cx: number, cz: number, w: number, d: number): (readonly [number, number])[] {
  return [[cx, cz], [cx - w / 2, cz - d / 2], [cx + w / 2, cz - d / 2], [cx + w / 2, cz + d / 2], [cx - w / 2, cz + d / 2]];
}

// ---------------------------------------------------------- outside the gate

/** A light chariot: two spoked wheels, a small open box faced with hide, and its pole resting on the ground. */
function chariot(g: Geo, x: number, z: number, hide: Color, trim: Color, rng: Rng): void {
  const wr = 0.44, track = 0.62;
  const wood = vary(Pal.timber, 0.08, rng.next());
  for (const s of [-1, 1]) wheel(g, x + s * track, wr, z, wr, Pal.timberDark);
  g.strut([x - track - 0.1, wr, z], [x + track + 0.1, wr, z], 0.07, Pal.timberDark);
  // The floor, a hide-faced breastwork round the front and sides, and a rail to hold.
  g.box(x, wr + 0.04, z + 0.12, 0.9, 0.05, 0.55, Pal.timberLight, { surf: Surf.Wood });
  g.box(x, wr + 0.09, z + 0.38, 0.9, 0.6, 0.04, hide, { surf: Surf.Cloth });
  for (const s of [-1, 1]) g.box(x + s * 0.44, wr + 0.09, z + 0.18, 0.04, 0.42, 0.4, hide, { surf: Surf.Cloth });
  g.box(x, wr + 0.5, z + 0.405, 0.9, 0.08, 0.03, trim, { surf: Surf.Cloth });
  g.strut([x - 0.46, wr + 0.72, z + 0.4], [x + 0.46, wr + 0.72, z + 0.4], 0.05, wood);
  for (const s of [-1, 1]) g.strut([x + s * 0.46, wr + 0.72, z + 0.4], [x + s * 0.46, wr + 0.5, z - 0.14], 0.045, wood);
  // The pole, its end and the yoke on the ground.
  g.strut([x, wr + 0.04, z + 0.35], [x, 0.12, z + 2.0], 0.08, wood);
  g.strut([x - 0.55, 0.12, z + 1.92], [x + 0.55, 0.12, z + 1.92], 0.07, Pal.timberDark);
  for (const s of [-1, 1]) g.box(x + s * 0.3, 0.05, z + 1.92, 0.18, 0.12, 0.12, Pal.timberDark, { surf: Surf.Wood, taper: 0.7 });
}

/** The chariot shed: stone walls on three sides under tile, red posts in front, two chariots, harness on pegs. */
export function chariots(g: Geo, rng: Rng, _ctx: WorkCtx): Built {
  const stone = vary(Pal.ashlar, 0.04, rng.next());
  const cz = -0.55;
  g.part(() => {
    g.box(0, 0, -0.5, 3.4, 0.04, 3.8, blend(Pal.path, Pal.bayEarth, 0.4));
    g.box(0, -0.3, -2.2, 4.2, 2.8, 0.4, stone, { surf: Surf.Stone, grime: 0.7 });
    for (const s of [-1, 1]) g.box(s * 1.9, -0.3, -0.6, 0.4, 2.8, 3.6, stone, { surf: Surf.Stone, grime: 0.7, taper: [1, 0.98] });
  });
  g.part(() => {
    for (const x of [-1.9, 0, 1.9]) column(g, x, 0, 1.4, 2.5, { style: 'post', color: Pal.madder });
    g.strut([-2.1, 2.45, 1.4], [2.1, 2.45, 1.4], 0.13, Pal.timberDark, { surf: Surf.Wood });
  });
  g.part(() => pitchedRoof(g, 0, 2.5, -0.5, 4.2, 3.8, 0.8, { ridge: 'x', kind: 'tile', gable: stone, gableSurf: Surf.Stone }));
  g.part(() => chariot(g, -0.85, cz, vary(Pal.wool, 0.05, rng.next()), Pal.madder, rng));
  g.part(() => chariot(g, 0.85, cz, vary(Pal.madder, 0.05, rng.next()), Pal.seaBlue, rng));
  g.part(() => {
    // Harness on pegs along the back wall: collars, reins and bronze-studded headstalls.
    const wz = -1.98;
    for (const x of [-1.2, -0.4, 0.4, 1.2]) {
      g.strut([x, 1.7, wz], [x, 1.72, wz + 0.16], 0.05, Pal.timberDark);
      g.box(x, 0.95, wz + 0.06, 0.06, 0.75, 0.03, Pal.timberDark, { surf: Surf.Cloth });
      g.box(x + 0.12, 1.1, wz + 0.06, 0.06, 0.6, 0.03, x < 0 ? Pal.madder : Pal.timberDark, { surf: Surf.Cloth });
      discZ(g, x + 0.06, 1.3, wz + 0.09, 0.06, Pal.bronze, 0.02);
    }
    g.strut([-0.9, 1.4, wz + 0.1], [0.9, 1.4, wz + 0.1], 0.07, Pal.timber);
    // A spare wheel against the east wall, and a basket of fodder.
    wheel(g, 1.62, 0.43, -1.55, 0.42, vary(Pal.timberDark, 0.1, rng.next()));
    basket(g, -1.45, 0, -1.6, 1.0, Pal.dryGrass);
  });
  return { core: { x: 0, z: -0.5, w: 4.2, d: 3.8, h: 3.3 } };
}

/** The mule yard: a drystone wall with a gate, a thatched feed shelter, a trough, the mules and their pack gear. */
export function mules(g: Geo, rng: Rng, _ctx: WorkCtx): Built {
  const X = 1.9, Z = 2.6;
  g.part(() => {
    drystone(g, [-X, -Z], [X, -Z], 0, 1.0, rng);
    drystone(g, [X, -Z], [X, Z], 0, 1.0, rng);
  });
  g.part(() => {
    drystone(g, [-X, -Z], [-X, Z], 0, 1.0, rng);
    drystone(g, [-X, Z], [0.3, Z], 0, 1.0, rng);
    drystone(g, [1.4, Z], [X, Z], 0, 1.0, rng);
  });
  g.part(() => {
    // Gate posts and a hurdle gate swung in.
    for (const x of [0.3, 1.4]) g.strut([x, 0, Z], [x, 1.35, Z], 0.12, Pal.timberDark);
    const th = 1.1, hx = 1.32, hz = Z - 0.05, ex = hx - Math.cos(th) * 1.0, ez = hz - Math.sin(th) * 1.0;
    for (const y of [0.25, 0.6, 0.95]) g.strut([hx, y, hz], [ex, y, ez], 0.05, Pal.timberLight);
    for (const t of [0, 0.5, 1]) g.strut([hx + (ex - hx) * t, 0.12, hz + (ez - hz) * t], [hx + (ex - hx) * t, 1.05, hz + (ez - hz) * t], 0.05, Pal.timber);
    g.strut([hx, 0.25, hz], [ex, 0.95, ez], 0.04, Pal.timber);
  });
  g.part(() => {
    for (const x of [-1.55, 0.65]) {
      g.strut([x, 0, -2.25], [x, 1.69, -2.25], 0.11, Pal.timberDark);
      g.strut([x, 0, -1.3], [x, 1.47, -1.3], 0.11, Pal.timberDark);
    }
    g.strut([-1.75, 1.45, -1.3], [0.85, 1.45, -1.3], 0.09, Pal.timber);
  });
  g.part(() => shedRoof(g, -0.45, -1.95, 2.9, 1.5, 1.95, 1.6, '+z', 'thatch'));
  g.part(() => {
    // A manger of planks under the shelter, heaped with hay.
    g.box(-0.45, 0, -1.9, 1.8, 0.5, 0.45, Pal.timber, { surf: Surf.Wood, taper: [1, 0.85] });
    g.box(-0.45, 0.5, -1.9, 1.6, 0.14, 0.35, Pal.dryGrass, { surf: Surf.Reed, taper: 0.8 });
    g.box(-1.3, 0, -2.2, 0.6, 0.35, 0.3, Pal.dryGrass, { surf: Surf.Reed, taper: 0.7 });
  });
  g.part(() => {
    // The water trough, cut from one stone.
    g.box(1.4, 0, -0.2, 0.45, 0.42, 1.2, tint(Pal.fieldstone, 0.95), { surf: Surf.Stone, grime: 0.6 });
    g.box(1.4, 0.42, -0.2, 0.33, 0.015, 1.06, Pal.waterShallow, { surf: Surf.Glazed });
  });
  g.part(() => {
    donkey(g, -0.9, 0, 0.0, 0.25, rng);
    donkey(g, 0.15, 0, -0.35, Math.PI, rng);
  });
  g.part(() => donkey(g, -0.65, 0, 1.75, Math.PI / 2, rng, true));
  g.part(() => {
    // Pack saddles on a rail, and panniers on the ground.
    for (const x of [0.95, 1.6]) g.strut([x, 0, -1.65], [x, 0.7, -1.65], 0.08, Pal.timber);
    g.strut([0.85, 0.7, -1.65], [1.7, 0.7, -1.65], 0.08, Pal.timberLight);
    for (const x of [1.1, 1.45]) {
      g.box(x, 0.66, -1.65, 0.3, 0.1, 0.5, Pal.madder, { surf: Surf.Cloth });
      for (const s of [-1, 1]) g.strut([x, 0.85, -1.65], [x, 0.66, -1.65 + s * 0.24], 0.05, Pal.timberDark);
    }
    basket(g, 1.05, 0, 1.05, 1.2);
    basket(g, 1.5, 0, 1.25, 1.1, Pal.dryGrass);
  });
  return { core: { x: 0, z: 0, w: 4.2, d: 5.6, h: 2.1 } };
}

/** A figure-of-eight shield of ox hide, facing +x, standing on the ground at its origin. */
function eightShield(g: Geo, hide: Color, rng: Rng): void {
  const dark = rng.chance(0.5) ? Pal.timberDark : Pal.bitumen;
  discYZ(g, 0, 0.48, 0, 0.4, hide, 0.07, Surf.Cloth);
  discYZ(g, 0, 1.1, 0, 0.34, hide, 0.07, Surf.Cloth);
  discYZ(g, 0.04, 0.4 + rng.range(-0.1, 0.1), rng.range(-0.15, 0.15), 0.12, dark, 0.02, Surf.Cloth);
  discYZ(g, 0.04, 1.15, rng.range(-0.1, 0.1), 0.1, dark, 0.02, Surf.Cloth);
  g.strut([0.05, 0.1, 0], [0.05, 1.42, 0], 0.04, Pal.timber);
}

/** A tower shield of ox hide: tall, with a rounded head, facing +x. */
function towerShield(g: Geo, hide: Color, rng: Rng): void {
  const dark = rng.chance(0.5) ? Pal.timberDark : Pal.bitumen;
  g.box(0, 0.05, 0, 0.07, 1.25, 0.62, hide, { surf: Surf.Cloth });
  discYZ(g, 0, 1.28, 0, 0.31, hide, 0.07, Surf.Cloth);
  g.box(0.04, 0.5 + rng.range(0, 0.3), rng.range(-0.12, 0.12), 0.02, 0.26, 0.2, dark, { surf: Surf.Cloth });
  g.box(0.04, 0.08, 0, 0.03, 0.05, 0.64, Pal.bronze, { surf: Surf.Glazed });
}

/** The drill ground: a strip of trodden earth, a spear rack, hide shields on a rail, straw targets and a standard. */
export function muster(g: Geo, rng: Rng, _ctx: WorkCtx): Built {
  g.part(() => {
    g.box(0, 0, 0, 4.0, 0.04, 8.4, blend(Pal.path, Pal.bayEarth, 0.5), { noBottom: true });
    for (const [sx, sz] of [[-1.95, -4.1], [1.95, -4.1], [1.95, 4.1], [-1.95, 4.1]] as const) g.box(sx, -0.1, sz, 0.34, 0.45, 0.34, Pal.fieldstone, { surf: Surf.Stone, taper: 0.7 });
  });
  for (const sx of [-0.9, 0.9]) {
    g.part(() => {
      // A straw target on a post, painted with rings, a javelin or two in it.
      const z = -3.5;
      g.strut([sx, 0, z], [sx, 1.7, z], 0.09, Pal.timberDark);
      g.cyl(sx, 0.55, z, 0.32, 0.3, 0.95, 8, vary(Pal.thatch, 0.08, rng.next()), { surf: Surf.Reed });
      for (const y of [0.75, 1.2]) g.cyl(sx, y, z, 0.33, 0.33, 0.05, 8, Pal.timberDark, { noCaps: true });
      discZ(g, sx, 1.02, z + 0.32, 0.22, Pal.madder, 0.02, Surf.Cloth);
      discZ(g, sx, 1.02, z + 0.335, 0.1, Pal.whitewash, 0.02, Surf.Cloth);
      g.strut([sx + 0.1, 1.1, z + 0.2], [sx + 0.35, 1.35, z + 1.4], 0.03, Pal.timberLight);
    });
  }
  g.part(() => {
    // The spear rack on the west side, spears leaning in it.
    const x = -1.5;
    for (const z of [1.0, 2.8]) g.strut([x, 0, z], [x, 1.3, z], 0.09, Pal.timberDark);
    g.strut([x, 1.25, 0.9], [x, 1.25, 2.9], 0.07, Pal.timber);
    for (let i = 0; i < 7; i++) {
      const z = 1.1 + i * 0.27;
      g.strut([-1.88, 0, z], [x + 0.08, 2.45, z], 0.04, Pal.timberLight);
      g.box(x + 0.09, 2.42, z, 0.05, 0.28, 0.05, Pal.bronze, { surf: Surf.Glazed, taper: 0.15 });
    }
  });
  g.part(() => {
    // The rail the shields rest on.
    const x = 1.5;
    for (const z of [-1.1, 0.75, 2.6]) g.strut([x, 0, z], [x, 1.15, z], 0.09, Pal.timberDark);
    g.strut([x, 1.1, -1.2], [x, 1.1, 2.7], 0.07, Pal.timber);
  });
  g.part(() => {
    // Hide shields leaning on it: figure-of-eight and tower shields, dappled.
    const lean = new Matrix4().makeRotationZ(0.13);
    const hides: readonly Color[] = [Pal.wool, tint(Pal.timberLight, 1.1), Pal.wool, tint(Pal.wool, 0.9), tint(Pal.timberLight, 1.05)];
    hides.forEach((hide, i) => {
      const z = -0.75 + i * 0.72;
      g.at(1.72, 0, z, 0, () => g.with(lean, () => (i % 2 === 0 ? eightShield(g, vary(hide, 0.05, rng.next()), rng) : towerShield(g, vary(hide, 0.05, rng.next()), rng))));
    });
  });
  g.part(() => {
    banner(g, -1.5, 0, 3.75, 4.0, Pal.madder);
    // The drill master's stone, a water jar, and a heap of sling stones.
    g.box(0.9, 0, 3.6, 0.6, 0.42, 0.42, tint(Pal.fieldstone, 0.95), { surf: Surf.Stone, taper: 0.85 });
    pot(g, 1.4, 0, 3.9, 1.1, vary(Pal.terracotta, 0.1, rng.next()), 'amphora');
    for (let i = 0; i < 9; i++) g.box(-0.3 + rng.range(-0.25, 0.25), rng.range(0, 0.08), 3.3 + rng.range(-0.25, 0.25), 0.12, 0.1, 0.12, vary(Pal.bayRock, 0.15, rng.next()), { taper: 0.6, rotY: rng.range(0, 3) });
  });
  return { core: { x: 0, z: 0, w: 4.0, d: 8.4, h: 2.4 } };
}

// --------------------------------------------------- the headland and the hills

/** Goats in a drystone fold on the headland, a thatched shelter, a herdsman's round hut and his crook. */
export function goats(g: Geo, rng: Rng, ctx: WorkCtx): Built {
  const y = (x: number, z: number): number => ctx.ground(x, z);
  const x0 = -5.4, x1 = -0.6, z0 = -2.1, z1 = 1.8;
  g.part(() => {
    fieldWall(g, ctx, [x0, z0], [x1, z0], 0.95, rng);
    fieldWall(g, ctx, [x0, z0], [x0, z1], 0.95, rng);
  });
  g.part(() => {
    fieldWall(g, ctx, [x1, z0], [x1, z1], 0.95, rng);
    fieldWall(g, ctx, [x0, z1], [-3.4, z1], 0.95, rng);
    fieldWall(g, ctx, [-2.4, z1], [x1, z1], 0.95, rng);
  });
  // The shelter in the north-west corner of the fold.
  const sx = -4.3, sz = -1.4, gs = y(sx, sz);
  g.part(() => {
    for (const px of [-5.0, -3.6]) {
      g.strut([px, y(px, -1.85) - 0.25, -1.85], [px, gs + 1.69, -1.85], 0.11, Pal.timberDark);
      g.strut([px, y(px, -0.95) - 0.25, -0.95], [px, gs + 1.46, -0.95], 0.11, Pal.timberDark);
    }
    g.box(sx, gs - 0.05, sz, 1.6, 0.1, 1.0, Pal.dryGrass, { surf: Surf.Reed });
  });
  g.part(() => g.at(0, gs, 0, 0, () => shedRoof(g, sx, sz, 2.2, 1.4, 1.95, 1.6, '+z', 'thatch')));
  const inFold: readonly (readonly [number, number])[] = [[-4.5, 0.6], [-2.7, -0.3], [-1.6, -1.2], [-1.5, 0.8]];
  for (let i = 0; i < inFold.length; i += 2) {
    g.part(() => {
      for (const [gx, gz] of inFold.slice(i, i + 2)) goat(g, gx, y(gx, gz), gz, rng.range(0, 6.28), rng, rng.chance(0.4));
    });
  }
  g.part(() => {
    // Two out on the headland, one of them up on a boulder.
    const bx = 1.6, bz = -1.5, gb = y(bx, bz);
    g.box(bx, gb - 0.3, bz, 1.1, 0.85, 0.9, vary(Pal.bayRock, 0.08, rng.next()), { surf: Surf.Stone, taper: 0.7, rotY: 0.3, grime: 0.6 });
    goat(g, bx, gb + 0.55, bz, 1.2, rng);
    goat(g, 1.0, y(1.0, 1.2), 1.2, 2.4, rng, true);
  });
  const hx = 4.0, hz = -0.6, gh = y(hx, hz), hr = 1.05;
  const hutLow = lowest(ctx, [[hx, hz], [hx - hr, hz], [hx + hr, hz], [hx, hz - hr], [hx, hz + hr]]) - 0.35;
  g.part(() => {
    // The herdsman's round hut of fieldstone, its door to the south.
    g.cyl(hx, hutLow, hz, hr, hr * 0.94, gh + 1.5 - hutLow, 12, vary(Pal.fieldstone, 0.06, rng.next()), { surf: Surf.Stone, grime: 0.8 });
    g.box(hx, y(hx, hz + hr) - 0.05, hz + hr - 0.06, 0.6, gh - y(hx, hz + hr) + 1.15, 0.12, Pal.doorDark);
    g.box(hx, gh + 1.1, hz + hr - 0.02, 0.9, 0.14, 0.2, Pal.timberDark, { surf: Surf.Wood });
  });
  g.part(() => g.lathe(hx, gh + 1.42, hz, [[1.35, 0], [0.95, 0.5], [0.25, 1.1], [0.05, 1.25]], 10, vary(Pal.thatch, 0.06, rng.next()), { surf: Surf.Reed }));
  g.part(() => {
    // His crook against the hut, a stone trough, a milk jar, a wild olive and the scrub.
    g.strut([hx + 1.0, y(hx + 1.0, hz + 0.55), hz + 0.55], [hx + 1.2, y(hx + 1.0, hz + 0.55) + 1.6, hz + 0.3], 0.05, Pal.timberLight);
    g.strut([hx + 1.2, y(hx + 1.0, hz + 0.55) + 1.6, hz + 0.3], [hx + 1.35, y(hx + 1.0, hz + 0.55) + 1.48, hz + 0.33], 0.04, Pal.timberLight);
    const tx = 2.6, tz = 1.5, gt = y(tx, tz);
    g.box(tx, gt - 0.2, tz, 1.0, 0.55, 0.42, tint(Pal.fieldstone, 0.95), { surf: Surf.Stone, grime: 0.6 });
    g.box(tx, gt + 0.35, tz, 0.86, 0.015, 0.3, Pal.waterShallow, { surf: Surf.Glazed });
    pot(g, hx - 0.65, y(hx - 0.65, hz + 1.25), hz + 1.25, 1.0, vary(Pal.terracotta, 0.1, rng.next()));
    olive(g, 0.2, y(0.2, -1.6), -1.6, rng.range(2.4, 2.8), rng);
    shrub(g, 5.3, y(5.3, 1.6), 1.6, rng, 1.0);
    shrub(g, -5.2, y(-5.2, 2.4), 2.4, rng, 0.6);
  });
  return { core: { x: -0.6, z: -0.1, w: 10.4, d: 4.4, h: 1.9 } };
}

/** Chamber tombs: low turf mounds along the headland, each with a stone-lined passage to a blocked dark door. */
export function tombs(g: Geo, rng: Rng, ctx: WorkCtx): Built {
  const y = (x: number, z: number): number => ctx.ground(x, z);
  const turf = blend(Pal.bayScrub, Pal.grass, 0.4);
  const mounds: readonly (readonly [number, number, number, number])[] = [[-3.9, -0.5, 1.6, 1.2], [-0.4, -0.6, 1.9, 1.45], [2.9, -0.6, 1.3, 1.0], [5.05, -1.0, 0.72, 0.6]];
  const offerings: (readonly [number, number])[] = [];
  for (const [mx, mz, r, h] of mounds) {
    g.part(() => {
      const gc = y(mx, mz);
      const base = lowest(ctx, [[mx, mz], [mx - r, mz], [mx + r, mz], [mx, mz - r], [mx, mz + r]]) - 0.3;
      const H = h + gc - base;
      g.lathe(mx, base, mz, [[r, 0], [r * 0.97, H * 0.3], [r * 0.82, H * 0.6], [r * 0.55, H * 0.85], [r * 0.25, H * 0.97], [0.02, H]], 12, vary(turf, 0.07, rng.next()), { smooth: true });
    });
    g.part(() => {
      // The façade cut in the mound, the door blocked by a slab, and the passage walled in stone.
      const s = Math.min(1, 0.45 + r * 0.3);
      const zf = mz + r * 0.72, gf = y(mx, zf);
      const fh = Math.min(1.2, 0.4 + h * 0.55), dw = 0.62 * s, dh = fh - 0.22;
      const L = 0.4 + r * 0.4;
      g.box(mx, gf - 0.3, zf - 0.1, dw + 0.9, fh + 0.3, 0.4, vary(Pal.fieldstone, 0.05, rng.next()), { surf: Surf.Stone, grime: 0.7 });
      g.box(mx, gf, zf + 0.12, dw, dh, 0.05, Pal.doorDark);
      g.box(mx + 0.03, gf - 0.02, zf + 0.18, dw * 0.94, dh * 0.82, 0.1, vary(Pal.bayRock, 0.08, rng.next()), { surf: Surf.Stone, rotY: 0.06 });
      g.box(mx, gf + dh, zf + 0.1, dw + 0.5, 0.2, 0.38, tint(Pal.bayRock, 0.92), { surf: Surf.Stone });
      for (const side of [-1, 1]) {
        const wx = mx + side * (dw / 2 + 0.16);
        for (const [t, k] of [[0.25, 0.72], [0.75, 0.42]] as const) {
          const wz = zf + 0.1 + L * t, gw = y(wx, wz);
          g.box(wx, gw - 0.3, wz, 0.24, fh * k + 0.3, L / 2 + 0.02, vary(Pal.fieldstone, 0.08, rng.next()), { surf: Surf.Stone, grime: 0.6, taper: [0.85, 1] });
        }
      }
      g.box(mx, y(mx, zf + 0.1 + L / 2), zf + 0.1 + L / 2, dw + 0.06, 0.04, L, blend(Pal.path, Pal.bayEarth, 0.4));
      offerings.push([mx + dw / 2 + 0.55, zf + L * 0.8]);
    });
  }
  g.part(() => {
    // Offering jars at the mouths of the passages, standing stones between the mounds.
    offerings.forEach(([ox, oz], i) => {
      pot(g, ox, y(ox, oz), oz, i === 3 ? 0.7 : 0.9, vary(Pal.terracotta, 0.12, rng.next()), i % 2 ? 'amphora' : 'jar');
      if (i < 3) pot(g, ox + 0.3, y(ox + 0.3, oz + 0.15), oz + 0.15, 0.7, vary(Pal.terracottaDark, 0.1, rng.next()), 'bowl');
    });
    for (const [sx, sz, sh] of [[-2.15, 1.4, 1.3], [1.7, 1.2, 1.0]] as const) {
      g.box(sx, y(sx, sz) - 0.35, sz, 0.42, sh + 0.35, 0.2, vary(Pal.bayRock, 0.06, rng.next()), { surf: Surf.Stone, taper: [0.75, 0.85], grime: 0.6, rotY: rng.range(-0.2, 0.2) });
    }
    shrub(g, -5.2, y(-5.2, -2.0), -2.0, rng, 0.8);
    shrub(g, 1.4, y(1.4, -2.1), -2.1, rng, 0.8);
  });
  return { core: { x: 0, z: -0.4, w: 11.2, d: 4.2, h: 1.5 } };
}

/** A vineyard on the slope: rows of vines, a stone treading vat spouting into a jar, baskets of grapes, a small tiled press house. */
export function vineyard(g: Geo, rng: Rng, ctx: WorkCtx): Built {
  const y = (x: number, z: number): number => ctx.ground(x, z);
  const grape = tint(blend(Pal.indigo, Pal.madder, 0.45), 0.7);
  for (const z of [-1.6, -0.6, 0.4, 1.4]) {
    g.part(() => {
      vineRow(g, [-10.2, z], [4.4, z], 0, rng, y);
      // Bunches here and there among the leaves.
      for (let i = 0; i < 8; i++) {
        const x = -9.8 + i * 1.85 + rng.range(-0.3, 0.3);
        g.box(x, y(x, z + 0.25) + 0.3, z + 0.25, 0.12, 0.18, 0.12, grape, { taper: 0.5 });
      }
    });
  }
  // The treading vat: level, its floor raised on stone, its rim standing above the uphill ground.
  const vx = 5.9, vz = -0.5, vw = 1.6, vd = 1.2;
  const vLow = lowest(ctx, corners(vx, vz, vw, vd)) - 0.35;
  const vHigh = Math.max(...corners(vx, vz, vw, vd).map(([x, z]) => y(x, z)));
  const rimTop = vHigh + 0.75, must = vHigh + 0.55;
  g.part(() => {
    const t = 0.2, stone = vary(Pal.fieldstone, 0.05, rng.next());
    g.box(vx, vLow, vz - vd / 2 + t / 2, vw, rimTop - vLow, t, stone, { surf: Surf.Stone, grime: 0.6 });
    g.box(vx, vLow, vz + vd / 2 - t / 2, vw, rimTop - vLow, t, stone, { surf: Surf.Stone, grime: 0.6 });
    for (const s of [-1, 1]) g.box(vx + s * (vw / 2 - t / 2), vLow, vz, t, rimTop - vLow, vd - 2 * t, stone, { surf: Surf.Stone, grime: 0.6 });
    g.box(vx, vLow, vz, vw - 2 * t + 0.02, must - vLow, vd - 2 * t + 0.02, tint(grape, 0.8), { surf: Surf.Glazed });
    for (let i = 0; i < 6; i++) g.box(vx + rng.range(-0.5, 0.5), must - 0.04, vz + rng.range(-0.3, 0.3), 0.2, 0.1, 0.2, grape, { taper: 0.5, rotY: rng.range(0, 3) });
  });
  g.part(() => {
    // The spout in the front wall, and the jar sunk in a pit to catch the must.
    const jz = vz + vd / 2 + 0.4, gj = y(vx, jz);
    g.strut([vx, vHigh + 0.4, vz + vd / 2 - 0.05], [vx, Math.max(vHigh + 0.32, gj + 0.36), jz - 0.05], 0.09, tint(Pal.fieldstone, 0.9), { surf: Surf.Stone });
    g.cyl(vx, gj, jz, 0.34, 0.34, 0.05, 9, tint(Pal.fieldstoneDark, 0.9), { surf: Surf.Stone });
    pot(g, vx, gj - 0.35, jz, 0.9, vary(Pal.terracotta, 0.08, rng.next()));
  });
  g.part(() => {
    for (const [bx, bz, s] of [[5.0, 1.3, 1.2], [6.9, 1.0, 1.1], [7.6, 1.55, 1.0], [4.9, -1.7, 1.0]] as const) basket(g, bx, y(bx, bz), bz, s, grape);
  });
  // The press house at the east end.
  const px = 8.7, pz = -0.8, pw = 2.8, pd = 2.2, H = 2.4;
  const gp = y(px, pz), pLow = lowest(ctx, corners(px, pz, pw + 0.2, pd + 0.2)) - 0.4;
  const white = vary(Pal.whitewash, 0.03, rng.next());
  g.part(() => {
    g.box(px, pLow, pz, pw + 0.2, gp + 0.45 - pLow, pd + 0.2, Pal.ashlar, { surf: Surf.Stone, grime: 0.6 });
    g.box(px, gp + 0.45, pz, pw, H - 0.45, pd, white, { surf: Surf.Plaster, grime: 0.4 });
    const front = pz + pd / 2, gf = y(px - 0.4, front + 0.35);
    doorway(g, px - 0.4, gp, front, '+z', 0.9, 1.8, { frame: Pal.timberDark, leaf: Pal.seaBlue });
    g.box(px - 0.4, Math.min(gf, gp) - 0.25, front + 0.3, 1.3, gp - Math.min(gf, gp) + 0.25, 0.5, Pal.ashlar, { surf: Surf.Stone });
    windowSlit(g, px + pw / 2, gp + 1.2, pz, '+x', 0.5, 0.6);
    for (const s of [-1, 1]) g.box(px + pw / 2 + 0.04, gp + 1.15, pz + s * 0.4, 0.05, 0.7, 0.25, Pal.seaBlue, { surf: Surf.Wood });
  });
  g.part(() => g.at(0, gp, 0, 0, () => pitchedRoof(g, px, H, pz, pw, pd, 0.55, { ridge: 'x', kind: 'tile', gable: white })));
  g.part(() => {
    // Amphorae for the new wine along the front, and a cypress behind the vat.
    for (let i = 0; i < 4; i++) {
      const ax = 9.05 + i * 0.42, az = 1.0 + (i % 2) * 0.12;
      pot(g, ax, y(ax, az), az, 1.0, vary(Pal.terracotta, 0.1, rng.next()), 'amphora');
    }
    cypress(g, 6.6, y(6.6, -1.85), -1.85, rng.range(4.0, 4.8), rng);
  });
  return { core: { x: 0, z: 0, w: 21, d: 4.0, h: 2.0 } };
}

/** A lookout of fieldstone with a beacon in an iron basket on top: round on the headland, square on the rock in the bay. */
export function watch(g: Geo, rng: Rng, ctx: WorkCtx): Built {
  const round = ctx.index % 2 === 0;
  const y = (x: number, z: number): number => ctx.ground(x, z);
  const gc = y(0, 0);
  const R = 1.15;
  const low = lowest(ctx, [[0, 0], [R, 0], [-R, 0], [0, R], [0, -R], [R, R], [-R, R], [R, -R], [-R, -R]]) - (round ? 0.4 : 0.5);
  const stone = vary(Pal.fieldstone, 0.06, rng.next());
  const T = gc + 3.9;
  if (round) {
    g.part(() => g.cyl(0, low, 0, 1.3, 1.22, gc + 0.3 - low, 12, Pal.fieldstoneDark, { surf: Surf.Stone, grime: 0.8 }));
    g.part(() => g.cyl(0, gc + 0.3, 0, 1.15, 1.08, 1.9, 12, stone, { surf: Surf.Stone, grime: 0.6 }));
    g.part(() => {
      g.cyl(0, gc + 2.2, 0, 1.08, 1.0, 1.7, 12, tint(stone, 1.03), { surf: Surf.Stone });
      g.cyl(0, gc + 2.15, 0, 1.13, 1.13, 0.1, 12, tint(stone, 0.85), { surf: Surf.Stone });
    });
    g.part(() => {
      // A cap of flags and a parapet of stones with gaps between.
      g.cyl(0, T - 0.08, 0, 1.06, 1.06, 0.1, 12, tint(Pal.bayRock, 0.95), { surf: Surf.Stone });
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + 0.2;
        g.box(Math.cos(a) * 0.92, T, Math.sin(a) * 0.92, 0.42, 0.5, 0.24, vary(Pal.fieldstone, 0.08, rng.next()), { surf: Surf.Stone, rotY: -a + Math.PI / 2, taper: 0.85 });
      }
    });
    g.part(() => ladder(g, [1.55, y(1.55, 0.3), 0.3], [1.05, T + 0.55, 0.3], 0.5));
  } else {
    g.part(() => g.box(0, low, 0, 2.5, gc + 0.3 - low, 2.5, Pal.fieldstoneDark, { surf: Surf.Stone, grime: 0.8 }));
    g.part(() => g.box(0, gc + 0.3, 0, 2.3, 1.9, 2.3, stone, { surf: Surf.Stone, grime: 0.6, taper: 0.97 }));
    g.part(() => g.box(0, gc + 2.2, 0, 2.23, 1.7, 2.23, tint(stone, 1.03), { surf: Surf.Stone, taper: 0.96 }));
    g.part(() => {
      g.box(0, T - 0.04, 0, 2.2, 0.1, 2.2, tint(Pal.bayRock, 0.95), { surf: Surf.Stone });
      for (const [bx, bz] of [[-0.9, -0.9], [0.9, -0.9], [0.9, 0.9], [-0.9, 0.9], [0, -0.9], [0.9, 0], [-0.9, 0]] as const) {
        g.box(bx, T + 0.06, bz, 0.4, 0.5, 0.4, vary(Pal.fieldstone, 0.08, rng.next()), { surf: Surf.Stone, taper: 0.85 });
      }
    });
    g.part(() => {
      // An outside stair up the south face to a door halfway, and a ladder from there inside.
      const landing = gc + 2.0;
      const stepCol = vary(Pal.fieldstone, 0.05, rng.next()), n = 8;
      for (let i = 0; i < n; i++) g.box(-1.0 + (i + 0.5) * 0.25, low, 1.4, 0.27, landing - (i * (landing - gc)) / n - low, 0.5, stepCol, { surf: Surf.Stone, grime: 0.4 });
      g.box(-1.0, low, 1.4, 0.3, landing - low, 0.5, tint(stone, 0.95), { surf: Surf.Stone });
      g.box(-0.6, landing, 1.135, 0.7, 1.4, 0.06, Pal.glow, { surf: Surf.Glow });
      g.box(-0.6, landing + 1.4, 1.15, 1.0, 0.14, 0.14, Pal.timberDark, { surf: Surf.Wood });
    });
  }
  g.part(() => {
    // The iron basket on a stone block.
    g.box(0, T, 0, 0.5, 0.4, 0.5, tint(Pal.fieldstone, 0.9), { surf: Surf.Stone });
    const by = T + 0.4;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      g.strut([Math.cos(a) * 0.14, by, Math.sin(a) * 0.14], [Math.cos(a) * 0.46, by + 0.55, Math.sin(a) * 0.46], 0.04, Pal.pitch);
    }
    g.cyl(0, by + 0.5, 0, 0.47, 0.47, 0.05, 10, Pal.pitch, { noCaps: true });
    g.cyl(0, by, 0, 0.16, 0.16, 0.06, 8, Pal.pitch);
  });
  g.part(() => {
    const by = T + 0.4;
    for (let i = 0; i < 3; i++) g.strut([-0.3, by + 0.15, -0.25 + i * 0.25], [0.3, by + 0.25, 0.25 - i * 0.25], 0.1, Pal.timberDark);
    g.cyl(0, by + 0.2, 0, 0.36, 0, 0.9, 6, Pal.fire, { surf: Surf.Fire, noCaps: true });
  });
  g.part(() => {
    // Brushwood to feed it, a jar of oil, and a pennant.
    for (let i = 0; i < 4; i++) g.strut([-0.65, T + 0.06 + (i % 2) * 0.1, 0.15 + i * 0.07], [-0.3, T + 0.06 + (i % 2) * 0.1, 0.45 + i * 0.05], 0.1, vary(Pal.timber, 0.15, rng.next()));
    pot(g, 0.55, T + 0.03, 0.4, 0.7, vary(Pal.terracotta, 0.1, rng.next()), 'amphora');
    const fx = round ? -0.5 : -0.9, fz = round ? -0.5 : -0.9, cloth = ctx.index === 0 ? Pal.madder : Pal.seaBlue;
    g.strut([fx, T, fz], [fx, T + 1.8, fz], 0.05, Pal.timberDark);
    g.tri([fx, T + 1.75, fz], [fx, T + 1.3, fz], [fx + 0.8, T + 1.52, fz], cloth, Surf.Cloth);
    g.tri([fx, T + 1.3, fz], [fx, T + 1.75, fz], [fx + 0.8, T + 1.52, fz], tint(cloth, 0.9), Surf.Cloth);
  });
  return { core: { x: 0, z: 0, w: 2.4, d: 2.4, h: T - gc + 0.5 }, lamp: [0, T + 0.95, 0], smoke: [[0, T + 1.4, 0]] };
}

/** The purple works: stone-lined vats of dye, a heap of crushed shells, purple cloth on lines, a low shed under tile. */
export function purple(g: Geo, rng: Rng, ctx: WorkCtx): Built {
  const y = (x: number, z: number): number => ctx.ground(x, z);
  const dye = blend(Pal.madder, Pal.indigo, 0.5), deep = tint(dye, 0.6);
  const violet = tint(blend(Pal.madder, Pal.indigo, 0.66), 1.15), mauve = blend(dye, Pal.wool, 0.35);
  const shell = blend(Pal.bayRock, Pal.wool, 0.4);
  // The shed, back to the north-west.
  const sx = -1.5, sz = -1.6, sw = 2.2, sd = 1.4, H = 2.1;
  const gs = y(sx, sz), sLow = lowest(ctx, corners(sx, sz, sw + 0.1, sd + 0.1)) - 0.35;
  const white = vary(Pal.whitewash, 0.03, rng.next());
  g.part(() => {
    g.box(sx, sLow, sz, sw + 0.1, gs + 0.45 - sLow, sd + 0.1, Pal.ashlar, { surf: Surf.Stone, grime: 0.6 });
    g.box(sx, gs + 0.45, sz, sw, H - 0.45, sd, white, { surf: Surf.Plaster, grime: 0.6 });
  });
  g.part(() => g.at(0, gs, 0, 0, () => pitchedRoof(g, sx, H, sz, sw, sd, 0.42, { ridge: 'x', kind: 'tile', gable: white })));
  g.part(() => {
    const front = sz + sd / 2;
    doorway(g, sx + 0.4, gs, front, '+z', 0.85, 1.65, { frame: Pal.timberDark, leaf: Pal.seaBlue });
    windowSlit(g, sx + sw / 2, gs + 1.2, sz, '+x', 0.4, 0.5);
    // Stains of the trade on the whitewash.
    g.box(sx - 0.55, gs + 0.45, front + 0.01, 0.6, 0.5, 0.02, tint(dye, 0.9));
  });
  const vats: readonly (readonly [number, number])[] = [[-2.05, 0.25], [-0.85, 0.25], [0.35, 0.25], [1.55, 0.25]];
  const liquor: readonly Color[] = [dye, deep, violet, tint(deep, 0.8)];
  const vat = (i: number): void => {
    const [vx, vz] = vats[i] as readonly [number, number];
    const gv = y(vx, vz), vLow = lowest(ctx, corners(vx, vz, 1.0, 1.0)) - 0.3;
    g.cyl(vx, gv, vz, 0.72, 0.72, 0.04, 12, tint(dye, 0.55));
    for (let k = 0; k < 9; k++) {
      const a = (k / 9) * Math.PI * 2;
      g.box(vx + Math.cos(a) * 0.48, vLow, vz + Math.sin(a) * 0.48, 0.36, gv + 0.32 - vLow + rng.range(-0.02, 0.02), 0.2, vary(Pal.fieldstone, 0.08, rng.next()), { surf: Surf.Stone, rotY: -a + Math.PI / 2, taper: [0.92, 1], grime: 0.8 });
    }
    g.cyl(vx, vLow, vz, 0.44, 0.44, gv + 0.24 - vLow, 10, liquor[i] as Color, { surf: Surf.Glazed });
  };
  g.part(() => { vat(0); vat(1); });
  g.part(() => {
    vat(2);
    vat(3);
    // A paddle left leaning in the last vat.
    const [vx, vz] = vats[3] as readonly [number, number], gv = y(vx, vz);
    g.strut([vx - 0.1, gv + 0.2, vz], [vx + 0.35, gv + 1.5, vz - 0.3], 0.05, Pal.timberLight);
  });
  g.part(() => {
    // The great heap of crushed sea-snail shells.
    const hx = 1.7, hz = 1.7, gh = lowest(ctx, corners(hx, hz, 1.5, 1.5)) - 0.15;
    const top = y(hx, hz) + 0.65 - gh;
    g.lathe(hx, gh, hz, [[0.75, 0], [0.66, top * 0.38], [0.42, top * 0.75], [0.14, top * 0.96], [0.02, top]], 10, shell, { smooth: true });
    for (let i = 0; i < 14; i++) {
      const a = rng.range(0, Math.PI * 2), d = rng.range(0.15, 0.6);
      const px = hx + Math.cos(a) * d, pz = hz + Math.sin(a) * d;
      const hh = gh + top * Math.max(0.05, 1 - d / 0.75) * 0.95;
      g.box(px, hh, pz, 0.1, 0.06, 0.07, rng.chance(0.5) ? tint(Pal.wool, 1.05) : blend(Pal.wool, Pal.madder, 0.25), { rotY: rng.range(0, 3), taper: 0.6 });
    }
  });
  g.part(() => {
    const a: readonly [number, number] = [0.1, -2.0], b: readonly [number, number] = [2.6, -2.0];
    const lo = Math.min(y(a[0], a[1]), y(b[0], b[1])) - 0.1, hi = Math.max(y(a[0], a[1]), y(b[0], b[1]));
    clothLine(g, a, b, lo, 2.1 + hi - lo, [dye, violet, deep], rng);
  });
  g.part(() => {
    const a: readonly [number, number] = [0.1, -1.0], b: readonly [number, number] = [2.6, -1.0];
    const lo = Math.min(y(a[0], a[1]), y(b[0], b[1])) - 0.1, hi = Math.max(y(a[0], a[1]), y(b[0], b[1]));
    clothLine(g, a, b, lo, 2.0 + hi - lo, [mauve, dye, violet], rng);
  });
  g.part(() => {
    // A stone mortar for crushing the shells, baskets of fresh snails, and jars.
    const mx = -1.7, mz = 1.55, gm = y(mx, mz);
    g.cyl(mx, gm - 0.1, mz, 0.34, 0.3, 0.5, 9, tint(Pal.fieldstone, 0.9), { surf: Surf.Stone, grime: 0.5 });
    g.cyl(mx, gm + 0.4, mz, 0.24, 0.24, 0.01, 9, shell);
    g.strut([mx + 0.05, gm + 0.3, mz], [mx + 0.3, gm + 1.15, mz + 0.15], 0.08, Pal.timberLight);
    basket(g, -0.6, y(-0.6, 1.7), 1.7, 1.1, tint(Pal.bayRock, 0.85));
    basket(g, -2.35, y(-2.35, 1.95), 1.95, 0.9, tint(Pal.bayRock, 0.85));
    pot(g, 0.45, y(0.45, 1.75), 1.75, 1.0, vary(Pal.terracotta, 0.1, rng.next()), 'amphora');
    pot(g, 0.75, y(0.75, 2.1), 2.1, 0.8, vary(Pal.terracottaDark, 0.1, rng.next()));
  });
  return { core: { x: 0, z: -0.4, w: 5.2, d: 4.2, h: 2.4 } };
}
