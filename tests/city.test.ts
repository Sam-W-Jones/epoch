import { describe, expect, it } from 'vitest';
import { CAMP_HOUSING, City, EAT, MIN_POPULATION, STEP, crewsFor, type CityEvent } from '../src/core/city';
import { dayAt, hourAt } from '../src/core/clock';
import { GOALS, currentGoal } from '../src/core/goals';
import { decodeShare, encodeShare, parseSave, serialize } from '../src/core/save';
import { levelDef } from '../src/data/buildings';
import { RIVER_VALLEY as MAP } from '../src/data/maps/riverValley';

function run(city: City, seconds: number): CityEvent[] {
  const events: CityEvent[] = [];
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i++) {
    city.step(STEP);
    events.push(...city.drain());
  }
  return events;
}

/** A city with deep pockets, for tests that are not about affording things. */
function rich(): City {
  const city = new City(MAP);
  city.state.resources = { food: 200, timber: 200, brick: 200, favour: 50 };
  return city;
}

function refill(city: City): void {
  const caps = city.economy.caps;
  city.state.resources = { ...caps };
}

describe('founding', () => {
  it('starts with settlers, stores and empty plots', () => {
    const city = new City(MAP);
    expect(city.state.population).toBe(MAP.start.population);
    expect(city.state.epoch).toBe(1);
    expect(Object.values(city.state.plots).every((p) => p.building === null)).toBe(true);
    expect(city.economy.housing).toBe(CAMP_HOUSING);
  });

  it('can never be stuck: the settlers gather a little food and timber on their own', () => {
    const city = new City(MAP);
    city.state.resources = { food: 0, timber: 0, brick: 0, favour: 0 };
    run(city, 240);
    expect(city.state.resources.timber).toBeGreaterThanOrEqual(levelDef('woodcutter', 1)!.cost.timber!);
    expect(city.state.population).toBeGreaterThanOrEqual(MIN_POPULATION);
  });
});

describe('building', () => {
  it('refuses the wrong ground, locked ground and occupied ground', () => {
    const city = rich();
    expect(city.build('lot-a1', 'farm').ok).toBe(false);
    expect(city.build('field-1', 'house').ok).toBe(false);
    expect(city.build('lot-b2', 'house').ok).toBe(false); // opens in epoch II
    expect(city.build('nowhere', 'house').ok).toBe(false);
    expect(city.build('lot-a1', 'house').ok).toBe(true);
    expect(city.build('lot-a1', 'house').ok).toBe(false);
  });

  it('charges the cost up front and refuses what the city cannot afford', () => {
    const city = new City(MAP);
    city.state.resources.timber = 25;
    expect(city.build('lot-a1', 'house').ok).toBe(true);
    expect(city.state.resources.timber).toBe(5);
    const second = city.build('lot-a2', 'house');
    expect(second.ok).toBe(false);
    expect(second.ok ? '' : second.reason).toMatch(/timber/i);
  });

  it('allows only one market, wall and ziggurat', () => {
    const city = rich();
    expect(city.build('lot-a1', 'market').ok).toBe(true);
    const again = city.build('lot-a2', 'market');
    expect(again.ok).toBe(false);
  });

  it('finishes a building after its build time and reports it', () => {
    const city = rich();
    city.build('lot-a1', 'house');
    const queued = city.drain();
    expect(queued.map((e) => e.type)).toEqual(['queued', 'started']);
    const seconds = levelDef('house', 1)!.seconds;
    expect(run(city, seconds - 1).some((e) => e.type === 'built')).toBe(false);
    expect(city.plot('lot-a1')!.level).toBe(0);
    const events = run(city, 1.5);
    expect(events).toContainEqual({ type: 'built', plot: 'lot-a1', building: 'house', level: 1 });
    expect(city.plot('lot-a1')).toEqual({ building: 'house', level: 1, job: null });
    expect(city.economy.housing).toBe(CAMP_HOUSING + levelDef('house', 1)!.housing!);
  });

  it('works only as many jobs at once as there are crews, oldest first', () => {
    const city = rich();
    const lots = ['lot-a1', 'lot-a2', 'lot-a3', 'lot-c1'];
    for (const id of lots) expect(city.build(id, 'house').ok).toBe(true);
    const crews = crewsFor(1);
    expect(lots.map((id) => city.plot(id)!.job!.active)).toEqual(lots.map((_, i) => i < crews));
    run(city, levelDef('house', 1)!.seconds + 0.5);
    expect(city.plot('lot-a1')!.level).toBe(1);
    expect(city.plot('lot-a3')!.level).toBe(0);
    expect(city.plot('lot-a3')!.job!.active).toBe(true);
    run(city, levelDef('house', 1)!.seconds + 0.5);
    expect(lots.every((id) => city.plot(id)!.level === 1)).toBe(true);
  });

  it('upgrades level by level and stops at the epoch limit', () => {
    const city = rich();
    city.build('lot-a1', 'house');
    expect(city.upgrade('lot-a1').ok).toBe(false); // still under construction
    run(city, 11);
    refill(city);
    expect(city.upgrade('lot-a1').ok).toBe(true);
    run(city, 11);
    expect(city.plot('lot-a1')!.level).toBe(2);
    refill(city);
    const blocked = city.upgrade('lot-a1');
    expect(blocked.ok).toBe(false);
    expect(blocked.ok ? '' : blocked.reason).toMatch(/City-State/);
  });

  it('marks a change of material as a rebuild', () => {
    const city = rich();
    city.state.epoch = 2;
    city.state.plots['lot-a1'] = { building: 'house', level: 2, job: null };
    city.load(city.state);
    expect(city.upgrade('lot-a1').ok).toBe(true);
    const started = city.drain().find((e) => e.type === 'started');
    expect(started).toMatchObject({ rebuild: true, from: 2, level: 3 });
  });

  it('says so when a cost is more than the city can store', () => {
    const city = rich();
    city.state.epoch = 2;
    city.state.plots['wall'] = { building: 'wall', level: 1, job: null };
    city.load(city.state);
    refill(city);
    const r = city.upgrade('wall');
    expect(r.ok).toBe(false);
    expect(r.ok ? '' : r.reason).toMatch(/storehouse/i);
  });

  it('gives back half the cost on demolition, but never demolishes monuments', () => {
    const city = rich();
    city.build('lot-a1', 'house');
    run(city, 11);
    city.state.resources.timber = 0;
    expect(city.demolish('lot-a1').ok).toBe(true);
    expect(city.state.resources.timber).toBe(Math.floor(levelDef('house', 1)!.cost.timber! / 2));
    expect(city.plot('lot-a1')).toEqual({ building: null, level: 0, job: null });
    city.state.plots['ziggurat'] = { building: 'ziggurat', level: 1, job: null };
    expect(city.demolish('ziggurat').ok).toBe(false);
  });
});

describe('economy', () => {
  it('staffs the most vital trades first when hands are short', () => {
    const city = rich();
    city.state.population = 4;
    city.state.plots['grove-1'] = { building: 'woodcutter', level: 1, job: null };
    city.state.plots['field-1'] = { building: 'farm', level: 1, job: null };
    city.load(city.state);
    const eco = city.economy;
    expect(eco.staff['field-1']).toEqual({ assigned: 3, needed: 3 });
    expect(eco.staff['grove-1']).toEqual({ assigned: 1, needed: 3 });
    expect(eco.gross.timber).toBeCloseTo(6 + 36 / 3, 5);
    expect(eco.employed).toBe(4);
  });

  it('produces by the minute and stops at the storage cap', () => {
    const city = new City(MAP);
    city.state.resources.timber = 0;
    city.state.plots['grove-1'] = { building: 'woodcutter', level: 1, job: null };
    city.load(city.state);
    run(city, 60);
    expect(city.state.resources.timber).toBeCloseTo(42, 0);
    run(city, 600);
    expect(city.state.resources.timber).toBe(city.economy.caps.timber);
  });

  it('storehouses and shrines raise what the city can keep', () => {
    const city = new City(MAP);
    const before = { ...city.economy.caps };
    city.state.plots['lot-a1'] = { building: 'storehouse', level: 1, job: null };
    city.state.plots['lot-a2'] = { building: 'shrine', level: 1, job: null };
    city.load(city.state);
    expect(city.economy.caps.brick).toBe(before.brick + 200);
    expect(city.economy.caps.favour).toBe(before.favour + 50);
  });

  it('people eat, and move in while there is food and room', () => {
    const city = new City(MAP);
    city.state.plots['lot-a1'] = { building: 'house', level: 2, job: null };
    city.state.plots['field-1'] = { building: 'farm', level: 2, job: null };
    city.load(city.state);
    expect(city.economy.eaten).toBeCloseTo(city.state.population * EAT, 5);
    run(city, 600);
    expect(city.state.population).toBe(city.economy.housing);
  });

  it('a city with no food shrinks until it can feed itself, and says so', () => {
    const city = new City(MAP);
    city.state.population = 40;
    city.state.resources.food = 0;
    for (const id of ['lot-a1', 'lot-a2', 'lot-a3', 'lot-c1', 'lot-c2']) city.state.plots[id] = { building: 'house', level: 2, job: null };
    city.load(city.state);
    const events = run(city, 900);
    expect(events.some((e) => e.type === 'starving')).toBe(true);
    expect(city.state.population).toBeLessThan(12);
    expect(city.state.population).toBeGreaterThanOrEqual(MIN_POPULATION);
  });

  it('barters at the market rate and not without a market', () => {
    const city = rich();
    expect(city.barter('timber', 'brick', 50).ok).toBe(false);
    city.state.plots['lot-a1'] = { building: 'market', level: 1, job: null };
    city.load(city.state);
    city.state.resources = { food: 0, timber: 100, brick: 0, favour: 50 };
    expect(city.barter('timber', 'brick', 50).ok).toBe(true);
    expect(city.state.resources).toMatchObject({ timber: 50, brick: 25 });
    expect(city.barter('timber', 'favour', 10).ok).toBe(false);
    expect(city.barter('food', 'brick', 10).ok).toBe(false);
  });
});

describe('epochs', () => {
  it('advances only when people, keystone and stores are all there', () => {
    const city = rich();
    expect(city.canAdvance().ok).toBe(false);
    city.state.population = 40;
    city.state.plots['ziggurat'] = { building: 'ziggurat', level: 1, job: null };
    city.load(city.state);
    refill(city);
    expect(city.epochChecks().every((c) => c.met)).toBe(true);
    expect(city.advanceEpoch().ok).toBe(true);
    expect(city.state.epoch).toBe(2);
    expect(city.drain()).toContainEqual({ type: 'epoch', epoch: 2 });
    expect(city.unlocked('lot-b2')).toBe(true);
    expect(city.economy.crews).toBe(crewsFor(2));
  });

  it('will not advance past the last epoch that is built', () => {
    const city = rich();
    city.state.epoch = 2;
    const r = city.canAdvance();
    expect(r.ok).toBe(false);
    expect(r.ok ? '' : r.reason).toMatch(/not built yet/);
  });
});

describe('determinism and saves', () => {
  const play = (): City => {
    const city = new City(MAP);
    city.build('grove-1', 'woodcutter');
    run(city, 30);
    city.build('field-1', 'farm');
    city.build('lot-a1', 'house');
    run(city, 200);
    city.upgrade('lot-a1');
    run(city, 5);
    return city;
  };

  it('the same actions at the same times give the same city', () => {
    expect(play().state).toEqual(play().state);
  });

  it('a save loads back to the same city, mid-construction included', () => {
    const city = play();
    expect(city.plot('lot-a1')!.job).not.toBeNull();
    const text = serialize(city.state, '2026-12-20T12:00:00Z');
    const loaded = parseSave(text, MAP);
    expect(loaded.ok).toBe(true);
    if (!loaded.ok) return;
    expect(loaded.state).toEqual(city.state);
    const a = new City(MAP, loaded.state), b = city;
    run(a, 120);
    run(b, 120);
    expect(a.state).toEqual(b.state);
  });

  it('survives being shared as text', () => {
    const text = serialize(play().state, 'now');
    const shared = encodeShare(text);
    expect(shared.startsWith('EPOCH1:')).toBe(true);
    expect(decodeShare(shared)).toBe(text);
    expect(decodeShare(`  ${shared}\n`)).toBe(text);
    expect(decodeShare('hello')).toBeNull();
  });

  it('rejects rubbish and drops what it does not recognise', () => {
    expect(parseSave('not json', MAP).ok).toBe(false);
    expect(parseSave('{"game":"other"}', MAP).ok).toBe(false);
    const future = JSON.parse(serialize(new City(MAP).state, ''));
    future.version = 99;
    expect(parseSave(JSON.stringify(future), MAP).ok).toBe(false);

    const odd = JSON.parse(serialize(new City(MAP).state, ''));
    odd.city.plots['lot-a1'] = { building: 'spaceport', level: 3, job: null };
    odd.city.plots['lot-a2'] = { building: 'farm', level: 1, job: null }; // wrong ground
    odd.city.plots['lot-a3'] = { building: 'house', level: 99, job: null };
    odd.city.resources.timber = -5;
    odd.city.epoch = 40;
    const loaded = parseSave(JSON.stringify(odd), MAP);
    expect(loaded.ok).toBe(true);
    if (!loaded.ok) return;
    expect(loaded.state.plots['lot-a1']!.building).toBeNull();
    expect(loaded.state.plots['lot-a2']!.building).toBeNull();
    expect(loaded.state.plots['lot-a3']!.level).toBe(4);
    expect(loaded.state.resources.timber).toBe(0);
    expect(loaded.state.epoch).toBe(2);
  });
});

describe('calendar and goals', () => {
  it('starts in the morning and has short nights', () => {
    expect(hourAt(0)).toBeCloseTo(8, 5);
    expect(dayAt(0)).toBe(1);
    let night = 0;
    for (let t = 0; t < 300; t++) if (hourAt(t) < 5.7 || hourAt(t) >= 19.7) night++;
    expect(night).toBeGreaterThan(50);
    expect(night).toBeLessThan(70);
    expect(dayAt(300)).toBe(2);
  });

  it('walks through the goals in order', () => {
    const city = rich();
    expect(currentGoal(city)!.goal.id).toBe(GOALS[0]!.id);
    city.state.plots['grove-1'] = { building: 'woodcutter', level: 1, job: null };
    expect(currentGoal(city)!.goal.id).toBe(GOALS[1]!.id);
  });
});
