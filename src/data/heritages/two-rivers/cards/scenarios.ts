import type { CardDef } from '../../../cards/types';

/**
 * Stories: several cards told over several days. A choice leaves a mark on the
 * city (`sets`); the card that follows asks for that mark (`when.flags`) and is
 * `urgent`, so it is dealt as soon as it can be. Every story card is `once`.
 *
 * Marks are named after their story, so stories never tangle.
 */
export const SCENARIOS: readonly CardDef[] = [
  // ------------------------------------------------ The stranger with a fever
  {
    id: 'stranger-at-the-edge', kind: 'scenario', name: 'The Stranger with a Fever', emblem: 'stranger', once: true,
    text: 'A man lies at the edge of the settlement, burning with fever. He has a trader’s seal on a cord round his neck.',
    when: { day: 3 },
    options: [
      {
        label: 'Take him in', price: { food: 0.05 },
        outcomes: [{ text: 'He was carried to a hearth and given water. The house that took him in hopes it has not done a foolish thing.', sets: ['stranger-nursed'] }],
      },
      {
        label: 'Leave food and keep away',
        outcomes: [{ text: 'A bowl and a jar were left within his reach. In the morning he was gone.', sets: ['stranger-left'] }],
      },
    ],
  },
  {
    id: 'stranger-fever-breaks', kind: 'scenario', name: 'The Fever Breaks', emblem: 'sickness', once: true, urgent: true,
    text: 'Three nights the stranger has raved by the hearth. Tonight it will turn one way or the other, for him and for the house.',
    when: { flags: ['stranger-nursed'] },
    options: [{
      label: 'Sit up with him',
      judge: { aspects: ['faith'], techs: ['wells'], marks: [2, 6] },
      outcomes: [
        { text: 'He lived. The fever went through the house before it left, and four were buried.', people: -0.07, clears: ['stranger-nursed'], sets: ['stranger-debt'] },
        { text: 'He lived, and so did everyone else. He left at dawn without a word, but he looked back.', clears: ['stranger-nursed'], sets: ['stranger-debt'] },
        { text: 'By morning he was sitting up and asking the name of the city. He swore on his seal to remember it.', gain: { favour: 0.15 }, clears: ['stranger-nursed'], sets: ['stranger-debt'] },
      ],
    }],
  },
  {
    id: 'stranger-returns', kind: 'scenario', name: 'A Debt Remembered', emblem: 'boat', once: true, urgent: true,
    text: 'The man the city nursed has come back up the river with three laden boats. He says a debt is a debt.',
    when: { flags: ['stranger-debt'], after: 3 },
    options: [{
      label: 'Welcome him',
      judge: { aspects: ['trade'], techs: ['boats', 'barter'], marks: [2, 6] },
      outcomes: [
        { text: 'He unloaded his gift on the bank and was gone by evening. There was nowhere to do business.', gain: { timber: 0.2, brick: 0.2 }, clears: ['stranger-debt'] },
        { text: 'He paid his debt in timber, brick and grain, and stayed a day to look the place over.', gain: { food: 0.2, timber: 0.3, brick: 0.3 }, clears: ['stranger-debt'] },
        { text: 'He paid his debt and then set up his scales. His house will trade here from now on.', gain: { food: 0.2, timber: 0.3, brick: 0.3 }, mods: { barter: 0.1, forage: { knowledge: 6 } }, days: 3, sky: 'visitors', clears: ['stranger-debt'] },
      ],
    }],
  },
  {
    id: 'stranger-asked-after', kind: 'scenario', name: 'Asked After', emblem: 'caravan', once: true, urgent: true,
    text: 'A caravan has halted outside the settlement. Its master asks, coldly, after a man of his house who fell sick near here.',
    when: { flags: ['stranger-left'], after: 2 },
    options: [
      {
        label: 'Tell him the truth',
        judge: { aspects: ['order'], techs: ['council', 'law'], marks: [2, 6] },
        outcomes: [
          { text: 'Nobody could agree what had happened. The caravan went round the valley, and will again.', mods: { growth: -0.15, barter: -0.1 }, days: 3, clears: ['stranger-left'] },
          { text: 'He heard it out, said nothing, and led his donkeys on without trading.', clears: ['stranger-left'] },
          { text: 'The elders spoke plainly and showed him the bowl that was left. He nodded, and opened his packs.', gain: { timber: 0.15, brick: 0.15 }, clears: ['stranger-left'] },
        ],
      },
      {
        label: 'Pay for the man', price: { food: 0.15 },
        outcomes: [{ text: 'Grain was measured out as the price of a life. The caravan master took it, and the matter is closed.', gain: { favour: 0.1 }, clears: ['stranger-left'] }],
      },
    ],
  },

  // ------------------------------------------------------- The stolen ox
  {
    id: 'ox-gone', kind: 'scenario', name: 'An Ox Is Missing', emblem: 'beast', once: true,
    text: 'A farmer’s ox has been found half butchered in a reed hut at the edge of the fields. The man in the hut says he was starving, and does not deny it.',
    when: { day: 3 },
    options: [
      {
        label: 'Have him flogged',
        outcomes: [{ text: 'The elders had him flogged at the gate and bound to the farmer for a year. The farmer was satisfied, and the thief’s family were not.', sets: ['ox-thief-punished'] }],
      },
      {
        label: 'Make him work it off',
        outcomes: [{ text: 'He was set to work in the farmer’s fields until the ox was paid for. He said little, and ate what he was given.', sets: ['ox-thief-mercy'] }],
      },
    ],
  },
  {
    id: 'ox-thief-brothers', kind: 'scenario', name: 'The Thief’s Brothers', emblem: 'spear', once: true, urgent: true,
    text: 'The thief’s brothers have come up from the marsh with clubs and fish spears, and say the city owes them for his back. The gate is shut.',
    when: { flags: ['ox-thief-punished'], after: 2 },
    options: [
      {
        label: 'Hold the gate',
        judge: { aspects: ['might'], techs: ['levy', 'shields', 'watch'], marks: [3, 7] },
        outcomes: [
          { text: 'There was no watch and no one in arms. They broke the gate posts and took what they could carry.', lose: { food: 0.15, timber: 0.1 }, people: -0.04, clears: ['ox-thief-punished'] },
          { text: 'The few men with shields held the gate until the brothers tired. A barn outside the wall was burned.', lose: { food: 0.06 }, clears: ['ox-thief-punished'] },
          { text: 'The watch stood to arms along the wall, and the brothers counted the shields and went home.', gain: { favour: 0.1 }, clears: ['ox-thief-punished'] },
        ],
      },
      {
        label: 'Pay for the man’s back', price: { food: 0.1 },
        outcomes: [{ text: 'Grain was sent out to the gate on a sledge. The brothers took it, said nothing more and did not come back.', clears: ['ox-thief-punished'] }],
      },
    ],
  },
  {
    id: 'ox-thief-repays', kind: 'scenario', name: 'The Debt Is Worked Off', emblem: 'beast', once: true, urgent: true,
    text: 'The ox is paid for. The man who killed it asks to stay on, and the farmer says he has never worked harder. Others in the lane are less sure.',
    when: { flags: ['ox-thief-mercy'], after: 3 },
    options: [
      {
        label: 'Give him a field',
        judge: { aspects: ['order'], techs: ['council', 'law'], marks: [3, 7] },
        outcomes: [
          { text: 'There was no law to hold him. He left in the night with the farmer’s second ox and a sack of seed.', lose: { food: 0.1 }, clears: ['ox-thief-mercy'] },
          { text: 'The elders gave him a small field and a witness. He worked it, and neighbours kept an eye on him.', gain: { food: 0.1 }, clears: ['ox-thief-mercy'] },
          { text: 'The elders gave him land and a place in the council of the lane. He knows the marshes better than anyone, and has offered to guide the hunters.', gain: { food: 0.1 }, clears: ['ox-thief-mercy'], sets: ['ox-thief-guide'] },
        ],
      },
      {
        label: 'Send him on his way',
        outcomes: [{ text: 'He took his bundle and went downriver. Nobody saw him go, and nobody was sorry.', clears: ['ox-thief-mercy'] }],
      },
    ],
  },
  {
    id: 'ox-thief-guide', kind: 'scenario', name: 'The Marsh Guide', emblem: 'beast', once: true, urgent: true,
    text: 'The man who once stole an ox knows every path through the reed beds. He says there is a herd of wild cattle half a day south, and he will lead the hunters there.',
    when: { flags: ['ox-thief-guide'], after: 2 },
    options: [{
      label: 'Follow him',
      judge: { aspects: ['might'], techs: ['slings', 'levy'], marks: [3, 7] },
      outcomes: [
        { text: 'There were too few hunters and no one to work the flanks. The herd broke, and a hunter was gored.', gain: { food: 0.15 }, people: -0.03, clears: ['ox-thief-guide'] },
        { text: 'Slingers on the flanks turned the herd into the reeds, and the meat was carried home on poles.', gain: { food: 0.3 }, clears: ['ox-thief-guide'] },
        { text: 'The levy drove the herd into a pen of poles and thorn. The guide was given the place of honour at the feast.', gain: { food: 0.45, favour: 0.1 }, clears: ['ox-thief-guide'] },
      ],
    }],
  },

  // ------------------------------------------------ The girl who dreams of water
  {
    id: 'dreaming-girl', kind: 'scenario', name: 'The Girl Who Dreams of Water', emblem: 'flood', once: true,
    text: 'A girl of nine says she has dreamed three nights that the river stood up like a wall and walked into the fields. Her mother has begun to move her own grain.',
    when: { day: 4 },
    options: [
      {
        label: 'Heed the girl', price: { timber: 0.08 },
        outcomes: [{ text: 'The elders sent crews to raise the ditch banks and move the stores to higher ground. Some thought it a waste of timber.', sets: ['child-believed'] }],
      },
      {
        label: 'Pay it no heed',
        outcomes: [{ text: 'The elders told the family to stop frightening the neighbours. The girl was put to the loom and told to dream of something else.', sets: ['child-doubted'] }],
      },
    ],
  },
  {
    id: 'river-stands-ready', kind: 'scenario', name: 'The River Rises', emblem: 'flood', once: true, urgent: true,
    text: 'The river rose in the night, as the girl said, and is already lapping at the banks the crews raised. Whether they were high enough is about to be known.',
    when: { flags: ['child-believed'], after: 2 },
    options: [{
      label: 'Watch the banks',
      judge: { aspects: ['works'], techs: ['earthworks', 'shaduf', 'mudbrick'], marks: [3, 7] },
      outcomes: [
        { text: 'The banks were too low where it mattered. Some barley was lost, though less than if nothing had been done.', lose: { food: 0.12 }, mods: { output: { farm: -0.1 } }, days: 1, sky: 'flood', clears: ['child-believed'] },
        { text: 'The banks held in most places, and the stores on the high ground were dry. The girl’s name was spoken in every lane.', gain: { favour: 0.1 }, days: 1, sky: 'flood', clears: ['child-believed'] },
        { text: 'The water was led into the fields by the new ditches and left black silt. People walked past the girl’s door to touch the lintel.', gain: { food: 0.2, favour: 0.15 }, mods: { output: { farm: 0.25 } }, days: 2, sky: 'flood', clears: ['child-believed'], sets: ['child-oracle'] },
      ],
    }],
  },
  {
    id: 'river-stands-unready', kind: 'scenario', name: 'The River Stands Up', emblem: 'flood', once: true, urgent: true,
    text: 'The river rose in the night and is across the low fields. The girl’s mother is at the gate with a bundle of grain on her head, saying nothing.',
    when: { flags: ['child-doubted'], after: 2 },
    options: [{
      label: 'Save what can be saved',
      judge: { aspects: ['works'], techs: ['earthworks', 'shaduf', 'mudbrick'], marks: [4, 9] },
      outcomes: [
        { text: 'Nothing was ready. The water took the low fields and the stores in them, and people moved to the high ground.', lose: { food: 0.3, timber: 0.15 }, people: -0.06, mods: { output: { farm: -0.4 } }, days: 2, sky: 'flood', clears: ['child-doubted'] },
        { text: 'Some old banks held, and some did not. What the girl had said was remembered with shame.', lose: { food: 0.12 }, mods: { output: { farm: -0.15 } }, days: 1, sky: 'flood', clears: ['child-doubted'] },
        { text: 'The old ditches and banks, built for other reasons, took the water. The girl was looked at with unease, and nobody spoke of what had been said to her.', days: 1, sky: 'flood', clears: ['child-doubted'] },
      ],
    }],
  },
  {
    id: 'questions-for-the-girl', kind: 'scenario', name: 'Questions for the Girl', emblem: 'omen', once: true, urgent: true,
    text: 'People now bring the girl questions about births, rains and lost goats. Her mother says she is tired, and the elders must decide what she is to be.',
    when: { flags: ['child-oracle'], after: 3 },
    options: [
      {
        label: 'Give her to the shrine',
        judge: { aspects: ['faith'], techs: ['offerings', 'omens', 'shrines'], marks: [3, 7] },
        outcomes: [
          { text: 'The shrine did not know what to do with her, and she came home in tears. The matter was dropped.', gain: { favour: 0.05 }, clears: ['child-oracle'] },
          { text: 'She sat at the shrine door and was asked about the weather, and was sometimes right.', gain: { favour: 0.15 }, clears: ['child-oracle'] },
          { text: 'The priests wrote down what she said and tested it against the year. People came from other towns to ask her.', gain: { favour: 0.3 }, mods: { growth: 0.2 }, days: 2, clears: ['child-oracle'] },
        ],
      },
      {
        label: 'Let her be a child',
        outcomes: [{ text: 'The elders told the crowd to go home. The girl went back to the loom, and her mother was grateful.', gain: { favour: 0.05 }, clears: ['child-oracle'] }],
      },
    ],
  },

  // ----------------------------------------------- Two brothers and a field
  {
    id: 'two-brothers', kind: 'scenario', name: 'Two Brothers, One Field', emblem: 'quarrel', once: true,
    text: 'Two brothers have brought a quarrel to the elders. Their father left one field and no word about which of them should have it.',
    when: { day: 5, people: 14 },
    options: [
      {
        label: 'Give it to the elder',
        outcomes: [{ text: 'The elder brother took the field and the plough. The younger said nothing, and left the square with his jaw set.', sets: ['brothers-elder'] }],
      },
      {
        label: 'Divide it between them',
        outcomes: [{ text: 'A cord was stretched down the middle of the field, and each brother took a half. Neither was pleased.', sets: ['brothers-split'] }],
      },
    ],
  },
  {
    id: 'younger-brother', kind: 'scenario', name: 'The Younger Brother', emblem: 'stranger', once: true, urgent: true,
    text: 'The younger brother has packed his tools. He says he will take his skills to another city, unless the elders find him something to do here.',
    when: { flags: ['brothers-elder'], after: 3 },
    options: [
      {
        label: 'Offer him a place',
        judge: { aspects: ['order'], techs: ['council', 'tokens'], marks: [3, 7] },
        outcomes: [
          { text: 'The elders had nothing to offer. He left in anger and took two other families with him.', people: -0.06, clears: ['brothers-elder'] },
          { text: 'He was made a tally-keeper for the granary, and kept the accounts of the same field he had lost.', gain: { food: 0.08 }, clears: ['brothers-elder'] },
          { text: 'The elders set him over the ditch crews. He proved he could manage men, and his brother’s fields are watered first.', mods: { output: { farm: 0.15 } }, days: 2, clears: ['brothers-elder'] },
        ],
      },
      {
        label: 'Let him go',
        outcomes: [{ text: 'He went downriver with a pack and a younger apprentice, and the city lost a good pair of hands.', people: -0.03, clears: ['brothers-elder'] }],
      },
    ],
  },
  {
    id: 'divided-field', kind: 'scenario', name: 'The Divided Field', emblem: 'grain', once: true, urgent: true,
    text: 'The cord between the brothers has become a hedge and then a ditch. Their wives no longer share a well, and each half is watered at the other’s cost.',
    when: { flags: ['brothers-split'], after: 2 },
    options: [{
      label: 'Send the elders to mend it',
      judge: { aspects: ['plenty'], techs: ['shaduf', 'sowing', 'weirs'], marks: [3, 7] },
      outcomes: [
        { text: 'The new ditch drained one half and flooded the other. Both harvests failed, and the brothers blamed each other.', lose: { food: 0.1 }, clears: ['brothers-split'] },
        { text: 'A shared ditch was agreed, and both halves were watered. The brothers do not speak, but both ate.', gain: { food: 0.08 }, clears: ['brothers-split'], sets: ['brothers-kin'] },
        { text: 'They built a shaduf between the halves and worked it together. The first words in weeks were about the barley.', gain: { food: 0.15 }, clears: ['brothers-split'], sets: ['brothers-kin'] },
      ],
    }],
  },
  {
    id: 'wedding-between-halves', kind: 'scenario', name: 'A Wedding Between the Halves', emblem: 'feast', once: true, urgent: true,
    text: 'The elder brother’s son and the younger brother’s daughter mean to marry. Both families have asked the city to keep the day.',
    when: { flags: ['brothers-kin'], after: 2 },
    options: [{
      label: 'Keep the feast',
      judge: { aspects: ['faith'], techs: ['festivals', 'offerings'], marks: [3, 7] },
      outcomes: [
        { text: 'The feast was small, and the two families sat at opposite ends of it. The bride cried, and the groom was embarrassed.', gain: { favour: 0.1 }, clears: ['brothers-kin'] },
        { text: 'The shrine blessed the match, and the whole lane ate at the long table. The field is to be one again.', gain: { favour: 0.25 }, mods: { growth: 0.15 }, days: 1, sky: 'festival', clears: ['brothers-kin'] },
        { text: 'The festival went on three nights, with songs and music. Both families gave to the shrine, and guests from three villages asked about houses.', gain: { favour: 0.4 }, people: 0.05, mods: { growth: 0.2 }, days: 2, sky: 'festival', clears: ['brothers-kin'] },
      ],
    }],
  },

  // ------------------------------------------------------ The beast of the marsh
  {
    id: 'beast-of-the-marsh', kind: 'scenario', name: 'The Beast of the Marsh', emblem: 'beast', once: true,
    text: 'Hunters have taken a great boar alive in the reed beds, and dragged it to the gate in a net. It is the size of a calf, and half the city has come to look.',
    when: { day: 5 },
    options: [
      {
        label: 'Show it to the people',
        outcomes: [{ text: 'It was put in a pit by the gate with a rope strung round the edge. People came from the farms to look.', sets: ['beast-shown'] }],
      },
      {
        label: 'Give it to the shrine',
        outcomes: [{ text: 'The priests took it into the shrine court with garlands on its tusks, and said the god had sent it.', sets: ['beast-offered'] }],
      },
    ],
  },
  {
    id: 'crowd-at-the-pit', kind: 'scenario', name: 'The Crowd at the Pit', emblem: 'beast', once: true, urgent: true,
    text: 'The beast has been in the pit three days. Crowds come from every village, and the walls of the pit are cracking under their feet.',
    when: { flags: ['beast-shown'], after: 2 },
    options: [
      {
        label: 'Strengthen the pit',
        judge: { aspects: ['might'], techs: ['levy', 'earthworks', 'shields'], marks: [3, 7] },
        outcomes: [
          { text: 'The walls gave way and the beast broke out, goring three people before it was killed. The crowd ran, and the pit was left a ruin.', lose: { food: 0.08 }, people: -0.06, clears: ['beast-shown'] },
          { text: 'Timber props and a rope of guards held the pit all week. The visitors went home with their stories.', gain: { food: 0.1 }, clears: ['beast-shown'] },
          { text: 'The levy faced the pit in timber and kept the crowd back. Visitors came from three valleys and went home with tales of the city.', gain: { food: 0.2, favour: 0.1 }, clears: ['beast-shown'], sets: ['beast-fame'] },
        ],
      },
      {
        label: 'Kill it and feast',
        outcomes: [{ text: 'The beast was killed at dusk and roasted before the whole crowd. It was the best meal the city had eaten in months.', gain: { food: 0.15 }, clears: ['beast-shown'] }],
      },
    ],
  },
  {
    id: 'beast-at-the-shrine', kind: 'scenario', name: 'The Beast at the Shrine', emblem: 'omen', once: true, urgent: true,
    text: 'The beast has been kept three days in the shrine court, fed on barley and garlanded. The priests are to decide how the god will receive it.',
    when: { flags: ['beast-offered'], after: 2 },
    options: [
      {
        label: 'Offer it at the festival',
        judge: { aspects: ['faith'], techs: ['offerings', 'festivals', 'shrines'], marks: [3, 7] },
        outcomes: [
          { text: 'The rite was clumsy. The beast broke its tether and ran through the market, and the people took it for ill luck.', lose: { favour: 0.1 }, clears: ['beast-offered'] },
          { text: 'The rite was done as it should be, and the meat was shared among the poor.', gain: { favour: 0.2 }, clears: ['beast-offered'] },
          { text: 'The priests knew the rite, and the festival was long remembered. Pilgrims came from other valleys to see the place.', gain: { favour: 0.35 }, mods: { growth: 0.15 }, days: 2, sky: 'festival', clears: ['beast-offered'], sets: ['beast-fame'] },
        ],
      },
      {
        label: 'Release it in the hills',
        outcomes: [{ text: 'The priests said the god would prefer it free. It was led to the hills in the dark, and some of the people grumbled.', gain: { favour: 0.05 }, clears: ['beast-offered'] }],
      },
    ],
  },
  {
    id: 'tale-of-the-beast', kind: 'scenario', name: 'The Tale Goes Down the River', emblem: 'boat', once: true, urgent: true,
    text: 'A story is going down the river of the city that took the great beast of the marshes. Boatmen are putting in at the landing to see for themselves.',
    when: { flags: ['beast-fame'], after: 3 },
    options: [{
      label: 'Welcome the sightseers',
      judge: { aspects: ['trade'], techs: ['boats', 'barter', 'traders'], marks: [3, 7] },
      outcomes: [
        { text: 'There was nothing to sell and nowhere to lodge them. They looked, laughed and went home.', gain: { food: 0.05 }, clears: ['beast-fame'] },
        { text: 'The market sold them a good deal of bread and cloth, and the landing was busy for days.', gain: { food: 0.1, timber: 0.15 }, clears: ['beast-fame'] },
        { text: 'The market sold to every boat that came. Some of them stayed for the season, and the story was told in the city’s own words.', gain: { food: 0.15, timber: 0.2 }, people: 0.06, mods: { barter: 0.1 }, days: 2, sky: 'visitors', clears: ['beast-fame'] },
      ],
    }],
  },

  // ------------------------------------------------------ The smith and his rival
  {
    id: 'smith-at-the-gate', kind: 'scenario', name: 'A Smith Asks for a Hearth', emblem: 'ore', once: true,
    text: 'A bronze-smith with two apprentices and a cart of moulds asks to settle. His price is high: a forge, a stock of timber and the right to sell to whom he likes.',
    when: { epoch: [2, 2], techs: ['copper'], people: 30 },
    options: [
      {
        label: 'Meet his price', price: { timber: 0.2, brick: 0.1 },
        outcomes: [{ text: 'The forge was built to his drawing and the timber stacked beside it. He lit the fire himself, and the first pour was made that night.', sets: ['smith-settled'] }],
      },
      {
        label: 'Refuse his terms',
        outcomes: [{ text: 'The elders said the price was a city’s ransom. He loaded his cart and was seen next day at the ford, going downriver.', sets: ['smith-refused'] }],
      },
    ],
  },
  {
    id: 'the-forge-is-lit', kind: 'scenario', name: 'The Forge Is Lit', emblem: 'fire', once: true, urgent: true,
    text: 'The smith has been at his forge three days, and the fire has not gone out. He can make blades and plough points, but says he needs tin and better moulds.',
    when: { epoch: [2, 2], flags: ['smith-settled'], after: 2 },
    options: [
      {
        label: 'Give him what he needs', price: { brick: 0.1 },
        judge: { aspects: ['craft'], techs: ['bronze', 'moulds', 'tools'], marks: [7, 13] },
        outcomes: [
          { text: 'Without tin and with poor moulds, he made soft blades and poured the rest away in disgust.', knowledge: 0.8, clears: ['smith-settled'] },
          { text: 'Tin came up the river, and the first sound blades were made. Word spread, and other smiths began to ask questions.', knowledge: 1.6, clears: ['smith-settled'], sets: ['smith-rival'] },
          { text: 'The city’s moulds and the smith’s skill were well matched. Plough points, blades and a bronze bowl were made in a week.', knowledge: 2.5, mods: { knowledgePct: 0.2 }, days: 2, clears: ['smith-settled'], sets: ['smith-rival'] },
        ],
      },
      {
        label: 'Leave him to it',
        outcomes: [{ text: 'He made what he could with what he had. The blades were poor, and he said so.', knowledge: 0.8, clears: ['smith-settled'] }],
      },
    ],
  },
  {
    id: 'rival-smith', kind: 'scenario', name: 'The Rival Arrives', emblem: 'quarrel', once: true, urgent: true,
    text: 'A second smith, who says the first learned his trade at his father’s hearth, has arrived with a cart and a grievance. Both want the same clay bank.',
    when: { epoch: [2, 2], flags: ['smith-rival'], after: 3 },
    options: [
      {
        label: 'Judge between them',
        judge: { aspects: ['order'], techs: ['law', 'kingship', 'writing'], marks: [7, 13] },
        outcomes: [
          { text: 'There was no law to say whose bank it was. The smiths fought, one forge burned, and the loser left in the night.', lose: { timber: 0.1, brick: 0.1 }, people: -0.03, clears: ['smith-rival'] },
          { text: 'The elders gave each a share of the bank, and neither smith was content. Both went on working.', gain: { brick: 0.1 }, clears: ['smith-rival'] },
          { text: 'The judgement was written down and sealed. Both smiths were set to work, and the bronze coming out of the two forges improved the work of both.', gain: { timber: 0.15, brick: 0.2 }, mods: { output: { brickyard: 0.2 } }, days: 3, clears: ['smith-rival'] },
        ],
      },
      {
        label: 'Let them compete',
        outcomes: [{ text: 'The smiths worked against each other, and the quality of the work rose. Neither would speak to the other.', mods: { knowledgePct: 0.1 }, days: 2, clears: ['smith-rival'] }],
      },
    ],
  },
  {
    id: 'smoke-downriver', kind: 'scenario', name: 'Smoke Downriver', emblem: 'merchant', once: true, urgent: true,
    text: 'The smith who was turned away has set up his forge in the next city, and their blades are already being sold on the river road.',
    when: { epoch: [2, 2], flags: ['smith-refused'], after: 3 },
    options: [
      {
        label: 'Buy from his forge', price: { food: 0.15 },
        judge: { aspects: ['trade'], techs: ['weights', 'caravans', 'seals'], marks: [7, 13] },
        outcomes: [
          { text: 'He remembered the refusal and named a high price. The blades were good, and the city paid more than they were worth.', knowledge: 0.8, clears: ['smith-refused'] },
          { text: 'The blades were bought at a fair weight, and the city’s smiths studied how they were made.', knowledge: 1.6, clears: ['smith-refused'] },
          { text: 'Sealed weights and a trusted merchant settled the price. The smith sent a pupil with the blades, and the old grievance was dropped.', knowledge: 2.5, gain: { timber: 0.1 }, clears: ['smith-refused'] },
        ],
      },
      {
        label: 'Do without',
        outcomes: [{ text: 'The elders said the city had managed before. It went on without bronze, and watched its neighbour grow rich on blades.', mods: { growth: -0.1 }, days: 2, clears: ['smith-refused'] }],
      },
    ],
  },
];
