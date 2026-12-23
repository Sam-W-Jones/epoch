/**
 * How a contest looks before it is met, in words.
 *
 * The owner's rule (2026-12-21): the screens never show a chance as a number.
 * No percentage, no "won 9 of 12 trial battles", and no figure of the city's set
 * against a neighbour's. The rules still work the odds out exactly
 * (`City.forecast`); these words are all the player is told of them. What is at
 * stake (the goods a win brings, what a loss costs, the standing it moves) is
 * not a chance and is still shown in figures.
 *
 * Every screen that speaks of the odds takes its words from here, so the
 * tidings, the neighbours page and the telling never disagree.
 */
import { FIRST_DAMAGE_ROUND, type Forecast } from '../core/contest';

export type Tone = 'good' | 'fair' | 'poor' | 'grim';

export interface Said {
  text: string;
  tone: Tone;
}

/** Cut-offs on the chance of coming out ahead, a draw counted as half. */
const OUTLOOK: readonly (readonly [number, Said])[] = [
  [0.8, { text: 'You should carry the day', tone: 'good' }],
  [0.6, { text: 'The odds lean your way', tone: 'good' }],
  [0.4, { text: 'It could go either way', tone: 'fair' }],
  [0.2, { text: 'They have the better of it', tone: 'poor' }],
  [-1, { text: 'You would very likely lose', tone: 'grim' }],
];

/** How the whole contest looks, by one way. */
export function outlook(f: Forecast): Said {
  const p = f.win + f.even / 2;
  for (const [at, said] of OUTLOOK) if (p >= at) return said;
  return OUTLOOK[OUTLOOK.length - 1]![1];
}

/** A warning when a bad day could cost the city a building; null when it could not, or hardly. */
export function harm(f: Forecast, round: number): string | null {
  if (round < FIRST_DAMAGE_ROUND || f.rout < 0.1) return null;
  return f.rout >= 0.3 ? 'If it goes badly, they could do the city real harm.' : 'If it goes very badly, a building could suffer.';
}

/** Cut-offs on one test's chance (a draw counted as half). Beats run from 0.15 to 0.85. */
const EDGE: readonly (readonly [number, Said])[] = [
  [0.75, { text: 'Well ahead', tone: 'good' }],
  [0.58, { text: 'Ahead', tone: 'good' }],
  [0.42, { text: 'Evenly matched', tone: 'fair' }],
  [0.25, { text: 'Behind', tone: 'poor' }],
  [-1, { text: 'Well behind', tone: 'grim' }],
];

/**
 * Where the city stands in one test of a contest. By arms pass the battle's
 * drawn share as `held`; a host with no soldiers fit to march is "Well behind".
 */
export function edge(chance: number, held = 0): Said {
  const p = chance + held / 2;
  for (const [at, said] of EDGE) if (p >= at) return said;
  return EDGE[EDGE.length - 1]![1];
}

/**
 * The same, between two strengths that are not a contest's test (a neighbour's
 * strength in an aspect against the city's own), on the beats' own curve.
 */
export function compare(mine: number, theirs: number): Said {
  return edge(1 / (1 + Math.exp(-(mine - theirs) / 1.5)));
}

/** How hard a neighbour is to move by song, from its sureness of its own gods (its `ear.awe`). */
export function aweWords(ear: number): string {
  if (ear <= 2) return 'Easily moved by song';
  if (ear <= 4) return 'Open to song';
  if (ear <= 6) return 'Slow to be moved by song';
  return 'Hard to move by song at all';
}

/** How hard a neighbour is to bargain with, from how firmly it holds to what it came for (its `ear.terms`). */
export function termsWords(ear: number): string {
  if (ear <= 2) return 'Will always talk';
  if (ear <= 4) return 'Ready to bargain';
  if (ear <= 6) return 'Slow to bargain';
  return 'Hard to bargain with';
}

/** Which way moves a neighbour more easily; null when the two are less than half a point apart. */
export function softer(ear: { awe: number; terms: number }): 'awe' | 'terms' | null {
  if (Math.abs(ear.awe - ear.terms) < 0.5) return null;
  return ear.awe < ear.terms ? 'awe' : 'terms';
}

/** The same, in a sentence. */
export function softerSide(ear: { awe: number; terms: number }): string {
  const side = softer(ear);
  if (side === null) return 'Song and talk move them alike.';
  return side === 'awe' ? 'Song moves them sooner than talk.' : 'Talk moves them sooner than song.';
}

/**
 * How a neighbour will take one way, in the way's own four words, softest first:
 * `resistance` is `Forecast.hears`, the figure the rules answer that way with. It
 * is on the cut-offs of `aweWords` and `termsWords` (up to 2, up to 4, up to 6,
 * above) and is only ever a pointer into the four lines, never printed.
 */
export function hearsWords(hears: readonly [string, string, string, string], resistance: number): string {
  if (resistance <= 2) return hears[0];
  if (resistance <= 4) return hears[1];
  if (resistance <= 6) return hears[2];
  return hears[3];
}
