import { Rng } from '../../core/rng';
import { Geo, Surf, type V3 } from '../geo';
import { freshness, stageOf, type BuildingModel, type Fresh } from '../model';
import { Pal, tint, vary } from '../palette';
import { discZ, doorway, fireBowl, jar } from '../parts';
import { column, cypress, drystone, horns, olive, pitchedRoof, pithos, shedRoof } from './parts';

/**
 * The Aegean shrine, levels 1–4.
 *
 *   1  a fieldstone altar under a thatched canopy, horns upon it   (stage A)
 *   2  + a drystone precinct, an offering table, a sacred olive    (stage A, adorned)
 *   3  a whitewashed temple, two red columns in its porch          (stage B)
 *   4  + side colonnades, a painted gable, an altar court          (stage B, adorned)
 *
 * The front is +z. Odd levels rebuild; even levels add.
 */
export function buildShrine(level: number, seed: number, prevLevel: number): BuildingModel {
  const g = new Geo();
  const rng = new Rng(seed);
  const fresh = freshness(level, prevLevel);
  const stage = stageOf(level);
  const core = stage === 0 ? openAltar(g, rng, level, fresh) : temple(g, rng, level, fresh);
  const fire: V3 = stage === 0 ? [0, 1.25, -0.6] : [0, 1.25, 3.0];
  return { geometry: g.build(), core, partCount: g.partCount, smoke: [fire], lamp: [fire[0], fire[1] + 0.3, fire[2] + 0.4] };
}

/** A fire laid on a flat stone top at height y. */
function altarFire(g: Geo, x: number, y: number, z: number): void {
  g.cyl(x, y, z, 0.3, 0.34, 0.06, 8, Pal.bitumen);
  g.cyl(x, y + 0.05, z, 0.22, 0, 0.5, 6, Pal.fire, { surf: Surf.Fire, noCaps: true });
  g.strut([x - 0.24, y + 0.07, z - 0.06], [x + 0.22, y + 0.12, z + 0.08], 0.06, Pal.timberDark);
  g.strut([x + 0.06, y + 0.07, z - 0.22], [x - 0.08, y + 0.12, z + 0.2], 0.06, Pal.timberDark);
}

// ---------------------------------------------------------------- stage A

function openAltar(g: Geo, rng: Rng, level: number, fresh: Fresh): BuildingModel['core'] {
  const stone = vary(Pal.fieldstone, 0.07, rng.next());
  const extra = rng.fork(2);
  // The canopy: four posts round the altar, ridge running to the front.
  const cz = -1.2, cw = 2.6, cd = 2.6, ch = 2.3, rise = 1.25;
  const ax = 0, az = -1.0, top = 0.95;

  // A pavement of flat stones under the canopy.
  g.part(() => {
    g.box(0, 0, cz, cw + 0.3, 0.05, cd + 0.4, tint(Pal.bayRock, 0.93), { surf: Surf.Stone });
    g.box(0, 0, cz + cd / 2 + 0.6, 1.3, 0.06, 0.7, tint(Pal.bayRock, 0.9), { surf: Surf.Stone });
  }, fresh(1));
  // The altar: rubble, a little tapered, under a capping of flat slabs.
  g.part(() => {
    g.box(ax, 0, az, 1.4, top - 0.1, 1.5, stone, { surf: Surf.Stone, taper: 0.92, grime: 0.9 });
    g.box(ax, top - 0.1, az, 1.45, 0.12, 1.55, tint(Pal.bayRock, 0.96), { surf: Surf.Stone });
  }, fresh(1));
  g.part(() => horns(g, ax, top + 0.02, az - 0.48, 0.62, Pal.whitewash), fresh(1));
  g.part(() => altarFire(g, ax, top + 0.02, az + 0.38), fresh(1));
  g.part(() => {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) column(g, sx * (cw / 2 - 0.1), 0, cz + sz * (cd / 2 - 0.1), ch, { style: 'post' });
    for (const sx of [-1, 1]) g.strut([sx * (cw / 2 - 0.1), ch - 0.05, cz - cd / 2 - 0.15], [sx * (cw / 2 - 0.1), ch - 0.05, cz + cd / 2 + 0.15], 0.12, Pal.timberDark, { surf: Surf.Wood });
  }, fresh(1));
  g.part(() => pitchedRoof(g, 0, ch, cz, cw, cd, rise, { ridge: 'z', kind: 'thatch', eaves: 0.4 }), fresh(1));
  // Offerings at the altar's foot, and firewood stacked against a post.
  g.part(() => {
    jar(g, -0.95, 0, 0.55, 1.2, extra, 'amphora');
    jar(g, 0.95, 0, 0.6, 0.9, extra, 'bowl');
  }, fresh(1));
  g.part(() => {
    for (let i = 0; i < 5; i++) g.strut([cw / 2 + 0.25, 0.07 + (i % 2) * 0.11, cz - 0.9 + i * 0.12], [cw / 2 + 0.3, 0.07 + (i % 2) * 0.11, cz + 0.2 + i * 0.12], 0.11, Pal.timber, { surf: Surf.Wood });
  }, fresh(1));

  if (level >= 2) {
    const more = rng.fork(3);
    // The precinct: a drystone wall round the lot, its gate to the front.
    g.part(() => drystone(g, [-4.35, 4.3], [-1.0, 4.3], 0, 1.0, more), fresh(2));
    g.part(() => drystone(g, [1.0, 4.3], [4.35, 4.3], 0, 1.0, more), fresh(2));
    g.part(() => drystone(g, [4.35, 4.3], [4.35, -4.35], 0, 1.0, more), fresh(2));
    g.part(() => drystone(g, [-4.35, -4.35], [-4.35, 4.3], 0, 1.0, more), fresh(2));
    g.part(() => drystone(g, [-4.35, -4.35], [4.35, -4.35], 0, 1.0, more), fresh(2));
    // The gateway: two upright stones and a lintel.
    g.part(() => {
      for (const s of [-1, 1]) g.box(s * 1.05, -0.1, 4.3, 0.45, 1.95, 0.5, vary(Pal.fieldstone, 0.06, more.next()), { surf: Surf.Stone, taper: 0.9, grime: 0.8 });
      g.box(0, 1.82, 4.3, 2.7, 0.24, 0.56, tint(Pal.fieldstone, 0.95), { surf: Surf.Stone });
      horns(g, 0, 2.06, 4.3, 0.4, Pal.whitewash);
    }, fresh(2));
    // An offering table of stone, set with bowls.
    g.part(() => {
      for (const s of [-1, 1]) g.box(2.6 + s * 0.55, 0, 1.3, 0.24, 0.66, 0.5, stone, { surf: Surf.Stone, grime: 0.7 });
      g.box(2.6, 0.66, 1.3, 1.6, 0.1, 0.8, tint(Pal.bayRock, 0.97), { surf: Surf.Stone });
      jar(g, 2.15, 0.76, 1.3, 0.7, more, 'bowl');
      jar(g, 2.65, 0.76, 1.25, 0.65, more, 'jar');
      jar(g, 3.1, 0.76, 1.35, 0.7, more, 'bowl');
      jar(g, 3.3, 0, 2.1, 1.25, more, 'amphora');
    }, fresh(2));
    // The sacred tree: an old olive at the back of the precinct.
    g.part(() => olive(g, -3.1, 0, -3.1, more.range(2.5, 2.7), more), fresh(2));
    g.part(() => {
      pithos(g, -3.5, 0, 1.6, 0.7, more);
      jar(g, -2.8, 0, 2.3, 0.9, more, 'bowl');
      g.box(-3.0, 0, 3.4, 1.4, 0.42, 0.45, tint(Pal.bayRock, 0.94), { surf: Surf.Stone, taper: 0.92 });
    }, fresh(2));
    return { x: 0, z: cz, w: cw + 0.9, d: cd + 0.9, h: ch + rise * 0.7 };
  }
  return { x: 0, z: cz, w: cw + 0.9, d: cd + 0.9, h: ch + rise * 0.7 };
}

// ---------------------------------------------------------------- stage B

function temple(g: Geo, rng: Rng, level: number, fresh: Fresh): BuildingModel['core'] {
  const white = vary(Pal.whitewash, 0.03, rng.next());
  const extra = rng.fork(2);
  // The platform: two broad steps of grey stone, room left on it for colonnades.
  const pz0 = -4.4, pz1 = 2.05, P = 0.5;
  // The temple: narrow, its porch and gable facing the street.
  const W = 3.6, x1 = W / 2, z0 = -4.0, zf = 1.0, zc = -0.4, H = 3.5, rise = 0.88, t = 0.38;
  const rz = (z0 + zf) / 2, RD = zf - z0;

  g.part(() => {
    g.box(0, -0.3, (pz0 + pz1) / 2, 7.6, 0.55, pz1 - pz0, Pal.ashlar, { surf: Surf.Stone, grime: 0.7 });
    g.box(0, 0.25, (pz0 + 0.2 + pz1 - 0.35) / 2, 7.0, P - 0.25, pz1 - 0.35 - pz0 - 0.2, tint(Pal.ashlar, 1.03), { surf: Surf.Stone });
  }, fresh(3));
  // The cella: grey stone base course, then whitewash.
  g.part(() => {
    g.box(0, P, (z0 + zc) / 2, W, 0.6, zc - z0, Pal.ashlar, { surf: Surf.Stone, grime: 0.5 });
    g.box(0, P + 0.6, (z0 + zc) / 2, W, H - P - 0.6, zc - z0, white, { surf: Surf.Plaster, grime: 0.3 });
  }, fresh(3));
  // The side walls run on to enclose the porch, ending in squared stone piers.
  g.part(() => {
    for (const s of [-1, 1]) {
      g.box(s * (x1 - t / 2), P, (zc + zf) / 2, t, 0.6, zf - zc, Pal.ashlar, { surf: Surf.Stone });
      g.box(s * (x1 - t / 2), P + 0.6, (zc + zf) / 2 - 0.15, t, H - P - 0.6, zf - zc - 0.3, white, { surf: Surf.Plaster, grime: 0.3 });
      g.box(s * (x1 - t / 2 - 0.02), P + 0.6, zf - 0.17, t + 0.06, H - P - 0.6, 0.34, Pal.ashlar, { surf: Surf.Stone });
    }
  }, fresh(3));
  // The door into the cella, at the back of the porch.
  g.part(() => {
    doorway(g, 0, P, zc, '+z', 1.05, 2.15, { frame: Pal.timberDark, leaf: Pal.seaBlue });
    g.box(0, P, zc + 0.35, 1.5, 0.06, 0.5, tint(Pal.ashlar, 0.94), { surf: Surf.Stone });
  }, fresh(3));
  // Two red columns between the ends of the walls, under a beam.
  g.part(() => {
    for (const s of [-1, 1]) column(g, s * 0.68, P, zf - 0.2, H - P - 0.2, { style: 'minoan', radius: 0.2 });
    g.box(0, H - 0.22, zf - 0.2, W, 0.24, 0.36, Pal.timberDark, { surf: Surf.Wood });
  }, fresh(3));
  g.part(() => pitchedRoof(g, 0, H, rz, W, RD, rise, { ridge: 'z', kind: 'tile', gable: white }), fresh(3));
  // Horns of consecration over the gable.
  g.part(() => horns(g, 0, H + rise + 0.14, zf + 0.08, 0.7, white), fresh(3));
  // Before the steps, the altar with its fire.
  g.part(() => {
    g.box(0, 0, 3.0, 1.3, 0.85, 0.95, Pal.ashlar, { surf: Surf.Stone, taper: 0.94, grime: 0.6 });
    g.box(0, 0.85, 3.0, 1.38, 0.12, 1.03, white, { surf: Surf.Plaster });
    g.box(0, 0.3, 3.0 + 0.48, 1.0, 0.12, 0.04, Pal.seaBlue, { surf: Surf.Plaster });
  }, fresh(3));
  g.part(() => altarFire(g, 0, 0.97, 3.0), fresh(3));
  // Offerings in the porch, and the dark cypresses behind.
  g.part(() => {
    for (const s of [-1, 1]) pithos(g, s * 1.15, P, zc + 0.5, 0.62, extra);
    jar(g, 0.85, 0, 3.75, 0.9, extra, 'bowl');
  }, fresh(3));
  g.part(() => {
    cypress(g, -4.1, 0, -3.9, extra.range(4.6, 5.2), extra);
    cypress(g, 4.15, 0, -4.0, extra.range(4.2, 4.8), extra);
  }, fresh(3));

  if (level >= 4) {
    const more = rng.fork(4);
    // A colonnade down each side, carrying a lean-to of tile against the walls.
    const cx = 3.05, zs = [-3.7, -2.5, -1.3, -0.1, 1.1];
    for (const s of [-1, 1]) {
      g.part(() => {
        g.box(s * cx, P, (z0 + zf) / 2 + 0.05, 0.62, 0.1, RD + 0.6, tint(Pal.ashlar, 0.96), { surf: Surf.Stone });
        for (const z of zs) column(g, s * cx, P + 0.1, z, 2.15, { style: 'minoan', radius: 0.17 });
        g.strut([s * cx, P + 2.33, z0 - 0.45], [s * cx, P + 2.33, zf + 0.35], 0.18, Pal.timberDark, { surf: Surf.Wood });
      }, fresh(4));
      g.part(() => {
        const inner = x1, outer = cx + 0.4;
        shedRoof(g, s * (inner + outer) / 2, rz + 0.08, outer - inner, RD + 0.8, H - 0.25, P + 2.5, s > 0 ? '+x' : '-x', 'tile');
      }, fresh(4));
    }
    // The painted gable: a sea-blue band, a red one, and a rosette.
    g.part(() => {
      g.box(0, H - 0.02, zf + 0.01, W, 0.14, 0.05, Pal.seaBlue, { surf: Surf.Plaster });
      g.box(0, H - 0.22, zf + 0.0, W + 0.02, 0.1, 0.05, Pal.madder, { surf: Surf.Plaster });
      discZ(g, 0, H + rise * 0.42, zf + 0.03, 0.26, Pal.madder, 0.04, Surf.Plaster);
      discZ(g, 0, H + rise * 0.42, zf + 0.06, 0.13, Pal.seaBlue, 0.04, Surf.Plaster);
      for (const s of [-1, 1]) discZ(g, s * 0.95, H + 0.3, zf + 0.03, 0.12, Pal.seaBlue, 0.04, Surf.Plaster);
    }, fresh(4));
    // The altar court: paved, with a low whitewashed wall and a gate to the street.
    g.part(() => g.box(0, 0, 3.25, 8.6, 0.05, 2.3, tint(Pal.ashlar, 1.02), { surf: Surf.Stone }), fresh(4));
    const lowWall = (ax: number, az: number, bx: number, bz: number): void => {
      const along = Math.abs(bx - ax) > Math.abs(bz - az), len = Math.hypot(bx - ax, bz - az);
      g.box((ax + bx) / 2, -0.1, (az + bz) / 2, along ? len : 0.32, 0.95, along ? 0.32 : len, white, { surf: Surf.Plaster, grime: 0.5 });
      g.box((ax + bx) / 2, 0.85, (az + bz) / 2, along ? len + 0.04 : 0.42, 0.09, along ? 0.42 : len + 0.04, Pal.ashlar, { surf: Surf.Stone });
    };
    g.part(() => {
      lowWall(-4.35, 4.35, -1.1, 4.35);
      lowWall(-4.35, 4.35, -4.35, 2.15);
    }, fresh(4));
    g.part(() => {
      lowWall(1.1, 4.35, 4.35, 4.35);
      lowWall(4.35, 4.35, 4.35, 2.15);
    }, fresh(4));
    g.part(() => fireBowl(g, -1.7, 0.05, 3.3, 1.05), fresh(4));
    g.part(() => fireBowl(g, 1.7, 0.05, 3.3, 1.05), fresh(4));
    g.part(() => {
      jar(g, -3.4, 0.05, 3.3, 1.3, more, 'amphora');
      jar(g, -3.0, 0.05, 3.7, 1.15, more, 'amphora');
      g.box(3.3, 0.05, 3.6, 1.3, 0.4, 0.42, Pal.ashlar, { surf: Surf.Stone });
      jar(g, 3.0, 0.45, 3.6, 0.7, more, 'bowl');
    }, fresh(4));
    return { x: 0, z: rz, w: 2 * cx + 0.9, d: RD + 1.0, h: H + rise };
  }
  return { x: 0, z: rz, w: W + 0.7, d: RD + 1.0, h: H + rise };
}
