import { City, STEP, type CityEvent } from '../src/core/city';
import type { BuildingDef, BuildingId, LegendId, LevelDef } from '../src/data/buildings';
import { TWO_RIVERS } from '../src/data/heritages';
import type { TechDef, TechId, TreeId } from '../src/data/techs';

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

/** Advance a city, collecting what happens. */
export function run(city: City, seconds: number): CityEvent[] {
  const events: CityEvent[] = [];
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i++) {
    city.step(STEP);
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
