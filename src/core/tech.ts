import { BUILDING_IDS, type BuildingId } from '../data/buildings';
import { RESOURCES } from '../data/resources';
import type { Heritage } from '../data/heritage';
import type { Gain, GainId, Mods } from '../data/techs';

/** Everything that can come in by the minute: the stored goods, and knowledge. */
export const GAINS: readonly GainId[] = [...RESOURCES, 'knowledge'];

/** The sum of every modifier a city has earned, with nothing left optional. */
export interface Totals {
  output: Record<BuildingId, number>;
  yields: Record<BuildingId, Record<GainId, number>>;
  forage: Record<GainId, number>;
  costOf: Record<BuildingId, number>;
  knowledgePct: number;
  storage: number;
  favourCap: number;
  insight: number;
  perHouse: number;
  growth: number;
  crews: number;
  buildSpeed: number;
  cost: number;
  eat: number;
  barter: number;
}

const SCALARS = ['knowledgePct', 'storage', 'favourCap', 'insight', 'perHouse', 'growth', 'crews', 'buildSpeed', 'cost', 'eat', 'barter'] as const;

function noGain(): Record<GainId, number> {
  return { food: 0, timber: 0, brick: 0, favour: 0, knowledge: 0 };
}

export function emptyTotals(): Totals {
  const perBuilding = <T>(make: () => T): Record<BuildingId, T> => Object.fromEntries(BUILDING_IDS.map((id) => [id, make()])) as Record<BuildingId, T>;
  return {
    output: perBuilding(() => 0),
    yields: perBuilding(noGain),
    forage: noGain(),
    costOf: perBuilding(() => 0),
    knowledgePct: 0, storage: 0, favourCap: 0, insight: 0, perHouse: 0, growth: 0, crews: 0, buildSpeed: 0, cost: 0, eat: 0, barter: 0,
  };
}

function addGain(into: Record<GainId, number>, gain: Gain | undefined, times: number): void {
  if (!gain) return;
  for (const g of GAINS) into[g] += (gain[g] ?? 0) * times;
}

/** Add one set of modifiers to the running totals, `times` over. */
export function addMods(totals: Totals, mods: Mods | undefined, times = 1): void {
  if (!mods || times <= 0) return;
  for (const id of BUILDING_IDS) {
    totals.output[id] += (mods.output?.[id] ?? 0) * times;
    totals.costOf[id] += (mods.costOf?.[id] ?? 0) * times;
    addGain(totals.yields[id], mods.yields?.[id], times);
  }
  addGain(totals.forage, mods.forage, times);
  for (const key of SCALARS) totals[key] += (mods[key] ?? 0) * times;
}

/** What a city's discoveries and mastery choices add up to. */
export function totalMods(heritage: Heritage, techs: Readonly<Record<string, number | undefined>>, mastery: Readonly<Record<string, number | undefined>>): Totals {
  const totals = emptyTotals();
  for (const [id, rank] of Object.entries(techs)) if (heritage.isTech(id) && rank) addMods(totals, heritage.techs[id]?.mods, rank);
  for (const [key, pick] of Object.entries(mastery)) {
    if (heritage.isMasteryKey(key) && (pick === 0 || pick === 1)) addMods(totals, heritage.mastery[key]?.[pick].mods);
  }
  return totals;
}
