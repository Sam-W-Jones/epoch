import { simulate } from '../core/battle/sim';
import type { BattleLog } from '../core/battle/types';
import { City, type CityEvent, type Result } from '../core/city';
import { tell } from '../core/contest';
import type { Choice } from '../core/round';
import { decodeShare, encodeShare, parseSave, serialize } from '../core/save';
import type { BuildingId } from '../data/buildings';
import { epochDef } from '../data/epochs';
import { HERITAGES, heritageOf, type Heritage, type HeritageId } from '../data/heritages';
import type { MapDef } from '../data/map';
import { QUARTERS } from '../data/quarters';
import type { ResourceId } from '../data/resources';
import { HOLD_NAME } from '../data/rivals';
import { TREE_INFO, masteryKey, type TechId, type TreeId } from '../data/techs';
import type { Sector, Stance, UnitId, Wing } from '../data/units';
import { modLines } from './describe';
import { MARCH_MS, ui, type Before, type ContestShow, type Toast, type UiState } from './store';

export type GameEvent =
  | CityEvent
  /** Another city has taken this one's place: look again at everything. */
  | { type: 'reset' };

const SAVE_KEY = 'epoch.save.1';
/** Seconds of real time between saves made by themselves. */
const AUTOSAVE_SECONDS = 20;
/** How long a banner stays across the screen. */
const BANNER_MS = 6500;
/**
 * A click on the city this soon after a sheet opens is the stray half of a
 * double-click: it may choose a plot, but it does not close the sheet.
 */
const STRAY_CLICK_MS = 400;

/**
 * The game: one city, played round by round, and the save slot. The scene and
 * the interface both talk to this; neither touches the rules directly.
 *
 * Nothing moves on by itself. The city changes only when the player acts, and
 * the round ends only when the city has met its neighbour and the player asks
 * for the next dawn.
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
  private saveClock = 0;
  private toastId = 0;
  private reportId = 0;
  private battleId = 0;
  private contestId = 0;
  /**
   * What today's contest set going (a building damaged, a city won or lost),
   * held back while the party sets out, so that nothing on screen gives the
   * result away before the outcome shows.
   */
  private later: CityEvent[] = [];
  /** Ends the setting-out by the wall clock, whatever the frames are doing. */
  private marchTimer: number | undefined;
  /** When a sheet last opened, or the outcome came on screen, by `performance.now()`. */
  private openedAt = -Infinity;
  private readonly listeners = new Set<(e: GameEvent) => void>();

  constructor() {
    const saved = readSlot();
    const loaded = saved ? parseSave(saved) : null;
    this.restored = !!loaded && loaded.ok;
    this.begun = this.restored;
    if (loaded && loaded.ok) {
      this.city = new City(heritageOf(loaded.state.heritage), loaded.state);
      this.open();
    } else {
      // Nothing saved: a city stands ready behind the founding screen, waiting for the choice.
      const heritage = heritageOf(undefined);
      this.city = new City(heritage, City.found(heritage, newSeed()));
      ui.setState({ panel: 'found' });
    }
    // However a sheet is opened (here, by a key or by a screen), note when.
    ui.subscribe((s, before) => {
      if (s.panel !== before.panel && s.panel !== 'none') this.openedAt = performance.now();
    });
  }

  /** Whose city this is. */
  get heritage(): Heritage {
    return this.city.heritage;
  }

  get map(): MapDef {
    return this.city.map;
  }

  /**
   * The party the city sent is still setting out: the contest has been fought,
   * but its outcome is not yet on screen. Nothing that shows the city as the
   * contest left it opens until it is.
   */
  get marching(): boolean {
    return ui.getState().contest?.march === true;
  }

  /** Hear about everything that happens in the city. Returns a function that stops listening. */
  on(fn: (e: GameEvent) => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  /** Once a frame, from the scene, with the real seconds since the last. It keeps the save current and does nothing else. */
  frame(dt: number): void {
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

  /** Make a discovery now, paying for it in knowledge and goods. */
  research(tech: TechId): Result {
    return this.act(() => this.city.research(tech));
  }

  /** Put a discovery on the wanted list, to be bought at the first dawn that can pay for it. */
  want(tech: TechId): Result {
    return this.act(() => this.city.want(tech));
  }

  /** Take a discovery off the wanted list, with everything on it that needed it. */
  unwant(tech: TechId): Result {
    return this.act(() => this.city.unwant(tech));
  }

  chooseMastery(tree: TreeId, tier: number, pick: 0 | 1): Result {
    return this.act(() => this.city.chooseMastery(tree, tier, pick));
  }

  /** Answer the hand with one card, one way. What comes of it is shown as a report to read. */
  playCard(index: number, option: number): Result {
    return this.act(() => this.city.playCard(index, option));
  }

  /** Answer the hand by playing nothing. */
  passHand(): Result {
    const result = this.act(() => this.city.passHand());
    this.clearTable();
    return result;
  }

  /** Lay the hand out (or whatever the cards have done that is still unread). */
  openHand(): void {
    this.endMarch();
    ui.setState({ panel: 'hand', selected: null });
  }

  /** The report on screen has been read. */
  dismissReport(): void {
    ui.setState((s) => ({ reports: s.reports.slice(1) }));
    this.clearTable();
  }

  /**
   * Choose a plot, or none, and close any sheet; just after a sheet has
   * opened, the plot is chosen and the sheet stays. While the party sets out
   * a click on the city chooses nothing: it passes the setting-out, and the
   * contest's sheet stays to show the outcome. A click just after sending is
   * the stray half of a double-click, and passes nothing.
   */
  select(plot: string | null): void {
    if (this.marching) {
      if (performance.now() - this.openedAt >= STRAY_CLICK_MS) this.endMarch();
      ui.setState({ selected: null, panel: 'contest' });
      return;
    }
    if (performance.now() - this.openedAt < STRAY_CLICK_MS) ui.setState({ selected: plot });
    else ui.setState({ selected: plot, panel: 'none' });
  }

  /** Open the discoveries, at one of them if given. Not while the party sets out: the stores already hold the contest's spoils. */
  openTech(tech: TechId | null = null): void {
    if (this.marching) return;
    ui.setState((s) => ({ panel: 'tech', selected: null, tech: tech ?? s.tech }));
  }

  // -------------------------------------------------------------------- war

  /** Open the host and the neighbours. Not while the party sets out: the host and the standings already show how it went. */
  openWar(): void {
    if (this.marching) return;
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

  // ------------------------------------------------------------------ round

  /** Open the sheet where today's neighbour is met. In the reckoning, the contest already fought. */
  openTidings(): void {
    this.openedAt = performance.now();
    if (this.city.state.round.phase === 'reckoning') {
      if (ui.getState().contest) ui.setState({ panel: 'contest', selected: null });
      return;
    }
    ui.setState({ panel: 'tidings', selected: null });
  }

  /**
   * Meet today's neighbour this way. The contest is fought, and paid for,
   * here and now. If anybody goes, they are seen setting out for `MARCH_MS`
   * of real time before the outcome shows; a giving-way shows it at once.
   */
  contend(choice: Choice): Result {
    const s = this.city.state;
    const before: Before = {
      resources: { ...s.resources }, population: s.population, soldiers: this.city.soldiers, renown: s.army.renown, insight: s.insight, economy: this.city.economy,
    };
    const out = this.city.contend(choice);
    if (!out.ok) {
      this.toast(out.reason, 'bad');
      return out;
    }
    const march = out.record.sent.bands.length > 0;
    ui.setState({
      contest: { id: ++this.contestId, record: out.record, telling: tell(this.heritage, out.record), log: out.log, march, before: march ? before : null },
      panel: 'contest',
      selected: null,
    });
    // That the city has met its neighbour is said at once; what came of it waits for the outcome.
    for (const e of this.city.drain()) {
      if (e.type === 'contest') this.emit(e);
      else this.later.push(e);
    }
    this.publish();
    this.save();
    window.clearTimeout(this.marchTimer);
    this.marchTimer = undefined;
    // The hold ends by the wall clock: frames are capped and slowed in a hidden page, so they never end it.
    if (!march) this.told();
    else this.marchTimer = window.setTimeout(() => this.endMarch(), MARCH_MS);
    return { ok: true };
  }

  /**
   * The setting-out is over, by its own time or passed by the player: the
   * outcome shows, and whatever the contest set going is said. Nothing
   * happens if no party is setting out, so it is safe to call at any time.
   */
  endMarch(): void {
    window.clearTimeout(this.marchTimer);
    this.marchTimer = undefined;
    const c = ui.getState().contest;
    if (!c?.march) return;
    // The outcome coming on screen counts as a sheet opening: the second half of a double-click that passed the march does not close it.
    this.openedAt = performance.now();
    ui.setState({ contest: { ...c, march: false, before: null } });
    this.told();
    this.publish();
  }

  /** The next dawn. The contest is put away, and the hand the dawn dealt is laid out. */
  nextRound(): Result {
    this.endMarch();
    return this.act(
      () => this.city.nextRound(),
      () => {
        const s = ui.getState();
        const panel = s.panel === 'contest' || s.panel === 'tidings' ? 'none' : s.panel;
        ui.setState({ contest: null, battle: null, panel, selected: null });
      },
    );
  }

  /** Watch the battle of today's contest. Nothing comes of it a second time. */
  watchBattle(): void {
    const c = ui.getState().contest;
    if (!c?.log || !c.record.battle) return;
    this.endMarch();
    ui.setState({ panel: 'none', selected: null, hover: null, battle: { id: ++this.battleId, log: c.log, record: c.record.battle } });
  }

  /** Leave the battlefield for the reckoning. */
  leaveBattle(): void {
    const s = ui.getState();
    if (!s.battle) return;
    ui.setState({ battle: null, panel: s.contest ? 'contest' : 'none' });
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
    this.toast('A new settlement is founded.', 'good');
  }

  /** Open the founding screen over a city in play. Nothing is lost until a people is chosen. */
  openFounding(): void {
    this.endMarch();
    ui.setState({ panel: 'found', selected: null, hover: null });
  }

  /** Leave the founding screen without founding anything. There is no leaving it before the first choice. */
  closeFounding(): void {
    this.endMarch();
    const s = ui.getState();
    if (!this.begun || s.panel !== 'found') return;
    ui.setState({ panel: this.home() });
    this.clearTable();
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

  /** Put another city in this one's place and tell everyone to look again. */
  private replace(city: City): void {
    // A party still setting out from the old city is called home; what its contest set going is not said over the new one.
    this.later = [];
    this.endMarch();
    this.city = city;
    this.save();
    ui.setState({ selected: null, hover: null, banner: null, reports: [], tech: null, battle: null });
    this.open();
    this.emit({ type: 'reset' });
    this.publish();
  }

  /**
   * Lay out a city as it has just been loaded or founded. One loaded in the
   * reckoning shows the outcome of the contest it fought, with no setting-out;
   * one with a hand on the table shows the hand.
   */
  private open(): void {
    const contest = this.restoreContest();
    const panel: UiState['panel'] = contest ? 'contest' : this.city.state.fortune.hand ? 'hand' : 'none';
    ui.setState({ contest, panel, selected: null });
  }

  /** Today's contest, as a city in the reckoning holds it: the outcome, with no setting-out. Its battle, if any, is fought again from the same setup to be watched. */
  private restoreContest(): ContestShow | null {
    const r = this.city.state.round;
    const record = r.contest;
    if (r.phase !== 'reckoning' || !record) return null;
    let log: BattleLog | null = null;
    if (record.battle) {
      try {
        log = simulate(record.battle.setup);
      } catch {
        // A battle that cannot be fought again cannot be watched; the contest still stands.
      }
    }
    return { id: ++this.contestId, record, telling: tell(this.heritage, record), log, march: false, before: null };
  }

  /** The outcome is on screen: say what the contest set going. */
  private told(): void {
    if (this.later.length === 0) return;
    const events = this.later;
    this.later = [];
    for (const e of events) {
      this.announce(e);
      this.emit(e);
    }
    this.publish();
  }

  /** The sheet a closing sheet goes back to: in the reckoning, the contest's, since the way on is the next dawn; otherwise none. */
  private home(): UiState['panel'] {
    return this.city.state.round.phase === 'reckoning' && ui.getState().contest ? 'contest' : 'none';
  }

  /** With nothing left to read or answer, put the cards away. */
  private clearTable(): void {
    const s = ui.getState();
    if (s.battle || s.reports.length > 0 || this.city.state.fortune.hand) return;
    if (s.panel === 'hand') ui.setState({ panel: this.home() });
  }

  /**
   * Run an action on the city: a refusal is toasted, whatever happened is
   * passed on, and a success is saved. `then` runs after a success and before
   * its events are passed on.
   */
  private act(fn: () => Result, then?: () => void): Result {
    const result = fn();
    if (!result.ok) this.toast(result.reason, 'bad');
    else then?.();
    this.dispatch();
    this.publish();
    if (result.ok) this.save();
    return result;
  }

  /** Pass on what has happened in the city. */
  private dispatch(): void {
    for (const e of this.city.drain()) {
      this.announce(e);
      this.emit(e);
    }
  }

  private emit(e: GameEvent): void {
    for (const fn of this.listeners) fn(e);
  }

  /** A line shown large across the screen under a small heading, until it times out or another takes its place. */
  private banner(kicker: string, title: string, text: string): void {
    const banner = { kicker, title, text };
    ui.setState({ banner });
    window.setTimeout(() => {
      if (ui.getState().banner === banner) ui.setState({ banner: null });
    }, BANNER_MS);
  }

  /** A building at a level, as it is named in a sentence: "Reed house", "The Hanging Garden". */
  private levelName(building: BuildingId, level: number): string {
    const h = this.heritage;
    // A level's name can carry a note after a comma ("Reed house, settled"): the house is what is named.
    return (h.level(building, level)?.name ?? h.buildings[building]?.name ?? 'Building').split(',')[0] as string;
  }

  /** A building as it stands on a plot, as it reads after "the" or at the head of a sentence: "the reed shrine", "The Hanging Garden". */
  private buildingName(plot: string, building: BuildingId): string {
    const name = this.levelName(building, this.city.plot(plot)?.level || 1);
    return name.startsWith('The ') ? name : `the ${name.charAt(0).toLowerCase()}${name.slice(1)}`;
  }

  /** What the player is told of an event, if anything. The dawn and the contest are told by their own screens. */
  private announce(e: CityEvent): void {
    const h = this.heritage;
    switch (e.type) {
      case 'built': {
        const name = this.levelName(e.building, e.level);
        this.toast(e.level === 1 ? `${name} built.` : `${name} improved.`, 'good');
        break;
      }
      case 'quarter': {
        // A rank gained is named with what it gives; a rank lost is named alone, as the rank it fell from.
        const names = h.quarters[e.quarter].ranks;
        if (e.rank > e.from) {
          const lines = modLines(h, QUARTERS[e.quarter][e.rank - 1]?.mods);
          this.toast(`${[names[e.rank - 1] ?? 'A quarter', ...lines].join('. ')}.`, 'good');
        } else if (e.rank < e.from) {
          this.toast(`Lost: ${names[e.from - 1] ?? 'a quarter'}.`, 'bad');
        }
        break;
      }
      case 'mended':
        this.toast(`${capital(this.buildingName(e.plot, e.building))} is mended.`, 'good');
        break;
      case 'damaged':
        this.toast(`${capital(this.buildingName(e.plot, e.building))} was damaged in the quarrel. A crew will mend it at dawn.`, 'bad');
        break;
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
        ui.setState({ panel: 'none' });
        this.banner('A new epoch', `${epoch.numeral} · ${epoch.name}`, h.look(e.epoch));
        break;
      }
      case 'hand': {
        // The hand a dawn deals is always laid out. One earned during the day waits, unless the cards are already on screen.
        if (e.extra && ui.getState().panel !== 'hand') this.toast('A great work is finished: fortune deals the city another hand.', 'good');
        else ui.setState({ panel: 'hand', selected: null });
        break;
      }
      case 'card': {
        const card = h.cards[e.card], option = card?.options[e.option];
        if (!card || !option) break;
        const report = { id: ++this.reportId, day: this.city.state.fortune.day, card: e.card, option: e.option, grade: e.grade, how: e.how, result: e.result };
        ui.setState((s) => ({ reports: [...s.reports, report], panel: 'hand', selected: null }));
        break;
      }
      case 'looms': {
        const card = h.cards[e.card];
        if (card) this.toast(`${card.name} is on its way. It comes at the dawn of round ${e.due}.`, 'bad');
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
      case 'deserted':
        this.toast(`${e.men} ${e.men === 1 ? 'soldier has' : 'soldiers have'} gone home: the city has not the people to keep them under arms.`, 'bad');
        break;
      case 'orbit': {
        const name = h.rivals[e.rival]?.city ?? 'A city';
        this.toast(`${name} has come into your orbit, ${HOLD_NAME[e.hold].toLowerCase()}.`, 'good');
        break;
      }
      case 'broke': {
        const name = h.rivals[e.rival]?.city ?? 'A city';
        this.toast(`${name} has broken away from your orbit.`, 'bad');
        break;
      }
      case 'grew': {
        const name = h.rivals[e.rival]?.city ?? 'A city';
        this.toast(`${name} has grown stronger.`, 'bad');
        break;
      }
      case 'hegemony':
        this.banner('The region', 'Hegemony', 'Every city of the region is in your orbit.');
        break;
      default:
        break;
    }
  }

  private publish(): void {
    ui.setState((s) => ({ tick: s.tick + 1 }));
  }
}

const capital = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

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
