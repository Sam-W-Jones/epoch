import { describe, expect, it } from 'vitest';
import { AWE_FAVOUR, SPOILS_SHARE, canStand, foeArmy, type Company } from '../src/core/army';
import { lean, simulate } from '../src/core/battle/sim';
import { FRAME, S, type ArmySetup, type BattleLog } from '../src/core/battle/types';
import { City } from '../src/core/city';
import { aweFavour, settlersOf, spoilsOf, type ContestRecord } from '../src/core/contest';
import { figuresOf } from '../src/core/region';
import { parseSave, serialize } from '../src/core/save';
import type { Heritage, HeritageId } from '../src/data/heritage';
import { HERITAGES, HERITAGE_LIST } from '../src/data/heritages';
import { RESOURCES, type Bundle } from '../src/data/resources';
import type { TechId } from '../src/data/techs';
import { SOLDIER_IDS, UNIT_IDS, isPeaceful, unitStats, type Sector, type UnitId } from '../src/data/units';
import { H, contendBy, know, meet, pass, refill } from './helpers';

/**
 * The other ways to contend (section 11.6 of the plan): a city that has put
 * itself into its temples and its council takes the same field as one that
 * has put itself into its army, with singers who take nerve and heralds who
 * talk. These tests hold the simulation to what the plan promises of them:
 * they kill nobody, nobody may strike a company they have turned, what stands
 * behind them in the city decides how well they are heard, missiles are the
 * answer to them, and a city can meet each neighbour this way. In the round a
 * battle is the decisive beat of a contest by arms (and singers and heralds
 * also have a contest of their own, by awe and by terms, which is tested in
 * `contest.test.ts`); a battle that ends on its knees or in terms is
 * reckoned as awe or as terms.
 *
 * Every battle here is fought with a fixed seed.
 */
type Line = readonly (readonly [UnitId, Sector, number?])[];

function host(heritage: HeritageId, list: Line, arms: readonly TechId[], faith: number, order: number): ArmySetup {
  const h = HERITAGES[heritage];
  return {
    heritage, name: 'Us', arms, faith, order,
    stances: { left: 'advance', centre: 'advance', right: 'advance' },
    squads: list.map(([unit, sector, rank]) => ({ unit, sector, rank: rank ?? 0, men: h.units[unit].stats.men })),
  };
}

/** What a peaceful city of each people knows by the end of its first epoch, and by the end of its second. */
function knowing(h: Heritage): { one: TechId[]; two: TechId[] } {
  const priest = h.units.priest, envoy = h.units.envoy;
  const one: TechId[] = ['levy', 'slings', 'shields', ...priest.needs, ...envoy.needs, 'epics', 'law'];
  const two: TechId[] = [...one, 'spearwall', ...priest.upgrades.map((u) => u.tech), ...envoy.upgrades.map((u) => u.tech)];
  return { one: [...new Set(one)], two: [...new Set(two)] };
}

const fightFoe = (mine: ArmySetup, h: Heritage, foe: string, seed: number): BattleLog => simulate({ seed, sides: [mine, foeArmy(h.foes[foe]!)] });

/** The share of a run of battles won, and the logs. */
function run(mine: ArmySetup, h: Heritage, foe: string, days = 12): { share: number; logs: BattleLog[] } {
  const logs: BattleLog[] = [];
  for (let k = 0; k < days; k++) logs.push(fightFoe(mine, h, foe, 4000 + k * 7919));
  return { share: logs.filter((l) => l.result.winner === 0).length / days, logs };
}

const stateOf = (log: BattleLog, f: number, i: number): number => log.frames[f]![i * FRAME.size + FRAME.state] as number;
const menOf = (log: BattleLog, f: number, i: number): number => log.frames[f]![i * FRAME.size + FRAME.men] as number;

describe('the two kinds that do not fight', () => {
  it('are in every pack, with a voice and no weapon worth the name', () => {
    for (const h of HERITAGE_LIST) {
      const priest = h.units.priest.stats, envoy = h.units.envoy.stats;
      expect(priest.awe, `${h.id} awe`).toBeGreaterThan(0);
      expect(priest.sway).toBeGreaterThan(20);
      expect(envoy.parley).toBeGreaterThan(0);
      expect(envoy.talk).toBeGreaterThan(0);
      expect(envoy.ammo).toBeGreaterThanOrEqual(1);
      for (const s of [priest, envoy]) {
        expect(isPeaceful(s)).toBe(true);
        expect(s.range, 'nothing to throw').toBe(0);
        expect(s.sacred, 'it costs something to strike them down').toBeGreaterThan(0);
      }
      for (const id of SOLDIER_IDS) expect(isPeaceful(h.units[id].stats), `${h.id} ${id}`).toBe(false);
      expect(UNIT_IDS.length).toBe(SOLDIER_IDS.length + 2);
    }
  });

  it('are raised by Faith and by Statecraft, not by Warfare, and made better by them', () => {
    for (const h of HERITAGE_LIST) {
      for (const [unit, tree] of [['priest', 'faith'], ['envoy', 'statecraft']] as const) {
        const def = h.units[unit];
        expect(def.needs.length).toBeGreaterThan(0);
        for (const need of def.needs) expect(h.techs[need]?.tree, `${h.id} ${unit} needs ${need}`).toBe(tree);
        expect(def.upgrades.length).toBeGreaterThanOrEqual(3);
        for (const up of def.upgrades) expect(['faith', 'statecraft']).toContain(h.techs[up.tech]?.tree);
        // Everything it can learn makes it better at what it is for.
        const bare = unitStats(def, () => false), full = unitStats(def, () => true);
        if (unit === 'priest') expect(full.awe * full.sway + full.calm).toBeGreaterThan(bare.awe * bare.sway + bare.calm);
        else expect(full.talk * full.parley * full.ammo).toBeGreaterThan(bare.talk * bare.parley * bare.ammo);
        // And a company that has done it before is heard better.
        expect(unitStats(def, () => false, 3).awe + unitStats(def, () => false, 3).talk).toBeGreaterThan(bare.awe + bare.talk);
      }
    }
  });

  it('let heralds go out in front, and nobody else without something to throw', () => {
    for (const h of HERITAGE_LIST) {
      expect(canStand(h.units.envoy, 'skirmish')).toBe(true);
      expect(canStand(h.units.priest, 'skirmish')).toBe(false);
      expect(canStand(h.units.priest, 'reserve')).toBe(true);
    }
  });
});

describe('how well a voice is heard', () => {
  it('is as equals when the cities are equal, and better the further ahead a city is', () => {
    expect(lean(4, 4)).toBe(1);
    expect(lean(8, 2)).toBeGreaterThan(lean(5, 2));
    expect(lean(2, 8)).toBeLessThan(1);
    // Nobody is heard without limit, or not at all.
    expect(lean(99, 0)).toBe(2.4);
    expect(lean(0, 99)).toBe(0.35);
  });
});

describe('singers', () => {
  const h = H, k = knowing(h);
  const line: Line = [['priest', 'reserve'], ['priest', 'reserve'], ['spear', 'centre']];

  it('take a company\'s nerve without touching it, and it kneels', () => {
    const { share, logs } = run(host(h.id, line, k.one, 5, 3), h, 'herders');
    expect(share).toBeGreaterThanOrEqual(0.9);
    let knelt = 0;
    for (const log of logs) {
      log.squads.forEach((q, i) => {
        const r = log.result.squads[i]!;
        if (q.unit === 'priest') expect(r.kills, 'singers kill nobody').toBe(0);
        if (q.side === 1 && r.fate === 'knelt') knelt++;
      });
      expect(log.events.some((e) => e.type === 'phase' && e.phase === 'chant')).toBe(true);
    }
    expect(knelt).toBeGreaterThan(logs.length / 2);
  });

  it('are worth nothing alone against anyone who will walk up to them', () => {
    expect(run(host(h.id, [['priest', 'centre']], k.one, 5, 3), h, 'herders').share).toBeLessThanOrEqual(0.25);
  });

  it('are heard as well as their city believes', () => {
    const won = (faith: number): number => run(host(h.id, [['priest', 'reserve'], ['spear', 'centre']], k.one, faith, 3), h, 'upriver', 16).share;
    const sure = won(11), plain = won(4), doubting = won(0);
    expect(sure).toBeGreaterThanOrEqual(plain);
    expect(plain).toBeGreaterThanOrEqual(doubting);
    expect(sure - doubting).toBeGreaterThanOrEqual(0.4);
  });

  it('are answered by stones: marsh raiders do not have to come and listen', () => {
    // Two companies of singers from a city sure of its gods, and nobody to stand in front of them.
    const { share, logs } = run(host(h.id, [['priest', 'centre'], ['priest', 'centre']], k.one, 8, 3), h, 'marsh');
    expect(share).toBeLessThanOrEqual(0.4);
    // Win or lose, the slingers take their toll before anyone has touched anyone.
    const hit = logs.reduce((n, l) => n + l.result.sides[0].dead + l.result.sides[0].wounded, 0) / logs.length;
    expect(hit / (2 * h.units.priest.stats.men)).toBeGreaterThanOrEqual(0.25);
  });

  it('make men pay for striking them down', () => {
    // The same battle twice: one company of singers and a levy that reaches them. The second time, nothing is sacred.
    const fight = (): BattleLog => simulate({ seed: 11, sides: [host(h.id, [['priest', 'centre']], k.one, 3, 3), foeArmy(h.foes.herders!)] });
    const sacred = fight();
    const stats = h.units.priest.stats as { sacred: number };
    const kept = stats.sacred;
    let profane: BattleLog;
    try {
      stats.sacred = 0;
      profane = fight();
    } finally {
      stats.sacred = kept;
    }
    // The two are one battle until the first singer is struck down. At that moment whoever did it has less heart in the first.
    const first = sacred.frames.findIndex((_, f) => menOf(sacred, f, 0) < sacred.squads[0]!.men);
    expect(first, 'somebody reached the singers').toBeGreaterThan(0);
    const nerve = (log: BattleLog, f: number, i: number): number => log.frames[f]![i * FRAME.size + FRAME.morale] as number;
    let cost = 0;
    sacred.squads.forEach((q, i) => {
      if (q.side !== 1) return;
      expect(nerve(sacred, first - 1, i)).toBe(nerve(profane, first - 1, i));
      cost = Math.max(cost, nerve(profane, first, i) - nerve(sacred, first, i));
    });
    expect(cost).toBeGreaterThanOrEqual(kept * 0.5);
  });
});

describe('a company on its knees, in talk, or going home', () => {
  // A field with everything on it: singers and heralds on both sides, and men to hurt them.
  const logs: BattleLog[] = [];
  for (const h of HERITAGE_LIST) {
    const k = knowing(h);
    const mine = host(h.id, [['priest', 'reserve', 1], ['priest', 'reserve'], ['envoy', 'skirmish', 1], ['envoy', 'skirmish'], ['spear', 'centre', 1], ['spear', 'centre'], ['skirmish', 'skirmish']], k.two, 11, 9);
    for (const foe of h.foeList) for (let s = 0; s < 3; s++) logs.push(fightFoe(mine, h, foe.id, 900 + s * 131));
  }

  it('is never hurt again', () => {
    let seen = 0;
    for (const log of logs) {
      log.squads.forEach((_, i) => {
        for (let f = 1; f < log.frames.length; f++) {
          const was = stateOf(log, f - 1, i), now = stateOf(log, f, i);
          // The same state in both: a company let go from a parley can be struck before it does anything else.
          if (was === now && (was === S.kneel || was === S.parley || was === S.depart)) {
            seen++;
            expect(menOf(log, f, i), `company ${i} at frame ${f}`).toBe(menOf(log, f - 1, i));
          }
        }
      });
    }
    expect(seen).toBeGreaterThan(500);
  });

  it('kneels for good, and goes home for good', () => {
    for (const log of logs) {
      log.squads.forEach((_, i) => {
        let knelt = false, gone = false;
        for (let f = 0; f < log.frames.length; f++) {
          const st = stateOf(log, f, i);
          if (knelt) expect(st, `company ${i} got up at frame ${f}`).toBe(S.kneel);
          if (gone) expect([S.depart, S.off]).toContain(st);
          if (st === S.kneel) knelt = true;
          if (st === S.depart) gone = true;
        }
      });
    }
  });

  it('is held where it stands while the talk lasts, and only once', () => {
    let parleys = 0;
    for (const log of logs) {
      const heard = new Set<number>();
      for (const e of log.events) {
        if (e.type !== 'parley') continue;
        parleys++;
        expect(heard.has(e.to), 'nobody listens twice').toBe(false);
        heard.add(e.to);
        expect(log.squads[e.from]!.unit).toBe('envoy');
        expect(log.squads[e.to]!.side).not.toBe(log.squads[e.from]!.side);
        const end = log.events.find((o) => o.type === 'parted' && o.from === e.from && o.to === e.to && o.t >= e.t);
        expect(end, 'every parley ends').toBeDefined();
        const f0 = Math.ceil(e.t / log.frameTime) + 1, f1 = Math.floor(end!.t / log.frameTime) - 1;
        const o = e.to * FRAME.size;
        for (let f = f0 + 1; f <= f1; f++) {
          // It may be jostled by whoever passes; it does not march.
          expect(Math.abs((log.frames[f]![o + FRAME.x] as number) - (log.frames[f0]![o + FRAME.x] as number))).toBeLessThan(1.5);
          expect(Math.abs((log.frames[f]![o + FRAME.z] as number) - (log.frames[f0]![o + FRAME.z] as number))).toBeLessThan(1.5);
        }
      }
    }
    expect(parleys).toBeGreaterThan(20);
  });

  it('gives a result that says what became of every company', () => {
    for (const log of logs) {
      const r = log.result;
      const last = log.frames.length - 1;
      log.squads.forEach((q, i) => {
        const s = r.squads[i]!, st = stateOf(log, last, i);
        if (s.fate === 'knelt') expect(st).toBe(S.kneel);
        if (s.fate === 'withdrew') expect([S.depart, S.off]).toContain(st);
        if (s.fate === 'destroyed') expect(s.standing).toBe(0);
        expect(s.routed).toBe(s.fate === 'routed' || s.fate === 'destroyed');
        if (!isPeaceful(HERITAGES[q.heritage].units[q.unit].stats)) expect(s.turned).toBe(0);
        expect(s.dead + s.wounded + s.standing).toBe(s.men);
      });
      for (const side of [0, 1] as const) {
        expect(r.sides[side].knelt).toBe(log.squads.filter((q, i) => q.side === side && r.squads[i]!.fate === 'knelt').length);
        expect(r.sides[side].withdrew).toBe(log.squads.filter((q, i) => q.side === side && r.squads[i]!.fate === 'withdrew').length);
      }
      expect(r.ending === 'none').toBe(r.winner === -1);
    }
  });

  it('is the same battle every time it is fought', () => {
    const log = logs[5]!;
    const again = simulate(log.setup);
    expect(again.result).toEqual(log.result);
    expect(again.events).toEqual(log.events);
  });
});

describe('heralds', () => {
  const h = H, k = knowing(h);

  it('offer terms when half the enemy is out of the fight, and they are taken', () => {
    const { share, logs } = run(host(h.id, [['priest', 'reserve'], ['envoy', 'skirmish'], ['spear', 'centre']], k.one, 6, 5), h, 'upriver');
    expect(share).toBeGreaterThanOrEqual(0.75);
    const terms = logs.filter((l) => l.result.ending === 'terms');
    expect(terms.length).toBeGreaterThan(logs.length / 3);
    for (const log of terms) {
      const at = log.events.find((e) => e.type === 'terms');
      expect(at && at.type === 'terms' && at.side).toBe(0);
      // Whoever was still in the fight walks home, and is not followed.
      expect(log.result.sides[1].withdrew).toBeGreaterThan(0);
      expect(log.events.some((e) => e.type === 'phase' && e.phase === 'pursuit' && e.t >= at!.t)).toBe(false);
    }
  });

  it('are heard as well as their city is ruled', () => {
    // One levy and its heralds against a levy as big with shields and slingers: a fight it loses unless the other side can be brought to terms.
    const line: Line = [['envoy', 'skirmish'], ['spear', 'centre']];
    const day = (order: number): { share: number; turned: number } => {
      const { share, logs } = run(host(h.id, line, k.one, 3, order), h, 'upriver', 16);
      return { share, turned: logs.reduce((n, l) => n + l.result.squads[0]!.turned, 0) };
    };
    const well = day(9), plainly = day(3), badly = day(0);
    expect(plainly.share).toBeGreaterThanOrEqual(badly.share);
    expect(well.share - badly.share).toBeGreaterThanOrEqual(0.3);
    // Whoever goes home because of them is to their name.
    expect(well.turned).toBeGreaterThan(badly.turned);
  });

  it('cannot do it alone', () => {
    expect(run(host(h.id, [['envoy', 'skirmish']], k.one, 3, 6), h, 'herders').share).toBeLessThanOrEqual(0.25);
  });

  it('come with the kings, who say what they will accept', () => {
    for (const hh of HERITAGE_LIST) {
      const king = hh.foeList[hh.foeList.length - 1]!;
      expect(king.squads.some(([unit]) => unit === 'envoy'), king.id).toBe(true);
      // A host that is losing to him is offered terms and walks home, where it would have been run down.
      const levy = host(hh.id, [['spear', 'left'], ['spear', 'centre'], ['spear', 'right']], ['levy', 'shields'], 2, 2);
      for (const seed of [5, 6, 7]) {
        const log = fightFoe(levy, hh, king.id, seed);
        expect(log.result.winner).toBe(1);
        expect(log.result.ending).toBe('terms');
        expect(log.result.sides[0].withdrew).toBeGreaterThan(0);
        // And his heralds stood behind his line until then.
        expect(log.squads.find((q) => q.side === 1 && q.unit === 'envoy')!.sector).toBe('reserve');
      }
    }
  });
});

/**
 * The hosts a city can be expected to have if it has put itself into its
 * temples and its council: singers and heralds first, a levy to stand in
 * front of them, and more of each as it grows. What it believes and how it
 * is ruled run well ahead of a city that has put itself into its army.
 */
function stages(h: Heritage): { name: string; army: ArmySetup }[] {
  const k = knowing(h);
  const list: [string, TechId[], Line, number, number][] = [
    ['singers and heralds', k.one, [['priest', 'centre'], ['envoy', 'skirmish']], 5, 4],
    ['singers, heralds and a levy', k.one, [['priest', 'reserve'], ['envoy', 'skirmish'], ['spear', 'centre']], 6, 5],
    ['two of singers, heralds and a levy', k.one, [['priest', 'reserve', 1], ['priest', 'reserve'], ['envoy', 'skirmish'], ['spear', 'centre', 1]], 8, 6],
    ['two of each', k.two, [['priest', 'reserve', 1], ['priest', 'reserve', 1], ['envoy', 'skirmish', 1], ['envoy', 'skirmish'], ['spear', 'centre', 1], ['spear', 'centre']], 11, 9],
    ['three of singers and levy, two of heralds', k.two, [['priest', 'reserve', 2], ['priest', 'reserve', 1], ['priest', 'left', 1], ['envoy', 'skirmish', 2], ['envoy', 'skirmish', 1], ['spear', 'centre', 2], ['spear', 'centre', 1], ['spear', 'right', 1]], 13, 11],
    ['the same, grown old in it', k.two, [['priest', 'reserve', 3], ['priest', 'reserve', 2], ['priest', 'left', 2], ['envoy', 'skirmish', 2], ['envoy', 'skirmish', 2], ['spear', 'centre', 2], ['spear', 'centre', 2], ['spear', 'right', 2]], 16, 14],
  ];
  return list.map(([name, arms, line, faith, order]) => ({ name, army: host(h.id, line, arms, faith, order) }));
}

// There is no ladder of enemies to climb now, but the neighbours' hosts are still listed from weakest to greatest
// and are met by arms as the decisive beat of a contest: a city that sings and talks must still be a fair
// match for the one that is its own size, and no match for the one two rungs above it. The simulator, which this
// section tests, is unchanged.
describe('the neighbours, met by a city that sings and talks', () => {
  for (const h of HERITAGE_LIST) {
    it(`can be climbed by a city of ${h.name} that sings and talks`, () => {
      const st = stages(h);
      expect(st.length).toBe(h.foeList.length);
      const peaceful: number[] = [];
      st.forEach((s, i) => {
        const mine = run(s.army, h, h.foeList[i]!.id, 15);
        // A fair match for its own foe.
        expect(mine.share, `${s.name} v ${h.foeList[i]!.name}`).toBeGreaterThanOrEqual(0.3);
        // And no match for the one two rungs up.
        if (i + 2 < st.length) expect(run(s.army, h, h.foeList[i + 2]!.id, 15).share, `${s.name} v ${h.foeList[i + 2]!.name}`).toBeLessThanOrEqual(0.25);
        const wins = mine.logs.filter((l) => l.result.winner === 0);
        peaceful.push(wins.filter((l) => l.result.ending !== 'arms').length / Math.max(1, wins.length));
      });
      // What it wins, it mostly wins its own way.
      expect(peaceful.reduce((a, b) => a + b, 0) / peaceful.length).toBeGreaterThanOrEqual(0.7);
    }, 120000);
  }
});

// ------------------------------------------------------------------ the city

/** A city big enough to spare a host, with roofs for everyone, that knows how to raise the given kinds. */
function townAt(seed: number, ...techs: TechId[]): City {
  const city = know(new City(H, City.found(H, seed)), 'levy', 'shields', ...techs);
  city.state.population = 60;
  for (const id of ['lot-a1', 'lot-a2', 'lot-a3', 'lot-c1', 'lot-c2', 'lot-c3']) city.state.plots[id] = { building: 'house', level: 4 };
  city.load(city.state);
  refill(city);
  return city;
}
const town = (...techs: TechId[]): City => townAt(1, ...techs);

function raise(city: City, unit: UnitId): Company {
  refill(city);
  expect(city.muster(unit), `muster ${unit}`).toEqual({ ok: true });
  return city.state.army.companies[city.state.army.companies.length - 1] as Company;
}

/**
 * Raise a host in cities of seed after seed and meet a neighbour by arms,
 * until a contest comes out as asked for: the battle is simulated, and what
 * the matter's other beats bring is left to the roll.
 */
function until(foe: string, techs: TechId[], units: UnitId[], accept: (r: ContestRecord) => boolean, prepare: (city: City) => void = () => {}): { city: City; record: ContestRecord; log: BattleLog; seed: number } | null {
  for (let seed = 1; seed <= 80; seed++) {
    const city = townAt(seed, ...techs);
    for (const u of units) raise(city, u);
    prepare(city);
    meet(city, foe);
    // Empty stores, so that what comes in can be counted.
    for (const r of ['food', 'timber', 'brick', 'favour'] as const) city.state.resources[r] = 0;
    const { record, log } = contendBy(city, 'arms');
    if (accept(record)) return { city, record, log: log as BattleLog, seed };
  }
  return null;
}

/** A contest by arms that was won as the singers' or heralds' own way: the battle ended on its knees, or in terms. */
const wonBy = (how: 'awe' | 'terms') => (r: ContestRecord): boolean => r.result === 'won' && r.how === how;

describe('a city that contends in its own way', () => {
  it('raises singers from its festivals and heralds from its envoys', () => {
    const city = town();
    expect(city.muster('priest').ok).toBe(false);
    expect(city.muster('envoy').ok).toBe(false);
    know(city, 'shrines', 'festivals', 'council', 'envoys');
    refill(city);
    const singers = raise(city, 'priest'), heralds = raise(city, 'envoy');
    // Singers stand behind the line, and heralds go out in front of it.
    expect(singers.sector).toBe('reserve');
    expect(heralds.sector).toBe('skirmish');
    expect(city.soldiers).toBe(H.units.priest.stats.men + H.units.envoy.stats.men);
  });

  it('sends what it believes and how it is ruled to the field with its host', () => {
    const city = town('shrines', 'festivals', 'council', 'envoys');
    raise(city, 'priest');
    const before = city.battleSetup('herders')!.sides[0];
    expect(before.faith).toBeCloseTo(city.temper.faith);
    expect(before.order).toBeCloseTo(city.temper.order);
    know(city, 'epics', 'burial', 'law');
    const after = city.battleSetup('herders')!.sides[0];
    expect(after.faith).toBeGreaterThan(before.faith);
    expect(after.order).toBeGreaterThan(before.order);
    // And the foe has a temper of its own.
    expect(city.battleSetup('herders')!.sides[1].faith).toBe(H.foes.herders!.faith);
  });

  // Singers and heralds cannot march alone (section 2.4 of the round brief): a host of nothing but them is not a host.
  it('cannot march on singers and heralds alone', () => {
    const city = town('shrines', 'festivals', 'council', 'envoys');
    raise(city, 'priest');
    raise(city, 'envoy');
    pass(city);
    expect(city.canContend('arms')).toEqual({ ok: false, reason: 'The city has no soldiers fit to march.' });
    raise(city, 'spear');
    expect(city.canContend('arms')).toEqual({ ok: true });
  });

  it('is given gifts, favour and people by a host it wins over', () => {
    // A city deep in its faith, whose levy is told to stand and let the singers work. It meets the herders by arms
    // until the battle ends on their knees and the matter goes the city's way.
    const techs = ['shrines', 'epics', 'festivals', 'burial', 'offerings', 'priesthood', 'omens', 'citygod'] as TechId[];
    const found = until('herders', techs, ['priest', 'priest', 'spear'], wonBy('awe'), (city) => {
      city.setStance('centre', 'hold');
      // Room under the roofs for those who come.
      city.state.population = 40;
      city.load(city.state);
    });
    expect(found, 'a host of singers wins the herders over within eighty cities').not.toBeNull();
    const { city, record, log } = found!;
    expect(record.battle!.winner).toBe(0);
    expect(record.battle!.ending).toBe('awe');
    expect(city.state.army.how.herders).toBe('awe');
    // What it brings is reckoned as awe's share of the stake, with favour on top, by the neighbour's weight.
    const w = figuresOf(H, city.state.region, 'herders', record.round).weight;
    const gain = spoilsOf(H.matters[record.matter]!, w, 'awe', record.sweep);
    gain.favour = (gain.favour ?? 0) + aweFavour(w);
    for (const r of ['food', 'timber', 'brick', 'favour'] as const) expect((record.spoils[r] ?? 0) + (record.spilt[r] ?? 0), r).toBe(gain[r] ?? 0);
    expect(record.favour).toBe(Math.min(aweFavour(w), record.spoils.favour ?? 0));
    expect(city.state.resources.favour).toBe(record.spoils.favour ?? 0);
    expect(AWE_FAVOUR * w).toBeGreaterThan(0);
    // Some of those who knelt come home with the host: the more there is room for, the more.
    expect(record.settlers).toBeGreaterThan(0);
    expect(record.settlers).toBe(settlersOf(w, 1000));
    const lost = log.result.sides[0].dead;
    expect(city.state.population).toBeCloseTo(40 - lost + record.settlers, 5);
    expect(record.first).toBe(true);
    expect(record.renown).toBe(H.foes.herders!.renown);
    // A battle only kills on the field: the singers took their nerve and killed nobody.
    log.squads.forEach((q, i) => {
      if (q.unit === 'priest') expect(log.result.squads[i]!.kills).toBe(0);
    });
  });

  it('is paid tribute by a host that takes its terms: less than spoils, and nobody had to die for it', () => {
    expect(SPOILS_SHARE.arms).toBe(1);
    expect(SPOILS_SHARE.terms).toBeLessThan(1);
    expect(SPOILS_SHARE.awe).toBeLessThan(SPOILS_SHARE.terms);
    // The herders are too soft in their gods for this: a host with singers in it always has them on their knees before heralds can speak,
    // and that is reckoned as awe. Upriver, a city that holds to its order, is the one that comes to terms.
    const found = until('upriver', ['shrines', 'festivals', 'council', 'envoys', 'law'], ['priest', 'envoy', 'spear'], wonBy('terms'));
    expect(found, 'a host with heralds wins Upriver over to terms within eighty cities').not.toBeNull();
    const { city, record } = found!;
    expect(record.battle!.ending).toBe('terms');
    const w = figuresOf(H, city.state.region, 'upriver', record.round).weight;
    const gain = spoilsOf(H.matters[record.matter]!, w, 'terms', record.sweep);
    for (const r of ['food', 'timber', 'brick', 'favour'] as const) expect((record.spoils[r] ?? 0) + (record.spilt[r] ?? 0), r).toBe(gain[r] ?? 0);
    // Nobody comes home with a host that only took terms, and no favour is added.
    expect(record.settlers).toBe(0);
    expect(record.favour).toBe(0);
    expect(city.state.army.how.upriver).toBe('terms');
    // What was got by terms is less than the same matter would have brought by arms.
    const arms = spoilsOf(H.matters[record.matter]!, w, 'arms', record.sweep);
    const sum = (b: Bundle): number => RESOURCES.reduce((n, r) => n + (b[r] ?? 0), 0);
    expect(sum(gain)).toBeLessThan(sum(arms));
  });

  it('remembers how each neighbour was beaten, through a save', () => {
    const found = until('herders', ['shrines', 'epics', 'festivals', 'burial', 'offerings'], ['priest', 'priest', 'spear'], (r) => r.result === 'won');
    expect(found, 'a host of singers wins the herders within eighty cities').not.toBeNull();
    const { city, record } = found!;
    expect(Object.keys(city.state.army.how)).toEqual(['herders']);
    const loaded = parseSave(serialize(city.state, 'now'));
    expect(loaded.ok).toBe(true);
    if (!loaded.ok) return;
    expect(loaded.state.army.how).toEqual(city.state.army.how);
    const was = city.state.round.contest!.battle!, now = loaded.state.round.contest!.battle!;
    expect(now.ending).toBe(was.ending);
    expect(loaded.state.round.contest!.settlers).toBe(record.settlers);
    expect(simulate(now.setup).result).toEqual(simulate(was.setup).result);
    // A city saved before there was any way to win but by arms won what it won by arms.
    const file = JSON.parse(serialize(city.state, 'now'));
    delete file.city.army.how;
    delete file.city.round.contest.battle.ending;
    const old = parseSave(JSON.stringify(file));
    expect(old.ok).toBe(true);
    if (!old.ok) return;
    expect(old.state.army.how).toEqual({ herders: 'arms' });
    expect(old.state.round.contest!.battle!.ending).toBe(was.winner >= 0 ? 'arms' : 'none');
  });
});
