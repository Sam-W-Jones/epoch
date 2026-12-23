import type { Color } from 'three';
import type { Rng } from '../../core/rng';
import { Surf, type Geo, type V3 } from '../geo';
import type { Built, WorkCtx } from '../model';
import { Pal, blend, tint, vary } from '../palette';
import { slab } from '../parts';
import { heading } from '../props';
import { drystone, olive } from './parts';

/**
 * The Aegean works that follow lines on the map: olive terraces on the slope
 * behind the town, flagstones on the main street and the agora, and the kerbs
 * and drains of a city-state. Their origin is the map's, so every stone is
 * stood on ctx.ground at its own position.
 */

type P2 = readonly [number, number];

/** Lowest and highest ground under a rectangle laid along a direction, sampled at its centre, ends and sides. */
function groundSpan(ctx: WorkCtx, x: number, z: number, ux: number, uz: number, len: number, wid: number): [number, number] {
  let lo = Infinity, hi = -Infinity;
  const a = len / 2 - 0.04, b = wid / 2 - 0.04;
  for (const [s, t] of [[0, 0], [a, 0], [-a, 0], [0, b], [0, -b]] as const) {
    const h = ctx.ground(x + ux * s - uz * t, z + uz * s + ux * t);
    if (h < lo) lo = h;
    if (h > hi) hi = h;
  }
  return [lo, hi];
}

function onStreet(street: { pts: readonly P2[]; width: number }, x: number, z: number): boolean {
  for (let i = 0; i + 1 < street.pts.length; i++) {
    const a = street.pts[i] as P2, b = street.pts[i + 1] as P2;
    const dx = b[0] - a[0], dz = b[1] - a[1];
    const t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)));
    if (Math.hypot(x - (a[0] + dx * t), z - (a[1] + dz * t)) < street.width / 2) return true;
  }
  return false;
}

/** Things declared in rings of distance from the square, one part to a ring. */
function inRings(g: Geo, items: { reach: number; draw: () => void }[], ring: number): void {
  items.sort((a, b) => a.reach - b.reach);
  let i = 0;
  while (i < items.length) {
    const r = Math.floor((items[i] as { reach: number }).reach / ring);
    g.part(() => {
      for (; i < items.length && Math.floor((items[i] as { reach: number }).reach / ring) === r; i++) (items[i] as { draw: () => void }).draw();
    });
  }
}

// ---------------------------------------------------------------- terraces

/**
 * Olive terraces: for each line, a drystone retaining wall in lengths of about
 * two metres, and above it a strip of tilled earth with a row of olives.
 * Each rank adds the next line up the slope, built from west to east.
 */
export function terraces(g: Geo, rng: Rng, ctx: WorkCtx, rank: number, prevRank: number): Built {
  const tilled = blend(Pal.wetSoil, Pal.soil, 0.35);
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (const line of ctx.canals ?? []) {
    if (line.rank > rank) continue;
    const fresh = line.rank > prevRank;
    const r = rng.fork(line.rank * 17 + 3);
    // Lay each line west to east.
    const pts = (line.pts[0] as P2)[0] <= (line.pts[line.pts.length - 1] as P2)[0] ? line.pts : [...line.pts].reverse();
    // The line cut into lengths of about two metres, each with the unit normal pointing downhill (+z).
    const lengths: { a: P2; b: P2; n: P2; u: P2 }[] = [];
    for (let i = 0; i + 1 < pts.length; i++) {
      const a = pts[i] as P2, b = pts[i + 1] as P2;
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (len < 0.1) continue;
      const u: P2 = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
      let n: P2 = [-u[1], u[0]];
      if (n[1] < 0) n = [-n[0], -n[1]];
      const k = Math.max(1, Math.round(len / 2));
      for (let j = 0; j < k; j++) lengths.push({ a: [a[0] + (b[0] - a[0]) * (j / k), a[1] + (b[1] - a[1]) * (j / k)], b: [a[0] + (b[0] - a[0]) * ((j + 1) / k), a[1] + (b[1] - a[1]) * ((j + 1) / k)], n, u });
    }
    const at = (p: P2, n: P2, off: number): P2 => [p[0] + n[0] * off, p[1] + n[1] * off];
    let run = 0, nextTree = 1.5;
    const GROUP = 3;
    for (let i = 0; i < lengths.length; i += GROUP) {
      g.part(() => {
        for (let k = i; k < Math.min(i + GROUP, lengths.length); k++) {
          const L = lengths[k] as { a: P2; b: P2; n: P2; u: P2 };
          const len = Math.hypot(L.b[0] - L.a[0], L.b[1] - L.a[1]);
          // The wall: its top 0.9 above the ground on its downhill side, its foot sunk 0.4.
          const da = at(L.a, L.n, 0.35), db = at(L.b, L.n, 0.35);
          const ga = ctx.ground(da[0], da[1]), gb = ctx.ground(db[0], db[1]);
          const foot = Math.min(ga, gb) - 0.4, topY = (ga + gb) / 2 + 0.9;
          drystone(g, L.a, L.b, foot, topY - foot, r, { thick: 0.5, color: vary(Pal.fieldstone, 0.05, r.next()) });
          // The tilled strip behind it, in metre lengths that follow the ground.
          const m = Math.max(1, Math.round(len));
          for (let s = 0; s < m; s++) {
            const p0: P2 = [L.a[0] + (L.b[0] - L.a[0]) * (s / m), L.a[1] + (L.b[1] - L.a[1]) * (s / m)];
            const p1: P2 = [L.a[0] + (L.b[0] - L.a[0]) * ((s + 1) / m), L.a[1] + (L.b[1] - L.a[1]) * ((s + 1) / m)];
            const c = [at(p0, L.n, -0.25), at(p1, L.n, -0.25), at(p1, L.n, -0.78), at(p0, L.n, -0.78)] as const;
            const v = c.map((p): V3 => [p[0], ctx.ground(p[0], p[1]) + 0.07, p[1]]) as [V3, V3, V3, V3];
            slab(g, v[0], v[1], v[2], v[3], 0.12, vary(tilled, 0.06, r.next()), Surf.Plain);
          }
          // Olives every three metres or so, just uphill of the wall.
          while (nextTree < run + len) {
            const t = (nextTree - run) / len;
            const p = at([L.a[0] + (L.b[0] - L.a[0]) * t, L.a[1] + (L.b[1] - L.a[1]) * t], L.n, -0.55);
            olive(g, p[0], ctx.ground(p[0], p[1]), p[1], r.range(2.3, 2.9), r);
            nextTree += r.range(2.7, 3.3);
          }
          run += len;
          for (const p of [L.a, L.b]) {
            minX = Math.min(minX, p[0]);
            maxX = Math.max(maxX, p[0]);
            minZ = Math.min(minZ, p[1]);
            maxZ = Math.max(maxZ, p[1]);
          }
        }
      }, fresh);
    }
  }
  if (minX > maxX) return { core: { x: 0, z: 0, w: 2, d: 2, h: 1 } };
  return { core: { x: (minX + maxX) / 2, z: (minZ + maxZ) / 2, w: maxX - minX + 1.6, d: maxZ - minZ + 1.6, h: 1.2 } };
}

// ---------------------------------------------------------------- paving

/** A flag of pale stone, its top just above the highest ground under it: on a slope the flags step. */
function flag(g: Geo, ctx: WorkCtx, x: number, z: number, ux: number, uz: number, len: number, wid: number, color: Color): void {
  const [lo, hi] = groundSpan(ctx, x, z, ux, uz, len, wid);
  const y0 = lo - 0.05;
  g.box(x, y0, z, len, hi + 0.065 - y0, wid, color, { surf: Surf.Stone, rotY: heading(ux, uz), noBottom: true });
}

/** Flagstones over the agora and along the streets, laid outward from the square. */
export function paving(g: Geo, rng: Rng, ctx: WorkCtx): Built {
  const plaza = ctx.plaza;
  const cx = plaza?.x ?? 0, cz = plaza?.z ?? 0;
  const inPlaza = (x: number, z: number): boolean => !!plaza && Math.abs(x - plaza.x) < plaza.w / 2 && Math.abs(z - plaza.z) < plaza.d / 2;
  const streets = ctx.streets ?? [];
  const tone = (): Color => vary(blend(Pal.ashlar, Pal.bayRock, rng.next()), 0.06, rng.next());
  const items: { reach: number; draw: () => void }[] = [];

  streets.forEach((street, index) => {
    for (let i = 0; i + 1 < street.pts.length; i++) {
      const a = street.pts[i] as P2, b = street.pts[i + 1] as P2;
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const ux = (b[0] - a[0]) / len, uz = (b[1] - a[1]) / len;
      const rows = Math.max(1, Math.round(len / 1.0)), rl = len / rows;
      const cols = Math.max(2, Math.round(street.width / 1.2));
      for (let r = 0; r < rows; r++) {
        // Courses alternate their joints: every other course has a narrower flag at each edge.
        const parts = cols === 2 ? (r % 2 ? [0.42, 0.58] : [0.58, 0.42]) : r % 2 ? [0.5 / (cols - 1), ...Array<number>(cols - 2).fill(1 / (cols - 1)), 0.5 / (cols - 1)] : Array<number>(cols).fill(1 / cols);
        let acc = -street.width / 2;
        for (const f of parts) {
          const cw = f * street.width, across = acc + cw / 2;
          acc += cw;
          const along = (r + 0.5) * rl;
          const x = a[0] + ux * along - uz * across, z = a[1] + uz * along + ux * across;
          if (inPlaza(x, z)) continue;
          // Where two streets cross, the first one laid keeps its flags.
          if (streets.some((other, o) => o < index && onStreet(other, x, z))) continue;
          const color = tone(), fl = rl - 0.05 - rng.range(0, 0.04), fw = cw - 0.05 - rng.range(0, 0.04);
          items.push({ reach: Math.hypot(x - cx, z - cz), draw: () => flag(g, ctx, x, z, ux, uz, fl, fw, color) });
        }
      }
    }
  });
  if (plaza) {
    // The agora: bigger flags, with a band of darker stone round its edge.
    const size = 1.25;
    const cols = Math.round(plaza.w / size), rows = Math.round(plaza.d / size);
    const cw = plaza.w / cols, rd = plaza.d / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = plaza.x - plaza.w / 2 + (c + 0.5) * cw, z = plaza.z - plaza.d / 2 + (r + 0.5) * rd;
        const edge = r === 0 || c === 0 || r === rows - 1 || c === cols - 1;
        const color = edge ? vary(tint(Pal.fieldstone, 1.02), 0.05, rng.next()) : tone();
        const fl = cw - 0.05 - rng.range(0, 0.03), fw = rd - 0.05 - rng.range(0, 0.03);
        items.push({ reach: Math.hypot(x - cx, z - cz), draw: () => flag(g, ctx, x, z, 1, 0, fl, fw, color) });
      }
    }
  }
  inRings(g, items, 3.0);
  const far = items.length ? (items[items.length - 1] as { reach: number }).reach : 2;
  return { core: { x: cx, z: cz, w: Math.min(24, far * 2), d: Math.min(16, far * 2), h: 0.3 } };
}

// ---------------------------------------------------------------- kerbs

/**
 * What the streets gain when the settlement becomes a city-state: squared
 * kerb stones along both sides of the paved streets and round the agora, a
 * stone-covered drain down the south side of the main street, and boundary
 * posts at the corners. Laid outward from the square.
 */
export function kerbs(g: Geo, rng: Rng, ctx: WorkCtx): Built {
  const plaza = ctx.plaza;
  const cx = plaza?.x ?? 0, cz = plaza?.z ?? 0;
  const streets = ctx.streets ?? [];
  const inPlaza = (x: number, z: number, grow = 0): boolean => !!plaza && Math.abs(x - plaza.x) < plaza.w / 2 + grow && Math.abs(z - plaza.z) < plaza.d / 2 + grow;
  const items: { reach: number; draw: () => void }[] = [];
  const kerbStone = (): Color => vary(blend(Pal.ashlar, Pal.fieldstone, 0.35), 0.06, rng.next());
  const reach = (x: number, z: number): number => Math.hypot(x - cx, z - cz);

  const kerbLine = (a: P2, b: P2, keep: (x: number, z: number) => boolean): void => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (len < 0.2) return;
    const ux = (b[0] - a[0]) / len, uz = (b[1] - a[1]) / len;
    const n = Math.max(1, Math.round(len / 0.8));
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n;
      const x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t;
      if (!keep(x, z)) continue;
      const sl = len / n - 0.04, color = kerbStone();
      items.push({
        reach: reach(x, z),
        draw: () => {
          const [lo, hi] = groundSpan(ctx, x, z, ux, uz, sl, 0.22);
          g.box(x, lo - 0.06, z, sl, hi + 0.16 - (lo - 0.06), 0.22, color, { surf: Surf.Stone, rotY: heading(ux, uz), noBottom: true, grime: 0.4 });
        },
      });
    }
  };
  const post = (x: number, z: number): void => {
    const color = vary(Pal.ashlar, 0.05, rng.next());
    items.push({
      reach: reach(x, z),
      draw: () => {
        const y = ctx.ground(x, z);
        g.box(x, y - 0.1, z, 0.28, 0.85, 0.28, color, { surf: Surf.Stone, taper: 0.82, grime: 0.5 });
        g.box(x, y + 0.75, z, 0.3, 0.08, 0.3, tint(color, 0.95), { surf: Surf.Stone, taper: 0.7 });
      },
    });
  };
  /** Does a side lane leave the street here? Then the kerb is left open for it. */
  const crossing = (x: number, z: number, nx: number, nz: number): boolean => ctx.onRoad(x + nx * 0.9, z + nz * 0.9);

  streets.forEach((street, index) => {
    const others = streets.filter((_, o) => o !== index);
    for (let i = 0; i + 1 < street.pts.length; i++) {
      const a = street.pts[i] as P2, b = street.pts[i + 1] as P2;
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const ux = (b[0] - a[0]) / len, uz = (b[1] - a[1]) / len;
      const nx = -uz, nz = ux;
      for (const s of [-1, 1]) {
        const off = s * (street.width / 2 + 0.13);
        kerbLine([a[0] + nx * off, a[1] + nz * off], [b[0] + nx * off, b[1] + nz * off], (x, z) =>
          !inPlaza(x, z, 0.2) && !others.some((o) => onStreet({ pts: o.pts, width: o.width + 0.5 }, x, z)) && !crossing(x, z, nx * s, nz * s));
        // Posts at the ends of the street.
        for (const p of i === 0 ? [a] : []) post(p[0] + nx * (off + s * 0.3) - ux * 0.1, p[1] + nz * (off + s * 0.3) - uz * 0.1);
        for (const p of i === street.pts.length - 2 ? [b] : []) post(p[0] + nx * (off + s * 0.3) + ux * 0.1, p[1] + nz * (off + s * 0.3) + uz * 0.1);
      }
      // Where this street crosses an earlier one, a post at each corner.
      for (const o of streets.slice(0, index)) {
        for (let j = 0; j + 1 < o.pts.length; j++) {
          const c = o.pts[j] as P2, d = o.pts[j + 1] as P2;
          const hit = cross(a, b, c, d);
          if (!hit) continue;
          for (const s of [-1, 1]) for (const t of [-1, 1]) {
            const x = hit[0] + nx * s * (street.width / 2 + 0.55) + ux * t * (o.width / 2 + 0.55);
            const z = hit[1] + nz * s * (street.width / 2 + 0.55) + uz * t * (o.width / 2 + 0.55);
            post(x, z);
          }
        }
      }
      // The drain: covered with slabs, a grating every few, down the south side of the first street.
      if (index === 0) {
        const s = nz >= 0 ? 1 : -1, off = s * (street.width / 2 + 0.13 + 0.11 + 0.34);
        const a2: P2 = [a[0] + nx * off, a[1] + nz * off];
        const n = Math.max(1, Math.round(len / 0.7));
        for (let k = 0; k < n; k++) {
          const t = (k + 0.5) / n;
          const x = a2[0] + ux * len * t, z = a2[1] + uz * len * t;
          if (ctx.onRoad(x, z) || inPlaza(x, z, 0.2) || others.some((o) => onStreet({ pts: o.pts, width: o.width + 1.0 }, x, z))) continue;
          const grate = k % 6 === 3, sl = len / n - 0.05;
          const color = grate ? tint(Pal.fieldstoneDark, 0.8) : vary(Pal.fieldstone, 0.06, rng.next());
          items.push({
            reach: reach(x, z),
            draw: () => {
              const [lo, hi] = groundSpan(ctx, x, z, ux, uz, sl, 0.56);
              g.box(x, lo - 0.05, z, sl, hi + 0.06 - (lo - 0.05), 0.56, color, { surf: Surf.Stone, rotY: heading(ux, uz), noBottom: true });
              if (grate) for (const q of [-0.2, 0, 0.2]) g.at(x, hi + 0.06, z, heading(ux, uz), () => g.box(q, 0, 0, 0.08, 0.015, 0.4, Pal.pitch));
            },
          });
        }
      }
    }
  });
  if (plaza) {
    const x0 = plaza.x - plaza.w / 2 - 0.13, x1 = plaza.x + plaza.w / 2 + 0.13, z0 = plaza.z - plaza.d / 2 - 0.13, z1 = plaza.z + plaza.d / 2 + 0.13;
    const open = (x: number, z: number): boolean => !ctx.onRoad(x, z) && !streets.some((s) => onStreet({ pts: s.pts, width: s.width + 0.5 }, x, z));
    kerbLine([x0, z0], [x1, z0], open);
    kerbLine([x1, z0], [x1, z1], open);
    kerbLine([x1, z1], [x0, z1], open);
    kerbLine([x0, z1], [x0, z0], open);
    for (const [px, pz] of [[x0 - 0.3, z0 - 0.3], [x1 + 0.3, z0 - 0.3], [x1 + 0.3, z1 + 0.3], [x0 - 0.3, z1 + 0.3]] as const) if (!ctx.onRoad(px, pz)) post(px, pz);
  }
  inRings(g, items, 3.0);
  return { core: { x: cx, z: cz, w: 20, d: 14, h: 0.3 } };
}

/** Where two segments cross, if they do. */
function cross(a: P2, b: P2, c: P2, d: P2): P2 | null {
  const rx = b[0] - a[0], rz = b[1] - a[1], sx = d[0] - c[0], sz = d[1] - c[1];
  const den = rx * sz - rz * sx;
  if (Math.abs(den) < 1e-9) return null;
  const t = ((c[0] - a[0]) * sz - (c[1] - a[1]) * sx) / den, u = ((c[0] - a[0]) * rz - (c[1] - a[1]) * rx) / den;
  if (t < 0 || t > 1 || u < 0 || u > 1) return null;
  return [a[0] + rx * t, a[1] + rz * t];
}
