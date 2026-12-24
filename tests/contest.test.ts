import { describe, expect, it } from 'vitest';
import { SPOILS_SHARE } from '../src/core/army';
import { City, type CityState } from '../src/core/city';
import {
  FIRST_DAMAGE_ROUND, LEAST, LOSS_SHARE, MIN_STAKE_WEIGHT, STAKE, SUREST, WEIGHT_CLEAR, WEIGHT_RANK, WEIGHT_SPOILS, WEIGHT_TIMES, aweFavour, beatChance, damageRoll,
  leanLines, lossesOf, overwhelming, sentLine, sentName, spoilsBy, spoilsOf, stakeShare, tell, thingName, toldName, weighty, type Beat, type ContestRecord, type Sent,
  type Telling, type ThingRef,
} from '../src/core/contest';
import { ORBIT, ORBIT_KEEP, figuresOf, kindOf, swayOf, themOf } from '../src/core/region';
import { mix32 } from '../src/core/rng';
import { choicesOf, fits, type Choice } from '../src/core/round';
import { SAVE_VERSION, parseSave, serialize } from '../src/core/save';
import { ASPECT_INFO, type AspectId } from '../src/data/cards/types';
import { AEGEAN, HERITAGE_LIST, type Heritage } from '../src/data/heritages';
import { QUARTERS, QUARTER_IDS, type QuarterId } from '../src/data/quarters';
import { RESOURCES, type Bundle } from '../src/data/resources';
import type { TechId } from '../src/data/techs';
import { AT, CROSS } from '../src/data/telling';
import type { UnitId } from '../src/data/units';
import { YIELD, type WayId } from '../src/data/ways';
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
  answerHand(city);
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
        answerHand(city);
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
          answerHand(city);
          const r = contend(city, way);
          const decisive = r.beats.find((b) => b.decisive)!;
          const ordinary = r.beats.filter((b) => !b.decisive);
          const mine = r.beats.reduce((n, b) => n + (b.result === 'won' ? b.weight : 0), 0);
          const theirs = r.beats.reduce((n, b) => n + (b.result === 'lost' ? b.weight : 0), 0);
          expect(r.points).toEqual([mine, theirs]);
          // A day won by weight was even on the points (section 3.6 of the open-city brief, and its own suite below).
          if (r.byWeight) {
            expect([mine, decisive.result, r.result, r.how]).toEqual([theirs, 'won', 'won', way]);
          } else expect(r.result).toBe(mine > theirs ? 'won' : mine < theirs ? 'lost' : 'even');
          if (decisive.result === 'won') expect(r.result).not.toBe('lost');
          if (decisive.result === 'lost') expect(r.result).not.toBe('won');
          if (decisive.result === 'won' && ordinary.every((b) => b.result === 'lost')) {
            onlyDecisive++;
            if (r.byWeight) {
              expect(r.result).toBe('won');
              expect(r.how).toBe(way);
            } else {
              expect(r.result).toBe('even');
              expect(r.how).toBeNull();
              expect(r.spoils).toEqual({});
              expect(r.losses).toEqual({});
            }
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
        answerHand(city);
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
        answerHand(city);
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
      answerHand(bare);
      const r = contend(bare, 'terms');
      if (r.rout) {
        routs++;
        expect(r.damaged).toBeNull();
      }
      const city = built(seed, 6);
      answerHand(city);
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
          answerHand(city);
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
    for (const way of choicesOf(H)) for (const when of ['today', 'tomorrow'] as const) firsts.set(`${way}:${when}`, city.forecast(way, when));
    for (const way of choicesOf(H)) {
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
      answerHand(city);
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
          answerHand(city);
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
          const gain = spoilsBy(h.matters[r.matter]!, w, h.ways[r.how!]!.brings.share, r.sweep);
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
          answerHand(city);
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
  /** Words of the rules that a telling never says. A whole word only: "gave ground" and "barely beaten" are words of the lines. */
  const RULES = /\b(test|beat|point|round|aspect)s?\b/i;
  /** A name with its article doubled, or a unit's "The" kept after "your". */
  const DOUBLED = /\b([Yy]our|[Tt]he) The\b/;
  /** What is left of a line once the ordinals of companies' names are taken out: it must hold no digit. */
  const unordinal = (line: string): string => line.replace(/\b\d+(st|nd|rd|th)\b/g, '');
  const plain = <T,>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
  const orList = (xs: readonly string[]): string => (xs.length <= 1 ? (xs[0] ?? '') : `${xs.slice(0, -1).join(', ')} or ${xs[xs.length - 1]}`);

  const ord = (r: ContestRecord): Beat[] => r.beats.filter((b) => !b.decisive);
  const decisive = (r: ContestRecord): Beat => r.beats.find((b) => b.decisive)!;
  /** Which tail the rules give a record: a thing of the city's named for it, against it, both, or neither. */
  function tailOf(r: ContestRecord): 'both' | 'for' | 'against' | null {
    const f = ord(r).some((b) => b.result === 'won' && b.thing.kind !== 'none'), a = ord(r).some((b) => b.result === 'lost' && b.thing.kind !== 'none');
    return f && a ? 'both' : f ? 'for' : a ? 'against' : null;
  }

  /** A city's contests, by every way open to it: a new city's first among them, and some days later. */
  function contests(h: Heritage): { record: ContestRecord; first: boolean }[] {
    const out: { record: ContestRecord; first: boolean }[] = [];
    for (let seed = 1; seed <= 8; seed++) {
      const fresh = found(h, seed);
      answerHand(fresh);
      out.push({ record: contend(fresh, (['terms', 'awe', 'yield'] as Choice[])[seed % 3]!), first: true });
      for (const way of choicesOf(h)) {
        if (way === 'arms') {
          out.push({ record: contend(host(h, seed, seed % 2 ? ['spear', 'skirmish'] : ['priest', 'spear']), 'arms'), first: false });
          continue;
        }
        const city = way === YIELD ? found(h, seed) : open(found(h, seed), way);
        answerHand(city);
        out.push({ record: contend(city, way), first: false });
        city.nextRound();
        answerHand(city);
        out.push({ record: contend(city, way), first: false });
      }
      // The way's own companies: heralds and singers.
      out.push({ record: contend(host(h, seed, ['envoy', 'envoy']), 'terms'), first: false });
      out.push({ record: contend(host(h, seed, ['priest']), 'awe'), first: false });
      // A city grown enough to have every way open, some days running.
      const grown = found(h, seed);
      for (const way of ['bounty', 'trade', 'works', 'learning']) open(grown, way);
      for (let day = 0; day < 4; day++) {
        if (day) grown.nextRound();
        answerHand(grown);
        out.push({ record: contend(grown, (['trade', 'works', 'bounty', 'learning', 'awe', 'terms'] as Choice[])[(seed + day) % 6]!), first: false });
      }
    }
    return out;
  }

  function check(h: Heritage, r: ContestRecord, first: boolean): Telling {
    const t = tell(h, r), what = `${r.choice} ${r.matter} ${r.result}`;
    expect(tell(h, plain(r)), 'a reload tells the same').toEqual(t);
    expect(JSON.stringify(t), what).not.toContain('undefined');
    for (const line of [...t.passage, t.goes, t.toldFor, t.toldAgainst, t.sets, t.meets]) expect(line, what).not.toMatch(DOUBLED);
    if (r.choice === YIELD) {
      expect(t.passage, what).toHaveLength(2);
      expect([t.for, t.against, t.teaching, t.notes]).toEqual([[], [], [], []]);
      expect([t.sets, t.goes, t.meets, t.toldFor, t.toldAgainst, t.standstill]).toEqual(['', '', '', '', '', '']);
    } else expect(t.passage, what).toHaveLength(3);
    for (const line of t.passage) {
      expect(line, what).toMatch(SENTENCE);
      expect(line, what).not.toContain('{');
      // One sentence: nothing ends and starts again within it.
      expect(line.slice(0, -1), line).not.toMatch(/[.!?]\s+[A-Z]/);
      expect(unordinal(line), line).not.toMatch(/\d/);
      expect(line, line).not.toMatch(RULES);
      expect(line, line).not.toContain('knowledge of');
    }
    if (r.choice === YIELD) return t;

    const dec = decisive(r), way = h.ways[r.choice]!, tail = tailOf(r), matter = h.matters[r.matter]!;
    // A new city has nothing to name, so its first sentence ends at the place.
    if (first) {
      expect(tail, what).toBeNull();
      expect(t.passage[0], what).toMatch(new RegExp(`${AT[matter.place]}\\.$`));
    }
    // The cross words, only where what stood behind the party and its trial went opposite ways.
    const crossed = way.throws.kind !== 'host' && ((tail === 'for' && dec.result === 'lost') || (tail === 'against' && dec.result === 'won'));
    expect(CROSS.some((c) => t.passage[1]!.startsWith(c)), `${what}: ${t.passage[1]}`).toBe(crossed);
    for (const line of [t.passage[0]!, t.passage[2]!]) expect(CROSS.some((c) => line.startsWith(c)), line).toBe(false);

    // What told for and against.
    expect(t.for.length).toBeLessThanOrEqual(3);
    expect(t.against.length).toBeLessThanOrEqual(3);
    expect(t.for[0]?.own === true, what).toBe(dec.result === 'won');
    expect(t.against[0]?.own === true, what).toBe(dec.result === 'lost');
    expect([...t.for, ...t.against].filter((x) => x.own).length).toBe(dec.result === 'held' ? 0 : 1);
    // A test the city had nothing for is named on neither side, won or lost.
    expect([...t.for, ...t.against].some((x) => x.bare), what).toBe(false);
    const wonThings = ord(r).filter((b) => b.result === 'won' && b.thing.kind !== 'none').length;
    expect(t.for.filter((x) => !x.own)).toHaveLength(Math.min(wonThings, dec.result === 'won' ? 2 : 3));
    if (t.for.length) expect(t.toldFor).toMatch(/^Told for you: .+\.$/);
    else expect(t.toldFor).toBe('Nothing told for you.');
    expect(t.toldFor === 'Nothing told for you.').toBe(dec.result !== 'won' && wonThings === 0);
    // No thing is named twice, in a line or across the two.
    const names = [...t.for, ...t.against].map((x) => x.mine);
    expect(new Set(names).size, names.join(' / ')).toBe(names.length);
    for (const line of [t.toldFor, t.toldAgainst]) expect(line, line).not.toContain('knowledge of');
    const lacked = ord(r).some((b) => b.result === 'lost' && b.thing.kind === 'none');
    if (t.against.length) expect(t.toldAgainst).toMatch(/^Told against you: .+\.$/);
    else expect(t.toldAgainst).toBe(lacked ? 'Told against you: only what the city lacks.' : 'Nothing told against you.');
    expect(t.toldAgainst === 'Told against you: only what the city lacks.').toBe(t.against.length === 0 && lacked);
    // One teaching line at most, naming every aspect the city had nothing for, in the matter's order.
    const lacking = matter.aspects.filter((a) => ord(r).some((b) => b.aspect === a && b.thing.kind === 'none')).map((a) => ASPECT_INFO[a].name.toLowerCase());
    expect(t.teaching).toEqual(lacking.length ? [`The city has nothing yet that counts for ${orList(lacking)}.`] : []);
    expect(t.standstill !== '').toBe(dec.result === 'held');
    // A day won by weight has one note more, after these (its own test, below).
    expect(r.byWeight ? t.notes.slice(0, -1) : t.notes).toEqual(leanLines(h, way, r.leans, r.foe));
    for (const line of [t.toldFor, t.toldAgainst, ...t.teaching, ...t.notes, t.standstill].filter((x) => x !== '')) expect(line).toMatch(SENTENCE);

    // Who went, in words.
    expect(t.goes, t.goes).toMatch(/\.$/);
    expect(unordinal(t.goes), t.goes).not.toMatch(/\d/);
    expect(t.goes, t.goes).not.toMatch(/.The chorus/);
    expect(t.goes).toBe(sentLine(h, way, r.sent));
    expect(t.meets).toBe(`To meet ${themOf(h, r.foe)}.`);
    expect(t.sets).toBe(r.sent.bare ? way.party.setsBare : way.party.sets);

    // Marked bare by a way that has no word for it, it still says something.
    const bare = tell(h, { ...r, sent: { ...r.sent, bare: true } });
    expect(JSON.stringify(bare), `bare ${what}`).not.toContain('undefined');
    expect(bare.goes.length).toBeGreaterThan(1);
    return t;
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

  it('names a discovery in the telling by its own name, in lower case', () => {
    expect(toldName(H, { kind: 'tech', tech: 'shrines' }, 'faith')).toBe('your ancestor shrines');
    expect(toldName(H, { kind: 'tech', tech: 'sowing' }, 'plenty')).toBe('your sowing and harvest');
    expect(toldName(H, { kind: 'tech', tech: 'council' }, 'order')).toBe('your council of elders');
    expect(AEGEAN.techs.assembly.name).toBe('The Assembly');
    expect(toldName(AEGEAN, { kind: 'tech', tech: 'assembly' }, 'order')).toBe('your assembly');
    for (const h of HERITAGE_LIST) {
      for (const t of h.techList) {
        const name = toldName(h, { kind: 'tech', tech: t.id }, 'craft');
        expect(name, t.id).toMatch(/^your [a-z]/);
        expect(name, t.id).not.toMatch(/knowledge of|&|^your the /);
      }
      // Anything else is named as everywhere.
      const others: ThingRef[] = [{ kind: 'building', building: 'market', level: 3 }, { kind: 'company', unit: 'priest', no: 1 }, { kind: 'host', companies: 2 }, { kind: 'none' }];
      for (const x of others) expect(toldName(h, x, 'trade')).toBe(thingName(h, x, 'trade'));
    }
  });

  for (const h of HERITAGE_LIST) {
    it(`tells every contest of ${h.name} in three whole sentences, with two plain lines under them`, () => {
      const all = contests(h);
      expect(all.length).toBeGreaterThanOrEqual(100);
      const ways = new Set<string>(), results = new Set<string>(), tails = new Set<string | null>();
      for (const { record, first } of all) {
        check(h, record, first);
        ways.add(record.choice);
        results.add(record.result);
        tails.add(tailOf(record));
      }
      // Every way among them, every ending, and every kind of tail.
      expect([...ways].sort()).toEqual([...choicesOf(h)].sort());
      expect([...results].sort()).toEqual(['even', 'lost', 'won', 'yielded']);
      expect([...tails].sort()).toEqual([null, 'against', 'both', 'for'].sort());
    }, 60000);
  }

  it('says who went in words, with no number of men', () => {
    const host: Sent = {
      bands: [{ unit: 'spear', heads: 30 }, { unit: 'skirmish', heads: 20 }, { unit: 'spear', heads: 25 }, { unit: 'archer', heads: 20 }, { unit: 'spear', heads: 30, ally: 'upriver', heritage: 'two-rivers' }],
      bare: false, arms: [],
    };
    expect(sentLine(H, H.ways.arms!, host)).toBe('Spearmen, Slingers and Archers, with Spearmen of Ubara.');
    // A company lent by a city of another people is named as that people names it.
    expect(sentLine(H, H.ways.arms!, { bands: [{ unit: 'priest', heads: 10 }, { unit: 'spear', heads: 30, ally: 'sealords', heritage: 'aegean' }], bare: false, arms: [] }))
      .toBe(`${H.units.priest.name}, with Spearmen of the Landing.`);
    expect(sentLine(AEGEAN, AEGEAN.ways.arms!, { bands: [{ unit: 'spear', heads: 30 }, { unit: 'priest', heads: 10 }], bare: false, arms: [] })).toBe('Spearmen and Chorus.');
    expect(sentLine(H, H.ways.terms!, { bands: [{ unit: 'envoy', heads: 6, no: 1 }, { unit: 'envoy', heads: 5, no: 2 }], bare: false, arms: [] })).toBe('1st Heralds and 2nd Heralds.');
    expect(sentLine(AEGEAN, AEGEAN.ways.awe!, { bands: [{ unit: 'priest', heads: 8, no: 1 }], bare: false, arms: [] })).toBe('1st Chorus.');
    expect(sentLine(H, H.ways.terms!, { bands: [{ unit: null, heads: 3 }], bare: true, arms: [] })).toBe('Elders of the city, for want of heralds.');
    expect(sentLine(H, H.ways.awe!, { bands: [{ unit: null, heads: 3 }], bare: true, arms: [] })).toBe('Elders of the city, for want of singers.');
    const traders: Sent = {
      bands: [{ unit: null, heads: 4 }, { unit: null, heads: 4, by: { kind: 'tech', tech: 'donkeys' } }, { unit: null, heads: 4, by: { kind: 'building', building: 'market', level: 3 } }],
      bare: false, arms: [],
    };
    expect(sentLine(H, H.ways.trade!, traders)).toBe('Your traders, the more of them for your knowledge of pack donkeys and your market hall.');
    expect(sentLine(H, H.ways.trade!, { bands: [{ unit: null, heads: 4 }], bare: false, arms: [] })).toBe('Your traders.');
    expect(sentLine(H, H.ways.terms!, { bands: [], bare: false, arms: [] })).toBe('Your heralds.');
    // Marked bare where the way has no word for it: the plain one.
    expect(sentLine(H, H.ways.trade!, { bands: [{ unit: null, heads: 4 }], bare: true, arms: [] })).toBe('Your traders.');
  });

  it('names who went as the passage first names them', () => {
    const r = (h: Heritage, choice: Choice, sent: Sent): ContestRecord => ({ ...made(h, {}), choice, sent });
    expect(sentName(H, r(H, 'arms', { bands: [{ unit: 'spear', heads: 30 }], bare: false, arms: [] }))).toBe('your host');
    expect(sentName(H, r(H, 'terms', { bands: [{ unit: 'envoy', heads: 6, no: 1 }], bare: false, arms: [] }))).toBe('your 1st Heralds');
    expect(sentName(AEGEAN, r(AEGEAN, 'awe', { bands: [{ unit: 'priest', heads: 8, no: 1 }], bare: false, arms: [] }))).toBe('your 1st Chorus');
    expect(sentName(H, r(H, 'terms', { bands: [{ unit: null, heads: 3 }], bare: true, arms: [] }))).toBe('your elders');
    expect(sentName(H, r(H, 'terms', { bands: [], bare: false, arms: [] }))).toBe('your heralds');
    expect(sentName(H, r(H, 'bounty', { bands: [{ unit: null, heads: 4 }], bare: false, arms: [] }))).toBe('your porters');
    expect(sentName(H, r(H, 'bounty', { bands: [{ unit: null, heads: 4 }], bare: true, arms: [] }))).toBe('your porters');
    expect(sentName(H, r(H, YIELD, { bands: [], bare: false, arms: [] }))).toBe('');
  });

  it('says what leaned on the day: the way at home, and a neighbour proud of what it throws', () => {
    const trade = H.ways.trade!;
    expect(leanLines(H, trade, { home: false, proud: false }, 'kesh')).toEqual([]);
    expect(leanLines(H, trade, { home: true, proud: true }, 'kesh')).toEqual([trade.home, 'Nobody is prouder of their trade than Keshur.']);
    expect(leanLines(AEGEAN, AEGEAN.ways.works!, { home: false, proud: true }, 'citadel')).toEqual(['Nobody is prouder of their works than Akra.']);
    // Learning is at home nowhere, and singing is answered by the ear.
    expect(leanLines(H, H.ways.learning!, { home: true, proud: false }, 'kesh')).toEqual([]);
    expect(leanLines(H, H.ways.awe!, { home: true, proud: true }, 'kesh')).toEqual([H.ways.awe!.home]);
  });

  // ---- The brief's own samples (section 7.3), made again from records built by hand.

  const beat = (aspect: AspectId, decisive: boolean, result: Beat['result'], thing: ThingRef, mine: number, theirs: number, line = 0): Beat =>
    ({ aspect, decisive, weight: 1, mine, theirs, chance: 0.5, held: 0, roll: 0.5, result, thing, line });
  function made(h: Heritage, change: Partial<ContestRecord>): ContestRecord {
    return {
      round: 5, foe: h.rivalList[0]!.id, matter: h.matterList[0]!.id, choice: 'terms', how: null, beats: [], points: [0, 0], result: 'won', sweep: false, byWeight: false, rout: false, first: false,
      spoils: {}, spilt: {}, losses: {}, favour: 0, settlers: 0, renown: 0, damaged: null, standing: null, battle: null, seed: 1,
      sent: { bands: [], bare: false, arms: [] }, leans: { home: false, proud: false }, knowledge: 0, ...change,
    };
  }
  /** A city's seed that picks these lines of each set on this day: the met line, the tail and the cross words by their salts, and the giving-way line by itself. */
  function seedFor(round: number, picks: { met?: number; tail?: number; cross?: number; yields?: number }): number {
    for (let seed = 1; seed < 100000; seed++) {
      const k = mix32(seed ^ round);
      if (picks.met !== undefined && mix32(k + 1) % 3 !== picks.met) continue;
      if (picks.tail !== undefined && mix32(k + 2) % 3 !== picks.tail) continue;
      if (picks.cross !== undefined && mix32(k + 4) % 3 !== picks.cross) continue;
      if (picks.yields !== undefined && k % 4 !== picks.yields) continue;
      return seed;
    }
    throw new Error('no such seed');
  }

  it('tells the toll at the landing, won by terms, as the brief does', () => {
    const r = made(H, {
      foe: 'kesh', matter: 'the-landing-toll', choice: 'terms', how: 'terms', result: 'won', seed: seedFor(5, { met: 0, tail: 0 }),
      beats: [
        beat('trade', false, 'won', { kind: 'building', building: 'market', level: 3 }, 6, 3),
        beat('order', false, 'lost', { kind: 'building', building: 'storehouse', level: 1 }, 1, 4),
        beat('order', true, 'won', { kind: 'company', unit: 'envoy', no: 1 }, 5, 4, 1),
      ],
      sent: { bands: [{ unit: 'envoy', heads: 6, no: 1 }], bare: false, arms: [] },
    });
    const t = tell(H, r);
    expect(t.passage).toEqual([
      'Your 1st Heralds went to speak with Keshur by the water, with your market hall on your side, though your raised granary had counted for little.',
      'Every objection they raised was answered by your heralds, and at last they raised no more.',
      'The tolls were set by your measure, and the boats paid at your landing.',
    ]);
    expect([t.toldFor, t.toldAgainst]).toEqual(['Told for you: your heralds and your market hall.', 'Told against you: your raised granary.']);
    expect([t.sets, t.goes, t.meets]).toEqual(['The heralds go out', '1st Heralds.', 'To meet Keshur.']);
    expect([t.teaching, t.standstill, t.notes]).toEqual([[], '', []]);
  });

  it('tells a new city routed by terms with no heralds, and the same matter given way, as the brief does', () => {
    const r = made(H, {
      foe: 'herders', matter: 'flocks-in-the-barley', choice: 'terms', result: 'lost', rout: true, seed: seedFor(1, { met: 0 }), round: 1,
      beats: [beat('plenty', false, 'lost', { kind: 'none' }, 0, 2), beat('might', false, 'lost', { kind: 'none' }, 0, 2), beat('order', true, 'lost', { kind: 'none' }, 0, 1, 2)],
      sent: { bands: [{ unit: null, heads: 3 }], bare: true, arms: [] },
    });
    const t = tell(H, r);
    expect(t.passage).toEqual([
      'Your elders went to speak with the hill herders in the fields.',
      'When the talking was done, the argument had gone the other way.',
      'The barley was grazed to the stubble, and the herdsmen kept to their claim.',
    ]);
    expect([t.toldFor, t.toldAgainst]).toEqual(['Nothing told for you.', 'Told against you: your elders.']);
    expect(t.teaching).toEqual(['The city has nothing yet that counts for plenty or might.']);
    expect([t.sets, t.goes]).toEqual(['The elders go out to speak', 'Elders of the city, for want of heralds.']);

    const gave = tell(H, { ...r, choice: YIELD, result: 'yielded', beats: [], sent: { bands: [], bare: false, arms: [] }, seed: seedFor(1, { yields: 2 }) });
    expect(gave.passage).toEqual([
      'You let the hill herders have the matter, and the city went on with its day.',
      'The barley was grazed to the stubble, and the herdsmen kept to their claim.',
    ]);
    expect([gave.toldFor, gave.toldAgainst, gave.standstill, gave.for, gave.against, gave.teaching]).toEqual(['', '', '', [], [], []]);
  });

  it('tells a day won by weight as a day won, with one note more, after what leaned on the day', () => {
    const beats = [
      beat('trade', false, 'lost', { kind: 'building', building: 'market', level: 1 }, 1, 4),
      beat('order', false, 'lost', { kind: 'building', building: 'storehouse', level: 1 }, 1, 4),
      { ...beat('faith', true, 'won', { kind: 'building', building: 'shrine', level: 2 }, 21.5, 6.5, 1), weight: 2 },
    ];
    const plainWon = made(H, { foe: 'sealords', matter: 'the-landing-toll', choice: 'awe', how: 'awe', result: 'won', beats, points: [2, 2], leans: { home: true, proud: false } });
    const heavy = { ...plainWon, byWeight: true };
    const t = tell(H, heavy), was = tell(H, plainWon);
    // The passage is a won day's, three sentences, the last the matter's own ending for a win.
    expect(t.passage).toEqual(was.passage);
    expect(t.passage).toHaveLength(3);
    expect(t.passage[2]).toBe(tell(H, { ...plainWon, beats: beats.map((b) => ({ ...b, result: 'won' as const })), points: [4, 0] }).passage[2]);
    expect(t.notes).toEqual([H.ways.awe!.home, "The day stood even until the weight of the city's faith told."]);
    expect(was.notes).toEqual([H.ways.awe!.home]);
    expect({ ...t, notes: [] }).toEqual({ ...was, notes: [] });
    // By terms the weight is of the city's order.
    const terms = tell(H, { ...heavy, choice: 'terms', how: 'terms', leans: { home: false, proud: false } });
    expect(terms.notes).toEqual(["The day stood even until the weight of the city's order told."]);
  });

  it('names no test the city had nothing for, and says what it lacked in one line', () => {
    // A new city wins the bounty of the fields with nothing to show for it, and loses the rest.
    const bareWin = made(H, {
      foe: 'herders', matter: 'flocks-in-the-barley', choice: 'terms', result: 'lost', seed: seedFor(1, { met: 0 }), round: 1,
      beats: [beat('plenty', false, 'won', { kind: 'none' }, 0, -1), beat('might', false, 'lost', { kind: 'none' }, 0, 2), beat('order', true, 'lost', { kind: 'none' }, 0, 1, 2)],
      sent: { bands: [{ unit: null, heads: 3 }], bare: true, arms: [] },
    });
    const t = tell(H, bareWin);
    expect([t.toldFor, t.toldAgainst, t.teaching]).toEqual(['Nothing told for you.', 'Told against you: your elders.', ['The city has nothing yet that counts for plenty or might.']]);
    expect(t.for).toEqual([]);
    // Its elders' trial won: they alone are named for it, and only the lack against it.
    const won = tell(H, { ...bareWin, result: 'even', beats: bareWin.beats.map((b) => (b.decisive ? { ...b, result: 'won' as const } : b)) });
    expect([won.toldFor, won.toldAgainst]).toEqual(['Told for you: your elders.', 'Told against you: only what the city lacks.']);
    // Three aspects lacking, in the matter's order.
    const lady = AEGEAN.matters['festival-of-the-lady']!;
    expect(lady.aspects).toEqual(['faith', 'craft', 'order']);
    const square = made(AEGEAN, {
      foe: 'nextbay', matter: lady.id, choice: 'awe', result: 'lost',
      beats: [...lady.aspects].reverse().map((a) => beat(a, false, 'lost', { kind: 'none' }, 0, 2)).concat(beat('faith', true, 'lost', { kind: 'none' }, 0, 2)),
      sent: { bands: [{ unit: null, heads: 3 }], bare: true, arms: [] },
    });
    expect(tell(AEGEAN, square).teaching).toEqual(['The city has nothing yet that counts for faith, craft or order.']);
    // A discovery in the passage and the lines is named by its own name.
    const levy = tell(H, { ...bareWin, seed: seedFor(1, { met: 0, tail: 0 }), beats: [beat('plenty', false, 'lost', { kind: 'none' }, 0, 2), beat('might', false, 'won', { kind: 'tech', tech: 'levy' }, 2, 1), bareWin.beats[2]!] });
    expect(levy.passage[0]).toBe('Your elders went to speak with the hill herders in the fields, with your militia levy on your side.');
    expect([levy.toldFor, levy.teaching]).toEqual(['Told for you: your militia levy.', ['The city has nothing yet that counts for plenty.']]);
  });

  it('puts the cross words before a trial that went against what stood behind the party, and tells a drawn battle', () => {
    // Even, by bounty: both things against, and the feast won all the same.
    const both = made(H, {
      foe: 'upriver', matter: 'the-boundary-stones', choice: 'bounty', result: 'even', seed: seedFor(5, { met: 0, tail: 0, cross: 0 }),
      beats: [
        beat('order', false, 'lost', { kind: 'building', building: 'storehouse', level: 1 }, 1, 3),
        beat('works', false, 'lost', { kind: 'building', building: 'house', level: 2 }, 1, 2),
        beat('plenty', true, 'won', { kind: 'none' }, 3, 2, 0),
      ],
      sent: { bands: [{ unit: null, heads: 4 }], bare: false, arms: [] },
    });
    const t = tell(H, both);
    // The tail names the thing that told most against: the raised granary, by more than the reed house.
    expect(t.passage[0]).toBe('Your porters carried bread and full jars to Ubara in the fields, though your raised granary had counted for little.');
    expect(t.passage[1]).toBe('Even so, the feast was long, and by the end of it Ubara spoke as guests do.');
    expect(t.passage[2]).toBe('The stones were set in a new line, halfway between the two old claims.');
    expect([t.toldFor, t.toldAgainst]).toEqual(['Told for you: your porters.', 'Told against you: your raised granary and your reed house.']);

    // A drawn battle, works for and craft against.
    const drawn = made(H, {
      foe: 'kesh', matter: h2('works', 'craft', 'gate'), choice: 'arms', result: 'even', seed: seedFor(5, { met: 1, tail: 0 }),
      beats: [
        beat('works', false, 'won', { kind: 'building', building: 'ziggurat', level: 2 }, 4, 2),
        beat('craft', false, 'lost', { kind: 'building', building: 'brickyard', level: 2 }, 1, 3),
        beat('might', true, 'held', { kind: 'host', companies: 2 }, 5, 5, 0),
      ],
      sent: { bands: [{ unit: 'spear', heads: 30 }], bare: false, arms: [] },
    });
    const d = tell(H, drawn);
    expect(d.passage[0]).toBe('The horns were sounded, and your companies formed their ranks in sight of Keshur at the gate, with your second terrace on your side, though your brickfield had counted for little.');
    expect(d.passage[1]).toBe('All day your host and Keshur struggled, and neither could break the other.');
    expect([d.toldFor, d.toldAgainst, d.standstill]).toEqual(['Told for you: your second terrace.', 'Told against you: your brickfield.', 'Your host and theirs fought to a standstill.']);
    expect([d.for.some((x) => x.own), d.against.some((x) => x.own)]).toEqual([false, false]);
  });

  /** The first matter of the Land of Two Rivers in these aspects at this place. */
  function h2(a: AspectId, b: AspectId, place: string): string {
    return H.matterList.find((m) => m.aspects.includes(a) && m.aspects.includes(b) && m.place === place)!.id;
  }
});

// ------------------------------------------------------------------ by weight

describe('a day won by weight', () => {
  /** A city of the second epoch with every plot cleared, its hand away, that knows the faith tree and what it needs, and nothing more. */
  function blank(h: Heritage): City {
    return edit(found(h, 1), (s) => {
      s.fortune = { ...s.fortune, hand: null, effects: [], looming: [] };
      s.epoch = 2;
      for (const id of Object.keys(s.plots)) s.plots[id] = { building: null, level: 0 };
      const learn = (id: TechId): void => {
        if (s.techs[id]) return;
        for (const need of h.techs[id].needs) learn(need);
        s.techs[id] = h.techs[id].ranks;
      };
      for (const t of h.techList) if (t.tree === 'faith') learn(t.id);
    });
  }
  /** Every hand at work. */
  const staffed = (city: City): City => edit(city, (s) => (s.population = Object.values(city.economy.staff).reduce((n, st) => n + st.needed, 0)));
  /** Shrines at a level on the first town lots, houses on the rest. */
  function shrines(h: Heritage, n: number, level = 2): City {
    const city = blank(h);
    const lots = city.map.plots.filter((p) => p.kind === 'lot').map((p) => p.id);
    return staffed(edit(city, (s) => lots.forEach((id, i) => (s.plots[id] = i < n ? { building: 'shrine', level } : { building: 'house', level: 2 }))));
  }
  /** So many of one lineage at a level, on the first sites in the map's order where it may stand. */
  function holding(h: Heritage, id: QuarterId, n: number, level: number): City {
    const city = blank(h);
    const sites = city.map.plots.filter((p) => h.standsOn(id, p.kind)).slice(0, n);
    expect(sites, id).toHaveLength(n);
    return staffed(edit(city, (s) => sites.forEach((p) => (s.plots[p.id] = { building: id, level }))));
  }
  /** The same city on another day: meeting this neighbour over this matter, with another seed's draws. */
  const on = (city: City, foe: string, matter: string, seed: number): City =>
    edit(new City(city.heritage, structuredClone(city.state)), (s) => {
      s.round.meets = { foe, matter };
      s.seed = seed;
    });
  /** The trial won and every ordinary test lost: the one even day the edge can turn. */
  const carried = (r: ContestRecord): boolean => r.beats.every((b) => (b.decisive ? b.result === 'won' : b.result === 'lost'));
  const TOLL = 'the-landing-toll';

  it("asks a figure three times the neighbour's and ten clear of it", () => {
    expect([WEIGHT_TIMES, WEIGHT_CLEAR, WEIGHT_SPOILS, WEIGHT_RANK]).toEqual([3, 10, 0.5, 2]);
    expect(overwhelming(12.5, 2.5)).toBe(true);
    expect(overwhelming(12.4, 2.5)).toBe(false);
    expect(overwhelming(22.5, 7.5)).toBe(true);
    expect(overwhelming(22.4, 7.5)).toBe(false);
  });

  it('is open only to a city that holds the second rank of the quarter behind what the way throws', () => {
    // Seven shrines for awe, eight storehouses for terms, six markets for trade, seven farms for bounty, fourteen houses for great works.
    const behind: Partial<Record<QuarterId, [WayId, number]>> = { shrine: ['awe', 7], storehouse: ['terms', 8], market: ['trade', 6], farm: ['bounty', 7], house: ['works', 14] };
    for (const h of HERITAGE_LIST) {
      const awe = h.ways.awe!;
      expect(weighty(shrines(h, 7), awe), h.id).toBe(true);
      expect(weighty(shrines(h, 6), awe), h.id).toBe(false);
      expect(weighty(shrines(h, 7, 1), awe), h.id).toBe(false);
      for (const q of QUARTER_IDS) {
        const [way, at] = behind[q] ?? [null, QUARTERS[q][QUARTERS[q].length - 1]!.at];
        if (way) expect(QUARTERS[q][1]!.at, q).toBe(at);
        const city = holding(h, q, at, 2);
        expect(city.quarters().find((x) => x.id === q)!.rank, q).toBe(way ? 2 : 1);
        // By arms and by learning there is none, whatever stands; the woodcutter's and the brickyard's quarters stand behind no way.
        for (const w of h.wayList) expect(weighty(city, w), `${h.id}: ${at} ${q} by ${w.id}`).toBe(w.id === way);
        if (!way) continue;
        expect(weighty(holding(h, q, at - 1, 2), h.ways[way]!), `${at - 1} ${q}`).toBe(false);
        expect(weighty(holding(h, q, at, 1), h.ways[way]!), `${at} ${q} at level 1`).toBe(false);
      }
    }
  });

  it('wins an even day whose trial was won, for a city that is one thing and overwhelming in it, at half the spoils and favour and with no settlers', () => {
    const base = shrines(H, 7), brings = H.ways.awe!.brings;
    let turned = 0;
    for (let seed = 1; seed <= 80; seed++) {
      const city = edit(on(base, 'sealords', TOLL, seed), (s) => (s.resources = { food: 0, timber: 0, brick: 0, favour: 0 }));
      const f = city.forecast('awe'), people = city.state.population;
      const r = contend(city, 'awe');
      const dec = r.beats.find((b) => b.decisive)!;
      expect(overwhelming(dec.mine, dec.theirs)).toBe(true);
      expect(r.byWeight, `seed ${seed}`).toBe(carried(r));
      if (!r.byWeight) continue;
      turned++;
      expect(r.points[0]).toBe(r.points[1]);
      expect([r.result, r.how, r.sweep, r.rout, r.losses]).toEqual(['won', 'awe', false, false, {}]);
      expect(city.drain().find((e) => e.type === 'contest')).toMatchObject({ result: 'won' });
      expect(city.state.region.tally.sealords).toEqual({ met: 1, won: 1, lost: 0 });
      expect(city.state.army.beaten.sealords).toBe(1);
      expect(r.first).toBe(true);
      expect(r.renown).toBe(H.foes.sealords!.renown);
      // Half of what the forecast says a plain win brings: each good of the stake floored, and awe's own favour at half.
      const w = figuresOf(H, city.state.region, 'sealords', city.state.round.no).weight;
      const own = Math.round((brings.favour ?? 0) * w * WEIGHT_SPOILS);
      expect(own).toBeLessThan(f.won.favour);
      const want: Bundle = {};
      for (const res of RESOURCES) {
        const stake = (f.won.spoils[res] ?? 0) - (res === 'favour' ? f.won.favour : 0);
        const n = Math.floor(stake * WEIGHT_SPOILS) + (res === 'favour' ? own : 0);
        if (n > 0) want[res] = n;
      }
      expect(r.spoils).toEqual(want);
      expect(r.spilt).toEqual({});
      expect(r.favour).toBe(own);
      expect(sum(r.spoils)).toBeLessThan(sum(f.won.spoils));
      // A plain win would have brought settlers; this one brings none.
      expect(f.won.settlers).toBeGreaterThan(0);
      expect(r.settlers).toBe(0);
      expect(city.state.population).toBe(people);
    }
    expect(turned).toBeGreaterThan(20);
  });

  it('leaves the same day even without the second rank or an overwhelming figure, and never wins a day whose trial was lost', () => {
    const seven = shrines(H, 7), short = [shrines(H, 6), shrines(H, 7, 1)];
    let turned = 0, lostTrial = 0, kesh = 0;
    for (let seed = 1; seed <= 200; seed++) {
      const r = contend(on(seven, 'sealords', TOLL, seed), 'awe');
      if (r.beats.find((b) => b.decisive)!.result !== 'won') {
        lostTrial++;
        expect([r.result === 'won', r.byWeight, r.how]).toEqual([false, false, null]);
      }
      if (!r.byWeight) continue;
      turned++;
      for (const other of short) {
        const o = contend(on(other, 'sealords', TOLL, seed), 'awe');
        expect(o.beats.map((b) => b.result), `seed ${seed}`).toEqual(r.beats.map((b) => b.result));
        expect([o.result, o.byWeight, o.how, o.spoils, o.losses, o.settlers]).toEqual(['even', false, null, {}, {}, 0]);
      }
      // Keshur at the landing toll: 21.5 is not three times 7.5, and the same day stands even.
      const k = contend(on(seven, 'kesh', TOLL, seed), 'awe'), dec = k.beats.find((b) => b.decisive)!;
      expect(overwhelming(dec.mine, dec.theirs)).toBe(false);
      if (!carried(k)) continue;
      kesh++;
      expect([k.result, k.byWeight, k.how]).toEqual(['even', false, null]);
    }
    expect([turned, lostTrial, kesh].every((n) => n > 10), `${turned} ${lostTrial} ${kesh}`).toBe(true);

    // The other even day: every ordinary test won and the trial lost. The shrines learn every tree, so their ordinary tests are won as often as can be.
    const learned = staffed(edit(new City(H, structuredClone(seven.state)), (s) => {
      for (const t of H.techList) s.techs[t.id] = t.ranks;
    }));
    expect(weighty(learned, H.ways.awe!)).toBe(true);
    let other = 0;
    for (let seed = 1; seed <= 200; seed++) {
      const r = contend(on(learned, 'sealords', TOLL, seed), 'awe'), dec = r.beats.find((b) => b.decisive)!;
      expect(overwhelming(dec.mine, dec.theirs)).toBe(true);
      if (!r.beats.every((b) => (b.decisive ? b.result === 'lost' : b.result === 'won'))) continue;
      other++;
      expect(r.points[0], `seed ${seed}`).toBe(r.points[1]);
      expect([r.result, r.byWeight, r.how, r.sweep, r.rout, r.spoils, r.settlers, r.standing]).toEqual(['even', false, null, false, false, {}, 0, null]);
    }
    expect(other).toBeGreaterThan(10);
  });

  it('brings a rival not yet held no nearer than one short of the orbit, and moves one already held as half a win does', () => {
    const base = shrines(H, 7), rival = H.rivals.sealords!, brings = H.ways.awe!.brings;
    const half = swayOf(rival, { ...brings, standing: brings.standing * WEIGHT_SPOILS });
    let seed = 1;
    while (!contend(on(base, 'sealords', TOLL, seed), 'awe').byWeight) seed++;
    // A plain win from ten short would carry it in, and so would half of one.
    expect(ORBIT - 10 + swayOf(rival, brings)).toBeGreaterThanOrEqual(ORBIT);
    expect(ORBIT - 10 + half).toBeGreaterThan(ORBIT - 1);
    expect(ORBIT_KEEP + half).toBeLessThan(ORBIT);
    // Held at ten short, half a win carries it to the top, past where the cap for a rival not held would stop it.
    for (const [before, hold] of [[ORBIT - 10, null], [ORBIT - 1, null], [0, null], [ORBIT_KEEP, 'awe'], [ORBIT - 10, 'awe']] as const) {
      const city = edit(on(base, 'sealords', TOLL, seed), (s) => (s.region.rivals.sealords = { ...s.region.rivals.sealords!, standing: before, hold }));
      const r = contend(city, 'awe');
      expect(r.byWeight).toBe(true);
      const st = city.state.region.rivals.sealords!;
      expect(st.hold, `${before}`).toBe(hold);
      expect(r.standing).toMatchObject({ before, entered: false, left: false });
      if (hold === null) {
        expect(st.standing).toBeLessThanOrEqual(ORBIT - 1);
        expect(st.standing).toBeCloseTo(Math.min(ORBIT - 1, before + half), 9);
      } else {
        expect(st.standing).toBeCloseTo(Math.min(ORBIT, before + half), 9);
        if (before === ORBIT - 10) expect(st.standing).toBe(ORBIT);
      }
      expect(r.standing!.after).toBe(st.standing);
      expect(city.drain().some((e) => e.type === 'orbit')).toBe(false);
    }
  });

  it('is forecast as the share of the leaves that City.contend turns, against every neighbour, and play agrees', () => {
    for (const h of HERITAGE_LIST) {
      const base = shrines(h, 7), six = shrines(h, 6);
      let some = 0;
      for (const foe of h.foeList) {
        for (const m of h.matterList.filter((x) => fits(x, kindOf(h, foe.id), base.state.epoch))) {
          const f = on(base, foe.id, m.id, 1).forecast('awe');
          const dec = f.beats.find((b) => b.decisive)!, heavy = overwhelming(dec.mine, dec.theirs);
          let win = 0, even = 0, lose = 0, turned = 0;
          for (let mask = 0; mask < 1 << f.beats.length; mask++) {
            let p = 1, mine = 0, theirs = 0, trial = false;
            f.beats.forEach((b, i) => {
              const won = (mask & (1 << i)) !== 0;
              p *= won ? b.chance : 1 - b.chance;
              if (won) mine += b.weight;
              else theirs += b.weight;
              if (b.decisive) trial = won;
            });
            if (mine > theirs) win += p;
            else if (mine < theirs) lose += p;
            else if (trial && heavy) turned += p;
            else even += p;
          }
          const what = `${h.id}: ${foe.id} over ${m.id}`;
          expect(f.byWeight, what).toBeCloseTo(turned, 12);
          expect(f.win, what).toBeCloseTo(win + turned, 12);
          expect(f.even, what).toBeCloseTo(even, 12);
          expect(f.lose, what).toBeCloseTo(lose, 12);
          if (turned > 0) some++;
          // Without the second rank no leaf is turned.
          expect(on(six, foe.id, m.id, 1).forecast('awe').byWeight, what).toBe(0);
        }
      }
      expect(some, h.id).toBeGreaterThan(10);
    }
    // Over four hundred days, play wins by weight as often as the forecast says.
    const seven = shrines(H, 7), f = on(seven, 'sealords', TOLL, 1).forecast('awe');
    let byWeight = 0;
    for (let seed = 1; seed <= 400; seed++) if (contend(on(seven, 'sealords', TOLL, seed), 'awe').byWeight) byWeight++;
    expect(f.byWeight).toBeGreaterThan(0.5);
    expect(Math.abs(byWeight / 400 - f.byWeight)).toBeLessThanOrEqual(0.05);
  });

  it('is kept in a save, and a record without it reads false', () => {
    const base = shrines(H, 7);
    let seed = 1, city = on(base, 'sealords', TOLL, seed);
    while (!contend(city, 'awe').byWeight) city = on(base, 'sealords', TOLL, ++seed);
    const file = JSON.parse(serialize(city.state, '')) as { version: number; city: { round: { contest: Record<string, unknown> } } };
    expect(file.version).toBe(SAVE_VERSION);
    expect(SAVE_VERSION).toBe(9);
    const read = (text: string): ContestRecord => {
      const back = parseSave(text);
      if (!back.ok) throw new Error(back.reason);
      return back.state.round.contest!;
    };
    expect(read(JSON.stringify(file))).toEqual(city.state.round.contest);
    expect(read(JSON.stringify(file)).byWeight).toBe(true);
    delete file.city.round.contest.byWeight;
    expect(read(JSON.stringify(file))).toEqual({ ...city.state.round.contest, byWeight: false });
    // Whatever its version.
    expect(read(JSON.stringify({ ...file, version: 8 })).byWeight).toBe(false);
    file.city.round.contest.byWeight = 'yes';
    expect(read(JSON.stringify(file)).byWeight).toBe(false);
  });
});
