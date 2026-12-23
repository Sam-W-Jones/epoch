import type { CardDef } from '../../../cards/types';

/**
 * Visitors: people who come up the river or down the road with something to
 * offer. Most want something for it.
 */
export const VISITORS: readonly CardDef[] = [
  {
    id: 'cedar-rafts', kind: 'visitor', name: 'Rafts of Cedar', emblem: 'boat',
    text: 'Men from upriver have floated a raft of cedar logs down to the landing. They want grain for it, and they are in no hurry to leave.',
    options: [
      {
        label: 'Buy the cedar', price: { food: 0.2 },
        judge: { aspects: ['trade'], techs: ['barter', 'boats'], buildings: ['market'], marks: [3, 7] },
        outcomes: [
          { text: 'They drove a hard bargain, and took the best of the grain.', gain: { timber: 0.25 } },
          { text: 'A fair price was struck on the bank, and the logs were hauled up the same day.', gain: { timber: 0.4 } },
          { text: 'The market set the price. The whole raft changed hands, ropes and all.', gain: { timber: 0.6 } },
        ],
      },
      {
        label: 'Hire them as builders', price: { food: 0.12 },
        outcomes: [{ text: 'The raftsmen stayed two days and worked for their keep. They know how to raise a roof.', mods: { buildSpeed: 0.3 }, days: 2, sky: 'visitors' }],
      },
    ],
  },
  {
    id: 'pilgrims', kind: 'visitor', name: 'Pilgrims on the Road', emblem: 'pilgrim',
    text: 'A file of pilgrims is crossing the valley to a shrine in the hills. They ask for a night under a roof, and will pray wherever they are fed.',
    when: { buildings: { shrine: 1 } },
    options: [{
      label: 'Feed them', price: { food: 0.1 },
      judge: { aspects: ['faith'], techs: ['festivals', 'offerings'], buildings: ['shrine'], marks: [4, 9] },
      outcomes: [
        { text: 'They ate, prayed briefly and were gone at first light.', gain: { favour: 0.2 } },
        { text: 'They sang at the shrine until midnight, and spoke well of the city on the road.', gain: { favour: 0.4 }, mods: { growth: 0.15 }, days: 1, sky: 'visitors' },
        { text: 'They found a shrine worth stopping for. Some of them never went on to the hills.', gain: { favour: 0.6 }, people: 0.06, days: 1, sky: 'visitors' },
      ],
    }],
  },
  {
    id: 'wandering-sage', kind: 'visitor', name: 'A Wandering Sage', emblem: 'sage',
    text: 'An old man with a bag of clay tokens has sat down in the square and begun teaching the children to count.',
    options: [{
      label: 'Sit him with the elders',
      judge: { aspects: ['order'], techs: ['council', 'tokens'], marks: [3, 7] },
      outcomes: [
        { text: 'He talked for an evening. Nobody could follow him, but nobody forgot it.', knowledge: 0.8 },
        { text: 'The elders kept him three days and had him go through it all twice.', knowledge: 1.6 },
        { text: 'The council understood him at once, and set its own counters beside his. He left a pupil behind.', knowledge: 2.5, mods: { knowledgePct: 0.2 }, days: 2 },
      ],
    }],
  },
  {
    id: 'tin-from-the-east', kind: 'visitor', name: 'Tin from the East', emblem: 'merchant',
    text: 'A merchant from beyond the mountains has come with ingots of tin wrapped in rushes. Without tin, copper stays soft and no smith can make bronze.',
    when: { epoch: [2, 2], techs: ['copper'] },
    options: [
      {
        label: 'Buy his tin', price: { brick: 0.15 },
        judge: { aspects: ['trade'], techs: ['bronze', 'weights', 'seals'], marks: [7, 13] },
        outcomes: [
          { text: 'He knew the city had no scales of its own and named his price. Little tin was bought, and the smiths grumbled.', knowledge: 0.8 },
          { text: 'The tin was weighed against barley on a borrowed balance, and the smiths set to work the same night.', knowledge: 1.6 },
          { text: 'Sealed lots, honest weights and a clay tablet to record them. He promised to come every year, and the smiths learned fast.', knowledge: 2.5, mods: { knowledgePct: 0.2 }, days: 2 },
        ],
      },
      {
        label: 'Sell him grain', price: { food: 0.15 },
        outcomes: [{ text: 'He had been on the road a long time and was glad of bread. He paid in cedar beams he had no use for.', gain: { timber: 0.35 } }],
      },
    ],
  },
  {
    id: 'dyers-bales', kind: 'visitor', name: 'The Dyer’s Bales', emblem: 'merchant', rest: 7,
    text: 'A dyer from the coast has brought cloth the colour of ripe pomegranates, and a sealed pot of the dye that made it. The shrine has already sent to ask the price.',
    when: { epoch: [2, 2], techs: ['weaving'] },
    options: [
      {
        label: 'Buy cloth for the shrine', price: { timber: 0.1 },
        judge: { aspects: ['faith'], techs: ['offerings', 'festivals', 'priesthood'], marks: [7, 13] },
        outcomes: [
          { text: 'The cloth was bright, but the priests could not agree where it was to hang. It lay folded in the shrine.', gain: { favour: 0.1 } },
          { text: 'The shrine was hung with red, and for a week people came to look.', gain: { favour: 0.25 } },
          { text: 'The priests wore it at the festival, and strangers walked a day to see the procession.', gain: { favour: 0.4 }, mods: { growth: 0.2 }, days: 2, sky: 'festival' },
        ],
      },
      {
        label: 'Have him teach the weavers', price: { food: 0.1 },
        judge: { aspects: ['craft'], techs: ['weaving', 'dye'], marks: [7, 13] },
        outcomes: [
          { text: 'The weavers had never boiled a thread. Most of the dye was wasted, though they learned from it.', knowledge: 0.8 },
          { text: 'He showed them the mordant and the vat, and they went away with the method written in their heads.', knowledge: 1.6 },
          { text: 'The weavers took to it at once and improved on it before he left. He admitted he had not thought of that.', knowledge: 2.5, mods: { knowledgePct: 0.15 }, days: 2 },
        ],
      },
    ],
  },
  {
    id: 'envoys-of-the-lower-city', kind: 'visitor', name: 'Envoys from Downriver', emblem: 'stranger', rest: 7,
    text: 'Envoys from a city downriver have come with a clay tablet and an escort. They want terms for the road, the boats and the grazing between the two cities.',
    when: { epoch: [2, 2], techs: ['writing'] },
    options: [
      {
        label: 'Hear them in council',
        judge: { aspects: ['order'], techs: ['envoys', 'writing', 'kingship'], marks: [7, 13] },
        outcomes: [
          { text: 'The tablet was read aloud twice and understood differently each time. A few gifts changed hands and nothing was agreed.', gain: { brick: 0.1 } },
          { text: 'Terms were reached on the road and the grazing, and sealed with the exchange of gifts.', gain: { timber: 0.2, brick: 0.15 } },
          { text: 'The city’s scribes drew up the treaty themselves, and the envoys carried copies away. Caravans began using the road at once.', gain: { timber: 0.3, brick: 0.3 }, mods: { barter: 0.1 }, days: 3, sky: 'visitors' },
        ],
      },
      {
        label: 'Trade scribes for a season', price: { food: 0.12 },
        outcomes: [{ text: 'Two of their scribes stayed to teach, and two of the city’s went down to learn. Both sides came back wiser.', knowledge: 1.5, mods: { knowledgePct: 0.15 }, days: 2 }],
      },
    ],
  },
  {
    id: 'donkey-train', kind: 'visitor', name: 'A String of Donkeys', emblem: 'caravan',
    text: 'A string of forty donkeys has halted at the edge of the fields. The drovers want fodder and a place to sell, and they have come a long way for it.',
    options: [
      {
        label: 'Open the market ground',
        judge: { aspects: ['trade'], techs: ['donkeys', 'traders', 'marketday'], buildings: ['market'], marks: [3, 8] },
        outcomes: [
          { text: 'There was no ground set apart and no one to keep order. They sold a little from their packs and moved on.', gain: { food: 0.1 } },
          { text: 'A fair was held in the lane, and the drovers left lighter than they came.', gain: { timber: 0.15, brick: 0.15 } },
          { text: 'The market took them in, and every stall did business. The drovers promised to send word of the city down the road.', gain: { timber: 0.25, brick: 0.2, food: 0.15 }, mods: { barter: 0.1 }, days: 2, sky: 'visitors' },
        ],
      },
      {
        label: 'Hire them for the sheaves', price: { food: 0.1 },
        outcomes: [{ text: 'The donkeys carried the barley in from the far fields in two days, and the drovers went off with their pay.', mods: { output: { farm: 0.2 } }, days: 2 }],
      },
    ],
  },
  {
    id: 'master-builder', kind: 'visitor', name: 'A Master Builder', emblem: 'builder', rest: 7,
    text: 'A master builder with a gang of twelve has walked up from the south, looking for a city to build for. He will start on the first lot he is shown.',
    options: [
      {
        label: 'Show him the lots', price: { brick: 0.15 },
        judge: { aspects: ['works'], techs: ['mudbrick', 'fired', 'courtyard'], marks: [3, 8] },
        outcomes: [
          { text: 'He looked at the lots, shook his head at the footings and spent his time putting them right.', mods: { buildSpeed: 0.1 }, days: 2, sky: 'visitors' },
          { text: 'He laid out the street lines with a cord, and the crews built straighter and faster for his teaching.', mods: { buildSpeed: 0.2 }, days: 2, sky: 'visitors' },
          { text: 'He found the city already built to his own taste. His men worked beside the crews, and nothing was done twice.', mods: { buildSpeed: 0.3, cost: -0.1 }, days: 2, sky: 'visitors' },
        ],
      },
      {
        label: 'Set him to the walls', price: { timber: 0.12 },
        outcomes: [{ text: 'He took the wall for his own work, and the masons who followed him cut their prices for the pleasure of it.', mods: { costOf: { wall: -0.3 } }, days: 3 }],
      },
    ],
  },
  {
    id: 'herders-from-the-hills', kind: 'visitor', name: 'Herders from the Hills', emblem: 'beast',
    text: 'Herders have come down from the hills with their flocks, driven by the cold. They ask for grazing on the stubble and will pay in what they have.',
    options: [
      {
        label: 'Trade for sheep', price: { timber: 0.12 },
        judge: { aspects: ['plenty'], techs: ['herding', 'sowing'], marks: [3, 7] },
        outcomes: [
          { text: 'The city knew too little of flocks to judge a ewe. A few poor sheep were bought and some died.', gain: { food: 0.15 } },
          { text: 'The best ewes were picked out and the rest left to the herders. The city’s flocks are the better for it.', gain: { food: 0.3 } },
          { text: 'Rams and ewes were chosen with care, and the folds were ready. The herders left a lamb for every family that fed them.', gain: { food: 0.45 }, mods: { growth: 0.15 }, days: 2 },
        ],
      },
      {
        label: 'Fold them on the stubble',
        outcomes: [{ text: 'Their flocks dunged the fallow from end to end. The herders left at the thaw and the barley came up thick.', mods: { output: { farm: 0.15 } }, days: 2 }],
      },
    ],
  },
  {
    id: 'the-singer', kind: 'visitor', name: 'A Singer at the Gate', emblem: 'feast',
    text: 'A singer has come with a reed pipe and a tale that takes three nights to tell. Already the children are sitting outside the gate.',
    options: [
      {
        label: 'Hold an evening', price: { food: 0.08 },
        judge: { aspects: ['faith'], techs: ['epics', 'festivals'], marks: [3, 7] },
        outcomes: [
          { text: 'A small crowd listened, and many went home before the end. The story was long and the city had no habit of listening.', gain: { favour: 0.1 } },
          { text: 'The whole square heard the tale, and the singer was fed three nights running.', gain: { favour: 0.25 } },
          { text: 'The city knew the old stories and cried out at the best parts. The singer stayed a week, and visitors came for the last night.', gain: { favour: 0.4 }, mods: { growth: 0.15 }, days: 1, sky: 'festival' },
        ],
      },
      {
        label: 'Have the elders learn it',
        outcomes: [{ text: 'The elders sat through all three nights and could say the story back, which is how a city begins to have a past.', knowledge: 0.8 }],
      },
    ],
  },
  {
    id: 'herb-woman', kind: 'visitor', name: 'A Woman Who Heals', emblem: 'sickness', rest: 7,
    text: 'A woman who knows herbs and the setting of bones has come with her son, asking only a corner of a house. The sick have already found her.',
    options: [
      {
        label: 'Give her a house', price: { timber: 0.06 },
        judge: { aspects: ['works'], techs: ['wells', 'pits'], marks: [3, 7] },
        outcomes: [
          { text: 'The house was damp and the water was foul. She treated what she could, and went on with her son in the spring.', people: 0.03 },
          { text: 'She settled in a dry house by the well, and the old and the new-born did better for it.', people: 0.05, mods: { growth: 0.15 }, days: 2 },
          { text: 'A clean well and a dry house were all she asked. Women came from three villages to her door, and some stayed.', people: 0.08, mods: { growth: 0.25 }, days: 2 },
        ],
      },
      {
        label: 'Learn from her', price: { food: 0.08 },
        outcomes: [{ text: 'She named every herb in the marsh and what each was good for. The wise women of the city wrote nothing, but remembered everything.', knowledge: 1.5 }],
      },
    ],
  },
  {
    id: 'potter-and-kiln', kind: 'visitor', name: 'The Potter’s Kiln', emblem: 'jar',
    text: 'A potter has built a kiln by the road that burns hotter than any in the valley, and his jars ring like bronze. He will fire a batch for anyone who brings clay.',
    options: [
      {
        label: 'Fire a batch with him', price: { brick: 0.1 },
        judge: { aspects: ['craft'], techs: ['pottery', 'moulds', 'wheel'], marks: [3, 8] },
        outcomes: [
          { text: 'The clay was badly prepared, and half the batch cracked in the fire. He was patient, and the city learned what not to do.', knowledge: 0.8 },
          { text: 'The batch came out sound, and he showed the potters how he laid the fire and when to stop feeding it.', knowledge: 1.6 },
          { text: 'The city’s potters knew their clay, and between them they fired the finest batch in a generation. The kilns run hotter now.', knowledge: 2.5, mods: { output: { brickyard: 0.2 } }, days: 3 },
        ],
      },
      {
        label: 'Buy his sealed jars', price: { food: 0.1 },
        outcomes: [{ text: 'Grain stored in his jars did not sweat or spoil, and the granary-keepers wanted to know how it was done.', mods: { eat: -0.1 }, days: 3 }],
      },
    ],
  },
  {
    id: 'homeless-family', kind: 'visitor', name: 'People Without a Village', emblem: 'stranger',
    text: 'Forty people have come over the hills with what they could carry, and say their village was burned. They ask for land and a share of the water.',
    options: [
      {
        label: 'Give them a place', price: { food: 0.1 },
        judge: { aspects: ['order'], techs: ['council', 'law'], marks: [3, 7] },
        outcomes: [
          { text: 'Nobody could say whose land it was to give. They camped on the common, and many drifted away by autumn.', people: 0.04 },
          { text: 'The elders found them a field and a corner of the common, and they were counted among the households.', people: 0.06 },
          { text: 'The law said who owned what, and the elders found each family a place. They came as strangers and were citizens by the harvest.', people: 0.08, mods: { growth: 0.2 }, days: 2 },
        ],
      },
      {
        label: 'Feed them and send them on', price: { food: 0.06 },
        outcomes: [{ text: 'The elders gave bread and a day’s rest, and pointed out the road to the south. They were spoken well of down the valley.', gain: { favour: 0.12 } }],
      },
    ],
  },
  {
    id: 'pitch-boatman', kind: 'visitor', name: 'The Pitch Boatman', emblem: 'boat',
    text: 'A boatman with a leaking reed boat has put in at the landing. His cargo is black pitch from the springs upriver, good for sealing roofs and hulls alike.',
    options: [{
      label: 'Buy the pitch', price: { food: 0.12 },
      judge: { aspects: ['trade'], techs: ['boats', 'barter'], buildings: ['market'], marks: [3, 7] },
      outcomes: [
        { text: 'He asked a high price, and the city had no way to say it was too high. A few roofs were sealed.', mods: { costOf: { house: -0.1 } }, days: 2 },
        { text: 'A fair price was agreed, and the pitch went onto every leaking roof before the first rain.', mods: { costOf: { house: -0.2 } }, days: 3 },
        { text: 'The market took the whole load at a good price and sold the rest on. Roofs, hulls and jars were sealed, and the boatman promised more.', gain: { timber: 0.15 }, mods: { costOf: { house: -0.3 } }, days: 3 },
      ],
    }],
  },
  {
    id: 'the-diviner', kind: 'visitor', name: 'The Diviner', emblem: 'omen',
    text: 'A man who reads the livers of sheep has come to the square, offering to name the days for sowing and for war. He wants nothing but a place to sit.',
    options: [
      {
        label: 'Hear his reading',
        judge: { aspects: ['faith'], techs: ['omens', 'offerings', 'shrines'], marks: [3, 8] },
        outcomes: [
          { text: 'He read the liver twice and could not agree with himself. The crowd lost interest, and he was gone by dark.', gain: { favour: 0.1 } },
          { text: 'His words were vague enough to please everyone. The shrine kept the liver, and the omen was copied down.', gain: { favour: 0.25 } },
          { text: 'He and the priests read it together, and they agreed. The city took heart, and went about its work as if the gods had been consulted.', gain: { favour: 0.4 }, mods: { growth: 0.15 }, days: 2 },
        ],
      },
      {
        label: 'Ask him for the sowing day', price: { food: 0.08 },
        judge: { aspects: ['plenty'], techs: ['sowing', 'plough'], marks: [3, 7] },
        outcomes: [
          { text: 'The day he named was no better than any other, and the sowers went out grudgingly.', mods: { output: { farm: 0.1 } }, days: 2 },
          { text: 'The day he named was a good one, and every household sowed together.', mods: { output: { farm: 0.2 } }, days: 2 },
          { text: 'The sowers knew the day without him, and he merely agreed. Everyone was in the field at once, and the barley came up even.', mods: { output: { farm: 0.3 } }, days: 2 },
        ],
      },
    ],
  },
];
