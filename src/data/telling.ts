import type { MatterPlace } from './matters';

/** Where the party met the neighbour, as a met line ends. In the square the neighbour is already inside the city. */
export const AT: Readonly<Record<MatterPlace, string>> = {
  gate: 'at the gate',
  water: 'by the water',
  fields: 'in the fields',
  plaza: 'before the whole city',
  road: 'on the road',
};

/** What of the city's told for it and against it, added to the met line. {for} and {against} are things of the city's, ready-made. */
export const TAIL: { both: readonly string[]; for: readonly string[]; against: readonly string[] } = {
  both: [
    ', with {for} on your side, though {against} had counted for little',
    ', with {for} to do you credit, though {against} had done you little',
    ', and {for} had already drawn some praise, where {against} had drawn none',
  ],
  for: [
    ', with {for} on your side',
    ', with {for} to do you credit',
    ', and {for} had already drawn some praise',
  ],
  against: [
    ', though {against} had counted for little',
    ', though {against} had drawn no praise',
    ', with {against} no match for what the other side could show',
  ],
};

/** Put before the trial when it went against what stood behind the party. Each ends with a space. */
export const CROSS: readonly string[] = ['Even so, ', 'For all that, ', 'All the same, '];
