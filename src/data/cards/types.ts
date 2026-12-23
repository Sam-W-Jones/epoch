import type { BuildingId } from '../buildings';
import type { Bundle } from '../resources';
import type { Mods, TechId, TreeId } from '../techs';

/**
 * Fortune: the deck of event cards.
 *
 * At each dawn the city is dealt a hand of three cards and may play one. A
 * card is data and nothing else: when it can be in the deck, what the city's
 * standing has to do with how it turns out, and what each outcome does, in
 * the same vocabulary of modifiers that discoveries use.
 *
 * Amounts are never fixed numbers. Goods are shares of what the city can
 * store, losses are shares of what it has, people are shares of its housing,
 * and knowledge is minutes of its own learning; so a card means as much to a
 * city of two hundred as to a camp of twenty.
 *
 * Everything here is checked by tests/cards.test.ts.
 */

/** A city's standing in seven things, one for each tree of discoveries. */
export const ASPECTS = ['plenty', 'craft', 'works', 'might', 'trade', 'faith', 'order'] as const;
export type AspectId = (typeof ASPECTS)[number];

export const ASPECT_INFO: Record<AspectId, { name: string; tree: TreeId; blurb: string }> = {
  plenty: { name: 'Plenty', tree: 'agriculture', blurb: 'Fields, flocks and fisheries, and what is known about them.' },
  craft: { name: 'Craft', tree: 'craft', blurb: 'Skilled hands: the yards, the kilns and the tools.' },
  works: { name: 'Works', tree: 'architecture', blurb: 'What the city has built, and how well.' },
  might: { name: 'Might', tree: 'warfare', blurb: 'The levy, the watch and the wall.' },
  trade: { name: 'Trade', tree: 'trade', blurb: 'Boats, beasts, the market and those who use it.' },
  faith: { name: 'Faith', tree: 'faith', blurb: 'Shrines, rites and the favour of the gods.' },
  order: { name: 'Order', tree: 'statecraft', blurb: 'Counsel, law, tallies and writing.' },
};

/**
 * What a card is about. It decides the look of the card and nothing else;
 * whether a card comes on its own if it is passed over is `looms`.
 */
export type CardKind = 'weather' | 'visitor' | 'windfall' | 'trouble' | 'scenario' | 'legendary';

export const KIND_INFO: Record<CardKind, { name: string }> = {
  weather: { name: 'Weather' },
  visitor: { name: 'Visitors' },
  windfall: { name: 'Windfall' },
  trouble: { name: 'Trouble' },
  scenario: { name: 'A story' },
  legendary: { name: 'Legend' },
};

/** How it turns out: 0 the worst, 2 the best. */
export type Grade = 0 | 1 | 2;
/** Grade names for a card that is a danger, and for one that is a chance. */
export const GRADE_NAMES = { danger: ['Ruinous', 'Hard', 'Shrugged off'], chance: ['Thin', 'Fair', 'Rich'] } as const;

/** The picture on the card. Each has a drawing in src/game/ui/emblems.tsx. */
export const EMBLEMS = [
  'flood', 'sun', 'rain', 'wind', 'locust', 'star', 'moon',
  'merchant', 'caravan', 'pilgrim', 'stranger', 'sage', 'builder',
  'fire', 'sickness', 'fish', 'grain', 'ore', 'omen', 'quarrel', 'feast', 'boat', 'beast',
  'spear', 'tree', 'jar',
  'olive', 'quake', 'column', 'bull', 'wave',
  'garden', 'tower', 'weir', 'labyrinth', 'beacon', 'tholos',
] as const;
export type Emblem = (typeof EMBLEMS)[number];

/** Something the valley itself shows while an outcome lasts. */
export const SKIES = ['rain', 'flood', 'drought', 'dust', 'locusts', 'festival', 'visitors', 'fire', 'star'] as const;
export type SkyId = (typeof SKIES)[number];

/** When a card is in the deck. Every part given must hold. */
export interface When {
  /** The first and last epoch in which it can be drawn. Default: all of them. */
  epoch?: readonly [number, number];
  /** The earliest day it can be drawn (the city is founded on day 1; the first hand is dealt on day 2). */
  day?: number;
  /** At least this many people. */
  people?: number;
  /** Discoveries the city must have made… */
  techs?: readonly TechId[];
  /** …and ones it must not have. */
  without?: readonly TechId[];
  /** Buildings the city must have finished, at these levels or higher. */
  buildings?: Partial<Record<BuildingId, number>>;
  /** Marks left by earlier cards (see `sets`). */
  flags?: readonly string[];
  /** Dawns that must have passed since the newest of those marks was made. Default 1: the story goes on the next morning. */
  after?: number;
  /** Marks that keep the card out of the deck. */
  unless?: readonly string[];
}

/**
 * How the city's standing decides an outcome. The score is the sum of the
 * named aspects, plus 3 for each named discovery the city has made, plus 1.5
 * for each level of the highest building of each named kind. `marks` are the
 * scores needed for the middle grade and for the best, in the card's first
 * epoch; each later epoch asks for four-fifths more.
 */
export interface Judge {
  aspects: readonly AspectId[];
  techs?: readonly TechId[];
  buildings?: readonly BuildingId[];
  marks: readonly [number, number];
}

/** What happens. */
export interface Outcome {
  /** What happened, in a sentence, as the chronicle will tell it. */
  text: string;
  /** Goods that come in, each as a share of what the city can store of it: 0.2 is a fifth of a full store. */
  gain?: Bundle;
  /** Goods lost, each as a share of what is in the stores now. */
  lose?: Bundle;
  /** Minutes' worth of the city's own learning, put straight into its discoveries. */
  knowledge?: number;
  /** People who come, as a share of the city's housing (never more than there is room for); or who go, as a negative share of its people. */
  people?: number;
  /** A change to the numbers the city runs on, lasting `days`. */
  mods?: Mods;
  /** How long `mods` and `sky` last. A day is five minutes. */
  days?: number;
  /** What the valley shows meanwhile. */
  sky?: SkyId;
  /** Marks made on the city, for later cards to find. */
  sets?: readonly string[];
  /** Marks rubbed out. */
  clears?: readonly string[];
  /** The right to raise a legendary building. */
  legend?: BuildingId;
}

/** One way of answering a card. */
export interface OptionDef {
  /** What the button says: an action, in a few words. */
  label: string;
  /** Goods handed over to take it, each as a share of what the city can store. */
  price?: Bundle;
  /** Without a judge the first outcome always happens. */
  judge?: Judge;
  /** One outcome, or three by grade: worst, middling, best. */
  outcomes: readonly [Outcome] | readonly [Outcome, Outcome, Outcome];
}

export interface CardDef {
  /** kebab-case, unique. */
  id: string;
  kind: CardKind;
  name: string;
  /** What has happened: two sentences at most. */
  text: string;
  emblem: Emblem;
  /** How likely it is to be drawn beside other cards. 1 is ordinary. */
  weight?: number;
  when?: When;
  /** Days before it can be drawn again after it has been played. Default 6. */
  rest?: number;
  /** Never drawn again once played. */
  once?: boolean;
  /**
   * Passed over, it does not go away: two dawns later it happens by itself
   * (its first option, at whatever grade the city then earns). A hand never
   * holds more than one such card.
   */
  looms?: boolean;
  /** For a card that looms: what facing it by choice pays on top, as shares of what the city can store. */
  braved?: Bundle;
  /** The next part of a story: dealt in the first hand it can be. */
  urgent?: boolean;
  options: readonly [OptionDef] | readonly [OptionDef, OptionDef];
}
