import { describe, expect, it } from 'vitest';
import { SPOILS_SHARE } from '../src/core/army';
import { City, type CityState } from '../src/core/city';
import {
  FIRST_DAMAGE_ROUND, LEAST, LOSS_SHARE, MIN_STAKE_WEIGHT, STAKE, SUREST, aweFavour, beatChance, damageRoll, lossesOf, spoilsOf, stakeShare, tell,
  thingName, type ContestRecord,
} from '../src/core/contest';
import { figuresOf } from '../src/core/region';
import { CHOICES, type Choice } from '../src/core/round';
import { AEGEAN, HERITAGE_LIST, type Heritage } from '../src/data/heritages';
import { RESOURCES, type Bundle } from '../src/data/resources';
import type { TechId } from '../src/data/techs';
import type { UnitId } from '../src/data/units';
import { H } from './helpers';

const found = (h: Heritage = H, seed = 1): City => new City(h, City.found(h, seed));

function pass(city: City): void {
  while (city.state.fortune.hand) expect(city.passHand().ok).toBe(true);
}

function edit(city: City, change: (s: CityState) => void): City {
  change(city.state);
  city.load(city.state);
  return city;
}

/** Teach a city what it needs to raise a kind of company, and everything that needs. */
function learnFor(city: City, unit: UnitId): void {
  const learn = (id: TechId): void => {
    if (city.state.techs[id]) return;
    for (const need of city.heritage.techs[id].needs) learn(need);
    city.state.techs[id] = city.heritage.techs[id].ranks;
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
  pass(city);
  return city;
}

/** Contend, which must succeed. */
function contend(city: City, way: Choice): ContestRecord {
  const met = city.contend(way);
  if (!met.ok) throw new Error(met.reason);
  return met.record;
}

const sum = (b: Bundle): number => RESOURCES.reduce((n, r) => n + (b[r] ?? 0), 0);

// --------------------------------------------------------------------- the beats

describe('a beat', () => {
  it('is even at equal figures, and never surer than 0.85 either way', () => {
    expect([LEAST, SUREST]).toEqual([0.15, 0.85]);
    for (const x of [0, 1, 2.5, 7]) expect(beatChance(x, x)).toBe(0.5);
    expect(beatChance(20, 0)).toBe(0.85);
    expect(beatChance(0, 20)).toBe(0.15);
    expect(beatChance(3, 1)).toBeGreaterThan(beatChance(2, 1));
    expect(beatChance(3, 1) + beatChance(1, 3)).toBeCloseTo(1, 12);
  });

  it('weighs one, and the decisive beat as much as the ordinary ones together', () => {
    for (const h of HERITAGE_LIST) {
      for (let seed = 1; seed <= 30; seed++) {
        const city = found(h, seed);
        pass(city);
        for (const way of ['awe', 'terms', 'arms'] as Choice[]) {
          const f = city.forecast(way);
          const ordinary = f.beats.filter((b) => !b.decisive), decisive = f.beats.filter((b) => b.decisive);
          expect(ordinary.length).toBeGreaterThanOrEqual(2);
          expect(ordinary.length).toBeLessThanOrEqual(3);
          expect(ordinary.every((b) => b.weight === 1)).toBe(true);
          expect(decisive).toHaveLength(1);
          expect(decisive[0]!.weight).toBe(ordinary.length);
          expect(f.beats[f.beats.length - 1]!.decisive).toBe(true);
          expect(f.win + f.even + f.lose).toBeCloseTo(1, 9);
        }
        // Giving way has no beats, and is always a loss.
        const y = city.forecast('yield');
        expect(y.beats).toEqual([]);
        expect([y.win, y.even, y.lose, y.rout]).toEqual([0, 0, 1, 0]);
      }
    }
  });

  it('decides the contest with the decisive beat: winning only it is even, and losing it never wins', () => {
    let onlyDecisive = 0;
    for (const h of HERITAGE_LIST) {
      for (let seed = 1; seed <= 150; seed++) {
        for (const way of ['awe', 'terms'] as Choice[]) {
          const city = found(h, seed);
          pass(city);
          const r = contend(city, way);
          const decisive = r.beats.find((b) => b.decisive)!;
          const ordinary = r.beats.filter((b) => !b.decisive);
          const mine = r.beats.reduce((n, b) => n + (b.result === 'won' ? b.weight : 0), 0);
          const theirs = r.beats.reduce((n, b) => n + (b.result === 'lost' ? b.weight : 0), 0);
          expect(r.points).toEqual([mine, theirs]);
          expect(r.result).toBe(mine > theirs ? 'won' : mine < theirs ? 'lost' : 'even');
          if (decisive.result === 'won') expect(r.result).not.toBe('lost');
          if (decisive.result === 'lost') expect(r.result).not.toBe('won');
          if (decisive.result === 'won' && ordinary.every((b) => b.result === 'lost')) {
            onlyDecisive++;
            expect(r.result).toBe('even');
            expect(r.how).toBeNull();
            expect(r.spoils).toEqual({});
            expect(r.losses).toEqual({});
          }
          expect(r.sweep).toBe(r.beats.every((b) => b.result === 'won'));
          expect(r.rout).toBe(r.beats.every((b) => b.result === 'lost'));
        }
      }
    }
    expect(onlyDecisive).toBeGreaterThan(0);
  });
});

// ---------------------------------------------------------------------- a rout

describe('a rout', () => {
  /** A city with ordinary buildings standing, in a given round. */
  const built = (seed: number, no: number, plots = true): City =>
    edit(found(H, seed), (s) => {
      s.round.no = no;
      if (!plots) return;
      s.plots['lot-a1'] = { building: 'house', level: 1 };
      s.plots['lot-a2'] = { building: 'house', level: 2 };
      s.plots['field-1'] = { building: 'farm', level: 1 };
      s.plots['grove-1'] = { building: 'woodcutter', level: 1 };
      s.plots['ziggurat'] = { building: 'ziggurat', level: 1 };
    });
  const damagedPlots = (city: City): string[] => Object.entries(city.state.plots).filter(([, p]) => p.damaged).map(([id]) => id);

  it('damages nothing before round 4', () => {
    let routs = 0;
    for (let seed = 1; seed <= 200; seed++) {
      for (let no = 1; no < FIRST_DAMAGE_ROUND; no++) {
        const city = built(seed, no);
        pass(city);
        const r = contend(city, 'terms');
        if (!r.rout) continue;
        routs++;
        expect(r.damaged).toBeNull();
        expect(damagedPlots(city)).toEqual([]);
        expect(city.drain().some((e) => e.type === 'damaged')).toBe(false);
      }
    }
    expect(routs).toBeGreaterThan(0);
  });

  it('damages one ordinary building from round 4, the one its roll names', () => {
    let routs = 0;
    for (let seed = 1; seed <= 200; seed++) {
      for (const no of [FIRST_DAMAGE_ROUND, 7]) {
        const city = built(seed, no);
        pass(city);
        const r = contend(city, 'terms');
        if (!r.rout) {
          expect(r.damaged).toBeNull();
          continue;
        }
        routs++;
        // The ziggurat is unique: it is never the one.
        const standing = ['lot-a1', 'lot-a2', 'field-1', 'grove-1'];
        expect(r.damaged).toBe(standing[damageRoll(seed, no, standing.length)]);
        expect(damagedPlots(city)).toEqual([r.damaged]);
        const ps = city.state.plots[r.damaged!]!;
        expect(city.drain()).toContainEqual({ type: 'damaged', plot: r.damaged, building: ps.building });
      }
    }
    expect(routs).toBeGreaterThan(0);
  });

  it('damages nothing when nothing ordinary stands, and giving way never damages anything', () => {
    let routs = 0;
    for (let seed = 1; seed <= 100; seed++) {
      const bare = built(seed, 6, false);
      pass(bare);
      const r = contend(bare, 'terms');
      if (r.rout) {
        routs++;
        expect(r.damaged).toBeNull();
      }
      const city = built(seed, 6);
      pass(city);
      const y = contend(city, 'yield');
      expect(y.beats).toEqual([]);
      expect(y.rout).toBe(false);
      expect(y.damaged).toBeNull();
      expect(damagedPlots(city)).toEqual([]);
    }
    expect(routs).toBeGreaterThan(0);
  });
});

// ------------------------------------------------------------------ forecasts

describe('forecast', () => {
  for (const way of ['awe', 'terms'] as Choice[]) {
    it(`agrees with play by ${way} over four hundred seeds`, () => {
      let expected = 0, won = 0;
      for (const h of HERITAGE_LIST) {
        for (let seed = 1; seed <= 200; seed++) {
          const city = found(h, seed);
          pass(city);
          const f = city.forecast(way);
          expected += f.win;
          const r = contend(city, way);
          if (r.result === 'won') won++;
          // The forecast makes the contest's own draws: the same beats, the same things named.
          expect(r.beats.map(({ aspect, decisive, weight, mine, theirs, chance, held, thing }) => ({ aspect, decisive, weight, mine, theirs, chance, held, thing }))).toEqual(f.beats);
        }
      }
      expect(Math.abs(won / 400 - expected / 400)).toBeLessThanOrEqual(0.05);
    });
  }

  it('gives the same twice, and changes nothing', () => {
    const city = host(H, 3, ['spear', 'spear']);
    city.drain();
    const before = JSON.stringify(city.state);
    const firsts = new Map<string, unknown>();
    for (const way of CHOICES) for (const when of ['today', 'tomorrow'] as const) firsts.set(`${way}:${when}`, city.forecast(way, when));
    for (const way of CHOICES) {
      for (const when of ['today', 'tomorrow'] as const) {
        expect(city.forecast(way, when)).toEqual(firsts.get(`${way}:${when}`));
        // A city that never forecast before reads it the same.
        expect(new City(H, JSON.parse(before) as CityState).forecast(way, when)).toEqual(firsts.get(`${way}:${when}`));
      }
    }
    expect(JSON.stringify(city.state)).toBe(before);
    expect(city.drain()).toEqual([]);
    const arms = city.forecast('arms');
    expect(arms.trials).toBe(12);
    expect(arms.beats.find((b) => b.decisive)!.thing.kind).toBe('host');
  });
});

// ---------------------------------------------------------------------- by arms

describe('by arms', () => {
  it('is refused without soldiers, and forecast to fail', () => {
    for (const h of HERITAGE_LIST) {
      const city = found(h);
      pass(city);
      const no = { ok: false, reason: 'The city has no soldiers fit to march.' };
      expect(city.canContend('arms')).toEqual(no);
      expect(city.contend('arms')).toEqual(no);
      const f = city.forecast('arms');
      expect(f.trials).toBe(0);
      expect(f.beats.find((b) => b.decisive)!.chance).toBe(0);
      // Singers alone are not soldiers.
      const singers = host(h, 1, ['priest']);
      expect(singers.canContend('arms')).toEqual(no);
    }
  });

  it('fights a battle whose dead leave the population', () => {
    for (const h of HERITAGE_LIST) {
      for (let seed = 1; seed <= 6; seed++) {
        const city = host(h, seed, ['spear', 'spear']);
        const people = city.state.population, fought = city.state.army.fought;
        const met = city.contend('arms');
        if (!met.ok) throw new Error(met.reason);
        const { record, log } = met;
        expect(log).not.toBeNull();
        const dead = log!.squads.reduce((n, q, i) => n + (q.side === 0 ? log!.result.squads[i]!.dead : 0), 0);
        expect(city.state.population).toBeCloseTo(people - dead + record.settlers, 9);
        expect(city.state.army.fought).toBe(fought + 1);
        const battle = record.beats.find((b) => b.decisive)!;
        expect(battle.roll).toBe(-1);
        expect(battle.result).toBe(log!.result.winner === 0 ? 'won' : log!.result.winner === 1 ? 'lost' : 'held');
        expect(record.battle!.winner).toBe(log!.result.winner);
      }
    }
  });

  it('reckons a battle won on its knees as awe', () => {
    let knelt = 0;
    for (let seed = 1; seed <= 80 && knelt < 3; seed++) {
      // A city deep in its faith, whose levy stands and lets the singers work.
      const city = host(H, seed, ['priest', 'priest', 'spear']);
      for (const id of ['epics', 'burial', 'offerings'] as TechId[]) city.state.techs[id] = H.techs[id].ranks;
      city.load(city.state);
      expect(city.setStance('centre', 'hold').ok).toBe(true);
      const r = contend(city, 'arms');
      const b = r.battle!;
      if (r.result !== 'won') continue;
      if (b.winner === 0 && b.ending === 'awe') {
        knelt++;
        expect(r.how).toBe('awe');
        expect(city.state.army.how[r.foe]).toBe('awe');
        const w = figuresOf(H, city.state.region, r.foe, r.round).weight;
        const gain = spoilsOf(H.matters[r.matter]!, w, 'awe', r.sweep);
        gain.favour = (gain.favour ?? 0) + aweFavour(w);
        expect(sum(r.spoils) + sum(r.spilt)).toBe(sum(gain));
      } else {
        expect(r.how).toBe(b.winner === 0 && b.ending === 'terms' ? 'terms' : 'arms');
      }
    }
    expect(knelt).toBeGreaterThan(0);
  });
});

// ---------------------------------------------------------- what changes hands

describe('spoils and losses', () => {
  it('fill a store to its cap and spill the rest', () => {
    let wins = 0;
    for (const h of HERITAGE_LIST) {
      for (let seed = 1; seed <= 120; seed++) {
        for (const way of ['awe', 'terms'] as Choice[]) {
          const city = found(h, seed);
          pass(city);
          const caps = city.economy.caps;
          // Room for three of each, and none at all for food.
          edit(city, (s) => {
            for (const r of RESOURCES) s.resources[r] = caps[r] - 3;
            s.resources.food = caps.food + 10;
          });
          const before = { ...city.state.resources };
          const w = figuresOf(h, city.state.region, city.state.round.meets.foe, 1).weight;
          const r = contend(city, way);
          if (r.result !== 'won') continue;
          wins++;
          const gain = spoilsOf(h.matters[r.matter]!, w, r.how!, r.sweep);
          if (r.how === 'awe') gain.favour = (gain.favour ?? 0) + aweFavour(w);
          for (const res of RESOURCES) {
            const got = r.spoils[res] ?? 0, lost = r.spilt[res] ?? 0;
            expect(got + lost, res).toBe(gain[res] ?? 0);
            expect(got, res).toBeLessThanOrEqual(res === 'food' ? 0 : 3);
            expect(city.state.resources[res], res).toBe(before[res]! + got);
          }
          expect(city.state.resources.food).toBe(caps.food + 10);
          if (r.how === 'awe') expect(r.favour).toBe(Math.min(aweFavour(w), r.spoils.favour ?? 0));
        }
      }
    }
    expect(wins).toBeGreaterThan(20);
  });

  it('never take more than the neighbour stood to lose', () => {
    let losses = 0;
    for (const h of HERITAGE_LIST) {
      for (let seed = 1; seed <= 60; seed++) {
        for (const [way, stores] of [['yield', 5000], ['terms', 5000], ['yield', 30]] as [Choice, number][]) {
          const city = found(h, seed);
          pass(city);
          edit(city, (s) => {
            for (const r of RESOURCES) s.resources[r] = stores;
          });
          const w = figuresOf(h, city.state.region, city.state.round.meets.foe, 1).weight;
          const r = contend(city, way);
          if (r.result !== 'lost' && r.result !== 'yielded') {
            expect(r.losses).toEqual({});
            continue;
          }
          losses++;
          const matter = h.matters[r.matter]!, share = stakeShare(matter);
          for (const res of RESOURCES) {
            const stake = Math.round(STAKE * Math.max(w, MIN_STAKE_WEIGHT) * (share[res] ?? 0) * (res === 'favour' ? 0.25 : 1));
            const took = r.losses[res] ?? 0;
            expect(took, res).toBeLessThanOrEqual(stake);
            expect(took, res).toBe(Math.min(Math.floor(stores * LOSS_SHARE), stake));
            expect(city.state.resources[res]).toBe(stores - took);
          }
          expect(r.losses).toEqual(lossesOf(matter, w, Object.fromEntries(RESOURCES.map((x) => [x, stores])) as Record<(typeof RESOURCES)[number], number>));
          expect(sum(r.losses)).toBeGreaterThan(0);
        }
      }
    }
    expect(losses).toBeGreaterThan(100);
  });

  it('pay a win by terms at its share of the stake, and more for a sweep', () => {
    const matter = H.matterList.find((m) => Object.keys(m.stake).length === 1 && m.stake.food)!;
    expect(spoilsOf(matter, 2, 'terms', false)).toEqual({ food: Math.round(STAKE * 2 * SPOILS_SHARE.terms) });
    expect(spoilsOf(matter, 2, 'terms', true)).toEqual({ food: Math.round(STAKE * 2 * SPOILS_SHARE.terms * 1.5) });
    // The smallest neighbour is still worth meeting.
    expect(spoilsOf(matter, 0.8, 'arms', false)).toEqual(spoilsOf(matter, 2, 'arms', false));
  });
});

// --------------------------------------------------------------------- telling

describe('the telling', () => {
  const SENTENCE = /^[A-Z‘“'"][^{}]*[.!?’”'"]$/;

  function check(h: Heritage, r: ContestRecord): void {
    const t = tell(h, r);
    expect(t.arrival, 'arrival').toMatch(SENTENCE);
    expect(t.ending, 'ending').toMatch(SENTENCE);
    expect(t.beats).toHaveLength(r.beats.length);
    for (const line of t.beats) {
      expect(line).toMatch(SENTENCE);
      expect(line).not.toContain('{');
      // One sentence: nothing ends and starts again within it.
      expect(line.slice(0, -1), line).not.toMatch(/[.!?]\s+[A-Z]/);
    }
  }

  it('names the city\'s things as they read in the middle of a sentence', () => {
    // A level named with a comma is named by what comes before it.
    expect(thingName(H, { kind: 'building', building: 'house', level: 2 }, 'works')).toBe('your reed house');
    expect(thingName(AEGEAN, { kind: 'building', building: 'house', level: 2 }, 'works')).toBe('your stone hut');
    expect(thingName(H, { kind: 'building', building: 'ziggurat', level: 1 }, 'faith')).toBe('your first terrace');
    // A unit named with "The" drops it in a company's name.
    expect(AEGEAN.units.priest.name).toBe('The chorus');
    expect(thingName(AEGEAN, { kind: 'company', unit: 'priest', no: 1 }, 'faith')).toBe('your 1st Chorus');
    expect(thingName(H, { kind: 'company', unit: 'spear', no: 2 }, 'might')).toBe(`your 2nd ${H.units.spear.name}`);
    expect(thingName(H, { kind: 'tech', tech: 'shrines' }, 'faith')).toBe('your knowledge of ancestor shrines');
    // In a sentence an ampersand is a word.
    expect(H.techs.sowing.name).toBe('Sowing & Harvest');
    expect(thingName(H, { kind: 'tech', tech: 'sowing' }, 'plenty')).toBe('your knowledge of sowing and harvest');
    for (const h of HERITAGE_LIST) for (const t of h.techList) expect(thingName(h, { kind: 'tech', tech: t.id }, 'craft'), t.id).not.toContain('&');
  });

  for (const h of HERITAGE_LIST) {
    it(`tells every contest of ${h.name} one sentence a beat, with nothing left to fill`, () => {
      let told = 0;
      for (let seed = 1; seed <= 100; seed++) {
        // A new city's first contest, by each way in turn.
        const city = found(h, seed);
        pass(city);
        const way = (['terms', 'awe', 'yield'] as Choice[])[seed % 3]!;
        check(h, contend(city, way));
        told++;
        // And a while later, against whoever comes.
        for (let i = 0; i < 6; i++) {
          city.nextRound();
          pass(city);
          check(h, contend(city, (['awe', 'terms', 'yield'] as Choice[])[(seed + i) % 3]!));
          told++;
        }
      }
      // By arms, with and without singers.
      for (let seed = 1; seed <= 20; seed++) {
        const city = host(h, seed, seed % 2 ? ['spear', 'spear'] : ['priest', 'spear']);
        check(h, contend(city, 'arms'));
        told++;
      }
      expect(told).toBeGreaterThanOrEqual(100);
    });
  }
});
