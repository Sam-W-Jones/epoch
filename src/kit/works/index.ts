import { Rng } from '../../core/rng';
import type { WorkId } from '../../data/works';
import { Geo } from '../geo';
import { canals, kerbs, paving } from './lines';
import type { WorkCtx, WorkModel } from './model';
import { barge, boats, burial, orchard, sheepfold, weirs } from './river';
import { caravan, cartshed, donkeys, muster, watch } from './road';
import { council, dyeworks, festival, pits, potter, school, smithy, stele, well, type Built } from './town';

export { buildCamp } from './camp';
export { flatCtx, type WorkCtx, type WorkModel } from './model';

/**
 * The model of a public work.
 *
 * @param prevRank the rank that stood before, so that only the new length of
 *   a ranked work animates. Pass 0 to animate everything.
 */
export function buildWork(id: WorkId, rank: number, prevRank: number, ctx: WorkCtx): WorkModel {
  const g = new Geo();
  const rng = new Rng(ctx.seed);
  const built = recipe(id, g, rng, ctx, rank, prevRank);
  return { geometry: g.build(), partCount: g.partCount, ...built };
}

function recipe(id: WorkId, g: Geo, rng: Rng, ctx: WorkCtx, rank: number, prevRank: number): Built {
  switch (id) {
    case 'well': return well(g, rng);
    case 'council': return council(g, rng);
    case 'stele': return stele(g, rng);
    case 'festival': return festival(g, rng, ctx);
    case 'pits': return pits(g, rng);
    case 'school': return school(g, rng);
    case 'smithy': return smithy(g, rng);
    case 'dyeworks': return dyeworks(g, rng);
    case 'potter': return potter(g, rng);
    case 'caravan': return caravan(g, rng);
    case 'donkeys': return donkeys(g, rng);
    case 'muster': return muster(g, rng);
    case 'cartshed': return cartshed(g, rng);
    case 'watch': return watch(g, rng, ctx);
    case 'boats': return boats(g, rng, ctx);
    case 'barge': return barge(g, rng, ctx);
    case 'weirs': return weirs(g, rng, ctx);
    case 'sheepfold': return sheepfold(g, rng, ctx);
    case 'burial': return burial(g, rng, ctx);
    case 'orchard': return orchard(g, rng, ctx);
    case 'canals': return canals(g, rng, ctx, rank, prevRank);
    case 'paving': return paving(g, rng, ctx);
  }
}

/** The brick kerbs a city-state lays along its streets. Not a work: it comes with the epoch. */
export function buildKerbs(ctx: WorkCtx): WorkModel {
  const g = new Geo();
  const built = kerbs(g, new Rng(ctx.seed), ctx);
  return { geometry: g.build(), partCount: g.partCount, ...built };
}
