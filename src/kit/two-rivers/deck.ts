import { Rng } from '../../core/rng';
import { Geo, Surf } from '../geo';
import { freshness, stageOf, type BuildingModel, type ModelSite } from '../model';
import { Pal, vary } from '../palette';
import { DECK, DECK_SIDE, LIFT } from '../seat';

/** The deck a town building stands on at the river bank: planks on piles, from the bank out over the water. */
export function buildDeck(level: number, seed: number, prevLevel: number, site: ModelSite): BuildingModel {
  const g = new Geo();
  const rng = new Rng(seed + 7);
  const fresh = freshness(level, prevLevel);
  const first = stageOf(level) * 2 + 1;
  const cx = site.cx ?? 0, cz = site.cz ?? 0;
  const x0 = cx - site.w / 2 - DECK_SIDE, x1 = cx + site.w / 2 + DECK_SIDE;
  const z0 = cz - site.d / 2 + 0.3, bank = cz + site.d / 2, z1 = bank + DECK;
  const bays = Math.max(1, Math.round((x1 - x0) / 2.1)), bay = (x1 - x0) / bays;
  const planks = Math.max(1, Math.floor(bay / 0.345)), plank = bay / planks;
  const pile = (x: number, z: number, top: number): void => { g.strut([x, -2.2, z], [x, top, z], 0.16, Pal.timberDark); };
  for (let i = 0; i < bays; i++) {
    g.part(() => {
      const bx = x0 + i * bay;
      for (let k = 0; k < planks; k++) g.box(bx + (k + 0.5) * plank, LIFT - 0.07, (z0 + z1) / 2, plank - 0.035, 0.07, z1 - z0, vary(Pal.timberLight, 0.16, rng.next()), { surf: Surf.Wood });
      g.strut([bx + 0.08, LIFT - 0.15, z0], [bx + 0.08, LIFT - 0.15, z1 - 0.05], 0.1, Pal.timber);
      pile(bx + 0.08, z1 - 0.15, LIFT + 0.45);
      pile(bx + 0.08, bank + DECK / 2, LIFT - 0.1);
    }, fresh(first));
  }
  g.part(() => {
    g.strut([x1 - 0.08, LIFT - 0.15, z0], [x1 - 0.08, LIFT - 0.15, z1 - 0.05], 0.1, Pal.timber);
    pile(x1 - 0.08, z1 - 0.15, LIFT + 0.45);
    pile(x1 - 0.08, bank + DECK / 2, LIFT - 0.1);
    g.strut([x0 + 0.05, LIFT - 0.15, z1 - 0.1], [x1 - 0.05, LIFT - 0.15, z1 - 0.1], 0.11, Pal.timber);
  }, fresh(first));
  return { geometry: g.build(), core: { x: cx, z: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0, h: 0.5 }, partCount: g.partCount };
}
