import type { BufferGeometry } from 'three';
import { describe, expect, it } from 'vitest';
import { BUILDING_IDS as EVERY_BUILDING, type BuildingId, type PlotKind } from '../src/data/buildings';
import { GROUND, underOf } from '../src/data/ground';
import { HERITAGE_LIST } from '../src/data/heritages';
import { plotDistance, plotToWorld, worldToPlot, workGap, type PlotDef } from '../src/data/map';
import { SEATS as AEGEAN_SEATS } from '../src/kit/aegean/seats';
import { KITS } from '../src/kit/kits';
import type { ModelSite } from '../src/kit/model';
import { DECK, DECK_SIDE, LIFT, type SeatTable } from '../src/kit/seat';
import { SEATS as TWO_RIVERS_SEATS } from '../src/kit/two-rivers/seats';

/**
 * The contract of the open city's fit (R2, sub-stage 2): whatever the ground table lets stand on a site fits it.
 * A pair is a building and a site. At home (its own kind of ground) a building is held to the two rules
 * tests/buildings.test.ts holds; away from home it must also land on nothing; on a deck, nothing may hang
 * off the deck; a farm off a field stays within 0.45 m of its site.
 *
 * The kits' seats (`SEATS` of each people) are for pairs the table allows, away from home.
 */

/** Where each people's kit seats a building on ground that is not its own. */
const SEATS: Readonly<Record<string, SeatTable>> = { 'two-rivers': TWO_RIVERS_SEATS, aegean: AEGEAN_SEATS };

const KIND_SET: Readonly<Record<PlotKind, true>> = { lot: true, field: true, river: true, grove: true, clay: true, wall: true, monument: true };
const KINDS = Object.keys(KIND_SET) as PlotKind[];
/** The four buildings of the town that a platform over the water carries. */
const DECKED_ON_BANK: readonly BuildingId[] = ['house', 'storehouse', 'shrine', 'market'];
/** How many failures a message lists before it says how many more there were. */
const SHOWN = 30;
const SLOW = 60_000;

function attr(geometry: BufferGeometry, name: string): Float32Array {
  return geometry.getAttribute(name).array as Float32Array;
}
const f2 = (n: number): string => n.toFixed(2);
const show = (failures: string[]): string[] => (failures.length > SHOWN ? [...failures.slice(0, SHOWN), `... and ${failures.length - SHOWN} more`] : failures);

/** Signed distance from a point in the plot's own frame to the plot's rectangle: negative inside. */
function rectGap(p: PlotDef, x: number, z: number): number {
  const ax = Math.abs(x - p.cx) - p.w / 2, az = Math.abs(z - p.cz) - p.d / 2;
  if (ax <= 0 && az <= 0) return Math.max(ax, az);
  return Math.hypot(Math.max(ax, 0), Math.max(az, 0));
}
/** The same to the rectangle a deck's reach covers beyond the plot's front edge: DECK_SIDE wider than the plot on each side, DECK long. */
function reachGap(p: PlotDef, x: number, z: number): number {
  const ax = Math.abs(x - p.cx) - (p.w / 2 + DECK_SIDE), az = Math.abs(z - (p.cz + p.d / 2 + DECK / 2)) - DECK / 2;
  if (ax <= 0 && az <= 0) return Math.max(ax, az);
  return Math.hypot(Math.max(ax, 0), Math.max(az, 0));
}
/** How far a point is outside the ground a pair stands on: the rectangle, and for a deck the deck's reach as well. */
const groundGap = (p: PlotDef, deck: boolean, x: number, z: number): number => (deck ? Math.min(rectGap(p, x, z), reachGap(p, x, z)) : rectGap(p, x, z));

describe.each(HERITAGE_LIST.map((h) => ({ name: h.name, h })))('ground, $name', ({ h }) => {
  const map = h.map, kit = KITS[h.id];
  const siteOf = (p: PlotDef): ModelSite => ({ w: p.w, d: p.d, length: p.length, gateZ: p.gateZ, water: map.waterY - map.heightAt(p.x, p.z), ground: p.kind, cx: p.cx, cz: p.cz });
  const standing = (p: PlotDef): BuildingId[] => h.buildingIds.filter((id) => typeof GROUND[id][p.kind] === 'number');
  const isHome = (id: BuildingId, p: PlotDef): boolean => h.buildings[id]!.kind === p.kind;
  const sites = map.plots.map((p) => ({ name: p.id, p }));
  const banks = sites.filter(({ p }) => p.kind === 'river');

  /**
   * Every rule one pair is held to, as the failures it has: each names the people, the building, the level, the site,
   * the rule, the distance, and the worst vertex with the pivot of its part (the first three figures of aPart there),
   * all in the model's frame.
   */
  function fit(p: PlotDef, id: BuildingId, level: number): string[] {
    const home = isHome(id, p), under = underOf(id, p.kind), deck = under === 'deck';
    const model = kit.building(id, level, p.seed, 0, siteOf(p));
    const pos = attr(model.geometry, 'position'), part = attr(model.geometry, 'aPart');
    const count = pos.length / 3;
    const X = (i: number): number => pos[i * 3] as number, Y = (i: number): number => pos[i * 3 + 1] as number, Z = (i: number): number => pos[i * 3 + 2] as number;
    const label = `${h.id}: ${id} level ${level} on ${p.id}`;
    const where = (i: number): string => `worst vertex (${f2(X(i))}, ${f2(Y(i))}, ${f2(Z(i))}) of the part pivoted at (${f2(part[i * 4] as number)}, ${f2(part[i * 4 + 1] as number)}, ${f2(part[i * 4 + 2] as number)})`;
    const out: string[] = [];

    // 1. The body: each corner of the core is outside the ground by less than 0.35 m.
    const c = model.core;
    let corner = -Infinity, cornerAt = '';
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) {
      const x = c.x + (sx * c.w) / 2, z = c.z + (sz * c.d) / 2, gap = groundGap(p, deck, x, z);
      if (gap > corner) [corner, cornerAt] = [gap, `core corner (${f2(x)}, ${f2(z)})`];
    }
    if (!(corner < 0.35)) out.push(`${label}, rule 1 (the body): the ${cornerAt} is ${f2(corner)} m outside the ground, which must be under 0.35 m`);

    // 2. The reach: every vertex at or below 2.6 m is outside the rectangle by less than the reach.
    const reach = id === 'weir' ? 15 : p.kind === 'river' ? 14 : 2.0;
    let spill = -Infinity, spillAt = -1;
    for (let i = 0; i < count; i++) {
      if (Y(i) > 2.6) continue;
      const gap = rectGap(p, X(i), Z(i));
      if (gap > spill) [spill, spillAt] = [gap, i];
    }
    if (!(spill < reach)) out.push(`${label}, rule 2 (the reach): spills ${f2(spill)} m past the plot, which must be under ${reach} m; ${where(spillAt)}`);
    if (home) return out;

    // 3. Away pairs land on nothing: what is outside the ground (by more than 0.05 m) at or below `top` is on no road, no other site, no work or canal.
    const top = 2.6 + (under ? LIFT : 0);
    const others = map.plots.filter((q) => q !== p);
    let road = Infinity, roadAt = -1, site = Infinity, siteAt = -1, siteOf2 = '', work = Infinity, workAt = -1;
    for (let i = 0; i < count; i++) {
      if (Y(i) > top || groundGap(p, deck, X(i), Z(i)) <= 0.05) continue;
      const [wx, wz] = plotToWorld(p, X(i), Z(i));
      const r = map.roadness(wx, wz);
      if (r < road) [road, roadAt] = [r, i];
      for (const q of others) {
        const d = plotDistance(q, wx, wz);
        if (d < site) [site, siteAt, siteOf2] = [d, i, q.id];
      }
      const w = workGap(map, wx, wz);
      if (w < work) [work, workAt] = [w, i];
    }
    if (road < 0.9) out.push(`${label}, rule 3 (it lands on nothing): lands on a road, whose roadness there is ${f2(road)} (it must be 0.90 or more); ${where(roadAt)}`);
    if (site < 0) out.push(`${label}, rule 3 (it lands on nothing): lands in the site ${siteOf2}, ${f2(-site)} m inside it; ${where(siteAt)}`);
    if (work < 0) out.push(`${label}, rule 3 (it lands on nothing): lands on a work or a canal, ${f2(-work)} m inside it; ${where(workAt)}`);

    // 4. On a deck, nothing hangs off the deck: what is beyond the front edge is outside the deck's ground by at most 0.05 m.
    if (deck) {
      let hang = -Infinity, hangAt = -1;
      for (let i = 0; i < count; i++) {
        if (Y(i) > 2.6 + LIFT || Z(i) <= p.cz + p.d / 2) continue;
        const gap = groundGap(p, true, X(i), Z(i));
        if (gap > hang) [hang, hangAt] = [gap, i];
      }
      if (hang > 0.05) out.push(`${label}, rule 4 (nothing hangs off the deck): hangs ${f2(hang)} m off it, which must be 0.05 m or less; ${where(hangAt)}`);
    }

    // 5. A farm off a field stays within 0.45 m of the rectangle.
    if (id === 'farm' && p.kind !== 'field') {
      let wide = -Infinity, wideAt = -1;
      for (let i = 0; i < count; i++) {
        if (Y(i) > 2.6) continue;
        const gap = rectGap(p, X(i), Z(i));
        if (gap > wide) [wide, wideAt] = [gap, i];
      }
      if (wide > 0.45) out.push(`${label}, rule 5 (a farm off its field): ${f2(wide)} m outside the site, which must be 0.45 m or less; ${where(wideAt)}`);
    }
    return out;
  }

  /** Every level of every building the table lets stand on a site, home or away. */
  function sweep(p: PlotDef, away: boolean): string[] {
    const out: string[] = [];
    for (const id of standing(p)) {
      if (isHome(id, p) === away) continue;
      for (let level = 1; level <= h.maxLevel(id); level++) out.push(...fit(p, id, level));
    }
    return out;
  }

  describe('at home', () => {
    it.each(sites)('keeps every building at home on $name inside its plot (rules 1 and 2)', ({ p }) => {
      expect(show(sweep(p, false))).toEqual([]);
    }, SLOW);
  });

  describe('away from home', () => {
    it.each(sites)('lets every building the table allows on $name stand there and fit it (rules 1 to 5)', ({ p }) => {
      expect(show(sweep(p, true))).toEqual([]);
    }, SLOW);

    it.each(banks)('stands the deck of $name on nothing: the deck\'s own reach is clear of roads, sites, works and canals (rule 6)', ({ p }) => {
      const x0 = p.cx - p.w / 2 - DECK_SIDE, x1 = p.cx + p.w / 2 + DECK_SIDE, z0 = p.cz + p.d / 2, z1 = z0 + DECK;
      const along = (a: number, b: number): number[] => {
        const n = Math.max(1, Math.ceil((b - a) / 0.25));
        return Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
      };
      const outline: [number, number][] = [
        ...along(x0, x1).flatMap((x) => [[x, z0], [x, z1]] as [number, number][]),
        ...along(z0, z1).flatMap((z) => [[x0, z], [x1, z]] as [number, number][]),
      ];
      const others = map.plots.filter((q) => q !== p);
      const failures: string[] = [];
      for (const [x, z] of outline) {
        const [wx, wz] = plotToWorld(p, x, z);
        const at = `at (${f2(x)}, ${f2(z)}) in the site's frame`;
        const r = map.roadness(wx, wz);
        if (r < 0.9) failures.push(`${h.id}: the deck of ${p.id}, rule 6: the deck's reach is on a road, roadness ${f2(r)} (it must be 0.90 or more), ${at}`);
        for (const q of others) {
          const d = plotDistance(q, wx, wz);
          if (d < 0) failures.push(`${h.id}: the deck of ${p.id}, rule 6: the deck's reach is in the site ${q.id}, ${f2(-d)} m inside it, ${at}`);
        }
        const w = workGap(map, wx, wz);
        if (w < 0) failures.push(`${h.id}: the deck of ${p.id}, rule 6: the deck's reach is on a work or a canal, ${f2(-w)} m inside it, ${at}`);
      }
      expect(show(failures)).toEqual([]);
    });
  });

  it('has ground under every field, pit and bank site that rises less than LIFT above the site\'s origin, so that a yard or a deck covers it', () => {
    const failures: string[] = [];
    for (const p of map.plots) {
      if (p.kind !== 'field' && p.kind !== 'clay' && p.kind !== 'river') continue;
      const base = map.heightAt(p.x, p.z);
      let rise = -Infinity, riseAt = '';
      const nx = Math.ceil(p.w / 0.5), nz = Math.ceil(p.d / 0.5);
      for (let i = 0; i <= nx; i++) {
        for (let k = 0; k <= nz; k++) {
          const x = p.cx - p.w / 2 + (p.w * i) / nx, z = p.cz - p.d / 2 + (p.d * k) / nz;
          const [wx, wz] = plotToWorld(p, x, z);
          const r = map.heightAt(wx, wz) - base;
          if (r > rise) [rise, riseAt] = [r, `(${f2(x)}, ${f2(z)})`];
        }
      }
      if (!(rise < LIFT)) failures.push(`${h.id}: ${p.id} rises ${f2(rise)} m above its origin at ${riseAt} in its frame, which must be under LIFT, ${LIFT} m`);
    }
    expect(show(failures)).toEqual([]);
  });

  it('keeps the scatter off the decks: no reed, tree or stone of the dressing stands in the reach of a bank site', () => {
    const pos = attr(kit.dressing(map).geometry, 'position');
    const failures: string[] = [];
    for (const { p } of banks) {
      let hits = 0, first = '';
      for (let i = 0; i < pos.length; i += 3) {
        const [lx, lz] = worldToPlot(p, pos[i] as number, pos[i + 2] as number);
        if (Math.abs(lx - p.cx) <= p.w / 2 + DECK_SIDE && lz >= p.cz + p.d / 2 && lz <= p.cz + p.d / 2 + DECK) {
          if (hits++ === 0) first = `(${f2(lx)}, ${f2(pos[i + 1] as number)}, ${f2(lz)}) in the site's frame`;
        }
      }
      if (hits) failures.push(`${h.id}: ${hits} vertices of the dressing stand in the deck's reach of ${p.id}, the first at ${first}`);
    }
    expect(show(failures)).toEqual([]);
  }, SLOW);

  it('seats a building only on a pair the table allows, and never on its home ground', () => {
    const seats = SEATS[h.id];
    expect(seats, `${h.id} has a table of seats`).toBeDefined();
    let n = 0;
    for (const [id, row] of Object.entries(seats ?? {}) as [BuildingId, Partial<Record<PlotKind, unknown>>][]) {
      const def = h.buildings[id];
      expect(def, `${h.id}: a seat for ${id}, which these people do not build`).toBeDefined();
      for (const kind of Object.keys(row) as PlotKind[]) {
        n++;
        expect(typeof GROUND[id][kind], `${h.id}: a seat for ${id} on ${kind}, which the table does not allow (it says ${String(GROUND[id][kind])})`).toBe('number');
        expect(kind, `${h.id}: a seat for ${id} on ${kind}, its home ground, where it stands at the plot's origin`).not.toBe(def!.kind);
      }
    }
    expect(n, `${h.id}: the seats table is not empty`).toBeGreaterThan(0);
  });

  it('has a table in which every building is at home on its own ground, the deck is the bank\'s four town buildings, and the wall and the monument keep their sites', () => {
    for (const id of h.buildingIds) {
      const kind = h.buildings[id]!.kind;
      expect(GROUND[id][kind], `${h.id}: ${id} on its home ground, ${kind}`).toBe(1);
    }
    for (const id of EVERY_BUILDING) {
      for (const kind of KINDS) {
        expect(underOf(id, kind) === 'deck', `${id} on ${kind}: on a deck exactly where it is one of the four town buildings on the bank`).toBe(kind === 'river' && DECKED_ON_BANK.includes(id));
        if (typeof GROUND[id][kind] !== 'number') expect(underOf(id, kind), `${id} on ${kind}: it may not stand there, so nothing is built under it`).toBeNull();
      }
    }
    for (const [id, own] of [['wall', 'wall'], ['ziggurat', 'monument']] as const) {
      for (const kind of KINDS) {
        expect(GROUND[id][kind], `the ${id}'s row, on ${kind}`).toBe(kind === own ? 1 : 'site');
      }
      for (const other of EVERY_BUILDING) {
        expect(GROUND[other][own], `the ${own} column, for the ${other}`).toBe(other === id ? 1 : 'site');
      }
    }
  });
});
