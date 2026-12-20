import { writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { City, STEP } from '../src/core/city';
import { BUILDINGS, BUILDING_IDS, type BuildingId } from '../src/data/buildings';
import { EPOCHS, LAST_PLAYABLE_EPOCH } from '../src/data/epochs';
import { RIVER_VALLEY as MAP } from '../src/data/maps/riverValley';
import { RESOURCES } from '../src/data/resources';

/**
 * A scripted player. It wants things in a fixed order and waits for whatever
 * comes first on the list, which is roughly how a focused person plays. The
 * point is pacing: how long the first epoch takes, and that twenty minutes
 * does not exhaust the second.
 */
type Want = { build: [string, BuildingId] } | { upgrade: [string, number] } | { epoch: number };

const b = (plot: string, building: BuildingId): Want => ({ build: [plot, building] });
const u = (plot: string, level: number): Want => ({ upgrade: [plot, level] });

const SCRIPT: Want[] = [
  b('grove-1', 'woodcutter'), b('lot-a1', 'house'), b('field-1', 'farm'), b('lot-a2', 'house'), b('grove-2', 'woodcutter'),
  b('lot-c1', 'house'), b('river-1', 'fishery'), b('clay-1', 'brickyard'), u('grove-1', 2), b('lot-c2', 'house'),
  b('lot-p1', 'shrine'), u('lot-a1', 2), u('lot-a2', 2), u('field-1', 2), b('lot-a3', 'house'), u('clay-1', 2),
  u('lot-c1', 2), u('lot-c2', 2), u('grove-2', 2), u('lot-a3', 2), b('ziggurat', 'ziggurat'), b('field-2', 'farm'), u('river-1', 2),
  { epoch: 2 },
  b('lot-c3', 'storehouse'), b('clay-2', 'brickyard'), u('clay-1', 3), u('grove-1', 3), u('lot-a1', 3), u('field-1', 3),
  u('lot-a2', 3), u('clay-2', 2), u('lot-c3', 2), u('lot-c1', 3), u('grove-2', 3), b('lot-b1', 'house'), u('lot-c2', 3),
  u('lot-a1', 4), u('clay-1', 4), u('lot-a3', 3), u('lot-p1', 2), u('lot-c3', 3), u('lot-a2', 4), b('wall', 'wall'), u('wall', 2),
  u('ziggurat', 2), u('lot-c1', 4), u('lot-c2', 4), u('lot-a3', 4), b('lot-b2', 'house'), b('lot-b3', 'house'), b('lot-d1', 'market'),
  u('lot-p1', 3), u('lot-c3', 4), u('ziggurat', 3),
];

function satisfied(city: City, w: Want): boolean {
  if ('epoch' in w) return city.state.epoch >= w.epoch;
  if ('build' in w) return city.plot(w.build[0])?.building === w.build[1];
  const p = city.plot(w.upgrade[0]);
  return !!p && (p.level >= w.upgrade[1] || p.job?.level === w.upgrade[1]);
}

function attempt(city: City, w: Want): boolean {
  if ('epoch' in w) return city.advanceEpoch().ok;
  if ('build' in w) return city.build(w.build[0], w.build[1]).ok;
  return city.upgrade(w.upgrade[0]).ok;
}

interface Run {
  epochAt: number;
  doneAt: number;
  log: string[];
  city: City;
}

function play(minutes: number): Run {
  const city = new City(MAP);
  const log: string[] = [];
  let next = 0, epochAt = Infinity, doneAt = Infinity;
  const perSecond = Math.round(1 / STEP);
  for (let second = 0; second < minutes * 60; second++) {
    for (let i = 0; i < perSecond; i++) city.step(STEP);
    city.drain();
    while (next < SCRIPT.length && satisfied(city, SCRIPT[next] as Want)) next++;
    if (next < SCRIPT.length && attempt(city, SCRIPT[next] as Want)) {
      const w = SCRIPT[next] as Want;
      log.push(`${(second / 60).toFixed(1)} min  pop ${Math.floor(city.state.population)}  ${JSON.stringify(w)}`);
      if ('epoch' in w) epochAt = second / 60;
      next++;
      if (next === SCRIPT.length) doneAt = second / 60;
    }
  }
  return { epochAt, doneAt, log, city };
}

describe('pacing', () => {
  const run = play(40);
  if (process.env.EPOCH_REPORT) {
    const r = run.city.state.resources, eco = run.city.economy;
    writeFileSync(process.env.EPOCH_REPORT, [...run.log, '', `epoch II at ${run.epochAt} min; script done at ${run.doneAt} min`, `stores ${JSON.stringify(r)}`, `net ${JSON.stringify(eco.net)}`, `pop ${run.city.state.population} / ${eco.housing}, employed ${eco.employed} of ${eco.wanted} jobs`].join('\n'));
  }

  it('a focused player reaches the second epoch in six to twelve minutes', () => {
    expect(run.epochAt).toBeGreaterThan(6);
    expect(run.epochAt).toBeLessThan(12);
  });

  it('twenty minutes does not exhaust what there is to build', () => {
    expect(run.doneAt).toBeGreaterThan(20);
  });

  it('the scripted city never starves', () => {
    const city = new City(MAP);
    let starved = false, next = 0;
    for (let second = 0; second < 20 * 60; second++) {
      for (let i = 0; i < 10; i++) city.step(STEP);
      if (city.drain().some((e) => e.type === 'starving')) starved = true;
      while (next < SCRIPT.length && satisfied(city, SCRIPT[next] as Want)) next++;
      if (next < SCRIPT.length && attempt(city, SCRIPT[next] as Want)) next++;
    }
    expect(starved).toBe(false);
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
    const city = new City(MAP);
    city.state.epoch = LAST_PLAYABLE_EPOCH;
    const lots = MAP.plots.filter((p) => p.kind === 'lot');
    lots.forEach((p, i) => {
      const building: BuildingId = i < 3 ? 'storehouse' : i < 5 ? 'shrine' : 'house';
      city.state.plots[p.id] = { building, level: BUILDINGS[building].levels.length, job: null };
    });
    city.state.plots['ziggurat'] = { building: 'ziggurat', level: 2, job: null };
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
