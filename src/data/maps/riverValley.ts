import { fbm2, lerp, smoothstep } from '../../core/noise';
import type { PlotKind } from '../buildings';
import { plotDistance, segmentDistance, type MapDef, type PlotDef, type RoadDef } from '../map';

/**
 * River Valley — the first map.
 *
 * A river runs west to east along the south. Low hills close the north. The
 * town grows on the flat ground between them, around a square in front of the
 * ziggurat, and a wall across the east end closes the valley. Fields lie
 * outside the wall; woodcutters work the groves under the hills; clay is dug
 * by the river to the west.
 */
const SLAB = { x0: -60, x1: 60, z0: -42, z1: 44, floor: -6 };
const WATER_Y = -0.42;

const PLAZA = { x: -16.5, z: -5, w: 10.5, d: 13 };
const HALF_PI = Math.PI / 2;

let nextSeed = 101;
function plot(id: string, kind: PlotKind, x: number, z: number, w: number, d: number, epoch: number, extra: Partial<PlotDef> = {}): PlotDef {
  nextSeed += 37;
  return { id, kind, x, z, w, d, cx: 0, cz: 0, rot: 0, epoch, seed: nextSeed, ...extra };
}
const lot = (id: string, x: number, z: number, epoch: number, rot = 0): PlotDef => plot(id, 'lot', x, z, 10, 10, epoch, { rot });

const PLOTS: readonly PlotDef[] = [
  // The monument and the wall.
  plot('ziggurat', 'monument', -41, -5, 28, 18.5, 1, { cx: 4.5 }),
  plot('wall', 'wall', 27, -7, 5.6, 59, 1, { length: 58, gateZ: 2 }),

  // Town lots. The first ring lines the main road and the square.
  lot('lot-a1', -4, -12.5, 1),
  lot('lot-a2', 7, -12.5, 1),
  lot('lot-a3', 18, -12.5, 1),
  lot('lot-c1', -4, 2.5, 1),
  lot('lot-c2', 7, 2.5, 1),
  lot('lot-c3', 18, 2.5, 1),
  lot('lot-p1', -16.7, -18, 1, HALF_PI),
  lot('lot-p2', -16.7, 7.3, 1, HALF_PI),
  lot('lot-b1', -4, -24.5, 1),
  // The second ring opens when the settlement becomes a city.
  lot('lot-b2', 7, -24.5, 2),
  lot('lot-b3', 18, -24.5, 2),
  lot('lot-d1', -4, 14, 2),
  lot('lot-d2', 7, 14, 2),

  // Fields outside the wall.
  plot('field-1', 'field', 47, -13.5, 18, 12, 1),
  plot('field-2', 'field', 47, 4.5, 18, 11, 1),
  plot('field-3', 'field', 47, 16.2, 18, 9, 1),
  plot('field-4', 'field', 50, -27, 16, 10, 2),

  // The river bank.
  plot('river-1', 'river', -19, 15.95, 9, 6.5, 1),
  plot('river-2', 'river', 18.5, 19, 9, 7, 1),
  plot('river-3', 'river', -52, 18.5, 9, 7, 2),

  // Groves under the hills.
  plot('grove-1', 'grove', -30, -24, 10, 9, 1),
  plot('grove-2', 'grove', -43, -24, 10, 9, 1),
  plot('grove-3', 'grove', 35.6, -27.5, 10, 9, 2),

  // Clay by the river.
  plot('clay-1', 'clay', -31.5, 10.9, 11, 7.5, 1),
  plot('clay-2', 'clay', -43.5, 10.9, 11, 7.5, 1),
];

const ROADS: readonly RoadDef[] = [
  // The main road: in through the gate, across the square, to the foot of the great stair.
  { pts: [[60, -3], [36, -5], [27, -5], [-10.5, -5], [-22.2, -5]], width: 2.4 },
  // The cross road: from the groves down to the river landing.
  { pts: [[-10.5, -30.2], [-10.5, -18.5], [-10.5, -5], [-10.5, 1.6], [-10.5, 8.25], [-10.5, 13], [-12, 19.6]], width: 1.8 },
  // Back lanes between the rows of lots.
  { pts: [[-10.5, -18.5], [23.6, -18.5]], width: 1.2 },
  { pts: [[-10.5, 8.25], [13, 8.25], [18.5, 11.5], [18.5, 14.8]], width: 1.2 },
  // Out to the groves and the clay pits.
  { pts: [[-10.5, -30.2], [-36.5, -30.2]], width: 1.2 },
  { pts: [[-10.5, 1.6], [-22.4, 1.6], [-25.6, 6.2], [-50.5, 6.2], [-52, 13.5]], width: 1.2 },
  // A track past the fields.
  { pts: [[36.5, 16], [36.3, 5], [36, -5], [36.8, -20.5], [40, -21]], width: 1.1 },
];

function riverCentre(x: number): number {
  return 29 + 1.6 * Math.sin(x * 0.06 - 0.2);
}

function riverHalfWidth(x: number): number {
  return 5.2 + 0.7 * Math.sin(x * 0.05 + 2.0);
}

function riverDistance(x: number, z: number): number {
  return Math.abs(z - riverCentre(x)) - riverHalfWidth(x);
}

function townMask(x: number, z: number): number {
  const mx = smoothstep(-27, -21, x) * (1 - smoothstep(23.5, 28, x));
  const mz = smoothstep(-33, -28, z) * (1 - smoothstep(19, 22.5, z));
  return mx * mz;
}

function heightAt(x: number, z: number): number {
  let h = (fbm2(x * 0.05, z * 0.05, 4, 3) - 0.5) * 1.2;
  // Low hills close the valley to the north.
  h += smoothstep(-33, -42, z) * (1.7 + 2.4 * fbm2(x * 0.06 + 10, z * 0.06, 3, 5));
  h = Math.max(h, -0.12);
  // The valley floor is level; beyond the far bank the ground rolls again.
  const floor = smoothstep(-37, -33, z) * (1 - smoothstep(4, 9, z - riverCentre(x) - riverHalfWidth(x)));
  h = lerp(h, 0, floor * 0.95);
  // The river channel.
  const cut = smoothstep(2.2, -1.3, riverDistance(x, z));
  return lerp(h, -1.8, cut);
}

function roadness(x: number, z: number): number {
  let best = Infinity;
  for (const road of ROADS) {
    for (let i = 0; i + 1 < road.pts.length; i++) {
      const a = road.pts[i] as readonly [number, number], b = road.pts[i + 1] as readonly [number, number];
      const d = segmentDistance(x, z, a[0], a[1], b[0], b[1]) / (road.width / 2);
      if (d < best) best = d;
    }
  }
  // The square is trodden as flat as any road.
  const sq = Math.max(Math.abs(x - PLAZA.x) - PLAZA.w / 2, Math.abs(z - PLAZA.z) - PLAZA.d / 2);
  return Math.min(best, 1 + sq / 1.2);
}

const FIELDS = PLOTS.filter((p) => p.kind === 'field');
const CLAY = PLOTS.filter((p) => p.kind === 'clay');

function soil(x: number, z: number): number {
  for (const f of FIELDS) {
    const d = plotDistance(f, x, z);
    if (d < 0.6) return 0.6 * (1 - smoothstep(-0.3, 0.6, d));
  }
  return 0;
}

function clay(x: number, z: number): number {
  let best = 0;
  for (const c of CLAY) {
    const d = plotDistance(c, x, z);
    if (d < 3) best = Math.max(best, 1 - smoothstep(-0.5, 3, d));
  }
  return best;
}

export const RIVER_VALLEY: MapDef = {
  id: 'river-valley',
  name: 'River Valley',
  slab: SLAB,
  waterY: WATER_Y,
  plots: PLOTS,
  roads: ROADS,
  plaza: PLAZA,
  camp: { x: -18.2, z: -8.6 },
  landing: { x: -12, z: 19.6 },
  view: { x: 0, z: 1, width: 158, height: 100 },
  start: {
    population: 6,
    resources: { food: 120, timber: 150, brick: 0, favour: 0 },
    buildings: [],
  },
  heightAt,
  riverCentre,
  riverHalfWidth,
  riverDistance,
  townMask,
  roadness,
  soil,
  clay,
};
