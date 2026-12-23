import type { Color } from 'three';
import type { Rng } from '../../core/rng';
import { Surf, type Geo } from '../geo';
import { Pal, blend, tint, vary } from '../palette';
import { basket, jar, jarCluster, ladder, palm, reedBoat, rock, sacks, slab, wattleFence } from '../parts';
import { type WorkCtx } from '../model';
import { sheep } from '../props';
import type { Built } from '../model';

/** Reed boats at the landing: two afloat, one drawn up, and nets drying on the bank. */
export function boats(g: Geo, rng: Rng, ctx: WorkCtx): Built {
  const w = ctx.water;
  const moor = (x: number, z: number): void => {
    g.strut([x, w - 1.2, z], [x, w + 0.75, z], 0.14, Pal.timberDark);
    g.cyl(x, w + 0.5, z, 0.1, 0.1, 0.1, 6, Pal.wool);
  };
  g.part(() => {
    reedBoat(g, 2.4, w, 0.6, 0.35, rng);
    moor(1.45, -0.6);
  });
  g.part(() => {
    reedBoat(g, -2.7, w, 2.2, -0.5, rng);
    moor(-1.5, 0.9);
  });
  g.part(() => {
    // One further out, loaded, with its pole shipped.
    reedBoat(g, 1.0, w, 3.3, 1.35, rng);
    g.at(1.0, w + 0.18, 3.3, 1.35, () => {
      sacks(g, 0, 0, -0.5, 3, rng);
      jar(g, 0.05, 0.04, 0.9, 0.9, rng, 'amphora');
    });
  });
  g.part(() => {
    // Up on the bank: a net on its rack, floats, and a boat being bound.
    const bx = 3.0, bz = -3.1, y = Math.max(ctx.ground(bx, bz), w);
    for (const s of [-1, 1]) g.strut([bx + s * 1.1, y, bz], [bx + s * 1.1, y + 1.7, bz], 0.08, Pal.timber);
    g.strut([bx - 1.25, y + 1.65, bz], [bx + 1.25, y + 1.65, bz], 0.06, Pal.timberLight);
    g.quad([bx - 1.05, y + 0.35, bz + 0.3], [bx + 1.05, y + 0.35, bz + 0.3], [bx + 1.05, y + 1.62, bz], [bx - 1.05, y + 1.62, bz], tint(Pal.reedDark, 0.8), Surf.Reed, true);
    for (let i = 0; i < 5; i++) g.cyl(bx - 0.9 + i * 0.45, y + 0.3, bz + 0.32, 0.07, 0.07, 0.1, 6, Pal.timberLight);
    const hx = -3.0, hz = -3.2, hy = Math.max(ctx.ground(hx, hz), w);
    g.box(hx, hy + 0.05, hz, 0.8, 0.3, 2.6, vary(Pal.reed, 0.08, rng.next()), { surf: Surf.Reed, taper: [1.1, 1], rotY: 0.5 });
    g.box(hx + 0.75, hy, hz + 0.4, 0.3, 0.24, 1.3, vary(Pal.reedGreen, 0.08, rng.next()), { surf: Surf.Reed, rotY: 0.3 });
  });
  return { core: { x: 0, z: 1.0, w: 7.5, d: 5.5, h: 1.2 } };
}

/** A timber river barge at its mooring, loaded for the cities downstream. */
export function barge(g: Geo, rng: Rng, ctx: WorkCtx): Built {
  const w = ctx.water;
  const hull = vary(Pal.timber, 0.06, rng.next());
  g.part(() => {
    // Mooring posts in the shallows and a gangplank to the bank.
    for (const sx of [-2.4, 2.4]) {
      g.strut([sx, w - 1.3, -1.6], [sx, w + 0.9, -1.6], 0.16, Pal.timberDark);
      g.strut([sx, w + 0.6, -1.6], [sx * 0.85, w + 0.55, -0.95], 0.04, Pal.wool);
    }
    slab(g, [-0.4, w + 0.5, -0.8], [0.4, w + 0.5, -0.8], [0.4, w + 0.62, -2.5], [-0.4, w + 0.62, -2.5], 0.07, Pal.timberLight, Surf.Wood);
  });
  g.part(() => {
    // The hull: slab-sided, with a raised bow and stern.
    g.box(0, w - 0.4, 0, 4.6, 0.95, 1.7, hull, { surf: Surf.Wood, taper: [1.06, 1.14] });
    for (const s of [-1, 1]) {
      g.box(s * 2.75, w - 0.25, 0, 1.3, 0.95, 1.55, hull, { surf: Surf.Wood, taper: [0.9, 0.92] });
      g.box(s * 3.35, w + 0.1, 0, 0.6, 0.95, 0.95, tint(hull, 0.92), { surf: Surf.Wood, taper: [0.6, 0.7] });
    }
    g.box(0, w + 0.55, 0, 5.6, 0.06, 1.75, Pal.timberLight, { surf: Surf.Wood });
    for (const s of [-1, 1]) g.box(0, w + 0.6, s * 0.95, 6.0, 0.2, 0.1, Pal.timberDark, { surf: Surf.Wood });
  });
  g.part(() => {
    // Mast, yard and a furled sail.
    g.strut([0.4, w + 0.6, 0], [0.4, w + 4.4, 0], 0.15, Pal.timberDark);
    g.strut([0.4, w + 3.9, -1.6], [0.4, w + 4.1, 1.6], 0.09, Pal.timber);
    g.strut([0.4, w + 3.75, -1.4], [0.4, w + 3.92, 1.4], 0.22, Pal.wool, { surf: Surf.Cloth });
    for (const sz of [-1, 0, 1]) g.cyl(0.4, w + 3.7, sz * 0.9, 0.14, 0.14, 0.3, 6, Pal.madder, { surf: Surf.Cloth });
    for (const s of [-1, 1]) g.strut([0.4, w + 4.3, 0], [s * 2.9, w + 0.9, 0], 0.03, Pal.wool);
  });
  g.part(() => {
    // Steering oar over the stern.
    g.strut([-2.7, w + 1.5, 0.5], [-3.9, w - 0.5, 0.7], 0.08, Pal.timberLight);
    g.box(-3.85, w - 0.7, 0.7, 0.1, 0.7, 0.4, Pal.timberLight, { surf: Surf.Wood });
    g.strut([-2.8, w + 0.6, 0.5], [-2.8, w + 1.3, 0.5], 0.08, Pal.timberDark);
  });
  g.part(() => {
    // Cargo: grain, oil and brick, with an awning over the best of it.
    sacks(g, -1.3, w + 0.61, 0.1, 5, rng);
    jarCluster(g, 1.7, w + 0.61, -0.1, 5, rng);
    g.box(-0.3, w + 0.61, -0.35, 0.8, 0.4, 0.6, vary(Pal.mudbrick, 0.06, rng.next()), { surf: Surf.Brick });
    g.box(2.55, w + 0.61, 0, 0.5, 0.34, 1.0, Pal.wool, { surf: Surf.Cloth, taper: 0.8 });
  });
  return { core: { x: 0, z: 0, w: 7.0, d: 2.4, h: 3.2 }, lamp: [-2.8, w + 1.5, 0.5] };
}

/** A fish weir: two fences of stakes closing on a basket trap, and a stage to work it from. */
export function weirs(g: Geo, rng: Rng, ctx: WorkCtx): Built {
  const w = ctx.water;
  const reach = ctx.d / 2 - 0.4;
  const flip = ctx.index % 2 === 0 ? 1 : -1;
  const fence = (side: number): void => {
    const a: readonly [number, number] = [-2.8 * flip, side * reach], b: readonly [number, number] = [2.2 * flip, side * 0.55];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const n = Math.round(len / 0.5);
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t;
      g.strut([x, w - 1.3, z], [x + rng.range(-0.05, 0.05), w + rng.range(0.4, 0.7), z + rng.range(-0.05, 0.05)], 0.09, vary(Pal.timberDark, 0.12, rng.next()));
    }
    g.box((a[0] + b[0]) / 2, w - 0.35, (a[1] + b[1]) / 2, len, 0.7, 0.06, vary(Pal.reedDark, 0.06, rng.next()), { surf: Surf.Reed, rotY: Math.atan2(-(b[1] - a[1]), b[0] - a[0]) });
  };
  g.part(() => fence(-1));
  g.part(() => fence(1));
  g.part(() => {
    // The trap at the throat: a long basket the fish cannot back out of.
    const x = 2.9 * flip;
    g.lathe(x, w - 0.75, 0, [[0.5, 0], [0.55, 0.5], [0.42, 1.0], [0.2, 1.3]], 8, vary(Pal.reed, 0.06, rng.next()), { surf: Surf.Reed });
    for (const s of [-1, 1]) g.strut([x, w - 1.3, s * 0.62], [x, w + 0.9, s * 0.62], 0.1, Pal.timberDark);
    g.strut([x, w + 0.85, -0.7], [x, w + 0.85, 0.7], 0.07, Pal.timber);
  });
  g.part(() => {
    // A stage on four piles, with the catch in baskets.
    const x = 1.5 * flip, z = -2.2;
    for (const sx of [-0.7, 0.7]) for (const sz of [-0.5, 0.5]) g.strut([x + sx, w - 1.3, z + sz], [x + sx, w + 0.45, z + sz], 0.12, Pal.timberDark);
    for (let i = 0; i < 5; i++) g.box(x - 0.68 + i * 0.34, w + 0.42, z, 0.3, 0.06, 1.3, vary(Pal.timberLight, 0.14, rng.next()), { surf: Surf.Wood });
    basket(g, x - 0.3, w + 0.48, z - 0.2, 1.0, tint(Pal.waterShallow, 1.2));
    basket(g, x + 0.35, w + 0.48, z + 0.25, 0.9);
    g.strut([x + 0.6, w + 0.48, z - 0.5], [x + 0.2, w + 2.3, z - 0.3], 0.04, Pal.timberLight);
  });
  return { core: { x: 0, z: 0, w: 6.4, d: ctx.d - 1, h: 1.0 } };
}

/** The sheepfold: a wattle pen, the flock, and the shepherd's reed hut. */
export function sheepfold(g: Geo, rng: Rng, ctx: WorkCtx): Built {
  const y = (x: number, z: number): number => ctx.ground(x, z);
  const x0 = -5.4, x1 = -0.6, z0 = -2.2, z1 = 1.6;
  const side = (a: readonly [number, number], b: readonly [number, number]): void => wattleFence(g, a, b, y((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) - 0.05, 1.0, rng);
  g.part(() => {
    side([x0, z0], [x1, z0]);
    side([x0, z0], [x0, z1]);
  });
  g.part(() => {
    side([x1, z0], [x1, z1]);
    side([x0, z1], [-2.4, z1]);
    side([-1.5, z1], [x1, z1]);
  });
  g.part(() => {
    // The hut: bundled reeds bent to an arch.
    const hx = 2.2, hz = -1.2;
    g.at(hx, y(hx, hz) - 0.05, hz, 0, () => {
      g.extrude([[-1.1, 0], [1.1, 0], [1.0, 0.9], [0.6, 1.5], [0, 1.72], [-0.6, 1.5], [-1.0, 0.9]], -1.2, 1.2, vary(Pal.reed, 0.06, rng.next()), { surf: Surf.Reed, grime: 0.5 });
      g.box(0, 0, 1.22, 0.6, 1.1, 0.05, Pal.doorDark);
      for (const sz of [-0.8, 0, 0.8]) g.box(0, 0.5, sz, 2.12, 0.08, 0.1, Pal.reedDark, { surf: Surf.Reed });
    });
  });
  // Sheep in the pen, a few at a time.
  const pen: readonly (readonly [number, number])[] = [[-4.5, -1.3], [-3.4, -0.3], [-2.2, -1.4], [-4.3, 0.6], [-1.7, 0.4], [-3.0, 0.9]];
  for (let i = 0; i < pen.length; i += 2) {
    g.part(() => {
      for (const [sx, sz] of pen.slice(i, i + 2)) sheep(g, sx, y(sx, sz), sz, rng.range(0, 6.28), rng, rng.chance(0.4));
    });
  }
  g.part(() => {
    // The rest are out on the grass.
    for (const [sx, sz] of [[0.6, 1.7], [3.9, 0.9], [4.9, -0.6], [1.2, 0.2], [5.2, 1.6]] as const) sheep(g, sx, y(sx, sz), sz, rng.range(0, 6.28), rng, true);
  });
  g.part(() => {
    const tx = 3.6, tz = -1.9, ty = y(tx, tz);
    g.box(tx, ty, tz, 1.4, 0.26, 0.4, Pal.timber, { surf: Surf.Wood, taper: 0.92 });
    g.box(tx, ty + 0.22, tz, 1.2, 0.04, 0.26, Pal.waterShallow, { surf: Surf.Glazed });
    // The crook, and fleeces over the fence.
    g.strut([1.0, y(1, -0.2), -0.2], [1.25, y(1, -0.2) + 1.7, -0.5], 0.05, Pal.timberLight);
    for (const sx of [-4.6, -3.2]) g.box(sx, y(sx, z0) + 0.85, z0, 0.6, 0.16, 0.34, vary(Pal.wool, 0.08, rng.next()), { surf: Surf.Cloth, taper: [1, 0.5] });
  });
  return { core: { x: 0, z: -0.2, w: 11.4, d: 4.6, h: 1.6 } };
}

/** The mounds of the dead, kerbed with stone, each with its marker and a table for offerings. */
export function burial(g: Geo, rng: Rng, ctx: WorkCtx): Built {
  const turf = blend(Pal.dryGrass, Pal.grass, 0.55);
  const mounds: readonly (readonly [number, number, number, number])[] = [[-3.4, -0.3, 2.05, 1.35], [1.0, 0.3, 1.55, 1.0], [4.2, -0.7, 1.15, 0.75]];
  for (const [mx, mz, r, h] of mounds) {
    g.part(() => {
      const y = ctx.ground(mx, mz) - 0.1;
      g.lathe(mx, y, mz, [[r, 0], [r * 0.9, h * 0.42], [r * 0.62, h * 0.8], [r * 0.28, h * 0.97], [0.02, h]], 12, vary(turf, 0.08, rng.next()), { smooth: true });
    });
    g.part(() => {
      const n = Math.round(r * 7);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + rng.range(-0.06, 0.06);
        const x = mx + Math.cos(a) * (r + 0.05), z = mz + Math.sin(a) * (r + 0.05);
        g.box(x, ctx.ground(x, z) - 0.05, z, 0.42, rng.range(0.22, 0.38), 0.26, vary(Pal.limestone, 0.14, rng.next()), { surf: Surf.Stone, rotY: -a + Math.PI / 2, taper: 0.82 });
      }
      // The marker on the south side, where the dead are spoken to.
      const sx = mx + 0.1, sz = mz + r + 0.5;
      g.box(sx, ctx.ground(sx, sz) - 0.05, sz, 0.5, 0.7 + h * 0.5, 0.2, vary(Pal.limestone, 0.08, rng.next()), { surf: Surf.Stone, taper: [0.8, 0.9] });
    });
  }
  g.part(() => {
    // The offering table: a slab on two stones, with bowls and a jar of beer.
    const tx = -0.9, tz = 1.9, ty = ctx.ground(tx, tz);
    for (const s of [-1, 1]) g.box(tx + s * 0.45, ty - 0.05, tz, 0.26, 0.42, 0.5, Pal.limestone, { surf: Surf.Stone, taper: 0.9 });
    g.box(tx, ty + 0.36, tz, 1.35, 0.11, 0.62, tint(Pal.limestone, 1.04), { surf: Surf.Stone });
    jar(g, tx - 0.35, ty + 0.47, tz, 0.6, rng, 'bowl');
    jar(g, tx + 0.1, ty + 0.47, tz + 0.05, 0.7, rng);
    jar(g, tx + 0.42, ty + 0.47, tz - 0.08, 0.5, rng, 'bowl');
    rock(g, 5.4, ctx.ground(5.4, 1.4), 1.4, rng, 1.1);
    rock(g, -5.6, ctx.ground(-5.6, 1.6), 1.6, rng, 0.9);
  });
  return { core: { x: 0, z: 0, w: 11.4, d: 4.6, h: 1.4 } };
}

/** A fruit tree: a round crown on a short trunk, hung with fruit. */
function fruitTree(g: Geo, x: number, y: number, z: number, rng: Rng, fruit: Color): void {
  const h = rng.range(1.0, 1.3), r = rng.range(0.95, 1.2);
  g.cyl(x, y - 0.1, z, 0.14, 0.1, h + 0.3, 6, vary(Pal.timberDark, 0.12, rng.next()), { surf: Surf.Wood });
  const leaf = blend(Pal.palmDark, Pal.olive, rng.next());
  g.lathe(x, y + h, z, [[r * 0.5, 0], [r, r * 0.4], [r * 0.92, r * 0.9], [r * 0.5, r * 1.32], [0.05, r * 1.48]], 8, leaf);
  g.lathe(x + r * 0.2, y + h + r * 0.3, z + r * 0.2, [[r * 0.4, 0], [r * 0.66, r * 0.3], [r * 0.5, r * 0.7], [0.05, r * 0.92]], 6, tint(leaf, 1.14));
  for (let i = 0; i < 7; i++) {
    const a = rng.range(0, Math.PI * 2), up = rng.range(0.3, 1.0);
    const rr = r * (up < 0.6 ? 0.98 : 0.8);
    g.box(x + Math.cos(a) * rr, y + h + r * up, z + Math.sin(a) * rr, 0.13, 0.13, 0.13, fruit);
  }
}

/** An orchard behind a mud wall: date palms and fruit trees, each in its watered basin. */
export function orchard(g: Geo, rng: Rng, ctx: WorkCtx): Built {
  const hw = ctx.w / 2 - 0.4, hd = ctx.d / 2 - 0.3;
  const wall = vary(Pal.mudbrick, 0.05, rng.next());
  g.part(() => {
    // The wall runs behind and round the ends; the river side is open.
    g.box(0, ctx.ground(0, -hd) - 0.1, -hd, hw * 2, 0.75, 0.28, wall, { surf: Surf.Brick, grime: 0.6 });
    for (const s of [-1, 1]) g.box(s * hw, ctx.ground(s * hw, 0) - 0.1, -hd / 2 + 0.2, 0.28, 0.75, hd + 0.4, wall, { surf: Surf.Brick, grime: 0.6 });
  });
  const columns = Math.max(3, Math.floor((hw * 2 - 1.6) / 2.5));
  const fruits: readonly Color[] = [Pal.madder, Pal.saffron, tint(Pal.madder, 1.2)];
  for (let c = 0; c <= columns; c++) {
    g.part(() => {
      const x = -hw + 1.1 + ((hw * 2 - 2.2) * c) / columns;
      for (const row of [0, 1]) {
        const z = row === 0 ? -hd + 1.1 : hd - 0.9;
        const tx = x + (row ? 0.6 : 0) + rng.range(-0.15, 0.15), y = ctx.ground(tx, z);
        if (tx > hw - 0.8) continue;
        g.cyl(tx, y - 0.02, z, 0.6, 0.6, 0.06, 9, Pal.wetSoil);
        if ((c + row) % 2 === 0) palm(g, tx, y - 0.1, z, rng.range(3.2, 4.4), rng);
        else fruitTree(g, tx, y, z, rng, fruits[(c + row) % fruits.length] as Color);
      }
    });
  }
  g.part(() => {
    // The picking: a ladder into a tree and baskets under it.
    const x = -hw + 3.0, z = hd - 0.6;
    ladder(g, [x, ctx.ground(x, z), z + 0.5], [x + 0.5, ctx.ground(x, z) + 2.4, z - 0.3], 0.45);
    basket(g, x + 1.0, ctx.ground(x + 1, z), z + 0.4, 1.2, Pal.saffron);
    basket(g, x - 0.8, ctx.ground(x - 0.8, z), z + 0.3, 1.0, Pal.madder);
    basket(g, hw - 2.5, ctx.ground(hw - 2.5, z), z + 0.4, 1.1, Pal.madder);
  });
  return { core: { x: 0, z: 0, w: hw * 2, d: hd * 2, h: 3.0 } };
}
