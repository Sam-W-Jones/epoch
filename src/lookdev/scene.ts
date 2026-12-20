import { Color, PointLight } from 'three';
import { Rng } from '../core/rng';
import { HOUSE_MAX_LEVEL, buildHouse, houseStage } from '../kit/two-rivers/house';
import { WALL_MAX_TIER, buildWall } from '../kit/two-rivers/wall';
import { ZIGGURAT_MAX_LEVEL, buildZiggurat } from '../kit/two-rivers/ziggurat';
import { kitGlobals } from '../kit/material';
import { Particles } from '../render/particles';
import { Site } from '../render/site';
import { Stage } from '../render/stage';
import { buildTerrain, buildWater } from '../render/terrain';
import { buildDressing } from './dressing';
import { GATE, LOOKDEV_GROUND, PLAZA, PLOTS, POTTERY, WALL, ZIGGURAT, heightAt } from './layout';
import { People } from './people';
import { store } from './store';

interface HouseSite {
  site: Site;
  level: number;
  seed: number;
  x: number;
  z: number;
}

/** Where a house's cooking smoke rises from, in plot-local coordinates. */
function smokeSource(level: number): [number, number, number] {
  if (level <= 2) return [2.4, 0.5, 1.5];
  if (level === 3) return [-0.2, 3.2, -1.9];
  if (level === 4) return [1.9, 1.1, 1.3];
  return [3.3, 1.2, -0.2];
}

/**
 * The look-dev scene: a slice of a Bronze Age town assembled from the kit,
 * with buttons to exercise every kind of visual change the game will have.
 */
export class LookdevScene {
  readonly stage: Stage;
  private readonly particles = new Particles();
  private readonly people: People;
  private readonly houses: HouseSite[] = [];
  private readonly ziggurat: Site;
  private readonly wall: Site;
  private readonly lamps: { light: PointLight; power: number; phase: number }[] = [];
  private readonly rng = new Rng(99);
  private zigguratLevel = 1;
  private wallTier = 1;
  private last = 0;
  private smokeClock = 0;
  private clock = 0;
  private queue: { at: number; run: () => void }[] = [];
  private fpsClock = 0;
  private fpsFrames = 0;
  private running = false;

  constructor(canvas: HTMLCanvasElement) {
    this.stage = new Stage(canvas);
    const scene = this.stage.scene;

    scene.add(buildTerrain(LOOKDEV_GROUND));
    scene.add(buildWater(LOOKDEV_GROUND));
    scene.add(buildDressing());
    scene.add(this.particles.points);

    this.people = new People(this.particles);
    scene.add(this.people.crowd.group);

    for (const plot of PLOTS) {
      const site = new Site(this.particles, plot.x, heightAt(plot.x, plot.z), plot.z, 0, plot.seed);
      site.place(buildHouse(plot.level, plot.seed));
      scene.add(site.group);
      this.houses.push({ site, level: plot.level, seed: plot.seed, x: plot.x, z: plot.z });
    }

    this.ziggurat = new Site(this.particles, ZIGGURAT.x, 0, ZIGGURAT.z, 0, 301);
    this.ziggurat.place(buildZiggurat(this.zigguratLevel));
    scene.add(this.ziggurat.group);

    this.wall = new Site(this.particles, WALL.x, 0, WALL.z, 0, 401);
    this.wall.place(buildWall(this.wallTier, WALL.length, WALL.gateZ, 401));
    scene.add(this.wall.group);

    // Warm lamps that come up at dusk: hearths, the plaza, the gate, the temple stair.
    const lampAt = (x: number, y: number, z: number, power: number): void => {
      const light = new PointLight(0xffa24a, 0, 22, 1.7);
      light.position.set(x, y, z);
      scene.add(light);
      this.lamps.push({ light, power, phase: this.rng.range(0, 10) });
    };
    lampAt(GATE.x + 1.5, 3.2, GATE.z, 46);
    lampAt(PLAZA.x + 2, 2.6, PLAZA.z + 1, 40);
    lampAt(ZIGGURAT.x + 10.5, 6.0, ZIGGURAT.z, 60);
    lampAt(PLOTS[0].x + 2.4, 1.4, PLOTS[0].z + 1.5, 26);
    lampAt(PLOTS[3].x + 1.8, 1.8, PLOTS[3].z + 1.4, 26);
    lampAt(PLOTS[2].x + 2.4, 1.4, PLOTS[2].z + 1.5, 22);
    lampAt(POTTERY.x, 1.6, POTTERY.z + 1.2, 24);

    store.setState({ houseLevel: this.hero.level, zigguratLevel: this.zigguratLevel, wallTier: this.wallTier, hour: this.stage.hour });
    this.applyHour(this.stage.hour);
  }

  private get hero(): HouseSite {
    return this.houses[0] as HouseSite;
  }

  // -------------------------------------------------------------------- actions

  setHour(hour: number): void {
    this.applyHour(hour);
    store.setState({ hour: this.stage.hour });
  }

  setPlaying(playing: boolean): void {
    store.setState({ playing });
  }

  setDrill(on: boolean): void {
    this.people.drillEnabled = on;
    if (on) this.people.restartDrill();
    store.setState({ drill: on });
  }

  /** Upgrade the hero dwelling one level (wrapping back to a reed house after the last). */
  upgradeHouse(): void {
    const h = this.hero;
    if (h.site.busy) return;
    store.setState({ houseBusy: true });
    this.upgrade(h, true, () => store.setState({ houseBusy: false, houseLevel: h.level }));
  }

  /** Upgrade every other house by one level, a moment apart. */
  growTown(): void {
    if (this.queue.length > 0) return;
    const others = this.houses.slice(1).filter((h) => !h.site.busy && h.level < HOUSE_MAX_LEVEL);
    if (others.length === 0) return;
    store.setState({ townBusy: true });
    let pending = others.length;
    others.forEach((h, i) => {
      this.queue.push({
        at: this.clock + i * 0.65,
        run: () => this.upgrade(h, false, () => {
          pending--;
          if (pending === 0) store.setState({ townBusy: false });
        }),
      });
    });
  }

  raiseZiggurat(): void {
    if (this.ziggurat.busy) return;
    const prev = this.zigguratLevel;
    const next = prev >= ZIGGURAT_MAX_LEVEL ? 1 : prev + 1;
    const restart = next < prev;
    store.setState({ zigguratBusy: true });
    this.ziggurat.build(buildZiggurat(next, restart ? 0 : prev), {
      duration: restart ? 7 : 6,
      replace: restart,
      onDone: () => {
        this.zigguratLevel = next;
        this.ziggurat.place(buildZiggurat(next));
        store.setState({ zigguratBusy: false, zigguratLevel: next });
      },
    });
  }

  upgradeWall(): void {
    if (this.wall.busy) return;
    const next = this.wallTier >= WALL_MAX_TIER ? 1 : this.wallTier + 1;
    store.setState({ wallBusy: true });
    this.wall.build(buildWall(next, WALL.length, WALL.gateZ, 401), {
      duration: next === 1 ? 5 : 8,
      replace: true,
      onDone: () => {
        this.wallTier = next;
        store.setState({ wallBusy: false, wallTier: next });
      },
    });
  }

  private upgrade(h: HouseSite, withBuilders: boolean, done: () => void): void {
    const prev = h.level;
    const next = prev >= HOUSE_MAX_LEVEL ? 1 : prev + 1;
    const replace = houseStage(next) !== houseStage(prev);
    const model = buildHouse(next, h.seed, replace ? 0 : prev);
    if (withBuilders) this.people.callBuilders(h.x + model.core.x, h.z + model.core.z, model.core.w, model.core.d);
    h.site.build(model, {
      duration: replace ? 6.5 : 3.6,
      replace,
      onDone: () => {
        h.level = next;
        // Swap in a copy where every part is animatable, ready for a later rebuild.
        h.site.place(buildHouse(next, h.seed));
        if (withBuilders) this.people.releaseBuilders();
        done();
      },
    });
  }

  // ----------------------------------------------------------------------- loop

  start(): void {
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    const tick = (now: number): void => {
      if (!this.running) return;
      this.frame(now);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  stop(): void {
    this.running = false;
  }

  resize(width: number, height: number): void {
    this.stage.resize(width, height);
  }

  private frame(now: number): void {
    const elapsed = Math.max(0, (now - this.last) / 1000);
    const dt = Math.min(0.05, elapsed);
    this.last = now;
    const time = now / 1000;

    if (store.getState().playing) {
      // A full day every 80 seconds.
      this.applyHour(this.stage.hour + (dt * 24) / 80);
      store.setState({ hour: this.stage.hour });
    }

    // Staggered work runs on scene time, so it keeps step with the animation.
    this.clock += dt;
    if (this.queue.length > 0) {
      const due = this.queue.filter((q) => q.at <= this.clock);
      this.queue = this.queue.filter((q) => q.at > this.clock);
      for (const q of due) q.run();
    }

    for (const h of this.houses) h.site.update(dt);
    this.ziggurat.update(dt);
    this.wall.update(dt);
    this.people.update(dt, time);
    this.smoke(dt);

    const night = kitGlobals.uGlow.value;
    for (const lamp of this.lamps) {
      const flicker = 0.86 + 0.14 * Math.sin(time * 9.0 + lamp.phase) * Math.sin(time * 5.3 + lamp.phase * 2.1);
      lamp.light.intensity = lamp.power * night * flicker;
    }

    this.particles.update(dt, this.stage.pixelsPerUnit, this.stage.ambientTint);
    this.stage.render(time);

    this.fpsFrames++;
    this.fpsClock += elapsed;
    if (this.fpsClock >= 1) {
      store.setState({ fps: Math.round(this.fpsFrames / this.fpsClock) });
      this.fpsClock = 0;
      this.fpsFrames = 0;
    }
  }

  private applyHour(hour: number): void {
    this.stage.setHour(hour);
  }

  /** Thin cooking smoke from every finished house. */
  private smoke(dt: number): void {
    this.smokeClock += dt;
    if (this.smokeClock < 0.22) return;
    this.smokeClock = 0;
    for (const h of this.houses) {
      if (h.site.busy) continue;
      const [lx, ly, lz] = smokeSource(h.level);
      this.particles.emit({
        x: h.x + lx + this.rng.range(-0.08, 0.08), y: h.site.group.position.y + ly, z: h.z + lz + this.rng.range(-0.08, 0.08),
        vx: 0.35 + this.rng.range(-0.1, 0.1), vy: this.rng.range(0.7, 1.0), vz: -0.15 + this.rng.range(-0.1, 0.1),
        life: this.rng.range(4.5, 6.5), size: 0.35, sizeEnd: this.rng.range(2.0, 3.0), color: SMOKE, alpha: 0.2, lift: 0.12,
      });
    }
  }
}

const SMOKE = new Color(0.86, 0.84, 0.82);
