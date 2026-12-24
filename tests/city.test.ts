import { describe, expect, it } from 'vitest';
import { CAMP_HOUSING, City, EAT, MIN_POPULATION, crewsFor, type CityEvent } from '../src/core/city';
import { hourAt } from '../src/core/clock';
import { currentGoal } from '../src/core/goals';
import { decodeShare, encodeShare, parseSave, serialize } from '../src/core/save';
import { GOALS, H, MAP, calm, edit, levelDef, refill, rich, rounds } from './helpers';

/** The dawns of a city whose fortune is kept out of the way: what each dawn does to the stores and the people, and nothing else. */
function dawns(city: City, n: number): void {
  for (let i = 0; i < n; i++) {
    edit(city, calm);
    city.dawn();
  }
}

describe('founding', () => {
  it('starts with settlers, stores and empty plots', () => {
    const city = new City(H);
    expect(city.state.population).toBe(MAP.start.population);
    expect(city.state.epoch).toBe(1);
    expect(Object.values(city.state.plots).every((p) => p.building === null)).toBe(true);
    expect(city.economy.housing).toBe(CAMP_HOUSING);
  });

  it('can never be stuck: the settlers gather a little food and timber on their own', () => {
    const city = new City(H);
    city.state.resources = { food: 0, timber: 0, brick: 0, favour: 0 };
    rounds(city, 4);
    expect(city.state.resources.timber).toBeGreaterThanOrEqual(levelDef('woodcutter', 1)!.cost.timber!);
    expect(city.state.population).toBeGreaterThanOrEqual(MIN_POPULATION);
  });
});

describe('building', () => {
  it('refuses only the ground that is closed to a building, locked ground and occupied ground', () => {
    const city = rich();
    // A land building may stand on any land site (R2): a farm on a town lot, a house in the fields.
    expect(city.build('lot-a1', 'farm').ok).toBe(true);
    expect(city.build('field-1', 'house').ok).toBe(true);
    // What needs water does not: a fishery away from the bank is refused in the heritage's own words.
    const dry = city.build('lot-a2', 'fishery');
    expect(dry.ok).toBe(false);
    expect(dry.ok ? '' : dry.reason).toBe(H.refusal('fishery', 'lot'));
    expect(H.refusal('fishery', 'lot')).toMatch(/needs water/i);
    expect(city.build('lot-b2', 'house').ok).toBe(false); // opens in epoch II
    expect(city.build('nowhere', 'house').ok).toBe(false);
    expect(city.build('lot-a2', 'house').ok).toBe(true);
    expect(city.build('lot-a2', 'house').ok).toBe(false); // occupied
    expect(city.build('lot-a1', 'house').ok).toBe(false); // occupied by the farm
  });

  it('charges the cost up front and refuses what the city cannot afford', () => {
    const city = new City(H);
    city.state.resources.timber = 25;
    expect(city.build('lot-a1', 'house').ok).toBe(true);
    expect(city.state.resources.timber).toBe(5);
    const second = city.build('lot-a2', 'house');
    expect(second.ok).toBe(false);
    expect(second.ok ? '' : second.reason).toMatch(/timber/i);
  });

  it('allows more than one market', () => {
    const city = rich();
    expect(city.build('lot-a1', 'market').ok).toBe(true);
    expect(city.build('lot-a2', 'market').ok).toBe(true);
    expect(city.count('market')).toBe(2);
  });

  it('keeps the wall and the monument to their own sites, one each', () => {
    for (const [id, own, elsewhere] of [['wall', 'wall', 'lot-a3'], ['ziggurat', 'ziggurat', 'lot-c1']] as const) {
      const city = rich();
      const away = city.build(elsewhere, id);
      expect(away.ok).toBe(false);
      expect(away.ok ? '' : away.reason).toBe(H.refusal(id, 'lot'));
      expect(city.build(own, id).ok).toBe(true);
      expect(city.count(id)).toBe(1);
      const again = city.build(own, id);
      expect(again.ok).toBe(false);
      // Nothing else is built on the site that is kept for them.
      const other = rich().build(own, 'house');
      expect(other.ok).toBe(false);
      expect(other.ok ? '' : other.reason).toBe(H.refusal('house', id === 'wall' ? 'wall' : 'monument'));
    }
  });

  // "Finishes a building after its build time" is replaced: nothing takes time, a building stands at once
  // and takes one of the day's crew-days (section 2.2 of the round brief).
  it('stands at once, takes a crew-day and reports it', () => {
    const city = rich();
    expect(city.economy.crewsLeft).toBe(crewsFor(1));
    expect(city.build('lot-a1', 'house')).toEqual({ ok: true });
    expect(city.drain()).toEqual([{ type: 'built', plot: 'lot-a1', building: 'house', level: 1, from: 0, rebuild: false }]);
    expect(city.plot('lot-a1')).toEqual({ building: 'house', level: 1 });
    expect(city.economy.housing).toBe(CAMP_HOUSING + levelDef('house', 1)!.housing!);
    expect(city.state.round.built).toBe(1);
    expect(city.economy.crewsLeft).toBe(crewsFor(1) - 1);
  });

  // "Works only as many jobs at once as there are crews, oldest first" is replaced by the same limit as it now
  // is: as many builds in a day as there are crew-days, and a fresh set at each dawn.
  it('builds as many things in a day as there are crew-days, and a fresh day brings fresh crews', () => {
    const city = rich();
    const lots = ['lot-a1', 'lot-a2', 'lot-a3', 'lot-c1'];
    const crews = crewsFor(1);
    expect(crews).toBe(3);
    lots.forEach((id, i) => expect(city.build(id, 'house').ok, id).toBe(i < crews));
    expect(city.build(lots[crews]!, 'house')).toEqual({ ok: false, reason: "The crews have done their day's work." });
    expect(lots.map((id) => city.plot(id)!.level)).toEqual([1, 1, 1, 0]);
    // Upgrading takes a crew as well, and pulling down and bartering do not.
    expect(city.upgrade('lot-a1')).toEqual({ ok: false, reason: "The crews have done their day's work." });
    expect(city.demolish('lot-a3').ok).toBe(true);
    expect(city.economy.crewsLeft).toBe(0);
    rounds(city, 1);
    refill(city);
    expect(city.economy.crewsLeft).toBe(crews);
    expect(city.build(lots[crews]!, 'house').ok).toBe(true);
    expect(city.upgrade('lot-a1').ok).toBe(true);
    expect(city.state.round.built).toBe(2);
  });

  it('upgrades level by level and stops at the epoch limit', () => {
    const city = rich();
    expect(city.build('lot-a1', 'house').ok).toBe(true);
    // No job to wait for: the next level can be raised the same day.
    expect(city.upgrade('lot-a1').ok).toBe(true);
    expect(city.plot('lot-a1')!.level).toBe(2);
    refill(city);
    const blocked = city.upgrade('lot-a1');
    expect(blocked.ok).toBe(false);
    expect(blocked.ok ? '' : blocked.reason).toMatch(/City-State/);
  });

  it('marks a change of material as a rebuild', () => {
    const city = rich();
    city.state.epoch = 2;
    city.state.plots['lot-a1'] = { building: 'house', level: 2 };
    city.load(city.state);
    expect(city.upgrade('lot-a1').ok).toBe(true);
    const built = city.drain().find((e) => e.type === 'built');
    expect(built).toMatchObject({ rebuild: true, from: 2, level: 3 });
  });

  it('says so when a cost is more than the city can store', () => {
    const city = rich();
    city.state.epoch = 2;
    city.state.plots['wall'] = { building: 'wall', level: 1 };
    city.load(city.state);
    refill(city);
    const r = city.upgrade('wall');
    expect(r.ok).toBe(false);
    expect(r.ok ? '' : r.reason).toMatch(/storehouse/i);
  });

  it('gives back half the cost on demolition, but never demolishes monuments', () => {
    const city = rich();
    city.build('lot-a1', 'house');
    city.state.resources.timber = 0;
    expect(city.demolish('lot-a1').ok).toBe(true);
    expect(city.state.resources.timber).toBe(Math.floor(levelDef('house', 1)!.cost.timber! / 2));
    expect(city.plot('lot-a1')).toEqual({ building: null, level: 0 });
    city.state.plots['ziggurat'] = { building: 'ziggurat', level: 1 };
    expect(city.demolish('ziggurat').ok).toBe(false);
  });
});

describe('economy', () => {
  it('staffs the most vital trades first when hands are short', () => {
    const city = rich();
    city.state.population = 4;
    city.state.plots['grove-1'] = { building: 'woodcutter', level: 1 };
    city.state.plots['field-1'] = { building: 'farm', level: 1 };
    city.load(city.state);
    const eco = city.economy;
    expect(eco.staff['field-1']).toEqual({ assigned: 3, needed: 3 });
    expect(eco.staff['grove-1']).toEqual({ assigned: 1, needed: 3 });
    expect(eco.gross.timber).toBeCloseTo(6 + 36 / 3, 5);
    expect(eco.employed).toBe(4);
  });

  it('produces a round at a time and stops at the storage cap', () => {
    const city = new City(H);
    city.state.resources.timber = 0;
    city.state.plots['grove-1'] = { building: 'woodcutter', level: 1 };
    city.load(city.state);
    // What the economy makes by the minute, a dawn brings in one and a half minutes' worth of.
    const perMinute = city.economy.gross.timber;
    expect(perMinute).toBeCloseTo(42, 0);
    dawns(city, 1);
    expect(city.state.resources.timber).toBeCloseTo(perMinute * 1.5, 5);
    dawns(city, 20);
    expect(city.state.resources.timber).toBe(city.economy.caps.timber);
  });

  it('storehouses and shrines raise what the city can keep', () => {
    const city = new City(H);
    const before = { ...city.economy.caps };
    city.state.plots['lot-a1'] = { building: 'storehouse', level: 1 };
    city.state.plots['lot-a2'] = { building: 'shrine', level: 1 };
    city.load(city.state);
    expect(city.economy.caps.brick).toBe(before.brick + 200);
    expect(city.economy.caps.favour).toBe(before.favour + 50);
  });

  it('people eat, and move in while there is food and room', () => {
    const city = new City(H);
    city.state.plots['lot-a1'] = { building: 'house', level: 2 };
    city.state.plots['field-1'] = { building: 'farm', level: 2 };
    city.load(city.state);
    expect(city.economy.eaten).toBeCloseTo(city.state.population * EAT, 5);
    dawns(city, 12);
    expect(city.state.population).toBe(city.economy.housing);
  });

  it('a city with no food shrinks until it can feed itself, and says so at the dawn', () => {
    const city = new City(H);
    city.state.population = 40;
    city.state.resources.food = 0;
    for (const id of ['lot-a1', 'lot-a2', 'lot-a3', 'lot-c1', 'lot-c2']) city.state.plots[id] = { building: 'house', level: 2 };
    city.load(city.state);
    expect(city.state.starving).toBe(false);
    // It is not starving until a dawn finds it so.
    dawns(city, 1);
    expect(city.state.starving).toBe(true);
    expect(city.drain().filter((e) => e.type === 'starving')).toHaveLength(1);
    expect(city.state.population).toBeLessThan(40);
    const events: CityEvent[] = [];
    for (let i = 0; i < 12; i++) {
      dawns(city, 1);
      events.push(...city.drain());
    }
    expect(city.state.population).toBeLessThan(12);
    expect(city.state.population).toBeGreaterThanOrEqual(MIN_POPULATION);
    // Once there are few enough to live on what the settlers gather, it is fed again (and, with roofs to spare,
    // it may grow past that and starve again: the city keeps itself near what the ground will feed).
    expect(events.some((e) => e.type === 'fed')).toBe(true);
  });

  it('barters at the market rate and not without a market', () => {
    const city = rich();
    expect(city.barter('timber', 'brick', 50).ok).toBe(false);
    city.state.plots['lot-a1'] = { building: 'market', level: 1 };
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
    city.state.plots['ziggurat'] = { building: 'ziggurat', level: 1 };
    city.load(city.state);
    refill(city);
    expect(city.epochChecks().every((c) => c.met)).toBe(true);
    expect(city.advanceEpoch().ok).toBe(true);
    expect(city.state.epoch).toBe(2);
    expect(city.drain()).toContainEqual({ type: 'epoch', epoch: 2 });
    expect(city.unlocked('lot-b2')).toBe(true);
    expect(city.economy.crews).toBe(crewsFor(2));
    // The round the city entered the epoch in is kept: its neighbours arrive from then.
    expect(city.state.round.epochAt).toBe(city.state.round.no);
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
  /** A city part-way through a day: it has built, bought discoveries and wants more, and the crews have worked. */
  const play = (): City => {
    const city = new City(H);
    city.build('grove-1', 'woodcutter');
    city.research('weaving');
    city.research('council');
    rounds(city, 2);
    city.build('field-1', 'farm');
    city.build('lot-a1', 'house');
    rounds(city, 7);
    city.upgrade('lot-a1');
    city.state.insight = 0; // so the next discoveries are only wanted, and still on the list when the city is saved
    city.want('herding');
    city.want('donkeys');
    return city;
  };

  it('the same actions in the same rounds give the same city', () => {
    expect(play().state).toEqual(play().state);
  });

  it('a save loads back to the same city, mid-day and with wants still to be bought', () => {
    const city = play();
    expect(city.state.round.phase).toBe('day');
    expect(city.state.round.built).toBeGreaterThan(0);
    expect(city.state.queue).toEqual(['herding', 'donkeys']);
    expect(city.knows('weaving') && city.knows('council')).toBe(true);
    const text = serialize(city.state, '2026-12-20T12:00:00Z');
    const loaded = parseSave(text);
    expect(loaded.ok).toBe(true);
    if (!loaded.ok) return;
    expect(loaded.state).toEqual(city.state);
    const a = new City(H, loaded.state), b = city;
    rounds(a, 8);
    rounds(b, 8);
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
    expect(parseSave('not json').ok).toBe(false);
    expect(parseSave('{"game":"other"}').ok).toBe(false);
    const future = JSON.parse(serialize(new City(H).state, ''));
    future.version = 99;
    expect(parseSave(JSON.stringify(future)).ok).toBe(false);

    const odd = JSON.parse(serialize(new City(H).state, ''));
    odd.city.plots['lot-a1'] = { building: 'spaceport', level: 3 };
    odd.city.plots['lot-a2'] = { building: 'fishery', level: 1 }; // ground it is closed to
    odd.city.plots['lot-a3'] = { building: 'house', level: 99 };
    odd.city.plots['lot-c1'] = { building: 'farm', level: 1 }; // away from home, which is allowed
    odd.city.resources.timber = -5;
    odd.city.epoch = 40;
    const loaded = parseSave(JSON.stringify(odd));
    expect(loaded.ok).toBe(true);
    if (!loaded.ok) return;
    expect(loaded.state.plots['lot-a1']!.building).toBeNull();
    expect(loaded.state.plots['lot-a2']!.building).toBeNull();
    expect(loaded.state.plots['lot-c1']!.building).toBe('farm');
    expect(loaded.state.plots['lot-a3']!.level).toBe(4);
    expect(loaded.state.resources.timber).toBe(0);
    expect(loaded.state.epoch).toBe(2);
  });
});

describe('the calendar and goals', () => {
  // The scene still lights the valley by the hour, off a clock of its own (clock.ts keeps hourAt for it).
  it('lights the valley from the morning, with short nights', () => {
    expect(hourAt(0)).toBeCloseTo(8, 5);
    let night = 0;
    for (let t = 0; t < 300; t++) if (hourAt(t) < 5.7 || hourAt(t) >= 19.7) night++;
    expect(night).toBeGreaterThan(50);
    expect(night).toBeLessThan(70);
  });

  // "dayAt" is gone with the clock: the city's calendar is the round, and every dawn is the next day.
  it('keeps its calendar in rounds: it starts in the first, and each dawn is the next', () => {
    const city = new City(H);
    expect(city.state.round.no).toBe(1);
    rounds(city, 1);
    expect(city.state.round.no).toBe(2);
    expect(city.state.fortune.day).toBe(2);
    expect(city.state.region.day).toBe(2);
    rounds(city, 3);
    expect(city.state.round.no).toBe(5);
  });

  it('walks through the goals in order', () => {
    const city = rich();
    expect(currentGoal(city)!.goal.id).toBe(GOALS[0]!.id);
    city.state.plots['grove-1'] = { building: 'woodcutter', level: 1 };
    expect(currentGoal(city)!.goal.id).toBe(GOALS[1]!.id);
  });
});
