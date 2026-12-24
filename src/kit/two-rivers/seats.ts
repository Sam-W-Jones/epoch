import type { Seat, SeatTable } from '../seat';

/**
 * The dwelling on a clay bed and on the bank is drawn with a fence and a palm
 * that run forward of its yard gate. Whatever has its pivot past z 3.52 is
 * left off whole: the edge is 0.02 m beyond the drying rack, whose pivot is at
 * z 3.5 and which stays.
 */
const FRONT: NonNullable<Seat['keep']> ={ x0: -99, x1: 99, z0: -99, z1: 3.52 };

/**
 * Where a building of the Land of Two Rivers stands on ground that is not its
 * own, in the plot's frame: the figures of the open city's table (R2, section
 * 4.3), each measured against every site of the kind at every level. A pair
 * with no entry stands at the plot's origin, as at home. Nothing is turned.
 */
export const SEATS: SeatTable = {
  house: { field: { dx: -0.8, dz: 0 }, river: { dx: -0.2, dz: 1.8, keep: FRONT }, grove: { dx: -0.7, dz: 0.4 }, clay: { dx: -1.1, dz: -0.1, keep: FRONT } },
  farm: { clay: { dx: 0, dz: -0.675 } },
  woodcutter: { lot: { dx: 0.2, dz: 0.1 }, field: { dx: -0.2, dz: 0.1 }, clay: { dx: 0, dz: -0.5 } },
  brickyard: { lot: { dx: 0.1, dz: 0 }, field: { dx: 0.1, dz: 0 }, grove: { dx: 0.5, dz: 0 } },
  storehouse: { river: { dx: -0.1, dz: 1.7 }, grove: { dx: 0, dz: 0.5 }, clay: { dx: 0, dz: -0.3 } },
  shrine: { field: { dx: -0.8, dz: -0.5 }, river: { dx: -0.1, dz: 1.1 }, grove: { dx: -0.5, dz: -0.1 }, clay: { dx: 0, dz: -0.7 } },
  market: { field: { dx: -0.4, dz: -0.2 }, river: { dx: -0.1, dz: 1.6 }, grove: { dx: -0.3, dz: 0.3 }, clay: { dx: -0.3, dz: -0.5 } },
  garden: { field: { dx: 0.1, dz: 0.1 }, grove: { dx: 0, dz: 0.2 }, clay: { dx: 0, dz: -0.4 } },
  tower: { field: { dx: 0, dz: -0.1 }, grove: { dx: 0, dz: 0.2 }, clay: { dx: 0, dz: -0.4 } },
};
