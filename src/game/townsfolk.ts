import { Color } from 'three';
import { Rng } from '../core/rng';
import { buildRoadGraph, findPath, nearestNode, type RoadGraph } from '../core/roads';
import type { MapDef } from '../data/map';
import type { DressLook } from '../kit/kit';
import { Pal, vary } from '../kit/palette';
import { PuppetCrowd, RUN_STEP, WALK_STEP, type Puppet, type PuppetLook } from '../kit/puppet';

function civilianLook(rng: Rng, dress: DressLook): PuppetLook {
  return {
    skin: rng.pick(Pal.skin),
    tunic: vary(rng.pick(dress.tunics), 0.1, rng.next()),
    kilt: vary(rng.pick(dress.kilts), 0.1, rng.next()),
    cap: Pal.hair,
    scale: rng.range(1.05, 1.2),
  };
}

/**
 * How a neighbour's people are turned out: all of a kind, in the deep red the
 * battlefield gives whoever the city fights, with dark kilts and pale
 * headcloths, so that nobody takes them for townsfolk. The first is their
 * spokesman, taller and in brighter red; the next two carry spears and shields.
 */
function strangerLook(rng: Rng, i: number): PuppetLook {
  const skin = rng.pick(Pal.skin);
  if (i === 0) return { skin, tunic: STRANGER_LEAD, kilt: STRANGER_LEAD_KILT, cap: HEADCLOTH, scale: 1.24 };
  const armed = i === 1 || i === 2;
  return {
    skin,
    tunic: vary(rng.pick(STRANGER_TUNICS), 0.08, rng.next()),
    kilt: STRANGER_KILT,
    cap: HEADCLOTH,
    scale: rng.range(1.06, 1.18),
    ...(armed ? { spear: true, shield: STRANGER_SHIELD } : {}),
  };
}

const STRANGER_TUNICS = [new Color(0x7a2419), new Color(0x8c2c1f), new Color(0x6a1f17)];
const STRANGER_KILT = new Color(0x382a22);
const STRANGER_LEAD = new Color(0xb53d2c);
const STRANGER_LEAD_KILT = new Color(0xe8b3a4);
const STRANGER_SHIELD = new Color(0x5a2a1c);
const HEADCLOTH = new Color(0xe9dfc8);

type Point = readonly [number, number];

/** Somewhere worth walking to. */
export interface Place {
  x: number;
  z: number;
}

/** Where a neighbour's party waits, and how it stands there. */
export interface Muster {
  x: number;
  z: number;
  /** The way they face, as a heading: 0 faces +z, positive turns toward +x. */
  face: number;
  /** How many stand side by side in a row. */
  across: number;
}

interface Walker {
  puppet: Puppet;
  /** Waypoints still to visit. */
  route: Point[];
  pause: number;
  speed: number;
  offset: Point;
  /** Indoors for the night. */
  indoors: boolean;
}

interface Builder {
  puppet: Puppet;
  home: Point;
  route: Point[];
  face: Point;
  job: string | null;
  state: 'home' | 'going' | 'working' | 'cheering' | 'returning';
  timer: number;
  /** How fast this one is walking to the job: quicker the further it is and the sooner it is wanted. */
  pace: number;
}

/** One of a neighbour's people. */
interface Stranger {
  puppet: Puppet;
  route: Point[];
  /** Where it stands while the party waits, and which way it looks. */
  spot: Point;
  face: number;
  /** Seconds before it sets off, so the party comes in a file and not all at once. */
  delay: number;
  state: 'gone' | 'coming' | 'waiting' | 'leaving';
  offset: Point;
}

const MAX_WALKERS = 24;
const BUILDERS = 6;
/** The most a neighbour sends. Two parties' worth are kept: one arriving while the last one leaves. */
const PARTY_MAX = 6;
const PARTY_PACE = 2.6, PARTY_LEAVING_PACE = 2.9;
/** Builders hurry to a job, but no faster than this; past `BUILDER_RUN` they run rather than walk. */
const BUILDER_PACE = 3.2, BUILDER_HURRY = 11, BUILDER_RUN = 5.5;
/**
 * How far one step carries a builder at a pace. The step lengthens with speed,
 * to a full running stride at the hurry, so past a brisk walk the legs turn
 * over about three and a half times a second at any speed, not seven.
 */
const stepAt = (pace: number): number => Math.min(RUN_STEP, Math.max(WALK_STEP, pace * (RUN_STEP / BUILDER_HURRY)));

/**
 * The people you see: townsfolk who walk the roads between the places the
 * city has, builders who turn up wherever something is going up, and the
 * party a neighbour sends to wait where today's matter will be settled. They
 * are for show. The simulation counts heads; it does not know these figures.
 */
export class Townsfolk {
  readonly crowd = new PuppetCrowd(MAX_WALKERS + BUILDERS + PARTY_MAX * 2);
  private readonly map: MapDef;
  private readonly graph: RoadGraph;
  private readonly rng = new Rng(4242);
  private readonly walkers: Walker[] = [];
  private readonly builders: Builder[] = [];
  /** What to do when the first builder reaches a job, by job. */
  private readonly arrivals = new Map<string, () => void>();
  /** Two parties: the one at the place now, and the one before it, which may still be on its way out. */
  private readonly parties: [Stranger[], Stranger[]] = [[], []];
  private party = 0;
  /** Seconds the waiting party has left to cheer. */
  private cheering = 0;
  private places: Place[] = [];
  private wanted = 3;

  constructor(map: MapDef, dress: DressLook) {
    this.map = map;
    this.graph = buildRoadGraph(map.roads);
    for (let i = 0; i < MAX_WALKERS; i++) {
      const puppet = this.crowd.add(civilianLook(this.rng, dress), this.rng.next());
      puppet.x = map.camp.x + this.rng.range(-2, 2);
      puppet.z = map.camp.z + this.rng.range(2.5, 4.5);
      puppet.visible = false;
      this.walkers.push({ puppet, route: [], pause: this.rng.range(0, 4), speed: this.rng.range(1.15, 1.6), offset: [this.rng.range(-0.55, 0.55), this.rng.range(-0.55, 0.55)], indoors: false });
    }
    for (let i = 0; i < BUILDERS; i++) {
      const home: Point = [map.camp.x - 1.4 + (i % 3) * 1.0, map.camp.z + 3.0 + Math.floor(i / 3) * 0.9];
      const puppet = this.crowd.add({ ...civilianLook(this.rng, dress), ...dress.founders }, this.rng.next());
      puppet.x = home[0];
      puppet.z = home[1];
      puppet.yaw = 0.6;
      this.builders.push({ puppet, home, route: [], face: [0, 0], job: null, state: 'home', timer: 0, pace: BUILDER_PACE });
    }
    // Each party's figures are dressed the same way, so whichever comes looks like the last.
    for (const party of this.parties) {
      const looks = new Rng(5179);
      for (let i = 0; i < PARTY_MAX; i++) {
        const puppet = this.crowd.add(strangerLook(looks, i), this.rng.next());
        puppet.visible = false;
        party.push({ puppet, route: [], spot: [0, 0], face: 0, delay: 0, state: 'gone', offset: [this.rng.range(-0.35, 0.35), this.rng.range(-0.35, 0.35)] });
      }
    }
  }

  /** The places townsfolk walk between. The square, the camp and the landing are always among them. */
  setPlaces(places: Place[]): void {
    const m = this.map;
    this.places = [{ x: m.plaza.x, z: m.plaza.z }, { x: m.plaza.x + 2, z: m.plaza.z + 2 }, { x: m.camp.x + 0.5, z: m.camp.z + 2.6 }, { x: m.landing.x, z: m.landing.z }, ...places];
  }

  /** How many townsfolk are about, given the city's population. */
  setPopulation(population: number): void {
    this.wanted = Math.min(MAX_WALKERS, 3 + Math.floor(population / 4));
  }

  /** Put everyone back where they start (a new or loaded city). No neighbour's party is left standing. */
  reset(): void {
    for (const w of this.walkers) {
      w.route = [];
      w.indoors = false;
      w.puppet.x = this.map.camp.x + this.rng.range(-2, 2);
      w.puppet.z = this.map.camp.z + this.rng.range(2.5, 4.5);
    }
    for (const b of this.builders) {
      b.job = null;
      b.state = 'home';
      b.route = [];
      b.puppet.x = b.home[0];
      b.puppet.z = b.home[1];
    }
    this.arrivals.clear();
    for (const party of this.parties) for (const s of party) this.vanish(s);
    this.cheering = 0;
  }

  /**
   * Send two builders to a job. `spots` are where they stand; they face
   * `face`. `within` is how soon they are wanted, in seconds: they hurry
   * (and run, if they must) to be there by then. Builders already at this
   * job stay at it, and only as many more are sent as it still wants.
   * `onArrive` is called when the first of them is at work: at once if one
   * already is. Returns false if nobody is at the job or on the way to it
   * (every builder is busy elsewhere), and then `onArrive` is never called.
   */
  callBuilders(job: string, spots: readonly Point[], face: Point, within = Infinity, onArrive?: () => void): boolean {
    let sent = this.builders.filter((b) => b.job === job && (b.state === 'going' || b.state === 'working')).length;
    for (const b of this.builders) {
      if (sent >= 2) break;
      if (b.job !== null && b.state !== 'returning' && b.state !== 'cheering') continue;
      const spot = spots[sent % spots.length] as Point;
      b.job = job;
      b.face = face;
      b.route = this.routeTo(b.puppet.x, b.puppet.z, spot[0], spot[1]);
      b.state = 'going';
      b.pace = Math.min(BUILDER_HURRY, Math.max(BUILDER_PACE, routeLength(b.puppet.x, b.puppet.z, b.route) / Math.max(0.5, within)));
      sent++;
    }
    const crew = this.builders.filter((b) => b.job === job && (b.state === 'going' || b.state === 'working'));
    if (crew.length === 0) return false;
    if (onArrive) {
      if (crew.some((b) => b.state === 'working')) {
        this.arrivals.delete(job);
        onArrive();
      } else {
        this.arrivals.set(job, onArrive);
      }
    }
    return true;
  }

  /** The job is done: those at it cheer, then wander home; any still on the way turn back. */
  releaseBuilders(job: string, cheer = true): void {
    this.arrivals.delete(job);
    for (const b of this.builders) {
      if (b.job !== job) continue;
      if (cheer && b.state === 'working') {
        b.state = 'cheering';
        b.timer = 2.4;
      } else if (b.state === 'going' || b.state === 'working') {
        b.state = 'returning';
        b.route = this.routeTo(b.puppet.x, b.puppet.z, b.home[0], b.home[1]);
      }
    }
  }

  /**
   * A neighbour's party comes to wait: `count` figures (at most six), up the
   * road from `from` to stand at `at`, facing the way it says. Whoever was
   * waiting before goes back the way they came. `ok` says whether a figure
   * may stand at a point; one that may not is moved to the nearest place it
   * may. With `now`, the party is simply there and the last one gone, with
   * nothing walking (a city loaded or founded).
   */
  sendParty(at: Muster, count: number, from: Point, ok: (x: number, z: number) => boolean, now = false): void {
    // The last party leaves; one that was still leaving from before is gone at once.
    const old = this.parties[this.party] as Stranger[];
    this.party = 1 - this.party;
    const next = this.parties[this.party] as Stranger[];
    for (const s of next) this.vanish(s);
    for (const s of old) {
      if (s.state === 'gone') continue;
      if (now) this.vanish(s);
      else {
        s.state = 'leaving';
        s.route = this.routeTo(s.puppet.x, s.puppet.z, from[0], from[1], s.offset);
      }
    }
    this.cheering = 0;

    const spots = this.muster(at, Math.min(PARTY_MAX, Math.max(1, count)), ok);
    spots.forEach((spot, i) => {
      const s = next[i] as Stranger;
      const p = s.puppet;
      s.spot = spot;
      s.face = at.face;
      p.visible = true;
      if (now) {
        s.state = 'waiting';
        s.route = [];
        p.x = spot[0];
        p.z = spot[1];
        p.yaw = at.face;
        p.play('idle');
        return;
      }
      // They come in a file, the spokesman first.
      s.state = 'coming';
      s.delay = i * 0.55;
      p.x = from[0] + s.offset[0];
      p.z = from[1] + s.offset[1];
      p.yaw = Math.atan2(spot[0] - p.x, spot[1] - p.z);
      p.play('idle');
      s.route = this.routeTo(p.x, p.z, spot[0], spot[1], s.offset);
    });
  }

  /** The quarrel begins: any of today's party still on the road is at its place, waiting, at once. */
  settleParty(): void {
    for (const s of this.parties[this.party] as Stranger[]) {
      if (s.state !== 'coming') continue;
      s.state = 'waiting';
      s.route = [];
      s.delay = 0;
      s.puppet.x = s.spot[0];
      s.puppet.z = s.spot[1];
      s.puppet.yaw = s.face;
      s.puppet.play('idle');
    }
  }

  /** The waiting party is pleased with how things are going: they cheer for a moment. */
  cheerParty(seconds = 1.8): void {
    this.cheering = Math.max(this.cheering, seconds);
  }

  update(dt: number, time: number, night: boolean): void {
    if (dt > 0) {
      this.updateWalkers(dt, night);
      this.updateBuilders(dt);
      this.updateParties(dt);
    }
    for (const p of this.crowd.puppets) if (p.visible) p.y = this.map.heightAt(p.x, p.z);
    this.crowd.update(dt, time);
  }

  // ------------------------------------------------------------------ internal

  /** A walk from one point to another that keeps to the roads. */
  private routeTo(ax: number, az: number, bx: number, bz: number, offset: Point = [0, 0]): Point[] {
    const from = nearestNode(this.graph, ax, az), to = nearestNode(this.graph, bx, bz);
    const out: Point[] = [];
    if (Math.hypot(ax - bx, az - bz) > 5) {
      for (const i of findPath(this.graph, from, to)) {
        const n = this.graph.nodes[i] as { x: number; z: number };
        out.push([n.x + offset[0], n.z + offset[1]]);
      }
    }
    out.push([bx, bz]);
    return out;
  }

  /**
   * Where each of a party stands: the spokesman a step ahead, the rest in
   * rows behind, `across` to a row. A place that will not do is traded
   * for the nearest that will and is not too close to another figure.
   */
  private muster(at: Muster, count: number, ok: (x: number, z: number) => boolean): Point[] {
    const fx = Math.sin(at.face), fz = Math.cos(at.face);
    const sx = Math.cos(at.face), sz = -Math.sin(at.face);
    const local: [number, number][] = [[0, 0.95]];
    const across = Math.max(1, at.across);
    for (let i = 0; i < count - 1; i++) {
      const row = Math.floor(i / across), inRow = i % across;
      const inThis = Math.min(across, count - 1 - row * across);
      local.push([(inRow - (inThis - 1) / 2) * 0.95 + (row % 2) * 0.2, -row * 0.9]);
    }
    const jitter = new Rng(Math.round(at.x * 31 + at.z * 17) >>> 0);
    const out: Point[] = [];
    const roomy = (x: number, z: number): boolean => ok(x, z) && out.every(([ox, oz]) => Math.hypot(ox - x, oz - z) > 0.62);
    for (const [side, ahead] of local) {
      const x = at.x + sx * side + fx * ahead + jitter.range(-0.1, 0.1);
      const z = at.z + sz * side + fz * ahead + jitter.range(-0.1, 0.1);
      let spot: Point = [x, z];
      if (!roomy(x, z)) {
        search: for (let r = 0.35; r <= 3.2; r += 0.35) {
          for (let k = 0; k < 10; k++) {
            const a = (k / 10) * Math.PI * 2 + r;
            const cx = x + Math.cos(a) * r, cz = z + Math.sin(a) * r;
            if (roomy(cx, cz)) {
              spot = [cx, cz];
              break search;
            }
          }
        }
      }
      out.push(spot);
    }
    return out;
  }

  private vanish(s: Stranger): void {
    s.state = 'gone';
    s.route = [];
    s.puppet.visible = false;
  }

  private updateWalkers(dt: number, night: boolean): void {
    this.walkers.forEach((w, i) => {
      const p = w.puppet;
      if (i >= this.wanted) {
        p.visible = false;
        w.route = [];
        return;
      }
      if (w.indoors) {
        if (night) return;
        w.indoors = false;
        w.pause = this.rng.range(0, 6);
      }
      p.visible = true;
      if (w.route.length === 0) {
        w.pause -= dt;
        p.play('idle');
        if (w.pause > 0) return;
        if (night && this.rng.chance(0.75)) {
          // Most people are home after dark.
          w.indoors = true;
          p.visible = false;
          return;
        }
        const place = this.rng.pick(this.places);
        w.route = this.routeTo(p.x, p.z, place.x + w.offset[0], place.z + w.offset[1], w.offset);
        return;
      }
      const [tx, tz] = w.route[0] as Point;
      p.play('walk');
      if (p.stepToward(tx, tz, w.speed, dt)) {
        w.route.shift();
        if (w.route.length === 0) w.pause = this.rng.range(1.5, 6);
      }
    });
  }

  private updateBuilders(dt: number): void {
    for (const b of this.builders) {
      const p = b.puppet;
      switch (b.state) {
        case 'home':
          p.play('idle');
          break;
        case 'going': {
          const next = b.route[0];
          if (!next) {
            b.state = 'working';
            const arrive = b.job === null ? undefined : this.arrivals.get(b.job);
            if (arrive && b.job !== null) {
              this.arrivals.delete(b.job);
              arrive();
            }
            break;
          }
          p.play(b.pace > BUILDER_RUN ? 'charge' : 'walk');
          if (p.stepToward(next[0], next[1], b.pace, dt, stepAt(b.pace))) b.route.shift();
          break;
        }
        case 'working':
          p.play('hammer');
          p.turnToward(Math.atan2(b.face[0] - p.x, b.face[1] - p.z), dt);
          break;
        case 'cheering':
          p.play('cheer');
          b.timer -= dt;
          if (b.timer <= 0) {
            b.state = 'returning';
            b.route = this.routeTo(p.x, p.z, b.home[0], b.home[1]);
          }
          break;
        case 'returning': {
          const next = b.route[0];
          if (!next) {
            b.state = 'home';
            b.job = null;
            break;
          }
          p.play('walk');
          if (p.stepToward(next[0], next[1], 1.9, dt)) b.route.shift();
          break;
        }
      }
    }
  }

  private updateParties(dt: number): void {
    this.cheering = Math.max(0, this.cheering - dt);
    for (const party of this.parties) {
      for (const s of party) {
        const p = s.puppet;
        switch (s.state) {
          case 'gone':
            break;
          case 'coming': {
            if (s.delay > 0) {
              s.delay -= dt;
              p.play('idle');
              break;
            }
            const next = s.route[0];
            if (!next) {
              s.state = 'waiting';
              break;
            }
            p.play('walk');
            if (p.stepToward(next[0], next[1], PARTY_PACE, dt)) s.route.shift();
            break;
          }
          case 'waiting':
            p.play(this.cheering > 0 && party === this.parties[this.party] ? 'cheer' : 'idle');
            p.turnToward(s.face, dt, 4);
            break;
          case 'leaving': {
            const next = s.route[0];
            if (!next) {
              this.vanish(s);
              break;
            }
            p.play('walk');
            if (p.stepToward(next[0], next[1], PARTY_LEAVING_PACE, dt)) s.route.shift();
            break;
          }
        }
      }
    }
  }
}

/** How far a walk along a route is, from where the walker stands. */
function routeLength(x: number, z: number, route: readonly Point[]): number {
  let length = 0, ax = x, az = z;
  for (const [bx, bz] of route) {
    length += Math.hypot(bx - ax, bz - az);
    ax = bx;
    az = bz;
  }
  return length;
}
