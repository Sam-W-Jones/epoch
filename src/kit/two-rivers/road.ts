import type { Color } from 'three';
import type { Rng } from '../../core/rng';
import { Surf, type Geo } from '../geo';
import { Pal, blend, tint, vary } from '../palette';
import { awning, banner, basket, cart, discX, discZ, fireBowl, jarCluster, ladder, sacks, slab, tent, wattleFence } from '../parts';
import { type WorkCtx } from '../model';
import { donkey } from '../props';
import type { Built } from '../model';

/** A bale of cloth or hides, corded. */
function bale(g: Geo, x: number, y: number, z: number, rng: Rng): void {
  const cloth = rng.pick([Pal.wool, Pal.madder, Pal.indigo, Pal.saffron, Pal.mudbrickLight]);
  const rot = rng.range(-0.3, 0.3);
  g.box(x, y, z, 0.62, 0.4, 0.44, vary(cloth, 0.08, rng.next()), { surf: Surf.Cloth, taper: 0.92, rotY: rot });
  g.box(x, y + 0.14, z, 0.66, 0.05, 0.47, Pal.timberDark, { rotY: rot });
}

/** A water trough: a hollowed log on two stones. */
function trough(g: Geo, x: number, z: number, rotY: number): void {
  g.at(x, 0, z, rotY, () => {
    g.box(0, 0.12, 0, 1.6, 0.3, 0.44, Pal.timber, { surf: Surf.Wood, taper: 0.94 });
    g.box(0, 0.38, 0, 1.4, 0.04, 0.28, Pal.waterShallow, { surf: Surf.Glazed });
    for (const s of [-1, 1]) g.box(s * 0.55, 0, 0, 0.3, 0.14, 0.5, Pal.limestone, { surf: Surf.Stone });
  });
}

/** Where the caravans halt outside the gate: shade, bales and a string of loaded donkeys. */
export function caravan(g: Geo, rng: Rng): Built {
  g.part(() => awning(g, -1.0, 0, -2.6, 2.4, 3.0, 2.4, Pal.madder, { stripes: Pal.wool, drop: 0.4 }));
  g.part(() => {
    for (let i = 0; i < 7; i++) bale(g, -1.6 + (i % 3) * 0.66, Math.floor(i / 3) * 0.4, -3.3 + (i % 2) * 0.5, rng);
    jarCluster(g, -0.6, 0, -1.7, 4, rng);
    sacks(g, -1.5, 0, -1.5, 4, rng);
  });
  g.part(() => tent(g, -0.9, 0, 2.6, 1.57, rng));
  // The string, nose to tail, heading for the gate.
  for (let i = 0; i < 4; i++) g.part(() => donkey(g, 1.25 + rng.range(-0.12, 0.12), 0, 3.2 - i * 1.7, Math.PI + rng.range(-0.12, 0.12), rng, true));
  g.part(() => {
    trough(g, 1.3, -3.6, 0.1);
    banner(g, -2.0, 0, 0.6, 3.8, Pal.saffron);
    // A fire ring for the night, and the drovers' packs.
    for (let i = 0; i < 6; i++) g.box(-0.5 + Math.cos(i * 1.05) * 0.34, 0, 0.9 + Math.sin(i * 1.05) * 0.34, 0.18, 0.12, 0.16, vary(Pal.limestone, 0.15, rng.next()), { surf: Surf.Stone, rotY: i });
    g.cyl(-0.5, 0, 0.9, 0.24, 0.2, 0.05, 6, Pal.bitumen);
    bale(g, -1.4, 0, 1.3, rng);
  });
  return { core: { x: 0, z: 0, w: 4.2, d: 8.4, h: 2.6 }, lamp: [-0.5, 0.5, 0.9] };
}

/** The donkey yard: a wattle paddock, a shelter, hay and water. */
export function donkeys(g: Geo, rng: Rng): Built {
  const x0 = -2.0, x1 = 2.0, z0 = -2.7, z1 = 2.7;
  g.part(() => {
    wattleFence(g, [x0, z0], [x1, z0], 0, 1.0, rng);
    wattleFence(g, [x0, z0], [x0, z1], 0, 1.0, rng);
    wattleFence(g, [x1, z0], [x1, z1], 0, 1.0, rng);
  });
  g.part(() => {
    // The south side has the gate, standing open.
    wattleFence(g, [x0, z1], [-0.5, z1], 0, 1.0, rng);
    wattleFence(g, [1.0, z1], [x1, z1], 0, 1.0, rng);
    wattleFence(g, [1.0, z1], [1.9, z1 + 1.0], 0, 0.9, rng);
  });
  g.part(() => {
    // A lean-to against the north fence.
    for (const sx of [-1.7, 0.2]) {
      g.strut([sx, 0, -2.5], [sx, 1.5, -2.5], 0.1, Pal.timberDark);
      g.strut([sx, 0, -1.2], [sx, 2.0, -1.2], 0.1, Pal.timberDark);
    }
    slab(g, [-1.95, 2.05, -1.0], [0.45, 2.05, -1.0], [0.45, 1.5, -2.7], [-1.95, 1.5, -2.7], 0.14, vary(Pal.reedDark, 0.06, rng.next()), Surf.Reed);
    g.lathe(-0.9, 0, -1.9, [[0.7, 0], [0.6, 0.3], [0.3, 0.62], [0.05, 0.8]], 8, vary(Pal.thatch, 0.08, rng.next()), { surf: Surf.Reed });
  });
  g.part(() => trough(g, 1.15, -1.9, 1.57));
  g.part(() => donkey(g, -0.9, 0, 0.3, 0.6, rng));
  g.part(() => donkey(g, 0.9, 0, 0.9, -2.2, rng));
  g.part(() => donkey(g, 0.4, 0, -0.9, 2.6, rng));
  g.part(() => {
    // Pack saddles on the fence, waiting for a load.
    for (const sz of [0.4, 1.3]) g.box(x0, 0.95, sz, 0.36, 0.2, 0.5, rng.pick([Pal.madder, Pal.indigo]), { surf: Surf.Cloth, taper: [0.5, 1] });
    basket(g, -1.5, 0, 2.2, 1.1, Pal.thatch);
  });
  return { core: { x: 0, z: 0, w: 4.2, d: 5.6, h: 2.0 } };
}

/** A round shield, leaning. */
function shield(g: Geo, x: number, z: number, color: Color, rotY: number): void {
  g.at(x, 0, z, rotY, () => {
    discZ(g, 0, 0.42, 0, 0.42, color, 0.07, Surf.Wood);
    discZ(g, 0, 0.42, 0.05, 0.11, Pal.bronze, 0.05);
  });
}

/** The drill ground: beaten earth, straw men to spear, and the levy's arms in racks. */
export function muster(g: Geo, rng: Rng): Built {
  g.part(() => {
    g.box(0, 0, 0, 4.2, 0.04, 8.4, blend(Pal.path, Pal.earth, 0.5), { noBottom: true });
    for (const [sx, sz] of [[-2.1, -4.2], [2.1, -4.2], [2.1, 4.2], [-2.1, 4.2]] as const) g.box(sx, 0, sz, 0.3, 0.34, 0.3, Pal.limestone, { surf: Surf.Stone, taper: 0.7 });
  });
  // Straw men along the north end.
  for (const sx of [-1.2, 0, 1.2]) {
    g.part(() => {
      const z = -3.3 + Math.abs(sx) * 0.2;
      g.strut([sx, 0, z], [sx, 1.9, z], 0.09, Pal.timberDark);
      g.strut([sx - 0.5, 1.35, z], [sx + 0.5, 1.35, z], 0.07, Pal.timber);
      g.cyl(sx, 0.7, z, 0.26, 0.22, 0.85, 7, vary(Pal.thatch, 0.1, rng.next()), { surf: Surf.Reed });
      g.cyl(sx, 1.55, z, 0.17, 0.15, 0.3, 7, vary(Pal.thatch, 0.1, rng.next()), { surf: Surf.Reed });
      discZ(g, sx, 1.1, z + 0.26, 0.15, Pal.madder, 0.03, Surf.Cloth);
    });
  }
  g.part(() => {
    // The spear rack.
    const z = 2.6;
    for (const sx of [-1.9, -0.5]) g.strut([sx, 0, z], [sx, 1.3, z], 0.09, Pal.timberDark);
    g.strut([-2.0, 1.25, z], [-0.4, 1.25, z], 0.07, Pal.timber);
    for (let i = 0; i < 6; i++) {
      const x = -1.85 + i * 0.26;
      g.strut([x, 0, z + 0.45], [x, 2.35, z - 0.08], 0.04, Pal.timberLight);
      g.box(x, 2.3, z - 0.08, 0.06, 0.26, 0.05, Pal.bronze, { surf: Surf.Glazed, taper: 0.15 });
    }
  });
  g.part(() => {
    // Shields stacked against a rail.
    const z = 3.6;
    g.strut([0.2, 0.75, z], [1.9, 0.75, z], 0.07, Pal.timber);
    for (const sx of [0.2, 1.9]) g.strut([sx, 0, z], [sx, 0.8, z], 0.08, Pal.timberDark);
    const cols: readonly Color[] = [Pal.madder, Pal.wool, Pal.indigo, Pal.madder];
    for (let i = 0; i < 4; i++) shield(g, 0.45 + i * 0.4, z + 0.2 + i * 0.02, cols[i] as Color, 0.12 - i * 0.05);
  });
  g.part(() => {
    banner(g, 1.75, 0, -4.0, 4.2, Pal.madder);
    // The drum that calls the levy out.
    g.cyl(1.5, 0, 1.3, 0.34, 0.3, 0.55, 9, Pal.timber, { surf: Surf.Wood });
    g.cyl(1.5, 0.55, 1.3, 0.35, 0.35, 0.03, 9, Pal.wool);
    // Slingers' stones in a heap.
    for (let i = 0; i < 9; i++) g.box(-1.5 + rng.range(-0.25, 0.25), rng.range(0, 0.1), 0.6 + rng.range(-0.25, 0.25), 0.14, 0.1, 0.13, vary(Pal.limestone, 0.2, rng.next()), { taper: 0.6, rotY: rng.range(0, 3) });
  });
  return { core: { x: 0, z: 0, w: 4.2, d: 8.4, h: 2.4 } };
}

/** The cart shed: a war cart under a reed roof, with spare wheels and the team's yoke. */
export function cartshed(g: Geo, rng: Rng): Built {
  g.part(() => {
    for (const sx of [-1.8, 1.8]) for (const sz of [-2.0, 0.6]) g.strut([sx, 0, sz], [sx, sz < 0 ? 2.1 : 2.6, sz], 0.14, Pal.timberDark);
    for (const sz of [-2.0, 0.6]) g.strut([-2.0, sz < 0 ? 2.05 : 2.55, sz], [2.0, sz < 0 ? 2.05 : 2.55, sz], 0.11, Pal.timber);
  });
  g.part(() => {
    slab(g, [-2.15, 2.72, 0.95], [2.15, 2.72, 0.95], [2.15, 2.1, -2.3], [-2.15, 2.1, -2.3], 0.18, vary(Pal.reed, 0.06, rng.next()), Surf.Reed);
    g.box(-2.0, 0, -0.7, 0.14, 1.5, 2.7, vary(Pal.reedDark, 0.05, rng.next()), { surf: Surf.Reed });
  });
  g.part(() => {
    // The cart: four solid wheels and a high front to crouch behind.
    cart(g, 0, 0, -0.7, 0, rng, { wheels: 4, load: 'none' });
    g.box(1.2, 0.72, -0.7, 0.08, 0.95, 1.1, Pal.timber, { surf: Surf.Wood, taper: [1, 0.85] });
    g.box(1.25, 1.2, -0.7, 0.05, 0.3, 0.6, Pal.madder, { surf: Surf.Cloth });
    // A quiver of javelins at the driver's hand.
    g.cyl(0.95, 0.72, -0.3, 0.1, 0.12, 0.6, 6, Pal.timberDark);
    for (let i = 0; i < 3; i++) g.strut([0.95, 1.2, -0.3], [0.9 + i * 0.07, 1.9, -0.3 + i * 0.05], 0.03, Pal.timberLight);
  });
  g.part(() => {
    // Spare wheels against the post, and the yoke pole on pegs.
    discX(g, -1.72, 0.48, 1.25, 0.48, Pal.timber, 0.1);
    discX(g, -1.58, 0.46, 1.6, 0.46, vary(Pal.timber, 0.1, rng.next()), 0.1);
    g.strut([-1.6, 1.5, 0.75], [1.6, 1.5, 0.75], 0.08, Pal.timberLight);
    for (const sx of [-0.5, 0.5]) g.box(sx, 1.36, 0.75, 0.44, 0.14, 0.1, Pal.timberDark, { surf: Surf.Wood });
    basket(g, 1.5, 0, 1.4, 1.1, Pal.thatch);
  });
  return { core: { x: 0, z: -0.4, w: 4.2, d: 4.2, h: 2.7 } };
}

/** A watchtower: timber legs, a railed platform, a beacon to light and a ladder up. */
export function watch(g: Geo, rng: Rng, ctx: WorkCtx): Built {
  const foot = 1.15, head = 0.8, deck = 4.6;
  const legs: readonly (readonly [number, number])[] = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  g.part(() => {
    // Stone footings, deep enough for a slope.
    for (const [sx, sz] of legs) {
      const y = ctx.ground(sx * foot, sz * foot);
      g.box(sx * foot, y - 0.5, sz * foot, 0.6, 0.75, 0.6, vary(Pal.limestone, 0.1, rng.next()), { surf: Surf.Stone, taper: 0.8 });
    }
  });
  g.part(() => {
    for (const [sx, sz] of legs) g.strut([sx * foot, ctx.ground(sx * foot, sz * foot), sz * foot], [sx * head, deck, sz * head], 0.16, Pal.timberDark);
  });
  g.part(() => {
    // Cross-braces, two tiers on every side.
    for (let i = 0; i < 4; i++) {
      const a = legs[i] as readonly [number, number], b = legs[(i + 1) % 4] as readonly [number, number];
      const at = (p: readonly [number, number], y: number): [number, number, number] => {
        const k = foot + (head - foot) * (y / deck);
        return [p[0] * k, y, p[1] * k];
      };
      g.strut(at(a, 0.5), at(b, 2.2), 0.08, Pal.timber);
      g.strut(at(b, 0.5), at(a, 2.2), 0.08, Pal.timber);
      g.strut(at(a, 2.3), at(b, 2.3), 0.09, Pal.timber);
      g.strut(at(a, 2.5), at(b, 4.3), 0.07, Pal.timber);
    }
  });
  g.part(() => {
    g.box(0, deck, 0, 2.3, 0.12, 2.3, Pal.timberLight, { surf: Surf.Wood });
    for (const s of [-1, 1]) g.strut([s * 1.2, deck + 0.05, -1.25], [s * 1.2, deck + 0.05, 1.25], 0.1, Pal.timber);
  });
  g.part(() => {
    // A wattle breastwork, open where the ladder comes up.
    const y = deck + 0.12, r = 1.08;
    g.box(0, y, -r, 2.2, 0.8, 0.08, Pal.reedDark, { surf: Surf.Reed });
    g.box(-r, y, 0, 0.08, 0.8, 2.2, Pal.reedDark, { surf: Surf.Reed });
    g.box(r, y, 0, 0.08, 0.8, 2.2, Pal.reedDark, { surf: Surf.Reed });
    g.box(-0.55, y, r, 1.1, 0.8, 0.08, Pal.reedDark, { surf: Surf.Reed });
    for (const [sx, sz] of legs) g.strut([sx * r, y, sz * r], [sx * r, y + 2.0, sz * r], 0.09, Pal.timberDark);
  });
  g.part(() => {
    const y = deck + 2.1;
    g.lathe(0, y, 0, [[1.75, 0], [1.0, 0.45], [0.12, 0.95]], 4, vary(Pal.thatch, 0.06, rng.next()), { surf: Surf.Reed, rotY: Math.PI / 4 });
  });
  g.part(() => {
    ladder(g, [0.6, ctx.ground(0.6, 2.0), 2.0], [0.6, deck + 0.15, 1.1], 0.5);
    fireBowl(g, -0.3, deck + 0.12, -0.3, 0.5);
    tintedPennant(g, 1.08, deck + 2.1, -1.08, ctx.index === 0 ? Pal.madder : Pal.indigo);
  });
  return { core: { x: 0, z: 0, w: 2.6, d: 2.6, h: deck + 3 }, lamp: [-0.3, deck + 1.0, -0.3] };
}

function tintedPennant(g: Geo, x: number, y: number, z: number, cloth: Color): void {
  g.strut([x, y, z], [x, y + 1.6, z], 0.05, Pal.timberDark);
  g.tri([x, y + 1.55, z], [x, y + 1.05, z], [x + 0.9, y + 1.3, z], cloth, Surf.Cloth);
  g.tri([x, y + 1.05, z], [x, y + 1.55, z], [x + 0.9, y + 1.3, z], tint(cloth, 0.9), Surf.Cloth);
}
