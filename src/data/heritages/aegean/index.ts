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
    lot: { name: 'Town lot', blurb: 'Level ground in the lower town or on the terrace above it, fit for houses and the trades of a town.' },
    field: { name: 'Field', blurb: 'Thin soil outside the wall: enough for barley, and for olives.' },
    river: { name: 'Beach', blurb: 'Firm sand above the tide line, where boats can be drawn up.' },
    grove: { name: 'Pine wood', blurb: 'Pines under the northern hills: straight timber, and pitch.' },
    clay: { name: 'Stone outcrop', blurb: 'Good pale limestone close under the turf, west of the upper town.' },
    wall: { name: 'Landward side', blurb: 'The open ground east of the town, between the hills and the sea, where a wall would close it.' },
    monument: { name: 'The acropolis', blurb: 'The flat top of the rock above the town, kept for the hearth of the whole city.' },
  },
  resources: {
    food: { name: 'Food', blurb: 'Barley, oil and fish. Every person eats; a fed city grows.' },
    timber: { name: 'Timber', blurb: 'Pine and cypress. The first thing every building needs, and every ship.' },
    brick: { name: 'Stone', blurb: 'Cut limestone. What a city, as opposed to a village, is made of.' },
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
    1: 'Fieldstone huts under thatch, a stockade and goat paths.',
    2: 'Whitewashed houses under tiled roofs, a painted hall on the rock and walls of great boulders.',
  },
});
