import type { BuildingDef, BuildingId, LegendId, LineageId } from '../data/buildings';
import { ASPECTS, type AspectId, type CardDef, type Grade, type Judge, type OptionDef, type Outcome, type When } from '../data/cards/types';
import { RESOURCES, emptyBundle, type Bundle, type ResourceId } from '../data/resources';
import type { Mods, TechId, TreeId } from '../data/techs';
import type { City } from './city';
import { Rng, mix32 } from './rng';
import { ROUND_MINUTES } from './round';

/**
 * Fortune: the rules of the deck. What is in it, how a hand is dealt, how a
 * city's standing grades an outcome, and what an outcome comes to in goods
 * and people. Nothing here changes a city; city.ts does that with what these
 * functions work out.
 *
 * Draws are seeded by the city's own seed and the number of hands it has been
 * dealt, so a city saved and loaded is dealt the same hand.
 *
 * Fortune keeps the city's calendar in rounds: `day` everywhere here is the
 * round (`state.round.no`), and a card's "days" are rounds.
 */

export const HAND_SIZE = 3;
/** A card that looms happens by itself this many dawns after it was passed over. */
export const LOOM_DAYS = 2;
/** Rounds before a card that has been played can be drawn again, unless it says otherwise. */
export const DEFAULT_REST = 6;
/** Rounds before a card that was dealt and not played can be dealt again. */
export const DEALT_REST = 2;
/** How often a dawn hand holds a card that looms. */
export const TROUBLE_CHANCE = 0.15;
/** No trouble before this round: a new settlement gets a few hands to find its feet. */
export const FIRST_TROUBLE_DAY = 6;
/** What a named discovery adds to a judge's score, and each level of a named building. */
export const TECH_BONUS = 3;
export const BUILDING_BONUS = 1.5;
/**
 * The bar moves with the city. A judge's marks are written for a city of the
 * ordinary size for the card's first epoch, one whose aspects average markRef;
 * for every point the city's average stands above that, each aspect the judge
 * names lifts both marks by this much, and for every point below, lowers them
 * as much. What tells, then, is not how big the city has grown but its shape:
 * how far the things a card asks about stand above the rest, and whether the
 * discoveries and buildings it names are there. (The figures come from play:
 * in every ten of the first thirty rounds, they keep each grade at between a
 * sixth and a half of what a steady player is shown.)
 */
export const MARK_RISE = 1.69;
/** The average aspect a card's marks are written for: a city of the ordinary size for the epoch the card first appears in. */
export function markRef(epoch: number): number {
  return 3 + 3.5 * (epoch - 1);
}
/** Amounts vary by this share either way with the roll. */
export const ROLL_SPREAD = 0.15;
/** Extra hands a city can be owed at once. */
export const OWED_MAX = 2;
export const CHRONICLE_MAX = 400;
/** People never leave a city entirely, whatever befalls it. */
const PEOPLE_FLOOR = 4;

export interface HandCard {
  id: string;
  /** Fixed when the card is dealt, so the amounts it shows are the amounts it gives. */
  roll: number;
}

export interface Hand {
  day: number;
  /** Earned by finishing something great, rather than dealt at dawn. */
  extra: boolean;
  cards: HandCard[];
}

/** Something a card set going that has not run its course. */
export interface ActiveEffect {
  card: string;
  option: number;
  grade: Grade;
  /** The round at whose dawn it ends. Set going in round N for n days, it is N + n: it tells on n dawns. */
  until: number;
}

export interface Looming {
  card: string;
  /** The day at whose dawn it happens. */
  due: number;
}

export interface ChronicleEntry {
  day: number;
  card: string;
  option: number;
  grade: Grade;
  /** Chosen from a hand, or happened by itself after being passed over. */
  how: 'chosen' | 'struck';
}

export interface FortuneState {
  /** The round the city is in: always `state.round.no`. */
  day: number;
  /** Hands dealt so far. */
  draws: number;
  /** Extra hands earned and not yet dealt. */
  owed: number;
  hand: Hand | null;
  effects: ActiveEffect[];
  looming: Looming[];
  /** Marks left by cards, and the day each was made. */
  flags: Record<string, number>;
  /** The day each card was last dealt, and last played. */
  dealt: Record<string, number>;
  played: Record<string, number>;
  /** Legendary buildings the city has been offered and may raise. */
  legends: LegendId[];
  chronicle: ChronicleEntry[];
}

export function newFortune(day = 1): FortuneState {
  return { day, draws: 0, owed: 0, hand: null, effects: [], looming: [], flags: {}, dealt: {}, played: {}, legends: [], chronicle: [] };
}

// ------------------------------------------------------------------ aspects

/** The aspect each tree of discoveries counts toward. */
export const ASPECT_OF: Readonly<Record<TreeId, AspectId>> = {
  agriculture: 'plenty', craft: 'craft', architecture: 'works', warfare: 'might', trade: 'trade', faith: 'faith', statecraft: 'order',
};

/** Which aspect each lineage counts towards, and how much each of its levels is worth. */
const LINEAGE_ASPECT: Record<LineageId, readonly [AspectId, number]> = {
  farm: ['plenty', 0.3], fishery: ['plenty', 0.3],
  woodcutter: ['craft', 0.4], brickyard: ['craft', 0.4],
  house: ['works', 0.2], ziggurat: ['works', 1.5],
  wall: ['might', 2],
  market: ['trade', 1.5],
  shrine: ['faith', 0.75],
  storehouse: ['order', 0.75],
};

/** Which aspect a building counts towards, and how much each of its levels is worth. A legend says for itself. */
export function aspectOf(def: BuildingDef): readonly [AspectId, number] {
  return def.aspect ?? LINEAGE_ASPECT[def.id as LineageId] ?? ['works', 0];
}

/** What a building with nobody in it counts for, as a share of what it would. */
export const IDLE_WORTH = 0.5;
/** What every market but the city's best counts for, as a share of what the best does. */
export const FURTHER_MARKET = 1 / 3;

/**
 * What each standing building counts toward its aspect, in the map's order: its worth a level, by its level, by its
 * hands and, for a market that is not the city's best, by FURTHER_MARKET. A building that needs no hands, or is
 * damaged, counts in full. The best market is the one of the highest level; of several, the first in the map's order.
 */
export function standingWorths(city: City): { plot: string; building: BuildingId; level: number; aspect: AspectId; weight: number }[] {
  const plots = city.map.plots, staff = city.economy.staff;
  let best: string | null = null, top = 0;
  for (const p of plots) {
    const ps = city.state.plots[p.id];
    if (ps?.building === 'market' && ps.level > top) [best, top] = [p.id, ps.level];
  }
  const out: { plot: string; building: BuildingId; level: number; aspect: AspectId; weight: number }[] = [];
  for (const p of plots) {
    const ps = city.state.plots[p.id];
    if (!ps?.building || ps.level < 1) continue;
    const def = city.heritage.buildings[ps.building];
    if (!def) continue;
    const [aspect, worth] = aspectOf(def);
    if (!(worth > 0)) continue;
    const st = staff[p.id];
    const hands = st ? IDLE_WORTH + ((1 - IDLE_WORTH) * st.assigned) / st.needed : 1;
    const rank = ps.building === 'market' && p.id !== best ? FURTHER_MARKET : 1;
    out.push({ plot: p.id, building: ps.building, level: ps.level, aspect, weight: worth * ps.level * hands * rank });
  }
  return out;
}

/**
 * A city's standing in each of the seven aspects: one for every discovery
 * made in its tree (and a half for each further rank), two for each mastery
 * taken there, and the levels of the buildings that belong to it.
 */
export function aspects(city: City): Record<AspectId, number> {
  const out = Object.fromEntries(ASPECTS.map((a) => [a, 0])) as Record<AspectId, number>;
  for (const t of city.heritage.techList) {
    const rank = city.techRank(t.id);
    if (rank > 0) out[ASPECT_OF[t.tree]] += 1 + 0.5 * (rank - 1);
  }
  for (const key of Object.keys(city.state.mastery)) {
    const tree = key.split(':')[0] as TreeId;
    if (tree in ASPECT_OF) out[ASPECT_OF[tree]] += 2;
  }
  for (const w of standingWorths(city)) out[w.aspect] += w.weight;
  return out;
}

// ------------------------------------------------------------------ judging

export interface Verdict {
  grade: Grade;
  score: number;
  /** The scores this city needs for the middle grade and the best. */
  marks: readonly [number, number];
  aspects: { id: AspectId; value: number }[];
  techs: { id: TechId; known: boolean }[];
  buildings: { id: BuildingId; level: number }[];
}

export function firstEpoch(card: CardDef): number {
  return card.when?.epoch?.[0] ?? 1;
}

/** A city's general standing: the average of its seven aspects. */
export function standingOf(as: Record<AspectId, number>): number {
  let sum = 0;
  for (const id of ASPECTS) sum += as[id];
  return sum / ASPECTS.length;
}

/**
 * The marks a judge sets for a city of a given general standing: lower for a
 * smaller city than the card was written for, higher for a larger. A mark is
 * never below nothing (a score never is, so this changes no grade; it keeps
 * what the table shows honest).
 */
export function marksFor(card: CardDef, j: Judge, standing: number): readonly [number, number] {
  const rise = MARK_RISE * (standing - markRef(firstEpoch(card))) * j.aspects.length;
  return [Math.max(0, j.marks[0] + rise), Math.max(0, j.marks[1] + rise)];
}

/** How the city stands against an option's judge, or null if the option has none. */
export function judge(city: City, card: CardDef, option: OptionDef): Verdict | null {
  const j = option.judge;
  if (!j) return null;
  const standing = aspects(city);
  const as = j.aspects.map((id) => ({ id, value: standing[id] }));
  const techs = (j.techs ?? []).map((id) => ({ id, known: city.knows(id) }));
  const buildings = (j.buildings ?? []).map((id) => ({ id, level: city.highest(id) }));
  let score = 0;
  for (const a of as) score += a.value;
  for (const t of techs) if (t.known) score += TECH_BONUS;
  for (const b of buildings) score += BUILDING_BONUS * b.level;
  const marks = marksFor(card, j, standingOf(standing));
  const grade: Grade = score >= marks[1] ? 2 : score >= marks[0] ? 1 : 0;
  return { grade, score, marks, aspects: as, techs, buildings };
}

/** The outcome an option gives at a grade. */
export function outcomeAt(option: OptionDef, grade: Grade): Outcome {
  return (option.outcomes.length === 3 ? option.outcomes[grade] : option.outcomes[0]) as Outcome;
}

/** The modifiers an outcome that is still running adds, if any. */
export function effectMods(card: CardDef | undefined, e: ActiveEffect): Mods | undefined {
  const option = card?.options[e.option];
  return option ? outcomeAt(option, e.grade).mods : undefined;
}

// ----------------------------------------------------------------- amounts

/** What an outcome comes to for one city: whole goods and whole people. */
export interface Realised {
  gain: Record<ResourceId, number>;
  lose: Record<ResourceId, number>;
  /** Knowledge, in the city's own units. */
  knowledge: number;
  /** People who come (positive) or go. */
  people: number;
}

/**
 * Turn an outcome's shares into amounts. `roll` (0 to 1) moves every amount by
 * up to ROLL_SPREAD either way; `bonus` is added to what comes in.
 */
export function realise(city: City, outcome: Outcome, roll: number, bonus?: Bundle): Realised {
  const eco = city.economy, s = city.state;
  const k = 1 - ROLL_SPREAD + 2 * ROLL_SPREAD * roll;
  const gain = emptyBundle(), lose = emptyBundle();
  for (const r of RESOURCES) {
    const share = (outcome.gain?.[r] ?? 0) + (bonus?.[r] ?? 0);
    if (share > 0) gain[r] = Math.max(1, Math.round(share * eco.caps[r] * k));
    const lost = outcome.lose?.[r] ?? 0;
    if (lost > 0) lose[r] = Math.min(Math.floor(s.resources[r]), Math.round(lost * s.resources[r] * k));
  }
  let people = 0;
  const share = outcome.people ?? 0;
  const here = Math.floor(s.population);
  if (share > 0) people = Math.min(Math.max(1, Math.round(share * eco.housing * k)), Math.max(0, eco.housing - here));
  else if (share < 0) people = -Math.min(Math.max(1, Math.round(-share * here * k)), Math.max(0, here - PEOPLE_FLOOR));
  // A card's knowledge is minutes of the city's own learning, written when a hand came every five minutes.
  const knowledge = Math.max(0, (outcome.knowledge ?? 0) * eco.knowledge * k * (ROUND_MINUTES / 5));
  return { gain, lose, knowledge, people };
}

/** What an option costs this city to take, in whole goods. */
export function priceOf(city: City, option: OptionDef): Bundle {
  const out: Bundle = {};
  const caps = city.economy.caps;
  for (const r of RESOURCES) {
    const share = option.price?.[r] ?? 0;
    if (share > 0) out[r] = Math.max(1, Math.ceil(share * caps[r]));
  }
  return out;
}

// ----------------------------------------------------------------- the deck

/**
 * The round a card's `when.day` stands for. The cards were written for days
 * worth more than three rounds each, and are read this way rather than edited:
 * day 3 is round 7, day 4 round 10.
 */
export function roundOfDay(day: number): number {
  return 3 * day - 2;
}

function holds(city: City, when: When | undefined, day: number): boolean {
  if (!when) return true;
  const s = city.state, flags = s.fortune.flags;
  if (when.epoch && (s.epoch < when.epoch[0] || s.epoch > when.epoch[1])) return false;
  if (when.day !== undefined && day < roundOfDay(when.day)) return false;
  if (when.people !== undefined && Math.floor(s.population) < when.people) return false;
  if (when.techs?.some((t) => !city.knows(t))) return false;
  if (when.without?.some((t) => city.knows(t))) return false;
  if (when.buildings) {
    for (const [id, level] of Object.entries(when.buildings)) if (city.highest(id as BuildingId) < (level ?? 1)) return false;
  }
  // A mark counts from a later dawn than the one it was made on, so a story never runs on within a day.
  const wait = Math.max(1, when.after ?? 1);
  if (when.flags?.some((f) => flags[f] === undefined || day - (flags[f] as number) < wait)) return false;
  if (when.unless?.some((f) => flags[f] !== undefined)) return false;
  return true;
}

/** The legendary buildings a card can offer. */
export function legendsOf(card: CardDef): LegendId[] {
  const out: LegendId[] = [];
  for (const o of card.options) for (const out2 of o.outcomes) if (out2.legend && !out.includes(out2.legend as LegendId)) out.push(out2.legend as LegendId);
  return out;
}

/** Could this card be dealt to this city in this round? */
export function inDeck(city: City, card: CardDef, day: number): boolean {
  const f = city.state.fortune;
  if (!holds(city, card.when, day)) return false;
  const played = f.played[card.id];
  if (played !== undefined && (card.once || day - played < (card.rest ?? DEFAULT_REST))) return false;
  const dealt = f.dealt[card.id];
  if (dealt !== undefined && !card.urgent && day - dealt < DEALT_REST) return false;
  if (f.looming.some((l) => l.card === card.id)) return false;
  if (f.effects.some((e) => e.card === card.id)) return false;
  // A legend is offered once: not again while the right is held or the thing stands.
  if (legendsOf(card).some((l) => f.legends.includes(l) || city.count(l) > 0)) return false;
  return true;
}

/** Everything that could be dealt in a round. */
export function deckOf(city: City, day: number): CardDef[] {
  return city.heritage.cardList.filter((c) => inDeck(city, c, day));
}

function pickWeighted(rng: Rng, from: readonly CardDef[]): CardDef {
  let total = 0;
  for (const c of from) total += c.weight ?? 1;
  let at = rng.next() * total;
  for (const c of from) {
    at -= c.weight ?? 1;
    if (at < 0) return c;
  }
  return from[from.length - 1] as CardDef;
}

/**
 * Deal a hand. The next part of a story comes first; then, at some dawns, one
 * card that looms; then whatever else the weights bring, with no more than one
 * legend among them. An extra hand, being a reward, never holds trouble.
 */
export function deal(city: City, day: number, extra: boolean): Hand | null {
  const f = city.state.fortune;
  const rng = new Rng(mix32(city.state.seed ^ Math.imul(f.draws + 1, 0x9e3779b1)));
  const pool = deckOf(city, day);
  const hand: CardDef[] = [];
  const urgent = pool.filter((c) => c.urgent && !(extra && c.looms));
  if (urgent.length > 0) hand.push(pickWeighted(rng, urgent));
  const trouble = rng.chance(TROUBLE_CHANCE);
  if (!extra && trouble && day >= FIRST_TROUBLE_DAY && !hand.some((c) => c.looms)) {
    const looms = pool.filter((c) => c.looms && !c.urgent);
    if (looms.length > 0) hand.push(pickWeighted(rng, looms));
  }
  let rest = pool.filter((c) => !c.looms && !c.urgent);
  while (hand.length < HAND_SIZE && rest.length > 0) {
    const c = pickWeighted(rng, rest);
    hand.push(c);
    rest = rest.filter((x) => x !== c && !(c.kind === 'legendary' && x.kind === 'legendary'));
  }
  if (hand.length === 0) return null;
  // The order on the table says nothing about what a card is.
  for (let i = hand.length - 1; i > 0; i--) {
    const j = rng.int(0, i);
    [hand[i], hand[j]] = [hand[j] as CardDef, hand[i] as CardDef];
  }
  return { day, extra, cards: hand.map((c) => ({ id: c.id, roll: rng.next() })) };
}

/** The roll for a card that happens by itself. */
export function strikeRoll(seed: number, day: number, index: number): number {
  return new Rng(mix32(seed ^ Math.imul(day * 31 + index + 7, 0x85ebca6b))).next();
}
