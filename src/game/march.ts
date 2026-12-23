import { Group } from 'three';
import type { HeritageId } from '../data/heritage';
import { plotToWorld, type MapDef } from '../data/map';
import type { DressLook } from '../kit/kit';
import type { PartyKit } from '../kit/parties';
import { CartRig, Warband, type Cart, type SideColours, type Soldier, type WarClip } from '../kit/warband';
import type { Cast, CastFigure } from './cast';

/**
 * The party a city sends out, leaving by the gate (one-engagement brief,
 * section 9.1): the cast formed up in the gate's mouth and back along the main
 * street, stepping off together and walking out along the road to the edge of
 * the valley, where each of them is lost to sight.
 *
 * Everything is a function of the march's own clock: where each figure stands
 * at a moment does not depend on how the moment was reached, so the march can
 * be shown at any time of it, stepped by hand, or run at any frame rate.
 *
 * This file draws on three.js, the kit, the data and the cast only. It knows
 * nothing of the stage, the game or the window, so that a test can build it.
 */

/** Metres the head of the column stands out from the wall's outer face. The lead picks it after looking. */
export const MUSTER_AHEAD = 0;
/** Seconds before they step off, all together. */
export const STEP_OFF = 0.6;
/** Seconds they take to come up to their pace. */
const SPEED_UP = 0.4;
/** The battlefield's walking stride (`STRIDE_WALK` in `battle/playback.ts`, which is private): strides of the legs per metre. */
const STRIDE = 4.1;
/** How far one figure's stride is out of step with the next's. */
const STRIDE_SPREAD = 0.35;
/** A figure is lost to sight this close to the valley's edge. */
const HIDE_WITHIN = 0.5;
/** Where the camera looks: this far out from the gate along the road. */
const FOCUS_OUT = 3.5;

export interface MarchPath {
  pts: readonly (readonly [number, number])[];
  /** Metres along it to the wall's outer face. */
  gate: number;
  /** Metres along it to the slab's edge. */
  end: number;
}

type Point = readonly [number, number];

/**
 * The main street from its town end to the valley's edge: `roads[0]`
 * reversed. `gate` is metres along it to the wall's outer face, where the
 * road crosses it (the point the scene finds for the neighbour's party at the
 * gate); with no wall plot on the map, the visitors' halt. `end` is metres
 * along it to the slab's edge, or its whole length if it stops short.
 */
export function marchPath(map: Pick<MapDef, 'roads' | 'plots' | 'halt' | 'slab'>): MarchPath {
  const main = map.roads[0]?.pts;
  const S = map.slab;
  const pts: Point[] = main && main.length >= 2 ? [...main].reverse().map((p) => [p[0], p[1]] as const) : [[map.halt.x, map.halt.z], [S.x1, map.halt.z]];
  const edge = pts[pts.length - 1] as Point;

  let at: Point = [map.halt.x, map.halt.z];
  const wall = map.plots.find((p) => p.kind === 'wall');
  if (wall) {
    const faces = [wall.cx - wall.w / 2, wall.cx + wall.w / 2].map((lx) => plotToWorld(wall, lx, wall.gateZ ?? wall.cz));
    at = faces.sort((a, b) => Math.hypot(a[0] - edge[0], a[1] - edge[1]) - Math.hypot(b[0] - edge[0], b[1] - edge[1]))[0] as Point;
  }
  const gate = project(pts, at[0], at[1]);

  // The edge: the first point past the gate at which the road leaves the slab.
  let end = lengthOf(pts);
  let s0 = 0;
  for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, az] = pts[i] as Point, [bx, bz] = pts[i + 1] as Point;
    const len = Math.hypot(bx - ax, bz - az);
    for (const [a, b, bound] of [[ax, bx, S.x0], [ax, bx, S.x1], [az, bz, S.z0], [az, bz, S.z1]] as const) {
      if (a === b) continue;
      const t = (bound - a) / (b - a);
      if (t < 0 || t > 1) continue;
      const s = s0 + t * len;
      if (s > gate && s < end) end = s;
    }
    s0 += len;
  }
  return { pts, gate, end };
}

/** Metres along a line to the point on it nearest a point. */
function project(pts: readonly Point[], x: number, z: number): number {
  let best = 0, bestD = Infinity, s0 = 0;
  for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, az] = pts[i] as Point, [bx, bz] = pts[i + 1] as Point;
    const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz);
    const t = len > 0 ? Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (len * len))) : 0;
    const d = Math.hypot(ax + dx * t - x, az + dz * t - z);
    if (d < bestD) {
      bestD = d;
      best = s0 + t * len;
    }
    s0 += len;
  }
  return best;
}

function lengthOf(pts: readonly Point[]): number {
  let n = 0;
  for (let i = 0; i + 1 < pts.length; i++) n += Math.hypot((pts[i + 1] as Point)[0] - (pts[i] as Point)[0], (pts[i + 1] as Point)[1] - (pts[i] as Point)[1]);
  return n;
}

/**
 * The point `s` metres along the path, and the way the path runs there as a
 * unit vector. Before its start and past its end the first and the last
 * stretch go on straight.
 */
export function along(path: MarchPath, s: number, out: { x: number; z: number; hx: number; hz: number }): void {
  const pts = path.pts;
  let s0 = 0;
  for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, az] = pts[i] as Point, [bx, bz] = pts[i + 1] as Point;
    const len = Math.hypot(bx - ax, bz - az);
    const last = i + 2 >= pts.length;
    if (len <= 1e-9 && !last) continue;
    if (s <= s0 + len || last) {
      const hx = len > 1e-9 ? (bx - ax) / len : 1, hz = len > 1e-9 ? (bz - az) / len : 0;
      const u = s - s0;
      out.x = ax + hx * u;
      out.z = az + hz * u;
      out.hx = hx;
      out.hz = hz;
      return;
    }
    s0 += len;
  }
  const p = pts[0] ?? [0, 0];
  out.x = p[0] + s;
  out.z = p[1];
  out.hx = 1;
  out.hz = 0;
}

/** Metres the column has gone at `t` seconds of the march: standing, then coming up to its pace, then at it. */
export function covered(t: number, pace: number): number {
  if (t <= STEP_OFF) return 0;
  const u = t - STEP_OFF;
  return u < SPEED_UP ? (pace * u * u) / (2 * SPEED_UP) : pace * (u - SPEED_UP / 2);
}

/** Metres a second at `t`. */
function speedAt(t: number, pace: number): number {
  if (t <= STEP_OFF) return 0;
  const u = t - STEP_OFF;
  return u < SPEED_UP ? (pace * u) / SPEED_UP : pace;
}

interface Walker {
  fig: CastFigure;
  man: Soldier;
  /** The cart he rides, and where he stands aboard it. */
  cart: Cart | null;
  aboard: readonly [number, number, number] | null;
}

const _at = { x: 0, z: 0, hx: 1, hz: 0 };
const _p = { x: 0, y: 0, z: 0 };

export class MarchOut {
  readonly group = new Group();
  /** Seconds of the march. */
  time = 0;
  private readonly band = new Warband();
  private readonly rigs = new Map<HeritageId, CartRig>();
  private readonly carts: Cart[];
  private readonly walkers: Walker[] = [];
  private everyoneGone = false;
  private disposed = false;

  /**
   * @param side the city's colours: the scene passes `SIDE_COLOURS[0]`.
   * @param dress the city's own people's dress, for its townsfolk.
   * @param ahead metres the muster is moved out of the gate.
   */
  constructor(
    private readonly cast: Cast,
    private readonly path: MarchPath,
    private readonly map: Pick<MapDef, 'heightAt'>,
    kits: Readonly<Record<HeritageId, PartyKit>>,
    dress: DressLook,
    side: SideColours,
    private readonly ahead = MUSTER_AHEAD,
  ) {
    // One cart rig for each people whose war carts are in the column.
    const carts = new Map<HeritageId, number>();
    for (const r of cast.rigs) carts.set(r.heritage, (carts.get(r.heritage) ?? 0) + 1);
    for (const [h, n] of carts) {
      const rig = new CartRig(kits[h].kit.cart, n);
      this.rigs.set(h, rig);
      this.group.add(rig.group);
    }
    this.carts = cast.rigs.map((r) => (this.rigs.get(r.heritage) as CartRig).add(side, r.phase));

    for (const fig of cast.figures) {
      const party = kits[fig.heritage], kit = party.kit;
      const knows = (tech: string): boolean => fig.arms.includes(tech);
      const look = fig.unit === null
        ? party.role(fig.role ?? 'elder', dress, side, fig.pick)
        : fig.crew
          ? kit.soldier(fig.unit, knows, side, fig.pick, fig.crew)
          : kit.soldier(fig.unit, knows, side, fig.pick);
      const man = this.band.add(kit, look, side, fig.phase);
      const cart = fig.rig >= 0 ? this.carts[fig.rig] ?? null : null;
      const aboard = cart ? kit.cart.crew[fig.crew === 'fighter' ? 1 : 0] ?? null : null;
      this.walkers.push({ fig, man, cart, aboard });
    }
    this.band.finish();
    this.group.add(this.band.group);
    this.seek(0);
  }

  /** Jump to a moment of the march: everyone placed, and straight into the pose he is in. */
  seek(t: number): void {
    this.time = Math.max(0, t);
    this.place();
    this.band.snap(this.time);
    for (const rig of this.rigs.values()) rig.update();
  }

  /** Move on by `dt` seconds. */
  update(dt: number): void {
    const step = Math.max(0, dt);
    this.time += step;
    this.place();
    this.band.update(step, this.time);
    for (const rig of this.rigs.values()) rig.update();
  }

  /** Where the camera looks: the road a little way outside the gate. */
  focus(out: { x: number; z: number }): void {
    along(this.path, this.path.gate + FOCUS_OUT, _at);
    out.x = _at.x;
    out.z = _at.z;
  }

  /** Where the head of the column is on the road at `t` seconds of the march, before anybody's own jitter. */
  headAt(t: number, out: { x: number; z: number }): void {
    along(this.path, this.path.gate + this.ahead + covered(t, this.cast.pace), _at);
    out.x = _at.x;
    out.z = _at.z;
  }

  /** Every one of them has walked out of the valley. */
  get gone(): boolean {
    return this.everyoneGone;
  }

  /** The band's meshes and each cart rig's own. Never the kits' gear, nor the material, which the city shares. */
  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.band.dispose();
    for (const rig of this.rigs.values()) rig.dispose();
  }

  /** Everyone where the clock says they are, doing what the clock says they are doing. */
  private place(): void {
    const { cast, path, map } = this;
    const t = this.time;
    const went = covered(t, cast.pace), speed = speedAt(t, cast.pace);
    const head = path.gate + this.ahead + went;
    const hide = path.end - HIDE_WITHIN;
    const clip: WarClip = t < STEP_OFF ? cast.waits : 'march';
    let anyone = false;

    cast.rigs.forEach((r, i) => {
      const c = this.carts[i] as Cart;
      const s = head - r.back;
      along(path, s, _at);
      c.x = _at.x;
      c.z = _at.z;
      c.y = map.heightAt(_at.x, _at.z);
      c.yaw = Math.atan2(_at.hx, _at.hz);
      c.visible = s < hide;
      c.rolled = went;
      c.pace = c.visible ? speed : 0;
      c.wrecked = -1;
      if (c.visible) anyone = true;
    });

    for (const w of this.walkers) {
      const m = w.man;
      m.dropped = false;
      if (w.cart && w.aboard) {
        w.cart.place(w.aboard, _p);
        m.x = _p.x;
        m.y = _p.y;
        m.z = _p.z;
        m.yaw = w.cart.yaw;
        m.visible = w.cart.visible;
        m.stride = went * 2;
        m.play('ride');
        continue;
      }
      const s = head - w.fig.back;
      along(path, s, _at);
      // To the right of the way they walk: forward (hx, hz) turned a quarter to the right is (-hz, hx).
      const x = _at.x - _at.hz * w.fig.side, z = _at.z + _at.hx * w.fig.side;
      m.x = x;
      m.z = z;
      m.y = map.heightAt(x, z);
      m.yaw = Math.atan2(_at.hx, _at.hz);
      m.visible = s < hide;
      m.stride = went * STRIDE + (w.fig.phase - 0.5) * STRIDE_SPREAD;
      m.play(clip);
      if (m.visible) anyone = true;
    }
    this.everyoneGone = !anyone;
  }
}
