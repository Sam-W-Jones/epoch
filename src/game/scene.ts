import { AdditiveBlending, BufferAttribute, Color, CylinderGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, Plane, PointLight, Raycaster, RingGeometry, Vector2, Vector3, type BufferGeometry } from 'three';
import { hourAt, isNight } from '../core/clock';
import { Rng } from '../core/rng';
import { nearestNode, buildRoadGraph } from '../core/roads';
import type { BuildingId } from '../data/buildings';
import { plotToWorld, worldToPlot, type MapDef, type PlotDef, type WorkSpot } from '../data/map';
import type { Heritage } from '../data/heritage';
import type { TechId } from '../data/techs';
import type { Kit } from '../kit/kit';
import { KITS } from '../kit/kits';
import { kitGlobals } from '../kit/material';
import type { BuildingModel, ModelSite, WorkCtx } from '../kit/model';
import { Pal } from '../kit/palette';
import { Particles } from '../render/particles';
import { Site } from '../render/site';
import { Stage } from '../render/stage';
import { buildTerrain, buildWater } from '../render/terrain';
import type { Game, GameEvent } from './game';
import { PlotMarker, type MarkerState } from './markers';
import { ui } from './store';
import { Townsfolk, type Place } from './townsfolk';
import { Weather } from './weather';

interface PlotView {
  def: PlotDef;
  site: Site;
  marker: PlotMarker;
  /** The middle of the plot's ground, and how far that is from the middle of the square. */
  centre: { x: number; z: number };
  reach: number;
  /** Ground height at the plot's origin. */
  y: number;
  ctx: ModelSite;
  /** Where townsfolk stop when they visit. */
  door: Place;
}

/** A public work's place on the map: empty ground until its discovery is made. */
interface WorkView {
  spot: WorkSpot;
  site: Site;
  y: number;
  ctx: WorkCtx;
  tech: TechId;
  /** How far it stands from the middle of the square. */
  reach: number;
  /** Where townsfolk stop, if they come here at all. */
  visit: Place | null;
}

/** The change of epoch, spreading out from the square. */
interface Wave {
  r: number;
  owed: number;
  passed: Set<Site>;
}

const WAVE_SPEED = 8.5, WAVE_END = 84;
/** How tall the curtain of light over the ring stands, in metres. */
const WAVE_HEIGHT = 2.6;
const WAVE_GOLD = new Color(1.0, 0.64, 0.2);

/**
 * The ring an epoch change sends out, at unit radius: a band of light on the
 * ground, brightest at its leading edge, under a low curtain that fades
 * upward. It is additive, so black is nothing at all.
 */
function buildRing(clip: Plane[]): { group: Group; material: MeshBasicMaterial } {
  const material = new MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false, side: DoubleSide, toneMapped: false, clippingPlanes: clip });
  const paint = (geometry: BufferGeometry, level: (i: number, count: number) => number): void => {
    const count = geometry.getAttribute('position').count, colours = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) WAVE_GOLD.clone().multiplyScalar(level(i, count)).toArray(colours, i * 3);
    geometry.setAttribute('color', new BufferAttribute(colours, 3));
  };
  const SIDES = 160;
  // Rows run from the inner edge outward: dark behind, bright at the front.
  const band = new RingGeometry(0.9, 1, SIDES, 2);
  band.rotateX(-Math.PI / 2);
  paint(band, (i) => [0, 0.3, 1][Math.floor(i / (SIDES + 1))] ?? 0);
  // Rows run from the top down.
  const curtain = new CylinderGeometry(1, 1, 1, SIDES, 2, true);
  curtain.translate(0, 0.5, 0);
  paint(curtain, (i) => [0, 0.14, 0.55][Math.floor(i / (SIDES + 1))] ?? 0);
  const group = new Group();
  const flat = new Mesh(band, material), wall = new Mesh(curtain, material);
  wall.scale.y = WAVE_HEIGHT;
  flat.renderOrder = wall.renderOrder = 5;
  flat.frustumCulled = wall.frustumCulled = false;
  group.add(flat, wall);
  group.visible = false;
  return { group, material };
}
const CAMP_SEED = 4177;

interface Lamp {
  light: PointLight;
  power: number;
  phase: number;
}

/** How far out from a river plot the far bank's waterline lies, along the plot's own z. */
function farBank(map: MapDef, def: PlotDef): number {
  let wet = false;
  for (let t = def.d / 2; t < 40; t += 0.25) {
    const [x, z] = plotToWorld(def, def.cx + 0.6, def.cz + t);
    const under = map.heightAt(x, z) < map.waterY - 0.02;
    if (under) wet = true;
    else if (wet) return t;
  }
  return 15.6;
}

const LAMPS = 8;
/** How bright a building's fire is after dark; anything not listed is a hearth. */
const LAMP_POWER: Partial<Record<BuildingId, number>> = { ziggurat: 60, wall: 46, shrine: 34, market: 34 };
const LAMP_ORDER: BuildingId[] = ['ziggurat', 'wall', 'shrine', 'market', 'brickyard', 'house', 'woodcutter', 'fishery', 'farm', 'storehouse'];
/** Where a public work's fire ranks among them: after the great buildings, before the hearths. */
const WORK_LAMP_RANK = 3.5;

/**
 * The city as you see it. It draws whatever the simulation says is there and
 * animates the changes: nothing here decides anything.
 *
 * A scene is built for one heritage's ground and kit. When a city of another
 * heritage takes this one's place, dispose of the scene and build another.
 */
export class CityScene {
  readonly stage: Stage;
  /** Whose ground this is. */
  readonly heritage: Heritage;
  private readonly kit: Kit;
  private readonly unlisten: () => void;
  /** Time of the last frame, in milliseconds. Public so frames can be stepped by hand. */
  last = 0;
  private readonly game: Game;
  private readonly map: MapDef;
  private readonly canvas: HTMLCanvasElement;
  private readonly particles = new Particles(2600);
  private readonly weather: Weather;
  private readonly people: Townsfolk;
  private readonly views: PlotView[] = [];
  private readonly byId = new Map<string, PlotView>();
  private readonly works: WorkView[] = [];
  private readonly campSite: Site;
  private readonly kerbSite: Site;
  private readonly kerbCtx: WorkCtx;
  private wave: Wave | null = null;
  private ring: { group: Group; material: MeshBasicMaterial };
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
    const heritage = (this.heritage = game.heritage);
    const kit = (this.kit = KITS[heritage.id]);
    const map = (this.map = heritage.map);
    this.stage = new Stage(canvas, { focus: [map.view.x, 0, map.view.z], fitWidth: map.view.width, fitHeight: map.view.height, shadowExtent: 92, minZoom: 0.34 });
    const scene = this.stage.scene;

    scene.add(buildTerrain(map, kit.ground));
    const water = buildWater(map, kit.ground);
    scene.add(water);
    scene.add(kit.dressing(map));
    scene.add(this.particles.points);
    this.weather = new Weather(this.stage, this.particles, map, water, kit);

    this.people = new Townsfolk(map, kit.dress);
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
      const view: PlotView = { def, site, marker, centre: { x: mx, z: mz }, reach: Math.hypot(mx - map.plaza.x, mz - map.plaza.z), y, ctx: { w: def.w, d: def.d, length: def.length, gateZ: def.gateZ, water: map.waterY - y, far: def.kind === 'river' ? farBank(map, def) : undefined }, door };
      this.views.push(view);
      this.byId.set(def.id, view);
      scene.add(site.group, marker.mesh);
    }

    // Public works: a site for each, standing empty until its discovery is made.
    const seen = new Map<string, number>();
    for (const spot of map.works) {
      const y = spot.lines ? 0 : spot.ground === 'water' ? map.waterY : map.heightAt(spot.x, spot.z);
      const index = seen.get(spot.work) ?? 0;
      seen.set(spot.work, index + 1);
      const site = new Site(this.particles, spot.x, y, spot.z, spot.rot, spot.seed);
      let visit: Place | null = null;
      if (spot.visit) {
        const [vx, vz] = plotToWorld(spot, 0, spot.d / 2 + 0.7);
        visit = { x: vx, z: vz };
      }
      this.works.push({ spot, site, y, ctx: this.workCtx(spot, y, index), tech: heritage.techOfWork(spot.work).id, reach: Math.hypot(spot.x - map.plaza.x, spot.z - map.plaza.z), visit });
      scene.add(site.group);
    }
    this.campSite = new Site(this.particles, map.camp.x, map.heightAt(map.camp.x, map.camp.z), map.camp.z, 0, CAMP_SEED);
    this.kerbSite = new Site(this.particles, 0, 0, 0, 0, CAMP_SEED + 1);
    // The ring stops at the edge of the valley rather than running on into the air.
    const S = map.slab;
    this.ring = buildRing([new Plane(new Vector3(1, 0, 0), -S.x0), new Plane(new Vector3(-1, 0, 0), S.x1), new Plane(new Vector3(0, 0, 1), -S.z0), new Plane(new Vector3(0, 0, -1), S.z1)]);
    this.ring.group.position.set(map.plaza.x, map.heightAt(map.plaza.x, map.plaza.z) + 0.16, map.plaza.z);
    this.stage.renderer.localClippingEnabled = true;
    this.stage.scene.add(this.ring.group);
    this.kerbCtx = this.workCtx({ work: 'kerbs', x: 0, z: 0, rot: 0, w: 0, d: 0, ground: 'street', lines: true, seed: CAMP_SEED + 2 }, 0, 0);
    scene.add(this.campSite.group, this.kerbSite.group);

    for (let i = 0; i < LAMPS; i++) {
      const light = new PointLight(0xffa24a, 0, 22, 1.7);
      scene.add(light);
      this.lamps.push({ light, power: 0, phase: this.rng.range(0, 10) });
    }

    this.sync();
    this.unlisten = game.on((e) => this.handle(e));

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
    for (const w of this.works) {
      w.site.clear();
      const rank = city.techRank(w.tech);
      if (rank > 0) w.site.place(this.kit.work(w.spot.work, rank, 0, w.ctx));
    }
    this.wave = null;
    this.ring.group.visible = false;
    this.campSite.place(this.kit.camp(city.state.epoch, CAMP_SEED));
    this.kerbSite.clear();
    if (city.state.epoch >= 2) this.kerbSite.place(this.kit.kerbs(this.kerbCtx));
    this.weather.sync(city);
    this.refresh();
  }

  /** What a public work's recipe may ask of the map, in the work's own frame. */
  private workCtx(spot: WorkSpot, y: number, index: number): WorkCtx {
    const map = this.map;
    const [px, pz] = worldToPlot(spot, map.plaza.x, map.plaza.z);
    return {
      seed: spot.seed, index, w: spot.w, d: spot.d,
      ground: (lx, lz) => {
        const [x, z] = plotToWorld(spot, lx, lz);
        return map.heightAt(x, z) - y;
      },
      water: map.waterY - y,
      onRoad: (lx, lz) => {
        const [x, z] = plotToWorld(spot, lx, lz);
        return map.roadness(x, z) < 1;
      },
      plaza: { x: px, z: pz, w: map.plaza.w, d: map.plaza.d },
      canals: map.canals,
      streets: map.paving,
    };
  }

  /** A discovery has been made: if it adds something to the map, raise it. */
  private raiseWork(tech: TechId, rank: number): void {
    const work = this.heritage.techs[tech]?.work;
    if (!work) return;
    for (const w of this.works) {
      if (w.spot.work !== work) continue;
      const model = this.kit.work(work, rank, rank - 1, w.ctx);
      w.site.snap();
      w.site.build(model, { duration: Math.min(14, 3 + model.partCount * 0.42), scaffold: false });
    }
    this.refresh();
  }

  private handle(e: GameEvent): void {
    if (e.type === 'reset') {
      // A city of another heritage needs another scene: whoever owns this one will replace it.
      if (this.game.heritage === this.heritage) this.sync();
      return;
    }
    if (e.type === 'epoch') {
      this.transform(e.epoch);
      return;
    }
    if (e.type === 'researched') {
      this.raiseWork(e.tech, e.rank);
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
    v.site.begin(next, { replace: rebuild, scaffold: from === 0 || rebuild || this.kit.scaffolded.includes(building) });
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
    return this.kit.building(building, level, v.def.seed, prevLevel, v.ctx);
  }

  /** After the set of standing buildings changes: where people walk, and which fires burn at night. */
  private refresh(): void {
    const city = this.game.city;
    const standing = this.views.filter((v) => (city.plot(v.def.id)?.level ?? 0) > 0);
    const built = this.works.filter((w) => city.techRank(w.tech) > 0);
    this.people.setPlaces([
      ...standing.filter((v) => v.def.kind !== 'wall').map((v) => v.door),
      ...built.flatMap((w) => (w.visit ? [w.visit] : [])),
    ]);

    const camp = this.map.camp;
    const campLamp = this.campSite.current?.lamp ?? [0.3, 0.9, 0.7];
    const fires: { x: number; y: number; z: number; power: number; rank: number }[] = [{ x: camp.x + campLamp[0], y: this.map.heightAt(camp.x, camp.z) + campLamp[1], z: camp.z + campLamp[2], power: 26, rank: -1 }];
    for (const v of standing) {
      const building = city.plot(v.def.id)?.building as BuildingId;
      const lamp = this.model(v, building, city.plot(v.def.id)?.level ?? 1, 0).lamp;
      if (!lamp) continue;
      const [x, z] = plotToWorld(v.def, lamp[0], lamp[2]);
      fires.push({ x, y: v.y + lamp[1], z, power: LAMP_POWER[building] ?? 24, rank: LAMP_ORDER.indexOf(building) });
    }
    for (const w of built) {
      const lamp = w.site.current?.lamp;
      if (!lamp) continue;
      const [x, z] = plotToWorld(w.spot, lamp[0], lamp[2]);
      fires.push({ x, y: w.y + lamp[1], z, power: this.kit.beacons[w.spot.work] ?? 22, rank: WORK_LAMP_RANK });
    }
    fires.sort((a, b) => a.rank - b.rank);
    this.lamps.forEach((lamp, i) => {
      const f = fires[i];
      lamp.power = f ? f.power : 0;
      if (f) lamp.light.position.set(f.x, f.y, f.z);
    });
  }

  /**
   * A new epoch. The change starts in the square and spreads: a ring of gold
   * runs out across the valley, every building it passes stirs, the founders'
   * camp is rebuilt in brick, kerbs are laid along the streets, and the ground
   * newly open to the city shows itself as the ring reaches it.
   */
  private transform(epoch: number): void {
    const { x, z } = this.map.plaza;
    this.wave = { r: 0, owed: 0, passed: new Set() };
    for (let i = 0; i < 90; i++) this.mote(x + this.rng.range(-3, 3), this.map.heightAt(x, z) + this.rng.range(0, 1.5), z + this.rng.range(-3, 3), 2.2);
    if (epoch === 2) {
      this.campSite.snap();
      this.campSite.build(this.kit.camp(2, CAMP_SEED, 1), { replace: true, duration: 4.5, onDone: () => this.refresh() });
      this.kerbSite.snap();
      this.kerbSite.build(this.kit.kerbs(this.kerbCtx), { duration: 8, scaffold: false });
    }
  }

  /** Move the ring on, scattering gold along it and stirring whatever it reaches. */
  private sweep(dt: number): void {
    const wave = this.wave;
    if (!wave) return;
    wave.r += WAVE_SPEED * dt;
    const map = this.map, S = map.slab;
    const { x, z } = map.plaza;
    wave.owed += dt * Math.min(520, 60 + wave.r * 13);
    while (wave.owed >= 1) {
      wave.owed -= 1;
      const a = this.rng.range(0, Math.PI * 2), r = wave.r + this.rng.range(-0.5, 0.5);
      const mx = x + Math.cos(a) * r, mz = z + Math.sin(a) * r;
      if (mx < S.x0 || mx > S.x1 || mz < S.z0 || mz > S.z1) continue;
      this.mote(mx, Math.max(map.heightAt(mx, mz), map.waterY) + this.rng.range(0.1, 0.5), mz, 1);
    }
    const stir = (site: Site, reach: number, sx: number, sy: number, sz: number): void => {
      if (reach > wave.r || wave.passed.has(site)) return;
      wave.passed.add(site);
      if (!site.current || site.busy) return;
      site.hop();
      for (let i = 0; i < 14; i++) this.mote(sx + this.rng.range(-2.5, 2.5), sy + this.rng.range(0.3, 2.5), sz + this.rng.range(-2.5, 2.5), 1.5);
    };
    for (const v of this.views) stir(v.site, v.reach, v.centre.x, v.y, v.centre.z);
    for (const w of this.works) if (w.spot.w > 0) stir(w.site, w.reach, w.spot.x, w.y, w.spot.z);
    // The ring itself: quick to appear, and fading as it nears the edge of the valley.
    const ring = this.ring;
    ring.group.visible = true;
    ring.group.scale.set(wave.r, 1, wave.r);
    ring.material.opacity = Math.min(1, wave.r / 4) * Math.min(1, (WAVE_END - wave.r) / 26) * 0.85;
    if (wave.r > WAVE_END) {
      this.wave = null;
      ring.group.visible = false;
    }
  }

  private mote(x: number, y: number, z: number, vigour: number): void {
    this.particles.emit({
      x, y, z,
      vx: this.rng.range(-0.3, 0.3), vy: this.rng.range(1.0, 2.4) * vigour, vz: this.rng.range(-0.3, 0.3),
      life: this.rng.range(0.9, 1.9) * Math.sqrt(vigour), size: this.rng.range(0.18, 0.34), sizeEnd: 0.05, color: MOTE, alpha: 0.95, lift: 0.5, glow: 1,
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

  /** Stop for good and give the graphics memory back. The canvas cannot be drawn on again. */
  dispose(): void {
    this.stop();
    this.unlisten();
    this.stage.dispose();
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
      // Ground a new epoch opens shows itself as the change reaches it.
      else if (this.wave && v.def.epoch === city.state.epoch && v.reach > this.wave.r) state = 'hidden';
      else if (!ps?.building) state = 'empty';
      else if (ps.level === 0 && ps.job && !ps.job.active) state = 'queued';
      v.marker.set(state, time);
    }

    for (const w of this.works) w.site.update(gdt);
    this.campSite.update(gdt);
    this.kerbSite.update(gdt);
    this.sweep(gdt);
    this.weather.update(gdt, time, city);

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
    if (!this.campSite.busy) for (const [lx, ly, lz] of this.campSite.current?.smoke ?? []) this.puff(camp.x + lx, this.map.heightAt(camp.x, camp.z) + ly, camp.z + lz);
    for (const w of this.works) {
      if (w.site.busy) continue;
      for (const [lx, ly, lz] of w.site.current?.smoke ?? []) {
        if (this.rng.chance(0.3)) continue;
        const [x, z] = plotToWorld(w.spot, lx, lz);
        this.puff(x, w.y + ly, z);
      }
    }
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
