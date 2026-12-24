import { Group, Matrix4 } from 'three';
import type { BuildingDef, BuildingId, PlotKind } from '../data/buildings';
import { HERITAGE_LIST, heritageOf, type Heritage } from '../data/heritages';
import type { WorkSpot } from '../data/map';
import { Geo } from '../kit/geo';
import type { GroundLook } from '../kit/kit';
import { KITS } from '../kit/kits';
import { kitMesh } from '../kit/material';
import { flatCtx, type ModelSite, type WorkCtx, type WorkModel } from '../kit/model';
import { DECK } from '../kit/seat';
import { Stage } from '../render/stage';

/**
 * A review page: every level of one building, side by side on bare ground,
 * or a shelf of public works, for any heritage. Open gallery.html#aegean:shrine
 * or gallery.html#two-rivers:water (or press a button) to choose which. A
 * building stands on its own ground unless a third part of the address names
 * another: gallery.html#two-rivers:house:field, gallery.html#aegean:shrine:river.
 */
const canvas = document.getElementById('stage') as HTMLCanvasElement;
const stage = new Stage(canvas, { focus: [0, 0, 0], fitWidth: 78, fitHeight: 40, shadowExtent: 60, minZoom: 0.3 });
const shown = new Group();
stage.scene.add(shown);

let heritage: Heritage = HERITAGE_LIST[0] as Heritage;

/** Every kind of ground, in the order the buttons list them. */
const KINDS: readonly PlotKind[] = ['lot', 'field', 'river', 'grove', 'clay', 'wall', 'monument'];

/** What is on show: a building and the ground it stands on. Null while a shelf of works is. */
let current: { id: BuildingId; ground: PlotKind } | null = null;

/** The plot a building would stand on: the first plot of that kind of ground on the heritage's own map. */
function siteOf(ground: PlotKind): ModelSite {
  const map = heritage.map;
  const plot = map.plots.find((p) => p.kind === ground);
  if (!plot) return { w: 10, d: 10, ground };
  if (ground === 'wall') return { w: plot.w, d: 30, length: 30, gateZ: 0, ground };
  return { w: plot.w, d: plot.d, cx: plot.cx, cz: plot.cz, ground, ...(ground === 'river' ? { water: map.waterY - map.heightAt(plot.x, plot.z) } : {}) };
}

/** Public works, a shelf at a time: what each stands on, and how much room it wants. */
type Shelf = readonly { name: string; w: number; d: number; wet?: boolean; make: () => WorkModel }[];
const LINES: Partial<WorkCtx> = {
  plaza: { x: -5, z: 0, w: 8, d: 8 },
  streets: [{ pts: [[9, 0], [-9, 0]], width: 2.7 }, { pts: [[4, -7], [4, 7]], width: 2.1 }],
  canals: [{ rank: 1, pts: [[7, 7], [7, 1], [-7, 1]] }, { rank: 2, pts: [[7, 1], [7, -6], [-7, -6]] }],
  onRoad: (x, z) => Math.abs(x - 0) < 1.1 && z > -2 && z < 4,
};

/** The heritage's works sorted onto shelves by the ground they stand on, in the order its map lists them. */
function shelvesOf(h: Heritage): Record<string, Shelf> {
  const kit = KITS[h.id], plaza = h.map.plaza;
  const item = (spot: WorkSpot): Shelf[number] => {
    const id = spot.work, seed = 977 + id.length * 131;
    if (spot.lines) return { name: id, w: 20, d: 16, make: () => kit.work(id, 3, 0, flatCtx(seed, 20, 16, LINES)) };
    // A work with no ground of its own is strung over the square.
    if (spot.w === 0) return { name: id, w: plaza.w, d: plaza.d, make: () => kit.work(id, 3, 0, flatCtx(seed, plaza.w, plaza.d, { plaza: { x: 0, z: 0, w: plaza.w, d: plaza.d } })) };
    const wet = spot.ground === 'water';
    const w = spot.w, d = spot.d;
    return { name: id, w, d, wet, make: () => kit.work(id, 3, 0, flatCtx(seed, w, d, wet ? { water: 0, ground: (_x, z) => (z < -d / 2 + 2 ? 0.4 : -1.4) } : {})) };
  };
  const first = h.map.works.filter((spot, i, all) => all.findIndex((s) => s.work === spot.work) === i);
  const out: Record<string, Shelf> = {};
  const put = (name: string, spots: readonly WorkSpot[]): void => {
    for (let i = 0; i < spots.length; i += 5) out[spots.length > 5 ? `${name}-${i / 5 + 1}` : name] = spots.slice(i, i + 5).map(item);
  };
  put('square', first.filter((s) => s.ground === 'street' && !s.lines));
  put('land', first.filter((s) => s.ground === 'land' && !s.lines));
  put('water', first.filter((s) => s.ground === 'water'));
  out.lines = [...first.filter((s) => s.lines).map(item), { name: 'kerbs', w: 20, d: 16, make: () => kit.kerbs(flatCtx(5, 20, 16, LINES)) }];
  out.camp = [
    { name: 'camp', w: 7, d: 5, make: () => kit.camp(1, 41) },
    { name: 'court', w: 7, d: 5, make: () => kit.camp(2, 41) },
    { name: 'halt', w: 10, d: 3, make: () => kit.halt(41) },
  ];
  return out;
}

/** Light the buttons of what is on show and put it in the address; a building on ground that is not its own adds the ground. */
function mark(name: string, ground?: PlotKind): void {
  for (const b of document.querySelectorAll('#ui button')) {
    const data = (b as HTMLElement).dataset;
    // The ground buttons are lit as they are made.
    if (data.ground !== undefined) continue;
    b.classList.toggle('on', data.id === name || data.heritage === heritage.id);
  }
  window.location.hash = ground ? `${heritage.id}:${name}:${ground}` : `${heritage.id}:${name}`;
}

function showShelf(name: string): void {
  for (const child of [...shown.children]) shown.remove(child);
  const shelf = shelvesOf(heritage)[name];
  if (!shelf) return;
  current = null;
  buttons();
  const look = KITS[heritage.id].ground;
  const total = shelf.reduce((sum, item) => sum + item.w + 4, -4);
  const g = new Geo();
  let x = -total / 2;
  for (const item of shelf) {
    const cx = x + item.w / 2;
    const mesh = kitMesh(item.make().geometry);
    mesh.position.set(cx, 0, 0);
    shown.add(mesh);
    if (item.wet) {
      g.box(cx, -1.5, 0, item.w, 0.1, item.d, look.bed);
      g.box(cx, -1.5, -item.d / 2 + 1, item.w, 1.9, 2, look.sand, { grime: 0.4 });
      g.box(cx, -0.04, 1, item.w, 0.04, item.d - 2, look.waterShallow, { noBottom: true });
    } else {
      g.box(cx, -0.3, 0, item.w, 0.3, item.d, look.sand, { grime: 0.4 });
    }
    x += item.w + 4;
  }
  g.box(0, -1.9, 0, total + 30, 0.3, 60, look.dryGrass);
  shown.add(kitMesh(g.build()));
  mark(name);
}

/**
 * What a building on the bank stands over, in place of the flat grass in front of the site. In the valley the bank
 * is a bank of sand over a river bed with water below it; in the bay the sand falls 0.8 m over the 3.5 m in front
 * of the site. It is not the map's own ground, but it is low enough that whatever hangs off a deck is seen to hang.
 */
function showBank(g: Geo, look: GroundLook, site: ModelSite, span: number): void {
  const front = (site.cz ?? 0) + site.d / 2, back = (site.cz ?? 0) - site.d / 2 - 22;
  // The grass behind the site, and what it stands on.
  g.box(0, -0.62, (back + front) / 2, span, 0.3, front - back, look.dryGrass);
  if (heritage.id === 'aegean') {
    const slope = Math.atan2(0.8, DECK), run = Math.hypot(0.8, DECK);
    g.with(new Matrix4().makeTranslation(0, 0, front).multiply(new Matrix4().makeRotationX(slope)), () => g.box(0, -0.3, run / 2, span, 0.3, run, look.sand, { grime: 0.4 }));
    g.box(0, -1.1, front + DECK + 4, span, 0.3, 8, look.sand, { grime: 0.4 });
    return;
  }
  const water = site.water ?? -0.42;
  g.box(0, -2.2, (back + front) / 2, span, 1.58, front - back, look.sand, { grime: 0.4 });
  g.box(0, -2.2, front + 8, span, 0.1, 16, look.bed);
  g.box(0, water - 0.04, front + 8, span, 0.04, 16, look.waterShallow, { noBottom: true });
}

function show(id: BuildingId, ground?: PlotKind): void {
  for (const child of [...shown.children]) shown.remove(child);
  const kit = KITS[heritage.id], look = kit.ground;
  const home = (heritage.buildings[id] as BuildingDef).kind;
  const on = ground && heritage.standsOn(id, ground) ? ground : home;
  current = { id, ground: on };
  const site = siteOf(on);
  const levels = heritage.maxLevel(id);
  const pitch = site.w + (site.w > 20 ? 6 : 5);
  const g = new Geo();
  for (let i = 0; i < levels; i++) {
    const x = (i - (levels - 1) / 2) * pitch;
    const mesh = kitMesh(kit.building(id, i + 1, 138 + i * 37, 0, site).geometry);
    mesh.position.set(x, 0, 0);
    shown.add(mesh);
    // The plot each one would stand on: where the site's rectangle is, which on a deepened pit is not round the origin.
    g.box(x + (site.cx ?? 0), -0.3, site.cz ?? 0, site.w, 0.3, site.d, look.sand, { grime: 0.4 });
  }
  const span = levels * pitch + 30;
  if (on === 'river') showBank(g, look, site, span);
  else g.box(0, -0.62, 0, span, 0.3, site.d + 44, look.dryGrass);
  shown.add(kitMesh(g.build()));
  buttons();
  mark(id, on === home ? undefined : on);
}

/** Show a building or a shelf of the heritage in view, by name. */
function open(name: string, ground?: PlotKind): void {
  if (name in shelvesOf(heritage)) showShelf(name);
  else show(heritage.has(name) ? name : 'farm', ground);
}

const ui = document.getElementById('ui') as HTMLElement;
function buttons(): void {
  ui.replaceChildren();
  const add = (text: string, data: Record<string, string>, on: () => void, lit = false): void => {
    const button = document.createElement('button');
    button.textContent = text;
    Object.assign(button.dataset, data);
    button.classList.toggle('on', lit);
    button.addEventListener('click', on);
    ui.append(button);
  };
  /** A line break in the row of buttons. */
  const newLine = (): void => {
    const line = document.createElement('span');
    line.className = 'break';
    ui.append(line);
  };
  for (const h of HERITAGE_LIST) add(h.name, { heritage: h.id }, () => use(h.id, 'house'));
  for (const id of heritage.buildingIds) add((heritage.buildings[id] as BuildingDef).name, { id }, () => show(id));
  // Under the buildings: each kind of ground the building on show stands on.
  if (current) {
    const { id, ground } = current;
    newLine();
    for (const kind of KINDS) if (heritage.standsOn(id, kind)) add(heritage.grounds[kind].name, { ground: kind }, () => show(id, kind), kind === ground);
    newLine();
  }
  for (const name of Object.keys(shelvesOf(heritage))) add(`Works: ${name}`, { id: name }, () => showShelf(name));
}

/** Switch heritage and show something of it, a building on the ground named or on its own. */
function use(id: string, name: string, ground?: string): void {
  heritage = heritageOf(id);
  open(name, KINDS.find((kind) => kind === ground));
}

const fit = (): void => stage.resize(window.innerWidth, window.innerHeight);
window.addEventListener('resize', fit);
fit();
stage.setHour(15.5);

const [first, second, third] = window.location.hash.slice(1).split(':');
if (second === undefined) use(HERITAGE_LIST[0]?.id ?? '', first || 'farm');
else use(first ?? '', second, third);

const tick = (now: number): void => {
  stage.render(now / 1000);
  requestAnimationFrame(tick);
};
requestAnimationFrame(tick);

// Handy when poking at the page from the browser console.
(window as unknown as { gallery: unknown }).gallery = { stage, use, show, showShelf, shelves: () => Object.keys(shelvesOf(heritage)), render: (t = 1) => stage.render(t) };
