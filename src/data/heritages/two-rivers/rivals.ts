import type { RegionDef } from '../../rivals';

/**
 * The plain of the two rivers, as the city in the valley sees it: the stream
 * comes down from the north-west, joins the great river below the valley and
 * runs south-east through the marsh to the sea. Four cities stand on it
 * besides the player's, and two bands with no city roam it. Each is also the
 * host of the same id in `units.ts`.
 */
export const REGION: RegionDef = {
  name: 'The plain of the two rivers',
  text: 'A stream out of the north-west hills, the great river it joins, and the marsh where both run out into the sea.',
  rivals: [
    {
      id: 'upriver', city: 'Ubara', temper: 'pious', at: [0.25, 0.24], standing: -15, weight: 2,
      text: 'A village grown round an old shrine at the head of the stream. Its people say the water is their god\'s to give, and they have dammed it.',
    },
    {
      id: 'kesh', city: 'Keshur', temper: 'merchant', at: [0.7, 0.64], standing: -10, weight: 7,
      text: 'The next city down the river, older than yours and sure of it. Every boat on the river pays at its quay, and it hires what soldiers it needs.',
    },
    {
      id: 'sealords', city: 'The Landing', temper: 'warlike', at: [0.9, 0.86], standing: -30, weight: 8,
      text: 'A stockade and a row of long ships at the river mouth, built by lords from across the sea. They came for plunder and have stayed for more.',
    },
    {
      id: 'greatking', city: 'Dur-Sharri', temper: 'proud', at: [0.82, 0.16], standing: -45, weight: 11,
      text: 'The fortress of the king of the four quarters, on the great river to the north. He counts your city among his, and has not yet troubled to say so in person.',
    },
  ],
  bands: [
    { id: 'herders', called: 'the hill herders', at: [0.74, 0.4], weight: 0.8, values: ['might', 'plenty'] },
    { id: 'marsh', called: 'the marsh raiders', at: [0.44, 0.86], weight: 2.2, values: ['might', 'craft'] },
  ],
};
