import { Matrix4, type Color } from 'three';
import { Rng } from '../../core/rng';
import { Geo, Surf, type BoxOpts, type SurfId } from '../geo';
import { Pal, blend, tint, vary } from '../palette';
import { banner, discX, discZ, doorway, fireBowl, jar, jarCluster, merlons, palm, parapet, poplar, reedBoat, shrub, steps, tamarisk, windowSlit } from '../parts';
import type { BuildingModel } from '../model';

/**
 * The legendary buildings. Fortune offers the right to raise each of them, and
 * a city has one of each at most, so they are built to be looked at: every one
 * is a landmark, and none comes in levels.
 *
 * Like every building, the front faces +z. The camera looks from the
 * south-east, so the +z and +x faces carry the detail; the other two are kept
 * presentable for lots that are turned.
 */

const HALF_PI = Math.PI / 2;
const Stone: SurfId = Surf.Stone;
const WATER = Pal.waterShallow;
const FALLING = blend(Pal.waterShallow, Pal.plaster, 0.55);

/** Run fn at (x, y, z), everything it makes scaled by k: for trees grown in a planter rather than a field. */
function small(g: Geo, x: number, y: number, z: number, k: number, fn: () => void): void {
  g.at(x, y, z, 0, () => g.with(new Matrix4().makeScale(k, k, k), fn));
}

// ======================================================= The Hanging Garden

interface Tier {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  y: number;
  top: number;
  color: Color;
}

/**
 * The Hanging Garden: three brick terraces planted with trees, watered from a
 * pool at its foot by a bronze-bound screw. The upper terraces stand back to
 * the north-west, so the planted steps face the sun and the viewer.
 */
export function buildGarden(seed: number): BuildingModel {
  const g = new Geo();
  const rng = new Rng(seed);
  const brick = blend(Pal.mudbrick, Pal.firedBrick, 0.55);
  const stair = tint(brick, 1.08);
  const t1: Tier = { x0: -4.5, x1: 3.9, z0: -4.3, z1: 3.3, y: -0.3, top: 2.2, color: brick };
  const t2: Tier = { x0: -4.0, x1: 1.6, z0: -3.8, z1: 1.2, y: 2.2, top: 4.2, color: tint(brick, 1.07) };
  const t3: Tier = { x0: -3.6, x1: -0.4, z0: -3.5, z1: -0.5, y: 4.2, top: 5.8, color: blend(Pal.mudbrick, Pal.plaster, 0.5) };
  const soil = 0.2;
  const fall = -3.35;

  // ---- the lowest terrace, on its arcade
  g.part(() => tier(g, t1));
  g.part(() => {
    arcade(g, '+z', t1.x0, -2.2, t1.z1, 0.15, 1.55, 1, brick, -1);
    arcade(g, '+z', 2.3, t1.x1, t1.z1, 0.15, 1.55, 1, brick, 0);
  });
  g.part(() => arcade(g, '+x', t1.z0, t1.z1, t1.x1, 0.15, 1.55, 4, brick, 1));
  g.part(() => {
    arcade(g, '-z', t1.x0, t1.x1, t1.z0, 0.15, 1.55, 4, brick, -1);
    arcade(g, '-x', t1.z0, t1.z1, t1.x0, 0.15, 1.55, 4, brick, 2);
  });
  // The stair climbs along the front, from the east corner.
  g.part(() => {
    steps(g, -1.3, 0, t1.z1 + 0.47, 0.9, 0.2, 0.3, t1.top, stair);
    g.box(-1.75, 0, t1.z1 + 0.47, 0.9, t1.top, 0.9, stair, { surf: Surf.Brick, grime: 0.8 });
    for (const x of [-2.28, -1.22]) g.box(x, t1.top, t1.z1 - 0.07, 0.34, 0.75, 0.34, Pal.limestone, { surf: Stone, taper: 0.85 });
  });
  g.part(() => rim(g, t1, soil));

  // The pool at its foot, and the screw that lifts the water.
  g.part(() => {
    g.box(4.45, -0.3, 0.1, 0.84, 0.48, 5.1, tint(brick, 0.95), { surf: Surf.Brick, grime: 0.9 });
    g.box(4.45, 0.12, 0.1, 0.56, 0.07, 4.8, WATER, { surf: Surf.Glazed });
    for (const z of [-2.2, 2.4]) jar(g, 4.45, 0.18, z, 0.9, rng, 'amphora');
  });
  g.part(() => {
    const foot: [number, number, number] = [4.45, 0.15, -1.9], head: [number, number, number] = [3.92, 2.95, -3.85];
    g.strut(foot, head, 0.34, Pal.timberLight, { surf: Surf.Wood });
    for (const t of [0.12, 0.38, 0.64, 0.9]) {
      const at = (k: number): [number, number, number] => [foot[0] + (head[0] - foot[0]) * k, foot[1] + (head[1] - foot[1]) * k, foot[2] + (head[2] - foot[2]) * k];
      g.strut(at(t - 0.02), at(t + 0.02), 0.42, Pal.bronze, { surf: Surf.Glazed });
    }
    // The crank, and a trestle to carry the head.
    g.strut([head[0], head[1], head[2]], [head[0] - 0.1, head[1] + 0.4, head[2] - 0.25], 0.07, Pal.bronze, { surf: Surf.Glazed });
    g.strut([head[0] - 0.1, head[1] + 0.4, head[2] - 0.25], [head[0] + 0.3, head[1] + 0.4, head[2] - 0.25], 0.07, Pal.timberDark);
    for (const s of [-1, 1]) g.strut([3.6, t1.top, -3.5 + s * 0.3], [3.9, 2.8, -3.7], 0.09, Pal.timberDark);
  });

  // ---- the middle terrace
  g.part(() => tier(g, t2));
  g.part(() => {
    g.at(2.0, 0, -2.0, -HALF_PI, () => steps(g, 0, t1.top, 0, 0.8, 0.2, 0.28, t2.top, stair));
    for (const z of [-2.5, -1.5]) g.box(t2.x1 - 0.07, t2.top, z, 0.3, 0.7, 0.3, Pal.limestone, { surf: Stone, taper: 0.85 });
  });
  g.part(() => rim(g, t2, soil));

  // ---- the top terrace and its arbour
  g.part(() => tier(g, t3));
  g.part(() => steps(g, -2.7, t2.top, t3.z1 + 0.36, 0.7, 0.2, 0.26, t3.top, tint(stair, 1.05)));
  g.part(() => rim(g, t3, soil));
  g.part(() => {
    const y = t3.top + soil, px = [-3.15, -1.75], pz = [-3.1, -1.75];
    for (const x of px) for (const z of pz) g.cyl(x, y, z, 0.11, 0.09, 2.1, 6, Pal.timberLight, { surf: Surf.Wood });
    for (const z of pz) g.strut([px[0]! - 0.3, y + 2.1, z], [px[1]! + 0.3, y + 2.1, z], 0.12, Pal.timberDark);
    for (let i = 0; i < 6; i++) g.strut([px[0]! - 0.1 + i * 0.32, y + 2.2, pz[0]! - 0.3], [px[0]! - 0.1 + i * 0.32, y + 2.2, pz[1]! + 0.3], 0.07, Pal.timber);
    // Leaves over the arbour.
    for (let i = 0; i < 9; i++) {
      const x = rng.range(px[0]! - 0.3, px[1]! + 0.3), z = rng.range(pz[0]! - 0.3, pz[1]! + 0.3), r = rng.range(0.3, 0.5);
      g.cyl(x, y + 2.22, z, r, r * 0.5, 0.2, 6, blend(Pal.palm, Pal.olive, rng.next()), { rotY: rng.next() });
    }
    // The spring: a basin under the arbour.
    g.cyl(-2.45, y, -2.4, 0.5, 0.56, 0.28, 8, Pal.limestone, { surf: Stone });
    g.cyl(-2.45, y + 0.22, -2.4, 0.4, 0.4, 0.08, 8, WATER, { surf: Surf.Glazed });
  });

  // ---- the water coming down, terrace by terrace
  g.part(() => {
    const w = 0.17;
    const sheet = (z: number, y0: number, y1: number): void => {
      g.quad([fall - w, y0, z], [fall + w, y0, z], [fall + w, y1, z], [fall - w, y1, z], FALLING, Surf.Glazed, true);
    };
    const basin = (y: number, z: number): void => {
      g.box(fall, y, z, 0.8, 0.22, 0.66, Pal.limestone, { surf: Stone });
      g.box(fall, y + 0.17, z, 0.6, 0.07, 0.46, WATER, { surf: Surf.Glazed });
    };
    const rill = (y: number, z0: number, z1: number): void => {
      g.box(fall, y, (z0 + z1) / 2, 0.24, 0.05, z1 - z0, WATER, { surf: Surf.Glazed });
    };
    rill(t3.top + soil, -2.0, t3.z1 + 0.1);
    sheet(t3.z1 + 0.14, t2.top + soil + 0.2, t3.top + soil + 0.05);
    basin(t2.top + soil, t3.z1 + 0.5);
    rill(t2.top + soil, t3.z1 + 0.8, t2.z1 + 0.1);
    sheet(t2.z1 + 0.14, t1.top + soil + 0.2, t2.top + soil + 0.05);
    basin(t1.top + soil, t2.z1 + 0.5);
    rill(t1.top + soil, t2.z1 + 0.8, t1.z1 + 0.1);
    sheet(t1.z1 + 0.2, 0.22, t1.top + soil + 0.05);
    g.box(fall, -0.2, t1.z1 + 0.62, 1.2, 0.42, 0.9, tint(brick, 0.95), { surf: Surf.Brick, grime: 0.8 });
    g.box(fall, 0.16, t1.z1 + 0.62, 0.95, 0.07, 0.66, WATER, { surf: Surf.Glazed });
    // And along the east walk, from the head of the screw.
    g.box(3.5, t1.top + soil, -0.4, 0.22, 0.05, 6.6, WATER, { surf: Surf.Glazed });
  });

  // ---- the planting
  const plant = rng.fork(7);
  g.part(() => {
    const y = t1.top + soil;
    bed(g, plant, -4.1, 2.7, -2.5, 2.7, y, 3);
    bed(g, plant, -0.8, 2.7, 3.3, 2.7, y, 7);
    bed(g, plant, 2.9, 2.2, 2.9, -3.6, y, 8);
    bed(g, plant, -4.25, -3.6, -4.25, 2.2, y, 6);
  });
  g.part(() => small(g, 1.3, t1.top + soil, 2.6, 0.62, () => palm(g, 0, 0, 0, 4.0, plant)));
  g.part(() => tamarisk(g, -0.3, t1.top + soil, 2.55, 2.3, plant));
  g.part(() => small(g, -4.05, t1.top + soil, 2.75, 0.62, () => palm(g, 0, 0, 0, 3.4, plant)));
  g.part(() => {
    poplar(g, 2.95, t1.top + soil, -2.9, 3.2, plant);
    poplar(g, 3.0, t1.top + soil, -1.5, 2.7, plant);
  });
  g.part(() => small(g, 3.05, t1.top + soil, 2.5, 0.62, () => palm(g, 0, 0, 0, 3.6, plant)));
  g.part(() => {
    const y = t2.top + soil;
    bed(g, plant, -2.7, 0.7, 1.2, 0.7, y, 6);
    bed(g, plant, 1.15, 0.3, 1.15, -3.4, y, 4);
    bed(g, plant, -3.8, -3.3, -3.8, 0.2, y, 4);
  });
  g.part(() => small(g, 1.05, t2.top + soil, 0.65, 0.62, () => palm(g, 0, 0, 0, 3.5, plant)));
  g.part(() => tamarisk(g, -1.5, t2.top + soil, 0.55, 2.0, plant));
  g.part(() => poplar(g, 1.1, t2.top + soil, -3.3, 3.0, plant));
  g.part(() => {
    bed(g, plant, -0.75, -0.9, -0.75, -3.2, t3.top + soil, 3);
    bed(g, plant, -3.3, -0.85, -1.3, -0.85, t3.top + soil, 2);
  });
  g.part(() => small(g, -0.95, t3.top + soil, -1.0, 0.62, () => palm(g, 0, 0, 0, 3.8, plant)));

  // Green hanging over every wall: the thing travellers remember.
  g.part(() => {
    for (const t of [t1, t2, t3]) {
      const reach = Math.min(1.5, (t.top - t.y) * 0.62), y = t.top + 0.34;
      vines(g, plant, 'x', t.x0 + 0.2, t.x1 - 0.2, t.z1 + 0.08, 1, y, reach);
      vines(g, plant, 'x', t.x0 + 0.2, t.x1 - 0.2, t.z0 - 0.08, -1, y, reach);
      vines(g, plant, 'z', t.z0 + 0.2, t.z1 - 0.2, t.x1 + 0.08, 1, y, reach);
      vines(g, plant, 'z', t.z0 + 0.2, t.z1 - 0.2, t.x0 - 0.08, -1, y, reach);
    }
  });

  return { geometry: g.build(), core: { x: -0.3, z: -0.5, w: 9.0, d: 8.2, h: 6.4 }, partCount: g.partCount, lamp: [4.4, 1.3, 1.2] };
}


/** One terrace of the garden: a brick block on a plinth. */
function tier(g: Geo, t: Tier): void {
  const cx = (t.x0 + t.x1) / 2, cz = (t.z0 + t.z1) / 2, w = t.x1 - t.x0, d = t.z1 - t.z0;
  g.box(cx, t.y, cz, w, t.top - t.y, d, t.color, { surf: Surf.Brick, grime: 0.9 });
  g.box(cx, t.y, cz, w + 0.3, 0.45, d + 0.3, tint(t.color, 0.9), { surf: Surf.Brick, taper: 0.97, grime: 1 });
}

/** The top of a terrace: a stone coping, a planter wall and the soil inside it. */
function rim(g: Geo, t: Tier, soil: number): void {
  const cx = (t.x0 + t.x1) / 2, cz = (t.z0 + t.z1) / 2, w = t.x1 - t.x0, d = t.z1 - t.z0;
  g.box(cx, t.top - 0.14, cz, w + 0.18, 0.14, d + 0.18, Pal.limestone, { surf: Stone });
  parapet(g, cx, t.top, cz, w + 0.1, d + 0.1, 0.34, 0.24, tint(t.color, 1.06));
  g.box(cx, t.top, cz, w - 0.36, soil, d - 0.36, Pal.wetSoil);
}

/**
 * A blind arcade along a wall: piers standing proud, a shadowed arch between
 * each pair, and a stone band above. `facing` is the wall's outward normal;
 * `a0`..`a1` runs along the wall, which stands at `fixed`.
 */
function arcade(g: Geo, facing: '+z' | '-z' | '+x' | '-x', a0: number, a1: number, fixed: number, y: number, h: number, bays: number, color: Color, lit: number): void {
  const out = facing[0] === '+' ? 1 : -1, alongX = facing[1] === 'z';
  const put = (a: number, y0: number, w: number, hh: number, depth: number, col: Color, o: BoxOpts = {}, arch = false): void => {
    const p = fixed + (out * depth) / 2;
    if (alongX) g.box(a, y0, p, w, hh, depth, col, arch ? { ...o, taper: [0.5, 1] } : o);
    else g.box(p, y0, a, depth, hh, w, col, arch ? { ...o, taper: [1, 0.5] } : o);
  };
  const pier = 0.44, span = (a1 - a0 - pier) / bays;
  for (let i = 0; i <= bays; i++) put(a0 + pier / 2 + i * span, y, pier, h, 0.26, tint(color, 1.05), { surf: Surf.Brick, grime: 0.8 });
  for (let i = 0; i < bays; i++) {
    const mid = a0 + pier / 2 + (i + 0.5) * span, w = span - pier - 0.1;
    const o: BoxOpts = i === lit ? { surf: Surf.Glow } : {};
    const dark = i === lit ? Pal.glow : Pal.doorDark;
    put(mid, y, w, h - 0.72, 0.06, dark, o);
    put(mid, y + h - 0.72, w, 0.46, 0.06, dark, o, true);
  }
  put((a0 + a1) / 2, y + h, a1 - a0, 0.2, 0.32, Pal.limestone, { surf: Stone });
}

/** A planted border: low shrubs in a line, some of them in flower. */
function bed(g: Geo, rng: Rng, x0: number, z0: number, x1: number, z1: number, y: number, count: number): void {
  for (let i = 0; i < count; i++) {
    const t = (i + rng.range(0.25, 0.75)) / count;
    const x = x0 + (x1 - x0) * t + rng.range(-0.12, 0.12), z = z0 + (z1 - z0) * t + rng.range(-0.12, 0.12);
    shrub(g, x, y, z, rng, rng.range(0.7, 1.1));
    if (rng.chance(0.6)) {
      const bloom = rng.pick([Pal.madder, Pal.saffron, Pal.plaster, Pal.lapisLight]);
      for (let k = 0; k < 3; k++) g.box(x + rng.range(-0.25, 0.25), y + rng.range(0.3, 0.55), z + rng.range(-0.25, 0.25), 0.12, 0.12, 0.12, bloom, { rotY: rng.next() });
    }
  }
}

/**
 * Greenery spilling over a planter wall and down the face below it. The wall
 * runs along `along` from a0 to a1 at `fixed`, facing `out` (+1 or −1).
 */
function vines(g: Geo, rng: Rng, along: 'x' | 'z', a0: number, a1: number, fixed: number, out: number, y: number, reach: number): void {
  const n = Math.round((a1 - a0) / 0.3);
  for (let i = 0; i < n; i++) {
    if (rng.chance(0.25)) continue;
    const a = a0 + ((i + rng.range(0.2, 0.8)) / n) * (a1 - a0);
    const w = rng.range(0.12, 0.22), drop = rng.range(0.3, 1) * reach;
    const near = fixed + out * rng.range(0.03, 0.07), far = fixed + out * rng.range(0.1, 0.2);
    const col = blend(Pal.palm, rng.chance(0.5) ? Pal.palmDark : Pal.olive, rng.next());
    // A trailing spray: broad where it comes over the wall, a point at its end.
    const sway = rng.range(-0.12, 0.12), tip = w * 0.18;
    if (along === 'x') g.quad([a + sway - tip, y - drop, far], [a + sway + tip, y - drop, far], [a + w, y + 0.06, near], [a - w, y + 0.06, near], col, Surf.Plain, true);
    else g.quad([far, y - drop, a + sway - tip], [far, y - drop, a + sway + tip], [near, y + 0.06, a + w], [near, y + 0.06, a - w], col, Surf.Plain, true);
    // A tuft on the wall where it comes over.
    if (rng.chance(0.5)) {
      const r = rng.range(0.16, 0.26);
      if (along === 'x') g.cyl(a, y - 0.04, fixed - out * 0.1, r, r * 0.4, r * 0.9, 5, tint(col, 1.1), { rotY: rng.next() });
      else g.cyl(fixed - out * 0.1, y - 0.04, a, r, r * 0.4, r * 0.9, 5, tint(col, 1.1), { rotY: rng.next() });
    }
  }
}

// ============================================================ The Star Tower

/**
 * The Star Tower: four diminishing stages on a platform, a stair winding up
 * its faces, and a blue-glazed crown from which the sky is watched. The stone
 * that fell from the sky lies at its foot.
 */
export function buildTower(seed: number): BuildingModel {
  const g = new Geo();
  const rng = new Rng(seed);
  const cz = -0.6;
  const base = blend(Pal.mudbrick, Pal.firedBrick, 0.45);
  const ochre = blend(Pal.firedBrick, Pal.redOchre, 0.6);
  const stages: { w: number; h: number; color: Color; surf: SurfId; ribs: number }[] = [
    { w: 5.4, h: 3.8, color: base, surf: Surf.Brick, ribs: 4 },
    { w: 4.2, h: 3.0, color: vary(Pal.plaster, 0.03, rng.next()), surf: Surf.Plaster, ribs: 3 },
    { w: 3.1, h: 2.5, color: ochre, surf: Surf.Brick, ribs: 3 },
    { w: 2.2, h: 1.9, color: Pal.lapis, surf: Surf.Glazed, ribs: 0 },
  ];
  const COPING = 0.14;
  const floor = 1.0;

  // ---- the platform
  g.part(() => g.box(0, -0.3, cz, 7.6, floor + 0.18, 7.6, tint(base, 0.94), { surf: Surf.Brick, taper: 0.97, grime: 1 }));
  g.part(() => g.box(0, floor - 0.12, cz, 7.5, 0.12, 7.5, Pal.limestone, { surf: Stone }));
  g.part(() => {
    g.at(-2.75, 0, cz + 3.72, -HALF_PI, () => steps(g, 0, 0, 0, 1.3, 0.2, 0.3, floor, tint(base, 1.06)));
  });

  let y = floor;
  stages.forEach((s, i) => {
    const half = s.w / 2, y0 = y, top = y0 + s.h, next = top + COPING;
    g.part(() => {
      g.box(0, y0, cz, s.w, s.h, s.w, s.color, { surf: s.surf, grime: i === 0 ? 0.9 : 0.5 });
      g.box(0, y0, cz, s.w + 0.16, 0.3, s.w + 0.16, tint(s.color, 0.9), { surf: s.surf });
    });
    // Buttresses on every face.
    if (s.ribs > 0) {
      g.part(() => {
        const rw = i === 0 ? 0.52 : 0.4, col = tint(s.color, 1.05);
        for (let k = 0; k < s.ribs; k++) {
          const a = -half + rw / 2 + 0.12 + (k / (s.ribs - 1)) * (s.w - rw - 0.24);
          for (const side of [-1, 1]) {
            g.box(a, y0, cz + side * (half + 0.07), rw, s.h - 0.55, 0.14, col, { surf: s.surf, grime: 0.5 });
            g.box(side * (half + 0.07), y0, cz + a, 0.14, s.h - 0.55, rw, col, { surf: s.surf, grime: 0.5 });
          }
        }
      });
    }
    g.part(() => g.box(0, top, cz, s.w + 0.2, COPING, s.w + 0.2, i === 3 ? Pal.gold : Pal.limestone, { surf: i === 3 ? Surf.Glazed : Stone }));
    // The stair to the next terrace: along the south face, then the east, and round again.
    g.part(() => {
      const ledge = i === 0 ? 0.8 : [0, 0.55, 0.5, 0.42][i]!;
      const tread = i === 0 ? 0.29 : 0.26, col = tint(i === 3 ? stages[2]!.color : i === 1 ? base : s.color, 1.1);
      if (i % 2 === 0) g.at(half, 0, cz + half + ledge / 2, Math.PI, () => steps(g, 0, y0, 0, ledge, 0.25, tread, next, col));
      else g.at(half + ledge / 2, 0, cz - half, -HALF_PI, () => steps(g, 0, y0, 0, ledge, 0.25, tread, next, col));
    });

    if (i === 0) {
      // The way in, east and west, between fires.
      g.part(() => {
        doorway(g, half + 0.02, y0, cz, '+x', 1.0, 2.1, { frame: Pal.timberDark });
        doorway(g, -half - 0.02, y0, cz, '-x', 1.0, 2.1, { frame: Pal.timberDark });
      });
      g.part(() => {
        for (const s2 of [-1, 1]) fireBowl(g, half + 0.55, y0, cz + s2 * 1.15, 0.85);
      });
    }
    if (i === 1) {
      g.part(() => {
        g.box(0, top - 0.85, cz, s.w + 0.06, 0.26, s.w + 0.06, Pal.redOchre, { surf: Surf.Plaster });
        for (const a of [-0.72, 0.72]) {
          windowSlit(g, a, y0 + 1.0, cz + half + 0.01, '+z', 0.3, 0.9);
          windowSlit(g, -half - 0.01, y0 + 1.0, cz + a, '-x', 0.3, 0.9);
        }
      });
    }
    if (i === 2) {
      g.part(() => {
        g.box(0, top - 0.7, cz, s.w + 0.06, 0.2, s.w + 0.06, Pal.plaster, { surf: Surf.Plaster });
        for (const a of [-0.6, 0.6]) {
          discX(g, half + 0.1, top - 1.25, cz + a, 0.24, Pal.gold);
          discX(g, -half - 0.1, top - 1.25, cz + a, 0.24, Pal.gold);
        }
        discZ(g, -0.85, top - 0.36, cz + half + 0.06, 0.2, Pal.gold);
      });
    }
    if (i === 3) {
      // The crown: gold on blue, and a star on every face.
      g.part(() => {
        g.box(0, y0 + 0.36, cz, s.w + 0.07, 0.14, s.w + 0.07, Pal.gold, { surf: Surf.Glazed });
        star(g, '+z', -0.25, y0 + 1.2, cz + half + 0.05, 0.52);
        star(g, '+x', cz + 0.25, y0 + 1.2, half + 0.05, 0.52);
        star(g, '-x', cz, y0 + 1.2, -half - 0.05, 0.52);
        star(g, '-z', 0, y0 + 1.2, cz - half - 0.05, 0.52);
      });
    }
    y = next;
  });

  // ---- the watching place
  const roof = y, crown = stages[3]!.w;
  g.part(() => {
    parapet(g, 0, roof, cz, crown + 0.2, crown + 0.2, 0.26, 0.2, Pal.lapisLight, Surf.Glazed);
    const m = { width: 0.3, gap: 0.24, height: 0.26, depth: 0.2, color: Pal.lapisLight, surf: Surf.Glazed };
    for (const side of [-1, 1]) {
      merlons(g, 'x', -crown / 2 - 0.1, crown / 2 + 0.1, cz + side * (crown / 2), roof + 0.26, m);
      merlons(g, 'z', cz - crown / 2 - 0.1, cz + crown / 2 + 0.1, side * (crown / 2), roof + 0.26, m);
    }
  });
  g.part(() => {
    // The gnomon, and a sighting frame with its plumb line.
    g.strut([0.15, roof, cz + 0.1], [0.15, roof + 1.9, cz + 0.1], 0.09, Pal.bronze, { surf: Surf.Glazed });
    g.cyl(0.15, roof + 1.9, cz + 0.1, 0.13, 0, 0.3, 6, Pal.gold, { surf: Surf.Glazed });
    for (const s2 of [-1, 1]) g.strut([-0.55, roof, cz + s2 * 0.6], [-0.55, roof + 1.15, cz + s2 * 0.6], 0.07, Pal.timberDark);
    g.strut([-0.55, roof + 1.15, cz - 0.7], [-0.55, roof + 1.15, cz + 0.7], 0.06, Pal.timber);
    g.strut([-0.55, roof + 1.15, cz], [-0.55, roof + 0.5, cz], 0.025, Pal.bitumen);
    g.cyl(-0.55, roof + 0.38, cz, 0.06, 0.02, 0.14, 5, Pal.bronze, { surf: Surf.Glazed });
  });
  g.part(() => fireBowl(g, 0.62, roof, cz - 0.6, 0.6));

  // ---- the stone that fell, on its plinth
  g.part(() => {
    const sx = 3.2, sz = cz + 3.2, dark = blend(Pal.bitumen, Pal.lapis, 0.3);
    g.box(sx, floor, sz, 0.95, 0.45, 0.95, Pal.limestone, { surf: Stone, taper: 0.9, grime: 0.5 });
    g.box(sx, floor + 0.45, sz, 0.66, 0.5, 0.58, dark, { surf: Surf.Glazed, taper: 0.55, rotY: 0.5 });
    g.box(sx + 0.12, floor + 0.45, sz - 0.1, 0.4, 0.3, 0.44, tint(dark, 1.3), { surf: Surf.Glazed, taper: 0.4, rotY: 1.3 });
  });
  g.part(() => banner(g, -3.45, floor, cz + 2.3, 3.8, Pal.lapis));
  g.part(() => banner(g, 3.45, floor, cz - 3.3, 3.8, Pal.lapis, 'x'));
  g.part(() => {
    jar(g, 2.2, 0, cz + 4.5, 1.2, rng, 'amphora');
    jar(g, 1.6, 0, cz + 4.7, 0.9, rng, 'bowl');
  });

  const fire: [number, number, number] = [0.62, roof + 1.0, cz - 0.6];
  return { geometry: g.build(), core: { x: 0, z: cz, w: 7.9, d: 7.9, h: roof + 0.4 }, partCount: g.partCount, smoke: [fire], lamp: fire };
}

/** An eight-pointed star of gold, standing a hand's breadth off a wall that faces `facing`. `a` is the position along the wall. */
function star(g: Geo, facing: '+z' | '-z' | '+x' | '-x', a: number, y: number, fixed: number, radius: number): void {
  const inner = radius * 0.4;
  const at = (angle: number, r: number): [number, number, number] => {
    const u = Math.cos(angle) * r, v = Math.sin(angle) * r;
    return facing[1] === 'z' ? [a + u, y + v, fixed] : [fixed, y + v, a + u];
  };
  for (let k = 0; k < 8; k++) {
    const mid = (k * Math.PI) / 4, long = k % 2 === 0 ? radius : radius * 0.68;
    const p = at(mid - Math.PI / 8, inner), q = at(mid, long), r = at(mid + Math.PI / 8, inner), c = at(0, 0);
    // Both ways round, so it shows whichever way the wall faces.
    for (const [x, z] of [[p, r], [r, p]] as const) {
      g.tri(x, q, z, Pal.gold, Surf.Glazed);
      g.tri(c, x, z, Pal.gold, Surf.Glazed);
    }
  }
}

// ============================================================ The Great Weir

/**
 * The Great Weir: brick piers across the whole river, with timber sluices
 * between them, a walk along the top, and a keeper's house and the head of a
 * canal on the bank. The river is at +z.
 *
 * @param water height of the river surface relative to the plot's ground.
 */
export function buildWeir(seed: number, water = -0.42, far = 15.6): BuildingModel {
  const g = new Geo();
  const rng = new Rng(seed);
  const brick = blend(Pal.mudbrick, Pal.firedBrick, 0.7);
  const wx = 0.6, bed = -2.5, deck = 1.3;
  const gateW = 1.1, pierW = 1.0, pitch = gateW + pierW;
  // As many gates as it takes to reach the far bank, wherever on the river this is.
  const start = 5.5, gates = Math.max(4, Math.min(9, Math.round((far - 0.6 - start + pierW) / pitch)));
  const end = start + gates * pitch - pierW;
  const mids = Array.from({ length: gates }, (_, k) => start + k * pitch + gateW / 2);

  // ---- on the bank: the keeper's house
  const hx = -2.7, hz = -0.5, hw = 3.3, hd = 3.0, hh = 2.6;
  const plaster = vary(Pal.plaster, 0.04, rng.next());
  g.part(() => g.box(hx, 0, hz, hw, hh, hd, plaster, { surf: Surf.Plaster, taper: 0.97, grime: 0.6 }));
  g.part(() => {
    g.box(hx, hh, hz, hw * 0.97 - 0.4, 0.05, hd * 0.97 - 0.4, Pal.roofMud);
    parapet(g, hx, hh, hz, hw * 0.97, hd * 0.97, 0.3, 0.24, tint(plaster, 0.96), Surf.Plaster);
    g.box(hx, hh - 0.5, hz, hw * 0.97 + 0.06, 0.2, hd * 0.97 + 0.06, Pal.lapis, { surf: Surf.Plaster });
  });
  g.part(() => {
    doorway(g, hx + (hw / 2) * 0.985, 0.02, hz + 0.3, '+x', 0.85, 1.75, { leaf: Pal.timber });
    windowSlit(g, hx - 0.5, 1.2, hz + (hd / 2) * 0.985, '+z', 0.34, 0.6);
    windowSlit(g, hx + 0.7, 1.2, hz + (hd / 2) * 0.985, '+z', 0.34, 0.6);
  });
  g.part(() => jarCluster(g, -0.8, 0, 1.5, 4, rng));

  // ---- the near abutment, and the steps up to the walk
  g.part(() => {
    g.box(wx, bed, 4.45, 3.7, deck - 0.1 - bed, 2.1, brick, { surf: Surf.Brick, grime: 1 });
    g.box(wx, deck - 0.1, 4.45, 3.8, 0.1, 2.2, Pal.limestone, { surf: Stone });
  });
  g.part(() => g.at(wx, 0, 3.4, HALF_PI, () => steps(g, 0, 0, 0, 1.5, 0.21, 0.3, deck, tint(brick, 1.08))));
  g.part(() => {
    for (const s of [-1, 1]) fireBowl(g, wx + s * 1.5, deck, 3.85, 0.8);
  });

  // ---- the head of the canal, upstream on the bank
  g.part(() => {
    const cz = 4.3, x0 = -4.5, x1 = -1.25, mid = (x0 + x1) / 2, len = x1 - x0;
    g.box(mid, -0.7, cz, len, 0.72, 1.5, tint(brick, 0.95), { surf: Surf.Brick, grime: 0.8 });
    for (const s of [-1, 1]) g.box(mid, 0.02, cz + s * 0.6, len, 0.2, 0.28, brick, { surf: Surf.Brick });
    g.box(mid, 0.02, cz, len, 0.07, 0.92, WATER, { surf: Surf.Glazed });
    // Its own small sluice.
    for (const s of [-1, 1]) g.strut([-2.2, 0.2, cz + s * 0.62], [-2.2, 1.5, cz + s * 0.62], 0.12, Pal.timberDark);
    g.strut([-2.2, 1.5, cz - 0.75], [-2.2, 1.5, cz + 0.75], 0.12, Pal.timber);
    g.box(-2.2, 0.35, cz, 0.08, 0.8, 0.95, Pal.timberLight, { surf: Surf.Wood });
  });

  // ---- across the river: piers, sills and the far abutment
  for (let k = 0; k < gates - 1; k++) {
    const z = start + k * pitch + gateW + pierW / 2;
    g.part(() => {
      g.box(wx, bed, z, 2.6, deck - 0.1 - bed, pierW, brick, { surf: Surf.Brick, grime: 1 });
      // Cutwaters: a point to part the stream, and one to close it again.
      for (const s of [-1, 1]) g.box(wx + s * 1.3, bed, z, 0.72, deck - 0.6 - bed, 0.72, tint(brick, 0.96), { surf: Surf.Brick, grime: 1, rotY: Math.PI / 4 });
      g.box(wx, deck - 0.1, z, 2.7, 0.1, pierW + 0.06, Pal.limestone, { surf: Stone });
    });
  }
  g.part(() => {
    const z0 = end, z1 = end + 2.6;
    g.box(wx, bed, (z0 + z1) / 2, 3.7, deck - 0.1 - bed, z1 - z0, brick, { surf: Surf.Brick, grime: 1 });
    g.box(wx, deck - 0.1, (z0 + z1) / 2, 3.8, 0.1, z1 - z0 + 0.1, Pal.limestone, { surf: Stone });
  });
  g.part(() => {
    for (const z of mids) g.box(wx - 0.2, bed, z, 1.5, water + 0.08 - bed, gateW, tint(brick, 0.85), { surf: Surf.Brick });
  });

  // ---- the walk along the top
  for (let z = start - 0.05; z < end + 0.1; z += 1.44) {
    g.part(() => {
      for (let i = 0; i < 4 && z + i * 0.36 < end + 0.1; i++) {
        g.box(wx + 0.25 + rng.range(-0.04, 0.04), deck, z + i * 0.36 + 0.16, 1.5 + rng.range(-0.06, 0.06), 0.07, 0.32, vary(Pal.timberLight, 0.16, rng.next()), { surf: Surf.Wood });
      }
    });
  }

  // ---- the sluices: a frame over every opening, and a gate hung in it
  const posts = [start - 0.12, ...Array.from({ length: gates - 1 }, (_, k) => start + k * pitch + gateW + pierW / 2), end + 0.12];
  const fx = wx - 0.75, head = deck + 1.85;
  g.part(() => {
    for (const z of posts) g.strut([fx, deck - 0.05, z], [fx, head, z], 0.17, Pal.timberDark);
    g.strut([fx, head, posts[0]! - 0.2], [fx, head, posts[posts.length - 1]! + 0.2], 0.17, Pal.timberDark);
  });
  mids.forEach((z, k) => {
    // Each gate is raised a different amount: the keeper is letting the river down by degrees.
    const lift = [0.25, 0.85, 0.15, 0.55, 1.0][k % 5]!;
    g.part(() => {
      const foot = water - 0.35 + lift, gh = 1.75;
      g.box(fx, foot, z, 0.12, gh, gateW - 0.06, vary(Pal.timber, 0.1, rng.next()), { surf: Surf.Wood, grime: 0.7 });
      for (const t of [0.3, 0.75]) g.box(fx + 0.07, foot + gh * t, z, 0.06, 0.12, gateW - 0.04, Pal.bronze, { surf: Surf.Glazed });
      // The roller it is wound up on, and its ropes.
      g.strut([fx, head - 0.42, z - gateW / 2 - 0.3], [fx, head - 0.42, z + gateW / 2 + 0.3], 0.2, Pal.timberLight, { surf: Surf.Wood });
      for (const s of [-1, 1]) g.strut([fx, head - 0.42, z + s * 0.3], [fx, foot + gh, z + s * 0.3], 0.03, Pal.reedDark);
    });
  });

  // A rope rail on the downstream side.
  g.part(() => {
    const rx = wx + 1.02;
    for (const z of posts) g.strut([rx, deck, z], [rx, deck + 0.95, z], 0.09, Pal.timber);
    g.strut([rx, deck + 0.9, posts[0]!], [rx, deck + 0.9, posts[posts.length - 1]!], 0.04, Pal.reedDark);
  });

  // ---- the water coming through
  g.part(() => {
    mids.forEach((z, k) => {
      const lift = [0.25, 0.85, 0.15, 0.55, 1.0][k % 5]!, half = gateW / 2 - 0.04;
      const y0 = water + 0.1, y1 = water + 0.025, x0 = wx - 0.6, x1 = wx + 1.5 + lift * 0.6;
      g.quad([x0, y0, z - half], [x0, y0, z + half], [x1, y1, z + half], [x1, y1, z - half], FALLING, Surf.Glazed, true);
      // White water where it lands.
      const n = 2 + Math.round(lift * 3);
      for (let i = 0; i < n; i++) {
        g.box(x1 + rng.range(0.1, 0.5 + lift * 1.4), water + 0.01, z + rng.range(-0.45, 0.45), rng.range(0.3, 0.7), 0.035, rng.range(0.12, 0.26), tint(Pal.plaster, 1.05), { rotY: rng.range(-0.3, 0.3) });
      }
    });
  });

  g.part(() => reedBoat(g, wx + 3.6, water, 6.3, 0.35, rng));
  g.part(() => banner(g, wx, deck, end + 1.9, 3.3, Pal.lapis, 'x'));

  // Scaffolding goes up round the keeper's house: the rest is built from boats.
  return {
    geometry: g.build(),
    core: { x: hx, z: hz, w: hw + 0.5, d: hd + 0.5, h: hh + 0.4 },
    partCount: g.partCount,
    lamp: [hx + hw / 2 + 0.5, 1.5, hz + 0.3],
  };
}
