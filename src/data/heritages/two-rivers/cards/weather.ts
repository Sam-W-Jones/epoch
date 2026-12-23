import type { CardDef } from '../../../cards/types';

/**
 * Weather and seasons. The valley's year: the river's rise and fall, heat,
 * wind and the things that come on the wind.
 */
export const WEATHER: readonly CardDef[] = [
  {
    id: 'river-in-flood', kind: 'weather', name: 'The River in Flood', emblem: 'flood', looms: true, rest: 5,
    text: 'The river is rising faster than anyone remembers. By morning it will be in the fields.',
    braved: { timber: 0.1 },
    options: [{
      label: 'Meet the flood',
      judge: { aspects: ['works'], techs: ['shaduf', 'earthworks', 'canals'], buildings: ['weir'], marks: [4, 9] },
      outcomes: [
        { text: 'The river took the seed corn and stood in the fields for days.', lose: { food: 0.3 }, mods: { output: { farm: -0.4 } }, days: 2, sky: 'flood' },
        { text: 'The banks held in places. Some fields were lost, and the rest were sown late.', lose: { food: 0.12 }, mods: { output: { farm: -0.15 } }, days: 1, sky: 'flood' },
        { text: 'The ditches carried the water where it was wanted, and it left black silt on every field.', mods: { output: { farm: 0.25 } }, days: 3, sky: 'flood' },
      ],
    }],
  },
  {
    id: 'soft-rains', kind: 'weather', name: 'Soft Rains', emblem: 'rain',
    text: 'Rain has come out of season, gentle and steady, and the hills have gone green overnight.',
    options: [{
      label: 'Turn the herds out',
      judge: { aspects: ['plenty'], techs: ['herding', 'sowing'], marks: [3, 7] },
      outcomes: [
        { text: 'The grass was welcome, and soon grazed off.', gain: { food: 0.08 }, days: 0.5, sky: 'rain' },
        { text: 'The flocks fattened on the hills and the cisterns filled.', gain: { food: 0.16 }, mods: { growth: 0.15 }, days: 1, sky: 'rain' },
        { text: 'Lambs, milk and a second cutting of hay. Families came down from the dry country to share it.', gain: { food: 0.25 }, mods: { growth: 0.3 }, days: 2, sky: 'rain' },
      ],
    }],
  },
  {
    id: 'dry-year', kind: 'weather', name: 'The Dry Year', emblem: 'sun', looms: true, rest: 7,
    text: 'No rain has fallen since the river dropped. The fields are cracking, and the cattle stand at the ditches waiting for water that is not there.',
    braved: { food: 0.1 },
    options: [{
      label: 'Carry water to the fields',
      judge: { aspects: ['plenty'], techs: ['shaduf', 'wells', 'granaries'], marks: [4, 9] },
      outcomes: [
        { text: 'The ditches were dry by the third day. The seed corn was eaten, and the herds were driven far up the river.', lose: { food: 0.3 }, mods: { output: { farm: -0.4 } }, days: 2, sky: 'drought' },
        { text: 'Buckets and a few shadufs saved the barley nearest the bank. The rest was cut green for the animals.', lose: { food: 0.12 }, mods: { output: { farm: -0.15 } }, days: 1, sky: 'drought' },
        { text: 'Shadufs worked from dawn to dusk, and the granaries held enough to carry the city to the next rain.', days: 1, sky: 'drought' },
      ],
    }],
  },
  {
    id: 'hot-wind', kind: 'weather', name: 'The Hot Wind', emblem: 'wind',
    text: 'A hot wind has blown out of the south for three days and dried every wet thing in the valley. Clay left in the open is already cracking.',
    options: [{
      label: 'Set the bricks out to dry',
      judge: { aspects: ['craft'], techs: ['mudbrick', 'moulds'], buildings: ['brickyard'], marks: [3, 8] },
      outcomes: [
        { text: 'Without moulds the bricks were uneven, and the wind cracked half of them before they were turned.', gain: { brick: 0.1 } },
        { text: 'Racks of bricks dried in a day, and the yard kept pace with the wind.', gain: { brick: 0.25 } },
        { text: 'Moulded fast, turned every hour and stacked by dusk. The yard made a month’s bricks in three days.', gain: { brick: 0.4 }, mods: { output: { brickyard: 0.2 } }, days: 2 },
      ],
    }],
  },
  {
    id: 'dust-storm', kind: 'weather', name: 'The Dust Wind', emblem: 'wind', looms: true, rest: 6,
    text: 'A brown wall is coming up the valley from the desert. It will be here by dark, and nothing in the city is shut tight enough to keep it out.',
    braved: { timber: 0.1 },
    options: [{
      label: 'Shutter the city',
      judge: { aspects: ['works'], techs: ['mudbrick', 'palisade', 'pits'], marks: [4, 9] },
      outcomes: [
        { text: 'Open sheds were buried and reed roofs stripped. Half the city sickened of the dust.', lose: { food: 0.2, timber: 0.15 }, mods: { growth: -0.2 }, days: 1, sky: 'dust' },
        { text: 'The brick houses held, and the reed ones did not. Grain left in the open was lost.', lose: { food: 0.08 }, days: 1, sky: 'dust' },
        { text: 'Doors were shuttered and the grain sat in pits under mud lids. When it passed, only the streets needed sweeping.', days: 1, sky: 'dust' },
      ],
    }],
  },
  {
    id: 'swarm-on-the-hills', kind: 'weather', name: 'The Swarm', emblem: 'locust', looms: true, rest: 7,
    text: 'A dark cloud on the eastern hills is moving like smoke against the wind. Those who have seen one before are already running for the fields.',
    braved: { food: 0.1 },
    options: [{
      label: 'Turn out every hand',
      judge: { aspects: ['order'], techs: ['gangs', 'council', 'levy'], marks: [4, 9] },
      outcomes: [
        { text: 'Nobody had the right to call the households out together. The barley was gone by nightfall and the stubble stripped.', lose: { food: 0.3 }, mods: { output: { farm: -0.4 } }, days: 2, sky: 'locusts' },
        { text: 'Crews with rattles and smoke saved the nearer fields. The far ones were eaten to the ground.', lose: { food: 0.12 }, mods: { output: { farm: -0.15 } }, days: 1, sky: 'locusts' },
        { text: 'The council sent every household to its own strip at once, and fires of green reeds kept the swarm moving on.', days: 1, sky: 'locusts' },
      ],
    }],
  },
  {
    id: 'hill-frost', kind: 'weather', name: 'Frost in the Hills', emblem: 'moon',
    text: 'A hard frost has come down from the hills. The marsh fevers are quiet, and the ground is firm enough to carry a loaded sledge.',
    options: [{
      label: 'Send the woodcutters up',
      judge: { aspects: ['craft'], techs: ['carpentry', 'copper'], buildings: ['woodcutter'], marks: [3, 8] },
      outcomes: [
        { text: 'Stone axes bit slowly into frozen wood, and the best trees lay too far from the track.', gain: { timber: 0.1 } },
        { text: 'The sledges ran well, and the woodcutters came down with all they could haul.', gain: { timber: 0.25 } },
        { text: 'Sharp tools and good yards. Whole trunks came down the frozen track, and the sawyers were busy for days.', gain: { timber: 0.4 }, mods: { output: { woodcutter: 0.2 } }, days: 2 },
      ],
    }],
  },
  {
    id: 'long-calm', kind: 'weather', name: 'A Long Calm', emblem: 'boat',
    text: 'For six days no breath of wind has stirred the reeds. The river lies flat, and every boat that can be loaded is going somewhere.',
    options: [{
      label: 'Open the landing',
      judge: { aspects: ['trade'], techs: ['boats', 'barter'], buildings: ['market'], marks: [3, 8] },
      outcomes: [
        { text: 'A few loads went out and a few came in. There was nowhere to unload them and nobody to say what they were worth.', gain: { timber: 0.1 } },
        { text: 'Boats passed all day, and the landing took a toll in kind from each of them.', gain: { timber: 0.15, brick: 0.1 } },
        { text: 'The market was crowded from dawn. Boatmen who came for one night asked to be told when the next calm would be.', gain: { timber: 0.2, brick: 0.15, food: 0.1 }, mods: { barter: 0.1 }, days: 2, sky: 'visitors' },
      ],
    }],
  },
  {
    id: 'river-fog', kind: 'weather', name: 'Fog on the River', emblem: 'boat',
    text: 'A thick white fog has settled on the river and the reed beds. Nobody can see the far bank, and sounds carry strangely.',
    options: [
      {
        label: 'Send out the fowlers',
        outcomes: [{ text: 'Fowlers worked the reed beds by sound alone, and came home with their nets heavy.', gain: { food: 0.12 } }],
      },
      {
        label: 'Light fires along the bank', price: { timber: 0.06 },
        judge: { aspects: ['might'], techs: ['watch', 'levy'], marks: [2, 4] },
        outcomes: [
          { text: 'The bank was too long to watch. Only a few strays found the fires, and one of them stayed.', people: 0.04 },
          { text: 'Horns and fires brought in boatmen lost on the river, and some of them asked for a roof.', people: 0.06 },
          { text: 'A watch was posted at every landing with fires and horns. Whole families, lost in the fog, were brought in safe and asked to stay.', people: 0.08, gain: { favour: 0.1 } },
        ],
      },
    ],
  },
  {
    id: 'harvest-moon', kind: 'weather', name: 'The Harvest Moon', emblem: 'moon',
    text: 'The moon has risen huge and red over the barley, and it is bright enough to cut by. Everyone with a sickle is already in the field.',
    options: [{
      label: 'Reap through the night',
      judge: { aspects: ['plenty'], techs: ['sowing', 'shaduf', 'granaries'], marks: [3, 7] },
      outcomes: [
        { text: 'Tired reapers cut crooked, and much of the grain was left lying till the dew spoiled it.', gain: { food: 0.1 } },
        { text: 'The barley was cut, sheaved and carried by dawn, and nobody went hungry.', gain: { food: 0.25 } },
        { text: 'Well-sown fields ripened together, and the cutting went on under torches with singing. The granaries could scarcely take it all.', gain: { food: 0.4 }, mods: { growth: 0.15 }, days: 1, sky: 'festival' },
      ],
    }],
  },
  {
    id: 'sun-eaten', kind: 'weather', name: 'The Sun Goes Dark', emblem: 'sun',
    text: 'At midday the sun was eaten away until the birds went to roost. The city is in the streets, and nobody can say whether it is a warning.',
    options: [
      {
        label: 'Gather them at the shrine',
        judge: { aspects: ['faith'], techs: ['omens', 'offerings', 'shrines'], marks: [4, 9] },
        outcomes: [
          { text: 'Some wept and some ran home and barred their doors. The priests had no words for it, and little was given.', gain: { favour: 0.08 } },
          { text: 'The rites were said until the light came back, and people went home calmer than they came.', gain: { favour: 0.25 } },
          { text: 'The priests had foretold it, or said they had. The city saw the light return at their word and gave freely.', gain: { favour: 0.4 }, mods: { growth: 0.15 }, days: 1, sky: 'star' },
        ],
      },
      {
        label: 'Have the counters mark it',
        judge: { aspects: ['order'], techs: ['tokens', 'council'], marks: [3, 7] },
        outcomes: [
          { text: 'The counters argued over the hour and the day, and the record was lost in the quarrel.', knowledge: 0.8 },
          { text: 'The day and the hour were notched on a tally, and the elders agreed to compare it with the next.', knowledge: 1.6 },
          { text: 'The tallies of the year showed the dark day coming, and the elders could say how long it would be till the next one.', knowledge: 2.5, mods: { knowledgePct: 0.15 }, days: 2 },
        ],
      },
    ],
  },
  {
    id: 'great-storm', kind: 'weather', name: 'A Great Storm', emblem: 'rain',
    text: 'Thunder walked up the valley all night, and by morning every ditch was running and every roof had been tried.',
    options: [{
      label: 'Catch what the rain gives',
      judge: { aspects: ['works'], techs: ['pits', 'wells', 'mudbrick'], buildings: ['house'], marks: [4, 9] },
      outcomes: [
        { text: 'Most of it ran away down the lanes. A few jars were filled and the rest was mud.', gain: { food: 0.08 }, sky: 'rain', days: 0.5 },
        { text: 'The cisterns filled, and the lanes drained into the ditches. The barley drank deeply.', gain: { food: 0.15 }, mods: { growth: 0.15 }, days: 1, sky: 'rain' },
        { text: 'Every pit and cistern was full by noon, and the drains carried the rest to the fields. The city is watered for a season.', gain: { food: 0.25 }, mods: { output: { farm: 0.2 } }, days: 2, sky: 'rain' },
      ],
    }],
  },
];
