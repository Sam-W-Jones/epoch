import { describe, expect, it } from 'vitest';
import { City, MAX_BARTER, type CityEvent, type Economy } from '../src/core/city';
import { thingsFor } from '../src/core/contest';
import { FURTHER_MARKET, IDLE_WORTH, aspects, standingWorths } from '../src/core/fortune';
import { SAVE_VERSION, parseSave, serialize } from '../src/core/save';
import type { BuildingId, PlotKind } from '../src/data/buildings';
import { GROUND, PAIRINGS, underOf } from '../src/data/ground';
import { Heritage, type HeritagePack } from '../src/data/heritage';
import { HERITAGE_LIST } from '../src/data/heritages';
import type { PlotDef } from '../src/data/map';
import { QUARTERS, QUARTER_IDS, QUARTER_LEVEL } from '../src/data/quarters';
import { RESOURCES } from '../src/data/resources';
import { calm, edit, know, refill, scriptedPlayer } from './helpers';

/**
 * Open ground (R2, sub-stages 3 to 5): any land building on any land site, a yield by the ground, markets in
 * number, buildings with no hands counting half, quarters, and the save that keeps all of it.
 */

/** A city of a people made rich and all-knowing in its second epoch: every discovery, every legend's right, nothing built, nothing of fortune in the way, and hands to spare. */
function grown(h: Heritage, seed = 1): City {
  const city = new City(h, City.found(h, seed));
  edit(city, (s) => {
    calm(s);
    s.epoch = 2;
    s.population = 200;
    s.fortune.legends = [...h.legendIds];
    for (const id of Object.keys(s.plots)) s.plots[id] = { building: null, level: 0 };
  });
  know(city, ...h.techList.map((t) => t.id));
  refill(city);
  return city;
}

/** The same city with buildings put down by hand, at level 1 unless it says. */
function built(city: City, put: Record<string, BuildingId | [BuildingId, number]>): City {
  const next = new City(city.heritage, structuredClone(city.state));
  return edit(next, (s) => {
    for (const [plot, b] of Object.entries(put)) s.plots[plot] = typeof b === 'string' ? { building: b, level: 1 } : { building: b[0], level: b[1] };
  });
}

/** The same people on a map whose sites are listed in another order: nothing else of it changes. */
function reordered(h: Heritage, order: (plots: readonly PlotDef[]) => PlotDef[]): Heritage {
  const pack: HeritagePack = {
    id: h.id, name: h.name, people: h.people, follows: h.follows, blurb: h.blurb, facts: h.facts, favoured: h.favoured, map: { ...h.map, plots: order(h.map.plots) },
    grounds: h.grounds, buildings: h.buildingIds.map((id) => h.buildings[id]!), quarters: h.quarters, pairings: h.pairings, standing: h.standing, techs: h.techList,
    mastery: h.mastery, works: h.works, cards: h.cardList, goals: h.goals, units: h.unitList, foes: h.foeList, region: h.region, matters: h.matterList, things: h.things, looks: {},
  };
  return new Heritage(pack);
}

const sites = (city: City, kind: PlotKind): PlotDef[] => city.map.plots.filter((p) => p.kind === kind);
const site = (city: City, kind: PlotKind, n = 0): string => sites(city, kind)[n]!.id;
const LAND: readonly PlotKind[] = ['lot', 'field', 'river', 'grove', 'clay'];

/** What putting a building down adds to the economy's gross yield, and to its knowledge. */
function adds(base: City, plot: string, building: BuildingId, level = 1): Record<string, number> {
  const before = base.economy, after = built(base, { [plot]: [building, level] }).economy;
  const out: Record<string, number> = { knowledge: after.knowledge - before.knowledge };
  for (const r of RESOURCES) out[r] = after.gross[r] - before.gross[r];
  return out;
}

/** Everything about an economy but who works where, which is by plot. */
const town = (e: Economy) => ({ housing: e.housing, gross: e.gross, caps: e.caps, growth: e.growth, barter: e.barter, knowledge: e.knowledge, crews: e.crews, buildSpeed: e.buildSpeed });

describe.each(HERITAGE_LIST.map((h) => ({ name: h.name, h })))('open ground in the $name', ({ h }) => {
  it('refuses a building on a site only where the table says it may not stand, in the words of the heritage, and nowhere else', () => {
    const city = grown(h);
    // Every refusal the ground can give, for any building on any ground.
    const forGround = new Set(h.buildingIds.flatMap((id) => (['lot', 'field', 'river', 'grove', 'clay', 'wall', 'monument'] as const).map((k) => h.refusal(id, k) ?? '')));
    forGround.delete('');
    for (const p of city.map.plots) {
      expect(city.unlocked(p.id), p.id).toBe(true);
      for (const id of h.buildingIds) {
        const cell = GROUND[id][p.kind], got = city.canBuild(p.id, id), what = `${id} on ${p.id}`;
        if (typeof cell !== 'number') expect(got, what).toEqual({ ok: false, reason: h.refusal(id, p.kind) });
        // Where it may stand, the ground is never the reason. A legend may still want more room in the stores than an empty city has.
        else if (h.isLegend(id)) expect(got.ok || !forGround.has(got.reason), `${what}: ${got.ok ? '' : got.reason}`).toBe(true);
        else expect(got.ok ? 'ok' : got.reason, what).toBe('ok');
      }
    }
  });

  it("lists on each site what its options say, in the panel's order, each with canBuild's answer", () => {
    const city = grown(h);
    for (const p of city.map.plots) {
      const options = city.options(p.id);
      if (p.kind === 'wall' || p.kind === 'monument') {
        expect(options.map((o) => [o.building, o.group]), p.id).toEqual([[h.buildingIds.find((id) => h.buildings[id]!.kind === p.kind), 'home']]);
        continue;
      }
      // Home, then away, then closed; within each, the legends first, then the rest; and within those, the pack's order.
      const listed = new Map(options.map((o) => [o.building, o.group]));
      const panel = (['home', 'away', 'closed'] as const).flatMap((g) => [true, false].flatMap((legend) => h.buildingIds.filter((id) => listed.get(id) === g && !!h.buildings[id]!.legend === legend)));
      expect(options.map((o) => o.building), p.id).toEqual(panel);
      for (const o of options) {
        expect(o.under, `${o.building} on ${p.id}`).toBe(underOf(o.building, p.kind));
        const b = h.buildings[o.building]!;
        expect(b.kind === 'wall' || b.kind === 'monument', o.building).toBe(false);
        expect(o.group, `${o.building} on ${p.id}`).toBe(b.kind === p.kind ? 'home' : h.standsOn(o.building, p.kind) ? 'away' : 'closed');
        expect(o.share).toBe(h.yieldOn(o.building, p.kind));
        expect(o.reason).toBe(h.refusal(o.building, p.kind) ?? '');
        expect(o.pairing).toBe(PAIRINGS.find((x) => x.building === o.building && x.ground === p.kind)?.id ?? null);
        expect(o.can).toEqual(city.canBuild(p.id, o.building));
      }
      // Seven lineages to found on land, six on the bank, and every legend whose right is held.
      const lineages = options.filter((o) => !h.buildings[o.building]!.legend && o.group !== 'closed').length;
      expect(lineages, p.id).toBe(p.kind === 'river' ? 6 : 7);
      expect(options.filter((o) => h.buildings[o.building]!.legend).length, p.id).toBe(h.legendIds.length);
    }
    expect(city.options('nowhere')).toEqual([]);
    // On a town lot the town legends are at home, so the first group holds legends and lineages both, legends first.
    const lot = city.options(site(city, 'lot'));
    expect(h.buildings[lot[0]!.building]!.legend).toBe(true);
    expect(lot.filter((o) => o.group === 'home').some((o) => !h.buildings[o.building]!.legend)).toBe(true);
    // What each stands on: a deck on the bank for the four town buildings, a yard on a field or a pit for all but what is at home there.
    const under = (kind: PlotKind, id: BuildingId) => city.options(site(city, kind)).find((o) => o.building === id)?.under;
    for (const id of ['house', 'storehouse', 'shrine', 'market'] as const) expect(under('river', id), id).toBe('deck');
    for (const id of ['farm', 'fishery', 'brickyard'] as const) expect(under('river', id), id).toBeNull();
    for (const id of ['house', 'woodcutter', 'brickyard', 'shrine'] as const) expect(under('field', id), id).toBe('yard');
    expect(under('field', 'farm')).toBeNull();
    for (const id of ['house', 'woodcutter', 'market'] as const) expect(under('clay', id), id).toBe('yard');
    for (const id of ['farm', 'brickyard'] as const) expect(under('clay', id), id).toBeNull();
    for (const id of ['farm', 'house', 'brickyard'] as const) expect([under('lot', id), under('grove', id)], id).toEqual([null, null]);
    // A legend that stands somewhere is not offered again, and one whose right is not held is not offered at all.
    const legend = h.legendIds[0]!;
    const home = sites(city, h.buildings[legend]!.kind)[0]!.id;
    const raised = built(city, { [home]: legend });
    expect(raised.options(site(city, 'grove')).some((o) => o.building === legend)).toBe(false);
    const none = edit(built(city, {}), (s) => (s.fortune.legends = []));
    expect(none.options(site(city, 'lot')).some((o) => h.buildings[o.building]!.legend)).toBe(false);
  });

  it('yields off its home ground the share the table gives, and the same at home', () => {
    const city = grown(h);
    for (const id of ['farm', 'woodcutter', 'brickyard', 'shrine'] as const) {
      const homeKind = h.buildings[id]!.kind;
      const atHome = adds(city, site(city, homeKind), id);
      expect(Object.values(atHome).some((n) => n > 0), id).toBe(true);
      for (const kind of LAND) {
        const cell = GROUND[id][kind];
        if (typeof cell !== 'number') continue;
        const there = adds(city, site(city, kind), id);
        for (const [what, n] of Object.entries(atHome)) expect(there[what], `${id} on ${kind}: ${what}`).toBeCloseTo(n * cell, 9);
      }
    }
    // The farm on a town lot, as the brief says it: three fifths of the field's food.
    const field = adds(city, site(city, 'field'), 'farm'), lot = adds(city, site(city, 'lot'), 'farm');
    expect(lot.food! / field.food!).toBeCloseTo(GROUND.farm.lot as number, 12);
    expect(GROUND.shrine.grove).toBe(1.25);
  });

  it('gives from a house, a storehouse and a market on every ground what it gives at home', () => {
    const city = grown(h);
    for (const id of ['house', 'storehouse', 'market'] as const) {
      const home = town(built(city, { [site(city, 'lot')]: id }).economy);
      for (const kind of LAND) {
        const there = town(built(city, { [site(city, kind)]: id }).economy);
        // A market by the water has its pairing on top of its rate: that is the markets' test.
        if (id === 'market' && kind === 'river') there.barter = home.barter;
        expect(there, `${id} on ${kind}`).toEqual(home);
      }
    }
  });

  it('staffs, within a staffing order, the farm on a field before the farm on a town lot, wherever each stands in the map', () => {
    const needed = h.level('farm', 1)!.workers!;
    // On both maps as drawn every town lot comes before every field; listed the other way about, every field comes first.
    const fieldsFirst = reordered(h, (plots) => [...plots.filter((p) => p.kind === 'field'), ...plots.filter((p) => p.kind !== 'field')]);
    const seen = { lotFirst: 0, fieldFirst: 0 };
    for (const people of [h, fieldsFirst]) {
      const city = grown(people);
      const field = site(city, 'field'), lots = sites(city, 'lot');
      const at = (id: string): number => city.map.plots.findIndex((p) => p.id === id);
      for (const lot of [lots[0]!.id, lots[lots.length - 1]!.id]) {
        seen[at(lot) < at(field) ? 'lotFirst' : 'fieldFirst']++;
        const two = edit(built(city, { [lot]: 'farm', [field]: 'farm' }), (s) => (s.population = needed));
        expect(two.economy.staff[field], `${people === h ? 'as drawn' : 'fields first'}, ${lot}`).toEqual({ assigned: needed, needed });
        expect(two.economy.staff[lot], `${people === h ? 'as drawn' : 'fields first'}, ${lot}`).toEqual({ assigned: 0, needed });
      }
    }
    expect(seen).toEqual({ lotFirst: 2, fieldFirst: 2 });
  });

  it('counts a shrine with no hands at half its worth toward faith, and the same in what the contest draws on', () => {
    const city = grown(h);
    const plot = site(city, 'lot'), worth = 0.75;
    const faith = (c: City): number => aspects(c).faith;
    const shrineWeight = (c: City): number | undefined => thingsFor(c, 'faith').find((t) => t.thing.kind === 'building' && t.thing.building === 'shrine')?.weight;
    const idle = edit(built(city, { [plot]: 'shrine' }), (s) => (s.population = 0));
    const bare = edit(built(city, {}), (s) => (s.population = 0));
    expect(faith(idle) - faith(bare)).toBeCloseTo(worth * IDLE_WORTH, 12);
    expect(faith(idle) - faith(bare)).toBeCloseTo(0.375, 12);
    expect(shrineWeight(idle)).toBeCloseTo(0.375, 12);
    const staffed = built(city, { [plot]: 'shrine' });
    expect(staffed.economy.staff[plot]).toEqual({ assigned: h.level('shrine', 1)!.workers, needed: h.level('shrine', 1)!.workers });
    expect(faith(staffed) - faith(city)).toBeCloseTo(0.75, 12);
    expect(shrineWeight(staffed)).toBeCloseTo(0.75, 12);
    // What needs no hands counts in full, with or without people.
    const house = edit(built(city, { [plot]: 'house' }), (s) => (s.population = 0));
    expect(aspects(house).works - aspects(bare).works).toBeCloseTo(0.2, 12);
  });

  it("takes several markets, trading at the best one's rate and a step for each further one with its hands, to the cap", () => {
    const city = grown(h);
    const [a, b] = [site(city, 'lot', 0), site(city, 'lot', 1)];
    // Founded and pulled down like anything else.
    const two = new City(h, structuredClone(city.state));
    expect(two.build(a, 'market')).toEqual({ ok: true });
    expect(two.build(b, 'market')).toEqual({ ok: true });
    expect(two.count('market')).toBe(2);
    expect(two.canDemolish(a)).toEqual({ ok: true });
    expect(two.canDemolish(b)).toEqual({ ok: true });
    expect(two.demolish(b)).toEqual({ ok: true });
    expect(two.demolish(a)).toEqual({ ok: true });
    expect(two.count('market')).toBe(0);

    const one = built(city, { [a]: ['market', 2] }).economy.barter;
    const both = built(city, { [a]: ['market', 2], [b]: 'market' });
    expect(both.economy.staff[b]!.assigned).toBe(both.economy.staff[b]!.needed);
    expect(both.economy.barter).toBeCloseTo(one + 0.03, 12);
    // With the second market's hands gone, the rate is the better market's alone.
    const needed = Object.values(both.economy.staff).reduce((n, st) => n + st.needed, 0);
    const short = edit(built(both, {}), (s) => (s.population = needed - both.economy.staff[b]!.needed));
    expect(short.economy.staff[a]!.assigned + short.economy.staff[b]!.assigned).toBe(short.economy.staff[a]!.needed);
    expect(short.economy.barter).toBeCloseTo(one, 12);
    // The better market standing second in the map: the rate is still its own, with the step for the other's hands,
    // and with the second's hands gone (the first in the map has them) the rate is still the better market's.
    const later = built(city, { [a]: 'market', [b]: ['market', 2] });
    expect(later.economy.barter).toBeCloseTo(one + 0.03, 12);
    const lateShort = edit(built(later, {}), (s) => (s.population = later.economy.staff[a]!.needed));
    expect(lateShort.economy.staff[a]!.assigned).toBe(lateShort.economy.staff[a]!.needed);
    expect(lateShort.economy.staff[b]!.assigned).toBe(0);
    expect(lateShort.economy.barter).toBeCloseTo(one, 12);
    // By the water a market rates 0.05 above its level.
    const ashore = built(city, { [site(city, 'river')]: 'market' }).economy.barter, inland = built(city, { [a]: 'market' }).economy.barter;
    expect(ashore - inland).toBeCloseTo(0.05, 12);
    // However many great markets, the rate never passes the cap.
    const top = h.maxLevel('market'), all: Record<string, [BuildingId, number]> = {};
    for (const kind of LAND) for (const p of sites(city, kind)) all[p.id] = ['market', top];
    expect(built(city, all).economy.barter).toBe(MAX_BARTER);
    expect(MAX_BARTER).toBe(0.95);
    // Toward trade the best market counts in full, and the second a third of what it would.
    const worths = standingWorths(both).filter((w) => w.building === 'market');
    expect(worths.map((w) => w.plot)).toEqual([a, b]);
    expect(worths[0]!.weight).toBeCloseTo(1.5 * 2, 12);
    expect(worths[1]!.weight).toBeCloseTo(1.5 * FURTHER_MARKET, 12);
    expect(FURTHER_MARKET).toBeCloseTo(1 / 3, 15);
    // The best market is the higher one, wherever it stands: here the second in the map.
    const lateWorths = standingWorths(later).filter((w) => w.building === 'market');
    expect(lateWorths.map((w) => w.plot)).toEqual([a, b]);
    expect(lateWorths[0]!.weight).toBeCloseTo(1.5 * FURTHER_MARKET, 12);
    expect(lateWorths[1]!.weight).toBeCloseTo(1.5 * 2, 12);
    const level = built(city, { [a]: 'market', [b]: 'market' });
    expect(aspects(level).trade - aspects(city).trade).toBeCloseTo(1.5 + 1.5 / 3, 12);
    expect(thingsFor(level, 'trade').filter((t) => t.thing.kind === 'building').map((t) => t.weight)).toEqual(standingWorths(level).filter((w) => w.aspect === 'trade').map((w) => w.weight));
  });

  it('makes a quarter of four shrines past their first level, and ends it when one comes down, with one event each time', () => {
    const city = grown(h);
    const plots = [...sites(city, 'lot').slice(0, 3), sites(city, 'grove')[0]!].map((p) => p.id);
    const first = built(city, Object.fromEntries(plots.map((p) => [p, 'shrine'])));
    const shrine = (c: City) => c.quarters().find((q) => q.id === 'shrine')!;
    expect(shrine(first)).toEqual({ id: 'shrine', count: 0, rank: 0, next: QUARTERS.shrine[0]!.at });
    expect(QUARTER_LEVEL).toBe(2);

    const three = built(city, Object.fromEntries(plots.map((p, i) => [p, ['shrine', i < 3 ? 2 : 1]])));
    refill(three);
    three.drain();
    const growth = three.mods.growth;
    expect(three.upgrade(plots[3]!)).toEqual({ ok: true });
    const raised = three.drain();
    expect(raised.filter((e) => e.type === 'quarter')).toEqual([{ type: 'quarter', quarter: 'shrine', rank: 1, from: 0 }]);
    expect(raised.findIndex((e) => e.type === 'quarter')).toBeGreaterThan(raised.findIndex((e) => e.type === 'built'));
    expect(shrine(three)).toEqual({ id: 'shrine', count: 4, rank: 1, next: QUARTERS.shrine[1]!.at });
    expect(three.mods.growth - growth).toBeCloseTo(0.15, 12);
    for (const q of three.quarters()) if (q.id !== 'shrine') expect(q.rank, q.id).toBe(0);

    // A fifth at its first level changes nothing.
    expect(three.build(sites(city, 'field')[0]!.id, 'shrine')).toEqual({ ok: true });
    expect(three.drain().some((e) => e.type === 'quarter')).toBe(false);

    // Kept by nobody: a save holds no word of it, and the quarter is read again from what stands.
    const text = serialize(three.state, '2026-12-24T12:00:00Z');
    expect(text).not.toMatch(/"quarters?"/);
    for (const q of QUARTER_IDS) for (const name of h.quarters[q].ranks) expect(text).not.toContain(name);
    const back = parseSave(text);
    expect(back.ok).toBe(true);
    if (!back.ok) return;
    expect(new City(h, back.state).quarters()).toEqual(three.quarters());

    expect(three.demolish(plots[0]!)).toEqual({ ok: true });
    const fell = three.drain();
    expect(fell.filter((e) => e.type === 'quarter')).toEqual([{ type: 'quarter', quarter: 'shrine', rank: 0, from: 1 }]);
    expect(fell.findIndex((e) => e.type === 'quarter')).toBeGreaterThan(fell.findIndex((e) => e.type === 'demolished'));
    expect(shrine(three).rank).toBe(0);
    expect(three.mods.growth).toBeCloseTo(growth, 12);
  });

  it('saves as version 9, reads a version 8 file, keeps a building where it may stand and drops one where it may not', () => {
    expect(SAVE_VERSION).toBe(9);
    const city = grown(h);
    const lot = site(city, 'lot'), other = site(city, 'lot', 1);
    const old = JSON.parse(serialize(city.state, ''));
    old.version = 8;
    expect(parseSave(JSON.stringify(old)).ok).toBe(true);
    old.city.plots[lot] = { building: 'farm', level: 1 };
    old.city.plots[other] = { building: 'fishery', level: 1 };
    const loaded = parseSave(JSON.stringify(old));
    expect(loaded.ok).toBe(true);
    if (!loaded.ok) return;
    expect(loaded.state.plots[lot]).toEqual({ building: 'farm', level: 1 });
    expect(loaded.state.plots[other]).toEqual({ building: null, level: 0 });
    // Several markets are read as they are.
    const markets = built(city, { [lot]: 'market', [other]: ['market', 2] });
    const again = parseSave(serialize(markets.state, ''));
    expect(again.ok && again.state.plots[other]).toEqual({ building: 'market', level: 2 });
    expect(again.ok && again.state.plots[lot]).toEqual({ building: 'market', level: 1 });
  });

  it("works a city with everything on its home ground at every share 1, staffed in the map's order within each staffing order", () => {
    const played = scriptedPlayer(h, 1, { way: 'terms' }).city;
    for (const p of played.map.plots) {
      const ps = played.state.plots[p.id]!;
      if (ps.building) expect(h.yieldOn(ps.building, p.kind), p.id).toBe(1);
    }
    // Few enough hands that the order shows.
    const needed = Object.values(played.economy.staff).reduce((n, st) => n + st.needed, 0);
    const short = edit(new City(h, structuredClone(played.state)), (s) => {
      s.population = Math.floor(needed / 2);
      s.army.companies = [];
    });
    let free = short.economy.workforce;
    const want: Record<string, { assigned: number; needed: number }> = {};
    const working = short.map.plots
      .map((p, index) => ({ p, index, ps: short.state.plots[p.id]! }))
      .filter(({ ps }) => ps.building && ps.level > 0 && !ps.damaged)
      .sort((x, y) => h.buildings[x.ps.building!]!.staffOrder - h.buildings[y.ps.building!]!.staffOrder || x.index - y.index);
    for (const { p, ps } of working) {
      const n = h.level(ps.building!, ps.level)!.workers ?? 0;
      if (n === 0) continue;
      const got = Math.min(n, free);
      free -= got;
      want[p.id] = { assigned: got, needed: n };
    }
    expect(short.economy.staff).toEqual(want);
    expect(Object.values(want).some((st) => st.assigned < st.needed)).toBe(true);
  }, 60_000);
});

/** Nothing else raises a quarter's event: a dawn, a contest or a load leaves none. */
describe('the quarter event', () => {
  it('comes only from building and pulling down', () => {
    const h = HERITAGE_LIST[0]!;
    const city = grown(h);
    const plots = sites(city, 'lot').slice(0, 4).map((p) => p.id);
    const held = built(city, Object.fromEntries(plots.map((p) => [p, ['shrine', 2]])));
    held.drain();
    const before = held.quarters();
    expect(before.find((q) => q.id === 'shrine')!.rank).toBe(1);
    const quarterly = (events: CityEvent[]): CityEvent[] => events.filter((e) => e.type === 'quarter');

    // A load: the city read back from its save raises nothing, and holds what it held.
    const back = parseSave(serialize(held.state, ''));
    if (!back.ok) throw new Error(back.reason);
    const loaded = new City(h, back.state);
    expect(quarterly(loaded.drain())).toEqual([]);
    expect(loaded.quarters()).toEqual(before);
    loaded.load(loaded.state);
    expect(quarterly(loaded.drain())).toEqual([]);

    // A damaged shrine at level 2 still counts; the day's contest, and the dawn after it that mends the shrine, raise nothing.
    edit(held, (s) => (s.plots[plots[0]!]!.damaged = true));
    expect(held.quarters()).toEqual(before);
    expect(quarterly(held.drain())).toEqual([]);
    expect(held.contend('yield').ok).toBe(true);
    expect(held.nextRound().ok).toBe(true);
    const dawn = held.drain();
    expect(dawn).toContainEqual({ type: 'mended', plot: plots[0], building: 'shrine' });
    expect(quarterly(dawn)).toEqual([]);
    expect(held.quarters()).toEqual(before);
  });
});
