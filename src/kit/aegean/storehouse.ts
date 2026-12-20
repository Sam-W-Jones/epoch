import { Rng } from '../../core/rng';
import { Geo, Surf } from '../geo';
import { freshness, stageOf, type BuildingModel, type Fresh } from '../model';
import { Pal, blend, tint, vary } from '../palette';
import { basket, doorway, jar, windowSlit } from '../parts';
import { column, drystone, pithoi, pithos, pitchedRoof, shedRoof } from './parts';

/**
 * The Aegean storehouse, levels 1–4.
 *
 *   1  jar store: pithoi under a thatched shelter          (stage A: fieldstone and thatch)
 *   2  + a second shelter, a drystone yard wall, more jars (stage A, adorned)
 *   3  magazine: a long whitewashed range, jars in its floor (stage B: whitewash and tile)
 *   4  + a second range, a paved court, the tally porch   (stage B, adorned)
 *
 * The front is +z. Odd levels rebuild; even levels add.
 */
export function buildStorehouse(level: number, seed: number, prevLevel: number): BuildingModel {
  const g = new Geo();
  const rng = new Rng(seed);
  const fresh = freshness(level, prevLevel);
  const core = stageOf(level) === 0 ? jarStore(g, rng, level, fresh) : magazine(g, rng, level, fresh);
  return { geometry: g.build(), core, partCount: g.partCount };
}

/** A flat round stone lid, as laid over the mouth of a pithos. */
function lid(g: Geo, x: number, y: number, z: number, r: number): void {
  g.cyl(x, y, z, r, r * 0.92, 0.07, 9, tint(Pal.bayRock, 0.9), { surf: Surf.Stone });
}

// ---------------------------------------------------------------- stage A

/** Timber posts and plates for an open shelter over w × d, ridge along `ridge`. */
function shelterFrame(g: Geo, cx: number, cz: number, w: number, d: number, h: number, ridge: 'x' | 'z', posts: number): void {
  const hw = w / 2 - 0.12, hd = d / 2 - 0.12;
  if (ridge === 'x') {
    for (const zz of [cz - hd, cz + hd]) {
      for (let i = 0; i < posts; i++) column(g, cx - hw + (2 * hw * i) / (posts - 1), 0, zz, h, { style: 'post' });
      g.strut([cx - hw - 0.2, h - 0.05, zz], [cx + hw + 0.2, h - 0.05, zz], 0.12, Pal.timberDark, { surf: Surf.Wood });
    }
  } else {
    for (const xx of [cx - hw, cx + hw]) {
      for (let i = 0; i < posts; i++) column(g, xx, 0, cz - hd + (2 * hd * i) / (posts - 1), h, { style: 'post' });
      g.strut([xx, h - 0.05, cz - hd - 0.2], [xx, h - 0.05, cz + hd + 0.2], 0.12, Pal.timberDark, { surf: Surf.Wood });
    }
  }
}

function jarStore(g: Geo, rng: Rng, level: number, fresh: Fresh): BuildingModel['core'] {
  const stone = vary(Pal.fieldstone, 0.07, rng.next());
  const extra = rng.fork(2);
  // The first shelter: long, along the back of the lot, ridge along x.
  const ax = -1.6, az = -2.6, aw = 5.0, ad = 2.6, ah = 1.95, arise = 1.45;

  // A floor of trodden earth and flat stones, and the low back wall.
  g.part(() => g.box(ax, 0, az, aw - 0.1, 0.05, ad - 0.1, tint(Pal.bayEarth, 0.95), { surf: Surf.Stone }), fresh(1));
  g.part(() => {
    g.box(ax, -0.2, az - ad / 2 + 0.12, aw + 0.1, 1.3, 0.5, stone, { surf: Surf.Stone, taper: [1, 0.8], grime: 0.9 });
    for (let i = 0; i < 5; i++) g.box(ax - 2.0 + i * 1.0 + rng.range(-0.15, 0.15), 1.08, az - ad / 2 + 0.12, rng.range(0.4, 0.6), 0.12, 0.34, vary(Pal.bayRock, 0.1, rng.next()), { surf: Surf.Stone, taper: 0.8 });
  }, fresh(1));
  g.part(() => shelterFrame(g, ax, az, aw, ad, ah, 'x', 4), fresh(1));
  g.part(() => pitchedRoof(g, ax, ah, az, aw, ad, arise, { ridge: 'x', kind: 'thatch' }), fresh(1));
  // The jars: a row of pithoi as tall as a man, lids on two of them.
  g.part(() => {
    pithoi(g, [ax - 1.85, az + 0.05], [ax + 1.85, az + 0.05], 0.05, 4, rng, 0.95);
    lid(g, ax - 1.85, 0.05 + 1.44 * 0.95 - 0.02, az + 0.05, 0.3);
    lid(g, ax + 0.62, 0.05 + 1.44 * 0.95 - 0.02, az + 0.05, 0.3);
  }, fresh(1));
  // Amphorae waiting in front of the shelter, and a dipper on a stand.
  g.part(() => {
    for (let i = 0; i < 4; i++) jar(g, ax - 1.6 + i * 0.5, 0, az + 2.05 + (i % 2) * 0.18, extra.range(1.15, 1.35), extra, 'amphora');
  }, fresh(1));
  g.part(() => {
    g.box(ax + 1.3, 0, az + 2.1, 0.55, 0.5, 0.55, tint(Pal.bayRock, 0.95), { surf: Surf.Stone, taper: 0.85 });
    jar(g, ax + 1.3, 0.5, az + 2.1, 0.7, extra, 'jar');
  }, fresh(1));
  g.part(() => {
    basket(g, ax + 2.2, 0, az + 2.8, 1.1, Pal.olive);
    basket(g, ax + 2.7, 0, az + 2.55, 0.9, Pal.barley);
    pithos(g, -0.6, 0, 0.55, 0.6, extra);
  }, fresh(1));

  if (level >= 2) {
    const more = rng.fork(3);
    // The second shelter, on the east, its ridge running toward the street.
    const bx = 3.0, bz = -1.4, bw = 2.4, bd = 4.0, bh = 1.85, brise = 1.25;
    g.part(() => {
      g.box(bx, 0, bz, bw - 0.1, 0.05, bd - 0.1, tint(Pal.bayEarth, 0.95), { surf: Surf.Stone });
      g.box(bx, -0.2, bz - bd / 2 + 0.12, bw, 1.15, 0.45, tint(stone, 0.97), { surf: Surf.Stone, taper: [1, 0.8], grime: 0.9 });
      shelterFrame(g, bx, bz, bw, bd, bh, 'z', 3);
    }, fresh(2));
    g.part(() => pitchedRoof(g, bx, bh, bz, bw, bd, brise, { ridge: 'z', kind: 'thatch', eaves: 0.34 }), fresh(2));
    g.part(() => {
      pithoi(g, [bx, bz - 1.25], [bx, bz + 1.15], 0.05, 3, more, 0.88);
      lid(g, bx, 0.05 + 1.44 * 0.88 - 0.02, bz + 1.15, 0.28);
    }, fresh(2));
    // A drystone wall round the yard, with a gap for the gate.
    g.part(() => drystone(g, [-4.35, 4.3], [-1.0, 4.3], 0, 0.85, more), fresh(2));
    g.part(() => drystone(g, [1.0, 4.3], [4.35, 4.3], 0, 0.85, more), fresh(2));
    g.part(() => drystone(g, [4.35, 4.3], [4.35, 1.3], 0, 0.85, more), fresh(2));
    g.part(() => drystone(g, [-4.35, 4.3], [-4.35, -0.4], 0, 0.85, more), fresh(2));
    // More jars along the west wall of the yard, and a stack of amphorae.
    g.part(() => pithoi(g, [-3.75, 0.9], [-3.75, 3.4], 0, 3, more, 0.85), fresh(2));
    g.part(() => {
      for (let i = 0; i < 5; i++) jar(g, 1.7 + (i % 3) * 0.45, 0, 2.6 + Math.floor(i / 3) * 0.5, more.range(1.1, 1.3), more, 'amphora');
      basket(g, 3.4, 0, 3.4, 1.0, Pal.saffron);
    }, fresh(2));
    return { x: -0.05, z: -1.75, w: 8.6, d: 4.9, h: bh + 0.9 };
  }
  return { x: ax, z: az, w: aw + 0.5, d: ad + 0.8, h: ah + arise * 0.6 };
}

// ---------------------------------------------------------------- stage B

function magazine(g: Geo, rng: Rng, level: number, fresh: Fresh): BuildingModel['core'] {
  const white = vary(Pal.whitewash, 0.03, rng.next());
  const paint = rng.pick([Pal.seaBlue, Pal.seaBlue, Pal.seaBlueDark]);
  const extra = rng.fork(2);
  // The range: long and narrow, along the back of the lot.
  const x0 = -4.2, x1 = 4.2, z0 = -4.25, z1 = -1.75;
  const L = x1 - x0, D = z1 - z0, cz = (z0 + z1) / 2, H = 2.9, rise = 0.62, floor = 0.55, t = 0.4;
  // The bays in the front wall, through which the jars show.
  const bays = [-0.7, 1.15, 3.0], bayW = 1.25, sill = floor, head = 2.05;

  // A base course of squared grey stone, solid: the jars are sunk into it.
  g.part(() => g.box(0, -0.3, cz, L + 0.16, floor + 0.3, D + 0.16, Pal.ashlar, { surf: Surf.Stone, grime: 0.6 }), fresh(3));
  // Whitewashed back and end walls.
  g.part(() => {
    g.box(0, floor, z0 + t / 2, L, H - floor, t, white, { surf: Surf.Plaster, grime: 0.35 });
    for (const s of [-1, 1]) g.box(s * (L / 2 - t / 2), floor, cz, t, H - floor, D, white, { surf: Surf.Plaster, grime: 0.35 });
  }, fresh(3));
  // The front wall, broken by three open bays under timber lintels.
  g.part(() => {
    const fz = z1 - t / 2;
    let from = x0;
    for (const b of bays) {
      const a = b - bayW / 2;
      g.box((from + a) / 2, floor, fz, a - from, H - floor, t, white, { surf: Surf.Plaster, grime: 0.35 });
      g.box(b, head, fz, bayW, H - head, t, white, { surf: Surf.Plaster });
      from = b + bayW / 2;
    }
    g.box((from + x1) / 2, floor, fz, x1 - from, H - floor, t, white, { surf: Surf.Plaster, grime: 0.35 });
  }, fresh(3));
  // Inside: the jars in two rows, sunk to their shoulders in the floor.
  const sunk = (s: number): number => floor - 0.92 * s;
  g.part(() => pithoi(g, [x0 + 0.75, z0 + 0.8], [x1 - 0.75, z0 + 0.8], sunk(0.85), 7, rng, 0.85), fresh(3));
  g.part(() => pithoi(g, [-0.95, z1 - 0.88], [3.25, z1 - 0.88], sunk(0.85), 5, rng, 0.85), fresh(3));
  // Lintels and sills painted sea blue, and a painted band under the eaves.
  g.part(() => {
    for (const b of bays) {
      g.box(b, head - 0.04, z1 + 0.02, bayW + 0.4, 0.18, 0.12, paint, { surf: Surf.Wood });
      g.box(b, sill - 0.04, z1 + 0.05, bayW + 0.2, 0.08, 0.22, tint(Pal.ashlar, 0.95), { surf: Surf.Stone });
    }
    g.box(0, H - 0.2, z1 + 0.01, L + 0.02, 0.12, 0.04, paint, { surf: Surf.Plaster });
  }, fresh(3));
  g.part(() => pitchedRoof(g, 0, H, cz, L, D, rise, { ridge: 'x', kind: 'tile', gable: white }), fresh(3));
  // The door, in the east end, up two steps from the street side.
  g.part(() => {
    doorway(g, x1, floor, cz + 0.1, '+x', 0.95, 1.85, { frame: paint });
    g.box(x1 + 0.13, 0, cz + 0.1, 0.2, floor - 0.08, 1.3, Pal.ashlar, { surf: Surf.Stone });
    g.box(x1 + 0.3, 0, cz + 0.1, 0.16, floor - 0.3, 1.3, tint(Pal.ashlar, 0.95), { surf: Surf.Stone });
  }, fresh(3));
  // A paved strip before the range, with more jars sunk in it to the shoulder.
  const sz = z1 + 0.75, sx0 = -1.5, sx1 = x1;
  g.part(() => {
    g.box((sx0 + sx1) / 2, 0, sz, sx1 - sx0, 0.06, 1.4, tint(Pal.ashlar, 0.94), { surf: Surf.Stone });
    g.box((sx0 + sx1) / 2, 0, sz + 0.72, sx1 - sx0, 0.12, 0.14, Pal.ashlar, { surf: Surf.Stone });
  }, fresh(3));
  g.part(() => {
    for (let i = 0; i < 5; i++) {
      const s = extra.range(0.86, 0.95), x = -0.9 + i * 1.15;
      pithos(g, x, 0.06 - 1.0 * s, sz, s, extra);
      if (i % 2 === 0) lid(g, x, 0.06 + 0.44 * s - 0.01, sz, 0.3 * s);
    }
  }, fresh(3));
  // Amphorae brought round from the door.
  g.part(() => {
    for (const [x, z] of [[3.2, 0.25], [3.65, 0.3], [3.4, 0.68]] as const) jar(g, x, 0, z, extra.range(1.2, 1.35), extra, 'amphora');
  }, fresh(3));

  if (level >= 4) {
    const more = rng.fork(4);
    // The second range, at right angles on the west, butting onto the first.
    const bx0 = -4.2, bx1 = -1.8, bz0 = z1, bz1 = 3.4, bcx = (bx0 + bx1) / 2, bcz = (bz0 + bz1) / 2, BW = bx1 - bx0, BD = bz1 - bz0, BH = 2.7;
    g.part(() => g.box(bcx, -0.3, bcz + 0.05, BW + 0.16, 0.85, BD + 0.1, Pal.ashlar, { surf: Surf.Stone, grime: 0.6 }), fresh(4));
    g.part(() => g.box(bcx, 0.55, bcz, BW, BH - 0.55, BD, tint(white, 0.985), { surf: Surf.Plaster, grime: 0.35 }), fresh(4));
    g.part(() => pitchedRoof(g, bcx, BH, bcz, BW, BD, 0.55, { ridge: 'z', kind: 'tile', gable: white, eaves: 0.28 }), fresh(4));
    g.part(() => {
      doorway(g, bcx, 0.55, bz1, '+z', 0.95, 1.85, { frame: Pal.timberDark, leaf: paint });
      g.box(bcx, 0, bz1 + 0.35, 1.3, 0.3, 0.6, Pal.ashlar, { surf: Surf.Stone });
      doorway(g, bx1, 0.55, 1.2, '+x', 0.9, 1.8, { frame: Pal.timberDark, leaf: paint });
      windowSlit(g, bx1, 1.6, -0.45, '+x', 0.45, 0.45);
      g.box(bx1 + 0.01, BH - 0.2, bcz, 0.04, 0.12, BD, paint, { surf: Surf.Plaster });
    }, fresh(4));
    // The court between the ranges, paved in pale stone, with a low wall to the street.
    g.part(() => g.box((bx1 + x1) / 2, 0, (sz + 0.79 + 4.3) / 2, x1 - bx1, 0.05, 4.3 - (sz + 0.79), tint(Pal.ashlar, 1.02), { surf: Surf.Stone }), fresh(4));
    const lowWall = (ax: number, az: number, bxw: number, bzw: number): void => {
      const along = Math.abs(bxw - ax) > Math.abs(bzw - az), len = Math.hypot(bxw - ax, bzw - az);
      g.box((ax + bxw) / 2, -0.1, (az + bzw) / 2, along ? len : 0.32, 0.85, along ? 0.32 : len, white, { surf: Surf.Plaster, grime: 0.5 });
      g.box((ax + bxw) / 2, 0.75, (az + bzw) / 2, along ? len + 0.04 : 0.42, 0.09, along ? 0.42 : len + 0.04, Pal.ashlar, { surf: Surf.Stone });
    };
    g.part(() => lowWall(-1.8, 4.35, 0.8, 4.35), fresh(4));
    g.part(() => {
      lowWall(2.2, 4.35, 4.35, 4.35);
      lowWall(4.35, 4.35, 4.35, 0.4);
    }, fresh(4));
    // The tally-keeper's porch against the west range: two red posts under a strip of tile.
    const px1 = -0.35, pz0 = 0.75, pz1 = 2.65;
    g.part(() => {
      for (const zz of [pz0, pz1]) column(g, px1, 0.05, zz, 1.95, { style: 'post', color: Pal.madder });
      g.strut([px1, 2.0, pz0 - 0.2], [px1, 2.0, pz1 + 0.2], 0.12, Pal.timberDark, { surf: Surf.Wood });
      shedRoof(g, (bx1 + px1 + 0.4) / 2, (pz0 + pz1) / 2, px1 + 0.4 - bx1, pz1 - pz0 + 0.6, 2.4, 2.12, '+x', 'tile');
    }, fresh(4));
    g.part(() => {
      // A stone bench against the wall, a table, and the clay tablets of the tally.
      g.box(bx1 + 0.25, 0.05, 2.25, 0.45, 0.42, 0.7, Pal.ashlar, { surf: Surf.Stone });
      g.box(-0.85, 0.05, 2.2, 0.7, 0.66, 0.5, tint(Pal.ashlar, 0.95), { surf: Surf.Stone, taper: 0.9 });
      const clay = blend(Pal.fieldstone, Pal.bayEarth, 0.5);
      for (let i = 0; i < 4; i++) g.box(-1.0 + (i % 2) * 0.3, 0.71 + Math.floor(i / 2) * 0.025, 2.12 + (i % 3) * 0.07, 0.24, 0.025, 0.16, vary(clay, 0.08, more.next()), { rotY: more.range(-0.2, 0.2) });
      g.box(bx1 + 0.25, 0.47, 2.3, 0.2, 0.02, 0.14, clay);
      jar(g, -1.2, 0.05, 0.4, 0.8, more, 'jar');
    }, fresh(4));
    // Goods brought in: amphorae and pithoi waiting on the court.
    g.part(() => {
      for (let i = 0; i < 5; i++) jar(g, 0.3 + i * 0.42, 0.05, 3.55 + (i % 2) * 0.3, more.range(1.15, 1.35), more, 'amphora');
      pithoi(g, [3.6, 1.6], [3.6, 3.4], 0.05, 2, more, 0.8);
    }, fresh(4));
    return { x: 0, z: (z0 + bz1) / 2, w: L + 0.4, d: bz1 - z0 + 0.3, h: H + rise };
  }
  return { x: 0, z: cz, w: L + 0.4, d: D + 0.4, h: H + rise };
}
