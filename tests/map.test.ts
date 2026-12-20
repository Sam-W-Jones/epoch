import { describe, expect, it } from 'vitest';
import { buildRoadGraph, findPath, nearestNode } from '../src/core/roads';
import { plotDistance, plotRect, plotToWorld, type PlotDef } from '../src/data/map';
import { HERITAGE_LIST } from '../src/data/heritages';
import { MAP as VALLEY } from './helpers';

/**
 * The map is laid out by hand. These tests pin the rules that keep it
 * buildable: plots are on dry level ground, clear of each other and of the
 * roads, and every one of them can be walked to.
 */
function corners(p: PlotDef, grow = 0): [number, number][] {
  const hw = p.w / 2 + grow, hd = p.d / 2 + grow;
  return [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].map(([x, z]) => plotToWorld(p, p.cx + (x as number), p.cz + (z as number)));
}

/** Points covering a plot's rectangle, edges included. */
function samples(p: PlotDef, step = 0.5): [number, number][] {
  const out: [number, number][] = [];
  for (let x = -p.w / 2; x <= p.w / 2 + 1e-6; x += step) for (let z = -p.d / 2; z <= p.d / 2 + 1e-6; z += step) out.push(plotToWorld(p, p.cx + x, p.cz + z));
  return out;
}

describe.each(HERITAGE_LIST.map((h) => ({ name: h.map.name, MAP: h.map })))('$name', ({ MAP }) => {
  const buildable = MAP.plots.filter((p) => p.kind !== 'wall' && p.kind !== 'monument');

  it('has unique plot ids and seeds', () => {
    expect(new Set(MAP.plots.map((p) => p.id)).size).toBe(MAP.plots.length);
    expect(new Set(MAP.plots.map((p) => p.seed)).size).toBe(MAP.plots.length);
  });

  it('keeps every plot inside the slab', () => {
    for (const p of MAP.plots) {
      for (const [x, z] of corners(p)) {
        expect(x, p.id).toBeGreaterThan(MAP.slab.x0 + 1);
        expect(x, p.id).toBeLessThan(MAP.slab.x1 - 1);
        expect(z, p.id).toBeGreaterThan(MAP.slab.z0 + 1);
        expect(z, p.id).toBeLessThan(MAP.slab.z1 - 1);
      }
    }
  });

  it('puts every plot on dry, level ground', () => {
    for (const p of MAP.plots) {
      if (p.kind === 'wall') continue; // the wall runs up into the hills
      // Level with its own middle, which is where a building's floor is put.
      const floor = MAP.heightAt(p.x, p.z);
      expect(floor, p.id).toBeGreaterThan(MAP.waterY + 0.3);
      for (const [x, z] of samples(p)) {
        const h = MAP.heightAt(x, z) - floor;
        expect(h, `${p.id} at (${x.toFixed(1)}, ${z.toFixed(1)})`).toBeGreaterThan(-0.13);
        expect(h, `${p.id} at (${x.toFixed(1)}, ${z.toFixed(1)})`).toBeLessThan(0.15);
      }
    }
  });

  it('opens the same ground to every city: as many plots of each kind in each epoch', () => {
    const count = (map: typeof MAP): Record<string, number> => {
      const out: Record<string, number> = {};
      for (const p of map.plots) out[`${p.kind}:${p.epoch}`] = (out[`${p.kind}:${p.epoch}`] ?? 0) + 1;
      return out;
    };
    expect(count(MAP)).toEqual(count(VALLEY));
    expect(MAP.start).toEqual(VALLEY.start);
  });

  it('puts waterside plots where a jetty reaches open water', () => {
    for (const p of MAP.plots.filter((q) => q.kind === 'river')) {
      // A steep river bank or a shelving beach: either way there is depth within ten metres.
      let deepest = Infinity;
      for (let out = 1; out <= 10; out += 0.5) {
        const [x, z] = plotToWorld(p, p.cx, p.cz + p.d / 2 + out);
        deepest = Math.min(deepest, MAP.heightAt(x, z));
      }
      expect(deepest, p.id).toBeLessThan(MAP.waterY - 0.6);
      const [bx, bz] = plotToWorld(p, p.cx, p.cz + p.d / 2 + 1.2);
      expect(MAP.heightAt(bx, bz) - MAP.heightAt(p.x, p.z), `${p.id} bank`).toBeLessThan(0.05);
    }
  });

  it('keeps plots clear of one another', () => {
    for (let i = 0; i < MAP.plots.length; i++) {
      for (let j = i + 1; j < MAP.plots.length; j++) {
        const a = MAP.plots[i] as PlotDef, b = MAP.plots[j] as PlotDef;
        for (const [x, z] of samples(a)) expect(plotDistance(b, x, z), `${a.id} and ${b.id}`).toBeGreaterThan(0.15);
      }
    }
  });

  it('keeps roads off the plots', () => {
    for (const road of MAP.roads) {
      for (let i = 0; i + 1 < road.pts.length; i++) {
        const [ax, az] = road.pts[i] as readonly [number, number], [bx, bz] = road.pts[i + 1] as readonly [number, number];
        const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.4);
        for (let k = 0; k <= n; k++) {
          const x = ax + ((bx - ax) * k) / n, z = az + ((bz - az) * k) / n;
          for (const p of buildable) expect(plotDistance(p, x, z), `road through ${p.id} at (${x.toFixed(1)}, ${z.toFixed(1)})`).toBeGreaterThan(road.width / 2 - 0.05);
        }
      }
    }
  });

  it('runs the main road through the gate', () => {
    const wall = MAP.plots.find((p) => p.kind === 'wall') as PlotDef;
    const gateZ = wall.z + (wall.gateZ ?? 0);
    expect(MAP.roadness(wall.x, gateZ)).toBeLessThan(0.3);
    expect(MAP.roadness(wall.x, gateZ + 8)).toBeGreaterThan(1.5);
  });

  it('joins all the roads into one network that reaches every plot', () => {
    const g = buildRoadGraph(MAP.roads);
    for (let i = 1; i < g.nodes.length; i++) expect(findPath(g, 0, i).length, `node ${i}`).toBeGreaterThan(0);
    for (const p of MAP.plots) {
      const r = plotRect(p);
      const n = g.nodes[nearestNode(g, r.x, r.z)] as { x: number; z: number };
      expect(plotDistance(p, n.x, n.z), p.id).toBeLessThan(6);
    }
  });

  it('keeps the camp, the halt and the landing on dry ground beside a road', () => {
    const g = buildRoadGraph(MAP.roads);
    for (const [name, at] of [['camp', MAP.camp], ['halt', MAP.halt], ['landing', MAP.landing]] as const) {
      expect(MAP.heightAt(at.x, at.z), name).toBeGreaterThan(MAP.waterY + 0.3);
      const n = g.nodes[nearestNode(g, at.x, at.z)] as { x: number; z: number };
      expect(Math.hypot(n.x - at.x, n.z - at.z), name).toBeLessThan(8);
      for (const p of MAP.plots) expect(plotDistance(p, at.x, at.z), `${name} clear of ${p.id}`).toBeGreaterThan(name === 'camp' ? 2.4 : name === 'halt' ? 1 : 0.5);
    }
  });
});

describe('River Valley', () => {
  const MAP = VALLEY;

  it('finds the short way between two places', () => {
    const g = buildRoadGraph(MAP.roads);
    const from = nearestNode(g, 27, -5), to = nearestNode(g, MAP.landing.x, MAP.landing.z);
    const path = findPath(g, from, to);
    let length = 0;
    for (let i = 0; i + 1 < path.length; i++) {
      const a = g.nodes[path[i] as number] as { x: number; z: number }, b = g.nodes[path[i + 1] as number] as { x: number; z: number };
      length += Math.hypot(a.x - b.x, a.z - b.z);
    }
    // Along the main road to the cross road, then down to the river.
    expect(length).toBeGreaterThan(60);
    expect(length).toBeLessThan(70);
  });
});
