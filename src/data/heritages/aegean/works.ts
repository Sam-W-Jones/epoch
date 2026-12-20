/** The public works of the Aegean heritage. */
export const WORK_IDS = [
  'fountain', 'assembly', 'goats', 'nets', 'tombs', 'festival', 'ships', 'watch', 'mules', 'muster', 'cisterns',
  'terraces', 'vineyard', 'paving', 'archive', 'lawstone', 'shipsheds', 'mole', 'saltpans', 'purple', 'potter', 'smithy',
  'galley', 'chariots',
] as const;
export type WorkId = (typeof WORK_IDS)[number];

/** How each work is described where a discovery lists what it brings: "In the city: …". */
export const WORK_INFO: Record<WorkId, { seen: string }> = {
  fountain: { seen: 'a spring house in the agora' },
  assembly: { seen: 'a ring of stone benches in the agora' },
  goats: { seen: 'goats in a drystone fold on the headland' },
  nets: { seen: 'net racks and fish traps on the beach' },
  tombs: { seen: 'chamber tombs cut into the headland' },
  festival: { seen: 'garlands and a dancing floor in the agora' },
  ships: { seen: 'longboats riding in the bay' },
  watch: { seen: 'lookouts on the headland and the rock in the bay' },
  mules: { seen: 'a mule yard outside the gate' },
  muster: { seen: 'a drill ground outside the gate' },
  cisterns: { seen: 'rock-cut cisterns under the acropolis' },
  terraces: { seen: 'terraces of olives on the slope behind the town' },
  vineyard: { seen: 'a vineyard in the hills beyond the wall' },
  paving: { seen: 'flagstones on the main street and the agora' },
  archive: { seen: 'the house of tablets in the upper town' },
  lawstone: { seen: 'the laws cut in stone in the agora' },
  shipsheds: { seen: 'ship sheds on the beach' },
  mole: { seen: 'a stone mole out into the bay' },
  saltpans: { seen: 'salt pans along the eastern shore' },
  purple: { seen: 'dye vats and purple cloth by the beach' },
  potter: { seen: "a potter's yard behind the beach" },
  smithy: { seen: 'a smithy with its furnace alight' },
  galley: { seen: 'a war galley at anchor in the bay' },
  chariots: { seen: 'a chariot shed outside the gate' },
};
