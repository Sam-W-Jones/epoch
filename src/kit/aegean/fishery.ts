import { Matrix4, type Color } from 'three';
import { lerp, smoothstep } from '../../core/noise';
import { Rng } from '../../core/rng';
import { Geo, Surf } from '../geo';
import { freshness, stageOf, type BuildingModel, type Fresh } from '../model';
import { Pal, blend, tint, vary } from '../palette';
import { basket, doorway, hearth, jar, logX, onFace, type Facing } from '../parts';
import { boat, column, netRack, pitchedRoof, type BoatOpts } from './parts';

/**
 * The Aegean fishery, levels 1–4. It stands on the sand behind a shelving
 * beach, and the sea is to the south (+z): beyond the plot's seaward edge the
 * sand slopes down to the waterline, and then the sea bed falls away.
 *
 *   1  hut on the sand, a boat drawn up, nets on poles        (stage A)
 *   2  + timber slip, a second boat, octopus hung out to dry  (stage A, adorned)
 *   3  stone quay, tiled boathouse, boats moored              (stage B)
 *   4  + salting shed, rows of amphorae, a sailing boat       (stage B, adorned)
 *
 * @param water height of the sea's surface relative to the plot's ground.
 */
export function buildFishery(level: number, seed: number, prevLevel = 0, water = -0.92): BuildingModel {
  const g = new Geo();
  const rng = new Rng(seed);
  const fresh = freshness(level, prevLevel);
  return stageOf(level) === 0 ? fishingBeach(g, rng, level, fresh, water) : fishQuay(g, rng, level, fresh, water);
}

/** The z of the plot's seaward edge. */
const EDGE = 3.25;

/** The height of the beach and the sea bed below it, at z, relative to the plot's ground. */
function beach(z: number, water: number): number {
  const t = z - EDGE;
  if (t <= 4.2) return lerp(water + 0.06, 0, smoothstep(-0.2, 4, 4.2 - t));
  return lerp(water + 0.06, water - 2.3, smoothstep(0, 7, t - 4.2));
}

/** The beach, but never deeper than anything may reach. */
function floor(z: number, water: number): number {
  return Math.max(-2.5, beach(z, water));
}

/** A boat hauled up on the beach along z, its keel laid on the chord of the slope under it. */
function beachedBoat(g: Geo, x: number, z: number, rotY: number, rng: Rng, water: number, o: BoatOpts): void {
  const half = (o.length ?? 4.2) * 0.45;
  const a = beach(z - half, water), b = beach(z + half, water);
  const tilt = Math.atan((a - b) / (2 * half));
  g.at(x, (a + b) / 2, z, 0, () => g.with(new Matrix4().makeRotationX(tilt), () => boat(g, 0, 0.1, 0, rotY, rng, o)));
}

/** A small window with a stone sill and, if given, painted shutters folded back. */
function pane(g: Geo, x: number, y: number, z: number, facing: Facing, w: number, h: number, shutters?: Color): void {
  onFace(g, x, y, z, facing, () => {
    g.box(0, 0, 0, w, h, 0.1, Pal.glow, { surf: Surf.Glow });
    g.box(0, h, 0.03, w + 0.2, 0.09, 0.14, Pal.timberDark, { surf: Surf.Wood });
    g.box(0, -0.07, 0.03, w + 0.14, 0.07, 0.16, Pal.ashlar, { surf: Surf.Stone });
    if (shutters) for (const s of [-1, 1]) g.box(s * (w / 2 + 0.15), -0.02, 0.05, 0.26, h + 0.04, 0.05, shutters, { surf: Surf.Wood });
  });
}

/** Octopus hung over a line between two poles to dry. The line runs along z. */
function octopusLine(g: Geo, x: number, z0: number, z1: number, rng: Rng): void {
  const h = 1.72;
  for (const z of [z0, z1]) g.strut([x, -0.1, z], [x + rng.range(-0.04, 0.04), h + 0.12, z], 0.08, Pal.timber);
  g.strut([x, h, z0 - 0.08], [x, h - 0.06, z1 + 0.08], 0.03, Pal.wool, { surf: Surf.Cloth });
  const n = Math.floor((z1 - z0 - 0.3) / 0.38);
  for (let i = 0; i < n; i++) {
    const z = z0 + 0.34 + i * ((z1 - z0 - 0.68) / Math.max(1, n - 1)) + rng.range(-0.04, 0.04);
    const y = h - 0.06 * ((z - z0) / (z1 - z0)) - 0.02;
    const col = vary(blend(Pal.wool, rng.chance(0.5) ? Pal.madder : Pal.redOchre, rng.range(0.28, 0.5)), 0.08, rng.next());
    const s = rng.range(0.85, 1.1);
    // The mantle draped over the line, the arms hanging below it.
    g.lathe(x, y - 0.3 * s, z, [[0.05 * s, 0], [0.1 * s, 0.08 * s], [0.11 * s, 0.2 * s], [0.07 * s, 0.3 * s], [0.02 * s, 0.35 * s]], 7, col, { smooth: true });
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 + rng.range(-0.3, 0.3), spread = rng.range(0.08, 0.17);
      g.strut([x + Math.cos(a) * 0.05, y - 0.27 * s, z + Math.sin(a) * 0.05], [x + Math.cos(a) * spread, y - rng.range(0.8, 0.98) * s, z + Math.sin(a) * spread], 0.035, tint(col, 0.94), { surf: Surf.Plain });
    }
  }
}

// ---------------------------------------------------------------- stage A

function fishingBeach(g: Geo, rng: Rng, level: number, fresh: Fresh, water: number): BuildingModel {
  const W = 2.8, L = 3.6, H = rng.range(1.75, 1.9), rise = rng.range(1.45, 1.6);
  const cx = -2.5, cz = -1.0;
  const z1 = cz + L / 2, x1 = cx + W / 2;
  const stone = vary(Pal.fieldstone, 0.07, rng.next());
  const props = rng.fork(1), more = rng.fork(2);
  const fire: [number, number, number] = [-0.2, 0.35, 1.3];

  // The hut: rubble walls on a footing of bigger stones.
  g.part(() => {
    g.box(cx, -0.25, cz, W + 0.3, 0.5, L + 0.3, Pal.fieldstoneDark, { surf: Surf.Stone });
    g.box(cx, 0.2, cz, W, H - 0.2, L, stone, { surf: Surf.Stone, taper: 0.96, grime: 0.9 });
  }, fresh(1));
  // Steep thatch, its gable end of stone toward the sea.
  g.part(() => pitchedRoof(g, cx, H, cz, W * 0.96, L * 0.96, rise, { kind: 'thatch', gable: tint(stone, 0.96), gableSurf: Surf.Stone }), fresh(1));
  g.part(() => {
    doorway(g, cx, 0, z1 - 0.02, '+z', 0.85, 1.45, { frame: Pal.timberDark, glow: true });
    g.box(cx, 1.45, z1 + 0.02, 1.4, 0.16, 0.2, Pal.timber, { surf: Surf.Wood });
    g.box(cx, 0, z1 + 0.45, 1.2, 0.07, 0.6, tint(Pal.bayRock, 0.92), { surf: Surf.Stone });
    pane(g, x1 - 0.02, 0.95, cz + 0.3, '+x', 0.36, 0.4);
  }, fresh(1));
  // A fire on the sand outside, with a pot on three sticks over it.
  g.part(() => {
    hearth(g, fire[0], 0, fire[2], props);
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2 + 0.4;
      g.strut([fire[0] + Math.cos(a) * 0.5, 0, fire[2] + Math.sin(a) * 0.5], [fire[0], 1.0, fire[2]], 0.045, Pal.timberDark);
    }
    jar(g, fire[0], 0.42, fire[2], 0.75, props, 'jar');
  }, fresh(1));
  // The boat, drawn up on the sand, bow to the land, on a roller.
  g.part(() => {
    logX(g, -2.2, 0.08, 2.25, 1.3, 0.08, Pal.timberLight);
    beachedBoat(g, -2.2, EDGE + 1.7, Math.PI + 0.06, props, water, { length: 3.8, oars: 2 });
  }, fresh(1));
  g.part(() => netRack(g, 0.9, 0, -2.4, 2.6, props), fresh(1));
  g.part(() => netRack(g, 3.75, 0, -0.9, 2.2, props, Math.PI / 2), fresh(1));
  g.part(() => {
    basket(g, -1.0, 0, 1.15, 1.0, blend(Pal.limestone, Pal.seaBlue, 0.15));
    jar(g, -1.55, 0, 1.45, 1.1, props, 'amphora');
    basket(g, -3.7, 0, 1.3, 0.9);
    // Oars and a fish spear leant against the east wall.
    g.strut([x1 + 0.38, 0, -1.9], [x1 + 0.04, 1.7, -1.7], 0.05, Pal.timberLight);
    g.strut([x1 + 0.45, 0, -1.4], [x1 + 0.04, 1.65, -1.3], 0.05, Pal.timberLight);
    g.strut([x1 + 0.3, 0, -0.6], [x1 + 0.04, 1.9, -0.75], 0.04, Pal.timberDark);
    // Stone anchors by the boat.
    for (const [ax, az] of [[-0.9, 2.75], [-0.55, 3.0]] as const) {
      g.box(ax, 0, az, 0.34, 0.2, 0.26, vary(Pal.bayRock, 0.1, props.next()), { surf: Surf.Stone, taper: 0.75, rotY: props.range(0, 2) });
    }
  }, fresh(1));

  if (level >= 2) {
    const sx = 1.9;
    // The slip: cross baulks laid down the beach and into the water, and two rails over them.
    const slip = (za: number, zb: number, first: boolean): void => {
      const pts: number[] = [];
      for (let z = za; z <= zb + 0.01; z += 0.55) pts.push(z);
      for (const z of first ? pts : pts.slice(1)) g.box(sx + more.range(-0.04, 0.04), beach(z, water) - 0.05, z, 1.5 + more.range(-0.1, 0.1), 0.15, 0.2, vary(Pal.timber, 0.12, more.next()), { surf: Surf.Wood, grime: 0.4 });
      for (let i = 0; i + 1 < pts.length; i++) {
        const a = pts[i] as number, b = pts[i + 1] as number;
        for (const s of [-1, 1]) g.strut([sx + s * 0.5, beach(a, water) + 0.16, a - 0.05], [sx + s * 0.5, beach(b, water) + 0.16, b + 0.05], 0.14, Pal.timberDark);
      }
    };
    g.part(() => slip(1.6, 5.45, true), fresh(2));
    g.part(() => {
      slip(5.45, 8.75, false);
      // Stakes that hold its foot.
      for (const s of [-1, 1]) g.strut([sx + s * 0.78, floor(8.8, water) - 0.1, 8.8], [sx + s * 0.78, water + 0.45, 8.8], 0.12, Pal.timberDark);
    }, fresh(2));
    // The second boat, afloat beside the slip, on a line to a post on the beach.
    g.part(() => {
      boat(g, 3.45, water, 9.5, 0.12, more, { length: 3.4, oars: 2 });
      const py = beach(7.0, water);
      g.strut([2.95, py - 0.2, 7.0], [2.97, py + 0.85, 7.0], 0.12, Pal.timberDark);
      g.strut([2.97, py + 0.75, 7.0], [3.25, water + 0.42, 7.85], 0.025, Pal.wool);
    }, fresh(2));
    g.part(() => octopusLine(g, 3.7, 0.9, 3.0, more), fresh(2));
    g.part(() => {
      basket(g, 0.55, 0, 2.0, 1.1, blend(Pal.limestone, Pal.seaBlue, 0.15));
      basket(g, 0.15, 0, 2.6, 0.9, Pal.limestone);
      basket(g, 3.1, 0, 1.45, 0.85);
      jar(g, 3.1, 0, 2.3, 1.0, more, 'jar');
    }, fresh(2));
  }

  return { geometry: g.build(), core: { x: cx, z: cz, w: W + 0.6, d: L + 0.6, h: H + rise * 0.6 }, partCount: g.partCount, smoke: [fire], lamp: [fire[0], 0.5, fire[2]] };
}

// ---------------------------------------------------------------- stage B

function fishQuay(g: Geo, rng: Rng, level: number, fresh: Fresh, water: number): BuildingModel {
  const W = 4.0, D = 4.2, H = rng.range(2.75, 2.9), rise = 0.95;
  const cx = -2.1, cz = -0.8;
  const x1 = cx + W / 2, zf = cz + D / 2;
  const white = vary(Pal.whitewash, 0.03, rng.next());
  const paint = rng.pick([Pal.seaBlue, Pal.seaBlueDark]);
  const props = rng.fork(3), more = rng.fork(4);
  // The quay.
  const QX = 1.2, QW = 2.0, Q0 = 2.9, Q1 = 11.2, top = 0.15;
  const door = 2.3;

  // The boathouse: a course of squared stone, broken for the door, then whitewash.
  g.part(() => {
    const base = 0.55, out = 0.1, sw = (W + 2 * out - door) / 2;
    g.box(cx, -0.3, cz - D / 2 + 0.05, W + 2 * out, base + 0.3, 0.3, Pal.ashlar, { surf: Surf.Stone, grime: 0.6 });
    for (const s of [-1, 1]) {
      g.box(cx + s * (W / 2 - 0.05), -0.3, cz, 0.3, base + 0.3, D + 2 * out, Pal.ashlar, { surf: Surf.Stone, grime: 0.6 });
      g.box(cx + s * (door / 2 + sw / 2), -0.3, zf - 0.05, sw, base + 0.3, 0.3, Pal.ashlar, { surf: Surf.Stone, grime: 0.6 });
    }
  }, fresh(3));
  g.part(() => g.box(cx, 0, cz, W, H, D, white, { surf: Surf.Plaster, grime: 0.35 }), fresh(3));
  g.part(() => pitchedRoof(g, cx, H, cz, W, D, rise, { ridge: 'z', kind: 'tile', gable: white }), fresh(3));
  // The wide door to the sea, its leaves folded back, and windows on the east.
  g.part(() => {
    doorway(g, cx, 0, zf, '+z', door, 2.15, { frame: Pal.timberDark, glow: false });
    for (const s of [-1, 1]) g.box(cx + s * (door / 2 + 0.2), 0.03, zf + 0.62, 0.07, 2.05, 1.1, paint, { surf: Surf.Wood });
    pane(g, x1 + 0.01, 1.35, cz - 0.6, '+x', 0.5, 0.6, paint);
    pane(g, cx + 1.45, 2.45, zf + 0.01, '+z', 0.3, 0.32);
    pane(g, cx - 1.45, 2.45, zf + 0.01, '+z', 0.3, 0.32);
  }, fresh(3));
  // A paved hard before the door, and a boat run half into the house.
  g.part(() => {
    g.box(cx, 0, zf + 1.05, door + 0.6, 0.05, 2.0, tint(Pal.ashlar, 0.93), { surf: Surf.Stone });
    for (const zz of [1.9, 2.6]) logX(g, cx, 0.12, zz, 1.1, 0.07, Pal.timberLight);
    boat(g, cx, 0.2, zf + 0.75, 0, props, { length: 3.2, oars: 0 });
  }, fresh(3));

  // The quay: squared stone from the plot's edge out into the sea, solid to the bed.
  const segs = 8, len = (Q1 - Q0) / segs;
  const block = (i: number): void => {
    const a = Q0 + i * len, b = a + len, mid = (a + b) / 2;
    const bottom = Math.max(-2.5, Math.min(-0.2, floor(b, water) - 0.15));
    g.box(QX, bottom, mid, QW, top - 0.12 - bottom, len + 0.01, vary(Pal.ashlar, 0.05, props.next()), { surf: Surf.Stone, grime: 1 });
    // The capstones: big slabs, a little proud of the face.
    for (let k = 0; k < 2; k++) {
      g.box(QX, top - 0.12, a + (k + 0.5) * (len / 2), QW + 0.1, 0.12, len / 2 - 0.03, vary(tint(Pal.ashlar, 1.04), 0.06, props.next()), { surf: Surf.Stone });
    }
  };
  g.part(() => { for (let i = 0; i < 3; i++) block(i); }, fresh(3));
  g.part(() => { for (let i = 3; i < 6; i++) block(i); }, fresh(3));
  g.part(() => { for (let i = 6; i < segs; i++) block(i); }, fresh(3));
  // Stone bollards along both edges, and a light on a post at the end.
  const bollards: [number, number][] = [[QX - 0.82, 4.1], [QX + 0.82, 4.1], [QX + 0.82, 6.5], [QX - 0.82, 8.6], [QX + 0.82, 8.6], [QX - 0.82, 10.1], [QX + 0.82, 10.7]];
  g.part(() => {
    for (const [bx, bz] of bollards) {
      g.cyl(bx, top, bz, 0.13, 0.11, 0.36, 8, tint(Pal.ashlar, 0.9), { surf: Surf.Stone, grime: 0.4 });
      g.cyl(bx, top + 0.36, bz, 0.16, 0.12, 0.08, 8, tint(Pal.ashlar, 0.95), { surf: Surf.Stone });
    }
    g.strut([QX, top, Q1 - 0.35], [QX, top + 1.7, Q1 - 0.35], 0.12, Pal.timberDark);
    g.lathe(QX, top + 1.7, Q1 - 0.35, [[0.07, 0], [0.2, 0.1], [0.22, 0.18]], 8, Pal.bronze, { smooth: true, surf: Surf.Glazed });
    g.cyl(QX, top + 1.82, Q1 - 0.35, 0.14, 0, 0.3, 5, Pal.fire, { surf: Surf.Fire, noCaps: true });
  }, fresh(3));
  // Two boats moored stern to the quay on its west side.
  for (const [bz, bl] of [[8.6, 3.4], [10.1, 3.2]] as const) {
    g.part(() => {
      boat(g, QX - QW / 2 - bl * 0.57 - 0.07, water, bz, -Math.PI / 2, props, { length: bl, oars: 2 });
      g.strut([QX - 0.82, top + 0.3, bz], [QX - QW / 2 - 0.15, water + 0.6, bz + 0.05], 0.025, Pal.wool);
    }, fresh(3));
  }
  // A net on poles and baskets of the catch by the root of the quay.
  g.part(() => netRack(g, 4.05, 0, 1.2, 2.0, props, Math.PI / 2), fresh(3));
  g.part(() => {
    basket(g, 3.2, 0, 2.5, 1.1, blend(Pal.limestone, Pal.seaBlue, 0.15));
    basket(g, 2.75, 0, 2.85, 0.9, Pal.limestone);
    basket(g, QX + 0.55, top, 3.4, 0.9);
    jar(g, 0.7, 0, 2.3, 1.0, props, 'jar');
  }, fresh(3));

  let smoke: [number, number, number] | null = null;
  if (level >= 4) {
    // The salting shed: three whitewashed walls and an open front on red posts.
    const sx = 2.6, sz = -1.85, sw = 2.8, sd = 2.1, sh = 2.3;
    const sz1 = sz + sd / 2;
    g.part(() => {
      g.box(sx, -0.3, sz - sd / 2 + 0.15, sw, 0.75, 0.3, Pal.ashlar, { surf: Surf.Stone, grime: 0.6 });
      for (const s of [-1, 1]) g.box(sx + s * (sw / 2 - 0.15), -0.3, sz, 0.3, 0.75, sd, Pal.ashlar, { surf: Surf.Stone, grime: 0.6 });
      g.box(sx, 0.45, sz - sd / 2 + 0.15, sw - 0.04, sh - 0.45, 0.26, tint(white, 0.99), { surf: Surf.Plaster, grime: 0.3 });
      for (const s of [-1, 1]) g.box(sx + s * (sw / 2 - 0.15), 0.45, sz, 0.26, sh - 0.45, sd - 0.04, tint(white, 0.99), { surf: Surf.Plaster, grime: 0.3 });
      for (const s of [-1, 1]) column(g, sx + s * (sw / 2 - 0.15), 0, sz1 - 0.12, sh, { style: 'post', color: Pal.madder });
      g.box(sx, sh - 0.2, sz1 - 0.12, sw, 0.2, 0.24, Pal.timberDark, { surf: Surf.Wood });
    }, fresh(4));
    g.part(() => pitchedRoof(g, sx, sh, sz, sw, sd, 0.5, { ridge: 'x', kind: 'tile', gable: white }), fresh(4));
    // Inside: stone troughs of fish in brine, and a heap of salt.
    g.part(() => {
      for (const s of [-1, 1]) {
        g.box(sx + s * 0.62, 0, sz - 0.3, 1.0, 0.5, 0.7, tint(Pal.ashlar, 0.92), { surf: Surf.Stone, grime: 0.5 });
        g.box(sx + s * 0.62, 0.45, sz - 0.3, 0.84, 0.06, 0.54, blend(Pal.seaShallow, Pal.whitewash, 0.5), { surf: Surf.Glazed });
        for (let k = 0; k < 4; k++) g.box(sx + s * 0.62 - 0.3 + k * 0.2, 0.5, sz - 0.3 + more.range(-0.1, 0.1), 0.08, 0.04, 0.3, vary(Pal.limestone, 0.15, more.next()), { taper: [1, 0.4] });
      }
      g.cyl(sx + 0.9, 0, sz + 0.45, 0.42, 0.05, 0.5, 8, Pal.whitewash, { grime: 0.2 });
    }, fresh(4));
    // Amphorae in rows: along the quay, and before the shed.
    g.part(() => {
      for (let i = 0; i < 6; i++) jar(g, QX - 0.42, top, 3.5 + i * 0.4, more.range(1.0, 1.1), more, 'amphora');
      for (let i = 0; i < 5; i++) jar(g, QX - 0.0, top, 4.0 + i * 0.4, more.range(1.0, 1.1), more, 'amphora');
    }, fresh(4));
    g.part(() => {
      for (let i = 0; i < 6; i++) jar(g, 1.5 + i * 0.42, 0, sz1 + 0.5, more.range(1.0, 1.15), more, 'amphora');
    }, fresh(4));
    // A cauldron of brine on a fire beside the shed.
    const fire: [number, number, number] = [3.0, 0.4, 0.6];
    g.part(() => {
      hearth(g, fire[0], 0, fire[2], more);
      g.lathe(fire[0], 0.22, fire[2], [[0.12, 0], [0.3, 0.12], [0.34, 0.3], [0.32, 0.38]], 8, Pal.bronze, { smooth: true, surf: Surf.Glazed });
    }, fresh(4));
    smoke = fire;
    // The sailing boat, moored along the east side of the quay near its end.
    g.part(() => {
      boat(g, 3.0, water, 9.8, 0, more, { length: 4.0, mast: 'furled', oars: 4, sail: Pal.wool });
      g.strut([QX + 0.82, top + 0.3, 8.6], [2.62, water + 0.5, 8.1], 0.025, Pal.wool);
      g.strut([QX + 0.82, top + 0.3, 10.7], [2.62, water + 0.5, 11.2], 0.025, Pal.wool);
    }, fresh(4));
  }

  const model: BuildingModel = {
    geometry: g.build(),
    core: { x: cx, z: cz, w: W + 0.5, d: D + 0.5, h: H + rise * 0.6 },
    partCount: g.partCount,
    lamp: [QX, top + 1.95, Q1 - 0.35],
  };
  if (smoke) model.smoke = [smoke];
  return model;
}
