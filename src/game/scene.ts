import { AdditiveBlending, BufferAttribute, Color, CylinderGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, Plane, PointLight, Raycaster, RingGeometry, Vector2, Vector3, type BufferGeometry } from 'three';
import { isNight, SUNRISE } from '../core/clock';
import { Rng } from '../core/rng';
import { nearestNode, buildRoadGraph } from '../core/roads';
import type { BuildingId } from '../data/buildings';
import { plotDistance, plotRect, plotToWorld, workGap, worldToPlot, type MapDef, type PlotDef, type WorkSpot } from '../data/map';
import type { Heritage } from '../data/heritage';
import type { MatterPlace } from '../data/matters';
import type { TechId } from '../data/techs';
import type { Kit } from '../kit/kit';
import { KITS } from '../kit/kits';
import type { BuildingModel, ModelSite, WorkCtx } from '../kit/model';
import { Pal } from '../kit/palette';
import { PARTY_KITS } from '../kit/parties';
import { Particles } from '../render/particles';
import { Site } from '../render/site';
import { Stage } from '../render/stage';
import { buildTerrain, buildWater } from '../render/terrain';
import { SIDE_COLOURS } from './battle/playback';
import { castOf } from './cast';
import type { Game, GameEvent } from './game';
import { MarchOut, MUSTER_AHEAD, marchPath, type MarchPath } from './march';
import { PlotMarker, type MarkerState } from './markers';
import { MARCH_CARD_PX, MARCH_MS, ui } from './store';
import { Townsfolk, type Muster, type Place } from './townsfolk';
import { Weather } from './weather';

type Point = readonly [number, number];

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

/*
 * The sun follows the round, on the scene's own clock. The hour is counted on
 * from the first day the scene showed, so it only ever grows: a dawn takes it
 * through a short night to the next morning, never back.
 */
/** Where the sun stands when the day's work begins, and where it is for a city loaded in the day. */
const DAY_START = 7.2, DAY_LOADED = 8.5;
/** Mid-afternoon: the day's sun climbs this far and waits there for the contest. */
const DAY_HOLD = 15;
/** Hours a second the day's sun climbs: about four minutes from morning to mid-afternoon. */
const DAY_CLIMB = 0.032;
/** Late-afternoon light while the contest is told, and the dusk of the reckoning. */
const CONTEST_HOUR = 17.2, DUSK_HOUR = 19.25;
/**
 * A party sent while the sun is further than this many hours from the contest's,
 * or while a dawn is still on its way, would set out in the dark or the morning:
 * the sun is brought on to the contest's hour in this many seconds instead.
 */
const CONTEST_LIGHT_NEAR = 1, CONTEST_LIGHT_SECONDS = 0.6;
/** Seconds a dawn takes, from dusk to morning; the part of them spent reaching the dark before sunrise. */
const DAWN_SECONDS = 3.2, DAWN_NIGHT_SHARE = 0.34;
/** The last of the dawn's short night, where it lingers a moment before the sky pales. */
const NIGHT_END = SUNRISE - 0.6;

/** A raising takes this many seconds, from the level's old build time: a hut 2, a great work 5. */
function raisingSeconds(seconds: number): number {
  return Math.min(5, 1.5 + seconds / 25);
}
/**
 * A raising waits, scaffold up, for its builders to arrive, but no longer
 * than this many seconds: long enough for them to run from the camp to the
 * far side of the valley.
 */
const RAISING_HOLD = 9.5;
/** How soon builders try to be at a raising, in seconds: those near walk, those far run. */
const BUILDERS_WANTED = 2.5;

/** The visitors' camp at the halt, as the kits draw it: half its length along the road and half its depth, in the halt's frame. */
const HALT_HALF = [5.0, 1.1] as const;

/*
 * The neighbour's party waiting on the road the city's own party sets out
 * along stands beside it in single file, so that the column walks past them.
 */
/** How far from the main road's centre line the party at the gate stands, on the side away from the halt; and the one out on the road, on the halt's side. */
const GATE_PARTY_OFF = 2.0, ROAD_PARTY_OFF = 1.7;
/** How far from the valley's edge toward the gate the party out on the road stands, as a share of the way. */
const ROAD_PARTY_AT = 0.3;
/** Nobody of the neighbour's at those two places stands nearer the main road's centre line than this. */
const CLEAR_OF_COLUMN = 1.3;

/*
 * The camera while a party sets out (one-engagement brief, section 9.1).
 */
/**
 * How close it comes in: until a man, taken as this many metres tall (the kits'
 * stand 1.64 to 1.72), stands this many CSS pixels tall on the screen; never
 * further out than the player had it, and no closer than the most, unless the
 * player already was.
 */
const MARCH_MAN_PX = 28, MAN_TALL = 1.7, MARCH_ZOOM_MOST = 3.2;
/** The head's walk through the hold stays this many CSS pixels inside the canvas the card leaves free; the camera comes in less if it must. */
const MARCH_EDGE_PX = 24;
/** Moments of the hold, in seconds, at which the head's place is checked against the free canvas. */
const MARCH_LOOK_STEPS = 10;
/** How quickly it eases there and back: k = 1 - exp(-dt * this). */
const MARCH_EASE = 3.2;
/** Below this much free canvas to the right of the card, in CSS pixels, the camera aims at the canvas's middle. */
const MARCH_FREE_PX = 200;
/** How far the pointer must move with a button down before it is a drag. */
const DRAG_PX = 6;

const _aim = new Vector3(), _look = new Vector3(), _left = new Vector3(), _move = new Vector3(), _up = new Vector3(), _off = new Vector3();
const _focus = { x: 0, z: 0 }, _head = { x: 0, z: 0 };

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
  /** Aborted on dispose: it takes every listener the scene put on the canvas with it. */
  private readonly listening = new AbortController();
  /** Time of the last frame, in milliseconds. Public so frames can be stepped by hand. */
  last = 0;
  /** The party the city has sent out, while it is still in the valley. Public like `last`, to be stepped by hand. */
  march: MarchOut | null = null;
  /** Metres out of the gate the next party musters. Public, so that another muster can be looked at from the console. */
  musterAhead = MUSTER_AHEAD;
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
  /** The plots whose buildings smoke, damaged in a quarrel and not yet mended. */
  private readonly smoking = new Set<string>();
  /** Where a neighbour's party waits for each kind of matter, and where it comes into the valley. */
  private readonly musters: Record<MatterPlace, Muster>;
  private readonly entry: Point;
  /** The hour, counted on from the scene's first day so that it only grows. */
  private sky = DAY_LOADED;
  /** A dawn on its way: from the hour it began at, through the dark before sunrise, to the morning. */
  private dawning: { from: number; night: number; to: number; t: number } | null = null;
  /** The sun hurried on to the contest's hour as a party sets out: from and to, and how far along, 0 to 1. */
  private hasten: { from: number; to: number; t: number } | null = null;
  private shownHour = -1;
  private fpsClock = 0;
  private fpsFrames = 0;
  private pointer: [number, number] | null = null;
  private pointerMoved = false;
  private press: [number, number] | null = null;
  private dragging = false;
  /** Where a press of any button began, to tell a drag of the view (which lets the camera go) from a click. */
  private grab: [number, number] | null = null;
  /** The road a party sets out along. */
  private readonly route: MarchPath;
  /**
   * The camera while a party sets out and on its way back: where it was when
   * they formed up, to go back to; and whether it snaps rather than eases. Null
   * when it is the player's, and for good once the player drags or wheels it.
   */
  private view: { target: Vector3; position: Vector3; zoom: number; snap: boolean } | null = null;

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
      const view: PlotView = { def, site, marker, centre: { x: mx, z: mz }, reach: Math.hypot(mx - map.plaza.x, mz - map.plaza.z), y, ctx: { w: def.w, d: def.d, length: def.length, gateZ: def.gateZ, water: map.waterY - y, far: def.kind === 'river' ? farBank(map, def) : undefined, ground: def.kind, cx: def.cx, cz: def.cz }, door };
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

    const main = map.roads[0]?.pts;
    this.entry = main && main.length > 0 ? [(main[0] as Point)[0], (main[0] as Point)[1]] : [map.halt.x, map.halt.z];
    this.musters = this.partyPlaces();
    this.route = marchPath(map);

    this.sync();
    this.unlisten = game.on((e) => this.handle(e));

    const signal = this.listening.signal;
    canvas.addEventListener('pointermove', (e) => {
      this.pointer = [e.clientX, e.clientY];
      this.pointerMoved = true;
      if (this.press && Math.hypot(e.clientX - this.press[0], e.clientY - this.press[1]) > DRAG_PX) this.dragging = true;
      // The player has taken the view in hand: the camera is theirs, with no going back. A press that ends as a click does not let go.
      if (this.grab && Math.hypot(e.clientX - this.grab[0], e.clientY - this.grab[1]) > DRAG_PX) this.view = null;
    }, { signal });
    canvas.addEventListener('pointerleave', () => {
      this.pointer = null;
      this.pointerMoved = true;
    }, { signal });
    canvas.addEventListener('pointerdown', (e) => {
      if (e.button === 0) this.press = [e.clientX, e.clientY];
      this.grab = [e.clientX, e.clientY];
      this.dragging = false;
    }, { signal });
    canvas.addEventListener('pointerup', (e) => {
      const click = e.button === 0 && this.press !== null && !this.dragging;
      this.press = null;
      this.grab = null;
      this.dragging = false;
      if (click) this.game.select(this.pick(e.clientX, e.clientY));
    }, { signal });
    canvas.addEventListener('pointercancel', () => {
      this.press = null;
      this.grab = null;
      this.dragging = false;
    }, { signal });
    canvas.addEventListener('wheel', () => {
      this.view = null;
    }, { signal, passive: true });
  }

  // ------------------------------------------------------------- city → scene

  /** Make the scene match the city exactly, with no animation: the buildings, the sun, the neighbour's party. */
  sync(): void {
    const city = this.game.city;
    this.clearMarch();
    this.people.reset();
    this.smoking.clear();
    for (const v of this.views) {
      const ps = city.plot(v.def.id);
      v.site.clear();
      if (!ps || !ps.building || ps.level < 1) continue;
      v.site.place(this.model(v, ps.building, ps.level, 0));
      if (ps.damaged) this.smoking.add(v.def.id);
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
    // The light the round is in: a city loaded in the day is in the morning, one in the reckoning at dusk.
    this.dawning = null;
    this.hasten = null;
    this.sky = city.state.round.phase === 'day' ? DAY_LOADED : this.wantedHour();
    this.sendParty(true);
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
    if (e.type === 'dawn') {
      // Whoever of yesterday's party is still on the road is gone; the sun comes up, and today's neighbour comes up the road as yesterday's goes.
      this.clearMarch();
      this.beginDawn();
      this.sendParty(false);
      return;
    }
    if (e.type === 'contest') {
      // Whoever of the neighbour's people is still on the road is at their place, and the city's party forms up in the gate.
      // Nothing here reads how the day went: the event's result is not looked at.
      this.people.settleParty();
      this.beginMarch();
      return;
    }
    if (e.type !== 'built' && e.type !== 'demolished' && e.type !== 'damaged' && e.type !== 'mended') return;
    const v = this.byId.get(e.plot);
    if (!v) return;
    switch (e.type) {
      case 'built':
        this.smoking.delete(v.def.id);
        this.raise(v, e.building, e.level, e.from);
        break;
      case 'demolished':
        this.smoking.delete(v.def.id);
        v.site.raze();
        this.people.releaseBuilders(v.def.id, false);
        this.refresh();
        break;
      case 'damaged':
        this.smoking.add(v.def.id);
        this.gush(v);
        break;
      case 'mended':
        this.smoking.delete(v.def.id);
        v.site.hop();
        break;
    }
  }

  /**
   * Raise what a plot has just been given, by itself and in a few seconds:
   * longer for what took longer to build. An upgrade adds to what stands; a
   * rebuild pulls it down first. The plot answers at once (the old building
   * comes down, the scaffold goes up), then waits for the builders before the
   * building itself rises; if none can come, or they are too long about it,
   * it rises without them. A raising still going on here is finished at
   * once, so the new one starts from what the city had.
   */
  private raise(v: PlotView, building: BuildingId, level: number, from: number): void {
    if (v.site.busy) {
      if (from > 0) v.site.place(this.model(v, building, from, 0));
      else v.site.clear();
    }
    const next = this.model(v, building, level, from);
    // A rebuild changes every part; an addition leaves the old ones standing.
    const rebuild = from > 0 && next.partCount > 0 && !hasStanding(next);
    const scaffold = from === 0 || rebuild || this.kit.scaffolded.includes(building);
    const duration = raisingSeconds(this.heritage.level(building, level)?.seconds ?? 20);
    const id = v.def.id;
    v.site.build(next, {
      duration,
      replace: rebuild,
      scaffold,
      hold: RAISING_HOLD,
      onDone: () => {
        // The finished building, drawn whole, so that whatever comes to it next starts from all of it.
        const ps = this.game.city.plot(id);
        if (ps?.building === building && ps.level === level) v.site.place(this.model(v, building, level, 0));
        this.people.releaseBuilders(id);
      },
    });
    // The builders hurry over; the building rises when the first of them is at work.
    if (!this.sendBuilders(v, building, next, BUILDERS_WANTED, () => v.site.go())) v.site.go();
    this.refresh();
  }

  /**
   * Two builders to a raising: where they stand round it and what they face,
   * and how soon they are wanted. `onArrive` when the first is at work.
   * False if nobody can come (no dry ground to stand on, or every builder busy).
   */
  private sendBuilders(v: PlotView, building: BuildingId, next: BuildingModel, within: number, onArrive: () => void): boolean {
    const c = next.core;
    let spots: [number, number][] = [[c.x + c.w / 2 + 0.9, c.z + c.d * 0.2], [c.x - c.w * 0.2, c.z + c.d / 2 + 0.9], [c.x - c.w / 2 - 0.9, c.z], [c.x + c.w * 0.2, c.z - c.d / 2 - 0.9]];
    let face: [number, number] = [c.x, c.z];
    if (building === 'wall') {
      const gz = v.def.gateZ ?? 0;
      spots = [[-c.w / 2 - 1.3, gz - 2.6], [-c.w / 2 - 1.3, gz + 2.6]];
      face = [0, gz];
    }
    const dry = spots.map(([lx, lz]) => plotToWorld(v.def, lx, lz)).filter(([x, z]) => this.map.heightAt(x, z) > this.map.waterY + 0.1);
    if (dry.length === 0) return false;
    return this.people.callBuilders(v.def.id, dry, plotToWorld(v.def, face[0], face[1]), within, onArrive);
  }

  // ------------------------------------------------------- the neighbour comes

  /**
   * Where a neighbour's party waits for each kind of matter, worked out from
   * the map: on the road just outside the gate; out on the road beyond it,
   * toward the edge of the valley; on the town side of the first field
   * outside the wall, looking over it; a few steps up from the landing,
   * facing the town; and in the square, facing the great building.
   */
  private partyPlaces(): Record<MatterPlace, Muster> {
    const map = this.map;
    const main: readonly Point[] = map.roads[0]?.pts ?? [this.entry];
    const edge = this.entry;
    const heading = (from: Point, to: Point): number => Math.atan2(to[0] - from[0], to[1] - from[1]);
    const toward = (from: Point, to: Point, by: number): Point => {
      const dx = to[0] - from[0], dz = to[1] - from[1], len = Math.hypot(dx, dz) || 1;
      return [from[0] + (dx / len) * by, from[1] + (dz / len) * by];
    };

    // The gate: where the main road passes the wall, on the side the road comes in by.
    let gate: Point = [map.halt.x, map.halt.z];
    const wall = map.plots.find((p) => p.kind === 'wall');
    if (wall) {
      const sides = [wall.cx - wall.w / 2, wall.cx + wall.w / 2].map((lx) => plotToWorld(wall, lx, wall.gateZ ?? wall.cz));
      gate = sides.sort((a, b) => Math.hypot(a[0] - edge[0], a[1] - edge[1]) - Math.hypot(b[0] - edge[0], b[1] - edge[1]))[0] as Point;
    }
    // On the main road the city's party walks out along, the neighbour's stands beside it in single file, facing the gate:
    // at the gate on the side away from the halt, out on the road on the halt's side.
    const beside = (on: Point, off: number, haltSide: boolean): { at: Point; face: number } => {
      const [dx, dz] = directionOn(main, on[0], on[1]);
      const toGate = dx * (gate[0] - on[0]) + dz * (gate[1] - on[1]) >= 0 ? 1 : -1;
      const nx = -dz, nz = dx;
      const halt = Math.sign(nx * (map.halt.x - on[0]) + nz * (map.halt.z - on[1])) || 1;
      const s = haltSide ? halt : -halt;
      return { at: [on[0] + nx * s * off, on[1] + nz * s * off], face: Math.atan2(dx * toGate, dz * toGate) };
    };
    const byGate = beside(nearestOn(main, ...toward(gate, [map.halt.x, map.halt.z], 5.5)), GATE_PARTY_OFF, false);
    const outOnRoad = beside(nearestOn(main, edge[0] + (gate[0] - edge[0]) * ROAD_PARTY_AT, edge[1] + (gate[1] - edge[1]) * ROAD_PARTY_AT), ROAD_PARTY_OFF, true);
    const atGate = byGate.at;

    // The fields: beside the first field outside the wall, on its side toward the gate.
    let fields: Muster = { x: atGate[0], z: atGate[1], face: heading(atGate, gate), across: 3 };
    const field = map.plots.filter((p) => p.kind === 'field').sort((a, b) => a.epoch - b.epoch)[0];
    if (field) {
      const [gx, gz] = worldToPlot(field, gate[0], gate[1]);
      const lx = gx - field.cx, lz = gz - field.cz;
      const local: Point = Math.abs(lx) / (field.w / 2) >= Math.abs(lz) / (field.d / 2)
        ? [field.cx + Math.sign(lx) * (field.w / 2 + 1.4), field.cz]
        : [field.cx, field.cz + Math.sign(lz) * (field.d / 2 + 1.4)];
      const at = plotToWorld(field, local[0], local[1]);
      const middle = plotRect(field);
      fields = { x: at[0], z: at[1], face: heading(at, [middle.x, middle.z]), across: 3 };
    }

    // The water: up from the landing along the road that ends there, facing the town.
    const landing: Point = [map.landing.x, map.landing.z];
    let inland: Point = [map.plaza.x, map.plaza.z];
    let best = Infinity;
    for (const road of map.roads) {
      const n = road.pts.length;
      if (n < 2) continue;
      for (const [end, next] of [[road.pts[0], road.pts[1]], [road.pts[n - 1], road.pts[n - 2]]] as [Point, Point][]) {
        const d = Math.hypot(end[0] - landing[0], end[1] - landing[1]);
        if (d < best) {
          best = d;
          inland = next;
        }
      }
    }
    const atWater = toward(landing, inland, 3.0);

    // The square: a step back from its middle, facing the great building.
    const monument = map.plots.find((p) => p.kind === 'monument');
    const plaza: Point = [map.plaza.x, map.plaza.z];
    const great: Point = monument ? [plotRect(monument).x, plotRect(monument).z] : [plaza[0] - 10, plaza[1]];
    const inSquare = toward(plaza, great, -1.2);

    return {
      gate: { x: byGate.at[0], z: byGate.at[1], face: byGate.face, across: 1 },
      road: { x: outOnRoad.at[0], z: outOnRoad.at[1], face: outOnRoad.face, across: 1 },
      fields,
      water: { x: atWater[0], z: atWater[1], face: heading(atWater, inland), across: 2 },
      plaza: { x: inSquare[0], z: inSquare[1], face: heading(inSquare, great), across: 3 },
    };
  }

  /**
   * Could one of a neighbour's people stand here? On dry ground inside the
   * valley, and clear of every plot, every public work and canal (built or
   * not), the founders' camp and the visitors' camp at the halt.
   */
  private readonly standable = (x: number, z: number): boolean => {
    const map = this.map, S = map.slab;
    if (x < S.x0 + 1 || x > S.x1 - 1 || z < S.z0 + 1 || z > S.z1 - 1) return false;
    if (map.heightAt(x, z) < map.waterY + 0.1) return false;
    if (workGap(map, x, z) < 0.4) return false;
    for (const p of map.plots) if (plotDistance(p, x, z) < 0.3) return false;
    const camp = this.campSite.current?.core;
    if (camp && Math.abs(x - map.camp.x - camp.x) < camp.w / 2 + 0.4 && Math.abs(z - map.camp.z - camp.z) < camp.d / 2 + 0.4) return false;
    const [hx, hz] = worldToPlot(map.halt, x, z);
    return Math.abs(hx) > HALT_HALF[0] + 0.4 || Math.abs(hz) > HALT_HALF[1] + 0.4;
  };

  /** As `standable`, and clear of the middle of the main road, which the city's party walks out along. */
  private readonly besideColumn = (x: number, z: number): boolean => {
    if (!this.standable(x, z)) return false;
    const main = this.map.roads[0]?.pts;
    if (!main || main.length === 0) return true;
    const [px, pz] = nearestOn(main, x, z);
    return Math.hypot(px - x, pz - z) >= CLEAR_OF_COLUMN;
  };

  /**
   * Today's neighbour sends its people to the matter's place, and whoever came
   * yesterday goes. A city sends one or two more than a band. With `now`, they
   * are simply there.
   */
  private sendParty(now: boolean): void {
    const r = this.game.city.state.round;
    const place = this.heritage.matters[r.meets.matter]?.place ?? 'gate';
    const count = 4 + (this.heritage.rivals[r.meets.foe] ? 1 : 0) + (r.no % 2);
    this.people.sendParty(this.musters[place], count, this.entry, place === 'gate' || place === 'road' ? this.besideColumn : this.standable, now);
  }

  // ---------------------------------------------------------- the setting-out

  /**
   * The city's party forms up in the gate, if anybody goes: a giving-way, a
   * city loaded in the reckoning and the way back from the battlefield bring
   * no march. Who goes is read from the record as it was drawn up before any
   * roll; nothing here reads the result. The camera's pose is kept to come back to.
   */
  private beginMarch(): void {
    const c = ui.getState().contest;
    if (!c || !c.march) return;
    this.hastenLight();
    const r = c.record;
    const way = Object.hasOwn(this.heritage.ways, r.choice) ? this.heritage.ways[r.choice] : undefined;
    if (!way) return;
    this.clearMarch();
    const cast = castOf(r.sent, way.party, this.heritage.id, r.seed, r.round);
    if (cast.figures.length === 0) return;
    this.march = new MarchOut(cast, this.route, this.map, PARTY_KITS, this.kit.dress, SIDE_COLOURS[0], this.musterAhead);
    this.stage.scene.add(this.march.group);
    // Reduced motion snaps the camera there and back, and stops nothing else: they still walk, and the hold still runs.
    const snap = typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const cam = this.stage.camera;
    if (this.view) this.view.snap = snap;
    else this.view = { target: this.stage.controls.target.clone(), position: cam.position.clone(), zoom: cam.zoom, snap };
  }

  /** The party is gone from the valley, or there is a new day or a new city: take it away. The camera finds its own way home. */
  private clearMarch(): void {
    const m = this.march;
    if (!m) return;
    this.march = null;
    this.stage.scene.remove(m.group);
    m.dispose();
  }

  /**
   * While the party sets out the camera goes to the gate and comes in close,
   * with the road just outside the gate in the middle of the canvas the card
   * leaves free; once the outcome shows it goes back to where the player had
   * it. It slides over the ground as the battlefield's does, and the player's
   * turn of the view is left as it is.
   */
  private followMarch(dt: number): void {
    const v = this.view;
    if (!v) return;
    const cam = this.stage.camera, controls = this.stage.controls;
    const k = v.snap ? 1 : 1 - Math.exp(-dt * MARCH_EASE);
    const out = this.game.marching && this.march !== null;
    let zoom = v.zoom;
    if (out && this.march) {
      const W = this.canvas.clientWidth, H = this.canvas.clientHeight;
      this.march.focus(_focus);
      _aim.set(_focus.x, this.map.heightAt(_focus.x, _focus.z), _focus.z);
      zoom = this.marchZoom(this.march, _aim, v.zoom, W, H);
      // The point at the height of what the camera looks at that is seen where the aim is.
      cam.getWorldDirection(_look);
      if (Math.abs(_look.y) > 1e-4) _aim.addScaledVector(_look, (controls.target.y - _aim.y) / _look.y);
      // Half the card's width to the right of the middle: the middle of the canvas it leaves free.
      if (H > 0 && W - MARCH_CARD_PX >= MARCH_FREE_PX) {
        _left.setFromMatrixColumn(cam.matrixWorld, 0).setY(0);
        if (_left.lengthSq() > 1e-8) _aim.addScaledVector(_left.normalize(), -((MARCH_CARD_PX / 2) * this.stage.viewHeight) / (H * zoom));
      }
      _move.subVectors(_aim, controls.target).setY(0).multiplyScalar(k);
    } else {
      _move.subVectors(v.target, controls.target).multiplyScalar(k);
    }
    controls.target.add(_move);
    cam.position.add(_move);
    cam.zoom += (zoom - cam.zoom) * k;
    if (!out && controls.target.distanceToSquared(v.target) < 1e-6 && Math.abs(cam.zoom - v.zoom) < 1e-4) {
      // Home: exactly where the player left it, and the camera is theirs again.
      cam.position.add(_move.subVectors(v.target, controls.target));
      controls.target.copy(v.target);
      cam.zoom = v.zoom;
      this.view = null;
    }
    cam.updateProjectionMatrix();
  }

  /**
   * How close the camera comes while a party sets out, on a canvas W by H CSS
   * pixels: close enough that a man stands MARCH_MAN_PX tall, as seen down the
   * camera's own slant; less if the head's walk through the hold would not
   * otherwise stay inside the canvas the card leaves free, with `aim` (on the
   * ground) in its middle; never further out than `home`, the player's own.
   */
  private marchZoom(march: MarchOut, aim: Vector3, home: number, W: number, H: number): number {
    if (H <= 0) return home;
    const cam = this.stage.camera;
    // CSS pixels a metre across the screen at zoom 1.
    const perMetre = H / this.stage.viewHeight;
    _left.setFromMatrixColumn(cam.matrixWorld, 0);
    _up.setFromMatrixColumn(cam.matrixWorld, 1);
    const stands = MAN_TALL * Math.max(0.05, _up.y);
    let zoom = MARCH_MAN_PX / (stands * perMetre);
    const free = W - MARCH_CARD_PX >= MARCH_FREE_PX ? W - MARCH_CARD_PX : W;
    const halfW = free / 2 - MARCH_EDGE_PX, halfH = H / 2 - MARCH_EDGE_PX;
    if (halfW > 0 && halfH > 0) {
      const hold = MARCH_MS / 1000;
      for (let i = 0; i <= MARCH_LOOK_STEPS; i++) {
        march.headAt((hold * i) / MARCH_LOOK_STEPS, _head);
        _off.set(_head.x, this.map.heightAt(_head.x, _head.z), _head.z).sub(aim);
        const across = Math.abs(_off.dot(_left)), up = _off.dot(_up);
        // His feet and the top of his head.
        const high = Math.max(Math.abs(up), Math.abs(up + stands));
        if (across > 1e-6) zoom = Math.min(zoom, halfW / (across * perMetre));
        if (high > 1e-6) zoom = Math.min(zoom, halfH / (high * perMetre));
      }
    }
    return Math.max(home, Math.min(MARCH_ZOOM_MOST, zoom));
  }

  /** A building has been damaged: a gust of dark smoke from it, before it settles to a steady smoulder. */
  private gush(v: PlotView): void {
    const c = v.site.current?.core;
    if (!c) return;
    for (let i = 0; i < 16; i++) {
      const [x, z] = plotToWorld(v.def, c.x + this.rng.range(-0.45, 0.45) * c.w, c.z + this.rng.range(-0.45, 0.45) * c.d);
      this.particles.emit({
        x, y: v.y + (c.y ?? 0) + this.rng.range(0.3, c.h), z,
        vx: this.rng.range(-0.6, 0.6), vy: this.rng.range(0.8, 1.6), vz: this.rng.range(-0.6, 0.6),
        life: this.rng.range(3, 5), size: this.rng.range(0.8, 1.3), sizeEnd: this.rng.range(3, 4.5), color: SCORCH, alpha: 0.42, lift: 0.12,
      });
    }
  }

  // ------------------------------------------------------------------- the sun

  /**
   * Where the round wants the sun, as an hour of the day: mid-afternoon in
   * the day; late afternoon while the party sets out, and for the length of
   * the hold even when the outcome was asked for sooner; dusk after.
   */
  private wantedHour(): number {
    if (this.game.city.state.round.phase === 'day') return DAY_HOLD;
    return this.game.marching || (this.march !== null && this.march.time < MARCH_MS / 1000) ? CONTEST_HOUR : DUSK_HOUR;
  }

  /**
   * A party sets out: if the sun is more than an hour from the contest's, or a
   * dawn is still on its way to the morning, bring it on to the contest's hour
   * of the day the dawn brings (always onward) in a moment, so that the party
   * does not set out in the dark. Nearer, it goes at its usual rate.
   */
  private hastenLight(): void {
    const d = this.dawning, from = this.sky;
    const day = Math.floor((d ? d.to : from) / 24) * 24;
    let to = day + CONTEST_HOUR;
    if (to < from - CONTEST_LIGHT_NEAR) to += 24;
    if (!d && Math.abs(to - from) <= CONTEST_LIGHT_NEAR) return;
    this.dawning = null;
    this.hasten = { from, to: Math.max(from, to), t: 0 };
  }

  /** A new dawn: through a short night to the morning, always onward. */
  private beginDawn(): void {
    this.hasten = null;
    const from = this.sky;
    const base = Math.floor(from / 24) * 24;
    // Before the morning of this day, the morning is today's; otherwise tomorrow's.
    const day = from - base < DAY_START - 0.3 ? base : base + 24;
    this.dawning = { from, night: Math.max(from, day + NIGHT_END), to: day + DAY_START, t: 0 };
  }

  /** Move the sun on: along a dawn while one is on its way, else toward where the round wants it, and never back. */
  private moveSun(dt: number): void {
    const q = this.hasten;
    if (q) {
      q.t += dt / CONTEST_LIGHT_SECONDS;
      if (q.t >= 1) {
        this.sky = q.to;
        this.hasten = null;
      } else {
        this.sky = q.from + (q.to - q.from) * smooth(q.t);
      }
      return;
    }
    const d = this.dawning;
    if (d) {
      d.t += dt / DAWN_SECONDS;
      if (d.t >= 1) {
        this.sky = d.to;
        this.dawning = null;
      } else if (d.t < DAWN_NIGHT_SHARE) {
        this.sky = d.from + (d.night - d.from) * smooth(d.t / DAWN_NIGHT_SHARE);
      } else {
        this.sky = d.night + (d.to - d.night) * smooth((d.t - DAWN_NIGHT_SHARE) / (1 - DAWN_NIGHT_SHARE));
      }
      return;
    }
    const base = Math.floor(this.sky / 24) * 24;
    const day = this.game.city.state.round.phase === 'day';
    // A day that finds the sun already low has missed its dawn: give it one.
    if (day && this.sky - base > DAY_HOLD + 1.5) {
      this.beginDawn();
      return;
    }
    const gap = base + this.wantedHour() - this.sky;
    if (gap <= 0) return;
    const rate = day ? DAY_CLIMB * Math.min(1, 0.3 + gap / 2) : Math.max(0.35, gap * 1.4);
    this.sky += Math.min(gap, rate * dt);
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

  /**
   * Stop for good and give everything back: the game's ear and the canvas's,
   * every site's own materials (a site with nothing standing is not in the
   * scene any more, but its materials may have been drawn), and then the
   * stage, which frees whatever the scene still holds. The canvas cannot be
   * drawn on again.
   */
  dispose(): void {
    this.stop();
    this.unlisten();
    this.listening.abort();
    for (const v of this.views) v.site.dispose();
    for (const w of this.works) w.site.dispose();
    this.campSite.dispose();
    this.kerbSite.dispose();
    this.weather.dispose();
    this.clearMarch();
    this.stage.dispose();
  }

  resize(width: number, height: number): void {
    this.stage.resize(width, height);
  }

  /**
   * One frame, at `now` milliseconds of real time. The scene keeps its own
   * clock: everything here moves on the real seconds since the last frame.
   * The game is only told a frame has passed, so it can keep its save fresh.
   */
  frame(now: number): void {
    const elapsed = Math.max(0, (now - this.last) / 1000);
    const dt = Math.min(0.05, elapsed);
    this.last = now;
    const time = now / 1000;
    const game = this.game, city = game.city;

    game.frame(elapsed);

    if (this.pointerMoved && !this.dragging) {
      this.pointerMoved = false;
      const hover = this.pointer ? this.pick(this.pointer[0], this.pointer[1]) : null;
      if (hover !== ui.getState().hover) ui.setState({ hover });
    }

    const { selected, hover } = ui.getState();
    for (const v of this.views) {
      const id = v.def.id, ps = city.plot(id);
      v.site.update(dt);
      let state: MarkerState = 'hidden';
      if (id === selected) state = 'selected';
      else if (id === hover) state = 'hover';
      else if (!city.unlocked(id)) state = 'hidden';
      // Ground a new epoch opens shows itself as the change reaches it.
      else if (this.wave && v.def.epoch === city.state.epoch && v.reach > this.wave.r) state = 'hidden';
      else if (!ps?.building) state = 'empty';
      v.marker.set(state, time);
    }

    for (const w of this.works) w.site.update(dt);
    this.campSite.update(dt);
    this.kerbSite.update(dt);
    this.sweep(dt);
    this.weather.update(dt, time, city);

    this.moveSun(dt);
    const hour = ((this.sky % 24) + 24) % 24;
    if (Math.abs(hour - this.shownHour) > 0.004) {
      this.shownHour = hour;
      this.stage.setHour(hour);
    }

    // The contest has already changed the people: the fallen are gone and any settlers it won are here.
    // The streets keep yesterday's count while the party sets out, as the top bar does.
    if (!game.marching) this.people.setPopulation(city.state.population);
    this.people.update(dt, time, isNight(hour));
    this.march?.update(dt);
    this.followMarch(dt);
    if (this.march?.gone) this.clearMarch();
    this.smoke(dt);

    const night = this.stage.glow;
    for (const lamp of this.lamps) {
      const flicker = 0.86 + 0.14 * Math.sin(time * 9.0 + lamp.phase) * Math.sin(time * 5.3 + lamp.phase * 2.1);
      lamp.light.intensity = lamp.power * night * flicker;
    }

    this.particles.update(dt, this.stage.pixelsPerUnit, this.stage.ambientTint);
    this.stage.render(time);

    this.fpsFrames++;
    this.fpsClock += elapsed;
    if (this.fpsClock >= 1) {
      ui.setState({ fps: Math.round(this.fpsFrames / this.fpsClock) });
      this.fpsClock = 0;
      this.fpsFrames = 0;
    }
  }

  /** Cooking fires, kilns and altars: thin smoke from everything that burns. A damaged building smoulders darker, until it is mended. */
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
      if (this.smoking.has(v.def.id)) {
        this.smoulder(v);
        continue;
      }
      const sources = v.site.current?.smoke;
      if (!sources) continue;
      for (const [lx, ly, lz] of sources) {
        if (this.rng.chance(0.3)) continue;
        const [x, z] = plotToWorld(v.def, lx, lz);
        this.puff(x, v.y + ly, z);
      }
    }
  }

  /** Two puffs of dark smoke from the top of a damaged building. */
  private smoulder(v: PlotView): void {
    const c = v.site.current?.core;
    if (!c) return;
    for (let i = 0; i < 2; i++) {
      const [x, z] = plotToWorld(v.def, c.x + this.rng.range(-0.3, 0.3) * c.w, c.z + this.rng.range(-0.3, 0.3) * c.d);
      this.particles.emit({
        x, y: v.y + (c.y ?? 0) + c.h * this.rng.range(0.6, 0.95), z,
        vx: 0.3 + this.rng.range(-0.12, 0.12), vy: this.rng.range(0.8, 1.2), vz: -0.12 + this.rng.range(-0.1, 0.1),
        life: this.rng.range(5, 7), size: 0.6, sizeEnd: this.rng.range(3, 4.2), color: SCORCH, alpha: 0.3, lift: 0.14,
      });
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

/** The way a line of road runs (in the order of its points) where it passes nearest a point, as a unit vector. */
function directionOn(pts: readonly Point[], x: number, z: number): Point {
  let best: Point = [1, 0], bestD = Infinity;
  for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, az] = pts[i] as Point, [bx, bz] = pts[i + 1] as Point;
    const dx = bx - ax, dz = bz - az, len2 = dx * dx + dz * dz;
    if (len2 <= 0) continue;
    const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / len2));
    const d = Math.hypot(ax + dx * t - x, az + dz * t - z);
    if (d < bestD) {
      bestD = d;
      const len = Math.sqrt(len2);
      best = [dx / len, dz / len];
    }
  }
  return best;
}

/** The point on a line of road nearest a point. */
function nearestOn(pts: readonly Point[], x: number, z: number): Point {
  let best: Point = pts[0] ?? [x, z], bestD = Infinity;
  for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, az] = pts[i] as Point, [bx, bz] = pts[i + 1] as Point;
    const dx = bx - ax, dz = bz - az, len2 = dx * dx + dz * dz;
    const t = len2 > 0 ? Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / len2)) : 0;
    const px = ax + dx * t, pz = az + dz * t, d = Math.hypot(px - x, pz - z);
    if (d < bestD) {
      bestD = d;
      best = [px, pz];
    }
  }
  return best;
}

/** Slow out, slow in. */
function smooth(t: number): number {
  const k = Math.min(1, Math.max(0, t));
  return k * k * (3 - 2 * k);
}

const SMOKE = new Color(0.86, 0.84, 0.82);
const MOTE = new Color().copy(Pal.gold).lerp(new Color(1, 0.95, 0.7), 0.4);
/** A damaged building's smoke: darker than a hearth's. */
const SCORCH = new Color(0.3, 0.28, 0.26);
