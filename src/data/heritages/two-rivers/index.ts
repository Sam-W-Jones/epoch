import { Heritage } from '../../heritage';
import { BUILDINGS } from './buildings';
import { CARDS } from './cards';
import { GOALS } from './goals';
import { RIVER_VALLEY } from './map';
import { MATTERS, THINGS } from './matters';
import { MASTERY, TECHS } from './techs';
import { REGION } from './rivals';
import { FOES, UNITS } from './units';
import { WAYS } from './ways';
import { WORK_INFO } from './works';

/**
 * The Land of Two Rivers: Sumer, Babylon, Assyria. A river valley between low
 * hills, a city of reed and then of brick, and a people who learn to water
 * their fields, to write and to obey a king.
 */
export const TWO_RIVERS = new Heritage({
  id: 'two-rivers',
  name: 'Land of Two Rivers',
  people: 'the people of the two rivers',
  follows: 'Sumer, Babylon, Assyria',
  blurb: 'A river valley between low hills, where everything is made of what the river leaves: reed, clay and barley. Its people learn to lead water to their fields, to write things down and to raise a mountain of brick for their god.',
  facts: {
    ground: 'A river valley between low hills',
    builtOf: 'Reed, then mudbrick, then fired and glazed brick',
    roofs: 'Flat, with parapets',
    monument: 'Temple mound, then ziggurat',
    leans: 'Irrigation, brick, writing and statecraft',
  },
  favoured: 'statecraft',
  map: RIVER_VALLEY,
  grounds: {
    lot: { name: 'Town lot', blurb: 'Level ground inside the valley. Houses, shrines, stores and markets belong here. A farm or a workshop can be squeezed in, and gives less.' },
    field: { name: 'Field', blurb: 'Good soil outside the wall, within reach of river water. Farms give most here. Anything else stands in a yard.' },
    river: { name: 'River bank', blurb: 'A firm stretch of bank. Boats need it. A house, shrine, store or market can stand on a deck over the water, and a farm on the bank itself.' },
    grove: { name: 'Grove', blurb: 'Poplar and tamarisk under the northern hills. Woodcutters give most here. Anything else can be built among the trees.' },
    clay: { name: 'Clay bed', blurb: 'River clay, the stuff the city will be made of. Brickyards give most here. Anything else can be built on the bed.' },
    wall: { name: 'Valley mouth', blurb: 'The narrow eastern end of the valley, where a wall would close it.' },
    monument: { name: 'Sacred ground', blurb: 'The high ground west of the square, kept for the god of the city.' },
  },
  buildings: BUILDINGS,
  quarters: {
    shrine: { ranks: ['Temple quarter', 'Sacred precinct', 'City of the gods'], words: 'So many shrines that the streets between them are never without a procession.' },
    storehouse: { ranks: ['Granary row', 'The great stores'], words: 'Stores enough that somebody must count them, and nothing spoils uncounted.' },
    market: { ranks: ["Merchants' quarter", 'Caravan city'], words: 'With this many stalls, every caravan on the road turns in.' },
    woodcutter: { ranks: ['Timber yards'], words: 'Seasoned timber is always to hand, and no crew waits for it.' },
    brickyard: { ranks: ["Brickmakers' quarter"], words: 'Brick is made faster than it can be laid, and everything is cheaper for it.' },
    farm: { ranks: ['The breadbasket', 'Land of barley'], words: 'Farm beside farm, sharing ditches, oxen and hands at harvest.' },
    house: { ranks: ['Crowded quarter', 'The great town'], words: 'Roof against roof: there is always room for one more, and a neighbour to lend a hand.' },
  },
  pairings: {
    'sacred-grove': { name: 'Shrine in the grove', words: 'A shrine among old trees gives a quarter more of all it gives.' },
    'harbour-market': { name: 'Quay market', words: 'Boats tie up at its door: it gives 5% more for every trade than a market elsewhere.' },
  },
  standing: {
    deck: 'It stands on a timber deck built out over the water.',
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
    1: 'Reed houses, a timber palisade and dirt paths.',
    2: 'Mudbrick quarters, a stepped temple platform and brick walls.',
  },
});
