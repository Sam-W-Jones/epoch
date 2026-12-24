import { Rng } from '../../core/rng';
import { Geo, Surf } from '../geo';
import { freshness, stageOf, type BuildingModel, type ModelSite } from '../model';
import { Pal, blend, vary } from '../palette';
import { DECK, DECK_SIDE, LIFT } from '../seat';
import { drystone } from './parts';

/** The terrace a town building stands on at the beach: a stone platform built out over the sand. */
export function buildDeck(level: number, seed: number, prevLevel: number, site: ModelSite): BuildingModel {
  const g = new Geo();
  const rng = new Rng(seed + 7);
  const fresh = freshness(level, prevLevel);
  const first = stageOf(level) * 2 + 1;
  const cx = site.cx ?? 0, cz = site.cz ?? 0;
  const x0 = cx - site.w / 2 - DECK_SIDE, x1 = cx + site.w / 2 + DECK_SIDE;
  const z0 = cz - site.d / 2 + 0.3, bank = cz + site.d / 2, z1 = bank + DECK;
  const mid = (x0 + x1) / 2;
  g.part(() => g.box(mid, -1.3, (bank - 0.3 + z1) / 2, x1 - x0, 1.3 + LIFT - 0.05, z1 - bank + 0.3, vary(Pal.fieldstone, 0.06, rng.next()), { surf: Surf.Stone, grime: 0.7 }), fresh(first));
  g.part(() => g.box(mid, -0.15, (z0 + z1) / 2, x1 - x0, LIFT + 0.15, z1 - z0, blend(Pal.bayDust, Pal.fieldstone, 0.4), { surf: Surf.Stone, noBottom: true }), fresh(first));
  g.part(() => drystone(g, [x0 + 0.25, z1 - 0.25], [x1 - 0.25, z1 - 0.25], LIFT, 0.35, rng), fresh(first));
  return { geometry: g.build(), core: { x: cx, z: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0, h: 0.5 }, partCount: g.partCount };
}
