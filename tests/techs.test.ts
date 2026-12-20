import { describe, expect, it } from 'vitest';
import { BASE_INSIGHT, BASE_KNOWLEDGE, City, KNOWLEDGE_PER_HEAD, QUEUE_MAX, START_INSIGHT, crewsFor } from '../src/core/city';
import { parseSave, serialize } from '../src/core/save';
import { totalMods } from '../src/core/tech';
import { LAST_PLAYABLE_EPOCH } from '../src/data/epochs';
import type { BuildingDef, BuildingId } from '../src/data/buildings';
import { HERITAGE_LIST } from '../src/data/heritages';
import { TREES, masteryKey, techCost, type TechId } from '../src/data/techs';
import { ALL_TECHS, H, MAP, TECHS, gateOf, know, levelDef, refill, run } from './helpers';

describe.each(HERITAGE_LIST.map((h) => ({ name: h.name, h })))('the trees of the $name, as written', ({ h }) => {
  const H = h, MAP = h.map, BUILDINGS = h.buildings as Record<BuildingId, BuildingDef>, BUILDING_IDS = h.buildingIds;
  const TECHS = h.techs, TECH_LIST = h.techList, MASTERY = h.mastery, WORK_IDS = h.workIds;
  const levelDef = (id: BuildingId, level: number) => h.level(id, level);
  const gateOf = (id: BuildingId, level: number) => h.gateOf(id, level);

  it('has seven trees with five discoveries in each tier, and a sixth in the tree its people favour', () => {
    expect(TREES.length).toBe(7);
    expect(TREES).toContain(h.favoured);
    for (const tree of TREES) {
      for (let tier = 1; tier <= LAST_PLAYABLE_EPOCH; tier++) expect(h.techsIn(tree, tier).length, `${tree} ${tier}`).toBe(tree === h.favoured ? 6 : 5);
    }
    expect(TECH_LIST.length).toBe((TREES.length * 5 + 1) * LAST_PLAYABLE_EPOCH);
    expect(new Set(TECH_LIST.map((t) => t.name)).size).toBe(TECH_LIST.length);
  });

  it('asks only for discoveries of the same tier or an earlier one, never in a circle', () => {
    const order = new Map<string, number>(TECH_LIST.map((t, i) => [t.id, i]));
    for (const t of TECH_LIST) {
      expect(t.tier, t.id).toBeGreaterThanOrEqual(1);
      expect(t.tier, t.id).toBeLessThanOrEqual(LAST_PLAYABLE_EPOCH);
      for (const need of t.needs) {
        expect(need, t.id).not.toBe(t.id);
        expect(TECHS[need].tier, `${t.id} needs ${need}`).toBeLessThanOrEqual(t.tier);
        // Within a tree the list is in learning order, so the tree screen reads top to bottom.
        if (TECHS[need].tree === t.tree) expect(order.get(need)!, `${t.id} needs ${need}`).toBeLessThan(order.get(t.id)!);
      }
    }
    // No cycles: everything can be learned by repeatedly taking what is ready.
    const known = new Set<TechId>();
    for (let grew = true; grew; ) {
      grew = false;
      for (const t of TECH_LIST) {
        if (known.has(t.id) || !t.needs.every((n) => known.has(n))) continue;
        known.add(t.id);
        grew = true;
      }
    }
    expect(known.size).toBe(TECH_LIST.length);
  });

  it('costs more along every path', () => {
    for (const t of TECH_LIST) {
      expect(t.knowledge, t.id).toBeGreaterThan(0);
      expect(t.ranks, t.id).toBeGreaterThanOrEqual(1);
      expect(t.ranks, t.id).toBeLessThanOrEqual(3);
      for (const need of t.needs) expect(t.knowledge, `${t.id} after ${need}`).toBeGreaterThanOrEqual(TECHS[need].knowledge);
      if (t.ranks > 1) expect(techCost(t, 2).knowledge, t.id).toBeGreaterThan(techCost(t, 1).knowledge);
    }
    const dearestFirst = Math.max(...TECH_LIST.filter((t) => t.tier === 1).map((t) => t.knowledge));
    const cheapestSecond = Math.min(...TECH_LIST.filter((t) => t.tier === 2).map((t) => t.knowledge));
    expect(cheapestSecond).toBeGreaterThan(dearestFirst);
  });

  it('gives every discovery something to show for it', () => {
    for (const t of TECH_LIST) {
      const does = (t.unlocks?.length ?? 0) > 0 || !!t.mods || !!t.work;
      expect(does, t.id).toBe(true);
      expect(t.text.length, t.id).toBeGreaterThan(20);
      // A promise for later is never the only thing a discovery gives.
      if (t.later) expect(!!t.mods || !!t.work, t.id).toBe(true);
    }
  });

  it('gates each building level with one discovery, no later than the level itself', () => {
    const seen = new Set<string>();
    for (const t of TECH_LIST) {
      for (const [building, level] of t.unlocks ?? []) {
        const key = `${building}:${level}`;
        expect(seen.has(key), key).toBe(false);
        seen.add(key);
        const def = levelDef(building, level);
        expect(def, key).toBeDefined();
        expect(t.tier, key).toBeLessThanOrEqual(def!.epoch);
        expect(gateOf(building, level)).toBe(t.id);
      }
    }
    // A new city can still feed, house and supply itself before it learns anything.
    for (const id of ['house', 'farm', 'fishery', 'woodcutter'] as const) expect(gateOf(id, 1), id).toBeUndefined();
    // Past the first, every level of every building is something to discover.
    for (const id of BUILDING_IDS) {
      for (let level = 2; level <= BUILDINGS[id].levels.length; level++) expect(gateOf(id, level), `${id} ${level}`).toBeDefined();
    }
  });

  it('puts each public work behind exactly one discovery', () => {
    const owners = new Map<string, TechId>();
    for (const t of TECH_LIST) {
      if (!t.work) continue;
      expect(owners.has(t.work), t.work).toBe(false);
      owners.set(t.work, t.id);
    }
    for (const id of WORK_IDS) expect(owners.has(id), id).toBe(true);
  });

  it('offers two different perks for every tier of every tree', () => {
    for (const tree of TREES) {
      for (let tier = 1; tier <= LAST_PLAYABLE_EPOCH; tier++) {
        const pair = MASTERY[masteryKey(tree, tier)];
        expect(pair, `${tree} ${tier}`).toBeDefined();
        expect(pair[0].name).not.toBe(pair[1].name);
        expect(JSON.stringify(pair[0].mods)).not.toBe(JSON.stringify(pair[1].mods));
      }
    }
    expect(Object.keys(MASTERY).length).toBe(TREES.length * LAST_PLAYABLE_EPOCH);
  });

  it('never asks for goods a city could not hold when the discovery comes up', () => {
    // Tier one is learned before there is a storehouse or a shrine.
    const fresh = new City(H).economy.caps;
    for (const t of TECH_LIST) {
      if (t.tier !== 1) continue;
      const top = techCost(t, t.ranks).cost;
      for (const [r, n] of Object.entries(top)) expect(n, `${t.id} ${r}`).toBeLessThanOrEqual(fresh[r as keyof typeof fresh]);
      expect(top.favour ?? 0, t.id).toBe(0);
    }
    // Tier two is learned by a city with one terrace and one plain shrine at least.
    const city = new City(H);
    city.state.epoch = 2;
    const monument = MAP.plots.find((p) => p.kind === 'monument')!, lot = MAP.plots.find((p) => p.kind === 'lot')!;
    city.state.plots[monument.id] = { building: 'ziggurat', level: 1, job: null };
    city.state.plots[lot.id] = { building: 'shrine', level: 1, job: null };
    city.load(city.state);
    const caps = city.economy.caps;
    for (const t of TECH_LIST) {
      const top = techCost(t, t.ranks).cost;
      for (const [r, n] of Object.entries(top)) expect(n, `${t.id} ${r}`).toBeLessThanOrEqual(caps[r as keyof typeof caps]);
    }
  });
});

describe('research', () => {
  it('starts with enough insight to make a first discovery at once', () => {
    const city = new City(H);
    expect(city.state.insight).toBe(START_INSIGHT);
    expect(city.economy.knowledge).toBeCloseTo(BASE_KNOWLEDGE + KNOWLEDGE_PER_HEAD * MAP.start.population, 5);
    expect(city.research('mudbrick').ok).toBe(true);
    expect(city.state.resources.timber).toBe(MAP.start.resources.timber - 20);
    expect(city.state.research).toEqual({ tech: 'mudbrick', done: 14 });
    expect(city.state.insight).toBe(START_INSIGHT - 14);
    const events = run(city, 0.2);
    expect(events).toContainEqual({ type: 'researched', tech: 'mudbrick', rank: 1 });
    expect(city.knows('mudbrick')).toBe(true);
    expect(city.state.research).toBeNull();
  });

  it('takes as long as the knowledge takes to come in', () => {
    const city = new City(H);
    city.state.insight = 0;
    city.research('wells');
    const perMinute = city.economy.knowledge;
    const seconds = (TECHS.wells.knowledge / perMinute) * 60;
    run(city, seconds - 2);
    expect(city.knows('wells')).toBe(false);
    run(city, 4);
    expect(city.knows('wells')).toBe(true);
  });

  it('keeps unspent knowledge as insight, up to a limit', () => {
    const city = new City(H);
    run(city, 600);
    expect(city.state.insight).toBeCloseTo(BASE_INSIGHT, 5);
    know(city, 'epics');
    expect(city.economy.insightCap).toBe(BASE_INSIGHT + 30);
  });

  it('refuses what is out of reach and says which discovery is missing', () => {
    const city = new City(H);
    const early = city.canResearch('shaduf');
    expect(early).toMatchObject({ ok: false, tech: 'sowing' });
    const late = city.canResearch('fired');
    expect(late.ok ? '' : late.reason).toMatch(/City-State/);
    city.state.resources.timber = 0;
    const poor = city.canResearch('mudbrick');
    expect(poor.ok ? '' : poor.reason).toMatch(/timber/i);
    know(city, 'mudbrick');
    expect(city.canResearch('mudbrick').ok).toBe(false);
  });

  it('lines discoveries up and takes them in order, paying as each begins', () => {
    const city = new City(H);
    city.state.insight = 0;
    expect(city.research('sowing').ok).toBe(true);
    expect(city.research('shaduf').ok).toBe(true); // waits on sowing, which is in hand
    expect(city.research('granaries').ok).toBe(true);
    expect(city.state.queue).toEqual(['shaduf', 'granaries']);
    expect(city.research('shaduf').ok).toBe(false); // already lined up
    const timber = city.state.resources.timber;
    expect(timber).toBe(MAP.start.resources.timber); // sowing costs food; nothing paid yet for the rest
    run(city, 200);
    expect(city.knows('sowing') && city.knows('shaduf') && city.knows('granaries')).toBe(true);
    expect(city.state.queue).toEqual([]);

    for (const id of ['herding', 'weirs', 'pottery', 'carpentry', 'weaving', 'wells'] as const) expect(city.research(id).ok, id).toBe(true);
    expect(city.state.queue.length).toBe(QUEUE_MAX);
    expect(city.research('levy').ok).toBe(false);
  });

  it('waits for the goods the next discovery costs', () => {
    const city = new City(H);
    city.research('council');
    city.research('palisade');
    city.state.resources.timber = 0;
    const perMinute = city.economy.gross.timber;
    run(city, 30);
    expect(city.knows('council')).toBe(true);
    expect(city.state.research).toBeNull();
    expect(city.researchWaiting).toBe('timber');
    run(city, (40 / perMinute) * 60);
    expect(city.state.research?.tech ?? (city.knows('palisade') ? 'done' : '')).toBeTruthy();
    expect(city.researchWaiting).toBeNull();
  });

  it('gives everything back when a discovery is dropped, and drops what waited on it', () => {
    const city = new City(H);
    city.state.insight = 0;
    city.research('sowing');
    city.research('shaduf');
    city.research('herding');
    run(city, 10);
    const done = city.state.research!.done;
    expect(done).toBeGreaterThan(0);
    expect(city.cancelResearch('sowing').ok).toBe(true);
    // Shaduf had nothing to wait for; herding takes its place and pays its own way.
    expect(city.state.research?.tech).toBe('herding');
    expect(city.state.queue).toEqual([]);
    expect(city.state.research!.done).toBeCloseTo(done, 5);
    expect(city.cancelResearch('sowing').ok).toBe(false);
  });

  it('learns ranked discoveries one rank at a time, each dearer', () => {
    const city = new City(H);
    know(city);
    for (let rank = 1; rank <= 3; rank++) {
      refill(city);
      expect(city.research('sowing').ok).toBe(true);
      run(city, 120);
      expect(city.techRank('sowing')).toBe(rank);
    }
    expect(city.canResearch('sowing').ok).toBe(false);
    expect(city.mods.output.farm).toBeCloseTo(0.24, 5);
  });
});

describe('what discoveries do', () => {
  it('holds back buildings and levels until they are discovered', () => {
    const city = new City(H);
    city.state.resources = { food: 200, timber: 200, brick: 200, favour: 50 };
    const blocked = city.canBuild('clay-1', 'brickyard');
    expect(blocked).toMatchObject({ ok: false, tech: 'mudbrick' });
    expect(city.build('lot-a1', 'house').ok).toBe(true);
    run(city, 12);
    expect(city.canUpgrade('lot-a1')).toMatchObject({ ok: false, tech: 'weaving' });
    know(city, 'mudbrick', 'weaving');
    expect(city.canBuild('clay-1', 'brickyard').ok).toBe(true);
    expect(city.canUpgrade('lot-a1').ok).toBe(true);
  });

  it('adds to what buildings make, never compounding', () => {
    const city = new City(H);
    city.state.population = 30;
    city.state.plots['field-1'] = { building: 'farm', level: 1, job: null };
    city.load(city.state);
    const base = city.economy.gross.food;
    know(city, 'sowing'); // three ranks of 8%
    expect(city.economy.gross.food - base).toBeCloseTo(20 * 0.24, 5);
    city.state.mastery['agriculture:1'] = 0; // Deep Furrows: 15% more
    city.load(city.state);
    expect(city.economy.gross.food - base).toBeCloseTo(20 * 0.39, 5);
    know(city, 'herding');
    expect(city.economy.gross.food - base).toBeCloseTo(20 * 0.39 + 6, 5);
  });

  it('scales what a building yields by how well it is staffed', () => {
    const city = new City(H);
    know(city, 'tokens');
    city.state.population = 0;
    city.state.plots['lot-a1'] = { building: 'storehouse', level: 1, job: null };
    city.load(city.state);
    const idle = city.economy.knowledge;
    city.state.population = 10;
    city.load(city.state);
    expect(city.economy.knowledge - idle).toBeCloseTo(4 + 10 * KNOWLEDGE_PER_HEAD, 5);
  });

  it('adds crews, speeds building and cheapens it', () => {
    const city = new City(H);
    expect(city.economy.crews).toBe(crewsFor(1));
    know(city, 'gangs', 'copper', 'palisade', 'earthworks');
    expect(city.economy.crews).toBe(crewsFor(1) + 1);
    expect(city.economy.buildSpeed).toBeCloseTo(1.1, 5);
    expect(city.cost('wall', 1)).toEqual({ timber: 120 });
    city.state.resources.timber = 120;
    expect(city.build('wall', 'wall').ok).toBe(true);
    expect(city.state.resources.timber).toBe(0);
    const seconds = levelDef('wall', 1)!.seconds / 1.1;
    run(city, seconds - 1);
    expect(city.highest('wall')).toBe(0);
    run(city, 2);
    expect(city.highest('wall')).toBe(1);
  });

  it('never discounts below half', () => {
    const totals = totalMods(H, { seals: 1, archives: 1, earthworks: 1 }, { 'craft:2': 0, 'architecture:2': 1 });
    expect(totals.cost + totals.costOf.wall).toBeLessThan(-0.5);
    const city = new City(H);
    city.state.techs = { seals: 1, archives: 1, earthworks: 1 };
    city.state.mastery = { 'craft:2': 0, 'architecture:2': 1 };
    city.load(city.state);
    expect(city.cost('wall', 1)).toEqual({ timber: 80 });
  });

  it('counts discoveries toward the next epoch', () => {
    const city = new City(H);
    city.state.population = 40;
    city.state.plots['ziggurat'] = { building: 'ziggurat', level: 1, job: null };
    know(city, 'mudbrick', 'shrines', 'mound');
    refill(city);
    expect(city.discoveries()).toEqual({ count: 3, trees: 2 });
    const short = city.canAdvance();
    expect(short.ok ? '' : short.reason).toMatch(/8 discoveries/);
    know(city, 'wells', 'palisade', 'pits', 'granaries', 'sowing');
    const narrow = city.canAdvance();
    expect(narrow.ok ? '' : narrow.reason).toMatch(/different fields/);
    know(city, 'council');
    expect(city.advanceEpoch().ok).toBe(true);
  });
});

describe('mastery', () => {
  it('opens when a tier of a tree is learned, and is chosen once', () => {
    const city = new City(H);
    know(city, 'sowing', 'shaduf', 'herding', 'granaries');
    expect(city.mastered('agriculture', 1)).toBe(false);
    expect(city.chooseMastery('agriculture', 1, 0).ok).toBe(false);
    know(city, 'weirs');
    expect(city.masteryOpen()).toEqual([{ tree: 'agriculture', tier: 1 }]);
    expect(city.chooseMastery('agriculture', 1, 1).ok).toBe(true);
    expect(city.drain()).toContainEqual({ type: 'mastery', tree: 'agriculture', tier: 1, pick: 1 });
    expect(city.mods.output.fishery).toBeCloseTo(0.2 + 0.3, 5);
    expect(city.masteryOpen()).toEqual([]);
    expect(city.chooseMastery('agriculture', 1, 0).ok).toBe(false);
  });
});

describe('saves and discoveries', () => {
  it('keeps discoveries, mastery and the queue, and drops what it does not know', () => {
    const city = new City(H);
    know(city, ...ALL_TECHS.filter((id) => TECHS[id].tier === 1 && TECHS[id].tree === 'faith'));
    city.chooseMastery('faith', 1, 0);
    city.research('sowing');
    city.research('shaduf');
    const raw = JSON.parse(serialize(city.state, ''));
    raw.city.techs.spaceflight = 3;
    raw.city.techs.offerings = 99;
    raw.city.mastery['faith:9'] = 1;
    raw.city.queue.push('nonsense', 'shaduf', 'fired');
    const loaded = parseSave(JSON.stringify(raw));
    expect(loaded.ok).toBe(true);
    if (!loaded.ok) return;
    expect(loaded.state.techs).toEqual(city.state.techs);
    expect(loaded.state.techs.offerings).toBe(3);
    expect(loaded.state.mastery).toEqual({ 'faith:1': 0 });
    expect(loaded.state.research).toEqual(city.state.research);
    expect(loaded.state.queue).toEqual(['shaduf']); // 'fired' belongs to an epoch not yet reached
  });

  it('gives a city saved before discoveries existed whatever its buildings needed', () => {
    const old = {
      game: 'epoch', version: 1, savedAt: '',
      city: {
        map: MAP.id, seed: 5, time: 900, epoch: 2, population: 60, seq: 9, starving: false,
        resources: { food: 100, timber: 100, brick: 100, favour: 20 },
        plots: {
          'lot-a1': { building: 'house', level: 3, job: null },
          'clay-1': { building: 'brickyard', level: 2, job: null },
          'lot-p1': { building: 'shrine', level: 1, job: { level: 2, done: 3, total: 12, seq: 8, active: true } },
          ziggurat: { building: 'ziggurat', level: 1, job: null },
        },
      },
    };
    const loaded = parseSave(JSON.stringify(old));
    expect(loaded.ok).toBe(true);
    if (!loaded.ok) return;
    const techs = loaded.state.techs;
    for (const id of ['weaving', 'mudbrick', 'moulds', 'carpentry', 'shrines', 'festivals', 'mound'] as const) expect(techs[id], id).toBe(1);
    expect(techs.fired).toBeUndefined();
    expect(loaded.state.insight).toBe(START_INSIGHT);
    // Nothing that stands has become impossible.
    const city = new City(H, loaded.state);
    for (const [id, p] of Object.entries(city.state.plots)) {
      if (!p.building) continue;
      for (let level = 1; level <= p.level; level++) {
        const gate = gateOf(p.building, level);
        if (gate) expect(city.knows(gate), `${id} ${level}`).toBe(true);
      }
    }
  });
});
