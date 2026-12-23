import type { CardDef } from '../../../cards/types';

/**
 * Stories: several cards told over several days. A choice leaves a mark on the
 * city (`sets`); the card that follows asks for that mark (`when.flags`) and is
 * `urgent`, so it is dealt as soon as it can be. Every story card is `once`.
 *
 * Marks are named after their story, so stories never tangle.
 */
export const SCENARIOS: readonly CardDef[] = [
  // ------------------------------------------------ The castaway
  {
    id: 'castaway-on-the-beach', kind: 'scenario', name: 'The Castaway', emblem: 'stranger', once: true,
    text: 'A man lies on the shingle at the edge of the bay, half drowned. There is a broken oar beside him, and a bronze ring on his thumb.',
    when: { day: 3 },
    options: [
      {
        label: 'Carry him in', price: { food: 0.05 },
        outcomes: [{ text: 'He was carried to a hearth and given warm wine. The house that took him in hopes it has not done a foolish thing.', sets: ['castaway-housed'] }],
      },
      {
        label: 'Leave him bread and water',
        outcomes: [{ text: 'A loaf and a jar of water were left within his reach. By the evening tide he was gone.', sets: ['castaway-left'] }],
      },
    ],
  },
  {
    id: 'castaway-wakes', kind: 'scenario', name: 'The Castaway Wakes', emblem: 'sage', once: true, urgent: true,
    text: 'The man has woken at last. He says he was a pilot, and that his ship went down with the charts. He asks for a wax tablet and a stylus.',
    when: { flags: ['castaway-housed'] },
    options: [{
      label: 'Sit with him',
      judge: { aspects: ['trade'], techs: ['seafarers', 'longboats', 'barter'], marks: [2, 6] },
      outcomes: [
        { text: 'He drew islands on the tablet and wept over the ones he could not place. The house gave him bread and the tablet.', gain: { favour: 0.05 }, clears: ['castaway-housed'], sets: ['castaway-charts'] },
        { text: 'He drew the coast from memory, the islands and the winds. The house kept the tablet safe.', knowledge: 1.2, clears: ['castaway-housed'], sets: ['castaway-charts'] },
        { text: 'He drew half the sea on the floor in charcoal, and named every current. The pilots came to look and went away silent.', knowledge: 2.4, mods: { knowledgePct: 0.1 }, days: 2, clears: ['castaway-housed'], sets: ['castaway-charts'] },
      ],
    }],
  },
  {
    id: 'castaway-charts', kind: 'scenario', name: 'The Pilot’s Charts', emblem: 'boat', once: true, urgent: true,
    text: 'The pilot has sailed away on a trading ship. He has left a roll of hide behind, with the islands drawn on it in his own hand.',
    when: { flags: ['castaway-charts'], after: 3 },
    options: [{
      label: 'Copy the roll',
      judge: { aspects: ['order'], techs: ['tokens', 'seals', 'script'], marks: [2, 6] },
      outcomes: [
        { text: 'The copyists did not understand the signs, and the copy was only half useful.', knowledge: 0.8, clears: ['castaway-charts'] },
        { text: 'Two copies were made and hung in the harbour house. The pilots were glad of them.', knowledge: 1.6, gain: { timber: 0.1 }, clears: ['castaway-charts'] },
        { text: 'The copyists added the harbour’s own soundings and the winds. Captains came to consult it, and left a gift each time.', knowledge: 2.5, gain: { timber: 0.2, brick: 0.1 }, mods: { barter: 0.1 }, days: 3, clears: ['castaway-charts'] },
      ],
    }],
  },
  {
    id: 'castaway-asked-after', kind: 'scenario', name: 'Asked After', emblem: 'boat', once: true, urgent: true,
    text: 'A long ship has anchored in the bay. Its captain asks, coldly, after a pilot of his crew who was swept overboard near this headland.',
    when: { flags: ['castaway-left'], after: 2 },
    options: [
      {
        label: 'Tell him the truth',
        judge: { aspects: ['order'], techs: ['assembly', 'guests'], marks: [2, 6] },
        outcomes: [
          { text: 'Nobody could agree what had happened. The ship sailed on, and the bay will be avoided by that line.', mods: { growth: -0.15, barter: -0.1 }, days: 3, clears: ['castaway-left'] },
          { text: 'He heard it out and said nothing. The ship sailed on without trading.', clears: ['castaway-left'] },
          { text: 'The elders spoke plainly and showed him the jar that was left. He nodded, and opened his hold.', gain: { timber: 0.15, brick: 0.15 }, clears: ['castaway-left'] },
        ],
      },
      {
        label: 'Pay for the man', price: { food: 0.15 },
        outcomes: [{ text: 'Grain and oil were loaded without a word. The captain took it, looked at the sea for a moment, and rowed off.', gain: { favour: 0.05 }, clears: ['castaway-left'] }],
      },
    ],
  },

  // ------------------------------------------------ The bull of the hills
  {
    id: 'bull-in-the-hills', kind: 'scenario', name: 'The Bull in the Hills', emblem: 'bull', once: true,
    text: 'A great black bull has been seen on the high pasture. It has broken three fences and thrown two herdsmen, and it will not be caught for the games.',
    when: { techs: ['games'] },
    options: [
      {
        label: 'Send the young men', price: { food: 0.05 },
        outcomes: [{ text: 'A dozen young men went up with ropes and nets and a good deal of boasting. Their mothers watched them go.', sets: ['bull-hunt'] }],
      },
      {
        label: 'Leave it to the god',
        outcomes: [{ text: 'The priests said that a bull that will not be caught belongs to the god of the mountain. A small offering was left at the pasture gate.', sets: ['bull-sacred'] }],
      },
    ],
  },
  {
    id: 'the-bull-hunt', kind: 'scenario', name: 'The Hunt', emblem: 'bull', once: true, urgent: true,
    text: 'The young men are on the high pasture with their ropes. The bull is standing on a rock above them, and has not moved for an hour.',
    when: { flags: ['bull-hunt'] },
    options: [{
      label: 'Close the net',
      judge: { aspects: ['might'], techs: ['levy', 'slings'], marks: [2, 4] },
      outcomes: [
        { text: 'It went through the net like a thunderbolt. A boy was trampled, and the others came home with nothing.', people: -0.03, clears: ['bull-hunt'] },
        { text: 'It was roped in the end, with three men on every rope. They led it home through the gate and nobody was killed.', gain: { food: 0.05 }, clears: ['bull-hunt'], sets: ['bull-taken'] },
        { text: 'The herders turned it into a gully and dropped the net from above. It was led down at dusk with garlands on its horns.', gain: { favour: 0.1 }, clears: ['bull-hunt'], sets: ['bull-taken'] },
      ],
    }],
  },
  {
    id: 'the-bull-games', kind: 'scenario', name: 'The Games', emblem: 'bull', once: true, urgent: true,
    text: 'The bull is penned in the lower pasture, and the whole town has come to the games. The young leapers are stretching in the sun.',
    when: { flags: ['bull-taken'], after: 2 },
    options: [{
      label: 'Hold the games',
      judge: { aspects: ['faith'], techs: ['games', 'feasting', 'priesthood'], marks: [3, 7] },
      outcomes: [
        { text: 'The first leaper was thrown at once. The games were stopped, and the crowd went home in silence.', people: -0.02, clears: ['bull-taken'] },
        { text: 'Three leapers vaulted its back and the crowd roared. The bull was sacrificed at dusk, and every house ate.', gain: { favour: 0.25, food: 0.1 }, mods: { growth: 0.15 }, days: 2, sky: 'festival', clears: ['bull-taken'] },
        { text: 'The leapers danced between the horns and over the back, and the crowd sang until dawn. Strangers from three harbours have asked for next year.', gain: { favour: 0.4, food: 0.15 }, mods: { growth: 0.25 }, days: 3, sky: 'festival', clears: ['bull-taken'] },
      ],
    }],
  },
  {
    id: 'the-bull-walks-down', kind: 'scenario', name: 'The Bull Walks Down', emblem: 'bull', once: true, urgent: true,
    text: 'The black bull has come down from the hills on its own, and is standing in the market place. Nobody dares to go near it.',
    when: { flags: ['bull-sacred'], after: 2 },
    options: [{
      label: 'Greet it as the god',
      judge: { aspects: ['faith'], techs: ['shrines', 'offerings'], marks: [2, 6] },
      outcomes: [
        { text: 'The bull threw a stall across the square and went back to the hills. The priests said the god was displeased.', lose: { food: 0.08 }, clears: ['bull-sacred'] },
        { text: 'The priests led it round the square with flowers on its horns, and it let itself be led. It went home when it was ready.', gain: { favour: 0.15 }, clears: ['bull-sacred'] },
        { text: 'It stood in the square until sunset, and every house brought it something. Then it walked back up the mountain, and the town counted it a blessing.', gain: { favour: 0.35 }, mods: { growth: 0.2 }, days: 2, sky: 'festival', clears: ['bull-sacred'] },
      ],
    }],
  },

  // ------------------------------------------------ The oracle's riddle
  {
    id: 'riddle-from-the-oracle', kind: 'scenario', name: 'A Riddle from the Oracle', emblem: 'omen', once: true,
    text: 'A runner has come down from the oracle with a message for the town. It is a single line, and nobody can say what it means.',
    when: { techs: ['oracle'] },
    options: [
      {
        label: 'Puzzle it out',
        outcomes: [{ text: 'The elders sat over it for a day and a night, and each had a different idea what it meant.', sets: ['riddle-puzzled'] }],
      },
      {
        label: 'Ask the priestess', price: { favour: 0.1 },
        outcomes: [{ text: 'A gift was sent up the mountain, with a request for a plainer word. The runner went back the way he came.', sets: ['riddle-asked'] }],
      },
    ],
  },
  {
    id: 'riddle-answered', kind: 'scenario', name: 'The Riddle Answered', emblem: 'omen', once: true, urgent: true,
    text: 'The elders have settled on a reading of the oracle’s line. A boy has been sent up the mountain to say so, and the whole town is waiting to know if they are right.',
    when: { flags: ['riddle-puzzled'], after: 2 },
    options: [{
      label: 'Act on it',
      judge: { aspects: ['order'], techs: ['assembly', 'script', 'law'], marks: [6, 12] },
      outcomes: [
        { text: 'They had read it backwards. The town acted on the wrong thing, and a season’s work was undone.', lose: { food: 0.1 }, clears: ['riddle-puzzled'] },
        { text: 'The reading was half right. The town profited a little, and the elders argued about the other half.', gain: { food: 0.1 }, clears: ['riddle-puzzled'] },
        { text: 'It was exactly right, and the town was ready for what the line foretold. The oracle added the elders’ reading to its own record.', gain: { food: 0.2, favour: 0.15 }, knowledge: 2, clears: ['riddle-puzzled'] },
      ],
    }],
  },
  {
    id: 'priestess-answers', kind: 'scenario', name: 'The Priestess Answers', emblem: 'omen', once: true, urgent: true,
    text: 'The priestess has sent the runner back with a plainer word. It is not a welcome one, and she says it is the last she will give.',
    when: { flags: ['riddle-asked'], after: 2 },
    options: [{
      label: 'Heed her',
      judge: { aspects: ['faith'], techs: ['oracle', 'priesthood', 'offerings'], marks: [6, 12] },
      outcomes: [
        { text: 'The town heard her, and did half of what she said. What was left undone cost them.', lose: { timber: 0.1 }, clears: ['riddle-asked'] },
        { text: 'The town did what she asked, and what she warned of passed them by.', gain: { favour: 0.15 }, clears: ['riddle-asked'] },
        { text: 'The town did all she asked and more. The priestess was heard to say that this is the kind of place the god prefers.', gain: { favour: 0.35 }, people: 0.03, clears: ['riddle-asked'] },
      ],
    }],
  },

  // ------------------------------------------------ The suitor
  {
    id: 'suitor-across-the-water', kind: 'scenario', name: 'A Suitor from Across the Water', emblem: 'stranger', once: true,
    text: 'A young man from a harbour town across the water has come with three ships and a gift of tripods. He has asked for the hand of a daughter of the first families.',
    when: { day: 6, people: 18 },
    options: [
      {
        label: 'Receive him as a guest', price: { food: 0.08 },
        outcomes: [{ text: 'He was given the best room and the best wine. The house of the bride began to count the cost.', sets: ['suitor-guest'] }],
      },
      {
        label: 'Send him away',
        outcomes: [{ text: 'The elders said the daughter was too young, and the ships were told to be gone by the next tide. He bowed, and sailed.', sets: ['suitor-spurned'] }],
      },
    ],
  },
  {
    id: 'the-wedding-feast', kind: 'scenario', name: 'The Wedding Feast', emblem: 'feast', once: true, urgent: true,
    text: 'The bride has said yes, and the whole town is in the street. Boats are coming across from the far shore with guests and gifts.',
    when: { flags: ['suitor-guest'], after: 2 },
    options: [{
      label: 'Hold the feast',
      judge: { aspects: ['order', 'faith'], techs: ['guests', 'feasting'], marks: [4, 10] },
      outcomes: [
        { text: 'The guests quarrelled over their seats. The feast went on, but the families went home angry.', lose: { food: 0.1 }, clears: ['suitor-guest'] },
        { text: 'It was a fine feast, and the two houses were joined. The groom’s ships sailed home laden with oil.', gain: { favour: 0.15 }, clears: ['suitor-guest'] },
        { text: 'The singers sang until the sun came up. The groom’s father has promised his ships to the town, and his sons have asked to settle here.', gain: { favour: 0.3, timber: 0.2 }, people: 0.06, mods: { barter: 0.1 }, days: 3, sky: 'festival', clears: ['suitor-guest'] },
      ],
    }],
  },
  {
    id: 'the-suitors-fleet', kind: 'scenario', name: 'The Suitor’s Fleet', emblem: 'spear', once: true, urgent: true,
    text: 'The young man has come back, with a dozen ships and no gifts. His father says the insult must be answered.',
    when: { flags: ['suitor-spurned'], after: 3 },
    options: [{
      label: 'Meet him on the shore',
      judge: { aspects: ['might'], techs: ['levy', 'shields', 'watch'], buildings: ['wall'], marks: [3, 7] },
      outcomes: [
        { text: 'The fleet landed in the night and burned the net sheds. The elders paid in grain and in apology.', lose: { food: 0.2, timber: 0.1 }, clears: ['suitor-spurned'] },
        { text: 'The levy held the beach, and a settlement was reached over a jar of wine. The town paid for the damage.', lose: { food: 0.06 }, clears: ['suitor-spurned'] },
        { text: 'The levy was drawn up in rank on the sand, and the fleet saw it and sat down to talk. The elders gave a feast, and the matter was dropped.', gain: { favour: 0.1 }, clears: ['suitor-spurned'] },
      ],
    }],
  },

  // ------------------------------------------------ The ship on the rocks
  {
    id: 'ship-on-the-rocks', kind: 'scenario', name: 'A Ship on the Rocks', emblem: 'boat', once: true,
    text: 'A ship is aground on the rocks below the headland, and the surf is breaking over her. People can be seen clinging to the deck.',
    when: { day: 4 },
    options: [
      {
        label: 'Launch the boats', price: { timber: 0.05 },
        outcomes: [{ text: 'The fishing boats went out through the surf with ropes and no orders. Nobody knew whether they would come back.', sets: ['wreck-rescue'] }],
      },
      {
        label: 'Wait for the tide',
        outcomes: [{ text: 'The elders said the sea would give the ship up by morning, and that nobody should risk a boat for it.', sets: ['wreck-salvage'] }],
      },
    ],
  },
  {
    id: 'survivors-are-grateful', kind: 'scenario', name: 'The Survivors', emblem: 'merchant', once: true, urgent: true,
    text: 'The people from the wreck are sitting round the town hearth in borrowed cloaks. Their leader says his house will not forget this, and asks what the town needs.',
    when: { flags: ['wreck-rescue'], after: 2 },
    options: [{
      label: 'Ask for a ship’s help',
      judge: { aspects: ['trade'], techs: ['barter', 'longboats', 'marketday'], marks: [2, 6] },
      outcomes: [
        { text: 'They had little to give, and no captain to give it. They promised a gift and sailed in a hired boat.', gain: { timber: 0.1 }, clears: ['wreck-rescue'] },
        { text: 'The survivors paid out what they could from the cargo that washed up. The town had the first choice of it.', gain: { timber: 0.2, brick: 0.15 }, clears: ['wreck-rescue'] },
        { text: 'Their house sent a ship the next spring with a hold of tin and timber. It has asked for a berth every year since.', gain: { timber: 0.3, brick: 0.25 }, mods: { barter: 0.1 }, days: 3, sky: 'visitors', clears: ['wreck-rescue'] },
      ],
    }],
  },
  {
    id: 'owners-kin-come', kind: 'scenario', name: 'The Owner’s Kin', emblem: 'quarrel', once: true, urgent: true,
    text: 'Men have rowed in from the next bay and are standing on the beach. They say the ship that was wrecked was theirs, and the cargo that washed up is theirs too.',
    when: { flags: ['wreck-salvage'], after: 3 },
    options: [
      {
        label: 'Hear them out',
        judge: { aspects: ['order'], techs: ['assembly', 'law'], marks: [2, 6] },
        outcomes: [
          { text: 'There was no way of settling who owned what. The men went home and came back with more men.', lose: { food: 0.15, timber: 0.1 }, clears: ['wreck-salvage'] },
          { text: 'The elders agreed to share the salvage. The men took their half and left with a grudge.', lose: { timber: 0.08 }, clears: ['wreck-salvage'] },
          { text: 'The assembly sat on the beach and heard every claim. The cargo was shared out fairly, and the men left friends.', gain: { favour: 0.1 }, clears: ['wreck-salvage'] },
        ],
      },
      {
        label: 'Hand it all back',
        outcomes: [{ text: 'Every plank and every jar was carried down to the shore. The men said little, but they remembered.', lose: { timber: 0.1 }, gain: { favour: 0.05 }, clears: ['wreck-salvage'] }],
      },
    ],
  },

  // ------------------------------------------------ The far mountain
  {
    id: 'smoke-on-the-horizon', kind: 'scenario', name: 'Smoke on the Horizon', emblem: 'fire', once: true,
    text: 'A pillar of smoke is standing on the southern horizon, as high as a mountain. The sea has gone a strange colour, and the sun is red.',
    when: { day: 6 },
    options: [
      {
        label: 'Haul the boats uphill',
        outcomes: [{ text: 'The whole fleet was rolled up the slope on logs, and grumbling was heard. The sea lay quiet and shining below.', sets: ['mountain-ready'] }],
      },
      {
        label: 'Make offerings', price: { food: 0.08 },
        outcomes: [{ text: 'The priests took oil and barley down to the shore and poured it into the sea. The smoke did not change.', sets: ['mountain-offered'] }],
      },
    ],
  },
  {
    id: 'the-sea-draws-back', kind: 'scenario', name: 'The Sea Draws Back', emblem: 'wave', once: true, urgent: true,
    text: 'The sea has gone out beyond the rocks, leaving the harbour floor bare. The lookouts are shouting from the headland, and the children are walking out to look.',
    when: { flags: ['mountain-ready'], after: 2 },
    options: [{
      label: 'Call everyone uphill',
      judge: { aspects: ['works'], techs: ['watch', 'harbour', 'quarrying'], marks: [2, 6] },
      outcomes: [
        { text: 'Many went out to look, and the wave caught them. The boats were safe, and the beach lay in ruins.', lose: { food: 0.1 }, people: -0.05, sky: 'flood', days: 1, clears: ['mountain-ready'] },
        { text: 'The wave came in at dusk and the town was on the hill. The lower lanes were scoured, and little else.', lose: { timber: 0.08 }, sky: 'flood', days: 1, clears: ['mountain-ready'] },
        { text: 'The lookouts rang the bell and the town was on the hill before the sea turned. Boats, sheds and people were safe, and the wave died against the mole.', gain: { favour: 0.1 }, sky: 'flood', days: 1, clears: ['mountain-ready'] },
      ],
    }],
  },
  {
    id: 'ash-on-the-water', kind: 'scenario', name: 'Ash on the Water', emblem: 'star', once: true, urgent: true,
    text: 'A grey snow is falling on the bay. It lies on the boats, the roofs and the terraces, and the water has a scum on it that nobody will drink.',
    when: { flags: ['mountain-offered'], after: 2 },
    options: [{
      label: 'Sweep and cover',
      judge: { aspects: ['faith'], techs: ['springs', 'offerings'], marks: [2, 6] },
      outcomes: [
        { text: 'The ash got into every jar. The goats sickened and the terraces were poisoned for a season.', lose: { food: 0.2 }, mods: { output: { farm: -0.2 } }, days: 2, sky: 'dust', clears: ['mountain-offered'] },
        { text: 'The women swept the roofs and covered the cisterns. A few days of ash and a few days of worry.', lose: { food: 0.06 }, days: 1, sky: 'dust', clears: ['mountain-offered'] },
        { text: 'The springs were covered and the offerings were repeated. When the rain washed the ash off, the terraces were richer for it.', mods: { output: { farm: 0.15 } }, days: 3, sky: 'dust', clears: ['mountain-offered'] },
      ],
    }],
  },

  // ------------------------------------------------ The cove
  {
    id: 'whose-cove', kind: 'scenario', name: 'Whose Cove?', emblem: 'quarrel', once: true,
    text: 'The fishermen and the farmers both want the small cove under the headland. The first wants it for the boats, and the second for the goats and the water.',
    when: { techs: ['assembly'], people: 18 },
    options: [
      {
        label: 'Judge it by custom',
        outcomes: [{ text: 'The elders asked who had used the cove first, and the oldest men were called to speak. The answer was long in coming.', sets: ['cove-custom'] }],
      },
      {
        label: 'Draw lots',
        outcomes: [{ text: 'Two pebbles were put in a jar, and a child drew one out. Everyone accepted it, though not all of them liked it.', sets: ['cove-lots'] }],
      },
    ],
  },
  {
    id: 'the-custom-holds', kind: 'scenario', name: 'The Custom Holds', emblem: 'quarrel', once: true, urgent: true,
    text: 'The old men have named the cove for the fishermen, and said the farmers may water their goats at the spring. The farmers are not sure they heard it right.',
    when: { flags: ['cove-custom'], after: 2 },
    options: [{
      label: 'Set it down for all',
      judge: { aspects: ['order'], techs: ['assembly', 'law'], marks: [2, 6] },
      outcomes: [
        { text: 'Nobody had written it down, and nobody agreed on what it said. The farmers drove their goats down at dawn.', lose: { food: 0.08 }, clears: ['cove-custom'] },
        { text: 'The elders repeated the words, and both sides nodded. The cove was marked with two stones.', gain: { food: 0.1 }, clears: ['cove-custom'] },
        { text: 'The ruling was set down on a tablet and a stone was set on the shore. The fishermen mend their nets beside the farmers’ goats and nobody minds.', gain: { food: 0.2, favour: 0.1 }, clears: ['cove-custom'] },
      ],
    }],
  },
  {
    id: 'the-losers-grudge', kind: 'scenario', name: 'The Loser’s Grudge', emblem: 'quarrel', once: true, urgent: true,
    text: 'The farmers drew the short pebble, and the fishermen have the cove. A farmer has been seen cutting the mooring ropes by night.',
    when: { flags: ['cove-lots'], after: 2 },
    options: [{
      label: 'Call the farmers in',
      judge: { aspects: ['order'], techs: ['guests', 'law'], marks: [2, 6] },
      outcomes: [
        { text: 'The farmer was beaten in the lane and his kin took revenge. A boat was burned, and the cove stood empty for a week.', lose: { timber: 0.12 }, people: -0.02, clears: ['cove-lots'] },
        { text: 'The farmers were heard, and given the right to the spring. The ropes were retied, and the grudge was buried under a sullen peace.', gain: { food: 0.05 }, clears: ['cove-lots'] },
        { text: 'The elders gave the farmers a share of the cove’s catch, and the quarrel was dropped. The fishermen taught the farmers to mend nets.', gain: { food: 0.15, favour: 0.1 }, clears: ['cove-lots'] },
      ],
    }],
  },
];
