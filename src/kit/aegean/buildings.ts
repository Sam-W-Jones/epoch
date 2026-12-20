import type { BuildingId } from '../../data/buildings';
import type { V3 } from '../geo';
import type { BuildingModel, ModelSite } from '../model';
import { buildFarm } from './farm';
import { buildFishery } from './fishery';
import { buildHall } from './hall';
import { buildHouse } from './house';
import { buildBeacon, buildLabyrinth, buildTholos } from './legends';
import { buildMarket } from './market';
import { buildQuarry } from './quarry';
import { buildShrine } from './shrine';
import { buildStorehouse } from './storehouse';
import { buildWall } from './wall';
import { buildWoodcutter } from './woodcutter';

/** Where a house's hearth smoke rises from, by level, in the house's own frame. */
const HOUSE_FIRE: readonly V3[] = [[1.1, 0.4, 2.45], [1.1, 0.4, 2.45], [2.9, 3.6, -2.4], [2.9, 3.6, -2.4]];

/**
 * The model of any Aegean building at any level.
 *
 * @param prevLevel the level that stood before, so that only new parts
 *   animate. Pass 0 to animate everything.
 */
export function buildModel(id: BuildingId, level: number, seed: number, prevLevel: number, site: ModelSite): BuildingModel {
  const water = site.water ?? -0.92;
  switch (id) {
    case 'house': {
      const model = buildHouse(level, seed, prevLevel);
      const fire = HOUSE_FIRE[Math.min(level, HOUSE_FIRE.length) - 1] as V3;
      return { ...model, smoke: [fire], lamp: [fire[0], fire[1] + 0.9, fire[2]] };
    }
    case 'farm':
      return buildFarm(level, seed, prevLevel, { w: site.w, d: site.d });
    case 'fishery':
      return buildFishery(level, seed, prevLevel, water);
    case 'woodcutter':
      return buildWoodcutter(level, seed, prevLevel);
    case 'brickyard':
      return buildQuarry(level, seed, prevLevel);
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
