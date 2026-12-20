import { BUILDINGS, BUILDING_IDS, maxLevel, type BuildingId } from '../data/buildings';
import { Geo } from '../kit/geo';
import { buildModel, type ModelSite } from '../kit/buildings';
import { kitMesh } from '../kit/material';
import { Pal } from '../kit/palette';
import { Stage } from '../render/stage';
import { Group } from 'three';

/**
 * A review page: every level of one building, side by side on bare ground.
 * Open gallery.html#shrine (or press a button) to choose which.
 */
const canvas = document.getElementById('stage') as HTMLCanvasElement;
const stage = new Stage(canvas, { focus: [0, 0, 0], fitWidth: 78, fitHeight: 40, shadowExtent: 60, minZoom: 0.3 });
const shown = new Group();
stage.scene.add(shown);

/** Plot sizes that match the River Valley map. */
const SITES: Record<BuildingId, ModelSite> = {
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

const fit = (): void => stage.resize(window.innerWidth, window.innerHeight);
window.addEventListener('resize', fit);
fit();
stage.setHour(15.5);

const wanted = window.location.hash.slice(1) as BuildingId;
show(BUILDING_IDS.includes(wanted) ? wanted : 'farm');

const tick = (now: number): void => {
  stage.render(now / 1000);
  requestAnimationFrame(tick);
};
requestAnimationFrame(tick);

// Handy when poking at the page from the browser console.
(window as unknown as { gallery: unknown }).gallery = { stage, show, render: (t = 1) => stage.render(t) };
