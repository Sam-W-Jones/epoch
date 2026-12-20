import type { CardDef } from '../../../cards/types';

/**
 * Troubles. Every one of them looms: passed over, it comes anyway two dawns
 * later. Faced by choice it pays a little on top (`braved`). How bad it is
 * depends on what the city has made of itself.
 */
export const TROUBLES: readonly CardDef[] = [
  {
    id: 'burning-fever', kind: 'trouble', name: 'The Burning Fever', emblem: 'sickness', looms: true, rest: 7,
    text: 'A fever is going from house to house. It starts with a headache, and the very young and the very old die of it first.',
    when: { people: 14 },
    braved: { favour: 0.15 },
    options: [{
      label: 'Tend the sick',
      judge: { aspects: ['faith'], techs: ['springs', 'offerings'], marks: [3, 8] },
      outcomes: [
        { text: 'It went through every house. The dead were buried in haste, and families took their boats and left.', people: -0.18, mods: { growth: -0.5 }, days: 2 },
        { text: 'A hard month. Some died who need not have, and the ships kept out of the bay.', people: -0.07, mods: { growth: -0.25 }, days: 1 },
        { text: 'Clean water, careful tending and the proper rites. Nobody died who was not already dying.', gain: { favour: 0.1 } },
      ],
    }],
  },
  {
    id: 'fire-in-the-lanes', kind: 'trouble', name: 'Fire in the Lanes', emblem: 'fire', looms: true, rest: 7,
    text: 'A cooking fire has caught a thatched roof, and the wind is carrying it up the steep lane from house to house.',
    when: { buildings: { house: 1 } },
    braved: { favour: 0.1 },
    options: [
      {
        label: 'Fight it with water',
        judge: { aspects: ['works'], techs: ['springs', 'cisterns', 'quarrying'], marks: [4, 9] },
        outcomes: [
          { text: 'There was no water near enough. A whole lane burned, with everything stored in it.', lose: { timber: 0.3, food: 0.15 }, people: -0.05, days: 0.4, sky: 'fire' },
          { text: 'It took two houses before the buckets got ahead of it.', lose: { timber: 0.15 }, days: 0.3, sky: 'fire' },
          { text: 'A chain of buckets from the spring house had it out before it crossed the lane. Stone does not burn.', days: 0.2, sky: 'fire' },
        ],
      },
      {
        label: 'Pull down the next row',
        outcomes: [{ text: 'Three roofs were dragged clear to starve it, and the fire stopped at the gap.', lose: { timber: 0.2 }, days: 0.2, sky: 'fire' }],
      },
    ],
  },
  {
    id: 'sails-off-the-headland', kind: 'trouble', name: 'Sails off the Headland', emblem: 'spear', looms: true, rest: 7,
    text: 'The lookouts on the headland have counted five dark sails coming in from the open sea. They are not flying a trader’s colours.',
    when: { people: 16 },
    braved: { timber: 0.1 },
    options: [
      {
        label: 'Call out the levy',
        judge: { aspects: ['might'], techs: ['levy', 'watch', 'shields'], buildings: ['wall'], marks: [4, 9] },
        outcomes: [
          { text: 'The beach was open and the watch asleep. The raiders took grain and boats, burned the net sheds and were gone by dawn.', lose: { food: 0.3, timber: 0.15 }, people: -0.08, mods: { growth: -0.3 }, days: 2 },
          { text: 'The levy met them late and held the quay, but the outlying farms had already been stripped.', lose: { food: 0.1 }, people: -0.03 },
          { text: 'The lookouts gave the word in good time. The levy met the boats at the water’s edge with shields and slings, and they stood off.', gain: { favour: 0.08 } },
        ],
      },
      {
        label: 'Send gifts out to them',
        outcomes: [{ text: 'A fifth of the stores was loaded in a boat and rowed out to the strangers. They took it and did not land.', lose: { food: 0.18, timber: 0.08 } }],
      },
    ],
  },
  {
    id: 'boar-on-the-terraces', kind: 'trouble', name: 'The Boar on the Terraces', emblem: 'beast', looms: true, rest: 6,
    text: 'A huge boar has been rooting up the terraces by night, and last night it gored a dog at its master’s door. The farmers are afraid to go out at dusk.',
    when: { people: 12 },
    braved: { food: 0.1 },
    options: [
      {
        label: 'Hunt it down',
        judge: { aspects: ['might'], techs: ['levy', 'slings'], marks: [3, 7] },
        outcomes: [
          { text: 'The hunters scattered in the scrub. Two were gored and the terraces were churned to mud before it moved on.', lose: { food: 0.25 }, people: -0.05, days: 1, mods: { output: { farm: -0.15 } } },
          { text: 'The hunters drove the boar from the terraces at night, but it took a score of vines and a fence with it.', lose: { food: 0.08 } },
          { text: 'Nets, dogs and slingers on the ridge. The boar was run to ground, and its tusks hang in the shrine.', gain: { favour: 0.08 } },
        ],
      },
      {
        label: 'Fence the terraces',
        outcomes: [{ text: 'Thorn and stakes went round every terrace, and the farmers slept lightly. The boar went elsewhere in the end.', lose: { timber: 0.14 } }],
      },
    ],
  },
  {
    id: 'two-families-at-odds', kind: 'trouble', name: 'Two Families at Odds', emblem: 'quarrel', looms: true, rest: 7,
    text: 'Two of the great families have stopped speaking, and their sons carry clubs to the fields. Each says the other has cut into a grove.',
    when: { people: 20 },
    braved: { favour: 0.1 },
    options: [
      {
        label: 'Bring them to the assembly',
        judge: { aspects: ['order'], techs: ['assembly', 'law'], marks: [4, 9] },
        outcomes: [
          { text: 'There was no assembly to hear them and no law to appeal to. The feud spilled into the lanes, two houses burned and two men were killed.', lose: { food: 0.2, brick: 0.1 }, people: -0.06, mods: { growth: -0.2 }, days: 2 },
          { text: 'The elders could only keep the families apart. The grove was marked, and the matter was not forgotten.', lose: { food: 0.08 } },
          { text: 'The assembly heard both sides under the old custom. The boundary was sworn on, and the families ate together at the end of the day.', gain: { favour: 0.08 } },
        ],
      },
      {
        label: 'Pay both families off',
        outcomes: [{ text: 'Each family was given oil and a promise, and each was quiet for a season. Everyone knew what it had cost.', lose: { food: 0.14, brick: 0.06 } }],
      },
    ],
  },
  {
    id: 'terrace-wall-slips', kind: 'trouble', name: 'The Terrace Wall Slips', emblem: 'builder', looms: true, rest: 6,
    text: 'After the rain, a terrace wall gave way in the night and took the one below it. Two houses on the slope are leaning.',
    when: { buildings: { house: 1 } },
    braved: { brick: 0.1 },
    options: [
      {
        label: 'Shore up the slope',
        judge: { aspects: ['craft'], techs: ['quarrying', 'wedges'], marks: [4, 9] },
        outcomes: [
          { text: 'The wall was badly laid and the fill was soft. The whole slope slid, and the people under it were hurt.', lose: { timber: 0.25, brick: 0.15 }, people: -0.05, mods: { buildSpeed: -0.2 }, days: 1 },
          { text: 'Only the worst of the stones had moved. The masons rebuilt the lower wall, and the damage stopped at two houses.', lose: { timber: 0.1 } },
          { text: 'Dry stone, tight-fitted and drained, held the slope. The masons found the one bad course and learned from it.', knowledge: 0.8 },
        ],
      },
      {
        label: 'Pull the houses down',
        outcomes: [{ text: 'The leaning houses were taken down stone by stone, and the families lodged with their neighbours.', lose: { brick: 0.12 } }],
      },
    ],
  },
  {
    id: 'fever-ship', kind: 'trouble', name: 'The Fever Ship', emblem: 'boat', looms: true, rest: 7,
    text: 'A trading ship has anchored in the bay with no one on deck. A boy on the beach says they are all sick, and his father has gone aboard.',
    when: { techs: ['longboats'] },
    braved: { favour: 0.1 },
    options: [
      {
        label: 'Keep the ship out',
        judge: { aspects: ['order'], techs: ['watch', 'assembly'], marks: [4, 9] },
        outcomes: [
          { text: 'The ship was boarded by the curious, and the fever came ashore with them. A tenth of the town was down within a week.', lose: { food: 0.15 }, people: -0.1, mods: { growth: -0.4 }, days: 2 },
          { text: 'The ship was turned away too late. A few houses were stricken before it passed.', lose: { food: 0.08 }, people: -0.03 },
          { text: 'The watch rowed out, set a fire on the beach and told the ship to go. The sick were landed on a far rock and tended from a distance.', gain: { favour: 0.08 } },
        ],
      },
      {
        label: 'Tow them off with water',
        outcomes: [{ text: 'Water jars were floated out on a rope and the ship was towed beyond the point. The town paid in grain and in worry.', lose: { food: 0.1 } }],
      },
    ],
  },
  {
    id: 'olive-scale', kind: 'trouble', name: 'The Blight on the Olives', emblem: 'olive', looms: true, rest: 7,
    text: 'Black crust is spreading on the leaves of the olive trees, and the fruit is falling small and hard. The old growers have not seen it before.',
    when: { techs: ['olives'] },
    braved: { food: 0.1 },
    options: [
      {
        label: 'Prune and burn',
        judge: { aspects: ['plenty'], techs: ['olives', 'terraces', 'tools'], marks: [3, 8] },
        outcomes: [
          { text: 'The blight went from tree to tree. Half the groves were cut down, and the oil jars stand empty.', lose: { food: 0.25 }, mods: { output: { farm: -0.3 } }, days: 2 },
          { text: 'The worst groves were cut and burned, and the rest were washed. A season of oil was lost.', lose: { food: 0.12 }, mods: { output: { farm: -0.1 } }, days: 1 },
          { text: 'The sick branches were cut at the first sign and burned on the beach. The groves were saved, and the growers kept the fire lit for a week.' },
        ],
      },
      {
        label: 'Pray for the trees',
        outcomes: [{ text: 'The shrine held a rite among the trees. Some leaves greened again, and the rest fell.', lose: { food: 0.12 } }],
      },
    ],
  },
  {
    id: 'damp-in-the-jars', kind: 'trouble', name: 'Damp in the Jars', emblem: 'jar', looms: true, rest: 6,
    text: 'The storehouse smells sour. Damp has crept up through the floor, and the grain in the lower jars has begun to heat.',
    when: { buildings: { storehouse: 1 } },
    braved: { timber: 0.1 },
    options: [{
      label: 'Move the jars to dry floor',
      judge: { aspects: ['works'], techs: ['pithoi', 'cisterns', 'quarrying'], buildings: ['storehouse'], marks: [4, 9] },
      outcomes: [
        { text: 'The jars cracked as they were moved. The grain was spoiled, and the storehouse was empty by the new moon.', lose: { food: 0.28 }, mods: { eat: 0.05 }, days: 2 },
        { text: 'The upper jars were saved. The lower ones were thrown out for the pigs.', lose: { food: 0.12 } },
        { text: 'Stone floors and raised stands kept every jar dry. A few were opened to see, and the grain was sweet.' },
      ],
    }],
  },
];
