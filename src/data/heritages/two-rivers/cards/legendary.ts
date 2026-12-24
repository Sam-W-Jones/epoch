import type { CardDef } from '../../../cards/types';

/**
 * Legends: the cards that offer a legendary building, and the cards those
 * buildings bring into the deck once they stand. A legend is rare (low
 * weight), is offered while the right is neither held nor used, and costs
 * something to accept; the building itself costs a great deal more.
 */
export const LEGENDARY: readonly CardDef[] = [
  {
    id: 'plan-of-a-garden', kind: 'legendary', name: 'A Plan for a Garden', emblem: 'garden', weight: 0.6, rest: 4,
    text: 'A gardener from a far city unrolls a plan on the council floor: terraces of trees in the middle of the town, watered from the river by a screw of bronze.',
    when: { epoch: [2, 2], people: 40 },
    options: [{
      label: 'Buy the plan', price: { favour: 0.25 },
      outcomes: [{ text: 'The plan was bought and laid up in the shrine. The Hanging Garden can be raised on any building ground but the river bank.', legend: 'garden' }],
    }],
  },
  {
    id: 'fallen-star', kind: 'legendary', name: 'A Star Fell in the Hills', emblem: 'star', weight: 0.6, rest: 4,
    text: 'A star fell in the northern hills last night. The herders who found the place say the stone is still warm.',
    when: { epoch: [2, 2], day: 4 },
    options: [{
      label: 'Bring the stone home', price: { food: 0.1 },
      outcomes: [{ text: 'Forty men dragged the star-stone down on a sledge. A tower will stand over it: the Star Tower can be raised on any building ground but the river bank.', legend: 'tower', knowledge: 1, days: 0.6, sky: 'star' }],
    }],
  },
  {
    id: 'master-of-waters', kind: 'legendary', name: 'The Master of Waters', emblem: 'weir', weight: 0.6, rest: 4,
    text: 'A foreign builder has walked the bank for three days, measuring with a knotted cord. He says the river can be held, and that he is the man to hold it.',
    when: { epoch: [2, 2], techs: ['canals'] },
    options: [{
      label: 'Take him into service', price: { brick: 0.15 },
      outcomes: [{ text: 'He drew the weir in wet clay and set his mark under it. The Great Weir can be raised on a river bank.', legend: 'weir' }],
    }],
  },

  // -------------------------------------------- cards the legends bring
  {
    id: 'garden-in-flower', kind: 'windfall', name: 'The Terraces in Flower', emblem: 'garden', rest: 5,
    text: 'The pomegranates on the upper terrace are in flower, and half the valley has come to look.',
    when: { epoch: [2, 2], buildings: { garden: 1 } },
    options: [{
      label: 'Open the terraces',
      judge: { aspects: ['faith'], techs: ['festivals', 'feasting'], marks: [7, 13] },
      outcomes: [
        { text: 'People walked the terraces all day and went home pleased.', gain: { favour: 0.2 } },
        { text: 'A day was kept for it, with music. Visitors asked whether there were houses to be had.', gain: { favour: 0.35 }, mods: { growth: 0.25 }, days: 2, sky: 'festival' },
        { text: 'It has become a feast the whole country keeps. Some who came for it have stayed.', gain: { favour: 0.5 }, people: 0.05, mods: { growth: 0.3 }, days: 2, sky: 'festival' },
      ],
    }],
  },
  {
    id: 'watchers-from-the-east', kind: 'visitor', name: 'Watchers from the East', emblem: 'tower', rest: 5,
    text: 'Three sky-watchers have come a long way to spend a month on the Star Tower, setting their tables beside the city’s.',
    when: { epoch: [2, 2], buildings: { tower: 1 } },
    options: [{
      label: 'Give them the upper room',
      judge: { aspects: ['order'], techs: ['writing', 'omens'], marks: [8, 15] },
      outcomes: [
        { text: 'Their reckoning was beyond the city’s scribes, who copied what they could.', knowledge: 1.5 },
        { text: 'The two sets of tables agreed, near enough. Each side went away with the other’s.', knowledge: 3 },
        { text: 'The city’s scribes corrected the visitors’ tables. They have asked to send their pupils here.', knowledge: 4, mods: { knowledgePct: 0.15 }, days: 3 },
      ],
    }],
  },
  {
    id: 'the-weir-holds', kind: 'weather', name: 'The Weir Holds', emblem: 'weir', rest: 5,
    text: 'The river rose in the night and stood against the Great Weir. This morning the sluices are open and every canal is running.',
    when: { epoch: [2, 2], buildings: { weir: 1 } },
    options: [{
      label: 'Water every field',
      outcomes: [{ text: 'The flood was let out a canal at a time, as the fields asked for it.', gain: { food: 0.15 }, mods: { output: { farm: 0.3 } }, days: 3, sky: 'flood' }],
    }],
  },
];
