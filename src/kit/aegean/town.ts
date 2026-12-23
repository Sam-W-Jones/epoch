import type { Color } from 'three';
import type { Rng } from '../../core/rng';
import { Surf, type Geo, type V3 } from '../geo';
import type { Built, WorkCtx } from '../model';
import { Pal, blend, tint, vary } from '../palette';
import { basket, discZ, doorway, windowSlit } from '../parts';
import { column, cypress, horns, pithoi, pithos, pitchedRoof, shedRoof } from './parts';

/**
 * The Aegean public works of the agora and the town: the spring house, the
 * assembly, the law wall and the festival in the square; the potter, the
 * smith, the house of tablets and the cisterns round about.
 *
 * Works of tier-1 discoveries are fieldstone and thatch; those of tier-2 are
 * whitewash, ashlar and tile, with sea-blue and madder paint.
 */

// ------------------------------------------------------------------ helpers

type Profile = readonly (readonly [number, number])[];
const JAR: Profile = [[0.1, 0], [0.2, 0.08], [0.26, 0.3], [0.22, 0.52], [0.13, 0.62], [0.15, 0.7]];
const AMPHORA: Profile = [[0.06, 0], [0.16, 0.16], [0.22, 0.45], [0.16, 0.72], [0.08, 0.82], [0.1, 0.95]];
const BOWL: Profile = [[0.08, 0], [0.2, 0.1], [0.26, 0.24]];

function radiusAt(p: Profile, h: number): number {
  for (let i = 0; i < p.length - 1; i++) {
    const [r0, h0] = p[i] as readonly [number, number];
    const [r1, h1] = p[i + 1] as readonly [number, number];
    if (h >= h0 && h <= h1) return r0 + ((r1 - r0) * (h - h0)) / Math.max(1e-6, h1 - h0);
  }
  return (p[p.length - 1] as readonly [number, number])[0];
}

/** A pot of a chosen colour, with painted bands if asked. */
function pot(g: Geo, x: number, y: number, z: number, scale: number, color: Color, kind: 'jar' | 'amphora' | 'bowl', bands: readonly Color[] = []): void {
  const prof = kind === 'jar' ? JAR : kind === 'amphora' ? AMPHORA : BOWL;
  g.lathe(x, y, z, prof.map(([r, h]) => [r * scale, h * scale] as const), 7, color, { smooth: true });
  const top = (prof[prof.length - 1] as readonly [number, number])[1];
  bands.forEach((c, i) => {
    const h = top * (0.34 + i * 0.2);
    const r = radiusAt(prof, h) * scale + 0.008;
    g.cyl(x, y + h * scale, z, r, r, 0.04 * scale, 7, c, { smooth: true, noCaps: true });
  });
}

/** Buff clay, painted dark: the town's finished ware. */
function painted(rng: Rng): Color {
  return vary(blend(Pal.bayEarth, Pal.limestone, 0.45), 0.06, rng.next());
}

// -------------------------------------------------------------- the agora

/** The spring house: a stone basin fed by a spout from a fieldstone wall, under a little thatch on two posts. */
export function fountain(g: Geo, rng: Rng): Built {
  const stone = vary(Pal.fieldstone, 0.06, rng.next());
  g.part(() => {
    // A floor of flags, worn by the jars set down on it.
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 4; j++) g.box(-0.84 + i * 0.56, 0, -0.84 + j * 0.56, 0.54, 0.05, 0.54, vary(Pal.bayRock, 0.08, rng.next()), { surf: Surf.Stone });
    }
  });
  g.part(() => {
    // The back wall the spring comes through.
    g.box(0, -0.15, -0.95, 2.1, 2.2, 0.42, stone, { surf: Surf.Stone, taper: [1, 0.9], grime: 0.8 });
    g.box(0, 0.05, -0.68, 2.0, 0.12, 0.12, Pal.fieldstoneDark, { surf: Surf.Stone });
  });
  g.part(() => {
    // The basin: four fitted stones round the water.
    const rim = tint(Pal.bayRock, 0.95);
    g.box(0, 0.05, -0.65, 1.6, 0.55, 0.14, rim, { surf: Surf.Stone, grime: 0.5 });
    g.box(0, 0.05, 0.13, 1.6, 0.55, 0.14, rim, { surf: Surf.Stone, grime: 0.5 });
    for (const s of [-1, 1]) g.box(s * 0.73, 0.05, -0.26, 0.14, 0.55, 0.64, rim, { surf: Surf.Stone, grime: 0.5 });
    g.box(0, 0.6, 0.13, 1.7, 0.06, 0.22, tint(Pal.bayRock, 1.03), { surf: Surf.Stone });
    g.box(0, 0.05, -0.26, 1.33, 0.45, 0.65, Pal.waterShallow, { surf: Surf.Glazed });
  });
  g.part(() => {
    // The spout: a carved stone in the wall, a bronze pipe and the falling water.
    g.box(0, 0.88, -0.73, 0.4, 0.34, 0.08, tint(Pal.bayRock, 1.02), { surf: Surf.Stone });
    g.strut([0, 1.04, -0.72], [0, 1.0, -0.46], 0.07, Pal.bronze, { surf: Surf.Glazed });
    g.box(0, 0.49, -0.45, 0.05, 0.52, 0.05, tint(Pal.waterShallow, 1.15), { surf: Surf.Glazed });
  });
  g.part(() => {
    for (const s of [-1, 1]) column(g, s * 0.95, 0.05, 0.55, 2.0, { style: 'post' });
    g.strut([-1.1, 1.99, 0.55], [1.1, 1.99, 0.55], 0.12, Pal.timberDark, { surf: Surf.Wood });
    for (const s of [-1, 1]) g.strut([s * 0.95, 1.99, 0.55], [s * 0.95, 1.99, -0.75], 0.1, Pal.timber, { surf: Surf.Wood });
  });
  g.part(() => pitchedRoof(g, 0, 2.05, -0.3, 2.2, 1.7, 0.85, { ridge: 'x', kind: 'thatch', eaves: 0.25, verge: 0.18, gable: stone, gableSurf: Surf.Stone }));
  g.part(() => {
    // Water jars waiting their turn.
    pot(g, -0.5, 0.05, 0.82, 1.0, vary(Pal.terracotta, 0.1, rng.next()), 'amphora');
    pot(g, 0.25, 0.05, 0.95, 1.05, vary(Pal.terracottaDark, 0.1, rng.next()), 'jar');
    pot(g, 0.85, 0.05, 1.0, 0.9, painted(rng), 'jar', [Pal.pitch]);
  });
  return { core: { x: 0, z: -0.3, w: 2.2, d: 1.8, h: 2.9 } };
}

/** Three curved tiers of stone benches, open to the south, round a speaker's stone and a standard. */
export function assembly(g: Geo, rng: Rng): Built {
  const fx = 0, fz = 0.4;
  g.part(() => g.cyl(fx, 0, fz, 0.85, 0.85, 0.05, 14, blend(Pal.path, Pal.bayRock, 0.5), { surf: Surf.Stone }));
  const tiers: readonly (readonly [number, number])[] = [[1.0, 0.4], [1.38, 0.65], [1.76, 0.9]];
  for (const [r, h] of tiers) {
    g.part(() => {
      const a0 = Math.PI - 0.12, a1 = Math.PI * 2 + 0.12;
      const arc = (a1 - a0) * r;
      const n = Math.max(6, Math.round(arc / 0.55));
      for (let k = 0; k < n; k++) {
        const a = a0 + ((a1 - a0) * (k + 0.5)) / n;
        const x = fx + Math.cos(a) * r, z = fz + Math.sin(a) * r, rot = -a + Math.PI / 2;
        const seg = arc / n + 0.03;
        g.box(x, -0.08, z, seg, h + 0.08, 0.4, vary(Pal.fieldstone, 0.08, rng.next()), { surf: Surf.Stone, rotY: rot, grime: 0.6 });
        g.box(x, h, z, seg, 0.07, 0.46, vary(Pal.bayRock, 0.06, rng.next()), { surf: Surf.Stone, rotY: rot });
      }
    });
  }
  g.part(() => {
    // The speaker's stone, at the focus of the ring.
    g.box(fx, 0.05, fz - 0.05, 0.7, 0.28, 0.5, tint(Pal.bayRock, 0.97), { surf: Surf.Stone, taper: 0.9, grime: 0.4 });
  });
  g.part(() => {
    // The standard: a staff with a bronze double axe, a red ribbon under it.
    const px = fx + 0.75, pz = fz + 0.45, top = 2.3;
    g.cyl(px, 0.05, pz, 0.16, 0.13, 0.18, 8, Pal.fieldstoneDark, { surf: Surf.Stone });
    g.strut([px, 0.1, pz], [px, top + 0.25, pz], 0.06, Pal.timberDark);
    g.at(px, top, pz, 0, () => {
      g.extrude([[0.03, -0.08], [0.3, -0.2], [0.3, 0.2], [0.03, 0.08]], -0.015, 0.015, Pal.bronze, { surf: Surf.Glazed });
      g.extrude([[-0.03, 0.08], [-0.3, 0.2], [-0.3, -0.2], [-0.03, -0.08]], -0.015, 0.015, Pal.bronze, { surf: Surf.Glazed });
    });
    g.quad([px + 0.03, top - 0.3, pz], [px + 0.1, top - 0.95, pz + 0.02], [px + 0.2, top - 0.9, pz + 0.02], [px + 0.03, top - 0.2, pz], Pal.madder, Surf.Cloth, true);
  });
  g.part(() => {
    pot(g, -1.45, 0.0, 1.25, 1.1, vary(Pal.terracotta, 0.1, rng.next()), 'amphora');
    pot(g, -1.05, 0.0, 1.35, 0.8, painted(rng), 'bowl', [Pal.pitch]);
  });
  return { core: { x: 0, z: -0.3, w: 3.9, d: 2.6, h: 1.0 } };
}

/** The laws cut in stone: a wall of fitted pale slabs on a stepped base, its face covered in writing, under a little tiled coping. */
export function lawstone(g: Geo, rng: Rng): Built {
  const wz = -0.2, T = 0.34, L = 1.7, y0 = 0.31, course = 0.8, top = y0 + course * 2;
  const face = wz + T / 2;
  const slabCol = (): Color => vary(blend(Pal.ashlar, Pal.marble, 0.5), 0.04, rng.next());
  g.part(() => {
    g.box(0, -0.15, -0.05, 1.95, 0.3, 1.3, Pal.ashlar, { surf: Surf.Stone, grime: 0.5 });
    g.box(0, 0.15, -0.12, 1.85, 0.16, 0.9, tint(Pal.ashlar, 1.02), { surf: Surf.Stone });
  });
  g.part(() => {
    // Two courses of slabs, the upper set over the joints of the lower.
    g.box(0, y0, wz, L - 0.04, course * 2 - 0.02, T - 0.04, tint(Pal.ashlar, 0.85), { surf: Surf.Stone });
    const rows: readonly (readonly number[])[] = [[0.56, 0.58, 0.56], [0.42, 0.43, 0.43, 0.42]];
    rows.forEach((widths, c) => {
      let x = -L / 2;
      for (const w of widths) {
        g.box(x + w / 2, y0 + c * course, wz, w - 0.012, course - 0.012, T, slabCol(), { surf: Surf.Stone });
        x += w;
      }
    });
  });
  g.part(() => {
    // Ashlar piers at the ends, a little proud of the face.
    for (const s of [-1, 1]) g.box(s * 0.92, y0, wz + 0.02, 0.16, top - y0, T + 0.08, tint(Pal.ashlar, 1.03), { surf: Surf.Stone });
  });
  g.part(() => {
    // The writing: an inset panel and rows of incised signs, with a red heading.
    g.box(0, 0.45, face + 0.005, 1.52, 1.4, 0.01, tint(Pal.ashlar, 0.93), { surf: Surf.Stone });
    const ink = tint(Pal.ashlar, 0.42);
    for (let i = 0; i < 17; i++) {
      const y = 0.52 + i * 0.072;
      let x = -0.7;
      const end = i === 16 ? rng.range(-0.2, 0.3) : 0.7;
      while (x < end - 0.05) {
        const w = Math.min(end - x, rng.range(0.12, 0.42));
        g.box(x + w / 2, y, face + 0.014, w, 0.024, 0.012, ink);
        x += w + rng.range(0.03, 0.06);
      }
    }
    g.box(0, 1.76, face + 0.014, 1.2, 0.05, 0.014, Pal.redOchre);
  });
  g.part(() => {
    g.box(0, top, wz, L + 0.16, 0.08, T + 0.14, Pal.ashlar, { surf: Surf.Stone });
    pitchedRoof(g, 0, top + 0.08, wz, L + 0.1, T + 0.1, 0.13, { ridge: 'x', kind: 'tile', eaves: 0.1, verge: 0.06 });
  });
  return { core: { x: 0, z: -0.1, w: 1.9, d: 1.2, h: 2.2 } };
}

/** A garland of leaves strung from a to b, sagging, with ribbons and flowers hung along it. */
function garland(g: Geo, a: V3, b: V3, count: number, sag: number, rng: Rng, start: number): void {
  const at = (t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t];
  const len = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1;
  const ux = (b[0] - a[0]) / len, uz = (b[2] - a[2]) / len;
  const ribbons: readonly Color[] = [Pal.madder, Pal.saffron, Pal.seaBlue, Pal.whitewash];
  for (let i = 0; i < count; i++) {
    g.strut(at(i / count), at((i + 1) / count), 0.11, blend(Pal.oliveLeaf, Pal.vine, rng.next() * 0.7), { surf: Surf.Plain });
  }
  for (let i = 1; i < count; i++) {
    const p = at(i / count);
    if (i % 2 === 0) {
      g.box(p[0], p[1] - 0.1, p[2], 0.13, 0.13, 0.13, rng.pick([Pal.saffron, Pal.whitewash, Pal.madder]));
    } else {
      const c = ribbons[(i + start) % ribbons.length] as Color, w = 0.045, drop = rng.range(0.35, 0.5);
      g.quad([p[0] - ux * w, p[1] - drop, p[2] - uz * w], [p[0] + ux * w, p[1] - drop, p[2] + uz * w], [p[0] + ux * w, p[1], p[2] + uz * w], [p[0] - ux * w, p[1], p[2] - uz * w], c, Surf.Cloth, true);
    }
  }
}

/** Garlands on tall poles round the square, and a round dancing floor painted on the ground. */
export function festival(g: Geo, rng: Rng, ctx: WorkCtx): Built {
  const hw = (ctx.plaza?.w ?? 10) / 2 - 0.35, hd = (ctx.plaza?.d ?? 10) / 2 - 0.35;
  const H = 4.4, top = H - 0.25;
  // Corners and mid-sides, walking round the square; the mid-sides dodge the works that stand in it.
  const ring: readonly (readonly [number, number])[] = [
    [-hw, -hd], [0, -hd], [hw + 0.05, -hd - 0.05], [hw, 0], [hw, hd], [0.5, hd], [-hw, hd], [-hw, -0.3],
  ];
  const pole = (x: number, z: number, i: number): void => {
    g.cyl(x, -0.05, z, 0.22, 0.18, 0.3, 7, tint(Pal.bayRock, 0.95), { surf: Surf.Stone });
    g.strut([x, 0.2, z], [x, H, z], 0.12, Pal.whitewash, { surf: Surf.Wood });
    for (let b = 0; b < 4; b++) g.cyl(x, 1.0 + b * 0.75, z, 0.085, 0.085, 0.16, 6, b % 2 ? Pal.seaBlue : Pal.madder, { surf: Surf.Cloth });
    // A crown of leaves, and two long ribbons from it.
    g.lathe(x, H - 0.1, z, [[0.1, 0], [0.3, 0.12], [0.24, 0.3], [0.06, 0.42]], 7, blend(Pal.oliveLeaf, Pal.vine, 0.4));
    const c = i % 2 ? Pal.saffron : Pal.madder;
    g.quad([x + 0.02, H - 1.3, z + 0.12], [x + 0.08, H - 1.25, z + 0.18], [x + 0.06, H - 0.05, z + 0.08], [x, H - 0.05, z + 0.03], c, Surf.Cloth, true);
  };
  const fx = -1.6, fz = -2.3;
  g.part(() => g.cyl(fx, 0, fz, 1.75, 1.75, 0.05, 20, tint(Pal.whitewash, 0.96), { surf: Surf.Plaster }));
  g.part(() => {
    // Painted rings: a red band, a running blue wave, a blue ring and a rosette at the centre.
    g.cyl(fx, 0.05, fz, 1.62, 1.62, 0.012, 20, Pal.madder);
    g.cyl(fx, 0.062, fz, 1.48, 1.48, 0.012, 20, tint(Pal.whitewash, 0.97));
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      g.box(fx + Math.cos(a) * 1.18, 0.074, fz + Math.sin(a) * 1.18, 0.34, 0.012, 0.1, Pal.seaBlue, { rotY: -a + Math.PI / 2 + 0.5 });
    }
    g.cyl(fx, 0.074, fz, 0.9, 0.9, 0.012, 20, Pal.seaBlue);
    g.cyl(fx, 0.086, fz, 0.76, 0.76, 0.012, 20, tint(Pal.whitewash, 0.97));
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      g.box(fx + Math.cos(a) * 0.42, 0.098, fz + Math.sin(a) * 0.42, 0.42, 0.012, 0.16, Pal.terracotta, { rotY: -a });
    }
    g.cyl(fx, 0.098, fz, 0.18, 0.18, 0.014, 10, Pal.saffron);
  });
  g.part(() => ring.forEach(([x, z], i) => { if (i % 2 === 0) pole(x, z, i); }));
  g.part(() => ring.forEach(([x, z], i) => { if (i % 2 === 1) pole(x, z, i); }));
  const span = (i: number, j: number, sag: number): void => {
    const p = ring[i] as readonly [number, number], q = ring[j] as readonly [number, number];
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    garland(g, [p[0], top, p[1]], [q[0], top, q[1]], Math.max(4, Math.round(len / 0.55)), sag, rng, i);
  };
  g.part(() => { span(0, 1, 0.4); span(1, 2, 0.4); span(2, 3, 0.4); span(3, 4, 0.4); });
  g.part(() => { span(4, 5, 0.4); span(5, 6, 0.4); span(6, 7, 0.4); span(7, 0, 0.4); });
  g.part(() => { span(1, 5, 0.6); span(3, 7, 0.6); });
  g.part(() => {
    // The musicians' place at the edge of the floor: a stool, a lyre on it, a drum and wine.
    const sx = 0.6, sz = -1.6;
    g.box(sx, 0, sz, 0.4, 0.42, 0.36, Pal.timberLight, { surf: Surf.Wood });
    g.at(sx, 0.42, sz, 0.4, () => {
      g.box(0, 0, 0, 0.3, 0.06, 0.12, Pal.timber, { surf: Surf.Wood });
      for (const s of [-1, 1]) g.strut([s * 0.13, 0.04, 0], [s * 0.18, 0.5, 0], 0.035, Pal.timberDark);
      g.strut([-0.2, 0.48, 0], [0.2, 0.48, 0], 0.03, Pal.timberDark);
    });
    // A frame drum stood on its rim against the stool.
    discZ(g, 0.75, 0.3, -2.0, 0.28, Pal.wool, 0.1, Surf.Cloth);
    discZ(g, 0.75, 0.3, -2.06, 0.3, Pal.timber, 0.04, Surf.Wood);
    pot(g, 0.5, 0, -3.1, 1.2, vary(Pal.terracotta, 0.08, rng.next()), 'amphora', [Pal.pitch]);
    pot(g, 0.9, 0, -3.3, 0.8, painted(rng), 'bowl', [Pal.madder]);
  });
  return { core: { x: 0, z: 0, w: hw * 2, d: hd * 2, h: H } };
}

// ---------------------------------------------------------------- the town

/** The potter's yard: a domed kiln alight, a wheel under a tiled shade, pots drying and painted jars in rows. */
export function potter(g: Geo, rng: Rng, _ctx: WorkCtx): Built {
  const kx = -3.0, kz = -0.4;
  const kiln = vary(blend(Pal.fieldstone, Pal.terracottaDark, 0.35), 0.05, rng.next());
  const unfired = (): Color => vary(blend(Pal.bayEarth, Pal.limestone, 0.45), 0.05, rng.next());
  g.part(() => {
    g.cyl(kx, -0.25, kz, 1.15, 1.1, 0.4, 12, Pal.fieldstoneDark, { surf: Surf.Stone, grime: 0.6 });
    g.lathe(kx, 0.15, kz, [[1.02, 0], [1.05, 0.45], [0.9, 1.0], [0.6, 1.45], [0.3, 1.7], [0.24, 1.85]], 12, kiln, { smooth: true, surf: Surf.Stone, grime: 0.6 });
    g.cyl(kx, 1.98, kz, 0.26, 0.22, 0.1, 8, tint(kiln, 0.55), { surf: Surf.Stone });
  });
  g.part(() => {
    // The stoke-hole, framed in stone, and the embers raked out before it.
    g.box(kx, 0.15, kz + 0.97, 0.5, 0.45, 0.14, Pal.fire, { surf: Surf.Fire });
    for (const s of [-1, 1]) g.box(kx + s * 0.34, 0.1, kz + 1.0, 0.18, 0.58, 0.24, tint(Pal.bayRock, 0.9), { surf: Surf.Stone });
    g.box(kx, 0.66, kz + 1.0, 0.88, 0.15, 0.28, tint(Pal.bayRock, 0.85), { surf: Surf.Stone });
    g.box(kx, 0, kz + 1.3, 0.7, 0.05, 0.36, tint(Pal.fieldstoneDark, 0.6));
    g.box(kx + 0.05, 0.04, kz + 1.25, 0.32, 0.04, 0.18, tint(Pal.fire, 0.8), { surf: Surf.Fire });
  });
  g.part(() => {
    // Brushwood and split pine for the firing.
    for (let i = 0; i < 7; i++) g.strut([-4.1 + (i % 4) * 0.15, 0.08 + Math.floor(i / 4) * 0.14, 0.95], [-4.0 + (i % 4) * 0.15, 0.08 + Math.floor(i / 4) * 0.14, 1.65], 0.13, vary(Pal.timber, 0.15, rng.next()));
  });
  g.part(() => {
    for (const [px, pz, h] of [[-1.75, -1.35, 2.45], [0.55, -1.35, 2.45], [-1.75, 0.45, 2.22], [0.55, 0.45, 2.22]] as const) column(g, px, 0, pz, h, { style: 'post', color: Pal.madder });
    g.strut([-1.9, 2.4, -1.35], [0.7, 2.4, -1.35], 0.09, Pal.timberDark, { surf: Surf.Wood });
    g.strut([-1.9, 2.17, 0.45], [0.7, 2.17, 0.45], 0.09, Pal.timberDark, { surf: Surf.Wood });
  });
  g.part(() => shedRoof(g, -0.6, -0.45, 2.7, 2.2, 2.55, 2.3, '+z', 'tile'));
  g.part(() => {
    // The wheel: a stone flywheel, a turning head and a jug half thrown; the potter's stool behind.
    const wx = -0.6, wz = -0.45;
    g.cyl(wx, 0, wz, 0.42, 0.42, 0.12, 12, tint(Pal.bayRock, 0.8), { surf: Surf.Stone });
    g.cyl(wx, 0.12, wz, 0.06, 0.06, 0.48, 6, Pal.timberDark, { surf: Surf.Wood });
    g.cyl(wx, 0.6, wz, 0.3, 0.3, 0.05, 12, Pal.timberLight, { surf: Surf.Wood });
    pot(g, wx, 0.65, wz, 0.75, tint(unfired(), 0.85), 'jar');
    g.box(wx, 0, wz - 0.65, 0.36, 0.34, 0.32, Pal.timber, { surf: Surf.Wood });
    g.box(wx + 0.75, 0, wz - 0.4, 0.55, 0.3, 0.4, tint(blend(Pal.bayEarth, Pal.terracottaDark, 0.3), 0.85), { taper: 0.75 });
    pot(g, wx + 0.7, 0, wz + 0.4, 0.9, Pal.terracottaDark, 'bowl');
  });
  g.part(() => {
    // The heap of clay, dug and waiting to be trodden, with the spade left in it.
    const clay = blend(Pal.bayEarth, Pal.terracottaDark, 0.3);
    g.lathe(-1.2, -0.05, 1.15, [[0.52, 0], [0.42, 0.22], [0.24, 0.42], [0.05, 0.5]], 9, clay, { smooth: true });
    g.lathe(-1.0, -0.05, 1.3, [[0.3, 0], [0.22, 0.15], [0.05, 0.24]], 8, tint(clay, 0.85), { smooth: true });
    g.strut([-1.3, 0.25, 1.05], [-1.45, 1.2, 0.95], 0.05, Pal.timberLight);
    g.box(-1.3, 0.1, 1.05, 0.2, 0.25, 0.04, Pal.timberLight, { surf: Surf.Wood });
  });
  for (const z of [1.0, 1.55]) {
    g.part(() => {
      // A board on stones with the day's pots drying on it.
      const y = 0.3;
      g.box(1.4, y, z, 2.4, 0.06, 0.4, Pal.timberLight, { surf: Surf.Wood });
      for (const sx of [0.35, 1.4, 2.45]) g.box(sx, 0, z, 0.3, y, 0.3, vary(Pal.fieldstone, 0.1, rng.next()), { surf: Surf.Stone });
      for (let i = 0; i < 6; i++) pot(g, 0.42 + i * 0.39, y + 0.06, z + rng.range(-0.04, 0.04), rng.range(0.55, 0.75), unfired(), i % 3 === 0 ? 'bowl' : i % 3 === 1 ? 'jar' : 'amphora');
    });
  }
  g.part(() => {
    // Finished ware, painted in bands, in rows for the buyers; two great jars at the back.
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 3; c++) {
        const amph = (r + c) % 2 === 0;
        pot(g, 3.0 + c * 0.5, 0, -1.35 + r * 0.55, amph ? 0.9 : 1.0, painted(rng), amph ? 'amphora' : 'jar', r % 2 ? [Pal.pitch, Pal.redOchre] : [Pal.redOchre, Pal.pitch]);
      }
    }
    pithoi(g, [1.4, -1.45], [2.25, -1.45], 0, 2, rng, 0.72);
  });
  return { core: { x: -0.4, z: -0.3, w: 8.0, d: 3.0, h: 2.5 }, smoke: [[kx, 2.2, kz]], lamp: [kx, 0.45, kz + 1.25] };
}

/** The smithy: an open-fronted stone shed under tile, the furnace alight, bellows, anvil, trough and ox-hide ingots. */
export function smithy(g: Geo, rng: Rng, _ctx: WorkCtx): Built {
  const wall = tint(vary(Pal.whitewash, 0.03, rng.next()), 0.93);
  const fx = -0.7, fz = -0.95;
  g.part(() => {
    g.box(0, -0.3, -1.6, 3.5, 0.8, 0.44, Pal.ashlar, { surf: Surf.Stone, grime: 0.6 });
    for (const s of [-1, 1]) g.box(s * 1.55, -0.3, -0.35, 0.44, 0.8, 2.54, Pal.ashlar, { surf: Surf.Stone, grime: 0.6 });
    g.box(0, 0, -0.3, 2.66, 0.04, 2.6, blend(Pal.soil, Pal.bitumen, 0.25));
  });
  g.part(() => {
    // Sooty whitewash on three sides; the south stands open.
    g.box(0, 0.5, -1.6, 3.4, 1.9, 0.4, wall, { surf: Surf.Plaster, grime: 0.9 });
    for (const s of [-1, 1]) g.box(s * 1.55, 0.5, -0.35, 0.4, 1.9, 2.5, wall, { surf: Surf.Plaster, grime: 0.9 });
  });
  g.part(() => {
    for (const s of [-1, 1]) column(g, s * 1.55, 0, 1.3, 2.4, { style: 'post', color: Pal.madder });
    g.strut([-1.8, 2.36, 1.3], [1.8, 2.36, 1.3], 0.12, Pal.timberDark, { surf: Surf.Wood });
    for (const s of [-1, 1]) g.strut([s * 1.55, 2.36, 0.85], [s * 1.55, 2.36, 1.3], 0.1, Pal.timberDark, { surf: Surf.Wood });
  });
  g.part(() => pitchedRoof(g, 0, 2.4, -0.18, 3.5, 2.9, 0.7, { ridge: 'x', kind: 'tile', gable: wall }));
  g.part(() => {
    // The furnace: a stone-and-clay dome against the back wall, and its flue up through the tiles.
    g.lathe(fx, 0, fz, [[0.56, 0], [0.58, 0.5], [0.45, 1.0], [0.3, 1.25]], 10, vary(blend(Pal.fieldstone, Pal.terracottaDark, 0.4), 0.05, rng.next()), { smooth: true, surf: Surf.Stone, grime: 0.7 });
    g.cyl(fx, 1.25, fz, 0.24, 0.2, 2.2, 8, tint(Pal.terracottaDark, 0.8), { smooth: true, grime: 0.4 });
    g.cyl(fx, 3.42, fz, 0.23, 0.23, 0.06, 8, tint(Pal.bitumen, 1.4));
  });
  g.part(() => {
    // Its mouth, alight.
    g.box(fx, 0.15, fz + 0.53, 0.34, 0.3, 0.1, Pal.fire, { surf: Surf.Fire });
    g.box(fx, 0.45, fz + 0.55, 0.56, 0.1, 0.14, tint(Pal.bayRock, 0.8), { surf: Surf.Stone });
    g.box(fx, 0.04, fz + 0.72, 0.5, 0.03, 0.26, tint(Pal.fire, 0.7), { surf: Surf.Fire });
  });
  g.part(() => {
    // A pair of skin bellows, their clay nozzles in the fire.
    for (const s of [-1, 1]) {
      const bx = fx + s * 0.27;
      g.box(bx, 0.04, 0.15, 0.32, 0.26, 0.48, vary(Pal.timberLight, 0.12, rng.next()), { surf: Surf.Cloth, taper: 0.72 });
      g.strut([bx, 0.3, 0.15], [bx, 0.75, 0.25], 0.04, Pal.timberDark);
      g.strut([bx, 0.14, -0.1], [fx + s * 0.08, 0.2, fz + 0.6], 0.06, Pal.terracottaDark);
    }
  });
  g.part(() => {
    // The anvil stone, a stone hammer and tongs; tools hung on the east wall, a double axe among them.
    const ax = 0.45, az = 0.35;
    g.box(ax, 0, az, 0.5, 0.42, 0.44, tint(Pal.fieldstoneDark, 0.8), { surf: Surf.Stone, taper: 0.85, grime: 0.5 });
    g.box(ax - 0.05, 0.42, az, 0.24, 0.03, 0.1, Pal.bronze, { surf: Surf.Glazed });
    g.box(ax + 0.12, 0.42, az + 0.12, 0.14, 0.1, 0.11, Pal.fieldstoneDark, { surf: Surf.Stone });
    g.strut([ax - 0.25, 0.43, az - 0.1], [ax + 0.25, 0.46, az - 0.18], 0.03, Pal.bitumen);
    const wx = 1.33;
    for (const z of [-0.9, -0.3, 0.3]) g.strut([wx, 1.6, z], [wx - 0.14, 1.6, z], 0.04, Pal.timberDark);
    g.strut([wx - 0.08, 1.58, -0.9], [wx - 0.08, 1.05, -0.9], 0.04, Pal.timber);
    g.box(wx - 0.08, 1.0, -0.9, 0.06, 0.1, 0.18, Pal.fieldstoneDark);
    g.strut([wx - 0.08, 1.58, -0.33], [wx - 0.08, 1.05, -0.24], 0.025, Pal.bitumen);
    g.strut([wx - 0.08, 1.58, -0.27], [wx - 0.08, 1.05, -0.36], 0.025, Pal.bitumen);
    g.at(wx - 0.08, 1.35, 0.3, Math.PI / 2, () => {
      g.strut([0, -0.3, 0], [0, 0.22, 0], 0.035, Pal.timber);
      g.extrude([[0.02, -0.06], [0.2, -0.15], [0.2, 0.15], [0.02, 0.06]], -0.012, 0.012, Pal.bronze, { surf: Surf.Glazed });
      g.extrude([[-0.02, 0.06], [-0.2, 0.15], [-0.2, -0.15], [-0.02, -0.06]], -0.012, 0.012, Pal.bronze, { surf: Surf.Glazed });
    });
  });
  g.part(() => {
    // The quenching trough.
    const tx = 1.0, tz = -0.55;
    g.box(tx, 0, tz, 0.5, 0.42, 1.0, tint(Pal.ashlar, 0.85), { surf: Surf.Stone, grime: 0.6 });
    g.box(tx, 0.42, tz, 0.38, 0.015, 0.88, tint(Pal.waterShallow, 0.7), { surf: Surf.Glazed });
  });
  g.part(() => {
    // Ox-hide ingots of copper, stacked crosswise, and a basket of charcoal.
    const copper = blend(Pal.bronze, Pal.terracotta, 0.45);
    for (let i = 0; i < 5; i++) {
      g.at(0.35, 0.02 + i * 0.05, -1.15, (i % 2) * 0.35 - 0.1, () => {
        const c = vary(copper, 0.08, rng.next());
        g.box(0, 0, 0, 0.44, 0.045, 0.26, c, { surf: Surf.Glazed });
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.box(sx * 0.24, 0, sz * 0.15, 0.1, 0.045, 0.09, c, { surf: Surf.Glazed });
      });
    }
    g.lathe(-1.0, 0.04, 0.8, [[0.32, 0], [0.22, 0.14], [0.05, 0.24]], 8, Pal.pitch);
    basket(g, -1.0, 0, 1.65, 1.0, tint(Pal.pitch, 0.8));
  });
  return { core: { x: 0, z: -0.35, w: 3.5, d: 2.6, h: 3.1 }, smoke: [[fx, 3.6, fz]], lamp: [fx, 0.5, fz + 0.75] };
}

/** The house of tablets: whitewash under tile, a porch of two red columns, shelves and baskets of tablets, a sea-blue door. */
export function archive(g: Geo, rng: Rng, _ctx: WorkCtx): Built {
  const white = vary(Pal.whitewash, 0.03, rng.next());
  const clay = (): Color => vary(blend(Pal.bayEarth, Pal.limestone, 0.4), 0.06, rng.next());
  const W = 6.4, D = 2.4, H = 3.0, cz = -0.7, front = cz + D / 2;
  g.part(() => {
    g.box(0, -0.3, cz, W + 0.2, 0.85, D + 0.2, Pal.ashlar, { surf: Surf.Stone, grime: 0.6 });
    // The porch floor and a step down to the street.
    g.box(0, -0.1, front + 0.7, 3.8, 0.25, 1.4, tint(Pal.ashlar, 1.02), { surf: Surf.Stone });
    g.box(0, -0.05, front + 1.55, 2.0, 0.13, 0.32, Pal.ashlar, { surf: Surf.Stone });
  });
  g.part(() => g.box(0, 0.55, cz, W, H - 0.55, D, white, { surf: Surf.Plaster, grime: 0.35 }));
  g.part(() => {
    pitchedRoof(g, 0, H, cz, W, D, 0.6, { ridge: 'x', kind: 'tile', gable: white });
    horns(g, 0, H + 0.68, cz, 0.6);
  });
  g.part(() => {
    // A painted frieze, red between blue, and windows with sea-blue shutters.
    g.box(0, 2.4, front + 0.02, W, 0.22, 0.04, Pal.madder);
    for (const y of [2.36, 2.6]) g.box(0, y, front + 0.025, W, 0.05, 0.05, Pal.seaBlue);
    g.box(W / 2 + 0.02, 2.4, cz, 0.04, 0.22, D, Pal.madder);
    for (const wx of [-2.4, 2.4]) {
      windowSlit(g, wx, 1.3, front, '+z', 0.55, 0.7);
      for (const s of [-1, 1]) g.box(wx + s * 0.44, 1.25, front + 0.04, 0.28, 0.8, 0.05, Pal.seaBlue, { surf: Surf.Wood });
    }
    windowSlit(g, W / 2, 1.4, cz, '+x', 0.55, 0.7);
    for (const s of [-1, 1]) g.box(W / 2 + 0.04, 1.35, cz + s * 0.44, 0.05, 0.8, 0.28, Pal.seaBlue, { surf: Surf.Wood });
  });
  g.part(() => {
    // The door, its surround painted sea blue.
    g.box(0, 0.15, front + 0.015, 1.5, 2.2, 0.03, Pal.seaBlue);
    doorway(g, 0, 0.15, front + 0.03, '+z', 1.0, 2.0, { frame: Pal.seaBlueDark, leaf: Pal.seaBlueDark });
  });
  g.part(() => {
    for (const s of [-1, 1]) column(g, s * 1.3, 0.15, front + 1.1, 2.4, { style: 'minoan', radius: 0.18 });
    g.box(0, 2.55, front + 1.1, 3.8, 0.14, 0.3, Pal.timberDark, { surf: Surf.Wood });
    for (const s of [-1, 1]) g.strut([s * 1.85, 2.62, front], [s * 1.85, 2.62, front + 1.2], 0.12, Pal.timberDark, { surf: Surf.Wood });
  });
  g.part(() => shedRoof(g, 0, front + 0.7, 4.0, 1.5, 2.96, 2.74, '+z', 'tile'));
  g.part(() => {
    // Shelves of tablets against the wall, west of the door.
    const x0 = -1.72, x1 = -0.93, sz = front + 0.17;
    for (const x of [x0, x1]) g.box(x, 0.15, sz, 0.05, 1.5, 0.3, Pal.timber, { surf: Surf.Wood });
    for (const y of [0.5, 0.88, 1.26, 1.62]) {
      g.box((x0 + x1) / 2, y, sz, x1 - x0 + 0.05, 0.04, 0.3, Pal.timberLight, { surf: Surf.Wood });
      if (y > 1.6) continue;
      for (let i = 0; i < 5; i++) g.box(x0 + 0.12 + i * 0.14, y + 0.04, sz + rng.range(-0.04, 0.04), 0.1, 0.025, 0.16, clay(), { rotY: rng.range(-0.2, 0.2) });
    }
  });
  g.part(() => {
    // Baskets of tablets, and the scribe's bench with the day's work on it.
    basket(g, 1.05, 0.15, front + 0.25, 0.9, clay());
    basket(g, 1.55, 0.15, front + 0.22, 0.8, clay());
    const bx = 1.0, bz = front + 0.65;
    g.box(bx, 0.15, bz, 0.9, 0.4, 0.38, Pal.timber, { surf: Surf.Wood });
    for (let i = 0; i < 4; i++) g.box(bx - 0.3 + i * 0.2, 0.55, bz + rng.range(-0.06, 0.06), 0.11, 0.025, 0.17, clay(), { rotY: rng.range(-0.3, 0.3) });
    g.box(bx + 0.65, 0.15, bz + 0.05, 0.3, 0.3, 0.3, Pal.timberLight, { surf: Surf.Wood });
  });
  g.part(() => {
    pithos(g, 2.5, 0, front + 0.8, 0.75, rng);
    pithos(g, 3.15, 0, front + 0.5, 0.72, rng);
    cypress(g, -2.95, 0, front + 0.9, rng.range(4.0, 4.6), rng);
  });
  return { core: { x: 0, z: -0.4, w: W + 0.2, d: D + 1.2, h: 3.5 } };
}

/** Two rock-cut tanks edged with fitted stone and full of water, a channel from the north, steps down, a jar and a bucket on a rope. */
export function cisterns(g: Geo, rng: Rng, _ctx: WorkCtx): Built {
  const TW = 1.6, TD = 1.8, rim = 0.22, cz = 0.1, topY = 0.31, water = 0.06;
  const tanks = [-0.95, 0.95];
  g.part(() => g.box(0, 0, cz, 3.9, 0.04, 2.6, tint(Pal.bayRock, 0.92), { surf: Surf.Stone }));
  const run = (ax: number, az: number, bx: number, bz: number): void => {
    // Fitted blocks along one side of a tank.
    const len = Math.hypot(bx - ax, bz - az), alongX = Math.abs(bx - ax) > Math.abs(bz - az);
    const n = Math.max(1, Math.round(len / 0.5));
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      g.box(ax + (bx - ax) * t, -0.3, az + (bz - az) * t, alongX ? len / n - 0.015 : rim, topY + 0.3 + rng.range(-0.015, 0.015), alongX ? rim : len / n - 0.015, vary(Pal.fieldstone, 0.08, rng.next()), { surf: Surf.Stone, grime: 0.5 });
    }
  };
  for (const tx of tanks) {
    g.part(() => {
      const x0 = tx - TW / 2 + rim / 2, x1 = tx + TW / 2 - rim / 2, z0 = cz - TD / 2 + rim / 2, z1 = cz + TD / 2 - rim / 2;
      run(tx - TW / 2, z0, tx + TW / 2, z0);
      run(tx - TW / 2, z1, tx + TW / 2, z1);
      run(x0, z0 + rim / 2, x0, z1 - rim / 2);
      run(x1, z0 + rim / 2, x1, z1 - rim / 2);
    });
  }
  g.part(() => {
    for (const tx of tanks) g.box(tx, -0.3, cz, TW - 2 * rim + 0.02, water + 0.3, TD - 2 * rim + 0.02, blend(Pal.waterShallow, Pal.waterDeep, 0.35), { surf: Surf.Glazed });
  });
  g.part(() => {
    // The channel from the north: a stone conduit on a low wall, spilling into the west tank.
    const x = tanks[0] as number, z0 = -1.48, z1 = cz - TD / 2 + 0.12, mid = (z0 + z1) / 2, len = z1 - z0;
    g.box(x, -0.1, mid, 0.5, 0.38, len, tint(Pal.fieldstone, 0.95), { surf: Surf.Stone, grime: 0.6 });
    for (const s of [-1, 1]) g.box(x + s * 0.19, 0.28, mid, 0.12, 0.14, len, vary(Pal.fieldstone, 0.06, rng.next()), { surf: Surf.Stone });
    g.box(x, 0.28, mid, 0.26, 0.08, len, Pal.waterShallow, { surf: Surf.Glazed });
    g.box(x, water, cz - TD / 2 + rim + 0.03, 0.18, 0.31 - water, 0.04, tint(Pal.waterShallow, 1.15), { surf: Surf.Glazed });
  });
  g.part(() => {
    // Steps down into the east tank, to the water.
    const tx = tanks[1] as number, inner = tx + TW / 2 - rim;
    for (let i = 0; i < 3; i++) g.box(inner - 0.1 - i * 0.2, -0.3, cz + 0.45, 0.2, topY - 0.08 * (i + 1) + 0.3, 0.5, vary(Pal.bayRock, 0.06, rng.next()), { surf: Surf.Stone });
  });
  g.part(() => {
    // A frame over the west tank, and a bucket let down on a rope.
    const x = tanks[0] as number, z = cz + 0.2;
    for (const px of [x - 0.9, x + 0.9]) g.strut([px, 0.04, z], [px, 1.95, z], 0.1, Pal.timberDark);
    g.strut([x - 1.0, 1.9, z], [x + 1.0, 1.9, z], 0.09, Pal.timber);
    discZ(g, x, 1.78, z, 0.1, Pal.timberDark, 0.06, Surf.Wood);
    g.strut([x, 1.78, z], [x, 0.76, z], 0.025, Pal.wool);
    g.cyl(x, 0.5, z, 0.12, 0.15, 0.26, 7, Pal.timber, { surf: Surf.Wood });
    g.strut([x - 0.14, 0.76, z], [x + 0.14, 0.76, z], 0.02, Pal.timberDark);
  });
  g.part(() => {
    pot(g, -1.55, 0.04, 1.25, 1.0, vary(Pal.terracotta, 0.1, rng.next()), 'amphora');
    pot(g, 0.1, 0.04, 1.25, 1.0, vary(Pal.terracottaDark, 0.1, rng.next()), 'jar');
  });
  return { core: { x: 0, z: cz, w: 3.8, d: 2.4, h: 1.0 } };
}
