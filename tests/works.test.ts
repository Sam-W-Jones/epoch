import { describe, expect, it } from 'vitest';
import type { BufferGeometry } from 'three';
import { CANAL_REACH, plotDistance, plotToWorld, spotDistance, type WorkSpot } from '../src/data/map';
import { RIVER_VALLEY as MAP } from '../src/data/maps/riverValley';
import { TECH_LIST } from '../src/data/techs';
import { WORK_IDS, WORK_INFO, type WorkId } from '../src/data/works';
import { buildCamp, buildKerbs, buildWork, flatCtx, type WorkCtx } from '../src/kit/works';

const LINES: Partial<WorkCtx> = { plaza: MAP.plaza, streets: MAP.paving, canals: MAP.canals, ground: (x, z) => MAP.heightAt(x, z), water: MAP.waterY, onRoad: (x, z) => MAP.roadness(x, z) < 1 };

function ctxFor(spot: WorkSpot, index = 0): WorkCtx {
  if (spot.work === 'canals' || spot.work === 'paving') return flatCtx(spot.seed, 0, 0, LINES);
  return flatCtx(spot.seed, spot.w, spot.d, { index, water: spot.ground === 'water' ? 0 : MAP.waterY, plaza: { x: 0, z: 0, w: MAP.plaza.w, d: MAP.plaza.d } });
}

/** The box round a model. With `below`, only what stands under that height: crowns and flags may overhang. */
function bounds(geometry: BufferGeometry, below = Infinity): { min: number[]; max: number[]; count: number; finite: boolean } {
  const pos = geometry.getAttribute('position');
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  let finite = true;
  for (let i = 0; i < pos.count; i++) {
    const v = [pos.getX(i), pos.getY(i), pos.getZ(i)];
    for (let k = 0; k < 3; k++) {
      if (!Number.isFinite(v[k])) finite = false;
    }
    if ((v[1] as number) > below) continue;
    for (let k = 0; k < 3; k++) {
      min[k] = Math.min(min[k] as number, v[k] as number);
      max[k] = Math.max(max[k] as number, v[k] as number);
    }
  }
  return { min, max, count: pos.count, finite };
}

describe('public works: data', () => {
  it('gives every work a description and at least one place on the map', () => {
    for (const id of WORK_IDS) {
      expect(WORK_INFO[id].seen.length, id).toBeGreaterThan(8);
      expect(MAP.works.some((s) => s.work === id), id).toBe(true);
    }
  });

  it('puts every work behind a discovery', () => {
    for (const id of WORK_IDS) expect(TECH_LIST.filter((t) => t.work === id).length, id).toBe(1);
  });
});

describe('public works: places on the River Valley map', () => {
  const sample = (spot: WorkSpot): [number, number][] => {
    const out: [number, number][] = [];
    for (let i = 0; i <= 6; i++) for (let j = 0; j <= 6; j++) out.push(plotToWorld(spot, (i / 6 - 0.5) * spot.w, (j / 6 - 0.5) * spot.d));
    return out;
  };
  const real = MAP.works.filter((s) => s.w > 0);

  it('keeps every work inside the map and off the plots', () => {
    for (const spot of real) {
      for (const [x, z] of sample(spot)) {
        expect(x > MAP.slab.x0 + 0.5 && x < MAP.slab.x1 - 0.5 && z > MAP.slab.z0 + 0.5 && z < MAP.slab.z1 - 0.5, `${spot.work} inside the map`).toBe(true);
        for (const plot of MAP.plots) expect(plotDistance(plot, x, z), `${spot.work} clear of ${plot.id}`).toBeGreaterThan(0.3);
      }
    }
  });

  it('keeps works apart from each other', () => {
    for (const a of real) {
      for (const b of real) {
        if (a === b) continue;
        for (const [x, z] of sample(a)) expect(spotDistance(b, x, z), `${a.work} clear of ${b.work}`).toBeGreaterThan(0.5);
      }
    }
  });

  it('stands land works on dry ground off the roads, street works in the square, river works in the river', () => {
    for (const spot of real) {
      const points = sample(spot);
      if (spot.ground === 'land') {
        for (const [x, z] of points) {
          expect(MAP.roadness(x, z), `${spot.work} off the road`).toBeGreaterThan(1.2);
          expect(MAP.riverDistance(x, z), `${spot.work} on dry ground`).toBeGreaterThan(1.5);
        }
      } else if (spot.ground === 'street') {
        for (const [x, z] of points) {
          expect(Math.abs(x - MAP.plaza.x) < MAP.plaza.w / 2 && Math.abs(z - MAP.plaza.z) < MAP.plaza.d / 2, `${spot.work} in the square`).toBe(true);
          // The main street crosses the square; nothing stands in it.
          for (const street of MAP.paving) {
            const [a, b] = street.pts as [readonly [number, number], readonly [number, number]];
            if (a[1] === b[1]) expect(Math.abs(z - a[1]), `${spot.work} off the main street`).toBeGreaterThan(street.width / 2);
          }
        }
      } else {
        expect(MAP.riverDistance(spot.x, spot.z), `${spot.work} in the water`).toBeLessThan(0);
      }
    }
  });

  it('digs the canals between the fields, crossing a road at most once each', () => {
    expect(MAP.canals.map((c) => c.rank)).toEqual([1, 2, 3]);
    MAP.canals.forEach((canal, n) => {
      let onRoad = 0;
      for (let k = 0; k + 1 < canal.pts.length; k++) {
        const a = canal.pts[k] as readonly [number, number], b = canal.pts[k + 1] as readonly [number, number];
        const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
        for (let d = 0; d <= len; d += 0.25) {
          const x = a[0] + ((b[0] - a[0]) * d) / len, z = a[1] + ((b[1] - a[1]) * d) / len;
          for (const plot of MAP.plots) expect(plotDistance(plot, x, z) - CANAL_REACH, `canal ${canal.rank} clear of ${plot.id}`).toBeGreaterThan(-0.01);
          for (const spot of real) expect(spotDistance(spot, x, z) - CANAL_REACH, `canal ${canal.rank} clear of ${spot.work}`).toBeGreaterThan(0.3);
          if (MAP.roadness(x, z) < 1) onRoad += 0.25;
        }
      }
      expect(onRoad, `canal ${canal.rank} road crossing`).toBeLessThan(3.2);
      // Each length starts where the one before it turned.
      if (n > 0) expect((MAP.canals[n - 1] as typeof canal).pts).toContainEqual(canal.pts[0]);
    });
    // The first length starts in the river.
    const head = (MAP.canals[0] as (typeof MAP.canals)[number]).pts[0] as readonly [number, number];
    expect(MAP.riverDistance(head[0], head[1])).toBeLessThan(0);
  });
});

describe('public works: models', () => {
  it('builds every work, in parts, within the ground it claims', () => {
    const seen = new Map<WorkId, number>();
    for (const spot of MAP.works) {
      const index = seen.get(spot.work) ?? 0;
      seen.set(spot.work, index + 1);
      const model = buildWork(spot.work, 3, 0, ctxFor(spot, index));
      const b = bounds(model.geometry);
      expect(b.finite, spot.work).toBe(true);
      expect(b.count, spot.work).toBeGreaterThan(60);
      expect(b.count, spot.work).toBeLessThan(40000);
      expect(model.partCount, spot.work).toBeGreaterThanOrEqual(3);
      if (spot.w > 0) {
        const slack = 0.75, low = bounds(model.geometry, 1.6);
        b.min = low.min;
        b.max = low.max;
        expect(b.min[0], `${spot.work} west`).toBeGreaterThan(-spot.w / 2 - slack);
        expect(b.max[0], `${spot.work} east`).toBeLessThan(spot.w / 2 + slack);
        expect(b.min[2], `${spot.work} north`).toBeGreaterThan(-spot.d / 2 - slack);
        expect(b.max[2], `${spot.work} south`).toBeLessThan(spot.d / 2 + slack);
      }
      for (const p of model.smoke ?? []) expect(p[1], `${spot.work} smoke`).toBeGreaterThan(0.3);
    }
  });

  it('is the same every time for the same seed', () => {
    const spot = MAP.works.find((s) => s.work === 'orchard') as WorkSpot;
    const a = buildWork('orchard', 1, 0, ctxFor(spot)).geometry.getAttribute('position').array;
    const b = buildWork('orchard', 1, 0, ctxFor(spot)).geometry.getAttribute('position').array;
    expect(Array.from(a)).toEqual(Array.from(b));
  });

  it('digs one more length of canal at each rank, animating only the new one', () => {
    const ctx = flatCtx(7, 0, 0, LINES);
    const size = [1, 2, 3].map((rank) => buildWork('canals', rank, 0, ctx).geometry.getAttribute('position').count);
    expect(size[1]).toBeGreaterThan(size[0] as number);
    expect(size[2]).toBeGreaterThan(size[1] as number);
    const all = buildWork('canals', 3, 0, ctx), last = buildWork('canals', 3, 2, ctx);
    expect(last.geometry.getAttribute('position').count).toBe(all.geometry.getAttribute('position').count);
    expect(last.partCount).toBeLessThan(all.partCount / 2);
    expect(last.partCount).toBeGreaterThan(2);
  });

  it('lays paving and kerbs outward from the square in many parts', () => {
    const ctx = flatCtx(9, 0, 0, LINES);
    const paving = buildWork('paving', 1, 0, ctx);
    expect(paving.partCount).toBeGreaterThan(12);
    const b = bounds(paving.geometry);
    expect(b.max[1]).toBeLessThan(0.3);
    expect(b.max[0] - b.min[0]).toBeGreaterThan(40);
    const kerbs = buildKerbs(ctx);
    expect(kerbs.partCount).toBeGreaterThan(6);
    expect(bounds(kerbs.geometry).count).toBeGreaterThan(500);
  });

  it('turns the founders\' camp into a brick court at the second epoch', () => {
    const camp = buildCamp(1, 5), court = buildCamp(2, 5), standing = buildCamp(2, 5, 2);
    expect(bounds(camp.geometry).finite && bounds(court.geometry).finite).toBe(true);
    expect(bounds(court.geometry).max[1]).toBeGreaterThan(bounds(camp.geometry).max[1] as number);
    expect(court.partCount).toBeGreaterThanOrEqual(5);
    expect(standing.partCount).toBe(0);
  });
});
