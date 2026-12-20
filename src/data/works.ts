/**
 * Public works: things a discovery adds to the city that stand on no plot.
 * A well in the square, weirs in the river, paving on the streets. They are
 * how the tech trees show on the ground. Which works there are belongs to a
 * heritage; where each one stands is its map's business; what it looks like
 * is its kit's.
 */
export type WorkId = string;

/** How a work is described where a discovery lists what it brings: "In the city: …". */
export interface WorkInfo {
  seen: string;
}
