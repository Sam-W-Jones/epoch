import { describe, expect, it } from 'vitest';
import { AWE_FAVOUR, SPOILS_SHARE } from '../src/core/army';
import { City, type CityState } from '../src/core/city';
import {
  BAND, BAND_HEADS, HOME, LEARNED_PER, MOST_VOICES, backingOf, has, hasName, isOpen, lacksOf, learningOf, settlersOf, tell, type ContestRecord,
} from '../src/core/contest';
import { aspects } from '../src/core/fortune';
import { PLAIN, PROUD, figuresOf, firmnessOf, newRegion, resistanceOf, swayOf, won } from '../src/core/region';
import { choicesOf, type Choice } from '../src/core/round';
import { SAVE_VERSION, parseSave, serialize } from '../src/core/save';
import type { HeritagePack } from '../src/data/heritage';
import { AEGEAN, HERITAGE_LIST, Heritage } from '../src/data/heritages';
import { RESOURCES } from '../src/data/resources';
import { HOLDS, TEMPERS } from '../src/data/rivals';
import type { TechId } from '../src/data/techs';
import { UNIT_IDS, type UnitId } from '../src/data/units';
import { COMMON_WAYS, YIELD, defineWays, type Has, type WayDef, type WayPatch } from '../src/data/ways';
import { H, answerHand, open } from './helpers';

const found = (h: Heritage = H, seed = 1): City => new City(h, City.found(h, seed));

function edit(city: City, change: (s: CityState) => void): City {
  change(city.state);
  city.load(city.state);
  return city;
}

/** Teach a city what it needs to raise a kind of company, and everything that needs. */
function learnFor(city: City, unit: UnitId): void {
  const learn = (id: TechId): void => {
    if (city.state.techs[id]) return;
    for (const need of city.heritage.techs[id]!.needs) learn(need);
    city.state.techs[id] = city.heritage.techs[id]!.ranks;
  };
  for (const id of city.heritage.units[unit].needs) learn(id);
  city.load(city.state);
}

/** A city with people to spare and companies under arms, its hand answered. */
function host(h: Heritage, seed: number, units: UnitId[]): City {
  const city = found(h, seed);
  edit(city, (s) => (s.population = 80));
  for (const u of units) learnFor(city, u);
  for (const u of units) {
    city.state.resources = { ...city.economy.caps };
    expect(city.muster(u), `muster ${u}`).toEqual({ ok: true });
  }
  answerHand(city);
  return city;
}

/** Contend, which must succeed. */
function contend(city: City, way: Choice): ContestRecord {
  const met = city.contend(way);
  if (!met.ok) throw new Error(met.reason);
  return met.record;
}

/** Houses on every free town lot the city may build on, so that settlers have somewhere to go. */
function housed(city: City): City {
  return edit(city, (s) => {
    for (const p of city.map.plots) if (p.kind === 'lot' && p.epoch <= s.epoch && !s.plots[p.id]?.building) s.plots[p.id] = { building: 'house', level: 2 };
  });
}

const plain = <T,>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
const weightOf = (city: City): number => figuresOf(city.heritage, city.state.region, city.state.round.meets.foe, city.state.round.no).weight;

/** A pack made again from a heritage, with some of it changed, to try the constructor's checks. */
function packOf(h: Heritage, change: Partial<HeritagePack>): HeritagePack {
  return {
    id: h.id, name: h.name, people: h.people, follows: h.follows, blurb: h.blurb, facts: h.facts, favoured: h.favoured, map: h.map, grounds: h.grounds,
    buildings: h.buildingIds.map((id) => h.buildings[id]!), quarters: h.quarters, pairings: h.pairings, standing: h.standing, techs: h.techList, mastery: h.mastery, works: h.works, cards: h.cardList, goals: h.goals,
    units: h.unitList, foes: h.foeList, region: h.region, matters: h.matterList, things: h.things, looks: {}, ...change,
  };
}

const CIVIL = ['awe', 'terms', 'bounty', 'trade', 'works', 'learning'] as const;

// -------------------------------------------------------------------- the registry

describe('the registry of ways', () => {
  it('names only real things in every way of every pack', () => {
    for (const h of HERITAGE_LIST) {
      for (const w of h.wayList) {
        const asks: Has[] = [...w.opens, ...(w.needs?.has ?? []), ...w.party.more];
        if (w.party.from.kind === 'companies') asks.push({ unit: w.party.from.unit });
        for (const x of asks) {
          const what = `${h.id} ${w.id} ${JSON.stringify(x)}`;
          if ('tech' in x) expect(h.isTech(x.tech), what).toBe(true);
          else if ('building' in x) {
            expect(h.has(x.building), what).toBe(true);
            expect(x.level, what).toBeGreaterThanOrEqual(1);
            expect(x.level, what).toBeLessThanOrEqual(h.maxLevel(x.building));
          } else if ('unit' in x) expect(UNIT_IDS, what).toContain(x.unit);
          const name = hasName(h, x);
          expect(name.length, what).toBeGreaterThan(0);
          expect(name, what).not.toContain(',');
        }
        // Townsfolk are turned out by roles whose shares make the whole party.
        if (w.party.from.kind === 'host') expect(w.party.roles, w.id).toEqual([]);
        else expect(w.party.roles.reduce((n, r) => n + r.share, 0), w.id).toBeCloseTo(1, 12);
      }
    }
  });

  it('refuses a pack whose ways ask for what it has not, or whose neighbours have no ear', () => {
    expect(() => new Heritage(packOf(H, {}))).not.toThrow();
    const bad: WayPatch[][] = [
      [{ id: 'trade', opens: [{ tech: 'nonsense' }] }],
      [{ id: 'trade', opens: [{ building: 'market', level: 9 }] }],
      [{ id: 'bounty', party: { more: [{ building: 'nowhere' as never, level: 1 }] } }],
      [{ id: 'awe', party: { from: { kind: 'companies', unit: 'dragon' as UnitId } } }],
      [{ id: 'arms', needs: { has: [{ tech: 'nonsense' }], refusal: 'No.' } }],
    ];
    for (const ways of bad) expect(() => new Heritage(packOf(H, { ways })), JSON.stringify(ways)).toThrow();
    const deaf = H.foeList.map((f, i) => (i === 0 ? { ...f, faith: undefined } : f));
    expect(() => new Heritage(packOf(H, { foes: deaf }))).toThrow(/faith or no order/);
  });

  it('gives each people arms, awe and terms, and the rest in the order of the first set', () => {
    for (const h of HERITAGE_LIST) {
      expect(h.wayList.map((w) => w.id)).toEqual(['arms', 'awe', 'terms', 'bounty', 'trade', 'works', 'learning']);
      for (const id of HOLDS) expect(h.ways[id]?.id).toBe(id);
      expect(choicesOf(h)).toEqual([...h.wayList.map((w) => w.id), YIELD]);
    }
    // Each pack's own words and doors.
    expect(H.ways.trade!.verb).toBe('Send out the traders');
    expect(AEGEAN.ways.trade!.verb).toBe('Send out a cargo');
    expect(H.ways.learning!.opens).toEqual([{ tech: 'writing' }]);
    expect(AEGEAN.ways.learning!.opens).toEqual([{ tech: 'script' }]);
    expect(H.ways.trade!.party.more).toEqual([{ tech: 'barter' }, { tech: 'boats' }, { tech: 'donkeys' }, { tech: 'caravans' }, { building: 'market', level: 3 }]);
    // What a patch does not name is the common row's.
    expect(AEGEAN.ways.trade!.party.called).toBe('your traders');
    expect(AEGEAN.ways.trade!.name).toBe('By trade');
  });

  it('renames by a patch, adds a whole row at the end, and throws on a new row that is not whole', () => {
    const renamed = defineWays(COMMON_WAYS, [{ id: 'trade', verb: 'Send out a cargo', party: { pace: 1.5 }, brings: { share: 0.6 } }]);
    const trade = renamed.find((w) => w.id === 'trade')!, common = COMMON_WAYS.find((w) => w.id === 'trade')!;
    expect(trade.verb).toBe('Send out a cargo');
    expect({ ...trade, verb: common.verb, party: common.party, brings: common.brings }).toEqual(common);
    expect(trade.party).toEqual({ ...common.party, pace: 1.5 });
    expect(trade.brings).toEqual({ ...common.brings, share: 0.6 });
    // The common rows are not changed by it.
    expect(common.verb).toBe('Send out the traders');
    // A list is replaced whole.
    expect(defineWays(COMMON_WAYS, [{ id: 'bounty', party: { more: [{ tech: 'plough' }] } }]).find((w) => w.id === 'bounty')!.party.more).toEqual([{ tech: 'plough' }]);
    // A way of a people's own.
    const craft: WayDef = { ...common, id: 'craft', name: 'By craft', epoch: 3 };
    const more = defineWays(COMMON_WAYS, [craft]);
    expect(more.map((w) => w.id)).toEqual([...COMMON_WAYS.map((w) => w.id), 'craft']);
    expect(more[more.length - 1]).toBe(craft);
    expect(() => defineWays(COMMON_WAYS, [{ id: 'craft', name: 'By craft' }])).toThrow(/craft lacks/);
    const { home: _, ...noHome } = craft;
    expect(() => defineWays(COMMON_WAYS, [noHome as WayPatch])).toThrow(/home/);
    expect(() => defineWays(COMMON_WAYS, [{ ...craft, party: { ...craft.party, sets: undefined } } as unknown as WayPatch])).toThrow(/party\.sets/);
  });

  it('pays the first three as the old rules paid them, and gives bounty twice the settlers of awe and trade the share of terms', () => {
    for (const h of HERITAGE_LIST) {
      const w = (id: string): WayDef => h.ways[id]!;
      expect(w('arms').brings.share).toBe(SPOILS_SHARE.arms);
      expect(w('awe').brings.share).toBe(SPOILS_SHARE.awe);
      expect(w('terms').brings.share).toBe(SPOILS_SHARE.terms);
      expect(w('awe').brings.favour).toBe(AWE_FAVOUR);
      expect([w('arms').brings.favour, w('terms').brings.favour]).toEqual([undefined, undefined]);
      expect([w('arms').brings.standing, w('awe').brings.standing, w('terms').brings.standing]).toEqual([90, 70, 75]);
      expect([w('arms').brings.hold, w('awe').brings.hold, w('terms').brings.hold]).toEqual(['arms', 'awe', 'terms']);
      expect(w('awe').brings.settlers).toBe(1);
      expect(w('bounty').brings.settlers).toBe(2);
      expect(w('trade').brings.share).toBe(w('terms').brings.share);
    }
    // What a win is worth with a rival is today's figure for the first three.
    for (const r of [...H.rivalList, ...AEGEAN.rivalList]) {
      const sway = TEMPERS[r.temper].sway;
      expect(swayOf(r, H.ways.arms!.brings)).toBe(90 * sway.arms);
      expect(swayOf(r, H.ways.awe!.brings)).toBe(70 * sway.awe);
      expect(swayOf(r, H.ways.terms!.brings)).toBe(75 * sway.terms);
      expect(swayOf(r, H.ways.trade!.brings)).toBe(50 * sway.terms);
    }
  });

  it('knows which ways a thing opens and which it adds to', () => {
    expect(H.opensWith({ building: 'storehouse', level: 1 }).map((w) => w.id)).toEqual(['bounty']);
    expect(H.opensWith({ building: 'storehouse', level: 2 })).toEqual([]);
    expect(H.opensWith({ building: 'market', level: 1 }).map((w) => w.id)).toEqual(['trade']);
    expect(H.opensWith({ tech: 'writing' }).map((w) => w.id)).toEqual(['learning']);
    expect(AEGEAN.opensWith({ tech: 'writing' })).toEqual([]);
    expect(AEGEAN.opensWith({ tech: 'script' }).map((w) => w.id)).toEqual(['learning']);
    expect(H.opensWith({ building: 'ziggurat', level: 2 }).map((w) => w.id)).toEqual(['works']);
    expect(H.addsTo({ tech: 'plough' }).map((w) => w.id)).toEqual(['bounty']);
    expect(H.addsTo({ building: 'market', level: 3 }).map((w) => w.id)).toEqual(['trade']);
    expect(H.addsTo({ building: 'wall', level: 2 }).map((w) => w.id)).toEqual(['works']);
    expect(H.addsTo({ tech: 'archives' }).map((w) => w.id)).toEqual(['learning']);
    expect(H.addsTo({ tech: 'writing' })).toEqual([]);
  });

  it('names a thing a city can have', () => {
    expect(hasName(H, { building: 'storehouse', level: 1 })).toBe('Raised granary');
    expect(hasName(AEGEAN, { building: 'storehouse', level: 1 })).toBe('Jar store');
    for (const h of HERITAGE_LIST) expect(hasName(h, { building: 'market', level: 1 })).toBe('Market stalls');
    expect(hasName(H, { tech: 'writing' })).toBe('Writing');
    expect(hasName(H, { unit: 'envoy' })).toBe(H.units.envoy.name);
    expect(hasName(H, { soldiers: true })).toBe('Soldiers fit to march');
  });
});

// ------------------------------------------------------------------ what is open

describe('what is open', () => {
  it('to a new city is arms, awe and terms; a storehouse opens bounty, a market trade; the second epoch lists the rest', () => {
    for (const h of HERITAGE_LIST) {
      const city = found(h);
      answerHand(city);
      const ways = city.ways();
      expect(ways.map((w) => w.def.id), h.id).toEqual(['arms', 'awe', 'terms', 'bounty', 'trade']);
      expect(ways.filter((w) => w.open).map((w) => w.def.id)).toEqual(['arms', 'awe', 'terms']);
      expect(ways.find((w) => w.def.id === 'bounty')!.lacks).toEqual([{ building: 'storehouse', level: 1 }]);
      expect(ways.find((w) => w.def.id === 'trade')!.lacks).toEqual([{ building: 'market', level: 1 }]);
      expect(ways.find((w) => w.def.id === 'awe')!.lacks).toEqual([]);
      // Open, but no soldiers to send today.
      expect(ways.find((w) => w.def.id === 'arms')!.can).toEqual({ ok: false, reason: 'The city has no soldiers fit to march.' });
      expect(ways.find((w) => w.def.id === 'awe')!.can).toEqual({ ok: true });
      expect(ways.find((w) => w.def.id === 'bounty')!.can).toEqual({ ok: false, reason: 'That way is not open to the city yet.' });

      const stores = open(found(h), 'bounty');
      answerHand(stores);
      expect(stores.ways().filter((w) => w.open).map((w) => w.def.id)).toEqual(['arms', 'awe', 'terms', 'bounty']);
      expect(stores.canContend('bounty')).toEqual({ ok: true });
      const market = open(found(h), 'trade');
      answerHand(market);
      expect(market.ways().filter((w) => w.open).map((w) => w.def.id)).toEqual(['arms', 'awe', 'terms', 'trade']);

      // In the second epoch works and learning are listed, closed until their building and their discovery.
      const second = edit(found(h), (s) => (s.epoch = 2));
      answerHand(second);
      expect(second.ways().map((w) => w.def.id)).toEqual(['arms', 'awe', 'terms', 'bounty', 'trade', 'works', 'learning']);
      expect(second.ways().filter((w) => w.open).map((w) => w.def.id)).toEqual(['arms', 'awe', 'terms']);
      for (const id of ['works', 'learning']) {
        const city2 = open(found(h), id);
        answerHand(city2);
        expect(isOpen(city2, h.ways[id]!), `${h.id} ${id}`).toBe(true);
        expect(lacksOf(city2, h.ways[id]!)).toEqual([]);
        expect(city2.canContend(id)).toEqual({ ok: true });
      }
    }
  });

  it('refuses a way that is not open, in its turn among the refusals, and forecasts it all the same', () => {
    for (const h of HERITAGE_LIST) {
      const city = found(h);
      // Fortune's hand comes before the way.
      expect(city.canContend('bounty')).toEqual({ ok: false, reason: "Fortune's hand is still on the table." });
      expect(city.canContend('craft')).toEqual({ ok: false, reason: 'There is no such way.' });
      answerHand(city);
      const closed = { ok: false, reason: 'That way is not open to the city yet.' };
      for (const id of ['bounty', 'trade', 'works', 'learning']) {
        expect(city.canContend(id), id).toEqual(closed);
        expect(city.contend(id), id).toEqual(closed);
        const f = city.forecast(id);
        expect(f.win + f.even + f.lose, id).toBeCloseTo(1, 9);
        expect(f.way).toBe(id);
      }
      expect(city.canContend('craft')).toEqual({ ok: false, reason: 'There is no such way.' });
      expect(city.canContend(YIELD)).toEqual({ ok: true });
      // By learning the trial names the last discovery the way knows of, and a new city knows none.
      expect(city.forecast('learning').beats.find((b) => b.decisive)!.thing).toEqual({ kind: 'none' });
      const taught = open(found(h), 'learning');
      answerHand(taught);
      expect(taught.forecast('learning').beats.find((b) => b.decisive)!.thing).toEqual({ kind: 'tech', tech: h.ways.learning!.opens.find((x) => 'tech' in x)!.tech });
      // Nothing was done by forecasting.
      expect(city.state.round.phase).toBe('day');
      expect(city.state.round.contest).toBeNull();
    }
  });
});

// ------------------------------------------------------------------ the trial

describe('the trial of a way', () => {
  for (const way of CIVIL) {
    it(`by ${way} is forecast as it is played, over four hundred seeds`, () => {
      let expected = 0, won = 0;
      for (const h of HERITAGE_LIST) {
        for (let seed = 1; seed <= 200; seed++) {
          const city = open(found(h, seed), way);
          answerHand(city);
          const f = city.forecast(way);
          expected += f.win;
          const r = contend(city, way);
          if (r.result === 'won') won++;
          expect(r.beats.map(({ aspect, decisive, weight, mine, theirs, chance, held, thing }) => ({ aspect, decisive, weight, mine, theirs, chance, held, thing }))).toEqual(f.beats);
          expect(r.sent).toEqual(f.sent);
          expect(r.leans).toEqual(f.leans);
          // A plain win brings what the forecast said, before caps.
          if (r.result === 'won' && !r.sweep) {
            for (const res of RESOURCES) expect((r.spoils[res] ?? 0) + (r.spilt[res] ?? 0), `${seed} ${res}`).toBe(f.won.spoils[res] ?? 0);
            expect(r.settlers).toBe(f.won.settlers);
            expect(r.knowledge).toBe(f.won.knowledge);
          }
        }
      }
      expect(Math.abs(won / 400 - expected / 400)).toBeLessThanOrEqual(0.05);
    });
  }

  it('throws what the way throws, with its party behind it, lifted at home, against how the neighbour answers', () => {
    for (const h of HERITAGE_LIST) {
      for (let seed = 1; seed <= 30; seed++) {
        for (const way of CIVIL) {
          const city = open(found(h, seed), way);
          answerHand(city);
          const def = h.ways[way]!, f = city.forecast(way), trial = f.beats.find((b) => b.decisive)!;
          const matter = h.matters[city.state.round.meets.matter]!;
          const figures = figuresOf(h, city.state.region, city.state.round.meets.foe, city.state.round.no);
          const home = matter.aspects.some((a) => def.suits.includes(a));
          const thrown = def.throws.kind === 'learning' ? learningOf(city) : def.throws.kind === 'aspect' ? aspects(city)[def.throws.aspect] : 0;
          expect(trial.aspect).toBe(def.against);
          expect(trial.mine, `${seed} ${way}`).toBeCloseTo(thrown + backingOf(city, def) + (home ? HOME : 0), 9);
          expect(trial.theirs).toBe(resistanceOf(def.answers, figures));
          expect(f.hears).toBe(trial.theirs);
          expect(f.leans).toEqual({ home, proud: def.answers.kind === 'pride' && def.answers.aspect !== null && figures.values.includes(def.answers.aspect) });
          expect(f.wants).toEqual(def.party.more.filter((x) => !has(city, x)));
        }
      }
    }
    // By arms and giving way the neighbour's resistance is not told.
    const city = found();
    answerHand(city);
    expect(city.forecast('arms').hears).toBeNull();
    expect(city.forecast(YIELD)).toMatchObject({ way: YIELD, hears: null, wants: [], leans: { home: false, proud: false }, sent: { bands: [], bare: false, arms: [] } });
  });

  it('counts all the city has learned for learning, a discovery one and each further rank a half', () => {
    expect(LEARNED_PER).toBe(2.75);
    for (const h of HERITAGE_LIST) {
      const city = edit(found(h), (s) => (s.techs = {}));
      expect(learningOf(city)).toBe(0);
      const deep = h.techList.find((t) => t.ranks >= 3)!, one = h.techList.find((t) => t.id !== deep.id)!;
      edit(city, (s) => {
        s.techs[one.id] = 1;
        s.techs[deep.id] = deep.ranks;
      });
      expect(learningOf(city)).toBeCloseTo((1 + 1 + 0.5 * (deep.ranks - 1)) / LEARNED_PER, 12);
    }
  });
});

// ------------------------------------------------------------------ the neighbour

describe("the neighbour's answer", () => {
  it('grows by one in each ear for each time grown, and in pride by the plain or the proud share of it', () => {
    for (const h of HERITAGE_LIST) {
      for (const r of h.rivalList) {
        const foe = h.foes[r.id]!, region = newRegion(h);
        for (let g = 0; g <= 3; g++) {
          region.rivals[r.id]!.grown = g;
          const f = figuresOf(h, region, r.id, 1);
          expect(f.ear).toEqual({ awe: foe.faith! + g, terms: foe.order! + g });
          expect(firmnessOf(f)).toBeCloseTo((foe.faith! + foe.order!) / 2 + g, 12);
          expect(resistanceOf({ kind: 'pride', aspect: null }, f)).toBeCloseTo(PLAIN * ((foe.faith! + foe.order!) / 2 + g), 12);
          expect(resistanceOf({ kind: 'pride', aspect: f.values[0] }, f)).toBeCloseTo(PROUD * ((foe.faith! + foe.order!) / 2 + g), 12);
          expect(resistanceOf({ kind: 'pride', aspect: 'faith' }, f)).toBeCloseTo((f.values.includes('faith') ? PROUD : PLAIN) * firmnessOf(f), 12);
          expect(resistanceOf({ kind: 'ear', ear: 'awe' }, f)).toBe(f.ear.awe);
          expect(resistanceOf({ kind: 'host' }, f)).toBe(0);
        }
      }
      // A band grows with the rounds.
      for (const b of h.bandList) {
        const foe = h.foes[b.id]!;
        for (const [round, g] of [[1, 0], [9, 1], [17, 2], [25, 3]] as const) {
          const f = figuresOf(h, newRegion(h), b.id, round);
          expect(f.ear, `${b.id} ${round}`).toEqual({ awe: foe.faith! + g, terms: foe.order! + g });
        }
      }
    }
    expect([PLAIN, PROUD]).toEqual([1.1, 1.3]);
  });

  it('stands as the table of the brief has it, for a band and a city', () => {
    const at = (h: Heritage, id: string): { awe: number; terms: number; plain: number; proud: number } => {
      const f = figuresOf(h, newRegion(h), id, 1);
      return { awe: f.ear.awe, terms: f.ear.terms, plain: resistanceOf({ kind: 'pride', aspect: null }, f), proud: resistanceOf({ kind: 'pride', aspect: f.values[1] }, f) };
    };
    const herders = at(H, 'herders'), keshur = at(H, 'kesh'), akra = at(AEGEAN, 'citadel');
    expect([herders.awe, herders.terms]).toEqual([1.5, 1]);
    expect(herders.plain).toBeCloseTo(1.375, 12);
    expect(herders.proud).toBeCloseTo(1.625, 12);
    expect([keshur.awe, keshur.terms]).toEqual([7.5, 5]);
    expect(keshur.plain).toBeCloseTo(6.875, 12);
    expect(resistanceOf({ kind: 'pride', aspect: 'trade' }, figuresOf(H, newRegion(H), 'kesh', 1))).toBeCloseTo(8.125, 12);
    expect([akra.awe, akra.terms]).toEqual([7, 6]);
    expect(akra.plain).toBeCloseTo(7.15, 12);
    expect(akra.proud).toBeCloseTo(8.45, 12);
  });
});

// ------------------------------------------------------------------- what a win brings

describe('what a win brings', () => {
  it('by bounty is twice the settlers awe would bring with room to spare, and never more than there is room for', () => {
    let wins = 0, tight = 0;
    for (const h of HERITAGE_LIST) {
      for (let seed = 1; seed <= 80; seed++) {
        const city = housed(open(found(h, seed), 'bounty'));
        answerHand(city);
        const w = weightOf(city), room = Math.floor(city.economy.housing - city.state.population);
        const awe = city.forecast('awe').won.settlers;
        expect(awe).toBe(settlersOf(w, room));
        expect(room).toBeGreaterThanOrEqual(2 * awe);
        expect(city.forecast('bounty').won.settlers).toBe(2 * awe);
        const people = city.state.population;
        const r = contend(city, 'bounty');
        if (r.result !== 'won') {
          expect(r.settlers).toBe(0);
          continue;
        }
        wins++;
        expect(r.settlers).toBe(2 * awe);
        expect(city.state.population).toBe(people + r.settlers);

        // With room for one only, one comes.
        const full = open(found(h, seed), 'bounty');
        answerHand(full);
        edit(full, (s) => (s.population = Math.floor(full.economy.housing) - 1));
        expect(Math.floor(full.economy.housing - full.state.population)).toBe(1);
        const again = contend(full, 'bounty');
        if (again.result === 'won') {
          tight++;
          expect(again.settlers).toBe(1);
        }
      }
    }
    expect(wins).toBeGreaterThan(10);
    expect(tight).toBeGreaterThan(5);
  });

  it('by trade is held as by terms, and by great works as by awe', () => {
    for (const [way, hold] of [['trade', 'terms'], ['works', 'awe'], ['bounty', 'awe'], ['learning', 'terms']] as const) {
      let wins = 0;
      for (const h of HERITAGE_LIST) {
        for (let seed = 1; seed <= 40; seed++) {
          const city = open(found(h, seed), way);
          answerHand(city);
          const r = contend(city, way);
          if (r.result !== 'won') {
            expect(r.how).toBeNull();
            continue;
          }
          wins++;
          expect(r.how).toBe(way);
          expect(city.state.army.how[r.foe], `${way} ${seed}`).toBe(hold);
        }
      }
      expect(wins, way).toBeGreaterThan(5);
    }
    // A rival won by trade is held by treaty, with the standing trade is worth.
    const def = H.rivalList[0]!, st = { standing: 60, hold: null, grown: 2, growAt: 9 };
    const shift = won(def, st, H.ways.trade!.brings, 5);
    expect(shift.after).toBe(Math.min(100, 60 + 50 * TEMPERS[def.temper].sway.terms));
    expect(st.grown).toBe(2);
    expect(st.hold).toBe(shift.after >= 100 ? 'terms' : null);
    // Only a win held by fear sets a city back.
    const beaten = { standing: 60, hold: null, grown: 2, growAt: 9 };
    won(def, beaten, H.ways.arms!.brings, 5);
    expect([beaten.grown, beaten.growAt]).toEqual([1, 13]);
  });

  it('by learning puts knowledge in, never past what the city can keep, and records what it added', () => {
    let wins = 0, capped = 0;
    for (const h of HERITAGE_LIST) {
      for (let seed = 1; seed <= 100; seed++) {
        const city = open(found(h, seed), 'learning');
        answerHand(city);
        const cap = city.economy.insightCap, near = seed % 2 === 1;
        edit(city, (s) => (s.insight = near ? cap - 3.5 : 20));
        const before = city.state.insight, w = weightOf(city), f = city.forecast('learning');
        const r = contend(city, 'learning');
        expect(city.state.insight).toBeLessThanOrEqual(cap + 1e-9);
        if (r.result !== 'won') {
          expect(r.knowledge).toBe(0);
          expect(city.state.insight).toBe(before);
          continue;
        }
        wins++;
        expect(r.knowledge).toBe(f.won.knowledge);
        expect(city.state.insight - before).toBeCloseTo(r.knowledge, 9);
        if (near) {
          capped++;
          expect(r.knowledge).toBe(3.5);
          expect(city.state.insight).toBeCloseTo(cap, 9);
        } else expect(r.knowledge).toBe(Math.round(12 * w));
      }
    }
    expect(wins).toBeGreaterThan(10);
    expect(capped).toBeGreaterThan(3);
    // Only learning brings knowledge.
    for (const id of ['arms', 'awe', 'terms', 'bounty', 'trade', 'works']) expect(H.ways[id]!.brings.knowledge, id).toBeUndefined();
  });
});

// --------------------------------------------------------------------- who goes

describe('who goes', () => {
  it('is the same whatever the rolls, and by arms is the host as it takes the field', () => {
    for (const h of HERITAGE_LIST) {
      for (let seed = 1; seed <= 6; seed++) {
        const city = host(h, seed, ['spear', 'spear', 'priest', 'envoy']);
        open(city, 'bounty');
        const other = new City(h, { ...plain(city.state), seed: city.state.seed + 977 });
        for (const way of choicesOf(h)) {
          // Another seed draws other rolls, and sends the same.
          expect(other.forecast(way).sent, `${h.id} ${way}`).toEqual(city.forecast(way).sent);
        }
        const before = city.forecast('arms').sent;
        const r = contend(city, 'arms');
        expect(r.sent).toEqual(before);
        expect(r.sent.bare).toBe(false);
        expect(r.sent.arms).toEqual(city.arms);
        const squads = r.battle!.setup.sides[0].squads.filter((q) => q.men > 0);
        expect(r.sent.bands.map((b) => [b.unit, b.heads])).toEqual(squads.map((q) => [q.unit, q.men]));
        for (const b of r.sent.bands) expect('no' in b || 'by' in b || 'ally' in b).toBe(false);
      }
    }
    // No soldiers fit to march: nobody goes by arms.
    const city = found();
    answerHand(city);
    expect(city.forecast('arms').sent).toEqual({ bands: [], bare: false, arms: city.arms });
  }, 60000);

  it('by companies is the fullest three, and elders when there are none', () => {
    for (const h of HERITAGE_LIST) {
      const city = host(h, 2, ['envoy', 'envoy', 'envoy', 'envoy']);
      const heralds = city.state.army.companies.filter((c) => c.unit === 'envoy');
      expect(heralds).toHaveLength(4);
      const full = h.units.envoy.stats.men;
      edit(city, () => {
        heralds.forEach((c, i) => (c.men = Math.max(1, full - [3, 1, 2, 0][i]!)));
      });
      const sent = city.forecast('terms').sent;
      expect(sent.bare).toBe(false);
      const fullest = [...heralds].sort((a, b) => b.men - a.men).slice(0, MOST_VOICES);
      expect(sent.bands).toEqual(fullest.map((c) => ({ unit: 'envoy', heads: c.men, no: c.no })));
      expect(sent.arms).toEqual(city.arms);
      // A company with nobody fit does not go.
      edit(city, () => {
        for (const c of heralds) c.men = 0;
      });
      expect(city.forecast('terms').sent).toEqual({ bands: [{ unit: null, heads: 3 }], bare: true, arms: city.arms });
      const fresh = found(h);
      answerHand(fresh);
      for (const way of ['awe', 'terms']) expect(fresh.forecast(way).sent).toEqual({ bands: [{ unit: null, heads: 3 }], bare: true, arms: fresh.arms });
    }
  });

  it('by townsfolk is a band, and one more for each thing of the way the city has, named at the city\'s highest level', () => {
    for (const h of HERITAGE_LIST) {
      const city = open(found(h), 'trade');
      answerHand(city);
      expect(city.forecast('trade').sent).toEqual({ bands: [{ unit: null, heads: BAND_HEADS }], bare: false, arms: city.arms });
      expect(backingOf(city, h.ways.trade!)).toBe(0);
      // A great market is named as one, though the way asks for the level below it.
      const plot = Object.entries(city.state.plots).find(([, p]) => p.building === 'market')![0];
      edit(city, (s) => (s.plots[plot] = { building: 'market', level: 4 }));
      const sent = city.forecast('trade').sent;
      expect(sent.bands).toEqual([{ unit: null, heads: BAND_HEADS }, { unit: null, heads: BAND_HEADS, by: { kind: 'building', building: 'market', level: 4 } }]);
      expect(backingOf(city, h.ways.trade!)).toBe(BAND);

      // Every thing bounty names, and no more than three bands beyond the first.
      const stores = open(found(h), 'bounty');
      answerHand(stores);
      const shed = Object.entries(stores.state.plots).find(([, p]) => p.building === 'storehouse')![0];
      edit(stores, (s) => {
        s.plots[shed] = { building: 'storehouse', level: 4 };
        s.techs.plough = h.techs.plough!.ranks;
        s.techs.salting = h.techs.salting!.ranks;
      });
      expect(stores.forecast('bounty').sent.bands).toEqual([
        { unit: null, heads: BAND_HEADS },
        { unit: null, heads: BAND_HEADS, by: { kind: 'tech', tech: 'plough' } },
        { unit: null, heads: BAND_HEADS, by: { kind: 'tech', tech: 'salting' } },
        { unit: null, heads: BAND_HEADS, by: { kind: 'building', building: 'storehouse', level: 4 } },
      ]);
      expect(backingOf(stores, h.ways.bounty!)).toBe(3 * BAND);
      expect(stores.forecast('bounty').wants).toEqual([]);
    }
  });

  it('is nobody for a giving-way', () => {
    const city = found();
    answerHand(city);
    const r = contend(city, YIELD);
    expect(r.sent).toEqual({ bands: [], bare: false, arms: [] });
    expect(r.leans).toEqual({ home: false, proud: false });
    expect(r.knowledge).toBe(0);
  });
});

// ------------------------------------------------------------------------ saves

describe('a saved contest', () => {
  const roundTrip = (text: string): CityState => {
    const back = parseSave(text);
    if (!back.ok) throw new Error(back.reason);
    return back.state;
  };
  const file = (state: CityState): Record<string, any> => JSON.parse(serialize(state, '2026-12-23T12:00:00Z'));
  /** The same file as version 7 wrote it: no party, no leaning, no knowledge. */
  const asV7 = (state: CityState, change?: (contest: Record<string, any>) => void): string => {
    const f = file(state);
    f.version = 7;
    const c = f.city.round.contest;
    delete c.sent;
    delete c.leans;
    delete c.knowledge;
    change?.(c);
    return JSON.stringify(f);
  };
  const told = (h: Heritage, r: ContestRecord): string => JSON.stringify(tell(h, r));

  it('of version 7 loads in the reckoning, with the party the rules would have sent', () => {
    expect(SAVE_VERSION).toBe(9);
    for (const h of HERITAGE_LIST) {
      // By arms, with its battle.
      const armed = host(h, 2, ['spear', 'spear']);
      const byArms = contend(armed, 'arms');
      const a = roundTrip(asV7(armed.state));
      expect(a.round.phase).toBe('reckoning');
      expect(a.round.contest!.sent).toEqual(plain(byArms.sent));
      expect(a.round.contest!.sent.bands.length).toBeGreaterThan(0);
      expect(a.round.contest!.leans).toEqual({ home: false, proud: false });
      expect(a.round.contest!.knowledge).toBe(0);
      // By arms, with no battle kept: nobody, and not a bare party.
      const b = roundTrip(asV7(armed.state, (c) => (c.battle = null)));
      expect(b.round.contest!.battle).toBeNull();
      expect(b.round.contest!.sent).toEqual({ bands: [], bare: false, arms: [] });
      expect(told(h, b.round.contest!)).not.toContain('undefined');
      // By awe, with a company of singers: the lead company, at full strength.
      const sung = host(h, 3, ['priest']);
      const lead = sung.state.army.companies[0]!;
      contend(sung, 'awe');
      expect(roundTrip(asV7(sung.state)).round.contest!.sent).toEqual({ bands: [{ unit: 'priest', heads: h.units.priest.stats.men, no: lead.no }], bare: false, arms: [] });
      // By terms with no heralds: elders.
      const plainCity = found(h, 4);
      answerHand(plainCity);
      contend(plainCity, 'terms');
      const t = roundTrip(asV7(plainCity.state));
      expect(t.round.contest!.sent).toEqual({ bands: [{ unit: null, heads: 3 }], bare: true, arms: [] });
      expect(told(h, t.round.contest!)).not.toContain('undefined');
      // After giving way: nobody.
      const gave = found(h, 5);
      answerHand(gave);
      contend(gave, YIELD);
      expect(roundTrip(asV7(gave.state)).round.contest!.sent).toEqual({ bands: [], bare: false, arms: [] });
      // A file of any version that lacks the fields reads them so.
      const f = file(gave.state);
      delete f.city.round.contest.sent;
      expect(roundTrip(JSON.stringify(f)).round.contest!.sent).toEqual({ bands: [], bare: false, arms: [] });
    }
  });

  it('of version 8 reads back exactly, by every way', () => {
    for (const h of HERITAGE_LIST) {
      for (const way of choicesOf(h)) {
        const city = way === 'arms' ? host(h, 7, ['spear', 'priest']) : found(h, 7);
        if (way !== 'arms' && way !== YIELD) open(city, way);
        if (way === 'bounty') edit(city, (s) => (s.techs.plough = h.techs.plough!.ranks));
        if (way === 'learning') know(city, h.ways.learning!.party.more);
        answerHand(city);
        const r = contend(city, way);
        const back = roundTrip(JSON.stringify(file(city.state)));
        expect(back.round.contest, `${h.id} ${way}`).toEqual(plain(r));
        expect(back.round.contest!.sent).toEqual(plain(r.sent));
      }
    }
  });

  it('drops a band of nobody, refuses a band that cannot be, and reads a bare party only of a way of companies', () => {
    for (const h of HERITAGE_LIST) {
      const city = open(found(h, 8), 'bounty');
      edit(city, (s) => (s.techs.plough = h.techs.plough!.ranks));
      answerHand(city);
      const r = contend(city, 'bounty');
      expect(r.sent.bands).toHaveLength(2);
      const with_ = (change: (sent: Record<string, any>) => void): CityState => {
        const f = file(city.state);
        change(f.city.round.contest.sent);
        return roundTrip(JSON.stringify(f));
      };
      expect(with_((sent) => (sent.bands[0].heads = 0)).round.contest!.sent.bands).toEqual([plain(r.sent.bands[1])]);
      expect(with_((sent) => (sent.bands[1].heads = 0.5)).round.contest!.sent.bands).toEqual([plain(r.sent.bands[0])]);
      expect(with_((sent) => (sent.bands[1].heads = 99)).round.contest!.sent.bands[1]!.heads).toBe(BAND_HEADS);
      // A band of a company by a way of townsfolk, or of no kind at all, makes the contest unreadable.
      expect(with_((sent) => (sent.bands[0].unit = 'spear')).round.contest).toBeNull();
      expect(with_((sent) => (sent.bands[0].unit = 'dragon')).round.contest).toBeNull();
      expect(with_((sent) => (sent.bands = Array.from({ length: 25 }, () => ({ unit: null, heads: 4 })))).round.contest).toBeNull();
      expect(with_((sent) => (sent.bands = 'many')).round.contest).toBeNull();
      // A party marked bare by a way of townsfolk reads as not bare, and tells no "undefined".
      const bare = with_((sent) => (sent.bare = true)).round.contest!;
      expect(bare.sent.bare).toBe(false);
      expect(told(h, bare)).not.toContain('undefined');

      // By arms: townsfolk cannot have gone, and a bare host is not bare.
      const armed = host(h, 9, ['spear']);
      contend(armed, 'arms');
      const f = file(armed.state);
      f.city.round.contest.sent.bare = true;
      const back = roundTrip(JSON.stringify(f)).round.contest!;
      expect(back.sent.bare).toBe(false);
      expect(told(h, back)).not.toContain('undefined');
      f.city.round.contest.sent.bands[0].unit = null;
      expect(roundTrip(JSON.stringify(f)).round.contest).toBeNull();

      // By terms a party of elders is bare, as it was written.
      const talked = found(h, 10);
      answerHand(talked);
      const byTerms = contend(talked, 'terms');
      expect(byTerms.sent.bare).toBe(true);
      expect(roundTrip(JSON.stringify(file(talked.state))).round.contest!.sent).toEqual(plain(byTerms.sent));
    }
  });

  it('forgets a contest or an annal by a way the people no longer has', () => {
    const city = found(H, 12);
    answerHand(city);
    contend(city, 'terms');
    const f = file(city.state);
    f.city.round.contest.choice = 'craft';
    f.city.annals[f.city.annals.length - 1].choice = 'craft';
    const back = roundTrip(JSON.stringify(f));
    expect(back.round.contest).toBeNull();
    expect(back.annals).toHaveLength(city.state.annals.length - 1);
    const how = file(city.state);
    how.city.round.contest.how = 'craft';
    expect(roundTrip(JSON.stringify(how)).round.contest).toBeNull();
  });
});

/** Teach a city some discoveries named by a way, at full rank. */
function know(city: City, more: readonly Has[]): void {
  edit(city, (s) => {
    for (const x of more) if ('tech' in x) s.techs[x.tech] = city.heritage.techs[x.tech]!.ranks;
  });
}
