import type { Color } from 'three';
import { Rng } from '../../core/rng';
import { Geo, Surf } from '../geo';
import { freshness, stageOf, type BuildingModel, type Fresh } from '../model';
import { Pal, tint, vary } from '../palette';
import { awning, balance, basket, doorway, jar, sacks, stall } from '../parts';
import { column, pitchedRoof, pithoi, pithos } from './parts';

/**
 * The Aegean market, levels 1–4.
 *
 *   1  two shaded stalls and their wares                 (stage A)
 *   2  + two more stalls round a boundary stone          (stage A, adorned)
 *   3  a stoa: a long colonnade with shops behind it     (stage B)
 *   4  + a second wing, a paved court, a weighing table  (stage B, adorned)
 *
 * The front is +z. Odd levels rebuild; even levels add.
 */
export function buildMarket(level: number, seed: number, prevLevel: number): BuildingModel {
  const g = new Geo();
  const rng = new Rng(seed);
  const fresh = freshness(level, prevLevel);
  const stage = stageOf(level);
  const core = stage === 0 ? stalls(g, rng, level, fresh) : stoa(g, rng, level, fresh);
  return { geometry: g.build(), core, partCount: g.partCount, lamp: stage === 0 ? [0.3, 1.9, 0.9] : [0, 2.4, -1.5] };
}

/** Pots set out on a cloth spread on the ground (the cloth is drawn separately). */
function potsOnCloth(g: Geo, x: number, z: number, w: number, d: number, rng: Rng): void {
  const n = Math.max(2, Math.floor(w / 0.55));
  for (let i = 0; i < n * 2; i++) {
    const px = x - w / 2 + 0.3 + ((w - 0.6) * (i % n)) / Math.max(1, n - 1), pz = z - d / 4 + Math.floor(i / n) * (d / 2);
    jar(g, px + rng.range(-0.06, 0.06), 0.04, pz, rng.range(0.7, 1.05), rng, rng.pick(['jar', 'bowl', 'amphora', 'bowl'] as const));
  }
}

// ---------------------------------------------------------------- stage A

function stalls(g: Geo, rng: Rng, level: number, fresh: Fresh): BuildingModel['core'] {
  const extra = rng.fork(2);
  g.part(() => stall(g, -2.6, 0, -2.2, 0, Pal.seaBlue, rng), fresh(1));
  g.part(() => stall(g, 2.0, 0, -2.2, 0, Pal.madder, rng), fresh(1));
  // Pots spread on a cloth by the street, and baskets of olives and grain.
  g.part(() => g.box(-0.6, 0, 3.6, 1.8, 0.04, 1.1, tint(Pal.wool, 0.92), { surf: Surf.Cloth }), fresh(1));
  g.part(() => potsOnCloth(g, -0.6, 3.6, 1.8, 1.1, extra), fresh(1));
  g.part(() => {
    basket(g, 0.2, 0, -0.6, 1.2, Pal.olive);
    basket(g, 0.7, 0, -0.35, 1.0, Pal.saffron);
  }, fresh(1));
  // Oil: a pithos of it, and amphorae ready to carry off.
  g.part(() => {
    pithos(g, -1.3, 0, -0.2, 0.65, extra);
    jar(g, 1.35, 0, -0.25, 1.2, extra, 'amphora');
    jar(g, 1.78, 0, -0.1, 1.1, extra, 'amphora');
  }, fresh(1));
  g.part(() => {
    // A plank bench for the sellers.
    g.box(0.9, 0, 0.7, 1.0, 0.4, 0.36, Pal.timberLight, { surf: Surf.Wood, taper: [1, 0.9] });
    jar(g, 1.2, 0.4, 0.7, 0.6, extra, 'jar');
  }, fresh(1));

  if (level >= 2) {
    const more = rng.fork(3);
    g.part(() => stall(g, -3.2, 0, 1.8, Math.PI / 2, Pal.saffron, more), fresh(2));
    g.part(() => stall(g, 1.9, 0, 2.4, 0, Pal.seaBlue, more), fresh(2));
    // The boundary stone: a squared pillar marking the market's peace.
    g.part(() => {
      g.box(0, -0.1, 0.4, 0.62, 0.22, 0.62, tint(Pal.fieldstone, 0.92), { surf: Surf.Stone, grime: 0.6 });
      g.box(0, 0.12, 0.4, 0.4, 1.48, 0.4, vary(Pal.bayRock, 0.05, more.next()), { surf: Surf.Stone, taper: 0.88, grime: 0.5 });
      g.box(0, 1.6, 0.4, 0.38, 0.06, 0.38, tint(Pal.bayRock, 0.9), { surf: Surf.Stone, taper: 0.7 });
      g.box(0, 0.9, 0.61, 0.24, 0.3, 0.02, Pal.madder, { surf: Surf.Plaster });
    }, fresh(2));
    g.part(() => sacks(g, 3.6, 0, 0.4, 5, more), fresh(2));
    g.part(() => {
      pithos(g, -0.9, 0, 1.6, 0.7, more);
      for (let i = 0; i < 3; i++) jar(g, 0.8 + i * 0.4, 0, 4.25, more.range(1.1, 1.3), more, 'amphora');
    }, fresh(2));
    return { x: 0.1, z: 0, w: 8.4, d: 7.8, h: 2.4 };
  }
  return { x: -0.3, z: -2.0, w: 7.6, d: 2.6, h: 2.4 };
}

// ---------------------------------------------------------------- stage B

function stoa(g: Geo, rng: Rng, level: number, fresh: Fresh): BuildingModel['core'] {
  const white = vary(Pal.whitewash, 0.03, rng.next());
  const paint = rng.pick([Pal.seaBlue, Pal.seaBlue, Pal.seaBlueDark]);
  const extra = rng.fork(2);
  const X = 4.3, z0 = -4.2, zs = -2.9, zcol = -0.95, S = 0.3, H = 3.05, rise = 0.75;
  const cz = (z0 + zcol + 0.2) / 2, D = zcol + 0.2 - z0;
  const cols = [-3.0, -1.8, -0.6, 0.6, 1.8, 3.0];

  // The stylobate: a long step of grey stone, and a lower step before it.
  g.part(() => {
    g.box(0, -0.3, (z0 - 0.55) / 2, 2 * X, S + 0.3, -0.55 - z0, Pal.ashlar, { surf: Surf.Stone, grime: 0.6 });
    g.box(0, -0.3, -0.375, 2 * X, 0.45, 0.35, tint(Pal.ashlar, 0.95), { surf: Surf.Stone });
  }, fresh(3));
  // The shops along the back: a base course, then whitewash.
  g.part(() => {
    g.box(0, S, (z0 + zs) / 2, 2 * X, 0.55, zs - z0, Pal.ashlar, { surf: Surf.Stone, grime: 0.5 });
    g.box(0, S + 0.55, (z0 + zs) / 2, 2 * X, H - S - 0.55, zs - z0, white, { surf: Surf.Plaster, grime: 0.3 });
  }, fresh(3));
  // The end walls, closing the colonnade at either end.
  g.part(() => {
    for (const s of [-1, 1]) {
      g.box(s * (X - 0.2), S, (zs + zcol) / 2, 0.4, 0.55, zcol - zs + 0.15, Pal.ashlar, { surf: Surf.Stone });
      g.box(s * (X - 0.2), S + 0.55, (zs + zcol) / 2, 0.4, H - S - 0.55, zcol - zs + 0.15, white, { surf: Surf.Plaster, grime: 0.3 });
    }
  }, fresh(3));
  // A row of shop doors in the back wall, their leaves painted.
  g.part(() => {
    for (const [i, x] of [-2.4, -0.8, 0.8, 2.4].entries()) doorway(g, x, S, zs, '+z', 0.95, 1.9, { frame: Pal.timberDark, leaf: i % 2 ? Pal.madder : paint });
  }, fresh(3));
  // The colonnade: red Minoan columns under a timber beam with a painted face.
  g.part(() => {
    for (const x of cols) column(g, x, S, zcol, H - S - 0.2, { style: 'minoan', radius: 0.19 });
  }, fresh(3));
  g.part(() => {
    g.box(0, H - 0.2, zcol, 2 * X, 0.22, 0.36, Pal.timberDark, { surf: Surf.Wood });
    g.box(0, H - 0.16, zcol + 0.19, 2 * X, 0.12, 0.03, paint, { surf: Surf.Plaster });
  }, fresh(3));
  g.part(() => pitchedRoof(g, 0, H, cz, 2 * X, D, rise, { ridge: 'x', kind: 'tile', gable: white }), fresh(3));
  // Wares set out between the columns and before the shop doors.
  g.part(() => {
    const goods: Color[] = [Pal.seaBlue, Pal.wool, Pal.saffron, Pal.madder];
    const zw = zcol - 0.3;
    for (const [i, x] of [-2.4, -1.2, 0, 1.2, 2.4].entries()) {
      const k = i % 3;
      if (k === 0) {
        jar(g, x - 0.12, S, zw + 0.05, 1.15, extra, 'amphora');
        jar(g, x + 0.18, S, zw - 0.15, 0.9, extra, 'jar');
      } else if (k === 1) {
        for (let j = 0; j < 3; j++) g.box(x, S + j * 0.13, zw - 0.05, 0.5, 0.13, 0.4, tint(goods[(i + j) % goods.length] as Color, 1 - j * 0.04), { surf: Surf.Cloth, rotY: extra.range(-0.15, 0.15) });
      } else {
        basket(g, x - 0.12, S, zw, 0.9, Pal.olive);
        basket(g, x + 0.17, S, zw - 0.25, 0.8, Pal.saffron);
      }
    }
    for (const x of [-1.6, 1.6]) {
      g.box(x, S, zs + 0.45, 0.6, 0.6, 0.45, tint(Pal.ashlar, 0.95), { surf: Surf.Stone });
      jar(g, x - 0.15, S + 0.6, zs + 0.45, 0.5, extra, 'bowl');
      jar(g, x + 0.15, S + 0.6, zs + 0.45, 0.5, extra, 'jar');
    }
  }, fresh(3));
  // Out front, a trader's shade of striped cloth over a trestle, and oil in pithoi.
  g.part(() => {
    awning(g, 2.6, 0, 1.4, 2.0, 1.4, 2.0, Pal.saffron, { stripes: Pal.seaBlue, drop: 0.35 });
    g.box(2.6, 0.62, 1.5, 1.7, 0.07, 0.7, Pal.timberLight, { surf: Surf.Wood });
    for (const s of [-1, 1]) g.box(2.6 + s * 0.7, 0, 1.5, 0.1, 0.62, 0.6, Pal.timber, { surf: Surf.Wood });
    for (let i = 0; i < 4; i++) g.box(2.05 + i * 0.37, 0.69, 1.5, 0.28, 0.12, 0.3, [Pal.madder, Pal.wool, Pal.seaBlue, Pal.saffron][i] as Color, { surf: Surf.Cloth });
  }, fresh(3));
  g.part(() => pithoi(g, [4.05, 0.3], [4.05, 2.5], 0, 2, extra, 0.72), fresh(3));

  if (level >= 4) {
    const more = rng.fork(4);
    // The second wing, at right angles on the west, its colonnade facing east.
    const wx0 = -X, wcx = -1.8, wz0 = zcol, wz1 = 3.6, wb = -3.9;
    g.part(() => g.box((wx0 - 1.45) / 2, -0.3, (-0.55 + wz1) / 2, -1.45 - wx0, S + 0.3, wz1 + 0.55, Pal.ashlar, { surf: Surf.Stone, grime: 0.6 }), fresh(4));
    g.part(() => {
      g.box((wx0 + wb) / 2, S, (wz0 + wz1) / 2, wb - wx0, 0.55, wz1 - wz0, Pal.ashlar, { surf: Surf.Stone });
      g.box((wx0 + wb) / 2, S + 0.55, (wz0 + wz1) / 2, wb - wx0, H - S - 0.55, wz1 - wz0, white, { surf: Surf.Plaster, grime: 0.3 });
      g.box((wx0 + wcx + 0.2) / 2, S, wz1 - 0.2, wcx + 0.2 - wx0, 0.55, 0.4, Pal.ashlar, { surf: Surf.Stone });
      g.box((wx0 + wcx + 0.2) / 2, S + 0.55, wz1 - 0.2, wcx + 0.2 - wx0, H - S - 0.55, 0.4, white, { surf: Surf.Plaster, grime: 0.3 });
    }, fresh(4));
    g.part(() => {
      for (const z of [0.4, 1.95]) doorway(g, wb, S, z, '+x', 0.9, 1.85, { frame: Pal.timberDark, leaf: paint });
      g.box((wx0 + wcx + 0.2) / 2, H - 0.75, wz1 + 0.01, 2.0, 0.12, 0.04, paint, { surf: Surf.Plaster });
    }, fresh(4));
    g.part(() => {
      for (const z of [0.35, 1.6, 2.85]) column(g, wcx, S, z, H - S - 0.2, { style: 'minoan', radius: 0.19 });
      g.box(wcx, H - 0.2, (wz0 + wz1) / 2, 0.36, 0.22, wz1 - wz0, Pal.timberDark, { surf: Surf.Wood });
      g.box(wcx + 0.19, H - 0.16, (wz0 + wz1) / 2 + 0.2, 0.03, 0.12, wz1 - wz0 - 0.4, paint, { surf: Surf.Plaster });
    }, fresh(4));
    g.part(() => pitchedRoof(g, (wx0 + wcx) / 2, H, (wz0 + wz1) / 2, wcx - wx0, wz1 - wz0, 0.6, { ridge: 'z', kind: 'tile', gable: white, eaves: 0.2 }), fresh(4));
    // The court between the wings, paved in pale stone.
    g.part(() => g.box((-1.45 + 4.45) / 2, 0, (-0.2 + 4.45) / 2, 4.45 + 1.45, 0.05, 4.45 + 0.2, tint(Pal.ashlar, 1.03), { surf: Surf.Stone }), fresh(4));
    // The weighing table: a stone slab on two blocks, a balance and its weights.
    g.part(() => {
      for (const s of [-1, 1]) g.box(0.4 + s * 0.65, 0.05, 2.8, 0.3, 0.72, 0.55, Pal.ashlar, { surf: Surf.Stone, grime: 0.5 });
      g.box(0.4, 0.77, 2.8, 1.8, 0.1, 0.8, tint(Pal.ashlar, 1.02), { surf: Surf.Stone });
      balance(g, 0.4, 0.87, 2.65);
      for (let i = 0; i < 4; i++) g.box(-0.25 + i * 0.13, 0.87, 3.0, 0.1 - i * 0.015, 0.09 - i * 0.012, 0.1 - i * 0.015, i % 2 ? Pal.bronze : Pal.fieldstoneDark, { surf: i % 2 ? Surf.Glazed : Surf.Stone });
      g.box(1.05, 0.87, 3.0, 0.22, 0.08, 0.16, tint(Pal.fieldstone, 0.9), { surf: Surf.Stone, taper: 0.8 });
    }, fresh(4));
    // A few amphorae waiting to be weighed, and goods under the new wing.
    g.part(() => {
      for (let i = 0; i < 4; i++) jar(g, 3.0 + (i % 2) * 0.42, 0.05, 3.3 + Math.floor(i / 2) * 0.45, more.range(1.15, 1.35), more, 'amphora');
      jar(g, -0.7, 0.05, 1.5, 1.25, more, 'amphora');
    }, fresh(4));
    g.part(() => {
      sacks(g, -2.9, S, 2.7, 4, more);
      basket(g, -3.1, S, 1.2, 1.0, Pal.olive);
      basket(g, -2.7, S, 0.95, 0.9, Pal.saffron);
      for (let j = 0; j < 3; j++) g.box(-3.2, S + j * 0.13, -0.2, 0.45, 0.13, 0.5, j === 1 ? Pal.madder : Pal.wool, { surf: Surf.Cloth });
    }, fresh(4));
    return { x: 0, z: (z0 + wz1) / 2, w: 2 * X + 0.4, d: wz1 - z0 + 0.4, h: H + rise };
  }
  return { x: 0, z: cz, w: 2 * X + 0.4, d: D + 0.4, h: H + rise };
}
