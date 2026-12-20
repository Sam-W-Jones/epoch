import type { CardDef } from '../../../cards/types';

/** Windfalls: good luck that is there for the taking, if the city is fit to take it. */
export const WINDFALLS: readonly CardDef[] = [
  {
    id: 'tunny-run', kind: 'windfall', name: 'The Tunny Run', emblem: 'fish',
    text: 'The tunny are running past the headland, great dark backs rolling in the swell. The lookouts are shouting from the rocks, and the nets cannot be hauled fast enough.',
    when: { buildings: { fishery: 1 } },
    options: [{
      label: 'Save what can be saved',
      judge: { aspects: ['plenty'], techs: ['netting', 'salting', 'pithoi'], marks: [4, 9] },
      outcomes: [
        { text: 'Everyone ate tunny for two days. The rest spoiled on the shingle.', gain: { food: 0.15 } },
        { text: 'Racks went up along the whole beach, and most of the catch was cut and dried.', gain: { food: 0.3 } },
        { text: 'Cut, salted and sealed in jars. The town will be eating this catch at midwinter.', gain: { food: 0.45 }, mods: { eat: -0.1 }, days: 2 },
      ],
    }],
  },
  {
    id: 'olive-harvest', kind: 'windfall', name: 'The Olive Harvest', emblem: 'olive',
    text: 'The olives are heavy this year, black and shining, and every branch is bowed. The whole town has gone out with baskets and poles.',
    when: { techs: ['olives'], buildings: { farm: 1 } },
    options: [{
      label: 'Press the oil',
      judge: { aspects: ['plenty'], techs: ['olives', 'terraces', 'pithoi'], marks: [4, 9] },
      outcomes: [
        { text: 'The press was small and the line was long. Half the fruit was left to rot in the baskets.', gain: { food: 0.15 } },
        { text: 'The press ran day and night, and the jars were filled and stoppered.', gain: { food: 0.3 } },
        { text: 'A second press was rigged, and every jar in town was filled. The oil will light the shrine, feed the town, and pay for a season of cargo.', gain: { food: 0.4, favour: 0.1 }, mods: { barter: 0.1 }, days: 2 },
      ],
    }],
  },
  {
    id: 'timber-on-the-tide', kind: 'windfall', name: 'Timber on the Tide', emblem: 'tree',
    text: 'After the gale, the tide has laid whole trunks along the beach, stripped bare and clean, with the bark still on some.',
    options: [{
      label: 'Drag it above the tideline',
      judge: { aspects: ['craft'], techs: ['carpentry', 'longboats'], marks: [3, 8] },
      outcomes: [
        { text: 'A fair part was hauled up before the tide took the rest back.', gain: { timber: 0.12 } },
        { text: 'Teams with ropes and rollers cleared the whole beach, and the shipwrights marked what would make keels.', gain: { timber: 0.25 } },
        { text: 'Every trunk was dragged clear, cut and stacked to season. The yard will have beams for a year.', gain: { timber: 0.4 }, mods: { output: { woodcutter: 0.15 } }, days: 2 },
      ],
    }],
  },
  {
    id: 'dolphins-follow-the-boats', kind: 'windfall', name: 'The Dolphin That Follows', emblem: 'beast',
    text: 'A dolphin has been swimming beside the fishing boats for three days, herding the shoals toward the nets. The fishermen say it is a gift from the sea.',
    when: { buildings: { fishery: 1 } },
    options: [{
      label: 'Give thanks at the shore',
      judge: { aspects: ['faith'], techs: ['offerings', 'netting'], marks: [3, 8] },
      outcomes: [
        { text: 'The boats made good hauls, and the fishermen left a few fish on the beach for luck.', gain: { food: 0.1 } },
        { text: 'The catch was larger every day. A small offering was made to the sea each morning.', gain: { food: 0.2, favour: 0.1 } },
        { text: 'The dolphin followed the boats all week. The shrine drew it in clay on the wall, and children came down to watch.', gain: { food: 0.3, favour: 0.2 }, mods: { output: { fishery: 0.2 } }, days: 2 },
      ],
    }],
  },
  {
    id: 'good-stone', kind: 'windfall', name: 'Good Stone at the Cliff', emblem: 'ore',
    text: 'A rockfall on the sea cliff has opened a clean face of pale stone, free of cracks. The quarrymen say they have never seen the like.',
    when: { buildings: { brickyard: 1 } },
    options: [{
      label: 'Send the quarry gangs',
      judge: { aspects: ['craft'], techs: ['quarrying', 'wedges', 'tools'], buildings: ['brickyard'], marks: [3, 8] },
      outcomes: [
        { text: 'The face was awkward to reach, and half the blocks split badly.', gain: { brick: 0.12 } },
        { text: 'Wedges and mallets lifted block after block, and the sledges ran down to the quay.', gain: { brick: 0.28 } },
        { text: 'The blocks came away like loaves. The whole face was in the stack before the weather turned.', gain: { brick: 0.45 }, mods: { output: { brickyard: 0.15 } }, days: 2 },
      ],
    }],
  },
  {
    id: 'salt-crust', kind: 'windfall', name: 'The Salt Crust', emblem: 'jar',
    text: 'A hot week has dried the salt pans to a white crust as thick as a hand. It will not last once the wind turns.',
    options: [{
      label: 'Rake and sack it',
      judge: { aspects: ['plenty'], techs: ['salting', 'pottery'], marks: [3, 8] },
      outcomes: [
        { text: 'A few sacks were raked up before the damp came back.', gain: { food: 0.1 } },
        { text: 'Every hand raked, and the salt was stored dry in jars.', gain: { food: 0.2 } },
        { text: 'The salt went onto the catch and into the jars and onto a boat bound for the islands. Nothing was wasted.', gain: { food: 0.3 }, mods: { barter: 0.1 }, days: 2 },
      ],
    }],
  },
  {
    id: 'spring-in-the-rock', kind: 'windfall', name: 'A Spring in the Rock', emblem: 'rain',
    text: 'The shaking has split the cliff above the town, and clear water is running out of the crack. Children are already drinking from it.',
    options: [{
      label: 'Lead it to a basin',
      judge: { aspects: ['works'], techs: ['springs', 'cisterns'], marks: [3, 8] },
      outcomes: [
        { text: 'The water ran down the hill and was lost in the lanes. A few jars were filled.', gain: { food: 0.08 } },
        { text: 'A stone channel and a basin were laid. The water has run clean ever since.', gain: { food: 0.15 }, mods: { growth: 0.15 }, days: 2 },
        { text: 'Cut stone, a covered basin and a spout. The women meet there at dawn, and families have asked for houses nearby.', gain: { food: 0.2 }, mods: { growth: 0.3 }, days: 3 },
      ],
    }],
  },
  {
    id: 'good-barley-year', kind: 'windfall', name: 'The Barley Stands Thick', emblem: 'grain',
    text: 'Rain at the right time and sun at the right time. The barley on the terraces stands to a man’s shoulder, and the ears are heavy.',
    when: { buildings: { farm: 1 } },
    options: [{
      label: 'Bring in the harvest',
      judge: { aspects: ['plenty'], techs: ['sowing', 'terraces', 'plough'], marks: [3, 8] },
      outcomes: [
        { text: 'There were not enough reapers. Much of the barley stood too long and shed on the ground.', gain: { food: 0.15 } },
        { text: 'The terraces were cut one after another and the sheaves were carried down to the threshing floor.', gain: { food: 0.3 } },
        { text: 'Every hand was in the fields before dawn. The harvest was in the jars while the weather held, and the elders spoke of a feast.', gain: { food: 0.45 }, mods: { growth: 0.15 }, days: 2 },
      ],
    }],
  },
  {
    id: 'sponge-divers', kind: 'windfall', name: 'The Sponge Divers', emblem: 'fish',
    text: 'Divers have found a bed of sponges in the shallows off the headland. They are good for washing, for padding armour and for sale.',
    options: [{
      label: 'Send the boats out',
      judge: { aspects: ['trade'], techs: ['longboats', 'netting'], marks: [3, 8] },
      outcomes: [
        { text: 'The divers worked for a day and the best of the bed was gone before the town was ready to sell.', gain: { timber: 0.08 } },
        { text: 'A fair haul was packed in baskets and carried down to the market.', gain: { timber: 0.15, brick: 0.1 } },
        { text: 'The bed was worked in turns, and the sponges were sold to every ship in the bay. The divers were fed from the town table.', gain: { timber: 0.25, brick: 0.2 }, mods: { barter: 0.1 }, days: 2 },
      ],
    }],
  },
];
