import { Matrix4, type Color } from 'three';
import { lerp, noise2, smoothstep } from '../../core/noise';
import { Rng } from '../../core/rng';
import { Geo, Surf, type V3 } from '../geo';
import type { BuildingModel } from '../model';
import { Pal, blend, tint, vary } from '../palette';
import { doorway, jar, logPile, onFace, steps, stump, type Facing } from '../parts';
import { boat, column, cypress, horns, olive, pithos, shedRoof, type BoatOpts } from './parts';

/**
 * The Aegean legendary buildings. Each is raised once in a campaign, all at
 * once, so every part animates. The front faces +z, and the camera looks
 * from the south-east, so the +z and +x faces carry the detail.
 */

const HALF_PI = Math.PI / 2;

/** A small window: a dark opening with a stone sill and a lintel, framed in `frame`. */
function pane(g: Geo, x: number, y: number, z: number, facing: Facing, w: number, h: number, frame: Color = Pal.timberDark): void {
  onFace(g, x, y, z, facing, () => {
    g.box(0, 0, 0, w, h, 0.1, Pal.glow, { surf: Surf.Glow });
    g.box(0, h, 0.03, w + 0.2, 0.09, 0.14, frame, { surf: Surf.Wood });
    g.box(0, -0.07, 0.03, w + 0.14, 0.07, 0.16, Pal.ashlar, { surf: Surf.Stone });
  });
}

// =========================================================== The Labyrinth

/**
 * The Labyrinth: a square of whitewashed walls on a grey stone base, and
 * inside it rings of lower walls, broken here and there, round a sunken court
 * with an olive tree. The passages are painted red and the wall tops are
 * capped in pale stone, so the maze reads from above. One door, on +z,
 * between two red columns under horns of consecration.
 */
export function buildLabyrinth(seed: number): BuildingModel {
  const g = new Geo();
  const rng = new Rng(seed);
  const cz = -0.25;
  /** Outer half-size, outer wall thickness, the inner face, and the floor of the passages. */
  const O = 4.2, T = 0.4, I = O - T, F = 0.45;
  const white = vary(Pal.whitewash, 0.02, rng.next());
  const red = blend(Pal.terracotta, Pal.madder, 0.35);
  const cap = Pal.ashlar;
  const court = 1.4, courtY = F - 0.36;
  const plant = rng.fork(5);

  /**
   * A wall along x or z at `fixed`, from a to b, with a stone coping that
   * runs on past each end by extA / extB (negative to stop short of a wall it meets).
   */
  const seg = (axis: 'x' | 'z', fixed: number, a: number, b: number, t: number, top: number, extA: number, extB: number, col: Color = white): void => {
    const len = b - a, mid = (a + b) / 2;
    const cl = len + extA + extB, cm = mid + (extB - extA) / 2;
    if (axis === 'x') {
      g.box(mid, F - 0.05, fixed, len, top - F + 0.05, t, col, { surf: Surf.Plaster, grime: 0.45 });
      g.box(cm, top, fixed, cl, 0.08, t + 0.08, cap, { surf: Surf.Stone });
    } else {
      g.box(fixed, F - 0.05, mid, t, top - F + 0.05, len, col, { surf: Surf.Plaster, grime: 0.45 });
      g.box(fixed, top, cm, t + 0.08, 0.08, cl, cap, { surf: Surf.Stone });
    }
  };
  /** A square ring of wall at half-size c, with gaps: [side, from, to] along the side. */
  const ring = (c: number, t: number, top: number, gaps: readonly (readonly ['n' | 's' | 'e' | 'w', number, number])[]): void => {
    for (const side of ['n', 's', 'e', 'w'] as const) {
      const alongX = side === 'n' || side === 's';
      const fixed = alongX ? cz + (side === 's' ? c : -c) : side === 'e' ? c : -c;
      const lo = alongX ? -c - t / 2 : cz - c + t / 2, hi = alongX ? c + t / 2 : cz + c - t / 2;
      const ext = alongX ? 0.04 : -0.04;
      const cuts = gaps.filter((q) => q[0] === side).map((q) => [q[1] + (alongX ? 0 : cz), q[2] + (alongX ? 0 : cz)] as const).sort((p, q) => p[0] - q[0]);
      let start = lo, extA = ext;
      for (const [g0, g1] of cuts) {
        seg(alongX ? 'x' : 'z', fixed, start, g0, t, top, extA, 0.04);
        start = g1;
        extA = 0.04;
      }
      seg(alongX ? 'x' : 'z', fixed, start, hi, t, top, extA, ext);
    }
  };

  // ---- the floor of the passages: a red-painted platform with the court sunk in it
  g.part(() => {
    const band = I - court;
    for (const s of [-1, 1]) {
      g.box(0, -0.2, cz + s * (court + band / 2), 2 * I, F + 0.2, band, red, { surf: Surf.Plaster });
      g.box(s * (court + band / 2), -0.2, cz, band, F + 0.2, 2 * court, red, { surf: Surf.Plaster });
    }
  });

  // ---- the outer wall: a base of squared grey stone, then whitewash
  const base = 0.95, wallTop = 2.6;
  const zN = cz - O + T / 2, zS = cz + O - T / 2, door = 0.5;
  const outerRun = (axis: 'x' | 'z', fixed: number, a: number, b: number, baseExt: number, baseT: number): void => {
    const len = b - a, mid = (a + b) / 2;
    if (axis === 'x') {
      g.box(mid, -0.2, fixed, len + baseExt, base + 0.2, baseT, Pal.ashlar, { surf: Surf.Stone, grime: 0.7 });
      g.box(mid, base, fixed, len, wallTop - base, T, white, { surf: Surf.Plaster, grime: 0.3 });
    } else {
      g.box(fixed, -0.2, mid, baseT, base + 0.2, len + baseExt, Pal.ashlar, { surf: Surf.Stone, grime: 0.7 });
      g.box(fixed, base, mid, T, wallTop - base, len, white, { surf: Surf.Plaster, grime: 0.3 });
    }
  };
  g.part(() => outerRun('x', zN, -O, O, 0.1, T + 0.08));
  g.part(() => outerRun('z', -O + T / 2, cz - I, cz + I, 0, T + 0.08));
  g.part(() => outerRun('z', O - T / 2, cz - I, cz + I, 0, T + 0.08));
  g.part(() => {
    outerRun('x', zS, -O, -door, 0.05, T + 0.08);
    outerRun('x', zS, door, O, 0.05, T + 0.08);
    // Over the door, and the threshold and timber jambs within it.
    g.box(0, 2.15, zS, 2 * door, wallTop - 2.15, T, white, { surf: Surf.Plaster });
    g.box(0, -0.2, zS, 2 * door, F + 0.2, T + 0.08, tint(Pal.ashlar, 1.03), { surf: Surf.Stone });
    for (const s of [-1, 1]) g.box(s * (door - 0.05), F, zS, 0.1, 2.15 - F, T + 0.04, Pal.timberDark, { surf: Surf.Wood });
    g.box(0, 2.05, zS, 2 * door + 0.1, 0.12, T + 0.06, Pal.timberDark, { surf: Surf.Wood });
  });
  // A band of sea blue under a pale coping, and horns at the corners.
  g.part(() => {
    const by = 2.22, bh = 0.2;
    for (const z of [zN, zS]) g.box(0, by, z, 2 * O + 0.06, bh, T + 0.04, Pal.seaBlue, { surf: Surf.Plaster });
    for (const x of [-O + T / 2, O - T / 2]) g.box(x, by, cz, T + 0.04, bh, 2 * I, Pal.seaBlue, { surf: Surf.Plaster });
    for (const z of [zN, zS]) g.box(0, by - 0.1, z, 2 * O + 0.05, 0.05, T + 0.03, Pal.madder, { surf: Surf.Plaster });
    for (const x of [-O + T / 2, O - T / 2]) g.box(x, by - 0.1, cz, T + 0.03, 0.05, 2 * I, Pal.madder, { surf: Surf.Plaster });
    for (const z of [zN, zS]) g.box(0, wallTop, z, 2 * O + 0.1, 0.12, T + 0.1, cap, { surf: Surf.Stone });
    for (const x of [-O + T / 2, O - T / 2]) g.box(x, wallTop, cz, T + 0.1, 0.12, 2 * (I - 0.05), cap, { surf: Surf.Stone });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) horns(g, sx * (O - T / 2), wallTop + 0.12, cz + sz * (O - T / 2), 0.5, white, 'x');
  });

  // ---- the rings within, lower, with a gap in each that leads on inward
  const r1 = { c: 2.75, top: F + 1.35 }, r2 = { c: 1.55, top: F + 1.1 };
  g.part(() => ring(r1.c, 0.3, r1.top, [['n', -0.45, 0.45]]));
  // Walls across the passages, so that most ways lead nowhere.
  g.part(() => {
    seg('z', 2.0, cz - I, cz - r1.c - 0.15, 0.3, r1.top, -0.04, -0.04);
    seg('x', cz + 0.5, r1.c + 0.15, I, 0.3, r1.top, -0.04, -0.04);
    seg('x', cz, -r1.c + 0.15, -r2.c - 0.15, 0.3, r2.top, -0.04, -0.04);
    seg('z', -0.6, cz + r2.c + 0.15, cz + r1.c - 0.15, 0.3, r2.top, -0.04, -0.04);
  });
  g.part(() => ring(r2.c, 0.3, r2.top, [['s', 0.3, 1.1]]));

  // ---- the sunken court: two steps down to grey paving
  g.part(() => {
    g.box(0, -0.2, cz, 2 * court, courtY + 0.2, 2 * court, tint(Pal.ashlar, 0.7), { surf: Surf.Stone });
    const st = 0.25, sy = F - 0.18;
    for (const s of [-1, 1]) {
      g.box(0, -0.2, cz + s * (court - st / 2), 2 * court, sy + 0.2, st, Pal.ashlar, { surf: Surf.Stone });
      g.box(s * (court - st / 2), -0.2, cz, st, sy + 0.2, 2 * (court - st), Pal.ashlar, { surf: Surf.Stone });
    }
    // Slabs, alternately lighter, laid on the paving.
    const n = 4, sl = (2 * (court - st)) / n;
    for (let i = 0; i < n; i++) {
      for (let k = 0; k < n; k++) {
        if ((i + k) % 2) continue;
        g.box(-court + st + (i + 0.5) * sl, courtY, cz - court + st + (k + 0.5) * sl, sl - 0.04, 0.02, sl - 0.04, vary(tint(Pal.ashlar, 0.86), 0.05, rng.next()), { surf: Surf.Stone });
      }
    }
  });
  g.part(() => olive(g, 0.1, courtY, cz - 0.15, 2.4, plant));
  // An altar with horns in the court, and the double axe on its pole.
  g.part(() => {
    const ax = 0.88, az = cz + 0.88;
    g.box(ax, courtY, az, 0.5, 0.55, 0.5, tint(Pal.ashlar, 1.03), { surf: Surf.Stone, grime: 0.4 });
    horns(g, ax, courtY + 0.55, az, 0.42, white, 'z');
    const px = -0.85, pz = cz - 0.85, py = courtY + 1.65;
    g.strut([px, courtY, pz], [px, py + 0.3, pz], 0.07, Pal.timberDark);
    g.at(px, py, pz, 0, () => {
      g.extrude([[0.04, -0.1], [0.36, -0.26], [0.36, 0.26], [0.04, 0.1]], -0.025, 0.025, Pal.gold, { surf: Surf.Glazed });
      g.extrude([[-0.36, -0.26], [-0.04, -0.1], [-0.04, 0.1], [-0.36, 0.26]], -0.025, 0.025, Pal.gold, { surf: Surf.Glazed });
    });
  });
  // What is kept in the dead ends: oil jars as tall as a man, and more.
  g.part(() => {
    for (let i = 0; i < 4; i++) pithos(g, (r1.c + 0.15 + I) / 2, F, cz + 1.15 + i * 0.68, 0.56, plant);
    for (let i = 0; i < 3; i++) jar(g, -(r1.c - 0.15 + r2.c + 0.15) / 2, F, cz - 0.6 - i * 0.48, 1.1, plant, i === 1 ? 'amphora' : 'jar');
    for (let i = 0; i < 2; i++) pithos(g, 2.6 + i * 0.6, F, cz - (r1.c + 0.15 + I) / 2, 0.5, plant);
  });
  // Blind windows, framed in red, on the two faces that are seen.
  g.part(() => {
    for (const z of [-2.6, -0.9, 0.9, 2.6]) pane(g, O + 0.005, 1.3, cz + z, '+x', 0.38, 0.5, Pal.madder);
    for (const x of [-3.1, -2.0, 2.0, 3.1]) pane(g, x, 1.3, cz + O + 0.005, '+z', 0.38, 0.5, Pal.madder);
  });

  // ---- the one door: a step, two red columns, a lintel and horns above it
  const zFront = cz + O;
  g.part(() => {
    g.box(0, -0.1, zFront + 0.27, 2.6, 0.32, 0.5, tint(Pal.ashlar, 0.96), { surf: Surf.Stone, grime: 0.5 });
    for (const s of [-1, 1]) column(g, s * 0.85, 0.22, zFront + 0.27, 2.3, { style: 'minoan', radius: 0.19 });
  });
  g.part(() => {
    g.box(0, 2.52, zFront + 0.17, 2.5, 0.22, 0.56, tint(Pal.ashlar, 1.02), { surf: Surf.Stone });
    g.box(0, 2.56, zFront + 0.46, 2.5, 0.12, 0.03, Pal.seaBlue, { surf: Surf.Plaster });
    horns(g, 0, 2.74, zFront + 0.17, 0.9, white, 'z');
  });

  return {
    geometry: g.build(),
    core: { x: 0, z: cz, w: 2 * O, d: 2 * O, h: wallTop },
    partCount: g.partCount,
    lamp: [0, 2.0, zFront + 0.4],
  };
}

// ======================================================== The Beacon Tower

/** The beach beyond a shore plot 6.5 deep: its height at z, relative to the plot's ground. */
function beach(z: number, water: number): number {
  const t = z - 3.25;
  if (t <= 4.2) return lerp(water + 0.06, 0, smoothstep(-0.2, 4, 4.2 - t));
  return lerp(water + 0.06, water - 2.3, smoothstep(0, 7, t - 4.2));
}

/**
 * The Beacon Tower: three stages of fitted pale stone, square, then eight-
 * sided, then round, each narrower than the one below, on a broad platform,
 * with a gallery at the top and a great bronze fire bowl. A keeper's lean-to,
 * the firewood, and a stone landing stage running out to the water stand by.
 *
 * @param water height of the sea's surface relative to the plot's ground (the sea is to +z).
 */
export function buildBeacon(seed: number, water = -0.92): BuildingModel {
  const g = new Geo();
  const rng = new Rng(seed);
  const cx = -0.9, cz = -0.5;
  const stone = vary(blend(Pal.ashlar, Pal.bayRock, 0.4), 0.03, rng.next());
  const P = 0.6;
  const props = rng.fork(7);

  // ---- the platform and the steps up to it
  g.part(() => g.box(cx, -0.3, cz, 5.2, P + 0.18, 5.0, tint(stone, 0.9), { surf: Surf.Stone, grime: 0.9 }));
  g.part(() => {
    g.box(cx, P - 0.12, cz, 5.3, 0.12, 5.1, tint(stone, 1.04), { surf: Surf.Stone });
    g.at(cx, 0, cz + 2.55, -HALF_PI, () => steps(g, 0, 0, 0, 1.6, 0.2, 0.3, P, tint(stone, 0.97), Surf.Stone));
  });

  // ---- the first stage: square, battered, with the door on +z
  const s1 = 3.6, h1 = 4.2, t1 = 0.92, y1 = P + h1;
  const face1 = (y: number): number => (s1 / 2) * (1 - (1 - t1) * ((y - P) / h1));
  g.part(() => {
    g.box(cx, P, cz, s1 + 0.2, 0.36, s1 + 0.2, tint(stone, 0.92), { surf: Surf.Stone, grime: 0.6 });
    g.box(cx, P, cz, s1, h1, s1, stone, { surf: Surf.Stone, taper: t1, grime: 0.5 });
  });
  g.part(() => {
    doorway(g, cx, P, cz + face1(P + 1.0), '+z', 0.95, 2.0, { frame: Pal.timberDark, leaf: Pal.seaBlue });
    g.box(cx, P + 2.18, cz + face1(P + 2.3) + 0.04, 1.6, 0.32, 0.2, tint(stone, 1.06), { surf: Surf.Stone });
  });
  g.part(() => {
    g.box(cx, y1, cz, s1 * t1 + 0.26, 0.2, s1 * t1 + 0.26, tint(stone, 1.06), { surf: Surf.Stone });
    pane(g, cx, P + 2.95, cz + face1(P + 3.2), '+z', 0.34, 0.5);
    for (const y of [P + 1.3, P + 2.95]) pane(g, cx + face1(y + 0.25), y, cz, '+x', 0.34, 0.5);
  });

  // ---- the second stage: eight-sided
  const y2 = y1 + 0.2, h2 = 3.3, flat = 1.35, r8 = flat / Math.cos(Math.PI / 8), t2 = 0.94, y3a = y2 + h2;
  const face2 = (y: number): number => flat * (1 - (1 - t2) * ((y - y2) / h2));
  g.part(() => g.cyl(cx, y2, cz, r8, r8 * t2, h2, 8, stone, { rotY: Math.PI / 8, grime: 0.35, surf: Surf.Stone }));
  g.part(() => {
    g.cyl(cx, y3a, cz, r8 * t2 + 0.13, r8 * t2 + 0.13, 0.18, 8, tint(stone, 1.06), { rotY: Math.PI / 8, surf: Surf.Stone });
    pane(g, cx, y2 + 1.5, cz + face2(y2 + 1.75), '+z', 0.3, 0.48);
    pane(g, cx + face2(y2 + 1.75), y2 + 1.5, cz, '+x', 0.3, 0.48);
  });

  // ---- the third stage: round, under a corbelled gallery
  const y3 = y3a + 0.18, h3 = 2.3, rb = 0.95, rt = 0.86, yg = y3 + h3;
  g.part(() => g.cyl(cx, y3, cz, rb, rt, h3, 14, stone, { smooth: true, grime: 0.3, surf: Surf.Stone }));
  g.part(() => {
    const rw = (rb + rt) / 2 + 0.01;
    pane(g, cx, y3 + 0.8, cz + rw, '+z', 0.24, 0.42);
    pane(g, cx + rw, y3 + 0.8, cz, '+x', 0.24, 0.42);
    g.lathe(cx, yg - 0.45, cz, [[rt, 0], [1.2, 0.3], [1.45, 0.45]], 16, tint(stone, 1.03), { surf: Surf.Stone });
  });
  const floorY = yg + 0.14;
  g.part(() => {
    g.cyl(cx, yg, cz, 1.47, 1.47, 0.14, 16, tint(stone, 1.06), { surf: Surf.Stone });
    const n = 16, rp = 1.37, len = (2 * Math.PI * rp) / n + 0.03;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      g.box(cx + Math.cos(a) * rp, floorY, cz + Math.sin(a) * rp, 0.14, 0.55, len, i % 2 ? stone : tint(stone, 0.96), { rotY: -a, surf: Surf.Stone, grime: 0.3 });
    }
  });

  // ---- the fire bowl, and the fire in it
  const bowlTop = floorY + 0.4 + 0.66;
  g.part(() => {
    g.cyl(cx, floorY, cz, 0.36, 0.25, 0.4, 10, Pal.bronze, { surf: Surf.Glazed, smooth: true });
    g.lathe(cx, floorY + 0.4, cz, [[0.25, 0], [0.75, 0.22], [1.0, 0.5], [1.08, 0.62], [1.02, 0.66]], 14, Pal.bronze, { smooth: true, surf: Surf.Glazed });
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      g.strut([cx + Math.cos(a) * 0.3, floorY, cz + Math.sin(a) * 0.3], [cx + Math.cos(a) * 0.92, floorY + 0.95, cz + Math.sin(a) * 0.92], 0.07, tint(Pal.bronze, 0.85), { surf: Surf.Glazed });
    }
  });
  g.part(() => {
    g.cyl(cx, bowlTop - 0.03, cz, 0.98, 0.98, 0.05, 14, tint(Pal.fire, 0.8), { surf: Surf.Fire });
    g.cyl(cx, bowlTop, cz, 0.78, 0, 1.6, 7, Pal.fire, { surf: Surf.Fire, noCaps: true });
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + rng.range(-0.3, 0.3), d = rng.range(0.4, 0.6);
      g.cyl(cx + Math.cos(a) * d, bowlTop, cz + Math.sin(a) * d, rng.range(0.25, 0.34), 0, rng.range(0.7, 1.1), 5, blend(Pal.fire, Pal.saffron, rng.next() * 0.6), { surf: Surf.Fire, noCaps: true, rotY: a });
    }
  });

  // ---- the keeper's lean-to, against the platform
  const kx0 = 2.15, kx1 = 4.05, kz0 = -2.9, kz1 = -1.0, kh = 2.3, kl = 1.85;
  g.part(() => {
    g.extrude([[kx0, -0.1], [kx1, -0.1], [kx1, kl], [kx0, kh]], kz0, kz1, vary(Pal.whitewash, 0.03, props.next()), { surf: Surf.Plaster, grime: 0.6, grimeHeight: 1.2 });
  });
  g.part(() => {
    shedRoof(g, (kx0 + kx1) / 2, (kz0 + kz1) / 2, kx1 - kx0 + 0.35, kz1 - kz0 + 0.35, kh + 0.12, kl + 0.03, '+x', 'tile');
    doorway(g, 3.4, 0, kz1, '+z', 0.75, 1.6, { frame: Pal.timberDark, leaf: Pal.seaBlue });
    pane(g, kx1, 0.95, (kz0 + kz1) / 2, '+x', 0.36, 0.42, Pal.seaBlueDark);
  });
  // The firewood: a long stack, a chopping block and an axe.
  g.part(() => {
    logPile(g, 3.1, 0, 0.3, 3, 1.5, props, HALF_PI);
    stump(g, 2.4, 0, 1.55, props);
    g.strut([2.4, 0.38, 1.55], [2.75, 0.62, 1.7], 0.045, Pal.timberLight);
    g.box(2.75, 0.55, 1.7, 0.06, 0.16, 0.14, Pal.bronze, { surf: Surf.Glazed });
  });
  // Oil for the fire, in jars by the platform.
  g.part(() => {
    for (let i = 0; i < 4; i++) jar(g, 2.15, 0, -0.55 + i * 0.45, 1.15, props, 'amphora');
  });

  // ---- the landing stage, out across the beach and into the sea
  const LX = 2.0, LW = 1.5, L0 = 2.3, L1 = 9.0, top = 0.15;
  const block = (a: number, b: number): void => {
    const bottom = Math.max(-2.5, Math.min(-0.2, beach(b, water) - 0.15));
    g.box(LX, bottom, (a + b) / 2, LW, top - 0.12 - bottom, b - a + 0.01, vary(stone, 0.04, props.next()), { surf: Surf.Stone, grime: 1 });
    g.box(LX, top - 0.12, (a + b) / 2, LW + 0.1, 0.12, b - a - 0.03, vary(tint(stone, 1.05), 0.05, props.next()), { surf: Surf.Stone });
  };
  const nb = 6, bl = (L1 - L0) / nb;
  g.part(() => { for (let i = 0; i < 3; i++) block(L0 + i * bl, L0 + (i + 1) * bl); });
  g.part(() => {
    for (let i = 3; i < nb; i++) block(L0 + i * bl, L0 + (i + 1) * bl);
    for (const bz of [7.2, L1 - 0.3]) {
      g.cyl(LX + 0.5, top, bz, 0.13, 0.11, 0.36, 8, tint(stone, 0.9), { surf: Surf.Stone });
      g.cyl(LX + 0.5, top + 0.36, bz, 0.16, 0.12, 0.08, 8, stone, { surf: Surf.Stone });
    }
  });
  // A boat moored at its end, and another drawn up on the sand.
  g.part(() => {
    boat(g, 3.62, water, 9.5, 0.05, props, { length: 3.4, oars: 2 });
    g.strut([LX + 0.5, top + 0.3, 7.2], [3.3, water + 0.45, 7.95], 0.025, Pal.wool);
  });
  g.part(() => beachedBoat(g, -2.6, 5.0, Math.PI - 0.08, props, water, { length: 3.6, oars: 2 }));

  const fire: V3 = [cx, bowlTop + 0.6, cz];
  return {
    geometry: g.build(),
    core: { x: cx, z: cz, w: 5.2, d: 5.0, h: yg },
    partCount: g.partCount,
    smoke: [[cx, bowlTop + 1.7, cz]],
    lamp: fire,
  };
}

/** A boat hauled up on the beach along z, its keel laid on the chord of the slope under it. */
function beachedBoat(g: Geo, x: number, z: number, rotY: number, rng: Rng, water: number, o: BoatOpts): void {
  const half = (o.length ?? 4.2) * 0.45;
  const a = beach(z - half, water), b = beach(z + half, water);
  const tilt = Math.atan((a - b) / (2 * half));
  g.at(x, (a + b) / 2, z, 0, () => g.with(new Matrix4().makeRotationX(tilt), () => boat(g, 0, 0.1, 0, rotY, rng, o)));
}

// ======================================================= The Beehive Tomb

/**
 * The Beehive Tomb: a corbelled stone dome under a round green mound, ringed
 * by a kerb of squared stones, with the top courses of the vault breaking the
 * turf. A passage open to the sky is cut into its south side between walls of
 * pale ashlar, to a tall door under a huge lintel and a carved triangle.
 */
export function buildTholos(seed: number): BuildingModel {
  const g = new Geo();
  const rng = new Rng(seed);
  const mx = -0.3, mz = -0.75, R = 3.7, H = 4.4;
  /** The façade, the mouth of the passage, its half-width and the outer face of its walls. */
  const zf = mz + 1.75, ze = 4.5, half = 0.9, wo = 1.35;
  const stone = vary(Pal.ashlar, 0.03, rng.next());
  const props = rng.fork(9);
  const nseed = (seed * 7919) & 0xffff;

  /** A point of the turf: inside the kerb it follows the dome; outside, it is drawn in under the kerb. */
  const turfAt = (x: number, z: number): V3 => {
    const dx = x - mx, dz = z - mz, r = Math.hypot(dx, dz);
    if (r > R) {
      const k = (R + 0.04) / r;
      return [mx + dx * k, 0.12, mz + dz * k];
    }
    return [x, 0.45 + (H - 0.45) * (1 - Math.pow(r / R, 2.4)), z];
  };
  const outside = (x: number, z: number): boolean => Math.hypot(x - mx, z - mz) > R;

  // ---- the kerb of squared stones round the foot of the mound
  const kerb = (side: number): void => {
    const n = 44;
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) / n) * Math.PI * 2, dx = Math.cos(a) * R, dz = Math.sin(a) * R;
      if (Math.sign(dx) !== side && !(dx === 0 && side > 0)) continue;
      if (Math.abs(dx) < wo + 0.1 && dz > 0) continue;
      g.box(mx + Math.cos(a) * (R - 0.05), -0.15, mz + Math.sin(a) * (R - 0.05), 0.36, 0.75, ((2 * Math.PI * R) / n) * 0.95, vary(stone, 0.08, rng.next()), { rotY: -a, surf: Surf.Stone, grime: 0.7, taper: [0.9, 1] });
    }
  };
  g.part(() => kerb(-1));
  g.part(() => kerb(1));

  // ---- the mound: turf over a grid laid true to the passage, cut where the passage runs
  const step = wo / 4;
  const xs: number[] = [], zs: number[] = [];
  for (let k = -12; k <= 12; k++) xs.push(mx + k * step);
  for (let k = -17; k <= 7; k++) zs.push(zf + k * step);
  const turf = (part: 'back' | 'west' | 'east'): void => {
    for (let i = 0; i + 1 < xs.length; i++) {
      for (let k = 0; k + 1 < zs.length; k++) {
        const x0 = xs[i] as number, x1 = xs[i + 1] as number, z0 = zs[k] as number, z1 = zs[k + 1] as number;
        const xc = (x0 + x1) / 2, zc = (z0 + z1) / 2;
        const which = zc < mz ? 'back' : xc < mx ? 'west' : 'east';
        if (which !== part) continue;
        if (Math.abs(xc - mx) < wo && zc > zf) continue;
        if (outside(x0, z0) && outside(x1, z0) && outside(x1, z1) && outside(x0, z1)) continue;
        const n1 = noise2(xc * 0.8, zc * 0.8, nseed), n2 = noise2(xc * 1.7 + 9, zc * 1.7, nseed + 1);
        const r = Math.hypot(xc - mx, zc - mz) / R;
        let col = blend(blend(Pal.bayScrub, Pal.grass, n1), Pal.oliveLeafDark, n2 * 0.55);
        col = tint(col, 0.9 + 0.12 * (1 - r));
        const p00 = turfAt(x0, z0), p10 = turfAt(x1, z0), p11 = turfAt(x1, z1), p01 = turfAt(x0, z1);
        g.tri(p00, p01, p11, col);
        g.tri(p00, p11, p10, tint(col, 0.97));
      }
    }
  };
  g.part(() => turf('back'));
  g.part(() => turf('west'));
  g.part(() => turf('east'));
  // The top courses of the vault, breaking through the turf, and the capstone.
  g.part(() => {
    g.lathe(mx, 4.1, mz, [[1.0, 0], [1.0, 0.22], [0.82, 0.22], [0.82, 0.38], [0.62, 0.38], [0.62, 0.48]], 16, tint(stone, 1.02), { surf: Surf.Stone });
    g.cyl(mx, 4.58, mz, 0.64, 0.56, 0.12, 12, tint(stone, 0.95), { surf: Surf.Stone });
  });

  // ---- the passage: a floor, and walls of coursed ashlar rising to the door
  g.part(() => {
    g.box(mx, 0, (zf + ze) / 2, 2 * half, 0.05, ze - zf, tint(Pal.bayEarth, 0.95), { surf: Surf.Plain });
    g.box(mx, 0, ze - 0.2, 2 * half, 0.09, 0.4, tint(stone, 0.96), { surf: Surf.Stone });
  });
  const wallH = (z: number): number => 0.55 + 3.45 * Math.pow((ze - z) / (ze - zf), 2.2);
  const passageWall = (x0: number, x1: number): void => {
    const n = 8;
    g.at(0, 0, 0, HALF_PI, () => {
      for (let i = 0; i < n; i++) {
        const za = ze - ((ze - zf) * i) / n, zb = ze - ((ze - zf) * (i + 1)) / n;
        g.extrude([[-za, -0.1], [-zb, -0.1], [-zb, wallH(zb)], [-za, wallH(za)]], x0, x1, vary(stone, 0.04, rng.next()), { surf: Surf.Stone, grime: 0.6, grimeHeight: 1.5 });
      }
    });
  };
  g.part(() => passageWall(mx - wo, mx - half));
  g.part(() => passageWall(mx + half, mx + wo));

  // ---- the façade: the tall door, its half-columns, the lintel and the carved triangle over it
  const doorW = 1.1, doorH = 2.6, faceTop = 4.5;
  g.part(() => {
    g.box(mx, -0.1, zf - 0.3, 2 * wo, faceTop + 0.1, 0.6, tint(stone, 1.02), { surf: Surf.Stone, grime: 0.5 });
    g.box(mx, faceTop - 0.14, zf - 0.28, 2 * wo + 0.08, 0.14, 0.66, tint(stone, 1.08), { surf: Surf.Stone });
  });
  g.part(() => {
    g.box(mx, 0.05, zf + 0.0, doorW, doorH - 0.05, 0.08, blend(Pal.doorDark, Pal.glow, 0.22), { surf: Surf.Glow });
    for (const s of [-1, 1]) g.box(mx + s * (doorW / 2 + 0.09), 0.05, zf + 0.02, 0.18, doorH - 0.05, 0.08, tint(stone, 1.08), { surf: Surf.Stone });
    g.box(mx, 0, zf + 0.25, doorW + 0.1, 0.08, 0.5, tint(stone, 0.92), { surf: Surf.Stone });
  });
  g.part(() => {
    for (const s of [-1, 1]) column(g, mx + s * 0.86, 0.04, zf + 0.1, doorH - 0.04, { style: 'minoan', radius: 0.17, color: Pal.seaBlueDark });
  });
  g.part(() => g.box(mx, doorH, zf - 0.22, 2.5, 0.75, 0.7, tint(stone, 0.94), { surf: Surf.Stone, grime: 0.2 }));
  g.part(() => {
    const y0 = doorH + 0.75;
    g.at(mx, y0, 0, 0, () => {
      const tri = (w: number, h: number, dy: number, z0: number, col: Color): void => {
        g.extrude([[-w, dy], [w, dy], [0, dy + h]], z0, z0 + 0.05, col, { surf: Surf.Plaster });
      };
      tri(0.72, 1.05, 0.02, zf - 0.02, Pal.madder);
      tri(0.52, 0.76, 0.1, zf + 0.0, Pal.seaBlue);
      tri(0.34, 0.5, 0.18, zf + 0.02, tint(Pal.madder, 1.1));
      tri(0.16, 0.24, 0.26, zf + 0.04, Pal.whitewash);
    });
    // A row of rosettes on a blue band across the top of the lintel.
    g.box(mx, doorH + 0.62, zf + 0.13, 2.4, 0.1, 0.04, Pal.seaBlue, { surf: Surf.Plaster });
    for (let i = 0; i < 7; i++) {
      const x = mx - 1.05 + i * 0.35;
      g.at(x, doorH + 0.34, zf + 0.15, 0, () => g.with(new Matrix4().makeRotationX(HALF_PI), () => g.cyl(0, -0.02, 0, 0.09, 0.09, 0.04, 8, i % 2 ? Pal.madder : Pal.whitewash, { surf: Surf.Plaster })));
    }
  });

  // ---- offerings at the mouth of the passage
  const tri: V3 = [1.95, 0, 3.9];
  g.part(() => {
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.3;
      g.strut([tri[0] + Math.cos(a) * 0.34, 0, tri[2] + Math.sin(a) * 0.34], [tri[0] + Math.cos(a) * 0.22, 0.74, tri[2] + Math.sin(a) * 0.22], 0.05, Pal.bronze, { surf: Surf.Glazed });
    }
    g.lathe(tri[0], 0.7, tri[2], [[0.12, 0], [0.3, 0.12], [0.36, 0.25], [0.34, 0.28]], 10, Pal.bronze, { smooth: true, surf: Surf.Glazed });
    for (const s of [-1, 1]) g.box(tri[0] + s * 0.36, 0.9, tri[2], 0.04, 0.2, 0.16, Pal.bronze, { surf: Surf.Glazed });
    g.cyl(tri[0], 0.96, tri[2], 0.2, 0, 0.4, 5, Pal.fire, { surf: Surf.Fire, noCaps: true });
  });
  g.part(() => {
    jar(g, 2.6, 0, 3.45, 1.2, props, 'amphora');
    jar(g, 2.75, 0, 4.15, 1.0, props, 'jar');
    pithos(g, 3.35, 0, 3.0, 0.6, props);
    jar(g, 1.35, 0, 4.4, 0.8, props, 'bowl');
  });
  g.part(() => {
    g.box(-2.4, 0, 3.9, 0.8, 0.5, 0.5, tint(stone, 0.98), { surf: Surf.Stone, grime: 0.5 });
    horns(g, -2.4, 0.5, 3.9, 0.62, Pal.whitewash, 'z');
    jar(g, -2.95, 0, 3.6, 0.9, props, 'jar');
  });
  g.part(() => {
    cypress(g, 3.65, 0, 1.7, 3.4, props);
    cypress(g, -3.7, 0, 2.7, 3.0, props);
  });

  return {
    geometry: g.build(),
    core: { x: mx, z: mz, w: 2 * R, d: 2 * R, h: H },
    partCount: g.partCount,
    smoke: [[tri[0], 1.5, tri[2]]],
    lamp: [tri[0], 1.1, tri[2]],
  };
}
