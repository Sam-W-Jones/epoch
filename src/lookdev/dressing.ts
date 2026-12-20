import type { Mesh } from 'three';
import { fbm2 } from '../core/noise';
import { Rng } from '../core/rng';
import { Geo, Surf } from '../kit/geo';
import { kitMesh } from '../kit/material';
import { Pal, blend, tint, vary } from '../kit/palette';
import { awning, jar, jarCluster, palm, reedClump, rock, shrub } from '../kit/parts';
import { FIELDS, GATE, JETTY, PLAZA, PLOTS, POTTERY, SLAB, WATER_Y, WELL, ZIGGURAT, heightAt, inField, riverCentre, riverDistance, riverHalfWidth, roadness, townMask } from './layout';

/**
 * Everything that makes the diorama feel lived in but never changes: palms,
 * reeds, fields, the jetty and its boats, market stalls, a well.
 */
export function buildDressing(): Mesh {
  const g = new Geo();
  const rng = new Rng(20261219);

  /** Is this spot free of buildings and roads? */
  const clear = (x: number, z: number, margin: number): boolean => {
    for (const p of PLOTS) if (Math.abs(x - p.x) < 5.6 + margin && Math.abs(z - p.z) < 5.6 + margin) return false;
    if (Math.abs(x - ZIGGURAT.x) < 11 + margin && Math.abs(z - ZIGGURAT.z) < 10.5 + margin) return false;
    if (x > ZIGGURAT.x && x < ZIGGURAT.x + 19 && Math.abs(z - ZIGGURAT.z) < 4.5 + margin) return false;
    if (Math.abs(x - GATE.x) < 4.5 + margin) return false;
    if (Math.abs(x - POTTERY.x) < 3.6 + margin && Math.abs(z - POTTERY.z) < 3.4 + margin) return false;
    if (Math.hypot(x - WELL.x, z - WELL.z) < 1.8 + margin) return false;
    if (roadness(x, z) < 1.5 + margin * 0.4) return false;
    if (inField(x, z, 0.8 + margin)) return false;
    // Keep the drill ground open.
    if (x > 18 && x < 40 && z > -19 && z < 1.5) return false;
    return true;
  };

  // ---- Fields: furrowed soil with rows of barley, ripening unevenly.
  for (const f of FIELDS) {
    const y = heightAt(f.x, f.z);
    g.box(f.x, y - 0.25, f.z, f.w, 0.31, f.d, Pal.soil, { grime: 0.6 });
    const rows = Math.floor(f.d / 0.62);
    for (let r = 0; r < rows; r++) {
      const z = f.z - f.d / 2 + 0.36 + r * 0.62;
      const tufts = Math.floor(f.w / 0.55);
      for (let t = 0; t < tufts; t++) {
        const x = f.x - f.w / 2 + 0.35 + t * 0.55 + rng.range(-0.08, 0.08);
        const ripeness = fbm2(x * 0.14, z * 0.3, 2, 91);
        const h = 0.3 + 0.42 * ripeness + rng.range(0, 0.1);
        g.box(x, y + 0.04, z + rng.range(-0.05, 0.05), 0.4, h, 0.28, blend(Pal.barleyGreen, Pal.barley, Math.min(1, ripeness * 1.5)), { taper: 0.55, grime: 0.7 });
      }
    }
    // An irrigation ditch along the river side.
    g.box(f.x, y - 0.02, f.z + f.d / 2 + 0.32, f.w, 0.05, 0.36, Pal.waterShallow, { surf: Surf.Glazed });
  }

  // ---- Reeds crowd both banks of the river.
  for (let i = 0; i < 230; i++) {
    const x = rng.range(SLAB.x0 + 0.8, SLAB.x1 - 0.8);
    const side = rng.sign();
    const z = riverCentre(x) + side * (riverHalfWidth(x) + rng.range(-0.9, 1.5));
    if (z < SLAB.z0 + 0.6 || z > SLAB.z1 - 0.6) continue;
    if (Math.abs(x - JETTY.x) < 2.2 && side < 0) continue;
    const y = heightAt(x, z);
    if (y < WATER_Y - 0.5) continue;
    reedClump(g, x, Math.max(y, WATER_Y - 0.1), z, rng, rng.range(0.8, 1.25));
  }

  // ---- Date palms: thick along the water, scattered through the town.
  let planted = 0;
  for (let i = 0; i < 400 && planted < 46; i++) {
    const x = rng.range(SLAB.x0 + 1.5, SLAB.x1 - 1.5), z = rng.range(SLAB.z0 + 1.5, SLAB.z1 - 1.5);
    const d = riverDistance(x, z);
    if (d < 1.6) continue;
    const nearRiver = d < 6.5;
    if (!nearRiver && !rng.chance(0.14)) continue;
    if (!clear(x, z, nearRiver ? 0 : 0.6)) continue;
    palm(g, x, heightAt(x, z) - 0.1, z, rng.range(3.6, 6.4), rng);
    planted++;
  }

  // ---- Scrub and stones, mostly outside the town.
  for (let i = 0; i < 260; i++) {
    const x = rng.range(SLAB.x0 + 0.8, SLAB.x1 - 0.8), z = rng.range(SLAB.z0 + 0.8, SLAB.z1 - 0.8);
    if (riverDistance(x, z) < 1.2 || !clear(x, z, -0.6)) continue;
    const wild = 1 - townMask(x, z);
    if (!rng.chance(0.18 + 0.82 * wild)) continue;
    const y = heightAt(x, z);
    if (rng.chance(0.3)) rock(g, x, y, z, rng, rng.range(0.5, 1.5));
    else shrub(g, x, y, z, rng, rng.range(0.7, 1.5));
  }

  // ---- Tufts of dry grass and loose pebbles break up the open ground.
  for (let i = 0; i < 1500; i++) {
    const x = rng.range(SLAB.x0 + 0.5, SLAB.x1 - 0.5), z = rng.range(SLAB.z0 + 0.5, SLAB.z1 - 0.5);
    if (riverDistance(x, z) < 0.6 || inField(x, z, 0.3) || roadness(x, z) < 1.15) continue;
    const wild = 1 - townMask(x, z) * 0.75;
    const patch = fbm2(x * 0.09 + 5, z * 0.09, 3, 61);
    if (!rng.chance(wild * (0.25 + 1.2 * Math.max(0, patch - 0.35)))) continue;
    const y = heightAt(x, z);
    if (rng.chance(0.22)) {
      g.box(x, y - 0.04, z, rng.range(0.1, 0.24), rng.range(0.07, 0.14), rng.range(0.1, 0.22), vary(Pal.limestone, 0.2, rng.next()), { taper: 0.7, rotY: rng.range(0, 3) });
    } else {
      const col = blend(Pal.dryGrass, Pal.grass, rng.next() * (riverDistance(x, z) < 7 ? 1 : 0.45));
      const blades = rng.int(3, 5);
      for (let b = 0; b < blades; b++) {
        const a = rng.range(0, Math.PI * 2), lean = rng.range(0.08, 0.22), h = rng.range(0.22, 0.5);
        const bx = x + rng.range(-0.1, 0.1), bz = z + rng.range(-0.1, 0.1);
        const wx = Math.cos(a + 1.57) * 0.05, wz = Math.sin(a + 1.57) * 0.05;
        g.quad([bx - wx, y, bz - wz], [bx + wx, y, bz + wz], [bx + Math.cos(a) * lean + wx * 0.2, y + h, bz + Math.sin(a) * lean + wz * 0.2], [bx + Math.cos(a) * lean - wx * 0.2, y + h, bz + Math.sin(a) * lean - wz * 0.2], col, Surf.Plain, true);
      }
    }
  }

  jetty(g, rng);
  market(g, rng);
  pottery(g, rng);
  well(g, WELL.x, WELL.z);

  return kitMesh(g.build());
}

/** A plank jetty with two reed boats. */
function jetty(g: Geo, rng: Rng): void {
  const x = JETTY.x;
  const z0 = JETTY.z - 0.6, z1 = riverCentre(x) - riverHalfWidth(x) + 3.4;
  const deck = WATER_Y + 0.55;
  for (let z = z0; z < z1; z += 0.34) {
    g.box(x + rng.range(-0.04, 0.04), deck, z + 0.16, 1.9 + rng.range(-0.1, 0.1), 0.07, 0.3, vary(Pal.timberLight, 0.16, rng.next()), { surf: Surf.Wood });
  }
  for (let z = z0 + 0.4; z < z1; z += 1.7) {
    for (const s of [-1, 1]) g.strut([x + s * 0.85, WATER_Y - 1.5, z], [x + s * 0.85, deck + 0.35, z], 0.16, Pal.timberDark);
  }
  g.strut([x - 0.85, deck - 0.06, z0], [x - 0.85, deck - 0.06, z1], 0.1, Pal.timber);
  g.strut([x + 0.85, deck - 0.06, z0], [x + 0.85, deck - 0.06, z1], 0.1, Pal.timber);
  jarCluster(g, x + 0.5, deck + 0.07, z0 + 1.0, 3, rng);

  reedBoat(g, x + 2.3, z1 - 1.2, 0.35, rng);
  reedBoat(g, x - 2.6, z1 + 0.6, -0.5, rng);
  reedBoat(g, 22, riverCentre(22) + 0.6, 1.45, rng);
}

/** A bundled-reed boat with upturned ends. */
function reedBoat(g: Geo, x: number, z: number, rotY: number, rng: Rng): void {
  const col = vary(Pal.reed, 0.1, rng.next());
  g.at(x, WATER_Y - 0.12, z, rotY, () => {
    g.box(0, 0, 0, 0.95, 0.36, 3.0, col, { surf: Surf.Reed, taper: [1.15, 1.0], grime: 0.6 });
    for (const s of [-1, 1]) {
      // Prow and stern: stacked, shrinking, rising sections.
      g.box(0, 0.06, s * 1.75, 0.8, 0.36, 0.9, col, { surf: Surf.Reed, taper: [0.85, 0.9] });
      g.box(0, 0.26, s * 2.25, 0.56, 0.4, 0.6, tint(col, 0.95), { surf: Surf.Reed, taper: [0.75, 0.8] });
      g.box(0, 0.56, s * 2.52, 0.34, 0.5, 0.36, tint(col, 0.9), { surf: Surf.Reed, taper: 0.5 });
    }
    for (const zz of [-1.0, 0, 1.0]) g.box(0, 0.3, zz, 1.0, 0.08, 0.1, Pal.reedDark, { surf: Surf.Reed });
    g.strut([0.2, 0.36, -1.2], [0.25, 0.5, 1.9], 0.05, Pal.timberLight);
    g.box(-0.1, 0.36, 0.3, 0.45, 0.22, 0.5, Pal.wool, { surf: Surf.Cloth, taper: 0.7 });
  });
}

/** Market stalls on the plaza. */
function market(g: Geo, rng: Rng): void {
  const stalls: [number, number, number, typeof Pal.madder][] = [
    [PLAZA.x + 3.4, PLAZA.z + 3.2, 0, Pal.madder],
    [PLAZA.x - 3.4, PLAZA.z + 3.3, 0, Pal.indigo],
    [PLAZA.x + 4.4, PLAZA.z - 2.9, Math.PI, Pal.saffron],
    [PLAZA.x + 11.6, PLAZA.z + 3.2, 0, Pal.olive],
  ];
  for (const [x, z, rot, cloth] of stalls) {
    g.at(x, heightAt(x, z), z, rot, () => {
      awning(g, 0, 0, 0, 2.4, 1.9, 2.1, cloth, { stripes: Pal.wool, drop: 0.45 });
      // Trestle table with goods.
      g.box(0, 0.62, 0.1, 2.0, 0.07, 0.8, Pal.timberLight, { surf: Surf.Wood });
      for (const s of [-1, 1]) g.box(s * 0.85, 0, 0.1, 0.1, 0.62, 0.7, Pal.timber, { surf: Surf.Wood });
      for (let i = 0; i < 5; i++) {
        const gx = -0.8 + i * 0.4;
        const kind = rng.int(0, 2);
        if (kind === 0) g.cyl(gx, 0.69, 0.1 + rng.range(-0.15, 0.15), 0.15, 0.19, 0.14, 7, Pal.reedDark, { surf: Surf.Reed });
        else if (kind === 1) g.box(gx, 0.69, 0.1, 0.28, 0.12, 0.3, rng.pick([Pal.madder, Pal.indigo, Pal.wool, Pal.saffron]), { surf: Surf.Cloth });
        else g.cyl(gx, 0.69, 0.1, 0.12, 0.05, 0.16, 6, rng.pick([Pal.saffron, Pal.olive, Pal.redOchre]));
      }
      jarCluster(g, 1.5, 0, 0.6, 3, rng);
    });
  }
}

/** A potter's yard: a beehive kiln, drying racks, heaps of clay and finished ware. */
function pottery(g: Geo, rng: Rng): void {
  const x = POTTERY.x, z = POTTERY.z, y = heightAt(x, z);
  // Kiln: a mudbrick dome on a drum, with a glowing stoke-hole and a blackened vent.
  g.cyl(x + 1.1, y - 0.1, z - 1.2, 1.35, 1.3, 0.9, 10, Pal.mudbrickDark, { surf: Surf.Brick, grime: 1 });
  g.lathe(x + 1.1, y + 0.8, z - 1.2, [[1.3, 0], [1.15, 0.5], [0.8, 0.95], [0.35, 1.2], [0.3, 1.35]], 10, Pal.mudbrick, { smooth: true, surf: Surf.Plain });
  g.cyl(x + 1.1, y + 2.1, z - 1.2, 0.28, 0.24, 0.1, 8, Pal.bitumen);
  g.box(x + 1.1, y + 0.05, z + 0.1, 0.55, 0.5, 0.16, Pal.fire, { surf: Surf.Fire });
  g.box(x + 1.1, y + 0.55, z + 0.12, 0.8, 0.12, 0.2, Pal.mudbrickDark, { surf: Surf.Brick });
  // Firewood stacked beside it.
  for (let i = 0; i < 6; i++) g.strut([x + 2.5, y + 0.07 + Math.floor(i / 3) * 0.13, z - 0.4 + (i % 3) * 0.14], [x + 3.4, y + 0.07 + Math.floor(i / 3) * 0.13, z - 0.5 + (i % 3) * 0.14], 0.12, vary(Pal.timber, 0.15, rng.next()));
  // Shaded work area with a drying rack of fresh pots.
  awning(g, x - 1.5, y, z - 0.6, 2.6, 2.2, 2.1, Pal.wool, { stripes: Pal.redOchre, drop: 0.4 });
  for (const sy of [0.45, 0.95]) {
    g.box(x - 1.5, y + sy, z - 1.3, 2.2, 0.05, 0.5, Pal.timberLight, { surf: Surf.Wood });
    for (let i = 0; i < 5; i++) jar(g, x - 2.4 + i * 0.45, y + sy + 0.05, z - 1.3, rng.range(0.5, 0.75), rng, rng.chance(0.4) ? 'bowl' : 'jar');
  }
  for (const s of [-1, 1]) g.strut([x - 1.5 + s * 1.1, y, z - 1.3], [x - 1.5 + s * 1.1, y + 1.0, z - 1.3], 0.08, Pal.timber);
  // Wet clay and finished ware out front.
  g.cyl(x - 0.3, y - 0.05, z + 1.2, 0.7, 0.35, 0.4, 8, Pal.wetSoil);
  jarCluster(g, x - 2.0, y, z + 1.4, 5, rng);
  jarCluster(g, x + 1.9, y, z + 1.5, 4, rng);
}

/** A stone-lined well with a timber frame. */
function well(g: Geo, x: number, z: number): void {
  const y = heightAt(x, z);
  g.cyl(x, y, z, 0.95, 0.9, 0.7, 10, Pal.limestone, { surf: Surf.Stone, grime: 0.7 });
  g.cyl(x, y + 0.66, z, 0.66, 0.66, 0.05, 10, Pal.waterDeep, { surf: Surf.Glazed });
  for (const s of [-1, 1]) g.strut([x + s * 0.85, y, z], [x + s * 0.85, y + 2.0, z], 0.12, Pal.timberDark);
  g.strut([x - 1.0, y + 1.95, z], [x + 1.0, y + 1.95, z], 0.12, Pal.timber);
  g.strut([x, y + 1.9, z], [x, y + 1.1, z], 0.03, Pal.wool);
  g.cyl(x, y + 0.95, z, 0.13, 0.16, 0.2, 6, Pal.timberLight, { surf: Surf.Wood });
}
