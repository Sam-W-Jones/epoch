import type { CardDef } from '../../../cards/types';

/** Windfalls: good luck that is there for the taking, if the city is fit to take it. */
export const WINDFALLS: readonly CardDef[] = [
  {
    id: 'bumper-catch', kind: 'windfall', name: 'The Carp Are Running', emblem: 'fish',
    text: 'The river is thick with carp going upstream. The nets cannot be emptied fast enough.',
    when: { buildings: { fishery: 1 } },
    options: [{
      label: 'Save what can be saved',
      judge: { aspects: ['plenty'], techs: ['weirs', 'pottery', 'salting'], marks: [4, 9] },
      outcomes: [
        { text: 'Everyone ate fish for two days. The rest spoiled on the bank.', gain: { food: 0.15 } },
        { text: 'Racks went up along the whole bank, and most of the catch was dried.', gain: { food: 0.3 } },
        { text: 'Smoked, salted and sealed in jars. The city will be eating this catch at midwinter.', gain: { food: 0.45 }, mods: { eat: -0.1 }, days: 2 },
      ],
    }],
  },
  {
    id: 'green-stone', kind: 'windfall', name: 'Green Stone in the Gully', emblem: 'ore',
    text: 'Prospectors from the hills have found green stone in a dry gully half a day away, and say it will melt to copper. They have come to ask who will dig it.',
    options: [{
      label: 'Send a digging party',
      judge: { aspects: ['craft'], techs: ['copper', 'moulds', 'carpentry'], marks: [3, 8] },
      outcomes: [
        { text: 'The ore was dug and carried home, but nobody knew how to smelt it. Most of it lay in a heap until the rains.', knowledge: 0.8 },
        { text: 'The first smelting gave a lump of poor copper. The smiths knew now what the ore looked like and where to dig.', knowledge: 1.6 },
        { text: 'Moulds were ready and the fire was hot. The first ingots were poured the same week, and the smiths came back for more.', knowledge: 2.5, gain: { timber: 0.1 }, mods: { knowledgePct: 0.2 }, days: 2 },
      ],
    }],
  },
  {
    id: 'unclaimed-grove', kind: 'windfall', name: 'An Unclaimed Grove', emblem: 'tree',
    text: 'A stand of tall poplar has been found in a fold of the river, with no village’s mark on it. Whoever fells it first will own it.',
    options: [{
      label: 'Stake the claim',
      judge: { aspects: ['order'], techs: ['law', 'tokens', 'council'], marks: [3, 7] },
      outcomes: [
        { text: 'Three households cut it for themselves before the elders were told. What came to the city was the smaller share.', gain: { timber: 0.15 } },
        { text: 'The elders set marks on the best trunks and sent crews to cut them.', gain: { timber: 0.3 } },
        { text: 'A clay tally was set up on the spot, naming the city as owner, and the neighbours respected it. The whole grove came home.', gain: { timber: 0.5 } },
      ],
    }],
  },
  {
    id: 'wild-herd', kind: 'windfall', name: 'Asses at the River', emblem: 'beast',
    text: 'A herd of wild asses and gazelle has come down to the river to drink, a day’s walk from the walls. The hunters want to go out at once.',
    options: [{
      label: 'Send out the hunters',
      judge: { aspects: ['might'], techs: ['slings', 'levy', 'watch'], marks: [3, 7] },
      outcomes: [
        { text: 'The hunters went out in ones and twos and scattered the herd. A few animals were taken.', gain: { food: 0.15 } },
        { text: 'Slingers on the flanks turned the herd into the gully, and the meat was carried home on poles.', gain: { food: 0.3 } },
        { text: 'The levy drove the herd into a pen of thorn and poles. Meat, hides and live animals for the folds came home together.', gain: { food: 0.45 }, mods: { growth: 0.15 }, days: 2 },
      ],
    }],
  },
  {
    id: 'bumper-harvest', kind: 'windfall', name: 'A Year of Plenty', emblem: 'grain',
    text: 'The barley stood higher than a man this year, and the ears are heavy. The threshing floors cannot hold it all.',
    options: [{
      label: 'Bring it all in',
      judge: { aspects: ['plenty'], techs: ['granaries', 'pottery', 'brewing'], buildings: ['storehouse'], marks: [4, 9] },
      outcomes: [
        { text: 'There was nowhere to put it. Half the crop stood in the open and was ruined by the first damp.', gain: { food: 0.15 } },
        { text: 'The storehouse was filled, and the surplus was stacked under mats along the lane.', gain: { food: 0.35 } },
        { text: 'Granaries, jars and a storehouse with room to spare. Nothing was wasted, and the city feasted on the best of it.', gain: { food: 0.5 }, mods: { eat: -0.1 }, days: 2, sky: 'festival' },
      ],
    }],
  },
  {
    id: 'wreck-on-the-bank', kind: 'windfall', name: 'A Wreck on the Bank', emblem: 'boat',
    text: 'A trader’s boat lies broken on the bank, its cargo spilled among the reeds. Its crew are drowned or gone, and the whole village has come to look.',
    options: [{
      label: 'Claim the wreck',
      judge: { aspects: ['order'], techs: ['law', 'council', 'tokens'], marks: [3, 7] },
      outcomes: [
        { text: 'Everyone took what they could carry before the elders arrived. Little reached the city’s stores.', gain: { timber: 0.1 } },
        { text: 'The elders had the cargo carried to the square and shared it out by household.', gain: { timber: 0.2, brick: 0.1 } },
        { text: 'Every piece was tallied. The crew’s kin were found and given their share, and the rest was divided. The city’s name for fairness went down the river.', gain: { timber: 0.3, brick: 0.2, favour: 0.1 } },
      ],
    }],
  },
  {
    id: 'sealed-jars', kind: 'windfall', name: 'Jars Under the Footings', emblem: 'jar', rest: 8,
    text: 'Diggers cutting a new foundation have struck a sealed jar, and then a dozen more. The cache is older than the city, and nobody knows whose it was.',
    when: { epoch: [2, 2], techs: ['pits'] },
    options: [{
      label: 'Open the jars',
      judge: { aspects: ['works'], techs: ['pits', 'paved', 'mound'], marks: [7, 13] },
      outcomes: [
        { text: 'The jars cracked as they were raised. Most of what they held was dust, and what was not went to the shrine.', gain: { favour: 0.1 } },
        { text: 'Seals, beads and a little grain, kept dry by pitch. The priests asked to be shown each piece.', gain: { brick: 0.15, favour: 0.15 } },
        { text: 'The diggers knew how to lift a pit without breaking it. Tablets, ingots and sealed grain were laid out in the square, and a scribe sat down to read them.', gain: { brick: 0.25, favour: 0.25 }, knowledge: 2.5 },
      ],
    }],
  },
  {
    id: 'bees-in-the-willow', kind: 'windfall', name: 'Bees in the Willow', emblem: 'tree',
    text: 'A swarm of bees has settled in the hollow of an old willow by the canal. Honey is a rare thing, and half the children have been stung already.',
    options: [{
      label: 'Take the hive',
      judge: { aspects: ['plenty'], techs: ['orchards', 'pottery', 'herding'], marks: [3, 8] },
      outcomes: [
        { text: 'The bees were smoked out badly, and most of the honey was lost in the fire. A few combs were saved.', gain: { food: 0.08 } },
        { text: 'The hive was taken with smoke and a jar. The honey was shared among the households.', gain: { food: 0.2 } },
        { text: 'The swarm was moved into a jar and set among the fruit trees. The honey was sweet, and the blossom set better the next spring.', gain: { food: 0.25, favour: 0.1 }, mods: { output: { farm: 0.15 } }, days: 2 },
      ],
    }],
  },
];
