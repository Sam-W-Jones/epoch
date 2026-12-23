import { Rng } from '../../core/rng';
import { Geo, Surf, type V3 } from '../geo';
import { Pal, blend, tint, vary } from '../palette';
import { awning, cart, jarCluster, slab } from '../parts';
import { freshness, stageOf, type BuildingModel, type Fresh } from '../model';

/**
 * The brickyard, levels 1–4.
 *
 *   1  clay pit, moulding table, bricks drying   (stage A)
 *   2  + more rows, a finished stack, a shade    (stage A, adorned)
 *   3  a beehive kiln and stacks of fired brick  (stage B)
 *   4  + second kiln, a roof over the stacks     (stage B, adorned)
 *
 * The pit is front-left, the drying rows front-right, and the work goes on
 * along the back.
 */
export function buildBrickyard(level: number, seed: number, prevLevel = 0): BuildingModel {
  const g = new Geo();
  const rng = new Rng(seed);
  const fresh = freshness(level, prevLevel);
  const stage = stageOf(level);
  const first = stage * 2 + 1;

  pit(g, rng, fresh(first));

  // Bricks laid out in the sun. More rows with the second level.
  const rows = level === 1 ? 4 : stage === 0 ? 7 : 6;
  const perRow = stage === 0 ? 9 : 7;
  for (let r = 0; r < rows; r++) {
    const since = stage === 0 ? (r < 4 ? 1 : 2) : first;
    g.part(() => {
      const z = 3.2 - r * 0.52;
      for (let i = 0; i < perRow; i++) {
        const dry = rng.next();
        g.box(0.4 + i * 0.5 + rng.range(-0.03, 0.03), 0, z + rng.range(-0.03, 0.03), 0.36, 0.13, 0.2, blend(Pal.wetSoil, Pal.mudbrick, 0.45 + 0.55 * dry), { rotY: rng.range(-0.08, 0.08) });
      }
    }, fresh(since));
  }

  const tx = stage === 0 ? 0.6 : 3.4, tz = stage === 0 ? -2.2 : -2.45;
  mouldingTable(g, rng, tx, tz, fresh(first));
  g.part(() => jarCluster(g, tx - 1.6, 0, tz + 0.3, 3, rng), fresh(first));
  // Chopped straw, to bind the clay.
  const [hx, hz] = stage === 0 ? [-2.6, -2.5] : [4.7, 2.3];
  g.part(() => g.cyl(hx, 0, hz, 0.75, 0.1, 0.65, 8, Pal.thatch, { surf: Surf.Reed, smooth: true, noCaps: true }), fresh(first));

  const model: BuildingModel = { geometry: g.build(), core: { x: tx, z: tz, w: 3.0, d: 2.0, h: 1.4 }, partCount: 0 };
  if (stage === 0) {
    if (level >= 2) {
      g.part(() => awning(g, tx, 0, tz, 2.8, 1.9, 2.15, tint(Pal.reed, 0.95), { drop: 0.3 }), fresh(2));
      g.part(() => g.box(4.0, 0, -2.3, 1.7, 0.95, 1.0, vary(Pal.mudbrick, 0.06, rng.next()), { surf: Surf.Brick, taper: 0.97 }), fresh(2));
      g.part(() => {
        // A sledge for dragging brick to the builders.
        g.box(-4.2, 0.14, -1.4, 1.5, 0.08, 0.8, Pal.timberLight, { surf: Surf.Wood });
        for (const s of [-1, 1]) g.box(-4.2, 0, -1.4 + s * 0.36, 1.7, 0.14, 0.1, Pal.timberDark, { surf: Surf.Wood });
        g.box(-4.2, 0.22, -1.4, 1.0, 0.3, 0.6, vary(Pal.mudbrick, 0.06, rng.next()), { surf: Surf.Brick });
      }, fresh(2));
      model.core = { x: tx, z: tz, w: 3.4, d: 2.5, h: 2.3 };
    }
  } else {
    Object.assign(model, kilns(g, rng, level, fresh, tx, tz));
  }
  model.geometry = g.build();
  model.partCount = g.partCount;
  return model;
}

/** The pit: a ring of spoil round a pool of wet clay. */
function pit(g: Geo, rng: Rng, animated: boolean): void {
  const px = -3.3, pz = 1.9;
  g.part(() => {
    g.lathe(px, -0.05, pz, [[1.8, 0], [1.58, 0.32], [1.36, 0.34], [1.2, 0.06]], 12, vary(Pal.wetSoil, 0.08, rng.next()), { smooth: true });
    g.cyl(px, 0.0, pz, 1.22, 1.22, 0.05, 12, tint(Pal.wetSoil, 0.78));
    g.cyl(px + 0.25, 0.03, pz - 0.15, 0.62, 0.62, 0.04, 10, blend(Pal.waterShallow, Pal.wetSoil, 0.45), { surf: Surf.Glazed });
  }, animated);
  g.part(() => {
    // A plank to wheel the clay out over, a basket and a spade.
    g.box(px + 1.55, 0.2, pz - 0.5, 1.5, 0.06, 0.4, Pal.timberLight, { surf: Surf.Wood, rotY: 0.5 });
    g.cyl(px + 1.9, 0, pz + 1.2, 0.2, 0.27, 0.3, 7, Pal.reedDark, { surf: Surf.Reed });
    g.strut([px - 0.8, 0.05, pz + 0.5], [px - 0.45, 0.95, pz + 0.25], 0.05, Pal.timberLight);
  }, animated);
}

function mouldingTable(g: Geo, rng: Rng, tx: number, tz: number, animated: boolean): void {
  g.part(() => {
    g.box(tx, 0.66, tz, 2.1, 0.08, 0.85, Pal.timberLight, { surf: Surf.Wood });
    for (const s of [-1, 1]) g.box(tx + s * 0.9, 0, tz, 0.1, 0.66, 0.75, Pal.timber, { surf: Surf.Wood });
    for (let i = 0; i < 3; i++) {
      g.box(tx - 0.6 + i * 0.55, 0.74, tz, 0.42, 0.1, 0.26, Pal.timberDark, { surf: Surf.Wood });
      g.box(tx - 0.6 + i * 0.55, 0.76, tz, 0.34, 0.1, 0.18, vary(Pal.wetSoil, 0.1, rng.next()));
    }
  }, animated);
}

/** A beehive kiln: a brick drum under a clay dome, fired from a stoke-hole in front. Returns the height of its vent. */
function kiln(g: Geo, x: number, z: number, r: number, rng: Rng): number {
  const drum = r * 0.72, dome = r * 1.08;
  g.cyl(x, -0.1, z, r * 1.04, r, drum + 0.1, 12, vary(Pal.firedBrick, 0.07, rng.next()), { surf: Surf.Brick, grime: 1 });
  g.lathe(x, drum, z, [[r, 0], [r * 0.9, dome * 0.42], [r * 0.62, dome * 0.78], [r * 0.3, dome * 0.97], [r * 0.24, dome * 1.08]], 12, vary(Pal.mudbrick, 0.06, rng.next()), { smooth: true });
  g.cyl(x, drum + dome * 1.08, z, r * 0.22, r * 0.19, 0.1, 8, Pal.bitumen);
  // Stoke-hole, jambs and lintel, and a scorched apron.
  g.box(x, 0.02, z + r * 0.99, 0.62, 0.62, 0.16, Pal.fire, { surf: Surf.Fire });
  g.box(x, 0.66, z + r * 0.99, 0.95, 0.15, 0.24, Pal.mudbrickDark, { surf: Surf.Brick });
  for (const s of [-1, 1]) g.box(x + s * 0.42, 0, z + r * 0.99, 0.18, 0.66, 0.24, Pal.mudbrickDark, { surf: Surf.Brick });
  g.cyl(x, -0.03, z + r + 0.45, 0.62, 0.55, 0.05, 8, Pal.bitumen);
  return drum + dome * 1.08 + 0.2;
}

// ---------------------------------------------------------------- stage B

function kilns(g: Geo, rng: Rng, level: number, fresh: Fresh, tx: number, tz: number): Pick<BuildingModel, 'core' | 'smoke' | 'lamp'> {
  const more = rng.fork(5);
  const kx = -3.5, kz = -2.1, r = 1.6;
  let vent = 0;
  g.part(() => { vent = kiln(g, kx, kz, r, more); }, fresh(3));
  const smoke: V3[] = [[kx, vent, kz]];
  g.part(() => awning(g, tx, 0, tz, 2.8, 1.9, 2.15, Pal.wool, { stripes: Pal.redOchre, drop: 0.3 }), fresh(3));
  // Firewood for the kiln.
  g.part(() => {
    for (let i = 0; i < 8; i++) {
      const y = 0.08 + Math.floor(i / 4) * 0.14, z = -0.55 + (i % 4) * 0.15;
      g.strut([-5.4, y, z], [-4.4, y, z - 0.1], 0.13, vary(Pal.timber, 0.15, more.next()));
    }
  }, fresh(3));
  // Brick fired hard and red, stacked to cool.
  g.part(() => g.box(1.9, 0, -0.6, 1.8, 1.0, 1.0, vary(Pal.firedBrick, 0.06, more.next()), { surf: Surf.Brick, taper: 0.97 }), fresh(3));
  g.part(() => g.box(3.9, 0, -0.55, 1.3, 0.7, 0.9, vary(Pal.firedBrick, 0.08, more.next()), { surf: Surf.Brick, taper: 0.97 }), fresh(3));

  if (level >= 4) {
    const k2x = -0.3, k2z = -2.3, r2 = 1.3;
    let vent2 = 0;
    g.part(() => { vent2 = kiln(g, k2x, k2z, r2, more); }, fresh(4));
    smoke.push([k2x, vent2, k2z]);
    // A roof over the stacks, and the stacks grown to fill it.
    g.part(() => {
      for (const [px, pz] of [[0.75, -1.3], [4.85, -1.3], [0.75, 0.15], [4.85, 0.15]] as const) g.strut([px, 0, pz], [px, 2.3, pz], 0.12, Pal.timberDark);
    }, fresh(4));
    g.part(() => slab(g, [0.5, 2.3, 0.45], [5.1, 2.3, 0.45], [5.1, 2.55, -1.6], [0.5, 2.55, -1.6], 0.16, Pal.thatch, Surf.Reed), fresh(4));
    g.part(() => {
      g.box(1.9, 1.0, -0.6, 1.5, 0.55, 0.85, vary(Pal.firedBrick, 0.06, more.next()), { surf: Surf.Brick });
      g.box(3.9, 0.7, -0.55, 1.1, 0.6, 0.8, vary(Pal.firedBrick, 0.06, more.next()), { surf: Surf.Brick });
    }, fresh(4));
    g.part(() => cart(g, -0.65, 0, 1.0, -Math.PI / 2, more, { load: 'bricks' }), fresh(4));
    g.part(() => g.box(3.3, 0, -3.6, 4.2, 0.9, 0.3, tint(Pal.mudbrick, 0.95), { surf: Surf.Brick, grime: 1, taper: [1, 0.85] }), fresh(4));
    return { core: { x: -2.0, z: -2.15, w: 5.2, d: 3.6, h: 3.5 }, smoke, lamp: [kx, 0.6, kz + r + 0.6] };
  }
  return { core: { x: kx, z: kz, w: r * 2 + 0.5, d: r * 2 + 0.5, h: 3.4 }, smoke, lamp: [kx, 0.6, kz + r + 0.6] };
}
