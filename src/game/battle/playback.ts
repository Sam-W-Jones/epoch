import { Color, DynamicDrawUsage, Group, InstancedMesh, Matrix4, MeshBasicMaterial, PlaneGeometry } from 'three';
import { bodies, deep, frontage, slot } from '../../core/battle/formation';
import { FRAME, S, type BattleEvent, type BattleLog, type SquadInfo } from '../../core/battle/types';
import { Rng } from '../../core/rng';
import type { HeritageId } from '../../data/heritage';
import type { MissileKind } from '../../data/units';
import { Geo, Surf } from '../../kit/geo';
import { createKitMaterial, type KitMaterial } from '../../kit/material';
import { Pal, blend, tint } from '../../kit/palette';
import { CartRig, LOOSE_AT, LOOSE_TIME, StandardRig, Warband, type Cart, type SideColours, type Soldier, type Standard, type WarClip, type WarKit } from '../../kit/warband';
import type { Particles } from '../../render/particles';

/**
 * A battle played back.
 *
 * The log says where each company stood five times a second, how many men it
 * had, and what it was doing. This turns that into men: who stands where in
 * the ranks, who falls and when, who steps up to fill his place. Everything
 * that matters is worked out from the log before the first frame, so the
 * battle can be shown at any moment of its length and run at any speed, and
 * shows the same thing every time.
 */

/** The two armies' colours: the city's own men in blue, whoever they are fighting in red. */
export const SIDE_COLOURS: readonly [SideColours, SideColours] = [
  { main: new Color(0x2f5fb4), dark: new Color(0x1d3a78), pale: new Color(0xa9bfe6) },
  { main: new Color(0xb53d2c), dark: new Color(0x76231a), pale: new Color(0xe8b3a4) },
];

/** The colour of a hymn, when it has to have one. */
const VOICE = new Color(0xffe9a8);

/** What is known about a company at one moment. */
export interface Sample {
  x: number;
  z: number;
  /** The way it faces, as a unit vector. */
  hx: number;
  hz: number;
  men: number;
  morale: number;
  state: number;
  target: number;
  /** Living figures: men on foot, or vehicles. */
  count: number;
  /** Seconds since it broke, or -1 if it has not. */
  broken: number;
  /** Seconds since it knelt, or -1 if it has not. */
  knelt: number;
  /** Someone is coming at it at the run. */
  threatened: boolean;
}

/** One company through the whole battle. */
interface Track {
  i: number;
  info: SquadInfo;
  /** Figures at the start. */
  n: number;
  /** Living figures in each frame. */
  count: Uint16Array;
  /** When the rout it is in began, for each frame; -1 when it is not running. */
  broke: Float32Array;
  /** When it knelt, for each frame; -1 when it has not. */
  knelt: Float32Array;
  threatened: Uint8Array;
  /** When each figure falls: Infinity if it never does. */
  death: Float32Array;
  /** The slot it fell from, and how many stood in the ranks at the time. */
  deathSlot: Uint16Array;
  deathCount: Uint16Array;
  /** Each figure's place in the ranks as it changes: pairs of frame and slot. */
  moves: number[][];
  /** When it looses, if it has anything to loose. */
  volleys: number[];
  /** How much its men wander from their places. */
  loose: number;
}

interface Figure {
  track: Track;
  k: number;
  /** One man, or the two aboard a vehicle. */
  men: Soldier[];
  cart: Cart | null;
  x: number;
  z: number;
  yaw: number;
  /** His own place a little off the mark, and where he ends up when the company scatters. */
  jx: number;
  jz: number;
  sx: number;
  sz: number;
  phase: number;
  /** Where he went down, once he has. */
  fell: { x: number; z: number; yaw: number } | null;
}

interface Missile {
  kind: MissileKind;
  t0: number;
  flight: number;
  x0: number;
  y0: number;
  z0: number;
  x1: number;
  z1: number;
  /** How high it climbs. */
  arc: number;
  /** Its slot in its kind's mesh. */
  slot: number;
  /** How it sticks in the ground. */
  lean: number;
}

const STRIDE_WALK = 4.1, STRIDE_RUN = 2.7;
const _s = { fwd: 0, right: 0 };
const _p = { x: 0, y: 0, z: 0 };
const _m = new Matrix4(), _r = new Matrix4();
const _zero = new Matrix4().makeScale(0, 0, 0);

export class Playback {
  readonly group = new Group();
  /** Seconds from the first horn to the end of the log. */
  readonly duration: number;
  /** When the battle was decided, if it was: the moment worth slowing down for. */
  readonly decisive: number;
  time = 0;
  /** How hard the ground is shaking, 0 to 1. */
  shake = 0;
  /** A clock that runs whether or not the battle does: men breathe and cheer by it. */
  private clock = 0;

  private readonly log: BattleLog;
  private readonly tracks: Track[];
  private readonly figures: Figure[] = [];
  private readonly band: Warband;
  private readonly carts = new Map<HeritageId, CartRig>();
  private readonly flags = new Map<HeritageId, StandardRig>();
  private readonly standards: Standard[] = [];
  private readonly missiles: Missile[] = [];
  private readonly missileMesh: Record<MissileKind, InstancedMesh>;
  private readonly shadows: InstancedMesh;
  private readonly samples: Sample[];
  private readonly dust: Color[];
  /** The colour of each side's singing: gold, with a little of the army in it. */
  private readonly voices = SIDE_COLOURS.map((c) => VOICE.clone().lerp(c.pale, 0.35));
  private readonly rng = new Rng(77);
  private cursor = 0;
  private dustClock = 0;

  /**
   * @param km what everyone and everything on the field is drawn with: the
   *   field's own, never the city's shared kit material, which the field's
   *   stage would otherwise free when it goes. A new one if none is given.
   */
  constructor(log: BattleLog, kits: Readonly<Record<HeritageId, WarKit>>, private readonly particles: Particles, km: KitMaterial = createKitMaterial()) {
    this.log = log;
    this.band = new Warband(km);
    this.duration = (log.frames.length - 1) * log.frameTime;
    const turn = log.events.find((e) => e.type === 'phase' && (e.phase === 'break' || e.phase === 'kneel' || e.phase === 'terms'));
    this.decisive = turn ? turn.t : -1;
    const rng = new Rng((log.setup.seed ^ 0x5eed1e55) >>> 0);
    this.tracks = log.squads.map((_, i) => buildTrack(log, i, rng.fork(i + 1)));
    this.samples = log.squads.map(() => ({ x: 0, z: 0, hx: 1, hz: 0, men: 0, morale: 0, state: 0, target: -1, count: 0, broken: -1, knelt: -1, threatened: false }));
    this.dust = log.squads.map((q) => kits[q.heritage].dust);

    // Carts and standards: one rig for each people on the field.
    const cartsOf = new Map<HeritageId, number>(), flagsOf = new Map<HeritageId, number>();
    for (const tr of this.tracks) {
      flagsOf.set(tr.info.heritage, (flagsOf.get(tr.info.heritage) ?? 0) + 1);
      if (tr.info.crew > 1) cartsOf.set(tr.info.heritage, (cartsOf.get(tr.info.heritage) ?? 0) + tr.n);
    }
    for (const [h, n] of cartsOf) {
      const rig = new CartRig(kits[h].cart, n, km);
      this.carts.set(h, rig);
      this.group.add(rig.group);
    }
    for (const [h, n] of flagsOf) {
      const rig = new StandardRig(kits[h].standard, n, km);
      this.flags.set(h, rig);
      this.group.add(rig.group);
    }

    for (const tr of this.tracks) {
      const { info } = tr;
      const kit = kits[info.heritage], side = SIDE_COLOURS[info.side];
      const knows = (tech: string): boolean => info.arms.includes(tech);
      const own = rng.fork(1000 + tr.i);
      this.standards.push((this.flags.get(info.heritage) as StandardRig).add(side, own.next()));
      for (let k = 0; k < tr.n; k++) {
        const fig: Figure = {
          track: tr, k, men: [], cart: null, x: 0, z: 0, yaw: 0,
          jx: own.range(-1, 1), jz: own.range(-1, 1), sx: own.range(-1, 1), sz: own.range(-0.35, 1), phase: own.next(), fell: null,
        };
        if (info.crew > 1) {
          fig.cart = (this.carts.get(info.heritage) as CartRig).add(side, own.next());
          fig.men.push(this.band.add(kit, kit.soldier(info.unit, knows, side, own.next(), 'driver'), side, own.next()));
          fig.men.push(this.band.add(kit, kit.soldier(info.unit, knows, side, own.next(), 'fighter'), side, own.next()));
        } else fig.men.push(this.band.add(kit, kit.soldier(info.unit, knows, side, own.next()), side, own.next()));
        this.figures.push(fig);
      }
    }
    this.band.finish();
    this.group.add(this.band.group);

    // Everything that will ever fly, worked out now: who looses it, and where it comes down.
    const counts: Record<MissileKind, number> = { arrow: 0, javelin: 0, stone: 0 };
    const aim: Sample = { ...(this.samples[0] as Sample) };
    for (const e of log.events) {
      if (e.type !== 'volley') continue;
      const from = this.tracks[e.from] as Track, to = this.tracks[e.to] as Track;
      from.volleys.push(e.t);
      const at = this.sampleAt(from, e.t, this.samples[from.i] as Sample);
      this.sampleAt(to, e.t + e.flight, aim);
      const f = Math.min(log.frames.length - 1, Math.floor(e.t / log.frameTime));
      const wide = frontage(to.info, aim.men) / 2 + 0.6, far = deep(to.info, aim.men) / 2 + 0.6;
      for (let k = 0; k < from.n; k++) {
        if ((from.death[k] as number) <= e.t) continue;
        slot(from.info, at.count, slotOf(from, k, f), _s);
        const late = rng.range(0, 0.32);
        const fwd = rng.range(-far, far) + rng.range(-1.2, 1.2), right = rng.range(-wide, wide);
        const x0 = at.x + at.hx * _s.fwd - at.hz * _s.right, z0 = at.z + at.hz * _s.fwd + at.hx * _s.right;
        const x1 = aim.x + aim.hx * fwd - aim.hz * right, z1 = aim.z + aim.hz * fwd + aim.hx * right;
        const d = Math.hypot(x1 - x0, z1 - z0);
        this.missiles.push({
          kind: e.kind, t0: e.t + late, flight: e.flight, x0, y0: 1.45, z0, x1, z1,
          arc: e.kind === 'arrow' ? Math.min(11, 1.2 + d * 0.2) : e.kind === 'javelin' ? 0.8 + d * 0.12 : 0.5 + d * 0.07,
          slot: counts[e.kind]++, lean: rng.range(-0.25, 0.25),
        });
      }
    }
    this.missiles.sort((a, b) => a.t0 - b.t0);
    this.missileMesh = { arrow: missileMesh('arrow', counts.arrow, km), javelin: missileMesh('javelin', counts.javelin, km), stone: missileMesh('stone', counts.stone, km) };
    this.group.add(this.missileMesh.arrow, this.missileMesh.javelin, this.missileMesh.stone);
    const blob = new PlaneGeometry(0.9, 0.22);
    blob.rotateX(-Math.PI / 2);
    this.shadows = new InstancedMesh(blob, new MeshBasicMaterial({ color: 0x1a120a, transparent: true, opacity: 0.22, depthWrite: false }), Math.max(1, this.missiles.length));
    this.shadows.frustumCulled = false;
    this.shadows.instanceMatrix.setUsage(DynamicDrawUsage);
    this.shadows.renderOrder = 2;
    this.group.add(this.shadows);

    this.seek(0);
  }

  /** The company's state at a moment, read from the log. */
  private sampleAt(tr: Track, t: number, out: Sample): Sample {
    const { frames, frameTime } = this.log;
    const last = frames.length - 1;
    const u = Math.max(0, Math.min(last, t / frameTime));
    const f = Math.min(last, Math.floor(u)), g = Math.min(last, f + 1), k = u - f;
    const a = frames[f] as Float32Array, b = frames[g] as Float32Array, o = tr.i * FRAME.size;
    out.x = (a[o + FRAME.x] as number) * (1 - k) + (b[o + FRAME.x] as number) * k;
    out.z = (a[o + FRAME.z] as number) * (1 - k) + (b[o + FRAME.z] as number) * k;
    const ha = a[o + FRAME.heading] as number, hb = b[o + FRAME.heading] as number;
    let hx = Math.cos(ha) * (1 - k) + Math.cos(hb) * k, hz = Math.sin(ha) * (1 - k) + Math.sin(hb) * k;
    const len = Math.hypot(hx, hz);
    if (len < 0.3) {
      // It has turned right about between two frames: there is no half way.
      const h = k < 0.5 ? ha : hb;
      hx = Math.cos(h);
      hz = Math.sin(h);
    } else {
      hx /= len;
      hz /= len;
    }
    out.hx = hx;
    out.hz = hz;
    out.men = a[o + FRAME.men] as number;
    out.morale = a[o + FRAME.morale] as number;
    out.state = a[o + FRAME.state] as number;
    out.target = a[o + FRAME.target] as number;
    out.count = tr.count[f] as number;
    const broke = tr.broke[f] as number;
    out.broken = broke < 0 ? -1 : Math.max(0, t - broke);
    const knelt = tr.knelt[f] as number;
    out.knelt = knelt < 0 ? -1 : Math.max(0, t - knelt);
    out.threatened = tr.threatened[f] === 1;
    return out;
  }

  /** Where the figure in a slot stands. */
  private place(fig: Figure, smp: Sample, at: number, count: number, time: number, out: { x: number; z: number }): void {
    const tr = fig.track, info = tr.info;
    slot(info, Math.max(1, count), at, _s);
    let fwd = _s.fwd + fig.jz * tr.loose, right = _s.right + fig.jx * tr.loose;
    if (smp.broken >= 0) {
      // Nobody keeps his place in a rout: the fast get ahead and the company comes apart.
      const k = Math.min(1, smp.broken / 2.5);
      fwd += k * fig.sz * (info.crew > 1 ? 5 : 4.5);
      right += k * fig.sx * info.gap * (info.crew > 1 ? 0.5 : 1.7);
    } else if (smp.state === S.melee && info.crew === 1) {
      // The front ranks push up to the enemy and heave back and forth.
      const row = Math.floor(at / info.files);
      if (row < 2) fwd += (row === 0 ? 0.32 : 0.12) + 0.14 * Math.sin(time * 2.3 + fig.phase * 17);
      right += 0.1 * Math.sin(time * 1.7 + fig.phase * 29);
    }
    out.x = smp.x + smp.hx * fwd - smp.hz * right;
    out.z = smp.z + smp.hz * fwd + smp.hx * right;
  }

  /** Jump to a moment. */
  seek(time: number): void {
    this.time = Math.max(0, Math.min(this.duration, time));
    this.shake = 0;
    this.cursor = this.log.events.findIndex((e) => e.t > this.time);
    if (this.cursor < 0) this.cursor = this.log.events.length;
    for (const fig of this.figures) fig.fell = null;
    this.pose(0, true);
    this.band.snap(this.clock);
    this.finish();
  }

  /**
   * Move on by a number of seconds of battle.
   *
   * @param real seconds that have really passed, for what moves whether or not the battle does.
   */
  advance(dt: number, real = dt): void {
    this.clock += real;
    const from = this.time;
    this.time = Math.min(this.duration, this.time + Math.max(0, dt));
    const step = this.time - from;
    this.shake *= Math.exp(-Math.max(step, real) * 4.5);
    const events = this.log.events;
    while (this.cursor < events.length && (events[this.cursor] as BattleEvent).t <= this.time) this.happen(events[this.cursor++] as BattleEvent);
    this.pose(step, false);
    if (step > 0) {
      this.raiseDust(step);
      this.raiseVoices(step);
    }
    this.band.update(step, this.clock, Math.max(step, real));
    this.finish();
  }

  private finish(): void {
    for (const rig of this.carts.values()) rig.update();
    for (const rig of this.flags.values()) rig.update(this.clock);
    this.fly();
  }

  /** Something the log records, as it happens in front of the player. */
  private happen(e: BattleEvent): void {
    if (e.type === 'kneel') {
      // Whatever it was that left them goes up out of the company like breath on a cold morning.
      const q = this.samples[e.squad] as Sample, info = (this.tracks[e.squad] as Track).info;
      const wide = frontage(info, q.men) / 2, far = deep(info, q.men) / 2;
      for (let k = 0; k < 26; k++) {
        const fwd = this.rng.range(-far, far), right = this.rng.range(-wide, wide);
        this.particles.emit({
          x: q.x + q.hx * fwd - q.hz * right, y: this.rng.range(0.6, 1.5), z: q.z + q.hz * fwd + q.hx * right,
          vx: this.rng.range(-0.15, 0.15), vy: this.rng.range(0.5, 1.3), vz: this.rng.range(-0.15, 0.15),
          life: this.rng.range(1.6, 2.8), size: this.rng.range(0.16, 0.3), sizeEnd: 0.05, color: VOICE, alpha: 0.75, lift: 0.2, glow: 0.9,
        });
      }
      return;
    }
    if (e.type !== 'impact') return;
    const a = this.samples[e.from] as Sample, b = this.samples[e.to] as Sample;
    const x = (a.x + b.x) / 2, z = (a.z + b.z) / 2;
    const wide = Math.min(frontage((this.tracks[e.to] as Track).info, b.men), frontage((this.tracks[e.from] as Track).info, a.men)) / 2;
    this.shake = Math.min(1, this.shake + (e.cart ? 0.9 : 0.55));
    const dust = this.dust[e.to] as Color;
    for (let k = 0; k < (e.cart ? 26 : 16); k++) {
      const along = this.rng.range(-wide, wide);
      this.particles.emit({
        x: x - a.hz * along + this.rng.range(-0.6, 0.6), y: 0.3, z: z + a.hx * along + this.rng.range(-0.6, 0.6),
        vx: a.hx * this.rng.range(0.2, 1.6), vy: this.rng.range(0.5, 1.6), vz: a.hz * this.rng.range(0.2, 1.6),
        life: this.rng.range(1.4, 2.6), size: this.rng.range(0.9, 1.5), sizeEnd: this.rng.range(2.6, 4.2), color: dust, alpha: 0.3, lift: -0.25,
      });
    }
  }

  /** Put every figure where it belongs at this moment, and decide what it is doing. */
  private pose(dt: number, snap: boolean): void {
    const time = this.time;
    const f = Math.min(this.log.frames.length - 1, Math.floor(time / this.log.frameTime));
    for (const tr of this.tracks) this.sampleAt(tr, time, this.samples[tr.i] as Sample);

    this.tracks.forEach((tr, i) => {
      const smp = this.samples[i] as Sample, st = this.standards[i] as Standard;
      const gone = smp.state === S.off || smp.count === 0;
      const back = deep(tr.info, smp.men) / 2 + (tr.info.crew > 1 ? 1.4 : 0.55);
      if (!gone || snap) {
        st.x = smp.x - smp.hx * back;
        st.z = smp.z - smp.hz * back;
        st.yaw = Math.atan2(smp.hx, smp.hz);
      }
      st.visible = smp.state !== S.off;
      // A broken company throws its standard down, and nobody picks up a dead one's.
      const down = smp.broken >= 0 || smp.count === 0 ? 1 : smp.state === S.kneel ? 0.42 : 0;
      st.down = snap ? down : st.down + (down - st.down) * Math.min(1, dt * 3.5);
    });

    for (const fig of this.figures) {
      const tr = fig.track, info = tr.info, smp = this.samples[tr.i] as Sample;
      const died = tr.death[fig.k] as number;
      const yaw = Math.atan2(smp.hx, smp.hz);

      if (died <= time) {
        if (!fig.fell) {
          if (snap) {
            // Arriving from somewhere else in time: he lies where the log says he fell.
            const then = this.sampleAt(tr, died, _then);
            this.place(fig, then, tr.deathSlot[fig.k] as number, tr.deathCount[fig.k] as number, died, _p);
            fig.fell = { x: _p.x, z: _p.z, yaw: Math.atan2(then.hx, then.hz) + (fig.phase - 0.5) * 1.3 };
          } else fig.fell = { x: fig.x, z: fig.z, yaw: fig.yaw + (fig.phase - 0.5) * 0.9 };
          fig.x = fig.fell.x;
          fig.z = fig.fell.z;
          fig.yaw = fig.fell.yaw;
        }
        const since = time - died;
        if (fig.cart) {
          fig.cart.x = fig.x;
          fig.cart.z = fig.z;
          fig.cart.yaw = fig.yaw;
          fig.cart.pace = 0;
          fig.cart.wrecked = since;
          fig.cart.visible = true;
          // The crew are thrown clear.
          fig.men.forEach((m, j) => {
            const side = j === 0 ? -1 : 1;
            m.x = fig.x + Math.cos(fig.yaw) * side * 1.5 + Math.sin(fig.yaw) * (j - 0.5);
            m.z = fig.z - Math.sin(fig.yaw) * side * 1.5 + Math.cos(fig.yaw) * (j - 0.5);
            m.y = 0;
            m.yaw = fig.yaw + side * 1.2;
            this.lay(m, since);
          });
        } else {
          const m = fig.men[0] as Soldier;
          m.x = fig.x;
          m.y = 0;
          m.z = fig.z;
          m.yaw = fig.yaw;
          this.lay(m, since);
        }
        continue;
      }

      if (smp.state === S.off) {
        for (const m of fig.men) m.visible = false;
        if (fig.cart) fig.cart.visible = false;
        continue;
      }

      const at = slotOf(tr, fig.k, f);
      this.place(fig, smp, at, smp.count, time, _p);
      let moved = 0;
      if (snap) {
        fig.x = _p.x;
        fig.z = _p.z;
        fig.yaw = yaw;
      } else {
        // Follow his place in the ranks, never faster than a man (or a team) can go.
        const dx = _p.x - fig.x, dz = _p.z - fig.z, d = Math.hypot(dx, dz);
        const top = (info.crew > 1 ? 11 : 6.5) * dt;
        const go = Math.min(d, Math.max(d * Math.min(1, dt * 7), Math.min(d, 0.6 * dt)), top);
        if (d > 1e-5) {
          fig.x += (dx / d) * go;
          fig.z += (dz / d) * go;
        }
        moved = go;
        let d2 = yaw - fig.yaw;
        while (d2 > Math.PI) d2 -= Math.PI * 2;
        while (d2 < -Math.PI) d2 += Math.PI * 2;
        fig.yaw += d2 * Math.min(1, dt * (info.crew > 1 ? 3.2 : 7));
      }
      const pace = dt > 0 ? moved / dt : 0;
      const row = Math.floor(at / info.files);
      const clip = clipFor(smp, pace, row, info.unit);

      if (fig.cart) {
        const c = fig.cart;
        c.x = fig.x;
        c.z = fig.z;
        c.yaw = fig.yaw;
        c.visible = true;
        c.wrecked = -1;
        c.rolled += moved;
        c.pace = snap ? (smp.state === S.stand || smp.state === S.melee || smp.state === S.cheer || smp.state === S.kneel || smp.state === S.parley ? 0 : 4) : pace;
        if (snap) c.rolled = time * 3 + fig.phase * 5;
        const crew = (fig.men[0] as Soldier).kit.cart.crew;
        fig.men.forEach((m, j) => {
          c.place(crew[j] as readonly [number, number, number], _p);
          m.x = _p.x;
          m.y = _p.y;
          m.z = _p.z;
          m.yaw = fig.yaw;
          m.visible = true;
          m.dropped = false;
          m.stride = c.rolled * 2;
          m.play(smp.state === S.cheer ? 'cheer' : j === 1 && smp.state === S.melee ? 'fight' : 'ride');
        });
        continue;
      }

      const m = fig.men[0] as Soldier;
      m.x = fig.x;
      m.y = 0;
      m.z = fig.z;
      m.yaw = fig.yaw;
      m.visible = true;
      m.dropped = smp.broken >= 0;
      if (snap) m.stride = time * 5 + fig.phase * 6;
      else m.stride += moved * (clip === 'march' ? STRIDE_WALK : STRIDE_RUN);

      // A missile man in the act of loosing: the log says when, to the moment.
      const span = LOOSE_TIME[m.look.weapon];
      let loosing = false;
      if (tr.volleys.length && (smp.state === S.shoot || smp.state === S.stand || smp.state === S.evade || smp.state === S.march)) {
        const own = fig.phase * 0.3 - LOOSE_AT * span;
        for (let v = tr.volleys.length - 1; v >= 0; v--) {
          const start = (tr.volleys[v] as number) + own;
          if (start > time) continue;
          if (time - start < span) {
            m.clip = 'loose';
            m.clipTime = time - start;
            loosing = true;
          }
          break;
        }
      }
      if (clip === 'kneel') {
        // They go down raggedly, the front rank first, and stay down.
        m.clip = 'kneel';
        m.clipTime = Math.max(0, smp.knelt - row * 0.25 - fig.phase * 0.7);
      } else if (!loosing) {
        if (m.clip === 'loose') m.clip = 'ready';
        m.play(clip);
      }
    }
  }

  /** A man on the ground. */
  private lay(m: Soldier, since: number): void {
    m.visible = true;
    m.dropped = false;
    m.clip = 'fall';
    m.clipTime = since;
  }

  /**
   * A hymn cannot be seen, so it is drawn: motes of light that leave the
   * singers and cross the field to whoever they are singing at.
   */
  private raiseVoices(dt: number): void {
    for (const tr of this.tracks) {
      const smp = this.samples[tr.i] as Sample;
      if (smp.state !== S.chant || smp.count === 0 || smp.target < 0) continue;
      const to = this.samples[smp.target] as Sample;
      const d = Math.hypot(to.x - smp.x, to.z - smp.z);
      if (d < 1) continue;
      const rate = smp.count * 1.1 * dt;
      let n = Math.floor(rate);
      if (this.rng.next() < rate - n) n++;
      const wide = frontage(tr.info, smp.men) / 2, there = frontage((this.tracks[smp.target] as Track).info, to.men) / 2;
      const colour = this.voices[tr.info.side] as Color;
      for (let k = 0; k < n; k++) {
        const right = this.rng.range(-wide, wide), aim = this.rng.range(-there, there);
        const x0 = smp.x - smp.hz * right, z0 = smp.z + smp.hx * right;
        const x1 = to.x - to.hz * aim, z1 = to.z + to.hx * aim;
        const flight = Math.hypot(x1 - x0, z1 - z0) / this.rng.range(6.5, 9);
        this.particles.emit({
          x: x0, y: this.rng.range(1.5, 1.9), z: z0,
          vx: (x1 - x0) / flight, vy: this.rng.range(0.25, 0.7), vz: (z1 - z0) / flight,
          life: flight, size: this.rng.range(0.2, 0.34), sizeEnd: 0.1, color: colour, alpha: 0.7, lift: -0.35, glow: 0.9,
        });
      }
    }
  }

  /** Feet and wheels raise dust: more of it the faster and the heavier they go. */
  private raiseDust(dt: number): void {
    this.dustClock += dt;
    if (this.dustClock < 0.05) return;
    const span = this.dustClock;
    this.dustClock = 0;
    for (const tr of this.tracks) {
      const smp = this.samples[tr.i] as Sample;
      const st = smp.state;
      if (smp.count === 0 || st === S.off || st === S.stand || st === S.shoot || st === S.cheer || st === S.dead || st === S.chant || st === S.kneel || st === S.parley) continue;
      const cart = tr.info.crew > 1;
      const fast = st === S.charge || st === S.rout || st === S.evade || st === S.wheel;
      let rate = smp.count * (cart ? 3.2 : 0.22) * (fast ? 1.7 : st === S.melee ? 0.35 : 0.7);
      rate *= span;
      let n = Math.floor(rate);
      if (this.rng.next() < rate - n) n++;
      const wide = frontage(tr.info, smp.men) / 2, far = deep(tr.info, smp.men) / 2;
      const dust = this.dust[tr.i] as Color;
      for (let k = 0; k < n; k++) {
        const fwd = this.rng.range(-far, far) - (cart ? 1 : 0), right = this.rng.range(-wide, wide);
        this.particles.emit({
          x: smp.x + smp.hx * fwd - smp.hz * right, y: 0.12, z: smp.z + smp.hz * fwd + smp.hx * right,
          vx: -smp.hx * 0.3 + this.rng.range(-0.25, 0.25), vy: this.rng.range(0.15, 0.5), vz: -smp.hz * 0.3 + this.rng.range(-0.25, 0.25),
          life: this.rng.range(1.6, 3.0), size: this.rng.range(0.6, 1.0), sizeEnd: this.rng.range(2.2, cart ? 4.4 : 3.4), color: dust, alpha: cart ? 0.22 : 0.15, lift: 0.05,
        });
      }
    }
  }

  /** Arrows, stones and javelins: in the air, or stuck where they came down. */
  private fly(): void {
    const time = this.time;
    for (let i = 0; i < this.missiles.length; i++) {
      const ms = this.missiles[i] as Missile, mesh = this.missileMesh[ms.kind];
      const u = (time - ms.t0) / ms.flight;
      if (u < 0 || (u >= 1 && ms.kind === 'stone')) {
        mesh.setMatrixAt(ms.slot, _zero);
        this.shadows.setMatrixAt(i, _zero);
        continue;
      }
      const dx = ms.x1 - ms.x0, dz = ms.z1 - ms.z0, d = Math.hypot(dx, dz) || 1;
      const yaw = Math.atan2(dx, dz);
      if (u >= 1) {
        // Spent: standing in the ground at the angle it came down, sunk a third of its length.
        const pitch = Math.atan2(4 * ms.arc + ms.y0, d) + ms.lean;
        _m.makeRotationY(yaw + ms.lean).setPosition(ms.x1, 0.05, ms.z1).multiply(_r.makeRotationX(pitch)).multiply(_r.makeTranslation(0, 0, -0.3));
        mesh.setMatrixAt(ms.slot, _m);
        this.shadows.setMatrixAt(i, _zero);
        continue;
      }
      const x = ms.x0 + dx * u, z = ms.z0 + dz * u;
      const y = ms.y0 * (1 - u) + 4 * ms.arc * u * (1 - u);
      const vy = -ms.y0 + 4 * ms.arc * (1 - 2 * u);
      _m.makeRotationY(yaw).setPosition(x, y, z).multiply(_r.makeRotationX(-Math.atan2(vy, d)));
      mesh.setMatrixAt(ms.slot, _m);
      _m.makeRotationY(yaw + Math.PI / 2).setPosition(x, 0.04, z);
      this.shadows.setMatrixAt(i, _m);
    }
    for (const kind of ['arrow', 'javelin', 'stone'] as const) this.missileMesh[kind].instanceMatrix.needsUpdate = true;
    this.shadows.instanceMatrix.needsUpdate = true;
  }

  /** The state of every company now, for whoever draws the bars. */
  company(i: number): Sample {
    return this.samples[i] as Sample;
  }

  dispose(): void {
    this.band.dispose();
    for (const rig of this.carts.values()) rig.dispose();
    for (const rig of this.flags.values()) rig.dispose();
    for (const kind of ['arrow', 'javelin', 'stone'] as const) {
      this.missileMesh[kind].geometry.dispose();
      this.missileMesh[kind].dispose();
    }
    this.shadows.geometry.dispose();
    (this.shadows.material as MeshBasicMaterial).dispose();
    this.shadows.dispose();
  }
}

const _then: Sample = { x: 0, z: 0, hx: 1, hz: 0, men: 0, morale: 0, state: 0, target: -1, count: 0, broken: -1, knelt: -1, threatened: false };

/** What a man on foot is doing, from what his company is doing and how fast he himself is moving. */
function clipFor(smp: Sample, pace: number, row: number, unit: SquadInfo['unit']): WarClip {
  switch (smp.state) {
    case S.march: return 'march';
    case S.charge: return 'charge';
    case S.melee: return row < 2 ? 'fight' : pace > 0.7 ? 'march' : 'brace';
    case S.shoot: return pace > 0.7 ? 'march' : 'ready';
    case S.evade:
    case S.wheel: return 'run';
    case S.rout: return 'flee';
    case S.cheer: return 'cheer';
    case S.chant: return pace > 0.7 ? 'march' : 'chant';
    case S.kneel: return 'kneel';
    case S.parley: return pace > 0.7 ? 'march' : unit === 'envoy' ? 'talk' : 'listen';
    case S.depart: return 'march';
    default: return pace > 0.7 ? 'march' : smp.threatened ? 'brace' : 'stand';
  }
}

/** Which slot a figure holds in a frame. */
function slotOf(tr: Track, k: number, frame: number): number {
  const moves = tr.moves[k] as number[];
  let at = moves[1] as number;
  for (let i = 2; i < moves.length; i += 2) {
    if ((moves[i] as number) > frame) break;
    at = moves[i + 1] as number;
  }
  return at;
}

/** Read one company's whole battle out of the log: its numbers frame by frame, and who falls when. */
function buildTrack(log: BattleLog, i: number, rng: Rng): Track {
  const info = log.squads[i] as SquadInfo;
  const n = bodies(info, info.men), frames = log.frames.length, o = i * FRAME.size;
  const tr: Track = {
    i, info, n,
    count: new Uint16Array(frames), broke: new Float32Array(frames).fill(-1), knelt: new Float32Array(frames).fill(-1), threatened: new Uint8Array(frames),
    death: new Float32Array(n).fill(Infinity), deathSlot: new Uint16Array(n), deathCount: new Uint16Array(n),
    moves: Array.from({ length: n }, (_, k) => [0, k]), volleys: [],
    loose: info.crew > 1 ? 0.25 : info.gap > 1.5 ? 0.42 : info.gap > 1.2 ? 0.2 : 0.07,
  };
  const holds = Array.from({ length: n }, (_, k) => k);
  let c = n, broke = -1, knelt = -1;
  for (let f = 0; f < frames; f++) {
    const frame = log.frames[f] as Float32Array;
    const state = frame[o + FRAME.state] as number;
    const want = state === S.dead ? 0 : Math.min(c, bodies(info, frame[o + FRAME.men] as number));
    while (c > want) {
      // In a fight it is the front rank that falls; in a rout, whoever is slowest; under arrows, anyone.
      const edge = Math.min(c, info.files);
      const k = state === S.melee ? rng.int(0, edge - 1) : state === S.rout ? c - 1 - rng.int(0, edge - 1) : rng.int(0, c - 1);
      const who = holds[k] as number;
      tr.death[who] = Math.max(0, (f - rng.next()) * log.frameTime);
      tr.deathSlot[who] = k;
      tr.deathCount[who] = c;
      // The last man in the ranks steps into the gap.
      const mover = holds[c - 1] as number;
      if (k !== c - 1) {
        holds[k] = mover;
        (tr.moves[mover] as number[]).push(f, k);
      }
      c--;
    }
    tr.count[f] = c;
    if (state === S.rout) {
      if (broke < 0) broke = f * log.frameTime;
    } else broke = -1;
    tr.broke[f] = broke;
    if (state === S.kneel) {
      if (knelt < 0) knelt = f * log.frameTime;
    } else knelt = -1;
    tr.knelt[f] = knelt;
    // Is anyone coming at it at the run?
    if (state === S.stand) {
      for (let j = 0; j < log.squads.length; j++) {
        if ((log.squads[j] as SquadInfo).side === info.side) continue;
        const p = j * FRAME.size;
        if (frame[p + FRAME.state] === S.charge && frame[p + FRAME.target] === i && Math.hypot((frame[p + FRAME.x] as number) - (frame[o + FRAME.x] as number), (frame[p + FRAME.z] as number) - (frame[o + FRAME.z] as number)) < 22) tr.threatened[f] = 1;
      }
    }
  }
  return tr;
}

/** One kind of missile: modelled pointing along +z, its middle at the origin. Bigger than life, or nobody would see it. */
function missileMesh(kind: MissileKind, count: number, km: KitMaterial): InstancedMesh {
  const g = new Geo();
  if (kind === 'arrow') {
    g.strut([0, 0, -0.55], [0, 0, 0.5], 0.05, Pal.reed);
    g.box(0, -0.035, 0.56, 0.07, 0.07, 0.14, Pal.bronze, { surf: Surf.Glazed });
    g.box(0, -0.06, -0.5, 0.03, 0.12, 0.22, Pal.wool);
    g.box(0, -0.015, -0.5, 0.12, 0.03, 0.22, Pal.wool);
  } else if (kind === 'javelin') {
    g.strut([0, 0, -0.8], [0, 0, 0.7], 0.06, Pal.timberLight);
    g.box(0, -0.04, 0.82, 0.08, 0.08, 0.28, Pal.bronze, { surf: Surf.Glazed, taper: 1 });
  } else {
    g.box(0, -0.07, 0, 0.14, 0.14, 0.2, blend(Pal.limestone, Pal.fieldstoneDark, 0.4));
    g.box(0, -0.03, -0.3, 0.06, 0.06, 0.5, tint(Pal.limestone, 1.05));
  }
  const mesh = new InstancedMesh(g.build(), km.material, Math.max(1, count));
  mesh.customDepthMaterial = km.depthMaterial;
  mesh.instanceMatrix.setUsage(DynamicDrawUsage);
  mesh.castShadow = kind !== 'stone';
  mesh.frustumCulled = false;
  mesh.count = count;
  for (let i = 0; i < count; i++) mesh.setMatrixAt(i, _zero);
  return mesh;
}
