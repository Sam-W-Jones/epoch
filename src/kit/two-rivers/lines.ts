import type { Rng } from '../../core/rng';
import { Surf, type Geo, type V3 } from '../geo';
import { Pal, blend, tint, vary } from '../palette';
import { type WorkCtx } from '../model';
import { heading } from '../props';
import type { Built } from '../model';

type P2 = readonly [number, number];

/** A polyline cut into steps no longer than `hop`, keeping its corners. */
function walk(pts: readonly P2[], hop: number): { at: P2; dir: P2; corner: boolean }[] {
  const out: { at: P2; dir: P2; corner: boolean }[] = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i] as P2, b = pts[i + 1] as P2;
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const dir: P2 = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
    const n = Math.max(1, Math.round(len / hop));
    for (let k = 0; k < n; k++) out.push({ at: [a[0] + (b[0] - a[0]) * (k / n), a[1] + (b[1] - a[1]) * (k / n)], dir, corner: k === 0 && i > 0 });
    if (i === pts.length - 2) out.push({ at: b, dir, corner: false });
  }
  return out;
}

/** The point `off` to the left of a step, mitred at corners. */
function offset(steps: readonly { at: P2; dir: P2 }[], i: number, off: number): P2 {
  const s = steps[i] as { at: P2; dir: P2 };
  const prev = (steps[i - 1] ?? s).dir, d = s.dir;
  // Average the normals of the two legs that meet here; stretch to keep the width.
  let nx = -(prev[1] + d[1]) / 2, nz = (prev[0] + d[0]) / 2;
  const len = Math.hypot(nx, nz) || 1;
  nx /= len;
  nz /= len;
  const k = 1 / Math.max(0.5, nx * -d[1] + nz * d[0]);
  return [s.at[0] + nx * off * k, s.at[1] + nz * off * k];
}

const BANK = 0.56, WATER = 0.36;

/** A timber sluice across a channel: two posts, a beam, and the gate board lifted. */
function sluice(g: Geo, x: number, y: number, z: number, dir: P2): void {
  g.at(x, y, z, heading(dir[0], dir[1]), () => {
    for (const s of [-1, 1]) g.strut([0, -0.2, s * 0.5], [0, 1.15, s * 0.5], 0.12, Pal.timberDark);
    g.strut([0, 1.1, -0.62], [0, 1.1, 0.62], 0.1, Pal.timber);
    g.box(0, 0.42, 0, 0.07, 0.5, 0.84, Pal.timberLight, { surf: Surf.Wood });
    g.strut([0, 0.9, 0], [0, 1.1, 0], 0.03, Pal.wool);
  });
}

/** A shaduf: a counterweighted pole on a post, for lifting water. */
function shaduf(g: Geo, x: number, y: number, z: number, rotY: number): void {
  g.at(x, y, z, rotY, () => {
    for (const s of [-1, 1]) g.strut([0, 0, s * 0.3], [0, 2.3, s * 0.08], 0.11, Pal.timberDark);
    g.strut([-1.3, 1.5, 0], [2.3, 3.2, 0], 0.08, Pal.timber);
    g.box(-1.3, 1.25, 0, 0.5, 0.5, 0.5, Pal.mudbrickDark, { taper: 0.8 });
    g.strut([2.3, 3.2, 0], [2.3, 1.0, 0], 0.03, Pal.wool);
    g.cyl(2.3, 0.72, 0, 0.16, 0.2, 0.3, 7, Pal.timberLight, { surf: Surf.Wood });
  });
}

/**
 * The canals: a banked channel from the river up the edge of the fields, with
 * a branch between each pair. Each rank digs one more length, from the river
 * end outward.
 */
export function canals(g: Geo, rng: Rng, ctx: WorkCtx, rank: number, prevRank: number): Built {
  const bank = blend(Pal.soil, Pal.earth, 0.55), water = blend(Pal.waterShallow, Pal.waterDeep, 0.3);
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (const canal of ctx.canals ?? []) {
    if (canal.rank > rank) continue;
    const fresh = canal.rank > prevRank;
    const steps = walk(canal.pts, 1.3);
    const top = (p: P2): number => Math.max(ctx.ground(p[0], p[1]), ctx.water + 0.25);
    const first = steps[0] as { at: P2; dir: P2 };

    g.part(() => {
      // The head: a sluice, and for the first length a shaduf to lift the river into it.
      sluice(g, first.at[0], top(first.at) + 0.02, first.at[1], first.dir);
      if (canal.rank === 1) {
        const hx = first.at[0] - first.dir[1] * 1.25 + first.dir[0] * 2.6, hz = first.at[1] + first.dir[0] * 1.25 + first.dir[1] * 2.6;
        shaduf(g, hx, top([hx, hz]), hz, heading(-first.dir[0], -first.dir[1]) + 0.25);
      }
    }, fresh);

    const GROUP = 3;
    for (let i = 0; i + 1 < steps.length; i += GROUP) {
      g.part(() => {
        for (let k = i; k < Math.min(i + GROUP, steps.length - 1); k++) {
          const a = steps[k] as { at: P2; dir: P2 }, b = steps[k + 1] as { at: P2; dir: P2 };
          const mid: P2 = [(a.at[0] + b.at[0]) / 2, (a.at[1] + b.at[1]) / 2];
          const ya = top(a.at), yb = top(b.at);
          const wl0 = offset(steps, k, WATER), wl1 = offset(steps, k + 1, WATER), wr0 = offset(steps, k, -WATER), wr1 = offset(steps, k + 1, -WATER);
          g.quad([wr0[0], ya + 0.12, wr0[1]], [wl0[0], ya + 0.12, wl0[1]], [wl1[0], yb + 0.12, wl1[1]], [wr1[0], yb + 0.12, wr1[1]], water, Surf.Glazed);
          if (ctx.onRoad(mid[0], mid[1])) {
            // Planks carry the road across.
            const len = Math.hypot(b.at[0] - a.at[0], b.at[1] - a.at[1]);
            g.at(mid[0], (ya + yb) / 2, mid[1], heading(a.dir[0], a.dir[1]), () => {
              const n = Math.max(2, Math.round(len / 0.3));
              for (let p = 0; p < n; p++) g.box(-len / 2 + (len * (p + 0.5)) / n, 0.2, 0, len / n - 0.03, 0.07, 1.7, vary(Pal.timberLight, 0.14, rng.next()), { surf: Surf.Wood });
              for (const s of [-1, 1]) g.box(0, 0.0, s * 0.62, len, 0.2, 0.14, Pal.timberDark, { surf: Surf.Wood });
            });
            continue;
          }
          for (const s of [-1, 1]) {
            const o0 = offset(steps, k, s * BANK), o1 = offset(steps, k + 1, s * BANK);
            const i0 = offset(steps, k, s * (WATER - 0.02)), i1 = offset(steps, k + 1, s * (WATER - 0.02));
            const f0 = offset(steps, k, s * (BANK + 0.22)), f1 = offset(steps, k + 1, s * (BANK + 0.22));
            const col = vary(bank, 0.07, rng.next());
            const A: V3 = [i0[0], ya + 0.26, i0[1]], B: V3 = [i1[0], yb + 0.26, i1[1]], C: V3 = [o1[0], yb + 0.26, o1[1]], D: V3 = [o0[0], ya + 0.26, o0[1]];
            const E: V3 = [f1[0], yb - 0.02, f1[1]], F: V3 = [f0[0], ya - 0.02, f0[1]];
            const I0: V3 = [i0[0], ya + 0.05, i0[1]], I1: V3 = [i1[0], yb + 0.05, i1[1]];
            if (s > 0) {
              g.quad(A, D, C, B, col);
              g.quad(D, F, E, C, tint(col, 0.9));
              g.quad(I0, A, B, I1, tint(col, 0.72));
            } else {
              g.quad(A, B, C, D, col);
              g.quad(D, C, E, F, tint(col, 0.9));
              g.quad(I0, I1, B, A, tint(col, 0.72));
            }
          }
        }
      }, fresh);
    }
    for (const s of steps) {
      if (s.at[0] < minX) minX = s.at[0];
      if (s.at[0] > maxX) maxX = s.at[0];
      if (s.at[1] < minZ) minZ = s.at[1];
      if (s.at[1] > maxZ) maxZ = s.at[1];
    }
  }
  if (minX > maxX) return { core: { x: 0, z: 0, w: 2, d: 2, h: 0.5 } };
  return { core: { x: (minX + maxX) / 2, z: (minZ + maxZ) / 2, w: maxX - minX + 1.6, d: maxZ - minZ + 1.6, h: 0.5 } };
}

interface Flag {
  x: number;
  z: number;
  w: number;
  d: number;
  rot: number;
  reach: number;
}

/** Every flagstone of the paved streets and the square, with how far each lies from the square's centre. */
function flags(ctx: WorkCtx, rng: Rng): Flag[] {
  const out: Flag[] = [];
  const plaza = ctx.plaza;
  const inPlaza = (x: number, z: number): boolean => !!plaza && Math.abs(x - plaza.x) < plaza.w / 2 && Math.abs(z - plaza.z) < plaza.d / 2;
  const cx = plaza?.x ?? 0, cz = plaza?.z ?? 0;
  const streets = ctx.streets ?? [];
  streets.forEach((street, index) => {
    for (let i = 0; i + 1 < street.pts.length; i++) {
      const a = street.pts[i] as P2, b = street.pts[i + 1] as P2;
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const ux = (b[0] - a[0]) / len, uz = (b[1] - a[1]) / len;
      const cols = Math.max(2, Math.round(street.width / 0.9));
      const cw = street.width / cols;
      const rows = Math.round(len / 0.95);
      const rl = len / rows;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          // Joints are staggered from one course to the next.
          const along = (r + 0.5) * rl, across = (c + 0.5 - cols / 2) * cw + (r % 2 ? cw * 0.22 : -cw * 0.22) * (cols > 2 ? 1 : 0.4);
          const x = a[0] + ux * along - uz * across, z = a[1] + uz * along + ux * across;
          if (inPlaza(x, z)) continue;
          // Where two streets cross, the first one laid keeps its flags.
          if (streets.some((other, o) => o < index && onStreet(other, x, z))) continue;
          out.push({ x, z, w: rl - 0.05, d: cw - 0.05, rot: heading(ux, uz), reach: Math.hypot(x - cx, z - cz) });
        }
      }
    }
  });
  if (plaza) {
    const cols = Math.round(plaza.w / 1.05), rows = Math.round(plaza.d / 1.05);
    const cw = plaza.w / cols, rd = plaza.d / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = plaza.x - plaza.w / 2 + (c + 0.5) * cw, z = plaza.z - plaza.d / 2 + (r + 0.5) * rd;
        out.push({ x, z, w: cw - 0.05, d: rd - 0.05, rot: 0, reach: Math.hypot(x - cx, z - cz) });
      }
    }
  }
  // Break up the grid a little.
  for (const f of out) {
    f.w -= rng.range(0, 0.03);
    f.d -= rng.range(0, 0.03);
  }
  return out;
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

/** Paved streets: flagstones laid outward from the square, a ring at a time. */
export function paving(g: Geo, rng: Rng, ctx: WorkCtx): Built {
  const all = flags(ctx, rng).sort((a, b) => a.reach - b.reach);
  const RING = 1.6;
  let i = 0;
  while (i < all.length) {
    const ring = Math.floor((all[i] as Flag).reach / RING);
    g.part(() => {
      for (; i < all.length && Math.floor((all[i] as Flag).reach / RING) === ring; i++) {
        const f = all[i] as Flag;
        const base = rng.chance(0.18) ? blend(Pal.limestone, Pal.firedBrick, 0.3) : Pal.limestone;
        g.box(f.x, ctx.ground(f.x, f.z) - 0.03, f.z, f.w, 0.085, f.d, vary(tint(base, 0.93), 0.1, rng.next()), { surf: Surf.Stone, rotY: f.rot, noBottom: true });
      }
    });
  }
  const far = all.length ? (all[all.length - 1] as Flag).reach : 2;
  return { core: { x: ctx.plaza?.x ?? 0, z: ctx.plaza?.z ?? 0, w: Math.min(24, far * 2), d: Math.min(16, far * 2), h: 0.3 } };
}

/**
 * Brick kerbs along the streets and round the square: what tells a city-state
 * from a settlement at street level. Laid outward from the square.
 */
export function kerbs(g: Geo, rng: Rng, ctx: WorkCtx): Built {
  const plaza = ctx.plaza;
  const cx = plaza?.x ?? 0, cz = plaza?.z ?? 0;
  const stones: { x: number; z: number; rot: number; len: number; reach: number }[] = [];
  const inPlaza = (x: number, z: number, grow = 0): boolean => !!plaza && Math.abs(x - plaza.x) < plaza.w / 2 + grow && Math.abs(z - plaza.z) < plaza.d / 2 + grow;
  const streets = ctx.streets ?? [];
  const along = (a: P2, b: P2, keep: (x: number, z: number) => boolean): void => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const n = Math.max(1, Math.round(len / 0.62));
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n;
      const x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t;
      if (keep(x, z)) stones.push({ x, z, rot: heading(b[0] - a[0], b[1] - a[1]), len: len / n - 0.04, reach: Math.hypot(x - cx, z - cz) });
    }
  };
  streets.forEach((street, index) => {
    for (let i = 0; i + 1 < street.pts.length; i++) {
      const a = street.pts[i] as P2, b = street.pts[i + 1] as P2;
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const nx = -(b[1] - a[1]) / len, nz = (b[0] - a[0]) / len;
      for (const s of [-1, 1]) {
        const off = s * (street.width / 2 + 0.1);
        along([a[0] + nx * off, a[1] + nz * off], [b[0] + nx * off, b[1] + nz * off], (x, z) =>
          !inPlaza(x, z, 0.2) && !streets.some((other, o) => o !== index && onStreet({ pts: other.pts, width: other.width + 0.5 }, x, z)) && !crossing(ctx, x, z, nx * s, nz * s));
      }
    }
  });
  if (plaza) {
    const x0 = plaza.x - plaza.w / 2 - 0.1, x1 = plaza.x + plaza.w / 2 + 0.1, z0 = plaza.z - plaza.d / 2 - 0.1, z1 = plaza.z + plaza.d / 2 + 0.1;
    const open = (x: number, z: number): boolean => !ctx.onRoad(x, z) && !streets.some((s) => onStreet({ pts: s.pts, width: s.width + 0.5 }, x, z));
    along([x0, z0], [x1, z0], open);
    along([x1, z0], [x1, z1], open);
    along([x1, z1], [x0, z1], open);
    along([x0, z1], [x0, z0], open);
  }
  stones.sort((a, b) => a.reach - b.reach);
  const RING = 2.4;
  let i = 0;
  while (i < stones.length) {
    const ring = Math.floor((stones[i] as { reach: number }).reach / RING);
    g.part(() => {
      for (; i < stones.length && Math.floor((stones[i] as { reach: number }).reach / RING) === ring; i++) {
        const s = stones[i] as { x: number; z: number; rot: number; len: number };
        g.box(s.x, ctx.ground(s.x, s.z) - 0.04, s.z, s.len, 0.17, 0.2, vary(Pal.mudbrick, 0.1, rng.next()), { surf: Surf.Plain, rotY: s.rot, noBottom: true, grime: 0.4 });
      }
    });
  }
  return { core: { x: cx, z: cz, w: 20, d: 14, h: 0.3 } };
}

/** Does a side lane leave the street here? Then the kerb is left open for it. */
function crossing(ctx: WorkCtx, x: number, z: number, nx: number, nz: number): boolean {
  return ctx.onRoad(x + nx * 0.9, z + nz * 0.9);
}
