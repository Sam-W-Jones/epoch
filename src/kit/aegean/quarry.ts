import type { Color } from 'three';
import { Rng } from '../../core/rng';
import { Geo, Surf } from '../geo';
import { freshness, stageOf, type BuildingModel, type Fresh } from '../model';
import { Pal, blend, tint, vary } from '../palette';
import { basket, cart, jar } from '../parts';
import { column, drystone, shedRoof } from './parts';

/**
 * The quarry (the Aegean's `brickyard`), levels 1–4. Its plot is 10 × 7.5 and
 * level, so the hill it cuts into is built: a stepped outcrop of pale rock
 * along the back (−z) and the left (−x).
 *
 *   1  stone pit: a cut in the rock, a sledge, rough blocks          (stage A)
 *   2  + the face cut higher, shear-legs, a thatched lean-to          (stage A, adorned)
 *   3  ashlar quarry: clean stepped benches, a paved yard of blocks   (stage B)
 *   4  + a second face, a treadwheel crane, a cart for long blocks    (stage B, adorned)
 *
 * A level can only add, so the face "goes deeper" by the hill rising higher
 * behind it, with fresh-cut stone showing the whole height.
 */
type Out = Pick<BuildingModel, 'core' | 'smoke' | 'lamp'>;

/** Stone fresh from the cut: paler and cleaner than the weathered rock round it. */
const FRESH = blend(Pal.bayRock, Pal.marble, 0.45);

/**
 * @param away the quarry is not on its own outcrop (R2): it has no hill to cut into, so it is drawn as a stonecutters'
 *   yard, working stone carted in. Everything that is rock, that is cut into rock or that rests on rock is drawn into a
 *   sink and thrown away, so that the random stream, and with it every colour of what stays, is the quarry's own.
 *   A part left with nothing in it is not made (`Geo.part`), so the count of parts is smaller.
 */
export function buildQuarry(level: number, seed: number, prevLevel: number, away = false): BuildingModel {
  const g = new Geo();
  const rng = new Rng(seed);
  const fresh = freshness(level, prevLevel);
  const sink = away ? new Geo() : g;
  const out = stageOf(level) === 0 ? stonePit(g, sink, rng, level, fresh, away) : ashlarQuarry(g, sink, rng, level, fresh, away);
  return { geometry: g.build(), partCount: g.partCount, ...out };
}

/**
 * Weathered rock over x0..x1 × z0..z1, standing on y and `h` high: a block that
 * leans in, with a lump or two on top to break its line.
 */
function crag(g: Geo, x0: number, x1: number, z0: number, z1: number, y: number, h: number, rng: Rng, lumps = 2): void {
  const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  const tx = rng.range(0.74, 0.86), tz = rng.range(0.74, 0.86);
  const col = vary(blend(Pal.bayCliff, Pal.bayRock, rng.range(0.2, 0.7)), 0.06, rng.next());
  g.box(cx, y - 0.2, cz, w, h + 0.2, d, col, { surf: Surf.Stone, taper: [tx, tz], grime: 0.8 });
  const tw = w * tx, td = d * tz;
  for (let i = 0; i < lumps; i++) {
    const lw = tw * rng.range(0.3, 0.5), ld = td * rng.range(0.35, 0.6);
    const ox = (rng.range(-1, 1) * (tw - lw)) / 2, oz = (rng.range(-1, 1) * (td - ld)) / 2;
    g.box(cx + ox, y + h - 0.06, cz + oz, lw, rng.range(0.16, 0.32), ld, vary(Pal.bayRock, 0.08, rng.next()), { surf: Surf.Stone, taper: 0.6, grime: 0.4 });
  }
}

/** A face of cut stone: a straight-sided block, with the grooves of the last courses taken off it on its front. */
function cutBlock(g: Geo, x0: number, x1: number, z0: number, z1: number, y: number, h: number, color: Color, courses = 0): void {
  const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2;
  g.box(cx, y, (z0 + z1) / 2, w, h, d, color, { surf: Surf.Stone, grime: 0.35 });
  const groove = tint(color, 0.78);
  for (let i = 1; i <= courses; i++) g.box(cx, y + (h * i) / (courses + 1), z1, w - 0.06, 0.035, 0.03, groove);
  // Joints where blocks are marked out for cutting.
  if (courses > 0) for (let x = x0 + 1.0; x < x1 - 0.4; x += 1.05) g.box(x, y + 0.04, z1, 0.035, h - 0.08, 0.03, groove);
}

/** A row of wedge holes along a face, where the next block will be split off. */
function wedges(g: Geo, x0: number, x1: number, y: number, z: number): void {
  for (let x = x0; x <= x1 + 1e-6; x += 0.42) g.box(x, y, z, 0.1, 0.12, 0.05, tint(Pal.bayCliff, 0.55));
}

/** A block straight from the face, not yet dressed. */
function roughBlock(g: Geo, x: number, y: number, z: number, w: number, h: number, d: number, rng: Rng, rotY = 0): void {
  g.box(x, y, z, w, h, d, vary(Pal.fieldstone, 0.08, rng.next()), { surf: Surf.Stone, taper: 0.88, grime: 0.5, rotY });
}

/** A block squared on every face. */
function ashlarBlock(g: Geo, x: number, y: number, z: number, w: number, h: number, d: number, rng: Rng, rotY = 0): void {
  g.box(x, y, z, w, h, d, vary(Pal.ashlar, 0.05, rng.next()), { surf: Surf.Stone, grime: 0.25, rotY });
}

/** A heap of chippings. */
function chips(g: Geo, x: number, z: number, r: number, h: number, rng: Rng): void {
  g.cyl(x, -0.02, z, r, r * 0.12, h, 9, vary(FRESH, 0.06, rng.next()), { smooth: true, noCaps: true, grime: 0.3 });
}

/** A mallet and a chisel laid on a surface at height y. */
function tools(g: Geo, x: number, y: number, z: number): void {
  g.strut([x - 0.3, y + 0.04, z], [x + 0.05, y + 0.04, z + 0.05], 0.05, Pal.timberLight);
  g.box(x + 0.1, y, z + 0.06, 0.16, 0.13, 0.13, Pal.timber, { surf: Surf.Wood });
  g.strut([x - 0.1, y + 0.02, z + 0.22], [x + 0.15, y + 0.02, z + 0.26], 0.03, Pal.bronze, { surf: Surf.Glazed });
}

// ---------------------------------------------------------------- stage A

function stonePit(g: Geo, sink: Geo, rng: Rng, level: number, fresh: Fresh, away: boolean): Out {
  // The hill: high on the left, a ridge along the back, and between them the cut.
  g.part(() => crag(sink, -4.6, -2.4, -3.35, -1.25, 0, 3.0, rng), fresh(1));
  g.part(() => {
    crag(sink, -4.6, -2.75, -1.25, 1.6, 0, 2.0, rng);
    crag(sink, -4.6, -3.3, 1.6, 2.8, 0, 0.75, rng, 1);
  }, fresh(1));
  g.part(() => {
    crag(sink, 0.75, 4.6, -3.35, -2.1, 0, 2.3, rng);
    crag(sink, 1.2, 4.2, -2.1, -1.3, 0, 0.85, rng, 1);
  }, fresh(1));
  // The cut: a straight face at the back, straight sides, the hill's skin left on top.
  g.part(() => {
    cutBlock(sink, -2.4, 0.7, -3.35, -2.4, -0.2, 2.7, FRESH);
    crag(sink, -2.35, 0.65, -3.35, -2.7, 2.45, 0.35, rng, 1);
    sink.box(-2.48, -0.1, -2.425, 0.18, 2.75, 1.85, tint(FRESH, 0.97), { surf: Surf.Stone, grime: 0.4 });
    sink.box(0.78, -0.1, -2.725, 0.16, 2.4, 1.25, tint(FRESH, 0.97), { surf: Surf.Stone, grime: 0.4 });
  }, fresh(1));
  // The floor of the cut, a block half split from it, and the wedge holes for the next.
  g.part(() => {
    cutBlock(sink, -2.4, 0.7, -2.4, -1.5, -0.1, 0.55, tint(FRESH, 0.95));
    roughBlock(sink, -1.5, 0.45, -1.95, 1.1, 0.55, 0.62, rng, 0.05);
    wedges(sink, -2.1, 0.4, 1.5, -2.38);
    sink.box(-0.85, 1.64, -2.385, 3.0, 0.035, 0.03, tint(FRESH, 0.78));
  }, fresh(1));
  // Rough blocks lying where they were levered out.
  g.part(() => {
    roughBlock(g, -0.4, 0, -0.3, 1.0, 0.55, 0.6, rng, 0.15);
    roughBlock(g, 1.05, 0, -0.25, 0.8, 0.5, 0.55, rng, -0.3);
    roughBlock(g, -1.6, 0, 0.5, 0.9, 0.5, 0.6, rng, 0.4);
    roughBlock(g, -1.55, 0.5, 0.48, 0.6, 0.35, 0.45, rng, 0.1);
  }, fresh(1));
  // The sledge the blocks are dragged away on, a block lashed to it.
  g.part(() => {
    g.at(0.4, 0, 2.2, 0, () => {
      for (const s of [-1, 1]) {
        g.box(0, 0, s * 0.36, 1.5, 0.14, 0.12, Pal.timberDark, { surf: Surf.Wood });
        g.strut([0.72, 0.07, s * 0.36], [0.95, 0.32, s * 0.36], 0.12, Pal.timberDark);
      }
      for (const x of [-0.55, 0, 0.55]) g.box(x, 0.14, 0, 0.16, 0.07, 0.9, Pal.timber, { surf: Surf.Wood });
      roughBlock(g, -0.05, 0.21, 0, 0.95, 0.5, 0.6, rng);
      g.strut([0.95, 0.3, -0.3], [1.6, 0.02, -0.2], 0.03, tint(Pal.wool, 0.75));
      g.strut([0.95, 0.3, 0.3], [1.6, 0.02, 0.15], 0.03, tint(Pal.wool, 0.75));
    });
  }, fresh(1));
  // Chippings heaped out of the way, a pick and a lever, a basket and a water jar.
  g.part(() => {
    chips(g, 3.0, -0.5, 0.75, 0.45, rng);
    sink.strut([-0.05, 0.45, -1.62], [0.5, 1.25, -1.3], 0.05, Pal.timberLight);
    sink.box(-0.1, 0.45, -1.68, 0.36, 0.06, 0.07, Pal.bronze, { surf: Surf.Glazed });
    g.strut([0.4, 0.0, 0.3], [1.8, 0.02, 0.5], 0.07, Pal.timber);
    basket(g, -0.6, 0, 1.5, 0.9, tint(FRESH, 0.9));
    jar(g, 2.4, 0, 1.4, 1.0, rng);
  }, fresh(1));

  let core: BuildingModel['core'] = { x: -0.85, z: -2.1, w: 3.4, d: 2.4, h: 2.6 };
  if (level < 2) return { core };

  const more = rng.fork(3);
  // The face cut deeper: the hill rises higher behind it, and fresh stone shows the full height.
  g.part(() => {
    crag(sink, -2.5, 0.85, -3.35, -2.85, 2.4, 0.85, more, 1);
    crag(sink, 0.85, 2.6, -3.35, -2.3, 0, 3.0, more, 1);
  }, fresh(2));
  g.part(() => {
    sink.box(-0.85, 2.35, -2.65, 3.0, 1.0, 0.5, FRESH, { surf: Surf.Stone, grime: 0.2 });
    sink.box(-0.85, 0.45, -2.375, 3.04, 2.9, 0.05, tint(FRESH, 1.04), { surf: Surf.Stone, grime: 0.3 });
    sink.box(-2.5, -0.1, -2.4, 0.22, 3.45, 1.9, tint(FRESH, 0.99), { surf: Surf.Stone, grime: 0.4 });
    sink.box(0.79, -0.1, -2.7, 0.22, 3.35, 1.3, tint(FRESH, 0.99), { surf: Surf.Stone, grime: 0.4 });
    wedges(sink, -2.1, 0.4, 2.75, -2.34);
  }, fresh(2));
  // Shear-legs over the cut: three poles lashed at the top, a block slung from them.
  const apex: [number, number, number] = [-0.9, 3.85, -1.3];
  g.part(() => {
    for (const foot of [[-2.1, -1.05], [0.3, -1.05], [-0.9, 0.75]] as const) g.strut([foot[0], -0.05, foot[1]], [apex[0], apex[1] + 0.2, apex[2]], 0.13, vary(Pal.timber, 0.1, more.next()));
    g.box(apex[0], apex[1] - 0.12, apex[2], 0.26, 0.3, 0.26, tint(Pal.wool, 0.7), { surf: Surf.Cloth });
  }, fresh(2));
  g.part(() => {
    const rope = tint(Pal.wool, 0.75);
    g.strut([apex[0], apex[1] - 0.1, apex[2]], [apex[0], 1.78, apex[2]], 0.035, rope);
    for (const s of [-1, 1]) g.strut([apex[0], 1.8, apex[2]], [apex[0] + s * 0.32, 1.63, apex[2]], 0.03, rope);
    roughBlock(g, apex[0], 1.15, apex[2], 0.85, 0.5, 0.55, more);
    // Away from the hill the cut floor is not there: a block lies under the hook, where the one it lifted was set down.
    if (away) roughBlock(g, apex[0], 0, apex[2], 0.95, 0.5, 0.6, more.fork(7), 0.1);
    // The hauling rope down to a stake, and its coil.
    g.strut([apex[0], apex[1] - 0.05, apex[2]], [0.15, 0.3, 1.05], 0.03, rope);
    g.strut([0.15, -0.05, 1.05], [0.17, 0.4, 1.05], 0.08, Pal.timberDark);
    g.cyl(0.45, 0, 1.15, 0.22, 0.2, 0.08, 9, rope, { surf: Surf.Cloth });
  }, fresh(2));
  // A thatched lean-to for the masons, its back to a drystone wall.
  const lx0 = 2.3, lx1 = 4.2, lz0 = 0.85, lz1 = 2.35, rz0 = 0.4, rz1 = 2.7, high = 2.3, low = 1.6;
  const under = (z: number): number => high - ((z - rz0) / (rz1 - rz0)) * (high - low) - 0.2;
  g.part(() => {
    drystone(g, [2.1, 0.55], [4.4, 0.55], 0, 1.0, more);
    for (const z of [lz0, lz1]) {
      for (const x of [lx0, lx1]) column(g, x, 0, z, under(z), { style: 'post' });
      g.strut([lx0 - 0.15, under(z) - 0.05, z], [lx1 + 0.15, under(z) - 0.05, z], 0.1, Pal.timberDark);
    }
  }, fresh(2));
  g.part(() => shedRoof(g, (lx0 + lx1) / 2, (rz0 + rz1) / 2, 2.5, rz1 - rz0, high, low, '+z', 'thatch'), fresh(2));
  // Under it: a block on a bench being dressed, the tools, the water jar, a cloak on a peg.
  g.part(() => {
    g.box(3.3, 0, 1.55, 1.1, 0.45, 0.6, tint(Pal.fieldstone, 0.95), { surf: Surf.Stone, taper: 0.95 });
    ashlarBlock(g, 3.2, 0.45, 1.55, 0.6, 0.35, 0.4, more, 0.1);
    tools(g, 3.65, 0.45, 1.35);
    jar(g, 4.0, 0, 2.0, 1.1, more);
    g.quad([lx0 + 0.13, 0.9, lz0 + 0.1], [lx0 + 0.13, 0.9, lz0 + 0.55], [lx0 + 0.13, 1.55, lz0 + 0.45], [lx0 + 0.13, 1.55, lz0 + 0.15], Pal.madder, Surf.Cloth, true);
    chips(g, 2.65, 2.15, 0.28, 0.12, more);
  }, fresh(2));
  // More blocks got out, waiting by the sledge.
  g.part(() => {
    roughBlock(g, 1.3, 0, 1.0, 0.9, 0.5, 0.55, more, 0.2);
    roughBlock(g, 1.25, 0.5, 1.0, 0.7, 0.4, 0.5, more, -0.1);
  }, fresh(2));

  core = { x: -0.85, z: -2.1, w: 3.6, d: 2.4, h: 3.2 };
  return { core, lamp: [3.25, 1.2, 1.6] };
}

// ---------------------------------------------------------------- stage B

function ashlarQuarry(g: Geo, sink: Geo, rng: Rng, level: number, fresh: Fresh, away: boolean): Out {
  const cut = tint(FRESH, 1.01);
  // The hill: a high mass on the left, a brow along the back, a shoulder on the right.
  g.part(() => crag(sink, -4.6, -2.6, -3.35, -0.4, 0, 3.2, rng), fresh(3));
  g.part(() => crag(sink, -2.7, 3.1, -3.35, -2.2, 0, 3.05, rng), fresh(3));
  g.part(() => crag(sink, 3.0, 4.6, -3.35, -0.8, 0, 2.3, rng), fresh(3));
  // The benches, each cut square and marked out in courses.
  g.part(() => cutBlock(sink, -2.6, 3.0, -2.6, -1.95, -0.2, 2.75, cut, 2), fresh(3));
  g.part(() => cutBlock(sink, -2.6, 3.0, -1.95, -1.3, -0.2, 1.9, tint(cut, 0.98), 1), fresh(3));
  g.part(() => cutBlock(sink, -2.6, 3.0, -1.3, -0.65, -0.2, 1.05, tint(cut, 0.96), 1), fresh(3));
  // Blocks being split from the benches, and the wedges in a row.
  g.part(() => {
    ashlarBlock(sink, -1.6, 2.55, -2.25, 1.0, 0.45, 0.55, rng);
    ashlarBlock(sink, 1.6, 1.7, -1.62, 1.0, 0.45, 0.55, rng, 0.04);
    wedges(sink, -0.6, 1.5, 1.4, -1.28);
    for (let i = 0; i < 5; i++) sink.box(-0.4 + i * 0.32, 0.85, -0.95, 0.07, 0.2, 0.07, Pal.timberDark, { surf: Surf.Wood });
  }, fresh(3));
  // The chippings, heaped on the left.
  g.part(() => {
    crag(sink, -4.5, -3.1, 0.0, 2.3, 0, 0.5, rng, 1);
    chips(g, -3.4, 1.0, 0.55, 0.35, rng);
  }, fresh(3));
  // The yard, paved with flags of the quarry's own stone.
  g.part(() => {
    const x0 = -2.4, x1 = 4.4, z0 = -0.55, z1 = 3.25, nx = 6, nz = 4;
    const fw = (x1 - x0) / nx, fd = (z1 - z0) / nz;
    for (let i = 0; i < nx; i++) {
      for (let j = 0; j < nz; j++) {
        g.box(x0 + (i + 0.5) * fw + (j % 2) * 0.1, 0, z0 + (j + 0.5) * fd, fw - 0.05, 0.06, fd - 0.05, vary(tint(Pal.ashlar, 0.94), 0.05, rng.next()), { surf: Surf.Stone });
      }
    }
  }, fresh(3));
  // Squared blocks set out in rows.
  g.part(() => {
    for (const z of [0.45, 1.25]) for (const x of [2.5, 3.7]) ashlarBlock(g, x, 0.06, z, 1.0, 0.5, 0.55, rng, rng.range(-0.04, 0.04));
    ashlarBlock(g, 3.1, 0.56, 0.85, 1.0, 0.45, 0.55, rng, 0.05);
  }, fresh(3));
  // The masons' bench: a block on a stone trestle, the tools, a square, a water jar.
  g.part(() => {
    g.box(3.3, 0.06, 2.6, 1.4, 0.45, 0.7, tint(Pal.ashlar, 0.9), { surf: Surf.Stone });
    ashlarBlock(g, 3.15, 0.51, 2.6, 0.8, 0.42, 0.5, rng, 0.08);
    g.box(3.15, 0.93, 2.6, 0.7, 0.06, 0.42, vary(Pal.fieldstone, 0.06, rng.next()), { surf: Surf.Stone, taper: 0.8 });
    tools(g, 3.8, 0.51, 2.35);
    g.box(2.8, 0.51, 2.85, 0.4, 0.02, 0.05, Pal.timberDark, { surf: Surf.Wood });
    g.box(2.62, 0.51, 2.72, 0.05, 0.02, 0.3, Pal.timberDark, { surf: Surf.Wood });
    jar(g, 4.3, 0.06, 3.15, 1.0, rng, 'amphora');
    chips(g, 4.2, 1.95, 0.32, 0.14, rng);
  }, fresh(3));
  // Rough blocks waiting to be squared.
  g.part(() => {
    roughBlock(g, -1.9, 0.06, 2.7, 0.9, 0.5, 0.6, rng, 0.2);
    roughBlock(g, -1.85, 0.56, 2.68, 0.65, 0.4, 0.5, rng, -0.1);
  }, fresh(3));

  const core: BuildingModel['core'] = { x: 0.2, z: -1.95, w: 5.8, d: 2.6, h: 2.6 };
  if (level < 4) return { core };

  const more = rng.fork(4);
  // A second face, cut into the spur of rock on the left: a high face and a bench below it.
  g.part(() => {
    cutBlock(sink, -4.6, -3.4, -0.4, 2.6, -0.2, 2.5, cut);
    crag(sink, -4.6, -3.55, -0.4, 2.5, 2.25, 0.45, more, 1);
    // Its working face looks east: courses and joints on that side.
    for (const y of [1.45, 2.0]) sink.box(-3.4, y, 1.1, 0.03, 0.035, 2.95, tint(cut, 0.78));
    wedges2(sink, -3.38, 1.7, -0.1, 2.3);
  }, fresh(4));
  g.part(() => {
    cutBlock(sink, -3.4, -2.5, -0.4, 2.6, -0.2, 1.3, tint(cut, 0.97));
    ashlarBlock(sink, -2.95, 1.1, 1.6, 0.55, 0.45, 1.0, more);
  }, fresh(4));

  // The treadwheel crane: a wheel a man walks in, turning a drum that winds the rope over the jib.
  const wx = 0.3, wy = 1.45, wz0 = 0.55, wz1 = 1.25, R = 1.3;
  const wood = Pal.timber, dark = Pal.timberDark;
  g.part(() => {
    for (const zf of [0.3, 1.5]) {
      for (const s of [-1, 1]) g.strut([wx + s * 0.85, 0.04, zf], [wx, wy + 0.18, zf], 0.12, dark);
      g.strut([wx - 0.55, 0.55, zf], [wx + 0.55, 0.55, zf], 0.08, dark);
    }
    g.strut([wx, wy, 0.15], [wx, wy, 1.65], 0.14, dark);
    g.strut([wx, wy, 0.18], [wx, wy, 0.45], 0.34, wood);
  }, fresh(4));
  g.part(() => {
    const n = 14;
    const pt = (i: number, z: number, r = R): [number, number, number] => {
      const a = (i / n) * Math.PI * 2;
      return [wx + Math.cos(a) * r, wy + Math.sin(a) * r, z];
    };
    for (const z of [wz0, wz1]) {
      for (let i = 0; i < n; i++) g.strut(pt(i, z), pt(i + 1, z), 0.1, wood);
      for (let i = 0; i < n; i += 2) g.strut([wx, wy, z], pt(i, z, R - 0.04), 0.07, dark);
    }
    for (let i = 0; i < n; i++) g.strut(pt(i + 0.5, wz0, R - 0.02), pt(i + 0.5, wz1, R - 0.02), 0.06, Pal.timberLight);
  }, fresh(4));
  const top: [number, number, number] = [wx, 4.6, -1.5];
  g.part(() => {
    for (const fx of [wx - 0.4, wx + 0.4]) g.strut([fx, 0.04, 0.05], [top[0] + (fx - wx) * 0.15, top[1], top[2]], 0.15, vary(wood, 0.08, more.next()));
    g.strut([wx - 0.2, top[1] - 0.05, top[2]], [wx + 0.2, top[1] - 0.05, top[2]], 0.1, dark);
    g.cyl(wx, top[1] - 0.25, top[2], 0.16, 0.16, 0.12, 8, dark, { surf: Surf.Wood });
  }, fresh(4));
  g.part(() => {
    const rope = tint(Pal.wool, 0.75);
    // From the drum up over the jib, down to the block; and a stay to a stake in front.
    g.strut([wx, wy + 0.15, 0.3], [top[0], top[1] - 0.2, top[2] + 0.08], 0.035, rope);
    g.strut([top[0], top[1] - 0.25, top[2]], [top[0], 2.68, top[2]], 0.035, rope);
    for (const s of [-1, 1]) g.strut([top[0], 2.7, top[2]], [top[0] + s * 0.38, 2.53, top[2]], 0.03, rope);
    ashlarBlock(g, top[0], 2.05, top[2], 1.0, 0.48, 0.55, more);
    // Away from the hill there is no bench under the jib: a block lies under the hook, on the ground.
    if (away) ashlarBlock(g, top[0], 0, top[2], 1.0, 0.48, 0.55, more.fork(8));
    g.strut([top[0], top[1] - 0.05, top[2]], [-0.9, 0.35, 1.75], 0.03, rope);
    g.strut([-0.9, 0.02, 1.75], [-0.88, 0.5, 1.75], 0.08, dark);
  }, fresh(4));
  // A cart for the long blocks, one loaded on it.
  g.part(() => {
    cart(g, 1.3, 0.06, 2.6, Math.PI, more, { load: 'none' });
    g.at(1.3, 0.06, 2.6, Math.PI, () => ashlarBlock(g, 0.28, 0.72, 0, 2.25, 0.42, 0.55, more));
  }, fresh(4));

  return { core: { x: -0.6, z: -1.4, w: 7.4, d: 3.8, h: 2.6 } };
}

/** Wedge holes in a row along z, on a face looking east (+x). */
function wedges2(g: Geo, x: number, y: number, z0: number, z1: number): void {
  for (let z = z0; z <= z1 + 1e-6; z += 0.42) g.box(x, y, z, 0.05, 0.12, 0.1, tint(Pal.bayCliff, 0.55));
}
