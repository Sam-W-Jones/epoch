import type { Mesh } from 'three';
import { fbm2 } from '../core/noise';
import { Rng } from '../core/rng';
import { plotDistance, type MapDef } from '../data/map';
import { Geo, Surf } from '../kit/geo';
import { kitMesh } from '../kit/material';
import { Pal, blend, vary } from '../kit/palette';
import { hearth, jarCluster, palm, poplar, reedBoat, reedClump, rock, shrub, tamarisk, tent } from '../kit/parts';

/**
 * Everything on a map that is there before the city and stays when it grows:
 * reeds, palms, the groves, scrub and stones, the founders' camp, the landing.
 * Nothing here ever stands on a plot or a road.
 */
export function buildDressing(map: MapDef): Mesh {
  const g = new Geo();
  const rng = new Rng(20261220);
  const S = map.slab;

  /** Distance to the nearest plot's edge (negative inside one). */
  const plotGap = (x: number, z: number): number => {
    let best = Infinity;
    for (const p of map.plots) best = Math.min(best, plotDistance(p, x, z));
    return best;
  };
  const clear = (x: number, z: number, margin: number): boolean =>
    plotGap(x, z) > 1.1 + margin && map.roadness(x, z) > 1.6 + margin * 0.4 && Math.hypot(x - map.camp.x, z - map.camp.z) > 4.5 + margin;
  const riverPlots = map.plots.filter((p) => p.kind === 'river');

  // ---- Reeds crowd both banks, but leave the fishing grounds and the landing open.
  for (let i = 0; i < 340; i++) {
    const x = rng.range(S.x0 + 0.8, S.x1 - 0.8);
    const side = rng.sign();
    const z = map.riverCentre(x) + side * (map.riverHalfWidth(x) + rng.range(-0.9, 1.5));
    if (z < S.z0 + 0.6 || z > S.z1 - 0.6) continue;
    if (side < 0 && riverPlots.some((p) => Math.abs(x - p.x) < p.w / 2 + 2.2)) continue;
    if (side < 0 && Math.abs(x - map.landing.x) < 3.4) continue;
    const y = map.heightAt(x, z);
    if (y < map.waterY - 0.5) continue;
    reedClump(g, x, Math.max(y, map.waterY - 0.1), z, rng, rng.range(0.8, 1.25));
  }

  // ---- Date palms: thick along the water, scattered through the valley.
  let planted = 0;
  for (let i = 0; i < 700 && planted < 64; i++) {
    const x = rng.range(S.x0 + 1.5, S.x1 - 1.5), z = rng.range(S.z0 + 1.5, S.z1 - 1.5);
    const d = map.riverDistance(x, z);
    if (d < 1.6 || map.heightAt(x, z) > 0.7) continue;
    const nearRiver = d < 6.5;
    if (!nearRiver && !rng.chance(0.12)) continue;
    if (!clear(x, z, nearRiver ? 0 : 0.6)) continue;
    palm(g, x, map.heightAt(x, z) - 0.1, z, rng.range(3.6, 6.4), rng);
    planted++;
  }

  // ---- The groves: poplar and tamarisk around the woodcutters' plots…
  const tree = (x: number, z: number): void => {
    const y = map.heightAt(x, z) - 0.1;
    if (rng.chance(0.68)) poplar(g, x, y, z, rng.range(4.6, 7.6), rng);
    else tamarisk(g, x, y, z, rng.range(2.8, 4.2), rng);
  };
  for (const p of map.plots) {
    if (p.kind !== 'grove') continue;
    let n = 0;
    for (let i = 0; i < 260 && n < 15; i++) {
      const x = p.x + rng.range(-p.w / 2 - 6.5, p.w / 2 + 6.5), z = p.z + rng.range(-p.d / 2 - 8, p.d / 2 + 1.5);
      if (x < S.x0 + 1.5 || x > S.x1 - 1.5 || z < S.z0 + 1.5) continue;
      if (plotGap(x, z) < 0.9 || map.roadness(x, z) < 1.9) continue;
      tree(x, z);
      n++;
    }
  }
  // …and a thinner belt along the foot of the hills.
  planted = 0;
  for (let i = 0; i < 500 && planted < 44; i++) {
    const x = rng.range(S.x0 + 1.5, S.x1 - 1.5), z = rng.range(S.z0 + 1.5, -28);
    if (!clear(x, z, 0.3)) continue;
    if (!rng.chance(0.35 + 0.65 * fbm2(x * 0.07, z * 0.07, 2, 17))) continue;
    tree(x, z);
    planted++;
  }

  // ---- Scrub and stones, mostly outside the town.
  for (let i = 0; i < 520; i++) {
    const x = rng.range(S.x0 + 0.8, S.x1 - 0.8), z = rng.range(S.z0 + 0.8, S.z1 - 0.8);
    if (map.riverDistance(x, z) < 1.2 || !clear(x, z, -0.5)) continue;
    const wild = 1 - map.townMask(x, z);
    if (!rng.chance(0.14 + 0.86 * wild)) continue;
    const y = map.heightAt(x, z);
    if (rng.chance(y > 0.8 ? 0.6 : 0.3)) rock(g, x, y, z, rng, rng.range(0.5, 1.6));
    else shrub(g, x, y, z, rng, rng.range(0.7, 1.5));
  }

  // ---- Tufts of dry grass and loose pebbles break up the open ground.
  for (let i = 0; i < 3000; i++) {
    const x = rng.range(S.x0 + 0.5, S.x1 - 0.5), z = rng.range(S.z0 + 0.5, S.z1 - 0.5);
    if (map.riverDistance(x, z) < 0.6 || map.roadness(x, z) < 1.15 || plotGap(x, z) < 0.3) continue;
    const wild = 1 - map.townMask(x, z) * 0.75;
    const patch = fbm2(x * 0.09 + 5, z * 0.09, 3, 61);
    if (!rng.chance(wild * (0.25 + 1.2 * Math.max(0, patch - 0.35)))) continue;
    const y = map.heightAt(x, z);
    if (rng.chance(0.22)) {
      g.box(x, y - 0.04, z, rng.range(0.1, 0.24), rng.range(0.07, 0.14), rng.range(0.1, 0.22), vary(Pal.limestone, 0.2, rng.next()), { taper: 0.7, rotY: rng.range(0, 3) });
    } else {
      const col = blend(Pal.dryGrass, Pal.grass, rng.next() * (map.riverDistance(x, z) < 7 ? 1 : 0.45));
      const blades = rng.int(3, 5);
      for (let b = 0; b < blades; b++) {
        const a = rng.range(0, Math.PI * 2), lean = rng.range(0.08, 0.22), h = rng.range(0.22, 0.5);
        const bx = x + rng.range(-0.1, 0.1), bz = z + rng.range(-0.1, 0.1);
        const wx = Math.cos(a + 1.57) * 0.05, wz = Math.sin(a + 1.57) * 0.05;
        g.quad([bx - wx, y, bz - wz], [bx + wx, y, bz + wz], [bx + Math.cos(a) * lean + wx * 0.2, y + h, bz + Math.sin(a) * lean + wz * 0.2], [bx + Math.cos(a) * lean - wx * 0.2, y + h, bz + Math.sin(a) * lean - wz * 0.2], col, Surf.Plain, true);
      }
    }
  }

  camp(g, map, rng);
  well(g, map.plaza.x + 2.6, map.heightAt(map.plaza.x + 2.6, map.plaza.z + 3.4), map.plaza.z + 3.4);
  landing(g, map, rng);

  return kitMesh(g.build());
}

/** The founders' camp: hide tents round a fire. It houses the first few families. */
function camp(g: Geo, map: MapDef, rng: Rng): void {
  const { x, z } = map.camp;
  const y = map.heightAt(x, z);
  tent(g, x - 2.0, y, z - 0.9, 0.55, rng);
  tent(g, x + 0.5, y, z - 1.9, -0.25, rng);
  tent(g, x + 2.7, y, z - 0.3, -1.0, rng);
  hearth(g, x + 0.3, y, z + 0.7, rng);
  jarCluster(g, x - 1.3, y, z + 1.3, 4, rng);
  // A log to sit on, and the founders' standard.
  g.strut([x + 1.0, y + 0.14, z + 1.7], [x + 2.3, y + 0.14, z + 1.5], 0.26, Pal.timber);
  g.strut([x - 3.2, y, z + 0.6], [x - 3.2, y + 3.4, z + 0.6], 0.09, Pal.timberDark);
  g.quad([x - 3.2, y + 2.4, z + 0.6], [x - 2.3, y + 2.55, z + 0.6], [x - 2.3, y + 3.25, z + 0.6], [x - 3.2, y + 3.3, z + 0.6], Pal.madder, Surf.Cloth, true);
}

/** A stone-lined well with a timber frame. */
function well(g: Geo, x: number, y: number, z: number): void {
  g.cyl(x, y, z, 0.95, 0.9, 0.7, 10, Pal.limestone, { surf: Surf.Stone, grime: 0.7 });
  g.cyl(x, y + 0.66, z, 0.66, 0.66, 0.05, 10, Pal.waterDeep, { surf: Surf.Glazed });
  for (const s of [-1, 1]) g.strut([x + s * 0.85, y, z], [x + s * 0.85, y + 2.0, z], 0.12, Pal.timberDark);
  g.strut([x - 1.0, y + 1.95, z], [x + 1.0, y + 1.95, z], 0.12, Pal.timber);
  g.strut([x, y + 1.9, z], [x, y + 1.1, z], 0.03, Pal.wool);
  g.cyl(x, y + 0.95, z, 0.13, 0.16, 0.2, 6, Pal.timberLight, { surf: Surf.Wood });
}

/** Where the river road meets the water: a short plank stage and two boats. */
function landing(g: Geo, map: MapDef, rng: Rng): void {
  const x = map.landing.x;
  const z0 = map.landing.z - 0.3, z1 = map.riverCentre(x) - map.riverHalfWidth(x) + 3.0;
  const deck = map.waterY + 0.55;
  for (let z = z0; z < z1; z += 0.34) {
    g.box(x + rng.range(-0.04, 0.04), deck, z + 0.16, 1.9 + rng.range(-0.1, 0.1), 0.07, 0.3, vary(Pal.timberLight, 0.16, rng.next()), { surf: Surf.Wood });
  }
  for (let z = z0 + 0.4; z < z1; z += 1.7) {
    for (const s of [-1, 1]) g.strut([x + s * 0.85, map.waterY - 1.5, z], [x + s * 0.85, deck + 0.35, z], 0.16, Pal.timberDark);
  }
  g.strut([x - 0.85, deck - 0.06, z0], [x - 0.85, deck - 0.06, z1], 0.1, Pal.timber);
  g.strut([x + 0.85, deck - 0.06, z0], [x + 0.85, deck - 0.06, z1], 0.1, Pal.timber);
  jarCluster(g, x + 0.5, deck + 0.07, z0 + 1.0, 3, rng);
  reedBoat(g, x + 2.4, map.waterY, z1 - 0.6, 0.35, rng);
  reedBoat(g, x - 2.7, map.waterY, z1 + 1.0, -0.5, rng);
}
