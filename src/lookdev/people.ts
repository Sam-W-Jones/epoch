import { Color } from 'three';
import { Rng } from '../core/rng';
import { Pal, vary } from '../kit/palette';
import { PuppetCrowd, type Puppet, type PuppetLook } from '../kit/puppet';
import type { Particles } from '../render/particles';
import { DRILL, GATE, JETTY, PLAZA, WELL, ZIGGURAT, heightAt } from './layout';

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

function soldierLook(rng: Rng, team: Color): PuppetLook {
  return {
    skin: rng.pick(Pal.skin),
    tunic: vary(team, 0.06, rng.next()),
    kilt: vary(Pal.wool, 0.08, rng.next()),
    cap: Pal.bronze,
    shield: vary(team, 0.1, rng.next()),
    spear: true,
    scale: rng.range(1.12, 1.2),
  };
}

type Route = readonly (readonly [number, number])[];

/** Loops that villagers wander: between the gate, the plaza, the jetty and the temple stair. */
const ROUTES: Route[] = [
  [[GATE.x - 2, GATE.z], [PLAZA.x, PLAZA.z], [JETTY.x, JETTY.z - 1.5], [PLAZA.x, PLAZA.z]],
  [[ZIGGURAT.x + 19.5, ZIGGURAT.z], [PLAZA.x, PLAZA.z], [GATE.x + 9, GATE.z], [PLAZA.x, PLAZA.z]],
  [[-8.3, -8.8], [-8.3, -4], [PLAZA.x + 4, PLAZA.z + 1.6], [3.7, -4], [3.7, -8.8], [3.7, -4], [PLAZA.x, PLAZA.z]],
  [[-13.1, 1.2], [-13, -4], [PLAZA.x - 2, PLAZA.z - 1.5], [1.0, -4], [0.9, 1.8], [1.0, -4], [8.4, -4], [8.6, 1.6], [8.4, -4]],
  [[JETTY.x, JETTY.z + 1.5], [JETTY.x, JETTY.z - 4], [PLAZA.x, PLAZA.z], [-12.8, -4.8], [WELL.x + 1.4, WELL.z + 0.5], [-12.8, -4.8], [PLAZA.x, PLAZA.z]],
];

interface Villager {
  puppet: Puppet;
  route: Route;
  leg: number;
  pause: number;
  speed: number;
  offset: readonly [number, number];
}

interface Builder {
  puppet: Puppet;
  home: readonly [number, number];
  spot: readonly [number, number] | null;
  face: readonly [number, number];
  state: 'home' | 'going' | 'working' | 'cheering' | 'returning';
  timer: number;
}

interface Soldier {
  puppet: Puppet;
  team: 0 | 1;
  rank: number;
  file: number;
  down: boolean;
  hitTimer: number;
}

type DrillPhase = 'form' | 'advance' | 'charge' | 'melee' | 'cheer' | 'reset';

/**
 * The cast of the look-dev scene: wandering villagers, a gang of builders who
 * turn up wherever something is under construction, and two squads of
 * spearmen running a drill outside the gate.
 */
export class People {
  readonly crowd = new PuppetCrowd(64);
  private readonly rng = new Rng(4242);
  private readonly villagers: Villager[] = [];
  private readonly builders: Builder[] = [];
  private readonly soldiers: Soldier[] = [];
  private readonly particles: Particles;

  private drillPhase: DrillPhase = 'form';
  private drillTime = 0;
  drillEnabled = true;

  constructor(particles: Particles) {
    this.particles = particles;

    // Ten villagers.
    for (let i = 0; i < 10; i++) {
      const route = ROUTES[i % ROUTES.length] as Route;
      const puppet = this.crowd.add(civilianLook(this.rng), this.rng.next());
      const start = this.rng.int(0, route.length - 1);
      const offset: [number, number] = [this.rng.range(-0.7, 0.7), this.rng.range(-0.7, 0.7)];
      const [sx, sz] = route[start] as readonly [number, number];
      puppet.x = sx + offset[0];
      puppet.z = sz + offset[1];
      this.villagers.push({ puppet, route, leg: (start + 1) % route.length, pause: this.rng.range(0, 3), speed: this.rng.range(1.15, 1.6), offset });
    }

    // Three builders who wait by the well.
    for (let i = 0; i < 3; i++) {
      const home: [number, number] = [WELL.x - 2.4 + i * 0.8, WELL.z - 1.2 + (i % 2) * 0.7];
      const puppet = this.crowd.add({ ...civilianLook(this.rng), tunic: Pal.mudbrickLight, kilt: Pal.wool }, this.rng.next());
      puppet.x = home[0];
      puppet.z = home[1];
      puppet.yaw = 0.6;
      this.builders.push({ puppet, home, spot: null, face: [0, 0], state: 'home', timer: 0 });
    }

    // Two squads of ten spearmen: two ranks of five.
    for (const team of [0, 1] as const) {
      const colour = team === 0 ? Pal.indigo : Pal.madder;
      for (let rank = 0; rank < 2; rank++) {
        for (let file = 0; file < 5; file++) {
          const puppet = this.crowd.add(soldierLook(this.rng, colour), this.rng.next());
          this.soldiers.push({ puppet, team, rank, file, down: false, hitTimer: 0 });
        }
      }
    }
    this.placeSoldiersAtStart();
  }

  /** Send the builders to work around a site (world coordinates of its centre and size). */
  callBuilders(cx: number, cz: number, w: number, d: number): void {
    const spots: [number, number][] = [[cx + w / 2 + 1.0, cz + d * 0.2], [cx - w * 0.2, cz + d / 2 + 1.0], [cx + w * 0.25, cz + d / 2 + 1.1]];
    this.builders.forEach((b, i) => {
      b.spot = spots[i % spots.length] as [number, number];
      b.face = [cx, cz];
      b.state = 'going';
    });
  }

  /** Construction finished: cheer, then wander home. */
  releaseBuilders(): void {
    for (const b of this.builders) {
      if (b.state === 'working' || b.state === 'going') {
        b.state = 'cheering';
        b.timer = 2.4;
      }
    }
  }

  restartDrill(): void {
    this.drillPhase = 'form';
    this.drillTime = 0;
    this.placeSoldiersAtStart();
  }

  update(dt: number, time: number): void {
    this.updateVillagers(dt);
    this.updateBuilders(dt);
    this.updateDrill(dt);
    for (const p of this.crowd.puppets) p.y = heightAt(p.x, p.z);
    this.crowd.update(dt, time);
  }

  // ------------------------------------------------------------------ villagers

  private updateVillagers(dt: number): void {
    for (const v of this.villagers) {
      if (v.pause > 0) {
        v.pause -= dt;
        v.puppet.play('idle');
        continue;
      }
      const [tx, tz] = v.route[v.leg] as readonly [number, number];
      v.puppet.play('walk');
      if (v.puppet.stepToward(tx + v.offset[0], tz + v.offset[1], v.speed, dt)) {
        v.leg = (v.leg + 1) % v.route.length;
        if (this.rng.chance(0.55)) v.pause = this.rng.range(1.0, 4.5);
      }
    }
  }

  private updateBuilders(dt: number): void {
    for (const b of this.builders) {
      const p = b.puppet;
      switch (b.state) {
        case 'home':
          p.play('idle');
          break;
        case 'going': {
          const [tx, tz] = b.spot as readonly [number, number];
          p.play('walk');
          if (p.stepToward(tx, tz, 3.4, dt)) b.state = 'working';
          break;
        }
        case 'working':
          p.play('hammer');
          p.turnToward(Math.atan2(b.face[0] - p.x, b.face[1] - p.z), dt);
          break;
        case 'cheering':
          p.play('cheer');
          b.timer -= dt;
          if (b.timer <= 0) b.state = 'returning';
          break;
        case 'returning':
          p.play('walk');
          if (p.stepToward(b.home[0], b.home[1], 1.8, dt)) {
            b.state = 'home';
            b.spot = null;
          }
          break;
      }
    }
  }

  // ---------------------------------------------------------------------- drill

  /** Where a soldier stands in formation, given how far apart the two front ranks are. */
  private slot(s: Soldier, gap: number): [number, number] {
    const dir = s.team === 0 ? -1 : 1; // team 0 on the west, facing east
    const x = DRILL.x + dir * (gap / 2 + s.rank * 1.25);
    const z = DRILL.z + (s.file - 2) * 1.15 + (s.rank === 1 ? 0.3 : 0);
    return [x, z];
  }

  private facing(s: Soldier): number {
    return s.team === 0 ? Math.PI / 2 : -Math.PI / 2;
  }

  private placeSoldiersAtStart(): void {
    for (const s of this.soldiers) {
      const [x, z] = this.slot(s, 15);
      s.puppet.x = x;
      s.puppet.z = z;
      s.puppet.yaw = this.facing(s);
      s.puppet.play('idle', true);
      s.puppet.pose.rootPitch = 0;
      s.down = false;
      s.hitTimer = 0;
    }
  }

  private updateDrill(dt: number): void {
    if (!this.drillEnabled) {
      for (const s of this.soldiers) if (!s.down) s.puppet.play('idle');
      return;
    }
    this.drillTime += dt;
    const t = this.drillTime;
    const next = (phase: DrillPhase): void => {
      this.drillPhase = phase;
      this.drillTime = 0;
    };

    switch (this.drillPhase) {
      case 'form': {
        for (const s of this.soldiers) {
          s.puppet.play('idle');
          s.puppet.turnToward(this.facing(s), dt);
        }
        if (t > 1.6) next('advance');
        break;
      }
      case 'advance': {
        let arrived = true;
        for (const s of this.soldiers) {
          const [x, z] = this.slot(s, 7.5);
          s.puppet.play('march');
          if (!s.puppet.stepToward(x, z, 1.55, dt)) arrived = false;
        }
        if (arrived || t > 6) next('charge');
        break;
      }
      case 'charge': {
        let arrived = true;
        for (const s of this.soldiers) {
          const [x, z] = this.slot(s, 2.8);
          s.puppet.play('charge');
          if (!s.puppet.stepToward(x, z, 4.3, dt)) arrived = false;
          if (this.rng.chance(dt * 7)) this.footDust(s.puppet.x, s.puppet.z);
        }
        if (arrived || t > 2.5) {
          this.clash();
          next('melee');
        }
        break;
      }
      case 'melee': {
        for (const s of this.soldiers) {
          const p = s.puppet;
          if (s.down) {
            p.play('fall');
            continue;
          }
          p.turnToward(this.facing(s), dt);
          const [x, z] = this.slot(s, 2.8 + 0.25 * Math.sin(t * 1.3 + s.file));
          p.stepToward(x, z, 0.6, dt);
          if (s.hitTimer > 0) {
            s.hitTimer -= dt;
            p.play('hit');
            continue;
          }
          p.play(s.rank === 0 ? 'thrust' : 'brace');
          // Front-rank men take blows now and then; a few go down.
          if (s.rank === 0 && this.rng.chance(dt * 0.33)) {
            const standing = this.soldiers.filter((o) => o.team === s.team && !o.down).length;
            if (t > 2.5 && standing > 7 && this.rng.chance(0.4)) {
              s.down = true;
              p.play('fall', true);
              this.footDust(p.x, p.z);
            } else {
              s.hitTimer = 0.42;
              p.play('hit', true);
            }
            this.spark(p.x + (s.team === 0 ? 1.0 : -1.0), p.z);
          }
        }
        if (t > 9) next('cheer');
        break;
      }
      case 'cheer': {
        for (const s of this.soldiers) if (!s.down) s.puppet.play('cheer');
        if (t > 2.6) next('reset');
        break;
      }
      case 'reset': {
        let arrived = true;
        for (const s of this.soldiers) {
          if (s.down) {
            s.down = false;
            s.puppet.play('idle', true);
          }
          const [x, z] = this.slot(s, 15);
          s.puppet.play('march');
          if (!s.puppet.stepToward(x, z, 2.0, dt)) arrived = false;
        }
        if (arrived || t > 9) next('form');
        break;
      }
    }
  }

  private footDust(x: number, z: number): void {
    this.particles.emit({
      x, y: heightAt(x, z) + 0.15, z,
      vx: this.rng.range(-0.5, 0.5), vy: this.rng.range(0.3, 0.8), vz: this.rng.range(-0.5, 0.5),
      life: this.rng.range(0.9, 1.6), size: 0.5, sizeEnd: this.rng.range(1.4, 2.2), color: DUST, alpha: 0.32, lift: 0.1,
    });
  }

  private spark(x: number, z: number): void {
    for (let i = 0; i < 5; i++) {
      this.particles.emit({
        x, y: heightAt(x, z) + 1.4, z,
        vx: this.rng.range(-2.2, 2.2), vy: this.rng.range(0.5, 2.6), vz: this.rng.range(-2.2, 2.2),
        life: this.rng.range(0.25, 0.5), size: 0.16, sizeEnd: 0.03, color: SPARK, alpha: 1, lift: -6, glow: 1,
      });
    }
  }

  /** The moment the lines meet: a wall of dust and a spray of sparks. */
  private clash(): void {
    for (let i = 0; i < 16; i++) this.footDust(DRILL.x + this.rng.range(-1.6, 1.6), DRILL.z + this.rng.range(-3.2, 3.2));
    for (let i = 0; i < 5; i++) this.spark(DRILL.x + this.rng.range(-0.4, 0.4), DRILL.z + (i - 2) * 1.15);
  }
}

const DUST = new Color().copy(Pal.sand).lerp(new Color(1, 1, 1), 0.2);
const SPARK = new Color(1, 0.86, 0.5);
