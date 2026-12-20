import { Matrix4, type Color } from 'three';
import type { Rng } from '../core/rng';
import { Geo, Surf, type SurfId, type V3 } from './geo';
import { Pal, blend, tint, vary } from './palette';

/**
 * Reusable kit parts. Each function draws one recognisable element into a Geo
 * at the current origin. Building recipes are compositions of these.
 *
 * Conventions: y is up, a building's front faces +z, units are metres.
 */

// ------------------------------------------------------------------ masonry

/** A parapet running round the top of a rectangular block. */
export function parapet(g: Geo, cx: number, y: number, cz: number, w: number, d: number, height: number, thick: number, color: Color, surf: SurfId = Surf.Brick): void {
  const hw = w / 2, hd = d / 2, t = thick;
  g.box(cx, y, cz + hd - t / 2, w, height, t, color, { surf });
  g.box(cx, y, cz - hd + t / 2, w, height, t, color, { surf });
  g.box(cx + hw - t / 2, y, cz, t, height, d - 2 * t, color, { surf });
  g.box(cx - hw + t / 2, y, cz, t, height, d - 2 * t, color, { surf });
}

/**
 * A row of merlons (the raised teeth of a battlement) from a to b.
 * along: 'x' or 'z' is the direction the row runs.
 */
export function merlons(g: Geo, along: 'x' | 'z', from: number, to: number, fixed: number, y: number, o: { width: number; gap: number; height: number; depth: number; color: Color; surf?: SurfId }): void {
  const pitch = o.width + o.gap;
  const length = to - from;
  const count = Math.max(1, Math.floor((length + o.gap) / pitch));
  const used = count * pitch - o.gap;
  let p = from + (length - used) / 2 + o.width / 2;
  for (let i = 0; i < count; i++) {
    if (along === 'x') g.box(p, y, fixed, o.width, o.height, o.depth, o.color, { surf: o.surf ?? Surf.Brick, taper: [0.86, 1] });
    else g.box(fixed, y, p, o.depth, o.height, o.width, o.color, { surf: o.surf ?? Surf.Brick, taper: [1, 0.86] });
    p += pitch;
  }
}

/**
 * A doorway on a wall whose outward normal is `facing`. (x, z) is the centre
 * of the opening on the wall surface, y its sill.
 */
export function doorway(g: Geo, x: number, y: number, z: number, facing: Facing, width: number, height: number, o: { frame?: Color; leaf?: Color; glow?: boolean } = {}): void {
  const frame = o.frame ?? Pal.timberDark;
  onFace(g, x, y, z, facing, () => {
    // The dark opening, proud of the wall by a hair so it never z-fights.
    g.box(0, 0, 0.02, width, height, 0.1, o.glow === false ? Pal.doorDark : Pal.glow, { surf: o.glow === false ? Surf.Plain : Surf.Glow });
    // Timber jambs and lintel.
    g.box(-width / 2 - 0.07, 0, 0.05, 0.14, height + 0.05, 0.2, frame, { surf: Surf.Wood });
    g.box(width / 2 + 0.07, 0, 0.05, 0.14, height + 0.05, 0.2, frame, { surf: Surf.Wood });
    g.box(0, height, 0.06, width + 0.5, 0.18, 0.24, frame, { surf: Surf.Wood });
    if (o.leaf) {
      // A door leaf standing ajar.
      g.box(-width / 2 + 0.02 + (width * 0.42) * Math.cos(0.9), 0.03, 0.14 + (width * 0.42) * Math.sin(0.9), width * 0.84, height - 0.1, 0.07, o.leaf, { surf: Surf.Wood, rotY: -0.9 });
    }
  });
}

/** A small window with a timber lintel. */
export function windowSlit(g: Geo, x: number, y: number, z: number, facing: Facing, width: number, height: number): void {
  onFace(g, x, y, z, facing, () => {
    g.box(0, 0, 0.0, width, height, 0.1, Pal.glow, { surf: Surf.Glow });
    g.box(0, height, 0.03, width + 0.22, 0.09, 0.16, Pal.timberDark, { surf: Surf.Wood });
    g.box(0, -0.06, 0.03, width + 0.16, 0.06, 0.16, Pal.mudbrickDark, { surf: Surf.Brick });
  });
}

/** Round beam ends ("vigas") poking through a wall face, as on mudbrick roofs. */
export function beamEnds(g: Geo, x0: number, x1: number, y: number, z: number, facing: Facing, count: number): void {
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0.5 : i / (count - 1);
    const x = x0 + (x1 - x0) * t;
    onFace(g, x, y, z, facing, () => {
      g.strut([0, 0, -0.15], [0, 0, 0.3], 0.13, Pal.timberDark, { surf: Surf.Wood });
    });
  }
}

export type Facing = '+z' | '-z' | '+x' | '-x';

const FACING_ROT: Record<Facing, number> = { '+z': 0, '+x': Math.PI / 2, '-z': Math.PI, '-x': -Math.PI / 2 };

/** Run fn in a frame whose +z points out of the given wall face. */
export function onFace(g: Geo, x: number, y: number, z: number, facing: Facing, fn: () => void): void {
  g.at(x, y, z, FACING_ROT[facing], fn);
}

/** A flat disc standing upright, facing along x. Used for emblems and standards. */
export function discX(g: Geo, x: number, y: number, z: number, radius: number, color: Color, thick = 0.06): void {
  g.at(x, y, z, 0, () => {
    g.with(TURN_Z, () => g.cyl(0, -thick / 2, 0, radius, radius, thick, 12, color, { surf: Surf.Glazed }));
  });
}

const TURN_Z = new Matrix4().makeRotationZ(Math.PI / 2);

// -------------------------------------------------------------------- timber

/** A ladder leaning from foot to head. */
export function ladder(g: Geo, foot: V3, head: V3, width = 0.5): void {
  const dx = head[0] - foot[0], dy = head[1] - foot[1], dz = head[2] - foot[2];
  const len = Math.hypot(dx, dy, dz);
  // Horizontal direction across the ladder.
  const hx = -dz, hz = dx;
  const hl = Math.hypot(hx, hz) || 1;
  const sx = (hx / hl) * (width / 2), sz = (hz / hl) * (width / 2);
  // If the ladder is vertical in plan, fall back to x.
  const ax = hl < 1e-6 ? width / 2 : sx, az = hl < 1e-6 ? 0 : sz;
  g.strut([foot[0] - ax, foot[1], foot[2] - az], [head[0] - ax, head[1], head[2] - az], 0.07, Pal.timberLight);
  g.strut([foot[0] + ax, foot[1], foot[2] + az], [head[0] + ax, head[1], head[2] + az], 0.07, Pal.timberLight);
  const rungs = Math.max(2, Math.floor(len / 0.34));
  for (let i = 1; i < rungs; i++) {
    const t = i / rungs;
    const px = foot[0] + dx * t, py = foot[1] + dy * t, pz = foot[2] + dz * t;
    g.strut([px - ax, py, pz - az], [px + ax, py, pz + az], 0.05, Pal.timber);
  }
}

/**
 * A cloth shade on four poles. The cloth sags toward the front.
 */
export function awning(g: Geo, cx: number, y: number, cz: number, w: number, d: number, height: number, cloth: Color, o: { stripes?: Color; poles?: boolean; drop?: number } = {}): void {
  const hw = w / 2, hd = d / 2;
  const drop = o.drop ?? 0.35;
  if (o.poles !== false) {
    for (const [px, pz, ph] of [[-hw, -hd, height], [hw, -hd, height], [-hw, hd, height - drop], [hw, hd, height - drop]] as const) {
      g.strut([cx + px, y, cz + pz], [cx + px, y + ph + 0.12, cz + pz], 0.08, Pal.timber);
    }
  }
  const bands = o.stripes ? 5 : 1;
  for (let i = 0; i < bands; i++) {
    const x0 = cx - hw - 0.12 + ((w + 0.24) * i) / bands;
    const x1 = cx - hw - 0.12 + ((w + 0.24) * (i + 1)) / bands;
    const col = o.stripes && i % 2 === 1 ? o.stripes : cloth;
    g.quad(
      [x0, y + height - drop, cz + hd + 0.12], [x1, y + height - drop, cz + hd + 0.12],
      [x1, y + height, cz - hd - 0.12], [x0, y + height, cz - hd - 0.12],
      col, Surf.Cloth, true,
    );
  }
}

/** A wattle fence along a line: posts with a woven band between them. */
export function wattleFence(g: Geo, from: readonly [number, number], to: readonly [number, number], y: number, height: number, rng: Rng): void {
  const dx = to[0] - from[0], dz = to[1] - from[1];
  const len = Math.hypot(dx, dz);
  const n = Math.max(1, Math.round(len / 0.9));
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const x = from[0] + dx * t, z = from[1] + dz * t;
    g.strut([x, y, z], [x + rng.range(-0.03, 0.03), y + height + rng.range(0, 0.18), z + rng.range(-0.03, 0.03)], 0.09, Pal.timber);
  }
  const rot = Math.atan2(-dz, dx);
  g.box(from[0] + dx / 2, y + 0.12, from[1] + dz / 2, len, height - 0.22, 0.07, Pal.reedDark, { surf: Surf.Reed, rotY: rot });
}

/** Flight of steps climbing along +x from (x0, y0) to height y1. Solid underneath. */
export function steps(g: Geo, x0: number, y0: number, zc: number, width: number, rise: number, tread: number, y1: number, color: Color, surf: SurfId = Surf.Brick): number {
  const count = Math.max(1, Math.round((y1 - y0) / rise));
  const stepH = (y1 - y0) / count;
  for (let i = 0; i < count; i++) {
    // Step i is the i-th from the top; x grows outward and downward.
    const top = y1 - i * stepH;
    g.box(x0 + (i + 0.5) * tread, y0, zc, tread + 0.02, top - y0, width, color, { surf });
  }
  return count * tread;
}

// --------------------------------------------------------------------- props

const JAR: readonly (readonly [number, number])[] = [[0.1, 0], [0.2, 0.08], [0.26, 0.3], [0.22, 0.52], [0.13, 0.62], [0.15, 0.7]];
const BOWL: readonly (readonly [number, number])[] = [[0.08, 0], [0.2, 0.1], [0.26, 0.24]];
const AMPHORA: readonly (readonly [number, number])[] = [[0.06, 0], [0.16, 0.16], [0.22, 0.45], [0.16, 0.72], [0.08, 0.82], [0.1, 0.95]];

/** A clay storage jar. */
export function jar(g: Geo, x: number, y: number, z: number, scale: number, rng: Rng, kind: 'jar' | 'bowl' | 'amphora' = 'jar'): void {
  const profile = (kind === 'jar' ? JAR : kind === 'bowl' ? BOWL : AMPHORA).map(([r, h]) => [r * scale, h * scale] as const);
  const base = rng.chance(0.3) ? Pal.redOchre : rng.chance(0.5) ? Pal.firedBrick : Pal.mudbrickDark;
  g.lathe(x, y, z, profile, 7, vary(base, 0.12, rng.next()), { smooth: true });
}

/** A scatter of jars around a point. */
export function jarCluster(g: Geo, x: number, y: number, z: number, count: number, rng: Rng): void {
  for (let i = 0; i < count; i++) {
    const a = rng.range(0, Math.PI * 2), r = i === 0 ? 0 : rng.range(0.32, 0.6);
    jar(g, x + Math.cos(a) * r, y, z + Math.sin(a) * r, rng.range(0.8, 1.35), rng, rng.chance(0.25) ? 'amphora' : rng.chance(0.2) ? 'bowl' : 'jar');
  }
}

/** A ring of stones with a fire in it. */
export function hearth(g: Geo, x: number, y: number, z: number, rng: Rng): void {
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + rng.range(-0.15, 0.15);
    g.box(x + Math.cos(a) * 0.36, y, z + Math.sin(a) * 0.36, 0.2, rng.range(0.1, 0.17), 0.17, vary(Pal.limestone, 0.15, rng.next()), { rotY: a, surf: Surf.Stone, taper: 0.8 });
  }
  g.cyl(x, y, z, 0.26, 0.2, 0.05, 6, Pal.bitumen);
  g.cyl(x, y + 0.05, z, 0.16, 0.0, 0.3, 5, Pal.fire, { surf: Surf.Fire, noCaps: true });
  g.strut([x - 0.2, y + 0.05, z - 0.05], [x + 0.18, y + 0.14, z + 0.08], 0.06, Pal.timberDark);
  g.strut([x + 0.05, y + 0.05, z - 0.2], [x - 0.08, y + 0.14, z + 0.18], 0.06, Pal.timberDark);
}

/** A clay bread oven (tannur) with a glowing mouth. */
export function oven(g: Geo, x: number, y: number, z: number): void {
  g.lathe(x, y, z, [[0.5, 0], [0.55, 0.3], [0.45, 0.7], [0.22, 0.95], [0.18, 1.0]], 8, Pal.mudbrickDark, { smooth: true, surf: Surf.Plain });
  g.box(x, y + 0.12, z + 0.46, 0.3, 0.3, 0.12, Pal.fire, { surf: Surf.Fire });
}

/** A rack of poles with things hung out to dry. */
export function dryingRack(g: Geo, x: number, y: number, z: number, width: number, rng: Rng, rotY = 0): void {
  g.at(x, y, z, rotY, () => {
    const h = 1.5;
    g.strut([-width / 2, 0, 0], [-width / 2, h, 0], 0.07, Pal.timber);
    g.strut([width / 2, 0, 0], [width / 2, h, 0], 0.07, Pal.timber);
    g.strut([-width / 2 - 0.1, h - 0.05, 0], [width / 2 + 0.1, h - 0.05, 0], 0.06, Pal.timberLight);
    const cloths = [Pal.wool, Pal.madder, Pal.saffron, Pal.indigo, Pal.wool];
    const n = Math.max(2, Math.floor(width / 0.5));
    for (let i = 0; i < n; i++) {
      const cx = -width / 2 + 0.3 + ((width - 0.6) * i) / Math.max(1, n - 1);
      const drop = rng.range(0.5, 0.95);
      const w = rng.range(0.26, 0.4);
      const c = cloths[rng.int(0, cloths.length - 1)] as Color;
      g.quad([cx - w / 2, h - 0.08 - drop, 0.02], [cx + w / 2, h - 0.08 - drop, 0.02], [cx + w / 2, h - 0.08, 0.02], [cx - w / 2, h - 0.08, 0.02], c, Surf.Cloth, true);
    }
  });
}

// ---------------------------------------------------------------- vegetation

/** A date palm. Height is to the base of the crown. */
export function palm(g: Geo, x: number, y: number, z: number, height: number, rng: Rng): void {
  const segments = Math.max(4, Math.round(height / 0.8));
  const leanA = rng.range(0, Math.PI * 2), lean = rng.range(0.05, 0.22) * height;
  let px = x, pz = z;
  const segH = height / segments;
  for (let i = 0; i < segments; i++) {
    const t0 = i / segments, t1 = (i + 1) / segments;
    const nx = x + Math.cos(leanA) * lean * t1 * t1, nz = z + Math.sin(leanA) * lean * t1 * t1;
    const r0 = 0.25 - 0.08 * t0, r1 = 0.25 - 0.08 * t1;
    // Each ring flares slightly, giving the trunk its scaly silhouette.
    g.cyl((px + nx) / 2, y + i * segH, (pz + nz) / 2, r0 * 0.92, r1 * 1.12, segH, 6, vary(Pal.palmTrunk, 0.12, rng.next()), { surf: Surf.Wood, rotY: i * 0.5, noCaps: i > 0 });
    px = nx;
    pz = nz;
  }
  const topY = y + height;
  const fronds = rng.int(8, 11);
  for (let f = 0; f < fronds; f++) {
    const a = (f / fronds) * Math.PI * 2 + rng.range(-0.25, 0.25);
    const length = rng.range(1.9, 2.7) * (0.75 + height * 0.05);
    const droop = rng.range(0.7, 1.25);
    const rise = rng.range(0.35, 0.8);
    const col = blend(Pal.palm, Pal.palmDark, rng.next());
    const tipCol = blend(col, Pal.reedGreen, 0.35);
    const steps = 5;
    const dirx = Math.cos(a), dirz = Math.sin(a);
    const sidex = -dirz, sidez = dirx;
    let prevC: V3 = [px, topY, pz];
    let prevW = 0.14;
    for (let s = 1; s <= steps; s++) {
      const t = s / steps;
      const out = length * t;
      const up = rise * Math.sin(t * Math.PI * 0.6) * 1.2 - droop * t * t * 1.4;
      const c: V3 = [px + dirx * out, topY + up, pz + dirz * out];
      const w = 0.5 * Math.sin(Math.min(1, t * 1.25) * Math.PI * 0.75) + 0.05;
      const cc = s > 3 ? tipCol : col;
      g.quad(
        [prevC[0] - sidex * prevW, prevC[1], prevC[2] - sidez * prevW],
        [prevC[0] + sidex * prevW, prevC[1], prevC[2] + sidez * prevW],
        [c[0] + sidex * w, c[1], c[2] + sidez * w],
        [c[0] - sidex * w, c[1], c[2] - sidez * w],
        cc, Surf.Plain, true,
      );
      prevC = c;
      prevW = w;
    }
  }
  // Date clusters under the crown.
  for (let i = 0; i < 3; i++) {
    const a = rng.range(0, Math.PI * 2);
    g.box(px + Math.cos(a) * 0.28, topY - 0.55, pz + Math.sin(a) * 0.28, 0.2, 0.4, 0.2, tint(Pal.saffron, 0.9), { taper: 0.5 });
  }
  g.cyl(px, topY - 0.15, pz, 0.3, 0.2, 0.35, 6, Pal.palmDark);
}

/** A clump of river reeds. */
export function reedClump(g: Geo, x: number, y: number, z: number, rng: Rng, scale = 1): void {
  const n = rng.int(6, 10);
  for (let i = 0; i < n; i++) {
    const a = rng.range(0, Math.PI * 2), r = rng.range(0, 0.4) * scale;
    const bx = x + Math.cos(a) * r, bz = z + Math.sin(a) * r;
    const h = rng.range(1.0, 2.1) * scale;
    const lean = rng.range(0.05, 0.3) * h;
    const la = rng.range(0, Math.PI * 2);
    const tx = bx + Math.cos(la) * lean, tz = bz + Math.sin(la) * lean;
    const col = blend(Pal.reedGreen, Pal.reed, rng.next() * 0.7);
    const w = 0.05 * scale;
    // Two crossed blades so the clump reads from every angle.
    g.quad([bx - w, y, bz], [bx + w, y, bz], [tx + w * 0.3, y + h, tz], [tx - w * 0.3, y + h, tz], col, Surf.Plain, true);
    g.quad([bx, y, bz - w], [bx, y, bz + w], [tx, y + h, tz + w * 0.3], [tx, y + h, tz - w * 0.3], col, Surf.Plain, true);
    if (rng.chance(0.45)) g.box(tx, y + h - 0.05, tz, 0.09 * scale, 0.3 * scale, 0.09 * scale, Pal.timberDark, { taper: 0.4 });
  }
}

/** A low dry shrub. */
export function shrub(g: Geo, x: number, y: number, z: number, rng: Rng, scale = 1): void {
  const n = rng.int(2, 4);
  for (let i = 0; i < n; i++) {
    const a = rng.range(0, Math.PI * 2), r = rng.range(0, 0.3) * scale;
    const s = rng.range(0.35, 0.65) * scale;
    g.cyl(x + Math.cos(a) * r, y - 0.05, z + Math.sin(a) * r, s * 0.8, s * 0.35, s * 0.95, 6, blend(Pal.grass, Pal.palmDark, rng.next() * 0.6), { rotY: rng.range(0, 1) });
  }
}

/** A weathered boulder. */
export function rock(g: Geo, x: number, y: number, z: number, rng: Rng, scale = 1): void {
  g.box(x, y - 0.1 * scale, z, rng.range(0.5, 1.0) * scale, rng.range(0.3, 0.6) * scale, rng.range(0.45, 0.9) * scale, vary(Pal.limestone, 0.14, rng.next()), { taper: rng.range(0.55, 0.8), rotY: rng.range(0, Math.PI), surf: Surf.Plain, grime: 0.8 });
}

// ------------------------------------------------------------ more kit parts

const TURN_X = new Matrix4().makeRotationX(Math.PI / 2);

/** A flat disc standing upright, facing along z. Wheels, emblems, shields. */
export function discZ(g: Geo, x: number, y: number, z: number, radius: number, color: Color, thick = 0.06, surf: SurfId = Surf.Glazed): void {
  g.at(x, y, z, 0, () => {
    g.with(TURN_X, () => g.cyl(0, -thick / 2, 0, radius, radius, thick, 12, color, { surf }));
  });
}

/** A round log lying along x, centred on (x, z), resting with its axis at height y. */
export function logX(g: Geo, x: number, y: number, z: number, length: number, radius: number, color: Color): void {
  g.at(x, y, z, 0, () => {
    g.with(TURN_Z, () => g.cyl(0, -length / 2, 0, radius, radius * 0.92, length, 7, color, { surf: Surf.Wood }));
  });
}

/**
 * A slab with thickness: a roof, a deck, a table top. Corners are given
 * counter-clockwise seen from above and may slope.
 */
export function slab(g: Geo, a: V3, b: V3, c: V3, d: V3, thick: number, color: Color, surf: SurfId = Surf.Plain): void {
  const low = (p: V3): V3 => [p[0], p[1] - thick, p[2]];
  const la = low(a), lb = low(b), lc = low(c), ld = low(d);
  g.quad(a, b, c, d, color, surf);
  g.quad(ld, lc, lb, la, color, surf);
  const edge = tint(color, 0.86);
  g.quad(la, lb, b, a, edge, surf);
  g.quad(lb, lc, c, b, edge, surf);
  g.quad(lc, ld, d, c, edge, surf);
  g.quad(ld, la, a, d, edge, surf);
}

/** A stack of logs, pyramid fashion, lying along x. */
export function logPile(g: Geo, x: number, y: number, z: number, rows: number, length: number, rng: Rng, rotY = 0): void {
  const r = 0.17;
  g.at(x, y, z, rotY, () => {
    for (let row = 0; row < rows; row++) {
      const n = rows - row;
      for (let i = 0; i < n; i++) {
        const lz = (i - (n - 1) / 2) * r * 2.05;
        logX(g, rng.range(-0.12, 0.12), r + row * r * 1.78, lz, length * rng.range(0.92, 1.04), r * rng.range(0.9, 1.08), vary(Pal.timber, 0.2, rng.next()));
      }
    }
    // Stakes that keep the pile from rolling.
    for (const s of [-1, 1]) {
      const sz = s * (rows * r * 1.05 + 0.08);
      g.strut([-length * 0.3, 0, sz], [-length * 0.3, r * 2.4, sz], 0.07, Pal.timberDark);
      g.strut([length * 0.3, 0, sz], [length * 0.3, r * 2.4, sz], 0.07, Pal.timberDark);
    }
  });
}

/** Sawn planks stacked to season, each layer laid across the one below. */
export function plankStack(g: Geo, x: number, y: number, z: number, length: number, layers: number, rng: Rng, rotY = 0): void {
  g.at(x, y, z, rotY, () => {
    for (let l = 0; l < layers; l++) {
      const yy = 0.1 + l * 0.13;
      const col = vary(Pal.timberLight, 0.14, rng.next());
      if (l % 2 === 0) for (const lz of [-0.36, 0, 0.36]) g.box(rng.range(-0.05, 0.05), yy, lz, length, 0.07, 0.3, col, { surf: Surf.Wood });
      else for (const lx of [-length * 0.33, 0, length * 0.33]) g.box(lx, yy, 0, 0.14, 0.07, 1.05, tint(col, 0.9), { surf: Surf.Wood });
    }
    for (const lx of [-length * 0.33, length * 0.33]) g.box(lx, 0, 0, 0.16, 0.1, 1.1, Pal.timberDark, { surf: Surf.Wood });
  });
}

/** A two- or four-wheeled cart pointing along +x, with solid plank wheels. */
export function cart(g: Geo, x: number, y: number, z: number, rotY: number, rng: Rng, o: { wheels?: 2 | 4; load?: 'logs' | 'bricks' | 'sacks' | 'none' } = {}): void {
  const four = o.wheels === 4;
  const len = four ? 2.6 : 1.9, wid = 1.05, bed = 0.62, wr = 0.46;
  g.at(x, y, z, rotY, () => {
    g.box(0, bed, 0, len, 0.1, wid, Pal.timberLight, { surf: Surf.Wood });
    for (const s of [-1, 1]) g.box(0, bed + 0.1, s * (wid / 2 - 0.04), len, 0.3, 0.07, Pal.timber, { surf: Surf.Wood });
    g.box(-len / 2 + 0.04, bed + 0.1, 0, 0.07, 0.3, wid, Pal.timber, { surf: Surf.Wood });
    for (const ax of four ? [-len * 0.3, len * 0.3] : [0]) {
      g.strut([ax, wr, -wid / 2 - 0.16], [ax, wr, wid / 2 + 0.16], 0.1, Pal.timberDark);
      for (const s of [-1, 1]) {
        discZ(g, ax, wr, s * (wid / 2 + 0.12), wr, vary(Pal.timber, 0.1, rng.next()), 0.1, Surf.Wood);
        discZ(g, ax, wr, s * (wid / 2 + 0.18), 0.1, Pal.timberDark, 0.06, Surf.Wood);
      }
    }
    // Shafts resting on the ground in front.
    for (const s of [-1, 1]) g.strut([len / 2 - 0.1, bed, s * 0.32], [len / 2 + 1.5, four ? bed - 0.1 : 0.08, s * 0.3], 0.07, Pal.timber);
    if (o.load === 'logs') {
      for (let i = 0; i < 5; i++) logX(g, rng.range(-0.1, 0.1), bed + 0.24 + Math.floor(i / 3) * 0.26, (i % 3 - 1) * 0.28 + (i >= 3 ? 0.14 : 0), len * 0.95, 0.13, vary(Pal.timber, 0.2, rng.next()));
    } else if (o.load === 'bricks') {
      g.box(0, bed + 0.1, 0, len * 0.78, 0.42, wid * 0.74, vary(Pal.mudbrick, 0.06, rng.next()), { surf: Surf.Brick });
    } else if (o.load === 'sacks') {
      sacks(g, 0, bed + 0.1, 0, 4, rng);
    }
  });
}

/** A pile of stuffed sacks. */
export function sacks(g: Geo, x: number, y: number, z: number, count: number, rng: Rng): void {
  for (let i = 0; i < count; i++) {
    const layer = i >= 3 ? 1 : 0;
    const a = (i * 2.1) % (Math.PI * 2);
    const r = layer ? 0.08 : 0.3;
    g.box(x + Math.cos(a) * r, y + layer * 0.26, z + Math.sin(a) * r, 0.5, 0.3, 0.36, vary(Pal.wool, 0.12, rng.next()), { surf: Surf.Cloth, taper: 0.72, rotY: rng.range(0, 3) });
  }
}

/** A woven basket, optionally heaped with something. */
export function basket(g: Geo, x: number, y: number, z: number, scale: number, fill?: Color): void {
  g.cyl(x, y, z, 0.2 * scale, 0.27 * scale, 0.3 * scale, 8, Pal.reedDark, { surf: Surf.Reed });
  if (fill) g.cyl(x, y + 0.3 * scale, z, 0.24 * scale, 0.1 * scale, 0.12 * scale, 8, fill);
}

/** Rows of barley over a rectangle. `each` wraps one row, so a recipe can make rows into parts. */
export function cropRows(g: Geo, r: { x0: number; x1: number; z0: number; z1: number }, ripe: number, rng: Rng, each: (row: () => void) => void): void {
  const w = r.x1 - r.x0, d = r.z1 - r.z0;
  const pitch = 0.74, gap = 0.8;
  const rows = Math.max(1, Math.floor(d / pitch));
  const tufts = Math.max(1, Math.floor((w - 0.2) / gap));
  const z0 = r.z0 + (d - (rows - 1) * pitch) / 2;
  const x0 = r.x0 + (w - (tufts - 1) * gap) / 2;
  for (let i = 0; i < rows; i++) {
    each(() => {
      for (let t = 0; t < tufts; t++) {
        const x = x0 + t * gap + rng.range(-0.08, 0.08), z = z0 + i * pitch + rng.range(-0.05, 0.05);
        const k = Math.min(1, Math.max(0, ripe + rng.range(-0.3, 0.3)));
        g.box(x, 0.04, z, 0.58, 0.26 + 0.46 * k + rng.range(0, 0.1), 0.3, blend(Pal.barleyGreen, Pal.barley, k), { taper: 0.55, grime: 0.7, noBottom: true });
      }
    });
  }
}

/** A fire bowl on a pedestal. */
export function fireBowl(g: Geo, x: number, y: number, z: number, height = 1.0): void {
  g.box(x, y, z, 0.44, height, 0.44, Pal.limestone, { surf: Surf.Stone, taper: 0.8, grime: 0.6 });
  g.lathe(x, y + height, z, [[0.14, 0], [0.34, 0.12], [0.38, 0.22]], 8, Pal.bronze, { smooth: true, surf: Surf.Glazed });
  g.cyl(x, y + height + 0.18, z, 0.26, 0, 0.5, 6, Pal.fire, { surf: Surf.Fire, noCaps: true });
}

/** A tall pole with a long cloth banner and a gilded finial. */
export function banner(g: Geo, x: number, y: number, z: number, height: number, cloth: Color, facing: 'x' | 'z' = 'z'): void {
  g.strut([x, y, z], [x, y + height, z], 0.1, Pal.timberDark);
  const top = y + height - 0.25, drop = Math.min(2.2, height * 0.5), w = 0.62;
  if (facing === 'z') {
    g.strut([x, top, z], [x + w + 0.1, top, z], 0.05, Pal.timber);
    g.quad([x + 0.06, top - drop, z], [x + 0.06 + w, top - drop + 0.2, z], [x + 0.06 + w, top, z], [x + 0.06, top, z], cloth, Surf.Cloth, true);
    discZ(g, x, y + height + 0.16, z, 0.17, Pal.gold);
  } else {
    g.strut([x, top, z], [x, top, z + w + 0.1], 0.05, Pal.timber);
    g.quad([x, top - drop, z + 0.06], [x, top - drop + 0.2, z + 0.06 + w], [x, top, z + 0.06 + w], [x, top, z + 0.06], cloth, Surf.Cloth, true);
    discX(g, x, y + height + 0.16, z, 0.17, Pal.gold);
  }
}

/** A market stall: striped shade, trestle table, goods and jars. Faces +z. */
export function stall(g: Geo, x: number, y: number, z: number, rotY: number, cloth: Color, rng: Rng): void {
  g.at(x, y, z, rotY, () => {
    awning(g, 0, 0, 0, 2.4, 1.9, 2.1, cloth, { stripes: Pal.wool, drop: 0.45 });
    g.box(0, 0.62, 0.1, 2.0, 0.07, 0.8, Pal.timberLight, { surf: Surf.Wood });
    for (const s of [-1, 1]) g.box(s * 0.85, 0, 0.1, 0.1, 0.62, 0.7, Pal.timber, { surf: Surf.Wood });
    for (let i = 0; i < 5; i++) {
      const gx = -0.8 + i * 0.4;
      const kind = rng.int(0, 2);
      if (kind === 0) basket(g, gx, 0.69, 0.1 + rng.range(-0.15, 0.15), 0.6, rng.pick([Pal.saffron, Pal.olive, Pal.redOchre, Pal.barley]));
      else if (kind === 1) g.box(gx, 0.69, 0.1, 0.28, 0.12, 0.3, rng.pick([Pal.madder, Pal.indigo, Pal.wool, Pal.saffron]), { surf: Surf.Cloth });
      else g.cyl(gx, 0.69, 0.1, 0.12, 0.05, 0.16, 6, rng.pick([Pal.saffron, Pal.olive, Pal.redOchre]));
    }
    jarCluster(g, 1.5, 0, 0.6, 3, rng);
  });
}

/** A beam balance hung from a post, for weighing out goods. */
export function balance(g: Geo, x: number, y: number, z: number, rotY = 0): void {
  g.at(x, y, z, rotY, () => {
    g.strut([0, 0, 0], [0, 1.9, 0], 0.1, Pal.timberDark);
    g.strut([-0.75, 1.8, 0], [0.75, 1.72, 0], 0.06, Pal.timber);
    for (const [sx, drop] of [[-0.7, 0.75], [0.7, 0.6]] as const) {
      const top = sx < 0 ? 1.8 : 1.72;
      g.strut([sx, top, 0], [sx, top - drop, 0], 0.025, Pal.wool);
      g.lathe(sx, top - drop - 0.08, 0, [[0.05, 0], [0.24, 0.05], [0.27, 0.1]], 8, Pal.bronze, { smooth: true, surf: Surf.Glazed });
    }
  });
}

/** A bundled-reed boat with upturned ends. y is the water surface. */
export function reedBoat(g: Geo, x: number, y: number, z: number, rotY: number, rng: Rng): void {
  const col = vary(Pal.reed, 0.1, rng.next());
  g.at(x, y - 0.12, z, rotY, () => {
    g.box(0, 0, 0, 0.95, 0.36, 3.0, col, { surf: Surf.Reed, taper: [1.15, 1.0], grime: 0.6 });
    for (const s of [-1, 1]) {
      g.box(0, 0.06, s * 1.75, 0.8, 0.36, 0.9, col, { surf: Surf.Reed, taper: [0.85, 0.9] });
      g.box(0, 0.26, s * 2.25, 0.56, 0.4, 0.6, tint(col, 0.95), { surf: Surf.Reed, taper: [0.75, 0.8] });
      g.box(0, 0.56, s * 2.52, 0.34, 0.5, 0.36, tint(col, 0.9), { surf: Surf.Reed, taper: 0.5 });
    }
    for (const zz of [-1.0, 0, 1.0]) g.box(0, 0.3, zz, 1.0, 0.08, 0.1, Pal.reedDark, { surf: Surf.Reed });
    g.strut([0.2, 0.36, -1.2], [0.25, 0.5, 1.9], 0.05, Pal.timberLight);
    g.box(-0.1, 0.36, 0.3, 0.45, 0.22, 0.5, Pal.wool, { surf: Surf.Cloth, taper: 0.7 });
  });
}

/** A hide tent, ridge along z. */
export function tent(g: Geo, x: number, y: number, z: number, rotY: number, rng: Rng): void {
  const w = rng.range(2.0, 2.4), l = rng.range(2.4, 2.9), h = rng.range(1.5, 1.8);
  const hide = vary(Pal.mudbrickLight, 0.1, rng.next());
  g.at(x, y, z, rotY, () => {
    g.extrude([[-w / 2, 0], [w / 2, 0], [0, h]], -l / 2, l / 2, hide, { surf: Surf.Cloth, grime: 0.5 });
    g.box(0, 0, l / 2 + 0.02, w * 0.36, h * 0.62, 0.05, Pal.doorDark, { taper: [0.2, 1] });
    g.strut([0, 0, l / 2 + 0.1], [0, h + 0.25, l / 2 + 0.1], 0.07, Pal.timber);
    g.strut([0, 0, -l / 2 - 0.1], [0, h + 0.25, -l / 2 - 0.1], 0.07, Pal.timber);
  });
}

/** A poplar: a slim trunk under a tall, narrow crown. */
export function poplar(g: Geo, x: number, y: number, z: number, height: number, rng: Rng): void {
  const trunk = height * 0.28;
  g.cyl(x, y - 0.15, z, 0.17, 0.11, trunk + 0.5, 6, vary(Pal.timber, 0.15, rng.next()), { surf: Surf.Wood, grime: 0.6 });
  const col = blend(Pal.palm, Pal.olive, rng.next() * 0.8);
  const r = height * rng.range(0.14, 0.18), c = height - trunk;
  g.lathe(x, y + trunk, z, [[r * 0.4, 0], [r * 0.95, c * 0.2], [r, c * 0.42], [r * 0.72, c * 0.7], [r * 0.3, c * 0.92], [0.02, c]], 7, col);
  // A lighter sunward flank, so the crown does not read as a flat cone.
  g.lathe(x + r * 0.22, y + trunk + c * 0.16, z + r * 0.22, [[r * 0.3, 0], [r * 0.62, c * 0.18], [r * 0.5, c * 0.42], [0.02, c * 0.6]], 6, tint(col, 1.16));
}

/** A tamarisk: a short trunk and a wide feathery crown. */
export function tamarisk(g: Geo, x: number, y: number, z: number, height: number, rng: Rng): void {
  const trunk = height * 0.42;
  g.cyl(x, y - 0.15, z, 0.2, 0.13, trunk + 0.3, 6, vary(Pal.timberDark, 0.15, rng.next()), { surf: Surf.Wood, grime: 0.6 });
  const col = blend(Pal.olive, Pal.grass, rng.next());
  const blobs = rng.int(3, 4);
  for (let i = 0; i < blobs; i++) {
    const a = rng.range(0, Math.PI * 2), d = i === 0 ? 0 : rng.range(0.35, 0.6) * height * 0.3;
    const r = height * rng.range(0.22, 0.3), h = height * rng.range(0.34, 0.46);
    g.lathe(x + Math.cos(a) * d, y + trunk - 0.1 + rng.range(-0.1, 0.25), z + Math.sin(a) * d, [[r * 0.5, 0], [r, h * 0.35], [r * 0.8, h * 0.72], [r * 0.3, h]], 7, tint(col, rng.range(0.9, 1.12)));
  }
}

/** A tree stump. */
export function stump(g: Geo, x: number, y: number, z: number, rng: Rng): void {
  g.cyl(x, y - 0.05, z, 0.28, 0.22, rng.range(0.3, 0.5), 7, vary(Pal.timber, 0.15, rng.next()), { surf: Surf.Wood, grime: 0.7 });
}
