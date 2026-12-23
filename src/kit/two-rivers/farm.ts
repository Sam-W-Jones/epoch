import { Rng } from '../../core/rng';
import { Geo, Surf } from '../geo';
import { Pal, tint, vary } from '../palette';
import { beamEnds, cart, cropRows, doorway, jarCluster, palm, parapet, sacks, slab, wattleFence, windowSlit } from '../parts';
import { freshness, stageOf, type BuildingModel, type Fresh } from '../model';

/**
 * The farm, levels 1–4. It fills its whole field plot.
 *
 *   1  a tilled plot and a reed shelter           (stage A)
 *   2  + the rest of the field, a ditch, a shaduf (stage A, adorned)
 *   3  mudbrick farmhouse and threshing floor     (stage B)
 *   4  + grain bins, a cart, palms on the ditch   (stage B, adorned)
 *
 * The yard sits in the back-left corner so the barley is what the camera sees.
 */
interface Rect { x0: number; x1: number; z0: number; z1: number }

export function buildFarm(level: number, seed: number, prevLevel = 0, size: { w: number; d: number } = { w: 18, d: 12 }): BuildingModel {
  const g = new Geo();
  const rng = new Rng(seed);
  const fresh = freshness(level, prevLevel);
  const stage = stageOf(level);
  const first = stage * 2 + 1;

  const hw = size.w / 2 - 0.4, hd = size.d / 2 - 0.4;
  const yard: Rect = { x0: -hw, x1: -hw + 5.6, z0: -hd, z1: Math.min(hd - 2.6, -hd + 5.4) };
  const main: Rect = { x0: yard.x1 + 0.5, x1: hw, z0: -hd, z1: hd - 1.0 };
  const rest: Rect = { x0: -hw, x1: yard.x1, z0: yard.z1 + 0.5, z1: hd - 1.0 };
  const ditchZ = hd - 0.4;
  const yx = (yard.x0 + yard.x1) / 2, yz = (yard.z0 + yard.z1) / 2;

  // The fields. A farmstead's barley stands riper and thicker.
  const ripe = stage === 0 ? 0.35 : 0.7;
  field(g, rng.fork(11), main, ripe, fresh(first));
  if (level >= 2) {
    field(g, rng.fork(12), rest, ripe, fresh(stage === 0 ? 2 : first));
    const since = stage === 0 ? 2 : first;
    // Irrigation: a ditch along the river side, a feeder between the fields, and a shaduf to fill them.
    g.part(() => {
      g.box(0, -0.03, ditchZ, hw * 2, 0.06, 0.42, Pal.waterShallow, { surf: Surf.Glazed });
      g.box(yard.x1 + 0.25, -0.03, (yard.z1 + ditchZ) / 2 + 0.2, 0.3, 0.06, ditchZ - yard.z1 - 0.4, Pal.waterShallow, { surf: Surf.Glazed });
    }, fresh(since));
    g.part(() => shaduf(g, hw - 1.6, ditchZ - 0.75), fresh(since));
  }

  const core = stage === 0 ? shelterYard(g, rng, yx, yz, level, fresh) : farmstead(g, rng, yard, level, fresh);
  return { geometry: g.build(), core, partCount: g.partCount, ...(stage === 1 ? { smoke: [[yx - 0.4, 3.1, yz - 0.5] as const] } : {}) };
}

function field(g: Geo, rng: Rng, r: Rect, ripe: number, animated: boolean): void {
  const w = r.x1 - r.x0, d = r.z1 - r.z0;
  if (w < 1.2 || d < 0.9) return;
  g.part(() => g.box((r.x0 + r.x1) / 2, -0.22, (r.z0 + r.z1) / 2, w, 0.27, d, Pal.soil, { grime: 0.6, noBottom: true }), animated);
  cropRows(g, { x0: r.x0 + 0.15, x1: r.x1 - 0.15, z0: r.z0 + 0.1, z1: r.z1 - 0.1 }, ripe, rng, (row) => g.part(row, animated));
}

/** A counterweighted pole for lifting water. */
function shaduf(g: Geo, x: number, z: number): void {
  for (const s of [-1, 1]) g.strut([x + s * 0.5, 0, z + 0.25], [x, 2.2, z], 0.1, Pal.timberDark);
  g.strut([x, 0, z - 0.6], [x, 2.2, z], 0.1, Pal.timberDark);
  g.strut([x - 1.5, 1.45, z - 0.5], [x + 1.9, 2.9, z + 0.55], 0.08, Pal.timber);
  g.cyl(x - 1.5, 1.15, z - 0.5, 0.3, 0.24, 0.5, 6, Pal.mudbrickDark);
  g.strut([x + 1.9, 2.9, z + 0.55], [x + 1.9, 0.9, z + 0.6], 0.03, Pal.wool);
  g.cyl(x + 1.9, 0.6, z + 0.6, 0.14, 0.2, 0.3, 7, Pal.timberLight, { surf: Surf.Wood });
}

// ---------------------------------------------------------------- stage A

function shelterYard(g: Geo, rng: Rng, yx: number, yz: number, level: number, fresh: Fresh): BuildingModel['core'] {
  const sx = yx - 0.7, sz = yz - 0.6;
  // An open reed shelter: tall posts in front, a roof falling to the back.
  g.part(() => {
    for (const [px, pz, ph] of [[-1.4, -1.1, 1.55], [1.4, -1.1, 1.55], [-1.4, 1.1, 2.2], [1.4, 1.1, 2.2]] as const) g.strut([sx + px, 0, sz + pz], [sx + px, ph, sz + pz], 0.12, Pal.timber);
  }, fresh(1));
  g.part(() => {
    slab(g, [sx - 1.7, 2.28, sz + 1.4], [sx + 1.7, 2.28, sz + 1.4], [sx + 1.7, 1.55, sz - 1.45], [sx - 1.7, 1.55, sz - 1.45], 0.16, vary(Pal.thatch, 0.08, rng.next()), Surf.Reed);
    g.box(sx, 0, sz - 1.12, 2.8, 1.2, 0.08, Pal.reedDark, { surf: Surf.Reed });
  }, fresh(1));
  g.part(() => {
    jarCluster(g, sx - 0.6, 0, sz - 0.3, 3, rng);
    g.box(sx + 0.7, 0, sz - 0.4, 1.1, 0.04, 1.5, tint(Pal.reed, 1.05), { surf: Surf.Reed });
    // A hoe and a sickle-pole against the post.
    g.strut([sx + 1.7, 0, sz + 1.3], [sx + 1.45, 1.9, sz + 1.15], 0.05, Pal.timberLight);
    g.box(sx + 1.72, 0.02, sz + 1.36, 0.28, 0.05, 0.14, Pal.bronze, { surf: Surf.Glazed });
  }, fresh(1));
  // A scarecrow out among the barley.
  g.part(() => {
    const cx = yx + 6.4, cz = yz + 1.2;
    g.strut([cx, 0, cz], [cx, 1.9, cz], 0.07, Pal.timber);
    g.strut([cx - 0.7, 1.4, cz], [cx + 0.7, 1.4, cz], 0.06, Pal.timber);
    g.box(cx, 0.85, cz, 0.6, 0.62, 0.1, Pal.madder, { surf: Surf.Cloth, taper: [1.25, 1] });
    g.box(cx, 1.62, cz, 0.3, 0.3, 0.3, Pal.reed, { surf: Surf.Reed });
  }, fresh(1));

  if (level >= 2) {
    const more = rng.fork(3);
    g.part(() => wattleFence(g, [yx - 2.6, yz + 2.5], [yx + 2.5, yz + 2.5], 0, 0.8, more), fresh(2));
    g.part(() => sacks(g, sx + 0.8, 0.04, sz - 0.3, 4, more), fresh(2));
    // A haystack.
    g.part(() => {
      g.cyl(yx + 1.7, 0, yz + 1.0, 0.95, 0.85, 0.7, 9, Pal.thatch, { surf: Surf.Reed, grime: 0.6 });
      g.cyl(yx + 1.7, 0.7, yz + 1.0, 0.95, 0.05, 1.0, 9, tint(Pal.thatch, 1.06), { surf: Surf.Reed, smooth: true, noCaps: true });
    }, fresh(2));
  }
  return { x: sx, z: sz, w: 3.8, d: 3.3, h: 2.3 };
}

// ---------------------------------------------------------------- stage B

function farmstead(g: Geo, rng: Rng, yard: Rect, level: number, fresh: Fresh): BuildingModel['core'] {
  const W = rng.range(4.1, 4.5), D = rng.range(3.3, 3.6), H = 2.9;
  const wall = vary(Pal.mudbrick, 0.08, rng.next());
  const cx = yard.x0 + W / 2 + 0.3, cz = yard.z0 + D / 2 + 0.2;
  const deck = H - 0.32, taper = 0.955;
  const frontZ = cz + (D / 2) * taper, rightX = cx + (W / 2) * taper;

  g.part(() => g.box(cx, -0.3, cz, W + 0.3, 0.42, D + 0.3, Pal.mudbrickDark, { surf: Surf.Brick }), fresh(3));
  g.part(() => g.box(cx, 0, cz, W, deck, D, wall, { taper, surf: Surf.Brick, grime: 1 }), fresh(3));
  g.part(() => {
    g.box(cx, deck, cz, W * taper - 0.5, 0.05, D * taper - 0.5, Pal.roofMud);
    parapet(g, cx, deck, cz, W * taper, D * taper, 0.32, 0.25, tint(wall, 1.06));
  }, fresh(3));
  g.part(() => beamEnds(g, cx - W / 2 + 0.6, cx + W / 2 - 0.6, deck - 0.25, frontZ, '+z', 5), fresh(3));
  g.part(() => {
    doorway(g, cx + 0.6, 0.08, frontZ + 0.04, '+z', 0.85, 1.85, { leaf: Pal.timber });
    windowSlit(g, cx - 1.0, 1.6, frontZ + 0.02, '+z', 0.3, 0.46);
    windowSlit(g, rightX + 0.02, 1.6, cz, '+x', 0.3, 0.46);
  }, fresh(3));

  // Threshing floor: a ring of packed clay with the day's grain heaped on it.
  const tx = yard.x1 - 1.6, tz = yard.z1 - 1.5;
  g.part(() => {
    g.cyl(tx, -0.02, tz, 1.55, 1.5, 0.09, 14, Pal.mudbrickLight, { surf: Surf.Plaster });
    g.cyl(tx + 0.2, 0.07, tz - 0.1, 0.62, 0.04, 0.5, 9, Pal.barley, { smooth: true, noCaps: true });
    g.strut([tx - 1.0, 0.08, tz + 0.7], [tx - 0.2, 0.12, tz + 1.3], 0.05, Pal.timberLight);
  }, fresh(3));
  g.part(() => jarCluster(g, cx + W / 2 + 0.6, 0, frontZ - 0.3, 3, rng), fresh(3));

  if (level >= 4) {
    const more = rng.fork(3);
    // Grain bins: tall clay silos with domed lids.
    const bx = cx - W / 2 + 0.9, bz = frontZ + 1.4;
    for (let i = 0; i < 2; i++) {
      g.part(() => {
        const x = bx + i * 1.75, h = 2.0 + i * 0.3;
        g.cyl(x, 0, bz, 0.78, 0.7, h, 10, vary(Pal.mudbrickLight, 0.06, more.next()), { surf: Surf.Plaster, grime: 0.8, smooth: true });
        g.lathe(x, h, bz, [[0.72, 0], [0.55, 0.3], [0.2, 0.5], [0.12, 0.56]], 10, Pal.mudbrick, { smooth: true });
        g.box(x, 0.25, bz + 0.74, 0.34, 0.34, 0.08, Pal.doorDark);
      }, fresh(4));
    }
    g.part(() => cart(g, yard.x1 - 1.4, 0, yard.z0 + 1.3, -0.25, more, { load: 'sacks' }), fresh(4));
    g.part(() => g.box((cx + W / 2 + yard.x1) / 2 + 0.2, 0, yard.z0 + 0.15, yard.x1 - cx - W / 2 - 0.4, 1.0, 0.3, tint(wall, 0.95), { surf: Surf.Brick, grime: 1, taper: [1, 0.85] }), fresh(4));
    // Date palms along the ditch.
    const hw = -yard.x0, hd = -yard.z0;
    for (const px of [-hw + 1.6, -hw * 0.3, hw * 0.35]) {
      g.part(() => palm(g, px + more.range(-0.5, 0.5), 0, hd + 0.15, more.range(3.4, 4.6), more), fresh(4));
    }
    return { x: cx + 0.4, z: cz + 0.9, w: W + 1.2, d: D + 2.4, h: H + 0.3 };
  }
  return { x: cx, z: cz, w: W + 0.7, d: D + 0.7, h: H + 0.3 };
}
