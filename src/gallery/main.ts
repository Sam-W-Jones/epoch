import { BUILDINGS, BUILDING_IDS, maxLevel, type BuildingId } from '../data/buildings';
import { Geo } from '../kit/geo';
import { buildModel, type ModelSite } from '../kit/buildings';
import { kitMesh } from '../kit/material';
import { Pal } from '../kit/palette';
import { buildCamp, buildKerbs, buildWork, flatCtx, type WorkCtx, type WorkModel } from '../kit/works';
import { Stage } from '../render/stage';
import type { WorkId } from '../data/works';
import { Group } from 'three';

/**
 * A review page: every level of one building, side by side on bare ground,
 * or a shelf of public works. Open gallery.html#shrine or gallery.html#square
 * (or press a button) to choose which.
 */
const canvas = document.getElementById('stage') as HTMLCanvasElement;
const stage = new Stage(canvas, { focus: [0, 0, 0], fitWidth: 78, fitHeight: 40, shadowExtent: 60, minZoom: 0.3 });
const shown = new Group();
stage.scene.add(shown);

/** Plot sizes that match the River Valley map. */
const SITES: Record<BuildingId, ModelSite> = {
  garden: { w: 10, d: 10 },
  tower: { w: 10, d: 10 },
  weir: { w: 9, d: 7, water: -0.42 },
  house: { w: 10, d: 10 },
  storehouse: { w: 10, d: 10 },
  shrine: { w: 10, d: 10 },
  market: { w: 10, d: 10 },
  farm: { w: 18, d: 12 },
  fishery: { w: 9, d: 6.5, water: -0.42 },
  woodcutter: { w: 10, d: 9 },
  brickyard: { w: 11, d: 7.5 },
  wall: { w: 5.6, d: 30, length: 30, gateZ: 0 },
  ziggurat: { w: 28, d: 18.5 },
};

/** Public works, a shelf at a time: what each stands on, and how much room it wants. */
type Shelf = readonly { name: string; w: number; d: number; wet?: boolean; make: () => WorkModel }[];
const work = (id: WorkId, w: number, d: number, extra: Partial<WorkCtx> = {}, wet = false): Shelf[number] =>
  ({ name: id, w, d, wet, make: () => buildWork(id, 3, 0, flatCtx(977 + id.length * 131, w, d, wet ? { water: 0, ground: (_x, z) => (z < -d / 2 + 2 ? 0.4 : -1.4), ...extra } : extra)) });
const LINES: Partial<WorkCtx> = {
  plaza: { x: -5, z: 0, w: 8, d: 8 },
  streets: [{ pts: [[9, 0], [-9, 0]], width: 2.7 }, { pts: [[4, -7], [4, 7]], width: 2.1 }],
  canals: [{ rank: 1, pts: [[7, 7], [7, 1], [-7, 1]] }, { rank: 2, pts: [[7, 1], [7, -6], [-7, -6]] }],
  onRoad: (x, z) => Math.abs(x - 0) < 1.1 && z > -2 && z < 4,
};
const SHELVES: Record<string, Shelf> = {
  square: [work('well', 2.4, 2.4), work('council', 3.6, 3.6), work('stele', 2, 1.6), work('festival', 10.5, 13, { plaza: { x: 0, z: 0, w: 10.5, d: 13 } }),
    { name: 'camp', w: 7, d: 5, make: () => buildCamp(1, 41) }, { name: 'court', w: 7, d: 5, make: () => buildCamp(2, 41) }],
  town: [work('pits', 3, 4), work('school', 8, 4.6), work('smithy', 3.6, 4.4), work('dyeworks', 9, 4.4), work('potter', 9, 4.4)],
  gate: [work('caravan', 4.6, 9), work('donkeys', 4.6, 6), work('muster', 4.6, 9), work('cartshed', 4.6, 5.6), work('watch', 3, 3)],
  river: [work('boats', 8, 8, {}, true), work('barge', 7.6, 4.4, {}, true), work('weirs', 7, 9, {}, true)],
  bank: [work('sheepfold', 12, 5.4), work('burial', 12, 5.2), work('orchard', 22, 4.6)],
  lines: [work('canals', 16, 16, LINES), work('paving', 20, 16, LINES), { name: 'kerbs', w: 20, d: 16, make: () => buildKerbs(flatCtx(5, 20, 16, LINES)) }],
};

function showShelf(name: string): void {
  for (const child of [...shown.children]) shown.remove(child);
  const shelf = SHELVES[name] as Shelf;
  const total = shelf.reduce((sum, item) => sum + item.w + 4, -4);
  const g = new Geo();
  let x = -total / 2;
  for (const item of shelf) {
    const cx = x + item.w / 2;
    const mesh = kitMesh(item.make().geometry);
    mesh.position.set(cx, 0, 0);
    shown.add(mesh);
    if (item.wet) {
      g.box(cx, -1.5, 0, item.w, 0.1, item.d, Pal.riverBed);
      g.box(cx, -1.5, -item.d / 2 + 1, item.w, 1.9, 2, Pal.sand, { grime: 0.4 });
      g.box(cx, -0.04, 1, item.w, 0.04, item.d - 2, Pal.waterShallow, { noBottom: true });
    } else {
      g.box(cx, -0.3, 0, item.w, 0.3, item.d, Pal.sand, { grime: 0.4 });
    }
    x += item.w + 4;
  }
  g.box(0, -1.9, 0, total + 30, 0.3, 60, Pal.dryGrass);
  shown.add(kitMesh(g.build()));
  for (const b of document.querySelectorAll('#ui button')) b.classList.toggle('on', (b as HTMLElement).dataset.id === name);
  window.location.hash = name;
}

function show(id: BuildingId): void {
  for (const child of [...shown.children]) shown.remove(child);
  const site = SITES[id];
  const levels = maxLevel(id);
  const pitch = site.w + (id === 'ziggurat' ? 6 : 5);
  const g = new Geo();
  for (let i = 0; i < levels; i++) {
    const x = (i - (levels - 1) / 2) * pitch;
    const mesh = kitMesh(buildModel(id, i + 1, 138 + i * 37, 0, site).geometry);
    mesh.position.set(x, 0, 0);
    shown.add(mesh);
    // The plot each one would stand on.
    g.box(x, -0.3, 0, site.w, 0.3, site.d, Pal.sand, { grime: 0.4 });
  }
  g.box(0, -0.62, 0, levels * pitch + 30, 0.3, site.d + 44, Pal.dryGrass);
  shown.add(kitMesh(g.build()));
  for (const b of document.querySelectorAll('#ui button')) b.classList.toggle('on', (b as HTMLElement).dataset.id === id);
  window.location.hash = id;
}

const ui = document.getElementById('ui') as HTMLElement;
for (const id of BUILDING_IDS) {
  const button = document.createElement('button');
  button.textContent = BUILDINGS[id].name;
  button.dataset.id = id;
  button.addEventListener('click', () => show(id));
  ui.append(button);
}

for (const name of Object.keys(SHELVES)) {
  const button = document.createElement('button');
  button.textContent = `Works: ${name}`;
  button.dataset.id = name;
  button.addEventListener('click', () => showShelf(name));
  ui.append(button);
}

const fit = (): void => stage.resize(window.innerWidth, window.innerHeight);
window.addEventListener('resize', fit);
fit();
stage.setHour(15.5);

const wanted = window.location.hash.slice(1);
if (wanted in SHELVES) showShelf(wanted);
else show(BUILDING_IDS.includes(wanted as BuildingId) ? (wanted as BuildingId) : 'farm');

const tick = (now: number): void => {
  stage.render(now / 1000);
  requestAnimationFrame(tick);
};
requestAnimationFrame(tick);

// Handy when poking at the page from the browser console.
(window as unknown as { gallery: unknown }).gallery = { stage, show, showShelf, render: (t = 1) => stage.render(t) };
