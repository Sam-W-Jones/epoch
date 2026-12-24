import { Rng } from '../../core/rng';
import { Geo, Surf, type V3 } from '../geo';
import { freshness, stageOf, type BuildingModel, type Fresh, type ModelSite } from '../model';
import { Pal, blend, tint, vary } from '../palette';
import { basket, cart, cropRows, doorway, jar, ladder, rock, windowSlit } from '../parts';
import { column, drystone, olive, pithoi, pitchedRoof } from './parts';

/**
 * The Aegean farm, levels 1–4. It fills its whole field plot, whatever its size.
 *
 *   1  barley plot: a walled field and a fieldstone hut     (stage A: fieldstone and thatch)
 *   2  + olives along the back, more barley, an oil press   (stage A, adorned)
 *   3  farmstead: tiled farmhouse, paved threshing floor   (stage B: whitewash and tile)
 *   4  + vine arbour, a row of pithoi, a cart               (stage B, adorned)
 *
 * The yard is on the left (−x) with its buildings at the back, the barley on
 * the right, and the olives along the back of the barley, so the crop is what
 * the camera sees and the trees do not hide it.
 */
interface Rect { x0: number; x1: number; z0: number; z1: number }
type Out = Pick<BuildingModel, 'core' | 'smoke' | 'lamp'>;

export function buildFarm(level: number, seed: number, prevLevel: number, site: Pick<ModelSite, 'w' | 'd' | 'ground'>): BuildingModel {
  const g = new Geo();
  const rng = new Rng(seed);
  const fresh = freshness(level, prevLevel);
  // Half the plot, less a margin, so nothing sits on its edge.
  const hw = site.w / 2 - 0.4, hd = site.d / 2 - 0.4;
  // On a town lot or a bank the plot is smaller than the farm was drawn for: what is placed by a constant is brought inside it.
  // On a field, in a wood, on a pit, and wherever the ground is not given, the farm is drawn exactly as it always was.
  const tight = site.ground === 'lot' || site.ground === 'river';
  const out = stageOf(level) === 0 ? barleyPlot(g, rng, level, fresh, hw, hd) : farmstead(g, rng, level, fresh, hw, hd, tight ? site.w / 2 - OLIVE_REACH : undefined);
  return { geometry: g.build(), partCount: g.partCount, ...out };
}

/** Tilled red earth under rows of barley; every row is a part. */
function field(g: Geo, rng: Rng, r: Rect, ripe: number, animated: boolean): void {
  const w = r.x1 - r.x0, d = r.z1 - r.z0;
  if (w < 1.2 || d < 0.9) return;
  g.part(() => g.box((r.x0 + r.x1) / 2, -0.22, (r.z0 + r.z1) / 2, w, 0.27, d, blend(Pal.bayEarth, Pal.soil, 0.45), { grime: 0.6, noBottom: true }), animated);
  cropRows(g, { x0: r.x0 + 0.15, x1: r.x1 - 0.15, z0: r.z0 + 0.1, z1: r.z1 - 0.1 }, ripe, rng, (row) => g.part(row, animated));
}

/** How far an olive's crown reaches from its trunk, for keeping it inside a small plot. */
const OLIVE_REACH = 1.1;

/**
 * A row of olive trees along x, each its own part. With a `bound`, no trunk stands past it; a tree that has to be
 * moved in, and would then stand on top of one that did not move, is left off whole (its random draws are still taken).
 */
function oliveRow(g: Geo, rng: Rng, x0: number, x1: number, z: number, animated: boolean, bound?: number): void {
  const n = Math.max(2, Math.floor((x1 - x0) / 2.6) + 1);
  const xs = Array.from({ length: n }, (_, i) => x0 + ((x1 - x0) * i) / (n - 1));
  const moved = (x: number): boolean => bound !== undefined && Math.abs(x) > bound;
  for (let i = 0; i < n; i++) {
    const x = xs[i] as number;
    const crowded = moved(x) && xs.some((o) => !moved(o) && Math.abs(o - Math.min(bound as number, Math.max(-(bound as number), x))) < 1.0);
    g.part(() => {
      const jx = rng.range(-0.2, 0.2), jz = rng.range(-0.12, 0.12), height = rng.range(2.3, 2.65);
      if (crowded) return;
      const px = x + jx;
      olive(g, bound === undefined ? px : Math.min(bound, Math.max(-bound, px)), 0, z + jz, height, rng);
    }, animated);
  }
}

// ---------------------------------------------------------------- stage A

function barleyPlot(g: Geo, rng: Rng, level: number, fresh: Fresh, hw: number, hd: number): Out {
  const X0 = -hw, Z0 = -hd;
  const yardX1 = X0 + 5.6, gateX = yardX1 + 0.25;
  const wallZ = hd - 0.22, wallX = hw - 0.22;

  // The barley, on the right, in front of the strip the olives will take.
  field(g, rng.fork(11), { x0: yardX1 + 0.5, x1: hw - 0.7, z0: Z0 + 2.6, z1: hd - 0.85 }, 0.35, fresh(1));

  // The field hut: fieldstone under a steep thatch, its door in the gable facing the field.
  const W = rng.range(2.9, 3.1), L = rng.range(3.3, 3.5), H = rng.range(1.72, 1.85), rise = rng.range(1.5, 1.65);
  const stone = vary(Pal.fieldstone, 0.07, rng.next());
  const cx = X0 + 2.0, cz = Z0 + 2.1;
  const z1 = cz + L / 2, x1 = cx + W / 2;
  g.part(() => {
    g.box(cx, -0.25, cz, W + 0.3, 0.5, L + 0.3, Pal.fieldstoneDark, { surf: Surf.Stone });
    g.box(cx, 0.2, cz, W, H - 0.2, L, stone, { surf: Surf.Stone, taper: 0.96, grime: 0.9 });
  }, fresh(1));
  g.part(() => pitchedRoof(g, cx, H, cz, W * 0.96, L * 0.96, rise, { kind: 'thatch', gable: tint(Pal.reedDark, 0.92), gableSurf: Surf.Reed }), fresh(1));
  g.part(() => {
    doorway(g, cx, 0, z1 - 0.03, '+z', 0.85, 1.42, { frame: Pal.timberDark, glow: true });
    g.box(cx, 0, z1 + 0.45, 1.2, 0.07, 0.7, tint(Pal.bayRock, 0.92), { surf: Surf.Stone });
  }, fresh(1));
  // By the door: a stone to sit on, a jar, a basket of grain, a hoe against the wall.
  g.part(() => {
    g.box(cx - 0.95, 0, z1 + 0.42, 0.65, 0.34, 0.42, tint(Pal.bayRock, 0.95), { surf: Surf.Stone, taper: 0.85 });
    jar(g, x1 + 0.35, 0, z1 - 0.25, 1.0, rng);
    basket(g, x1 + 0.4, 0, z1 + 0.42, 0.9, Pal.barley);
    g.strut([cx + 0.78, 0.02, z1 + 0.32], [cx + 0.95, 1.4, z1 + 0.06], 0.05, Pal.timberLight);
    g.box(cx + 0.76, 0, z1 + 0.36, 0.14, 0.05, 0.28, Pal.bronze, { surf: Surf.Glazed });
  }, fresh(1));

  // The drystone wall along the front, with a gap for the gate, and down the right side.
  g.part(() => drystone(g, [X0 + 0.3, wallZ], [gateX - 0.7, wallZ], 0, 0.75, rng), fresh(1));
  g.part(() => {
    drystone(g, [gateX + 0.7, wallZ], [wallX, wallZ], 0, 0.75, rng);
    for (const s of [-1, 1]) g.box(gateX + s * 0.72, -0.08, wallZ, 0.5, 1.05, 0.5, tint(Pal.fieldstone, 0.95), { surf: Surf.Stone, taper: 0.85, grime: 0.6 });
  }, fresh(1));
  g.part(() => drystone(g, [wallX, wallZ - 0.35], [wallX, Z0 + 0.3], 0, 0.75, rng), fresh(1));
  // The stones picked off the field, heaped in the back corner.
  g.part(() => {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      rock(g, hw - 1.4 + Math.cos(a) * 0.45, 0, Z0 + 0.9 + Math.sin(a) * 0.35, rng, 0.6);
    }
    rock(g, hw - 1.4, 0.25, Z0 + 0.9, rng, 0.55);
  }, fresh(1));

  if (level >= 2) {
    const more = rng.fork(3);
    // More of the field under crop: the strip in front of the hut.
    field(g, rng.fork(12), { x0: X0 + 0.4, x1: yardX1, z0: Z0 + 4.7, z1: hd - 0.85 }, 0.35, fresh(2));
    // Olives down the back of the field.
    const ox0 = yardX1 + 1.5;
    oliveRow(g, more, ox0, hw - 2.7, Z0 + 1.3, fresh(2));
    press(g, more, X0 + 4.75, Z0 + 1.6, Z0, fresh(2));
    // A ladder into the first tree, and the picking baskets under it.
    g.part(() => {
      ladder(g, [ox0 + 0.9, 0, Z0 + 2.35], [ox0 + 0.35, 1.85, Z0 + 1.55], 0.42);
      basket(g, ox0 + 1.35, 0, Z0 + 2.2, 0.85, Pal.oliveLeafDark);
      basket(g, ox0 - 0.6, 0, Z0 + 2.25, 0.8, tint(Pal.pitch, 1.4));
    }, fresh(2));
  }

  return {
    core: { x: cx, z: cz, w: W + 0.8, d: L + 0.8, h: H + rise * 0.6 },
    smoke: [[cx, H + rise + 0.2, cz - 0.3]],
    lamp: [cx, 0.9, z1 + 0.35],
  };
}

/**
 * A lever press for oil: a stone bed with the pulp heaped on it in baskets,
 * and a long beam socketed between two posts, pulled down by hanging stones.
 * The beam runs along z from the posts at the back to the weights in front.
 */
function press(g: Geo, rng: Rng, px: number, bz: number, Z0: number, animated: boolean): void {
  const postZ = Z0 + 0.55, endZ = Z0 + 2.95;
  const beamAt = (z: number): number => 1.32 - (0.32 * (z - (Z0 + 0.35))) / (endZ + 0.05 - (Z0 + 0.35));
  g.part(() => {
    g.cyl(px, -0.05, bz, 0.66, 0.62, 0.45, 12, tint(Pal.bayRock, 0.94), { surf: Surf.Stone, grime: 0.6 });
    g.cyl(px, 0.4, bz, 0.52, 0.52, 0.02, 12, tint(Pal.oliveLeafDark, 0.6), { surf: Surf.Glazed });
    // The spout, and the jar that catches the oil.
    g.box(px + 0.72, 0.3, bz, 0.3, 0.08, 0.14, tint(Pal.bayRock, 0.88), { surf: Surf.Stone });
    jar(g, px + 0.98, 0, bz, 0.55, rng);
  }, animated);
  g.part(() => {
    for (let i = 0; i < 3; i++) g.cyl(px, 0.4 + i * 0.13, bz, 0.4 - i * 0.02, 0.38 - i * 0.02, 0.12, 9, vary(Pal.reedDark, 0.08, rng.next()), { surf: Surf.Reed });
    g.box(px, 0.79, bz, 0.8, 0.06, 0.8, Pal.timberLight, { surf: Surf.Wood });
    const under = beamAt(bz) - 0.11;
    g.box(px, 0.85, bz, 0.3, under - 0.85, 0.3, Pal.timber, { surf: Surf.Wood });
  }, animated);
  g.part(() => {
    for (const s of [-1, 1]) column(g, px + s * 0.21, 0, postZ, 1.75, { style: 'post', radius: 0.1 });
    g.strut([px - 0.3, 1.55, postZ], [px + 0.3, 1.55, postZ], 0.09, Pal.timberDark);
    g.strut([px, beamAt(Z0 + 0.35), Z0 + 0.35], [px, beamAt(endZ + 0.05), endZ + 0.05], 0.22, Pal.timber);
  }, animated);
  // The weights: a stone slung from the end of the beam, and a spare one on the ground.
  g.part(() => {
    const top = beamAt(endZ) - 0.11;
    for (const s of [-1, 1]) g.strut([px + s * 0.08, top, endZ], [px + s * 0.2, 0.66, endZ], 0.03, tint(Pal.wool, 0.8));
    g.box(px, 0.18, endZ, 0.6, 0.5, 0.55, vary(Pal.fieldstone, 0.08, rng.next()), { surf: Surf.Stone, taper: 0.8, grime: 0.4 });
    g.box(px + 0.62, 0, endZ + 0.25, 0.5, 0.4, 0.45, vary(Pal.fieldstoneDark, 0.08, rng.next()), { surf: Surf.Stone, taper: 0.75, grime: 0.6 });
    jar(g, px + 0.72, 0, Z0 + 0.5, 1.0, rng, 'amphora');
    jar(g, px - 0.62, 0, Z0 + 0.45, 0.95, rng, 'amphora');
  }, animated);
}

// ---------------------------------------------------------------- stage B

function farmstead(g: Geo, rng: Rng, level: number, fresh: Fresh, hw: number, hd: number, bound?: number): Out {
  const X0 = -hw, Z0 = -hd;
  const yardX1 = X0 + 7.4;
  const wallZ = hd - 0.22, wallX = hw - 0.22;

  // The barley, riper and thicker, the olives behind it, and the wall round them.
  field(g, rng.fork(11), { x0: yardX1 + 0.5, x1: hw - 0.7, z0: Z0 + 2.6, z1: hd - 0.85 }, 0.7, fresh(3));
  oliveRow(g, rng.fork(13), yardX1 + 1.6, hw - 1.9, Z0 + 1.3, fresh(3), bound);
  const walls = rng.fork(14);
  g.part(() => drystone(g, [yardX1 + 0.2, wallZ], [wallX, wallZ], 0, 0.8, walls), fresh(3));
  g.part(() => drystone(g, [wallX, wallZ - 0.35], [wallX, Z0 + 0.3], 0, 0.8, walls), fresh(3));

  // The farmhouse: a course of squared stone, whitewash, a low roof of tile.
  const W = rng.range(4.3, 4.5), D = rng.range(3.3, 3.45), H = rng.range(2.75, 2.9), rise = rng.range(0.78, 0.86);
  const white = vary(Pal.whitewash, 0.03, rng.next());
  const paint = rng.pick([Pal.seaBlue, Pal.seaBlue, Pal.seaBlueDark]);
  const extra = rng.fork(2);
  const cx = X0 + 0.3 + W / 2, cz = Z0 + 0.45 + D / 2;
  const x1 = cx + W / 2, z1 = cz + D / 2;
  g.part(() => g.box(cx, -0.3, cz, W + 0.2, 0.85, D + 0.2, Pal.ashlar, { surf: Surf.Stone, grime: 0.6 }), fresh(3));
  g.part(() => g.box(cx, 0.55, cz, W, H - 0.55, D, white, { surf: Surf.Plaster, grime: 0.35 }), fresh(3));
  g.part(() => pitchedRoof(g, cx, H, cz, W, D, rise, { ridge: 'x', kind: 'tile', gable: white }), fresh(3));
  const doorX = cx + W * 0.15, winX = cx - W * 0.28;
  g.part(() => {
    doorway(g, doorX, 0, z1, '+z', 0.95, 1.9, { frame: Pal.timberDark, leaf: paint });
    g.box(doorX, 0, z1 + 0.42, 1.3, 0.1, 0.6, Pal.ashlar, { surf: Surf.Stone });
    windowSlit(g, winX, 1.25, z1, '+z', 0.6, 0.75);
    for (const s of [-1, 1]) g.box(winX + s * 0.47, 1.2, z1 + 0.04, 0.3, 0.85, 0.05, paint, { surf: Surf.Wood });
    windowSlit(g, x1, 1.3, cz, '+x', 0.55, 0.7);
    for (const s of [-1, 1]) g.box(x1 + 0.04, 1.25, cz + s * 0.44, 0.05, 0.8, 0.28, paint, { surf: Surf.Wood });
  }, fresh(3));
  // A stone bench under the window, amphorae by the door.
  g.part(() => {
    g.box(winX, 0, z1 + 0.3, 1.3, 0.4, 0.42, Pal.ashlar, { surf: Surf.Stone });
    jar(g, x1 - 0.35, 0, z1 + 0.28, 1.0, extra, 'amphora');
    jar(g, x1 - 0.85, 0, z1 + 0.25, 0.9, extra, 'amphora');
  }, fresh(3));

  // The threshing floor: a round of pale flags with a kerb, the day's grain heaped on it.
  const tx = X0 + 2.3, tz = (z1 + hd) / 2, tr = 1.45;
  g.part(() => {
    g.cyl(tx, -0.04, tz, tr, tr, 0.12, 16, tint(Pal.ashlar, 0.97), { surf: Surf.Stone });
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI;
      g.box(tx, 0.08, tz, tr * 1.96, 0.01, 0.035, tint(Pal.ashlar, 0.82), { rotY: a });
    }
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      g.box(tx + Math.cos(a) * (tr + 0.05), -0.06, tz + Math.sin(a) * (tr + 0.05), 0.5, 0.26, 0.16, vary(Pal.fieldstone, 0.1, extra.next()), { rotY: Math.PI / 2 - a, surf: Surf.Stone, taper: 0.85 });
    }
  }, fresh(3));
  g.part(() => {
    g.cyl(tx - 0.25, 0.08, tz - 0.2, 0.65, 0.04, 0.5, 9, Pal.barley, { smooth: true, noCaps: true });
    g.cyl(tx + 0.35, 0.08, tz + 0.3, 0.75, 0.6, 0.06, 9, tint(Pal.barley, 1.05));
    // The threshing sledge, studded with stones underneath, and a winnowing fork.
    g.at(tx + 0.55, 0.08, tz - 0.55, 0.5, () => {
      g.box(0, 0, 0, 1.2, 0.08, 0.6, Pal.timberLight, { surf: Surf.Wood });
      g.box(0.62, 0.05, 0, 0.12, 0.12, 0.6, Pal.timber, { surf: Surf.Wood });
    });
    g.strut([tx - 1.1, 0.08, tz + 0.6], [tx - 0.35, 0.16, tz + 1.15], 0.05, Pal.timberLight);
  }, fresh(3));

  if (level >= 4) {
    const more = rng.fork(4);
    // The vine arbour beside the house: painted posts, a frame of poles and the vine over it.
    const ax0 = X0 + 5.35, ax1 = X0 + 7.15, az0 = Z0 + 0.75, az1 = Z0 + 3.55, top = 2.3;
    g.part(() => {
      for (const x of [ax0, ax1]) for (const z of [az0, az1]) column(g, x, 0, z, top, { style: 'post', color: Pal.madder });
    }, fresh(4));
    g.part(() => {
      for (const x of [ax0, ax1]) g.strut([x, top + 0.05, az0 - 0.25], [x, top + 0.05, az1 + 0.25], 0.12, Pal.timberDark);
      const n = 7;
      for (let i = 0; i < n; i++) {
        const z = az0 - 0.1 + ((az1 - az0 + 0.2) * i) / (n - 1);
        g.strut([ax0 - 0.25, top + 0.15, z], [ax1 + 0.25, top + 0.15, z], 0.07, Pal.timber);
      }
    }, fresh(4));
    g.part(() => {
      // The stocks twisting up the front posts, and the leaves laid over the frame.
      for (const x of [ax0, ax1]) {
        g.strut([x + 0.18, 0, az1 + 0.12], [x + 0.1, 1.2, az1 + 0.2], 0.1, Pal.timberDark);
        g.strut([x + 0.1, 1.2, az1 + 0.2], [x + 0.16, top + 0.1, az1 + 0.1], 0.08, Pal.timberDark);
      }
      for (let i = 0; i < 14; i++) {
        const x = ax0 - 0.05 + more.range(0, ax1 - ax0 + 0.1), z = az0 + more.range(-0.1, az1 - az0 + 0.1);
        const s = more.range(0.4, 0.6);
        g.cyl(x, top + 0.12, z, s, s * 0.55, more.range(0.2, 0.3), 6, blend(Pal.vine, Pal.palmDark, more.next() * 0.5), { rotY: more.next() });
      }
      for (let i = 0; i < 6; i++) {
        const x = ax0 + more.range(0.2, ax1 - ax0 - 0.2), z = az0 + more.range(0.2, az1 - az0 - 0.2);
        g.box(x, top - 0.3, z, 0.14, 0.3, 0.14, tint(Pal.madder, 0.55), { taper: 0.4 });
      }
    }, fresh(4));
    // A table and a bench in the shade.
    g.part(() => {
      const mx = (ax0 + ax1) / 2, mz = (az0 + az1) / 2;
      g.box(mx, 0.7, mz, 0.8, 0.07, 1.5, Pal.timberLight, { surf: Surf.Wood });
      for (const s of [-1, 1]) g.box(mx, 0, mz + s * 0.55, 0.6, 0.7, 0.1, Pal.timber, { surf: Surf.Wood });
      g.box(mx - 0.75, 0, mz, 0.38, 0.42, 1.4, Pal.ashlar, { surf: Surf.Stone });
      jar(g, mx, 0.77, mz - 0.3, 0.55, more, 'amphora');
      jar(g, mx + 0.1, 0.77, mz + 0.35, 0.6, more, 'bowl');
    }, fresh(4));
    // Oil jars as tall as a man, in a row down the yard.
    g.part(() => {
      const pz0 = Z0 + 4.8, pz1 = hd - 0.6;
      const count = Math.min(5, Math.max(2, Math.floor((pz1 - pz0) / 1.0) + 1));
      pithoi(g, [X0 + 4.75, pz0], [X0 + 4.75, pz1], 0, count, more, 0.9);
    }, fresh(4));
    g.part(() => cart(g, X0 + 6.4, 0, hd - 2.5, -Math.PI / 2, more, { load: 'sacks' }), fresh(4));
  }

  const smoke: V3[] = [[cx - W * 0.25, H + rise + 0.25, cz]];
  return {
    core: { x: cx, z: cz, w: W + 0.6, d: D + 0.7, h: H + 0.4 },
    smoke,
    lamp: [doorX, 1.0, z1 + 0.35],
  };
}
