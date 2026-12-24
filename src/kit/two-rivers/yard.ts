import { Rng } from '../../core/rng';
import { Geo, Surf } from '../geo';
import { freshness, stageOf, type BuildingModel, type ModelSite } from '../model';
import { Pal, tint, vary } from '../palette';
import { jarCluster, palm, wattleFence } from '../parts';
import { LIFT } from '../seat';

/** The yard a building stands in on a field or on the clay: a court of beaten earth over the tilled soil or the dug clay. */
export function buildYard(level: number, seed: number, prevLevel: number, site: ModelSite): BuildingModel {
  const g = new Geo();
  const rng = new Rng(seed + 11);
  const fresh = freshness(level, prevLevel);
  const stage = stageOf(level), first = stage * 2 + 1;
  const cx = site.cx ?? 0, cz = site.cz ?? 0, hw = site.w / 2, hd = site.d / 2;
  g.part(() => g.box(cx, -0.22, cz, hw * 2, 0.22 + LIFT, hd * 2, vary(Pal.path, 0.05, rng.next()), { grime: 0.5, noBottom: true }), fresh(first));
  if (site.w >= 16) {
    for (const s of [-1, 1]) {
      const x = cx + s * (hw - 0.35);
      if (stage === 0) g.part(() => wattleFence(g, [x, cz - hd + 0.4], [x, cz + hd - 0.4], LIFT, 0.85, rng), fresh(first));
      else g.part(() => g.box(x, LIFT, cz, 0.32, 1.0, hd * 2 - 0.8, tint(Pal.mudbrick, 0.95), { surf: Surf.Brick, grime: 1, taper: [0.85, 1] }), fresh(first));
    }
    // Whatever stands in the yard keeps to its east end: the building may reach to within two metres of the west fence.
    g.part(() => jarCluster(g, cx + hw - 1.3, LIFT, cz - hd + 1.4, 3, rng), fresh(first));
    if (site.w >= 18 && level % 2 === 0) g.part(() => palm(g, cx + hw - 2.6, LIFT, cz + hd - 2.6, rng.range(3.4, 4.2), rng), fresh(first + 1));
  }
  return { geometry: g.build(), core: { x: cx, z: cz, w: hw * 2, d: hd * 2, h: 0.3 }, partCount: g.partCount };
}
