import { Color, PointLight, Raycaster, Vector2 } from 'three';
import { hourAt, isNight } from '../core/clock';
import { Rng } from '../core/rng';
import { nearestNode, buildRoadGraph } from '../core/roads';
import type { BuildingId } from '../data/buildings';
import { plotToWorld, worldToPlot, type MapDef, type PlotDef } from '../data/map';
import { buildModel, type BuildingModel, type ModelSite } from '../kit/buildings';
import { kitGlobals } from '../kit/material';
import { Pal } from '../kit/palette';
import { Particles } from '../render/particles';
import { Site } from '../render/site';
import { Stage } from '../render/stage';
import { buildTerrain, buildWater } from '../render/terrain';
import { buildDressing } from './dressing';
import type { Game, GameEvent } from './game';
import { PlotMarker, type MarkerState } from './markers';
import { ui } from './store';
import { Townsfolk, type Place } from './townsfolk';

interface PlotView {
  def: PlotDef;
  site: Site;
  marker: PlotMarker;
  /** Ground height at the plot's origin. */
  y: number;
  ctx: ModelSite;
  /** Where townsfolk stop when they visit. */
  door: Place;
}

interface Lamp {
  light: PointLight;
  power: number;
  phase: number;
}

const LAMPS = 8;
/** How bright a building's fire is after dark; anything not listed is a hearth. */
const LAMP_POWER: Partial<Record<BuildingId, number>> = { ziggurat: 60, wall: 46, shrine: 34, market: 34 };
const LAMP_ORDER: BuildingId[] = ['ziggurat', 'wall', 'shrine', 'market', 'brickyard', 'house', 'woodcutter', 'fishery', 'farm', 'storehouse'];

/**
 * The city as you see it. It draws whatever the simulation says is there and
 * animates the changes: nothing here decides anything.
 */
export class CityScene {
  readonly stage: Stage;
  /** Time of the last frame, in milliseconds. Public so frames can be stepped by hand. */
  last = 0;
  private readonly game: Game;
  private readonly map: MapDef;
  private readonly canvas: HTMLCanvasElement;
  private readonly particles = new Particles(1600);
  private readonly people: Townsfolk;
  private readonly views: PlotView[] = [];
  private readonly byId = new Map<string, PlotView>();
  private readonly lamps: Lamp[] = [];
  private readonly rng = new Rng(99);
  private readonly raycaster = new Raycaster();
  private readonly ndc = new Vector2();
  private running = false;
  private smokeClock = 0;
  private shownHour = -1;
  private fpsClock = 0;
  private fpsFrames = 0;
  private pointer: [number, number] | null = null;
  private pointerMoved = false;
  private press: [number, number] | null = null;
  private dragging = false;

  constructor(canvas: HTMLCanvasElement, game: Game) {
    this.game = game;
    this.canvas = canvas;
    const map = (this.map = game.map);
    this.stage = new Stage(canvas, { focus: [map.view.x, 0, map.view.z], fitWidth: map.view.width, fitHeight: map.view.height, shadowExtent: 92, minZoom: 0.34 });
    const scene = this.stage.scene;

    scene.add(buildTerrain(map));
    scene.add(buildWater(map));
    scene.add(buildDressing(map));
    scene.add(this.particles.points);

    this.people = new Townsfolk(map);
    scene.add(this.people.crowd.group);

    const graph = buildRoadGraph(map.roads);
    for (const def of map.plots) {
      const y = map.heightAt(def.x, def.z);
      const site = new Site(this.particles, def.x, y, def.z, def.rot, def.seed);
      const marker = new PlotMarker(map, def);
      // The door: the point on the plot's edge nearest a road, a step outside it.
      const [mx, mz] = plotToWorld(def, def.cx, def.cz);
      const node = graph.nodes[nearestNode(graph, mx, mz)] as { x: number; z: number };
      const [lx, lz] = worldToPlot(def, node.x, node.z);
      const ex = Math.min(def.cx + def.w / 2, Math.max(def.cx - def.w / 2, lx)), ez = Math.min(def.cz + def.d / 2, Math.max(def.cz - def.d / 2, lz));
      const [wx, wz] = plotToWorld(def, ex, ez);
      const gap = Math.hypot(node.x - wx, node.z - wz) || 1;
      const door = { x: wx + ((node.x - wx) / gap) * 0.9, z: wz + ((node.z - wz) / gap) * 0.9 };
      const view: PlotView = { def, site, marker, y, ctx: { w: def.w, d: def.d, length: def.length, gateZ: def.gateZ, water: map.waterY - y }, door };
      this.views.push(view);
      this.byId.set(def.id, view);
      scene.add(site.group, marker.mesh);
    }

    for (let i = 0; i < LAMPS; i++) {
      const light = new PointLight(0xffa24a, 0, 22, 1.7);
      scene.add(light);
      this.lamps.push({ light, power: 0, phase: this.rng.range(0, 10) });
    }

    this.sync();
    game.on((e) => this.handle(e));

    canvas.addEventListener('pointermove', (e) => {
      this.pointer = [e.clientX, e.clientY];
      this.pointerMoved = true;
      if (this.press && Math.hypot(e.clientX - this.press[0], e.clientY - this.press[1]) > 6) this.dragging = true;
    });
    canvas.addEventListener('pointerleave', () => {
      this.pointer = null;
      this.pointerMoved = true;
    });
    canvas.addEventListener('pointerdown', (e) => {
      if (e.button === 0) this.press = [e.clientX, e.clientY];
      this.dragging = false;
    });
    canvas.addEventListener('pointerup', (e) => {
      const click = e.button === 0 && this.press !== null && !this.dragging;
      this.press = null;
      this.dragging = false;
      if (click) this.game.select(this.pick(e.clientX, e.clientY));
    });
  }

  // ------------------------------------------------------------- city → scene

  /** Make the scene match the city exactly, with no animation. */
  sync(): void {
    const city = this.game.city;
    this.people.reset();
    for (const v of this.views) {
      const ps = city.plot(v.def.id);
      v.site.clear();
      if (!ps || !ps.building) continue;
      if (ps.level > 0) v.site.place(this.model(v, ps.building, ps.level, 0));
      if (ps.job?.active) this.begin(v, ps.building, ps.job.level, ps.level, true);
    }
    this.refresh();
  }

  private handle(e: GameEvent): void {
    if (e.type === 'reset') {
      this.sync();
      return;
    }
    if (e.type === 'epoch') {
      this.celebrate();
      return;
    }
    if (e.type !== 'started' && e.type !== 'built' && e.type !== 'demolished') return;
    const v = this.byId.get(e.plot);
    if (!v) return;
    switch (e.type) {
      case 'started':
        this.begin(v, e.building, e.level, e.from, true);
        break;
      case 'built':
        v.site.finish(this.model(v, e.building, e.level, 0));
        this.people.releaseBuilders(v.def.id);
        this.refresh();
        break;
      case 'demolished':
        v.site.raze();
        this.people.releaseBuilders(v.def.id, false);
        this.refresh();
        break;
    }
  }

  /** Start drawing a job: the model to raise, the scaffold, and the builders. */
  private begin(v: PlotView, building: BuildingId, level: number, from: number, callBuilders: boolean): void {
    const next = this.model(v, building, level, from);
    // A rebuild changes every part; an addition leaves the old ones standing.
    const rebuild = from > 0 && next.partCount > 0 && !hasStanding(next);
    v.site.begin(next, { replace: rebuild, scaffold: from === 0 || rebuild || building === 'ziggurat' });
    if (!callBuilders) return;
    const c = next.core;
    let spots: [number, number][] = [[c.x + c.w / 2 + 0.9, c.z + c.d * 0.2], [c.x - c.w * 0.2, c.z + c.d / 2 + 0.9], [c.x - c.w / 2 - 0.9, c.z], [c.x + c.w * 0.2, c.z - c.d / 2 - 0.9]];
    let face: [number, number] = [c.x, c.z];
    if (building === 'wall') {
      const gz = v.def.gateZ ?? 0;
      spots = [[-c.w / 2 - 1.3, gz - 2.6], [-c.w / 2 - 1.3, gz + 2.6]];
      face = [0, gz];
    }
    const dry = spots.map(([lx, lz]) => plotToWorld(v.def, lx, lz)).filter(([x, z]) => this.map.heightAt(x, z) > this.map.waterY + 0.1);
    if (dry.length > 0) this.people.callBuilders(v.def.id, dry, plotToWorld(v.def, face[0], face[1]));
  }

  private model(v: PlotView, building: BuildingId, level: number, prevLevel: number): BuildingModel {
    return buildModel(building, level, v.def.seed, prevLevel, v.ctx);
  }

  /** After the set of standing buildings changes: where people walk, and which fires burn at night. */
  private refresh(): void {
    const city = this.game.city;
    const standing = this.views.filter((v) => (city.plot(v.def.id)?.level ?? 0) > 0);
    this.people.setPlaces(standing.filter((v) => v.def.kind !== 'wall').map((v) => v.door));

    const camp = this.map.camp;
    const fires: { x: number; y: number; z: number; power: number }[] = [{ x: camp.x + 0.3, y: this.map.heightAt(camp.x, camp.z) + 0.9, z: camp.z + 0.7, power: 26 }];
    const ranked = standing.slice().sort((a, b) => LAMP_ORDER.indexOf(city.plot(a.def.id)?.building as BuildingId) - LAMP_ORDER.indexOf(city.plot(b.def.id)?.building as BuildingId));
    for (const v of ranked) {
      const building = city.plot(v.def.id)?.building as BuildingId;
      const lamp = this.model(v, building, city.plot(v.def.id)?.level ?? 1, 0).lamp;
      if (!lamp) continue;
      const [x, z] = plotToWorld(v.def, lamp[0], lamp[2]);
      fires.push({ x, y: v.y + lamp[1], z, power: LAMP_POWER[building] ?? 24 });
    }
    this.lamps.forEach((lamp, i) => {
      const f = fires[i];
      lamp.power = f ? f.power : 0;
      if (f) lamp.light.position.set(f.x, f.y, f.z);
    });
  }

  /** A new epoch: gold rises over the whole town. */
  private celebrate(): void {
    const city = this.game.city;
    const spots: [number, number, number][] = [[this.map.plaza.x, 0.3, this.map.plaza.z]];
    for (const v of this.views) if ((city.plot(v.def.id)?.level ?? 0) > 0 && v.def.kind !== 'wall') spots.push([v.def.x, v.y + 0.5, v.def.z]);
    for (const [x, y, z] of spots) {
      for (let i = 0; i < 26; i++) {
        this.particles.emit({
          x: x + this.rng.range(-3.5, 3.5), y: y + this.rng.range(0, 2.5), z: z + this.rng.range(-3.5, 3.5),
          vx: this.rng.range(-0.3, 0.3), vy: this.rng.range(1.4, 3.6), vz: this.rng.range(-0.3, 0.3),
          life: this.rng.range(1.4, 3.0), size: this.rng.range(0.18, 0.34), sizeEnd: 0.05, color: MOTE, alpha: 0.95, lift: 0.5, glow: 1,
        });
      }
    }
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

  frame(now: number): void {
    const elapsed = Math.max(0, (now - this.last) / 1000);
    const dt = Math.min(0.05, elapsed);
    this.last = now;
    const time = now / 1000;
    const game = this.game, city = game.city;

    game.advance(dt);
    const gdt = Math.min(0.2, dt * game.speed);

    if (this.pointerMoved && !this.dragging) {
      this.pointerMoved = false;
      const hover = this.pointer ? this.pick(this.pointer[0], this.pointer[1]) : null;
      if (hover !== ui.getState().hover) ui.setState({ hover });
    }

    const { selected, hover } = ui.getState();
    for (const v of this.views) {
      const id = v.def.id, ps = city.plot(id);
      if (ps?.job?.active) v.site.setProgress(Math.min(1, (ps.job.done + game.lead) / ps.job.total));
      v.site.update(gdt);
      let state: MarkerState = 'hidden';
      if (id === selected) state = 'selected';
      else if (id === hover) state = 'hover';
      else if (!city.unlocked(id)) state = 'hidden';
      else if (!ps?.building) state = 'empty';
      else if (ps.level === 0 && ps.job && !ps.job.active) state = 'queued';
      v.marker.set(state, time);
    }

    const hour = hourAt(game.time);
    if (Math.abs(hour - this.shownHour) > 0.004) {
      this.shownHour = hour;
      this.stage.setHour(hour);
    }

    this.people.setPopulation(city.state.population);
    this.people.update(gdt, time, isNight(hour));
    this.smoke(gdt);

    const night = kitGlobals.uGlow.value;
    for (const lamp of this.lamps) {
      const flicker = 0.86 + 0.14 * Math.sin(time * 9.0 + lamp.phase) * Math.sin(time * 5.3 + lamp.phase * 2.1);
      lamp.light.intensity = lamp.power * night * flicker;
    }

    this.particles.update(gdt, this.stage.pixelsPerUnit, this.stage.ambientTint);
    this.stage.render(time);

    this.fpsFrames++;
    this.fpsClock += elapsed;
    if (this.fpsClock >= 1) {
      ui.setState({ fps: Math.round(this.fpsFrames / this.fpsClock) });
      this.fpsClock = 0;
      this.fpsFrames = 0;
    }
  }

  /** Cooking fires, kilns and altars: thin smoke from everything that burns. */
  private smoke(dt: number): void {
    this.smokeClock += dt;
    if (this.smokeClock < 0.4) return;
    this.smokeClock = 0;
    const city = this.game.city;
    const camp = this.map.camp;
    this.puff(camp.x + 0.3, this.map.heightAt(camp.x, camp.z) + 0.35, camp.z + 0.7);
    for (const v of this.views) {
      if ((city.plot(v.def.id)?.level ?? 0) < 1 || v.site.busy) continue;
      const sources = v.site.current?.smoke;
      if (!sources) continue;
      for (const [lx, ly, lz] of sources) {
        if (this.rng.chance(0.3)) continue;
        const [x, z] = plotToWorld(v.def, lx, lz);
        this.puff(x, v.y + ly, z);
      }
    }
  }

  private puff(x: number, y: number, z: number): void {
    this.particles.emit({
      x: x + this.rng.range(-0.08, 0.08), y, z: z + this.rng.range(-0.08, 0.08),
      vx: 0.35 + this.rng.range(-0.1, 0.1), vy: this.rng.range(0.7, 1.0), vz: -0.15 + this.rng.range(-0.1, 0.1),
      life: this.rng.range(4.5, 6.5), size: 0.35, sizeEnd: this.rng.range(2.0, 3.0), color: SMOKE, alpha: 0.2, lift: 0.12,
    });
  }

  // -------------------------------------------------------------------- picking

  /** The plot under a point on the screen, if any. */
  private pick(clientX: number, clientY: number): string | null {
    const rect = this.canvas.getBoundingClientRect();
    this.ndc.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    this.raycaster.setFromCamera(this.ndc, this.stage.camera);
    const o = this.raycaster.ray.origin, d = this.raycaster.ray.direction;
    const city = this.game.city;
    let best: string | null = null, bestT = Infinity;
    for (const v of this.views) {
      const p = v.def;
      const [ox, oz] = worldToPlot(p, o.x, o.z);
      const cos = Math.cos(p.rot), sin = Math.sin(p.rot);
      const dx = d.x * cos - d.z * sin, dz = d.x * sin + d.z * cos;
      let t = hitBox(ox, o.y, oz, dx, d.y, dz, p.cx - p.w / 2, v.y - 0.5, p.cz - p.d / 2, p.cx + p.w / 2, v.y + 0.3, p.cz + p.d / 2);
      const c = v.site.current?.core;
      if (c && city.plot(p.id)?.building) {
        t = Math.min(t, hitBox(ox, o.y, oz, dx, d.y, dz, c.x - c.w / 2, v.y, c.z - c.d / 2, c.x + c.w / 2, v.y + (c.y ?? 0) + c.h, c.z + c.d / 2));
      }
      if (t < bestT) {
        bestT = t;
        best = p.id;
      }
    }
    return best;
  }
}

/** Does a model keep some parts standing (so it is an addition, not a rebuild)? */
function hasStanding(model: BuildingModel): boolean {
  const part = model.geometry.getAttribute('aPart').array as Float32Array;
  for (let i = 3; i < part.length; i += 4) if ((part[i] as number) < 0) return true;
  return false;
}

/** Where a ray enters a box, as a distance along the ray, or Infinity if it misses. */
function hitBox(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): number {
  let tMin = -Infinity, tMax = Infinity;
  const axis = (o: number, d: number, lo: number, hi: number): boolean => {
    if (Math.abs(d) < 1e-9) return o >= lo && o <= hi;
    let a = (lo - o) / d, b = (hi - o) / d;
    if (a > b) [a, b] = [b, a];
    tMin = Math.max(tMin, a);
    tMax = Math.min(tMax, b);
    return tMin <= tMax;
  };
  if (!axis(ox, dx, x0, x1) || !axis(oy, dy, y0, y1) || !axis(oz, dz, z0, z1)) return Infinity;
  return tMax < 0 ? Infinity : tMin;
}

const SMOKE = new Color(0.86, 0.84, 0.82);
const MOTE = new Color().copy(Pal.gold).lerp(new Color(1, 0.95, 0.7), 0.4);
