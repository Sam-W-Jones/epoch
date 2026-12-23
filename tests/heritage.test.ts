import { describe, expect, it } from 'vitest';
import { City } from '../src/core/city';
import { parseSave, serialize } from '../src/core/save';
import { LINEAGE_IDS } from '../src/data/buildings';
import { AEGEAN, HERITAGE_LIST, TWO_RIVERS } from '../src/data/heritages';
import { TREES } from '../src/data/techs';
import { KITS } from '../src/kit/kits';

/**
 * A heritage is a whole people: its own ground, buildings, discoveries, works
 * and deck. These tests hold the heritages apart from one another, and check
 * that a city remembers whose it is.
 */
describe('heritages', () => {
  it('are each complete: a map, ten lineages, seven trees, works, a deck, goals and a kit', () => {
    expect(HERITAGE_LIST.length).toBeGreaterThanOrEqual(2);
    expect(new Set(HERITAGE_LIST.map((h) => h.id)).size).toBe(HERITAGE_LIST.length);
    expect(new Set(HERITAGE_LIST.map((h) => h.name)).size).toBe(HERITAGE_LIST.length);
    for (const h of HERITAGE_LIST) {
      expect(h.blurb.length, h.id).toBeGreaterThan(40);
      for (const [k, fact] of Object.entries(h.facts)) expect(fact.length, `${h.id} ${k}`).toBeGreaterThan(8);
      for (const id of LINEAGE_IDS) expect(h.buildings[id], `${h.id} ${id}`).toBeDefined();
      expect(h.legendIds.length, h.id).toBeGreaterThanOrEqual(3);
      expect(h.workIds.length, h.id).toBeGreaterThanOrEqual(20);
      expect(h.cardList.length, h.id).toBeGreaterThanOrEqual(60);
      expect(h.goals.length, h.id).toBeGreaterThanOrEqual(12);
      expect(KITS[h.id], h.id).toBeDefined();
      for (const r of ['food', 'timber', 'brick'] as const) expect(h.resources[r].name.length, `${h.id} ${r}`).toBeGreaterThan(2);
    }
  });

  it('differ where it shows: ground, names, the favoured tree, legends and works', () => {
    for (const a of HERITAGE_LIST) {
      for (const b of HERITAGE_LIST) {
        if (a === b) continue;
        expect(a.map.id).not.toBe(b.map.id);
        expect(a.favoured).not.toBe(b.favoured);
        // No legendary building is shared, and most public works are a people's own.
        for (const id of a.legendIds) expect(b.legendIds, id).not.toContain(id);
        const ownWorks = a.workIds.filter((id) => !b.workIds.includes(id));
        expect(ownWorks.length / a.workIds.length, `${a.id} works`).toBeGreaterThan(0.5);
        // Every building line goes by another name at some level.
        for (const id of LINEAGE_IDS) {
          const names = (h: typeof a): string => (h.buildings[id]?.levels ?? []).map((l) => l.name).join('|');
          expect(names(a), `${a.id} ${id}`).not.toBe(names(b));
        }
      }
    }
  });

  it('share a spine of discoveries, and each keep about two in five to themselves', () => {
    for (const a of HERITAGE_LIST) {
      for (const b of HERITAGE_LIST) {
        if (a === b) continue;
        const names = new Set(b.techList.map((t) => t.name));
        const own = a.techList.filter((t) => !names.has(t.name));
        const share = own.length / a.techList.length;
        expect(share, `${a.id} keeps ${own.length} of ${a.techList.length}`).toBeGreaterThan(0.3);
        expect(share, `${a.id} keeps ${own.length} of ${a.techList.length}`).toBeLessThan(0.7);
        // The difference runs through every tree, not just one.
        for (const tree of TREES) expect(own.filter((t) => t.tree === tree).length, `${a.id} ${tree}`).toBeGreaterThanOrEqual(2);
      }
    }
  });

  it('have decks of their own: most cards of one are not in the other', () => {
    const names = new Set(TWO_RIVERS.cardList.map((c) => c.name));
    const own = AEGEAN.cardList.filter((c) => !names.has(c.name));
    expect(own.length / AEGEAN.cardList.length).toBeGreaterThan(0.5);
  });

  it('start level: the same goods, and the same ground to build on', () => {
    const a = City.found(TWO_RIVERS, 9), b = City.found(AEGEAN, 9);
    expect(b.resources).toEqual(a.resources);
    expect(b.population).toBe(a.population);
    expect(b.heritage).toBe('aegean');
    expect(a.heritage).toBe('two-rivers');
  });
});

describe('a city and its heritage', () => {
  it('lives by its own people\'s rules', () => {
    const city = new City(AEGEAN, City.found(AEGEAN, 4));
    expect(city.heritage).toBe(AEGEAN);
    const grove = AEGEAN.map.plots.find((p) => p.kind === 'grove' && p.epoch === 1)!;
    expect(city.build(grove.id, 'woodcutter').ok).toBe(true);
    // A building stands the moment it is ordered (brief 3): there is no waiting for the crews to finish it.
    expect(city.state.plots[grove.id]?.level).toBe(1);
    // It can learn its own discoveries and not another people's.
    const own = AEGEAN.techList.find((t) => t.needs.length === 0 && !TWO_RIVERS.isTech(t.id))!;
    const theirs = TWO_RIVERS.techList.find((t) => t.needs.length === 0 && !AEGEAN.isTech(t.id))!;
    expect(city.research(own.id).ok, own.id).toBe(true);
    expect(city.research(theirs.id).ok, theirs.id).toBe(false);
  });

  it('is saved with its heritage and loaded against it', () => {
    const city = new City(AEGEAN, City.found(AEGEAN, 4));
    const grove = AEGEAN.map.plots.find((p) => p.kind === 'grove' && p.epoch === 1)!;
    expect(city.build(grove.id, 'woodcutter').ok).toBe(true);
    const loaded = parseSave(serialize(city.state, 'now'));
    expect(loaded.ok).toBe(true);
    if (!loaded.ok) return;
    expect(loaded.state.heritage).toBe('aegean');
    expect(loaded.state.plots[grove.id]?.building).toBe('woodcutter');
    const again = new City(AEGEAN, loaded.state);
    expect(again.state.plots[grove.id]?.level).toBe(1);
  });

  it('takes a save from before there were heritages as a city of the Two Rivers', () => {
    const city = new City(TWO_RIVERS, City.found(TWO_RIVERS, 4));
    const raw = JSON.parse(serialize(city.state, 'then'));
    raw.version = 3;
    delete raw.city.heritage;
    const loaded = parseSave(JSON.stringify(raw));
    expect(loaded.ok).toBe(true);
    if (loaded.ok) expect(loaded.state.heritage).toBe('two-rivers');
  });

  it('refuses a city of a people it does not know', () => {
    const city = new City(AEGEAN, City.found(AEGEAN, 4));
    const raw = JSON.parse(serialize(city.state, 'now'));
    raw.city.heritage = 'atlantean';
    const loaded = parseSave(JSON.stringify(raw));
    expect(loaded.ok).toBe(false);
  });

  it('drops what belongs to another people rather than break', () => {
    const city = new City(AEGEAN, City.found(AEGEAN, 4));
    const raw = JSON.parse(serialize(city.state, 'now'));
    raw.city.techs = { shaduf: 1, olives: 1 };
    raw.city.plots['no-such-plot'] = { building: 'house', level: 1 };
    const loaded = parseSave(JSON.stringify(raw));
    expect(loaded.ok).toBe(true);
    if (!loaded.ok) return;
    expect(loaded.state.techs).toEqual({ olives: 1 });
    expect(loaded.state.plots['no-such-plot']).toBeUndefined();
  });
});
