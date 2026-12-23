import { Rng } from '../../core/rng';
import type { WorkId } from '../../data/heritages/aegean/works';
import { Geo } from '../geo';
import type { Built, WorkCtx, WorkModel } from '../model';
import { chariots, goats, mules, muster, purple, tombs, vineyard, watch } from './land';
import { kerbs, paving, terraces } from './lines';
import { galley, mole, nets, saltpans, ships, shipsheds } from './sea';
import { archive, assembly, cisterns, festival, fountain, lawstone, potter, smithy } from './town';

/**
 * The model of an Aegean public work.
 *
 * @param prevRank the rank that stood before, so that only the new length of
 *   a ranked work animates. Pass 0 to animate everything.
 */
export function buildWork(id: string, rank: number, prevRank: number, ctx: WorkCtx): WorkModel {
  const g = new Geo();
  const rng = new Rng(ctx.seed);
  const built = recipe(id as WorkId, g, rng, ctx, rank, prevRank);
  return { geometry: g.build(), partCount: g.partCount, ...built };
}

function recipe(id: WorkId, g: Geo, rng: Rng, ctx: WorkCtx, rank: number, prevRank: number): Built {
  switch (id) {
    case 'fountain': return fountain(g, rng);
    case 'assembly': return assembly(g, rng);
    case 'lawstone': return lawstone(g, rng);
    case 'festival': return festival(g, rng, ctx);
    case 'potter': return potter(g, rng, ctx);
    case 'smithy': return smithy(g, rng, ctx);
    case 'archive': return archive(g, rng, ctx);
    case 'cisterns': return cisterns(g, rng, ctx);
    case 'chariots': return chariots(g, rng, ctx);
    case 'mules': return mules(g, rng, ctx);
    case 'muster': return muster(g, rng, ctx);
    case 'goats': return goats(g, rng, ctx);
    case 'tombs': return tombs(g, rng, ctx);
    case 'vineyard': return vineyard(g, rng, ctx);
    case 'watch': return watch(g, rng, ctx);
    case 'purple': return purple(g, rng, ctx);
    case 'nets': return nets(g, rng, ctx);
    case 'shipsheds': return shipsheds(g, rng, ctx);
    case 'mole': return mole(g, rng, ctx);
    case 'galley': return galley(g, rng, ctx);
    case 'ships': return ships(g, rng, ctx);
    case 'saltpans': return saltpans(g, rng, ctx);
    case 'terraces': return terraces(g, rng, ctx, rank, prevRank);
    case 'paving': return paving(g, rng, ctx);
  }
}

/** The stone kerbs and drains a city-state lays along its streets. Not a work: it comes with the epoch. */
export function buildKerbs(ctx: WorkCtx): WorkModel {
  const g = new Geo();
  const built = kerbs(g, new Rng(ctx.seed), ctx);
  return { geometry: g.build(), partCount: g.partCount, ...built };
}
