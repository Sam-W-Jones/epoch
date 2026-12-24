import { fbm2, lerp, smoothstep } from '../../../core/noise';
import type { PlotKind } from '../../buildings';
import { plotDistance, segmentDistance, type CanalDef, type MapDef, type PlotDef, type RoadDef, type WorkSpot } from '../../map';
import type { WorkId } from './works';

/**
 * The Bay — the home ground of the Aegean heritage.
 *
 * The sea lies to the south, in a bay between a rocky headland in the west
 * and the open shore in the east. The lower town stands on level ground
 * behind the beach, round its agora. West of it the ground steps up to an
 * upper town behind a retaining wall, and beyond that to the acropolis: a
 * flat-topped rock in the north-west corner where the great hall is raised.
 * Pines grow under the rock; the slope behind the lower town is terraced for
 * olives and vines; a wall across the east closes the landward side, with the
 * fields outside it.
 */
const SLAB = { x0: -60, x1: 60, z0: -42, z1: 44, floor: -6 };
const WATER_Y = -0.42;

/** Ground levels: the lower town, the upper town and the top of the rock. */
export const LOW = 0.5, HIGH = 1.9, ROCK = 5.2;
/** The line of the retaining wall between the two towns, and where the upper town ends above the beach. */
export const STEP_X = -10.1, STEP_Z = 9.3;
/** The acropolis: its east and south faces. The other two run off the map and into the hills. */
export const ROCK_X = -36, ROCK_Z = -12;
/** How far from the waterline the level ground begins: the depth of the beach. */
export const BEACH = 4;

const AGORA = { x: -2.5, z: 2.5, w: 10, d: 10 };

/** The shore: where the land ends, going south, at each x. The headland pushes it out of the map in the west. */
export function shoreZ(x: number): number {
  return 24.5 + 0.0024 * (x - 4) * (x - 4) + 13 * smoothstep(-38, -50, x);
}

/** A rock in the bay. */
export const ISLET = { x: 30, z: 37.2, r: 4.6 };

let nextSeed = 211;
function plot(id: string, kind: PlotKind, x: number, z: number, w: number, d: number, epoch: number, extra: Partial<PlotDef> = {}): PlotDef {
  nextSeed += 41;
  return { id, kind, x, z, w, d, cx: 0, cz: 0, rot: 0, epoch, seed: nextSeed, ...extra };
}
const lot = (id: string, x: number, z: number, epoch: number): PlotDef => plot(id, 'lot', x, z, 10, 10, epoch);
/** A plot on the beach, its seaward edge where the sand begins to fall to the water. */
const shore = (id: string, x: number, d: number, epoch: number): PlotDef => plot(id, 'river', x, Math.round((shoreZ(x) - BEACH - 0.2 - d / 2) * 100) / 100, 9, d, epoch);

const PLOTS: readonly PlotDef[] = [
  // The great hall on the rock, and the wall across the landward side.
  plot('ziggurat', 'monument', -47.5, -24.5, 18, 17, 1),
  plot('wall', 'wall', 28, -6, 5.6, 59, 1, { length: 58, gateZ: 1 }),

  // The lower town: three streets back from the main road, and a row beside the agora.
  lot('low-a1', -2.5, -12.5, 1),
  lot('low-a2', 8.2, -12.5, 1),
  lot('low-a3', 18.9, -12.5, 1),
  lot('low-c2', 8.2, 2.5, 1),
  lot('low-c3', 18.9, 2.5, 1),
  lot('low-b1', -2.5, -24, 1),
  // The upper town, on its terrace.
  lot('up-1', -16.5, -12.5, 1),
  lot('up-3', -16.5, 2.5, 1),
  lot('up-4', -28.5, 2.5, 1),
  // Both towns fill out when the settlement becomes a city.
  lot('low-b2', 8.2, -24, 2),
  lot('low-b3', 18.9, -24, 2),
  lot('up-2', -28.5, -12.5, 2),
  lot('up-5', -16.5, -24, 2),

  // Fields outside the wall.
  plot('field-1', 'field', 48, -13.5, 18, 12, 1),
  plot('field-2', 'field', 48, 4.5, 18, 11, 1),
  plot('field-3', 'field', 48, 16.2, 18, 9, 1),
  plot('field-4', 'field', 50.5, -27, 16, 10, 2),

  // The beach.
  shore('shore-1', 10.3, 6.5, 1),
  shore('shore-2', 20.3, 7, 1),
  shore('shore-3', -30, 7, 2),

  // Pine woods under the rock and beyond the wall.
  plot('grove-1', 'grove', -16.5, -35.5, 10, 9, 1),
  plot('grove-2', 'grove', -28.5, -35.5, 10, 9, 1),
  plot('grove-3', 'grove', 36.6, -28.5, 10, 9, 2),

  // Stone, west of the upper town.
  plot('clay-1', 'clay', -41.4, 4.5, 10, 9.75, 1, { cz: -1.125 }),
  plot('clay-2', 'clay', -53.8, 4.5, 10, 9.75, 1, { cz: -1.125 }),
];

const ROADS: readonly RoadDef[] = [
  // The main road: in through the gate, past the agora, up the ramp, along the foot of the rock.
  { pts: [[60, -3], [37, -5], [28, -5], [-8.75, -5], [-14, -5], [-22.5, -5], [-36, -5], [-47, -5], [-58.5, -5]], width: 2.4 },
  // The great stair up the south face of the rock.
  { pts: [[-47, -5], [-47, -13.2]], width: 2.6 },
  // The street under the retaining wall, from the back of the lower town to the agora and the landing.
  { pts: [[-8.75, -30], [-8.75, -18.25], [-8.75, -5], [-8.75, 8.45], [-8.75, 12.6], [-2, 13.4], [-2, 19.4]], width: 1.8 },
  // Back lanes of the lower town.
  { pts: [[-8.75, -18.25], [25, -18.25]], width: 1.2 },
  { pts: [[-8.75, -30], [25, -30]], width: 1.1 },
  { pts: [[-8.75, 8.45], [25, 8.45]], width: 1.1 },
  // The lane through the upper town, and down the ramp to the beach.
  { pts: [[-22.5, -30.2], [-22.5, -18.25], [-22.5, -5], [-22.5, 7.5], [-22.5, 14]], width: 1.2 },
  { pts: [[-11.8, -18.25], [-22.5, -18.25], [-34, -18.25]], width: 1.2 },
  { pts: [[-11.8, -30.2], [-22.5, -30.2], [-34, -30.2]], width: 1.2 },
  // Behind the beach, and out along the headland.
  { pts: [[-8.75, 12.6], [-12, 14], [-22.5, 14], [-36, 14.2], [-42.4, 21], [-43.5, 30.5], [-51.5, 35.5]], width: 1.1 },
  // Between the quarries.
  { pts: [[-47, -5], [-47.6, 0], [-47.6, 9.2]], width: 1.1 },
  // A track past the fields.
  { pts: [[37.3, 12], [37.3, 5], [37, -5], [37.8, -20.5], [41, -21.5]], width: 1.1 },
];

let workSeed = 7001;
function work(id: WorkId, x: number, z: number, w: number, d: number, extra: Partial<WorkSpot> = {}): WorkSpot {
  workSeed += 59;
  return { work: id, x, z, rot: 0, w, d, ground: 'land', seed: workSeed, ...extra };
}

/**
 * Public works. The agora fills up first; the trades stand behind the beach;
 * everything to do with ships is on the water or the sand; the road's business
 * is outside the gate; and the headland takes the flocks and the dead.
 */
const WORKS: readonly WorkSpot[] = [
  // In the agora.
  work('fountain', AGORA.x + 2.6, AGORA.z + 3.2, 2.4, 2.4, { ground: 'street', visit: true }),
  work('assembly', AGORA.x - 2.4, AGORA.z + 2.6, 4.0, 4.0, { ground: 'street', visit: true }),
  work('lawstone', AGORA.x + 3.3, AGORA.z - 3.6, 2.0, 1.6, { ground: 'street', visit: true }),
  work('festival', AGORA.x, AGORA.z, 0, 0, { ground: 'street' }),
  // Round the two towns.
  work('potter', 8.2, 11.4, 9.0, 4.0),
  work('smithy', 19.5, 11.4, 3.6, 4.0),
  work('archive', -28.5, -23.6, 8.0, 4.6, { visit: true }),
  work('cisterns', -40.5, -8.8, 4.0, 3.0),
  // Behind the beach.
  work('nets', -6.2, 17.4, 5.0, 5.0),
  work('shipsheds', -15.5, 18.2, 9.0, 5.0),
  // Outside the gate.
  work('chariots', 33.7, -12.6, 4.6, 5.6),
  work('mules', 33.7, 1.2, 4.6, 6.0),
  work('muster', 33.7, 10.6, 4.6, 9.0),
  work('purple', 34.6, 20, 6.0, 5.4),
  // In the harbour.
  work('mole', -2, 30.6, 6.0, 12.0, { ground: 'water' }),
  work('galley', -11.5, 30, 7.6, 4.4, { ground: 'water' }),
  work('ships', -13, 36.5, 9.0, 5.0, { ground: 'water' }),
  work('saltpans', 37, 30.2, 9.0, 5.0, { ground: 'water' }),
  // The headland and the hills.
  work('goats', -46, 13.4, 12.0, 5.4),
  work('tombs', -51, 25.6, 12.0, 5.2),
  work('vineyard', 46.5, -38, 22.0, 4.6),
  // Lookouts: the tip of the headland, and the rock in the bay.
  work('watch', -55.2, 36.6, 3.0, 3.0),
  work('watch', ISLET.x, ISLET.z, 3.0, 3.0),
  // Works that follow lines on the map instead of standing on a spot.
  work('terraces', 0, 0, 0, 0, { lines: true }),
  work('paving', 0, 0, 0, 0, { ground: 'street', lines: true }),
];

/** Terrace walls on the slope behind the lower town, one above another: the lowest is built first. */
const TERRACES: readonly CanalDef[] = [
  { rank: 1, pts: [[-6.5, -33.2], [23.6, -33.2]] },
  { rank: 2, pts: [[-6.5, -36.2], [23.6, -36.2]] },
  { rank: 3, pts: [[-6.5, -39.2], [23.6, -39.2]] },
];

/** The main street from the gate to the foot of the great stair, and the way from it to the landing. */
const PAVING: readonly RoadDef[] = [
  { pts: [[27, -5], [-46, -5]], width: 2.7 },
  { pts: [[-8.75, -18.25], [-8.75, 8.45]], width: 2.1 },
];

/** Distance from the water's edge: negative in the sea. */
function waterDistance(x: number, z: number): number {
  return Math.max(shoreZ(x) - z, ISLET.r - Math.hypot(x - ISLET.x, z - ISLET.z));
}

function townMask(x: number, z: number): number {
  const mx = smoothstep(-37, -33, x) * (1 - smoothstep(24.5, 29, x));
  const mz = smoothstep(-33, -29, z) * (1 - smoothstep(9.5, 13.5, z));
  return mx * mz;
}

/** 0 on the level ground of the towns, 1 where the ground is left rough. */
function rough(x: number, z: number): number {
  return 1 - townMask(x, z);
}

/** How far inside the acropolis a point is: positive on the rock. Its edge is not straight. */
export function rockInside(x: number, z: number): number {
  const edge = Math.min(ROCK_X - x, ROCK_Z - z);
  return edge + (fbm2(x * 0.16 + 3, z * 0.16, 2, 23) - 0.5) * 1.5;
}

function heightAt(x: number, z: number): number {
  const d = waterDistance(x, z);
  const n = fbm2(x * 0.06, z * 0.06, 4, 7) - 0.5;

  // The lower level everywhere, a little uneven outside the towns.
  let h = LOW + n * 0.5 * rough(x, z);

  // The upper town's terrace, behind its retaining wall, and above the beach.
  const upper = smoothstep(STEP_X + 0.6, STEP_X - 0.6, x) * smoothstep(STEP_Z + 0.6, STEP_Z - 0.6, z);
  h = lerp(h, HIGH, upper);
  // West of the upper town the same level runs out onto the headland, which is rougher and rises to its tip.
  const head = smoothstep(-34.5, -38.5, x) * smoothstep(STEP_Z - 0.6, STEP_Z + 2, z);
  h = lerp(h, 1.3 + 0.9 * smoothstep(20, 36, z) + n * 1.1, head);

  // The acropolis.
  const rock = smoothstep(-0.5, 1.2, rockInside(x, z));
  h = lerp(h, ROCK, rock);

  // The hills behind: close behind the lower town and beyond the wall, further back behind the groves.
  const foot = lerp(-40.6, lerp(-31, -34.6, smoothstep(26, 31, x)), smoothstep(-10.5, -7.5, x));
  const hill = smoothstep(foot, foot - 9, z);
  h += hill * (2.9 + 2.2 * fbm2(x * 0.07 + 11, z * 0.07, 3, 5)) * (1 - rock);

  // Ramps. The main road climbs from one town to the other…
  const onMain = 1 - smoothstep(1.5, 2.5, Math.abs(z + 5));
  if (x > -15 && x < -6.5) h = lerp(h, lerp(LOW, HIGH, smoothstep(-7.6, -13.8, x)), onMain);
  // …the lane comes down from the upper town to the beach…
  const onLane = 1 - smoothstep(0.9, 1.7, Math.abs(x + 22.5));
  if (z > 6.6 && z < 13.6) h = lerp(h, lerp(HIGH, LOW, smoothstep(7.4, 12.8, z)), onLane);
  // …and the great stair goes up the face of the rock.
  const onStair = 1 - smoothstep(1.5, 2.3, Math.abs(x + 47));
  if (z > -14 && z < -6.2) h = lerp(h, lerp(HIGH, ROCK, smoothstep(-6.6, -13.2, z)), onStair);

  // The rock in the bay stands out of the water.
  const islet = ISLET.r - Math.hypot(x - ISLET.x, z - ISLET.z);
  if (islet > 0) h = Math.max(h, 0) + 2.2 * smoothstep(0.5, 3.3, islet) + n * 0.4;

  // The beach falls to the waterline, and the sea bed away from it.
  if (d > 0) return lerp(WATER_Y + 0.06, h, smoothstep(-0.2, BEACH, d));
  return lerp(WATER_Y + 0.06, -2.7, smoothstep(0, -7, d));
}

function roadness(x: number, z: number): number {
  let best = Infinity;
  for (const road of ROADS) {
    for (let i = 0; i + 1 < road.pts.length; i++) {
      const a = road.pts[i] as readonly [number, number], b = road.pts[i + 1] as readonly [number, number];
      const dist = segmentDistance(x, z, a[0], a[1], b[0], b[1]) / (road.width / 2);
      if (dist < best) best = dist;
    }
  }
  // The agora is trodden as flat as any road.
  const sq = Math.max(Math.abs(x - AGORA.x) - AGORA.w / 2, Math.abs(z - AGORA.z) - AGORA.d / 2);
  return Math.min(best, 1 + sq / 1.2);
}

const FIELDS = PLOTS.filter((p) => p.kind === 'field');
const QUARRIES = PLOTS.filter((p) => p.kind === 'clay');

function soil(x: number, z: number): number {
  for (const f of FIELDS) {
    const dist = plotDistance(f, x, z);
    if (dist < 0.6) return 0.6 * (1 - smoothstep(-0.3, 0.6, dist));
  }
  return 0;
}

/** The floor of the quarries: bare, pale rock. */
function clay(x: number, z: number): number {
  let best = 0;
  for (const c of QUARRIES) {
    const dist = plotDistance(c, x, z);
    if (dist < 2.5) best = Math.max(best, 1 - smoothstep(-0.5, 2.5, dist));
  }
  return best;
}

export const BAY: MapDef = {
  id: 'bay',
  name: 'The Bay',
  slab: SLAB,
  waterY: WATER_Y,
  plots: PLOTS,
  roads: ROADS,
  plaza: AGORA,
  // Behind the beach, beside the landing, where the founders drew up their boats.
  camp: { x: 2.3, z: 17.1 },
  // South of the main road, between the field track and the first field.
  halt: { x: 43.4, z: -2.3, rot: -Math.atan2(2, 23) },
  landing: { x: -2, z: 19.4 },
  works: WORKS,
  canals: TERRACES,
  paving: PAVING,
  view: { x: 0, z: 1, width: 158, height: 100 },
  start: {
    population: 6,
    resources: { food: 120, timber: 150, brick: 0, favour: 0 },
    buildings: [],
  },
  heightAt,
  waterDistance,
  townMask,
  roadness,
  soil,
  clay,
};
