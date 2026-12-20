import { Rng } from '../../core/rng';
import { Geo, Surf } from '../geo';
import { Pal, tint, vary } from '../palette';
import { awning, beamEnds, cart, hearth, logPile, logX, parapet, plankStack, poplar, slab, stump, wattleFence, windowSlit } from '../parts';
import { freshness, stageOf, type BuildingModel, type Fresh } from '../model';

/**
 * The woodcutter, levels 1–4.
 *
 *   1  lean-to, chopping block, first log pile   (stage A)
 *   2  + saw-horse, more piles, a hand cart      (stage A, adorned)
 *   3  mudbrick workshop, planks seasoning       (stage B)
 *   4  + covered bench, a second stack, a wagon  (stage B, adorned)
 */
export function buildWoodcutter(level: number, seed: number, prevLevel = 0): BuildingModel {
  const g = new Geo();
  const rng = new Rng(seed);
  const fresh = freshness(level, prevLevel);
  const stage = stageOf(level);
  const core = stage === 0 ? camp(g, rng, level, fresh) : yard(g, rng, level, fresh);
  const model: BuildingModel = { geometry: g.build(), core, partCount: g.partCount };
  if (stage === 0) {
    model.smoke = [[0.3, 0.5, 2.6]];
    model.lamp = [0.3, 0.9, 2.6];
  }
  return model;
}

/** A stump with an axe sunk in it. */
function choppingBlock(g: Geo, x: number, z: number, rng: Rng): void {
  g.cyl(x, -0.05, z, 0.36, 0.33, 0.55, 8, vary(Pal.timber, 0.12, rng.next()), { surf: Surf.Wood, grime: 0.6 });
  g.strut([x + 0.05, 0.5, z], [x + 0.5, 1.15, z + 0.2], 0.05, Pal.timberLight);
  g.box(x + 0.06, 0.46, z + 0.02, 0.1, 0.2, 0.24, Pal.bronze, { surf: Surf.Glazed, rotY: 0.4 });
  // Split billets lying where they fell.
  for (let i = 0; i < 4; i++) g.box(x + rng.range(-0.9, 0.9), 0, z + rng.range(0.5, 1.0), 0.14, 0.12, 0.46, vary(Pal.timberLight, 0.15, rng.next()), { surf: Surf.Wood, rotY: rng.range(0, 3) });
}

/** Two trestles with a log across them, and a saw. */
function sawHorse(g: Geo, x: number, z: number, rng: Rng, rotY = 0): void {
  g.at(x, 0, z, rotY, () => {
    for (const sx of [-0.9, 0.9]) {
      g.strut([sx, 0, -0.45], [sx, 1.0, 0.2], 0.09, Pal.timber);
      g.strut([sx, 0, 0.45], [sx, 1.0, -0.2], 0.09, Pal.timber);
    }
    logX(g, 0, 0.92, 0, 3.0, 0.19, vary(Pal.timber, 0.15, rng.next()));
    g.strut([0.35, 1.5, 0.0], [0.5, 0.55, 0.0], 0.04, Pal.bronze, { surf: Surf.Glazed });
    g.strut([0.2, 1.52, 0], [0.5, 1.5, 0], 0.06, Pal.timberLight);
  });
}

// ---------------------------------------------------------------- stage A

function camp(g: Geo, rng: Rng, level: number, fresh: Fresh): BuildingModel['core'] {
  const sx = -2.3, sz = -2.0;
  // The lean-to: open to the south, a roof of branches falling to the back.
  g.part(() => {
    for (const [px, pz, ph] of [[-1.6, -1.1, 1.2], [1.6, -1.1, 1.2], [-1.6, 1.2, 2.35], [1.6, 1.2, 2.35]] as const) g.strut([sx + px, 0, sz + pz], [sx + px, ph, sz + pz], 0.13, Pal.timberDark);
    g.strut([sx - 1.6, 2.3, sz + 1.2], [sx + 1.6, 2.3, sz + 1.2], 0.11, Pal.timber);
  }, fresh(1));
  g.part(() => {
    slab(g, [sx - 1.9, 2.45, sz + 1.5], [sx + 1.9, 2.45, sz + 1.5], [sx + 1.9, 1.15, sz - 1.4], [sx - 1.9, 1.15, sz - 1.4], 0.18, vary(Pal.reedDark, 0.08, rng.next()), Surf.Reed);
    for (const px of [-1.2, 0, 1.2]) g.strut([sx + px, 2.5, sz + 1.55], [sx + px, 1.2, sz - 1.45], 0.07, Pal.timber);
  }, fresh(1));
  g.part(() => {
    g.box(sx, 0, sz - 0.2, 2.4, 0.05, 1.4, tint(Pal.reed, 1.02), { surf: Surf.Reed });
    g.box(sx - 0.9, 0.05, sz - 0.4, 0.6, 0.3, 0.9, Pal.wool, { surf: Surf.Cloth, taper: 0.8 });
  }, fresh(1));
  g.part(() => choppingBlock(g, 1.5, 0.9, rng), fresh(1));
  g.part(() => logPile(g, 2.9, 0, -2.3, 3, 2.7, rng, 0.08), fresh(1));
  // Trunks felled and limbed, waiting to be cut.
  g.part(() => {
    logX(g, -2.4, 0.2, 2.9, 4.2, 0.2, vary(Pal.timber, 0.15, rng.next()));
    g.at(-2.0, 0, 3.5, 0.22, () => logX(g, 0, 0.19, 0, 3.6, 0.18, vary(Pal.timber, 0.15, rng.next())));
  }, fresh(1));
  g.part(() => hearth(g, 0.3, 0, 2.6, rng), fresh(1));
  g.part(() => {
    stump(g, 4.2, 0, 2.9, rng);
    stump(g, -4.3, 0, 0.6, rng);
    stump(g, 3.6, 0, 3.9, rng);
  }, fresh(1));

  if (level >= 2) {
    const more = rng.fork(3);
    g.part(() => sawHorse(g, 2.0, 2.4, more, 0.1), fresh(2));
    g.part(() => logPile(g, 3.0, 0, -0.3, 4, 2.6, more, -0.05), fresh(2));
    g.part(() => logPile(g, -0.1, 0, -3.3, 3, 2.3, more, 0.02), fresh(2));
    g.part(() => cart(g, -3.6, 0, 1.3, 0.5, more, { load: 'logs' }), fresh(2));
    g.part(() => wattleFence(g, [-4.6, -3.9], [-4.6, -0.4], 0, 0.85, more), fresh(2));
  }
  return { x: sx, z: sz, w: 4.2, d: 3.4, h: 2.5 };
}

// ---------------------------------------------------------------- stage B

function yard(g: Geo, rng: Rng, level: number, fresh: Fresh): BuildingModel['core'] {
  const W = 4.7, D = 3.5, H = 2.9;
  const cx = -2.3, cz = -2.3;
  const wall = vary(Pal.mudbrick, 0.08, rng.next());
  const top = H - 0.32, taper = 0.955;
  const frontZ = cz + (D / 2) * taper, rightX = cx + (W / 2) * taper;

  g.part(() => g.box(cx, -0.3, cz, W + 0.3, 0.42, D + 0.3, Pal.mudbrickDark, { surf: Surf.Brick }), fresh(3));
  g.part(() => g.box(cx, 0, cz, W, top, D, wall, { taper, surf: Surf.Brick, grime: 1 }), fresh(3));
  g.part(() => {
    g.box(cx, top, cz, W * taper - 0.5, 0.05, D * taper - 0.5, Pal.roofMud);
    parapet(g, cx, top, cz, W * taper, D * taper, 0.32, 0.25, tint(wall, 1.06));
  }, fresh(3));
  g.part(() => {
    // A wide workshop door, its leaves thrown open.
    g.box(cx + 0.4, 0.05, frontZ + 0.03, 1.9, 1.9, 0.1, Pal.glow, { surf: Surf.Glow });
    g.box(cx + 0.4, 1.95, frontZ + 0.06, 2.5, 0.2, 0.22, Pal.timberDark, { surf: Surf.Wood });
    for (const s of [-1, 1]) {
      g.box(cx + 0.4 + s * 1.02, 0, frontZ + 0.06, 0.15, 1.95, 0.2, Pal.timberDark, { surf: Surf.Wood });
      g.box(cx + 0.4 + s * 1.45, 0.05, frontZ + 0.42, 0.9, 1.8, 0.07, Pal.timber, { surf: Surf.Wood, rotY: s * 1.1 });
    }
    windowSlit(g, rightX + 0.02, 1.6, cz, '+x', 0.3, 0.46);
  }, fresh(3));
  g.part(() => beamEnds(g, cx - W / 2 + 0.6, cx + W / 2 - 0.6, top - 0.25, frontZ, '+z', 5), fresh(3));
  // Long timbers leaning against the wall.
  g.part(() => {
    for (let i = 0; i < 4; i++) g.strut([rightX + 0.9 + i * 0.12, 0, cz - 1.0 + i * 0.35], [rightX + 0.08, top + 0.3, cz - 1.0 + i * 0.35], 0.13, vary(Pal.timberLight, 0.15, rng.next()));
  }, fresh(3));
  g.part(() => plankStack(g, 3.0, 0, -2.6, 2.7, 6, rng, 0.04), fresh(3));
  g.part(() => logPile(g, 3.1, 0, -0.2, 4, 2.7, rng, -0.04), fresh(3));
  g.part(() => sawHorse(g, -2.6, 1.9, rng, 0.06), fresh(3));
  g.part(() => choppingBlock(g, 0.6, 1.2, rng), fresh(3));
  g.part(() => stump(g, -4.3, 0, 3.8, rng), fresh(3));

  if (level >= 4) {
    const more = rng.fork(4);
    // The carpenters' bench under its own shade.
    g.part(() => {
      awning(g, 2.9, 0, 2.6, 3.0, 2.2, 2.3, Pal.olive, { stripes: Pal.wool, drop: 0.4 });
      g.box(2.9, 0.7, 2.6, 2.3, 0.1, 0.8, Pal.timberLight, { surf: Surf.Wood });
      for (const s of [-1, 1]) g.box(2.9 + s * 0.95, 0, 2.6, 0.12, 0.7, 0.7, Pal.timber, { surf: Surf.Wood });
      g.box(2.8, 0.8, 2.6, 2.0, 0.07, 0.3, vary(Pal.timberLight, 0.1, more.next()), { surf: Surf.Wood, rotY: 0.08 });
      g.box(3.5, 0.8, 2.85, 0.3, 0.12, 0.16, Pal.bronze, { surf: Surf.Glazed });
    }, fresh(4));
    g.part(() => plankStack(g, 0.4, 0, -3.5, 2.5, 5, more, 0.0), fresh(4));
    g.part(() => cart(g, -1.2, 0, 3.6, 0.12, more, { wheels: 4, load: 'logs' }), fresh(4));
    g.part(() => g.box(-4.55, 0, -0.6, 0.3, 1.05, 3.0, tint(wall, 0.95), { surf: Surf.Brick, grime: 1, taper: [0.85, 1] }), fresh(4));
    g.part(() => poplar(g, 4.2, 0, -3.7, more.range(6.0, 7.0), more), fresh(4));
    return { x: cx, z: cz, w: W + 0.8, d: D + 0.8, h: H + 0.3 };
  }
  return { x: cx, z: cz, w: W + 0.7, d: D + 0.7, h: H + 0.3 };
}
