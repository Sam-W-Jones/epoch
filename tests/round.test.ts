import { describe, expect, it } from 'vitest';
import { City, type CityState } from '../src/core/city';
import { LOOM_DAYS } from '../src/core/fortune';
import { kindOf } from '../src/core/region';
import { RECENT_MATTERS, ROUND_MINUTES, choicesOf, fits, isKnown, pickMeeting, type Choice, type Meeting } from '../src/core/round';
import { SAVE_VERSION, parseSave, serialize } from '../src/core/save';
import type { BuildingId } from '../src/data/buildings';
import { LAST_PLAYABLE_EPOCH } from '../src/data/epochs';
import { Heritage, type HeritagePack } from '../src/data/heritage';
import { AEGEAN, HERITAGE_LIST } from '../src/data/heritages';
import type { CardDef } from '../src/data/cards';
import { RESOURCES } from '../src/data/resources';
import { techCost, type TechId } from '../src/data/techs';
import { H, answerHand, know, playBest, rounds } from './helpers';

/** A newly founded city of a people. */
const found = (h: Heritage = H, seed = 1): City => new City(h, City.found(h, seed));

/** Change the state by hand, then let the city work everything out again. */
function edit(city: City, change: (s: CityState) => void): City {
  change(city.state);
  city.load(city.state);
  return city;
}

/** Nothing that fortune does gets in the way of a test about something else. */
function calm(s: CityState): void {
  s.fortune.hand = null;
  s.fortune.effects = [];
  s.fortune.looming = [];
}

// ------------------------------------------------------------------ a new city

describe('a new city', () => {
  for (const h of HERITAGE_LIST) {
    it(`of ${h.name} starts in round 1 with a hand, 45 knowledge, its first band at the door and three crews`, () => {
      const city = found(h);
      const r = city.state.round;
      expect(r.no).toBe(1);
      expect(r.phase).toBe('day');
      expect(city.state.fortune.hand).not.toBeNull();
      expect(city.state.insight).toBe(45);
      expect(r.meets.foe).toBe(h.bandList[0]!.id);
      expect(h.matters[r.meets.matter]).toBeDefined();
      expect(r.recent).toEqual([r.meets.matter]);
      expect(city.economy.crewsLeft).toBe(3);
      expect(r.dawn).toBeNull();
      expect(r.contest).toBeNull();
    });
  }

  it('plays round after round with the helper', () => {
    const city = found(H, 4);
    const events = rounds(city, 5);
    expect(city.state.round.no).toBe(6);
    expect(city.state.round.phase).toBe('day');
    expect(events.filter((e) => e.type === 'contest')).toHaveLength(5);
    expect(events.filter((e) => e.type === 'dawn').map((e) => (e.type === 'dawn' ? e.round : 0))).toEqual([2, 3, 4, 5, 6]);
    expect(city.state.annals).toHaveLength(5);
  });
});

// ------------------------------------------------------------------- the dawn

describe('the dawn', () => {
  it('settles food net, and never past the cap from the yield', () => {
    const city = edit(found(), (s) => {
      calm(s);
      s.population = 20;
      s.plots['field-1'] = { building: 'farm', level: 2 };
      s.plots['field-2'] = { building: 'farm', level: 2 };
      s.resources.food = 50;
    });
    const eco = city.economy;
    expect(eco.gross.food).toBeGreaterThan(eco.eaten);
    city.dawn();
    expect(city.state.resources.food).toBeCloseTo(50 + (eco.gross.food - eco.eaten) * ROUND_MINUTES, 6);
    expect(city.state.round.dawn!.stores.food).toBeCloseTo((eco.gross.food - eco.eaten) * ROUND_MINUTES, 6);

    // Close to the cap, the yield stops at it.
    edit(city, (s) => {
      calm(s);
      s.resources.food = eco.caps.food - 5;
    });
    city.dawn();
    expect(city.state.resources.food).toBe(city.economy.caps.food);

    // Eating more than comes in takes from the store, and starves the city when it runs out.
    edit(city, (s) => {
      calm(s);
      s.plots['field-1'] = { building: null, level: 0 };
      s.plots['field-2'] = { building: null, level: 0 };
      s.resources.food = 1;
    });
    expect(city.economy.gross.food).toBeLessThan(city.economy.eaten);
    city.dawn();
    expect(city.state.resources.food).toBe(0);
    expect(city.state.starving).toBe(true);
    expect(city.drain().some((e) => e.type === 'starving')).toBe(true);
  });

  it('adds nothing to a store already over its cap', () => {
    const city = edit(found(), (s) => {
      calm(s);
      s.plots['grove-1'] = { building: 'woodcutter', level: 1 };
    });
    const cap = city.economy.caps.timber;
    expect(city.economy.gross.timber).toBeGreaterThan(0);
    edit(city, (s) => {
      s.resources.timber = cap + 50;
      s.resources.food = city.economy.caps.food + 40;
    });
    city.dawn();
    expect(city.state.resources.timber).toBe(cap + 50);
    // Food over its cap with more coming in keeps what it has.
    expect(city.state.resources.food).toBe(city.economy.caps.food + 40);
  });

  // Crew-days over a hundred rounds come to exactly the whole number of crew-days the speed gives.
  const speeds: [string, number, (s: CityState) => void][] = [
    ['1.2', 1.2, (s) => (s.mastery['craft:2'] = 1)],
    ['1.15', 1.15, (s) => (s.plots['up-1'] = { building: 'labyrinth', level: 1 })],
  ];
  for (const [name, speed, give] of speeds) {
    it(`carries the crews over a hundred rounds at a build speed of ${name}`, () => {
      const city = edit(found(AEGEAN), (s) => {
        calm(s);
        give(s);
      });
      expect(city.economy.buildSpeed).toBeCloseTo(speed, 9);
      const crews = city.economy.crews;
      let total = 0;
      for (let i = 0; i < 100; i++) {
        edit(city, calm);
        expect(city.economy.buildSpeed).toBeCloseTo(speed, 9);
        total += city.economy.crewsLeft;
        city.dawn();
        expect(city.state.round.carry).toBeGreaterThanOrEqual(0);
        expect(city.state.round.carry).toBeLessThan(1);
      }
      expect(total).toBe(Math.floor(100 * crews * speed + 1e-9));
    });
  }

  it('leaves a damaged building idle until a crew mends it at dawn', () => {
    const city = edit(found(), (s) => {
      calm(s);
      s.plots['field-1'] = { building: 'farm', level: 1 };
    });
    const whole = city.economy.gross.food;
    edit(city, (s) => (s.plots['field-1']!.damaged = true));
    const broken = city.economy.gross.food;
    expect(broken).toBeLessThan(whole);
    // It cannot be worked on until it is mended.
    expect(city.upgrade('field-1')).toEqual({ ok: false, reason: 'It must be mended first.' });
    const food = city.state.resources.food, eaten = city.economy.eaten;
    city.dawn();
    // The dawn's yield was reckoned without it...
    expect(city.state.resources.food).toBeCloseTo(food + (broken - eaten) * ROUND_MINUTES, 6);
    // ...and then a crew mended it, which used one of the day's crew-days.
    expect(city.state.plots['field-1']!.damaged).toBeUndefined();
    expect(city.state.round.built).toBe(1);
    expect(city.economy.crewsLeft).toBe(2);
    expect(city.state.round.dawn!.mended).toEqual(['field-1']);
    expect(city.drain()).toContainEqual({ type: 'mended', plot: 'field-1', building: 'farm' });
    expect(city.economy.gross.food).toBe(whole);
  });
});

// ------------------------------------------------------------------ the phases

describe('the day and the reckoning', () => {
  it('will not move on before the neighbour is met', () => {
    const city = found();
    answerHand(city);
    expect(city.nextRound()).toEqual({ ok: false, reason: 'The city has not yet met its neighbour.' });
    expect(city.state.round.no).toBe(1);
  });

  it('will not meet the neighbour while fortune waits for an answer', () => {
    const city = found();
    expect(city.state.fortune.hand).not.toBeNull();
    for (const way of choicesOf(H)) expect(city.contend(way)).toEqual({ ok: false, reason: "Fortune's hand is still on the table." });
  });

  it('does nothing of the day in the reckoning', () => {
    const city = know(found(), 'levy', 'shrines', 'weaving', 'barter');
    edit(city, (s) => {
      s.population = 40;
      s.resources = { food: 200, timber: 200, brick: 200, favour: 50 };
      s.plots['lot-a1'] = { building: 'house', level: 1 };
      s.plots['lot-a2'] = { building: 'market', level: 1 };
    });
    answerHand(city);
    expect(city.muster('spear').ok).toBe(true);
    const company = city.state.army.companies[0]!;
    company.men -= 2;
    expect(city.contend('yield').ok).toBe(true);
    const done = { ok: false, reason: 'The day is done.' };
    expect(city.build('lot-a3', 'house')).toEqual(done);
    expect(city.upgrade('lot-a1')).toEqual(done);
    expect(city.demolish('lot-a1')).toEqual(done);
    expect(city.advanceEpoch()).toEqual(done);
    expect(city.barter('timber', 'food', 10)).toEqual(done);
    expect(city.research('sowing')).toEqual(done);
    expect(city.want('sowing')).toEqual(done);
    expect(city.unwant('sowing')).toEqual(done);
    expect(city.chooseMastery('craft', 1, 0)).toEqual(done);
    expect(city.muster('spear')).toEqual(done);
    expect(city.reinforce(company.id)).toEqual(done);
    expect(city.disband(company.id)).toEqual(done);
    expect(city.post(company.id, 'left')).toEqual(done);
    expect(city.setStance('left', 'hold')).toEqual(done);
    expect(city.playCard(0, 0)).toEqual(done);
    expect(city.passHand()).toEqual(done);
    for (const way of choicesOf(H)) expect(city.contend(way)).toEqual(done);
    expect(city.state.round.phase).toBe('reckoning');
    expect(city.nextRound()).toEqual({ ok: true });
    expect(city.state.round.phase).toBe('day');
  });
});

// ------------------------------------------------------------------- the hand

describe('the hand', () => {
  /** Does an answer ask anything of the city's stores? */
  const priced = (o: CardDef['options'][number]): boolean => Object.values(o.price ?? {}).some((n) => (n ?? 0) > 0);
  const free = H.cardList.find((c) => !c.looms && c.options.some((o) => !priced(o)))!;
  const dear = H.cardList.filter((c) => c.options.every(priced));
  const looming = H.cardList.find((c) => c.looms && c.options.some((o) => !priced(o)))!;
  // No card of either pack looms with a price on every answer, so one is made here: a looming card whose every answer asks timber.
  const dearly = (o: CardDef['options'][number]): CardDef['options'][number] => ({ ...o, price: { timber: 0.25 } });
  const lo = looming.options;
  const dearLooming: CardDef = { ...looming, id: 'dear-looming', options: lo.length === 2 ? [dearly(lo[0]), dearly(lo[1])] : [dearly(lo[0])] };
  const withDear = ((): Heritage => {
    const pack: HeritagePack = {
      id: H.id, name: H.name, people: H.people, follows: H.follows, blurb: H.blurb, facts: H.facts, favoured: H.favoured, map: H.map, grounds: H.grounds,
      buildings: H.buildingIds.map((id) => H.buildings[id]!), quarters: H.quarters, pairings: H.pairings, standing: H.standing, techs: H.techList, mastery: H.mastery,
      works: H.works, cards: [...H.cardList, dearLooming], goals: H.goals, units: H.unitList, foes: H.foeList, region: H.region, matters: H.matterList, things: H.things, looks: {},
    };
    return new Heritage(pack);
  })();
  /** A city in its day with nothing of fortune about it but the hand it is given. */
  const dealt = (ids: string[], broke = false, h: Heritage = H): City => edit(found(h), (s) => {
    s.fortune = { ...s.fortune, effects: [], looming: [], hand: { day: s.fortune.day, extra: false, cards: ids.map((id) => ({ id, roll: 0.5 })) } };
    if (broke) s.resources = { food: 0, timber: 0, brick: 0, favour: 0 };
  });

  it('cannot be let go while the city can pay for one of its answers', () => {
    expect(free && looming && dear.length > 0).toBeTruthy();
    const city = dealt([dear[0]!.id, free.id]);
    expect(city.canPass()).toEqual({ ok: false, reason: 'Choose one of the cards.' });
    expect(city.passHand()).toEqual({ ok: false, reason: 'Choose one of the cards.' });
    expect(city.state.fortune.hand?.cards.map((c) => c.id)).toEqual([dear[0]!.id, free.id]);
  });

  it('can be let go when the city can pay for none of its answers, and a looming card in it is then on its way', () => {
    expect(H.cardList.some((c) => c.looms && c.options.every(priced))).toBe(false);
    const ids = [dearLooming.id, ...dear.slice(0, 2).map((c) => c.id)];
    const city = dealt(ids, true, withDear);
    expect(city.hand.map((x) => x.card.id)).toEqual(ids);
    for (let i = 0; i < ids.length; i++) for (let o = 0; o < city.hand[i]!.card.options.length; o++) expect(city.canPlay(i, o).ok).toBe(false);
    expect(city.canPass()).toEqual({ ok: true });
    expect(city.passHand()).toEqual({ ok: true });
    expect(city.state.fortune.hand).toBeNull();
    expect(city.state.fortune.looming).toEqual([{ card: dearLooming.id, due: city.state.fortune.day + LOOM_DAYS }]);
    expect(city.canPass()).toEqual({ ok: false, reason: 'There is no hand to pass.' });
  });

  it('is answered by playing one card: the others are passed over, and a looming one is on its way', () => {
    const city = dealt([free.id, looming.id]);
    const o = free.options.findIndex((x) => !priced(x));
    expect(city.playCard(0, o)).toEqual({ ok: true });
    expect(city.state.fortune.hand).toBeNull();
    expect(city.state.fortune.looming).toContainEqual({ card: looming.id, due: city.state.fortune.day + LOOM_DAYS });
  });

  it('is answered by answerHand with the first answer the city can pay for, or let go when there is none', () => {
    const city = dealt([dear[0]!.id, free.id]);
    // The first answer, in the order of the cards and of their answers, that the city can pay for.
    let want: { card: string; option: number } | null = null;
    for (const [i, held] of city.hand.entries()) {
      for (let o = 0; o < held.card.options.length && !want; o++) if (city.canPlay(i, o).ok) want = { card: held.card.id, option: o };
    }
    expect(want).not.toBeNull();
    city.drain();
    answerHand(city);
    expect(city.state.fortune.hand).toBeNull();
    expect(city.drain().find((e) => e.type === 'card')).toMatchObject({ how: 'chosen', ...want });
    const broke = dealt([dear[0]!.id], true);
    broke.drain();
    answerHand(broke);
    expect(broke.state.fortune.hand).toBeNull();
    expect(broke.drain().some((e) => e.type === 'card')).toBe(false);
  });
});

// --------------------------------------------------------- wanted discoveries

describe('wanted discoveries', () => {
  it('are bought at dawn in order, stopping at the first that cannot be', () => {
    const city = edit(found(), (s) => {
      calm(s);
      s.resources = { food: 100, timber: 100, brick: 0, favour: 0 };
      s.insight = 150;
    });
    // Temple mound needs brick the city does not have; weaving it could buy, but it waits its turn.
    for (const id of ['shrines', 'mudbrick', 'mound', 'weaving'] as TechId[]) expect(city.want(id), id).toEqual({ ok: true });
    expect(city.state.queue).toEqual(['shrines', 'mudbrick', 'mound', 'weaving']);
    city.drain();
    city.dawn();
    expect(city.knows('shrines')).toBe(true);
    expect(city.knows('mudbrick')).toBe(true);
    expect(city.knows('mound')).toBe(false);
    expect(city.knows('weaving')).toBe(false);
    expect(city.state.queue).toEqual(['mound', 'weaving']);
    expect(city.state.round.dawn!.learned).toEqual(['shrines', 'mudbrick']);
    expect(city.drain().filter((e) => e.type === 'researched').map((e) => (e.type === 'researched' ? e.tech : ''))).toEqual(['shrines', 'mudbrick']);
    // Once the brick is there, the rest follow.
    edit(city, (s) => {
      calm(s);
      s.resources.brick = 100;
    });
    city.dawn();
    expect(city.state.queue).toEqual([]);
    expect(city.state.round.dawn!.learned).toEqual(['mound', 'weaving']);
  });

  it('tell what the dawn spent on them, at the rank each was bought at', () => {
    // Two cities alike in every way, but that one wants a second rank of sowing, and carpentry.
    const alike = (): City =>
      edit(found(), (s) => {
        calm(s);
        s.resources = { food: 120, timber: 100, brick: 0, favour: 0 };
        s.insight = 150;
        s.techs.sowing = 1;
      });
    const wants = alike(), still = alike();
    for (const id of ['sowing', 'carpentry'] as TechId[]) expect(wants.want(id), id).toEqual({ ok: true });
    wants.dawn();
    still.dawn();
    const dawn = wants.state.round.dawn!;
    expect(dawn.learned).toEqual(['sowing', 'carpentry']);
    expect(dawn.spent).toEqual({ food: techCost(H.techs.sowing, 2).cost.food, timber: techCost(H.techs.carpentry, 1).cost.timber });
    expect(dawn.spent).toEqual({ food: 15, timber: 30 });
    expect(still.state.round.dawn!.spent).toEqual({});
    // What the stores lost to the discoveries, and what the dawn says the stores did, both come to what it spent.
    for (const r of RESOURCES) {
      expect(still.state.resources[r] - wants.state.resources[r], r).toBeCloseTo(dawn.spent[r] ?? 0, 9);
      expect(still.state.round.dawn!.stores[r] - dawn.stores[r], r).toBeCloseTo(dawn.spent[r] ?? 0, 9);
    }
    // Buying the next rank by hand the same day changes nothing the dawn said, though it moves the rank on.
    expect(wants.research('sowing')).toEqual({ ok: true });
    expect(wants.techRank('sowing')).toBe(3);
    expect(wants.state.round.dawn!.spent).toEqual({ food: 15, timber: 30 });
  });

  it('are refused past five, twice, or when known', () => {
    const city = found();
    for (const id of ['sowing', 'weaving', 'shrines', 'mudbrick', 'council'] as TechId[]) expect(city.want(id).ok).toBe(true);
    expect(city.want('sowing')).toEqual({ ok: false, reason: 'Already wanted.' });
    expect(city.want('carpentry').ok).toBe(false);
    expect(city.unwant('carpentry')).toEqual({ ok: false, reason: 'That is not wanted.' });
    expect(city.unwant('weaving')).toEqual({ ok: true });
    expect(city.state.queue).toEqual(['sowing', 'shrines', 'mudbrick', 'council']);
    // Nothing is wanted before what it needs, and giving up a discovery gives up what needed it.
    expect(city.want('festivals')).toEqual({ ok: true });
    expect(city.want('mound')).toEqual({ ok: false, reason: 'Only 5 discoveries can be wanted at once.' });
    expect(city.unwant('shrines')).toEqual({ ok: true });
    expect(city.state.queue).toEqual(['sowing', 'mudbrick', 'council']);
    expect(city.want('mound')).toEqual({ ok: false, reason: 'Needs Ancestor Shrines first.', tech: 'shrines' });
  });
});

// --------------------------------------------------------------- the meetings

/** A newly founded city's neighbours, met round by round as the dawn meets them, up to a round. */
function meetings(h: Heritage, s: CityState, upTo: number): Meeting[] {
  const out: Meeting[] = [s.round.meets];
  for (let no = s.round.no + 1; no <= upTo; no++) {
    const m = pickMeeting(h, s, no);
    s.round.no = no;
    s.round.meets = m;
    s.round.recent = [...s.round.recent, m.matter].slice(-RECENT_MATTERS);
    out.push(m);
  }
  return out;
}

describe('pickMeeting', () => {
  it('is the same for the same seed and round', () => {
    for (const h of HERITAGE_LIST) {
      for (let seed = 1; seed <= 20; seed++) {
        const a = City.found(h, seed), b = City.found(h, seed);
        expect(a.round.meets).toEqual(b.round.meets);
        for (const no of [2, 5, 9, 30]) expect(pickMeeting(h, a, no)).toEqual(pickMeeting(h, b, no));
      }
    }
  });

  it('never names a neighbour still to come, or one in the orbit, or a matter just met while another fits', () => {
    for (const h of HERITAGE_LIST) {
      const held = h.rivalList[0]!.id;
      for (let seed = 1; seed <= 10; seed++) {
        for (const epoch of [1, 2]) {
          const s = City.found(h, seed);
          s.epoch = epoch;
          s.round.epochAt = epoch === 1 ? 1 : 3;
          const hold = s.region.rivals[held]!;
          hold.standing = 100;
          hold.hold = 'terms';
          for (let no = 1; no <= 60; no++) {
            const m = pickMeeting(h, s, no);
            expect(isKnown(h, m.foe, s.epoch, s.round.epochAt, no), `${m.foe} in round ${no}`).toBe(true);
            expect(m.foe).not.toBe(held);
            const kind = kindOf(h, m.foe);
            const fresh = h.matterList.filter((x) => fits(x, kind, epoch) && !s.round.recent.includes(x.id));
            expect(fits(h.matters[m.matter]!, kind, epoch)).toBe(true);
            if (fresh.length) expect(s.round.recent).not.toContain(m.matter);
            s.round.no = no;
            s.round.meets = m;
            s.round.recent = [...s.round.recent, m.matter].slice(-RECENT_MATTERS);
          }
        }
      }
    }
  });

  it('brings every known neighbour in two hundred rounds, for thirty seeds', () => {
    for (const h of HERITAGE_LIST) {
      for (const epoch of [1, 2]) {
        for (let seed = 1; seed <= 30; seed++) {
          const s = City.found(h, seed);
          s.epoch = epoch;
          const met = new Set(meetings(h, s, 200).map((m) => m.foe));
          const known = h.foeList.map((f) => f.id).filter((id) => isKnown(h, id, epoch, s.round.epochAt, 200));
          expect(known.length).toBeGreaterThan(0);
          for (const id of known) expect(met.has(id), `${h.id} epoch ${epoch} seed ${seed}: ${id}`).toBe(true);
        }
      }
    }
  });
});

describe('the matters', () => {
  for (const h of HERITAGE_LIST) {
    it(`of ${h.name} give at least five to choose from for a band and a city in every epoch`, () => {
      for (let epoch = 1; epoch <= LAST_PLAYABLE_EPOCH; epoch++) {
        for (const kind of ['band', 'city'] as const) expect(h.matterList.filter((m) => fits(m, kind, epoch)).length, `${kind} in epoch ${epoch}`).toBeGreaterThanOrEqual(5);
      }
    });
  }
});

// ------------------------------------------------------------------------ pace

/** The second epoch's gate, as buildings to raise: each asks a discovery, and together they make eight in four fields. */
const GATE: [BuildingId, number][] = [['shrine', 1], ['brickyard', 1], ['house', 2], ['farm', 2], ['ziggurat', 1], ['storehouse', 1], ['woodcutter', 2]];
const HOUSING = 44;
const FOOD = 6;

/** Upgrade the lowest of a building below `top`, else put up a new one on open ground of its kind. */
function raise(city: City, building: BuildingId, top: number): boolean {
  const kind = city.heritage.buildings[building].kind;
  const plots = city.map.plots.filter((p) => p.kind === kind && city.unlocked(p.id));
  const mine = plots.filter((p) => city.state.plots[p.id]!.building === building && city.state.plots[p.id]!.level < top);
  mine.sort((a, b) => city.state.plots[a.id]!.level - city.state.plots[b.id]!.level);
  for (const p of mine) if (city.upgrade(p.id).ok) return true;
  for (const p of plots) if (!city.state.plots[p.id]!.building && city.build(p.id, building).ok) return true;
  return false;
}

/**
 * A player who builds what the gate asks: it wants the gate's discoveries,
 * feeds and houses the people it needs, raises the keystone, and enters the
 * next epoch the moment it can. It answers every hand as the scripted player
 * of the helpers does: the best answer the city can pay for (`playBest`).
 */
function scripted(h: Heritage, seed: number, way: Choice, most = 30): { entered: number | null; starved: boolean; won: number } {
  const city = new City(h, City.found(h, seed));
  const s = city.state;
  const want = (id: TechId | undefined): void => {
    if (!id || city.knows(id) || city.planned(id)) return;
    for (const need of h.techs[id].needs) want(need);
    city.want(id);
  };
  const food = (): boolean => raise(city, 'farm', 2) || raise(city, 'fishery', 2);
  let starved = false, won = 0;
  while (s.round.no <= most) {
    playBest(city);
    for (const [b, level] of GATE) want(h.gateOf(b, level));
    for (const id of [...s.queue]) city.research(id);
    for (let tries = 0; tries < 12 && city.economy.crewsLeft > 0; tries++) {
      const eco = city.economy;
      const raised =
        (eco.net.food < FOOD && food()) ||
        (city.count('woodcutter') === 0 && raise(city, 'woodcutter', 1)) ||
        (eco.housing < HOUSING && s.population > eco.housing - 4 && raise(city, 'house', 2)) ||
        (city.count('shrine') === 0 && raise(city, 'shrine', 1)) ||
        (city.count('brickyard') === 0 && raise(city, 'brickyard', 1)) ||
        (city.highest('ziggurat') === 0 && raise(city, 'ziggurat', 1)) ||
        (eco.housing < HOUSING && raise(city, 'house', 2)) ||
        (eco.net.food < FOOD * 3 && food()) ||
        (city.highest('ziggurat') === 0 && raise(city, 'brickyard', 2)) ||
        raise(city, 'woodcutter', 2);
      if (!raised) break;
    }
    if (city.advanceEpoch().ok) return { entered: s.round.no, starved, won };
    playBest(city);
    const met = city.contend(way);
    if (!met.ok) throw new Error(met.reason);
    if (met.record.result === 'won' && s.round.no <= 10) won++;
    city.nextRound();
    if (city.drain().some((e) => e.type === 'starving')) starved = true;
  }
  return { entered: null, starved, won };
}

describe('pace', () => {
  for (const h of HERITAGE_LIST) {
    it(`a player who builds what the gate asks enters the second epoch in 8 to 12 rounds with ${h.name}, contending by terms, and never starves`, () => {
      for (let seed = 1; seed <= 10; seed++) {
        const run = scripted(h, seed, 'terms');
        expect(run.entered, `seed ${seed}`).not.toBeNull();
        expect(run.entered!, `seed ${seed}`).toBeGreaterThanOrEqual(8);
        expect(run.entered!, `seed ${seed}`).toBeLessThanOrEqual(12);
        expect(run.starved, `seed ${seed}`).toBe(false);
      }
    });
  }
});

// ----------------------------------------------------------------------- saves

const roundTrip = (state: CityState): CityState => {
  const back = parseSave(serialize(state, '2026-12-20T12:00:00Z'));
  if (!back.ok) throw new Error(back.reason);
  return back.state;
};
const plain = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;

describe('saves', () => {
  it('keep a city in the middle of its day', () => {
    const city = found(H, 6);
    rounds(city, 3, 'terms');
    answerHand(city);
    edit(city, (s) => {
      s.plots['lot-a1'] = { building: 'house', level: 1, damaged: true };
      s.round.built = 1;
      s.round.carry = 0.4;
    });
    city.want('sowing');
    city.want('shaduf');
    const state = roundTrip(city.state);
    expect(state).toEqual(plain(city.state));
    expect(state.round.phase).toBe('day');
    // And the city reads it as it was.
    const again = new City(H, state);
    expect(again.economy.crewsLeft).toBe(city.economy.crewsLeft);
    expect(again.forecast('terms')).toEqual(city.forecast('terms'));
  });

  it('keep what a dawn spent, and read a dawn saved before it was kept as nothing spent', () => {
    const city = edit(found(), (s) => {
      calm(s);
      s.resources = { food: 120, timber: 100, brick: 0, favour: 0 };
      s.insight = 150;
    });
    city.want('carpentry');
    city.dawn();
    expect(city.state.round.dawn!.spent).toEqual({ timber: 30 });
    expect(roundTrip(city.state).round.dawn!.spent).toEqual({ timber: 30 });
    const old = JSON.parse(serialize(city.state, 'then')) as { city: { round: { dawn: Record<string, unknown> } } };
    delete old.city.round.dawn.spent;
    const back = parseSave(JSON.stringify(old));
    if (!back.ok) throw new Error(back.reason);
    expect(back.state.round.dawn).toEqual({ ...plain(city.state.round.dawn), spent: {} });
  });

  it('keep a dawn whose tribute a full store cut short, parts and all', () => {
    // The first neighbour city comes in round 3; by the next dawn it is in the orbit, and sends goods.
    const held = H.rivalList[0]!.id, city = found();
    rounds(city, 2, 'terms');
    expect(city.knowsNeighbour(held)).toBe(true);
    edit(city, (s) => {
      calm(s);
      const hold = s.region.rivals[held]!;
      hold.standing = 100;
      hold.hold = 'terms';
    });
    // Every store a part of a good short of full, so that what the neighbour sends is cut to that part.
    const caps = city.economy.caps;
    edit(city, (s) => {
      for (const r of RESOURCES) s.resources[r] = caps[r] - 2.5;
    });
    city.dawn();
    const tribute = city.state.round.dawn!.tribute;
    expect(Object.values(tribute).some((n) => (n ?? 0) % 1 !== 0), JSON.stringify(tribute)).toBe(true);
    expect(roundTrip(city.state).round.dawn).toEqual(plain(city.state.round.dawn));
  });

  it('keep a card that runs for part of a round', () => {
    const city = found(H, 6);
    const card = H.cardList[0]!;
    city.state.fortune.effects = [{ card: card.id, option: 0, grade: 1, until: city.state.round.no + 0.5 }];
    expect(roundTrip(city.state).fortune.effects).toEqual(city.state.fortune.effects);
  });

  it('keep a city in the reckoning, with the contest it fought', () => {
    for (const way of ['terms', 'awe', 'yield'] as Choice[]) {
      const city = found(H, 11);
      rounds(city, 2, 'awe');
      answerHand(city);
      expect(city.contend(way).ok).toBe(true);
      const state = roundTrip(city.state);
      expect(state).toEqual(plain(city.state));
      expect(state.round.phase).toBe('reckoning');
      expect(state.round.contest).not.toBeNull();
      const again = new City(H, state);
      expect(again.nextRound()).toEqual({ ok: true });
    }
  });

  it('bring a city of version 6 into the round it had reached', () => {
    const card = H.cardList[0]!;
    const v6 = {
      game: 'epoch',
      version: 6,
      savedAt: 'then',
      city: {
        heritage: 'two-rivers', map: H.map.id, seed: 3,
        time: 1000, epoch: 1, population: 30, seq: 9, starving: false,
        resources: { food: 100, timber: 50, brick: 0, favour: 5 },
        plots: {
          'lot-a1': { building: 'house', level: 1, job: { level: 2, progress: 0.5, crew: true } },
          'field-1': { building: 'farm', level: 1, job: null },
        },
        techs: { weaving: 1, sowing: 1 },
        mastery: {},
        research: { tech: 'shrines', done: 10 },
        queue: ['festivals', 'carpentry'],
        insight: 20,
        fortune: {
          day: 4, draws: 0, owed: 0, hand: null, looming: [], flags: {}, dealt: {}, played: {}, legends: [], chronicle: [],
          effects: [{ card: card.id, option: 0, grade: 1, until: 1450 }],
        },
        army: {
          seq: 2, stances: { left: 'advance', centre: 'advance', right: 'advance' }, renown: 0, beaten: {}, how: {}, fought: 1,
          companies: [{ id: 1, unit: 'spear', no: 1, men: 6, wounded: 0, xp: 0, sector: 'centre', battles: 1, kills: 2, drill: 0.5, mend: 3 }],
          restUntil: 1200, last: { foe: 'herders', winner: 0 },
        },
        region: {
          day: 4, hegemony: false,
          rivals: { upriver: { standing: 10, hold: null, grown: 1, growAt: 1300, quietUntil: 1100 } },
          threat: { foe: 'upriver', at: 1100 },
        },
      },
    };
    const back = parseSave(JSON.stringify(v6));
    expect(back.ok).toBe(true);
    if (!back.ok) return;
    const s = back.state, no = 1 + Math.floor(1000 / 300 + 0.13142857);
    expect(no).toBe(4);
    expect(SAVE_VERSION).toBe(9);
    const r = s.round;
    expect(r.no).toBe(no);
    expect(r.phase).toBe('day');
    expect(r.built).toBe(0);
    expect(r.carry).toBe(0);
    expect(r.epochAt).toBe(1);
    expect(r.dawn).toBeNull();
    expect(r.contest).toBeNull();
    expect(isKnown(H, r.meets.foe, 1, 1, no)).toBe(true);
    expect(r.recent).toEqual([r.meets.matter]);
    expect(r.next).toEqual(pickMeeting(H, { ...s, round: { ...r } }, no + 1));
    expect(s.fortune.day).toBe(no);
    expect(s.region.day).toBe(no);
    // The job in hand is finished.
    expect(s.plots['lot-a1']).toEqual({ building: 'house', level: 2 });
    expect(s.plots['field-1']).toEqual({ building: 'farm', level: 1 });
    // The discovery in hand gives back its knowledge and goods, and heads the wanted list.
    expect(s.insight).toBe(30);
    expect(s.resources.timber).toBe(50 + (H.techs.shrines.cost.timber ?? 0));
    expect(s.queue).toEqual(['shrines', 'festivals', 'carpentry']);
    expect(s.techs.shrines).toBeUndefined();
    // Effects run until the round their time fell in.
    expect(s.fortune.effects).toEqual([{ card: card.id, option: 0, grade: 1, until: no + Math.ceil(450 / 300) }]);
    // Drill, mending by the second, rest and the last battle are gone.
    expect(s.army.companies).toHaveLength(1);
    expect(s.army.companies[0]).not.toHaveProperty('drill');
    expect(s.army.companies[0]).not.toHaveProperty('mend');
    expect(s.army).not.toHaveProperty('restUntil');
    expect(s.army).not.toHaveProperty('last');
    // Threats and quiet are gone, the tally starts empty, and the cities grow again from now.
    expect(s.region).not.toHaveProperty('threat');
    expect(s.region.tally).toEqual({});
    for (const st of Object.values(s.region.rivals)) {
      expect(st).not.toHaveProperty('quietUntil');
      expect(st.growAt).toBe(no + 8);
    }
    expect(s.region.rivals.upriver!.grown).toBe(1);
    // A full list keeps all five, unless one of them needs the discovery in hand: then that heads it, and the last goes.
    const full = (research: string, queue: string[]): string[] => {
      const file = JSON.parse(JSON.stringify(v6)) as typeof v6;
      file.city.techs = { weaving: 1, sowing: 1, shrines: 1, council: 1, levy: 1 } as typeof file.city.techs;
      file.city.research = { tech: research, done: 0 };
      file.city.queue = queue;
      const read = parseSave(JSON.stringify(file));
      if (!read.ok) throw new Error(read.reason);
      return read.state.queue;
    };
    const five = ['carpentry', 'mudbrick', 'pottery', 'herding', 'barter'];
    expect(full('epics', five)).toEqual(five);
    expect(full('epics', five.slice(0, 4))).toEqual(['epics', ...five.slice(0, 4)]);
    expect(full('mudbrick', ['carpentry', 'moulds', 'pottery', 'herding', 'barter'])).toEqual(['mudbrick', 'carpentry', 'moulds', 'pottery', 'herding']);
    expect(full('pottery', ['carpentry', 'mudbrick', 'copper', 'herding', 'barter'])).toEqual(['pottery', 'carpentry', 'mudbrick', 'copper', 'herding']);

    // And the city plays on.
    const city = new City(H, s);
    answerHand(city);
    expect(city.contend('terms').ok).toBe(true);
    expect(city.nextRound()).toEqual({ ok: true });
    expect(city.state.round.no).toBe(no + 1);
  });
});
