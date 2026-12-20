import type { Color } from 'three';
import { Rng } from '../../core/rng';
import { Geo, Surf } from '../geo';
import { Pal, tint, vary } from '../palette';
import { discX, ladder, merlons, parapet, windowSlit } from '../parts';
import type { BuildingModel } from '../model';

/**
 * City wall with a gate.
 *
 *   tier 1  timber palisade with a watch platform
 *   tier 2  battered mudbrick wall with towers and a gatehouse
 *
 * Local frame: the wall runs along z, centred on the origin, and its outer
 * face looks toward +x.
 */
export const WALL_MAX_TIER = 2;

export function buildWall(tier: number, length: number, gateZ: number, seed: number): BuildingModel {
  const g = new Geo();
  const rng = new Rng(seed);
  if (tier <= 1) palisade(g, rng, length, gateZ);
  else brickWall(g, rng, length, gateZ);
  const h = tier <= 1 ? 3.4 : 6.4;
  return { geometry: g.build(), core: { x: 0, z: 0, w: tier <= 1 ? 1.6 : 5.6, d: length + 1, h }, partCount: g.partCount };
}

// ------------------------------------------------------------------ tier 1

function palisade(g: Geo, rng: Rng, L: number, gateZ: number): void {
  const gateW = 3.3;
  const spacing = 0.37;
  const count = Math.floor(L / spacing);

  // Sharpened logs, raised a handful at a time so the wall ripples into place.
  let i = 0;
  while (i < count) {
    g.part(() => {
      for (let k = 0; k < 7 && i < count; k++, i++) {
        const z = -L / 2 + (i + 0.5) * spacing;
        if (Math.abs(z - gateZ) < gateW / 2 + 0.1) continue;
        const r = rng.range(0.15, 0.19), h = rng.range(2.75, 3.25);
        const x = rng.range(-0.05, 0.05);
        const col = vary(Pal.timber, 0.16, rng.next());
        g.cyl(x, -0.3, z, r, r * 0.9, h + 0.3, 6, col, { surf: Surf.Wood, grime: 0.9, noCaps: true, rotY: rng.next() });
        g.cyl(x, h, z, r * 0.9, 0, 0.4, 6, tint(col, 1.18), { surf: Surf.Wood, noCaps: true, rotY: rng.next() });
      }
    });
  }

  // Lashing rails on the inside.
  for (const [a, b] of [[-L / 2, gateZ - gateW / 2 - 0.2], [gateZ + gateW / 2 + 0.2, L / 2]] as const) {
    g.part(() => {
      g.strut([-0.24, 1.0, a], [-0.24, 1.0, b], 0.13, Pal.timberDark);
      g.strut([-0.24, 2.2, a], [-0.24, 2.2, b], 0.13, Pal.timberDark);
    });
  }

  // Gate: two great posts, a lintel, and plank leaves standing open.
  g.part(() => {
    for (const s of [-1, 1]) {
      g.cyl(0, -0.3, gateZ + s * (gateW / 2), 0.3, 0.25, 4.7, 7, Pal.timberDark, { surf: Surf.Wood, grime: 0.9 });
    }
    g.strut([0, 4.05, gateZ - gateW / 2 - 0.5], [0, 4.05, gateZ + gateW / 2 + 0.5], 0.32, Pal.timber);
    g.strut([0, 3.5, gateZ - gateW / 2], [0, 3.5, gateZ + gateW / 2], 0.18, Pal.timberDark);
  });
  g.part(() => {
    for (const s of [-1, 1]) {
      const hingeZ = gateZ + s * (gateW / 2 - 0.2);
      g.box(0.8, 0.08, hingeZ + s * 0.18, 1.55, 3.1, 0.11, Pal.timberLight, { surf: Surf.Wood, rotY: s * 0.22, grime: 0.6 });
      g.box(0.8, 0.9, hingeZ + s * 0.18, 1.6, 0.14, 0.15, Pal.timberDark, { surf: Surf.Wood, rotY: s * 0.22 });
      g.box(0.8, 2.3, hingeZ + s * 0.18, 1.6, 0.14, 0.15, Pal.timberDark, { surf: Surf.Wood, rotY: s * 0.22 });
    }
  });
  g.part(() => torch(g, 0.42, gateZ - gateW / 2 - 0.7, 2.5));
  g.part(() => torch(g, 0.42, gateZ + gateW / 2 + 0.7, 2.5));

  // Watch platform inside the gate.
  const tx = -2.7, tz = gateZ + 4.4;
  g.part(() => {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      g.strut([tx + sx * 1.1, -0.2, tz + sz * 1.1], [tx + sx * 0.9, 5.5, tz + sz * 0.9], 0.2, Pal.timberDark);
    }
    for (const s of [-1, 1]) {
      g.strut([tx - 1.05, 1.9, tz + s * 1.02], [tx + 1.05, 1.9, tz + s * 1.02], 0.12, Pal.timber);
      g.strut([tx + s * 1.02, 0.2, tz - 1.05], [tx + s * 0.95, 3.6, tz + 1.0], 0.1, Pal.timber);
    }
  });
  g.part(() => {
    g.box(tx, 3.7, tz, 2.5, 0.14, 2.5, Pal.timberLight, { surf: Surf.Wood });
    for (const s of [-1, 1]) {
      g.strut([tx - 1.2, 4.6, tz + s * 1.15], [tx + 1.2, 4.6, tz + s * 1.15], 0.09, Pal.timber);
      g.strut([tx + s * 1.15, 4.6, tz - 1.2], [tx + s * 1.15, 4.6, tz + 1.2], 0.09, Pal.timber);
    }
  });
  g.part(() => g.cyl(tx, 5.4, tz, 2.0, 0, 1.25, 4, Pal.thatch, { surf: Surf.Reed, noCaps: true, rotY: Math.PI / 4 }));
  g.part(() => ladder(g, [tx + 0.3, 0, tz + 2.3], [tx + 0.3, 3.8, tz + 1.25], 0.55));
}

function torch(g: Geo, x: number, z: number, h: number): void {
  g.strut([x, 0, z], [x, h, z], 0.1, Pal.timberDark);
  g.cyl(x, h, z, 0.1, 0.16, 0.16, 6, Pal.bronze, { surf: Surf.Glazed });
  g.cyl(x, h + 0.14, z, 0.13, 0, 0.42, 5, Pal.fire, { surf: Surf.Fire, noCaps: true });
}

// ------------------------------------------------------------------ tier 2

function brickWall(g: Geo, rng: Rng, L: number, gateZ: number): void {
  const H = 5.0, baseT = 2.8, topT = 2.1;
  const wall = vary(Pal.mudbrick, 0.05, rng.next());
  const accent = Pal.lapis;
  const gateW = 3.5;
  const gtW = 4.3, gtD = 5.2, gtH = 8.3; // gate towers: along z, along x, height
  const endW = 4.6, endH = 7.3;

  const run = (z0: number, z1: number): void => {
    const len = z1 - z0, zc = (z0 + z1) / 2;
    if (len < 0.5) return;
    g.part(() => g.box(0, -0.4, zc, baseT, H + 0.4, len, wall, { taper: [topT / baseT, 1], surf: Surf.Brick, grime: 1 }));
    // Buttresses give the long face its rhythm of light and shadow.
    g.part(() => {
      const n = Math.max(1, Math.round(len / 3.4));
      for (let i = 0; i < n; i++) {
        const z = z0 + ((i + 0.5) * len) / n;
        g.box(0, -0.4, z, baseT + 0.55, H - 0.2, 1.05, tint(wall, 1.03), { taper: [(topT + 0.55) / (baseT + 0.55), 1], surf: Surf.Brick, grime: 1 });
      }
    });
    g.part(() => {
      g.box(topT / 2 - 0.2, H, zc, 0.42, 0.6, len, tint(wall, 1.05), { surf: Surf.Brick });
      g.box(-topT / 2 + 0.15, H, zc, 0.3, 0.32, len, tint(wall, 1.02), { surf: Surf.Brick });
      g.box(0, H, zc, topT - 0.6, 0.04, len, Pal.roofMud);
    });
    g.part(() => merlons(g, 'z', z0 + 0.2, z1 - 0.2, topT / 2 - 0.2, H + 0.6, { width: 0.8, gap: 0.62, height: 0.62, depth: 0.42, color: tint(wall, 1.08) }));
  };

  const tower = (zc: number, w: number, d: number, h: number, xOff: number, banner: boolean): void => {
    const taper = 0.9;
    g.part(() => g.box(xOff, -0.4, zc, d, h + 0.4, w, tint(wall, 0.99), { taper, surf: Surf.Brick, grime: 1 }));
    g.part(() => {
      // Painted band, then a corbelled crown.
      g.box(xOff, h - 1.15, zc, d * 0.915 + 0.1, 0.34, w * 0.915 + 0.1, accent, { surf: Surf.Glazed });
      g.box(xOff, h - 0.3, zc, d * taper + 0.36, 0.3, w * taper + 0.36, tint(wall, 1.04), { surf: Surf.Brick });
      g.box(xOff, h, zc, d * taper - 0.5, 0.05, w * taper - 0.5, Pal.roofMud);
      parapet(g, xOff, h, zc, d * taper + 0.36, w * taper + 0.36, 0.62, 0.4, tint(wall, 1.05));
    });
    g.part(() => {
      const pw = d * taper + 0.36, pd = w * taper + 0.36;
      const m = { width: 0.78, gap: 0.6, height: 0.66, depth: 0.4, color: tint(wall, 1.1) };
      merlons(g, 'x', xOff - pw / 2, xOff + pw / 2, zc + pd / 2 - 0.2, h + 0.62, m);
      merlons(g, 'x', xOff - pw / 2, xOff + pw / 2, zc - pd / 2 + 0.2, h + 0.62, m);
      merlons(g, 'z', zc - pd / 2 + 0.9, zc + pd / 2 - 0.9, xOff + pw / 2 - 0.2, h + 0.62, m);
      merlons(g, 'z', zc - pd / 2 + 0.9, zc + pd / 2 - 0.9, xOff - pw / 2 + 0.2, h + 0.62, m);
    });
    g.part(() => {
      const faceX = xOff + (d / 2) * (1 - 0.1 * ((h - 2.6) / h));
      windowSlit(g, faceX, h - 2.9, zc, '+x', 0.28, 0.8);
      if (banner) hangBanner(g, faceX + 0.05, h - 1.5, zc, Pal.madder);
    });
  };

  const gt0 = gateZ - gateW / 2 - gtW / 2, gt1 = gateZ + gateW / 2 + gtW / 2;
  const a = -L / 2 + endW / 2, b = L / 2 - endW / 2;

  // Built from one end to the other.
  tower(a, endW, endW, endH, 0.55, false);
  run(a + endW / 2 - 0.2, gt0 - gtW / 2 + 0.2);
  tower(gt0, gtW, gtD, gtH, 0.5, true);

  // Gatehouse: a bridge over the passage carried on timber beams.
  g.part(() => g.box(0.35, 3.95, gateZ, 3.8, 2.3, gateW + 0.5, wall, { surf: Surf.Brick }));
  g.part(() => {
    for (let x = -1.25; x <= 1.96; x += 0.64) {
      g.strut([x, 3.86, gateZ - gateW / 2 - 0.3], [x, 3.86, gateZ + gateW / 2 + 0.3], 0.24, Pal.timberDark);
    }
    g.box(2.2, 5.35, gateZ, 0.12, 0.42, gateW + 0.1, accent, { surf: Surf.Glazed });
  });
  g.part(() => {
    g.box(1.95, 6.25, gateZ, 0.42, 0.6, gateW + 0.5, tint(wall, 1.05), { surf: Surf.Brick });
    g.box(-1.3, 6.25, gateZ, 0.3, 0.32, gateW + 0.5, tint(wall, 1.02), { surf: Surf.Brick });
    merlons(g, 'z', gateZ - gateW / 2, gateZ + gateW / 2, 1.95, 6.85, { width: 0.78, gap: 0.6, height: 0.62, depth: 0.42, color: tint(wall, 1.08) });
  });
  g.part(() => {
    // Heavy leaves banded with bronze, swung open into the city.
    for (const s of [-1, 1]) {
      const z = gateZ + s * (gateW / 2 - 0.14);
      g.box(-1.75, 0.05, z, 1.75, 3.7, 0.16, Pal.timberDark, { surf: Surf.Wood, grime: 0.5 });
      for (const y of [0.7, 1.9, 3.1]) g.box(-1.75, y, z, 1.78, 0.16, 0.2, Pal.bronze, { surf: Surf.Glazed });
    }
  });

  tower(gt1, gtW, gtD, gtH, 0.5, true);
  run(gt1 + gtW / 2 - 0.2, b - endW / 2 + 0.2);
  tower(b, endW, endW, endH, 0.55, false);

  g.part(() => {
    torch(g, 3.3, gateZ - gateW / 2 - 0.5, 2.6);
    torch(g, 3.3, gateZ + gateW / 2 + 0.5, 2.6);
  });
}

/** A long cloth banner hanging flat against a wall that faces +x. */
function hangBanner(g: Geo, x: number, yTop: number, zc: number, color: Color): void {
  const w = 1.0, len = 3.0;
  g.strut([x + 0.05, yTop + 0.04, zc - w / 2 - 0.12], [x + 0.05, yTop + 0.04, zc + w / 2 + 0.12], 0.08, Pal.timberDark);
  g.quad([x, yTop - len, zc + w / 2], [x, yTop - len, zc - w / 2], [x, yTop, zc - w / 2], [x, yTop, zc + w / 2], color, Surf.Cloth, true);
  g.quad([x + 0.01, yTop - len, zc + w / 2], [x + 0.01, yTop - len, zc - w / 2], [x + 0.01, yTop - len + 0.3, zc - w / 2], [x + 0.01, yTop - len + 0.3, zc + w / 2], Pal.gold, Surf.Cloth, true);
  discX(g, x + 0.03, yTop - 1.3, zc, 0.3, Pal.gold, 0.03);
}
