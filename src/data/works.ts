/**
 * Public works: things a discovery adds to the city that stand on no plot.
 * A well in the square, weirs in the river, paving on the streets. They are
 * how the tech trees show on the ground. Where each one stands is the map's
 * business; what it looks like is the kit's.
 */
export const WORK_IDS = [
  'well', 'council', 'sheepfold', 'weirs', 'burial', 'festival', 'boats', 'watch', 'donkeys', 'muster', 'pits',
  'canals', 'orchard', 'paving', 'stele', 'caravan', 'barge', 'dyeworks', 'potter', 'smithy', 'school', 'cartshed',
] as const;
export type WorkId = (typeof WORK_IDS)[number];

/** How each work is described where a discovery lists what it brings: "In the city: …". */
export const WORK_INFO: Record<WorkId, { seen: string }> = {
  well: { seen: 'a stone-lined well in the square' },
  council: { seen: 'a ring of stone seats in the square' },
  sheepfold: { seen: 'a fold of sheep on the far bank' },
  weirs: { seen: 'stake weirs across the shallows' },
  burial: { seen: 'burial mounds across the river' },
  festival: { seen: 'festival poles and bunting over the square' },
  boats: { seen: 'reed boats at the landing' },
  watch: { seen: 'watchtowers on the hill and the far bank' },
  donkeys: { seen: 'a donkey yard outside the gate' },
  muster: { seen: 'a drill ground outside the gate' },
  pits: { seen: 'lidded storage pits south-west of the square' },
  canals: { seen: 'canals from the river out to the fields' },
  orchard: { seen: 'a date orchard on the far bank' },
  paving: { seen: 'flagstones on the main streets and the square' },
  stele: { seen: 'an inscribed stele in the square' },
  caravan: { seen: 'a caravan camp outside the gate' },
  barge: { seen: 'a cargo barge moored below the landing' },
  dyeworks: { seen: 'dye vats and drying cloth by the river' },
  potter: { seen: "a potter's yard by the clay beds" },
  smithy: { seen: 'a smithy with its furnace alight' },
  school: { seen: 'the tablet house north of the square' },
  cartshed: { seen: 'a cart shed beyond the drill ground' },
};
