import { writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { canStand, foeArmy, foeTemper } from '../src/core/army';
import { MAX_TIME, odds, simulate } from '../src/core/battle/sim';
import { FIELD, FRAME, S, type ArmySetup, type BattleLog, type BattleSetup } from '../src/core/battle/types';
import { Rng } from '../src/core/rng';
import type { Heritage, HeritageId } from '../src/data/heritage';
import { AEGEAN, HERITAGES, HERITAGE_LIST, TWO_RIVERS } from '../src/data/heritages';
import type { TechId } from '../src/data/techs';
import { SECTORS, SECTOR_ROOM, UNIT_IDS, rankOf, unitStats, VETERANCY, type Sector, type Stance, type UnitId, type Wing } from '../src/data/units';

/**
 * The battle simulation, held to what the plan asks of it: the same setup
 * gives the same battle; neither end of the field is the lucky one; the
 * counters work; experience, numbers and orders matter without settling
 * things in advance; every battle ends; and a city that grows as expected
 * can climb the ladder of foes its heritage sets in front of it.
 *
 * Every battle here is fought with a fixed seed, so these numbers move only
 * when the rules or the tables do.
 */
type Stances = Record<Wing, Stance>;
type Line = readonly (readonly [UnitId, Sector, number?])[];
const ADVANCE: Stances = { left: 'advance', centre: 'advance', right: 'advance' };
const HOLD: Stances = { left: 'hold', centre: 'hold', right: 'hold' };
const T: HeritageId = 'two-rivers', A: HeritageId = 'aegean';
/** Everything a smith can know by the end of the second epoch. */
const ALL: TechId[] = ['levy', 'slings', 'shields', 'spearwall', 'bow', 'arms', 'warcarts', 'chariots', 'kingship'];

function army(heritage: HeritageId, list: Line, arms: readonly TechId[] = ALL, stances: Stances = ADVANCE, faith = 3, order = 3): ArmySetup {
  const h = HERITAGES[heritage];
  return { heritage, name: h.name, arms, stances, faith, order, squads: list.map(([unit, sector, rank]) => ({ unit, sector, rank: rank ?? 0, men: h.units[unit].stats.men })) };
}

/** One of everything a second-epoch city can field but its guard: three spears in the line, the strong wing on the right. */
const FULL: Line = [['spear', 'left'], ['spear', 'centre'], ['spear', 'centre'], ['shock', 'right'], ['cart', 'right'], ['skirmish', 'skirmish'], ['archer', 'reserve']];

interface Tally {
  /** The share of battles the first army won, counting a draw as half. */
  share: number;
  draws: number;
  /** Seconds, on average. */
  time: number;
  /** Battles nobody had won when the horns were blown. */
  unfinished: number;
}

/** Fight a pairing from both ends of the field on each of `days` days. */
function fight(a: ArmySetup, b: ArmySetup, days = 30): Tally {
  let won = 0, draws = 0, time = 0, unfinished = 0;
  for (let k = 0; k < days; k++) {
    for (const swap of [false, true]) {
      const r = simulate({ seed: 1000 + k * 7919, sides: swap ? [b, a] : [a, b] }).result;
      if (r.winner === -1) draws++;
      else if ((r.winner === 0) !== swap) won++;
      time += r.time;
      if (r.time >= MAX_TIME) unfinished++;
    }
  }
  return { share: (won + draws / 2) / (days * 2), draws, time: time / (days * 2), unfinished };
}

const report: string[] = [];
const note = (label: string, t: Tally): Tally => {
  report.push(`${label.padEnd(44)} ${String(Math.round(t.share * 100)).padStart(3)}%  ${t.time.toFixed(0).padStart(3)} s${t.draws ? `  ${t.draws} drawn` : ''}${t.unfinished ? `  ${t.unfinished} UNFINISHED` : ''}`);
  return t;
};

describe('a battle', () => {
  const setup: BattleSetup = { seed: 77, sides: [army(T, FULL), army(A, FULL)] };

  it('is the same battle whenever the same setup is fought', () => {
    const a = simulate(setup), b = simulate(JSON.parse(JSON.stringify(setup)) as BattleSetup);
    expect(b.events).toEqual(a.events);
    expect(b.result).toEqual(a.result);
    expect(b.frames.length).toBe(a.frames.length);
    for (let f = 0; f < a.frames.length; f++) expect(Array.from(b.frames[f] as Float32Array)).toEqual(Array.from(a.frames[f] as Float32Array));
  });

  it('is a different battle on a different day', () => {
    const a = simulate(setup), b = simulate({ ...setup, seed: 78 });
    expect(b.events).not.toEqual(a.events);
  });

  it('records everything the playback needs', () => {
    const log = simulate(setup);
    expect(log.squads.length).toBe(14);
    expect(log.frameTime).toBeGreaterThan(0);
    // A frame every `frameTime`, from the first horn to the end, and one more for how it was left.
    expect(Math.abs(log.frames.length * log.frameTime - log.result.time)).toBeLessThan(1);
    expect(log.events[0]).toMatchObject({ type: 'phase', phase: 'deploy' });
    expect(log.events[log.events.length - 1]).toMatchObject({ type: 'end', winner: log.result.winner });
    for (const type of ['volley', 'impact', 'rout', 'left'] as const) expect(log.events.some((e) => e.type === type), type).toBe(true);
    for (const phase of ['skirmish', 'clash', 'break', 'pursuit'] as const) expect(log.events.some((e) => e.type === 'phase' && e.phase === phase), phase).toBe(true);
    // The side that faces east starts in the west.
    const first = log.frames[0] as Float32Array;
    log.squads.forEach((q, i) => expect(Math.sign(first[i * FRAME.size + FRAME.x] as number)).toBe(q.side === 0 ? -1 : 1));
  });

  it('leaves the winners cheering and the losers gone', () => {
    const log = simulate(setup);
    const last = log.frames[log.frames.length - 1] as Float32Array;
    expect(log.result.winner).not.toBe(-1);
    log.squads.forEach((q, i) => {
      const state = last[i * FRAME.size + FRAME.state];
      if (q.side === log.result.winner) expect([S.cheer, S.rout, S.off, S.dead]).toContain(state);
      else expect([S.rout, S.off, S.dead]).toContain(state);
    });
  });
});

/** An army nobody would choose: any companies, anywhere they are allowed to stand, at any strength, under any orders. */
function anyArmy(rng: Rng): ArmySetup {
  const h = rng.chance(0.5) ? TWO_RIVERS : AEGEAN;
  const used: Record<Sector, number> = { skirmish: 0, left: 0, centre: 0, right: 0, reserve: 0 };
  const squads: ArmySetup['squads'] = [];
  const want = rng.int(1, 11);
  for (let tries = 0; squads.length < want && tries < 60; tries++) {
    const unit = UNIT_IDS[rng.int(0, UNIT_IDS.length - 1)] as UnitId;
    const sector = SECTORS[rng.int(0, SECTORS.length - 1)] as Sector;
    const full = h.units[unit].stats.men;
    if (used[sector] >= SECTOR_ROOM[sector] || (sector === 'skirmish' && h.units[unit].stats.range === 0 && h.units[unit].stats.parley === 0)) continue;
    used[sector]++;
    squads.push({ unit, sector, rank: rng.int(0, VETERANCY.length - 1), men: Math.max(1, Math.round(full * rng.range(0.25, 1))) });
  }
  const stance = (wing: Wing): Stance => (['advance', 'hold', 'flank'] as const)[rng.int(0, wing === 'centre' ? 1 : 2)] as Stance;
  return { heritage: h.id, name: h.name, squads, stances: { left: stance('left'), centre: stance('centre'), right: stance('right') }, arms: ALL.filter(() => rng.chance(0.6)), faith: rng.range(0, 9), order: rng.range(0, 9) };
}

describe('any battle at all', () => {
  const rng = new Rng(2026);
  const logs: BattleLog[] = [];
  for (let k = 0; k < 150; k++) logs.push(simulate({ seed: rng.int(1, 1e9), sides: [anyArmy(rng), anyArmy(rng)] }));

  it('comes to an end', () => {
    const unfinished = logs.filter((l) => l.result.time >= MAX_TIME).length;
    const drawn = logs.filter((l) => l.result.winner === -1).length;
    report.push(`150 battles between armies nobody would choose: ${unfinished} unfinished, ${drawn} drawn`);
    expect(unfinished).toBeLessThanOrEqual(3);
    expect(drawn).toBeLessThanOrEqual(8);
  });

  it('keeps its books', () => {
    for (const log of logs) {
      const sides = [{ men: 0, standing: 0, dead: 0, wounded: 0 }, { men: 0, standing: 0, dead: 0, wounded: 0 }];
      log.result.squads.forEach((r, i) => {
        const info = log.squads[i] as BattleLog['squads'][number];
        expect(r.men).toBe(info.men);
        expect(r.standing + r.dead + r.wounded).toBe(r.men);
        for (const n of [r.standing, r.dead, r.wounded, r.kills, r.xp]) expect(n).toBeGreaterThanOrEqual(0);
        const s = sides[info.side] as (typeof sides)[number];
        s.men += r.men;
        s.standing += r.standing;
        s.dead += r.dead;
        s.wounded += r.wounded;
      });
      for (const side of [0, 1] as const) expect(log.result.sides[side]).toMatchObject(sides[side] as object);
      // Nobody is killed by more men than fell.
      const fallen = [0, 1].map((side) => sides[side]!.dead + sides[side]!.wounded);
      const kills = [0, 1].map((side) => log.result.squads.reduce((n, r, i) => n + (log.squads[i]!.side === side ? r.kills : 0), 0));
      expect(kills[0]).toBeLessThanOrEqual(fallen[1] as number);
      expect(kills[1]).toBeLessThanOrEqual(fallen[0] as number);
    }
  });

  it('stays on the field and in order', () => {
    for (const log of logs) {
      let before = 0;
      const wrong: string[] = [];
      for (const e of log.events) {
        if (e.t < before) wrong.push(`an event at ${e.t} after one at ${before}`);
        before = e.t;
      }
      log.frames.forEach((frame, f) => {
        for (let i = 0; i < log.squads.length; i++) {
          const o = i * FRAME.size;
          for (let k = 0; k < FRAME.size; k++) if (!Number.isFinite(frame[o + k])) wrong.push(`frame ${f}, company ${i}: number ${k} is ${frame[o + k]}`);
          if (Math.abs(frame[o + FRAME.x] as number) > FIELD.halfX + 1 || Math.abs(frame[o + FRAME.z] as number) > FIELD.halfZ + 1) wrong.push(`frame ${f}: company ${i} is off the field`);
          if ((frame[o + FRAME.men] as number) > log.squads[i]!.men) wrong.push(`frame ${f}: company ${i} has grown`);
          if (f > 0 && (frame[o + FRAME.men] as number) > (log.frames[f - 1]![o + FRAME.men] as number)) wrong.push(`frame ${f}: the dead of company ${i} have got up`);
        }
      });
      expect(wrong.slice(0, 5)).toEqual([]);
    }
  });
});

describe('the field', () => {
  it('favours neither end', () => {
    const lines: [string, Line][] = [
      ['spears', [['spear', 'centre'], ['spear', 'centre']]],
      ['a full army', FULL],
      ['a lopsided army', [['spear', 'left'], ['spear', 'centre'], ['guard', 'centre'], ['shock', 'right'], ['cart', 'right'], ['skirmish', 'skirmish'], ['archer', 'reserve']]],
    ];
    for (const [label, list] of lines) {
      let west = 0, drawn = 0;
      const n = 240;
      for (let k = 0; k < n; k++) {
        const w = simulate({ seed: 977 + k * 15485863, sides: [army(T, list), army(T, list)] }).result.winner;
        if (w === 0) west++;
        else if (w === -1) drawn++;
      }
      report.push(`mirror match, ${label}: west wins ${west} of ${n}, ${drawn} drawn`);
      // Three standard deviations of a fair coin thrown 240 times is 23.
      expect(Math.abs(west + drawn / 2 - n / 2), label).toBeLessThan(24);
    }
  }, 60000);
});

describe('what beats what', () => {
  const one = (unit: UnitId, rank = 0, arms: readonly TechId[] = ALL): ArmySetup => army(T, [[unit, unit === 'skirmish' ? 'skirmish' : 'centre', rank]], arms);

  it('spears stop carts', () => {
    expect(note('cart v spear', fight(one('cart'), one('spear'))).share).toBeLessThan(0.1);
    expect(note('cart v guard', fight(one('cart'), one('guard'))).share).toBeLessThan(0.1);
  });

  it('carts run down whatever only came to throw things', () => {
    expect(note('cart v skirmishers', fight(one('cart'), one('skirmish'))).share).toBeGreaterThan(0.9);
    expect(note('cart v archers', fight(one('cart'), one('archer'))).share).toBeGreaterThan(0.9);
    expect(note('cart v shock troops', fight(one('cart'), one('shock'))).share).toBeGreaterThan(0.75);
  });

  it('shock troops cut through spears', () => {
    const t = note('shock v spear', fight(one('shock'), one('spear')));
    expect(t.share).toBeGreaterThan(0.6);
    expect(t.share).toBeLessThan(0.95);
  });

  it('the guard beats anything on foot', () => {
    expect(note('guard v spear', fight(one('guard'), one('spear'))).share).toBeGreaterThan(0.6);
    expect(note('guard v shock', fight(one('guard'), one('shock'))).share).toBeGreaterThan(0.8);
  });

  it('archers hurt men without shields more than men behind them', () => {
    // Shot at from the far end of the field with nothing else to worry about.
    const shotAt = (unit: UnitId): number => {
      let fallen = 0;
      for (let k = 0; k < 20; k++) {
        const log = simulate({ seed: 300 + k, sides: [army(T, [['archer', 'centre'], ['archer', 'centre']]), army(T, [[unit, 'centre']], ALL, HOLD)] });
        // Count what fell before anyone was within reach.
        const clash = log.events.find((e) => e.type === 'impact')?.t ?? log.result.time;
        const frame = log.frames[Math.max(0, Math.floor(clash / log.frameTime) - 1)] as Float32Array;
        fallen += (log.squads[2]!.men - (frame[2 * FRAME.size + FRAME.men] as number)) / log.squads[2]!.men;
      }
      return fallen / 20;
    };
    const bare = shotAt('shock'), shielded = shotAt('spear');
    report.push(`two companies of archers shooting at one that stands: axemen lose ${Math.round(bare * 100)}% before the clash, shielded spearmen ${Math.round(shielded * 100)}%`);
    expect(bare).toBeGreaterThan(shielded * 1.5);
    expect(bare).toBeGreaterThan(0.2);
  });

  it('shields, the spear wall and bronze each make the levy better', () => {
    const steps: TechId[][] = [['levy'], ['levy', 'shields'], ['levy', 'shields', 'spearwall'], ['levy', 'shields', 'spearwall', 'arms']];
    for (let i = 1; i < steps.length; i++) {
      const t = note(`spearmen with ${steps[i]!.slice(1).join(', ')} v with ${steps[i - 1]!.slice(1).join(', ') || 'nothing'}`, fight(one('spear', 0, steps[i]), one('spear', 0, steps[i - 1])));
      expect(t.share).toBeGreaterThan(0.55);
    }
  });

  it('every kind is worth having in a full army', () => {
    for (const unit of ['spear', 'shock', 'cart', 'skirmish', 'archer'] as const) {
      const k = FULL.findIndex(([u]) => u === unit);
      const t = note(`a full army v one without its ${unit}`, fight(army(T, FULL), army(T, FULL.filter((_, i) => i !== k))));
      expect(t.share, unit).toBeGreaterThan(0.55);
    }
  }, 60000);
});

describe('experience and numbers', () => {
  it('a rank is an edge and not a certainty', () => {
    const t1 = note('seasoned spearmen v recruits', fight(army(T, [['spear', 'centre', 1]]), army(T, [['spear', 'centre']])));
    const t3 = note('elite spearmen v recruits', fight(army(T, [['spear', 'centre', 3]]), army(T, [['spear', 'centre']])));
    expect(t1.share).toBeGreaterThan(0.55);
    expect(t1.share).toBeLessThan(0.92);
    expect(t3.share).toBeGreaterThan(t1.share);
  });

  it('two companies beat one', () => {
    expect(note('two companies of spearmen v one', fight(army(T, [['spear', 'centre'], ['spear', 'centre']]), army(T, [['spear', 'centre']]))).share).toBeGreaterThan(0.95);
  });

  it('ranks add what the tables say they add', () => {
    const def = TWO_RIVERS.units.spear;
    const raw = unitStats(def, () => false, 0), elite = unitStats(def, () => false, 3);
    expect(elite.attack).toBeCloseTo(raw.attack * 1.15);
    expect(elite.morale).toBe(raw.morale + 15);
    expect(VETERANCY.map((v) => rankOf(v.xp))).toEqual([0, 1, 2, 3, 4]);
    expect(rankOf(VETERANCY[1].xp - 0.01)).toBe(0);
  });
});

describe('orders', () => {
  const flankRight: Stances = { ...ADVANCE, right: 'flank' };

  it('standing to receive beats a march round the flank', () => {
    expect(note('hold v flank with the strong wing', fight(army(T, FULL, ALL, HOLD), army(T, FULL, ALL, flankRight))).share).toBeGreaterThan(0.6);
  });

  it('going round with the strong wing is worth trying against a plain advance, and with the weak one is not', () => {
    const strong = note('flank with the strong wing v advance', fight(army(A, FULL, ALL, flankRight), army(A, FULL)));
    const weak = note('flank with the weak wing v advance', fight(army(A, FULL, ALL, { ...ADVANCE, left: 'flank' }), army(A, FULL)));
    expect(strong.share).toBeGreaterThan(0.5);
    expect(weak.share).toBeLessThan(0.45);
    // Two fights of the full trial count: it timed out at five seconds when several chats ran tests at once, so it has the time the other slow ones have.
  }, 60000);

  it('no order wins or loses every time against a plain advance', () => {
    for (const h of [T, A]) {
      for (const [label, st] of [['hold', HOLD], ['flank right', flankRight]] as const) {
        const t = note(`${HERITAGES[h].name}: ${label} v advance`, fight(army(h, FULL, ALL, st), army(h, FULL)));
        expect(t.share, `${h} ${label}`).toBeGreaterThan(0.1);
        expect(t.share, `${h} ${label}`).toBeLessThan(0.97);
        expect(t.unfinished).toBe(0);
      }
    }
    // Four fights of the full trial count: about five seconds on a quiet machine, so it is given the time the other slow ones have.
  }, 60000);
});

describe('the two peoples', () => {
  it('are a match for each other with the same army', () => {
    const t = note('Two Rivers v Middle Sea, full armies', fight(army(T, FULL), army(A, FULL), 40));
    expect(t.share).toBeGreaterThan(0.28);
    expect(t.share).toBeLessThan(0.72);
    const early: Line = [['spear', 'centre'], ['spear', 'centre'], ['skirmish', 'skirmish']];
    const e = note('Two Rivers v Middle Sea, a first-epoch levy', fight(army(T, early, ['levy', 'slings', 'shields']), army(A, early, ['levy', 'slings', 'shields']), 40));
    expect(e.share).toBeGreaterThan(0.28);
    expect(e.share).toBeLessThan(0.72);
  });

  it('fight battles of about a minute', () => {
    const t = fight(army(T, FULL), army(A, FULL));
    expect(t.time).toBeGreaterThan(40);
    expect(t.time).toBeLessThan(120);
  });
});

/**
 * The armies a city can be expected to have as it grows: one company of the
 * levy late in the first epoch, a hundred soldiers with everything late in
 * the second. Each is meant to be a fair match for the foe of the same number.
 */
function stages(h: Heritage): { name: string; army: ArmySetup; men: number }[] {
  const cart: TechId = h.id === 'aegean' ? 'chariots' : 'warcarts';
  const list: [string, TechId[], Line][] = [
    ['one company of the levy', ['levy'], [['spear', 'centre']]],
    ['levy and skirmishers', ['levy', 'slings', 'shields'], [['spear', 'centre', 1], ['skirmish', 'skirmish']]],
    ['two of the levy and skirmishers', ['levy', 'slings', 'shields'], [['spear', 'centre', 1], ['spear', 'centre'], ['skirmish', 'skirmish', 1]]],
    ['a line, skirmishers and archers', ['levy', 'slings', 'shields', 'spearwall', 'bow'], [['spear', 'left', 1], ['spear', 'centre', 2], ['spear', 'centre'], ['skirmish', 'skirmish', 1], ['archer', 'reserve']]],
    ['a line with bronze and shock troops', ['levy', 'slings', 'shields', 'spearwall', 'bow', 'arms'], [['spear', 'left', 2], ['spear', 'centre', 2], ['spear', 'centre', 1], ['shock', 'right'], ['skirmish', 'skirmish', 2], ['skirmish', 'skirmish'], ['archer', 'reserve', 1]]],
    ['everything', ['levy', 'slings', 'shields', 'spearwall', 'bow', 'arms', cart, 'kingship'], [['spear', 'left', 3], ['spear', 'centre', 2], ['guard', 'centre'], ['spear', 'centre', 2], ['shock', 'right', 1], ['cart', 'right'], ['skirmish', 'skirmish', 2], ['archer', 'reserve', 2], ['archer', 'reserve']]],
  ];
  return list.map(([name, arms, line], i) => {
    // A city that has put itself into its army believes and is ruled about as well as any other of its age.
    const temper = foeTemper(i < 3 ? 1 : 2) + (i === 5 ? 1 : 0);
    const a = army(h.id, line, arms, ADVANCE, temper, temper);
    return { name, army: a, men: a.squads.reduce((n, q) => n + q.men, 0) };
  });
}

describe('the ladder of foes', () => {
  for (const h of HERITAGE_LIST) {
    it(`can be climbed by a city of ${h.name}`, () => {
      const st = stages(h);
      expect(h.foeList.length).toBe(st.length);
      const days = 15;
      const win = (mine: ArmySetup, foe: number): number => {
        let won = 0;
        for (let k = 0; k < days; k++) if (simulate({ seed: 4000 + k * 7919, sides: [mine, foeArmy(h.foeList[foe]!)] }).result.winner === 0) won++;
        return won / days;
      };
      report.push('', `${h.name}: the share of battles won by the army a city should have, against each foe in turn`);
      report.push(''.padEnd(38) + h.foeList.map((f) => f.id.padStart(10)).join(''));
      const table = st.map((s) => h.foeList.map((_, f) => win(s.army, f)));
      st.forEach((s, i) => report.push(`${`${s.name} (${s.men})`.padEnd(38)}${table[i]!.map((w) => `${Math.round(w * 100)}%`.padStart(10)).join('')}`));
      for (let i = 0; i < st.length; i++) {
        // A fair match for its own foe: neither hopeless nor a walk.
        expect(table[i]![i], `${st[i]!.name} v ${h.foeList[i]!.name}`).toBeGreaterThanOrEqual(0.3);
        // No match for the next one.
        if (i + 1 < st.length) expect(table[i]![i + 1], `${st[i]!.name} v ${h.foeList[i + 1]!.name}`).toBeLessThanOrEqual(0.25);
        // And well able to deal with the one before.
        if (i > 0) expect(table[i]![i - 1], `${st[i]!.name} v ${h.foeList[i - 1]!.name}`).toBeGreaterThanOrEqual(0.9);
      }
      // A first battle is not a coin toss.
      expect(table[0]![0]).toBeGreaterThanOrEqual(0.6);
    }, 60000);

    it(`sets ${h.name} foes it can describe and arm`, () => {
      const ids = new Set<string>();
      h.foeList.forEach((foe, i) => {
        expect(ids.has(foe.id)).toBe(false);
        ids.add(foe.id);
        expect(foe.name.length).toBeGreaterThan(3);
        expect(foe.text.length).toBeGreaterThan(40);
        if (i > 0) expect(foe.epoch).toBeGreaterThanOrEqual(h.foeList[i - 1]!.epoch);
        if (i > 0) expect(foe.renown).toBeGreaterThan(h.foeList[i - 1]!.renown);
        expect(Object.values(foe.prize).some((n) => (n ?? 0) > 0)).toBe(true);
        const theirs = HERITAGES[foe.heritage];
        for (const tech of foe.arms) expect(theirs.isTech(tech), `${foe.id} ${tech}`).toBe(true);
        const used: Record<Sector, number> = { skirmish: 0, left: 0, centre: 0, right: 0, reserve: 0 };
        for (const [unit, sector] of foe.squads) {
          used[sector]++;
          expect(canStand(theirs.units[unit], sector), `${foe.id} ${unit} in ${sector}`).toBe(true);
          // An army fights with what its smiths know how to make.
          for (const need of theirs.units[unit].needs) if (need !== 'levy' && need !== 'slings') expect(foe.arms, `${foe.id} ${unit}`).toContain(need);
        }
        for (const s of SECTORS) expect(used[s], `${foe.id} ${s}`).toBeLessThanOrEqual(SECTOR_ROOM[s]);
        expect(foe.stances.centre).not.toBe('flank');
        expect(foeArmy(foe).squads.every((q) => q.men > 0 && q.men <= theirs.units[q.unit].stats.men)).toBe(true);
      });
    });
  }
});

describe('the omens', () => {
  it('are the share of days on which the battle would be won', () => {
    const st = stages(TWO_RIVERS);
    const easy: BattleSetup = { seed: 5, sides: [st[5]!.army, foeArmy(TWO_RIVERS.foeList[0]!)] };
    const hopeless: BattleSetup = { seed: 5, sides: [st[0]!.army, foeArmy(TWO_RIVERS.foeList[5]!)] };
    expect(odds(easy)).toBeGreaterThan(0.9);
    expect(odds(hopeless)).toBeLessThan(0.1);
    expect(odds(easy, 6)).toBe(odds(easy, 6));
    const even = odds({ seed: 5, sides: [army(T, FULL), army(T, FULL)] }, 40);
    expect(even).toBeGreaterThan(0.25);
    expect(even).toBeLessThan(0.75);
  });
});

describe('the units', () => {
  for (const h of HERITAGE_LIST) {
    it(`of ${h.name} are all there, named, priced and gated`, () => {
      expect(h.unitList.map((u) => u.id)).toEqual([...UNIT_IDS]);
      const names = new Set<string>();
      for (const u of h.unitList) {
        expect(names.has(u.name)).toBe(false);
        names.add(u.name);
        expect(u.text.length).toBeGreaterThan(40);
        expect(u.needs.length).toBeGreaterThan(0);
        for (const tech of u.needs) expect(h.isTech(tech), `${u.id} needs ${tech}`).toBe(true);
        for (const up of u.upgrades) expect(h.isTech(up.tech), `${u.id} upgrade ${up.tech}`).toBe(true);
        expect(Object.values(u.cost).some((n) => (n ?? 0) > 0)).toBe(true);
        expect(u.drill).toBeGreaterThan(0);
        expect(u.stats.men % u.stats.crew).toBe(0);
        expect((u.stats.range > 0) === (u.missile !== undefined), u.id).toBe(true);
      }
      // The first company a city can raise needs nothing from the second epoch.
      expect(h.units.spear.needs.every((t) => h.techs[t].tier === 1)).toBe(true);
      expect(h.units.skirmish.needs.every((t) => h.techs[t].tier === 1)).toBe(true);
    });
  }
});

it('writes its report', () => {
  if (process.env.EPOCH_REPORT) writeFileSync(`${process.env.EPOCH_REPORT}.battle`, report.join('\n'));
});
