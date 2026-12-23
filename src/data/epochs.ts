import type { Bundle } from './resources';

/**
 * The epoch ladder, from a Bronze Age settlement to a city of the future.
 *
 * Epochs are data: nothing else in the code assumes how many there are. An
 * epoch is "playable" once its buildings, costs and art exist; the rest of the
 * ladder is listed so that saves, the interface and the content checks already
 * know where the game is going.
 *
 * Epochs group into ages. An age shares one art kit (parts, surfaces, palette),
 * so reed huts and mudbrick houses belong together, as will mills and railways.
 */
export type AgeId = 'ancient' | 'classical' | 'industrial' | 'modern' | 'future';

export const AGES: Record<AgeId, { name: string; kit: string }> = {
  ancient: { name: 'Ancient', kit: 'Reed, mudbrick, timber, glazed brick and bronze' },
  classical: { name: 'Classical and medieval', kit: 'Marble, roof tile, timber framing and cut stone' },
  industrial: { name: 'Early modern and industrial', kit: 'Stucco, red brick, cast iron and soot' },
  modern: { name: 'Modern', kit: 'Concrete, steel and lit glass' },
  future: { name: 'Future', kit: 'Composites, light and living walls' },
};

/** What a city must have before it can enter an epoch. */
export interface EpochGate {
  population: number;
  cost: Bundle;
  /** A building that must stand at (at least) this level. */
  keystone?: { building: string; level: number };
  /** Discoveries the city must have made, spread over at least this many trees. */
  techs?: { count: number; trees: number };
}

export interface EpochDef {
  /** 1-based position on the ladder. */
  id: number;
  numeral: string;
  name: string;
  age: AgeId;
  period: string;
  look: string;
  /** False until the epoch's content has been built. */
  playable: boolean;
  /** Requirements for entering this epoch from the one before. Absent on the first. */
  gate?: EpochGate;
}

export const EPOCHS: readonly EpochDef[] = [
  { id: 1, numeral: 'I', name: 'Settlement', age: 'ancient', period: 'Early Bronze Age', playable: true,
    look: 'Reed houses, a timber palisade and dirt paths.' },
  { id: 2, numeral: 'II', name: 'City-State', age: 'ancient', period: 'Middle Bronze Age', playable: true,
    look: 'Mudbrick quarters, a stepped temple platform and brick walls.',
    gate: { population: 40, cost: { food: 150, timber: 100, brick: 60, favour: 40 }, keystone: { building: 'ziggurat', level: 1 }, techs: { count: 8, trees: 4 } } },
  { id: 3, numeral: 'III', name: 'Kingdom', age: 'ancient', period: 'Late Bronze Age', playable: false,
    look: 'A palace, stone walls with towers, a harbour and chariot yards.' },
  { id: 4, numeral: 'IV', name: 'Empire', age: 'ancient', period: 'Iron Age', playable: false,
    look: 'A glazed-brick gate, the great ziggurat and a processional way.' },
  { id: 5, numeral: 'V', name: 'Classical', age: 'classical', period: 'Antiquity', playable: false,
    look: 'Marble and columns, a forum, an aqueduct and tiled roofs.' },
  { id: 6, numeral: 'VI', name: 'Medieval', age: 'classical', period: 'The Middle Ages', playable: false,
    look: 'Timber-framed houses, a castle keep, a cathedral and curtain walls.' },
  { id: 7, numeral: 'VII', name: 'Renaissance', age: 'industrial', period: 'The early modern age', playable: false,
    look: 'Brick and stucco, domes, arcaded squares and a star fort.' },
  { id: 8, numeral: 'VIII', name: 'Industrial', age: 'industrial', period: 'The age of steam', playable: false,
    look: 'Mills and chimneys, iron bridges, a railway and gaslight.' },
  { id: 9, numeral: 'IX', name: 'Modern', age: 'modern', period: 'The twentieth century', playable: false,
    look: 'Steel and concrete, electric light, towers and motor roads.' },
  { id: 10, numeral: 'X', name: 'Information', age: 'modern', period: 'The early twenty-first century', playable: false,
    look: 'Glass towers, solar roofs, data halls and light rail.' },
  { id: 11, numeral: 'XI', name: 'Futuristic', age: 'future', period: 'The future', playable: false,
    look: 'Arcologies, maglev lines, vertical farms and an orbital elevator.' },
];

export const FIRST_EPOCH = 1;
export const LAST_EPOCH = EPOCHS.length;

/** The highest epoch that can actually be played in this build. */
export const LAST_PLAYABLE_EPOCH = EPOCHS.reduce((best, e) => (e.playable ? Math.max(best, e.id) : best), FIRST_EPOCH);

export function epochDef(id: number): EpochDef {
  const def = EPOCHS[id - 1];
  if (!def) throw new Error(`No epoch ${id}`);
  return def;
}
