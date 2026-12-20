import type { CardDef } from '../../../cards/types';

/**
 * Weather and seasons. The bay's year: the dry summer, the north wind, the
 * winter gales, and the things that come over the sea with them.
 */
export const WEATHER: readonly CardDef[] = [
  {
    id: 'dry-summer', kind: 'weather', name: 'The Dry Summer', emblem: 'sun', looms: true, rest: 7,
    text: 'No rain has fallen since the spring. The streams on the hillside have stopped, and the goats stand waiting at the dry beds.',
    braved: { food: 0.1 },
    options: [{
      label: 'Carry water uphill',
      judge: { aspects: ['plenty'], techs: ['springs', 'cisterns', 'pithoi'], marks: [4, 9] },
      outcomes: [
        { text: 'The springs failed by midsummer. The seed barley was eaten and the goats were driven far up the mountain.', lose: { food: 0.3 }, mods: { output: { farm: -0.4 } }, days: 2, sky: 'drought' },
        { text: 'Jars on donkeys saved the lower terraces. The upper ones were cut green for the animals.', lose: { food: 0.12 }, mods: { output: { farm: -0.15 } }, days: 1, sky: 'drought' },
        { text: 'The cisterns held enough to see the trees through, and the jars held enough to see the people through to the autumn rain.', days: 1, sky: 'drought' },
      ],
    }],
  },
  {
    id: 'locusts-on-the-wind', kind: 'weather', name: 'Locusts on the Wind', emblem: 'locust', looms: true, rest: 7,
    text: 'A brown cloud has come over the sea from the south. Those who remember the last one are already running for the barley.',
    braved: { food: 0.1 },
    options: [{
      label: 'Beat them off the fields',
      judge: { aspects: ['plenty'], techs: ['sowing', 'pithoi'], marks: [4, 9] },
      outcomes: [
        { text: 'They settled on the terraces at dusk and left them bare by morning. The goats ate the stubble down to the stones.', lose: { food: 0.3 }, mods: { output: { farm: -0.4 } }, days: 2, sky: 'locusts' },
        { text: 'Smoke and drums saved the nearer fields. The far terraces were stripped.', lose: { food: 0.12 }, mods: { output: { farm: -0.15 } }, days: 1, sky: 'locusts' },
        { text: 'The grain was in the jars before they came, and the green was fenced with smoke. The swarm passed on to the next island.', days: 1, sky: 'locusts' },
      ],
    }],
  },
  {
    id: 'boats-in-the-squall', kind: 'weather', name: 'The Boats in the Squall', emblem: 'wind', looms: true, rest: 6,
    text: 'A black squall has come over the headland while the boats are out. Women stand on the beach counting sails.',
    braved: { timber: 0.1 },
    options: [{
      label: 'Light fires on the shore',
      judge: { aspects: ['trade'], techs: ['longboats', 'seafarers', 'watch'], marks: [4, 9] },
      outcomes: [
        { text: 'The fires were seen too late. Two boats were smashed on the rocks and their crews with them, and the nets were lost.', lose: { food: 0.2, timber: 0.15 }, people: -0.06, mods: { output: { fishery: -0.3 } }, days: 2, sky: 'rain' },
        { text: 'Most boats came in by the fires. One was lost with its catch, and the others lay damaged on the beach.', lose: { timber: 0.1 }, days: 1, sky: 'rain' },
        { text: 'Every boat steered home by the shore fires, and the crews were counted twice on the sand.', days: 1, sky: 'rain' },
      ],
    }],
  },
  {
    id: 'shaking-ground', kind: 'weather', name: 'The Shaking Ground', emblem: 'quake', looms: true, rest: 8,
    text: 'The ground shook at noon, and again at dusk. Dust hangs over the upper town, and jars have fallen from every shelf.',
    braved: { brick: 0.1 },
    options: [{
      label: 'Prop the walls and wait',
      judge: { aspects: ['works'], techs: ['quarrying', 'megaron', 'cisterns'], marks: [4, 9] },
      outcomes: [
        { text: 'Walls on loose earth leaned and fell. The roof beams crushed those underneath, and the timber stores were buried.', lose: { timber: 0.25, brick: 0.2 }, people: -0.07, mods: { buildSpeed: -0.2 }, days: 2, sky: 'dust' },
        { text: 'The newer houses stood and the old ones did not. Stone was carried out of the rubble for days.', lose: { brick: 0.1 }, days: 1, sky: 'dust' },
        { text: 'Timber ties and good footings held every wall. Only jars were broken, and the masons learned where the rock is soundest.', knowledge: 0.8, days: 0.5, sky: 'dust' },
      ],
    }],
  },
  {
    id: 'wave-from-the-south', kind: 'weather', name: 'The Wave from the South', emblem: 'wave', looms: true, rest: 8,
    text: 'The sea drew back from the beach this morning, farther than any fisherman has seen. The old women are telling everyone to climb.',
    when: { epoch: [2, 2] },
    braved: { timber: 0.1 },
    options: [{
      label: 'Drive everyone uphill',
      judge: { aspects: ['works'], techs: ['watch', 'harbour', 'greatwalls'], marks: [5, 11] },
      outcomes: [
        { text: 'The wave came in over the beach and the lower lanes. It took the boats, the net sheds and those who went back for their goods.', lose: { food: 0.2, timber: 0.2 }, people: -0.08, mods: { output: { fishery: -0.4 } }, days: 2, sky: 'flood' },
        { text: 'Most were up the hill in time. The sheds on the beach were carried off and the boats were broken.', lose: { timber: 0.12 }, days: 1, sky: 'flood' },
        { text: 'The lookouts gave the word early and the lanes were empty. The mole took the first blow, and the sea left only weed in the streets.', days: 1, sky: 'flood' },
      ],
    }],
  },
  {
    id: 'flat-calm', kind: 'weather', name: 'The Flat Calm', emblem: 'sun',
    text: 'Not a breath of wind for four days. The boats lie on a sea like oil, and the men have nothing to do but mend and wait.',
    options: [{
      label: 'Mend boats and nets',
      judge: { aspects: ['craft'], techs: ['netting', 'carpentry'], marks: [3, 8] },
      outcomes: [
        { text: 'There was little to mend with, and the days dragged. A few nets were patched and the rest lay in heaps.', gain: { timber: 0.05 } },
        { text: 'Every net was spread on the beach and gone over knot by knot. The boats were caulked while they sat idle.', gain: { timber: 0.08 }, mods: { output: { fishery: 0.1 } }, days: 1 },
        { text: 'The shipwrights relaid two hulls and the women wove new nets. When the wind came, the fleet sailed lighter and faster.', gain: { timber: 0.1 }, mods: { output: { fishery: 0.25 } }, days: 2 },
      ],
    }],
  },
  {
    id: 'north-wind', kind: 'weather', name: 'The North Wind', emblem: 'wind',
    text: 'The dry north wind has blown for a week, steady and clean. The threshing floors are busy and the salt is forming fast on the pans.',
    options: [{
      label: 'Winnow and rake salt',
      judge: { aspects: ['plenty'], techs: ['sowing', 'salting', 'pithoi'], marks: [3, 8] },
      outcomes: [
        { text: 'The chaff flew clean, but half the grain went with it, and the salt was raked in a hurry.', gain: { food: 0.1 } },
        { text: 'The floors were swept and the wind was used well. The salt was heaped for the fish.', gain: { food: 0.2 } },
        { text: 'Every sheaf was threshed in a day. The salt went straight onto the catch, and the jars were sealed before the wind turned.', gain: { food: 0.3 }, mods: { output: { farm: 0.1 } }, days: 2 },
      ],
    }],
  },
  {
    id: 'autumn-rain', kind: 'weather', name: 'The First Rain', emblem: 'rain',
    text: 'The first rain of autumn has fallen, soft and warm. The hills have gone green, and the cisterns are filling.',
    options: [{
      label: 'Turn the goats out',
      judge: { aspects: ['plenty'], techs: ['cisterns', 'springs'], marks: [3, 7] },
      outcomes: [
        { text: 'The grass was welcome, and soon eaten down to the roots.', gain: { food: 0.08 }, days: 0.5, sky: 'rain' },
        { text: 'The flocks fattened on the hills and the cisterns ran over.', gain: { food: 0.16 }, mods: { growth: 0.15 }, days: 1, sky: 'rain' },
        { text: 'Kids, milk and cheese in plenty. Families from the dry islands came to see whether there was room.', gain: { food: 0.25 }, mods: { growth: 0.3 }, days: 2, sky: 'rain' },
      ],
    }],
  },
  {
    id: 'rain-on-the-threshing-floor', kind: 'weather', name: 'Rain on the Threshing Floor', emblem: 'rain', looms: true, rest: 6,
    text: 'The clouds came up over the headland in an hour. Heaps of barley lie open on the floor, and the first drops are falling.',
    braved: { timber: 0.1 },
    options: [{
      label: 'Cover the grain',
      judge: { aspects: ['works'], techs: ['pithoi', 'cisterns', 'carpentry'], marks: [3, 8] },
      outcomes: [
        { text: 'There was nothing to cover it with. The heaps swelled and sprouted, and most of the harvest was ruined.', lose: { food: 0.25 }, mods: { output: { farm: -0.2 } }, days: 1, sky: 'rain' },
        { text: 'Hides and sails saved the best of the grain. The rest lay in a wet mass.', lose: { food: 0.1 }, days: 1, sky: 'rain' },
        { text: 'Covered threshing sheds and a line of strong hands put every sack under a roof. The rain only washed the floor clean.', days: 0.5, sky: 'rain' },
      ],
    }],
  },
  {
    id: 'sea-over-the-beach', kind: 'weather', name: 'The Sea over the Beach', emblem: 'flood', looms: true, rest: 6,
    text: 'A winter gale has driven the sea up over the beach. Water is running between the net sheds, and the boats are floating loose.',
    braved: { timber: 0.1 },
    options: [{
      label: 'Haul the boats uphill',
      judge: { aspects: ['trade'], techs: ['longboats', 'harbour', 'seafarers'], marks: [4, 9] },
      outcomes: [
        { text: 'The boats were smashed against one another and the net sheds floated off. A man who held a rope was drowned.', lose: { timber: 0.3, food: 0.12 }, people: -0.04, mods: { output: { fishery: -0.3 } }, days: 2, sky: 'flood' },
        { text: 'Half the boats were dragged clear. The rest broke their moorings and lay wrecked on the rocks.', lose: { timber: 0.12 }, days: 1, sky: 'flood' },
        { text: 'The whole fleet was rolled up the slope on logs before the first wave came in. The sheds were lost, and nothing else.', days: 1, sky: 'flood' },
      ],
    }],
  },
  {
    id: 'fire-on-the-hills', kind: 'weather', name: 'Fire on the Hills', emblem: 'fire', looms: true, rest: 7,
    text: 'The dry scrub on the hill above the woodlots has caught. The wind is driving it down toward the pines.',
    braved: { timber: 0.1 },
    options: [{
      label: 'Cut a firebreak',
      judge: { aspects: ['might'], techs: ['levy', 'watch', 'springs'], marks: [4, 9] },
      outcomes: [
        { text: 'The flames ran faster than the axes. A whole hillside of pine went up, and two woodcutters with it.', lose: { timber: 0.3, food: 0.1 }, people: -0.04, mods: { output: { woodcutter: -0.3 } }, days: 2, sky: 'fire' },
        { text: 'The break held the lower slope. The upper grove was lost, and the sky was orange for three nights.', lose: { timber: 0.15 }, days: 1, sky: 'fire' },
        { text: 'The watch saw the first smoke, and the levy cut the break while the fire was still on the ridge. It burned itself out on the bare rock.', days: 1, sky: 'fire' },
      ],
    }],
  },
  {
    id: 'late-frost', kind: 'weather', name: 'The Late Frost', emblem: 'olive', looms: true, rest: 7,
    text: 'A killing frost came down on the terraces last night, after the olives had flowered. The blossom is black on every branch.',
    when: { techs: ['olives'] },
    braved: { food: 0.1 },
    options: [{
      label: 'Smoke the groves',
      judge: { aspects: ['plenty'], techs: ['olives', 'terraces', 'pithoi'], marks: [4, 9] },
      outcomes: [
        { text: 'The smoke came too late, and the whole upper grove was lost. There will be no oil from it this year.', lose: { food: 0.25 }, mods: { output: { farm: -0.3 } }, days: 2 },
        { text: 'Fires in the lower groves saved a third of the blossom. The terraces above were bare.', lose: { food: 0.1 }, mods: { output: { farm: -0.1 } }, days: 1 },
        { text: 'Smouldering brush was set between the trees before dawn, and the terraces kept their warmth. The oil jars will still be filled.' },
      ],
    }],
  },
  {
    id: 'falling-star', kind: 'weather', name: 'The Falling Star', emblem: 'star',
    text: 'A star fell over the sea at dusk, trailing fire, and the whole bay saw it. Some say it is a sign, and nobody agrees which way it points.',
    options: [{
      label: 'Read the sign',
      judge: { aspects: ['faith'], techs: ['shrines', 'epics'], marks: [3, 8] },
      outcomes: [
        { text: 'Every old man had his own reading, and they quarrelled until midnight.', knowledge: 0.6, days: 0.5, sky: 'star' },
        { text: 'The shrine set the story beside the older signs, and the priests wrote down the day and the hour.', knowledge: 1.6, days: 1, sky: 'star' },
        { text: 'The singers made a song of it by morning. Strangers asked to hear it, and the shrine was crowded for a week.', knowledge: 2.5, gain: { favour: 0.15 }, days: 1, sky: 'star' },
      ],
    }],
  },
  {
    id: 'bright-water', kind: 'weather', name: 'The Bright Water', emblem: 'moon',
    text: 'The sea is full of cold fire tonight, and every oar drips light. The shoals show plain as lamps under the boats.',
    when: { buildings: { fishery: 1 } },
    options: [{
      label: 'Fish by the glow',
      judge: { aspects: ['plenty'], techs: ['netting', 'salting'], marks: [3, 8] },
      outcomes: [
        { text: 'The nets fouled in the dark and half the boats came home light.', gain: { food: 0.1 } },
        { text: 'Every boat that went out came back low in the water, and the women gutted fish until dawn.', gain: { food: 0.22 } },
        { text: 'The whole fleet worked the shoals in a ring and the nets came up silver. The salt was ready before the catch was.', gain: { food: 0.35 }, mods: { output: { fishery: 0.15 } }, days: 2 },
      ],
    }],
  },
];
