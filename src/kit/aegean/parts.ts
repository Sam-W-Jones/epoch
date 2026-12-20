import type { Color } from 'three';
import type { Rng } from '../../core/rng';
import { Geo, Surf, type SurfId } from '../geo';
import { Pal, blend, tint, vary } from '../palette';
import { slab } from '../parts';

/**
 * Parts every Aegean recipe is built from. They are what make the kit read as
 * one people's work: pitched roofs of thatch and then of tile, drystone walls,
 * columns that taper downward, tall storage jars, olives, pines and boats.
 *
 * Everything here draws into the Geo's current part. Positions are in the
 * caller's frame; y is the ground the thing stands on.
 */

export type RoofKind = 'thatch' | 'tile';

export interface RoofOpts {
  /** The axis the ridge runs along. Default 'z'. */
  ridge?: 'x' | 'z';
  kind?: RoofKind;
  /** How far the roof oversails the walls at the eaves and at the gables. */
  eaves?: number;
  verge?: number;
  /** Fill the triangle under each end of the roof with wall of this colour. */
  gable?: Color;
  gableSurf?: SurfId;
  color?: Color;
}

/**
 * A pitched roof over the rectangle w × d centred on (cx, cz), springing from
 * height y and rising `rise` to its ridge. Thatch is thick and shaggy; tile is
 * thin, with the ribs of its cover tiles running down the slope.
 */
export function pitchedRoof(g: Geo, cx: number, y: number, cz: number, w: number, d: number, rise: number, o: RoofOpts = {}): void {
  const alongX = o.ridge === 'x';
  const kind = o.kind ?? 'tile';
  const span = alongX ? d : w, len = alongX ? w : d;
  const eaves = o.eaves ?? (kind === 'thatch' ? 0.45 : 0.32), verge = o.verge ?? (kind === 'thatch' ? 0.3 : 0.22);
  const thick = kind === 'thatch' ? 0.24 : 0.1;
  const col = o.color ?? (kind === 'thatch' ? Pal.thatch : Pal.terracotta);
  const surf = kind === 'thatch' ? Surf.Reed : Surf.Plain;
  const half = span / 2, X = half + eaves, L = len / 2 + verge;
  // The slope carried on past the wall to the edge of the eaves.
  const yE = -(eaves * rise) / half;
  const top = rise + thick * 0.6;

  g.at(cx, y, cz, alongX ? Math.PI / 2 : 0, () => {
    if (o.gable) g.extrude([[-half, 0], [half, 0], [0, rise]], -len / 2, len / 2, o.gable, { surf: o.gableSurf ?? Surf.Plaster });
    slab(g, [0, top, -L], [0, top, L], [X, yE + thick * 0.6, L], [X, yE + thick * 0.6, -L], thick, col, surf);
    slab(g, [-X, yE + thick * 0.6, -L], [-X, yE + thick * 0.6, L], [0, top, L], [0, top, -L], thick, col, surf);
    if (kind === 'thatch') {
      // A second coat over the lower half, and the poles that hold the ridge down.
      const m = 0.52, lift = 0.07, xm = X * m, ym = top + (yE + thick * 0.6 - top) * m + lift;
      for (const s of [-1, 1]) {
        const a: [number, number, number] = [s * xm, ym, -L - 0.04], b: [number, number, number] = [s * xm, ym, L + 0.04];
        const c: [number, number, number] = [s * (X + 0.06), yE + thick * 0.6 + lift, L + 0.04], e: [number, number, number] = [s * (X + 0.06), yE + thick * 0.6 + lift, -L - 0.04];
        if (s > 0) slab(g, a, b, c, e, thick * 0.7, tint(col, 0.93), surf);
        else slab(g, e, c, b, a, thick * 0.7, tint(col, 0.93), surf);
      }
      g.strut([0, top + 0.05, -L - 0.12], [0, top + 0.05, L + 0.12], 0.13, Pal.timberDark, { surf: Surf.Wood });
      for (const zz of [-L + 0.12, L - 0.12]) {
        for (const s of [-1, 1]) g.strut([s * 0.42, top - 0.34, zz], [-s * 0.2, top + 0.4, zz], 0.06, Pal.timber, { surf: Surf.Wood });
      }
    } else {
      // Cover tiles: ribs down the slope, a ridge of half-round tiles, and a timber edge under the eaves.
      const dark = tint(col, 0.8);
      const n = Math.max(2, Math.round((2 * L) / 0.46));
      for (let i = 0; i <= n; i++) {
        const zz = -L + 0.05 + ((2 * L - 0.1) * i) / n;
        for (const s of [-1, 1]) g.strut([s * 0.06, top + 0.02, zz], [s * (X - 0.02), yE + thick * 0.6 + 0.02, zz], 0.075, dark);
      }
      g.strut([0, top + 0.05, -L - 0.02], [0, top + 0.05, L + 0.02], 0.17, tint(col, 0.88));
      for (const s of [-1, 1]) g.strut([s * (X - 0.05), yE - thick * 0.4, -L + 0.03], [s * (X - 0.05), yE - thick * 0.4, L - 0.03], 0.09, Pal.timberDark, { surf: Surf.Wood });
    }
  });
}

/**
 * A lean-to roof over w × d centred on (cx, cz): `high` is the height of its
 * upper edge, which is on the side named by `falls` reversed. `falls` is the
 * direction water runs off it.
 */
export function shedRoof(g: Geo, cx: number, cz: number, w: number, d: number, high: number, low: number, falls: '+x' | '-x' | '+z' | '-z', kind: RoofKind = 'tile', color?: Color): void {
  const thick = kind === 'thatch' ? 0.2 : 0.09;
  const col = color ?? (kind === 'thatch' ? Pal.thatch : Pal.terracotta);
  const surf = kind === 'thatch' ? Surf.Reed : Surf.Plain;
  const turn = falls === '+z' ? 0 : falls === '+x' ? Math.PI / 2 : falls === '-z' ? Math.PI : -Math.PI / 2;
  const across = falls === '+z' || falls === '-z' ? w : d, run = falls === '+z' || falls === '-z' ? d : w;
  g.at(cx, 0, cz, turn, () => {
    const X = across / 2, Z = run / 2;
    slab(g, [-X, high, -Z], [-X, low, Z], [X, low, Z], [X, high, -Z], thick, col, surf);
    if (kind === 'tile') {
      const n = Math.max(2, Math.round(across / 0.46));
      for (let i = 0; i <= n; i++) {
        const xx = -X + 0.05 + ((across - 0.1) * i) / n;
        g.strut([xx, high + 0.02, -Z + 0.03], [xx, low + 0.02, Z - 0.02], 0.075, tint(col, 0.8));
      }
    }
  });
}

/**
 * A wall of gathered stones laid dry, from one point to another: uneven along
 * its top, with a darker foot. Leave gaps by calling it twice.
 */
export function drystone(g: Geo, from: readonly [number, number], to: readonly [number, number], y: number, height: number, rng: Rng, o: { thick?: number; color?: Color } = {}): void {
  const thick = o.thick ?? 0.42, base = o.color ?? Pal.fieldstone;
  const dx = to[0] - from[0], dz = to[1] - from[1];
  const len = Math.hypot(dx, dz);
  if (len < 0.2) return;
  const rot = Math.atan2(-dz, dx);
  const n = Math.max(1, Math.round(len / 0.85));
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    const h = height * rng.range(0.86, 1.08);
    g.box(from[0] + dx * t, y - 0.08, from[1] + dz * t, len / n + 0.04, h + 0.08, thick * rng.range(0.92, 1.1), vary(base, 0.1, rng.next()), { rotY: rot, surf: Surf.Stone, taper: [1, 0.78], grime: 0.7 });
    // A loose capstone here and there.
    if (rng.chance(0.45)) g.box(from[0] + dx * t + rng.range(-0.1, 0.1), y + h - 0.02, from[1] + dz * t, rng.range(0.3, 0.5), rng.range(0.09, 0.15), thick * 0.7, vary(Pal.bayRock, 0.1, rng.next()), { rotY: rot + rng.range(-0.3, 0.3), taper: 0.8 });
  }
}

export interface ColumnOpts {
  radius?: number;
  /** post: a squared timber. minoan: a painted shaft, narrower at the foot, under a cushion capital. stone: a plain drum column. */
  style?: 'post' | 'minoan' | 'stone';
  color?: Color;
  capital?: Color;
}

/** A post or column standing on y, `height` to the top of its capital. */
export function column(g: Geo, x: number, y: number, z: number, height: number, o: ColumnOpts = {}): void {
  const style = o.style ?? 'minoan';
  if (style === 'post') {
    const r = o.radius ?? 0.11;
    g.box(x, y, z, r * 2, height - 0.12, r * 2, o.color ?? Pal.timber, { surf: Surf.Wood, grime: 0.5 });
    g.box(x, y + height - 0.12, z, r * 3.4, 0.12, r * 3.4, Pal.timberDark, { surf: Surf.Wood });
    return;
  }
  const r = o.radius ?? 0.2;
  if (style === 'minoan') {
    const shaft = o.color ?? Pal.madder, cap = o.capital ?? Pal.bitumen;
    g.cyl(x, y, z, r * 1.25, r * 1.25, 0.1, 10, Pal.ashlar, { surf: Surf.Stone });
    g.cyl(x, y + 0.1, z, r * 0.78, r, height - 0.46, 10, shaft, { smooth: true, grime: 0.25 });
    g.lathe(x, y + height - 0.36, z, [[r * 1.02, 0], [r * 1.5, 0.1], [r * 1.5, 0.2], [r * 1.1, 0.24]], 10, cap, { smooth: true });
    g.box(x, y + height - 0.12, z, r * 3.3, 0.12, r * 3.3, tint(Pal.ashlar, 0.96), { surf: Surf.Stone });
    return;
  }
  const stone = o.color ?? Pal.ashlar;
  g.cyl(x, y, z, r * 1.2, r * 1.2, 0.09, 10, tint(stone, 0.95), { surf: Surf.Stone });
  g.cyl(x, y + 0.09, z, r, r * 0.84, height - 0.37, 10, stone, { smooth: true, grime: 0.3 });
  g.lathe(x, y + height - 0.28, z, [[r * 0.86, 0], [r * 1.35, 0.14], [r * 1.35, 0.17]], 10, stone, { smooth: true });
  g.box(x, y + height - 0.11, z, r * 3.0, 0.11, r * 3.0, tint(stone, 1.03), { surf: Surf.Stone });
}

const PITHOS: readonly (readonly [number, number])[] = [[0.2, 0], [0.34, 0.16], [0.46, 0.5], [0.48, 0.86], [0.4, 1.16], [0.26, 1.32], [0.3, 1.4], [0.26, 1.44]];

/** A pithos: a storage jar as tall as a man, banded with rope pattern. scale 1 stands 1.44 high. */
export function pithos(g: Geo, x: number, y: number, z: number, scale: number, rng: Rng): void {
  const col = vary(rng.chance(0.5) ? Pal.firedBrick : Pal.mudbrickLight, 0.1, rng.next());
  g.lathe(x, y, z, PITHOS.map(([r, h]) => [r * scale, h * scale] as const), 9, col, { smooth: true, grime: 0.4 });
  for (const h of [0.42, 0.8, 1.1]) {
    const r = (h < 0.5 ? 0.45 : h < 1 ? 0.5 : 0.44) * scale;
    g.cyl(x, y + h * scale, z, r, r, 0.05 * scale, 9, tint(col, 0.74), { smooth: true, noCaps: true });
  }
}

/** A row of pithoi from one point to another. */
export function pithoi(g: Geo, from: readonly [number, number], to: readonly [number, number], y: number, count: number, rng: Rng, scale = 1): void {
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0.5 : i / (count - 1);
    pithos(g, from[0] + (to[0] - from[0]) * t, y, from[1] + (to[1] - from[1]) * t, scale * rng.range(0.88, 1.08), rng);
  }
}

/** An olive tree: a short twisted trunk under a wide, grey-green crown. */
export function olive(g: Geo, x: number, y: number, z: number, height: number, rng: Rng): void {
  const trunk = height * 0.36;
  const bark = vary(Pal.timberDark, 0.14, rng.next());
  const lean = rng.range(-0.22, 0.22), lean2 = rng.range(-0.22, 0.22);
  g.strut([x, y - 0.1, z], [x + lean, y + trunk * 0.62, z + lean2], 0.3, bark, { surf: Surf.Wood, grime: 0.5 });
  g.strut([x + lean, y + trunk * 0.55, z + lean2], [x + lean * 0.3 + 0.28, y + trunk + 0.2, z + lean2 * 0.4], 0.2, bark, { surf: Surf.Wood });
  g.strut([x + lean, y + trunk * 0.55, z + lean2], [x + lean - 0.3, y + trunk + 0.24, z + lean2 + 0.16], 0.18, bark, { surf: Surf.Wood });
  const blobs = rng.int(3, 5);
  for (let i = 0; i < blobs; i++) {
    const a = (i / blobs) * Math.PI * 2 + rng.range(-0.4, 0.4), d = i === 0 ? 0 : height * rng.range(0.16, 0.26);
    const r = height * rng.range(0.24, 0.32), h = height * rng.range(0.34, 0.46);
    const col = blend(Pal.oliveLeaf, Pal.oliveLeafDark, rng.next());
    g.lathe(x + Math.cos(a) * d, y + trunk - 0.05 + rng.range(-0.08, 0.2), z + Math.sin(a) * d, [[r * 0.45, 0], [r, h * 0.36], [r * 0.82, h * 0.72], [r * 0.25, h]], 7, col);
  }
}

/** A pine. `umbrella` gives the flat-topped stone pine of the coast; otherwise it is a tall cone. */
export function pine(g: Geo, x: number, y: number, z: number, height: number, rng: Rng, umbrella = rng.chance(0.55)): void {
  const bark = vary(Pal.timber, 0.14, rng.next());
  const col = blend(Pal.pine, Pal.pineDark, rng.next());
  if (umbrella) {
    const trunk = height * 0.62, r = height * rng.range(0.3, 0.38), c = height - trunk;
    const lean = rng.range(-0.3, 0.3);
    g.strut([x, y - 0.15, z], [x + lean, y + trunk + c * 0.2, z + lean * 0.5], 0.26, bark, { surf: Surf.Wood, grime: 0.5 });
    g.lathe(x + lean, y + trunk, z + lean * 0.5, [[r * 0.3, 0], [r, c * 0.3], [r * 0.9, c * 0.62], [r * 0.45, c * 0.92], [0.04, c]], 8, col);
    g.lathe(x + lean + r * 0.3, y + trunk + c * 0.22, z + lean * 0.5 + r * 0.3, [[r * 0.3, 0], [r * 0.58, c * 0.24], [r * 0.4, c * 0.55], [0.04, c * 0.68]], 6, tint(col, 1.15));
    return;
  }
  const trunk = height * 0.2, c = height - trunk, r = height * rng.range(0.17, 0.22);
  g.cyl(x, y - 0.15, z, 0.18, 0.1, trunk + 0.6, 6, bark, { surf: Surf.Wood, grime: 0.5 });
  g.lathe(x, y + trunk, z, [[r * 0.5, 0], [r, c * 0.12], [r * 0.7, c * 0.42], [r * 0.82, c * 0.46], [r * 0.42, c * 0.74], [r * 0.5, c * 0.77], [0.03, c]], 7, col);
}

/** A cypress: a dark, narrow spindle. */
export function cypress(g: Geo, x: number, y: number, z: number, height: number, rng: Rng): void {
  const r = height * rng.range(0.085, 0.11);
  g.cyl(x, y - 0.1, z, 0.1, 0.08, height * 0.14 + 0.1, 5, Pal.timberDark, { surf: Surf.Wood });
  g.lathe(x, y + height * 0.08, z, [[r * 0.5, 0], [r, height * 0.16], [r * 0.95, height * 0.45], [r * 0.6, height * 0.74], [0.03, height * 0.92]], 7, vary(Pal.cypress, 0.08, rng.next()));
}

/** A row of vines on stakes, from one point to another. */
export function vineRow(g: Geo, from: readonly [number, number], to: readonly [number, number], y: number, rng: Rng, lift = (_x: number, _z: number): number => 0): void {
  const len = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const n = Math.max(2, Math.round(len / 0.95));
  for (let i = 0; i <= n; i++) {
    const t = i / n, x = from[0] + (to[0] - from[0]) * t, z = from[1] + (to[1] - from[1]) * t;
    const yy = y + lift(x, z);
    g.box(x, yy - 0.1, z, 0.06, 0.95, 0.06, Pal.timber, { surf: Surf.Wood });
    const s = rng.range(0.3, 0.42);
    g.cyl(x + rng.range(-0.05, 0.05), yy + 0.28, z, s, s * 0.5, rng.range(0.5, 0.7), 6, blend(Pal.vine, Pal.palmDark, rng.next() * 0.5), { rotY: rng.range(0, 1) });
  }
}

export interface BoatOpts {
  length?: number;
  hull?: Color;
  /** A mast, with its sail furled on the yard or set. */
  mast?: 'none' | 'furled' | 'set';
  sail?: Color;
  /** Oars shipped along the gunwales. */
  oars?: number;
  /** The painted eye at the bow. */
  eye?: boolean;
  /** The colour of the painted top strake. */
  band?: Color;
}

/**
 * A plank-built boat with a high prow, its keel along z and its bow toward
 * +z. y is what it rests on: the water's surface, or the sand.
 */
export function boat(g: Geo, x: number, y: number, z: number, rotY: number, rng: Rng, o: BoatOpts = {}): void {
  const L = o.length ?? 4.2, W = L * 0.24;
  const hull = o.hull ?? vary(Pal.timber, 0.1, rng.next());
  const trim = Pal.pitch;
  const band = o.band ?? rng.pick([Pal.seaBlue, Pal.madder, Pal.saffron, Pal.whitewash]);
  g.at(x, y - 0.14, z, rotY, () => {
    // The hull: planked over frames, double-ended, its sheer sweeping up to bow and stern.
    const B = W * 0.59;
    const beam = (t: number): number => Math.max(0.05, B * Math.pow(1 - Math.pow(Math.abs(t), 2.4), 0.85));
    const keel = (t: number): number => 0.2 * Math.pow(Math.abs(t), 3.2);
    const sheer = (t: number): number => 0.5 + 0.1 * t * t + 0.2 * Math.pow(Math.abs(t), 5) + (t > 0 ? 0.08 * t * t : 0);
    const at = (t: number, k: number): [number, number, number] => [beam(t) * (k === 0 ? 0 : k * 0.42), keel(t), (t * L) / 2];
    const top = (t: number, s: number, out = 0, drop = 0): [number, number, number] => [s * (beam(t) + out), sheer(t) - drop, (t * L) / 2];
    const T = [-1, -0.86, -0.62, -0.3, 0, 0.3, 0.62, 0.86, 1];
    const inside = tint(hull, 0.8);
    for (let i = 0; i + 1 < T.length; i++) {
      const a = T[i] as number, b = T[i + 1] as number;
      for (const s of [-1, 1]) {
        // Outside, then the same plank seen from within, a shade darker.
        if (s < 0) g.quad(at(a, s), at(b, s), top(b, s), top(a, s), hull, Surf.Wood);
        else g.quad(at(b, s), at(a, s), top(a, s), top(b, s), hull, Surf.Wood);
        if (s < 0) g.quad(at(b, s), at(a, s), top(a, s, -0.03), top(b, s, -0.03), inside, Surf.Wood);
        else g.quad(at(a, s), at(b, s), top(b, s, -0.03), top(a, s, -0.03), inside, Surf.Wood);
        // The top strake, painted, and the rail along it.
        if (s < 0) g.quad(top(a, s, 0.012, 0.15), top(b, s, 0.012, 0.15), top(b, s, 0.012, 0.02), top(a, s, 0.012, 0.02), band);
        else g.quad(top(b, s, 0.012, 0.15), top(a, s, 0.012, 0.15), top(a, s, 0.012, 0.02), top(b, s, 0.012, 0.02), band);
        g.strut(top(a, s), top(b, s), 0.06, trim);
      }
      // The bottom boards, tarred outside.
      g.quad(at(a, -1), at(b, -1), at(b, 1), at(a, 1), inside, Surf.Wood);
      g.quad(at(a, 1), at(b, 1), at(b, -1), at(a, -1), trim);
    }
    // Thwarts to sit on.
    for (const t of [-0.5, -0.1, 0.34]) g.box(0, 0.33, (t * L) / 2, beam(t) * 1.9, 0.05, 0.17, Pal.timberLight, { surf: Surf.Wood });
    // The prow: a tall post, curved back at its head; the stern a shorter one.
    g.strut([0, keel(1) + 0.05, L * 0.5], [0, 1.28, L * 0.585], 0.13, trim);
    g.strut([0, 1.23, L * 0.585], [0, 1.64, L * 0.51], 0.1, trim);
    g.strut([0, keel(-1) + 0.05, -L * 0.5], [0, 1.05, -L * 0.565], 0.12, trim);
    if (o.eye ?? true) {
      for (const s of [-1, 1]) {
        g.box(s * (beam(0.78) + 0.02), sheer(0.78) - 0.3, L * 0.39, 0.03, 0.13, 0.22, Pal.whitewash, { rotY: -s * 0.42 });
        g.box(s * (beam(0.78) + 0.035), sheer(0.78) - 0.27, L * 0.39, 0.03, 0.07, 0.08, Pal.pitch, { rotY: -s * 0.42 });
      }
    }
    const oars = o.oars ?? 2;
    for (let i = 0; i < oars; i++) {
      const s = i % 2 === 0 ? 1 : -1, zz = -L * 0.2 + (i >> 1) * 0.5;
      g.strut([s * W * 0.3, 0.56, zz - L * 0.22], [s * W * 0.34, 0.62, zz + L * 0.3], 0.045, Pal.timberLight);
    }
    const mast = o.mast ?? 'none';
    if (mast !== 'none') {
      const H = L * 0.72, sail = o.sail ?? Pal.wool;
      g.strut([0, 0.3, L * 0.06], [0, H, L * 0.06], 0.09, Pal.timberDark, { surf: Surf.Wood });
      g.strut([-W * 1.5, H - 0.25, L * 0.06], [W * 1.5, H - 0.25, L * 0.06], 0.06, Pal.timber);
      if (mast === 'furled') g.strut([-W * 1.35, H - 0.36, L * 0.06], [W * 1.35, H - 0.36, L * 0.06], 0.16, sail, { surf: Surf.Cloth });
      else g.quad([-W * 1.4, H - 0.3, L * 0.09], [-W * 1.25, 1.0, L * 0.2], [W * 1.25, 1.0, L * 0.2], [W * 1.4, H - 0.3, L * 0.09], sail, Surf.Cloth, true);
      for (const s of [-1, 1]) g.strut([0, H - 0.05, L * 0.06], [s * W * 0.5, 0.55, -L * 0.3], 0.025, Pal.timberDark);
    }
  });
}

/** Horns of consecration: the stylised bull's horns set on shrines and along palace roofs. */
export function horns(g: Geo, x: number, y: number, z: number, width: number, color: Color = Pal.whitewash, facing: 'x' | 'z' = 'z'): void {
  g.at(x, y, z, facing === 'z' ? 0 : Math.PI / 2, () => {
    const h = width * 0.8, t = width * 0.2;
    g.box(0, 0, 0, width * 1.05, h * 0.26, t * 1.3, color, { surf: Surf.Plaster });
    for (const s of [-1, 1]) {
      g.strut([s * width * 0.22, h * 0.2, 0], [s * width * 0.44, h * 0.62, 0], t, color, { surf: Surf.Plaster });
      g.strut([s * width * 0.44, h * 0.58, 0], [s * width * 0.5, h, 0], t * 0.7, color, { surf: Surf.Plaster });
    }
  });
}

/** A net hung to dry between two poles, its floats along the foot. The poles stand along x. */
export function netRack(g: Geo, x: number, y: number, z: number, width: number, rng: Rng, rotY = 0): void {
  g.at(x, y, z, rotY, () => {
    const h = 1.7;
    for (const s of [-1, 1]) g.strut([(s * width) / 2, 0, 0], [(s * width) / 2 + s * 0.08, h, 0], 0.07, Pal.timber);
    g.strut([-width / 2 - 0.15, h - 0.06, 0], [width / 2 + 0.15, h - 0.06, 0], 0.055, Pal.timberLight);
    // The net: a sagging sheet, with floats along its foot.
    const sag = rng.range(0.2, 0.34), net = tint(Pal.wool, 0.78);
    g.quad([-width / 2 + 0.08, 0.35, 0.03], [width / 2 - 0.08, 0.35 + sag * 0.3, 0.03], [width / 2 - 0.08, h - 0.1, 0.03], [-width / 2 + 0.08, h - 0.1, 0.03], net, Surf.Cloth, true);
    const n = Math.max(2, Math.round(width / 0.4));
    for (let i = 0; i <= n; i++) g.box(-width / 2 + 0.1 + ((width - 0.2) * i) / n, 0.26 + (sag * 0.3 * i) / n, 0.04, 0.09, 0.09, 0.09, Pal.timberLight);
  });
}
