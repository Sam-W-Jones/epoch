import type { CardDef } from '../../../cards/types';

/**
 * Troubles. Every one of them looms: passed over, it comes anyway two dawns
 * later. Faced by choice it pays a little on top (`braved`). How bad it is
 * depends on what the city has made of itself.
 */
export const TROUBLES: readonly CardDef[] = [
  {
    id: 'coughing-sickness', kind: 'trouble', name: 'The Coughing Sickness', emblem: 'sickness', looms: true, rest: 7,
    text: 'A sickness is going from house to house. It starts as a cough, and the old die of it first.',
    when: { people: 14 },
    braved: { favour: 0.15 },
    options: [{
      label: 'Tend the sick',
      judge: { aspects: ['faith'], techs: ['wells', 'burial'], marks: [3, 8] },
      outcomes: [
        { text: 'It went through every house. The dead were buried in haste, and families left for the hills.', people: -0.18, mods: { growth: -0.5 }, days: 2 },
        { text: 'A hard month. Some died who need not have, and travellers kept away.', people: -0.07, mods: { growth: -0.25 }, days: 1 },
        { text: 'Clean water, careful tending and the proper rites. Nobody died who was not already dying.', gain: { favour: 0.1 } },
      ],
    }],
  },
  {
    id: 'fire-in-the-lane', kind: 'trouble', name: 'Fire in the Lane', emblem: 'fire', looms: true, rest: 7,
    text: 'A cooking fire has caught a reed roof, and the wind is carrying it along the lane.',
    when: { buildings: { house: 1 } },
    braved: { favour: 0.1 },
    options: [
      {
        label: 'Fight it with water',
        judge: { aspects: ['works'], techs: ['wells', 'mudbrick', 'fired'], marks: [4, 9] },
        outcomes: [
          { text: 'There was no water near enough. A whole lane burned, with everything stored in it.', lose: { timber: 0.3, food: 0.15 }, people: -0.05, days: 0.4, sky: 'fire' },
          { text: 'It took two houses before the buckets got ahead of it.', lose: { timber: 0.15 }, days: 0.3, sky: 'fire' },
          { text: 'A chain of buckets from the well had it out before it crossed the lane. Brick does not burn.', days: 0.2, sky: 'fire' },
        ],
      },
      {
        label: 'Pull down the next row',
        outcomes: [{ text: 'Three houses’ worth of reed and poles were dragged clear to starve it. It stopped there.', lose: { timber: 0.2 }, days: 0.2, sky: 'fire' }],
      },
    ],
  },
  {
    id: 'hill-raiders', kind: 'trouble', name: 'Raiders from the Hills', emblem: 'spear', looms: true, rest: 7,
    text: 'Smoke on the northern ridge, and then men on the ridge itself. Raiders from the hills are coming down to take what the harvest left.',
    when: { people: 16 },
    braved: { timber: 0.1 },
    options: [
      {
        label: 'Call out the levy',
        judge: { aspects: ['might'], techs: ['levy', 'shields', 'watch'], buildings: ['wall'], marks: [4, 9] },
        outcomes: [
          { text: 'No watch had been set, and no wall stood to slow them. They took the grain, burned the nearer fields and were gone by dawn.', lose: { food: 0.3, timber: 0.15 }, people: -0.08, mods: { growth: -0.3 }, days: 2 },
          { text: 'The levy met them late and held the lane, but the outlying farms had already been stripped.', lose: { food: 0.1 }, people: -0.03 },
          { text: 'The watch saw the smoke early. The levy met the raiders at the ford with shields and slings, and they went back with their wounded.', gain: { favour: 0.08 } },
        ],
      },
      {
        label: 'Pay them to go',
        outcomes: [{ text: 'A fifth of the granary was carried out to the ridge and left on the road. The raiders took it and did not come down.', lose: { food: 0.18, timber: 0.08 } }],
      },
    ],
  },
  {
    id: 'lion-at-the-folds', kind: 'trouble', name: 'A Lion at the Folds', emblem: 'beast', looms: true, rest: 6,
    text: 'A lion has been taking sheep from the hill folds, and last night it killed a shepherd’s dog at his door. The herders are afraid to take the flocks out.',
    when: { people: 12 },
    braved: { food: 0.1 },
    options: [
      {
        label: 'Hunt it down',
        judge: { aspects: ['plenty'], techs: ['herding', 'slings', 'watch'], marks: [3, 8] },
        outcomes: [
          { text: 'The folds were open thorn and a few poles. Two shepherds were killed and half the flock was lost before it moved on.', lose: { food: 0.25 }, people: -0.05, days: 1, mods: { output: { farm: -0.15 } } },
          { text: 'The herders drove the flocks down at night and lost a score of sheep, but the lion went north.', lose: { food: 0.08 } },
          { text: 'Thorn hedges, fires at night and slingers on the ridge. The lion was driven off, and its pelt hangs in the shrine.', gain: { favour: 0.08 } },
        ],
      },
      {
        label: 'Keep the flocks in',
        outcomes: [{ text: 'The sheep stayed in the folds eating stored fodder, and the shepherds slept lightly. The lion went elsewhere in the end.', lose: { food: 0.14 } }],
      },
    ],
  },
  {
    id: 'feud-of-the-families', kind: 'trouble', name: 'Two Houses at Odds', emblem: 'quarrel', looms: true, rest: 7,
    text: 'Two of the great families have stopped speaking, and their sons now carry cudgels to the fields. Each says the other moved a boundary stone.',
    when: { people: 20 },
    braved: { favour: 0.1 },
    options: [
      {
        label: 'Bring them to the elders',
        judge: { aspects: ['order'], techs: ['council', 'law', 'envoys'], marks: [4, 9] },
        outcomes: [
          { text: 'There was no council to hear them and no law to appeal to. The feud spilled into the lanes, two houses burned and two men were killed.', lose: { food: 0.2, brick: 0.1 }, people: -0.06, mods: { growth: -0.2 }, days: 2 },
          { text: 'The elders could only keep the families apart. The stone was set back and the matter was not forgotten.', lose: { food: 0.08 } },
          { text: 'The elders heard both sides under the law. The stone was set and sworn on, and the families ate together at the end of the day.', gain: { favour: 0.08 } },
        ],
      },
      {
        label: 'Pay both families off',
        outcomes: [{ text: 'Each family was given grain and a promise, and each was quiet for a season. Everyone knew what it had cost.', lose: { food: 0.14, brick: 0.06 } }],
      },
    ],
  },
  {
    id: 'row-comes-down', kind: 'trouble', name: 'The Row Comes Down', emblem: 'builder', looms: true, rest: 6,
    text: 'A roof beam gave way in the night, and four houses in a row came down one after another. The dust is still rising.',
    when: { buildings: { house: 1 } },
    braved: { brick: 0.1 },
    options: [
      {
        label: 'Clear the rubble',
        judge: { aspects: ['craft'], techs: ['carpentry', 'mudbrick', 'fired'], marks: [4, 9] },
        outcomes: [
          { text: 'The beams were green and the joints rotten. The whole row had to be pulled down, and the people in it were hurt.', lose: { timber: 0.25, brick: 0.15 }, people: -0.05, mods: { buildSpeed: -0.2 }, days: 1 },
          { text: 'Only the worst of the beams were bad. The carpenters replaced them, and the damage stopped at two houses.', lose: { timber: 0.1 } },
          { text: 'Seasoned timber and cut joints held the roofs up. The carpenters found the one bad beam and learned from it.', knowledge: 0.8 },
        ],
      },
      {
        label: 'Prop up the whole row',
        outcomes: [{ text: 'Every house on the lane was propped with timber, at the cost of what had been laid up for building.', lose: { timber: 0.18 } }],
      },
    ],
  },
  {
    id: 'false-weights', kind: 'trouble', name: 'Short Measure', emblem: 'merchant', looms: true, rest: 7,
    text: 'A trader has sworn at the landing that the city’s grain measure is short, and others have taken up the cry. Boats are leaving without unloading.',
    when: { buildings: { market: 1 } },
    braved: { favour: 0.1 },
    options: [
      {
        label: 'Open the measures to all',
        judge: { aspects: ['trade'], techs: ['weights', 'barter', 'marketday'], buildings: ['market'], marks: [4, 9] },
        outcomes: [
          { text: 'No one could prove the measure true or false. The boats went elsewhere, and the market stood empty for days.', lose: { food: 0.15, timber: 0.1 }, mods: { barter: -0.1 }, days: 2 },
          { text: 'The measure was found a little short, and the market gave something back to quiet the traders.', lose: { timber: 0.08 }, mods: { barter: -0.05 }, days: 1 },
          { text: 'The measure was checked against standard weights before the whole landing. It was true, and the trader paid for the insult.', gain: { timber: 0.05, favour: 0.05 } },
        ],
      },
      {
        label: 'Pay them off',
        outcomes: [{ text: 'The traders were given timber to forget it. Some of them said afterward that they had been right.', lose: { timber: 0.15 } }],
      },
    ],
  },
  {
    id: 'bad-omen', kind: 'trouble', name: 'A Bad Omen', emblem: 'omen', looms: true, rest: 7,
    text: 'A two-headed lamb was born in the shrine fold, and a grey bird sat on the roof all night. People are afraid to leave their houses.',
    when: { people: 18 },
    braved: { favour: 0.1 },
    options: [
      {
        label: 'Have the priests answer',
        judge: { aspects: ['faith'], techs: ['omens', 'offerings', 'burial'], buildings: ['shrine'], marks: [4, 9] },
        outcomes: [
          { text: 'The shrine had no answer, and fear did the rest. Families left in the night, and the fields were unwatched.', lose: { food: 0.1, favour: 0.25 }, people: -0.08, mods: { growth: -0.4 }, days: 2 },
          { text: 'The priests called it a warning and ordered rites. People stayed, though they did not sleep well.', lose: { favour: 0.1 }, mods: { growth: -0.15 }, days: 1 },
          { text: 'The priests read the omen the other way and offered the lamb at dawn. The city took heart and went back to its work.', gain: { favour: 0.1 } },
        ],
      },
      {
        label: 'Offer the best sheep',
        outcomes: [{ text: 'A dozen sheep were given to the gods, and the fear passed. The flocks are thinner for it.', lose: { food: 0.16 } }],
      },
    ],
  },
];
