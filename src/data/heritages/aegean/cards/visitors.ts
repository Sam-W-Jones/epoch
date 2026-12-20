import type { CardDef } from '../../../cards/types';

/**
 * Visitors: people who come over the water or down the coast road with
 * something to offer. Most want something for it.
 */
export const VISITORS: readonly CardDef[] = [
  {
    id: 'captains-hold', kind: 'visitor', name: 'The Captain’s Hold', emblem: 'boat',
    text: 'A ship’s captain has put in with a hold full of cargo and an empty store of bread. He wants grain, and he is in no hurry to leave.',
    options: [
      {
        label: 'Buy his timber', price: { food: 0.2 },
        judge: { aspects: ['trade'], techs: ['barter', 'longboats'], buildings: ['market'], marks: [3, 7] },
        outcomes: [
          { text: 'He knew his price and kept to it, and took the best of the grain.', gain: { timber: 0.25 } },
          { text: 'A fair bargain was struck on the quay, and the logs were hauled up the same day.', gain: { timber: 0.4 } },
          { text: 'The market set the price. The whole hold changed hands, down to the ropes.', gain: { timber: 0.6 } },
        ],
      },
      {
        label: 'Hire his crew to build', price: { food: 0.12 },
        outcomes: [{ text: 'The sailors stayed two days and worked for their keep. They know how to raise a roof as well as a mast.', mods: { buildSpeed: 0.3 }, days: 2, sky: 'visitors' }],
      },
    ],
  },
  {
    id: 'shipwright-from-the-islands', kind: 'visitor', name: 'A Shipwright from the Islands', emblem: 'builder', rest: 7,
    text: 'A shipwright from the islands has walked into the yard and begun looking at the keels. He says the hulls are good, and he can make them better.',
    options: [{
      label: 'Give him a slipway',
      judge: { aspects: ['craft'], techs: ['carpentry', 'longboats'], marks: [3, 8] },
      outcomes: [
        { text: 'The yard was cramped, and the carpenters would not be told. He left a drawing in the sand and went on.', knowledge: 0.8 },
        { text: 'He relaid a keel and showed the carpenters how the planks should be sewn. They argued with him all week.', knowledge: 1.6 },
        { text: 'The carpenters took his lines and improved on them. The new hulls are fast, and the yard is the talk of the bay.', knowledge: 2.5, mods: { output: { woodcutter: 0.2 } }, days: 3 },
      ],
    }],
  },
  {
    id: 'octopus-painter', kind: 'visitor', name: 'The Octopus Potter', emblem: 'jar',
    text: 'A potter has set up beside the kilns and is covering his jars in octopuses, their arms curling round the belly to the lip. People are crowding to look.',
    options: [{
      label: 'Give him a kiln',
      judge: { aspects: ['craft'], techs: ['pottery', 'wheel', 'weaving'], marks: [3, 8] },
      outcomes: [
        { text: 'The kiln was too cold and the paint ran. He made three good jars and a heap of bad ones.', gain: { favour: 0.1 } },
        { text: 'His jars came out of the fire with every arm in place. The shrine bought six for its oil.', gain: { favour: 0.2 }, knowledge: 1 },
        { text: 'His jars were carried down to the quay and sold by dusk. The potters now paint every pot they make, and they are better for it.', gain: { favour: 0.3 }, knowledge: 2, mods: { barter: 0.1 }, days: 2 },
      ],
    }],
  },
  {
    id: 'blind-singer', kind: 'visitor', name: 'The Blind Singer', emblem: 'feast',
    text: 'A blind man has come ashore with a lyre and a boy to lead him. He asks only for a place by the fire.',
    options: [{
      label: 'Let him sing',
      judge: { aspects: ['faith'], techs: ['epics', 'feasting', 'games'], marks: [3, 8] },
      outcomes: [
        { text: 'He sang to a small room, and the room was quiet afterwards.', gain: { favour: 0.15 } },
        { text: 'He sang of old voyages and the dead. The whole quay stood listening, and the shrine was full the next day.', gain: { favour: 0.3 }, mods: { growth: 0.1 }, days: 1, sky: 'festival' },
        { text: 'He sang for three nights, and strangers rowed over to hear him. Some stayed when he left.', gain: { favour: 0.45 }, people: 0.04, mods: { growth: 0.15 }, days: 2, sky: 'festival' },
      ],
    }],
  },
  {
    id: 'pilgrims-for-the-cave', kind: 'visitor', name: 'Pilgrims for the Cave', emblem: 'pilgrim',
    text: 'A file of pilgrims is climbing to the sacred cave in the mountain. They ask for water and a night under a roof, and will pray wherever they are fed.',
    when: { buildings: { shrine: 1 } },
    options: [{
      label: 'Feed them', price: { food: 0.1 },
      judge: { aspects: ['faith'], techs: ['offerings', 'shrines'], buildings: ['shrine'], marks: [4, 9] },
      outcomes: [
        { text: 'They ate, prayed briefly and were gone at first light.', gain: { favour: 0.2 } },
        { text: 'They sang at the shrine until midnight, and spoke well of the town on the road.', gain: { favour: 0.4 }, mods: { growth: 0.15 }, days: 1, sky: 'visitors' },
        { text: 'They found a shrine worth stopping for. Some of them never went on to the cave.', gain: { favour: 0.6 }, people: 0.06, days: 1, sky: 'visitors' },
      ],
    }],
  },
  {
    id: 'scribe-in-flight', kind: 'visitor', name: 'A Scribe in Flight', emblem: 'sage',
    text: 'A scribe with a basket of clay tablets says his palace has burned and his lord is dead. He will count anything for a bed.',
    when: { techs: ['tokens'] },
    options: [{
      label: 'Set him to the tallies',
      judge: { aspects: ['order'], techs: ['tokens', 'script', 'assembly'], marks: [3, 8] },
      outcomes: [
        { text: 'He counted the storehouse twice and found it short. Nobody was pleased, but nobody forgot it.', knowledge: 0.8 },
        { text: 'He taught the elders his signs, and they kept his tablets in a jar beside their own.', knowledge: 1.6 },
        { text: 'He read the city’s tallies at a glance and found two losses nobody had noticed. He left a pupil behind.', knowledge: 2.5, mods: { knowledgePct: 0.2 }, days: 2 },
      ],
    }],
  },
  {
    id: 'tin-from-cyprus', kind: 'visitor', name: 'Tin and Copper Ingots', emblem: 'merchant', rest: 7,
    text: 'A trader has brought ingots shaped like oxhides, copper and tin both. The smiths are already at the quay, looking at his weights.',
    when: { epoch: [2, 2], techs: ['copper'] },
    options: [
      {
        label: 'Buy ingots', price: { brick: 0.15 },
        judge: { aspects: ['trade'], techs: ['bronze', 'weights', 'seals'], marks: [7, 13] },
        outcomes: [
          { text: 'The city had no scales of its own, so he set his own. Little was bought, and the smiths grumbled.', knowledge: 0.8 },
          { text: 'The ingots were weighed against barley on a borrowed balance, and the smiths set to work that night.', knowledge: 1.6 },
          { text: 'Sealed lots and honest weights, and a clay tablet to record them. He promised to come every year, and the smiths learned fast.', knowledge: 2.5, mods: { knowledgePct: 0.2 }, days: 2 },
        ],
      },
      {
        label: 'Sell him oil and wine', price: { food: 0.15 },
        outcomes: [{ text: 'He had been at sea a long time and was glad of a full jar. He paid in beams he had no use for.', gain: { timber: 0.35 } }],
      },
    ],
  },
  {
    id: 'colonists-ask-for-a-founder', kind: 'visitor', name: 'Colonists Ask for a Founder', emblem: 'boat', rest: 7,
    text: 'Three ships of families bound for a new shore have put in at the harbour. They ask for a blessing, a measure of seed and the name of a god to carry.',
    when: { epoch: [2, 2], techs: ['seaways'] },
    options: [{
      label: 'Give seed and a blessing', price: { food: 0.1 },
      judge: { aspects: ['trade'], techs: ['seaways', 'colonies', 'seafarers'], marks: [7, 13] },
      outcomes: [
        { text: 'They took the seed and sailed on. The captain said he would remember the harbour.', gain: { favour: 0.15 } },
        { text: 'The shrine gave them a name for their god, and a clay model of the town. They sailed off with the whole quay watching.', gain: { favour: 0.3 } },
        { text: 'The priest sailed with them to kindle the first fire. Word came back that the new town keeps this one’s feast, and trades with it.', gain: { favour: 0.45 }, mods: { barter: 0.1 }, days: 3, sky: 'visitors' },
      ],
    }],
  },
  {
    id: 'obsidian-from-melos', kind: 'visitor', name: 'Black Glass from Melos', emblem: 'ore',
    text: 'Boatmen from a bare island are selling black glass, sharp enough to shave with. They have no oil, and they want to buy it.',
    options: [{
      label: 'Trade for obsidian', price: { food: 0.15 },
      judge: { aspects: ['trade'], techs: ['obsidian', 'longboats'], marks: [3, 8] },
      outcomes: [
        { text: 'They drove a hard bargain, and the blades were mostly chips.', gain: { brick: 0.2 } },
        { text: 'A fair swap was made on the beach, and the blades were sorted by size.', gain: { brick: 0.35 } },
        { text: 'Good cores and a fair price. They have promised to come back each spring, and the town has had the best of the island’s stone.', gain: { brick: 0.5 }, mods: { barter: 0.1 }, days: 2 },
      ],
    }],
  },
  {
    id: 'smith-with-a-furnace', kind: 'visitor', name: 'A Smith with a Furnace', emblem: 'ore',
    text: 'A bronzesmith with a clay furnace on his back asks leave to work a month on the beach, where the sea wind will serve for bellows.',
    when: { techs: ['copper'] },
    options: [{
      label: 'Let him set up',
      judge: { aspects: ['craft'], techs: ['copper', 'bronze', 'tools'], marks: [3, 8] },
      outcomes: [
        { text: 'He cast a few chisels and left. Nobody learned how, and the furnace was left to the weather.', knowledge: 0.8 },
        { text: 'He cast three days running, and the town’s smiths stood close and watched his hands.', knowledge: 1.6 },
        { text: 'They worked beside him until their first ingot ran clean. He left his moulds behind and wished them well.', knowledge: 2.5, mods: { knowledgePct: 0.15 }, days: 2 },
      ],
    }],
  },
  {
    id: 'families-from-a-burnt-town', kind: 'visitor', name: 'Families from a Burnt Town', emblem: 'stranger', rest: 7,
    text: 'People have come down the coast road with what they could carry. Their town was burned, and they ask to be taken in.',
    when: { people: 14 },
    options: [
      {
        label: 'Take them in', price: { food: 0.12 },
        judge: { aspects: ['order'], techs: ['guests', 'assembly'], marks: [3, 8] },
        outcomes: [
          { text: 'There was no one to say where they should sleep. Some stayed under the walls, and a few went on.', people: 0.02 },
          { text: 'The elders gave them lots on the edge of town, and the neighbours shared what they had.', people: 0.05 },
          { text: 'Each family was given a roof and a place to work. They were weaving and ploughing before the week was out.', people: 0.09, mods: { growth: 0.15 }, days: 2 },
        ],
      },
      {
        label: 'Give bread and send on', price: { food: 0.06 },
        outcomes: [{ text: 'They ate on the road, and went on to the next harbour. The elders heard they spoke kindly of the town.', gain: { favour: 0.1 } }],
      },
    ],
  },
  {
    id: 'envoy-in-purple', kind: 'visitor', name: 'An Envoy in Purple', emblem: 'column', rest: 7,
    text: 'An envoy in a purple cloak has come to ask for gifts for his lord. He is polite, and a dozen spearmen are waiting outside the gate.',
    when: { epoch: [2, 2] },
    options: [{
      label: 'Offer guest-gifts', price: { timber: 0.1 },
      judge: { aspects: ['order'], techs: ['guests', 'kingship', 'seals'], marks: [7, 13] },
      outcomes: [
        { text: 'The gifts were taken with a thin smile. He went away without a promise.', gain: { brick: 0.1 } },
        { text: 'The gifts were weighed, and found fair. He left a seal-stone, and an offer of friendship.', gain: { brick: 0.2, favour: 0.1 } },
        { text: 'The elders gave him the gifts in the proper order and the proper words. He promised free passage for the city’s ships.', gain: { brick: 0.3, favour: 0.2 }, mods: { barter: 0.1 }, days: 3, sky: 'visitors' },
      ],
    }],
  },
  {
    id: 'purple-dyers', kind: 'visitor', name: 'The Purple Dyers', emblem: 'jar', rest: 7,
    text: 'Dyers have set vats on the rocks and are boiling sea snails. The reek is terrible. They say a cloak of this dye is worth its weight in silver.',
    when: { techs: ['weaving'] },
    options: [{
      label: 'Let them work the rocks',
      judge: { aspects: ['craft'], techs: ['weaving', 'purple'], marks: [3, 8] },
      outcomes: [
        { text: 'The dye was dull and the cloth came out in blotches. The dyers blamed the water.', gain: { favour: 0.1 } },
        { text: 'The weavers learned the trick of the vat, and the first bolt came out the colour of wine.', gain: { favour: 0.2 }, knowledge: 1.5 },
        { text: 'A cloak of the true purple was laid on the shrine step. Buyers asked for more, and the weavers had it ready by the next moon.', gain: { favour: 0.3 }, knowledge: 2.5, mods: { barter: 0.1 }, days: 2 },
      ],
    }],
  },
  {
    id: 'herb-woman', kind: 'visitor', name: 'The Herb Woman', emblem: 'sage',
    text: 'A woman who heals with herbs from the high hills has sat down beside the spring, and the sick are already coming to her.',
    options: [{
      label: 'Let her treat the sick',
      judge: { aspects: ['plenty'], techs: ['springs', 'herding'], marks: [3, 8] },
      outcomes: [
        { text: 'She was not known, and few would take her cups. She left some bundles by the spring.', gain: { favour: 0.1 } },
        { text: 'The sick sat in a row at the spring while she worked down it. Most were on their feet in a week.', gain: { favour: 0.15 }, mods: { growth: 0.15 }, days: 2 },
        { text: 'She taught the women which leaves cool a fever and which stop bleeding. The whole town has a bundle over its door.', gain: { favour: 0.2 }, mods: { growth: 0.3, eat: -0.05 }, days: 3 },
      ],
    }],
  },
];
