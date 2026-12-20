import { describe, expect, it } from 'vitest';
import { buildRoadGraph, findPath, nearestNode } from '../src/core/roads';
import { plotDistance, plotRect, plotToWorld, type PlotDef } from '../src/data/map';
import { RIVER_VALLEY as MAP } from '../src/data/maps/riverValley';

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

const buildable = MAP.plots.filter((p) => p.kind !== 'wall' && p.kind !== 'monument');

describe('River Valley', () => {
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
      for (const [x, z] of samples(p)) {
        const h = MAP.heightAt(x, z);
        expect(h, `${p.id} at (${x.toFixed(1)}, ${z.toFixed(1)})`).toBeGreaterThan(-0.1);
        expect(h, `${p.id} at (${x.toFixed(1)}, ${z.toFixed(1)})`).toBeLessThan(0.15);
      }
    }
  });

  it('puts river plots where a jetty reaches open water', () => {
    for (const p of MAP.plots.filter((q) => q.kind === 'river')) {
      const [x, z] = plotToWorld(p, p.cx, p.cz + p.d / 2 + 5);
      expect(MAP.heightAt(x, z), p.id).toBeLessThan(MAP.waterY - 0.6);
      const [bx, bz] = plotToWorld(p, p.cx, p.cz + p.d / 2 + 1.2);
      expect(MAP.heightAt(bx, bz), `${p.id} bank`).toBeLessThan(0.05);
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
