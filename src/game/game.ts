import { companyName } from '../core/army';
import { simulate } from '../core/battle/sim';
import { City, STEP, type CityEvent, type Result } from '../core/city';
import { decodeShare, encodeShare, parseSave, serialize } from '../core/save';
import { outcomeAt } from '../core/fortune';
import type { BuildingId } from '../data/buildings';
import { epochDef } from '../data/epochs';
import { HERITAGES, heritageOf, type Heritage, type HeritageId } from '../data/heritages';
import type { MapDef } from '../data/map';
import type { ResourceId } from '../data/resources';
import { TREE_INFO, masteryKey, type TechId, type TreeId } from '../data/techs';
import type { Sector, Stance, UnitId, Wing } from '../data/units';
import { ui, type Toast } from './store';

export type Speed = 0 | 1 | 2 | 4;
export type GameEvent = CityEvent | { type: 'reset' };

const SAVE_KEY = 'epoch.save.1';
/** How the player likes to play: kept apart from any one city. */
const SETTINGS_KEY = 'epoch.settings';
const AUTOSAVE_SECONDS = 20;

/**
 * The game: one city, the clock that drives it, and the save slot. The scene
 * and the interface both talk to this; neither touches the simulation directly.
 *
 * The city is replaced, not reused, when another is founded or loaded: always
 * read it from here, never keep it.
 */
export class Game {
  city: City;
  /** True when the city on screen came from a save rather than being founded just now. */
  readonly restored: boolean;
  /** True once a people has been chosen: a saved city was found, or the founding screen has been answered. */
  begun: boolean;
  private speedValue: Speed = 1;
  private pending = 0;
  private saveClock = 0;
  private publishClock = 0;
  private toastId = 0;
  private reportId = 0;
  private battleId = 0;
  /** The speed the game ran at before it stopped itself for a hand of cards. */
  private held: Speed | null = null;
  private readonly listeners = new Set<(e: GameEvent) => void>();

  constructor() {
    const saved = readSlot();
    const loaded = saved ? parseSave(saved) : null;
    this.restored = !!loaded && loaded.ok;
    this.begun = this.restored;
    if (loaded && loaded.ok) this.city = new City(heritageOf(loaded.state.heritage), loaded.state);
    else {
      // Nothing saved: a city stands ready behind the founding screen, and the clock waits for the choice.
      const heritage = heritageOf(undefined);
      this.city = new City(heritage, City.found(heritage, newSeed()));
      this.speedValue = 0;
    }
    ui.setState({ pauseAtDawn: readSettings().pauseAtDawn !== false, panel: this.restored ? 'none' : 'found', speed: this.speedValue });
  }

  /** Whose city this is. */
  get heritage(): Heritage {
    return this.city.heritage;
  }

  get map(): MapDef {
    return this.city.map;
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
    // Once the player sets the clock going themselves, it is theirs to run.
    if (speed !== 0) this.held = null;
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

  research(tech: TechId): Result {
    return this.act(() => this.city.research(tech));
  }

  cancelResearch(tech: TechId): Result {
    return this.act(() => this.city.cancelResearch(tech));
  }

  chooseMastery(tree: TreeId, tier: number, pick: 0 | 1): Result {
    return this.act(() => this.city.chooseMastery(tree, tier, pick));
  }

  /** Answer the hand with one card, one way. What comes of it is shown before the game moves on. */
  playCard(index: number, option: number): Result {
    return this.act(() => this.city.playCard(index, option));
  }

  /** Answer the hand by playing nothing. */
  passHand(): Result {
    const result = this.act(() => this.city.passHand());
    this.settle();
    return result;
  }

  /** Lay the hand out (or whatever the cards have done that is still unread). */
  openHand(): void {
    ui.setState({ panel: 'hand', selected: null });
  }

  /** The report on screen has been read. */
  dismissReport(): void {
    ui.setState((s) => ({ reports: s.reports.slice(1) }));
    this.settle();
  }

  setPauseAtDawn(on: boolean): void {
    ui.setState({ pauseAtDawn: on });
    try {
      window.localStorage.setItem(SETTINGS_KEY, JSON.stringify({ pauseAtDawn: on }));
    } catch {
      // A browser that will not store it just forgets it.
    }
  }

  select(plot: string | null): void {
    ui.setState({ selected: plot, panel: 'none' });
  }

  /** Open the discoveries, at one of them if given. */
  openTech(tech: TechId | null = null): void {
    ui.setState((s) => ({ panel: 'tech', selected: null, tech: tech ?? s.tech }));
  }

  // -------------------------------------------------------------------- war

  /** Open the war council. */
  openWar(): void {
    ui.setState({ panel: 'war', selected: null });
  }

  muster(unit: UnitId): Result {
    return this.act(() => this.city.muster(unit));
  }

  reinforce(company: number): Result {
    return this.act(() => this.city.reinforce(company));
  }

  disband(company: number): Result {
    return this.act(() => this.city.disband(company));
  }

  post(company: number, sector: Sector): Result {
    return this.act(() => this.city.post(company, sector));
  }

  setStance(wing: Wing, stance: Stance): Result {
    return this.act(() => this.city.setStance(wing, stance));
  }

  /**
   * March on an enemy. The battle is fought, and paid for, here and now; what
   * the player then watches is how it went.
   */
  march(foe: string): Result {
    const out = this.city.fight(foe);
    if (!out.ok) {
      this.toast(out.reason, 'bad');
      return out;
    }
    this.dispatch();
    this.publish();
    this.save();
    this.hold();
    ui.setState({ panel: 'none', selected: null, hover: null, battle: { id: ++this.battleId, log: out.log, record: out.record, again: false } });
    return { ok: true };
  }

  /** Watch the last battle again. Nothing comes of it a second time. */
  watchAgain(): void {
    const last = this.city.state.army.last;
    if (!last) return;
    this.hold();
    ui.setState({ panel: 'none', selected: null, hover: null, battle: { id: ++this.battleId, log: simulate(last.setup), record: last, again: true } });
  }

  /** Leave the battlefield for the city. */
  leaveBattle(): void {
    if (!ui.getState().battle) return;
    ui.setState({ battle: null, panel: 'war' });
    this.settle();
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

  /** Abandon this city and found a new one, of this heritage or another. */
  newCity(heritage: HeritageId = this.city.heritage.id): void {
    const h = HERITAGES[heritage];
    this.begun = true;
    this.replace(new City(h, City.found(h, newSeed())));
    if (this.speedValue === 0) this.setSpeed(1);
    this.toast('A new settlement is founded.', 'good');
  }

  /** Open the founding screen over a city in play. The clock waits while the choice is made. */
  openFounding(): void {
    this.hold();
    ui.setState({ panel: 'found', selected: null, hover: null });
  }

  /** Leave the founding screen without founding anything. There is no leaving it before the first choice. */
  closeFounding(): void {
    if (!this.begun || ui.getState().panel !== 'found') return;
    ui.setState({ panel: 'none' });
    this.settle();
  }

  /** Put another city in this one's place and tell everyone to look again. */
  private replace(city: City): void {
    this.city = city;
    this.pending = 0;
    this.save();
    this.held = null;
    ui.setState({ selected: null, hover: null, panel: 'none', banner: null, reports: [], tech: null, battle: null });
    this.emit({ type: 'reset' });
    this.publish();
  }

  /** The whole city as one line of text. */
  exportCode(): string {
    return encodeShare(serialize(this.city.state, new Date().toISOString()));
  }

  importCode(text: string): Result {
    const json = decodeShare(text);
    if (!json) return { ok: false, reason: 'That is not an Epoch save.' };
    const loaded = parseSave(json);
    if (!loaded.ok) return loaded;
    this.replace(new City(heritageOf(loaded.state.heritage), loaded.state));
    this.toast('City loaded.', 'good');
    return { ok: true };
  }

  // --------------------------------------------------------------- internal

  /** Stop the clock for the cards, remembering how fast it was running. */
  private hold(): void {
    if (this.held !== null || this.speedValue === 0) return;
    this.held = this.speedValue;
    this.speedValue = 0;
    ui.setState({ speed: 0 });
  }

  /** With nothing left to read or answer, put the cards away and let the clock run again. */
  private settle(): void {
    const s = ui.getState();
    if (s.battle || s.reports.length > 0 || this.city.state.fortune.hand) return;
    if (s.panel === 'hand') ui.setState({ panel: 'none' });
    if (this.held !== null) {
      const speed = this.held;
      this.held = null;
      if (this.speedValue === 0) this.setSpeed(speed);
    }
  }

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
    const h = this.city.heritage;
    switch (e.type) {
      case 'built': {
        const name = h.level(e.building, e.level)?.name ?? h.buildings[e.building]?.name ?? 'It';
        this.toast(e.level === 1 ? `${name} built.` : `${name} finished.`, 'good');
        break;
      }
      case 'starving':
        this.toast('The stores are empty. People are leaving the city.', 'bad');
        break;
      case 'fed':
        this.toast('There is food in the stores again.', 'good');
        break;
      case 'researched': {
        const def = h.techs[e.tech];
        if (!def) break;
        const name = def.ranks > 1 ? `${def.name} ${'I'.repeat(e.rank)}` : def.name;
        const seen = def.work ? h.works[def.work]?.seen : undefined;
        this.toast(seen ? `${name} discovered. In the city: ${seen}.` : `${name} discovered.`, 'good');
        break;
      }
      case 'mastery': {
        const perk = h.mastery[masteryKey(e.tree, e.tier)]?.[e.pick];
        if (perk) this.toast(`${TREE_INFO[e.tree].name} mastered: ${perk.name}.`, 'good');
        break;
      }
      case 'epoch': {
        const epoch = epochDef(e.epoch);
        ui.setState({ banner: { title: `${epoch.numeral} · ${epoch.name}`, text: h.look(e.epoch) }, panel: 'none' });
        window.setTimeout(() => ui.setState({ banner: null }), 6500);
        break;
      }
      case 'hand': {
        const s = ui.getState();
        if (e.extra && s.panel !== 'hand') {
          this.toast('A great work is finished: fortune deals the city another hand.', 'good');
        } else if (s.pauseAtDawn || s.panel === 'hand') {
          if (!e.extra) this.hold();
          ui.setState({ panel: 'hand', selected: null });
        } else {
          this.toast('Dawn. A new hand of cards is waiting.');
        }
        break;
      }
      case 'card': {
        const card = h.cards[e.card], option = card?.options[e.option];
        if (!card || !option) break;
        const s = ui.getState();
        if (e.how === 'struck' && !s.pauseAtDawn) {
          this.toast(`${card.name}. ${outcomeAt(option, e.grade).text}`, e.grade === 2 ? 'good' : 'bad');
          break;
        }
        const report = { id: ++this.reportId, day: this.city.state.fortune.day, card: e.card, option: e.option, grade: e.grade, how: e.how, result: e.result };
        if (e.how === 'struck') this.hold();
        ui.setState({ reports: [...s.reports, report], panel: 'hand', selected: null });
        break;
      }
      case 'looms': {
        const card = h.cards[e.card];
        if (card) this.toast(`${card.name} is on its way. It comes at dawn on day ${e.due}.`, 'bad');
        break;
      }
      case 'ended': {
        const card = h.cards[e.card];
        if (card) this.toast(`${card.name}: it has run its course.`);
        break;
      }
      case 'legend':
        this.toast(`The city may now raise ${h.buildings[e.building]?.name ?? 'a wonder'}.`, 'good');
        break;
      case 'drilled': {
        const c = this.city.company(e.company);
        if (c) this.toast(`The ${companyName(h, c)} are drilled and ready to march.`, 'good');
        break;
      }
      case 'deserted':
        this.toast(`${e.men} ${e.men === 1 ? 'soldier has' : 'soldiers have'} gone home: the city has not the people to keep them under arms.`, 'bad');
        break;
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

function readSettings(): { pauseAtDawn?: boolean } {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(SETTINGS_KEY) ?? '{}');
    return typeof parsed === 'object' && parsed !== null ? (parsed as { pauseAtDawn?: boolean }) : {};
  } catch {
    return {};
  }
}

function newSeed(): number {
  return (Date.now() % 2147483000) + 1;
}
