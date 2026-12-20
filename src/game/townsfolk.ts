import { Rng } from '../core/rng';
import { buildRoadGraph, findPath, nearestNode, type RoadGraph } from '../core/roads';
import type { MapDef } from '../data/map';
import { Pal, vary } from '../kit/palette';
import { PuppetCrowd, type Puppet, type PuppetLook } from '../kit/puppet';

const TUNICS = [Pal.wool, Pal.wool, Pal.madder, Pal.saffron, Pal.olive, Pal.indigo, Pal.mudbrickLight];
const KILTS = [Pal.wool, Pal.mudbrickLight, Pal.reed, Pal.wool, Pal.redOchre];

function civilianLook(rng: Rng): PuppetLook {
  return {
    skin: rng.pick(Pal.skin),
    tunic: vary(rng.pick(TUNICS), 0.1, rng.next()),
    kilt: vary(rng.pick(KILTS), 0.1, rng.next()),
    cap: Pal.hair,
    scale: rng.range(1.05, 1.2),
  };
}

type Point = readonly [number, number];

/** Somewhere worth walking to. */
export interface Place {
  x: number;
  z: number;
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
}

const MAX_WALKERS = 24;
const BUILDERS = 6;

/**
 * The people you see: townsfolk who walk the roads between the places the
 * city has, and builders who turn up wherever something is going up. They are
 * for show. The simulation counts heads; it does not know these figures.
 */
export class Townsfolk {
  readonly crowd = new PuppetCrowd(MAX_WALKERS + BUILDERS);
  private readonly map: MapDef;
  private readonly graph: RoadGraph;
  private readonly rng = new Rng(4242);
  private readonly walkers: Walker[] = [];
  private readonly builders: Builder[] = [];
  private places: Place[] = [];
  private wanted = 3;

  constructor(map: MapDef) {
    this.map = map;
    this.graph = buildRoadGraph(map.roads);
    for (let i = 0; i < MAX_WALKERS; i++) {
      const puppet = this.crowd.add(civilianLook(this.rng), this.rng.next());
      puppet.x = map.camp.x + this.rng.range(-2, 2);
      puppet.z = map.camp.z + this.rng.range(2.5, 4.5);
      puppet.visible = false;
      this.walkers.push({ puppet, route: [], pause: this.rng.range(0, 4), speed: this.rng.range(1.15, 1.6), offset: [this.rng.range(-0.55, 0.55), this.rng.range(-0.55, 0.55)], indoors: false });
    }
    for (let i = 0; i < BUILDERS; i++) {
      const home: Point = [map.camp.x - 1.4 + (i % 3) * 1.0, map.camp.z + 3.0 + Math.floor(i / 3) * 0.9];
      const puppet = this.crowd.add({ ...civilianLook(this.rng), tunic: Pal.mudbrickLight, kilt: Pal.wool }, this.rng.next());
      puppet.x = home[0];
      puppet.z = home[1];
      puppet.yaw = 0.6;
      this.builders.push({ puppet, home, route: [], face: [0, 0], job: null, state: 'home', timer: 0 });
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

  /** Put everyone back where they start (a new or loaded city). */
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
  }

  /** Send two builders to a job. `spots` are where they stand; they face `face`. */
  callBuilders(job: string, spots: readonly Point[], face: Point): void {
    let sent = 0;
    for (const b of this.builders) {
      if (sent >= 2) break;
      if (b.job !== null && b.state !== 'returning' && b.state !== 'cheering') continue;
      const spot = spots[sent % spots.length] as Point;
      b.job = job;
      b.face = face;
      b.route = this.routeTo(b.puppet.x, b.puppet.z, spot[0], spot[1]);
      b.state = 'going';
      sent++;
    }
  }

  /** The job is done: cheer, then wander home. */
  releaseBuilders(job: string, cheer = true): void {
    for (const b of this.builders) {
      if (b.job !== job) continue;
      b.state = cheer ? 'cheering' : 'returning';
      b.timer = 2.4;
      if (!cheer) b.route = this.routeTo(b.puppet.x, b.puppet.z, b.home[0], b.home[1]);
    }
  }

  update(dt: number, time: number, night: boolean): void {
    if (dt > 0) {
      this.updateWalkers(dt, night);
      this.updateBuilders(dt);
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
            break;
          }
          p.play('walk');
          if (p.stepToward(next[0], next[1], 3.2, dt)) b.route.shift();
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
}
