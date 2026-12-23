import type { RegionDef } from '../../rivals';

/**
 * The coast, as the city on the bay sees it: the sea to the south, the next
 * bay along the shore to the east, mountains and a pass to the north, and a
 * far shore across the water. Four cities stand in it besides the player's,
 * and two bands with no city roam it. Each is also the host of the same id in
 * `units.ts`.
 */
export const REGION: RegionDef = {
  name: 'The coast and the islands',
  text: 'A shore of headlands and bays under the mountains, a pass inland to the north, and across the water a coast where they build in brick.',
  rivals: [
    {
      id: 'nextbay', city: 'Halia', temper: 'merchant', at: [0.75, 0.56], standing: -15, weight: 2,
      text: 'The town in the next bay: fishermen, and lately traders, who say the ground off the headland was always theirs.',
    },
    {
      id: 'citadel', city: 'Akra', temper: 'warlike', at: [0.4, 0.18], standing: -25, weight: 7,
      text: 'A citadel on a crag above the pass inland. Its lord takes a toll of everything that goes through, and wants the coast as well.',
    },
    {
      id: 'eastern', city: 'Karum', temper: 'pious', at: [0.9, 0.86], standing: -20, weight: 8,
      text: 'A city of brick on the far shore, with a stepped temple that can be seen from the sea. Its ships have begun to come this way, and not only to trade.',
    },
    {
      id: 'highking', city: 'The Lion Gate', temper: 'proud', at: [0.14, 0.3], standing: -45, weight: 11,
      text: 'The great hall of the high king, behind a gate with lions over it. Every hall on the coast owes him service, and he counts yours among them.',
    },
  ],
  bands: [
    { id: 'rustlers', called: 'the cattle raiders', at: [0.6, 0.3], weight: 0.8, values: ['might', 'plenty'] },
    { id: 'pirates', called: 'the sea raiders', at: [0.22, 0.84], weight: 2.2, values: ['might', 'trade'] },
  ],
};
