import type { Mesh } from 'three';
import { fbm2 } from '../../core/noise';
import { Rng } from '../../core/rng';
import { HIGH, ISLET, ROCK, STEP_X, STEP_Z, rockInside, shoreZ } from '../../data/heritages/aegean/map';
import { plotDistance, workGap, worldToPlot, type MapDef } from '../../data/map';
import { Geo, Surf } from '../geo';
import { kitMesh } from '../material';
import { Pal, blend, tint, vary } from '../palette';
import { logX, rock, shrub } from '../parts';
import { DECK, DECK_SIDE } from '../seat';
import { boat, cypress, olive, pine } from './parts';

/**
 * Everything on the bay that is there before the city and stays when it
 * grows: the walls that hold up the upper town, the great stair, pines on the
 * hills, olives beyond the wall, scrub and stones, the wrack along the tide
 * line. Nothing here ever stands on a plot, a road, or ground that a public
 * work will one day want. (The founders' camp is not here: it changes with the
 * epoch, so the scene owns it.)
 */
export function buildDressing(map: MapDef): Mesh {
  const g = new Geo();
  const rng = new Rng(20261221);
  const S = map.slab;

  /** Distance to the nearest plot's edge (negative inside one). A bank site claims the ground a terrace may one day cover. */
  const plotGap = (x: number, z: number): number => {
    let best = Infinity;
    for (const p of map.plots) {
      best = Math.min(best, plotDistance(p, x, z));
      if (p.kind !== 'river') continue;
      const [lx, lz] = worldToPlot(p, x, z);
      const ax = Math.abs(lx - p.cx) - p.w / 2 - DECK_SIDE, az = Math.abs(lz - p.cz - p.d / 2 - DECK / 2) - DECK / 2;
      best = Math.min(best, ax <= 0 && az <= 0 ? Math.max(ax, az) : Math.hypot(Math.max(ax, 0), Math.max(az, 0)));
    }
    return best;
  };
  /** Distance to the nearest public work or terrace, built or not. */
  const worksGap = (x: number, z: number): number => workGap(map, x, z);
  const clear = (x: number, z: number, margin: number): boolean =>
    plotGap(x, z) > 1.1 + margin && map.roadness(x, z) > 1.6 + margin * 0.4 && worksGap(x, z) > 0.9 + margin
    && Math.hypot(x - map.camp.x, z - map.camp.z) > 4.8 + margin && Math.hypot(x - map.halt.x, z - map.halt.z) > 6 + margin;
  const shorePlots = map.plots.filter((p) => p.kind === 'river');

  retaining(g, map, rng);
  greatStair(g, map, rng);

  // ---- Pines: thick round the woodcutters' plots…
  for (const p of map.plots) {
    if (p.kind !== 'grove') continue;
    let n = 0;
    for (let i = 0; i < 300 && n < 16; i++) {
      const x = p.x + rng.range(-p.w / 2 - 6.5, p.w / 2 + 6.5), z = p.z + rng.range(-p.d / 2 - 5.5, p.d / 2 + 2.5);
      if (x < S.x0 + 1.5 || x > S.x1 - 1.5 || z < S.z0 + 1.2) continue;
      if (plotGap(x, z) < 0.9 || map.roadness(x, z) < 1.9 || worksGap(x, z) < 1.6 || rockInside(x, z) > -1.5) continue;
      pine(g, x, map.heightAt(x, z) - 0.1, z, rng.range(4.4, 7.2), rng, rng.chance(0.3));
      n++;
    }
  }
  // …along the hills behind the town, and a few bent ones out on the headland.
  let planted = 0;
  for (let i = 0; i < 900 && planted < 58; i++) {
    const x = rng.range(S.x0 + 1.5, S.x1 - 1.5), z = rng.range(S.z0 + 1.2, -27);
    if (map.heightAt(x, z) < 1.3 || rockInside(x, z) > -1.5 || !clear(x, z, 0.3)) continue;
    if (!rng.chance(0.3 + 0.7 * fbm2(x * 0.07, z * 0.07, 2, 17))) continue;
    pine(g, x, map.heightAt(x, z) - 0.1, z, rng.range(4.0, 7.4), rng, rng.chance(0.35));
    planted++;
  }
  planted = 0;
  for (let i = 0; i < 400 && planted < 9; i++) {
    const x = rng.range(S.x0 + 1.5, -38), z = rng.range(11, S.z1 - 3);
    if (map.waterDistance(x, z) < 3 || !clear(x, z, 0.6)) continue;
    pine(g, x, map.heightAt(x, z) - 0.1, z, rng.range(3.6, 5.2), rng, true);
    planted++;
  }

  // ---- Olives: on the slopes that will one day be terraced, and among the fields.
  planted = 0;
  for (let i = 0; i < 900 && planted < 46; i++) {
    const x = rng.range(-6, S.x1 - 1.5), z = rng.range(-37, 21);
    const outside = x > 31, slope = z < -31.5 && x < 25;
    if (!outside && !slope) continue;
    if (map.waterDistance(x, z) < 5 || !clear(x, z, outside ? 0.2 : 0.5)) continue;
    if (!rng.chance(0.25 + 0.75 * fbm2(x * 0.08 + 9, z * 0.08, 2, 29))) continue;
    olive(g, x, map.heightAt(x, z) - 0.05, z, rng.range(2.3, 3.5), rng);
    planted++;
  }

  // ---- Cypresses: in ones and twos beside the road out of the city, and by the places of the dead.
  planted = 0;
  for (let i = 0; i < 500 && planted < 16; i++) {
    const x = rng.range(31, S.x1 - 1.5);
    const roadZ = -5 + ((x - 37) * 2) / 23;
    const z = roadZ + rng.sign() * rng.range(2.4, 3.6);
    if (!clear(x, z, 0.1)) continue;
    const h = rng.range(4.2, 6.6);
    cypress(g, x, map.heightAt(x, z) - 0.05, z, h, rng);
    if (rng.chance(0.5) && clear(x + 1.0, z + 0.3, 0)) cypress(g, x + 1.0, map.heightAt(x + 1.0, z + 0.3) - 0.05, z + 0.3, h * rng.range(0.7, 0.9), rng);
    planted++;
  }
  planted = 0;
  for (let i = 0; i < 300 && planted < 7; i++) {
    const x = rng.range(-58, -39), z = rng.range(17, 33);
    if (map.waterDistance(x, z) < 3 || !clear(x, z, 0.2) || worksGap(x, z) > 5) continue;
    cypress(g, x, map.heightAt(x, z) - 0.05, z, rng.range(3.8, 5.6), rng);
    planted++;
  }

  // ---- The faces of the rock: crags standing out of the slope, so it reads as stone and not as a bank.
  for (let i = 0; i < 2600; i++) {
    const x = rng.range(S.x0 + 0.6, -33), z = rng.range(S.z0 + 0.6, -9);
    const edge = rockInside(x, z);
    if (edge < -0.7 || edge > 1.3) continue;
    if (map.roadness(x, z) < 2.6 || plotGap(x, z) < 0.5 || !rng.chance(0.42)) continue;
    crag(g, x, map.heightAt(x, z), z, rng, rng.range(0.9, 1.9));
  }
  for (let i = 0; i < 60; i++) {
    const a = rng.range(0, Math.PI * 2), r = rng.range(1.7, ISLET.r - 0.9);
    const x = ISLET.x + Math.cos(a) * r, z = ISLET.z + Math.sin(a) * r;
    if (worksGap(x, z) < 0.5) continue;
    crag(g, x, map.heightAt(x, z), z, rng, rng.range(0.6, 1.2));
  }

  // ---- Boulders fallen from the rock lie along its foot.
  for (let i = 0; i < 700; i++) {
    const x = rng.range(S.x0 + 0.8, -30), z = rng.range(S.z0 + 0.8, -5);
    const edge = rockInside(x, z);
    if (edge > -0.9 || edge < -3.4) continue;
    if (plotGap(x, z) < 0.6 || map.roadness(x, z) < 1.5 || worksGap(x, z) < 0.5) continue;
    if (!rng.chance(0.3)) continue;
    rock(g, x, map.heightAt(x, z), z, rng, rng.range(0.9, 2.3));
  }

  // ---- Scrub and stones, mostly outside the town.
  for (let i = 0; i < 620; i++) {
    const x = rng.range(S.x0 + 0.8, S.x1 - 0.8), z = rng.range(S.z0 + 0.8, S.z1 - 0.8);
    if (map.waterDistance(x, z) < 3.2 || !clear(x, z, -0.5) || rockInside(x, z) > -0.8) continue;
    const wild = 1 - map.townMask(x, z);
    if (!rng.chance(0.1 + 0.9 * wild)) continue;
    const y = map.heightAt(x, z);
    if (rng.chance(y > 2.2 || x < -38 ? 0.6 : 0.35)) rock(g, x, y, z, rng, rng.range(0.5, 1.6));
    else shrub(g, x, y, z, rng, rng.range(0.7, 1.4));
  }

  // ---- Rocks in the shallows off the headland and round the islet.
  for (let i = 0; i < 260; i++) {
    const x = rng.range(S.x0 + 1, S.x1 - 1), z = rng.range(10, S.z1 - 1);
    const d = map.waterDistance(x, z);
    if (d > -0.3 || d < -3.2) continue;
    const nearIslet = Math.hypot(x - ISLET.x, z - ISLET.z) < ISLET.r + 3.4;
    if (!nearIslet && x > -34) continue;
    if (worksGap(x, z) < 1.2 || plotGap(x, z) < 12 && shorePlots.some((p) => Math.abs(x - p.x) < p.w / 2 + 1)) continue;
    if (!rng.chance(0.3)) continue;
    rock(g, x, Math.max(map.heightAt(x, z), map.waterY - 0.5), z, rng, rng.range(0.8, 2.0));
  }

  // ---- Tufts of dry grass and loose pebbles break up the open ground.
  for (let i = 0; i < 3200; i++) {
    const x = rng.range(S.x0 + 0.5, S.x1 - 0.5), z = rng.range(S.z0 + 0.5, S.z1 - 0.5);
    const d = map.waterDistance(x, z);
    if (d < 0.7 || map.roadness(x, z) < 1.15 || plotGap(x, z) < 0.3 || worksGap(x, z) < 0.25) continue;
    const beach = d < 4.6;
    const wild = 1 - map.townMask(x, z) * 0.8;
    const patch = fbm2(x * 0.09 + 5, z * 0.09, 3, 61);
    if (!rng.chance(beach ? 0.12 : wild * (0.25 + 1.2 * Math.max(0, patch - 0.35)))) continue;
    const y = map.heightAt(x, z);
    if (beach || rng.chance(0.3)) {
      g.box(x, y - 0.04, z, rng.range(0.1, 0.26), rng.range(0.07, 0.14), rng.range(0.1, 0.22), vary(beach ? Pal.bayRock : Pal.fieldstone, 0.2, rng.next()), { taper: 0.7, rotY: rng.range(0, 3) });
    } else {
      const col = blend(Pal.dryGrass, Pal.bayScrub, rng.next());
      const blades = rng.int(3, 5);
      for (let b = 0; b < blades; b++) {
        const a = rng.range(0, Math.PI * 2), lean = rng.range(0.08, 0.22), h = rng.range(0.2, 0.46);
        const bx = x + rng.range(-0.1, 0.1), bz = z + rng.range(-0.1, 0.1);
        const wx = Math.cos(a + 1.57) * 0.05, wz = Math.sin(a + 1.57) * 0.05;
        g.quad([bx - wx, y, bz - wz], [bx + wx, y, bz + wz], [bx + Math.cos(a) * lean + wx * 0.2, y + h, bz + Math.sin(a) * lean + wz * 0.2], [bx + Math.cos(a) * lean - wx * 0.2, y + h, bz + Math.sin(a) * lean - wz * 0.2], col, Surf.Plain, true);
      }
    }
  }

  // ---- The wrack: weed and driftwood left along the top of the tide.
  for (let x = S.x0 + 2; x < S.x1 - 2; x += rng.range(0.5, 1.3)) {
    if (shorePlots.some((p) => Math.abs(x - p.x) < p.w / 2 + DECK_SIDE + 0.8) || Math.abs(x - map.landing.x) < 1.8) continue;
    const z = shoreZ(x) - rng.range(0.7, 1.5);
    if (z > S.z1 - 1 || worksGap(x, z) < 0.4 || map.waterDistance(x, z) < 0.4) continue;
    const y = map.heightAt(x, z);
    if (rng.chance(0.82)) {
      g.box(x, y - 0.02, z, rng.range(0.35, 0.8), 0.05, rng.range(0.1, 0.2), vary(blend(Pal.oliveLeafDark, Pal.pitch, 0.45), 0.2, rng.next()), { rotY: rng.range(-0.5, 0.5), taper: 0.8 });
    } else {
      const a = rng.range(-0.6, 0.6), len = rng.range(0.6, 1.5);
      g.strut([x - Math.cos(a) * len / 2, y + 0.05, z - Math.sin(a) * len / 2], [x + Math.cos(a) * len / 2, y + 0.07, z + Math.sin(a) * len / 2], rng.range(0.07, 0.13), tint(Pal.wool, 0.82), { surf: Surf.Wood });
    }
  }

  landing(g, map, rng);

  // ---- One pine on the rock in the bay, if the lookout leaves it room.
  for (let i = 0; i < 40; i++) {
    const x = ISLET.x + rng.range(-2, 2), z = ISLET.z + rng.range(-2, 2);
    if (worksGap(x, z) < 1.4) continue;
    pine(g, x, map.heightAt(x, z) - 0.15, z, 3.4, rng, true);
    break;
  }

  return kitMesh(g.build());
}

/** A crag: a block of the living rock, split along its bedding, leaning out of a slope. */
function crag(g: Geo, x: number, y: number, z: number, rng: Rng, scale: number): void {
  const col = vary(rng.chance(0.4) ? Pal.bayRock : rng.chance(0.5) ? Pal.bayCliff : Pal.bayCrag, 0.1, rng.next());
  const w = scale * rng.range(0.9, 1.7), d = scale * rng.range(0.7, 1.3), h = scale * rng.range(0.8, 1.7);
  const rot = rng.range(-0.5, 0.5);
  g.box(x, y - h * 0.55, z, w, h, d, col, { surf: Surf.Plain, taper: [rng.range(0.6, 0.95), rng.range(0.6, 0.95)], rotY: rot, grime: 0.5 });
  if (rng.chance(0.55)) g.box(x + rng.range(-0.3, 0.3) * w, y + h * 0.3, z + rng.range(-0.3, 0.3) * d, w * 0.55, h * 0.4, d * 0.6, tint(col, 1.06), { surf: Surf.Plain, taper: 0.7, rotY: rot + rng.range(-0.4, 0.4) });
}

/**
 * The walls that hold up the upper town: one above the street, one above the
 * beach, and the sides of the two ramps that climb between the levels.
 */
function retaining(g: Geo, map: MapDef, rng: Rng): void {
  const top = HIGH + 0.03;
  /** One length of wall, standing where the ground on its low side is well below `to`. */
  const length = (x: number, z: number, w: number, d: number, from: number, to: number): void => {
    if (to - from < 0.3) return;
    const stone = vary(Pal.fieldstone, 0.08, rng.next());
    g.box(x, from - 0.45, z, w, to - from + 0.45 - 0.14, d, stone, { surf: Surf.Stone, grime: 0.8 });
    // A coping of flat stones.
    g.box(x, to - 0.14, z, w + 0.1, 0.14, d + 0.1, vary(tint(Pal.bayRock, 0.97), 0.06, rng.next()), { surf: Surf.Stone });
  };

  // Above the street, in two runs with the main road's ramp between them.
  for (const [z0, z1] of [[-41.4, -7.5], [-2.5, STEP_Z + 0.55]] as const) {
    const n = Math.round((z1 - z0) / 1.7);
    for (let i = 0; i < n; i++) {
      const z = z0 + ((i + 0.5) * (z1 - z0)) / n;
      length(STEP_X - 0.05, z, 1.15, (z1 - z0) / n, map.heightAt(STEP_X + 0.8, z), top);
    }
  }
  // Above the beach, with a gap where the lane comes down.
  for (const [x0, x1] of [[-36, -24.2], [-20.8, STEP_X - 0.6]] as const) {
    const n = Math.round((x1 - x0) / 1.7);
    for (let i = 0; i < n; i++) {
      const x = x0 + ((i + 0.5) * (x1 - x0)) / n;
      length(x, STEP_Z, (x1 - x0) / n, 1.25, map.heightAt(x, STEP_Z + 0.85), top);
    }
  }
  // The sides of the main road's ramp: a cutting at its head, a causeway at its foot.
  for (const s of [-1, 1]) {
    for (let x = -14.6; x < -10.8; x += 0.95) {
      const zs = -5 + s * 2.0;
      const ramp = map.heightAt(x, -5), side = map.heightAt(x, -5 + s * 2.8);
      length(x, zs, 0.96, 1.05, Math.min(ramp, side), Math.max(ramp, side) + 0.03);
    }
  }
  // And of the lane's, down to the beach.
  for (const s of [-1, 1]) {
    for (let z = 7.9; z < 13.4; z += 0.95) {
      const xs = -22.5 + s * 1.3;
      const ramp = map.heightAt(-22.5, z), side = map.heightAt(-22.5 + s * 2.1, z);
      length(xs, z, 0.85, 0.96, Math.min(ramp, side), Math.max(ramp, side) + 0.03);
    }
  }
}

/** The stair up the face of the rock: broad steps between two walls of fitted stone. */
function greatStair(g: Geo, map: MapDef, rng: Rng): void {
  const x = -47, tread = 0.44;
  for (let z = -6.3; z > -13.4; z -= tread) {
    const y = map.heightAt(x, z - tread / 2);
    g.box(x, y - 0.5, z - tread / 2, 3.2, 0.56, tread + 0.02, vary(tint(Pal.bayRock, 1.02), 0.05, rng.next()), { surf: Surf.Stone });
  }
  for (const s of [-1, 1]) {
    for (let z = -6.3; z > -13.6; z -= 0.88) {
      const zc = z - 0.44;
      const y = Math.min(ROCK, map.heightAt(x, zc - 0.44));
      const foot = Math.min(map.heightAt(x + s * 2.9, zc), y);
      g.box(x + s * 1.95, foot - 0.5, zc, 0.8, y + 0.5 - foot + 0.5, 0.9, vary(Pal.fieldstone, 0.07, rng.next()), { surf: Surf.Stone, grime: 0.7 });
      g.box(x + s * 1.95, y + 0.5, zc, 0.9, 0.12, 0.94, tint(Pal.bayRock, 0.98), { surf: Surf.Stone });
    }
    // A stone at the foot to mark it.
    g.box(x + s * 1.95, map.heightAt(x + s * 1.95, -5.8) - 0.2, -5.85, 0.7, 1.5, 0.6, tint(Pal.ashlar, 0.98), { surf: Surf.Stone, taper: 0.86 });
  }
}

/** Where the street meets the sea: rollers laid down the sand for hauling boats, and a skiff or two. */
function landing(g: Geo, map: MapDef, rng: Rng): void {
  const x = map.landing.x;
  const z1 = shoreZ(x) - 0.25;
  for (let z = map.landing.z + 0.5; z < z1; z += 0.72) {
    logX(g, x + rng.range(-0.08, 0.08), map.heightAt(x, z) - 0.02, z, 2.2 + rng.range(-0.15, 0.15), rng.range(0.07, 0.1), vary(Pal.timber, 0.14, rng.next()));
  }
  for (const s of [-1, 1]) {
    const px = x + s * 1.45, pz = map.landing.z + 1.1;
    g.cyl(px, map.heightAt(px, pz) - 0.3, pz, 0.12, 0.1, 1.15, 6, Pal.timberDark, { surf: Surf.Wood });
  }
  // The boats that were here before the city was: one by the landing, one along the west beach.
  for (const [bx, off, rot] of [[x + 2.4, 2.6, Math.PI + 0.3], [-23.2, 3.1, Math.PI - 0.4]] as const) {
    const bz = shoreZ(bx) - off;
    if (workGap(map, bx, bz) < 1.2) continue;
    boat(g, bx, map.heightAt(bx, bz), bz, rot, rng, { length: 3.4, mast: 'none', oars: 2 });
  }
}
