import type { BattleLog } from '../src/core/battle/types';
import { City, type CityEvent, type CityState, type Result } from '../src/core/city';
import type { ContestRecord, Forecast } from '../src/core/contest';
import { judge, outcomeAt } from '../src/core/fortune';
import { kindOf } from '../src/core/region';
import { RECENT_MATTERS, fits, type Choice } from '../src/core/round';
import type { BuildingDef, BuildingId, LegendId, LevelDef, PlotKind } from '../src/data/buildings';
import type { CardDef, OptionDef, Outcome } from '../src/data/cards';
import type { Heritage } from '../src/data/heritage';
import { TWO_RIVERS } from '../src/data/heritages';
import type { PlotDef } from '../src/data/map';
import { RESOURCES, type Bundle, type ResourceId } from '../src/data/resources';
import { outlook } from '../src/game/odds';
import { techCost, type Mods, type TechDef, type TechId, type TreeId } from '../src/data/techs';
import type { WayId } from '../src/data/ways';

/**
 * The Land of Two Rivers, under the names its tables had before there were
 * heritages. Tests that are about the rules rather than about a heritage run
 * on this one.
 */
export const H = TWO_RIVERS;
export const MAP = H.map;
export const BUILDINGS = H.buildings as Readonly<Record<BuildingId, BuildingDef>>;
export const BUILDING_IDS = H.buildingIds;
export const LEGEND_IDS = H.legendIds;
export const TECHS = H.techs;
export const TECH_LIST = H.techList;
export const MASTERY = H.mastery;
export const CARDS = H.cards;
export const CARD_LIST = H.cardList;
export const WORK_IDS = H.workIds;
export const WORK_INFO = H.works;
export const GOALS = H.goals;
export const levelDef = (id: BuildingId, level: number): LevelDef | undefined => H.level(id, level);
export const maxLevel = (id: BuildingId): number => H.maxLevel(id);
export const isLegend = (id: string): id is LegendId => H.isLegend(id);
export const gateOf = (building: BuildingId, level: number): TechId | undefined => H.gateOf(building, level);
export const techsIn = (tree: TreeId, tier: number): TechDef[] => H.techsIn(tree, tier);

/**
 * Answer any hand on the table: play the first answer the city can pay for, in the order of the cards and of their
 * answers, or let the hand go when it can pay for none (the only time a hand may be let go).
 */
export function answerHand(city: City): void {
  while (city.state.fortune.hand) {
    const hand = city.hand;
    let played: Result | null = null;
    for (let i = 0; i < hand.length && !played; i++) {
      const options = (hand[i] as { card: CardDef }).card.options;
      for (let o = 0; o < options.length && !played; o++) if (city.canPlay(i, o).ok) played = city.playCard(i, o);
    }
    const done = played ?? city.passHand();
    if (!done.ok) throw new Error(`A hand that could be neither played nor let go: ${done.reason}`);
  }
}

/**
 * Play a city through some rounds, collecting what happens. Each round answers
 * any hand on the table (`answerHand`), meets the neighbour by `choice`
 * (giving way, unless it says otherwise) and moves on to the next dawn.
 */
export function rounds(city: City, n: number, choice: Choice = 'yield'): CityEvent[] {
  const events: CityEvent[] = [];
  for (let i = 0; i < n; i++) {
    answerHand(city);
    const met = city.contend(choice);
    if (!met.ok) throw new Error(`Round ${city.state.round.no}: ${met.reason}`);
    events.push(...city.drain());
    const next = city.nextRound();
    if (!next.ok) throw new Error(`Round ${city.state.round.no}: ${next.reason}`);
    events.push(...city.drain());
  }
  return events;
}

/** Hand a city some discoveries at full rank, with no research. */
export function know(city: City, ...ids: TechId[]): City {
  for (const id of ids) city.state.techs[id] = (city.heritage.techs[id] as TechDef).ranks;
  city.load(city.state);
  return city;
}

/**
 * Open a way to a city: every discovery that opens it is taught at full rank,
 * with what it needs, and every building that opens it is raised on the first
 * plot of its kind that is open to the city and free (or holds it already).
 * A city of an earlier epoch than the way's is brought into the way's epoch.
 * Nothing else is done: soldiers a way needs to be sent today are not raised.
 */
export function open(city: City, way: WayId): City {
  const def = city.heritage.ways[way];
  if (!def) throw new Error(`${city.heritage.id} has no way ${way}.`);
  const s = city.state;
  s.epoch = Math.max(s.epoch, def.epoch);
  const teach = (id: TechId): void => {
    if (s.techs[id]) return;
    for (const need of city.heritage.techs[id]!.needs) teach(need);
    s.techs[id] = city.heritage.techs[id]!.ranks;
  };
  for (const h of def.opens) {
    if ('tech' in h) teach(h.tech);
    else if ('building' in h) {
      if (city.highest(h.building) >= h.level) continue;
      const kind = city.heritage.buildings[h.building]!.kind;
      const fits = city.map.plots.filter((p) => p.kind === kind && p.epoch <= s.epoch && (!s.plots[p.id]?.building || s.plots[p.id]!.building === h.building));
      const plot = fits.find((p) => s.plots[p.id]?.building === h.building) ?? fits[0];
      if (!plot) throw new Error(`No plot for ${h.building} in ${city.heritage.id}.`);
      s.plots[plot.id] = { building: h.building, level: h.level };
    } else throw new Error(`open() raises no companies, and ${way} opens with one.`);
  }
  city.load(s);
  return city;
}

/** Discoveries that only unlock things and change no numbers. */
export const PURE_GATES: TechId[] = TECH_LIST.filter((t) => t.unlocks && !t.mods).map((t) => t.id);

/** Every discovery, for cities that should be held back by nothing. */
export const ALL_TECHS: TechId[] = TECH_LIST.map((t) => t.id);

/**
 * A city with deep pockets that can build every basic thing, for tests that
 * are about neither affording nor discovering. It knows only discoveries that
 * leave the numbers alone, so costs, rates and crews are the plain ones.
 */
export function rich(): City {
  const city = new City(H);
  city.state.resources = { food: 200, timber: 200, brick: 200, favour: 50 };
  return know(city, ...PURE_GATES);
}

export function refill(city: City): void {
  city.state.resources = { ...city.economy.caps };
}

// ------------------------------------------------------------- the round, by hand
//
// What follows was added for the older tests, once they were ported to rounds.

/**
 * Answer any hand on the table, as `answerHand` does. A hand can no longer be passed while the city can pay for one of
 * its answers, so this plays one; the name is kept for the tests that call it.
 */
export function pass(city: City): void {
  answerHand(city);
}

/** Change the state by hand, then let the city work everything out again. */
export function edit(city: City, change: (s: CityState) => void): City {
  change(city.state);
  city.load(city.state);
  return city;
}

/** Nothing that fortune does gets in the way of a test about something else. */
export function calm(s: CityState): void {
  s.fortune.hand = null;
  s.fortune.effects = [];
  s.fortune.looming = [];
}

/**
 * Make today's neighbour a given foe (over a matter that fits it, the first
 * unless one is named): the contest by arms is fought against whoever the day
 * brings, so a test that wants a particular host says so here.
 */
export function meet(city: City, foe: string, matter?: string): City {
  const kind = kindOf(city.heritage, foe);
  const fitting = city.heritage.matterList.find((m) => fits(m, kind, city.state.epoch));
  const id = matter ?? fitting?.id ?? city.state.round.meets.matter;
  return edit(city, (s) => {
    s.round.meets = { foe, matter: id };
    s.round.recent = [...s.round.recent.filter((m) => m !== id), id].slice(-RECENT_MATTERS);
  });
}

/** Meet today's neighbour by a way, which must not be refused. The hand is answered first (`answerHand`). */
export function contendBy(city: City, choice: Choice): { record: ContestRecord; log: BattleLog | null } {
  pass(city);
  const met = city.contend(choice);
  if (!met.ok) throw new Error(`Round ${city.state.round.no}: ${met.reason}`);
  return { record: met.record, log: met.log };
}

/** What a set of modifiers is roughly worth, above nought or below it (the same sum the game's screens make). */
function modsWeight(m: Mods | undefined): number {
  if (!m) return 0;
  const sum = (o: Partial<Record<string, number>> | undefined): number => Object.values(o ?? {}).reduce((a: number, b) => a + (b ?? 0), 0);
  let w = sum(m.output) + sum(m.forage) / 40 + (m.growth ?? 0) * 0.5 + (m.buildSpeed ?? 0) * 0.7 + (m.knowledgePct ?? 0) * 0.6 + (m.barter ?? 0) + (m.crews ?? 0) * 0.3;
  w -= (m.cost ?? 0) + sum(m.costOf) * 0.5 + (m.eat ?? 0);
  for (const g of Object.values(m.yields ?? {})) w += sum(g) / 20;
  return w;
}

// ----------------------------------------------------------- the scripted player

/** The second epoch's gate, as buildings to raise: each asks a discovery, and together they make eight in four fields. */
const GATE: [BuildingId, number][] = [['shrine', 1], ['brickyard', 1], ['house', 2], ['farm', 2], ['ziggurat', 1], ['storehouse', 1], ['woodcutter', 2]];
const HOUSING = 44;
const FOOD = 6;

/**
 * What a player of `lots: 'shrines'` raises in place of what it was going to raise, while it plays; null
 * for every other player (and between runs), when `raise` does as it is asked.
 */
let lotRule: ((building: BuildingId, top: number) => [BuildingId, number]) | null = null;

/** Upgrade the lowest of a building below `top`, else put up a new one on open ground of its kind. */
function raise(city: City, building: BuildingId, top: number): boolean {
  if (lotRule) [building, top] = lotRule(building, top);
  const kind = city.heritage.buildings[building].kind;
  const plots = city.map.plots.filter((p) => p.kind === kind && city.unlocked(p.id));
  const mine = plots.filter((p) => city.state.plots[p.id]!.building === building && city.state.plots[p.id]!.level < top);
  mine.sort((a, b) => city.state.plots[a.id]!.level - city.state.plots[b.id]!.level);
  for (const p of mine) if (city.upgrade(p.id).ok) return true;
  for (const p of plots) if (!city.state.plots[p.id]!.building && city.build(p.id, building).ok) return true;
  return false;
}

export interface PaceOptions {
  /**
   * How it meets its neighbour, every round. By arms it musters spearmen as soon as it can; until then it meets by terms.
   * 'best' (ruling 18 of the open-city brief): every day it sends the open way the forecast likes best, as the screen
   * would tell it: the way whose outlook in words is the best (`outlook` of `src/game/odds.ts`), and of those with the
   * same words the one with the higher win share (then the first in the registry's order). It builds nothing for it:
   * it is the balanced player, and it has no soldiers, so arms is not among the ways open to it.
   */
  way: Choice | 'best';
  /** The last round it plays. */
  most?: number;
  /**
   * How it answers the hand: it plays the best answer on the table that it can pay for, even one worth nothing to it,
   * and lets the hand go only when it can pay for none. A hand can no longer be passed, so 'play' is the only answer.
   */
  hands?: 'play';
  /** Stop at the moment it enters the second epoch, as the pace test does; otherwise play on, building and learning whatever there is. */
  stopAtEpoch?: boolean;
  /**
   * Spread its discoveries across the trees (R1b measurements): what it learns beyond the gate's is the cheapest
   * of the tree it knows least in, and it wants what opens each way (the discovery, and the one its door
   * building asks) and raises each door: a storehouse, a market, the ziggurat's second terrace.
   */
  spread?: boolean;
  /** From this round on it sends the way with the highest `forecast(way).win` among those `city.ways()` can send today (ties: the first in the registry's order); before it, `way`. */
  best?: number;
  /**
   * What its town lots take. 'shrines': once it has the roofs the gate asks for (44), every lot it builds on takes a
   * shrine, raised as far as the balanced player raises what it would have built there, and no lot is given to a door.
   */
  lots?: 'balanced' | 'shrines';
  /** Companies of spearmen kept at strength from the second epoch on, whatever way it sends. */
  host?: number;
  /** Called every round, once the day's building is done and just before it meets its neighbour. For measurements, which only look. */
  watch?: (city: City, round: number) => void;
}

/** A day on which it chose among the open ways. */
export interface PaceSend {
  round: number;
  /** The ways it could send that day, in the registry's order. */
  open: string[];
  sent: string;
  /** The forecast win of the way sent. */
  win: number;
}

export interface PaceRun {
  city: City;
  /** The round in which it entered the second epoch, if it did. */
  entered: number | null;
  /** The city starved at some dawn (before entering, when it stops there). */
  starved: boolean;
  /** Contests won in rounds 1 to 10. */
  won: number;
  /** Rounds in which it met its neighbour by arms, and rounds in which it wanted to but had no soldiers and met by terms instead. */
  fought: number;
  fellBack: number;
  /** Refusals of anything it had been told it could do. */
  refusals: string[];
  /** How often a judged card it chose came out at each grade. */
  grades: number[];
  /** The grades of every judged option it was shown, in each ten rounds. */
  seen: number[][];
  /** What struck the city unanswered, as `card:grade`. */
  struck: string[];
  records: ContestRecord[];
  events: CityEvent[];
  /** Its people at the start of each round, indexed by the round (index 0 is unused). */
  people: number[];
  /** The days on which `best` chose a way. */
  sends: PaceSend[];
}

/** What the player gains by playing this option today, over leaving the card alone. */
function value(city: City, card: CardDef, o: number): number {
  const worth = (option: OptionDef, out: Outcome): number => {
    let w = 0;
    for (const r of RESOURCES) w += (out.gain?.[r] ?? 0) - (out.lose?.[r] ?? 0) - (option.price?.[r] ?? 0) * 0.8;
    w += (out.people ?? 0) * 1.5 + (out.knowledge ?? 0) * 0.08 + (out.legend ? 3 : 0);
    return w + modsWeight(out.mods) * (out.days ?? 1) * 0.6;
  };
  const option = card.options[o] as OptionDef;
  const now = worth(option, outcomeAt(option, judge(city, card, option)?.grade ?? 0));
  if (!card.looms) return now;
  // Passed over, a looming card does its first option to the city anyway.
  const first = card.options[0] as OptionDef;
  const later = worth(first, outcomeAt(first, judge(city, card, first)?.grade ?? 0));
  const braved = Object.values(card.braved ?? {}).reduce((a: number, n) => a + (n ?? 0), 0);
  return o === 0 ? braved + 0.01 : now - later;
}

/** Whether the forecast `a` looks better than `b` on the screen: better words, or the same words and a higher win share. */
function likedBetter(a: Forecast, b: Forecast): boolean {
  if (outlook(a).text !== outlook(b).text) return a.win + a.even / 2 > b.win + b.even / 2;
  return a.win > b.win;
}

/** The best answer in the hand on the table that the city can pay for, by `value`, even when it is worth nothing or less; null when it can pay for none. */
function bestAnswer(city: City): [number, number] | null {
  let best = -Infinity, pick: [number, number] | null = null;
  city.hand.forEach((held, i) => held.card.options.forEach((_, o) => {
    if (!city.canPlay(i, o).ok) return;
    const v = value(city, held.card, o);
    if (v > best) [best, pick] = [v, [i, o]];
  }));
  return pick;
}

/** Answer any hand on the table as the scripted player does: the best answer it can pay for (`bestAnswer`), or let the hand go when it can pay for none. */
export function playBest(city: City): void {
  while (city.state.fortune.hand) {
    const pick = bestAnswer(city);
    const done = pick ? city.playCard(pick[0], pick[1]) : city.passHand();
    if (!done.ok) throw new Error(`A hand that could be neither played nor let go: ${done.reason}`);
  }
}

/**
 * A scripted player. It wants things in a fixed order, the way a focused
 * person plays: the gate's discoveries first, then food, timber, roofs for 44,
 * the shrine, the brickyard and the ziggurat, and it enters the second epoch
 * the moment it can. Every dawn it buys the discoveries it wants, and every
 * day it meets its neighbour the same way. (This is the player the pace test
 * of `round.test.ts` is.) With `stopAtEpoch` off it plays on, putting what it
 * can into more buildings and into whatever discovery is cheapest.
 */
export function scriptedPlayer(h: Heritage, seed: number, options: PaceOptions): PaceRun {
  const { way, most = 30, stopAtEpoch = true, spread = false, best, lots = 'balanced', host = 0, watch } = options;
  const city = new City(h, City.found(h, seed));
  const s = city.state;
  const run: PaceRun = { city, entered: null, starved: false, won: 0, fought: 0, fellBack: 0, refusals: [], grades: [0, 0, 0], seen: [[0, 0, 0], [0, 0, 0], [0, 0, 0]], struck: [], records: [], events: [], people: [], sends: [] };
  const refused = (what: string, r: Result): void => {
    if (!r.ok) run.refusals.push(`round ${s.round.no}: ${what}: ${r.reason}`);
  };
  const want = (id: TechId | undefined): void => {
    if (!id || city.knows(id) || city.planned(id)) return;
    for (const need of h.techs[id].needs) want(need);
    city.want(id);
  };
  const food = (): boolean => raise(city, 'farm', 2) || raise(city, 'fishery', 2);

  // The extras of the R1b measurements; none of them does anything unless it is asked for.
  /** Wants what opens each way, and what its door building asks. */
  const wantDoors = (): void => {
    for (const def of h.wayList) {
      for (const o of def.opens) {
        if ('tech' in o) want(o.tech);
        else if ('building' in o) want(h.gateOf(o.building, o.level));
      }
    }
  };
  /** Raises the first door of an open-able way that the city does not have. A town lot is never given to a door by a city of shrines. */
  const doors = (): boolean => {
    for (const def of h.wayList) {
      if (def.epoch > s.epoch) continue;
      for (const o of def.opens) {
        if (!('building' in o) || city.highest(o.building) >= o.level) continue;
        if (lots === 'shrines' && h.buildings[o.building].kind === 'lot') continue;
        if (raise(city, o.building, o.level)) return true;
      }
    }
    return false;
  };
  const known = (t: TechDef): number => h.techList.filter((u) => u.tree === t.tree && city.knows(u.id)).length;
  const cost = (t: TechDef): number => techCost(t, city.techRank(t.id) + 1).knowledge;
  if (lots === 'shrines') {
    lotRule = (building, top) => {
      if (building === 'shrine' || h.buildings[building].kind !== 'lot') return [building, top];
      if (building === 'house' && city.economy.housing < HOUSING) return [building, top];
      return ['shrine', Math.min(top, h.maxLevel('shrine'))];
    };
  }
  const drain = (): void => {
    for (const e of city.drain()) {
      run.events.push(e);
      if (e.type === 'starving') run.starved = true;
      if (e.type === 'card' && e.how === 'struck') run.struck.push(`${e.card}:${e.grade}`);
    }
  };

  /** Answer the hand, if one is waiting: the best answer it can pay for, or nothing when it can pay for none. */
  const answer = (): void => {
    while (s.fortune.hand) {
      const hand = city.hand;
      // Everything on the table is counted, chosen or not: this is what the player is shown.
      const ten = Math.min(2, Math.floor((s.round.no - 1) / 10));
      for (const held of hand) for (const o of held.card.options) {
        const v = judge(city, held.card, o);
        if (v) (run.seen[ten] as number[])[v.grade]++;
      }
      const pick = bestAnswer(city);
      if (!pick) {
        const letGo = city.passHand();
        refused('let the hand go', letGo);
        if (!letGo.ok) break;
        continue;
      }
      const [i, o] = pick;
      const card = (hand[i] as { card: CardDef }).card, verdict = judge(city, card, card.options[o] as OptionDef);
      if (verdict) run.grades[verdict.grade] = (run.grades[verdict.grade] ?? 0) + 1;
      const played = city.playCard(i, o);
      refused(`play ${card.id}`, played);
      if (!played.ok) break;
    }
  };

  try {
  while (s.round.no <= most) {
    run.people[s.round.no] = Math.floor(s.population);
    answer();
    drain();
    if (way === 'arms') want('levy' as TechId);
    if (host > 0 && s.epoch >= 2) want('levy' as TechId);
    for (const [b, level] of GATE) want(h.gateOf(b, level));
    if (spread) wantDoors();
    for (const id of [...s.queue]) if (city.canResearch(id).ok) refused(`research ${id}`, city.research(id));

    // Soldiers, for a player who contends by arms: a few companies of spearmen, kept at strength.
    if ((way === 'arms' || (host > 0 && s.epoch >= 2)) && city.unitKnown('spear')) {
      for (const c of s.army.companies) if (city.missing(c) > 0 && city.canReinforce(c.id).ok) refused('reinforce', city.reinforce(c.id));
      if (s.army.companies.length < (way === 'arms' ? 3 : host) && city.canMuster('spear').ok) refused('muster', city.muster('spear'));
    }

    // Build what the gate asks, in the order that keeps the city fed and housed.
    for (let tries = 0; tries < 12 && city.economy.crewsLeft > 0; tries++) {
      const eco = city.economy;
      const raised =
        (eco.net.food < FOOD && food()) ||
        (city.count('woodcutter') === 0 && raise(city, 'woodcutter', 1)) ||
        (eco.housing < HOUSING && s.population > eco.housing - 4 && raise(city, 'house', 2)) ||
        (city.count('shrine') === 0 && raise(city, 'shrine', 1)) ||
        (city.count('brickyard') === 0 && raise(city, 'brickyard', 1)) ||
        (city.highest('ziggurat') === 0 && raise(city, 'ziggurat', 1)) ||
        (eco.housing < HOUSING && raise(city, 'house', 2)) ||
        (eco.net.food < FOOD * 3 && food()) ||
        (city.highest('ziggurat') === 0 && raise(city, 'brickyard', 2)) ||
        (spread && doors()) ||
        raise(city, 'woodcutter', 2);
      if (!raised) break;
    }

    if (city.canAdvance().ok) {
      refused('advance the epoch', city.advanceEpoch());
      run.entered ??= s.round.no;
      if (stopAtEpoch) break;
    }

    // Once the gate is behind it, it spends what it has on more of everything.
    if (!stopAtEpoch && s.epoch >= 2) {
      for (const open of city.masteryOpen()) refused('choose mastery', city.chooseMastery(open.tree, open.tier, 0));
      const cheapest = h.techList.filter((t) => city.canResearch(t.id).ok).sort((x, y) => (spread ? known(x) - known(y) : 0) || cost(x) - cost(y));
      if (cheapest[0]) refused(`research ${cheapest[0].id}`, city.research(cheapest[0].id));
      for (let tries = 0; tries < 12 && city.economy.crewsLeft > 0; tries++) {
        const eco = city.economy;
        const raised =
          (eco.net.food < FOOD * 2 && food()) ||
          (eco.housing < s.population + 6 && raise(city, 'house', city.heritage.maxLevel('house'))) ||
          (spread && doors()) ||
          raise(city, 'woodcutter', city.heritage.maxLevel('woodcutter')) ||
          raise(city, 'brickyard', city.heritage.maxLevel('brickyard')) ||
          raise(city, 'storehouse', city.heritage.maxLevel('storehouse')) ||
          raise(city, 'shrine', city.heritage.maxLevel('shrine')) ||
          raise(city, 'market', city.heritage.maxLevel('market')) ||
          raise(city, 'house', city.heritage.maxLevel('house')) ||
          food();
        if (!raised) break;
      }
    }
    answer();
    drain();

    // Meet the neighbour.
    let choice: Choice = way === 'best' ? 'terms' : way;
    if (way === 'best') {
      const open = city.ways().filter((w) => w.can.ok);
      let top = '', seen: Forecast | null = null;
      for (const w of open) {
        const f = city.forecast(w.def.id);
        if (!seen || likedBetter(f, seen)) [top, seen] = [w.def.id, f];
      }
      run.sends.push({ round: s.round.no, open: open.map((w) => w.def.id), sent: top || 'terms', win: seen?.win ?? -1 });
      if (top) choice = top;
    } else if (best !== undefined && s.round.no >= best) {
      const open = city.ways().filter((w) => w.can.ok);
      let top = '', win = -1;
      for (const w of open) {
        const f = city.forecast(w.def.id).win;
        if (f > win) [top, win] = [w.def.id, f];
      }
      run.sends.push({ round: s.round.no, open: open.map((w) => w.def.id), sent: top || way, win });
      if (top) choice = top;
    } else if (way === 'arms' && !city.canContend('arms').ok) {
      choice = 'terms';
      run.fellBack++;
    }
    if (choice === 'arms') run.fought++;
    watch?.(city, s.round.no);
    const met = city.contend(choice);
    if (!met.ok) {
      refused(`contend by ${choice}`, met);
      break;
    }
    run.records.push(met.record);
    if (met.record.result === 'won' && s.round.no <= 10) run.won++;
    refused('go on to the next round', city.nextRound());
    drain();
  }
  } finally {
    lotRule = null;
  }
  return run;
}

// ------------------------------------------------------------- the odd cities (R2)

/**
 * One line of an odd city's plan. The step is met when at least `count` of `building` stand at `level` or above.
 * Its action: while fewer than `count` stand, found one on the first open site, in the map's order, of the first kind
 * of ground in `on` that has one; otherwise upgrade the lowest one that is below `level`, the first in the map's
 * order. A step with no open site and nothing to upgrade is passed over that day, and is not a refusal.
 */
export interface OddStep { building: BuildingId; count: number; level: number; on: readonly PlotKind[] }

/** A city that is built on a plan instead of by the balanced player's order. */
export interface OddCity {
  id: string;
  name: string;
  /** The ways it meets its neighbour by, the first that is open to it each day; by terms if none is. */
  way: readonly WayId[];
  /** Whether it buys the brick (and, for the entry, the food) it has no way to make. */
  barter: boolean;
  /** Worked before the second epoch is entered. */
  steps: readonly OddStep[];
  /** Worked once it is entered (when the run goes on past the entry). */
  after: readonly OddStep[];
}

/** A refusal that only means "not yet", and is not reported. */
const NOT_YET = /^(Not enough|Needs |The crews|It must be mended|This ground opens)/;

/**
 * A player of an odd city. It plays as `scriptedPlayer` does in everything but what it builds: it answers the hand as
 * the scripted player does, enters the second epoch the moment it can, and goes on as it goes on (masteries, the cheapest
 * discovery) when `stopAtEpoch` is off. What it builds is the plan's steps, each day the first that is not met and
 * whose action is not refused, until nothing more can be done that day. What it wants to discover is the gate of
 * every level of every step, in step order, then the cheapest open discovery until the epoch's gate is met in count
 * and in spread (the `after` steps' gates only once the second epoch is entered). It meets its neighbour by the first
 * of the plan's ways that is open to it. With `barter` it buys with timber the brick (and for the entry the food) that
 * is all it lacks for a step, a discovery it wants or the entry, keeping 100 timber back. `host`, `best`, `spread` and
 * `lots` mean nothing to it.
 */
export function oddPlayer(h: Heritage, seed: number, plan: OddCity, options: Omit<PaceOptions, 'way'>): PaceRun {
  const { most = 30, stopAtEpoch = true, watch } = options;
  const city = new City(h, City.found(h, seed));
  const s = city.state;
  const run: PaceRun = { city, entered: null, starved: false, won: 0, fought: 0, fellBack: 0, refusals: [], grades: [0, 0, 0], seen: [[0, 0, 0], [0, 0, 0], [0, 0, 0]], struck: [], records: [], events: [], people: [], sends: [] };
  const refused = (what: string, r: Result): void => {
    if (!r.ok) run.refusals.push(`round ${s.round.no}: ${what}: ${r.reason}`);
  };
  const want = (id: TechId | undefined): void => {
    if (!id || city.knows(id) || city.planned(id)) return;
    for (const need of h.techs[id].needs) want(need);
    city.want(id);
  };
  const drain = (): void => {
    for (const e of city.drain()) {
      run.events.push(e);
      if (e.type === 'starving') run.starved = true;
      if (e.type === 'card' && e.how === 'struck') run.struck.push(`${e.card}:${e.grade}`);
    }
  };
  /** Answer the hand, if one is waiting, as the scripted player does. */
  const answer = (): void => {
    while (s.fortune.hand) {
      const hand = city.hand;
      const ten = Math.min(2, Math.floor((s.round.no - 1) / 10));
      for (const held of hand) for (const o of held.card.options) {
        const v = judge(city, held.card, o);
        if (v) (run.seen[ten] as number[])[v.grade]++;
      }
      const pick = bestAnswer(city);
      if (!pick) {
        const letGo = city.passHand();
        refused('let the hand go', letGo);
        if (!letGo.ok) break;
        continue;
      }
      const [i, o] = pick;
      const card = (hand[i] as { card: CardDef }).card, verdict = judge(city, card, card.options[o] as OptionDef);
      if (verdict) run.grades[verdict.grade] = (run.grades[verdict.grade] ?? 0) + 1;
      const played = city.playCard(i, o);
      refused(`play ${card.id}`, played);
      if (!played.ok) break;
    }
  };

  /** Buy with timber what is all the city lacks of a cost: only if it has everything else, and only if 100 timber is left after the cost. */
  const topUp = (cost: Bundle, buy: readonly ResourceId[], extra = true): void => {
    const rate = city.economy.barter;
    if (!plan.barter || rate <= 0 || !extra) return;
    for (const r of RESOURCES) if (!buy.includes(r) && (cost[r] ?? 0) > s.resources[r] + 1e-6) return;
    for (const r of buy) {
      const lack = (cost[r] ?? 0) - s.resources[r];
      if (lack <= 1e-6) continue;
      const give = Math.ceil(lack / rate - 1e-9);
      if (s.resources.timber - give < (cost.timber ?? 0) + 100) return;
      refused(`barter timber for ${r}`, city.barter('timber', r, give));
    }
  };

  const steps = (): readonly OddStep[] => (s.epoch >= 2 ? [...plan.steps, ...plan.after] : plan.steps);
  type Acted = 'met' | 'none' | 'did' | 'refused';
  const attempt = (what: string, r: Result): Acted => {
    if (r.ok) return 'did';
    if (!NOT_YET.test(r.reason)) refused(what, r);
    return 'refused';
  };
  const act = (step: OddStep): Acted => {
    if (city.finished(step.building, step.level) >= step.count) return 'met';
    const name = h.buildings[step.building].name.toLowerCase();
    if (city.count(step.building) < step.count) {
      for (const kind of step.on) {
        const site = city.map.plots.find((p) => p.kind === kind && city.unlocked(p.id) && !s.plots[p.id]!.building && h.standsOn(step.building, kind));
        if (!site) continue;
        topUp(city.cost(step.building, 1), ['brick']);
        return attempt(`found a ${name} on ${site.id}`, city.build(site.id, step.building));
      }
    }
    let lowest: PlotDef | undefined;
    for (const p of city.map.plots) {
      const ps = s.plots[p.id]!;
      if (ps.building !== step.building || ps.level >= step.level) continue;
      if (!lowest || ps.level < s.plots[lowest.id]!.level) lowest = p;
    }
    if (!lowest) return 'none';
    topUp(city.cost(step.building, s.plots[lowest.id]!.level + 1), ['brick']);
    return attempt(`raise the ${name} on ${lowest.id}`, city.upgrade(lowest.id));
  };
  const known = (t: TechDef): number => techCost(t, city.techRank(t.id) + 1).knowledge;

  while (s.round.no <= most) {
    run.people[s.round.no] = Math.floor(s.population);
    answer();
    drain();
    for (const step of steps()) for (let l = 1; l <= step.level; l++) want(h.gateOf(step.building, l));
    // Then the cheapest open discovery, until the gate is met in count and in spread (the queue counts).
    const gate = city.nextEpoch?.gate?.techs;
    if (gate) {
      const have = new Set<string>(h.techList.filter((t) => city.knows(t.id) || city.planned(t.id)).map((t) => t.id));
      const trees = new Set(h.techList.filter((t) => have.has(t.id)).map((t) => t.tree));
      if (have.size < gate.count || trees.size < gate.trees) {
        const open = h.techList.filter((t) => city.canWant(t.id).ok).sort((a, b) => known(a) - known(b));
        if (open[0]) want(open[0].id);
      }
    }
    for (const id of [...s.queue]) {
      const { knowledge, cost } = techCost(h.techs[id], city.techRank(id) + 1);
      topUp(cost, ['brick'], s.insight + 1e-9 >= knowledge);
      if (city.canResearch(id).ok) refused(`research ${id}`, city.research(id));
    }

    for (let tries = 0; tries < 40 && city.economy.crewsLeft > 0; tries++) {
      let did = false;
      for (const step of steps()) if (act(step) === 'did') { did = true; break; }
      if (!did) break;
    }

    const next = city.nextEpoch;
    if (next?.gate) {
      const checks = city.epochChecks();
      const plain = checks.length - RESOURCES.filter((r) => (next.gate!.cost[r] ?? 0) > 0).length;
      if (checks.slice(0, plain).every((c) => c.met)) topUp(next.gate.cost, ['brick', 'food']);
    }
    if (city.canAdvance().ok) {
      refused('advance the epoch', city.advanceEpoch());
      run.entered ??= s.round.no;
      if (stopAtEpoch) break;
    }

    if (!stopAtEpoch && s.epoch >= 2) {
      for (const open of city.masteryOpen()) refused('choose mastery', city.chooseMastery(open.tree, open.tier, 0));
      const cheapest = h.techList.filter((t) => city.canResearch(t.id).ok).sort((x, y) => known(x) - known(y));
      if (cheapest[0]) refused(`research ${cheapest[0].id}`, city.research(cheapest[0].id));
      for (let tries = 0; tries < 40 && city.economy.crewsLeft > 0; tries++) {
        let did = false;
        for (const step of steps()) if (act(step) === 'did') { did = true; break; }
        if (!did) break;
      }
    }
    answer();
    drain();

    // Meet the neighbour by the first of its ways that is open to it, else by terms.
    let choice: Choice = 'terms';
    for (const w of plan.way) if (city.canContend(w).ok) { choice = w; break; }
    if (choice === 'arms') run.fought++;
    watch?.(city, s.round.no);
    const met = city.contend(choice);
    if (!met.ok) {
      refused(`contend by ${choice}`, met);
      break;
    }
    run.records.push(met.record);
    if (met.record.result === 'won' && s.round.no <= 10) run.won++;
    refused('go on to the next round', city.nextRound());
    drain();
  }
  return run;
}
