import type { SeatTable } from '../seat';

/**
 * Where a building is put on ground that is not its own, in the plot's frame (R2, section 4.3). Every figure was
 * measured against the fit rules of tests/ground.test.ts: none is to be tuned to pass a test. A pair with no entry
 * stands at the plot's origin, as at home. Nothing is ever turned.
 *
 * Seats on a pit centre the building on the deepened rectangle (hence the negative dz). On the beach the building
 * stands on a terrace and moves toward the water by the figure given.
 */
export const SEATS: SeatTable = {
  house: {
    field: { dx: 0, dz: 0.1 },
    river: { dx: 0, dz: 1.3 },
    clay: { dx: 0, dz: -1.3 },
  },
  farm: {
    clay: { dx: 0, dz: -1.125 },
  },
  woodcutter: {
    lot: { dx: 0, dz: 0.1 },
    field: { dx: 0, dz: 0.1 },
    clay: { dx: 0, dz: -1.1 },
  },
  storehouse: {
    field: { dx: 0, dz: 0.1 },
    river: { dx: 0, dz: 1.3 },
    grove: { dx: 0, dz: 0.1 },
    clay: { dx: 0, dz: -1.2 },
  },
  shrine: {
    field: { dx: 0, dz: 0.1 },
    river: { dx: 0, dz: 1.4 },
    grove: { dx: 0, dz: 0.1 },
    clay: { dx: 0, dz: -1.1 },
  },
  market: {
    field: { dx: -0.1, dz: 0 },
    river: { dx: 0, dz: 1.2 },
    grove: { dx: -0.1, dz: 0 },
    clay: { dx: -0.1, dz: -1.3 },
  },
  labyrinth: {
    field: { dx: 0, dz: 0.1 },
    grove: { dx: 0, dz: 0.1 },
    clay: { dx: 0, dz: -1.1 },
  },
  tholos: {
    field: { dx: 0.1, dz: 0.1 },
    grove: { dx: 0.1, dz: 0.1 },
    clay: { dx: 0.1, dz: -1.1 },
  },
};
