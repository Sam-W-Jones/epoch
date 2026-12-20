import { segmentDistance, type RoadDef } from '../data/map';

/**
 * A walkable graph made from a map's roads, so that people keep to the paths.
 * Roads that touch are joined, and long stretches are cut into short hops so
 * that "the nearest point on a road" is always close to a node.
 */
export interface RoadGraph {
  nodes: { x: number; z: number }[];
  /** For each node, its neighbours and the distance to each. */
  links: { to: number; cost: number }[][];
}

const JOIN = 0.45;

export function buildRoadGraph(roads: readonly RoadDef[], maxHop = 4): RoadGraph {
  const all: [number, number][] = roads.flatMap((r) => r.pts.map(([x, z]) => [x, z] as [number, number]));
  const nodes: { x: number; z: number }[] = [];
  const links: { to: number; cost: number }[][] = [];

  const node = (x: number, z: number): number => {
    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i] as { x: number; z: number };
      if (Math.hypot(n.x - x, n.z - z) < JOIN) return i;
    }
    nodes.push({ x, z });
    links.push([]);
    return nodes.length - 1;
  };
  const link = (a: number, b: number): void => {
    if (a === b) return;
    const na = nodes[a] as { x: number; z: number }, nb = nodes[b] as { x: number; z: number };
    const cost = Math.hypot(na.x - nb.x, na.z - nb.z);
    if (!(links[a] as { to: number }[]).some((l) => l.to === b)) (links[a] as { to: number; cost: number }[]).push({ to: b, cost });
    if (!(links[b] as { to: number }[]).some((l) => l.to === a)) (links[b] as { to: number; cost: number }[]).push({ to: a, cost });
  };

  for (const road of roads) {
    for (let i = 0; i + 1 < road.pts.length; i++) {
      const [ax, az] = road.pts[i] as readonly [number, number], [bx, bz] = road.pts[i + 1] as readonly [number, number];
      const len = Math.hypot(bx - ax, bz - az);
      if (len < 1e-6) continue;
      // Stops along this stretch: its ends, any other road's corner that lies on it, and regular hops.
      const stops = [0, 1];
      for (const [px, pz] of all) {
        if (segmentDistance(px, pz, ax, az, bx, bz) > JOIN) continue;
        const t = ((px - ax) * (bx - ax) + (pz - az) * (bz - az)) / (len * len);
        if (t > 0.01 && t < 0.99) stops.push(t);
      }
      stops.sort((p, q) => p - q);
      let prev = node(ax, az), prevT = 0;
      for (const t of stops.slice(1)) {
        const gap = (t - prevT) * len;
        const hops = Math.max(1, Math.ceil(gap / maxHop));
        for (let h = 1; h <= hops; h++) {
          const u = prevT + ((t - prevT) * h) / hops;
          const next = node(ax + (bx - ax) * u, az + (bz - az) * u);
          link(prev, next);
          prev = next;
        }
        prevT = t;
      }
    }
  }
  return { nodes, links };
}

export function nearestNode(g: RoadGraph, x: number, z: number): number {
  let best = 0, bestD = Infinity;
  for (let i = 0; i < g.nodes.length; i++) {
    const n = g.nodes[i] as { x: number; z: number };
    const d = (n.x - x) * (n.x - x) + (n.z - z) * (n.z - z);
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  }
  return best;
}

/** The shortest walk between two nodes, as node indices including both ends. Empty if they are not joined. */
export function findPath(g: RoadGraph, from: number, to: number): number[] {
  const n = g.nodes.length;
  const dist = new Array<number>(n).fill(Infinity);
  const prev = new Array<number>(n).fill(-1);
  const done = new Array<boolean>(n).fill(false);
  dist[from] = 0;
  for (;;) {
    let u = -1, best = Infinity;
    for (let i = 0; i < n; i++) {
      if (!done[i] && (dist[i] as number) < best) {
        best = dist[i] as number;
        u = i;
      }
    }
    if (u < 0 || u === to) break;
    done[u] = true;
    for (const l of g.links[u] as { to: number; cost: number }[]) {
      const d = best + l.cost;
      if (d < (dist[l.to] as number)) {
        dist[l.to] = d;
        prev[l.to] = u;
      }
    }
  }
  if (!Number.isFinite(dist[to] as number)) return [];
  const path: number[] = [];
  for (let at = to; at >= 0; at = prev[at] as number) path.push(at);
  return path.reverse();
}
