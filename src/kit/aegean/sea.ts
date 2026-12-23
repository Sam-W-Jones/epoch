import { Matrix4, type Color } from 'three';
import type { Rng } from '../../core/rng';
import { Surf, type Geo, type V3 } from '../geo';
import type { Built, WorkCtx } from '../model';
import { Pal, blend, tint, vary } from '../palette';
import { basket, discZ, hearth, jar } from '../parts';
import { boat, netRack, pitchedRoof } from './parts';

/**
 * The Aegean works on the beach and in the bay: nets and ship sheds on the
 * sand; a mole, a war galley, longboats and salt pans in the water. On the
 * water the origin is at the surface; on the beach it is the sand.
 */

const TURN_Z = new Matrix4().makeRotationZ(Math.PI / 2);
const ROPE = tint(Pal.wool, 0.82);

/** A coil of rope lying flat. */
function coil(g: Geo, x: number, y: number, z: number, r: number): void {
  g.cyl(x, y, z, r, r * 0.94, 0.12, 9, ROPE, { surf: Surf.Cloth });
  g.cyl(x, y + 0.02, z, r * 0.42, r * 0.42, 0.11, 7, tint(ROPE, 0.6));
}

/** A rope from one point to another. */
function rope(g: Geo, a: V3, b: V3): void {
  g.strut(a, b, 0.03, ROPE, { surf: Surf.Cloth });
}

// ---------------------------------------------------------------- the beach

/** Net racks and fish traps on the beach. Epoch I: timber, wicker, clay. */
export function nets(g: Geo, rng: Rng, ctx: WorkCtx): Built {
  const y = (x: number, z: number): number => ctx.ground(x, z);
  const wicker = blend(Pal.thatch, Pal.timberLight, 0.4);
  const silver = blend(Pal.bayRock, Pal.seaShallow, 0.3);

  // Three racks of nets drying, at different angles.
  g.part(() => netRack(g, -1.2, y(-1.2, -1.7), -1.7, 2.0, rng, 0.12));
  g.part(() => netRack(g, 1.4, y(1.4, -1.5), -1.5, 1.8, rng, -0.5));
  g.part(() => netRack(g, 2.05, y(2.05, 0.9), 0.9, 1.6, rng, 1.35));

  // A boat turned over on two logs, half of it fresh-pitched.
  g.part(() => {
    const bx = -0.7, bz = 0.5;
    const raw = vary(Pal.timber, 0.08, rng.next());
    g.at(bx, y(bx, bz), bz, 0.08, () => {
      for (const sx of [-0.75, 0.75]) g.strut([sx, 0.13, -0.6], [sx, 0.13, 0.6], 0.26, vary(Pal.timberDark, 0.1, rng.next()), { surf: Surf.Wood });
      // Upside down: wide at the gunwale, narrowing to the keel.
      g.box(-0.4, 0.26, 0, 0.8, 0.43, 0.95, Pal.pitch, { surf: Surf.Glazed, taper: [1, 0.55] });
      g.box(0.4, 0.26, 0, 0.8, 0.43, 0.95, raw, { surf: Surf.Wood, taper: [1, 0.55], grime: 0.3 });
      g.box(-1.05, 0.28, 0, 0.5, 0.39, 0.82, Pal.pitch, { surf: Surf.Glazed, taper: [0.7, 0.5] });
      g.box(1.05, 0.28, 0, 0.5, 0.39, 0.82, raw, { surf: Surf.Wood, taper: [0.7, 0.5] });
      g.box(-1.38, 0.3, 0, 0.3, 0.34, 0.5, Pal.pitch, { surf: Surf.Glazed, taper: [0.5, 0.5] });
      g.box(1.38, 0.3, 0, 0.3, 0.34, 0.5, raw, { surf: Surf.Wood, taper: [0.5, 0.5] });
      g.strut([-1.5, 0.7, 0], [1.5, 0.7, 0], 0.08, Pal.timberDark, { surf: Surf.Wood });
    });
  });

  // The pitch pot over a small fire, a brush in it.
  const fx = 0.35, fz = 1.55, fy = y(fx, fz);
  g.part(() => {
    hearth(g, fx, fy, fz, rng);
    g.lathe(fx, fy + 0.14, fz, [[0.13, 0], [0.21, 0.1], [0.22, 0.24], [0.18, 0.31]], 8, Pal.terracottaDark, { smooth: true, grime: 0.6 });
    g.cyl(fx, fy + 0.4, fz, 0.17, 0.17, 0.03, 8, Pal.pitch, { surf: Surf.Glazed });
    g.strut([fx + 0.05, fy + 0.3, fz], [fx + 0.42, fy + 0.85, fz - 0.15], 0.04, Pal.timberLight);
  });

  // Wicker fish traps, three standing and one laid on top.
  g.part(() => {
    const tx = 1.25, tz = -0.35, ty = y(tx, tz);
    const trap = (x: number, z: number): void => {
      g.lathe(x, ty, z, [[0.2, 0], [0.26, 0.22], [0.22, 0.5], [0.1, 0.66], [0.06, 0.7]], 8, vary(wicker, 0.08, rng.next()), { surf: Surf.Reed });
      g.cyl(x, ty + 0.2, z, 0.265, 0.265, 0.04, 8, Pal.timberDark, { noCaps: true });
    };
    trap(tx - 0.3, tz);
    trap(tx + 0.25, tz - 0.1);
    trap(tx, tz + 0.3);
    g.at(tx - 0.02, ty + 0.9, tz + 0.05, 0.5, () => {
      g.with(TURN_Z, () => g.lathe(0, -0.36, 0, [[0.16, 0], [0.2, 0.2], [0.17, 0.48], [0.07, 0.68], [0.04, 0.72]], 8, vary(wicker, 0.08, rng.next()), { surf: Surf.Reed }));
    });
  });

  // Octopus pots roped in a line.
  g.part(() => {
    const ax = -2.1, az = 2.0, bx = -0.5, bz = 2.2, n = 7;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1), px = ax + (bx - ax) * t + rng.range(-0.04, 0.04), pz = az + (bz - az) * t + rng.range(-0.06, 0.06);
      g.lathe(px, y(px, pz), pz, [[0.07, 0], [0.13, 0.06], [0.14, 0.18], [0.09, 0.28], [0.06, 0.3], [0.07, 0.33]], 7, vary(Pal.terracotta, 0.12, rng.next()), { smooth: true, grime: 0.4 });
    }
    rope(g, [ax - 0.25, y(ax, az) + 0.03, az - 0.05], [bx + 0.1, y(bx, bz) + 0.26, bz]);
  });

  // The catch in baskets, a coil of line and an anchor stone.
  g.part(() => {
    basket(g, 1.3, y(1.3, 2.0), 2.0, 1.0, silver);
    basket(g, 1.35, y(1.35, 1.35), 1.35, 0.9, silver);
    basket(g, 0.9, y(0.9, 2.3), 2.3, 0.85, tint(silver, 0.9));
    coil(g, -1.9, y(-1.9, -0.55), -0.55, 0.3);
    g.box(-1.3, y(-1.3, -0.7) - 0.03, -0.7, 0.42, 0.2, 0.34, vary(Pal.bayRock, 0.08, rng.next()), { surf: Surf.Stone, taper: 0.8, rotY: 0.4 });
  });

  return { core: { x: 0, z: 0, w: 4.6, d: 4.6, h: 1.7 }, smoke: [[fx, fy + 0.7, fz]] };
}

/** Three ship sheds side by side, open to the sea. Epoch II: squared stone, tile, painted wood. */
export function shipsheds(g: Geo, rng: Rng, ctx: WorkCtx): Built {
  const SHEDS = [-2.8, 0, 2.8], WALLS = [-4.2, -1.4, 1.4, 4.2];
  const T = 0.34, H = 2.1, ZB = -2.25, ZF = 2.2, LEN = ZF - (ZB - T / 2), ZC = (ZF + ZB - T / 2) / 2;
  const y = (x: number): number => ctx.ground(x, 0);
  const stone = vary(Pal.ashlar, 0.04, rng.next());
  const white = vary(Pal.whitewash, 0.02, rng.next());

  /** A side wall laid in courses, each a shade different and a touch set back. */
  const wall = (x: number): void => {
    const y0 = y(x);
    g.box(x, y0 - 0.3, ZC, T + 0.12, 0.42, LEN + 0.08, tint(Pal.ashlar, 0.86), { surf: Surf.Stone, grime: 0.6 });
    const courses = 4, ch = (H - 0.12) / courses;
    for (let c = 0; c < courses; c++) {
      g.box(x, y0 + 0.12 + c * ch, ZC, T - (c % 2) * 0.03, ch, LEN - (c % 2) * 0.03, vary(stone, 0.05, rng.next()), { surf: Surf.Stone, grime: c === 0 ? 0.5 : 0 });
    }
    // A pier at the open end, a little proud of the wall.
    g.box(x, y0 + 0.12, ZF - 0.2, T + 0.1, H - 0.12, 0.42, tint(stone, 1.03), { surf: Surf.Stone });
  };

  g.part(() => {
    // The back wall, closing the landward end.
    const y0 = Math.min(y(-4.2), y(4.2));
    g.box(0, y0 - 0.3, ZB, 8.4 + T, 0.42, T + 0.12, tint(Pal.ashlar, 0.86), { surf: Surf.Stone, grime: 0.6 });
    g.box(0, y0 + 0.12, ZB, 8.4 + T, H - 0.12, T, stone, { surf: Surf.Stone, grime: 0.4 });
  });
  g.part(() => {
    wall(WALLS[0] as number);
    wall(WALLS[1] as number);
  });
  g.part(() => {
    wall(WALLS[2] as number);
    wall(WALLS[3] as number);
  });
  // Painted beams across the open fronts.
  g.part(() => {
    for (const cx of SHEDS) {
      const y0 = y(cx);
      g.box(cx, y0 + H - 0.24, ZF - 0.12, 2.8 - T + 0.02, 0.24, 0.2, Pal.seaBlue, { surf: Surf.Wood });
      for (let i = 0; i < 4; i++) g.box(cx - 0.9 + i * 0.6, y0 + H - 0.3, ZF - 0.02, 0.1, 0.06, 0.1, Pal.seaBlueDark, { surf: Surf.Wood });
    }
  });
  // One low tiled roof to each shed, its ridge running down to the sea.
  for (const cx of SHEDS) {
    g.part(() => pitchedRoof(g, cx, y(cx) + H, ZC, 2.8, LEN, 0.62, { ridge: 'z', kind: 'tile', eaves: 0.12, verge: 0.2, gable: white }));
  }

  // The slips: rails on sleepers down the middle of each shed, out onto the sand.
  g.part(() => {
    for (const cx of SHEDS) {
      const y0 = y(cx);
      for (let z = -1.95; z <= 2.4; z += 0.55) g.box(cx, y0 - 0.04, z, 1.0, 0.07, 0.16, vary(Pal.timberDark, 0.1, rng.next()), { surf: Surf.Wood });
      for (const s of [-1, 1]) g.box(cx + s * 0.32, y0 + 0.02, 0.2, 0.14, 0.1, 4.5, vary(Pal.timber, 0.06, rng.next()), { surf: Surf.Wood, grime: 0.4 });
    }
  });

  // The west shed holds a finished hull, propped on the slip.
  g.part(() => {
    const cx = SHEDS[0] as number, y0 = y(cx);
    boat(g, cx, y0 + 0.26, 0.25, 0, rng, { length: 4.0, hull: vary(Pal.timberDark, 0.06, rng.next()), oars: 0 });
    for (const s of [-1, 1]) for (const zz of [-0.9, 1.0]) g.strut([cx + s * 0.85, y0, zz], [cx + s * 0.55, y0 + 0.55, zz], 0.07, Pal.timber);
  });

  // The middle shed: a hull in frame, keel and ribs and the first strakes.
  g.part(() => {
    const cx = SHEDS[1] as number, y0 = y(cx), ky = y0 + 0.3;
    const timber = vary(Pal.timberLight, 0.08, rng.next());
    for (const zz of [-1.3, 0, 1.2]) g.box(cx, y0 + 0.08, zz, 0.3, 0.16, 0.3, Pal.timberDark, { surf: Surf.Wood });
    g.strut([cx, ky, -1.7], [cx, ky, 1.6], 0.14, Pal.timberDark);
    g.strut([cx, ky, 1.6], [cx, y0 + 1.2, 2.05], 0.12, Pal.timberDark);
    g.strut([cx, y0 + 1.2, 2.05], [cx, y0 + 1.55, 1.9], 0.1, Pal.timberDark);
    g.strut([cx, ky, -1.7], [cx, y0 + 1.0, -1.95], 0.12, Pal.timberDark);
    for (let i = 0; i < 8; i++) {
      const z = -1.4 + i * 0.38, f = 1 - 0.55 * ((z + 0.05) / 1.9) ** 2;
      for (const s of [-1, 1]) {
        g.strut([cx, ky, z], [cx + s * 0.42 * f, ky + 0.14, z], 0.06, timber);
        g.strut([cx + s * 0.42 * f, ky + 0.14, z], [cx + s * 0.56 * f, y0 + 1.0, z], 0.06, timber);
      }
    }
    for (const s of [-1, 1]) g.box(cx + s * 0.24, ky + 0.02, -0.15, 0.24, 0.05, 2.4, tint(timber, 0.92), { surf: Surf.Wood, rotY: s * 0.02 });
    g.strut([cx + 0.45, ky + 0.5, -1.0], [cx + 0.42, ky + 0.52, 0.9], 0.07, tint(timber, 0.95));
  });

  // The east shed is empty of ships: oars, rope, a spare mast and the pitch pot.
  g.part(() => {
    const cx = SHEDS[2] as number, y0 = y(cx);
    const wallFace = (WALLS[2] as number) + T / 2;
    for (let i = 0; i < 5; i++) {
      const z = -1.6 + i * 0.3;
      g.strut([wallFace + 0.28, y0, z], [wallFace + 0.05, y0 + 1.95, z + 0.12], 0.05, vary(Pal.timberLight, 0.1, rng.next()));
      g.box(wallFace + 0.27, y0, z, 0.05, 0.5, 0.16, Pal.timberLight, { surf: Surf.Wood });
    }
    g.strut([cx - 0.05, y0 + 0.2, -1.9], [cx - 0.05, y0 + 0.2, 1.5], 0.13, vary(Pal.timber, 0.08, rng.next()));
    g.box(cx - 0.55, y0, 0.9, 0.45, 0.35, 1.3, vary(Pal.wool, 0.06, rng.next()), { surf: Surf.Cloth, taper: 0.8 });
    coil(g, cx + 0.6, y0, 0.5, 0.3);
    coil(g, cx + 0.62, y0 + 0.12, 0.5, 0.26);
    coil(g, cx + 0.55, y0, 1.15, 0.28);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      g.box(cx + 0.6 + Math.cos(a) * 0.18, y0, -1.4 + Math.sin(a) * 0.18, 0.14, 0.12, 0.14, Pal.fieldstone, { surf: Surf.Stone });
    }
    g.lathe(cx + 0.6, y0 + 0.1, -1.4, [[0.12, 0], [0.2, 0.1], [0.21, 0.26], [0.17, 0.32]], 8, Pal.terracottaDark, { smooth: true, grime: 0.5 });
    g.cyl(cx + 0.6, y0 + 0.4, -1.4, 0.16, 0.16, 0.03, 8, Pal.pitch, { surf: Surf.Glazed });
    jar(g, cx + 0.7, y0, -1.82, 0.95, rng, 'amphora');
    jar(g, cx + 0.28, y0, -1.84, 0.9, rng, 'amphora');
    g.box(cx + 0.6, y0, 1.75, 0.42, 0.2, 0.34, vary(Pal.bayRock, 0.08, rng.next()), { surf: Surf.Stone, taper: 0.8 });
  });

  return { core: { x: 0, z: ZC, w: 8.8, d: LEN, h: H + 0.6 } };
}

// ---------------------------------------------------------------- the water

/** A stone mole out into the bay, in five lengths from the shore. Epoch II: fitted stone. */
export function mole(g: Geo, rng: Rng, ctx: WorkCtx): Built {
  const Z0 = -6.6, Z1 = 5.4, N = 5, HALF = 1.6, TOP = 0.7, CW = 1.9;
  const water = ctx.water;
  const bed = (x: number, z: number): number => Math.max(water - 2.5, Math.min(ctx.ground(x, z), water - 0.05));
  /** Half the mound's width at height h: it slopes out below the water. */
  const hw = (h: number): number => HALF + 0.55 * (water - h);
  const rocks = [Pal.fieldstoneDark, Pal.bayRock, Pal.fieldstone];
  const len = (Z1 - Z0) / N;
  const g0 = ctx.ground(0, Z0);
  /** The causeway's top: a ramp up from the beach, then level. */
  const top = (z: number): number => (z < Z0 + 1.8 ? Math.max(g0 + 0.12, g0 + 0.12 + (water + TOP - g0 - 0.12) * ((z - Z0) / 1.8)) : water + TOP);
  const bollards: number[] = [];

  for (let k = 0; k < N; k++) {
    const a = Z0 + len * k, b = a + len, mid = (a + b) / 2;
    if (k > 0) bollards.push(mid);
    g.part(() => {
      // The rubble core, down to the bed.
      const yb = Math.max(water - 2.5, Math.min(bed(0, a), bed(0, b), bed(-HALF, mid), bed(HALF, mid)) - 0.1);
      const crest = water + 0.3;
      const wb = hw(yb), wt = hw(crest);
      g.box(0, yb, mid, wb * 2, crest - yb, len + 0.04, Pal.fieldstoneDark, { surf: Surf.Stone, taper: [wt / wb, 1], grime: 0.8 });
      if (k === N - 1) {
        // The seaward end slopes away too.
        const db = 2 * 0.3 * (crest - yb) + 0.3;
        g.box(0, yb, Z1, wb * 2, crest - yb, db, Pal.fieldstoneDark, { surf: Surf.Stone, taper: [wt / wb, 0.3 / db], grime: 0.8 });
      }
      // Big boulders dumped along both flanks at the waterline.
      for (const s of [-1, 1]) {
        const n = 4;
        for (let i = 0; i < n; i++) {
          const z = (k === 0 ? a + 0.6 : a + 0.3) + ((b - 0.3 - (k === 0 ? a + 0.6 : a + 0.3)) * (i + rng.range(0.2, 0.8))) / n;
          const bw = rng.range(0.5, 0.75), bh = rng.range(0.5, 0.75), bd = rng.range(0.6, 0.95);
          g.box(s * (HALF - 0.12 + rng.range(-0.1, 0.12)), water + rng.range(-0.45, -0.2), z, bw, bh, bd, vary(rng.pick(rocks), 0.08, rng.next()), { surf: Surf.Stone, taper: rng.range(0.55, 0.75), rotY: rng.range(-0.4, 0.4), grime: 0.6 });
        }
      }
      if (k === N - 1) {
        for (let i = 0; i < 5; i++) {
          const x = -1.3 + i * 0.65;
          g.box(x, water + rng.range(-0.5, -0.25), Z1 + 0.15 + rng.range(0, 0.2), rng.range(0.55, 0.75), rng.range(0.55, 0.75), rng.range(0.5, 0.7), vary(rng.pick(rocks), 0.08, rng.next()), { surf: Surf.Stone, taper: 0.65, rotY: rng.range(-0.5, 0.5), grime: 0.6 });
        }
      }
      // The causeway of fitted stone, in courses of two blocks.
      const z1 = k === N - 1 ? Z1 - 0.25 : b;
      const rows = Math.max(1, Math.round((z1 - a) / 0.62)), rl = (z1 - a) / rows;
      for (let r = 0; r < rows; r++) {
        const z = a + (r + 0.5) * rl;
        const split = r % 2 === 0 ? 0.42 : 0.58;
        const yt = top(z + rl / 2);
        const y0 = Math.min(water + 0.2, top(z - rl / 2) - 0.25);
        const w1 = CW * split, w2 = CW - w1;
        const tone = (): Color => vary(blend(Pal.ashlar, Pal.fieldstone, rng.range(0, 0.5)), 0.04, rng.next());
        g.box(-CW / 2 + w1 / 2, y0, z, w1 - 0.03, yt - y0 + rng.range(-0.01, 0.01), rl - 0.03, tone(), { surf: Surf.Stone, noBottom: true });
        g.box(CW / 2 - w2 / 2, y0, z, w2 - 0.03, yt - y0 + rng.range(-0.01, 0.01), rl - 0.03, tone(), { surf: Surf.Stone, noBottom: true });
      }
      // A bollard on the east edge.
      if (k > 0) {
        g.cyl(0.7, water + TOP, mid, 0.15, 0.12, 0.5, 8, vary(Pal.bayRock, 0.05, rng.next()), { surf: Surf.Stone, grime: 0.4 });
        g.cyl(0.7, water + TOP + 0.5, mid, 0.18, 0.18, 0.07, 8, tint(Pal.bayRock, 0.95), { surf: Surf.Stone });
      }
    });
  }

  // The beacon at the seaward end: a bronze fire basket on a post.
  const bz = Z1 - 0.75, by = water + TOP;
  g.part(() => {
    g.box(0, by, bz, 0.6, 0.3, 0.6, Pal.ashlar, { surf: Surf.Stone });
    g.strut([0, by + 0.3, bz], [0, by + 2.8, bz], 0.16, Pal.timberDark);
    for (const s of [-1, 1]) g.strut([s * 0.4, by + 0.3, bz], [0, by + 1.3, bz], 0.07, Pal.timberDark);
    g.lathe(0, by + 2.75, bz, [[0.1, 0], [0.3, 0.25], [0.36, 0.4]], 8, Pal.bronze, { surf: Surf.Glazed, noCaps: true });
    g.cyl(0, by + 2.85, bz, 0.26, 0.04, 0.45, 6, Pal.fire, { surf: Surf.Fire, noCaps: true });
  });

  // A boat moored against the east side, tied fore and aft.
  g.part(() => {
    boat(g, 2.65, water, 1.4, 0, rng, { length: 4.2, mast: 'furled', oars: 2 });
    rope(g, [0.7, water + TOP + 0.4, bollards[3] as number], [2.6, water + 0.55, 3.5]);
    rope(g, [0.7, water + TOP + 0.4, bollards[1] as number], [2.6, water + 0.5, -0.6]);
  });

  // Cargo set down near the end: amphorae, a basket and a coil of rope.
  g.part(() => {
    jar(g, -0.55, by, 3.5, 1.1, rng, 'amphora');
    jar(g, -0.5, by, 3.95, 1.05, rng, 'amphora');
    jar(g, -0.18, by, 3.7, 1.0, rng, 'amphora');
    basket(g, -0.45, by, 2.9, 0.9, Pal.saffron);
    coil(g, 0.35, by, 3.0, 0.3);
  });

  return { core: { x: 0, z: (Z0 + Z1) / 2, w: 3.4, d: Z1 - Z0, h: 1.0 }, lamp: [0, by + 3.2, bz] };
}

/** A war galley at anchor, lying along x with its bow to the east. Epoch II: painted, with shields and a bronze ram. */
export function galley(g: Geo, rng: Rng, ctx: WorkCtx): Built {
  const w = ctx.water;
  const hull = vary(blend(Pal.pitch, Pal.timberDark, 0.3), 0.05, rng.next());
  const shields: readonly Color[] = [Pal.whitewash, Pal.madder, Pal.seaBlue, Pal.bronze, Pal.wool];

  // The hull: long, low and narrow, in five lengths.
  g.part(() => {
    g.box(0, w - 0.38, 0, 4.4, 0.98, 1.0, hull, { surf: Surf.Wood, taper: [1, 1.2], grime: 0.6 });
    for (const s of [-1, 1]) {
      g.box(s * 2.75, w - 0.3, 0, 1.12, 0.9, 0.92, hull, { surf: Surf.Wood, taper: [1, 1.15], grime: 0.6 });
      g.box(s * 3.5, w - 0.15, 0, 0.5, 0.75, 0.55, hull, { surf: Surf.Wood, taper: [0.7, 0.8], grime: 0.5 });
    }
  });
  // The ram at the waterline, the upswept prow and the curled sternpost.
  g.part(() => {
    g.strut([3.6, w - 0.05, 0], [4.2, w - 0.02, 0], 0.22, hull);
    g.box(4.22, w - 0.15, 0, 0.18, 0.26, 0.26, Pal.bronze, { surf: Surf.Glazed, taper: 0.7 });
    g.strut([3.65, w + 0.3, 0], [3.95, w + 1.25, 0], 0.14, hull);
    g.strut([3.95, w + 1.25, 0], [3.8, w + 1.6, 0], 0.11, hull);
    g.box(3.8, w + 1.58, 0, 0.16, 0.14, 0.16, Pal.madder);
    g.strut([-3.6, w + 0.3, 0], [-4.05, w + 1.3, 0], 0.14, hull);
    g.strut([-4.05, w + 1.3, 0], [-3.85, w + 1.9, 0], 0.11, hull);
    g.strut([-3.85, w + 1.9, 0], [-3.55, w + 2.05, 0], 0.08, hull);
  });
  // Deck, catwalk and rails; a sea-blue band along the sides and the painted eye at the bow.
  g.part(() => {
    g.box(0, w + 0.6, 0, 6.4, 0.05, 0.9, Pal.timberLight, { surf: Surf.Wood });
    g.box(0, w + 0.62, 0, 5.0, 0.12, 0.32, Pal.timber, { surf: Surf.Wood });
    g.box(-2.9, w + 0.65, 0, 0.9, 0.08, 0.95, Pal.timberLight, { surf: Surf.Wood });
    for (const s of [-1, 1]) {
      g.strut([-2.2, w + 0.63, s * 0.6], [2.2, w + 0.63, s * 0.6], 0.07, Pal.madder);
      g.strut([2.2, w + 0.63, s * 0.6], [3.6, w + 0.67, s * 0.2], 0.07, Pal.madder);
      g.strut([-2.2, w + 0.63, s * 0.6], [-3.55, w + 0.67, s * 0.2], 0.07, Pal.madder);
      g.box(0, w + 0.35, s * 0.6, 4.4, 0.15, 0.04, Pal.seaBlue);
      for (const sx of [-1, 1]) g.box(sx * 2.75, w + 0.35, s * 0.535, 1.12, 0.15, 0.04, Pal.seaBlue);
      // The eye.
      g.box(3.1, w + 0.22, s * 0.52, 0.34, 0.18, 0.04, Pal.whitewash);
      g.box(3.12, w + 0.25, s * 0.545, 0.12, 0.12, 0.03, Pal.bitumen);
      for (const px of [-3.2, -2.6]) g.strut([px, w + 0.67, s * 0.45], [px, w + 1.05, s * 0.45], 0.05, Pal.madder);
    }
    g.strut([-3.2, w + 1.05, -0.45], [-3.2, w + 1.05, 0.45], 0.05, Pal.madder);
    g.strut([-2.6, w + 1.05, -0.45], [-3.2, w + 1.05, -0.45], 0.05, Pal.madder);
    g.strut([-2.6, w + 1.05, 0.45], [-3.2, w + 1.05, 0.45], 0.05, Pal.madder);
  });
  // A row of round shields hung along each gunwale.
  for (const s of [-1, 1]) {
    g.part(() => {
      for (let i = 0; i < 11; i++) {
        const x = -2.0 + i * 0.4;
        discZ(g, x, w + 0.72, s * 0.64, 0.19, vary(shields[(i + (s > 0 ? 0 : 2)) % shields.length] as Color, 0.05, rng.next()), 0.04);
        discZ(g, x, w + 0.72, s * 0.67, 0.05, Pal.bronze, 0.03);
      }
    });
  }
  // The oars, shipped and laid fore and aft along each side.
  g.part(() => {
    for (const s of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const z = s * (0.4 - i * 0.05), yy = w + 0.7 + i * 0.035;
        g.strut([-2.6 + i * 0.12, yy, z], [2.4 + i * 0.1, yy + 0.02, z], 0.05, vary(Pal.timberLight, 0.08, rng.next()));
        g.box(-2.35 + i * 0.12, yy - 0.02, z, 0.5, 0.04, 0.14, Pal.timberLight, { surf: Surf.Wood });
      }
    }
  });
  // The mast with its sail furled on the yard, stays, and a sea-blue pennant.
  g.part(() => {
    const mx = 0.2;
    g.strut([mx, w + 0.6, 0], [mx, w + 4.3, 0], 0.14, Pal.timberDark);
    g.strut([mx, w + 3.85, -1.7], [mx, w + 3.95, 1.7], 0.08, Pal.timber);
    g.strut([mx, w + 3.72, -1.55], [mx, w + 3.8, 1.55], 0.2, vary(Pal.wool, 0.04, rng.next()), { surf: Surf.Cloth });
    for (const z of [-1.0, 0, 1.0]) g.box(mx, w + 3.62, z, 0.24, 0.28, 0.08, Pal.madder, { surf: Surf.Cloth });
    rope(g, [mx, w + 4.2, 0], [3.7, w + 0.9, 0]);
    rope(g, [mx, w + 4.2, 0], [-3.5, w + 0.9, 0]);
    for (const s of [-1, 1]) rope(g, [mx, w + 4.0, 0], [mx - 0.3, w + 0.64, s * 0.58]);
    const a: V3 = [mx, w + 4.3, 0], b: V3 = [mx, w + 4.04, 0], tip: V3 = [mx - 1.1, w + 4.2, 0.15];
    g.tri(a, b, tip, Pal.seaBlue, Surf.Cloth);
    g.tri(b, a, tip, Pal.seaBlue, Surf.Cloth);
  });
  // Steering oars over the stern quarters, and the anchor rope from the bow.
  g.part(() => {
    for (const s of [-1, 1]) {
      g.strut([-3.05, w + 1.05, s * 0.6], [-3.72, w - 0.45, s * 0.8], 0.08, Pal.timberLight);
      g.box(-3.7, w - 0.8, s * 0.8, 0.36, 0.5, 0.06, Pal.timberLight, { surf: Surf.Wood, rotY: s * 0.1 });
    }
    g.strut([-3.05, w + 1.0, -0.62], [-3.05, w + 1.0, 0.62], 0.05, Pal.timberDark);
    const ax = 4.0, az = 1.3, ay = Math.max(w - 3, Math.min(ctx.ground(ax, az), w - 0.6));
    rope(g, [3.4, w + 0.64, 0.3], [ax, ay + 0.2, az]);
    g.box(ax, ay, az, 0.4, 0.2, 0.3, vary(Pal.bayRock, 0.08, rng.next()), { surf: Surf.Stone, taper: 0.8 });
  });

  return { core: { x: 0, z: 0, w: 7.6, d: 1.6, h: 2.0 }, lamp: [-2.9, w + 1.2, 0] };
}

/** Longboats riding at anchor: one under sail, one with its sail furled, one open. Epoch I: plain timber and wool. */
export function ships(g: Geo, rng: Rng, ctx: WorkCtx): Built {
  const w = ctx.water;
  const fleet = [
    { x: -3.0, z: -0.3, rot: 0.18, L: 4.2, mast: 'furled' as const },
    { x: 0.1, z: 0.4, rot: -0.12, L: 4.0, mast: 'none' as const },
    { x: 3.1, z: -0.2, rot: 0.08, L: 4.6, mast: 'set' as const },
  ];
  for (const b of fleet) {
    g.part(() => boat(g, b.x, w, b.z, b.rot, rng, { length: b.L, mast: b.mast, oars: b.mast === 'none' ? 4 : 2 }));
  }
  // Anchor stones on ropes from each bow.
  g.part(() => {
    for (const b of fleet) {
      const bx = b.x + Math.sin(b.rot) * b.L * 0.5, bz = b.z + Math.cos(b.rot) * b.L * 0.5;
      const sx = bx + Math.sin(b.rot) * 0.35, sz = bz + Math.cos(b.rot) * 0.35;
      const sy = Math.max(w - 3, Math.min(ctx.ground(sx, sz), w - 0.5));
      rope(g, [bx, w + 0.45, bz], [sx, sy + 0.2, sz]);
      g.box(sx, sy, sz, 0.38, 0.22, 0.3, vary(Pal.bayRock, 0.08, rng.next()), { surf: Surf.Stone, taper: 0.8, rotY: b.rot });
    }
  });
  // What they carry: jars, a heap of net, fish baskets.
  g.part(() => {
    const [b0, b1, b2] = fleet as [(typeof fleet)[number], (typeof fleet)[number], (typeof fleet)[number]];
    g.at(b0.x, w + 0.36, b0.z, b0.rot, () => {
      jar(g, 0.12, 0, -0.9, 0.9, rng, 'amphora');
      jar(g, -0.15, 0, -1.2, 0.85, rng, 'amphora');
      g.box(0, 0, 0.7, 0.6, 0.18, 0.7, tint(Pal.wool, 0.78), { surf: Surf.Cloth, taper: 0.7 });
    });
    g.at(b1.x, w + 0.36, b1.z, b1.rot, () => {
      basket(g, 0.15, 0, -0.6, 0.8, blend(Pal.bayRock, Pal.seaShallow, 0.3));
      basket(g, -0.15, 0, 0.5, 0.75);
    });
    g.at(b2.x, w + 0.36, b2.z, b2.rot, () => {
      g.box(0, 0, -1.0, 0.7, 0.32, 0.6, vary(Pal.wool, 0.08, rng.next()), { surf: Surf.Cloth, taper: 0.8 });
      jar(g, 0.15, 0, 1.0, 0.85, rng, 'amphora');
    });
  });
  // A net laid out astern of the open boat, on a curve of floats.
  g.part(() => {
    const n = 12;
    for (let i = 0; i <= n; i++) {
      const t = i / n, x = -1.3 + 2.9 * t, z = -2.15 - Math.sin(t * Math.PI) * 0.7;
      g.cyl(x, w - 0.03, z, 0.07, 0.07, 0.09, 6, Pal.timberLight, { surf: Surf.Wood });
    }
    rope(g, [-1.3, w + 0.02, -2.15], [0.1, w + 0.02, -2.85]);
    rope(g, [0.1, w + 0.02, -2.85], [1.6, w + 0.02, -2.15]);
    rope(g, [1.6, w + 0.02, -2.15], [0.3, w + 0.4, -1.55]);
  });

  return { core: { x: 0, z: 0, w: 8.6, d: 4.8, h: 2.0 } };
}

/** Salt pans in the shallows: stone-and-clay bunds, pans of water and of drying salt. Epoch II. */
export function saltpans(g: Geo, rng: Rng, ctx: WorkCtx): Built {
  const w = ctx.water, TOP = w + 0.12;
  const XB = [-4.3, -2.15, 0, 2.15, 4.3], XT = 0.3;
  const ZB = [-2.15, 0, 2.2], ZT = [0.7, 0.3, 0.35];
  const bed = (x: number, z: number): number => Math.max(w - 1.2, Math.min(ctx.ground(x, z), w - 0.05));
  const clay = blend(Pal.bayEarth, Pal.fieldstone, 0.5);

  /** A bund from one point to another, straight along x or z, built up from the bed. */
  const bund = (x0: number, z0: number, x1: number, z1: number, wid: number): void => {
    const y0 = Math.min(bed(x0, z0), bed(x1, z1), bed((x0 + x1) / 2, (z0 + z1) / 2)) - 0.08;
    const alongX = Math.abs(x1 - x0) > Math.abs(z1 - z0);
    const len = Math.abs(alongX ? x1 - x0 : z1 - z0);
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    g.box(cx, y0, cz, alongX ? len : wid, TOP - y0, alongX ? wid : len, vary(clay, 0.06, rng.next()), { surf: Surf.Stone, grime: 0.7 });
    // Flat stones laid along its top.
    const n = Math.max(1, Math.round(len / 0.62));
    for (let i = 0; i < n; i++) {
      if (rng.chance(0.3)) continue;
      const t = (i + 0.5) / n, sl = (len / n) * rng.range(0.7, 0.92);
      const sx = alongX ? x0 + (x1 - x0) * t : cx, sz = alongX ? cz : z0 + (z1 - z0) * t;
      g.box(sx, TOP - 0.01, sz, alongX ? sl : wid * 0.85, 0.04, alongX ? wid * 0.85 : sl, vary(Pal.bayRock, 0.08, rng.next()), { surf: Surf.Stone, noBottom: true });
    }
  };
  const xEdge = (XB[4] as number) + XT / 2;

  g.part(() => bund(-xEdge, ZB[0] as number, xEdge, ZB[0] as number, ZT[0] as number));
  g.part(() => {
    for (const x of XB.slice(0, 3)) bund(x, ZB[0] as number, x, ZB[2] as number, XT);
  });
  g.part(() => {
    for (const x of XB.slice(3)) bund(x, ZB[0] as number, x, ZB[2] as number, XT);
  });
  g.part(() => bund(-xEdge, ZB[1] as number, xEdge, ZB[1] as number, ZT[1] as number));
  // The seaward bund, with a gap and a sluice board to let the sea in.
  const gate0 = -1.35, gate1 = -0.8, sz = ZB[2] as number;
  g.part(() => {
    bund(-xEdge, sz, gate0, sz, ZT[2] as number);
    bund(gate1, sz, xEdge, sz, ZT[2] as number);
    const sy = bed((gate0 + gate1) / 2, sz);
    for (const x of [gate0 + 0.06, gate1 - 0.06]) g.strut([x, sy - 0.1, sz], [x, w + 0.6, sz], 0.1, Pal.timberDark);
    g.strut([gate0, w + 0.55, sz], [gate1, w + 0.55, sz], 0.08, Pal.timber);
    g.box((gate0 + gate1) / 2, w - 0.25, sz, gate1 - gate0 - 0.18, 0.35, 0.06, Pal.timberLight, { surf: Surf.Wood });
  });

  // The pans: what lies in each, west to east, landward row then seaward.
  type Fill = 'water' | 'brine' | 'crust' | 'heaps';
  const fills: readonly (readonly Fill[])[] = [
    ['brine', 'crust', 'heaps', 'heaps'],
    ['water', 'water', 'water', 'brine'],
  ];
  const pans: { x: number; z: number; pw: number; pd: number; fill: Fill }[] = [];
  for (let j = 0; j < 2; j++) {
    for (let i = 0; i < 4; i++) {
      const xa = (XB[i] as number) + XT / 2, xb = (XB[i + 1] as number) - XT / 2;
      const za = (ZB[j] as number) + (ZT[j] as number) / 2, zb = (ZB[j + 1] as number) - (ZT[j + 1] as number) / 2;
      pans.push({ x: (xa + xb) / 2, z: (za + zb) / 2, pw: xb - xa + 0.02, pd: zb - za + 0.02, fill: (fills[j] as readonly Fill[])[i] as Fill });
    }
  }
  const pan = (p: (typeof pans)[number], top: number, color: Color, surf: (typeof Surf)[keyof typeof Surf]): void => {
    const y0 = Math.min(bed(p.x, p.z), w - 0.05) - 0.04;
    g.box(p.x, y0, p.z, p.pw, top - y0, p.pd, color, { surf, noBottom: true });
  };
  g.part(() => {
    for (const p of pans) if (p.fill === 'water') pan(p, w + 0.07, vary(Pal.seaShallow, 0.03, rng.next()), Surf.Glazed);
  });
  g.part(() => {
    for (const p of pans) {
      if (p.fill === 'brine') pan(p, w + 0.06, blend(Pal.seaShallow, Pal.whitewash, 0.5), Surf.Glazed);
      if (p.fill === 'crust' || p.fill === 'heaps') pan(p, w + 0.05, vary(Pal.whitewash, 0.03, rng.next()), Surf.Plain);
    }
  });
  // Salt raked into heaps to drain.
  g.part(() => {
    for (const p of pans) {
      if (p.fill !== 'heaps') continue;
      for (const s of [-1, 1]) {
        const hx = p.x + s * 0.45 + rng.range(-0.1, 0.1), hz = p.z + rng.range(-0.25, 0.25);
        g.cyl(hx, w + 0.05, hz, rng.range(0.32, 0.4), 0.05, rng.range(0.34, 0.44), 8, vary(Pal.whitewash, 0.02, rng.next()), { smooth: true });
      }
    }
  });
  // A rake and baskets of salt on the landward bund.
  g.part(() => {
    const bz = ZB[0] as number;
    g.strut([0.5, TOP + 0.05, bz + 0.05], [2.3, TOP + 0.05, bz - 0.1], 0.05, Pal.timberLight);
    g.box(2.35, TOP + 0.02, bz - 0.1, 0.08, 0.06, 0.55, Pal.timber, { surf: Surf.Wood, rotY: 0.08 });
    for (const [x, z, s] of [[-3.4, 0.12, 0.9], [-2.7, 0.12, 0.8], [-3.05, -0.15, 0.75]] as const) basket(g, x, TOP, bz + z, s, Pal.whitewash);
    g.box(-1.6, TOP, bz, 0.5, 0.3, 0.36, vary(Pal.wool, 0.08, rng.next()), { surf: Surf.Cloth, taper: 0.75 });
  });

  return { core: { x: 0, z: 0, w: 2 * xEdge, d: 4.9, h: 0.4 } };
}
