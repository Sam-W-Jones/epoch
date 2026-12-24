import type { BuildingId } from '../../data/buildings';
import { underOf } from '../../data/ground';
import type { V3 } from '../geo';
import type { BuildingModel, ModelSite } from '../model';
import { joinModels, LIFT, seatModel } from '../seat';
import { buildDeck } from './deck';
import { buildFarm } from './farm';
import { buildFishery } from './fishery';
import { buildHall } from './hall';
import { buildHouse } from './house';
import { buildBeacon, buildLabyrinth, buildTholos } from './legends';
import { buildMarket } from './market';
import { buildQuarry } from './quarry';
import { buildShrine } from './shrine';
import { SEATS } from './seats';
import { buildStorehouse } from './storehouse';
import { buildWall } from './wall';
import { buildWoodcutter } from './woodcutter';
import { buildYard } from './yard';

/** Where a house's hearth smoke rises from, by level, in the house's own frame. */
const HOUSE_FIRE: readonly V3[] = [[1.1, 0.4, 2.45], [1.1, 0.4, 2.45], [2.9, 3.6, -2.4], [2.9, 3.6, -2.4]];

/**
 * The model of any Aegean building at any level, drawn on its home ground.
 */
function homeModel(id: BuildingId, level: number, seed: number, prevLevel: number, site: ModelSite): BuildingModel {
  const water = site.water ?? -0.92;
  switch (id) {
    case 'house': {
      const model = buildHouse(level, seed, prevLevel);
      const fire = HOUSE_FIRE[Math.min(level, HOUSE_FIRE.length) - 1] as V3;
      return { ...model, smoke: [fire], lamp: [fire[0], fire[1] + 0.9, fire[2]] };
    }
    case 'farm':
      return buildFarm(level, seed, prevLevel, { w: site.w, d: site.d, ...(site.ground ? { ground: site.ground } : {}) });
    case 'fishery':
      return buildFishery(level, seed, prevLevel, water);
    case 'woodcutter':
      return buildWoodcutter(level, seed, prevLevel);
    case 'brickyard':
      return buildQuarry(level, seed, prevLevel, site.ground !== undefined && site.ground !== 'clay');
    case 'storehouse':
      return buildStorehouse(level, seed, prevLevel);
    case 'shrine':
      return buildShrine(level, seed, prevLevel);
    case 'market':
      return buildMarket(level, seed, prevLevel);
    case 'wall': {
      const gateZ = site.gateZ ?? 0;
      return { ...buildWall(level, site.length ?? site.d, gateZ, seed), lamp: [1.5, 3.2, gateZ] };
    }
    case 'ziggurat':
      return buildHall(level, prevLevel);
    case 'labyrinth':
      return buildLabyrinth(seed);
    case 'beacon':
      return buildBeacon(seed, water);
    case 'tholos':
      return buildTholos(seed);
    default:
      throw new Error(`The Aegean has no ${id}`);
  }
}

/**
 * The model of any Aegean building at any level, on whatever ground the site is.
 *
 * @param prevLevel the level that stood before, so that only new parts
 *   animate. Pass 0 to animate everything.
 */
export function buildModel(id: BuildingId, level: number, seed: number, prevLevel: number, site: ModelSite): BuildingModel {
  const model = homeModel(id, level, seed, prevLevel, site);
  const ground = site.ground;
  if (!ground) return model;
  const under = underOf(id, ground), seat = SEATS[id]?.[ground];
  if (!under && !seat) return model;
  const seated = seatModel(model, seat ?? { dx: 0, dz: 0 }, under ? LIFT : 0);
  if (!under) return seated;
  return joinModels(under === 'deck' ? buildDeck(level, seed, prevLevel, site) : buildYard(level, seed, prevLevel, site), seated);
}
