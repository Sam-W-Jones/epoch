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
    lot: { name: 'Town lot', blurb: 'Level ground inside the valley, fit for houses and the trades of a town.' },
    field: { name: 'Field', blurb: 'Good soil outside the wall, within reach of river water.' },
    river: { name: 'River bank', blurb: 'A firm stretch of bank where boats can be drawn up.' },
    grove: { name: 'Grove', blurb: 'Poplar and tamarisk under the northern hills.' },
    clay: { name: 'Clay bed', blurb: 'River clay, the stuff the city will be made of.' },
    wall: { name: 'Valley mouth', blurb: 'The narrow eastern end of the valley, where a wall would close it.' },
    monument: { name: 'Sacred ground', blurb: 'The high ground west of the square, kept for the god of the city.' },
  },
  buildings: BUILDINGS,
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
