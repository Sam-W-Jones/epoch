import type { MatterDef, Things } from '../../matters';

/**
 * What the town on the bay quarrels over, and what its neighbours set against
 * it. The matters are the country's own: the sea, goats and olives, the pass,
 * the stone of the hills. Each can be brought by any neighbour of the right
 * kind, so none of them names a city or a band. The key `brick` is stone here.
 */
export const MATTERS: readonly MatterDef[] = [
  // Bands.
  {
    id: 'stolen-herds', name: 'The stolen herds', with: 'band', place: 'fields',
    aspects: ['plenty', 'might'], stake: { food: 3 },
    text: 'Goats have gone from the upper terraces in the night, and the herd boys say {them} drove them off. They will be eaten before the week is out unless somebody fetches them back.',
    ends: {
      won: 'The goats came home down the terrace paths, and the raiders went hungry.',
      lost: 'The herds were never seen again, and the terraces stood empty.',
      even: 'A few goats found their way home and the rest were left to the hills.',
    },
  },
  {
    id: 'camp-on-the-beach', name: 'The camp on the beach', with: 'band', place: 'water',
    aspects: ['might', 'works'], stake: { timber: 2, food: 1 },
    text: 'In the night {them} made camp on your beach among the drawn-up boats, and nobody knows whether they have come to trade or to take. The boat sheds and the new keels are within a stone\'s throw of their fires.',
    ends: {
      won: 'They broke camp and went the way they had come, and your boats were never touched.',
      lost: 'They kept the beach for as long as they pleased, and your boats stayed on their rollers.',
      even: 'They went at last, and nobody could say what had moved them.',
    },
  },
  {
    id: 'road-toll', name: 'The toll on the road', with: 'band', place: 'road',
    aspects: ['might', 'trade', 'order'], stake: { food: 2, timber: 1 },
    text: 'On the road to the east {them} have set themselves across the way, and take a share of every load that passes. The carters have started to go round by the hills, and the market is thin.',
    ends: {
      won: 'The road was cleared and the carters came back to the gate.',
      lost: 'The road stayed shut, and the carters paid whatever was asked.',
      even: 'Some loads passed free and some paid, and nobody called it settled.',
    },
  },
  {
    id: 'threshing-floor', name: 'The threshing floor', with: 'band', place: 'fields',
    aspects: ['craft', 'plenty'], stake: { food: 3 },
    text: 'The barley is cut and lying on the floors above the town, and {them} have been seen watching it from the slope. If it is carried off, there will be little to sow, and less to eat.',
    ends: {
      won: 'The barley was threshed and stored under your own roofs.',
      lost: 'The barley was carried off before it could be threshed.',
      even: 'Half the barley was saved and half was lost in the dark.',
    },
  },
  {
    id: 'raided-shrine', name: 'The shrine on the headland', with: 'band', place: 'plaza',
    aspects: ['faith', 'might'], stake: { favour: 2 },
    text: 'There is a small shrine on the headland where fishermen leave a fish before they put out. Of late {them} have been seen going up to it, and the offerings are gone.',
    ends: {
      won: 'The offerings were set out again, and the shrine was guarded.',
      lost: 'The shrine stood bare, and the fishermen would not put out.',
      even: 'The shrine was left alone, though nobody trusted the quiet.',
    },
  },
  // Cities.
  {
    id: 'fishing-ground', name: 'The fishing ground off the headland', with: 'city', place: 'water', epoch: [1, 2],
    aspects: ['plenty', 'trade'], stake: { food: 3 },
    text: 'The shoals come in off the headland each spring, and fishermen from {them} say the water there was always theirs. Your boats have been turned back twice, and the price of fish has doubled.',
    ends: {
      won: 'Your boats fished the headland, and the fish was cheap in the market again.',
      lost: 'The headland was closed to your boats, and the fish was dear.',
      even: 'Both towns fished the headland, and neither would give an inch of it.',
    },
  },
  {
    id: 'boundary-stones', name: 'The boundary stones', with: 'city', place: 'fields', epoch: [1, 2],
    aspects: ['order', 'works'], stake: { food: 2, timber: 1 },
    text: 'A row of boundary stones on the shared slope has been moved by a stride, and {them} will not say who moved it. The olive trees between the stones are worth more than the stones.',
    ends: {
      won: 'The stones were set back where your fathers had put them.',
      lost: 'The stones were left where they lay, and the olives went with them.',
      even: 'The stones were set halfway, and each side called it a loss.',
    },
  },
  {
    id: 'festival-of-the-lady', name: 'The festival of the Lady', with: 'city', place: 'plaza', epoch: [1, 2],
    aspects: ['faith', 'craft', 'order'], stake: { favour: 3 },
    text: 'Every year the people of the coast bring gifts to the Lady, and the one who leads the procession is held to be the one she favours. This year word has come from {them} that they will lead it, and that you may follow.',
    ends: {
      won: 'Your people led the procession, and the Lady was thought to smile on you.',
      lost: 'You walked behind them, and the whole coast saw it.',
      even: 'The procession went in two files, and the gifts were shared.',
    },
  },
  {
    id: 'pine-wood', name: 'The pine wood in the hills', with: 'city', place: 'road', epoch: [1, 2],
    aspects: ['works', 'craft'], stake: { timber: 3 },
    text: 'The straight pines under the hills are the only timber good enough for keels and roof beams, and woodcutters from {them} have started felling them. A path wide enough for a sledge has been cut into the wood.',
    ends: {
      won: 'The pines were yours to fell, and the sledges ran to your yards.',
      lost: 'The sledges ran to their yards, and your keels waited for timber.',
      even: 'The wood was divided down a stream, and the best trees were left standing.',
    },
  },
  {
    id: 'pass-toll', name: 'The toll at the pass', with: 'city', place: 'road', epoch: [2, 2],
    aspects: ['trade', 'order', 'works'], stake: { timber: 2, food: 1 },
    text: 'The way inland runs through a narrow pass, where a post has been put up by {them} with a tally of what each cart owes. They say it is for the upkeep of the road, but the road has not been mended in years.',
    ends: {
      won: 'The post was taken down, and the carts went through for nothing.',
      lost: 'The tally stood, and every cart paid to pass.',
      even: 'The toll was halved, and the road was mended at last.',
    },
  },
  {
    id: 'landward-wall', name: 'The wall on the landward road', with: 'city', place: 'gate', epoch: [2, 2],
    aspects: ['works', 'might'], stake: { brick: 3 },
    text: 'Masons from {them} have been seen measuring the ground outside your gate, and the word is that they mean to build a wall of cut stone there. A wall like that would shut your own road as surely as a gate.',
    ends: {
      won: 'The masons were sent home, and the road stayed open.',
      lost: 'The wall went up, and your gate looked at a blank face of stone.',
      even: 'Both sides built, and the road between the walls was left wide enough for a cart.',
    },
  },
  {
    id: 'sealed-tablet', name: 'The sealed tablet', with: 'city', place: 'plaza', epoch: [2, 2],
    aspects: ['order', 'faith'], stake: { food: 2, favour: 1 },
    text: 'The old agreement about the fishing and the road was kept in memory, and now envoys from {them} have brought it written on a tablet under a seal. They say the words on it are the ones both towns swore to, and that you must keep them.',
    ends: {
      won: 'The tablet was read aloud and set aside, and the old understanding held.',
      lost: 'The tablet was sealed before the gods, and you were bound by every word.',
      even: 'Both towns swore to some of the words and not to others, and the tablet was put away in the temple.',
    },
  },
  // Either.
  {
    id: 'harbour-dues', name: 'The dues in the harbour', with: 'any', place: 'water',
    aspects: ['trade', 'order'], stake: { food: 2, timber: 1 },
    text: 'A ship has come in with a cargo, a share of which is claimed by {them}, and the harbour has no custom for such a case. The master will not unload until somebody tells him who is owed.',
    ends: {
      won: 'The cargo was landed, and your share was the larger.',
      lost: 'The cargo was landed, and the larger share went to {them}.',
      even: 'The cargo was landed and divided, and the master went on his way.',
    },
  },
  {
    id: 'first-fruits', name: 'The first fruits', with: 'any', place: 'fields',
    aspects: ['plenty', 'craft', 'faith'], stake: { food: 2, favour: 1 },
    text: 'The first oil and the first barley belong to the gods, and a messenger from {them} has come to ask which altar they should go to. The harvest has been good, and nobody wants to be thought mean to the gods.',
    ends: {
      won: 'The first fruits were carried to your altar, and the harvest was blessed.',
      lost: 'The first fruits went to an altar that was not yours.',
      even: 'The first fruits were divided between the altars, and the gods were left to choose.',
    },
  },
  {
    id: 'wreck-on-the-rocks', name: 'A wreck on the rocks', with: 'any', place: 'water',
    aspects: ['craft', 'trade'], stake: { timber: 2, food: 1 },
    text: 'A trading ship has broken on the rocks below the headland, and her cargo is floating in the shallows. The boats of {them} are out already, and so are your fishermen.',
    ends: {
      won: 'Your boats landed the cargo, and the fishermen shared it.',
      lost: 'Their boats landed the cargo, and yours came back with splinters.',
      even: 'The cargo was brought ashore in two halves, and the wreck was left to the sea.',
    },
  },
  {
    id: 'sign-at-the-spring', name: 'The sign at the spring', with: 'any', place: 'plaza',
    aspects: ['faith', 'plenty'], stake: { favour: 2, food: 1 },
    text: 'The spring below the acropolis ran red for a morning, and the priestess says it is a sign. Word has come from {them} that the sign was meant for them, and with it a claim to the water.',
    ends: {
      won: 'The priestess named your town, and the spring ran clear again.',
      lost: 'The priestess named them, and the spring was theirs to draw from.',
      even: 'The priestess said the sign was for both, and nobody knew what it meant.',
    },
  },
];

/** What each neighbour sets against the city, aspect by aspect. */
export const THINGS: Readonly<Record<string, Things>> = {
  rustlers: {
    plenty: 'their herds of goats and oxen',
    craft: 'their hide-workers and rope-makers',
    works: 'their stone pens and sheepfolds',
    might: 'their javelins',
    trade: 'their drovers',
    faith: 'their old stone by the track',
    order: 'their headman',
  },
  nextbay: {
    plenty: 'their fishing fleet',
    craft: 'their net-makers',
    works: 'their new quay',
    might: 'their levy of fishermen',
    trade: 'their stalls on the beach',
    faith: 'their shrine to the sea-mother',
    order: 'their council of boat owners',
  },
  pirates: {
    plenty: 'their stolen stores',
    craft: 'their shipwrights',
    works: 'their stockade on the islet',
    might: 'their long ships',
    trade: 'their buyers up the coast',
    faith: 'the eyes painted on their prows',
    order: 'their captain',
  },
  citadel: {
    plenty: 'the terraces below the citadel',
    craft: 'the armourers of the citadel',
    works: 'the walls of the citadel',
    might: 'their tower shields',
    trade: 'the toll-keepers at the pass',
    faith: 'their altar on the crag',
    order: 'the lord of the citadel',
  },
  eastern: {
    plenty: 'their irrigated fields',
    craft: 'their potters and brickmakers',
    works: 'their stepped temple',
    might: 'their slingers',
    trade: 'their merchants and their ships',
    faith: 'their priests of the stepped temple',
    order: 'their scribes',
  },
  highking: {
    plenty: 'the storehouses of the great hall',
    craft: 'the bronze-smiths of the great hall',
    works: 'the great walls under the lion gate',
    might: 'the companions of the high king',
    trade: 'the ships that serve the high king',
    faith: 'the priests of the great hall',
    order: 'the heralds of the high king',
  },
};
