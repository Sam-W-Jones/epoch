import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Game, type Speed } from './game';
import { CityScene } from './scene';
import { ui } from './store';
import { Hud } from './ui/Hud';

// This module only boots the page. It defines no components, so editing it (or
// anything the scene imports) reloads the page rather than hot-swapping a second
// renderer onto the same canvas.
let canvas = document.getElementById('stage') as HTMLCanvasElement;
const game = new Game();
let scene = new CityScene(canvas, game);

const fit = (): void => scene.resize(window.innerWidth, window.innerHeight);
window.addEventListener('resize', fit);
fit();
scene.start();

// Handy when poking at the game from the browser console.
const handle = { game, scene, ui };
(window as unknown as { epoch: unknown }).epoch = handle;

// A city of another heritage stands on other ground, drawn with another kit:
// the old scene is thrown away, canvas and all, and a new one built.
game.on((e) => {
  if (e.type !== 'reset' || game.heritage === scene.heritage) return;
  scene.dispose();
  const fresh = canvas.cloneNode(false) as HTMLCanvasElement;
  canvas.replaceWith(fresh);
  canvas = fresh;
  scene = handle.scene = new CityScene(canvas, game);
  fit();
  scene.start();
});

// Keep the save current when the tab is hidden or closed.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') game.save();
});
window.addEventListener('pagehide', () => game.save());

let resume: Speed = 1;
window.addEventListener('keydown', (e) => {
  const target = e.target as HTMLElement | null;
  if (target && (target.tagName === 'TEXTAREA' || target.tagName === 'INPUT')) return;
  // The founding screen answers to nothing but its own buttons, and Escape once there is a city to go back to.
  if (ui.getState().panel === 'found') {
    if (e.key === 'Escape') game.closeFounding();
    return;
  }
  if (e.code === 'Space') {
    e.preventDefault();
    if (game.speed === 0) game.setSpeed(resume);
    else {
      resume = game.speed;
      game.setSpeed(0);
    }
  } else if (e.key === '1') game.setSpeed(1);
  else if (e.key === '2') game.setSpeed(2);
  else if (e.key === '3') game.setSpeed(4);
  else if (e.key === 't' || e.key === 'T') {
    if (ui.getState().panel === 'tech') ui.setState({ panel: 'none' });
    else game.openTech();
  } else if (e.key === 'f' || e.key === 'F') {
    const s = ui.getState();
    if (s.panel === 'hand' || s.panel === 'chronicle') ui.setState({ panel: 'none' });
    else if (game.city.state.fortune.hand || s.reports.length > 0) game.openHand();
    else ui.setState({ panel: 'chronicle', selected: null });
  } else if (e.key === 'Escape') ui.setState({ selected: null, panel: 'none' });
});

createRoot(document.getElementById('ui') as HTMLElement).render(
  <StrictMode>
    <Hud game={game} />
  </StrictMode>,
);
