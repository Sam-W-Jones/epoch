import type { BufferGeometry } from 'three';
import { describe, expect, it } from 'vitest';
import { Geo } from '../src/kit/geo';
import { HOUSE_MAX_LEVEL, buildHouse, houseStage } from '../src/kit/buildings/house';
import type { BuildingModel } from '../src/kit/buildings/model';
import { buildScaffold } from '../src/kit/buildings/scaffold';
import { WALL_MAX_TIER, buildWall } from '../src/kit/buildings/wall';
import { ZIGGURAT_MAX_LEVEL, buildZiggurat } from '../src/kit/buildings/ziggurat';
import { Pal } from '../src/kit/palette';

function attr(g: BufferGeometry, name: string): ArrayLike<number> {
  const a = g.getAttribute(name);
  expect(a, `attribute ${name}`).toBeDefined();
  return a.array;
}

/** Everything the kit material and the construction animation rely on. */
function expectSoundGeometry(g: BufferGeometry): void {
  const pos = attr(g, 'position'), nor = attr(g, 'normal'), col = attr(g, 'color');
  const surf = attr(g, 'aSurf'), part = attr(g, 'aPart');
  const verts = pos.length / 3;

  expect(verts).toBeGreaterThan(0);
  expect(verts % 3, 'whole triangles').toBe(0);
  expect(nor.length).toBe(verts * 3);
  expect(col.length).toBe(verts * 3);
  expect(surf.length).toBe(verts);
  expect(part.length).toBe(verts * 4);

  let badPos = 0, badNormal = 0, badColour = 0, badSurf = 0, badPart = 0;
  for (let i = 0; i < verts; i++) {
    const x = pos[i * 3] as number, y = pos[i * 3 + 1] as number, z = pos[i * 3 + 2] as number;
    if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) badPos++;
    const len = Math.hypot(nor[i * 3] as number, nor[i * 3 + 1] as number, nor[i * 3 + 2] as number);
    if (!(Math.abs(len - 1) < 1e-3)) badNormal++;
    for (let c = 0; c < 3; c++) {
      const v = col[i * 3 + c] as number;
      if (!(v >= 0 && v <= 1.5)) badColour++;
    }
    const s = surf[i] as number;
    if (!(Number.isInteger(s) && s >= 0 && s <= 9)) badSurf++;
    const order = part[i * 4 + 3] as number;
    if (!(order === -1 || (order >= 0 && order < 1))) badPart++;
    if (!Number.isFinite(part[i * 4] as number) || !Number.isFinite(part[i * 4 + 1] as number) || !Number.isFinite(part[i * 4 + 2] as number)) badPart++;
  }
  expect(badPos, 'non-finite positions').toBe(0);
  expect(badNormal, 'normals that are not unit length').toBe(0);
  expect(badColour, 'colours out of range').toBe(0);
  expect(badSurf, 'unknown surface ids').toBe(0);
  expect(badPart, 'bad construction-part data').toBe(0);
}

function expectSoundModel(m: BuildingModel): void {
  expectSoundGeometry(m.geometry);
  expect(m.core.w).toBeGreaterThan(0);
  expect(m.core.d).toBeGreaterThan(0);
  expect(m.core.h).toBeGreaterThan(0);
  // The scaffold box should sit inside the model, not off to one side.
  const box = m.geometry.boundingBox;
  expect(box).not.toBeNull();
  if (box) {
    expect(m.core.x).toBeGreaterThanOrEqual(box.min.x);
    expect(m.core.x).toBeLessThanOrEqual(box.max.x);
    expect(m.core.z).toBeGreaterThanOrEqual(box.min.z);
    expect(m.core.z).toBeLessThanOrEqual(box.max.z);
    expect((m.core.y ?? 0) + m.core.h).toBeLessThanOrEqual(box.max.y + 2);
  }
}

function animatedVertices(g: BufferGeometry): number {
  const part = attr(g, 'aPart');
  let n = 0;
  for (let i = 3; i < part.length; i += 4) if ((part[i] as number) >= 0) n++;
  return n;
}

describe('Geo', () => {
  it('emits outward-facing boxes', () => {
    const g = new Geo().box(0, 0, 0, 2, 2, 2, Pal.mudbrick).build();
    const pos = attr(g, 'position'), nor = attr(g, 'normal');
    expectSoundGeometry(g);
    // Every normal points away from the box centre (0, 1, 0).
    for (let i = 0; i < pos.length; i += 3) {
      const dot = (pos[i] as number) * (nor[i] as number) + ((pos[i + 1] as number) - 1) * (nor[i + 1] as number) + (pos[i + 2] as number) * (nor[i + 2] as number);
      expect(dot).toBeGreaterThan(0);
    }
  });

  it('numbers construction parts in declaration order', () => {
    const geo = new Geo();
    geo.part(() => geo.box(0, 0, 0, 1, 1, 1, Pal.mudbrick), false);
    geo.part(() => geo.box(3, 0, 0, 1, 1, 1, Pal.mudbrick));
    geo.part(() => geo.box(6, 2, 0, 1, 1, 1, Pal.mudbrick));
    expect(geo.partCount).toBe(2);
    const part = attr(geo.build(), 'aPart');
    const perBox = part.length / 4 / 3;
    expect(part[3]).toBe(-1);
    expect(part[perBox * 4 + 3]).toBe(0);
    expect(part[perBox * 8 + 3]).toBeCloseTo(0.5);
    // The pivot is the bottom centre of the part.
    expect(part[perBox * 8]).toBeCloseTo(6);
    expect(part[perBox * 8 + 1]).toBeCloseTo(2);
  });
});

describe('house recipe', () => {
  for (let level = 1; level <= HOUSE_MAX_LEVEL; level++) {
    it(`builds level ${level}`, () => {
      const m = buildHouse(level, 11);
      expectSoundModel(m);
      expect(m.partCount).toBeGreaterThan(3);
    });
  }

  it('is deterministic per seed and varies between seeds', () => {
    const a = attr(buildHouse(3, 23).geometry, 'position');
    const b = attr(buildHouse(3, 23).geometry, 'position');
    const c = attr(buildHouse(3, 24).geometry, 'position');
    expect(Array.from(a)).toEqual(Array.from(b));
    expect(Array.from(a)).not.toEqual(Array.from(c));
  });

  it('never shrinks, and each rebuild is visibly bigger', () => {
    let lastArea = 0, lastTop = 0;
    for (let level = 1; level <= HOUSE_MAX_LEVEL; level++) {
      const m = buildHouse(level, 11);
      const area = m.core.w * m.core.d, top = m.geometry.boundingBox?.max.y ?? 0;
      expect(area, `footprint at level ${level}`).toBeGreaterThanOrEqual(lastArea);
      expect(top, `height at level ${level}`).toBeGreaterThanOrEqual(lastTop);
      if (level > 1 && houseStage(level) !== houseStage(level - 1)) {
        expect(area, `rebuild at level ${level}`).toBeGreaterThan(lastArea * 1.2);
      }
      lastArea = area;
      lastTop = top;
    }
  });

  it('animates only what is new when a level adds to the same building', () => {
    for (let level = 2; level <= HOUSE_MAX_LEVEL; level++) {
      if (houseStage(level) !== houseStage(level - 1)) continue;
      const whole = buildHouse(level, 11), added = buildHouse(level, 11, level - 1);
      expect(attr(added.geometry, 'position').length).toBe(attr(whole.geometry, 'position').length);
      const moving = animatedVertices(added.geometry);
      expect(moving, `level ${level} adds something`).toBeGreaterThan(0);
      expect(moving).toBeLessThan(animatedVertices(whole.geometry));
    }
  });
});

describe('ziggurat recipe', () => {
  for (let level = 1; level <= ZIGGURAT_MAX_LEVEL; level++) {
    it(`builds level ${level}`, () => {
      const m = buildZiggurat(level);
      expectSoundModel(m);
      const box = m.geometry.boundingBox;
      // Each terrace makes it taller.
      if (level > 1 && box) expect(box.max.y).toBeGreaterThan(buildZiggurat(level - 1).geometry.boundingBox?.max.y ?? Infinity);
    });
  }

  it('keeps the standing terraces still while a new one rises', () => {
    for (let level = 2; level <= ZIGGURAT_MAX_LEVEL; level++) {
      const added = buildZiggurat(level, level - 1);
      const moving = animatedVertices(added.geometry);
      expect(moving).toBeGreaterThan(0);
      expect(moving).toBeLessThan(animatedVertices(buildZiggurat(level).geometry));
    }
  });
});

describe('wall recipe', () => {
  for (let tier = 1; tier <= WALL_MAX_TIER; tier++) {
    it(`builds tier ${tier} with a gap for the gate`, () => {
      const m = buildWall(tier, 39, 3.5, 401);
      expectSoundModel(m);
      const box = m.geometry.boundingBox;
      if (box) expect(box.max.z - box.min.z).toBeGreaterThan(36);
    });
  }
});

describe('scaffold recipe', () => {
  it('wraps boxes of any size', () => {
    for (const [w, d, h] of [[3, 3, 2], [8, 6, 5], [4, 39, 7], [18, 16, 4]] as const) {
      const g = buildScaffold(w, d, h, 7);
      expectSoundGeometry(g);
      const box = g.boundingBox;
      expect(box).not.toBeNull();
      if (box) {
        expect(box.max.x - box.min.x).toBeGreaterThan(w);
        expect(box.max.z - box.min.z).toBeGreaterThan(d);
      }
    }
  });
});
