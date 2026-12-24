import type { BuildingId } from '../../data/buildings';
import { underOf } from '../../data/ground';
import type { V3 } from '../geo';
import { buildBrickyard } from './brickyard';
import { buildDeck } from './deck';
import { buildFarm } from './farm';
import { buildFishery } from './fishery';
import { buildHouse } from './house';
import { buildGarden, buildTower, buildWeir } from './legends';
import { buildMarket } from './market';
import type { BuildingModel, ModelSite } from '../model';
import { joinModels, LIFT, seatModel } from '../seat';
import { SEATS } from './seats';
import { buildShrine } from './shrine';
import { buildStorehouse } from './storehouse';
import { buildWall } from './wall';
import { buildWoodcutter } from './woodcutter';
import { buildYard } from './yard';
import { buildZiggurat } from './ziggurat';

/** Where a house's cooking fire is, by level. */
const HOUSE_FIRE: readonly V3[] = [[2.4, 0.5, 1.5], [2.4, 0.5, 1.5], [-0.2, 3.2, -1.9], [1.9, 1.1, 1.3], [3.3, 1.2, -0.2]];

/**
 * The model of any building of the Two Rivers at any level, as it stands on
 * its home ground.
 *
 * @param prevLevel the level that stood before, so that only new parts
 *   animate. Pass 0 to animate everything.
 */
function homeModel(id: BuildingId, level: number, seed: number, prevLevel: number, site: ModelSite): BuildingModel {
  switch (id) {
    case 'house': {
      const model = buildHouse(level, seed, prevLevel);
      const fire = HOUSE_FIRE[Math.min(level, HOUSE_FIRE.length) - 1] as V3;
      return { ...model, smoke: [fire], lamp: [fire[0], fire[1] + 0.9, fire[2]] };
    }
    case 'farm':
      return buildFarm(level, seed, prevLevel, { w: site.w, d: site.d, ...(site.ground ? { ground: site.ground } : {}) });
    case 'fishery':
      return buildFishery(level, seed, prevLevel, site.water ?? -0.42);
    case 'woodcutter':
      return buildWoodcutter(level, seed, prevLevel);
    case 'brickyard':
      return buildBrickyard(level, seed, prevLevel);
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
      return { ...buildZiggurat(level, prevLevel), lamp: [10.5, 6, 0] };
    case 'garden':
      return buildGarden(seed);
    case 'tower':
      return buildTower(seed);
    case 'weir':
      return buildWeir(seed, site.water ?? -0.42, site.far);
    default:
      throw new Error(`The Two Rivers have no ${id}`);
  }
}

/**
 * The model of any building of the Two Rivers at any level, on any ground the
 * ground table allows. On its home ground, and with no ground given, this is
 * the building as it always was; off it the building is moved by its seat and,
 * where the ground will not do, set on a deck or in a yard.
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
