import { Rng } from '../../core/rng';
import { Geo, Surf } from '../geo';
import { Pal, tint, vary } from '../palette';
import { awning, basket, beamEnds, jar, jarCluster, parapet, reedBoat, windowSlit } from '../parts';
import { freshness, stageOf, type BuildingModel, type Fresh } from '../model';

/**
 * The fishery, levels 1–4. Its front (+z) faces the river: the hut stands on
 * the bank and the jetty runs out over the water.
 *
 *   1  reed hut, short jetty, one boat           (stage A)
 *   2  + longer jetty, second boat, nets         (stage A, adorned)
 *   3  mudbrick boathouse and a plank quay       (stage B)
 *   4  + smokehouse, salting jars, sailing boat  (stage B, adorned)
 *
 * @param water height of the river surface relative to the plot's ground.
 */
export function buildFishery(level: number, seed: number, prevLevel = 0, water = -0.42): BuildingModel {
  const g = new Geo();
  const rng = new Rng(seed);
  const fresh = freshness(level, prevLevel);
  const stage = stageOf(level);
  const first = stage * 2 + 1;
  const deck = 0.16;
  const jx = 1.7;

  // The jetty, laid a stride at a time out from the bank.
  const reach = level === 1 ? 8.4 : 11.6;
  const from = stage === 0 ? 2.4 : 4.4;
  for (let z = from; z < reach; z += 1.02) {
    const far = z > 8.3;
    const since = stage === 0 ? (far ? 2 : 1) : first;
    g.part(() => {
      for (let k = 0; k < 3 && z + k * 0.34 < reach; k++) {
        g.box(jx + rng.range(-0.04, 0.04), deck, z + k * 0.34 + 0.16, 1.6 + rng.range(-0.08, 0.08), 0.07, 0.3, vary(Pal.timberLight, 0.16, rng.next()), { surf: Surf.Wood });
      }
      for (const s of [-1, 1]) {
        g.strut([jx + s * 0.72, -2.3, z + 0.3], [jx + s * 0.72, deck + (z % 2.04 < 1.02 ? 0.5 : 0.05), z + 0.3], 0.15, Pal.timberDark);
        g.strut([jx + s * 0.72, deck - 0.07, z - 0.05], [jx + s * 0.72, deck - 0.07, Math.min(reach, z + 1.02) + 0.05], 0.1, Pal.timber);
      }
    }, fresh(since));
  }
  if (level !== 1) {
    // A cross-head at the end, to land the catch on.
    g.part(() => {
      for (let k = 0; k < 4; k++) g.box(jx, deck, reach + 0.18 + k * 0.34, 3.6, 0.07, 0.3, vary(Pal.timberLight, 0.16, rng.next()), { surf: Surf.Wood });
      for (const s of [-1, 1]) for (const e of [0.2, 1.2]) g.strut([jx + s * 1.7, -2.3, reach + e], [jx + s * 1.7, deck + 0.45, reach + e], 0.15, Pal.timberDark);
    }, fresh(stage === 0 ? 2 : first));
  }

  g.part(() => reedBoat(g, jx + 1.75, water, 6.7, 0.12, rng), fresh(first));
  g.part(() => {
    basket(g, jx - 0.4, deck + 0.07, 3.3 + (stage ? 2 : 0), 1.1, Pal.wool);
    basket(g, jx + 0.35, deck + 0.07, 3.9 + (stage ? 2 : 0), 0.9);
  }, fresh(first));
  if (level >= 2) g.part(() => reedBoat(g, jx - 1.9, water, 9.6, -0.2, rng), fresh(stage === 0 ? 2 : first));

  const core = stage === 0 ? camp(g, rng, level, fresh) : quay(g, rng, level, fresh, deck, water, reach, jx);
  const model: BuildingModel = { geometry: g.build(), core, partCount: g.partCount };
  if (level >= 4) {
    model.smoke = [[-3.2, 3.5, 0.9]];
    model.lamp = [-3.2, 0.6, 1.9];
  }
  return model;
}

/** A pole rack hung with splayed fish. */
function fishRack(g: Geo, x: number, z: number, width: number, rng: Rng, rotY = 0): void {
  g.at(x, 0, z, rotY, () => {
    const h = 1.55;
    for (const s of [-1, 1]) g.strut([s * width / 2, 0, 0], [s * width / 2, h, 0], 0.07, Pal.timber);
    g.strut([-width / 2 - 0.1, h - 0.05, 0], [width / 2 + 0.1, h - 0.05, 0], 0.06, Pal.timberLight);
    g.strut([-width / 2 - 0.1, h - 0.6, 0], [width / 2 + 0.1, h - 0.6, 0], 0.05, Pal.timberLight);
    const n = Math.floor(width / 0.26);
    for (const row of [0.08, 0.63]) {
      for (let i = 0; i < n; i++) {
        const fx = -width / 2 + 0.2 + i * 0.26 + rng.range(-0.03, 0.03);
        g.box(fx, h - row - 0.42, 0.02, 0.15, 0.36, 0.05, vary(Pal.limestone, 0.16, rng.next()), { taper: [0.35, 1] });
      }
    }
  });
}

/** A net hung between two poles to dry. */
function netRack(g: Geo, x: number, z: number, width: number, rotY: number): void {
  g.at(x, 0, z, rotY, () => {
    for (const s of [-1, 1]) g.strut([s * width / 2, 0, 0], [s * width / 2, 2.3, 0], 0.08, Pal.timber);
    const col = tint(Pal.reedDark, 0.9);
    const segs = 6;
    for (let i = 0; i < segs; i++) {
      const u0 = i / segs, u1 = (i + 1) / segs;
      const sag = (u: number): number => 2.2 - 0.55 * Math.sin(u * Math.PI);
      const x0 = -width / 2 + width * u0, x1 = -width / 2 + width * u1;
      g.quad([x0, sag(u0) - 1.35, 0.25], [x1, sag(u1) - 1.35, 0.25], [x1, sag(u1), 0], [x0, sag(u0), 0], i % 2 ? col : tint(col, 1.12), Surf.Reed, true);
    }
    for (let i = 1; i < segs; i++) g.box(-width / 2 + (width * i) / segs, 2.18 - 0.55 * Math.sin((i / segs) * Math.PI), 0, 0.1, 0.1, 0.1, Pal.timberLight);
  });
}

// ---------------------------------------------------------------- stage A

function camp(g: Geo, rng: Rng, level: number, fresh: Fresh): BuildingModel['core'] {
  const W = 2.7, L = 3.3, H = 2.15;
  const cx = -2.1, cz = -0.9;
  const reedCol = vary(Pal.reed, 0.1, rng.next());
  const arch = (scale: number): [number, number][] => {
    const pts: [number, number][] = [];
    for (let i = 0; i <= 9; i++) {
      const a = (Math.PI * i) / 9;
      pts.push([Math.cos(a) * (W / 2) * scale, Math.pow(Math.sin(a), 0.8) * H * scale]);
    }
    return pts;
  };
  g.at(cx, 0, cz, 0, () => {
    g.part(() => g.extrude(arch(1), -L / 2, L / 2, reedCol, { surf: Surf.Reed, grime: 0.7 }), fresh(1));
    for (const zr of [-L / 2, 0, L / 2]) g.part(() => g.extrude(arch(1.06), zr - 0.09, zr + 0.09, Pal.reedDark, { surf: Surf.Reed, grime: 0.5 }), fresh(1));
    g.part(() => {
      g.box(0, 0, L / 2 + 0.1, 0.74, 1.35, 0.08, Pal.glow, { surf: Surf.Glow });
      g.box(0, 1.35, L / 2 + 0.11, 1.0, 0.13, 0.12, Pal.reedDark, { surf: Surf.Reed });
    }, fresh(1));
  });
  g.part(() => fishRack(g, -0.1, 0.4, 1.7, rng, 0.15), fresh(1));
  g.part(() => {
    jarCluster(g, cx + W / 2 + 0.5, 0, cz - 0.6, 2, rng);
    // A paddle and a fish spear against the hut.
    g.strut([cx - W / 2 - 0.25, 0, cz + 1.0], [cx - W / 2 + 0.05, 1.9, cz + 0.8], 0.05, Pal.timberLight);
    g.strut([cx - W / 2 - 0.4, 0, cz + 0.5], [cx - W / 2 + 0.0, 1.7, cz + 0.4], 0.06, Pal.timber);
  }, fresh(1));

  if (level >= 2) {
    g.part(() => netRack(g, 3.2, -1.3, 2.6, -0.5), fresh(2));
    g.part(() => fishRack(g, -2.2, 2.3, 1.5, rng, -0.1), fresh(2));
    g.part(() => {
      basket(g, 0.2, 0, 2.0, 1.2, Pal.limestone);
      basket(g, 0.9, 0, 2.3, 1.0, Pal.limestone);
      basket(g, 0.5, 0, 2.8, 0.9);
    }, fresh(2));
  }
  return { x: cx, z: cz, w: W + 0.6, d: L + 0.6, h: H + 0.2 };
}

// ---------------------------------------------------------------- stage B

function quay(g: Geo, rng: Rng, level: number, fresh: Fresh, deck: number, water: number, reach: number, jx: number): BuildingModel['core'] {
  const W = 4.6, D = 3.3, H = 2.85;
  const cx = 0.6, cz = -1.5;
  const wall = vary(Pal.mudbrick, 0.08, rng.next());
  const top = H - 0.32, taper = 0.955;
  const frontZ = cz + (D / 2) * taper;

  // Boathouse: a wide dark mouth on the river side for hauling boats in.
  g.part(() => g.box(cx, -0.3, cz, W + 0.3, 0.42, D + 0.3, Pal.mudbrickDark, { surf: Surf.Brick }), fresh(3));
  g.part(() => g.box(cx, 0, cz, W, top, D, wall, { taper, surf: Surf.Brick, grime: 1 }), fresh(3));
  g.part(() => {
    g.box(cx, top, cz, W * taper - 0.5, 0.05, D * taper - 0.5, Pal.roofMud);
    parapet(g, cx, top, cz, W * taper, D * taper, 0.32, 0.25, tint(wall, 1.06));
  }, fresh(3));
  g.part(() => {
    g.box(cx + 0.6, 0.05, frontZ + 0.03, 2.1, 1.75, 0.1, Pal.doorDark);
    g.box(cx + 0.6, 1.8, frontZ + 0.06, 2.6, 0.2, 0.22, Pal.timberDark, { surf: Surf.Wood });
    for (const s of [-1, 1]) g.box(cx + 0.6 + s * 1.12, 0, frontZ + 0.06, 0.16, 1.8, 0.2, Pal.timberDark, { surf: Surf.Wood });
    windowSlit(g, cx - 1.6, 1.5, frontZ + 0.02, '+z', 0.3, 0.45);
    windowSlit(g, cx + (W / 2) * taper + 0.02, 1.5, cz, '+x', 0.3, 0.45);
  }, fresh(3));
  g.part(() => beamEnds(g, cx - W / 2 + 0.6, cx + W / 2 - 0.6, top - 0.25, frontZ, '+z', 5), fresh(3));
  // A boat hull drawn up on the hard, keel to the sky.
  g.part(() => {
    g.at(cx - 3.1, 0.0, cz + 0.4, 0.2, () => {
      g.box(0, 0, 0, 0.9, 0.5, 2.9, vary(Pal.reed, 0.1, rng.next()), { surf: Surf.Reed, taper: [0.45, 0.8], grime: 0.6 });
      for (const zz of [-0.9, 0, 0.9]) g.box(0, 0.0, zz, 1.0, 0.1, 0.12, Pal.timberDark, { surf: Surf.Wood });
    });
  }, fresh(3));

  // The quay: a plank wharf along the bank.
  for (let i = 0; i < 4; i++) {
    g.part(() => {
      const x0 = -4.2 + i * 2.1;
      for (let k = 0; k < 6; k++) g.box(x0 + 0.18 + k * 0.345, deck, 3.4, 0.31, 0.07, 2.2, vary(Pal.timberLight, 0.16, rng.next()), { surf: Surf.Wood });
      g.strut([x0, -2.0, 4.35], [x0, deck + 0.45, 4.35], 0.16, Pal.timberDark);
      g.strut([x0, deck - 0.08, 2.35], [x0, deck - 0.08, 4.45], 0.1, Pal.timber);
    }, fresh(3));
  }
  g.part(() => {
    g.strut([-4.2, deck - 0.08, 4.4], [4.2, deck - 0.08, 4.4], 0.11, Pal.timber);
    g.strut([4.2, -2.0, 4.35], [4.2, deck + 0.45, 4.35], 0.16, Pal.timberDark);
  }, fresh(3));
  g.part(() => fishRack(g, -1.9, 3.0, 1.9, rng, 0), fresh(3));
  g.part(() => netRack(g, 3.9, -0.6, 2.5, -1.2), fresh(3));
  g.part(() => {
    basket(g, 3.3, deck + 0.07, 3.0, 1.2, Pal.limestone);
    basket(g, 3.8, deck + 0.07, 3.7, 1.0, Pal.limestone);
    jarCluster(g, -3.6, deck + 0.07, 3.8, 3, rng);
  }, fresh(3));

  if (level >= 4) {
    const more = rng.fork(4);
    // Smokehouse: a tall narrow oven with a fire at its foot.
    const sx = -3.2, sz = 0.9;
    g.part(() => {
      g.box(sx, 0, sz, 1.7, 3.0, 1.7, tint(wall, 0.9), { taper: 0.82, surf: Surf.Brick, grime: 1 });
      g.box(sx, 3.0, sz, 0.9, 0.35, 0.9, Pal.bitumen, { taper: 0.8 });
      g.box(sx, 0.08, sz + 0.86, 0.5, 0.5, 0.1, Pal.fire, { surf: Surf.Fire });
      g.box(sx, 0.62, sz + 0.86, 0.8, 0.14, 0.18, Pal.mudbrickDark, { surf: Surf.Brick });
    }, fresh(4));
    // Salting jars in a row along the wharf.
    g.part(() => {
      for (let i = 0; i < 5; i++) jar(g, -0.3 + i * 0.62, deck + 0.07, 2.75, more.range(1.15, 1.4), more, 'amphora');
    }, fresh(4));
    g.part(() => {
      awning(g, 2.9, deck + 0.07, 3.3, 2.0, 1.5, 1.95, Pal.indigo, { stripes: Pal.wool, drop: 0.35 });
      g.box(2.9, deck + 0.07, 3.3, 1.6, 0.6, 0.7, Pal.timberLight, { surf: Surf.Wood });
      for (let i = 0; i < 5; i++) g.box(2.3 + i * 0.3, deck + 0.67, 3.3, 0.14, 0.05, 0.4, vary(Pal.limestone, 0.16, more.next()), { taper: [1, 0.35] });
    }, fresh(4));
    // A sailing boat at the jetty head.
    g.part(() => sailBoat(g, jx + 2.3, water, reach - 1.2, 0.1, more), fresh(4));
  }
  return { x: cx, z: cz, w: W + 0.7, d: D + 0.7, h: H + 0.3 };
}

/** A plank-built river boat with a square sail. */
function sailBoat(g: Geo, x: number, water: number, z: number, rotY: number, rng: Rng): void {
  const hull = vary(Pal.timber, 0.1, rng.next());
  g.at(x, water - 0.2, z, rotY, () => {
    g.box(0, 0, 0, 1.5, 0.62, 4.2, hull, { surf: Surf.Wood, taper: [1.2, 1.0], grime: 0.7 });
    for (const s of [-1, 1]) {
      g.box(0, 0.12, s * 2.5, 1.2, 0.56, 1.1, hull, { surf: Surf.Wood, taper: [0.8, 0.85] });
      g.box(0, 0.5, s * 3.1, 0.7, 0.62, 0.5, tint(hull, 0.92), { surf: Surf.Wood, taper: 0.55 });
    }
    g.box(0, 0.62, 0, 1.3, 0.06, 3.6, Pal.timberLight, { surf: Surf.Wood });
    g.strut([0, 0.6, -0.3], [0, 4.6, -0.3], 0.12, Pal.timberDark);
    g.strut([-1.5, 4.2, -0.3], [1.5, 4.2, -0.3], 0.08, Pal.timber);
    g.strut([-1.4, 1.7, -0.3], [1.4, 1.7, -0.3], 0.06, Pal.timber);
    const sail = Pal.wool;
    for (let i = 0; i < 4; i++) {
      const x0 = -1.4 + i * 0.7, x1 = x0 + 0.7;
      g.quad([x0, 1.72, -0.22], [x1, 1.72, -0.22], [x1, 4.18, -0.3], [x0, 4.18, -0.3], i === 1 || i === 2 ? sail : Pal.madder, Surf.Cloth, true);
    }
    g.strut([0, 4.6, -0.3], [0, 0.9, 2.9], 0.03, Pal.wool);
    g.strut([0, 4.6, -0.3], [0, 0.9, -2.9], 0.03, Pal.wool);
    g.strut([0.5, 0.65, 2.2], [0.9, 1.1, 3.4], 0.07, Pal.timberLight);
  });
}
