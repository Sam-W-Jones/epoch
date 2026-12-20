import { heritageOf } from '../../data/heritages';
import { unitStats, type Stance, type UnitStats } from '../../data/units';
import { Rng } from '../rng';
import { bodies, deep, frontage } from './formation';
import { FIELD, FRAME, S, type BattleEvent, type BattleLog, type BattleResult, type BattleSetup, type HitSide, type Phase, type SideResult, type SquadInfo, type SquadResult, type SquadState, type Verdict } from './types';

/**
 * The battle simulation.
 *
 * It works in companies, not men. A company has a place, a facing, a number of
 * men, morale, order and fatigue, and one thing it is doing. Battles are
 * decided by morale: a company that has had enough runs, and takes the heart
 * out of its neighbours as it goes.
 *
 * Fixed steps, one seeded generator, no clock and no globals: the same setup
 * gives the same battle.
 */

export const BATTLE_STEP = 0.1;
/** Steps to a recorded frame. */
const FRAME_STEPS = 2;
/** A battle nobody has won by now is broken off. */
export const MAX_TIME = 210;
/** Seconds the log runs on after the last company breaks, for the pursuit. */
const TAIL = 5;

/** Where the lines are drawn, as metres from the middle toward each army's own edge. */
const LINE_X = 25;
const SKIRMISH_X = 17.5;
const RESERVE_X = 32;
/** Seconds the armies stand and look at each other before anyone moves. */
const OPENING = 2.5;

/** A blow reaches this far beyond the front rank. */
const REACH = 0.9;
/** Casualties per fighter per second, between equals. */
const MELEE = 0.02;
/** Casualties per missile, on bare skin in close order. */
const MISSILE = 0.11;
/** Morale lost for losing a man, as a multiple of his share of the company. */
const LOSS = 155;
/** How fast missiles fly, in metres a second. */
export const MISSILE_SPEED = { arrow: 21, javelin: 15, stone: 26 } as const;

interface Sq {
  i: number;
  side: 0 | 1;
  /** +1 for the army that faces east, -1 for the one that faces west. */
  dir: number;
  info: SquadInfo;
  s: UnitStats;
  stance: Stance;
  x: number;
  z: number;
  /** Facing, as a unit vector. */
  hx: number;
  hz: number;
  men: number;
  morale: number;
  /** 1 is a dressed line; it frays with running, fighting and being ridden into. */
  order: number;
  fatigue: number;
  state: SquadState;
  /** What it was doing when this step's blows began. */
  was: SquadState;
  target: number;
  ammo: number;
  reload: number;
  /** Hurt not yet amounting to a man down. */
  wounds: number;
  kills: number;
  /** Metres run in the present charge. */
  ran: number;
  /** Seconds left of the advantage a charge gives, or that standing braced gives. */
  blow: number;
  steady: number;
  /** Standing to receive, and not yet moved. */
  braced: boolean;
  /** Told to hold, or kept in reserve, and not yet let go. */
  waiting: boolean;
  /** Seconds since it was last shot at. */
  quietFire: number;
  /** Seconds since an enemy was near, while running. */
  quiet: number;
  rallied: boolean;
  /** Enemies that have already shaken it by coming in from the side or behind. */
  shaken: number[];
  /** Where it is swinging round by, while it still is. */
  way: { x: number; z: number }[];
  /** Where a cart is pulling back to. */
  wx: number;
  wz: number;
  wheelFor: number;
  /** Seconds it has been hand to hand. */
  fought: number;
  /** How this company happens to fight today, and how the fight is going for it just now. */
  mettle: number;
  surge: number;
  surgeIn: number;
  thinkIn: number;
  width: number;
  depth: number;
  /** In reach of an enemy this step. */
  touching: boolean;
}

const alive = (q: Sq): boolean => q.state !== S.off && q.state !== S.dead;
const active = (q: Sq): boolean => q.state !== S.off && q.state !== S.dead && q.state !== S.rout;
const isCart = (q: Sq): boolean => q.s.crew > 1;
/** Troops that are there to shoot and not to stand. */
const isLight = (q: Sq): boolean => q.s.range > 0;

/** How far a company reaches from its middle in a direction. */
function reach(q: Sq, dx: number, dz: number): number {
  return Math.abs(dx * q.hx + dz * q.hz) * (q.depth / 2) + Math.abs(-dx * q.hz + dz * q.hx) * (q.width / 2);
}

/** Open ground between two companies; negative when they overlap. */
function between(a: Sq, b: Sq): number {
  const dx = b.x - a.x, dz = b.z - a.z;
  const d = Math.hypot(dx, dz) || 1e-6;
  return d - reach(a, dx / d, dz / d) - reach(b, dx / d, dz / d);
}

/** Which side of `e` a blow from `a` lands on. */
function sideHit(a: Sq, e: Sq): HitSide {
  const dx = a.x - e.x, dz = a.z - e.z;
  const d = Math.hypot(dx, dz) || 1e-6;
  const cos = (dx * e.hx + dz * e.hz) / d;
  return cos > 0.42 ? 'front' : cos > -0.5 ? 'flank' : 'rear';
}

export function simulate(setup: BattleSetup): BattleLog {
  const rng = new Rng(setup.seed);
  const squads: Sq[] = [];
  const events: BattleEvent[] = [];
  const frames: Float32Array[] = [];
  const pending: { at: number; to: number; from: number; amount: number }[] = [];
  /** Blows struck this step, all landed together once everyone has struck. */
  const blows: { to: number; from: number; amount: number }[] = [];
  const strike = (e: Sq, amount: number, by: Sq): void => {
    blows.push({ to: e.i, from: by.i, amount });
  };
  let t = 0;

  // ------------------------------------------------------------ deployment
  for (const side of [0, 1] as const) {
    const army = setup.sides[side];
    const heritage = heritageOf(army.heritage);
    const knows = (tech: string): boolean => army.arms.includes(tech);
    const dir = side === 0 ? 1 : -1;
    // Some days an army is better than itself, and some days worse.
    const day = rng.range(0.9, 1.1);
    const place = (list: number[], x: number): void => {
      // Side by side, left to right as the army sees it, with a gap between companies.
      const widths = list.map((k) => squads[k].width);
      const total = widths.reduce((a, b) => a + b, 0) + 2.2 * Math.max(0, list.length - 1);
      let at = -total / 2;
      list.forEach((k, n) => {
        const q = squads[k];
        q.x = -dir * x;
        q.z = dir * (at + widths[n] / 2);
        at += widths[n] + 2.2;
      });
    };
    const bySector: Record<string, number[]> = { skirmish: [], left: [], centre: [], right: [], reserve: [] };
    for (const su of army.squads) {
      if (su.men <= 0) continue;
      const def = heritage.units[su.unit];
      const s = unitStats(def, knows, su.rank);
      const info: SquadInfo = {
        side, unit: su.unit, heritage: army.heritage, name: su.name ?? def.name, rank: su.rank, sector: su.sector, company: su.company,
        men: su.men, full: s.men, morale: s.morale, files: s.files, gap: s.gap, depth: s.depth, crew: s.crew, missile: def.missile, arms: army.arms,
      };
      const wing = su.sector === 'left' || su.sector === 'right' || su.sector === 'centre' ? su.sector : null;
      const stance: Stance = wing ? army.stances[wing] : 'advance';
      const q: Sq = {
        i: squads.length, side, dir, info, s, stance: stance === 'flank' && wing === 'centre' ? 'advance' : stance,
        x: 0, z: 0, hx: dir, hz: 0, men: su.men, morale: s.morale, order: 1, fatigue: 0, state: S.stand, was: S.stand, target: -1,
        ammo: s.ammo, reload: rng.range(0.5, 2), wounds: 0, kills: 0, ran: 0, blow: 0, steady: 0, braced: false,
        waiting: (su.sector === 'reserve' && s.range === 0) || (stance === 'hold' && wing !== null), quietFire: 99, quiet: 0, rallied: false, shaken: [], way: [],
        wx: 0, wz: 0, wheelFor: 0, fought: 0, mettle: day * rng.range(0.87, 1.13), surge: 1, surgeIn: 0, thinkIn: rng.range(0, 0.4), width: frontage(info, su.men), depth: deep(info, su.men), touching: false,
      };
      squads.push(q);
      bySector[su.sector].push(q.i);
    }
    place([...bySector.left, ...bySector.centre, ...bySector.right], LINE_X);
    place(bySector.skirmish, SKIRMISH_X);
    place(bySector.reserve, RESERVE_X);
  }
  const foes = (q: Sq): Sq[] => squads.filter((e) => e.side !== q.side);
  const friends = (q: Sq): Sq[] => squads.filter((e) => e.side === q.side && e !== q);

  // Those told to go round are given the way round.
  for (const q of squads) {
    if (q.stance !== 'flank') continue;
    const theirs = foes(q);
    if (!theirs.length) continue;
    const far = Math.max(...theirs.map((e) => Math.abs(e.z) + e.width / 2));
    const out = (q.info.sector === 'right' ? 1 : -1) * q.dir * Math.min(FIELD.halfZ - 3, Math.max(Math.abs(q.z) + 2, far + 8));
    q.way = [{ x: q.x + q.dir * 12, z: out }, { x: q.dir * (LINE_X - 4), z: out }];
  }

  // -------------------------------------------------------------- helpers
  const phases = new Set<Phase>();
  const phase = (p: Phase): void => {
    if (phases.has(p)) return;
    phases.add(p);
    events.push({ t, type: 'phase', phase: p });
  };

  const resize = (q: Sq): void => {
    q.width = frontage(q.info, q.men);
    q.depth = deep(q.info, q.men);
  };

  /** Hurt a company. Whole men fall; the rest carries over. */
  const hurt = (e: Sq, amount: number, by: Sq | null, weight = 1): void => {
    if (!alive(e) || amount <= 0) return;
    e.wounds += amount;
    while (e.wounds >= 1 && e.men > 0) {
      e.wounds -= 1;
      e.men -= 1;
      if (by) by.kills += 1;
      e.morale -= (LOSS / e.info.men) * weight * rng.range(0.6, 1.4);
    }
    resize(e);
  };

  /** What the sight of others breaking does to each company, summed over a step. */
  const heart: number[] = [];
  const rout = (q: Sq): void => {
    if (!active(q)) return;
    q.state = q.men <= 0 ? S.dead : S.rout;
    q.target = -1;
    q.quiet = 0;
    q.way = [];
    events.push({ t, type: 'rout', squad: q.i });
    phase('break');
    for (const o of squads) {
      if (o === q || !active(o) || Math.hypot(o.x - q.x, o.z - q.z) > 20) continue;
      heart[o.i] += o.side === q.side ? -9 * Math.max(0.4, 1 - 0.13 * o.info.rank) : 6;
    }
  };

  const turn = (q: Sq, dx: number, dz: number, rate: number, dt: number): void => {
    const want = Math.atan2(dz, dx), have = Math.atan2(q.hz, q.hx);
    let d = want - have;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    const a = have + Math.max(-rate * dt, Math.min(rate * dt, d));
    q.hx = Math.cos(a);
    q.hz = Math.sin(a);
  };

  /** Walk toward a point. Carts go where they are pointing; men on foot shuffle. */
  const go = (q: Sq, gx: number, gz: number, speed: number, dt: number, limit = Infinity): number => {
    const dx = gx - q.x, dz = gz - q.z;
    const d = Math.hypot(dx, dz);
    if (d < 0.05) return 0;
    const pace = speed * (1 - 0.25 * q.fatigue);
    const step = Math.min(d, pace * dt, Math.max(0, limit));
    if (isCart(q)) {
      turn(q, dx, dz, 1.9, dt);
      // A cart that is not yet pointing the right way comes round in an arc.
      const facing = (dx * q.hx + dz * q.hz) / d;
      const fwd = step * Math.max(0.35, facing);
      q.x += q.hx * fwd;
      q.z += q.hz * fwd;
      return fwd;
    }
    turn(q, dx, dz, 2.4, dt);
    q.x += (dx / d) * step;
    q.z += (dz / d) * step;
    return step;
  };

  /** The side of a company that lies open, as +1 for its right and -1 for its left, or 0 if neither does. */
  const open = (e: Sq, from: Sq): number => {
    let left = true, right = true;
    for (const o of squads) {
      if (o === e || o.side !== e.side || !active(o) || isLight(o)) continue;
      const dx = o.x - e.x, dz = o.z - e.z;
      const along = dx * e.hx + dz * e.hz, across = -dx * e.hz + dz * e.hx;
      if (Math.abs(along) > 6 || Math.abs(across) > (e.width + o.width) / 2 + 5) continue;
      if (across > 0) right = false;
      else left = false;
    }
    if (left && right) return -(from.x - e.x) * e.hz + (from.z - e.z) * e.hx >= 0 ? 1 : -1;
    return right ? 1 : left ? -1 : 0;
  };

  /** Has this company got round behind the front of the army it is fighting? */
  const round = (e: Sq): boolean => {
    if (isLight(e) || !active(e)) return false;
    let front = -Infinity;
    for (const o of squads) if (o.side !== e.side && active(o) && !isLight(o) && !isCart(o) && o.info.sector !== 'reserve') front = Math.max(front, o.x * o.dir);
    return front > -Infinity && e.x * -e.dir < front - 3;
  };

  /** Men who can stop a cart, standing free to turn and face one. */
  const steady = (e: Sq): boolean => e.s.brace >= 0.4 && e.state !== S.melee && active(e);

  /** The enemy a company would most like to get at. */
  const choose = (q: Sq): number => {
    let best = -1, bestScore = Infinity;
    const going = q.way.length > 0;
    for (const e of squads) {
      if (e.side === q.side || !active(e)) continue;
      let score = Math.hypot(e.x - q.x, e.z - q.z) + 0.6 * Math.abs(e.z - q.z) + rng.next() * 0.01;
      if (isCart(q)) {
        // Light troops are what carts are for, unless they have got in under their own spears.
        if (isLight(e)) score += squads.some((o) => o.side === e.side && o !== e && active(o) && o.s.brace >= 0.4 && between(e, o) < 8) ? 30 : -16;
        // Carts want an open flank, and want nothing to do with the front of a wall of spears.
        // A wall of spears that is not yet fighting will turn to meet them: that is the worst there is.
        if (!isLight(e)) score += steady(e) ? 30 : open(e, q) !== 0 ? (e.state === S.melee ? -10 : -2) : 6;
      } else if (isLight(e) && e.s.run > q.s.run && !isLight(q)) {
        // Heavy feet do not catch light ones.
        score += 14;
      }
      if (going && e.info.sector !== 'centre' && e.info.sector !== 'reserve') score += 22;
      if (q.stance === 'flank' && !going && (e.info.sector === 'centre' || e.state === S.melee)) score -= 10;
      // One enemy does not need the whole line: leave him to whoever is nearer.
      // Once he is fighting, though, a second company on him is how battles are won.
      const mine = Math.hypot(e.x - q.x, e.z - q.z);
      if (q.info.sector === 'reserve' && round(e)) score -= 25;
      if (e.state === S.melee) score -= q.info.sector === 'reserve' ? 8 : 0;
      else for (const o of squads) {
        if (o.side === q.side && o !== q && active(o) && !isLight(o) && o.target === e.i && Math.hypot(e.x - o.x, e.z - o.z) < mine) score += 9;
      }
      if (score < bestScore) {
        bestScore = score;
        best = e.i;
      }
    }
    return best;
  };

  /** Someone to shoot at, in range. */
  const mark = (q: Sq): number => {
    let best = -1, bestScore = Infinity;
    for (const e of squads) {
      if (e.side === q.side || !active(e)) continue;
      const d = Math.hypot(e.x - q.x, e.z - q.z);
      if (d > q.s.range) continue;
      const score = d * 0.4 + e.s.armour * 9 + (e.state === S.melee ? 14 : 0) + (e.s.loose ? 8 : 0);
      if (score < bestScore) {
        bestScore = score;
        best = e.i;
      }
    }
    return best;
  };

  /** Heavy troops close enough to a light company that it ought to be elsewhere. */
  const threat = (q: Sq): Sq | null => {
    if (q.s.evade <= 0) return null;
    let worst: Sq | null = null, near = q.s.evade;
    for (const e of squads) {
      if (e.side === q.side || !active(e) || e.s.loose || e.info.unit === 'archer') continue;
      const gap = between(q, e);
      if (gap < near) {
        near = gap;
        worst = e;
      }
    }
    return worst;
  };

  const record = (): void => {
    const f = new Float32Array(squads.length * FRAME.size);
    for (const q of squads) {
      const o = q.i * FRAME.size;
      f[o + FRAME.x] = q.x;
      f[o + FRAME.z] = q.z;
      f[o + FRAME.heading] = Math.atan2(q.hz, q.hx);
      f[o + FRAME.men] = q.men;
      f[o + FRAME.morale] = Math.max(0, q.morale);
      f[o + FRAME.state] = q.state;
      f[o + FRAME.target] = q.target;
    }
    frames.push(f);
  };

  // ---------------------------------------------------------------- the loop
  const dt = BATTLE_STEP;
  // Whoever is first in a list acts first. Taking the list from either end by
  // the toss of a coin keeps that from favouring either army.
  // Either way each army goes through its own companies in the same order, so the two are mirror images.
  const forward = squads, backward = [...squads.filter((q) => q.side === 1), ...squads.filter((q) => q.side === 0)];
  const moved = new Float64Array(squads.length * 4);
  let winner: 0 | 1 | -1 = -1;
  let endAt = Infinity, decided = false;
  phase('deploy');
  record();

  for (let stepNo = 1; t < MAX_TIME; stepNo++) {
    t = stepNo * dt;
    const each = rng.chance(0.5) ? forward : backward;

    // Missiles in the air come down.
    for (let k = pending.length - 1; k >= 0; k--) {
      const p = pending[k];
      if (p.at > t) continue;
      pending.splice(k, 1);
      const e = squads[p.to];
      if (!alive(e)) continue;
      e.quietFire = 0;
      hurt(e, p.amount, squads[p.from], 1.15);
    }

    // What each company means to do.
    for (const q of each) {
      q.touching = false;
      q.blow = Math.max(0, q.blow - dt);
      q.steady = Math.max(0, q.steady - dt);
      q.quietFire += dt;
      q.reload -= dt;
      q.surgeIn -= dt;
      if (q.surgeIn <= 0) {
        q.surge = rng.range(0.7, 1.3);
        q.surgeIn = rng.range(2.5, 4.5);
      }
      if (!active(q)) continue;
      q.thinkIn -= dt;
      if (decided) continue;

      // A company kept back is let go when it is needed.
      if (q.waiting && t > 2) {
        const hard = friends(q).some((o) => o.info.sector !== 'reserve' && o.info.sector !== 'skirmish' && (o.state === S.rout || o.fought > 1));
        const close = q.info.sector === 'reserve' && foes(q).some((e) => active(e) && !e.s.loose && (between(q, e) < 13 || (round(e) && Math.hypot(e.x - q.x, e.z - q.z) < 45)));
        const late = t > (q.info.sector === 'reserve' ? 32 : 42);
        // Word runs down a standing line from wherever it is struck, a company at a time.
        const beside = q.info.sector !== 'reserve' && friends(q).some((o) => o.fought > 4 && Math.hypot(o.x - q.x, o.z - q.z) < 14);
        if (close || late || (q.info.sector === 'reserve' ? hard : beside)) {
          q.waiting = false;
          q.thinkIn = 0;
        }
      }

      if (q.thinkIn > 0 && q.target >= 0 && active(squads[q.target])) continue;
      q.thinkIn = 0.4;
      q.target = choose(q);
    }

    // Movement.
    const hasHeavy = [0, 1].map((side) => squads.some((q) => q.side === side && active(q) && !isLight(q)));
    const pace = [0, 1].map((side) => Math.min(...squads.filter((q) => q.side === side && active(q) && !isCart(q) && !isLight(q) && q.info.sector !== 'reserve').map((q) => q.s.speed), 9));
    // Everyone moves at once: each company steps from where the others stood
    // when the step began, and only then does anyone arrive.
    const move = (q: Sq): void => {
      if (!alive(q)) return;

      if (q.state === S.rout) {
        // Running: for the edge of the field, by the shortest way that is not through the enemy.
        const away = Math.max(-1, Math.min(1, q.z / FIELD.halfZ)) * 0.25;
        q.hx = -q.dir;
        q.hz = away;
        const n = Math.hypot(q.hx, q.hz);
        q.hx /= n;
        q.hz /= n;
        q.x += q.hx * q.s.run * 1.12 * dt;
        q.z = Math.max(-FIELD.halfZ + 1, Math.min(FIELD.halfZ - 1, q.z + q.hz * q.s.run * 1.12 * dt));
        const near = foes(q).some((e) => active(e) && Math.hypot(e.x - q.x, e.z - q.z) < 16);
        q.quiet = near ? 0 : q.quiet + dt;
        if (Math.abs(q.x) > FIELD.halfX - 1) {
          q.state = S.off;
          events.push({ t, type: 'left', squad: q.i });
        } else if (!decided && !q.rallied && q.quiet > 3 && (q.info.rank >= 2 || q.info.unit === 'guard') && q.men >= q.info.men * 0.35) {
          q.rallied = true;
          q.state = S.stand;
          q.morale = q.info.morale * 0.4;
          q.hx = q.dir;
          q.hz = 0;
          q.thinkIn = 0;
          events.push({ t, type: 'rally', squad: q.i });
        }
        return;
      }
      if (decided) {
        // The field is won: the winners stop where they are, save for those who can catch a running man.
        const prey = isCart(q) || q.s.loose ? squads.filter((e) => e.side !== q.side && e.state === S.rout).sort((a, b) => Math.hypot(a.x - q.x, a.z - q.z) - Math.hypot(b.x - q.x, b.z - q.z))[0] : undefined;
        if (prey && Math.hypot(prey.x - q.x, prey.z - q.z) < 30 && between(q, prey) > REACH * 0.5) {
          go(q, prey.x, prey.z, q.s.run, dt, between(q, prey));
          q.state = S.charge;
        } else {
          q.state = S.stand;
        }
        return;
      }

      const target = q.target >= 0 && t > OPENING ? squads[q.target] : null;
      if (!target) {
        q.state = S.stand;
        return;
      }
      const gap = between(q, target);

      // A cart that has struck pulls clear and comes round again.
      if (q.state === S.wheel) {
        q.wheelFor -= dt;
        go(q, q.wx, q.wz, q.s.run * 0.85, dt);
        q.order = Math.min(1, q.order + 0.12 * dt);
        if (q.wheelFor <= 0 || Math.hypot(q.wx - q.x, q.wz - q.z) < 1.5) {
          const crowded = q.wheelFor > -4 && foes(q).some((e) => active(e) && between(q, e) < 9);
          if (crowded) {
            q.wx = q.x - q.dir * 8;
            q.wz = q.z;
          } else {
            q.state = S.march;
            q.thinkIn = 0;
          }
        }
        return;
      }

      // Light troops: get out from under, or shoot, or close to where they can.
      if (isLight(q)) {
        const danger = threat(q);
        if (danger && between(q, danger) > REACH) {
          const ax = q.x - danger.x, az = q.z - danger.z;
          const ad = Math.hypot(ax, az) || 1;
          go(q, q.x + (ax / ad) * 4 - q.dir * 9, q.z + (az / ad) * 4, q.s.run, dt);
          q.state = S.evade;
          q.fatigue = Math.min(1, q.fatigue + 0.012 * dt);
          q.waiting = false;
          return;
        }
        if (q.ammo > 0) {
          const m = mark(q);
          if (m >= 0) {
            const e = squads[m];
            turn(q, e.x - q.x, e.z - q.z, 3, dt);
            q.state = S.shoot;
            q.order = Math.min(1, q.order + 0.1 * dt);
            if (q.reload <= 0 && gap > REACH) {
              const d = Math.hypot(e.x - q.x, e.z - q.z);
              const kind = q.info.missile ?? 'arrow';
              const flight = Math.max(0.5, d / MISSILE_SPEED[kind]) * (kind === 'arrow' ? 1.25 : 1);
              const amount = q.men * q.s.shot * MISSILE / e.s.armour * (e.s.loose ? 0.5 : 1) * (e.state === S.melee ? 0.6 : 1) * rng.range(0.5, 1.5);
              pending.push({ at: t + flight, to: e.i, from: q.i, amount });
              events.push({ t, type: 'volley', from: q.i, to: e.i, kind, n: q.men, flight });
              q.ammo -= 1;
              q.reload = q.s.reload * rng.range(0.9, 1.12);
              phase('skirmish');
            }
            return;
          }
          if (q.waiting) {
            q.state = S.stand;
            return;
          }
          // Close to where a missile will carry, and no nearer.
          const d = Math.hypot(target.x - q.x, target.z - q.z);
          go(q, target.x, target.z, q.s.speed, dt, d - q.s.range * 0.86);
          q.state = S.march;
          return;
        }
        // Nothing left to throw: fall back behind the line and fight only if caught,
        // unless there is nothing heavy left over there to be afraid of.
        if (gap > REACH && hasHeavy[1 - q.side]) {
          const home = -q.dir * (LINE_X + 7);
          if ((q.x - home) * q.dir > 1) {
            go(q, home, q.z, q.s.speed, dt);
            q.state = S.march;
          } else {
            turn(q, q.dir, 0, 3, dt);
            q.state = S.stand;
          }
          return;
        }
      }

      if (q.waiting) {
        turn(q, target.x - q.x, target.z - q.z, 1.2, dt);
        q.state = S.stand;
        q.braced = true;
        q.order = Math.min(1, q.order + 0.1 * dt);
        q.fatigue = Math.max(0, q.fatigue - 0.01 * dt);
        return;
      }

      // Going round: by the way round, unless something gets in the way.
      if (q.way.length) {
        const blocked = foes(q).some((e) => active(e) && between(q, e) < 6);
        const w = q.way[0];
        if (blocked) q.way = [];
        else {
          go(q, w.x, w.z, isCart(q) ? q.s.run * 0.8 : q.s.speed * 1.15, dt);
          q.state = S.march;
          // The long way round is hard on wind and on dressing.
          q.fatigue = Math.min(1, q.fatigue + 0.016 * dt);
          q.order = Math.max(0.7, q.order - 0.012 * dt);
          if (Math.hypot(w.x - q.x, w.z - q.z) < 2.5) {
            q.way.shift();
            q.thinkIn = 0;
          }
          return;
        }
      }

      // Men who can stop a cart plant their spears when one comes at them, and let it come.
      const coming = (e: Sq): boolean => isCart(e) && active(e) && e.target === q.i && (e.state === S.charge || e.state === S.march) && between(q, e) < 18;
      if (q.s.brace >= 0.4 && gap > REACH && foes(q).some(coming)) {
        const e = foes(q).filter(coming).sort((a, b) => between(q, a) - between(q, b))[0];
        turn(q, e.x - q.x, e.z - q.z, 1.6, dt);
        q.state = S.stand;
        q.braced = true;
        return;
      }

      // Carts do not drive at spears that are ready for them: they keep level with
      // their own line and wait for the lines to meet, or for the day to grow old.
      if (isCart(q) && steady(target) && t < 60 && gap > REACH) {
        const level = squads.filter((o) => o.side === q.side && active(o) && !isCart(o) && !isLight(o) && o.info.sector !== 'reserve');
        const front = level.length ? Math.max(...level.map((o) => o.x * q.dir)) : -LINE_X;
        if (q.x * q.dir < front - 2 && gap > 22) go(q, q.dir * front, q.z, pace[q.side], dt);
        else turn(q, target.x - q.x, target.z - q.z, 1.5, dt);
        q.state = q.x * q.dir < front - 2 && gap > 22 ? S.march : S.stand;
        q.order = Math.min(1, q.order + 0.08 * dt);
        return;
      }

      if (isCart(q) && !isLight(target) && active(target) && gap > 5) {
        const sideOpen = open(target, q);
        const dx = q.x - target.x, dz = q.z - target.z;
        const d = Math.hypot(dx, dz) || 1;
        const ahead = (dx * target.hx + dz * target.hz) / d;
        if (sideOpen !== 0 && ahead > 0.25) {
          // Still in front of them: make for a point out beyond the open end of their line and a little behind it.
          const out = target.width / 2 + q.width / 2 + 7;
          go(q, target.x - target.hz * sideOpen * out - target.hx * 3, target.z + target.hx * sideOpen * out - target.hz * 3, q.s.run * 0.8, dt);
          q.state = S.march;
          q.order = Math.min(1, q.order + 0.06 * dt);
          return;
        }
      }

      if (gap <= REACH) {
        // Hand to hand.
        turn(q, target.x - q.x, target.z - q.z, 0.9, dt);
        return;
      }
      const chargeAt = isCart(q) ? 24 : 9;
      if (gap <= chargeAt) {
        const moved = go(q, target.x, target.z, q.s.run, dt, gap - REACH * 0.5);
        if (q.state !== S.charge) q.ran = 0;
        q.ran += moved;
        q.state = S.charge;
        q.braced = false;
        q.order = Math.max(0.6, q.order - 0.035 * dt);
        q.fatigue = Math.min(1, q.fatigue + 0.02 * dt);
      } else {
        // A line goes forward at the pace of its slowest company, so that it arrives as a line.
        const inLine = !isCart(q) && q.info.sector !== 'reserve' && q.info.sector !== 'skirmish' && q.stance !== 'flank';
        go(q, target.x, target.z, inLine ? Math.min(q.s.speed, pace[q.side]) : q.s.speed, dt);
        q.state = S.march;
        q.braced = false;
        q.order = Math.min(1, q.order + 0.06 * dt);
      }
    };
    for (const q of each) {
      const ox = q.x, oz = q.z, ohx = q.hx, ohz = q.hz;
      move(q);
      moved[q.i * 4] = q.x;
      moved[q.i * 4 + 1] = q.z;
      moved[q.i * 4 + 2] = q.hx;
      moved[q.i * 4 + 3] = q.hz;
      q.x = ox;
      q.z = oz;
      q.hx = ohx;
      q.hz = ohz;
    }
    for (const q of squads) {
      q.x = moved[q.i * 4];
      q.z = moved[q.i * 4 + 1];
      q.hx = moved[q.i * 4 + 2];
      q.hz = moved[q.i * 4 + 3];
      // Nobody but the beaten leaves the field.
      if (q.state !== S.rout) {
        q.x = Math.max(-FIELD.halfX + 3, Math.min(FIELD.halfX - 3, q.x));
        q.z = Math.max(-FIELD.halfZ + 2, Math.min(FIELD.halfZ - 2, q.z));
      }
    }

    // Companies of one army do not stand in each other.
    for (let a = 0; a < each.length; a++) {
      const p = each[a];
      if (!active(p) || p.s.loose || p.state === S.wheel || p.state === S.evade) continue;
      for (let b = a + 1; b < each.length; b++) {
        const o = each[b];
        if (o.side !== p.side || !active(o) || o.s.loose || o.state === S.wheel || o.state === S.evade) continue;
        const dx = o.x - p.x, dz = o.z - p.z;
        const d = Math.hypot(dx, dz) || 1e-3;
        const min = (p.width + o.width) * 0.42;
        if (d >= min) continue;
        const push = Math.min(1.6 * dt, (min - d) / 2);
        // Sideways for preference, so that lines stay lines.
        const sz = dz === 0 ? (a % 2 ? 1 : -1) : Math.sign(dz);
        if (p.state !== S.melee) p.z -= sz * push;
        if (o.state !== S.melee) o.z += sz * push;
      }
    }

    // Blows.
    for (const q of squads) q.was = q.state;
    for (const q of each) {
      if (!active(q) || q.state === S.wheel) continue;
      // Whom it is fighting: the one it was going for if it has reached him, or whoever is on it.
      let e = q.target >= 0 && alive(squads[q.target]) && between(q, squads[q.target]) <= REACH ? squads[q.target] : null;
      if (!e) {
        let near = REACH;
        for (const o of squads) {
          if (o.side === q.side || !alive(o)) continue;
          const g = between(q, o);
          if (g <= near && (active(o) || !e)) {
            near = g;
            e = o;
          }
        }
        if (e && active(e) && !decided) q.target = e.i;
      }
      if (!e) {
        if (q.state === S.melee) q.state = S.stand;
        q.fought = 0;
        continue;
      }
      q.touching = true;
      e.touching = true;
      const where = sideHit(q, e);
      const frontal = where === 'front';
      const first = q.was === S.charge && q.ran >= 3;

      if (first) {
        events.push({ t, type: 'impact', from: q.i, to: e.i, side: where, cart: isCart(q) });
        if (!isLight(q) || !isLight(e)) phase('clash');
        const standing = active(e) && frontal && e.was !== S.charge && e.was !== S.evade && e.was !== S.wheel;
        if (isCart(q)) {
          const carts = bodies(q.info, q.men);
          const turned = standing ? Math.min(0.95, e.s.brace * e.order * (e.braced ? 1.2 : 1)) : 0;
          // Carts do not ride each other down: they pass, and the crews trade blows.
          strike(e, q.s.impact * carts * (1 - turned) * (isCart(e) ? 0.2 : 1) * rng.range(0.75, 1.25), q);
          strike(q, turned * carts * 0.8 * rng.range(0.6, 1.4) * ((e.s.vs.cart ?? 1) / 1.3), e);
          e.order = Math.max(0.3, e.order - 0.45 * (1 - turned));
          e.morale -= 14 * (1 - turned);
          q.morale -= 10 * turned;
          q.order = Math.max(0.4, q.order - 0.3);
        } else {
          // Only a wall of spears, set and waiting, takes the sting out of a charge.
          const met = standing && e.braced && e.s.brace >= 0.4;
          q.blow = met ? 0 : 2.5;
          if (met) e.steady = 2.5;
          else e.order = Math.max(0.4, e.order - 0.15);
        }
      }
      // Coming in from the side or behind shakes a company, once for each enemy that does it.
      if (!frontal && active(e) && !e.shaken.includes(q.i)) {
        e.shaken.push(q.i);
        e.morale -= (where === 'rear' ? 18 : 10) * (e.was === S.melee ? 1.3 : 1);
      }

      if (first) q.ran = 0;
      if (isCart(q) && (first || q.fought > 1.5) && active(e)) {
        // Pull clear, back toward its own side and wide of the fight.
        // Away from whatever it struck; if that was dead ahead, toward the open end of the field.
        const out = Math.abs(q.z - e.z) > 0.5 ? Math.sign(q.z - e.z) : Math.abs(q.z) > 0.5 ? Math.sign(q.z) : rng.sign();
        q.wx = q.x - q.dir * 15;
        q.wz = Math.max(-FIELD.halfZ + 3, Math.min(FIELD.halfZ - 3, q.z + out * 7));
        q.wheelFor = 6;
        q.state = S.wheel;
        q.fought = 0;
        continue;
      }

      // A longer line laps round the end of a shorter one, by a man.
      const front = Math.min(bodies(q.info, q.men), Math.min(q.info.files, bodies(e.info, e.men) + 1));
      const fighters = Math.min(q.men, front * 1.4 * q.s.crew);
      const push = q.mettle * q.surge * (1 - 0.3 * q.fatigue) * (q.blow > 0 ? q.s.charge : 1) * (q.s.vs[e.info.unit] ?? 1) * (where === 'front' ? 1 : where === 'flank' ? 1.5 : 2);
      const guard = (0.7 + 0.3 * e.order) * (active(e) ? 1 : 0.35) * (e.steady > 0 && frontal ? 1.1 : 1);
      strike(e, fighters * MELEE * ((q.s.attack * push) / (e.s.defence * guard)) * dt, q);
      if (!active(e)) continue;
      q.state = S.melee;
      q.waiting = false;
      q.ran = 0;
      q.fought += dt;
      q.order = Math.max(0.5, q.order - 0.02 * dt);
      q.fatigue = Math.min(1, q.fatigue + 0.012 * dt);
      if (!frontal) e.morale -= 2 * dt;
    }

    for (const b of blows) hurt(squads[b.to], b.amount, squads[b.from]);
    blows.length = 0;

    // Heart.
    const broken: Sq[] = [];
    const hasLine = [0, 1].map((side) => squads.some((q) => q.side === side && active(q) && !isLight(q)));
    for (const q of squads) {
      if (!active(q)) continue;
      if (!q.touching && q.quietFire > 3) q.morale = Math.min(q.info.morale, q.morale + 1.5 * dt);
      if (!q.touching && q.state !== S.charge && q.state !== S.evade) q.fatigue = Math.max(0, q.fatigue - 0.008 * dt);
      // With the line gone, those who only came to throw things do not stay.
      if (!hasLine[q.side] && hasLine[1 - q.side] && isLight(q)) q.morale -= 4 * dt;
      if (q.morale <= 0 || q.men <= Math.ceil(q.info.men * 0.2)) broken.push(q);
    }
    for (const q of squads) heart[q.i] = 0;
    for (const q of broken) rout(q);
    for (const q of squads) if (heart[q.i] !== 0) q.morale = Math.min(q.info.morale, q.morale + heart[q.i]);

    // Is it over?
    if (!decided) {
      const left = [0, 1].map((side) => squads.some((q) => q.side === side && active(q)));
      if (!left[0] || !left[1]) {
        decided = true;
        winner = left[0] ? 0 : left[1] ? 1 : -1;
        endAt = t + TAIL;
        phase('pursuit');
      }
    }
    if (stepNo % FRAME_STEPS === 0) record();
    if (t >= endAt) break;
  }

  events.push({ t, type: 'end', winner });
  if (winner >= 0) for (const q of squads) if (q.side === winner && active(q)) q.state = S.cheer;
  record();

  return {
    setup,
    squads: squads.map((q) => q.info),
    frameTime: BATTLE_STEP * FRAME_STEPS,
    frames,
    events,
    result: aftermath(squads, winner, t, rng),
  };
}

/** XP for having been there, for each casualty inflicted, and for winning. */
const XP = { fought: 4, kill: 0.5, won: 4 } as const;

function aftermath(squads: Sq[], winner: 0 | 1 | -1, time: number, rng: Rng): BattleResult {
  const sides: [SideResult, SideResult] = [
    { men: 0, standing: 0, dead: 0, wounded: 0, routed: 0 },
    { men: 0, standing: 0, dead: 0, wounded: 0, routed: 0 },
  ];
  const results: SquadResult[] = squads.map((q) => {
    const fallen = q.info.men - q.men;
    // Whoever holds the field gets its wounded back; the beaten leave theirs.
    const saved = winner === q.side ? 0.55 : winner === -1 ? 0.4 : 0.28;
    let wounded = 0;
    for (let k = 0; k < fallen; k++) if (rng.chance(saved)) wounded += 1;
    const routed = q.state === S.rout || q.state === S.off || q.state === S.dead;
    const xp = XP.fought + q.kills * XP.kill + (winner === q.side ? XP.won : 0);
    const s = sides[q.side];
    s.men += q.info.men;
    s.standing += q.men;
    s.dead += fallen - wounded;
    s.wounded += wounded;
    if (routed) s.routed += 1;
    return { men: q.info.men, standing: q.men, dead: fallen - wounded, wounded, kills: q.kills, routed, xp };
  });
  let verdict: Verdict = 'draw';
  if (winner >= 0) {
    const w = sides[winner as 0 | 1];
    const lost = w.men > 0 ? (w.dead + w.wounded) / w.men : 0;
    verdict = lost < 0.12 ? 'crushing' : lost < 0.28 ? 'clear' : lost < 0.45 ? 'hard' : 'pyrrhic';
  }
  return { winner, verdict, time, squads: results, sides };
}

/** The share of battles side 0 wins, over a number of different days. */
export function odds(setup: BattleSetup, trials = 12): number {
  let won = 0;
  for (let k = 0; k < trials; k++) {
    const r = simulate({ ...setup, seed: (setup.seed ^ Math.imul(k + 1, 0x9e3779b1)) >>> 0 }).result;
    won += r.winner === 0 ? 1 : r.winner === -1 ? 0.5 : 0;
  }
  return won / trials;
}
