import { describe, expect, it } from 'vitest';
import type { Choice } from '../src/core/round';
import type { BuildingDef, BuildingId } from '../src/data/buildings';
import { AEGEAN, HERITAGE_LIST, TWO_RIVERS } from '../src/data/heritages';
import { EPOCHS, LAST_PLAYABLE_EPOCH } from '../src/data/epochs';
import { RESOURCES } from '../src/data/resources';
import { City } from '../src/core/city';
import { aspects } from '../src/core/fortune';
import { answerHand, scriptedPlayer, type PaceRun } from './helpers';

/**
 * Pacing, in rounds. The scripted player is the one `round.test.ts` holds its
 * pace test to, kept in `helpers.ts`: it wants the second epoch's gate first
 * (the discoveries each building level asks, then food, timber, roofs for 44,
 * the shrine, the brickyard and the ziggurat), buys what it wants at each dawn,
 * enters the second epoch the moment it can, and meets its neighbour by the
 * same way every round. Played on, it puts what it has into more of everything.
 *
 * What these tests replaced. The old pacing tests timed a long building script
 * and a study list by the clock, in minutes: 'enters the second epoch in six to
 * twelve minutes', 'twenty minutes does not exhaust what there is to build',
 * 'an hour is enough to build all of it', 'never left with nothing to do for
 * more than six minutes', and an hour's learning of the discoveries. A round
 * has crew-days to build with (`city.test.ts` holds those) and a dawn to learn
 * at (`techs.test.ts`), so none of them has a clock left to be about. What
 * stays of them is below: the epoch comes in eight to twelve rounds, thirty
 * rounds are played by every way without a refusal, and fortune is still shown
 * at every grade at every stage.
 */
const PEOPLES = [TWO_RIVERS, AEGEAN].map((h) => ({ name: h.name, h }));
const WAYS: Choice[] = ['arms', 'awe', 'terms', 'yield'];

const median = (xs: number[]): number => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)] as number;
const share = (shown: number[]): string => {
  const all = shown.reduce((a, b) => a + b, 0);
  return `${shown.join('/')} (${shown.map((n) => `${Math.round((100 * n) / all)}%`).join(' ')})`;
};

describe.each(PEOPLES)('pacing in the $name', ({ h }) => {
  const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  const runs = SEEDS.map((seed) => scriptedPlayer(h, seed, { way: 'terms' }));
  console.log(`PACE ${h.id}: second epoch entered in round ${runs.map((r) => r.entered ?? 'never').join(', ')} (seeds 1 to 10, by terms), median ${median(runs.map((r) => r.entered ?? 99))}; ${runs.filter((r) => r.starved).length} starved; ${runs.map((r) => r.city.discoveries().count).join(', ')} discoveries made by then`);

  it('a focused player reaches the second epoch in eight to twelve rounds', () => {
    for (const [i, r] of runs.entries()) {
      expect(r.refusals, `seed ${SEEDS[i]}`).toEqual([]);
      expect(r.entered, `seed ${SEEDS[i]}`).not.toBeNull();
      expect(r.entered!, `seed ${SEEDS[i]}`).toBeGreaterThanOrEqual(8);
      expect(r.entered!, `seed ${SEEDS[i]}`).toBeLessThanOrEqual(12);
    }
  }, 60_000);

  it('and the city never starves on the way', () => {
    for (const [i, r] of runs.entries()) expect(r.starved, `seed ${SEEDS[i]}`).toBe(false);
  });

  it('the first epoch leaves most of its discoveries unmade: there is a choice of what to learn', () => {
    const tierOne = h.techList.filter((t) => t.tier === 1).length;
    for (const [i, r] of runs.entries()) {
      expect(r.city.discoveries().count, `seed ${SEEDS[i]}`).toBeGreaterThanOrEqual(8);
      expect(r.city.discoveries().count, `seed ${SEEDS[i]}`).toBeLessThan(tierOne * 0.6);
    }
  });
});

describe.each(PEOPLES)('thirty rounds in the $name, by every way', ({ h }) => {
  const SEEDS = [1, 2];
  const played = new Map<Choice, PaceRun[]>(WAYS.map((way) => [way, SEEDS.map((seed) => scriptedPlayer(h, seed, { way, most: 30, stopAtEpoch: false }))]));
  for (const [way, runs] of played) {
    const wins = runs.map((r) => r.records.filter((c) => c.result === 'won').length), losses = runs.map((r) => r.records.filter((c) => c.result === 'lost').length);
    console.log(`THIRTY ${h.id} by ${way}: epoch II in round ${runs.map((r) => r.entered ?? 'never').join(', ')}; won ${wins.join(', ')} and lost ${losses.join(', ')} of ${runs.map((r) => r.records.length).join(', ')}; ${runs.map((r) => r.fought).join(', ')} by arms (${runs.map((r) => r.fellBack).join(', ')} with no soldiers yet, met by terms); ${runs.map((r) => r.city.discoveries().count).join(', ')} discoveries, ${runs.map((r) => Math.floor(r.city.state.population)).join(', ')} people; ${runs.filter((r) => r.starved).length} starved`);
  }

  it.each(WAYS)('plays thirty rounds by %s without a refusal it did not expect', (way) => {
    for (const [i, r] of (played.get(way) as PaceRun[]).entries()) {
      expect(r.refusals, `seed ${SEEDS[i]}`).toEqual([]);
      // Every one of the thirty days ended in a contest, and the thirty-first dawn is where it stopped.
      expect(r.records.length, `seed ${SEEDS[i]}`).toBe(30);
      expect(r.city.state.round.no, `seed ${SEEDS[i]}`).toBe(31);
      expect(r.city.state.fortune.hand?.day ?? 31).toBe(31);
    }
  }, 60_000);

  it('meets its neighbour the way it said: by arms once it has soldiers, and by terms until then', () => {
    for (const [way, runs] of played) {
      for (const r of runs) {
        const chose = (c: Choice) => r.records.filter((rec) => rec.choice === c);
        if (way === 'arms') {
          expect(r.fought + r.fellBack).toBe(30);
          expect(r.fought, 'it does get an army together').toBeGreaterThan(0);
          expect(chose('arms').length).toBe(r.fought);
          expect(chose('terms').length).toBe(r.fellBack);
          expect(r.records.filter((rec) => rec.battle).length).toBe(r.fought);
          // With no soldiers on the first day, that one is met by terms.
          expect(r.records[0]!.choice).toBe('terms');
        } else {
          expect(r.fought, way).toBe(0);
          expect(chose(way).length, way).toBe(30);
          expect(r.records.every((rec) => rec.battle === null), way).toBe(true);
        }
        // Giving way is a result of its own, and nothing else is: no beats, no battle, nobody beaten.
        const yielded = r.records.filter((rec) => rec.result === 'yielded');
        expect(yielded.length, way).toBe(way === 'yield' ? 30 : 0);
        for (const rec of yielded) expect([rec.choice, rec.beats.length, rec.how], way).toEqual(['yield', 0, null]);
      }
    }
  });

  it('by arms, with no soldiers, it is refused, which is why the player meets by terms until it has some', () => {
    const city = new City(h);
    answerHand(city);
    const refused = city.canContend('arms');
    expect(refused.ok ? '' : refused.reason).toMatch(/soldiers/);
    for (const way of ['awe', 'terms', 'yield'] as const) expect(city.canContend(way).ok, way).toBe(true);
  });

  it('learning speeds up as the city grows', () => {
    for (const r of played.get('terms') as PaceRun[]) expect(r.city.economy.knowledge).toBeGreaterThan(2.5 * new City(h).economy.knowledge);
  });

  it('thirty rounds leave a good part of the discoveries unmade', () => {
    for (const r of played.get('terms') as PaceRun[]) expect(r.city.discoveries().count).toBeLessThan(h.techList.length * 0.6);
  });
});

describe.each(PEOPLES)('fortune in play in the $name', ({ h }) => {
  const SEEDS = [1, 2, 3, 4, 5, 6];
  const runs = SEEDS.map((seed) => scriptedPlayer(h, seed, { way: 'terms', most: 30, stopAtEpoch: false, hands: 'play' }));
  // What the player is shown, in each ten rounds, summed over the seeds: poor, fair, good.
  const shown = [0, 1, 2].map((ten) => [0, 1, 2].map((g) => runs.reduce((n, r) => n + (r.seen[ten] as number[])[g]!, 0)));
  console.log(`FORTUNE ${h.id}: judged options shown, poor/fair/good — rounds 1 to 10: ${share(shown[0] as number[])}; 11 to 20: ${share(shown[1] as number[])}; 21 to 30: ${share(shown[2] as number[])}`);
  console.log(`FORTUNE ${h.id}: second epoch in round ${runs.map((r) => r.entered ?? 'never').join(', ')} with the hands played; struck ${runs.map((r) => r.struck.length).join(', ')} times; ${runs.map((r) => new Set(r.city.state.fortune.chronicle.map((e) => e.card)).size).join(', ')} different cards in the chronicle; ${runs.map((r) => r.city.state.fortune.legends.length).join(', ')} legends offered`);

  it('leaves every city standing', () => {
    for (const [i, r] of runs.entries()) {
      expect(r.refusals, `seed ${SEEDS[i]}`).toEqual([]);
      expect(r.starved, `seed ${SEEDS[i]}`).toBe(false);
    }
  });

  // The old test said the cities were 'no slower than one that is dealt nothing', and held them to the same
  // six to twelve minutes: here it is the eight to twelve rounds of the pace test above. Brief 8.6 (a).
  it('and enters the second epoch in eight to twelve rounds, as a city that is dealt nothing does', () => {
    for (const [i, r] of runs.entries()) {
      expect(r.entered, `seed ${SEEDS[i]}`).not.toBeNull();
      expect(r.entered!, `seed ${SEEDS[i]}`).toBeGreaterThanOrEqual(8);
      expect(r.entered!, `seed ${SEEDS[i]}`).toBeLessThanOrEqual(12);
    }
  });

  it('tells a different story for every seed', () => {
    const told = runs.map((r) => r.city.state.fortune.chronicle.map((e) => e.card).join(' '));
    expect(new Set(told).size).toBe(SEEDS.length);
    for (const r of runs) expect(new Set(r.city.state.fortune.chronicle.map((e) => e.card)).size).toBeGreaterThan(14);
    // And no two cities see the same cards in the same order, even on their first few mornings.
    expect(new Set(runs.map((r) => r.city.state.fortune.chronicle.slice(0, 3).map((e) => e.card).join(' '))).size).toBeGreaterThan(SEEDS.length / 2);
  });

  // The old test: every grade was shown on 15% to 55% of the judged options at every stage of the hour (thirds of it).
  // Now: in each ten rounds of thirty (brief 8.6 (c)). The marks move with the size of the city (MARK_RISE and
  // markRef, tuned on these rounds), lower for a young city and higher for a grown one, which is what keeps the mix.
  const tens: [string, number][] = [['1 to 10', 0], ['11 to 20', 1], ['21 to 30', 2]];
  for (const [label, ten] of tens) {
    it(`shows the player a mix of poor, fair and good outcomes in rounds ${label}`, () => {
      const counts = shown[ten] as number[], all = counts.reduce((a, b) => a + b, 0);
      counts.forEach((n, g) => expect(n / all, `grade ${g} in rounds ${label}: ${share(counts)}`).toBeGreaterThan(0.15));
      counts.forEach((n, g) => expect(n / all, `grade ${g} in rounds ${label}: ${share(counts)}`).toBeLessThan(0.55));
    });
  }

  it('lets trouble that is passed over fall on the city, and lets a ready city shrug it off', () => {
    const struck = runs.flatMap((r) => r.struck).map((s) => Number(s.split(':')[1]));
    expect(struck.length).toBeGreaterThan(SEEDS.length);
    expect(struck.filter((g) => g === 2).length).toBeGreaterThan(0);
    expect(struck.filter((g) => g < 2).length).toBeGreaterThan(0);
  });

  it('offers every city a legend within thirty rounds', () => {
    for (const r of runs) expect(r.city.state.fortune.legends.length).toBeGreaterThan(0);
  });

  // "A city that never answers is dealt the same troubles and still gets through" is gone with the hand that could be
  // passed: a hand is a choice of one card and is let go only when no answer can be paid for (ruling 15), so no city
  // can be built that never answers. What it held is held by the tests above, which every run keeps: no refusals
  // (the player never lets a hand go while an answer is payable), no starving, the entry, and trouble that is passed
  // over falling on the city.
});

/**
 * Stage R1b, brief 11.5: two measurements. They are logged and not asserted: nothing here holds a figure to a
 * bound, and a figure that moves is for the lead to read. Thirty rounds, seeds 1 to 6, each people.
 *
 * The balanced player is the scripted player of this file with three things added: it spreads its discoveries
 * across the trees (after the gate's, the cheapest of the tree it knows least in, and what opens each way), it
 * raises the door of each way (a storehouse, a market, the ziggurat's second terrace), and it keeps two companies of
 * spearmen from the second epoch on, so that arms is open to it. From round 6 it sends the way with the highest
 * forecast win among those the city can send that day (the first in the registry's order when two are level);
 * before that it meets by terms. It passes every hand. The city of shrines is the same player, except that
 * once it has the roofs the gate asks for (44) every town lot it builds on takes a shrine, as far as the balanced
 * player would have raised what it built there, and no lot goes to a door.
 */
const BEST = { most: 30, stopAtEpoch: false, spread: true, best: 6, host: 2, way: 'terms' } as const;
const SEEDS6 = [1, 2, 3, 4, 5, 6];

describe.each(PEOPLES)('which way is sent, in the $name', ({ h }) => {
  let cache: { balanced: PaceRun[]; shrines: PaceRun[] } | null = null;
  const both = () => (cache ??= {
    balanced: SEEDS6.map((seed) => scriptedPlayer(h, seed, BEST)),
    shrines: SEEDS6.map((seed) => scriptedPlayer(h, seed, { ...BEST, lots: 'shrines' })),
  });
  const pct = (n: number, of: number): string => (of === 0 ? '  n/a' : `${Math.round((100 * n) / of)}%`.padStart(5));
  const days = (runs: PaceRun[]) => runs.flatMap((r) => r.sends);

  /** For each way: the days it could be sent, the days it was, and the share. */
  function table(label: string, runs: PaceRun[]): string {
    const sends = days(runs), total = sends.length;
    const ids = h.wayList.map((w) => w.id);
    const rows = ids.map((id) => {
      const open = sends.filter((d) => d.open.includes(id)).length, sent = sends.filter((d) => d.sent === id).length;
      return `  ${id.padEnd(9)} open ${String(open).padStart(3)} days   sent ${String(sent).padStart(3)}   of the days it was open ${pct(sent, open)}   of all ${total} days ${pct(sent, total)}`;
    });
    return [`${label} (seeds 1 to 6, rounds 6 to 30):`, ...rows].join('\n');
  }

  it('how often each way is the one sent by the balanced player (logged, not asserted)', () => {
    const { balanced } = both();
    console.log(`WAYS SENT ${h.id}\n${table('the balanced player', balanced)}\n  second epoch entered in round ${balanced.map((r) => r.entered ?? 'never').join(', ')}; refusals ${balanced.reduce((n, r) => n + r.refusals.length, 0)}${balanced.flatMap((r) => r.refusals).slice(0, 3).map((x) => `\n    ${x}`).join('')}`);
  }, 300_000);

  it('a city of shrines against a balanced city (logged, not asserted)', () => {
    const { balanced, shrines } = both();
    const from6 = (runs: PaceRun[]) => runs.flatMap((r) => r.records.filter((c) => c.round >= 6));
    const side = (runs: PaceRun[]) => {
      const rec = from6(runs), won = rec.filter((c) => c.result === 'won'), outright = won.filter((c) => c.sweep);
      const people = runs.map((r) => r.people[20] ?? 0);
      return { n: rec.length, won: won.length, outright: outright.length, lost: rec.filter((c) => c.result === 'lost').length, even: rec.filter((c) => c.result === 'even').length, people, entered: runs.map((r) => r.entered) };
    };
    const a = side(balanced), b = side(shrines);
    const mean = (xs: number[]) => (xs.reduce((x, y) => x + y, 0) / xs.length).toFixed(1);
    const median = (xs: (number | null)[]) => { const v = xs.map((x) => x ?? 99).sort((x, y) => x - y); return v[Math.floor(v.length / 2)]; };
    const row = (name: string, x: string, y: string) => `  ${name.padEnd(30)} ${x.padEnd(34)} ${y}`;
    const faith = (runs: PaceRun[]) => mean(runs.map((r) => aspects(r.city).faith));
    console.log([
      `SHRINES ${h.id} (seeds 1 to 6, contests from round 6: ${a.n} each)`,
      row('', 'balanced', 'shrines'),
      row('won', `${a.won} (${pct(a.won, a.n).trim()})`, `${b.won} (${pct(b.won, b.n).trim()})`),
      row('won outright (a sweep)', `${a.outright} (${pct(a.outright, a.n).trim()})`, `${b.outright} (${pct(b.outright, b.n).trim()})`),
      row('even / lost', `${a.even} / ${a.lost}`, `${b.even} / ${b.lost}`),
      row('second epoch entered in round', `${a.entered.map((x) => x ?? 'never').join(', ')} (median ${median(a.entered)})`, `${b.entered.map((x) => x ?? 'never').join(', ')} (median ${median(b.entered)})`),
      row('people at round 20', `${a.people.join(', ')} (mean ${mean(a.people)})`, `${b.people.join(', ')} (mean ${mean(b.people)})`),
      row('faith at round 30 (mean)', faith(balanced), faith(shrines)),
      `  ratio of wins, shrines to balanced: ${(b.won / Math.max(1, a.won)).toFixed(2)} (${b.won} to ${a.won}); of outright wins: ${(b.outright / Math.max(1, a.outright)).toFixed(2)} (${b.outright} to ${a.outright})`,
      table('the city of shrines', shrines),
    ].join('\n'));
  }, 300_000);
});

describe('content', () => {
  it('lists epochs in order, with a gate on every playable one after the first', () => {
    EPOCHS.forEach((e, i) => expect(e.id).toBe(i + 1));
    expect(EPOCHS[0]!.gate).toBeUndefined();
    for (const e of EPOCHS) if (e.playable && e.id > 1) expect(e.gate, e.name).toBeDefined();
    // Playable epochs form an unbroken run from the first.
    for (const e of EPOCHS) expect(e.playable, e.name).toBe(e.id <= LAST_PLAYABLE_EPOCH);
    expect(EPOCHS.at(-1)!.name).toBe('Futuristic');
  });

});

describe.each(HERITAGE_LIST.map((h) => ({ name: h.name, h })))('what the $name build', ({ h }) => {
  const H = h, MAP = h.map, BUILDING_IDS = h.buildingIds, BUILDINGS = h.buildings as Record<BuildingId, BuildingDef>;

  it('gives every building sane levels', () => {
    for (const id of BUILDING_IDS) {
      const def = BUILDINGS[id];
      expect(def.levels.length, id).toBeGreaterThan(0);
      let epoch = 1;
      def.levels.forEach((lvl, i) => {
        const label = `${id} level ${i + 1}`;
        expect(lvl.epoch, label).toBeGreaterThanOrEqual(epoch);
        expect(lvl.epoch, label).toBeLessThanOrEqual(LAST_PLAYABLE_EPOCH);
        epoch = lvl.epoch;
        expect(lvl.seconds, label).toBeGreaterThan(0);
        expect(Object.keys(lvl.cost).length, label).toBeGreaterThan(0);
        for (const r of RESOURCES) expect(lvl.cost[r] ?? 0, label).toBeGreaterThanOrEqual(0);
        if (i === 0) expect(lvl.rebuild ?? false, label).toBe(false);
      });
    }
  });

  it('never asks for more than a fully built city could store', () => {
    // Everything at its top level on every plot of the right kind.
    const city = new City(H);
    city.state.epoch = LAST_PLAYABLE_EPOCH;
    const lots = MAP.plots.filter((p) => p.kind === 'lot');
    lots.forEach((p, i) => {
      const building: BuildingId = i < 3 ? 'storehouse' : i < 5 ? 'shrine' : 'house';
      city.state.plots[p.id] = { building, level: BUILDINGS[building].levels.length };
    });
    city.state.plots[MAP.plots.find((p) => p.kind === 'monument')!.id] = { building: 'ziggurat', level: 2 };
    city.load(city.state);
    const caps = city.economy.caps;
    for (const id of BUILDING_IDS) {
      for (const lvl of BUILDINGS[id].levels) for (const r of RESOURCES) expect(lvl.cost[r] ?? 0, `${id} ${lvl.name} ${r}`).toBeLessThanOrEqual(caps[r]);
    }
  });

  it('gives every kind of plot on the map something to build', () => {
    for (const p of MAP.plots) expect(BUILDING_IDS.some((id) => BUILDINGS[id].kind === p.kind), p.id).toBe(true);
  });
});
