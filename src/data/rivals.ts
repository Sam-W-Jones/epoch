import type { AspectId } from './cards/types';

/**
 * Neighbours: the other cities of the region, each with a standing toward
 * the player's (section 11.6 of the plan), and the bands that have no city. A
 * neighbour is also one of the pack's foes, the host it sends to the field:
 * the two share an id.
 *
 * This file is the shape of the data. The rules are in `core/region.ts`.
 */

/** How a contest was won, or how the city chose to meet a neighbour: by its host, its singers or its envoys. */
export type Way = 'arms' | 'awe' | 'terms';
export const WAYS: readonly Way[] = ['arms', 'awe', 'terms'];

/** What a city is like, which decides what moves it. */
export type Temper = 'warlike' | 'pious' | 'merchant' | 'proud';

export interface TemperDef {
  name: string;
  /** What that means for the player, in a sentence. */
  text: string;
  /** The two things it measures another city by, as aspects. */
  values: readonly [AspectId, AspectId];
  /** How far each way of winning moves it: 1 is as it comes. One way is easy against it and one is hard. */
  sway: Readonly<Record<Way, number>>;
}

export const TEMPERS: Readonly<Record<Temper, TemperDef>> = {
  warlike: {
    name: 'Warlike',
    text: 'Respects a battle won and nothing else. Singers move it little.',
    values: ['might', 'works'],
    sway: { arms: 1.3, awe: 0.6, terms: 0.9 },
  },
  pious: {
    name: 'Pious',
    text: 'Moved by what it sees of your gods. Beaten by arms, it remembers its dead.',
    values: ['faith', 'plenty'],
    sway: { arms: 0.7, awe: 1.4, terms: 1 },
  },
  merchant: {
    name: 'Mercantile',
    text: 'Keeps a bargain once it is struck. It does not kneel to anyone.',
    values: ['trade', 'craft'],
    sway: { arms: 1, awe: 0.7, terms: 1.4 },
  },
  proud: {
    name: 'Proud',
    text: 'Will not treat with those it thinks beneath it. It has to be shown.',
    values: ['order', 'works'],
    sway: { arms: 1, awe: 1.1, terms: 0.6 },
  },
};

export interface RivalDef {
  /** Its id, and the id of the host it sends: `heritage.foes[id]`. */
  id: string;
  /** The city's name, as the map writes it. */
  city: string;
  temper: Temper;
  /** The city, in a sentence or two. */
  text: string;
  /** Where it lies on the map of the region: 0 to 1 across, 0 to 1 down. The player's city is at the middle. */
  at: readonly [number, number];
  /** Where it stands toward a city newly founded, from -100 to 100. */
  standing: number;
  /** How great a city it is before it grows, on the scale of a city's aspects. */
  weight: number;
}

/**
 * A neighbour with no city: a band of herders or raiders, which has no
 * standing and is never brought into the city's orbit, but grows with the
 * years like any other.
 */
export interface BandDef {
  /** The foe's id: `heritage.foes[id]` is the host it sends. */
  id: string;
  /** As it reads in the middle of a sentence: 'the hill herders'. */
  called: string;
  /** Where it has its haunt on the map of the region. */
  at: readonly [number, number];
  /** How great it is, on the scale of a city's aspects. */
  weight: number;
  /** The two things it is strong in. */
  values: readonly [AspectId, AspectId];
}

/** The country round a people's home: its rival cities, and the bands that have no city. */
export interface RegionDef {
  name: string;
  /** The lie of the land, in a sentence. */
  text: string;
  /** In the order they are met. */
  rivals: readonly RivalDef[];
  /** In the order they are met. */
  bands: readonly BandDef[];
}

/** Where a rival stands, in a word. */
export type Tier = 'enemy' | 'rival' | 'respectful' | 'orbit';
export const TIER_NAME: Readonly<Record<Tier, string>> = { enemy: 'Enemy', rival: 'Rival', respectful: 'Respectful', orbit: 'In your orbit' };
/** What holds a city that is in the player's orbit. */
export const HOLD_NAME: Readonly<Record<Way, string>> = { arms: 'Held by fear', awe: 'Held by admiration', terms: 'Bound by treaty' };
/** What it is, having been brought in that way. */
export const HOLD_KIND: Readonly<Record<Way, string>> = { arms: 'a vassal', awe: 'a follower', terms: 'an ally' };
