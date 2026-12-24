import { Heritage } from '../../heritage';
import { BUILDINGS } from './buildings';
import { CARDS } from './cards';
import { GOALS } from './goals';
import { BAY } from './map';
import { MATTERS, THINGS } from './matters';
import { MASTERY, TECHS } from './techs';
import { REGION } from './rivals';
import { FOES, UNITS } from './units';
import { WAYS } from './ways';
import { WORK_INFO } from './works';

/**
 * The Middle Sea (id `aegean`): Minoans, Mycenae, the Greek cities. A rocky
 * bay, a town that climbs from the beach to a hall on a rock, and a people
 * who would sooner build a ship than dig a canal.
 */
export const AEGEAN = new Heritage({
  id: 'aegean',
  name: 'The Middle Sea',
  people: 'the people of the bay',
  follows: 'Minoans, Mycenae, the Greek cities',
  blurb: 'A rocky bay under a bare hill, where the soil is thin and the sea is the best road there is. Its people plant olives on ground nothing else will grow in, cut stone to fit without mortar, and send their ships wherever there is something to trade.',
  facts: {
    ground: 'A rocky bay: a beach, a headland and terraced slopes',
    builtOf: 'Fieldstone and thatch, then squared stone, whitewash and columns',
    roofs: 'Low-pitched, of terracotta tile',
    monument: 'A great hall on the acropolis',
    leans: 'Seafaring, trade, stonework and civic life',
  },
  favoured: 'trade',
  map: BAY,
  grounds: {
    lot: { name: 'Town lot', blurb: 'Level ground in the lower town or on the terrace above it. Houses, shrines, stores and markets belong here. A farm or a workshop can be squeezed in, and gives less.' },
    field: { name: 'Field', blurb: 'Thin soil outside the wall: enough for barley, and for olives. Farms give most here. Anything else stands in a yard.' },
    river: { name: 'Beach', blurb: 'Firm sand above the tide line. Boats need it. A house, shrine, store or market can stand on a terrace over the sand, and a farm on the strip behind it.' },
    grove: { name: 'Pine wood', blurb: 'Pines under the northern hills: straight timber, and pitch. Woodcutters give most here. Anything else can be built among the trees.' },
    clay: { name: 'Stone outcrop', blurb: 'Good pale limestone close under the turf, west of the upper town. Quarries give most here. Anything else can be built on the rock.' },
    wall: { name: 'Landward side', blurb: 'The open ground east of the town, between the hills and the sea, where a wall would close it.' },
    monument: { name: 'The acropolis', blurb: 'The flat top of the rock above the town, kept for the hearth of the whole city.' },
  },
  resources: {
    food: { name: 'Food', blurb: 'Barley, oil and fish. Every person eats; a fed city grows.' },
    timber: { name: 'Timber', blurb: 'Pine and cypress. The first thing every building needs, and every ship.' },
    brick: { name: 'Stone', blurb: 'Cut limestone. What a city, as opposed to a village, is made of.' },
  },
  buildings: BUILDINGS,
  quarters: {
    shrine: { ranks: ['Sanctuary', 'Sacred way', 'Holy city'], words: 'So many altars that the smoke of one offering meets the next.' },
    storehouse: { ranks: ['Magazine row', 'The great stores'], words: 'Jars enough that somebody must count them, and nothing spoils uncounted.' },
    market: { ranks: ["Merchants' quarter", 'Trading port'], words: 'With this many stalls, every ship in the bay puts in.' },
    woodcutter: { ranks: ['Timber yards'], words: 'Seasoned timber is always to hand, and no crew waits for it.' },
    brickyard: { ranks: ["Stonecutters' quarter"], words: 'Stone is cut faster than it can be laid, and everything is cheaper for it.' },
    farm: { ranks: ['The breadbasket', 'Land of oil and barley'], words: 'Farm beside farm, sharing terraces, oxen and hands at harvest.' },
    house: { ranks: ['Crowded quarter', 'The great town'], words: 'Roof against roof: there is always room for one more, and a neighbour to lend a hand.' },
  },
  pairings: {
    'sacred-grove': { name: 'Sacred grove', words: 'An altar among the pines gives a quarter more of all it gives.' },
    'harbour-market': { name: 'Harbour market', words: 'Ships are beached at its door: it gives 5% more for every trade than a market elsewhere.' },
  },
  standing: {
    deck: 'It stands on a stone terrace built out over the sand.',
    yard: 'It stands in a yard of beaten earth.',
  },
  techs: TECHS,
  mastery: MASTERY,
  works: WORK_INFO,
  cards: CARDS,
  goals: GOALS,
  units: UNITS,
  foes: FOES,
  region: REGION,
  matters: MATTERS,
  things: THINGS,
  ways: WAYS,
  looks: {
    1: 'Fieldstone huts under thatch, a stockade and goat paths.',
    2: 'Whitewashed houses under tiled roofs, a painted hall on the rock and walls of great boulders.',
  },
});
