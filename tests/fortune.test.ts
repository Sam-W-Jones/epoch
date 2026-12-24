import { describe, expect, it } from 'vitest';
import { City, type CityEvent } from '../src/core/city';
import { FIRST_TROUBLE_DAY, HAND_SIZE, LOOM_DAYS, aspects, firstEpoch, inDeck, judge, markRef, marksFor, newFortune, priceOf, roundOfDay, standingOf } from '../src/core/fortune';
import { parseSave, serialize } from '../src/core/save';
import { ASPECT_INFO, type CardDef, type OptionDef } from '../src/data/cards';
import { ALL_TECHS, CARDS, H, PURE_GATES, TECH_LIST, answerHand, edit, know, refill, rounds } from './helpers';

const card = (id: string): CardDef => CARDS[id] as CardDef;

/**
 * A city plainly below a judge's marks. A new city is not: it is smaller than any card is written for, so it
 * finds every middle mark at nothing. This one has grown, but in nothing the judge asks about: it knows every
 * discovery outside the judge's fields that only unlocks things (so nothing these tests count moves), which
 * lifts its marks off nothing, and it has nothing to show the judge.
 */
function plainFor(option: OptionDef): City {
  const j = option.judge!;
  const fields = new Set(j.aspects.map((a) => ASPECT_INFO[a].tree));
  return know(new City(H), ...PURE_GATES.filter((t) => !fields.has(H.techs[t].tree) && !(j.techs ?? []).includes(t)));
}

/** Put a hand of our choosing on the table. */
function give(city: City, ...ids: string[]): void {
  const f = city.state.fortune;
  f.hand = { day: f.day, extra: false, cards: ids.map((id) => ({ id, roll: 0.5 })) };
}

/**
 * The next dawn, straight: the part of it that belongs to fortune (the deck, the hand, what was due).
 * In play a hand is always answered before the city meets its neighbour, so this is also how these
 * tests let one lapse, as a saved game left mid-hand would.
 */
function toDawn(city: City): CityEvent[] {
  city.dawn();
  return city.drain();
}

/** Jump to a round that a story waits for, without playing the rounds between. */
function at(city: City, round: number): void {
  edit(city, (s) => {
    s.round.no = round;
    s.fortune.day = round;
    s.region.day = round;
  });
}

const of = <T extends CityEvent['type']>(events: CityEvent[], type: T): Extract<CityEvent, { type: T }>[] =>
  events.filter((e): e is Extract<CityEvent, { type: T }> => e.type === type);

describe('the hand at dawn', () => {
  // Replaces 'is dealt soon after the founding' (FIRST_HAND_AT, FIRST_DAWN): a new city is founded in round 1
  // with its first hand already on the table (brief 3), so there is no wait to measure.
  it('is on the table when the city is founded, and is dealt anew at every dawn after', () => {
    const city = new City(H);
    expect(city.state.fortune.hand?.day).toBe(1);
    expect(city.hand.length).toBe(HAND_SIZE);
    for (const h of city.hand) expect(h.card.looms, h.card.id).toBeFalsy();
    // The city cannot meet its neighbour until the hand has been answered.
    const waiting = city.canContend('yield');
    expect(waiting.ok ? '' : waiting.reason).toMatch(/hand/i);
    // A hand is a choice of one card: it cannot be let go while the city can pay for an answer, so one is played.
    expect(city.canPass().ok).toBe(false);
    answerHand(city);
    expect(city.state.fortune.hand).toBeNull();
    expect(city.canContend('yield').ok).toBe(true);
    const first = rounds(city, 1);
    expect(of(first, 'hand').length).toBe(1);
    const hand = city.state.fortune.hand;
    expect(hand?.day).toBe(2);
    expect(hand?.cards.length).toBe(HAND_SIZE);
    expect(new Set(hand?.cards.map((c) => c.id)).size).toBe(HAND_SIZE);
    for (const c of hand?.cards ?? []) expect(inDeck(new City(H), card(c.id), 2), c.id).toBe(true);
    expect(of(rounds(city, 1), 'hand').length).toBe(1);
    expect(city.state.fortune.hand?.day).toBe(3);
  });

  it('holds no trouble before the sixth round, and some after it', () => {
    let troubles = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const city = new City(H, City.found(H, seed));
      for (let round = 1; round <= FIRST_TROUBLE_DAY + 8; round++) {
        for (const h of city.hand) {
          if (!h.card.looms) continue;
          expect(round, `seed ${seed}: ${h.card.id}`).toBeGreaterThanOrEqual(FIRST_TROUBLE_DAY);
          troubles++;
        }
        answerHand(city);
        city.dawn();
      }
    }
    expect(troubles).toBeGreaterThan(0);
  });

  it('is the same for the same city and different for another', () => {
    const story = (seed: number): string => {
      const city = new City(H, City.found(H, seed));
      const seen: string[] = [];
      for (let day = 0; day < 6; day++) {
        seen.push(city.hand.map((h) => `${h.card.id}@${h.roll.toFixed(4)}`).join(','));
        answerHand(city);
        toDawn(city);
      }
      return seen.join(' | ');
    };
    expect(story(11)).toBe(story(11));
    expect(new Set([story(11), story(12), story(13), story(14)]).size).toBe(4);
  });

  it('lapses if nobody answers it, and what loomed in it is on its way', () => {
    const city = new City(H);
    give(city, 'river-in-flood', 'soft-rains');
    const events = toDawn(city);
    expect(of(events, 'looms').map((e) => e.card)).toEqual(['river-in-flood']);
    expect(city.state.fortune.hand?.day).toBe(2);
    // The dawn passes it over, counting from the round it has brought (brief 3, step 6: the old turnFortune with
    // day = no), where a hand passed in the day is counted from the round it was dealt in.
    expect(city.state.fortune.looming).toEqual([{ card: 'river-in-flood', due: 2 + LOOM_DAYS }]);
  });
});

describe('playing a card', () => {
  it('pays the price, does what it says and goes into the chronicle', () => {
    const city = plainFor(card('cedar-rafts').options[0]);
    refill(city);
    give(city, 'cedar-rafts', 'soft-rains');
    const option = card('cedar-rafts').options[0];
    const price = priceOf(city, option);
    expect(price.food).toBe(Math.ceil(0.2 * city.economy.caps.food));
    city.state.resources.timber = 20;
    expect(city.playCard(0, 0).ok).toBe(true);
    const played = of(city.drain(), 'card')[0]!;
    expect(played).toMatchObject({ card: 'cedar-rafts', option: 0, grade: 0, how: 'chosen' });
    // A settlement that knows nothing of trade: the worst grade, a quarter of a store of timber, give or take the roll.
    expect(played.result.gain.timber).toBe(Math.round(0.25 * city.economy.caps.timber));
    expect(city.state.resources.timber).toBeCloseTo(20 + played.result.gain.timber, 5);
    expect(city.state.resources.food).toBeCloseTo(city.economy.caps.food - (price.food ?? 0), 5);
    expect(city.state.fortune.hand).toBeNull();
    expect(city.state.fortune.chronicle).toEqual([{ day: 1, card: 'cedar-rafts', option: 0, grade: 0, how: 'chosen' }]);
    expect(city.state.fortune.played['cedar-rafts']).toBe(1);
    // Played, it rests.
    expect(inDeck(city, card('cedar-rafts'), 2)).toBe(false);
    expect(inDeck(city, card('cedar-rafts'), 1 + 6)).toBe(true);
  });

  it('is refused when the city cannot pay, or there is no such card', () => {
    const city = new City(H);
    give(city, 'cedar-rafts');
    city.state.resources.food = 3;
    expect(city.playCard(0, 0).ok).toBe(false);
    expect(city.playCard(2, 0).ok).toBe(false);
    expect(city.playCard(0, 5).ok).toBe(false);
    expect(city.state.fortune.hand).not.toBeNull();
    // It can pay for no answer, so the hand may be let go (once).
    expect(city.canPass().ok).toBe(true);
    expect(city.passHand().ok).toBe(true);
    expect(city.passHand().ok).toBe(false);
  });

  // Ruling 15 of the open-city brief: a hand is a choice of one card, and it is let go only when nothing can be paid for.
  it('cannot be let go while the city can pay for an answer, and passes the other cards over when one is played', () => {
    const city = new City(H);
    give(city, 'river-in-flood', 'soft-rains');
    refill(city);
    const kept = city.passHand();
    expect(kept.ok).toBe(false);
    expect(kept.ok ? '' : kept.reason).toMatch(/choose one/i);
    expect(city.state.fortune.hand).not.toBeNull();
    // Played, one card answers the hand; the trouble left on the table is on its way.
    expect(city.playCard(1, 0).ok).toBe(true);
    expect(city.state.fortune.hand).toBeNull();
    expect(of(city.drain(), 'looms').map((e) => e.card)).toEqual(['river-in-flood']);
  });

  // New with the round: the day's choices are over once the city has met its neighbour.
  it('is refused once the day is done', () => {
    const city = new City(H);
    answerHand(city);
    expect(city.contend('yield').ok).toBe(true);
    give(city, 'soft-rains');
    const late = city.playCard(0, 0);
    expect(late.ok ? '' : late.reason).toMatch(/day is done/i);
    expect(city.passHand().ok).toBe(false);
  });

  it('never fills a store past what it can hold', () => {
    const city = new City(H);
    refill(city);
    give(city, 'cedar-rafts');
    city.playCard(0, 0);
    expect(city.state.resources.timber).toBeLessThanOrEqual(city.economy.caps.timber);
  });

  it('goes better for a city that has made itself ready', () => {
    // Ready for a flood means the works: everything in that field and what the card names, and little else.
    const flood = card('river-in-flood');
    const works = [...TECH_LIST.filter((t) => t.tree === ASPECT_INFO.works.tree).map((t) => t.id), ...(flood.options[0].judge?.techs ?? [])];
    const plain = plainFor(flood.options[0]), ready = know(new City(H), ...works);
    expect(judge(plain, flood, flood.options[0])?.grade).toBe(0);
    expect(judge(ready, flood, flood.options[0])?.grade).toBe(2);
    expect(aspects(plain).works).toBe(0);
    expect(aspects(ready).works).toBeGreaterThan(8);
    // And the verdict says what it turned on.
    const v = judge(ready, flood, flood.options[0])!;
    expect(v.techs.map((t) => t.id)).toEqual(['shaduf', 'earthworks', 'canals']);
    expect(v.techs.every((t) => t.known)).toBe(true);
  });

  it('sets the bar by the size of the city, rising as it grows, so that its shape is what tells', () => {
    const flood = card('river-in-flood'), option = flood.options[0], j = option.judge!;
    const small = new City(H), great = know(new City(H), ...ALL_TECHS);
    const low = judge(small, flood, option)!, high = judge(great, flood, option)!;
    // The marks as written hold for a city of the ordinary size for the card's epoch.
    expect(marksFor(flood, j, markRef(firstEpoch(flood)))).toEqual(j.marks);
    // A smaller city finds them lower, though never below nothing; a larger one, higher, both together.
    expect(low.marks[0]).toBeLessThan(j.marks[0]);
    expect(low.marks[1]).toBeLessThan(j.marks[1]);
    expect(Math.min(...low.marks)).toBeGreaterThanOrEqual(0);
    expect(high.marks[0]).toBeGreaterThan(j.marks[0] + 5);
    expect(high.marks[1] - high.marks[0]).toBeCloseTo(j.marks[1] - j.marks[0], 6);
    expect(standingOf(aspects(great))).toBeGreaterThan(standingOf(aspects(small)) + 5);
    // And they rise with every discovery the city makes, whatever its field.
    let last = -1;
    for (let k = 0; k <= ALL_TECHS.length; k += 8) {
      const top = judge(know(new City(H), ...ALL_TECHS.slice(0, k)), flood, option)!.marks[1];
      expect(top, `${k} discoveries`).toBeGreaterThan(last);
      last = top;
    }
    // A city that knows everything is ready for a flood, but no more than it is for anything else.
    const works = TECH_LIST.filter((t) => t.tree === ASPECT_INFO.works.tree).map((t) => t.id);
    const keen = judge(know(new City(H), ...works), flood, option)!;
    expect(keen.score - keen.marks[1]).toBeGreaterThan(high.score - high.marks[1]);
  });
});

describe('what looms', () => {
  it('comes by itself two dawns after it was passed over', () => {
    // A city plainly below the flood's marks, so that what strikes is the worst of it.
    const city = plainFor(card('river-in-flood').options[0]);
    give(city, 'river-in-flood', 'soft-rains');
    // The other card is played, which passes the flood over.
    expect(city.playCard(1, 0).ok).toBe(true);
    expect(of(city.drain(), 'looms')).toEqual([{ type: 'looms', card: 'river-in-flood', due: 1 + LOOM_DAYS }]);
    // It cannot be dealt again while it is on its way.
    expect(inDeck(city, card('river-in-flood'), 2)).toBe(false);
    expect(city.passHand().ok).toBe(false);
    expect(of(toDawn(city), 'card').length).toBe(0);
    answerHand(city);
    city.state.resources.food = 100;
    const struck = of(toDawn(city), 'card').filter((e) => e.how === 'struck');
    expect(struck.length).toBe(1);
    expect(struck[0]).toMatchObject({ card: 'river-in-flood', how: 'struck', grade: 0 });
    expect(struck[0]!.result.lose.food).toBeGreaterThan(20);
    expect(city.state.fortune.looming).toEqual([]);
    expect(city.state.fortune.chronicle.at(-1)).toMatchObject({ card: 'river-in-flood', how: 'struck', day: 1 + LOOM_DAYS });
  });

  it('pays a little on top when it is faced by choice', () => {
    const city = new City(H);
    give(city, 'river-in-flood');
    city.state.resources.timber = 0;
    city.playCard(0, 0);
    const played = of(city.drain(), 'card')[0]!;
    expect(played.result.gain.timber).toBe(Math.round(0.1 * city.economy.caps.timber));
    expect(city.state.fortune.looming).toEqual([]);
  });

  it('sets the city back for a while, and then is over', () => {
    const city = plainFor(card('river-in-flood').options[0]);
    give(city, 'river-in-flood');
    expect(city.mods.output.farm).toBe(0);
    city.playCard(0, 0);
    city.drain();
    expect(city.mods.output.farm).toBeCloseTo(-0.4, 5);
    expect(city.state.fortune.effects.length).toBe(1);
    // It is set to last two rounds, from the one it was played in.
    expect(city.state.fortune.effects[0]!.until).toBe(1 + 2);
    // While it runs it is not dealt again.
    expect(inDeck(city, card('river-in-flood'), 20)).toBe(false);
    expect(of(toDawn(city), 'ended')).toEqual([]);
    expect(city.mods.output.farm).toBeCloseTo(-0.4, 5);
    const events = toDawn(city);
    expect(of(events, 'ended').map((e) => e.card)).toEqual(['river-in-flood']);
    expect(city.mods.output.farm).toBe(0);
    expect(city.state.fortune.effects).toEqual([]);
  });

  it('cannot stop a city working altogether, however much goes wrong at once', () => {
    const city = new City(H);
    city.state.plots['field-1'] = { building: 'farm', level: 1 };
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
    const city = new City(H);
    at(city, roundOfDay(3)); // the stranger comes on the third day of the old reckoning, which is round 7
    const start = city.state.round.no;
    refill(city);
    give(city, 'stranger-at-the-edge', 'soft-rains');
    expect(city.playCard(0, 0).ok).toBe(true);
    expect(city.state.fortune.flags).toEqual({ 'stranger-nursed': start });
    // Not the same round…
    expect(inDeck(city, card('stranger-fever-breaks'), start)).toBe(false);
    toDawn(city);
    // …but first thing the next.
    expect(city.hand.map((h) => h.card.id)).toContain('stranger-fever-breaks');
    expect(city.hand.map((h) => h.card.id)).not.toContain('stranger-asked-after');
    const slot = city.hand.findIndex((h) => h.card.id === 'stranger-fever-breaks');
    city.playCard(slot, 0);
    expect(Object.keys(city.state.fortune.flags)).toEqual(['stranger-debt']);
    // The debt is remembered three dawns after it was made, not before.
    expect(city.state.fortune.flags['stranger-debt']).toBe(start + 1);
    expect(inDeck(city, card('stranger-returns'), start + 3)).toBe(false);
    expect(inDeck(city, card('stranger-returns'), start + 4)).toBe(true);
    // An opening is told once.
    expect(inDeck(city, card('stranger-at-the-edge'), start + 30)).toBe(false);
  });

  it('keep coming back until they are answered', () => {
    const city = new City(H);
    at(city, roundOfDay(3));
    give(city, 'stranger-at-the-edge');
    city.playCard(0, 1);
    for (let i = 0; i < 2; i++) toDawn(city);
    expect(city.hand.map((h) => h.card.id)).toContain('stranger-asked-after');
    // Left unanswered, the hand lapses at the dawn and the story comes back.
    toDawn(city);
    expect(city.hand.map((h) => h.card.id)).toContain('stranger-asked-after');
  });
});

describe('legends', () => {
  const lot = 'lot-c1';

  it('can be raised only by a city that fortune has offered them to', () => {
    const city = know(new City(H), ...ALL_TECHS);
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

  it('change the whole city while they stand, bring cards of their own, and earn a hand when raised', () => {
    const city = know(new City(H), ...ALL_TECHS);
    city.state.epoch = 2;
    city.state.fortune.legends = ['garden'];
    city.state.resources = { food: 5000, timber: 5000, brick: 5000, favour: 5000 };
    city.load(city.state);
    const eat = city.mods.eat;
    expect(inDeck(city, card('garden-in-flower'), 30)).toBe(false);
    // Nothing is on the table, so the hand it earns can be dealt at once.
    city.state.fortune.hand = null;
    expect(city.build(lot, 'garden').ok).toBe(true);
    const events = city.drain();
    // A building stands the moment it is ordered (brief 3), so everything it does is done at once.
    expect(city.plot(lot)?.level).toBe(1);
    expect(city.mods.eat).toBeCloseTo(eat - 0.08, 5);
    expect(inDeck(city, card('garden-in-flower'), 30)).toBe(true);
    // Finishing it earned a hand over and above the dawn's, with no trouble in it.
    expect(of(events, 'hand').some((e) => e.extra)).toBe(true);
    expect(city.state.fortune.hand).toMatchObject({ extra: true });
    expect(city.hand.length).toBeGreaterThan(0);
    for (const h of city.hand) expect(h.card.looms).toBeFalsy();
    // There is only ever one, and it stands for good.
    expect(city.canBuild('lot-c2', 'garden').ok).toBe(false);
    expect(city.demolish(lot).ok).toBe(false);
  });

  it('are owed, not lost, when a hand is already on the table', () => {
    const city = know(new City(H), ...ALL_TECHS);
    expect(city.state.fortune.hand).not.toBeNull();
    const open = city.masteryOpen()[0]!;
    expect(city.chooseMastery(open.tree, open.tier, 0).ok).toBe(true);
    expect(city.state.fortune.owed).toBe(1);
    expect(city.state.fortune.hand?.extra).toBe(false);
    // Answer this hand and no other (answerHand would go on to answer the extra one as well).
    const answers = city.hand.flatMap((held, i) => held.card.options.map((_, o) => [i, o] as const));
    const [i, o] = answers.find(([i, o]) => city.canPlay(i, o).ok)!;
    expect(city.playCard(i, o).ok).toBe(true);
    expect(city.state.fortune.owed).toBe(0);
    expect(city.state.fortune.hand).toMatchObject({ extra: true });
  });
});

describe('saving the deck', () => {
  it('comes back exactly as it was', () => {
    const city = new City(H);
    at(city, roundOfDay(3));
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
    const loaded = parseSave(serialize(city.state, 'now'));
    expect(loaded.ok).toBe(true);
    if (!loaded.ok) return;
    expect(loaded.state.fortune).toEqual(f);
    // And the loaded city is dealt the same hands from then on.
    const again = new City(H, loaded.state);
    answerHand(city);
    answerHand(again);
    toDawn(city);
    toDawn(again);
    expect(again.state.fortune.hand).toEqual(city.state.fortune.hand);
  });

  it('gives a city saved before there was a deck a fresh one', () => {
    const city = new City(H);
    rounds(city, 4);
    const file = JSON.parse(serialize(city.state, 'then'));
    file.version = 2;
    delete file.city.fortune;
    // A save from before the round told its time in seconds: a day was 300 of them, and the first dawn came 262 in.
    file.city.time = 262 + 3 * 300;
    const loaded = parseSave(JSON.stringify(file));
    expect(loaded.ok).toBe(true);
    if (!loaded.ok) return;
    expect(loaded.state.fortune).toEqual(newFortune(5));
    // Its first hand comes at the next dawn.
    const again = new City(H, loaded.state);
    expect(of(toDawn(again), 'hand').length).toBe(1);
  });

  it('throws away whatever it does not recognise', () => {
    const city = new City(H);
    toDawn(city);
    const file = JSON.parse(serialize(city.state, 'then'));
    file.city.fortune = {
      day: 99, draws: -4, owed: 40,
      hand: { day: 2, cards: [{ id: 'no-such-card', roll: 0.5 }, { id: 'soft-rains', roll: 7 }, { id: 'soft-rains', roll: 0.1 }] },
      effects: [{ card: 'nope', option: 0, grade: 2, until: 1e9 }, { card: 'river-in-flood', option: 9, grade: 5, until: 1e9 }, { card: 'soft-rains', option: 0, grade: 1, until: 1 }],
      looming: [{ card: 'river-in-flood', due: -3 }, 'x'],
      flags: { ok: 2, bad: 'x' }, dealt: { 'no-such-card': 2, 'soft-rains': 2 }, played: 7,
      legends: ['garden', 'house', 'garden', 12], chronicle: [{ day: 2, card: 'soft-rains', option: 0, grade: 1, how: 'chosen' }, { card: 'gone' }],
    };
    const loaded = parseSave(JSON.stringify(file));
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
    expect(() => rounds(new City(H, loaded.state), 2)).not.toThrow();
  });
});
