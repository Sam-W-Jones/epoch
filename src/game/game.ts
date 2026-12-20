import { City, STEP, type CityEvent, type Result } from '../core/city';
import { decodeShare, encodeShare, parseSave, serialize } from '../core/save';
import { BUILDINGS, levelDef, type BuildingId } from '../data/buildings';
import { epochDef } from '../data/epochs';
import type { MapDef } from '../data/map';
import { RIVER_VALLEY } from '../data/maps/riverValley';
import type { ResourceId } from '../data/resources';
import { ui, type Toast } from './store';

export type Speed = 0 | 1 | 2 | 4;
export type GameEvent = CityEvent | { type: 'reset' };

const SAVE_KEY = 'epoch.save.1';
const AUTOSAVE_SECONDS = 20;

/**
 * The game: one city, the clock that drives it, and the save slot. The scene
 * and the interface both talk to this; neither touches the simulation directly.
 */
export class Game {
  readonly map: MapDef = RIVER_VALLEY;
  readonly city: City;
  /** True when the city on screen came from a save rather than being founded just now. */
  readonly restored: boolean;
  private speedValue: Speed = 1;
  private pending = 0;
  private saveClock = 0;
  private publishClock = 0;
  private toastId = 0;
  private readonly listeners = new Set<(e: GameEvent) => void>();

  constructor() {
    const saved = readSlot();
    const loaded = saved ? parseSave(saved, this.map) : null;
    this.restored = !!loaded && loaded.ok;
    this.city = new City(this.map, loaded && loaded.ok ? loaded.state : City.found(this.map, newSeed()));
  }

  /** Hear about everything that happens in the city. Returns a function that stops listening. */
  on(fn: (e: GameEvent) => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  get speed(): Speed {
    return this.speedValue;
  }

  setSpeed(speed: Speed): void {
    this.speedValue = speed;
    ui.setState({ speed });
  }

  /** Game time including the part of a step not yet simulated, for smooth drawing. */
  get time(): number {
    return this.city.state.time + this.pending;
  }

  /** Seconds of work not yet counted in job progress. */
  get lead(): number {
    return this.pending;
  }

  /** Move the city on by `dt` seconds of real time. */
  advance(dt: number): void {
    this.pending += Math.min(dt, 0.25) * this.speedValue;
    let steps = 0;
    while (this.pending >= STEP && steps < 60) {
      this.city.step(STEP);
      this.pending -= STEP;
      steps++;
    }
    if (steps === 60) this.pending = 0;
    if (this.dispatch()) this.publish();

    this.publishClock += dt;
    if (this.publishClock >= 0.25) {
      this.publishClock = 0;
      this.publish();
    }
    this.saveClock += dt;
    if (this.saveClock >= AUTOSAVE_SECONDS) this.save();
  }

  // ---------------------------------------------------------------- actions

  build(plot: string, building: BuildingId): Result {
    return this.act(() => this.city.build(plot, building));
  }

  upgrade(plot: string): Result {
    return this.act(() => this.city.upgrade(plot));
  }

  demolish(plot: string): Result {
    return this.act(() => this.city.demolish(plot));
  }

  advanceEpoch(): Result {
    return this.act(() => this.city.advanceEpoch());
  }

  barter(give: ResourceId, get: ResourceId, amount: number): Result {
    return this.act(() => this.city.barter(give, get, amount));
  }

  select(plot: string | null): void {
    ui.setState({ selected: plot, panel: 'none' });
  }

  toast(text: string, tone: Toast['tone'] = 'plain'): void {
    const id = ++this.toastId;
    ui.setState((s) => ({ toasts: [...s.toasts.slice(-3), { id, text, tone }] }));
    window.setTimeout(() => ui.setState((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })), 4200);
  }

  // ------------------------------------------------------------------ saves

  save(): boolean {
    this.saveClock = 0;
    try {
      window.localStorage.setItem(SAVE_KEY, serialize(this.city.state, new Date().toISOString()));
      return true;
    } catch {
      return false;
    }
  }

  /** Abandon this city and found a new one. */
  newCity(): void {
    this.city.load(City.found(this.map, newSeed()));
    this.pending = 0;
    this.save();
    ui.setState({ selected: null, panel: 'none', banner: null });
    this.emit({ type: 'reset' });
    this.publish();
    this.toast('A new settlement is founded.', 'good');
  }

  /** The whole city as one line of text. */
  exportCode(): string {
    return encodeShare(serialize(this.city.state, new Date().toISOString()));
  }

  importCode(text: string): Result {
    const json = decodeShare(text);
    if (!json) return { ok: false, reason: 'That is not an Epoch save.' };
    const loaded = parseSave(json, this.map);
    if (!loaded.ok) return loaded;
    this.city.load(loaded.state);
    this.pending = 0;
    this.save();
    ui.setState({ selected: null, panel: 'none', banner: null });
    this.emit({ type: 'reset' });
    this.publish();
    this.toast('City loaded.', 'good');
    return { ok: true };
  }

  // --------------------------------------------------------------- internal

  private act(fn: () => Result): Result {
    const result = fn();
    if (!result.ok) this.toast(result.reason, 'bad');
    this.dispatch();
    this.publish();
    if (result.ok) this.save();
    return result;
  }

  /** Pass on what has happened in the city. Returns true if anything did. */
  private dispatch(): boolean {
    const events = this.city.drain();
    for (const e of events) {
      this.announce(e);
      this.emit(e);
    }
    return events.length > 0;
  }

  private emit(e: GameEvent): void {
    for (const fn of this.listeners) fn(e);
  }

  private announce(e: CityEvent): void {
    switch (e.type) {
      case 'built': {
        const def = levelDef(e.building, e.level);
        const name = def?.name ?? BUILDINGS[e.building].name;
        this.toast(e.level === 1 ? `${name} built.` : `${name} finished.`, 'good');
        break;
      }
      case 'starving':
        this.toast('The stores are empty. People are leaving the city.', 'bad');
        break;
      case 'fed':
        this.toast('There is food in the stores again.', 'good');
        break;
      case 'epoch': {
        const epoch = epochDef(e.epoch);
        ui.setState({ banner: { title: `${epoch.numeral} · ${epoch.name}`, text: epoch.look }, panel: 'none' });
        window.setTimeout(() => ui.setState({ banner: null }), 6500);
        break;
      }
      default:
        break;
    }
  }

  private publish(): void {
    ui.setState((s) => ({ tick: s.tick + 1 }));
  }
}

function readSlot(): string | null {
  try {
    return window.localStorage.getItem(SAVE_KEY);
  } catch {
    return null;
  }
}

function newSeed(): number {
  return (Date.now() % 2147483000) + 1;
}
