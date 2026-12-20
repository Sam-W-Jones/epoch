import { writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { City, STEP, type Result } from '../src/core/city';
import { aspects, judge, outcomeAt } from '../src/core/fortune';
import type { CardDef, OptionDef, Outcome } from '../src/data/cards';
import { modsWeight } from '../src/game/describe';
import type { BuildingDef, BuildingId } from '../src/data/buildings';
import type { Heritage } from '../src/data/heritage';
import { AEGEAN, HERITAGE_LIST, TWO_RIVERS } from '../src/data/heritages';
import { EPOCHS, LAST_PLAYABLE_EPOCH } from '../src/data/epochs';
import { RESOURCES } from '../src/data/resources';
import { techCost, type TechId } from '../src/data/techs';

/**
 * A scripted player. It wants things in a fixed order and waits for whatever
 * comes first on the list, which is roughly how a focused person plays. It
 * keeps three discoveries in hand or lined up from a plan of its own, and
 * takes the first perk whenever a mastery opens. The point is pacing: how
 * long the first epoch takes, and that twenty minutes does not exhaust the
 * second.
 *
 * There is one such player for each heritage. They want the same things in
 * the same order as far as their peoples allow, so that the two cities can be
 * held to the same clock.
 */
type Want = { build: [string, BuildingId] } | { upgrade: [string, number] } | { epoch: number };

const b = (plot: string, building: BuildingId): Want => ({ build: [plot, building] });
const u = (plot: string, level: number): Want => ({ upgrade: [plot, level] });

const RIVER_SCRIPT: Want[] = [
  b('grove-1', 'woodcutter'), b('lot-a1', 'house'), b('field-1', 'farm'), b('lot-a2', 'house'), b('grove-2', 'woodcutter'),
  b('lot-c1', 'house'), b('river-1', 'fishery'), b('clay-1', 'brickyard'), u('grove-1', 2), b('lot-c2', 'house'),
  b('lot-p1', 'shrine'), u('lot-a1', 2), u('lot-a2', 2), u('field-1', 2), b('lot-a3', 'house'), u('clay-1', 2),
  u('lot-c1', 2), u('lot-c2', 2), u('grove-2', 2), u('lot-a3', 2), b('ziggurat', 'ziggurat'), b('field-2', 'farm'), u('river-1', 2),
  { epoch: 2 },
  b('lot-c3', 'storehouse'), b('clay-2', 'brickyard'), u('field-2', 2), u('clay-1', 3), u('lot-a1', 3), b('field-3', 'farm'), u('grove-1', 3),
  u('field-1', 3), u('lot-a2', 3), u('clay-2', 2), u('lot-c3', 2), u('lot-c1', 3), u('field-3', 2), u('grove-2', 3), b('lot-b1', 'house'),
  u('lot-c2', 3), b('river-2', 'fishery'), u('field-2', 3), u('lot-a1', 4), u('clay-1', 4), u('lot-a3', 3), u('lot-p1', 2), b('field-4', 'farm'),
  u('lot-c3', 3), u('lot-a2', 4), b('wall', 'wall'), u('field-3', 3), u('wall', 2), u('ziggurat', 2), u('lot-c1', 4), u('field-4', 2),
  u('lot-c2', 4), u('lot-a3', 4), b('lot-b2', 'house'), u('field-1', 4), b('lot-b3', 'house'), b('lot-d1', 'market'), u('lot-p1', 3),
  u('lot-c3', 4), u('ziggurat', 3),
];
/** How far down its list the player looks when a discovery it has not made stands in the way. */
const LOOK = 5;

/**
 * What the scripted player learns, in order. The first nine are what its
 * building list needs before the second epoch; the rest follow the order in
 * which that list runs into a gate.
 */
const RIVER_STUDY: TechId[] = [
  'mudbrick', 'council', 'carpentry', 'weaving', 'shrines', 'sowing', 'shaduf', 'moulds', 'mound', 'epics',
  'granaries', 'pottery', 'herding', 'wells', 'fired', 'tokens', 'copper', 'writing', 'plough', 'bronze', 'pits', 'courtyard',
  'festivals', 'canals', 'wheel', 'cart', 'palisade', 'law', 'gangs', 'citywalls', 'stepped', 'barter', 'burial', 'priesthood',
  'kingship', 'taxation', 'orchards', 'archives', 'citygod',
];

/** The same player on the bay: it fishes before it farms, and builds in stone from the quarry. */
const BAY_SCRIPT: Want[] = [
  b('grove-1', 'woodcutter'), b('low-a1', 'house'), b('shore-1', 'fishery'), b('low-a2', 'house'), b('grove-2', 'woodcutter'),
  b('low-c2', 'house'), b('field-1', 'farm'), b('clay-1', 'brickyard'), u('grove-1', 2), b('low-c3', 'house'),
  b('up-1', 'shrine'), u('low-a1', 2), u('low-a2', 2), u('shore-1', 2), b('low-a3', 'house'), u('clay-1', 2),
  u('low-c2', 2), u('low-c3', 2), u('grove-2', 2), u('low-a3', 2), b('ziggurat', 'ziggurat'), b('shore-2', 'fishery'), u('field-1', 2),
  { epoch: 2 },
  b('up-3', 'storehouse'), b('clay-2', 'brickyard'), u('shore-2', 2), u('clay-1', 3), u('low-a1', 3), b('field-2', 'farm'), u('grove-1', 3),
  u('shore-1', 3), u('low-a2', 3), u('clay-2', 2), u('up-3', 2), u('low-c2', 3), u('field-2', 2), u('grove-2', 3), b('low-b1', 'house'),
  u('low-c3', 3), b('field-3', 'farm'), u('field-1', 3), u('low-a1', 4), u('clay-1', 4), u('low-a3', 3), u('up-1', 2), b('shore-3', 'fishery'),
  u('up-3', 3), u('low-a2', 4), b('wall', 'wall'), u('shore-2', 3), u('wall', 2), u('ziggurat', 2), u('low-c2', 4), u('shore-3', 2),
  u('low-c3', 4), u('low-a3', 4), b('low-b2', 'house'), u('shore-1', 4), b('low-b3', 'house'), b('up-4', 'market'), u('up-1', 3),
  u('up-3', 4), u('ziggurat', 3),
];
const BAY_STUDY: TechId[] = [
  'quarrying', 'assembly', 'carpentry', 'weaving', 'shrines', 'sowing', 'olives', 'wedges', 'megaron', 'epics',
  'pithoi', 'pottery', 'herding', 'springs', 'copper', 'tokens', 'ashlar', 'script', 'longboats', 'bronze', 'cisterns', 'upper',
  'games', 'harbour', 'wheel', 'cart', 'palisade', 'law', 'gangs', 'greatwalls', 'palace', 'barter', 'tombs', 'priesthood',
  'kingship', 'taxation', 'plough', 'netting', 'salting', 'archives', 'patron',
];

interface Player {
  heritage: Heritage;
  script: readonly Want[];
  study: readonly TechId[];
}
const PLAYERS: Player[] = [
  { heritage: TWO_RIVERS, script: RIVER_SCRIPT, study: RIVER_STUDY },
  { heritage: AEGEAN, script: BAY_SCRIPT, study: BAY_STUDY },
];
const CASES = PLAYERS.map((player) => ({ name: player.heritage.name, player }));

/** How many discoveries the player keeps in hand and lined up. */
const AHEAD = 3;

function satisfied(city: City, w: Want): boolean {
  if ('epoch' in w) return city.state.epoch >= w.epoch;
  if ('build' in w) return city.plot(w.build[0])?.building === w.build[1];
  const p = city.plot(w.upgrade[0]);
  return !!p && (p.level >= w.upgrade[1] || p.job?.level === w.upgrade[1]);
}

function attempt(city: City, w: Want): Result {
  if ('epoch' in w) return city.advanceEpoch();
  if ('build' in w) return city.build(w.build[0], w.build[1]);
  return city.upgrade(w.upgrade[0]);
}

/** How a scripted player treats the hand it is dealt each dawn. */
type Hands = 'ignore' | 'play';

/** Roughly what an outcome is worth, in shares of a full store. */
function worth(option: OptionDef, out: Outcome): number {
  let w = 0;
  for (const r of RESOURCES) w += (out.gain?.[r] ?? 0) - (out.lose?.[r] ?? 0) - (option.price?.[r] ?? 0) * 0.8;
  w += (out.people ?? 0) * 1.5 + (out.knowledge ?? 0) * 0.08 + (out.legend ? 3 : 0);
  return w + modsWeight(out.mods) * (out.days ?? 1) * 0.6;
}

/** What the player gains by playing this option today, over leaving the card alone. */
function value(city: City, card: CardDef, o: number): number {
  const option = card.options[o] as OptionDef;
  const now = worth(option, outcomeAt(option, judge(city, card, option)?.grade ?? 0));
  if (!card.looms) return now;
  // Passed over, a looming card does its first option to the city anyway.
  const first = card.options[0] as OptionDef;
  const later = worth(first, outcomeAt(first, judge(city, card, first)?.grade ?? 0));
  const braved = Object.values(card.braved ?? {}).reduce((a: number, n) => a + (n ?? 0), 0);
  return o === 0 ? braved + 0.01 : now - later;
}

/** Answer the hand, if one is waiting: the best thing on offer, or nothing. */
function answer(city: City, minute: number, log: string[], grades: number[], seen: number[][]): void {
  const hand = city.hand;
  if (hand.length === 0) return;
  // Everything on the table is counted, chosen or not: this is what the player is shown.
  const third = Math.min(2, Math.floor(minute / 20));
  for (const h of hand) for (const o of h.card.options) {
    const v = judge(city, h.card, o);
    if (v) (seen[third] as number[])[v.grade]++;
  }
  let best = 0, pick: [number, number] | null = null;
  hand.forEach((h, i) => h.card.options.forEach((_, o) => {
    if (!city.canPlay(i, o).ok) return;
    const v = value(city, h.card, o);
    if (v > best) [best, pick] = [v, [i, o]];
  }));
  const names = hand.map((h) => h.card.id).join(', ');
  if (!pick) {
    city.passHand();
    log.push(`${minute.toFixed(1)} min  hand [${names}]  passed`);
    return;
  }
  const card = (hand[pick[0]] as { card: CardDef }).card, option = card.options[pick[1]] as OptionDef;
  const verdict = judge(city, card, option);
  if (verdict) grades[verdict.grade] = (grades[verdict.grade] ?? 0) + 1;
  city.playCard(pick[0], pick[1]);
  log.push(`${minute.toFixed(1)} min  hand [${names}]  played ${card.id} / ${option.label}${verdict ? `  grade ${verdict.grade} (${verdict.score.toFixed(1)} against ${verdict.marks.map((m) => m.toFixed(1)).join(' and ')})` : ''}`);
}

interface Run {
  /** How often a judged card the player chose came out at each grade. */
  grades: number[];
  /** The grades of every judged option the player was shown, in each twenty minutes of the hour. */
  seen: number[][];
  /** What struck the city unanswered, and how it went: card and grade. */
  struck: string[];
  epochAt: number;
  doneAt: number;
  /** Discoveries made by the time the second epoch began. */
  knownAtEpoch: number;
  knownAtHalfHour: number;
  /** The longest the player went with nothing it could do, in minutes, and what was then first on its list. */
  longestWait: number;
  stuckOn: string;
  starved: boolean;
  log: string[];
  city: City;
}

function play(player: Player, minutes: number, hands: Hands = 'ignore', seed = 1): Run {
  const H = player.heritage, STUDY = player.study, TECH_LIST = H.techList;
  const city = new City(H, City.found(H, seed));
  const log: string[] = [];
  const grades = [0, 0, 0], struck: string[] = [];
  const seen = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  const todo = player.script.slice();
  let knownAtHalfHour = 0;
  let study = 0, epochAt = Infinity, doneAt = Infinity, knownAtEpoch = 0, waited = 0, longestWait = 0, stuckOn = '', starved = false;
  const perSecond = Math.round(1 / STEP);
  for (let second = 0; second < minutes * 60; second++) {
    for (let i = 0; i < perSecond; i++) city.step(STEP);
    for (const e of city.drain()) {
      if (e.type === 'starving') starved = true;
      if (e.type === 'card' && e.how === 'struck') {
        struck.push(`${e.card}:${e.grade}`);
        log.push(`${(second / 60).toFixed(1)} min  struck by ${e.card}  grade ${e.grade}`);
      }
      if (e.type === 'legend') log.push(`${(second / 60).toFixed(1)} min  may raise ${e.building}`);
      if (e.type === 'researched') log.push(`${(second / 60).toFixed(1)} min  learned ${e.tech}${e.rank > 1 ? ` ${e.rank}` : ''}`);
    }
    if (hands === 'play') answer(city, second / 60, log, grades, seen);
    for (const open of city.masteryOpen()) city.chooseMastery(open.tree, open.tier, 0);
    while (study < STUDY.length && (city.state.research ? 1 : 0) + city.state.queue.length < AHEAD) {
      const id = STUDY[study] as TechId;
      if (city.knows(id) || city.planned(id)) study++;
      else if (city.research(id).ok) study++;
      else break;
    }
    // With its plan learned, it takes up whatever else there is, cheapest first.
    if (study >= STUDY.length && !city.state.research && city.state.queue.length === 0) {
      const open = TECH_LIST.filter((t) => city.canResearch(t.id).ok).sort((x, y) => techCost(x, city.techRank(x.id) + 1).knowledge - techCost(y, city.techRank(y.id) + 1).knowledge);
      if (open[0]) city.research(open[0].id);
    }
    if (second === 30 * 60) knownAtHalfHour = city.discoveries().count;
    if (second % 300 === 0) log.push(`${(second / 60).toFixed(1)} min  epoch ${city.state.epoch}  aspects ${Object.entries(aspects(city)).map(([k, v]) => `${k} ${v.toFixed(1)}`).join(', ')}  caps ${city.economy.caps.food}/${city.economy.caps.favour}  know ${city.economy.knowledge.toFixed(0)}`);
    for (let i = todo.length - 1; i >= 0; i--) if (satisfied(city, todo[i] as Want)) todo.splice(i, 1);
    if (todo.length === 0) {
      if (doneAt === Infinity) doneAt = second / 60;
      continue;
    }
    // The player saves up for the next thing on its list, but does not sit
    // waiting for a discovery: it looks past what it has not yet learned to build.
    let did = -1;
    for (let i = 0; i < Math.min(LOOK, todo.length); i++) {
      const result = attempt(city, todo[i] as Want);
      if (result.ok) did = i;
      if (result.ok || !result.tech) break;
    }
    if (did >= 0) {
      const w = todo[did] as Want;
      log.push(`${(second / 60).toFixed(1)} min  pop ${Math.floor(city.state.population)}  ${JSON.stringify(w)}`);
      if ('epoch' in w) {
        epochAt = second / 60;
        knownAtEpoch = city.discoveries().count;
      }
      todo.splice(did, 1);
      waited = 0;
    } else {
      waited++;
      if (waited / 60 > longestWait) {
        longestWait = waited / 60;
        stuckOn = JSON.stringify(todo[0]);
      }
    }
  }
  return { grades, seen, struck, epochAt, doneAt, knownAtEpoch, knownAtHalfHour, longestWait, stuckOn, starved, log, city };
}

describe.each(CASES)('pacing in the $name', ({ player }) => {
  const H = player.heritage, TECH_LIST = H.techList;
  const run = play(player, 60);
  if (process.env.EPOCH_REPORT) {
    const r = run.city.state.resources, eco = run.city.economy;
    writeFileSync(`${process.env.EPOCH_REPORT}.${H.id}`, [...run.log, '', `epoch II at ${run.epochAt} min with ${run.knownAtEpoch} discoveries; script done at ${run.doneAt} min`, `longest wait ${run.longestWait.toFixed(1)} min on ${run.stuckOn}`, `stores ${JSON.stringify(r)}`, `net ${JSON.stringify(eco.net)}`, `knowledge ${eco.knowledge.toFixed(1)} a minute, ${run.knownAtHalfHour} discoveries at half an hour, ${run.city.discoveries().count} at the end`, `pop ${run.city.state.population} / ${eco.housing}, employed ${eco.employed} of ${eco.wanted} jobs`].join('\n'));
  }

  it('a focused player reaches the second epoch in six to twelve minutes', () => {
    expect(run.epochAt).toBeGreaterThan(6);
    expect(run.epochAt).toBeLessThan(12);
  });

  it('the first epoch leaves most of its discoveries unmade: there is a choice of what to learn', () => {
    const tierOne = TECH_LIST.filter((t) => t.tier === 1).length;
    expect(run.knownAtEpoch).toBeGreaterThanOrEqual(8);
    expect(run.knownAtEpoch).toBeLessThan(tierOne * 0.6);
  });

  it('twenty minutes does not exhaust what there is to build', () => {
    expect(run.doneAt).toBeGreaterThan(20);
  });

  it('but an hour is enough to build all of it', () => {
    expect(run.doneAt).toBeLessThan(60);
  });

  it('the player is never left with nothing to do for more than six minutes', () => {
    expect(run.longestWait, run.stuckOn).toBeLessThan(6);
  });

  it('the scripted city never starves', () => {
    expect(run.starved).toBe(false);
  });

  it('half an hour leaves a good half of the discoveries unmade, and an hour learns most of them', () => {
    expect(run.knownAtHalfHour).toBeLessThan(TECH_LIST.length * 0.6);
    expect(run.city.discoveries().count).toBeGreaterThan(TECH_LIST.length * 0.8);
  });

  it('learning speeds up as the city grows', () => {
    expect(run.city.economy.knowledge).toBeGreaterThan(2.5 * new City(H).economy.knowledge);
  });
});

describe.each(CASES)('fortune in play in the $name', ({ player }) => {
  const SEEDS = [1, 2, 3, 4, 5, 6];
  const runs = SEEDS.map((seed) => play(player, 60, 'play', seed));
  if (process.env.EPOCH_REPORT) {
    writeFileSync(`${process.env.EPOCH_REPORT}.${player.heritage.id}.fortune`, runs.map((r, i) => [`==== seed ${SEEDS[i]}: epoch II at ${r.epochAt}, done at ${r.doneAt}, starved ${r.starved}, grades ${r.grades.join('/')}, shown ${r.seen.map((g) => g.join('/')).join('  ')}, legends ${r.city.state.fortune.legends.join(' ')}`, ...r.log.filter((l) => l.includes('hand [') || l.includes('struck') || l.includes('may raise') || l.includes('epoch'))].join('\n')).join('\n\n'));
  }

  it('leaves every city standing, and no slower than one that is dealt nothing', () => {
    for (const r of runs) {
      expect(r.starved).toBe(false);
      expect(r.epochAt).toBeGreaterThan(6);
      expect(r.epochAt).toBeLessThan(12);
      expect(r.doneAt).toBeGreaterThan(20);
      expect(r.doneAt).toBeLessThan(60);
    }
  });

  it('tells a different story for every seed', () => {
    const told = runs.map((r) => r.city.state.fortune.chronicle.map((e) => e.card).join(' '));
    expect(new Set(told).size).toBe(SEEDS.length);
    for (const r of runs) expect(new Set(r.city.state.fortune.chronicle.map((e) => e.card)).size).toBeGreaterThan(14);
    // And no two cities see the same cards in the same order, even on their first few mornings.
    expect(new Set(runs.map((r) => r.city.state.fortune.chronicle.slice(0, 3).map((e) => e.card).join(' '))).size).toBeGreaterThan(SEEDS.length / 2);
  });

  it('shows the player a mix of poor, fair and good outcomes at every stage of the hour', () => {
    for (let third = 0; third < 3; third++) {
      const shown = [0, 1, 2].map((g) => runs.reduce((sum, r) => sum + ((r.seen[third] as number[])[g] as number), 0));
      const all = (shown[0] as number) + (shown[1] as number) + (shown[2] as number);
      shown.forEach((n, g) => expect(n / all, `grade ${g} in minutes ${third * 20} to ${third * 20 + 20}: ${shown.join('/')}`).toBeGreaterThan(0.15));
      shown.forEach((n, g) => expect(n / all, `grade ${g} in minutes ${third * 20} to ${third * 20 + 20}: ${shown.join('/')}`).toBeLessThan(0.55));
    }
  });

  it('lets trouble that is passed over fall on the city, and lets a ready city shrug it off', () => {
    const struck = runs.flatMap((r) => r.struck).map((s) => Number(s.split(':')[1]));
    expect(struck.length).toBeGreaterThan(SEEDS.length);
    expect(struck.filter((g) => g === 2).length).toBeGreaterThan(0);
    expect(struck.filter((g) => g < 2).length).toBeGreaterThan(0);
  });

  it('offers every city a legend within the hour', () => {
    for (const r of runs) expect(r.city.state.fortune.legends.length).toBeGreaterThan(0);
  });

  it('a city that never answers is dealt the same troubles and still gets through', () => {
    const idle = play(player, 60, 'ignore', 3);
    expect(idle.starved).toBe(false);
    expect(idle.epochAt).toBeLessThan(13);
    expect(idle.struck.length).toBeGreaterThan(2);
    expect(idle.doneAt).toBeLessThan(60);
  });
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
      city.state.plots[p.id] = { building, level: BUILDINGS[building].levels.length, job: null };
    });
    city.state.plots[MAP.plots.find((p) => p.kind === 'monument')!.id] = { building: 'ziggurat', level: 2, job: null };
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
