import { describe, expect, it } from 'vitest';
import { City, type CityEvent } from '../src/core/city';
import { DAY_SECONDS, dayAt } from '../src/core/clock';
import { FIRST_HAND_AT, HAND_SIZE, LOOM_DAYS, aspects, inDeck, judge, newFortune, priceOf, standingOf } from '../src/core/fortune';
import { TECH_LIST } from '../src/data/techs';
import { parseSave, serialize } from '../src/core/save';
import { ASPECT_INFO, CARDS, type CardDef } from '../src/data/cards';
import { RIVER_VALLEY as MAP } from '../src/data/maps/riverValley';
import { ALL_TECHS, know, refill, run } from './helpers';

/** The seconds from the founding of a city to its first dawn. */
const FIRST_DAWN = 262;
const card = (id: string): CardDef => CARDS[id] as CardDef;

/** Put a hand of our choosing on the table. */
function give(city: City, ...ids: string[]): void {
  const f = city.state.fortune;
  f.hand = { day: f.day, extra: false, cards: ids.map((id) => ({ id, roll: 0.5 })) };
}

/** Run to just after the next dawn. */
function toDawn(city: City): CityEvent[] {
  const next = dayAt(city.state.time) + 1;
  const events: CityEvent[] = [];
  while (dayAt(city.state.time) < next) events.push(...run(city, 1));
  return events;
}

const of = <T extends CityEvent['type']>(events: CityEvent[], type: T): Extract<CityEvent, { type: T }>[] =>
  events.filter((e): e is Extract<CityEvent, { type: T }> => e.type === type);

describe('the hand at dawn', () => {
  it('is dealt soon after the founding, at the first dawn and at every dawn after', () => {
    const city = new City(MAP);
    expect(city.state.fortune.hand).toBeNull();
    // A new city does not wait for a dawn to be dealt its first hand.
    expect(of(run(city, FIRST_HAND_AT - 1), 'hand').length).toBe(0);
    expect(of(run(city, 2), 'hand').length).toBe(1);
    expect(city.state.fortune.hand?.day).toBe(1);
    expect(city.hand.length).toBe(HAND_SIZE);
    for (const h of city.hand) expect(h.card.looms, h.card.id).toBeFalsy();
    const first = run(city, FIRST_DAWN - FIRST_HAND_AT - 1);
    expect(of(first, 'hand').length).toBe(1);
    const hand = city.state.fortune.hand;
    expect(hand?.day).toBe(2);
    expect(hand?.cards.length).toBe(HAND_SIZE);
    expect(new Set(hand?.cards.map((c) => c.id)).size).toBe(HAND_SIZE);
    for (const c of hand?.cards ?? []) expect(inDeck(new City(MAP), card(c.id), 2), c.id).toBe(true);
    expect(of(toDawn(city), 'hand').length).toBe(1);
    expect(city.state.fortune.hand?.day).toBe(3);
  });

  it('holds no trouble on the first morning', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const city = new City(MAP, City.found(MAP, seed));
      run(city, FIRST_DAWN);
      for (const h of city.hand) expect(h.card.looms, `seed ${seed}: ${h.card.id}`).toBeFalsy();
    }
  });

  it('is the same for the same city and different for another', () => {
    const story = (seed: number): string => {
      const city = new City(MAP, City.found(MAP, seed));
      const seen: string[] = [];
      run(city, FIRST_DAWN);
      for (let day = 0; day < 6; day++) {
        seen.push(city.hand.map((h) => `${h.card.id}@${h.roll.toFixed(4)}`).join(','));
        city.passHand();
        toDawn(city);
      }
      return seen.join(' | ');
    };
    expect(story(11)).toBe(story(11));
    expect(new Set([story(11), story(12), story(13), story(14)]).size).toBe(4);
  });

  it('lapses if nobody answers it, and what loomed in it is on its way', () => {
    const city = new City(MAP);
    run(city, FIRST_DAWN);
    give(city, 'river-in-flood', 'soft-rains');
    const events = toDawn(city);
    expect(of(events, 'looms').map((e) => e.card)).toEqual(['river-in-flood']);
    expect(city.state.fortune.hand?.day).toBe(3);
    expect(city.state.fortune.looming).toEqual([{ card: 'river-in-flood', due: 2 + LOOM_DAYS }]);
  });
});

describe('playing a card', () => {
  it('pays the price, does what it says and goes into the chronicle', () => {
    const city = new City(MAP);
    run(city, FIRST_DAWN);
    refill(city);
    give(city, 'cedar-rafts', 'soft-rains');
    const option = card('cedar-rafts').options[0];
    const price = priceOf(city, option);
    expect(price.food).toBe(Math.ceil(0.2 * city.economy.caps.food));
    city.state.resources.timber = 20;
    expect(city.playCard(0, 0).ok).toBe(true);
    const played = of(city.drain(), 'card')[0]!;
    expect(played).toMatchObject({ card: 'cedar-rafts', option: 0, grade: 0, how: 'chosen' });
    // A new settlement knows nothing of trade: the worst grade, a quarter of a store of timber, give or take the roll.
    expect(played.result.gain.timber).toBe(Math.round(0.25 * city.economy.caps.timber));
    expect(city.state.resources.timber).toBeCloseTo(20 + played.result.gain.timber, 5);
    expect(city.state.resources.food).toBeCloseTo(city.economy.caps.food - (price.food ?? 0), 5);
    expect(city.state.fortune.hand).toBeNull();
    expect(city.state.fortune.chronicle).toEqual([{ day: 2, card: 'cedar-rafts', option: 0, grade: 0, how: 'chosen' }]);
    expect(city.state.fortune.played['cedar-rafts']).toBe(2);
    // Played, it rests.
    expect(inDeck(city, card('cedar-rafts'), 3)).toBe(false);
    expect(inDeck(city, card('cedar-rafts'), 2 + 6)).toBe(true);
  });

  it('is refused when the city cannot pay, or there is no such card', () => {
    const city = new City(MAP);
    run(city, FIRST_DAWN);
    give(city, 'cedar-rafts');
    city.state.resources.food = 3;
    expect(city.playCard(0, 0).ok).toBe(false);
    expect(city.playCard(2, 0).ok).toBe(false);
    expect(city.playCard(0, 5).ok).toBe(false);
    expect(city.state.fortune.hand).not.toBeNull();
    expect(city.passHand().ok).toBe(true);
    expect(city.passHand().ok).toBe(false);
  });

  it('never fills a store past what it can hold', () => {
    const city = new City(MAP);
    run(city, FIRST_DAWN);
    refill(city);
    give(city, 'cedar-rafts');
    city.playCard(0, 0);
    expect(city.state.resources.timber).toBeLessThanOrEqual(city.economy.caps.timber);
  });

  it('goes better for a city that has made itself ready', () => {
    // Ready for a flood means the works: everything in that field and what the card names, and little else.
    const flood = card('river-in-flood');
    const works = [...TECH_LIST.filter((t) => t.tree === ASPECT_INFO.works.tree).map((t) => t.id), ...(flood.options[0].judge?.techs ?? [])];
    const plain = new City(MAP), ready = know(new City(MAP), ...works);
    expect(judge(plain, flood, flood.options[0])?.grade).toBe(0);
    expect(judge(ready, flood, flood.options[0])?.grade).toBe(2);
    expect(aspects(plain).works).toBe(0);
    expect(aspects(ready).works).toBeGreaterThan(8);
    // And the verdict says what it turned on.
    const v = judge(ready, flood, flood.options[0])!;
    expect(v.techs.map((t) => t.id)).toEqual(['shaduf', 'earthworks', 'canals']);
    expect(v.techs.every((t) => t.known)).toBe(true);
  });

  it('raises the bar as the city grows, so that its shape is what tells', () => {
    const flood = card('river-in-flood'), option = flood.options[0];
    const small = new City(MAP), great = know(new City(MAP), ...ALL_TECHS);
    const low = judge(small, flood, option)!, high = judge(great, flood, option)!;
    // The marks as written hold for a young city, and climb with a grown one, both together.
    expect(low.marks).toEqual(option.judge!.marks);
    expect(high.marks[0]).toBeGreaterThan(low.marks[0] + 5);
    expect(high.marks[1] - high.marks[0]).toBeCloseTo(low.marks[1] - low.marks[0], 6);
    expect(standingOf(aspects(great))).toBeGreaterThan(standingOf(aspects(small)) + 5);
    // A city that knows everything is ready for a flood, but no more than it is for anything else.
    const works = TECH_LIST.filter((t) => t.tree === ASPECT_INFO.works.tree).map((t) => t.id);
    const keen = judge(know(new City(MAP), ...works), flood, option)!;
    expect(keen.score - keen.marks[1]).toBeGreaterThan(high.score - high.marks[1]);
  });
});

describe('what looms', () => {
  it('comes by itself two dawns after it was passed over', () => {
    const city = new City(MAP);
    run(city, FIRST_DAWN);
    give(city, 'river-in-flood', 'soft-rains');
    expect(city.passHand().ok).toBe(true);
    expect(of(city.drain(), 'looms')).toEqual([{ type: 'looms', card: 'river-in-flood', due: 4 }]);
    // It cannot be dealt again while it is on its way.
    expect(inDeck(city, card('river-in-flood'), 3)).toBe(false);
    city.passHand();
    expect(of(toDawn(city), 'card').length).toBe(0);
    city.passHand();
    city.state.resources.food = 100;
    const struck = of(toDawn(city), 'card');
    expect(struck.length).toBe(1);
    expect(struck[0]).toMatchObject({ card: 'river-in-flood', how: 'struck', grade: 0 });
    expect(struck[0]!.result.lose.food).toBeGreaterThan(20);
    expect(city.state.fortune.looming).toEqual([]);
    expect(city.state.fortune.chronicle.at(-1)).toMatchObject({ card: 'river-in-flood', how: 'struck', day: 4 });
  });

  it('pays a little on top when it is faced by choice', () => {
    const city = new City(MAP);
    run(city, FIRST_DAWN);
    give(city, 'river-in-flood');
    city.state.resources.timber = 0;
    city.playCard(0, 0);
    const played = of(city.drain(), 'card')[0]!;
    expect(played.result.gain.timber).toBe(Math.round(0.1 * city.economy.caps.timber));
    expect(city.state.fortune.looming).toEqual([]);
  });

  it('sets the city back for a while, and then is over', () => {
    const city = new City(MAP);
    run(city, FIRST_DAWN);
    give(city, 'river-in-flood');
    expect(city.mods.output.farm).toBe(0);
    city.playCard(0, 0);
    city.drain();
    expect(city.mods.output.farm).toBeCloseTo(-0.4, 5);
    expect(city.state.fortune.effects.length).toBe(1);
    // While it runs it is not dealt again.
    expect(inDeck(city, card('river-in-flood'), 20)).toBe(false);
    const events = run(city, 2 * DAY_SECONDS + 1);
    expect(of(events, 'ended').map((e) => e.card)).toEqual(['river-in-flood']);
    expect(city.mods.output.farm).toBe(0);
    expect(city.state.fortune.effects).toEqual([]);
  });

  it('cannot stop a city working altogether, however much goes wrong at once', () => {
    const city = new City(MAP);
    city.state.plots['field-1'] = { building: 'farm', level: 1, job: null };
    city.load(city.state);
    const before = city.economy.gross.food;
    const f = city.state.fortune;
    f.effects.push({ card: 'river-in-flood', option: 0, grade: 0, until: 1e9 }, { card: 'coughing-sickness', option: 0, grade: 0, until: 1e9 });
    city.load(city.state);
    expect(city.economy.gross.food).toBeLessThan(before);
    expect(city.economy.gross.food).toBeGreaterThan(0);
    expect(city.economy.growth).toBeGreaterThan(0);
  });
});

describe('stories', () => {
  it('go on the next morning, down the road that was chosen', () => {
    const city = new City(MAP);
    run(city, FIRST_DAWN + DAY_SECONDS);
    refill(city);
    give(city, 'stranger-at-the-edge', 'soft-rains');
    expect(city.playCard(0, 0).ok).toBe(true);
    expect(city.state.fortune.flags).toEqual({ 'stranger-nursed': 3 });
    // Not the same day…
    expect(inDeck(city, card('stranger-fever-breaks'), 3)).toBe(false);
    toDawn(city);
    // …but first thing the next.
    expect(city.hand.map((h) => h.card.id)).toContain('stranger-fever-breaks');
    expect(city.hand.map((h) => h.card.id)).not.toContain('stranger-asked-after');
    const at = city.hand.findIndex((h) => h.card.id === 'stranger-fever-breaks');
    city.playCard(at, 0);
    expect(Object.keys(city.state.fortune.flags)).toEqual(['stranger-debt']);
    // The debt is remembered three dawns later, not before.
    expect(inDeck(city, card('stranger-returns'), 5)).toBe(false);
    expect(inDeck(city, card('stranger-returns'), 7)).toBe(true);
    // An opening is told once.
    expect(inDeck(city, card('stranger-at-the-edge'), 30)).toBe(false);
  });

  it('keep coming back until they are answered', () => {
    const city = new City(MAP);
    run(city, FIRST_DAWN + DAY_SECONDS);
    give(city, 'stranger-at-the-edge');
    city.playCard(0, 1);
    for (let i = 0; i < 2; i++) toDawn(city);
    expect(city.hand.map((h) => h.card.id)).toContain('stranger-asked-after');
    city.passHand();
    toDawn(city);
    expect(city.hand.map((h) => h.card.id)).toContain('stranger-asked-after');
  });
});

describe('legends', () => {
  const lot = 'lot-c1';

  it('can be raised only by a city that fortune has offered them to', () => {
    const city = know(new City(MAP), ...ALL_TECHS);
    city.state.epoch = 2;
    city.load(city.state);
    refill(city);
    expect(city.canBuild(lot, 'garden')).toEqual({ ok: false, reason: 'Only fortune can offer this.' });
    give(city, 'plan-of-a-garden');
    expect(city.playCard(0, 0).ok).toBe(true);
    expect(of(city.drain(), 'legend')).toEqual([{ type: 'legend', building: 'garden' }]);
    expect(city.state.fortune.legends).toEqual(['garden']);
    // The offer is not made twice.
    expect(inDeck(city, card('plan-of-a-garden'), 40)).toBe(false);
    refill(city);
    city.state.resources.favour = 500;
    expect(city.build(lot, 'garden').ok).toBe(true);
  });

  it('change the whole city while they stand, bring cards of their own, and earn a hand when finished', () => {
    const city = know(new City(MAP), ...ALL_TECHS);
    city.state.epoch = 2;
    city.state.fortune.legends = ['garden'];
    city.state.resources = { food: 5000, timber: 5000, brick: 5000, favour: 5000 };
    city.load(city.state);
    const eat = city.mods.eat;
    expect(inDeck(city, card('garden-in-flower'), 30)).toBe(false);
    expect(city.build(lot, 'garden').ok).toBe(true);
    city.state.fortune.hand = null;
    const events: CityEvent[] = [];
    for (let i = 0; i < 400 && city.plot(lot)?.level !== 1; i++) {
      events.push(...run(city, 1));
      if (city.plot(lot)?.level !== 1) city.state.fortune.hand = null;
    }
    expect(city.plot(lot)?.level).toBe(1);
    expect(city.mods.eat).toBeCloseTo(eat - 0.08, 5);
    expect(inDeck(city, card('garden-in-flower'), 30)).toBe(true);
    // Finishing it earned a hand over and above the dawn's, with no trouble in it.
    expect(of(events, 'hand').some((e) => e.extra)).toBe(true);
    expect(city.hand.length).toBeGreaterThan(0);
    for (const h of city.hand) expect(h.card.looms).toBeFalsy();
    // There is only ever one, and it stands for good.
    expect(city.canBuild('lot-c2', 'garden').ok).toBe(false);
    expect(city.demolish(lot).ok).toBe(false);
  });

  it('are owed, not lost, when a hand is already on the table', () => {
    const city = know(new City(MAP), ...ALL_TECHS);
    run(city, FIRST_DAWN);
    expect(city.state.fortune.hand).not.toBeNull();
    const open = city.masteryOpen()[0]!;
    expect(city.chooseMastery(open.tree, open.tier, 0).ok).toBe(true);
    expect(city.state.fortune.owed).toBe(1);
    expect(city.state.fortune.hand?.extra).toBe(false);
    city.passHand();
    expect(city.state.fortune.owed).toBe(0);
    expect(city.state.fortune.hand?.extra).toBe(true);
  });
});

describe('saving the deck', () => {
  it('comes back exactly as it was', () => {
    const city = new City(MAP);
    run(city, FIRST_DAWN + DAY_SECONDS);
    refill(city);
    give(city, 'stranger-at-the-edge', 'river-in-flood', 'cedar-rafts');
    city.playCard(0, 0);
    toDawn(city);
    give(city, 'river-in-flood');
    city.playCard(0, 0);
    city.state.fortune.legends = ['tower'];
    toDawn(city);
    const f = city.state.fortune;
    expect(f.hand).not.toBeNull();
    expect(f.effects.length + f.looming.length).toBeGreaterThan(0);
    const loaded = parseSave(serialize(city.state, 'now'), MAP);
    expect(loaded.ok).toBe(true);
    if (!loaded.ok) return;
    expect(loaded.state.fortune).toEqual(f);
    // And the loaded city is dealt the same hands from then on.
    const again = new City(MAP, loaded.state);
    city.passHand();
    again.passHand();
    toDawn(city);
    toDawn(again);
    expect(again.state.fortune.hand).toEqual(city.state.fortune.hand);
  });

  it('gives a city saved before there was a deck a fresh one', () => {
    const city = new City(MAP);
    run(city, FIRST_DAWN + 3 * DAY_SECONDS);
    const file = JSON.parse(serialize(city.state, 'then'));
    file.version = 2;
    delete file.city.fortune;
    const loaded = parseSave(JSON.stringify(file), MAP);
    expect(loaded.ok).toBe(true);
    if (!loaded.ok) return;
    expect(loaded.state.fortune).toEqual(newFortune(5));
    // Its first hand comes at the next dawn.
    const again = new City(MAP, loaded.state);
    expect(of(toDawn(again), 'hand').length).toBe(1);
  });

  it('throws away whatever it does not recognise', () => {
    const city = new City(MAP);
    run(city, FIRST_DAWN);
    const file = JSON.parse(serialize(city.state, 'then'));
    file.city.fortune = {
      day: 99, draws: -4, owed: 40,
      hand: { day: 2, cards: [{ id: 'no-such-card', roll: 0.5 }, { id: 'soft-rains', roll: 7 }, { id: 'soft-rains', roll: 0.1 }] },
      effects: [{ card: 'nope', option: 0, grade: 2, until: 1e9 }, { card: 'river-in-flood', option: 9, grade: 5, until: 1e9 }, { card: 'soft-rains', option: 0, grade: 1, until: 1 }],
      looming: [{ card: 'river-in-flood', due: -3 }, 'x'],
      flags: { ok: 2, bad: 'x' }, dealt: { 'no-such-card': 2, 'soft-rains': 2 }, played: 7,
      legends: ['garden', 'house', 'garden', 12], chronicle: [{ day: 2, card: 'soft-rains', option: 0, grade: 1, how: 'chosen' }, { card: 'gone' }],
    };
    const loaded = parseSave(JSON.stringify(file), MAP);
    expect(loaded.ok).toBe(true);
    if (!loaded.ok) return;
    const f = loaded.state.fortune;
    expect(f.day).toBe(2);
    expect(f.draws).toBe(0);
    expect(f.owed).toBe(2);
    expect(f.hand?.cards).toEqual([{ id: 'soft-rains', roll: 1 }]);
    expect(f.effects).toEqual([{ card: 'river-in-flood', option: 0, grade: 0, until: 1e9 }]);
    expect(f.looming).toEqual([{ card: 'river-in-flood', due: 3 }]);
    expect(f.flags).toEqual({ ok: 2 });
    expect(f.dealt).toEqual({ 'soft-rains': 2 });
    expect(f.played).toEqual({});
    expect(f.legends).toEqual(['garden']);
    expect(f.chronicle).toEqual([{ day: 2, card: 'soft-rains', option: 0, grade: 1, how: 'chosen' }]);
    // A city can be run from it.
    expect(() => run(new City(MAP, loaded.state), 2 * DAY_SECONDS)).not.toThrow();
  });
});
