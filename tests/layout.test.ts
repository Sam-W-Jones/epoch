import { describe, expect, it } from 'vitest';
import { HOUSE_MAX_LEVEL, buildHouse } from '../src/kit/two-rivers/house';
import { WALL_MAX_TIER, buildWall } from '../src/kit/two-rivers/wall';
import { buildZiggurat } from '../src/kit/two-rivers/ziggurat';
import { FIELDS, PLOTS, POTTERY, ROADS, SLAB, WALL, WATER_Y, WELL, ZIGGURAT, heightAt, riverDistance, segmentDistance } from '../src/lookdev/layout';

/**
 * The look-dev town is laid out by hand. These tests pin the rule that every
 * house can grow to its largest size without running into its neighbours, the
 * monuments or the river.
 */

interface Rect { x0: number; x1: number; z0: number; z1: number }

function grow(r: Rect, by: number): Rect {
  return { x0: r.x0 - by, x1: r.x1 + by, z0: r.z0 - by, z1: r.z1 + by };
}

function overlap(a: Rect, b: Rect): boolean {
  return a.x0 < b.x1 && b.x0 < a.x1 && a.z0 < b.z1 && b.z0 < a.z1;
}

/** The walls of a house (what scaffolding wraps) at a level, in world coordinates. */
function body(plot: { x: number; z: number; seed: number }, level: number): Rect {
  const c = buildHouse(level, plot.seed).core;
  return { x0: plot.x + c.x - c.w / 2, x1: plot.x + c.x + c.w / 2, z0: plot.z + c.z - c.d / 2, z1: plot.z + c.z + c.d / 2 };
}

const LEVELS = Array.from({ length: HOUSE_MAX_LEVEL }, (_, i) => i + 1);
const bodies = PLOTS.flatMap((plot, index) => LEVELS.map((level) => ({ index, plot, level, rect: body(plot, level) })));

describe('look-dev layout', () => {
  it('keeps every house on dry ground inside the slab, at every level', () => {
    for (const { plot, level, rect } of bodies) {
      for (const [x, z] of [[rect.x0, rect.z0], [rect.x1, rect.z0], [rect.x0, rect.z1], [rect.x1, rect.z1]] as const) {
        const label = `plot (${plot.x}, ${plot.z}) level ${level}, corner (${x.toFixed(1)}, ${z.toFixed(1)})`;
        expect(x, label).toBeGreaterThan(SLAB.x0 + 1);
        expect(x, label).toBeLessThan(SLAB.x1 - 1);
        expect(z, label).toBeGreaterThan(SLAB.z0 + 1);
        expect(z, label).toBeLessThan(SLAB.z1 - 1);
        expect(riverDistance(x, z), label).toBeGreaterThan(1.5);
        expect(heightAt(x, z), label).toBeGreaterThan(WATER_Y + 0.25);
      }
    }
  });

  it('keeps houses clear of each other however far they grow', () => {
    for (const a of bodies) {
      for (const b of bodies) {
        if (a.index >= b.index) continue;
        expect(overlap(grow(a.rect, 0.3), grow(b.rect, 0.3)), `plot ${a.index} level ${a.level} vs plot ${b.index} level ${b.level}`).toBe(false);
      }
    }
  });

  it('keeps houses clear of the wall, the ziggurat, the fields, the potter and the well', () => {
    const terrace = buildZiggurat(1);
    const reach = terrace.geometry.boundingBox?.max.x ?? 0;
    const wall = buildWall(WALL_MAX_TIER, WALL.length, WALL.gateZ, 401).core;
    const obstacles: { name: string; rect: Rect }[] = [
      { name: 'wall', rect: { x0: WALL.x - wall.w / 2, x1: WALL.x + wall.w / 2, z0: WALL.z - WALL.length / 2, z1: WALL.z + WALL.length / 2 } },
      {
        name: 'ziggurat terrace',
        rect: {
          x0: ZIGGURAT.x + terrace.core.x - terrace.core.w / 2, x1: ZIGGURAT.x + terrace.core.x + terrace.core.w / 2,
          z0: ZIGGURAT.z + terrace.core.z - terrace.core.d / 2, z1: ZIGGURAT.z + terrace.core.z + terrace.core.d / 2,
        },
      },
      { name: 'ziggurat stair', rect: { x0: ZIGGURAT.x, x1: ZIGGURAT.x + reach, z0: ZIGGURAT.z - 3, z1: ZIGGURAT.z + 3 } },
      { name: 'potter', rect: { x0: POTTERY.x - 2.8, x1: POTTERY.x + 3.4, z0: POTTERY.z - 2.6, z1: POTTERY.z + 2.2 } },
      { name: 'well', rect: { x0: WELL.x - 1, x1: WELL.x + 1, z0: WELL.z - 1, z1: WELL.z + 1 } },
      ...FIELDS.map((f, i) => ({ name: `field ${i}`, rect: { x0: f.x - f.w / 2, x1: f.x + f.w / 2, z0: f.z - f.d / 2, z1: f.z + f.d / 2 } })),
    ];
    for (const { plot, level, rect } of bodies) {
      for (const o of obstacles) expect(overlap(rect, o.rect), `plot (${plot.x}, ${plot.z}) level ${level} vs ${o.name}`).toBe(false);
    }
  });

  it('keeps the roads that people walk clear of houses', () => {
    const main = ROADS[0], toJetty = ROADS[1];
    expect(main).toBeDefined();
    expect(toJetty).toBeDefined();
    for (const road of [main, toJetty]) {
      if (!road) continue;
      for (const { plot, level, rect } of bodies) {
        let nearest = Infinity;
        for (let i = 0; i + 1 < road.pts.length; i++) {
          const a = road.pts[i], b = road.pts[i + 1];
          if (!a || !b) continue;
          // Sample round the edge of the house.
          for (let t = 0; t <= 1.0001; t += 0.05) {
            const x = rect.x0 + (rect.x1 - rect.x0) * t, z = rect.z0 + (rect.z1 - rect.z0) * t;
            for (const [px, pz] of [[x, rect.z0], [x, rect.z1], [rect.x0, z], [rect.x1, z]] as const) {
              nearest = Math.min(nearest, segmentDistance(px, pz, a[0], a[1], b[0], b[1]));
            }
          }
        }
        expect(nearest, `plot (${plot.x}, ${plot.z}) level ${level}`).toBeGreaterThan(road.width / 2);
      }
    }
  });

  it('has a river that actually holds water', () => {
    let wet = 0;
    for (let x = SLAB.x0 + 2; x < SLAB.x1 - 2; x += 2) {
      for (let z = SLAB.z0 + 2; z < SLAB.z1 - 2; z += 1) if (heightAt(x, z) < WATER_Y - 0.1) wet++;
    }
    expect(wet).toBeGreaterThan(100);
  });
});
