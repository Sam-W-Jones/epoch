import { Rng } from '../../core/rng';
import { Geo, Surf } from '../geo';
import { Pal, blend, tint, vary } from '../palette';
import { awning, balance, banner, basket, beamEnds, doorway, jar, jarCluster, parapet, sacks, stall, windowSlit } from '../parts';
import { freshness, stageOf, type BuildingModel, type Fresh } from '../model';

/**
 * The market, levels 1–4.
 *
 *   1  two shaded stalls and their wares        (stage A)
 *   2  + two more stalls round a banner pole    (stage A, adorned)
 *   3  a pillared mudbrick hall                 (stage B)
 *   4  + paved square, weigh-house, roof shades (stage B, adorned)
 */
export function buildMarket(level: number, seed: number, prevLevel = 0): BuildingModel {
  const g = new Geo();
  const rng = new Rng(seed);
  const fresh = freshness(level, prevLevel);
  const core = stageOf(level) === 0 ? stalls(g, rng, level, fresh) : hall(g, rng, level, fresh);
  return { geometry: g.build(), core, partCount: g.partCount, lamp: [0, 2.2, 1.4] };
}

/** Pots set out for sale on a mat. */
function potMat(g: Geo, x: number, z: number, rng: Rng): void {
  g.box(x, 0, z, 2.2, 0.035, 1.4, tint(Pal.reed, 1.05), { surf: Surf.Reed });
  for (let i = 0; i < 6; i++) jar(g, x - 0.8 + (i % 3) * 0.8 + rng.range(-0.1, 0.1), 0.035, z - 0.3 + Math.floor(i / 3) * 0.6, rng.range(0.7, 1.1), rng, rng.pick(['jar', 'bowl', 'amphora'] as const));
}

// ---------------------------------------------------------------- stage A

function stalls(g: Geo, rng: Rng, level: number, fresh: Fresh): BuildingModel['core'] {
  g.part(() => stall(g, -2.7, 0, 1.6, 0, Pal.madder, rng), fresh(1));
  g.part(() => stall(g, 2.3, 0, 0.9, 0, Pal.indigo, rng), fresh(1));
  g.part(() => potMat(g, 0.1, 3.5, rng), fresh(1));
  g.part(() => {
    basket(g, -0.4, 0, 1.3, 1.3, Pal.barley);
    basket(g, 0.2, 0, 1.7, 1.1, Pal.redOchre);
    basket(g, -0.1, 0, 0.7, 1.0, Pal.olive);
  }, fresh(1));

  if (level >= 2) {
    const more = rng.fork(3);
    g.part(() => stall(g, -1.0, 0, -2.6, 0, Pal.saffron, more), fresh(2));
    g.part(() => stall(g, 3.3, 0, -2.9, 0, Pal.olive, more), fresh(2));
    g.part(() => banner(g, 0.3, 0, -0.5, 4.8, Pal.saffron), fresh(2));
    g.part(() => balance(g, -3.7, 0, -0.9, 0.3), fresh(2));
    g.part(() => sacks(g, -3.8, 0, -2.6, 5, more), fresh(2));
    g.part(() => jarCluster(g, 4.1, 0, 2.9, 4, more), fresh(2));
    return { x: 0.2, z: -0.7, w: 8.2, d: 6.6, h: 2.3 };
  }
  return { x: -0.2, z: 1.3, w: 7.6, d: 2.8, h: 2.3 };
}

// ---------------------------------------------------------------- stage B

function hall(g: Geo, rng: Rng, level: number, fresh: Fresh): BuildingModel['core'] {
  const W = 8.0, backD = 2.6, H = 2.7;
  const wall = vary(Pal.mudbrick, 0.07, rng.next());
  const bz = -3.1;
  const backFront = bz + (backD / 2) * 0.97;
  const porchZ = 0.45, roofD = porchZ + 0.45 - (bz - backD / 2), roofZ = (bz - backD / 2 + porchZ + 0.45) / 2;

  g.part(() => g.box(0, -0.3, roofZ, W + 0.4, 0.4, roofD + 0.4, Pal.mudbrickDark, { surf: Surf.Brick }), fresh(3));
  // Storerooms along the back.
  g.part(() => g.box(0, 0.1, bz, W, H - 0.1, backD, wall, { taper: [0.99, 0.97], surf: Surf.Brick, grime: 1 }), fresh(3));
  g.part(() => {
    for (const x of [-2.4, 2.4]) doorway(g, x, 0.12, backFront + 0.03, '+z', 0.9, 1.8, { frame: Pal.timberDark });
    windowSlit(g, 0, 1.5, backFront + 0.02, '+z', 0.3, 0.45);
    windowSlit(g, (W / 2) * 0.99 + 0.02, 1.5, bz, '+x', 0.3, 0.45);
  }, fresh(3));
  // The portico: brick piers with whitewashed heads.
  for (const x of [-3.6, -1.8, 0, 1.8, 3.6]) {
    g.part(() => {
      g.box(x, 0.1, porchZ, 0.54, H - 0.24, 0.54, tint(wall, 1.03), { surf: Surf.Brick, grime: 0.9, taper: 0.94 });
      g.box(x, H - 0.14, porchZ, 0.68, 0.14, 0.68, Pal.plaster, { surf: Surf.Plaster });
    }, fresh(3));
  }
  g.part(() => g.box(0, H, roofZ, W + 0.14, 0.28, roofD, tint(wall, 0.98), { surf: Surf.Brick }), fresh(3));
  g.part(() => {
    g.box(0, H + 0.28, roofZ, W - 0.5, 0.05, roofD - 0.6, Pal.roofMud);
    parapet(g, 0, H + 0.28, roofZ, W + 0.1, roofD - 0.04, 0.3, 0.26, tint(wall, 1.06));
    g.box(0, H + 0.03, porchZ + 0.47, W + 0.16, 0.2, 0.06, Pal.redOchre, { surf: Surf.Plaster });
  }, fresh(3));
  g.part(() => beamEnds(g, -W / 2 + 0.5, W / 2 - 0.5, H + 0.14, porchZ + 0.46, '+z', 9), fresh(3));
  // Trading under the portico.
  g.part(() => {
    for (const x of [-0.9, 0.9]) {
      g.box(x, 0.72, -1.0, 1.4, 0.07, 0.75, Pal.timberLight, { surf: Surf.Wood });
      for (const s of [-1, 1]) g.box(x + s * 0.6, 0.1, -1.0, 0.1, 0.62, 0.65, Pal.timber, { surf: Surf.Wood });
      for (let i = 0; i < 3; i++) g.box(x - 0.42 + i * 0.42, 0.79, -1.0, 0.3, 0.12, 0.3, rng.pick([Pal.madder, Pal.indigo, Pal.saffron, Pal.wool]), { surf: Surf.Cloth });
    }
    jarCluster(g, -3.0, 0.1, -1.1, 4, rng);
    jarCluster(g, 2.9, 0.1, -1.1, 3, rng);
  }, fresh(3));
  g.part(() => stall(g, -2.7, 0.06, 2.9, 0, Pal.madder, rng), fresh(3));
  g.part(() => stall(g, 0.5, 0.06, 3.1, 0, Pal.indigo, rng), fresh(3));

  if (level >= 4) {
    const more = rng.fork(4);
    g.part(() => g.box(0, -0.04, 2.95, 9.4, 0.1, 3.9, blend(Pal.limestone, Pal.firedBrick, 0.35), { surf: Surf.Stone }), fresh(4));
    // The weigh-house, where disputes about measure end.
    const kx = 3.6, kz = 2.5;
    g.part(() => {
      g.box(kx, 0.06, kz, 1.9, 2.4, 1.9, Pal.plaster, { taper: 0.95, surf: Surf.Plaster, grime: 0.5 });
      g.box(kx, 2.46, kz, 2.0, 0.16, 2.0, Pal.lapis, { surf: Surf.Plaster });
      doorway(g, kx, 0.08, kz + 0.94, '+z', 0.8, 1.7, { frame: Pal.timberDark });
    }, fresh(4));
    g.part(() => balance(g, 2.35, 0.06, 4.1, 0.2), fresh(4));
    g.part(() => awning(g, -2.2, H + 0.33, roofZ - 0.2, 2.6, 2.2, 1.7, Pal.madder, { stripes: Pal.wool }), fresh(4));
    g.part(() => awning(g, 2.2, H + 0.33, roofZ - 0.2, 2.6, 2.2, 1.7, Pal.saffron, { stripes: Pal.wool }), fresh(4));
    g.part(() => banner(g, -4.3, 0.06, 4.3, 5.2, Pal.lapis), fresh(4));
    g.part(() => {
      for (let i = 0; i < 5; i++) jar(g, -4.2 + i * 0.6, 0.1, 0.95, more.range(1.15, 1.4), more, 'amphora');
    }, fresh(4));
    g.part(() => sacks(g, 1.2, 0.06, 4.3, 5, more), fresh(4));
  }
  return { x: 0, z: roofZ, w: W + 0.7, d: roofD + 0.6, h: H + 0.8 };
}
