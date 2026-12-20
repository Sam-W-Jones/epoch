import { Heritage, type HeritageId } from '../heritage';
import { AEGEAN } from './aegean';
import { TWO_RIVERS } from './two-rivers';

/** Every heritage a city can be founded in, in the order the founding screen offers them. */
export const HERITAGE_LIST: readonly Heritage[] = [TWO_RIVERS, AEGEAN];

export const HERITAGES = Object.fromEntries(HERITAGE_LIST.map((h) => [h.id, h])) as Readonly<Record<HeritageId, Heritage>>;

/** Cities founded before there was a choice belong to this one. */
export const FIRST_HERITAGE: HeritageId = 'two-rivers';

export function isHeritageId(id: unknown): id is HeritageId {
  return typeof id === 'string' && Object.hasOwn(HERITAGES, id);
}

/** The heritage by that name, or the first one if there is none. */
export function heritageOf(id: unknown): Heritage {
  return isHeritageId(id) ? HERITAGES[id] : HERITAGES[FIRST_HERITAGE];
}

export { AEGEAN, TWO_RIVERS };
export { Heritage, type HeritageId } from '../heritage';
