import type { BuildingId, PlotKind } from './buildings';

/** Why a building may not stand on a kind of ground: it needs water, the site is kept for another, or the bank has no room for it and a built platform will not carry it. */
export type Closed = 'water' | 'site' | 'deck';
/** What a building does on a kind of ground: the share of its home yield it gives there, or why it may not stand there. */
export type Cell = number | Closed;
export type GroundRow = Readonly<Record<PlotKind, Cell>>;

const TOWN: GroundRow = { lot: 1, field: 1, river: 1, grove: 1, clay: 1, wall: 'site', monument: 'site' };
const WONDER: GroundRow = { lot: 1, field: 1, river: 'deck', grove: 1, clay: 1, wall: 'site', monument: 'site' };
const WATER: GroundRow = { lot: 'water', field: 'water', river: 1, grove: 'water', clay: 'water', wall: 'site', monument: 'site' };

/** Which building stands on which ground, for every people. A building's home ground is always 1. */
export const GROUND: Readonly<Record<BuildingId, GroundRow>> = {
  house: TOWN,
  storehouse: TOWN,
  market: TOWN,
  shrine: { ...TOWN, grove: 1.25 },
  farm: { lot: 0.6, field: 1, river: 0.75, grove: 0.6, clay: 0.4, wall: 'site', monument: 'site' },
  fishery: WATER,
  woodcutter: { lot: 0.4, field: 0.75, river: 'deck', grove: 1, clay: 0.4, wall: 'site', monument: 'site' },
  brickyard: { lot: 0.4, field: 0.75, river: 'deck', grove: 0.4, clay: 1, wall: 'site', monument: 'site' },
  wall: { lot: 'site', field: 'site', river: 'site', grove: 'site', clay: 'site', wall: 1, monument: 'site' },
  ziggurat: { lot: 'site', field: 'site', river: 'site', grove: 'site', clay: 'site', wall: 'site', monument: 1 },
  garden: WONDER,
  tower: WONDER,
  labyrinth: WONDER,
  tholos: WONDER,
  weir: WATER,
  beacon: WATER,
};

/** A pairing of building and ground that has a name of its own. */
export const PAIRING_IDS = ['sacred-grove', 'harbour-market'] as const;
export type PairingId = (typeof PAIRING_IDS)[number];
export interface Pairing {
  id: PairingId;
  building: BuildingId;
  ground: PlotKind;
  /** Added to a market's own barter rate here. */
  barter?: number;
}
export const PAIRINGS: readonly Pairing[] = [
  { id: 'sacred-grove', building: 'shrine', ground: 'grove' },
  { id: 'harbour-market', building: 'market', ground: 'river', barter: 0.05 },
];

export function pairingOf(id: BuildingId, kind: PlotKind): Pairing | null {
  return PAIRINGS.find((p) => p.building === id && p.ground === kind) ?? null;
}

/** What a building stands on when the ground itself will not do: a platform over the water, or a court over tilled soil or dug clay. */
export type Under = 'deck' | 'yard';
const DECKED: readonly BuildingId[] = ['house', 'storehouse', 'shrine', 'market'];

export function underOf(id: BuildingId, kind: PlotKind): Under | null {
  if (typeof GROUND[id][kind] !== 'number') return null;
  if (kind === 'river') return DECKED.includes(id) ? 'deck' : null;
  if (kind === 'field') return id === 'farm' ? null : 'yard';
  if (kind === 'clay') return id === 'farm' || id === 'brickyard' ? null : 'yard';
  return null;
}
