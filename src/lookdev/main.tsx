import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Panel } from './Panel';
import { LookdevScene } from './scene';
import { store } from './store';

// This module only boots the page. It defines no components, so editing it (or
// anything the scene imports) reloads the page rather than hot-swapping a second
// renderer onto the same canvas.
const canvas = document.getElementById('stage') as HTMLCanvasElement;
const scene = new LookdevScene(canvas);

const fit = (): void => scene.resize(window.innerWidth, window.innerHeight);
window.addEventListener('resize', fit);
fit();
scene.start();

// Handy when poking at the scene from the browser console.
(window as unknown as { epoch: unknown }).epoch = { scene, store };

createRoot(document.getElementById('ui') as HTMLElement).render(
  <StrictMode>
    <Panel scene={scene} />
  </StrictMode>,
);
