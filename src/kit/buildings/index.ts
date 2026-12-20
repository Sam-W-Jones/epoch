import type { BuildingId } from '../../data/buildings';
import type { V3 } from '../geo';
import { buildBrickyard } from './brickyard';
import { buildFarm } from './farm';
import { buildFishery } from './fishery';
import { buildHouse } from './house';
import { buildGarden, buildTower, buildWeir } from './legends';
import { buildMarket } from './market';
import type { BuildingModel } from './model';
import { buildShrine } from './shrine';
import { buildStorehouse } from './storehouse';
import { buildWall } from './wall';
import { buildWoodcutter } from './woodcutter';
import { buildZiggurat } from './ziggurat';

/** What a recipe may need to know about the ground it stands on. */
export interface ModelSite {
  /** The plot's size in the building's own frame. */
  w: number;
  d: number;
  /** Walls: length, and where the gate sits along it. */
  length?: number;
  gateZ?: number;
  /** Height of the river surface relative to the plot's ground. */
  water?: number;
  /** How far out the far bank's waterline is, along the plot's own z, for what is built across the river. */
  far?: number;
}

/** Where a house's cooking fire is, by level. */
const HOUSE_FIRE: readonly V3[] = [[2.4, 0.5, 1.5], [2.4, 0.5, 1.5], [-0.2, 3.2, -1.9], [1.9, 1.1, 1.3], [3.3, 1.2, -0.2]];

/**
 * The model of any building at any level.
 *
 * @param prevLevel the level that stood before, so that only new parts
 *   animate. Pass 0 to animate everything.
 */
export function buildModel(id: BuildingId, level: number, seed: number, prevLevel: number, site: ModelSite): BuildingModel {
  switch (id) {
    case 'house': {
      const model = buildHouse(level, seed, prevLevel);
      const fire = HOUSE_FIRE[Math.min(level, HOUSE_FIRE.length) - 1] as V3;
      return { ...model, smoke: [fire], lamp: [fire[0], fire[1] + 0.9, fire[2]] };
    }
    case 'farm':
      return buildFarm(level, seed, prevLevel, { w: site.w, d: site.d });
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
  }
}

export type { BuildingModel } from './model';
