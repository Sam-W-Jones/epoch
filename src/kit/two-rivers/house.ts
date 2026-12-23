import type { Color } from 'three';
import { Rng } from '../../core/rng';
import { Geo, Surf } from '../geo';
import { Pal, blend, tint, vary } from '../palette';
import { awning, beamEnds, doorway, dryingRack, hearth, jarCluster, ladder, oven, palm, parapet, steps, wattleFence, windowSlit } from '../parts';
import type { BuildingModel } from '../model';

/**
 * The dwelling, levels 1–5.
 *
 *   1  reed house                 (stage A)
 *   2  + store hut, fence, rack   (stage A, adorned)
 *   3  mudbrick house             (stage B)
 *   4  + annex, yard, roof shade  (stage B, adorned)
 *   5  two-storey courtyard house (stage C)
 *
 * Odd levels rebuild the house; even levels add to what is there. The same
 * seed always gives the same house, so an upgrade keeps its character.
 */
export const HOUSE_MAX_LEVEL = 5;

export function houseStage(level: number): number {
  return level <= 2 ? 0 : level <= 4 ? 1 : 2;
}

/**
 * @param prevLevel the level that stood before. Parts that already existed are
 *   not re-animated. Pass 0 to animate everything.
 */
export function buildHouse(level: number, seed: number, prevLevel = 0): BuildingModel {
  const g = new Geo();
  const rng = new Rng(seed);
  const sameStage = prevLevel > 0 && houseStage(prevLevel) === houseStage(level);
  /** Is a part introduced at level `since` new in this build? */
  const fresh = (since: number): boolean => !sameStage || prevLevel < since;

  const stage = houseStage(level);
  const core = stage === 0 ? reedHouse(g, rng, level, fresh) : stage === 1 ? mudbrickHouse(g, rng, level, fresh) : courtyardHouse(g, rng, fresh);
  return { geometry: g.build(), core, partCount: g.partCount };
}

type Fresh = (since: number) => boolean;

// ---------------------------------------------------------------- stage A

function reedHouse(g: Geo, rng: Rng, level: number, fresh: Fresh): BuildingModel['core'] {
  const W = rng.range(3.3, 3.8), L = rng.range(4.9, 5.6), H = rng.range(2.45, 2.8);
  const reedCol = vary(Pal.reed, 0.1, rng.next());
  const extra = rng.fork(2);
  const cx = -1.0, cz = -0.9;
  const z0 = cz - L / 2, z1 = cz + L / 2;

  const arch = (scale: number): [number, number][] => {
    const n = 10;
    const pts: [number, number][] = [];
    for (let i = 0; i <= n; i++) {
      const a = (Math.PI * i) / n;
      pts.push([Math.cos(a) * (W / 2) * scale, Math.pow(Math.sin(a), 0.8) * H * scale]);
    }
    return pts;
  };

  g.at(cx, 0, 0, 0, () => {
    // The vaulted shell, then the bundled-reed arches that hold it up.
    g.part(() => g.extrude(arch(1), z0, z1, reedCol, { surf: Surf.Reed, grime: 0.7 }), fresh(1));
    const ribs = 5;
    for (let k = 0; k < ribs; k++) {
      const zr = z0 + (L * k) / (ribs - 1);
      g.part(() => g.extrude(arch(1.055), zr - 0.1, zr + 0.1, Pal.reedDark, { surf: Surf.Reed, grime: 0.5 }), fresh(1));
    }
    // Entrance: doorway, lattice, and the tall reed pillars of a mudhif.
    g.part(() => {
      g.box(0, 0, z1 + 0.11, 0.82, 1.5, 0.08, Pal.glow, { surf: Surf.Glow });
      g.box(0, 1.5, z1 + 0.12, 1.1, 0.14, 0.12, Pal.reedDark, { surf: Surf.Reed });
      g.box(0, 1.78, z1 + 0.11, 0.5, 0.34, 0.07, Pal.doorDark);
      for (const s of [-1, 1]) {
        g.cyl(s * 0.66, 0, z1 + 0.24, 0.17, 0.1, H + 0.45, 6, tint(reedCol, 0.92), { surf: Surf.Reed, grime: 0.6 });
        g.cyl(s * (W / 2 - 0.12), 0, z1 + 0.2, 0.14, 0.09, H * 0.62, 6, tint(reedCol, 0.92), { surf: Surf.Reed, grime: 0.6 });
      }
    }, fresh(1));
    // A woven mat at the threshold.
    g.part(() => g.box(0, 0, z1 + 1.15, 1.7, 0.035, 1.3, tint(Pal.reed, 1.05), { surf: Surf.Reed }), fresh(1));
  });

  g.part(() => hearth(g, 2.4, 0, 1.5, extra), fresh(1));
  g.part(() => {
    jarCluster(g, cx + W / 2 + 0.55, 0, z1 - 0.7, 2, extra);
    // Firewood.
    for (let i = 0; i < 4; i++) g.strut([3.1 + i * 0.13, 0.06 + (i % 2) * 0.1, 0.9], [3.2 + i * 0.13, 0.06 + (i % 2) * 0.1, 1.9], 0.11, Pal.timber);
  }, fresh(1));

  if (level >= 2) {
    const more = rng.fork(3);
    // Round store hut with a thatched cone.
    g.part(() => {
      g.cyl(2.8, 0, -2.7, 1.08, 1.0, 1.3, 10, Pal.reedDark, { surf: Surf.Reed, grime: 0.8 });
      g.box(2.8, 0, -2.7 + 1.03, 0.55, 0.95, 0.1, Pal.doorDark);
    }, fresh(2));
    g.part(() => g.cyl(2.8, 1.25, -2.7, 1.38, 0, 1.25, 10, Pal.thatch, { surf: Surf.Reed, smooth: true, noCaps: true }), fresh(2));
    // Shade over the door.
    g.part(() => awning(g, cx, 0, z1 + 1.15, 2.3, 1.7, 1.95, tint(Pal.reed, 0.95), { drop: 0.25 }), fresh(2));
    // Yard fence with a gap for the gate.
    g.part(() => wattleFence(g, [-4.4, 4.5], [0.9, 4.5], 0, 0.85, more), fresh(2));
    g.part(() => wattleFence(g, [2.3, 4.5], [4.5, 4.5], 0, 0.85, more), fresh(2));
    g.part(() => wattleFence(g, [4.5, 4.5], [4.5, -0.6], 0, 0.85, more), fresh(2));
    g.part(() => dryingRack(g, 2.7, 0, 3.5, 1.9, more), fresh(2));
    g.part(() => jarCluster(g, -3.7, 0, 2.6, 3, more), fresh(2));
  }

  return { x: cx, z: cz, w: W + 0.7, d: L + 0.7, h: H + 0.2 };
}

// ---------------------------------------------------------------- stage B

function mudbrickHouse(g: Geo, rng: Rng, level: number, fresh: Fresh): BuildingModel['core'] {
  const W = rng.range(5.6, 6.3), D = rng.range(4.2, 4.7), H = rng.range(2.95, 3.2);
  const wall = vary(Pal.mudbrick, 0.08, rng.next());
  const cloth = rng.pick([Pal.madder, Pal.indigo, Pal.saffron]);
  const extra = rng.fork(2);
  const cx = -0.2, cz = -1.9;
  const taper = 0.955;
  const deck = H - 0.34;
  const frontZ = (y: number) => cz + (D / 2) * (1 - (1 - taper) * (y / deck));
  const rightX = (y: number) => cx + (W / 2) * (1 - (1 - taper) * (y / deck));
  const leftX = (y: number) => cx - (W / 2) * (1 - (1 - taper) * (y / deck));

  g.part(() => g.box(cx, -0.3, cz, W + 0.35, 0.44, D + 0.35, Pal.mudbrickDark, { surf: Surf.Brick }), fresh(3));
  g.part(() => g.box(cx, 0, cz, W, deck, D, wall, { taper, surf: Surf.Brick, grime: 1 }), fresh(3));
  g.part(() => {
    g.box(cx, deck, cz, W * taper - 0.5, 0.05, D * taper - 0.5, Pal.roofMud);
    parapet(g, cx, deck, cz, W * taper, D * taper, 0.34, 0.26, tint(wall, 1.06));
  }, fresh(3));
  g.part(() => beamEnds(g, cx - W / 2 + 0.7, cx + W / 2 - 0.7, deck - 0.26, frontZ(deck - 0.26), '+z', 6), fresh(3));

  const doorX = cx + W * 0.18;
  g.part(() => doorway(g, doorX, 0.1, frontZ(1.0), '+z', 0.9, 1.9, { leaf: Pal.timber }), fresh(3));
  g.part(() => {
    windowSlit(g, cx - W * 0.05, 1.75, frontZ(1.95), '+z', 0.32, 0.5);
    windowSlit(g, rightX(1.95), 1.75, cz + 0.5, '+x', 0.32, 0.5);
    windowSlit(g, rightX(1.95), 1.75, cz - 1.0, '+x', 0.32, 0.5);
  }, fresh(3));
  g.part(() => g.box(doorX + 1.45, 0, frontZ(0) + 0.3, 1.5, 0.42, 0.55, Pal.mudbrickDark, { surf: Surf.Brick, grime: 0.8 }), fresh(3));
  g.part(() => ladder(g, [rightX(0) + 1.05, 0, cz - 0.2], [rightX(H) + 0.02, H + 0.3, cz - 0.2]), fresh(3));
  g.part(() => jarCluster(g, doorX + 1.4, 0.42, frontZ(0) + 0.3, 2, extra), fresh(3));

  if (level >= 4) {
    const more = rng.fork(3);
    // An annex makes the house an L, with a walled yard in the angle.
    const aW = 2.9, aD = 3.1, aH = 2.35;
    const ax = leftX(0) + aW / 2, az = frontZ(0) + aD / 2 - 0.12;
    const aDeck = aH - 0.3;
    g.part(() => g.box(ax, 0, az, aW, aDeck, aD, tint(wall, 0.97), { taper: 0.96, surf: Surf.Brick, grime: 1 }), fresh(4));
    g.part(() => {
      g.box(ax, aDeck, az, aW * 0.96 - 0.45, 0.05, aD * 0.96 - 0.45, Pal.roofMud);
      parapet(g, ax, aDeck, az, aW * 0.96, aD * 0.96, 0.3, 0.24, tint(wall, 1.04));
    }, fresh(4));
    g.part(() => {
      doorway(g, ax + (aW / 2) * 0.975, 0.05, az + 0.2, '+x', 0.8, 1.75, { frame: Pal.timberDark });
      windowSlit(g, ax, 1.35, az + (aD / 2) * 0.975, '+z', 0.3, 0.45);
    }, fresh(4));
    g.part(() => dryingRack(g, ax, aH, az, 1.7, more, 0.2), fresh(4));

    // Yard wall with a gate gap.
    const yardZ = az + aD / 2 - 0.2, yardX0 = ax + aW / 2, yardX1 = rightX(0) + 0.1;
    const gate = yardX0 + (yardX1 - yardX0) * 0.55;
    g.part(() => g.box((yardX0 + gate - 0.6) / 2, 0, yardZ, gate - 0.6 - yardX0, 1.15, 0.32, tint(wall, 0.95), { surf: Surf.Brick, grime: 1, taper: [1, 0.85] }), fresh(4));
    g.part(() => g.box((gate + 0.6 + yardX1) / 2, 0, yardZ, yardX1 - gate - 0.6, 1.15, 0.32, tint(wall, 0.95), { surf: Surf.Brick, grime: 1, taper: [1, 0.85] }), fresh(4));
    g.part(() => g.box(yardX1 - 0.16, 0, (yardZ + frontZ(0)) / 2, 0.32, 1.15, yardZ - frontZ(0), tint(wall, 0.95), { surf: Surf.Brick, grime: 1, taper: [0.85, 1] }), fresh(4));

    g.part(() => awning(g, cx + W * 0.1, deck + 0.05, cz, 2.7, 2.3, 1.75, cloth, { stripes: Pal.wool }), fresh(4));
    g.part(() => oven(g, yardX1 - 1.0, 0, frontZ(0) + 1.0), fresh(4));
    g.part(() => jarCluster(g, yardX0 + 0.7, 0, yardZ - 0.7, 4, more), fresh(4));
    g.part(() => palm(g, yardX1 + 1.0, 0, yardZ + 0.3, more.range(3.2, 4.0), more), fresh(4));
    return { x: cx - 0.2, z: cz + 1.0, w: W + 0.8, d: D + aD + 0.4, h: H + 0.3 };
  }

  return { x: cx, z: cz, w: W + 0.7, d: D + 0.7, h: H + 0.3 };
}

// ---------------------------------------------------------------- stage C

function courtyardHouse(g: Geo, rng: Rng, fresh: Fresh): BuildingModel['core'] {
  const W = rng.range(8.4, 9.0), D = rng.range(3.7, 4.0);
  const wall = vary(Pal.mudbrick, 0.07, rng.next());
  const accent: Color = rng.pick([Pal.redOchre, Pal.lapis, Pal.redOchre]);
  const leaf: Color = accent === Pal.lapis ? Pal.madder : Pal.lapis;
  const cloth = rng.pick([Pal.madder, Pal.saffron, Pal.indigo]);
  const plaster = vary(Pal.plaster, 0.05, rng.next());
  const extra = rng.fork(2);
  const f = () => fresh(5);

  const mz = -3.1;
  const H1 = 2.95, H2 = 2.65;
  const upperY = H1 + 0.22;
  const top = upperY + H2;
  const mainFront = mz + D / 2;
  const upW = W * 0.97 - 0.1, upD = D * 0.97 - 0.1;
  const upFront = mz + upD / 2;

  // Main block: mudbrick ground floor, painted band, whitewashed upper floor.
  g.part(() => g.box(0, -0.3, -0.4, W + 0.6, 0.42, 9.6, Pal.mudbrickDark, { surf: Surf.Brick }), f());
  g.part(() => g.box(0, 0, mz, W, H1, D, wall, { taper: 0.97, surf: Surf.Brick, grime: 1 }), f());
  g.part(() => g.box(0, H1 - 0.02, mz, W * 0.97 + 0.08, 0.26, D * 0.97 + 0.08, accent, { surf: Surf.Plaster }), f());
  g.part(() => g.box(0, upperY, mz, upW, H2, upD, plaster, { taper: 0.985, surf: Surf.Plaster, grime: 0.45 }), f());
  g.part(() => {
    g.box(0, top, mz, upW * 0.985 - 0.5, 0.05, upD * 0.985 - 0.5, Pal.roofMud);
    parapet(g, 0, top, mz, upW * 0.985, upD * 0.985, 0.36, 0.26, tint(plaster, 0.97), Surf.Plaster);
  }, f());
  g.part(() => beamEnds(g, -upW / 2 + 0.6, upW / 2 - 0.6, top - 0.3, upFront * 1.0 - 0.02, '+z', 8), f());
  g.part(() => {
    for (const x of [-0.6, 1.3]) windowSlit(g, x, upperY + 1.0, upFront - 0.01, '+z', 0.42, 0.72);
    for (const z of [mz - 0.8, mz + 0.8]) windowSlit(g, upW / 2 - 0.02, upperY + 1.0, z, '+x', 0.42, 0.72);
    windowSlit(g, (W / 2) * 0.985, 1.5, mz, '+x', 0.34, 0.55);
  }, f());

  // West wing with a roof terrace and pergola.
  const wW = 3.5, wD = 4.9, wH = 2.9;
  const wx = -W / 2 + wW / 2, wz = mainFront + wD / 2 - 0.1;
  const wDeck = wH - 0.32;
  const wingRight = wx + (wW / 2) * 0.97;
  g.part(() => g.box(wx, 0, wz, wW, wDeck, wD, tint(wall, 0.98), { taper: 0.97, surf: Surf.Brick, grime: 1 }), f());
  g.part(() => {
    g.box(wx, wDeck, wz, wW * 0.97 - 0.45, 0.05, wD * 0.97 - 0.45, Pal.roofMud);
    parapet(g, wx, wDeck, wz, wW * 0.97, wD * 0.97, 0.32, 0.25, tint(wall, 1.05));
  }, f());
  g.part(() => {
    doorway(g, wingRight, 0.06, wz + 1.2, '+x', 0.85, 1.8, { frame: Pal.timberDark });
    windowSlit(g, wx, 1.6, wz + (wD / 2) * 0.975, '+z', 0.34, 0.5);
    beamEnds(g, wx - wW / 2 + 0.6, wx + wW / 2 - 0.6, wDeck - 0.25, wz + (wD / 2) * 0.975, '+z', 4);
  }, f());
  g.part(() => awning(g, wx, wDeck + 0.05, wz + 0.5, 2.5, 2.6, 1.9, cloth, { stripes: Pal.wool, drop: 0.3 }), f());

  // Courtyard: paving, outside stair up to the wing roof, enclosing wall.
  const yardX0 = wingRight, yardX1 = W / 2 - 0.05;
  const yardZ1 = wz + wD / 2 - 0.2;
  g.part(() => g.box((yardX0 + yardX1) / 2, 0, (mainFront + yardZ1) / 2, yardX1 - yardX0, 0.07, yardZ1 - mainFront, blend(Pal.limestone, Pal.firedBrick, 0.35), { surf: Surf.Stone }), f());
  g.part(() => {
    g.at(wingRight + 0.5, 0, mainFront + 0.25, -Math.PI / 2, () => {
      steps(g, 0, 0, 0, 0.95, 0.23, 0.3, wDeck, tint(wall, 0.93));
    });
  }, f());

  const gateX = yardX0 + (yardX1 - yardX0) * 0.6;
  const wallH = 2.25, t = 0.36;
  const yardWall = tint(wall, 0.96);
  g.part(() => g.box((yardX0 + gateX - 0.65) / 2, 0, yardZ1, gateX - 0.65 - yardX0, wallH, t, yardWall, { surf: Surf.Brick, grime: 1, taper: [1, 0.9] }), f());
  g.part(() => g.box((gateX + 0.65 + yardX1) / 2, 0, yardZ1, yardX1 - gateX - 0.65, wallH, t, yardWall, { surf: Surf.Brick, grime: 1, taper: [1, 0.9] }), f());
  g.part(() => g.box(yardX1 - t / 2, 0, (mainFront + yardZ1) / 2, t, wallH, yardZ1 - mainFront + t, yardWall, { surf: Surf.Brick, grime: 1, taper: [0.9, 1] }), f());
  g.part(() => {
    // Gate: timber lintel with a painted band, and a coloured door standing open.
    g.box(gateX, wallH - 0.25, yardZ1, 1.9, 0.5, t + 0.12, yardWall, { surf: Surf.Brick });
    g.box(gateX, wallH + 0.25, yardZ1, 2.0, 0.16, t + 0.2, accent, { surf: Surf.Plaster });
    g.box(gateX, wallH - 0.4, yardZ1 + 0.04, 1.5, 0.16, t + 0.1, Pal.timberDark, { surf: Surf.Wood });
    g.box(gateX - 0.62 + 0.42, 0.05, yardZ1 + t / 2 + 0.38, 1.1, wallH - 0.5, 0.08, leaf, { surf: Surf.Wood, rotY: -1.1 });
  }, f());

  // Timber balcony on the upper floor, over the courtyard.
  const bx = (yardX0 + yardX1) / 2 + 0.4, bw = 2.9, bd = 1.05;
  g.part(() => {
    g.box(bx, upperY + 0.02, upFront + bd / 2, bw, 0.1, bd, Pal.timber, { surf: Surf.Wood });
    for (const s of [-1, 1]) {
      g.strut([bx + s * (bw / 2 - 0.1), 0.07, upFront + bd - 0.1], [bx + s * (bw / 2 - 0.1), upperY + 1.0, upFront + bd - 0.1], 0.11, Pal.timberDark);
      g.strut([bx + s * (bw / 2 - 0.1), upperY - 0.8, upFront - 0.02], [bx + s * (bw / 2 - 0.1), upperY, upFront + bd - 0.2], 0.09, Pal.timberDark);
    }
    g.strut([bx - bw / 2, upperY + 0.95, upFront + bd - 0.1], [bx + bw / 2, upperY + 0.95, upFront + bd - 0.1], 0.08, Pal.timberLight);
    g.strut([bx - bw / 2, upperY + 0.5, upFront + bd - 0.1], [bx + bw / 2, upperY + 0.5, upFront + bd - 0.1], 0.06, Pal.timberLight);
    // A rug thrown over the rail.
    g.quad([bx - 0.5, upperY + 0.3, upFront + bd - 0.03], [bx + 0.4, upperY + 0.3, upFront + bd - 0.03], [bx + 0.4, upperY + 0.98, upFront + bd - 0.03], [bx - 0.5, upperY + 0.98, upFront + bd - 0.03], cloth, Surf.Cloth, true);
    doorway(g, bx, upperY + 0.12, upFront - 0.01, '+z', 0.8, 1.75, { frame: Pal.timberDark });
  }, f());
  g.part(() => doorway(g, yardX0 + 1.1, 0.07, mainFront * 1.0 - 0.02, '+z', 0.9, 1.9, { frame: Pal.timberDark }), f());

  // Roof-top room and a shade beside it.
  g.part(() => {
    g.box(-upW / 2 + 1.55, top, mz - 0.1, 2.3, 1.75, 2.0, tint(plaster, 0.98), { taper: 0.97, surf: Surf.Plaster, grime: 0.4 });
    g.box(-upW / 2 + 1.55, top + 1.75, mz - 0.1, 2.45, 0.14, 2.15, tint(plaster, 0.92), { surf: Surf.Plaster });
    doorway(g, -upW / 2 + 1.55 + 1.12, top + 0.05, mz - 0.1, '+x', 0.7, 1.45, { frame: Pal.timberDark });
  }, f());
  g.part(() => awning(g, upW / 2 - 1.9, top + 0.05, mz, 2.4, 2.0, 1.7, accent === Pal.lapis ? Pal.indigo : Pal.madder, { stripes: Pal.wool }), f());

  // Life in the yard.
  g.part(() => oven(g, yardX1 - 1.0, 0.07, mainFront + 1.0), f());
  g.part(() => jarCluster(g, yardX0 + 2.3, 0.07, yardZ1 - 0.8, 4, extra), f());
  g.part(() => g.box(yardX1 - 0.75, 0.07, yardZ1 - 1.7, 0.6, 0.4, 1.6, Pal.mudbrickDark, { surf: Surf.Brick, grime: 0.6 }), f());
  g.part(() => palm(g, yardX1 - 1.1, 0.07, yardZ1 - 0.9, extra.range(4.4, 5.2), extra), f());
  g.part(() => jarCluster(g, gateX + 1.6, 0, yardZ1 + 0.7, 2, extra), f());

  return { x: 0, z: -0.4, w: W + 0.8, d: 9.3, h: top + 0.4 };
}
