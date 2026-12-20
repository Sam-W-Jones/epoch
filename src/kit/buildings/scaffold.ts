import type { BufferGeometry } from 'three';
import { Rng } from '../../core/rng';
import { Geo, Surf } from '../geo';
import { Pal, vary } from '../palette';
import { ladder } from '../parts';

/**
 * Timber scaffolding around a box, centred on the origin and standing on
 * y = 0. It is declared lift by lift, so playing its construction animation
 * forward raises it and playing it backward strikes it.
 */
export function buildScaffold(w: number, d: number, h: number, seed: number): BufferGeometry {
  const g = new Geo();
  const rng = new Rng(seed);
  const hw = w / 2 + 0.55, hd = d / 2 + 0.55;
  const liftH = 1.75;
  const lifts = Math.max(1, Math.ceil((h + 0.3) / liftH));

  // Pole positions round the perimeter, grouped by side.
  const sides: { poles: [number, number][]; inward: [number, number] }[] = [
    { poles: line(-hw, hd, hw, hd, 2.4), inward: [0, -1] },
    { poles: line(hw, hd, hw, -hd, 2.4), inward: [-1, 0] },
    { poles: line(hw, -hd, -hw, -hd, 2.4), inward: [0, 1] },
    { poles: line(-hw, -hd, -hw, hd, 2.4), inward: [1, 0] },
  ];

  for (let k = 0; k < lifts; k++) {
    const y0 = k * liftH;
    const y1 = Math.min(h + 0.7, (k + 1) * liftH);
    for (const [si, side] of sides.entries()) {
      g.part(() => {
        const pole = vary(Pal.timberLight, 0.14, rng.next());
        for (const [x, z] of side.poles) {
          g.strut([x + rng.range(-0.03, 0.03), y0 - (k === 0 ? 0.1 : 0), z + rng.range(-0.03, 0.03)], [x, y1 + 0.08, z], 0.11, pole);
        }
        const first = side.poles[0] as [number, number], last = side.poles[side.poles.length - 1] as [number, number];
        const yl = y1 - 0.2;
        // Ledger tying the poles together, and a plank walkway inside it.
        g.strut([first[0], yl, first[1]], [last[0], yl, last[1]], 0.09, Pal.timber);
        const ix = side.inward[0] * 0.3, iz = side.inward[1] * 0.3;
        const alongX = side.inward[0] === 0;
        const len = Math.hypot(last[0] - first[0], last[1] - first[1]) - 0.2;
        g.box((first[0] + last[0]) / 2 + ix, yl + 0.05, (first[1] + last[1]) / 2 + iz, alongX ? len : 0.55, 0.05, alongX ? 0.55 : len, Pal.timberLight, { surf: Surf.Wood });
        // One diagonal brace per bay, alternating direction.
        for (let i = 0; i + 1 < side.poles.length; i++) {
          const a = side.poles[i] as [number, number], b = side.poles[i + 1] as [number, number];
          const flip = (i + k + si) % 2 === 0;
          g.strut([a[0], flip ? y0 + 0.1 : yl, a[1]], [b[0], flip ? yl : y0 + 0.1, b[1]], 0.07, Pal.timber);
        }
      });
    }
    // A ladder up each lift on the front.
    g.part(() => ladder(g, [hw - 1.2 - (k % 2) * 0.9, y0, hd + 0.45], [hw - 1.2 - (k % 2) * 0.9, y1 - 0.1, hd + 0.05], 0.5));
  }
  return g.build();
}

/** Evenly spaced points from (x0, z0) to (x1, z1), at most `gap` apart. */
function line(x0: number, z0: number, x1: number, z1: number, gap: number): [number, number][] {
  const len = Math.hypot(x1 - x0, z1 - z0);
  const n = Math.max(1, Math.ceil(len / gap));
  const out: [number, number][] = [];
  for (let i = 0; i <= n; i++) out.push([x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n]);
  return out;
}
