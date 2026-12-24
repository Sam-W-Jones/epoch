import { Rng } from '../../core/rng';
import { Geo } from '../geo';
import { freshness, stageOf, type BuildingModel, type ModelSite } from '../model';
import { Pal, blend, vary } from '../palette';
import { LIFT } from '../seat';
import { drystone, olive, pithoi } from './parts';

/** The yard a building stands in on a field or on the outcrop: a court of beaten earth over the tilled soil or the cut rock. */
export function buildYard(level: number, seed: number, prevLevel: number, site: ModelSite): BuildingModel {
  const g = new Geo();
  const rng = new Rng(seed + 11);
  const fresh = freshness(level, prevLevel);
  const stage = stageOf(level), first = stage * 2 + 1;
  const cx = site.cx ?? 0, cz = site.cz ?? 0, hw = site.w / 2, hd = site.d / 2;
  g.part(() => g.box(cx, -0.22, cz, hw * 2, 0.22 + LIFT, hd * 2, vary(blend(Pal.bayEarth, Pal.bayDust, 0.5), 0.05, rng.next()), { grime: 0.5, noBottom: true }), fresh(first));
  if (site.w >= 16) {
    for (const s of [-1, 1]) {
      const x = cx + s * (hw - 0.4);
      g.part(() => drystone(g, [x, cz - hd + 0.4], [x, cz + hd - 0.4], LIFT, stage === 0 ? 0.7 : 0.9, rng), fresh(first));
    }
    // Whatever stands in the yard keeps to its east end: the building may reach to within two metres of the west wall.
    if (site.w >= 18 && level % 2 === 0) {
      g.part(() => pithoi(g, [cx + hw - 1.3, cz - hd + 1.2], [cx + hw - 1.3, cz - hd + 3.6], LIFT, 3, rng, 0.9), fresh(first + 1));
      g.part(() => olive(g, cx + hw - 1.6, LIFT, cz + hd - 1.6, rng.range(2.3, 2.65), rng), fresh(first + 1));
    }
  }
  return { geometry: g.build(), core: { x: cx, z: cz, w: hw * 2, d: hd * 2, h: 0.3 }, partCount: g.partCount };
}
