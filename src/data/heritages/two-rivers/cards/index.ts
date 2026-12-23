import type { CardDef } from '../../../cards/types';
import { LEGENDARY } from './legendary';
import { SCENARIOS } from './scenarios';
import { TROUBLES } from './troubles';
import { VISITORS } from './visitors';
import { WEATHER } from './weather';
import { WINDFALLS } from './windfalls';

/** The whole deck of the Land of Two Rivers, epochs I and II. */
export const CARDS: readonly CardDef[] = [...WEATHER, ...VISITORS, ...WINDFALLS, ...TROUBLES, ...SCENARIOS, ...LEGENDARY];
