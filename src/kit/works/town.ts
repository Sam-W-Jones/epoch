import type { Color } from 'three';
import type { Rng } from '../../core/rng';
import { Surf, type Geo, type V3 } from '../geo';
import { Pal, blend, tint, vary } from '../palette';
import { awning, banner, basket, beamEnds, discZ, doorway, jar, jarCluster, ladder, parapet, sacks, slab, windowSlit } from '../parts';
import { clothLine, pennants, type WorkCtx, type WorkModel } from './model';

type Core = WorkModel['core'];
/** What a recipe hands back: where its dust rises, and any fire it keeps. */
export type Built = { core: Core; smoke?: readonly V3[]; lamp?: V3 };

/** A stone-lined well with a timber frame, a trough and the day's jars. */
export function well(g: Geo, rng: Rng): Built {
  g.part(() => {
    // A ring of flags to stand on, then the well head.
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      g.box(Math.cos(a) * 1.02, 0, Math.sin(a) * 1.02, 0.62, 0.05, 0.4, vary(Pal.limestone, 0.1, rng.next()), { surf: Surf.Stone, rotY: -a + Math.PI / 2 });
    }
    g.cyl(0, 0, 0, 0.82, 0.78, 0.7, 10, Pal.limestone, { surf: Surf.Stone, grime: 0.7 });
    g.cyl(0, 0.66, 0, 0.58, 0.58, 0.05, 10, Pal.waterDeep, { surf: Surf.Glazed });
  });
  g.part(() => {
    for (const s of [-1, 1]) g.strut([s * 0.78, 0, 0], [s * 0.78, 2.0, 0], 0.12, Pal.timberDark);
    g.strut([-0.95, 1.95, 0], [0.95, 1.95, 0], 0.12, Pal.timber);
    g.strut([0, 1.9, 0], [0, 1.1, 0], 0.03, Pal.wool);
    g.cyl(0, 0.92, 0, 0.13, 0.16, 0.2, 6, Pal.timberLight, { surf: Surf.Wood });
  });
  g.part(() => {
    // A trough hollowed from a log, and whatever people left to fill.
    g.box(0.1, 0, 1.0, 1.3, 0.26, 0.4, Pal.timber, { surf: Surf.Wood, taper: 0.92 });
    g.box(0.1, 0.22, 1.0, 1.1, 0.05, 0.24, Pal.waterShallow, { surf: Surf.Glazed });
    jar(g, -0.95, 0, 0.75, 1.2, rng);
    jar(g, -1.0, 0, -0.5, 0.9, rng, 'amphora');
  });
  return { core: { x: 0, z: 0, w: 2.2, d: 2.2, h: 2.0 } };
}

/** The elders' ring: stone seats under a reed shade, and the staff the speaker holds. */
export function council(g: Geo, rng: Rng): Built {
  g.part(() => {
    g.cyl(0, 0, 0, 1.75, 1.75, 0.06, 14, blend(Pal.path, Pal.limestone, 0.4), { surf: Surf.Stone });
    g.cyl(0, 0.06, 0, 0.42, 0.36, 0.1, 8, Pal.limestone, { surf: Surf.Stone });
  });
  g.part(() => {
    // Seven seats, open to the south so the square can listen.
    for (let i = 0; i < 7; i++) {
      const a = Math.PI * (0.08 + (0.84 * i) / 6) + Math.PI;
      const r = 1.28;
      g.box(Math.cos(a) * r, 0.06, Math.sin(a) * r, 0.52, rng.range(0.3, 0.38), 0.4, vary(Pal.limestone, 0.1, rng.next()), { surf: Surf.Stone, rotY: -a + Math.PI / 2, taper: 0.9, grime: 0.5 });
    }
  });
  g.part(() => {
    for (const [px, pz] of [[-1.5, -1.5], [1.5, -1.5], [-1.5, 0.1], [1.5, 0.1]] as const) g.strut([px, 0, pz], [px, 2.5, pz], 0.1, Pal.timberDark);
    g.box(0, 2.5, -0.7, 3.4, 0.14, 2.0, vary(Pal.reed, 0.06, rng.next()), { surf: Surf.Reed });
    for (const pz of [-1.5, 0.1]) g.strut([-1.7, 2.47, pz], [1.7, 2.47, pz], 0.08, Pal.timber);
  });
  g.part(() => {
    // The speaker's staff, standing in its socket.
    g.strut([0, 0.14, 0], [0, 1.9, 0], 0.06, Pal.timberDark);
    discZ(g, 0, 2.02, 0, 0.16, Pal.gold);
    g.box(0, 1.5, 0, 0.12, 0.1, 0.12, Pal.lapis, { surf: Surf.Glazed });
  });
  return { core: { x: 0, z: -0.3, w: 3.4, d: 3.2, h: 2.6 } };
}

/** An inscribed stone: the city's first law, set up where everyone passes. */
export function stele(g: Geo, rng: Rng): Built {
  g.part(() => {
    g.box(0, 0, 0, 1.5, 0.18, 1.0, Pal.limestone, { surf: Surf.Stone, grime: 0.5 });
    g.box(0, 0.18, 0, 1.1, 0.16, 0.7, tint(Pal.limestone, 0.95), { surf: Surf.Stone });
  });
  g.part(() => {
    g.box(0, 0.34, 0, 0.74, 2.1, 0.3, vary(Pal.limestone, 0.05, rng.next()), { surf: Surf.Plain, taper: [0.88, 0.9], grime: 0.3 });
    discZ(g, 0, 2.36, 0, 0.325, Pal.limestone, 0.27, Surf.Plain);
  });
  g.part(() => {
    // Lines of writing cut into the face, under the sun disc.
    for (let i = 0; i < 9; i++) {
      const y = 0.62 + i * 0.16;
      const w = 0.56 - i * 0.008;
      g.box(rng.range(-0.02, 0.02), y, 0.153 - (y - 0.34) * 0.007, w * rng.range(0.8, 1), 0.05, 0.012, tint(Pal.limestone, 0.62));
    }
    discZ(g, 0, 2.3, 0.15, 0.15, Pal.gold, 0.03);
    g.box(0, 2.06, 0.14, 0.6, 0.07, 0.02, Pal.lapis, { surf: Surf.Glazed });
  });
  g.part(() => {
    // The scribe's stool and a basket of tablets.
    g.box(0.72, 0, 0.56, 0.36, 0.3, 0.3, Pal.timber, { surf: Surf.Wood });
    basket(g, -0.7, 0, 0.6, 0.9, Pal.mudbrickLight);
    g.box(0.3, 0.34, 0.42, 0.24, 0.03, 0.16, Pal.mudbrickLight, { rotY: 0.3 });
  });
  return { core: { x: 0, z: 0, w: 1.6, d: 1.1, h: 2.7 } };
}

/** Festival poles at the corners of the square, with bunting strung across it. */
export function festival(g: Geo, rng: Rng, ctx: WorkCtx): Built {
  const hw = (ctx.plaza?.w ?? 10.5) / 2 - 0.35, hd = (ctx.plaza?.d ?? 13) / 2 - 0.35;
  const H = 5.4;
  const corners: readonly (readonly [number, number])[] = [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]];
  const cloths: readonly Color[] = [Pal.madder, Pal.saffron, Pal.indigo, Pal.madder];
  corners.forEach(([x, z], i) => {
    g.part(() => {
      g.cyl(x, 0, z, 0.2, 0.16, 0.3, 6, Pal.limestone, { surf: Surf.Stone });
      g.strut([x, 0.2, z], [x, H, z], 0.12, Pal.timberDark);
      for (let b = 0; b < 3; b++) g.cyl(x, 1.2 + b * 0.9, z, 0.085, 0.085, 0.22, 6, cloths[(i + b) % cloths.length] as Color, { surf: Surf.Cloth });
      discZ(g, x, H + 0.18, z, 0.2, Pal.gold);
    });
  });
  const top = H - 0.2;
  const line = (a: number, b: number, count: number, sag: number): void => {
    const p = corners[a] as readonly [number, number], q = corners[b] as readonly [number, number];
    g.part(() => pennants(g, [p[0], top, p[1]], [q[0], top, q[1]], count, sag, rng.int(0, 4)));
  };
  line(0, 1, 13, 0.5);
  line(1, 2, 16, 0.6);
  line(2, 3, 13, 0.5);
  line(3, 0, 16, 0.6);
  line(0, 2, 20, 0.7);
  line(1, 3, 20, 0.7);
  return { core: { x: 0, z: 0, w: hw * 2, d: hd * 2, h: H } };
}

/** Clay-lined pits for the grain that will not fit in a store. */
export function pits(g: Geo, rng: Rng): Built {
  const at: readonly (readonly [number, number, number])[] = [[-0.55, -1.15, 0.78], [0.55, 0.05, 0.72], [-0.5, 1.25, 0.7]];
  at.forEach(([x, z, r], i) => {
    g.part(() => {
      g.cyl(x, 0, z, r + 0.14, r + 0.08, 0.3, 10, vary(Pal.mudbrick, 0.06, rng.next()), { surf: Surf.Brick, grime: 0.5 });
      if (i === 1) {
        // Open, half full, with a ladder down into it.
        g.cyl(x, 0.14, z, r - 0.04, r - 0.04, 0.05, 10, Pal.barley);
        ladder(g, [x + 0.1, 0.1, z + 0.2], [x - 0.45, 1.25, z - 0.3], 0.4);
      } else {
        g.lathe(x, 0.3, z, [[r + 0.1, 0], [r * 0.6, 0.2], [0.1, 0.34], [0.06, 0.44]], 10, vary(Pal.reed, 0.08, rng.next()), { surf: Surf.Reed });
      }
    });
  });
  g.part(() => {
    sacks(g, 0.95, 0, 1.35, 4, rng);
    basket(g, 0.9, 0, -1.3, 1.1, Pal.barley);
    basket(g, 0.45, 0, -1.65, 0.8);
  });
  return { core: { x: 0, z: 0, w: 2.6, d: 3.6, h: 1.0 } };
}

/** The tablet house: a schoolroom, and a yard of stools under a reed shade. */
export function school(g: Geo, rng: Rng): Built {
  const bx = -1.7, bz = -0.5, bw = 4.2, bd = 3.0, bh = 2.7;
  const wall = vary(Pal.mudbrick, 0.05, rng.next());
  g.part(() => g.box(bx, 0, bz, bw, bh, bd, wall, { surf: Surf.Brick, taper: 0.97, grime: 0.6 }));
  g.part(() => {
    g.box(bx, bh, bz, bw * 0.97 - 0.3, 0.08, bd * 0.97 - 0.3, Pal.roofMud);
    parapet(g, bx, bh, bz, bw * 0.97, bd * 0.97, 0.32, 0.2, tint(wall, 1.05));
    beamEnds(g, bx - bw / 2 + 0.5, bx + bw / 2 - 0.5, bh - 0.3, bz + bd / 2 - 0.04, '+z', 5);
  });
  g.part(() => {
    doorway(g, bx + 0.9, 0, bz + bd / 2 - 0.03, '+z', 0.9, 1.85, { frame: Pal.timberDark, leaf: Pal.timber });
    // A blue lintel: this is a house of learning.
    g.box(bx + 0.9, 2.08, bz + bd / 2 + 0.03, 1.5, 0.16, 0.08, Pal.lapis, { surf: Surf.Glazed });
    windowSlit(g, bx - 0.9, 1.3, bz + bd / 2 - 0.03, '+z', 0.4, 0.6);
    windowSlit(g, bx + bw / 2 - 0.05, 1.3, bz, '+x', 0.4, 0.6);
  });
  g.part(() => {
    // The yard wall, low enough to see over.
    const x0 = 0.55, x1 = 3.8, z0 = -2.0, z1 = 1.6;
    g.box((x0 + x1) / 2, 0, z0, x1 - x0, 0.75, 0.24, wall, { surf: Surf.Brick, grime: 0.6 });
    g.box(x1, 0, (z0 + z1) / 2, 0.24, 0.75, z1 - z0, wall, { surf: Surf.Brick, grime: 0.6 });
    g.box(x0 + 0.9, 0, z1, 1.8, 0.75, 0.24, wall, { surf: Surf.Brick, grime: 0.6 });
  });
  g.part(() => awning(g, 2.15, 0, -0.85, 2.6, 1.9, 2.2, vary(Pal.reed, 0.06, rng.next()), { drop: 0.25 }));
  g.part(() => {
    // Stools in rows, each with a tablet, and the master's bench.
    for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) {
      const x = 1.35 + c * 0.75, z = -1.2 + r * 0.8;
      g.box(x, 0, z, 0.3, 0.24, 0.3, vary(Pal.timberLight, 0.1, rng.next()), { surf: Surf.Wood });
      g.box(x + 0.02, 0.24, z, 0.2, 0.03, 0.15, Pal.mudbrickLight, { rotY: rng.range(-0.4, 0.4) });
    }
    g.box(2.1, 0, 0.75, 1.3, 0.4, 0.36, Pal.timber, { surf: Surf.Wood });
    // Tablets drying on a plank in the sun.
    slab(g, [0.75, 0.5, 2.05], [2.25, 0.5, 2.05], [2.25, 0.5, 1.85], [0.75, 0.5, 1.85], 0.05, Pal.timberLight, Surf.Wood);
    for (const sx of [0.85, 2.15]) g.box(sx, 0, 1.95, 0.1, 0.45, 0.16, Pal.timber, { surf: Surf.Wood });
    for (let i = 0; i < 6; i++) g.box(0.88 + i * 0.25, 0.5, 1.95, 0.17, 0.03, 0.13, vary(Pal.mudbrickLight, 0.08, rng.next()));
    jar(g, 3.4, 0, 1.2, 1.2, rng);
  });
  return { core: { x: 0, z: -0.3, w: 7.4, d: 3.8, h: 3.0 } };
}

/** The smith: a furnace under a lean-to, bellows, a stone anvil and the day's ingots. */
export function smithy(g: Geo, rng: Rng): Built {
  const wall = vary(Pal.mudbrickDark, 0.05, rng.next());
  g.part(() => {
    // Three walls; the south stands open to the lane.
    g.box(0, 0, -1.7, 3.2, 2.4, 0.3, wall, { surf: Surf.Brick, grime: 0.7 });
    for (const s of [-1, 1]) g.box(s * 1.45, 0, -0.55, 0.3, 2.1, 2.0, wall, { surf: Surf.Brick, grime: 0.7, taper: [1, 0.96] });
  });
  g.part(() => {
    for (const s of [-1, 1]) g.strut([s * 1.45, 0, 0.9], [s * 1.45, 1.95, 0.9], 0.12, Pal.timberDark);
    slab(g, [-1.75, 1.95, 1.15], [1.75, 1.95, 1.15], [1.75, 2.5, -1.9], [-1.75, 2.5, -1.9], 0.16, vary(Pal.reedDark, 0.06, rng.next()), Surf.Reed);
  });
  g.part(() => {
    // The furnace: a clay shaft, its mouth alight, and a flue through the roof.
    g.lathe(-0.6, 0, -1.0, [[0.52, 0], [0.56, 0.4], [0.44, 1.0], [0.3, 1.3]], 8, Pal.firedBrick, { smooth: true });
    g.cyl(-0.6, 1.3, -1.0, 0.24, 0.2, 1.75, 7, tint(Pal.firedBrick, 0.85), { smooth: true });
    g.box(-0.6, 0.18, -0.5, 0.32, 0.3, 0.1, Pal.fire, { surf: Surf.Fire });
  });
  g.part(() => {
    // A pair of skin bellows, their nozzles in the fire.
    for (const s of [-1, 1]) {
      g.box(-0.6 + s * 0.28, 0.05, 0.08, 0.34, 0.3, 0.5, vary(Pal.timber, 0.1, rng.next()), { surf: Surf.Cloth, taper: 0.7 });
      g.strut([-0.6 + s * 0.28, 0.18, -0.15], [-0.6 + s * 0.1, 0.22, -0.48], 0.06, Pal.mudbrickDark);
    }
    // The anvil stone and a hammer.
    g.box(0.55, 0, 0.1, 0.5, 0.42, 0.44, tint(Pal.limestone, 0.72), { surf: Surf.Stone, taper: 0.85, grime: 0.5 });
    g.strut([0.4, 0.46, 0.05], [0.75, 0.5, 0.2], 0.05, Pal.timberLight);
    g.box(0.76, 0.44, 0.2, 0.12, 0.12, 0.2, Pal.bitumen);
  });
  g.part(() => {
    // Ingots, crucibles and the quenching jar.
    for (let i = 0; i < 6; i++) g.box(0.85 + (i % 2) * 0.2, 0.02 + Math.floor(i / 2) * 0.09, -1.15, 0.17, 0.08, 0.34, vary(Pal.bronze, 0.08, rng.next()), { surf: Surf.Glazed, taper: 0.8, rotY: (Math.floor(i / 2) % 2) * 1.57 });
    jar(g, 0.9, 0, -0.35, 1.3, rng);
    jar(g, -0.05, 0, -1.25, 0.6, rng, 'bowl');
    jar(g, 0.2, 0, -1.05, 0.5, rng, 'bowl');
    // A spearhead and an axe blade hung to show.
    g.box(1.25, 1.2, 0.95, 0.06, 0.36, 0.1, Pal.bronze, { surf: Surf.Glazed, taper: [1, 0.2] });
    g.box(1.25, 0.8, 0.95, 0.06, 0.2, 0.24, Pal.bronze, { surf: Surf.Glazed });
  });
  return { core: { x: 0, z: -0.3, w: 3.4, d: 3.2, h: 2.6 }, smoke: [[-0.6, 3.1, -1.0]], lamp: [-0.6, 0.6, -0.2] };
}

/** Dye vats on a brick bench, and the cloth hung out in three colours. */
export function dyeworks(g: Geo, rng: Rng): Built {
  const dyes: readonly Color[] = [Pal.madder, Pal.indigo, Pal.saffron, tint(Pal.madder, 0.7), Pal.lapisLight];
  g.part(() => g.box(-1.9, 0, -1.2, 5.0, 0.32, 1.5, vary(Pal.mudbrick, 0.05, rng.next()), { surf: Surf.Brick, grime: 0.6 }));
  g.part(() => {
    for (let i = 0; i < 5; i++) {
      const x = -3.9 + i * 1.0;
      g.cyl(x, 0.32, -1.2, 0.36, 0.44, 0.5, 9, vary(Pal.firedBrick, 0.08, rng.next()), { smooth: true });
      g.cyl(x, 0.78, -1.2, 0.38, 0.38, 0.03, 9, dyes[i] as Color, { surf: Surf.Glazed });
      // Each vat has stained the bench below it.
      g.box(x + rng.range(-0.1, 0.1), 0.02, -0.4, 0.3, 0.3, 0.06, tint(dyes[i] as Color, 0.8));
    }
    g.strut([-2.3, 0.82, -1.2], [-1.8, 1.9, -0.9], 0.05, Pal.timberLight);
  });
  g.part(() => clothLine(g, [-4.0, 1.0], [0.4, 1.0], 0, 2.1, [Pal.madder, tint(Pal.madder, 0.8), Pal.saffron], rng));
  g.part(() => clothLine(g, [1.2, -1.6], [4.1, -1.6], 0, 2.0, [Pal.indigo, Pal.lapisLight, Pal.wool], rng));
  g.part(() => clothLine(g, [1.2, 0.2], [4.1, 0.6], 0, 2.0, [Pal.saffron, Pal.madder, Pal.indigo], rng));
  g.part(() => {
    // Raw wool in, and bundles of madder root and indigo leaf.
    sacks(g, 0.6, 0, -1.3, 4, rng);
    basket(g, 1.0, 0, 1.6, 1.2, Pal.madder);
    basket(g, 1.7, 0, 1.75, 1.0, Pal.indigo);
    jarCluster(g, -4.0, 0, 0.1, 3, rng);
  });
  return { core: { x: 0, z: -0.2, w: 8.6, d: 3.6, h: 2.2 } };
}

/** The potter: a wheel under a shade, shelves of pots drying, and a kiln. */
export function potter(g: Geo, rng: Rng): Built {
  g.part(() => {
    // The kiln: a brick beehive with its stoke hole to the south.
    g.lathe(-3.0, 0, -0.4, [[1.15, 0], [1.2, 0.5], [1.0, 1.15], [0.62, 1.65], [0.3, 1.85], [0.26, 2.05]], 10, vary(Pal.firedBrick, 0.05, rng.next()), { smooth: true, surf: Surf.Brick });
    g.box(-3.0, 0.05, 0.72, 0.5, 0.42, 0.16, Pal.fire, { surf: Surf.Fire });
    g.box(-3.0, 0.47, 0.74, 0.74, 0.14, 0.2, Pal.mudbrickDark, { surf: Surf.Brick });
  });
  g.part(() => {
    // Fuel for it.
    for (let i = 0; i < 7; i++) g.strut([-4.1 + (i % 4) * 0.16, 0.08 + Math.floor(i / 4) * 0.14, 1.0], [-4.0 + (i % 4) * 0.16, 0.08 + Math.floor(i / 4) * 0.14, 1.95], 0.13, vary(Pal.timber, 0.15, rng.next()));
  });
  g.part(() => awning(g, 0.3, 0, -0.7, 2.6, 2.2, 2.3, vary(Pal.reed, 0.06, rng.next()), { drop: 0.3 }));
  g.part(() => {
    // The wheel: a stone flywheel, a turning head, and a pot half thrown.
    g.cyl(0.1, 0, -0.7, 0.5, 0.5, 0.14, 12, tint(Pal.limestone, 0.8), { surf: Surf.Stone });
    g.cyl(0.1, 0.14, -0.7, 0.07, 0.07, 0.5, 6, Pal.timberDark);
    g.cyl(0.1, 0.64, -0.7, 0.34, 0.34, 0.06, 12, Pal.timberLight, { surf: Surf.Wood });
    g.lathe(0.1, 0.7, -0.7, [[0.12, 0], [0.2, 0.12], [0.17, 0.3], [0.2, 0.36]], 8, tint(Pal.mudbrickDark, 0.85), { smooth: true });
    g.box(0.75, 0, -0.75, 0.34, 0.3, 0.34, Pal.timber, { surf: Surf.Wood });
    // Wet clay under a cloth, and the slip jar.
    g.box(-0.6, 0, -1.3, 0.7, 0.34, 0.5, tint(Pal.wetSoil, 1.1), { taper: 0.75 });
    jar(g, 1.1, 0, -1.4, 1.2, rng);
  });
  for (let row = 0; row < 2; row++) {
    g.part(() => {
      // Planks on bricks, with the week's work drying on them.
      const z = 0.9 + row * 0.75, y = 0.28;
      g.box(2.6, y, z, 3.4, 0.06, 0.42, Pal.timberLight, { surf: Surf.Wood });
      for (const sx of [1.1, 2.6, 4.1]) g.box(sx, 0, z, 0.3, y, 0.3, Pal.mudbrick, { surf: Surf.Brick });
      for (let i = 0; i < 7; i++) jar(g, 1.1 + i * 0.5, y + 0.06, z + rng.range(-0.05, 0.05), rng.range(0.55, 0.85), rng, i % 3 === 0 ? 'bowl' : i % 3 === 1 ? 'jar' : 'amphora');
    });
  }
  g.part(() => {
    // Finished ware waiting for a buyer.
    jarCluster(g, 3.3, 0, -1.1, 5, rng);
    jarCluster(g, 2.2, 0, -1.6, 3, rng);
  });
  return { core: { x: 0, z: 0, w: 8.6, d: 3.8, h: 2.4 }, smoke: [[-3.0, 2.1, -0.4]], lamp: [-3.0, 0.5, 1.1] };
}

/** A standard, for works that want one. */
export function standard(g: Geo, x: number, z: number, cloth: Color): void {
  banner(g, x, 0, z, 3.6, cloth);
}
