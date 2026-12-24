import { beforeAll, describe, expect, it } from 'vitest';
import type { City } from '../src/core/city';
import { ROUND_MINUTES } from '../src/core/round';
import type { BuildingId } from '../src/data/buildings';
import type { Heritage } from '../src/data/heritage';
import { HERITAGE_LIST } from '../src/data/heritages';
import { QUARTER_IDS, QUARTERS, type QuarterId } from '../src/data/quarters';
import { oddPlayer, scriptedPlayer, type OddCity, type OddStep, type PaceRun } from './helpers';

/**
 * The exit test of the open city, in the owner's terms (R2, section 10.2): "People would be able to build crazy
 * cities with weird strategies if they wanted." Three odd cities, a control and the balanced city, played on both
 * maps, seeds 1 to 10, with every hand answered (`playBest`: the best answer the city can pay for).
 *
 * What it asserts: no odd city's run is refused anything (that the three cities can be built), every run played its
 * rounds, and bar 3 on ruling 18's comparison: no odd city wins more than twice as often as the balanced city that
 * chooses its way each day ('best'). What it only logs, for the lead to read (the run needs `--reporter=verbose` to show it): the entry to
 * the second epoch, who starved, how often each city won its contests, the quarters, the first levels, the food, the
 * rate of the markets, the balanced pace beside what it was, the balanced city by arms, the days won by weight (wave 6:
 * the edge of section 3.6 is in) and the old comparison of bar 3 (against the balanced city by terms) beside the new.
 * No pace and no other share is asserted: nobody tunes a constant to pass.
 */
const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
/** The rounds an entry is looked for in, and the rounds a city is played for its contests. */
const ENTRY_BY = 24, ROUNDS = 30;

const step = (building: BuildingId, count: number, level: number, ...on: OddStep['on'][number][]): OddStep => ({ building, count, level, on });

// "wood" is 'grove', "pit" is 'clay', "bank" is 'river'; the monument is the ziggurat's lineage on 'monument'.
const SHRINES: OddCity = {
  id: 'shrines', name: 'The city of shrines', way: ['awe'], barter: false,
  steps: [
    step('woodcutter', 1, 1, 'grove'), step('farm', 1, 1, 'field'), step('house', 2, 1, 'lot'),
    step('shrine', 2, 1, 'grove', 'lot'), step('brickyard', 1, 1, 'clay'), step('woodcutter', 1, 2, 'grove'),
    step('farm', 2, 2, 'field'), step('house', 5, 2, 'lot'), step('shrine', 4, 2, 'grove', 'lot', 'field'),
    step('storehouse', 1, 1, 'lot'), step('ziggurat', 1, 1, 'monument'),
  ],
  after: [step('shrine', 7, 2, 'grove', 'lot', 'field', 'clay', 'river'), step('shrine', 10, 4, 'grove', 'lot', 'field', 'clay', 'river')],
};
const MARKETS: OddCity = {
  id: 'markets', name: 'The city of markets', way: ['trade', 'terms'], barter: true,
  steps: [
    step('woodcutter', 1, 1, 'grove'), step('farm', 1, 1, 'field'), step('house', 2, 1, 'lot'),
    step('market', 1, 1, 'river', 'lot'), step('woodcutter', 2, 2, 'grove'), step('farm', 2, 2, 'field'),
    step('house', 5, 2, 'lot'), step('market', 3, 1, 'river', 'lot'), step('shrine', 1, 1, 'lot'),
    step('storehouse', 1, 1, 'lot'), step('ziggurat', 1, 1, 'monument'),
  ],
  after: [
    step('market', 6, 2, 'river', 'clay', 'lot', 'field'), step('market', 6, 4, 'river', 'clay', 'lot', 'field'),
    step('woodcutter', 3, 4, 'grove'),
  ],
};
const INSIDE_OUT: OddCity = {
  id: 'inside-out', name: 'The city inside out', way: ['terms'], barter: false,
  steps: [
    step('woodcutter', 2, 1, 'field'), step('farm', 2, 1, 'lot'), step('house', 2, 1, 'grove', 'clay'),
    step('brickyard', 1, 1, 'field'), step('shrine', 1, 1, 'river'), step('farm', 3, 2, 'lot'),
    step('house', 4, 2, 'grove', 'clay'), step('brickyard', 1, 2, 'field'), step('farm', 5, 2, 'lot'),
    step('house', 5, 2, 'grove', 'clay', 'lot'), step('storehouse', 1, 1, 'river', 'lot'), step('ziggurat', 1, 1, 'monument'),
  ],
  after: [step('farm', 7, 4, 'lot'), step('house', 9, 4, 'grove', 'clay', 'river', 'lot')],
};
/** The control for bar 3: "The city of shrines before this stage": the same plan with every building on its home ground, which is all that could be built before. */
const LOTS: OddCity = {
  id: 'lots', name: 'The city of shrines before this stage', way: ['awe'], barter: false,
  steps: [
    step('woodcutter', 1, 1, 'grove'), step('farm', 1, 1, 'field'), step('house', 2, 1, 'lot'),
    step('shrine', 2, 1, 'lot'), step('brickyard', 1, 1, 'clay'), step('woodcutter', 1, 2, 'grove'),
    step('farm', 2, 2, 'field'), step('house', 5, 2, 'lot'), step('shrine', 3, 2, 'lot'),
    step('storehouse', 1, 1, 'lot'), step('ziggurat', 1, 1, 'monument'),
  ],
  after: [step('shrine', 5, 4, 'lot')],
};
const ODD = [SHRINES, MARKETS, INSIDE_OUT];

interface Options { most: number; stopAtEpoch: boolean; watch?: (city: City, round: number) => void }
interface Player { id: string; odd: boolean; play(h: Heritage, seed: number, o: Options): PaceRun }
const odd = (plan: OddCity): Player => ({ id: plan.id, odd: true, play: (h, seed, o) => oddPlayer(h, seed, plan, o) });
const balanced = (way: 'terms' | 'best' | 'arms'): Player => ({ id: `balanced by ${way}`, odd: false, play: (h, seed, o) => scriptedPlayer(h, seed, { way, ...o }) });
const PLAYERS: Player[] = [balanced('terms'), balanced('best'), balanced('arms'), ...ODD.map(odd), odd(LOTS)];
const TERMS = 'balanced by terms', BEST = 'balanced by best';

/** What a run's watcher sees, once a day, just before the contest. */
interface Trace {
  /** Per quarter, the first round each rank was held (0: never). */
  first: Record<QuarterId, number[]>;
  /** The quarter's rank and the buildings counting to it at the last day. */
  held: Record<QuarterId, { rank: number; count: number }>;
  /** The first round the markets traded at 0.95 or better, and the markets' levels then. */
  rate: { round: number; levels: number[] } | null;
  /** The net food a round, the favour in store and the favour a round on the last day. */
  food: number;
  favour: number;
  favourRate: number;
  /** Days on which a building stood short of hands, and the building-days. */
  short: { days: number; buildings: number };
}
interface Got { run: PaceRun; trace: Trace }

function watcher(): { trace: Trace; watch: NonNullable<Options['watch']> } {
  const trace: Trace = {
    first: Object.fromEntries(QUARTER_IDS.map((q) => [q, QUARTERS[q].map(() => 0)])) as Record<QuarterId, number[]>,
    held: Object.fromEntries(QUARTER_IDS.map((q) => [q, { rank: 0, count: 0 }])) as Record<QuarterId, { rank: number; count: number }>,
    rate: null, food: 0, favour: 0, favourRate: 0, short: { days: 0, buildings: 0 },
  };
  const watch = (city: City, round: number): void => {
    for (const q of city.quarters()) {
      trace.held[q.id] = { rank: q.rank, count: q.count };
      for (let r = 1; r <= q.rank; r++) if (!trace.first[q.id][r - 1]) trace.first[q.id][r - 1] = round;
    }
    if (!trace.rate && city.count('market') > 0 && city.economy.barter >= 0.95 - 1e-9) {
      const levels = Object.values(city.state.plots).filter((p) => p.building === 'market').map((p) => p.level).sort((a, b) => b - a);
      trace.rate = { round, levels };
    }
    trace.food = city.economy.net.food * ROUND_MINUTES;
    trace.favour = city.state.resources.favour;
    trace.favourRate = city.economy.net.favour * ROUND_MINUTES;
    const short = Object.values(city.economy.staff).filter((x) => x.assigned < x.needed - 1e-9).length;
    if (short > 0) trace.short.days++;
    trace.short.buildings += short;
  };
  return { trace, watch };
}

const sum = (xs: number[]): number => xs.reduce((a, b) => a + b, 0);
const median = (xs: number[]): number => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)] as number;
const won = (r: PaceRun): number => r.records.filter((x) => x.result === 'won').length;
const pct = (n: number, d: number): string => `${n}/${d} = ${((100 * n) / d).toFixed(1)}%`;
const never = (n: number): string => (n >= 99 ? 'never' : String(n));
const levelOnes = (city: City): Record<string, number> => {
  const out: Record<string, number> = {};
  for (const p of Object.values(city.state.plots)) if (p.building && p.level === 1) out[p.building] = (out[p.building] ?? 0) + 1;
  return out;
};

/**
 * The figures of step 2a (tests part one), taken on the tree as R1b left it with the same two players, 30 rounds,
 * seeds 1 to 10, hands played: shown in the log beside the new ones.
 */
const BEFORE = {
  'two-rivers': { terms: { entry: '10 9 10 10 10 9 9 9 9 8', won: '80/300 = 26.7%' }, arms: { entry: 'middle 15, worst never (1 never)', won: '87/300 = 29.0%', short: '203/300 days, 1086 building-days' } },
  aegean: { terms: { entry: '10 10 10 10 10 11 11 11 9 10', won: '71/300 = 23.7%' }, arms: { entry: 'middle 23, worst never (1 never)', won: '93/300 = 31.0%', short: '249/300 days, 1257 building-days' } },
} as const;

/**
 * The same runs of wave 4, before the edge was built (tests part two, 2026-12-24): the round of entry by seed (the
 * 30-round run for the arms city) and the days won of 300. Shown in the log beside the new ones.
 */
const WAVE4: Record<string, Record<string, { entry: string; won: number }>> = {
  'two-rivers': {
    'balanced by terms': { entry: '10 9 10 10 10 9 9 9 9 8', won: 80 },
    'balanced by best': { entry: '9 8 11 8 10 9 9 9 9 8', won: 129 },
    'balanced by arms': { entry: '12 10 18 12 15 16 11 never 20 12', won: 84 },
    shrines: { entry: '11 11 13 13 13 12 12 13 12 12', won: 161 },
    markets: { entry: '11 10 11 11 12 11 11 12 11 12', won: 175 },
    'inside-out': { entry: '12 13 12 12 15 12 12 12 12 12', won: 44 },
    lots: { entry: '10 10 12 11 12 11 11 12 12 11', won: 161 },
  },
  aegean: {
    'balanced by terms': { entry: '10 10 10 10 10 11 11 11 9 10', won: 71 },
    'balanced by best': { entry: '10 10 10 10 10 11 11 11 9 10', won: 126 },
    'balanced by arms': { entry: '19 26 25 never 18 19 11 23 26 15', won: 91 },
    shrines: { entry: '16 13 14 12 14 12 14 14 12 13', won: 153 },
    markets: { entry: '11 11 11 12 11 11 13 11 11 12', won: 163 },
    'inside-out': { entry: '14 12 13 13 12 13 12 16 12 12', won: 44 },
    lots: { entry: '13 15 12 12 12 11 13 13 11 12', won: 153 },
  },
};
/** Days of a run won by weight (an even day with the trial won, turned into a win at half: section 3.6). */
const heavy = (r: PaceRun): number => r.records.filter((x) => x.byWeight).length;

describe.each(HERITAGE_LIST.map((h) => ({ name: h.name, h })))('the odd cities of the $name', ({ h }) => {
  /** Seeds 1 to 10 by each player, played to the entry (most 24, stopping there) and for thirty rounds (playing on). */
  const entry = new Map<string, PaceRun[]>();
  const long = new Map<string, Got[]>();

  beforeAll(() => {
    for (const player of PLAYERS) {
      if (player.id !== 'balanced by arms') entry.set(player.id, SEEDS.map((seed) => player.play(h, seed, { most: ENTRY_BY, stopAtEpoch: true })));
      long.set(player.id, SEEDS.map((seed) => {
        const { trace, watch } = watcher();
        return { run: player.play(h, seed, { most: ROUNDS, stopAtEpoch: false, watch }), trace };
      }));
    }
    report();
  }, 1_800_000);

  const gotOf = (id: string): Got[] => long.get(id) as Got[];
  const entered = (id: string): number[] => (id === 'balanced by arms' ? gotOf(id).map((g) => g.run.entered ?? 99) : (entry.get(id) as PaceRun[]).map((r) => r.entered ?? 99));
  const share = (id: string): { n: number; d: number } => ({ n: sum(gotOf(id).map((g) => won(g.run))), d: sum(gotOf(id).map((g) => g.run.records.length)) });
  const ratio = (id: string, over: string): number => share(id).n / share(id).d / (share(over).n / share(over).d);

  function report(): void {
    const say = (s: string): void => console.log(`ODD ${h.id}: ${s}`);
    const before = BEFORE[h.id as keyof typeof BEFORE];
    say(`=============== ${h.name}, seeds 1 to 10, hands played ===============`);

    // Refusals, starving, entry.
    for (const player of PLAYERS) {
      if (player.id === 'balanced by arms') continue;
      const e = entered(player.id), runs = entry.get(player.id) as PaceRun[];
      const starved = runs.filter((r) => r.starved).length + gotOf(player.id).filter((g) => g.run.starved).length;
      say(`ENTRY ${player.id.padEnd(40)} ${e.map(never).join(' ').padEnd(30)} middle ${never(median(e))}, worst ${never(Math.max(...e))}; not in by ${ENTRY_BY}: ${e.filter((x) => x >= 99).length}; starved (entry run, 30-round run): ${starved}; refusals ${sum(runs.map((r) => r.refusals.length))} + ${sum(gotOf(player.id).map((g) => g.run.refusals.length))}`);
    }
    const arms = entered('balanced by arms');
    say(`ENTRY balanced by arms (30-round run)                  ${arms.map(never).join(' ')} middle ${never(median(arms))}, worst ${never(Math.max(...arms))}; not in by 30: ${arms.filter((x) => x >= 99).length}`);
    say(`PACE the balanced city by terms, now:     ${entered(TERMS).map(never).join(' ')} (middle ${never(median(entered(TERMS)))}, worst ${never(Math.max(...entered(TERMS)))})`);
    say(`PACE the balanced city by terms, step 2a: ${before.terms.entry}`);
    for (const player of PLAYERS) {
      const now = (player.id === 'balanced by arms' ? gotOf(player.id).map((g) => g.run.entered ?? 99) : entered(player.id)).map(never).join(' ');
      const then = (WAVE4[h.id] as Record<string, { entry: string }>)[player.id]!.entry;
      say(`  ENTRY ${player.id.padEnd(20)} wave 4: ${then.padEnd(36)} now: ${now.padEnd(36)} ${now === then ? 'unchanged' : 'CHANGED'}`);
    }

    // Contests.
    say('CONTESTS thirty rounds, days won over days met:');
    for (const player of PLAYERS) {
      const s = share(player.id);
      const old = player.odd ? `  ${ratio(player.id, TERMS).toFixed(2)} times the balanced city by terms, ${ratio(player.id, BEST).toFixed(2)} times the balanced city by best` : '';
      say(`  ${player.id.padEnd(40)} ${pct(s.n, s.d).padEnd(18)} by seed ${gotOf(player.id).map((g) => won(g.run)).join(' ')}${old}`);
    }
    say(`  step 2a, balanced by terms: ${before.terms.won}; by arms: ${before.arms.won}`);

    // The edge: days won by weight.
    say('BY WEIGHT days won by weight, with the edge in (section 3.6); wave 4 = the same runs before it was built; other wins = won now less by weight, less won in wave 4 (the knock-on):');
    for (const player of PLAYERS) {
      const s = share(player.id), n = sum(gotOf(player.id).map((g) => heavy(g.run))), then = (WAVE4[h.id] as Record<string, { won: number }>)[player.id]!.won;
      const ways = new Map<string, [number, number]>();
      for (const g of gotOf(player.id)) for (const r of g.run.records) {
        const w = ways.get(r.choice) ?? [0, 0];
        ways.set(r.choice, [w[0] + (r.byWeight ? 1 : 0), w[1] + (r.result === 'won' ? 1 : 0)]);
      }
      say(`  ${player.id.padEnd(20)} won ${String(s.n).padStart(3)} of ${s.d} (wave 4: ${then}), by weight ${String(n).padStart(3)}, other wins ${s.n - n - then >= 0 ? '+' : ''}${s.n - n - then}; by weight by seed ${gotOf(player.id).map((g) => heavy(g.run)).join(' ')}; by way (by weight / won): ${[...ways].filter(([, w]) => w[1] > 0).map(([id, w]) => `${id} ${w[0]}/${w[1]}`).join(', ')}`);
    }
    const sent = new Map<string, number>();
    for (const g of gotOf(BEST)) for (const x of g.run.sends) sent.set(x.sent, (sent.get(x.sent) ?? 0) + 1);
    say(`  the balanced city by best sent: ${[...sent].map(([w, n]) => `${w} ${n}`).join(', ')} of ${sum([...sent.values()])} days`);
    say('BAR 3 (no odd city above twice the balanced share), with the edge: odd city / balanced by best (ruling 18, asserted) | / balanced by terms (the old comparison, reported)');
    for (const player of [...ODD.map(odd), odd(LOTS)]) {
      const a = ratio(player.id, TERMS), b = ratio(player.id, BEST);
      say(`  ${player.id.padEnd(12)} ${b.toFixed(2)} ${b > 2 ? 'OVER' : 'ok  '} | ${a.toFixed(2)} ${a > 2 ? 'OVER' : 'ok'}`);
    }

    // Quarters.
    say('QUARTERS held at round 30: for each quarter, per rank, the seeds of ten that held it and the middle round it was first held:');
    for (const player of PLAYERS) {
      const parts = QUARTER_IDS.map((q) => {
        const ranks = QUARTERS[q].map((rank, r) => {
          const at = gotOf(player.id).map((g) => g.trace.first[q][r] as number).filter((x) => x > 0);
          return `${at.length ? `${at.length}/10 from ${median(at)}` : '0/10'} (at ${rank.at})`;
        });
        const top = gotOf(player.id).map((g) => g.trace.held[q].count);
        return `${q} ${ranks.join(', ')}, count ${Math.max(...top)} at most`;
      });
      say(`  ${player.id}: ${parts.join(' | ')}`);
    }
    const storehouse = gotOf(TERMS).map((g, i) => `${SEEDS[i]}:${g.trace.first.storehouse.map((x) => x || '-').join('/')}`).join(' ');
    say(`  the balanced city by terms, storehouse ranks 5 / 8 first held, by seed: ${storehouse}`);

    // First levels.
    say('FIRST LEVELS buildings standing at level 1 at round 30, by lineage (middle seed, most seed):');
    for (const player of PLAYERS) {
      const per = gotOf(player.id).map((g) => levelOnes(g.run.city));
      const lineages = [...new Set(per.flatMap((p) => Object.keys(p)))].sort();
      say(`  ${player.id}: ${lineages.map((l) => `${l} ${median(per.map((p) => p[l] ?? 0))}(${Math.max(...per.map((p) => p[l] ?? 0))})`).join(', ') || 'none'}`);
    }

    // Food and favour of the city of shrines; the rate of the city of markets.
    const shrines = gotOf('shrines');
    say(`FOOD the city of shrines at round 30: net food a round by seed ${shrines.map((g) => g.trace.food.toFixed(1)).join(' ')}; favour in store ${shrines.map((g) => Math.round(g.trace.favour)).join(' ')}, a round ${shrines.map((g) => g.trace.favourRate.toFixed(1)).join(' ')}`);
    say(`  the balanced city by terms at round 30: net food ${gotOf(TERMS).map((g) => g.trace.food.toFixed(1)).join(' ')}; favour in store ${gotOf(TERMS).map((g) => Math.round(g.trace.favour)).join(' ')}`);
    const markets = gotOf('markets');
    say(`THE RATE the city of markets first traded at 0.95, by seed: ${markets.map((g) => (g.trace.rate ? `${g.trace.rate.round} (markets ${g.trace.rate.levels.join('/')})` : 'never')).join('  ')}`);

    // The balanced city by arms.
    const armsRuns = gotOf('balanced by arms');
    const w = share('balanced by arms');
    say(`ARMS balanced by arms, thirty rounds: won ${pct(w.n, w.d)}; days a building stood short of hands ${sum(armsRuns.map((g) => g.trace.short.days))}/${w.d} (${sum(armsRuns.map((g) => g.trace.short.buildings))} building-days); fought ${sum(armsRuns.map((g) => g.run.fought))}, fell back ${sum(armsRuns.map((g) => g.run.fellBack))}`);
    say(`  step 2a: won ${before.arms.won}; short ${before.arms.short}; entry ${before.arms.entry}`);
    say(`SHORT OF HANDS days on which a building of its own stood short of hands, over thirty rounds and ten seeds: ${PLAYERS.map((p) => `${p.id} ${sum(gotOf(p.id).map((g) => g.trace.short.days))}/${share(p.id).d} (${sum(gotOf(p.id).map((g) => g.trace.short.buildings))} building-days)`).join('; ')}`);
  }

  describe.each(PLAYERS.filter((p) => p.odd))('$id', ({ id }) => {
    it('is refused nothing, on the way to the second epoch and after it', () => {
      for (const [i, r] of (entry.get(id) as PaceRun[]).entries()) expect(r.refusals, `seed ${SEEDS[i]}, to the entry`).toEqual([]);
      for (const [i, g] of gotOf(id).entries()) expect(g.run.refusals, `seed ${SEEDS[i]}, thirty rounds`).toEqual([]);
    });
  });

  // Ruling 18: bar 3 is held against the balanced player that chooses its way each day, not the one that always meets by terms.
  it('wins no more than twice as often as the balanced city that chooses its way, with the edge in (bar 3)', () => {
    for (const plan of ODD) expect(ratio(plan.id, BEST), `${plan.id}: the share of days won against the balanced city by best`).toBeLessThanOrEqual(2);
  });

  it('plays every round it is asked to', () => {
    for (const player of PLAYERS) {
      for (const [i, r] of (entry.get(player.id) ?? []).entries()) expect(r.entered !== null || r.records.length === ENTRY_BY, `${player.id}, seed ${SEEDS[i]}: in by the entry or played ${ENTRY_BY} rounds`).toBe(true);
      for (const [i, g] of gotOf(player.id).entries()) expect(g.run.records.length, `${player.id}, seed ${SEEDS[i]}: thirty rounds`).toBe(ROUNDS);
    }
  });
});
