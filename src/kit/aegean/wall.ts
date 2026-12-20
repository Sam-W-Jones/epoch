import type { Color } from 'three';
import { Rng } from '../../core/rng';
import { Geo, Surf } from '../geo';
import { Pal, blend, tint, vary } from '../palette';
import { ladder } from '../parts';
import type { BuildingModel } from '../model';
import { pitchedRoof } from './parts';

/**
 * The wall across the landward side of the bay, with its gate.
 *
 *   level 1  a fence of stakes on a bank of rubble, and a round lookout
 *   level 2  a wall of fitted boulders with bastions, and a gate under a
 *            carved lintel
 *
 * Local frame: the wall runs along z, centred on the origin, and its outer
 * face looks toward +x.
 */
export function buildWall(level: number, length: number, gateZ: number, seed: number): BuildingModel {
  const g = new Geo();
  const rng = new Rng(seed);
  if (level <= 1) stockade(g, rng, length, gateZ);
  else boulderWall(g, rng, length, gateZ);
  const h = level <= 1 ? 3.0 : 6.2;
  return { geometry: g.build(), core: { x: 0, z: 0, w: level <= 1 ? 2.0 : 5.4, d: length + 0.6, h }, partCount: g.partCount };
}

// ----------------------------------------------------------------- level 1

function stockade(g: Geo, rng: Rng, L: number, gateZ: number): void {
  const gateW = 3.2, bankH = 0.85;
  const runs: [number, number][] = [[-L / 2, gateZ - gateW / 2 - 0.55], [gateZ + gateW / 2 + 0.55, L / 2]];

  for (const [a, b] of runs) {
    const n = Math.max(1, Math.round((b - a) / 5.2));
    for (let i = 0; i < n; i++) {
      const z0 = a + ((b - a) * i) / n, z1 = a + ((b - a) * (i + 1)) / n;
      // A length of bank: gathered stones heaped along the line.
      g.part(() => {
        const m = Math.max(1, Math.round((z1 - z0) / 1.3));
        for (let k = 0; k < m; k++) {
          const zc = z0 + ((k + 0.5) * (z1 - z0)) / m;
          g.box(rng.range(-0.05, 0.05), -0.3, zc, rng.range(1.55, 1.8), bankH * rng.range(0.92, 1.08) + 0.3, (z1 - z0) / m + 0.06, vary(Pal.fieldstone, 0.1, rng.next()), { surf: Surf.Stone, taper: [0.66, 1], grime: 0.9 });
        }
        // Bigger stones tumbled at its outer foot.
        for (let k = 0; k < 3; k++) {
          g.box(rng.range(0.85, 1.05), -0.1, rng.range(z0 + 0.3, z1 - 0.3), rng.range(0.4, 0.7), rng.range(0.3, 0.5), rng.range(0.5, 0.8), vary(Pal.bayRock, 0.1, rng.next()), { surf: Surf.Stone, taper: 0.75, rotY: rng.range(-0.4, 0.4) });
        }
      });
      // The stakes on top of it, sharpened and none of them quite upright.
      g.part(() => {
        for (let z = z0 + 0.16; z < z1 - 0.05; z += 0.31) {
          const r = rng.range(0.085, 0.115), h = rng.range(1.75, 2.15);
          const lean = rng.range(0.02, 0.2), dz = rng.range(-0.08, 0.08);
          const col = vary(Pal.timber, 0.18, rng.next());
          g.strut([0.12, bankH - 0.3, z], [0.12 + lean, bankH + h, z + dz], r * 2, col, { surf: Surf.Wood });
          g.cyl(0.12 + lean * 1.06, bankH + h - 0.02, z + dz * 1.05, r * 1.2, 0, 0.3, 4, tint(col, 1.2), { surf: Surf.Wood, noCaps: true, rotY: Math.PI / 4 });
        }
        // Two rails lashed along the inside hold them together.
        g.strut([-0.02, bankH + 0.55, z0], [-0.02, bankH + 0.55, z1], 0.1, Pal.timberDark, { surf: Surf.Wood });
        g.strut([0.06, bankH + 1.4, z0], [0.06, bankH + 1.4, z1], 0.1, Pal.timberDark, { surf: Surf.Wood });
      });
    }
  }

  // The gate: two piers of stacked stone and a tree trunk laid across them.
  g.part(() => {
    for (const s of [-1, 1]) {
      const z = gateZ + s * (gateW / 2 + 0.5);
      g.box(0.05, -0.3, z, 1.5, 3.2, 1.1, vary(Pal.fieldstone, 0.06, rng.next()), { surf: Surf.Stone, taper: 0.86, grime: 0.9 });
      g.box(0.05, 2.9, z, 1.45, 0.2, 1.1, tint(Pal.bayRock, 0.96), { surf: Surf.Stone });
    }
  });
  g.part(() => {
    g.strut([0.05, 3.3, gateZ - gateW / 2 - 1.15], [0.05, 3.3, gateZ + gateW / 2 + 1.15], 0.4, Pal.timber, { surf: Surf.Wood });
    // A bull's skull over the gate, to keep bad luck out.
    g.box(0.3, 3.02, gateZ, 0.16, 0.36, 0.3, Pal.wool, { taper: [1, 0.6] });
    for (const s of [-1, 1]) g.strut([0.3, 3.3, gateZ + s * 0.14], [0.34, 3.56, gateZ + s * 0.5], 0.07, Pal.wool);
  });
  g.part(() => {
    // Hurdle leaves, standing open into the settlement.
    for (const s of [-1, 1]) {
      const hinge = gateZ + s * (gateW / 2 - 0.08);
      g.at(-0.5, 0, hinge, 0, () => {
        for (const y of [0.25, 1.15, 2.05]) g.strut([0, y, 0], [-1.5, y, s * 0.3], 0.09, Pal.timberDark, { surf: Surf.Wood });
        for (let k = 0; k < 6; k++) {
          const t = k / 5;
          g.strut([-1.5 * t, 0.08, s * 0.3 * t], [-1.5 * t, 2.3, s * 0.3 * t], 0.07, vary(Pal.timberLight, 0.12, rng.next()), { surf: Surf.Wood });
        }
        g.strut([0, 0.25, 0], [-1.5, 2.05, s * 0.3], 0.07, Pal.timberDark, { surf: Surf.Wood });
      });
    }
  });
  g.part(() => {
    for (const s of [-1, 1]) torch(g, 1.05, gateZ + s * (gateW / 2 + 0.5), 2.3);
  });

  // The lookout: a drum of stone built into the line, with a thatched cap.
  const tx = -1.4, tz = gateZ + 5.6, R = 1.3, drumH = 2.5;
  g.part(() => g.cyl(tx, -0.3, tz, R + 0.1, R - 0.12, drumH + 0.3, 10, vary(Pal.fieldstone, 0.05, rng.next()), { surf: Surf.Stone, grime: 0.9 }));
  g.part(() => {
    g.cyl(tx, drumH, tz, R + 0.02, R + 0.02, 0.12, 10, Pal.timberLight, { surf: Surf.Wood });
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2 + 0.3;
      g.strut([tx + Math.cos(a) * (R - 0.14), drumH + 0.1, tz + Math.sin(a) * (R - 0.14)], [tx + Math.cos(a) * (R - 0.14), drumH + 1.95, tz + Math.sin(a) * (R - 0.14)], 0.12, Pal.timberDark, { surf: Surf.Wood });
    }
    // A rail of withies between the posts.
    for (let k = 0; k < 5; k++) {
      const a0 = (k / 5) * Math.PI * 2 + 0.3, a1 = ((k + 1) / 5) * Math.PI * 2 + 0.3;
      g.strut([tx + Math.cos(a0) * (R - 0.14), drumH + 0.95, tz + Math.sin(a0) * (R - 0.14)], [tx + Math.cos(a1) * (R - 0.14), drumH + 0.95, tz + Math.sin(a1) * (R - 0.14)], 0.07, Pal.timber, { surf: Surf.Wood });
    }
  });
  g.part(() => {
    g.cyl(tx, drumH + 1.85, tz, R + 0.5, 0.08, 1.5, 10, Pal.thatch, { surf: Surf.Reed, noCaps: true });
    g.cyl(tx, drumH + 1.8, tz, R + 0.56, R + 0.4, 0.14, 10, tint(Pal.thatch, 0.8), { surf: Surf.Reed, noCaps: true });
    g.strut([tx, drumH + 3.2, tz], [tx, drumH + 3.75, tz], 0.07, Pal.timberDark);
  });
  g.part(() => ladder(g, [tx - 0.1, 0, tz + R + 0.8], [tx - 0.1, drumH + 0.1, tz + R - 0.08], 0.5));
}

function torch(g: Geo, x: number, z: number, h: number): void {
  g.strut([x, 0, z], [x, h, z], 0.1, Pal.timberDark);
  g.cyl(x, h, z, 0.1, 0.16, 0.16, 6, Pal.bronze, { surf: Surf.Glazed });
  g.cyl(x, h + 0.14, z, 0.13, 0, 0.42, 5, Pal.fire, { surf: Surf.Fire, noCaps: true });
}

// ----------------------------------------------------------------- level 2

const H = 4.7, BASE_T = 2.7, TOP_T = 2.2;
const LION = tint(Pal.gold, 0.82);

/** Where the outer face of a leaning mass stands at height y. */
function faceAt(half: number, topScale: number, y0: number, h: number, y: number): number {
  return half * (1 - (1 - topScale) * Math.min(1, Math.max(0, (y - y0) / h)));
}

/**
 * Boulders standing a little proud of a face that looks toward +x: rough
 * courses of them, each stone its own size and grey, which is what makes the
 * wall look fitted rather than built.
 */
function boulders(g: Geo, rng: Rng, face: (y: number) => number, z0: number, z1: number, top: number): void {
  let y = -0.2;
  while (y < top - 0.35) {
    const ch = Math.min(rng.range(0.78, 1.12), top - y);
    let z = z0;
    while (z < z1 - 0.2) {
      const w = Math.min(rng.range(0.85, 1.75), z1 - z);
      if (rng.chance(0.86)) {
        const out = rng.range(0.03, 0.13);
        const col = vary(rng.chance(0.3) ? Pal.bayRock : Pal.fieldstone, 0.13, rng.next());
        g.box(face(y + ch / 2) - 0.22 + out, y + 0.03, z + w / 2, 0.44, ch - 0.06, w - 0.07, col, { surf: Surf.Plain, taper: [0.9, 0.93] });
      }
      z += w;
    }
    y += ch;
  }
}

function boulderWall(g: Geo, rng: Rng, L: number, gateZ: number): void {
  const wall = vary(blend(Pal.fieldstone, Pal.fieldstoneDark, 0.3), 0.04, rng.next());
  const gateW = 3.3;
  const gbW = 4.6, gbD = 4.9, gbH = 6.0; // gate bastions: along z, along x, height
  const bW = 4.4, bD = 4.6, bH = 5.6; // the others

  const run = (z0: number, z1: number): void => {
    const len = z1 - z0, zc = (z0 + z1) / 2;
    if (len < 0.5) return;
    g.part(() => g.box(0, -0.4, zc, BASE_T, H + 0.4, len, wall, { taper: [TOP_T / BASE_T, 1], surf: Surf.Stone, grime: 1 }));
    g.part(() => boulders(g, rng, (y) => faceAt(BASE_T / 2, TOP_T / BASE_T, -0.4, H + 0.4, y), z0 + 0.05, z1 - 0.05, H));
    g.part(() => {
      // The walk along the top, and a breastwork of rough blocks on its outer edge.
      g.box(0, H, zc, TOP_T - 0.5, 0.05, len, tint(Pal.bayRock, 0.88));
      const n = Math.max(1, Math.round(len / 1.15));
      for (let i = 0; i < n; i++) {
        const z = z0 + ((i + 0.5) * len) / n;
        g.box(TOP_T / 2 - 0.26, H, z, 0.5, rng.range(0.55, 0.82), len / n - 0.05, vary(Pal.fieldstone, 0.12, rng.next()), { surf: Surf.Stone, taper: [0.9, 0.94] });
      }
      g.box(-TOP_T / 2 + 0.16, H, zc, 0.3, 0.28, len, tint(wall, 1.06), { surf: Surf.Stone });
    });
  };

  const bastion = (zc: number, w: number, d: number, h: number, lookout: boolean): void => {
    const xOff = 0.5, taper = 0.9;
    const stone = tint(wall, 0.97);
    g.part(() => g.box(xOff, -0.4, zc, d, h + 0.4, w, stone, { taper, surf: Surf.Stone, grime: 1 }));
    g.part(() => {
      boulders(g, rng, (y) => xOff + faceAt(d / 2, taper, -0.4, h + 0.4, y), zc - (w * 0.92) / 2, zc + (w * 0.92) / 2, h);
      // The two cheeks, seen along the wall: the same stones, turned.
      for (const s of [-1, 1]) {
        g.at(xOff, 0, zc, (s * Math.PI) / 2, () => boulders(g, rng, (y) => faceAt(w / 2, taper, -0.4, h + 0.4, y), -(d * 0.92) / 2, (d * 0.92) / 2, h));
      }
    });
    g.part(() => {
      const tw = d * taper, td = w * taper;
      g.box(xOff, h, zc, tw - 0.4, 0.05, td - 0.4, tint(Pal.bayRock, 0.88));
      // A breastwork all round, of stones a man could just lift.
      const ring: [number, number, number, number][] = [
        [xOff + tw / 2 - 0.26, zc, 0.5, td], [xOff - tw / 2 + 0.26, zc, 0.5, td],
        [xOff, zc + td / 2 - 0.26, tw - 1.0, 0.5], [xOff, zc - td / 2 + 0.26, tw - 1.0, 0.5],
      ];
      for (const [x, z, bw, bd] of ring) {
        const along = Math.max(bw, bd), n = Math.max(1, Math.round(along / 1.1));
        for (let i = 0; i < n; i++) {
          const t = ((i + 0.5) / n - 0.5) * along;
          g.box(bw > bd ? x + t : x, h, bw > bd ? z : z + t, bw > bd ? along / n - 0.05 : bw, rng.range(0.6, 0.85), bw > bd ? bd : along / n - 0.05, vary(Pal.fieldstone, 0.12, rng.next()), { surf: Surf.Stone, taper: 0.93 });
        }
      }
    });
    if (!lookout) return;
    // A watchman's shelter on the gate bastions: four posts and a tiled roof.
    g.part(() => {
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.strut([xOff + sx * 1.15, h, zc + sz * 1.2], [xOff + sx * 1.15, h + 2.1, zc + sz * 1.2], 0.16, Pal.madder, { surf: Surf.Wood });
      for (const sz of [-1, 1]) g.strut([xOff - 1.35, h + 2.1, zc + sz * 1.2], [xOff + 1.35, h + 2.1, zc + sz * 1.2], 0.14, Pal.timberDark, { surf: Surf.Wood });
    });
    g.part(() => pitchedRoof(g, xOff, h + 2.16, zc, 2.7, 2.8, 0.62, { kind: 'tile', ridge: 'z', eaves: 0.28, verge: 0.2, gable: Pal.whitewash, gableSurf: Surf.Plaster }));
  };

  const gb0 = gateZ - gateW / 2 - gbW / 2, gb1 = gateZ + gateW / 2 + gbW / 2;
  const a = -L / 2 + bW / 2, b = L / 2 - bW / 2;
  const mid0 = (a + gb0) / 2, mid1 = (gb1 + b) / 2;

  // Built from one end to the other.
  bastion(a, bW, bD, bH, false);
  run(a + bW / 2 - 0.2, mid0 - bW / 2 + 0.2);
  bastion(mid0, bW, bD - 0.3, bH - 0.2, false);
  run(mid0 + bW / 2 - 0.2, gb0 - gbW / 2 + 0.2);
  bastion(gb0, gbW, gbD, gbH, true);

  gate(g, rng, gateZ, gateW, wall);

  bastion(gb1, gbW, gbD, gbH, true);
  run(gb1 + gbW / 2 - 0.2, mid1 - bW / 2 + 0.2);
  bastion(mid1, bW, bD - 0.3, bH - 0.2, false);
  run(mid1 + bW / 2 - 0.2, b - bW / 2 + 0.2);
  bastion(b, bW, bD, bH, false);

  g.part(() => {
    for (const s of [-1, 1]) torch(g, 3.25, gateZ + s * (gateW / 2 + 0.55), 2.6);
  });
}

/**
 * The gate: two standing stones, one great stone across them, and in the
 * triangle left open above it a carved slab, a pillar between two lions.
 */
function gate(g: Geo, rng: Rng, gateZ: number, gateW: number, wall: Color): void {
  const face = 1.45, jambH = 3.3, lintelH = 0.95;
  const pale = tint(Pal.fieldstone, 1.1);
  g.part(() => {
    for (const s of [-1, 1]) {
      g.box(face - 0.15, -0.4, gateZ + s * (gateW / 2 - 0.24), 0.8, jambH + 0.4, 0.52, vary(pale, 0.04, rng.next()), { surf: Surf.Plain, taper: [1, 0.94], grime: 0.6 });
    }
    // The threshold, worn by wheels.
    g.box(face - 0.6, 0, gateZ, 1.6, 0.07, gateW - 0.9, tint(Pal.bayRock, 0.82), { surf: Surf.Stone });
    // The passage behind them is dark: whoever walks in is lost to sight for a moment.
    g.box(0.0, 0.07, gateZ, 1.78, jambH - 0.07, gateW - 0.98, Pal.doorDark);
  });
  g.part(() => {
    // The lintel: thicker in the middle, as a stone that long has to be.
    g.box(face - 0.2, jambH, gateZ, 1.1, lintelH, gateW + 1.3, tint(pale, 0.97), { surf: Surf.Plain, taper: [1, 0.9] });
  });
  g.part(() => {
    // The wall carried over the gate, corbelled in round the triangle.
    const y0 = jambH + lintelH, top = H + 0.9;
    g.box(0.1, y0, gateZ, 2.3, top - y0, gateW + 0.9, wall, { surf: Surf.Stone });
    g.box(0.1, top, gateZ, 2.5, 0.22, gateW + 1.0, tint(Pal.fieldstone, 1.05), { surf: Surf.Stone });
  });
  g.part(() => {
    const y0 = jambH + lintelH;
    // The slab, and the carving on it, seen from outside the city.
    g.at(1.25, y0, gateZ, Math.PI / 2, () => {
      const w = gateW * 0.5, h = 1.7;
      g.extrude([[-w, 0], [w, 0], [0, h]], 0, 0.14, tint(Pal.whitewash, 0.9), { surf: Surf.Plain });
      // The pillar on its two altars.
      g.box(0, 0, 0.16, 0.5, 0.2, 0.08, LION);
      g.box(0, 0.2, 0.16, 0.13, 0.72, 0.08, Pal.madder, { taper: [1.35, 1] });
      g.box(0, 0.92, 0.16, 0.34, 0.12, 0.08, Pal.pitch);
      // The lions, forefeet on the altars, heads turned out.
      for (const s of [-1, 1]) {
        g.strut([s * 0.95, 0.1, 0.17], [s * 0.42, 0.36, 0.17], 0.2, LION);
        g.strut([s * 0.5, 0.3, 0.17], [s * 0.3, 0.74, 0.17], 0.17, LION);
        g.box(s * 0.3, 0.72, 0.17, 0.2, 0.2, 0.09, LION);
        g.strut([s * 0.98, 0.14, 0.17], [s * 1.16, 0.4, 0.17], 0.06, LION);
      }
    });
  });
  g.part(() => {
    // Leaves of oak plated with bronze, swung open into the city.
    for (const s of [-1, 1]) {
      const z = gateZ + s * (gateW / 2 - 0.12);
      g.box(-1.1, 0.05, z, 1.55, 3.05, 0.15, Pal.timberDark, { surf: Surf.Wood, grime: 0.5 });
      for (const y of [0.6, 1.6, 2.6]) g.box(-1.1, y, z, 1.58, 0.15, 0.19, Pal.bronze, { surf: Surf.Glazed });
    }
  });
}
