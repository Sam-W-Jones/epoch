import { City, STEP, type CityEvent } from '../src/core/city';
import { RIVER_VALLEY as MAP } from '../src/data/maps/riverValley';
import { TECHS, TECH_LIST, type TechId } from '../src/data/techs';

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
  for (const id of ids) city.state.techs[id] = TECHS[id].ranks;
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
  const city = new City(MAP);
  city.state.resources = { food: 200, timber: 200, brick: 200, favour: 50 };
  return know(city, ...PURE_GATES);
}

export function refill(city: City): void {
  city.state.resources = { ...city.economy.caps };
}
