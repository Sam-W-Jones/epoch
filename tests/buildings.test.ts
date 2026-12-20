import type { BufferGeometry } from 'three';
import { describe, expect, it } from 'vitest';
import { LINEAGE_IDS, type BuildingDef, type BuildingId, type LevelDef } from '../src/data/buildings';
import { plotDistance, plotToWorld, type PlotDef } from '../src/data/map';
import { stageOf, type ModelSite } from '../src/kit/model';
import { HERITAGE_LIST } from '../src/data/heritages';
import { KITS } from '../src/kit/kits';

/**
 * Every building the game can raise has a model at every level, the model is
 * sound, and it fits the plots it can stand on.
 */
function attr(geometry: BufferGeometry, name: string): Float32Array {
  return geometry.getAttribute(name).array as Float32Array;
}

describe.each(HERITAGE_LIST.map((h) => ({ name: h.name, h })))('buildings of the $name', ({ h }) => {
  const MAP = h.map, BUILDINGS = h.buildings as Record<BuildingId, BuildingDef>, BUILDING_IDS = h.buildingIds;
  const levelDef = (id: BuildingId, level: number): LevelDef | undefined => h.level(id, level);
  const maxLevel = (id: BuildingId): number => h.maxLevel(id);
  const buildModel = KITS[h.id].building;
  const siteOf = (p: PlotDef): ModelSite => ({ w: p.w, d: p.d, length: p.length, gateZ: p.gateZ, water: MAP.waterY - MAP.heightAt(p.x, p.z) });
  /** One plot of the right kind for each building. */
  const home = (id: BuildingId): PlotDef => MAP.plots.find((p) => p.kind === BUILDINGS[id].kind) as PlotDef;
  const cases = BUILDING_IDS.flatMap((id) => Array.from({ length: maxLevel(id) }, (_, i) => ({ id, level: i + 1 })));
  /** Tall things: the monument and the towers among the legends. */
  const tall = (id: BuildingId): boolean => id === 'ziggurat' || id === 'tower' || id === 'beacon';

  it('has all ten lineages, named, and a model for each legend', () => {
    for (const id of LINEAGE_IDS) expect(BUILDINGS[id], id).toBeDefined();
    expect(h.legendIds.length).toBeGreaterThanOrEqual(3);
    for (const id of BUILDING_IDS) {
      const def = BUILDINGS[id];
      expect(def.id).toBe(id);
      expect(def.name.length, id).toBeGreaterThan(2);
      expect(def.many.length, id).toBeGreaterThan(2);
      expect(def.blurb.length, id).toBeGreaterThan(20);
      for (const level of def.levels) {
        expect(level.name.length, id).toBeGreaterThan(2);
        expect(level.adds.length, `${id} ${level.name}`).toBeGreaterThan(15);
      }
      if (def.legend) expect(def.aspect, id).toBeDefined();
    }
  });

  it.each(cases)('$id level $level is sound geometry', ({ id, level }) => {
    const plot = home(id);
    const m = buildModel(id, level, plot.seed, 0, siteOf(plot));
    const pos = attr(m.geometry, 'position'), nor = attr(m.geometry, 'normal'), surf = attr(m.geometry, 'aSurf'), part = attr(m.geometry, 'aPart');
    expect(pos.length).toBeGreaterThan(300);
    expect(pos.length % 9).toBe(0);
    for (let i = 0; i < pos.length; i++) expect(Number.isFinite(pos[i])).toBe(true);
    for (let i = 0; i < nor.length; i += 3) {
      const len = Math.hypot(nor[i] as number, nor[i + 1] as number, nor[i + 2] as number);
      expect(len).toBeGreaterThan(0.98);
      expect(len).toBeLessThan(1.02);
    }
    for (let i = 0; i < surf.length; i++) {
      expect(Number.isInteger(surf[i])).toBe(true);
      expect(surf[i]).toBeGreaterThanOrEqual(0);
      expect(surf[i]).toBeLessThanOrEqual(9);
    }
    // Built from nothing, every vertex belongs to an animated part.
    for (let i = 3; i < part.length; i += 4) {
      expect(part[i]).toBeGreaterThanOrEqual(0);
      expect(part[i]).toBeLessThan(1);
    }
    expect(m.partCount).toBeGreaterThan(3);
    expect(m.core.w).toBeGreaterThan(1);
    expect(m.core.d).toBeGreaterThan(1);
    expect(m.core.h).toBeGreaterThan(1);
    // Nothing is buried, and nothing towers absurdly.
    let minY = Infinity, maxY = -Infinity;
    for (let i = 1; i < pos.length; i += 3) {
      minY = Math.min(minY, pos[i] as number);
      maxY = Math.max(maxY, pos[i] as number);
    }
    expect(minY).toBeGreaterThan(-2.6);
    expect(maxY).toBeLessThan(tall(id) ? 16 : id === 'wall' || id === 'garden' ? 11 : 9);
    // A quarter of a million vertices would be a recipe gone wrong.
    expect(pos.length / 3).toBeLessThan(id === 'wall' ? 90000 : 40000);
  });

  it.each(cases.filter((c) => c.level > 1))('$id level $level animates only what is new, unless it is a rebuild', ({ id, level }) => {
    const plot = home(id);
    const upgraded = buildModel(id, level, plot.seed, level - 1, siteOf(plot));
    const whole = buildModel(id, level, plot.seed, 0, siteOf(plot));
    const part = attr(upgraded.geometry, 'aPart');
    let still = 0, moving = 0;
    for (let i = 3; i < part.length; i += 4) {
      if ((part[i] as number) < 0) still++;
      else moving++;
    }
    expect(moving).toBeGreaterThan(0);
    expect(attr(upgraded.geometry, 'position').length).toBe(attr(whole.geometry, 'position').length);
    const rebuild = !!levelDef(id, level)?.rebuild;
    if (id === 'wall' || rebuild) expect(still).toBe(0);
    else expect(still).toBeGreaterThan(0);
  });

  it('agrees with the data about which levels are rebuilds', () => {
    for (const id of BUILDING_IDS) {
      if (id === 'wall' || id === 'ziggurat') continue;
      for (let level = 2; level <= maxLevel(id); level++) {
        expect(!!levelDef(id, level)?.rebuild, `${id} ${level}`).toBe(stageOf(level) !== stageOf(level - 1));
      }
    }
  });

  it('gives the same building for the same seed and a different one for another', () => {
    const plot = home('house');
    const a = attr(buildModel('house', 3, 11, 0, siteOf(plot)).geometry, 'position');
    const b = attr(buildModel('house', 3, 11, 0, siteOf(plot)).geometry, 'position');
    const c = attr(buildModel('house', 3, 12, 0, siteOf(plot)).geometry, 'position');
    expect(Array.from(a)).toEqual(Array.from(b));
    expect(Array.from(a)).not.toEqual(Array.from(c));
  });

  const placements = MAP.plots.flatMap((plot) =>
    BUILDING_IDS.filter((id) => BUILDINGS[id].kind === plot.kind).flatMap((id) => Array.from({ length: maxLevel(id) }, (_, i) => ({ plot, id, level: i + 1 }))),
  );

  it('keeps the body of every building inside its plot', () => {
    for (const { plot, id, level } of placements) {
      const c = buildModel(id, level, plot.seed, 0, siteOf(plot)).core;
      for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) {
        const [x, z] = plotToWorld(plot, c.x + (sx * c.w) / 2, c.z + (sz * c.d) / 2);
        expect(plotDistance(plot, x, z), `${id} level ${level} on ${plot.id}`).toBeLessThan(0.35);
      }
    }
  });

  it('keeps every building, props and all, off its neighbours and out of the road', () => {
    for (const { plot, id, level } of placements) {
      const pos = attr(buildModel(id, level, plot.seed, 0, siteOf(plot)).geometry, 'position');
      // Jetties and boats are meant to reach out over the water, and the weir to cross it.
      const reach = id === 'weir' ? 15 : plot.kind === 'river' ? 14 : 2.0;
      let worst = -Infinity;
      for (let i = 0; i < pos.length; i += 3) {
        if ((pos[i + 1] as number) > 2.6) continue; // palm crowns and banners may overhang
        const [x, z] = plotToWorld(plot, pos[i] as number, pos[i + 2] as number);
        worst = Math.max(worst, plotDistance(plot, x, z));
      }
      expect(worst, `${id} level ${level} on ${plot.id} spills ${worst.toFixed(2)} m`).toBeLessThan(reach);
    }
  });
});
