import type { Color } from 'three';
import { Geo, Surf, type SurfId } from '../geo';
import { Pal, blend, tint } from '../palette';
import { discX, doorway, steps } from '../parts';
import type { BuildingModel } from '../model';

/**
 * The ziggurat, levels 1–3. Each level adds a terrace; the third crowns it
 * with a glazed shrine. The great stair faces +x.
 *
 * Earlier terraces are never re-animated: the monument only ever grows.
 */
export const ZIGGURAT_MAX_LEVEL = 3;

const RISE = 0.2;
const COPING = 0.18;

interface Terrace {
  cx: number;
  y: number;
  w: number;
  d: number;
  h: number;
  taper: number;
  color: Color;
  surf: SurfId;
  pilastersX: number;
  pilastersZ: number;
}

export function buildZiggurat(level: number, prevLevel = 0): BuildingModel {
  const g = new Geo();
  const fresh = (since: number): boolean => prevLevel < since;

  const t1: Terrace = { cx: 0, y: -0.4, w: 18, d: 16, h: 3.8, taper: 0.93, color: blend(Pal.mudbrick, Pal.firedBrick, 0.4), surf: Surf.Brick, pilastersX: 7, pilastersZ: 6 };
  const top1 = t1.y + t1.h + COPING;
  const t2: Terrace = { cx: -2.5, y: top1, w: 11, d: 10, h: 2.9, taper: 0.93, color: blend(Pal.firedBrick, Pal.redOchre, 0.55), surf: Surf.Brick, pilastersX: 5, pilastersZ: 4 };
  const top2 = t2.y + t2.h + COPING;
  const t3: Terrace = { cx: -4.3, y: top2, w: 6.2, d: 6.4, h: 2.5, taper: 0.94, color: Pal.plaster, surf: Surf.Plaster, pilastersX: 3, pilastersZ: 3 };
  const top3 = t3.y + t3.h + COPING;

  // ---- terrace 1, with the triple stair
  terrace(g, t1, fresh(1));
  const face1 = t1.cx + t1.w / 2;
  const stairCol = tint(t1.color, 1.05);
  // Landing where the three flights meet.
  g.part(() => g.box(face1 + 0.55, t1.y, 0, 2.7, top1 - t1.y, 5.8, stairCol, { surf: Surf.Brick, grime: 1 }), fresh(1));
  g.part(() => flight(g, face1 + 1.85, t1.y, 0, 3.2, 0.36, top1, stairCol), fresh(1));
  for (const s of [-1, 1]) {
    g.part(() => {
      g.at(face1 + 0.25, 0, s * 2.85, (-s * Math.PI) / 2, () => {
        const run = steps(g, 0, t1.y, 0, 2.2, RISE, 0.3, top1, stairCol);
        // Cheek wall on the outer side. Local z points away from +x when s = 1.
        const zOut = -s * 1.1, zOut2 = -s * 1.5;
        g.extrude(wedge(0, run + 0.3, t1.y, top1, 0.5), Math.min(zOut, zOut2), Math.max(zOut, zOut2), tint(stairCol, 0.97), { surf: Surf.Brick, grime: 0.8 });
      });
    }, fresh(1));
  }
  g.part(() => {
    // Fire bowls on pylons at the stair head.
    for (const s of [-1, 1]) {
      g.box(face1 + 1.4, top1, s * 2.2, 0.8, 1.5, 0.8, tint(t1.color, 1.08), { surf: Surf.Brick, taper: 0.85, grime: 0.6 });
      g.cyl(face1 + 1.4, top1 + 1.5, s * 2.2, 0.2, 0.42, 0.22, 8, Pal.bronze, { surf: Surf.Glazed });
      g.cyl(face1 + 1.4, top1 + 1.68, s * 2.2, 0.3, 0, 0.6, 6, Pal.fire, { surf: Surf.Fire, noCaps: true });
    }
  }, fresh(1));

  if (level === 1) {
    // Until the second terrace rises, an open-air altar stands on the first.
    g.part(() => {
      g.box(-2.5, top1, 0, 2.6, 0.5, 3.4, tint(t1.color, 1.06), { surf: Surf.Brick });
      g.box(-2.5, top1 + 0.5, 0, 1.5, 1.1, 1.9, Pal.plaster, { surf: Surf.Plaster, taper: 0.9, grime: 0.5 });
      g.cyl(-2.5, top1 + 1.6, 0, 0.3, 0.5, 0.2, 8, Pal.bronze, { surf: Surf.Glazed });
      g.cyl(-2.5, top1 + 1.76, 0, 0.36, 0, 0.7, 6, Pal.fire, { surf: Surf.Fire, noCaps: true });
      for (const s of [-1, 1]) standard(g, -0.6, top1, s * 2.6);
    }, fresh(1));
  }

  // ---- terrace 2
  if (level >= 2) {
    terrace(g, t2, fresh(2));
    const edge = t2.cx + (t2.w / 2) * t2.taper;
    g.part(() => flight(g, edge - 0.3, t2.y, 0, 2.6, 0.3, top2, tint(t2.color, 1.06)), fresh(2));
    if (level === 2) {
      g.part(() => {
        g.box(t2.cx - 0.6, top2, 0, 1.4, 1.0, 1.8, Pal.plaster, { surf: Surf.Plaster, taper: 0.9, grime: 0.5 });
        g.cyl(t2.cx - 0.6, top2 + 1.0, 0, 0.28, 0.46, 0.2, 8, Pal.bronze, { surf: Surf.Glazed });
        g.cyl(t2.cx - 0.6, top2 + 1.16, 0, 0.34, 0, 0.65, 6, Pal.fire, { surf: Surf.Fire, noCaps: true });
        for (const s of [-1, 1]) standard(g, t2.cx + 2.2, top2, s * 2.0);
      }, fresh(2));
    }
  }

  // ---- terrace 3 and the shrine
  if (level >= 3) {
    terrace(g, t3, fresh(3));
    const edge = t3.cx + (t3.w / 2) * t3.taper;
    g.part(() => flight(g, edge - 0.3, t3.y, 0, 2.1, 0.26, top3, tint(t3.color, 0.97), Surf.Plaster), fresh(3));

    const sx = t3.cx - 0.45, sw = 3.3, sd = 4.3, sh = 2.9;
    g.part(() => g.box(sx, top3, 0, sw, sh, sd, Pal.lapis, { taper: 0.96, surf: Surf.Glazed, grime: 0.5 }), fresh(3));
    g.part(() => {
      g.box(sx, top3 + sh - 0.75, 0, sw * 0.97 + 0.08, 0.22, sd * 0.97 + 0.08, Pal.gold, { surf: Surf.Glazed });
      g.box(sx, top3 + sh, 0, sw * 0.96 + 0.3, 0.26, sd * 0.96 + 0.3, Pal.lapisLight, { surf: Surf.Glazed });
      // Horned corners.
      for (const a of [-1, 1]) for (const b of [-1, 1]) {
        g.box(sx + a * (sw * 0.48), top3 + sh + 0.26, b * (sd * 0.48), 0.42, 0.7, 0.42, Pal.gold, { surf: Surf.Glazed, taper: 0.35 });
      }
    }, fresh(3));
    g.part(() => doorway(g, sx + (sw / 2) * 0.98, top3 + 0.02, 0, '+x', 1.0, 2.0, { frame: Pal.gold }), fresh(3));
    g.part(() => {
      for (const s of [-1, 1]) standard(g, edge - 0.6, top3, s * 1.7);
    }, fresh(3));
  }

  const core = level <= 1
    ? { x: 0.6, z: 0, w: 20.5, d: 17, h: top1 + 0.4 }
    : level === 2
      ? { x: t2.cx, z: 0, w: t2.w + 0.9, d: t2.d + 0.9, h: t2.h + 0.6, y: t2.y }
      : { x: t3.cx, z: 0, w: t3.w + 0.9, d: t3.d + 0.9, h: t3.h + 3.6, y: t3.y };
  return { geometry: g.build(), core, partCount: g.partCount };
}

/** One battered terrace with pilasters on every face and a coping on top. */
function terrace(g: Geo, t: Terrace, animated: boolean): void {
  g.part(() => g.box(t.cx, t.y, 0, t.w, t.h, t.d, t.color, { taper: t.taper, surf: t.surf, grime: 1 }), animated);
  const light = tint(t.color, 1.05);
  const proud = 0.56; // total extra width; each pilaster stands 0.28 off the face
  g.part(() => {
    const span = t.w - 3.0;
    for (let i = 0; i < t.pilastersX; i++) {
      const x = t.cx - span / 2 + (span * i) / Math.max(1, t.pilastersX - 1);
      g.box(x, t.y, 0, 1.0, t.h - 0.1, t.d + proud, light, { taper: [1, (t.d * t.taper + proud) / (t.d + proud)], surf: t.surf, grime: 1 });
    }
  }, animated);
  g.part(() => {
    const span = t.d - 3.0;
    for (let i = 0; i < t.pilastersZ; i++) {
      const z = -span / 2 + (span * i) / Math.max(1, t.pilastersZ - 1);
      g.box(t.cx, t.y, z, t.w + proud, t.h - 0.1, 1.0, light, { taper: [(t.w * t.taper + proud) / (t.w + proud), 1], surf: t.surf, grime: 1 });
    }
  }, animated);
  g.part(() => g.box(t.cx, t.y + t.h - 0.04, 0, t.w * t.taper + 0.34, COPING + 0.04, t.d * t.taper + 0.34, tint(t.color, 1.1), { surf: t.surf }), animated);
}

/** A straight flight descending toward +x from xTop, with cheek walls. */
function flight(g: Geo, xTop: number, yBase: number, zc: number, width: number, tread: number, yTop: number, color: Color, surf: SurfId = Surf.Brick): void {
  const run = steps(g, xTop, yBase, zc, width, RISE, tread, yTop, color, surf);
  for (const s of [-1, 1]) {
    const z0 = zc + s * (width / 2), z1 = zc + s * (width / 2 + 0.45);
    g.extrude(wedge(xTop, xTop + run + 0.3, yBase, yTop, 0.5), Math.min(z0, z1), Math.max(z0, z1), tint(color, 0.97), { surf, grime: 0.8 });
  }
}

/** Side profile of a stair cheek wall, counter-clockwise seen from +z. */
function wedge(xTop: number, xFoot: number, yBase: number, yTop: number, lip: number): [number, number][] {
  return [[xTop, yBase], [xFoot, yBase], [xFoot, yBase + lip], [xTop, yTop + lip]];
}

/** A cult standard: a tall pole carrying a gold disc. */
function standard(g: Geo, x: number, y: number, z: number): void {
  g.strut([x, y, z], [x, y + 3.0, z], 0.1, Pal.timberDark);
  discX(g, x, y + 3.3, z, 0.36, Pal.gold);
  g.box(x, y + 2.3, z, 0.06, 0.6, 0.5, Pal.madder, { surf: Surf.Cloth });
}
