import type { AspectId } from './cards/types';
import type { ResourceId } from './resources';

/**
 * Matters: what a quarrel between the city and a neighbour is about, and how
 * its beats are told (section 11 of the plan). This file is the shape of the
 * data. The rules are in `core/contest.ts`; each people's matters are in its
 * pack, and the lines every people share are in `data/beats.ts`.
 */

/** Where in the valley a matter is settled. The scene sends people there. */
export type MatterPlace = 'gate' | 'water' | 'fields' | 'plaza' | 'road';
export const MATTER_PLACES: readonly MatterPlace[] = ['gate', 'water', 'fields', 'plaza', 'road'];

export interface MatterDef {
  id: string;
  /** What it is called: "The dam on the upper stream". */
  name: string;
  /**
   * What has happened and what is at stake, in two sentences, said to the
   * player as "you". `{them}` stands for the neighbour's name.
   */
  text: string;
  /** The two or three things that will count, in the order they are tried. No aspect twice. */
  aspects: readonly AspectId[];
  /** What changes hands, as weights: `{ food: 2, timber: 1 }` is two parts food to one of timber. */
  stake: Readonly<Partial<Record<ResourceId, number>>>;
  /** Who can bring it: a host with no city, a rival city, or either. */
  with: 'band' | 'city' | 'any';
  /** The first and last epoch it can come up in. Any, if absent. */
  epoch?: readonly [number, number];
  place: MatterPlace;
  /** How it ends, a sentence each: the city had the better of it, the worse, or neither did. `{them}` as above. */
  ends: { readonly won: string; readonly lost: string; readonly even: string };
}

/** What a neighbour sets against the city in each aspect: a noun phrase with its article, as `{theirs}` wants it. */
export type Things = Readonly<Record<AspectId, string>>;
