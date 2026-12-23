import type { Color } from 'three';
import { Rng } from '../../core/rng';
import { Geo, Surf } from '../geo';
import { Pal, blend, tint, vary } from '../palette';
import { banner, discZ, doorway, fireBowl, jar, jarCluster, merlons, palm, parapet, steps, wattleFence } from '../parts';
import { freshness, stageOf, type BuildingModel, type Fresh } from '../model';

/**
 * The shrine, levels 1–4.
 *
 *   1  reed sanctuary, ring-post standards, altar     (stage A)
 *   2  + fenced court, offering jars, banners         (stage A, adorned)
 *   3  plastered temple on a platform, niched front   (stage B)
 *   4  + walled forecourt, gilded horns, fire bowls   (stage B, adorned)
 */
export function buildShrine(level: number, seed: number, prevLevel = 0): BuildingModel {
  const g = new Geo();
  const rng = new Rng(seed);
  const fresh = freshness(level, prevLevel);
  const stage = stageOf(level);
  const core = stage === 0 ? sanctuary(g, rng, level, fresh) : temple(g, rng, level, fresh);
  const fire: [number, number, number] = stage === 0 ? [0, 1.15, 2.5] : [0, 2.3, 1.25];
  return { geometry: g.build(), core, partCount: g.partCount, smoke: [fire], lamp: [fire[0], fire[1] + 0.4, fire[2] + 0.4] };
}

/** A mudbrick altar with a fire burning on it. */
function altar(g: Geo, x: number, y: number, z: number): void {
  g.box(x, y, z, 1.15, 0.72, 0.8, Pal.mudbrick, { surf: Surf.Brick, taper: 0.94, grime: 0.8 });
  g.box(x, y + 0.72, z, 1.2, 0.1, 0.86, Pal.plaster, { surf: Surf.Plaster });
  g.cyl(x, y + 0.82, z, 0.3, 0.36, 0.1, 8, Pal.bitumen);
  g.cyl(x, y + 0.9, z, 0.24, 0, 0.5, 6, Pal.fire, { surf: Surf.Fire, noCaps: true });
}

// ---------------------------------------------------------------- stage A

function sanctuary(g: Geo, rng: Rng, level: number, fresh: Fresh): BuildingModel['core'] {
  const W = 3.0, L = 4.0, H = 3.25;
  const cz = -1.7;
  const reedCol = vary(Pal.reed, 0.08, rng.next());
  const streamer: Color = rng.pick([Pal.madder, Pal.lapis]);
  const z1 = cz + L / 2;
  const arch = (scale: number): [number, number][] => {
    const pts: [number, number][] = [];
    for (let i = 0; i <= 10; i++) {
      const a = (Math.PI * i) / 10;
      // Taller and more pointed than a house: a place set apart.
      pts.push([Math.cos(a) * (W / 2) * scale, Math.pow(Math.sin(a), 0.65) * H * scale]);
    }
    return pts;
  };
  g.at(0, 0, cz, 0, () => {
    g.part(() => g.extrude(arch(1), -L / 2, L / 2, reedCol, { surf: Surf.Reed, grime: 0.7 }), fresh(1));
    for (let k = 0; k < 4; k++) {
      const zr = -L / 2 + (L * k) / 3;
      g.part(() => g.extrude(arch(1.05), zr - 0.1, zr + 0.1, Pal.reedDark, { surf: Surf.Reed, grime: 0.5 }), fresh(1));
    }
  });
  g.part(() => {
    g.box(0, 0, z1 + 0.1, 0.95, 1.9, 0.08, Pal.glow, { surf: Surf.Glow });
    g.box(0, 1.9, z1 + 0.11, 1.3, 0.15, 0.12, Pal.reedDark, { surf: Surf.Reed });
    g.box(0, 2.2, z1 + 0.1, 0.5, 0.5, 0.07, Pal.doorDark, { taper: [0.3, 1] });
    g.box(0, 0, z1 + 0.9, 1.6, 0.035, 1.3, tint(Pal.reed, 1.06), { surf: Surf.Reed });
  }, fresh(1));
  // Ring-post standards: tall reed bundles, looped at the top, with a streamer.
  for (const s of [-1, 1]) {
    g.part(() => {
      const x = s * 1.35, z = z1 + 0.35, h = 4.5;
      g.cyl(x, 0, z, 0.17, 0.1, h, 6, tint(reedCol, 0.94), { surf: Surf.Reed, grime: 0.6 });
      for (const t of [0.3, 0.6, 0.85]) g.cyl(x, h * t, z, 0.17 - 0.06 * t, 0.17 - 0.06 * t, 0.08, 6, Pal.reedDark, { surf: Surf.Reed, noCaps: true });
      discZ(g, x + s * 0.16, h + 0.12, z, 0.3, reedCol, 0.12, Surf.Reed);
      discZ(g, x + s * 0.16, h + 0.12, z + 0.07, 0.13, Pal.doorDark, 0.02, Surf.Plain);
      g.quad([x + s * 0.3, h - 1.25, z], [x + s * 0.55, h - 1.1, z], [x + s * 0.45, h - 0.05, z], [x + s * 0.3, h - 0.05, z], streamer, Surf.Cloth, true);
    }, fresh(1));
  }
  g.part(() => altar(g, 0, 0, 2.5), fresh(1));
  g.part(() => {
    jar(g, -0.95, 0, 2.6, 1.2, rng, 'amphora');
    jar(g, 0.95, 0, 2.7, 1.0, rng, 'bowl');
  }, fresh(1));

  if (level >= 2) {
    const more = rng.fork(3);
    g.part(() => wattleFence(g, [-4.4, 4.4], [-1.3, 4.4], 0, 0.95, more), fresh(2));
    g.part(() => wattleFence(g, [1.3, 4.4], [4.4, 4.4], 0, 0.95, more), fresh(2));
    g.part(() => wattleFence(g, [4.4, 4.4], [4.4, -3.6], 0, 0.95, more), fresh(2));
    g.part(() => wattleFence(g, [-4.4, 4.4], [-4.4, -3.6], 0, 0.95, more), fresh(2));
    g.part(() => banner(g, -1.45, 0, 4.4, 3.7, Pal.lapis), fresh(2));
    g.part(() => banner(g, 1.45, 0, 4.4, 3.7, Pal.madder), fresh(2));
    // An offering table.
    g.part(() => {
      g.box(2.7, 0.55, 1.6, 1.5, 0.08, 0.75, Pal.timberLight, { surf: Surf.Wood });
      for (const s of [-1, 1]) g.box(2.7 + s * 0.6, 0, 1.6, 0.1, 0.55, 0.65, Pal.timber, { surf: Surf.Wood });
      jar(g, 2.3, 0.63, 1.6, 0.8, more, 'bowl');
      jar(g, 2.75, 0.63, 1.55, 0.7, more, 'jar');
      g.box(3.15, 0.63, 1.6, 0.3, 0.12, 0.3, Pal.saffron, { surf: Surf.Cloth });
    }, fresh(2));
    g.part(() => jarCluster(g, -2.8, 0, 2.0, 5, more), fresh(2));
    g.part(() => palm(g, 3.3, 0, -2.6, more.range(3.6, 4.4), more), fresh(2));
  }
  return { x: 0, z: cz, w: W + 0.8, d: L + 0.8, h: H + 0.2 };
}

// ---------------------------------------------------------------- stage B

function temple(g: Geo, rng: Rng, level: number, fresh: Fresh): BuildingModel['core'] {
  const base = blend(Pal.mudbrick, Pal.firedBrick, 0.3);
  const plaster = vary(Pal.plaster, 0.04, rng.next());
  const accent: Color = rng.pick([Pal.lapis, Pal.redOchre]);
  const pw = 7.2, pd = 6.2, pz = -0.9, top = 1.02;
  const pFront = pz + (pd / 2) * 0.96;

  // The platform lifts the god's house above the street.
  g.part(() => g.box(0, -0.3, pz, pw, top + 0.2, pd, base, { taper: 0.96, surf: Surf.Brick, grime: 1 }), fresh(3));
  g.part(() => g.box(0, top - 0.1, pz, pw * 0.96 + 0.12, 0.12, pd * 0.96 + 0.12, Pal.limestone, { surf: Surf.Stone }), fresh(3));
  g.part(() => {
    g.at(0, 0, pFront - 0.02, -Math.PI / 2, () => steps(g, 0, 0, 0, 2.4, 0.17, 0.34, top, tint(base, 1.06)));
    for (const s of [-1, 1]) g.box(s * 1.38, 0, pFront + 1.0, 0.34, 0.62, 2.1, tint(base, 0.96), { surf: Surf.Brick, taper: [1, 0.9], grime: 0.8 });
  }, fresh(3));

  // The cella: whitewashed, its walls broken into niches and buttresses.
  const cw = 4.8, cd = 3.6, ch = 3.3, cz = -1.5;
  const cFront = cz + (cd / 2) * 0.975, cRight = (cw / 2) * 0.975;
  const roofY = top + ch;
  g.part(() => g.box(0, top, cz, cw, ch, cd, plaster, { taper: 0.975, surf: Surf.Plaster, grime: 0.45 }), fresh(3));
  g.part(() => {
    for (const x of [-2.05, -1.25, 1.25, 2.05]) g.box(x, top, cFront + 0.06, 0.44, ch - 0.6, 0.18, tint(plaster, 1.03), { surf: Surf.Plaster, grime: 0.3 });
    for (const z of [cz - 1.1, cz, cz + 1.1]) g.box(cRight + 0.05, top, z, 0.18, ch - 0.6, 0.44, tint(plaster, 1.03), { surf: Surf.Plaster, grime: 0.3 });
  }, fresh(3));
  g.part(() => g.box(0, roofY - 0.58, cz, cw * 0.975 + 0.1, 0.3, cd * 0.975 + 0.1, accent, { surf: Surf.Plaster }), fresh(3));
  g.part(() => doorway(g, 0, top + 0.03, cFront + 0.04, '+z', 1.15, 2.25, { frame: Pal.timberDark }), fresh(3));
  g.part(() => {
    const rw = cw * 0.975, rd = cd * 0.975;
    g.box(0, roofY, cz, rw - 0.5, 0.05, rd - 0.5, Pal.roofMud);
    parapet(g, 0, roofY, cz, rw, rd, 0.3, 0.26, tint(plaster, 0.97), Surf.Plaster);
    const m = { width: 0.4, gap: 0.3, height: 0.32, depth: 0.26, color: tint(plaster, 0.97), surf: Surf.Plaster };
    merlons(g, 'x', -rw / 2, rw / 2, cz + rd / 2 - 0.13, roofY + 0.3, m);
    merlons(g, 'z', cz - rd / 2, cz + rd / 2, rw / 2 - 0.13, roofY + 0.3, m);
  }, fresh(3));
  g.part(() => altar(g, 0, top, 1.25), fresh(3));
  g.part(() => {
    jar(g, -2.7, top, 1.5, 1.3, rng, 'amphora');
    jar(g, 2.7, top, 1.5, 1.3, rng, 'amphora');
  }, fresh(3));

  if (level >= 4) {
    const more = rng.fork(4);
    // Forecourt wall and gate piers.
    const cwx = 4.6, wz = 4.72, wallCol = tint(plaster, 0.94);
    g.part(() => g.box((-cwx - 1.7) / 2, 0, wz, cwx - 1.7, 1.5, 0.34, wallCol, { surf: Surf.Plaster, grime: 0.7, taper: [1, 0.85] }), fresh(4));
    g.part(() => g.box((cwx + 1.7) / 2, 0, wz, cwx - 1.7, 1.5, 0.34, wallCol, { surf: Surf.Plaster, grime: 0.7, taper: [1, 0.85] }), fresh(4));
    g.part(() => g.box(cwx - 0.17, 0, (wz - 0.6) / 2 + 0.0, 0.34, 1.5, wz + 0.6, wallCol, { surf: Surf.Plaster, grime: 0.7, taper: [0.85, 1] }), fresh(4));
    g.part(() => g.box(-cwx + 0.17, 0, (wz - 0.6) / 2 + 0.0, 0.34, 1.5, wz + 0.6, wallCol, { surf: Surf.Plaster, grime: 0.7, taper: [0.85, 1] }), fresh(4));
    for (const s of [-1, 1]) {
      g.part(() => {
        g.box(s * 1.7, 0, wz, 0.56, 2.2, 0.56, wallCol, { surf: Surf.Plaster, grime: 0.6, taper: 0.92 });
        g.box(s * 1.7, 2.2, wz, 0.66, 0.2, 0.66, accent, { surf: Surf.Plaster });
      }, fresh(4));
    }
    // Horns of gold on the roof, and the god's sign over the door.
    g.part(() => {
      const rw = cw * 0.975, rd = cd * 0.975;
      for (const s of [-1, 1]) {
        g.cyl(s * (rw / 2 - 0.2), roofY + 0.62, cz + rd / 2 - 0.2, 0.13, 0, 0.62, 6, Pal.gold, { surf: Surf.Glazed, noCaps: true });
        g.cyl(s * (rw / 2 - 0.2), roofY + 0.62, cz - rd / 2 + 0.2, 0.13, 0, 0.62, 6, Pal.gold, { surf: Surf.Glazed, noCaps: true });
      }
      discZ(g, 0, top + 2.78, cFront + 0.12, 0.3, Pal.gold);
    }, fresh(4));
    g.part(() => fireBowl(g, -2.1, 0, 3.6, 1.15), fresh(4));
    g.part(() => fireBowl(g, 2.1, 0, 3.6, 1.15), fresh(4));
    g.part(() => banner(g, -3.0, top, 1.7, 3.8, accent === Pal.lapis ? Pal.lapis : Pal.madder), fresh(4));
    g.part(() => banner(g, 3.0, top, 1.7, 3.8, accent === Pal.lapis ? Pal.lapis : Pal.madder), fresh(4));
    g.part(() => palm(g, -3.5, 0, 3.0, more.range(3.4, 4.2), more), fresh(4));
    g.part(() => palm(g, 3.5, 0, 2.7, more.range(3.4, 4.2), more), fresh(4));
  }
  return { x: 0, z: pz, w: pw + 0.5, d: pd + 0.5, h: roofY + 0.5 };
}
