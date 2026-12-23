import type { Color } from 'three';
import { Rng } from '../../core/rng';
import { Geo, Surf } from '../geo';
import { Pal, tint, vary } from '../palette';
import { awning, balance, doorway, jar, jarCluster, ladder, sacks, wattleFence, windowSlit } from '../parts';
import { freshness, stageOf, type BuildingModel, type Fresh } from '../model';

/**
 * The storehouse, levels 1–4.
 *
 *   1  reed bins on a raised timber platform       (stage A)
 *   2  + a second platform, a fence, rows of jars  (stage A, adorned)
 *   3  a long vaulted mudbrick magazine            (stage B)
 *   4  + a second vault, a walled court, scales    (stage B, adorned)
 */
export function buildStorehouse(level: number, seed: number, prevLevel = 0): BuildingModel {
  const g = new Geo();
  const rng = new Rng(seed);
  const fresh = freshness(level, prevLevel);
  const core = stageOf(level) === 0 ? granary(g, rng, level, fresh) : magazine(g, rng, level, fresh);
  return { geometry: g.build(), core, partCount: g.partCount };
}

// ---------------------------------------------------------------- stage A

/** A timber deck on posts, standing on stone pads to keep out damp and rats. */
function platform(g: Geo, cx: number, cz: number, w: number, d: number, y: number): void {
  for (const sx of [-1, 0, 1]) {
    for (const sz of [-1, 1]) {
      const px = cx + sx * (w / 2 - 0.25), pz = cz + sz * (d / 2 - 0.25);
      g.cyl(px, -0.05, pz, 0.26, 0.22, 0.2, 7, Pal.limestone, { surf: Surf.Stone });
      g.strut([px, 0.12, pz], [px, y, pz], 0.16, Pal.timberDark);
    }
  }
  for (const sz of [-1, 1]) g.strut([cx - w / 2, y - 0.06, cz + sz * (d / 2 - 0.25)], [cx + w / 2, y - 0.06, cz + sz * (d / 2 - 0.25)], 0.14, Pal.timber);
  const planks = Math.round(w / 0.36);
  for (let i = 0; i < planks; i++) g.box(cx - w / 2 + (i + 0.5) * (w / planks), y, cz, w / planks - 0.03, 0.08, d, vary(Pal.timberLight, 0.14, (i * 0.37) % 1), { surf: Surf.Wood });
}

/** A reed grain bin with a thatched cap. */
function bin(g: Geo, x: number, y: number, z: number, r: number, h: number, col: Color): void {
  g.cyl(x, y, z, r, r * 0.94, h, 10, col, { surf: Surf.Reed, grime: 0.6, smooth: true });
  for (const t of [0.25, 0.7]) g.cyl(x, y + h * t, z, r * 1.03, r * 1.02, 0.09, 10, Pal.reedDark, { surf: Surf.Reed, noCaps: true });
  g.cyl(x, y + h - 0.02, z, r * 1.22, 0.04, h * 0.55, 10, Pal.thatch, { surf: Surf.Reed, smooth: true, noCaps: true });
  g.box(x, y + 0.12, z + r * 0.97, 0.3, 0.3, 0.08, Pal.doorDark);
}

function granary(g: Geo, rng: Rng, level: number, fresh: Fresh): BuildingModel['core'] {
  const ax = -1.7, az = -1.7, deck = 0.95;
  const reedCol = vary(Pal.reed, 0.1, rng.next());
  g.part(() => platform(g, ax, az, 3.8, 2.8, deck), fresh(1));
  g.part(() => bin(g, ax - 0.95, deck + 0.08, az, 0.82, 1.55, reedCol), fresh(1));
  g.part(() => bin(g, ax + 0.95, deck + 0.08, az, 0.82, 1.7, tint(reedCol, 0.95)), fresh(1));
  g.part(() => ladder(g, [ax + 0.2, 0, az + 2.3], [ax + 0.2, deck + 0.12, az + 1.42]), fresh(1));
  g.part(() => jarCluster(g, 1.4, 0, 0.6, 4, rng), fresh(1));
  g.part(() => sacks(g, -3.5, 0, 1.3, 5, rng), fresh(1));
  // A threshing basket and a wooden measure.
  g.part(() => {
    g.cyl(-0.9, 0, 1.9, 0.42, 0.5, 0.2, 9, Pal.reedDark, { surf: Surf.Reed });
    g.cyl(-0.9, 0.2, 1.9, 0.44, 0.2, 0.14, 9, Pal.barley);
    g.cyl(0.0, 0, 2.3, 0.2, 0.2, 0.34, 8, Pal.timberLight, { surf: Surf.Wood });
  }, fresh(1));

  if (level >= 2) {
    const more = rng.fork(3);
    const bx = 2.7, bz = -2.1;
    g.part(() => platform(g, bx, bz, 2.7, 2.6, deck), fresh(2));
    g.part(() => bin(g, bx, deck + 0.08, bz, 1.02, 1.9, tint(reedCol, 1.04)), fresh(2));
    g.part(() => wattleFence(g, [-4.5, 4.4], [-1.0, 4.4], 0, 0.9, more), fresh(2));
    g.part(() => wattleFence(g, [1.2, 4.4], [4.5, 4.4], 0, 0.9, more), fresh(2));
    g.part(() => wattleFence(g, [4.5, 4.4], [4.5, -0.2], 0, 0.9, more), fresh(2));
    g.part(() => {
      for (let i = 0; i < 5; i++) jar(g, -4.0 + i * 0.64, 0, 3.7, more.range(1.15, 1.45), more, i % 2 ? 'jar' : 'amphora');
    }, fresh(2));
    g.part(() => sacks(g, 3.3, 0, 2.6, 5, more), fresh(2));
    return { x: 0.3, z: -1.8, w: 7.9, d: 3.4, h: 3.6 };
  }
  return { x: ax, z: az, w: 4.2, d: 3.2, h: 3.5 };
}

// ---------------------------------------------------------------- stage B

/** One long store with a barrel vault, running along x. */
function vault(g: Geo, cx: number, cz: number, len: number, depth: number, wallH: number, rise: number, wall: Color, roof: Color): void {
  g.box(cx, 0, cz, len, wallH, depth, wall, { taper: [0.985, 0.96], surf: Surf.Brick, grime: 1 });
  const pts: [number, number][] = [];
  for (let i = 0; i <= 10; i++) {
    const a = (Math.PI * i) / 10;
    pts.push([Math.cos(a) * depth * 0.48, Math.sin(a) * rise]);
  }
  g.at(cx, wallH, cz, Math.PI / 2, () => g.extrude(pts, (-len * 0.985) / 2, (len * 0.985) / 2, roof, { surf: Surf.Plaster, grime: 0.35 }));
}

function magazine(g: Geo, rng: Rng, level: number, fresh: Fresh): BuildingModel['core'] {
  const len = 7.5, depth = 3.2, wallH = 2.15;
  const wall = vary(Pal.mudbrick, 0.07, rng.next());
  const roof = vary(Pal.mudbrickLight, 0.05, rng.next());
  const az = 0.4;
  const front = az + (depth / 2) * 0.975;

  g.part(() => g.box(0, -0.3, az, len + 0.4, 0.42, depth + 0.4, Pal.mudbrickDark, { surf: Surf.Brick }), fresh(3));
  g.part(() => vault(g, 0, az, len, depth, wallH, 1.25, wall, roof), fresh(3));
  // Buttresses along the front, and the vent slits that keep the grain dry.
  g.part(() => {
    for (const x of [-3.3, -2.1, -0.95, 0.95, 2.1, 3.3]) g.box(x, 0, front + 0.1, 0.46, wallH - 0.05, 0.3, tint(wall, 1.04), { surf: Surf.Brick, grime: 0.9, taper: [1, 0.7] });
  }, fresh(3));
  g.part(() => {
    doorway(g, 0, 0.2, front + 0.04, '+z', 1.15, 1.75, { leaf: Pal.timber });
    for (const x of [-2.7, -1.5, 1.5, 2.7]) windowSlit(g, x, 1.5, front + 0.02, '+z', 0.18, 0.36);
    windowSlit(g, (len / 2) * 0.99 + 0.02, 1.5, az, '+x', 0.2, 0.4);
  }, fresh(3));
  g.part(() => {
    g.box(0, 0, front + 0.75, 2.3, 0.2, 1.1, Pal.mudbrickDark, { surf: Surf.Brick });
    g.box(0, 0, front + 1.45, 1.9, 0.1, 0.5, Pal.mudbrickDark, { surf: Surf.Brick });
  }, fresh(3));
  g.part(() => {
    for (let i = 0; i < 4; i++) jar(g, -3.4 + i * 0.6, 0, front + 0.75, rng.range(1.2, 1.45), rng, 'amphora');
  }, fresh(3));
  g.part(() => sacks(g, 2.6, 0, front + 0.85, 5, rng), fresh(3));

  if (level >= 4) {
    const more = rng.fork(4);
    const bz = az - depth - 0.05;
    g.part(() => g.box(0, -0.3, bz, len + 0.4, 0.42, depth + 0.4, Pal.mudbrickDark, { surf: Surf.Brick }), fresh(4));
    g.part(() => vault(g, 0, bz, len, depth, wallH + 0.25, 1.35, tint(wall, 0.97), tint(roof, 1.03)), fresh(4));
    // A walled court for carts and tallying.
    const cw = 4.1, cz1 = 4.6, wallCol = tint(wall, 0.95);
    g.part(() => g.box((-cw - 1.0) / 2, 0, cz1, cw - 1.0, 1.2, 0.32, wallCol, { surf: Surf.Brick, grime: 1, taper: [1, 0.85] }), fresh(4));
    g.part(() => g.box((cw + 1.0) / 2, 0, cz1, cw - 1.0, 1.2, 0.32, wallCol, { surf: Surf.Brick, grime: 1, taper: [1, 0.85] }), fresh(4));
    g.part(() => g.box(cw - 0.16, 0, (front + cz1) / 2, 0.32, 1.2, cz1 - front, wallCol, { surf: Surf.Brick, grime: 1, taper: [0.85, 1] }), fresh(4));
    g.part(() => g.box(-cw + 0.16, 0, (front + cz1) / 2, 0.32, 1.2, cz1 - front, wallCol, { surf: Surf.Brick, grime: 1, taper: [0.85, 1] }), fresh(4));
    g.part(() => {
      awning(g, 2.5, 0, 3.4, 2.2, 1.7, 2.2, Pal.saffron, { stripes: Pal.wool, drop: 0.35 });
      balance(g, 2.5, 0, 3.4);
    }, fresh(4));
    g.part(() => jarCluster(g, -2.7, 0, 3.6, 5, more), fresh(4));
    return { x: 0, z: -1.2, w: len + 0.8, d: depth * 2 + 0.9, h: 3.8 };
  }
  return { x: 0, z: az, w: len + 0.7, d: depth + 0.7, h: 3.5 };
}
