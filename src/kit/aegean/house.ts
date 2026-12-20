import { Rng } from '../../core/rng';
import { Geo, Surf } from '../geo';
import { freshness, stageOf, type BuildingModel, type Fresh } from '../model';
import { Pal, tint, vary } from '../palette';
import { doorway, hearth, jar, parapet, shrub, windowSlit } from '../parts';
import { column, drystone, olive, pithoi, pithos, pitchedRoof, shedRoof } from './parts';

/**
 * The Aegean house, levels 1–4.
 *
 *   1  stone hut                       (stage A: fieldstone and thatch)
 *   2  + lean-to, yard wall, vine      (stage A, adorned)
 *   3  tiled house                     (stage B: whitewash and terracotta)
 *   4  + upper room, court, olive tree (stage B, adorned)
 *
 * Odd levels rebuild the house; even levels add to what is there. The front
 * is +z. The same seed always gives the same house.
 */
export function buildHouse(level: number, seed: number, prevLevel = 0): BuildingModel {
  const g = new Geo();
  const rng = new Rng(seed);
  const fresh = freshness(level, prevLevel);
  const core = stageOf(level) === 0 ? stoneHut(g, rng, level, fresh) : tiledHouse(g, rng, level, fresh);
  return { geometry: g.build(), core, partCount: g.partCount };
}

// ---------------------------------------------------------------- stage A

function stoneHut(g: Geo, rng: Rng, level: number, fresh: Fresh): BuildingModel['core'] {
  const W = rng.range(3.7, 4.1), L = rng.range(4.7, 5.3), H = rng.range(1.75, 1.95), rise = rng.range(1.55, 1.8);
  const stone = vary(Pal.fieldstone, 0.07, rng.next());
  const extra = rng.fork(2);
  const cx = -1.1, cz = -1.2;
  const z1 = cz + L / 2, x1 = cx + W / 2;

  // Rubble walls on a footing of bigger stones, leaning in a little.
  g.part(() => {
    g.box(cx, -0.25, cz, W + 0.3, 0.5, L + 0.3, Pal.fieldstoneDark, { surf: Surf.Stone });
    g.box(cx, 0.2, cz, W, H - 0.2, L, stone, { surf: Surf.Stone, taper: 0.96, grime: 0.9 });
  }, fresh(1));
  // The thatch, steep enough to shed the winter rain, with the gable filled in wattle.
  g.part(() => pitchedRoof(g, cx, H, cz, W * 0.96, L * 0.96, rise, { kind: 'thatch', gable: tint(Pal.reedDark, 0.92), gableSurf: Surf.Reed }), fresh(1));
  // The door, in the gable end, under a timber lintel.
  g.part(() => {
    doorway(g, cx, 0, z1 - 0.03, '+z', 0.9, 1.5, { frame: Pal.timberDark, glow: true });
    g.box(cx, 1.5, z1 + 0.02, 1.5, 0.16, 0.2, Pal.timber, { surf: Surf.Wood });
    g.box(cx, 0, z1 + 0.55, 1.3, 0.07, 0.8, tint(Pal.bayRock, 0.92), { surf: Surf.Stone });
  }, fresh(1));
  g.part(() => hearth(g, cx + 2.2, 0, z1 + 1.0, extra), fresh(1));
  g.part(() => {
    pithos(g, x1 + 0.6, 0, z1 - 0.7, 0.72, extra);
    jar(g, x1 + 1.25, 0, z1 - 0.35, 1.0, extra);
    // Firewood against the wall, and a stone to sit on.
    for (let i = 0; i < 5; i++) g.strut([cx - W / 2 - 0.3, 0.07 + (i % 2) * 0.11, z1 - 1.6 + i * 0.12], [cx - W / 2 - 0.34, 0.07 + (i % 2) * 0.11, z1 - 0.5 + i * 0.12], 0.11, Pal.timber, { surf: Surf.Wood });
    g.box(cx + 1.25, 0, z1 + 0.5, 0.7, 0.34, 0.45, tint(Pal.bayRock, 0.95), { surf: Surf.Stone, taper: 0.85 });
  }, fresh(1));

  if (level >= 2) {
    const more = rng.fork(3);
    // A lean-to store against the east wall.
    const sx = x1 + 1.05, sz = cz - 0.3, sw = 2.0, sd = 3.0;
    g.part(() => {
      g.box(sx + 0.1, 0, sz - sd / 2 + 0.2, sw - 0.2, 1.25, 0.4, tint(stone, 0.96), { surf: Surf.Stone, grime: 0.8 });
      for (const zz of [sz - sd / 2 + 0.25, sz + sd / 2 - 0.15]) column(g, sx + sw / 2 - 0.2, 0, zz, 1.4, { style: 'post' });
      g.strut([sx + sw / 2 - 0.2, 1.36, sz - sd / 2 + 0.1], [sx + sw / 2 - 0.2, 1.36, sz + sd / 2], 0.1, Pal.timberDark, { surf: Surf.Wood });
    }, fresh(2));
    g.part(() => shedRoof(g, sx + 0.05, sz, sw + 0.4, sd + 0.3, H - 0.05, 1.42, '+x', 'thatch'), fresh(2));
    g.part(() => pithoi(g, [sx - 0.25, sz - 0.9], [sx - 0.25, sz + 0.9], 0, 3, more, 0.8), fresh(2));
    // The yard, walled in dry stone, with a gap for the gate.
    g.part(() => drystone(g, [-4.5, 4.4], [cx - 0.9, 4.4], 0, 0.8, more), fresh(2));
    g.part(() => drystone(g, [cx + 0.9, 4.4], [4.5, 4.4], 0, 0.8, more), fresh(2));
    g.part(() => drystone(g, [4.5, 4.4], [4.5, -1.6], 0, 0.8, more), fresh(2));
    g.part(() => drystone(g, [-4.5, 4.4], [-4.5, 1.2], 0, 0.8, more), fresh(2));
    // A vine trained over the door on two poles.
    g.part(() => {
      for (const s of [-1, 1]) g.strut([cx + s * 1.05, 0, z1 + 1.25], [cx + s * 1.05, 1.95, z1 + 1.25], 0.09, Pal.timber, { surf: Surf.Wood });
      for (const s of [-1, 1]) g.strut([cx + s * 1.05, 1.9, z1 + 1.25], [cx + s * 1.05, 2.0, z1 - 0.05], 0.07, Pal.timber, { surf: Surf.Wood });
      g.strut([cx - 1.25, 1.92, z1 + 1.25], [cx + 1.25, 1.92, z1 + 1.25], 0.07, Pal.timberLight, { surf: Surf.Wood });
      for (let i = 0; i < 6; i++) {
        const s = more.range(0.3, 0.44);
        g.cyl(cx - 1.0 + i * 0.4 + more.range(-0.06, 0.06), 1.78, z1 + more.range(0.35, 1.2), s, s * 0.6, more.range(0.26, 0.36), 6, vary(Pal.vine, 0.12, more.next()), { rotY: more.next() });
      }
      g.strut([cx - 1.05, 0, z1 + 1.2], [cx - 0.9, 1.85, z1 + 0.9], 0.06, Pal.timberDark);
    }, fresh(2));
    g.part(() => {
      shrub(g, -3.6, 0, 3.4, more, 1.1);
      g.box(3.4, 0, 3.2, 1.1, 0.5, 0.6, tint(Pal.bayRock, 0.93), { surf: Surf.Stone, taper: 0.9 });
      jar(g, 3.3, 0.5, 3.2, 0.8, more, 'bowl');
    }, fresh(2));
  }

  return { x: cx, z: cz, w: W + 0.8, d: L + 0.8, h: H + rise * 0.6 };
}

// ---------------------------------------------------------------- stage B

function tiledHouse(g: Geo, rng: Rng, level: number, fresh: Fresh): BuildingModel['core'] {
  const W = rng.range(4.5, 4.9), D = rng.range(4.0, 4.4), H = rng.range(2.75, 2.95), rise = rng.range(0.9, 1.05);
  const white = vary(Pal.whitewash, 0.03, rng.next());
  const paint = rng.pick([Pal.seaBlue, Pal.seaBlue, Pal.seaBlueDark, Pal.madder]);
  const extra = rng.fork(2);
  const cx = 0.7, cz = -2.1;
  const x0 = cx - W / 2, x1 = cx + W / 2, z1 = cz + D / 2;
  // The wing: lower, flat-roofed, on the west side.
  const WW = 2.5, WD = D - 0.7, WH = H - 0.35;
  const wx = x0 - WW / 2 + 0.05, wz = cz - 0.35;
  const wz1 = wz + WD / 2;

  // A course of squared grey stone, then whitewash.
  g.part(() => {
    g.box(cx, -0.3, cz, W + 0.2, 0.85, D + 0.2, Pal.ashlar, { surf: Surf.Stone, grime: 0.6 });
    g.box(wx, -0.3, wz, WW + 0.2, 0.85, WD + 0.2, Pal.ashlar, { surf: Surf.Stone, grime: 0.6 });
  }, fresh(3));
  g.part(() => g.box(cx, 0.55, cz, W, H - 0.55, D, white, { surf: Surf.Plaster, grime: 0.35 }), fresh(3));
  g.part(() => {
    g.box(wx, 0.55, wz, WW, WH - 0.55, WD, tint(white, 0.985), { surf: Surf.Plaster, grime: 0.35 });
    g.box(wx, WH, wz, WW - 0.4, 0.05, WD - 0.4, tint(Pal.plaster, 0.9));
    parapet(g, wx, WH, wz, WW, WD, 0.3, 0.2, white, Surf.Plaster);
  }, fresh(3));
  // The roof: low, of terracotta tile, its ridge along the street.
  g.part(() => pitchedRoof(g, cx, H, cz, W, D, rise, { ridge: 'x', kind: 'tile', gable: white }), fresh(3));

  // Door and windows on the street front, their woodwork painted.
  const doorX = cx - W * 0.16;
  g.part(() => {
    doorway(g, doorX, 0, z1, '+z', 0.95, 1.9, { frame: Pal.timberDark, leaf: paint });
    g.box(doorX, 0, z1 + 0.5, 1.5, 0.12, 0.7, Pal.ashlar, { surf: Surf.Stone });
    for (const wxp of [cx + W * 0.27]) {
      windowSlit(g, wxp, 1.25, z1, '+z', 0.6, 0.75);
      for (const s of [-1, 1]) g.box(wxp + s * 0.47, 1.2, z1 + 0.04, 0.3, 0.85, 0.05, paint, { surf: Surf.Wood });
      g.box(wxp, 1.1, z1 + 0.06, 0.9, 0.08, 0.14, Pal.ashlar, { surf: Surf.Stone });
    }
    // One window in the gable end, facing east.
    windowSlit(g, x1, 1.3, cz + 0.2, '+x', 0.6, 0.75);
    for (const s of [-1, 1]) g.box(x1 + 0.04, 1.25, cz + 0.2 + s * 0.47, 0.05, 0.85, 0.3, paint, { surf: Surf.Wood });
    windowSlit(g, wx, 1.3, wz1, '+z', 0.5, 0.6);
  }, fresh(3));
  // A porch over the door: two painted posts and a strip of tile.
  g.part(() => {
    for (const s of [-1, 1]) column(g, doorX + s * 1.0, 0.12, z1 + 1.0, 2.0, { style: 'post', color: Pal.madder });
    g.strut([doorX - 1.2, 2.1, z1 + 1.0], [doorX + 1.2, 2.1, z1 + 1.0], 0.1, Pal.timberDark, { surf: Surf.Wood });
    shedRoof(g, doorX, z1 + 0.56, 2.7, 1.3, 2.5, 2.22, '+z', 'tile');
  }, fresh(3));
  g.part(() => {
    pithos(g, x1 - 0.5, 0, z1 + 0.55, 0.85, extra);
    g.box(cx + W * 0.27, 0, z1 + 0.32, 1.3, 0.4, 0.4, Pal.ashlar, { surf: Surf.Stone });
  }, fresh(3));

  if (level >= 4) {
    const more = rng.fork(3);
    const UH = 2.25, top = WH + UH;
    // The upper room, on the wing, with its own small roof.
    g.part(() => g.box(wx, WH, wz, WW - 0.06, UH, WD - 0.06, white, { surf: Surf.Plaster, grime: 0.2 }), fresh(4));
    g.part(() => pitchedRoof(g, wx, top, wz, WW - 0.06, WD - 0.06, 0.72, { ridge: 'z', kind: 'tile', gable: white }), fresh(4));
    // Its balcony over the street, on brackets, with a door opening onto it.
    g.part(() => {
      const by = WH + 0.05, bz = wz1 + 0.5;
      g.box(wx, by - 0.1, bz, WW - 0.2, 0.1, 1.0, Pal.timber, { surf: Surf.Wood });
      for (const s of [-1, 1]) {
        g.strut([wx + s * (WW / 2 - 0.25), by - 0.75, wz1 + 0.02], [wx + s * (WW / 2 - 0.25), by - 0.1, bz + 0.4], 0.09, Pal.timberDark, { surf: Surf.Wood });
        g.strut([wx + s * (WW / 2 - 0.15), by, bz + 0.45], [wx + s * (WW / 2 - 0.15), by + 0.85, bz + 0.45], 0.07, paint);
        g.strut([wx + s * (WW / 2 - 0.15), by + 0.82, wz1 + 0.05], [wx + s * (WW / 2 - 0.15), by + 0.82, bz + 0.45], 0.06, paint);
      }
      g.strut([wx - WW / 2 + 0.15, by + 0.82, bz + 0.45], [wx + WW / 2 - 0.15, by + 0.82, bz + 0.45], 0.06, paint);
      for (let i = 1; i < 5; i++) g.strut([wx - WW / 2 + 0.15 + (i * (WW - 0.3)) / 5, by, bz + 0.45], [wx - WW / 2 + 0.15 + (i * (WW - 0.3)) / 5, by + 0.8, bz + 0.45], 0.04, paint);
      doorway(g, wx, by, wz1 - 0.03, '+z', 0.8, 1.7, { frame: Pal.timberDark, leaf: paint });
      windowSlit(g, wx + WW / 2 - 0.03, WH + 1.2, wz, '+x', 0.55, 0.7);
    }, fresh(4));
    // The court: a whitewashed wall with a stone coping, and a gate in it.
    const court = (ax: number, az: number, bx: number, bz: number): void => {
      const len = Math.hypot(bx - ax, bz - az), along = Math.abs(bx - ax) > Math.abs(bz - az);
      g.box((ax + bx) / 2, -0.1, (az + bz) / 2, along ? len : 0.34, 1.3, along ? 0.34 : len, white, { surf: Surf.Plaster, grime: 0.5 });
      g.box((ax + bx) / 2, 1.2, (az + bz) / 2, along ? len + 0.06 : 0.46, 0.1, along ? 0.46 : len + 0.06, Pal.ashlar, { surf: Surf.Stone });
    };
    const gateX = doorX + 0.4;
    g.part(() => court(-4.5, 4.45, gateX - 0.8, 4.45), fresh(4));
    g.part(() => court(gateX + 0.8, 4.45, 4.6, 4.45), fresh(4));
    g.part(() => court(4.6, 4.6, 4.6, z1 - 1.2), fresh(4));
    g.part(() => court(-4.6, 4.6, -4.6, wz1 + 0.4), fresh(4));
    g.part(() => {
      for (const s of [-1, 1]) g.box(gateX + s * 0.8, -0.1, 4.45, 0.42, 1.75, 0.42, Pal.ashlar, { surf: Surf.Stone });
      g.box(gateX, 1.65, 4.45, 2.2, 0.16, 0.36, Pal.timberDark, { surf: Surf.Wood });
    }, fresh(4));
    g.part(() => olive(g, 3.0, 0, 2.5, more.range(2.7, 3.1), more), fresh(4));
    g.part(() => {
      pithoi(g, [-4.0, 1.7], [-4.0, 3.5], 0, 3, more, 0.95);
      // A paved patch, a bench and a quern.
      g.box(-2.3, 0, 2.6, 2.4, 0.05, 2.6, tint(Pal.ashlar, 0.93), { surf: Surf.Stone });
      g.box(-2.4, 0.05, 3.7, 1.6, 0.36, 0.42, Pal.ashlar, { surf: Surf.Stone });
      g.cyl(-1.7, 0.05, 2.2, 0.36, 0.32, 0.22, 9, tint(Pal.fieldstone, 0.95), { surf: Surf.Stone });
      shrub(g, 4.0, 0, 0.4, more, 0.9);
    }, fresh(4));
    return { x: cx - 1.2, z: cz, w: W + WW + 0.3, d: D + 0.4, h: top - 0.2 };
  }

  return { x: cx - 1.2, z: cz, w: W + WW + 0.3, d: D + 0.4, h: H + 0.3 };
}
