import { LEGENDARY } from './legendary';
import { SCENARIOS } from './scenarios';
import { TROUBLES } from './troubles';
import type { CardDef } from './types';
import { VISITORS } from './visitors';
import { WEATHER } from './weather';
import { WINDFALLS } from './windfalls';

/** The whole deck of the Land of Two Rivers, epochs I and II. */
export const CARD_LIST: readonly CardDef[] = [...WEATHER, ...VISITORS, ...WINDFALLS, ...TROUBLES, ...SCENARIOS, ...LEGENDARY];

export const CARDS: Readonly<Record<string, CardDef | undefined>> = Object.fromEntries(CARD_LIST.map((c) => [c.id, c]));

export * from './types';
