import type { BattleLog } from '../src/core/battle/types';
import { City, type CityEvent, type CityState, type Result } from '../src/core/city';
import type { ContestRecord } from '../src/core/contest';
import { judge, outcomeAt } from '../src/core/fortune';
import { kindOf } from '../src/core/region';
import { RECENT_MATTERS, fits, type Choice } from '../src/core/round';
import type { BuildingDef, BuildingId, LegendId, LevelDef } from '../src/data/buildings';
import type { CardDef, OptionDef, Outcome } from '../src/data/cards';
import type { Heritage } from '../src/data/heritage';
import { TWO_RIVERS } from '../src/data/heritages';
import { RESOURCES } from '../src/data/resources';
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
 * Play a city through some rounds, collecting what happens. Each round passes
 * any hand on the table, meets the neighbour by `choice` (giving way, unless
 * it says otherwise) and moves on to the next dawn.
 */
export function rounds(city: City, n: number, choice: Choice = 'yield'): CityEvent[] {
  const events: CityEvent[] = [];
  for (let i = 0; i < n; i++) {
    while (city.state.fortune.hand) city.passHand();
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

/** Answer any hand on the table by passing it. */
export function pass(city: City): void {
  while (city.state.fortune.hand) {
    if (!city.passHand().ok) throw new Error('A hand that could not be passed.');
  }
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

/** Meet today's neighbour by a way, which must not be refused. The hand is passed first. */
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
  /** How it meets its neighbour, every round. By arms it musters spearmen as soon as it can; until then it meets by terms. */
  way: Choice;
  /** The last round it plays. */
  most?: number;
  /** Whether it answers the hand by passing it, or plays the best card on the table. */
  hands?: 'pass' | 'play';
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
  const { way, most = 30, hands = 'pass', stopAtEpoch = true, spread = false, best, lots = 'balanced', host = 0 } = options;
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

  /** Answer the hand, if one is waiting: the best thing on offer, or nothing. */
  const answer = (): void => {
    while (s.fortune.hand) {
      if (hands === 'pass') {
        refused('pass the hand', city.passHand());
        continue;
      }
      const hand = city.hand;
      // Everything on the table is counted, chosen or not: this is what the player is shown.
      const ten = Math.min(2, Math.floor((s.round.no - 1) / 10));
      for (const held of hand) for (const o of held.card.options) {
        const v = judge(city, held.card, o);
        if (v) (run.seen[ten] as number[])[v.grade]++;
      }
      let best = 0, pick: [number, number] | null = null;
      hand.forEach((held, i) => held.card.options.forEach((_, o) => {
        if (!city.canPlay(i, o).ok) return;
        const v = value(city, held.card, o);
        if (v > best) [best, pick] = [v, [i, o]];
      }));
      if (!pick) {
        refused('pass the hand', city.passHand());
        continue;
      }
      const [i, o] = pick as [number, number];
      const card = (hand[i] as { card: CardDef }).card, verdict = judge(city, card, card.options[o] as OptionDef);
      if (verdict) run.grades[verdict.grade] = (run.grades[verdict.grade] ?? 0) + 1;
      refused(`play ${card.id}`, city.playCard(i, o));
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
    let choice = way;
    if (best !== undefined && s.round.no >= best) {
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
