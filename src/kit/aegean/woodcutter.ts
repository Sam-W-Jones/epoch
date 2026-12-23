import type { Color } from 'three';
import { Rng } from '../../core/rng';
import { Geo, Surf, type V3 } from '../geo';
import { freshness, stageOf, type BuildingModel, type Fresh } from '../model';
import { Pal, blend, tint, vary } from '../palette';
import { cart, hearth, jar, logPile, logX, plankStack, slab, stump, windowSlit } from '../parts';
import { column, pine, pitchedRoof, shedRoof } from './parts';

/**
 * The Aegean woodcutter, levels 1–4. Its grove plot is 10 × 9.
 *
 *   1  woodcutters' camp: brush shelter, chopping block, a log pile   (stage A)
 *   2  + saw-horse, more logs, a smouldering charcoal clamp          (stage A, adorned)
 *   3  timber yard: a stone workshop, ship timbers seasoning         (stage B)
 *   4  + covered bench, a keel on its stocks, a wagon                (stage B, adorned)
 *
 * The pines stand at the back and on the left; the shelter or workshop is at
 * the back, and the work goes on in front of it.
 */
type Out = Pick<BuildingModel, 'core' | 'smoke' | 'lamp'>;

export function buildWoodcutter(level: number, seed: number, prevLevel: number): BuildingModel {
  const g = new Geo();
  const rng = new Rng(seed);
  const fresh = freshness(level, prevLevel);
  const out = stageOf(level) === 0 ? camp(g, rng, level, fresh) : yard(g, rng, level, fresh);
  return { geometry: g.build(), partCount: g.partCount, ...out };
}

/** A stump with an axe sunk in it, and split billets lying round it. */
function choppingBlock(g: Geo, x: number, z: number, rng: Rng): void {
  g.cyl(x, -0.05, z, 0.36, 0.33, 0.55, 8, vary(Pal.timber, 0.12, rng.next()), { surf: Surf.Wood, grime: 0.6 });
  g.strut([x + 0.05, 0.5, z], [x + 0.5, 1.12, z + 0.2], 0.05, Pal.timberLight);
  g.box(x + 0.06, 0.44, z + 0.02, 0.1, 0.2, 0.24, Pal.bronze, { surf: Surf.Glazed, rotY: 0.4 });
  for (let i = 0; i < 4; i++) g.box(x + rng.range(-0.8, 0.8), 0, z + rng.range(0.5, 0.95), 0.14, 0.12, 0.46, vary(Pal.timberLight, 0.15, rng.next()), { surf: Surf.Wood, rotY: rng.range(0, 3) });
}

/** Two trestles with a log across them, and a long saw. Along x. */
function sawHorse(g: Geo, x: number, z: number, rng: Rng, rotY = 0): void {
  g.at(x, 0, z, rotY, () => {
    for (const sx of [-0.9, 0.9]) {
      g.strut([sx, 0, -0.42], [sx, 1.0, 0.18], 0.09, Pal.timber);
      g.strut([sx, 0, 0.42], [sx, 1.0, -0.18], 0.09, Pal.timber);
    }
    logX(g, 0, 0.92, 0, 3.0, 0.19, vary(Pal.timber, 0.15, rng.next()));
    g.strut([0.35, 1.5, 0.0], [0.5, 0.55, 0.0], 0.04, Pal.bronze, { surf: Surf.Glazed });
    g.strut([0.2, 1.52, 0], [0.5, 1.5, 0], 0.06, Pal.timberLight);
  });
}

/** A log lying along z, centred on (x, z). */
function logZ(g: Geo, x: number, z: number, length: number, radius: number, color: Color): void {
  g.at(x, 0, z, Math.PI / 2, () => logX(g, 0, radius, 0, length, radius, color));
}

// ---------------------------------------------------------------- stage A

function camp(g: Geo, rng: Rng, level: number, fresh: Fresh): Out {
  const trees = rng.fork(1);
  // The pines the camp is cutting into: a tall cone in the back corner, stone pines behind and to the left.
  g.part(() => {
    pine(g, -3.6, 0, -3.0, 5.2, trees, false);
    pine(g, 2.4, 0, -3.6, 6.0, trees, true);
  }, fresh(1));
  g.part(() => {
    pine(g, -3.9, 0, 1.0, 5.8, trees, true);
    pine(g, -3.6, 0, 3.3, 3.8, trees, false);
  }, fresh(1));

  // The brush shelter: two forked posts and a ridge pole, rafters to the ground behind, pine boughs over them.
  const xl = -2.75, xr = 0.15, zf = -0.85, zb = -3.15, ridge = 1.92;
  const roofY = (z: number): number => 0.12 + ((z - zb) / (zf - zb)) * (ridge + 0.08 - 0.12);
  const brush = blend(Pal.pineDark, Pal.timber, 0.35);
  g.part(() => {
    for (const x of [xl + 0.2, xr - 0.2]) {
      g.strut([x, -0.1, zf], [x, ridge, zf], 0.13, Pal.timberDark);
      g.strut([x, ridge - 0.15, zf], [x + 0.12, ridge + 0.15, zf], 0.06, Pal.timberDark);
    }
    g.strut([xl - 0.1, ridge, zf], [xr + 0.1, ridge, zf], 0.11, Pal.timber);
    for (let i = 0; i < 5; i++) {
      const x = xl + 0.1 + (i * (xr - xl - 0.2)) / 4;
      g.strut([x, ridge + 0.05, zf + 0.15], [x, 0, zb], 0.07, Pal.timber);
    }
  }, fresh(1));
  g.part(() => {
    slab(g, [xl - 0.15, roofY(zf + 0.2), zf + 0.2], [xr + 0.15, roofY(zf + 0.2), zf + 0.2], [xr + 0.15, roofY(zb - 0.05), zb - 0.05], [xl - 0.15, roofY(zb - 0.05), zb - 0.05], 0.18, brush, Surf.Reed);
    // Boughs heaped on top, so it reads as branches and not a roof.
    for (let i = 0; i < 9; i++) {
      const x = xl + 0.2 + (i % 3) * 1.15 + rng.range(-0.15, 0.15), z = zb + 0.45 + Math.floor(i / 3) * 0.75 + rng.range(-0.1, 0.1);
      g.cyl(x, roofY(z) - 0.08, z, rng.range(0.4, 0.55), 0.08, rng.range(0.22, 0.32), 6, vary(blend(Pal.pine, Pal.pineDark, rng.next()), 0.08, rng.next()), { rotY: rng.next() * 2 });
    }
    // The west end closed with boughs.
    const a: V3 = [xl - 0.1, 0, zf], b: V3 = [xl - 0.1, 0, zb], c: V3 = [xl - 0.1, ridge, zf];
    g.tri(a, b, c, tint(brush, 0.9), Surf.Reed);
    g.tri(a, c, b, tint(brush, 0.9), Surf.Reed);
  }, fresh(1));
  // Inside: a bed of boughs with a hide on it, a water jar.
  g.part(() => {
    g.box(-1.9, 0, -2.0, 1.3, 0.14, 1.0, tint(brush, 0.85), { surf: Surf.Reed });
    g.box(-1.85, 0.14, -2.0, 0.9, 0.05, 0.75, tint(Pal.timberLight, 1.08), { surf: Surf.Cloth });
    jar(g, -0.35, 0, -1.4, 1.0, rng);
  }, fresh(1));
  g.part(() => choppingBlock(g, 0.9, 0.4, rng), fresh(1));
  g.part(() => logPile(g, 2.9, 0, -1.9, 3, 2.6, rng, 0.06), fresh(1));
  // Two trunks felled and limbed, waiting to be cut.
  g.part(() => {
    logZ(g, -2.45, 2.5, 3.0, 0.2, vary(Pal.timber, 0.15, rng.next()));
    logZ(g, -2.95, 2.3, 2.6, 0.18, vary(Pal.timber, 0.15, rng.next()));
    for (let i = 0; i < 3; i++) g.strut([-2.3, 0.2, 1.6 + i * 0.8], [-1.85 + rng.range(-0.1, 0.1), 0.06, 1.5 + i * 0.8 + rng.range(0, 0.3)], 0.06, Pal.timberDark);
  }, fresh(1));
  g.part(() => hearth(g, -0.7, 0, 0.45, rng), fresh(1));
  g.part(() => {
    stump(g, 1.0, 0, -3.3, rng);
    stump(g, 4.0, 0, 3.7, rng);
    stump(g, -1.5, 0, 3.8, rng);
  }, fresh(1));

  const smoke: V3[] = [[-0.7, 0.5, 0.45]];
  if (level >= 2) {
    const more = rng.fork(3);
    g.part(() => sawHorse(g, 2.6, 2.4, more, 0.08), fresh(2));
    g.part(() => logPile(g, 3.0, 0, -0.15, 4, 2.4, more, -0.04), fresh(2));
    // The charcoal clamp: billets stood on end in a dome, sealed with turf, smouldering.
    const kx = -0.2, kz = 2.6, kr = 1.0;
    g.part(() => {
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        g.box(kx + Math.cos(a) * (kr + 0.02), -0.02, kz + Math.sin(a) * (kr + 0.02), 0.16, more.range(0.3, 0.4), 0.16, vary(Pal.timber, 0.18, more.next()), { rotY: -a, surf: Surf.Wood });
      }
    }, fresh(2));
    g.part(() => {
      const turf = blend(Pal.soil, Pal.grass, 0.4);
      g.lathe(kx, 0, kz, [[kr, 0], [kr * 0.98, 0.32], [kr * 0.8, 0.72], [kr * 0.48, 1.02], [0.16, 1.15]], 12, turf, { smooth: true, grime: 0.6 });
      for (let i = 0; i < 5; i++) {
        const a = more.range(0, Math.PI * 2);
        g.box(kx + Math.cos(a) * 0.84, 0.42, kz + Math.sin(a) * 0.84, 0.14, 0.3, 0.44, tint(turf, more.range(0.85, 1.1)), { rotY: -a, taper: 0.8 });
      }
      g.cyl(kx, 1.1, kz, 0.16, 0.1, 0.1, 7, Pal.fire, { surf: Surf.Fire });
      // The rake for drawing earth over the vents.
      g.strut([kx + 1.15, 0, kz + 0.75], [kx + 0.85, 1.6, kz + 0.45], 0.05, Pal.timberLight);
      g.box(kx + 1.16, 0, kz + 0.79, 0.45, 0.08, 0.06, Pal.timberDark, { rotY: -0.8 });
    }, fresh(2));
    smoke.push([kx, 1.3, kz]);
  }

  return {
    core: { x: (xl + xr) / 2, z: (zf + zb) / 2, w: xr - xl + 0.4, d: zf - zb + 0.4, h: 2.1 },
    smoke,
    lamp: [-0.7, 0.9, 0.45],
  };
}

// ---------------------------------------------------------------- stage B

function yard(g: Geo, rng: Rng, level: number, fresh: Fresh): Out {
  const trees = rng.fork(1);
  g.part(() => {
    pine(g, -4.0, 0, 1.0, 5.8, trees, true);
    pine(g, -3.7, 0, 3.2, 4.0, trees, false);
  }, fresh(3));
  g.part(() => pine(g, 4.1, 0, -3.85, 5.6, trees, true), fresh(3));

  // The workshop: a course of squared stone, whitewashed walls, a roof of tile.
  const W = 4.2, D = 3.2, H = rng.range(2.8, 2.95), rise = 0.8;
  const cx = -2.2, cz = -2.35;
  const white = vary(Pal.whitewash, 0.03, rng.next());
  const paint = rng.pick([Pal.seaBlue, Pal.seaBlueDark]);
  const x1 = cx + W / 2, z1 = cz + D / 2;
  g.part(() => g.box(cx, -0.3, cz, W + 0.2, 0.85, D + 0.2, Pal.ashlar, { surf: Surf.Stone, grime: 0.6 }), fresh(3));
  g.part(() => g.box(cx, 0.55, cz, W, H - 0.55, D, white, { surf: Surf.Plaster, grime: 0.4 }), fresh(3));
  g.part(() => pitchedRoof(g, cx, H, cz, W, D, rise, { ridge: 'x', kind: 'tile', gable: white }), fresh(3));
  // A wide door, its painted leaves thrown open, and a shuttered window in the east end.
  const doorX = cx + 0.6, dw = 1.7, dh = 2.05;
  g.part(() => {
    g.box(doorX, 0, z1 + 0.13, dw, dh, 0.1, Pal.glow, { surf: Surf.Glow });
    g.box(doorX, dh, z1 + 0.16, dw + 0.5, 0.2, 0.22, Pal.timberDark, { surf: Surf.Wood });
    const open = 1.15;
    for (const s of [-1, 1]) {
      g.box(doorX + s * (dw / 2 + 0.07), 0, z1 + 0.16, 0.14, dh, 0.2, Pal.timberDark, { surf: Surf.Wood });
      const hx = doorX + s * (dw / 2), lw = dw / 2;
      g.box(hx + s * Math.cos(open) * lw * 0.5, 0.04, z1 + 0.2 + Math.sin(open) * lw * 0.5, lw, dh - 0.1, 0.07, paint, { surf: Surf.Wood, rotY: -s * open });
    }
    g.box(doorX, 0, z1 + 0.47, dw + 0.4, 0.08, 0.6, Pal.ashlar, { surf: Surf.Stone });
    windowSlit(g, x1, 1.3, cz, '+x', 0.55, 0.7);
    for (const s of [-1, 1]) g.box(x1 + 0.04, 1.25, cz + s * 0.44, 0.05, 0.8, 0.28, paint, { surf: Surf.Wood });
    windowSlit(g, cx - 1.2, 1.35, z1, '+z', 0.5, 0.6);
  }, fresh(3));

  // Ship timbers stacked to season: sawn planks on bearers, and long curved timbers for keels and stems.
  g.part(() => plankStack(g, 2.5, 0, -2.85, 3.2, 5, rng, 0), fresh(3));
  g.part(() => {
    for (const x of [1.4, 3.3]) {
      g.box(x, 0, -1.5, 0.4, 0.14, 1.2, tint(Pal.fieldstone, 0.95), { surf: Surf.Stone });
      g.box(x, 0.14, -1.5, 0.22, 0.18, 1.3, Pal.timberDark, { surf: Surf.Wood });
    }
  }, fresh(3));
  g.part(() => {
    const y = 0.41;
    const curve = (z: number, y0: number, flip: number, col: Color): void => {
      const pts: [number, number][] = [[0, 0], [1.2, 0], [2.1, 0.07], [2.75, 0.28], [3.15, 0.65]];
      const xs = flip > 0 ? 0.85 : 4.0;
      for (let i = 0; i < pts.length - 1; i++) {
        const [a, ah] = pts[i] as [number, number], [b, bh] = pts[i + 1] as [number, number];
        g.strut([xs + flip * a, y0 + ah, z], [xs + flip * b, y0 + bh, z], 0.18, col);
      }
    };
    curve(-1.15, y, 1, vary(Pal.timberLight, 0.12, rng.next()));
    curve(-1.5, y, -1, vary(Pal.timberLight, 0.12, rng.next()));
    curve(-1.85, y, 1, vary(Pal.timberLight, 0.12, rng.next()));
    curve(-1.32, y + 0.18, -1, vary(Pal.timber, 0.12, rng.next()));
    curve(-1.68, y + 0.18, 1, vary(Pal.timber, 0.12, rng.next()));
  }, fresh(3));
  g.part(() => sawHorse(g, 2.6, 0.25, rng, 0.05), fresh(3));
  g.part(() => choppingBlock(g, 0.5, 0.1, rng), fresh(3));
  // A beam squared with the adze, lying at the front, the adze on it and its chips round it.
  g.part(() => {
    g.box(-1.75, 0, 3.6, 2.5, 0.3, 0.3, vary(Pal.timberLight, 0.1, rng.next()), { surf: Surf.Wood, rotY: 0.03 });
    g.strut([-1.2, 0.32, 3.5], [-0.85, 0.32, 3.85], 0.04, Pal.timber);
    g.box(-1.22, 0.3, 3.48, 0.18, 0.05, 0.1, Pal.bronze, { surf: Surf.Glazed, rotY: -0.8 });
    for (let i = 0; i < 6; i++) g.box(-1.75 + rng.range(-1.2, 1.2), 0, 3.1 + rng.range(-0.15, 0.15), 0.12, 0.03, 0.06, tint(Pal.timberLight, 1.1), { rotY: rng.range(0, 3) });
  }, fresh(3));
  g.part(() => {
    stump(g, 4.25, 0, -0.55, rng);
    stump(g, 1.95, 0, -0.6, rng);
  }, fresh(3));

  const model: Out = {
    core: { x: cx, z: cz, w: W + 0.7, d: D + 0.7, h: H + 0.4 },
    lamp: [doorX, 1.2, z1 + 0.4],
  };

  if (level >= 4) {
    const more = rng.fork(4);
    // The covered bench: painted posts under a strip of tile, a workbench beneath.
    const bx0 = 2.55, bx1 = 4.25, bz0 = 1.1, bz1 = 2.4;
    const rz0 = 0.8, rz1 = 2.7, high = 2.55, low = 2.2;
    const under = (z: number): number => high - ((z - rz0) / (rz1 - rz0)) * (high - low) - 0.09;
    g.part(() => {
      for (const z of [bz0, bz1]) {
        for (const x of [bx0, bx1]) column(g, x, 0, z, under(z), { style: 'post', color: Pal.madder });
        g.strut([bx0 - 0.15, under(z) - 0.05, z], [bx1 + 0.15, under(z) - 0.05, z], 0.1, Pal.timberDark);
      }
    }, fresh(4));
    g.part(() => shedRoof(g, (bx0 + bx1) / 2, (rz0 + rz1) / 2, 2.2, rz1 - rz0, high, low, '+z', 'tile'), fresh(4));
    g.part(() => {
      const mx = (bx0 + bx1) / 2, mz = (bz0 + bz1) / 2;
      g.box(mx, 0.72, mz, 1.3, 0.08, 0.7, Pal.timberLight, { surf: Surf.Wood });
      for (const s of [-1, 1]) g.box(mx + s * 0.55, 0, mz, 0.1, 0.72, 0.6, Pal.timber, { surf: Surf.Wood });
      g.box(mx - 0.05, 0.8, mz + 0.05, 1.2, 0.06, 0.26, vary(Pal.timberLight, 0.1, more.next()), { surf: Surf.Wood, rotY: 0.06 });
      g.box(mx + 0.4, 0.8, mz - 0.2, 0.28, 0.1, 0.14, Pal.bronze, { surf: Surf.Glazed });
      g.strut([mx - 0.45, 0.8, mz - 0.22], [mx - 0.1, 0.84, mz - 0.25], 0.05, Pal.timberDark);
      for (let i = 0; i < 6; i++) g.box(mx + more.range(-0.8, 0.8), 0, mz + more.range(0.45, 0.75), 0.1, 0.03, 0.05, tint(Pal.timberLight, 1.12), { rotY: more.range(0, 3) });
    }, fresh(4));

    // A keel on its stocks: stem and sternpost raised, the first ribs and strakes on.
    const kx0 = -2.7, kx1 = 1.5, kz = 1.9, mid = (kx0 + kx1) / 2;
    g.part(() => {
      for (const x of [-2.1, -0.6, 0.9]) {
        g.box(x, 0, kz, 0.34, 0.38, 0.9, Pal.timberDark, { surf: Surf.Wood, grime: 0.5 });
        g.box(x, 0.0, kz, 0.6, 0.12, 0.3, tint(Pal.fieldstone, 0.95), { surf: Surf.Stone });
      }
    }, fresh(4));
    g.part(() => {
      g.box(mid, 0.38, kz, kx1 - kx0, 0.22, 0.2, Pal.timber, { surf: Surf.Wood });
      g.strut([kx1 - 0.1, 0.5, kz], [kx1 + 0.32, 1.1, kz], 0.18, Pal.timber);
      g.strut([kx1 + 0.32, 1.1, kz], [kx1 + 0.48, 1.75, kz], 0.16, Pal.timber);
      g.strut([kx0 + 0.1, 0.5, kz], [kx0 - 0.22, 1.25, kz], 0.17, Pal.timber);
      // A prop under the stem.
      g.strut([kx1 + 0.3, 0, kz], [kx1 + 0.32, 1.05, kz], 0.1, Pal.timberDark);
    }, fresh(4));
    g.part(() => {
      for (const x of [-2.0, -1.25, -0.5, 0.25, 1.0]) {
        const t = Math.abs(x - mid) / 2.4, half = 0.55 * (1 - 0.45 * t * t);
        for (const s of [-1, 1]) {
          g.strut([x, 0.55, kz], [x, 0.74, kz + s * half * 0.8], 0.09, vary(Pal.timberLight, 0.08, more.next()));
          g.strut([x, 0.74, kz + s * half * 0.8], [x, 1.35, kz + s * half], 0.08, vary(Pal.timberLight, 0.08, more.next()));
        }
      }
    }, fresh(4));
    g.part(() => {
      // The garboard strakes either side of the keel, and a second strake begun on the near side.
      for (const s of [-1, 1]) g.box(mid - 0.1, 0.7, kz + s * 0.48, 3.5, 0.1, 0.05, tint(Pal.timberLight, 1.05), { surf: Surf.Wood });
      g.box(mid - 0.1, 0.98, kz + 0.54, 3.2, 0.1, 0.05, tint(Pal.timberLight, 1.05), { surf: Surf.Wood });
    }, fresh(4));
    // Pitch heating for the seams, by the workshop door.
    g.part(() => {
      hearth(g, -3.25, 0, 0.35, more);
      g.lathe(-3.25, 0.12, 0.35, [[0.16, 0], [0.28, 0.14], [0.27, 0.32], [0.2, 0.4]], 8, Pal.pitch, { smooth: true });
    }, fresh(4));
    g.part(() => cart(g, 1.3, 0, 3.4, 0, more, { wheels: 4, load: 'logs' }), fresh(4));

    model.smoke = [[-3.25, 0.9, 0.35]];
    model.core = { x: cx, z: cz, w: W + 0.8, d: D + 0.8, h: H + 0.4 };
  }
  return model;
}
