import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BattleScene } from './battle/field';
import { Game } from './game';
import { CityScene } from './scene';
import { field, ui, type UiState } from './store';
import { Hud } from './ui/Hud';

// This module only boots the page. It defines no components, so editing it (or
// anything the scene imports) reloads the page rather than hot-swapping a second
// renderer onto the same canvas.
let canvas = document.getElementById('stage') as HTMLCanvasElement;
const game = new Game();
let scene = new CityScene(canvas, game);

let battle: BattleScene | null = null;
let battleCanvas: HTMLCanvasElement | null = null;

const fit = (): void => {
  scene.resize(window.innerWidth, window.innerHeight);
  battle?.resize(window.innerWidth, window.innerHeight);
};
window.addEventListener('resize', fit);
fit();
scene.start();

// Handy when poking at the game from the browser console.
const handle: { game: Game; scene: CityScene; ui: typeof ui; field: typeof field; battle: BattleScene | null } = { game, scene, ui, field, battle: null };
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

// A battle is watched on a field of its own, laid over the city, which waits underneath.
ui.subscribe((state, before) => {
  if (state.battle === before.battle) return;
  battle?.dispose();
  battleCanvas?.remove();
  battle = handle.battle = null;
  battleCanvas = null;
  if (!state.battle) {
    scene.start();
    return;
  }
  scene.stop();
  battleCanvas = document.createElement('canvas');
  battleCanvas.id = 'field';
  canvas.after(battleCanvas);
  battle = handle.battle = new BattleScene(battleCanvas, state.battle.log, game.heritage.id);
  fit();
  battle.start();
});

// Keep the save current when the tab is hidden or closed.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') game.save();
});
window.addEventListener('pagehide', () => game.save());

/** In the reckoning the contest's sheet is where everything closes back to: the way on is the next dawn. */
const home = (): UiState['panel'] => (game.city.state.round.phase === 'reckoning' && ui.getState().contest ? 'contest' : 'none');

/**
 * Enter this soon after the outcome comes on screen is the second press of
 * one that passed the setting-out, or of one that sent the party: it does not
 * also bring the next dawn.
 */
const SETTLE_MS = 400;
/** When the outcome last came on screen, by `performance.now()`. */
let outcomeAt = -Infinity;
/** The contest whose outcome is on screen, if any: one fought and no longer setting out. */
const outcome = (s: UiState): number | null => (s.contest && !s.contest.march ? s.contest.id : null);
// The setting-out can end by the clock in `Game`, by a key, or by a click on the card or the city, and nobody
// says which: watch for the outcome to appear. A giving-way, with no setting-out, shows its outcome at once.
ui.subscribe((state, before) => {
  const now = outcome(state);
  if (now !== null && now !== outcome(before)) outcomeAt = performance.now();
});

window.addEventListener('keydown', (e) => {
  const target = e.target as HTMLElement | null;
  if (target && (target.tagName === 'TEXTAREA' || target.tagName === 'INPUT' || target.tagName === 'SELECT')) return;
  // The browser's own shortcuts are left to it.
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  // While the party sets out, Space, Enter or Escape passes it, once a press; a held key does not. Every other key
  // waits. Space and Enter press no button that has the focus, so the card cannot be passed by a held Enter either.
  if (game.marching) {
    const pass = e.code === 'Space' || e.key === 'Enter' || e.key === 'Escape';
    if (e.code === 'Space' || e.key === 'Enter') e.preventDefault();
    if (pass && !e.repeat) game.endMarch();
    return;
  }
  // The founding screen answers to nothing but its own buttons, and Escape once there is a city to go back to.
  if (ui.getState().panel === 'found') {
    if (e.key === 'Escape') game.closeFounding();
    return;
  }
  // On the battlefield the keys run the battle's own clock.
  if (ui.getState().battle) {
    const { transport, rate, report } = field.getState();
    if (!transport) return;
    if (e.code === 'Space') {
      e.preventDefault();
      transport.setRate(rate === 0 ? 1 : 0);
    } else if (e.key === '1') transport.setRate(1);
    else if (e.key === '2') transport.setRate(2);
    else if (e.key === '3') transport.setRate(4);
    else if (e.key === 'Escape' || e.key === 'Enter') {
      if (report) game.leaveBattle();
      else transport.skip();
    }
    return;
  }
  if (e.code === 'Space') {
    // Space never moves the game on. In the reckoning, with another sheet up or none, it brings the outcome back.
    // It never scrolls the page or presses a button that has the focus.
    e.preventDefault();
    if (game.city.state.round.phase === 'reckoning' && ui.getState().panel !== 'contest') game.openTidings();
  } else if (e.key === 'Enter') {
    // A button with the focus answers Enter itself.
    if (e.repeat || target?.tagName === 'BUTTON') return;
    if (game.city.state.round.phase === 'day') game.openTidings();
    else if (performance.now() - outcomeAt >= SETTLE_MS) game.nextRound();
  } else if (e.key === 't' || e.key === 'T') {
    if (ui.getState().panel === 'tech') ui.setState({ panel: home() });
    else game.openTech();
  } else if (e.key === 'f' || e.key === 'F') {
    const s = ui.getState();
    if (s.panel === 'hand' || s.panel === 'chronicle') ui.setState({ panel: home() });
    else if (game.city.state.fortune.hand || s.reports.length > 0) game.openHand();
    else ui.setState({ panel: 'chronicle', selected: null });
  } else if (e.key === 'w' || e.key === 'W') {
    if (ui.getState().panel === 'war') ui.setState({ panel: home() });
    else game.openWar();
  } else if (e.key === 'Escape') ui.setState({ selected: null, panel: home() });
});

createRoot(document.getElementById('ui') as HTMLElement).render(
  <StrictMode>
    <Hud game={game} />
  </StrictMode>,
);
