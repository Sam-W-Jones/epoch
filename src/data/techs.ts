import type { BuildingId } from './buildings';
import type { Bundle, ResourceId } from './resources';
import type { WorkId } from './works';

/**
 * The tech trees: seven fields of knowledge, one tier of each per epoch.
 *
 * A discovery does three kinds of thing. It may unlock a building or a level
 * of one; it may change the numbers the city runs on (`mods`); and it may add
 * a public work to the map that everyone can see. Nothing here knows how any
 * of that is carried out: the simulation reads the unlocks and the mods, and
 * the scene reads the works.
 *
 * This file holds what every heritage shares: the seven fields and the shape
 * of a discovery. The discoveries themselves belong to a heritage (see
 * heritages/). Each pack is checked by tests/techs.test.ts: every prerequisite
 * resolves, there are no cycles, costs rise along each path, and each building
 * level has at most one gate.
 */
export const TREES = ['agriculture', 'craft', 'architecture', 'warfare', 'trade', 'faith', 'statecraft'] as const;
export type TreeId = (typeof TREES)[number];

export const TREE_INFO: Record<TreeId, { name: string; short: string; blurb: string }> = {
  agriculture: { name: 'Agriculture', short: 'Agriculture', blurb: 'Fields, flocks and fish: how the city eats.' },
  craft: { name: 'Craft & Metallurgy', short: 'Craft', blurb: 'Clay, cloth, timber and metal in skilled hands.' },
  architecture: { name: 'Architecture', short: 'Architecture', blurb: 'What the city is built of, and how high.' },
  warfare: { name: 'Warfare', short: 'Warfare', blurb: 'The means to guard what the city has.' },
  trade: { name: 'Trade & Seafaring', short: 'Trade', blurb: 'Boats, beasts of burden and a fair exchange.' },
  faith: { name: 'Faith & Culture', short: 'Faith', blurb: 'The gods, the dead and the days that are kept.' },
  statecraft: { name: 'Statecraft & Writing', short: 'Statecraft', blurb: 'Who decides, who counts, and what is remembered.' },
};

/** A discovery's name in the data. Which ones exist depends on the heritage. */
export type TechId = string;

/** Something gained every minute: a stored good, or knowledge. */
export type GainId = ResourceId | 'knowledge';
export type Gain = Partial<Record<GainId, number>>;

/**
 * Changes to the numbers a city runs on. Fractions are added together, never
 * compounded: two discoveries of +10% make +20%.
 */
export interface Mods {
  /** Added to what every building of a kind produces: 0.1 is a tenth more. */
  output?: Partial<Record<BuildingId, number>>;
  /** Produced each minute by every building of a kind, on top of its own output. */
  yields?: Partial<Record<BuildingId, Gain>>;
  /** Comes in each minute whatever stands in the city. */
  forage?: Gain;
  /** Added to all knowledge: 0.25 is a quarter more. */
  knowledgePct?: number;
  /** Added to how much food, timber and brick the city can keep. */
  storage?: number;
  favourCap?: number;
  /** Added to how much unspent knowledge the city can keep. */
  insight?: number;
  /** More people under every dwelling's roof. */
  perHouse?: number;
  /** Added to how fast people settle. */
  growth?: number;
  crews?: number;
  /** Added to how fast crews build. */
  buildSpeed?: number;
  /** Added to what every building costs: −0.1 is a tenth cheaper. */
  cost?: number;
  /** The same, for one kind of building. */
  costOf?: Partial<Record<BuildingId, number>>;
  /** Added to how much people eat: −0.05 is a twentieth less. */
  eat?: number;
  /** Added to what the market gives for each good handed over. */
  barter?: number;
}

export interface TechDef {
  id: TechId;
  tree: TreeId;
  /** The epoch this discovery belongs to. */
  tier: number;
  name: string;
  text: string;
  /** Knowledge needed for the first rank. */
  knowledge: number;
  /** Goods paid when the work begins. */
  cost: Bundle;
  needs: readonly TechId[];
  /** How many times it can be learned; each rank gives its mods again. */
  ranks: number;
  mods?: Mods;
  /** Building levels that cannot be built without it. */
  unlocks?: readonly (readonly [BuildingId, number])[];
  /** What it adds to the map. */
  work?: WorkId;
  /** What it will do once armies and rivals exist. Shown as a promise, not an effect. */
  later?: string;
}

/**
 * A discovery as a pack writes it: its id is its key, one rank and no
 * prerequisites unless it says otherwise. The type parameters let a pack hold
 * itself to its own ids while it is being written.
 */
export type TechSpec<Id extends string = string, Work extends string = string> = Omit<TechDef, 'id' | 'ranks' | 'needs' | 'work'> & {
  ranks?: number;
  needs?: readonly Id[];
  work?: Work;
};

/** A pack's discoveries, in the order its trees list them. */
export function defineTechs<Id extends string, Work extends string>(ids: readonly Id[], specs: Record<Id, TechSpec<Id, Work>>): TechDef[] {
  return ids.map((id) => ({ ...specs[id], id, ranks: specs[id].ranks ?? 1, needs: specs[id].needs ?? [] }));
}

/** Each further rank costs half as much again as the first. */
export function rankScale(rank: number): number {
  return 1 + 0.5 * (rank - 1);
}

/** What a rank of a discovery costs: knowledge, and goods paid when work begins. */
export function techCost(def: TechDef, rank: number): { knowledge: number; cost: Bundle } {
  const k = rankScale(rank);
  const cost: Bundle = {};
  for (const [r, n] of Object.entries(def.cost) as [ResourceId, number][]) cost[r] = Math.round(n * k);
  return { knowledge: Math.round(def.knowledge * k), cost };
}

// ------------------------------------------------------------------- mastery

/**
 * Mastery: learn every discovery of a tree's tier and the city may take one
 * of two lasting perks. The choice is for good, so two cities with the same
 * discoveries can still differ.
 */
export interface Perk {
  name: string;
  text: string;
  mods: Mods;
}

export type MasteryKey = `${TreeId}:${number}`;

export function masteryKey(tree: TreeId, tier: number): MasteryKey {
  return `${tree}:${tier}`;
}
