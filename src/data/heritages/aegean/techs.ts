import { defineTechs, type MasteryKey, type Perk, type TechSpec } from '../../techs';
import type { WorkId } from './works';

/**
 * The discoveries of the Aegean heritage, epochs I and II: the olive and the
 * vine, cut stone, the ship, and a city that argues in its agora.
 *
 * About three discoveries in five are the common spine every heritage learns,
 * under the same ids. The rest are the Aegean's own. Trade & Seafaring is its
 * favoured field, with a sixth discovery in every tier.
 */
export const TECH_IDS = [
  // Agriculture
  'sowing', 'olives', 'herding', 'pithoi', 'netting', 'terraces', 'plough', 'vines', 'wine', 'salting',
  // Craft & Metallurgy
  'pottery', 'carpentry', 'weaving', 'copper', 'wedges', 'wheel', 'bronze', 'cart', 'purple', 'tools',
  // Architecture
  'quarrying', 'palisade', 'springs', 'cisterns', 'megaron', 'ashlar', 'upper', 'greatwalls', 'paved', 'palace',
  // Warfare
  'levy', 'slings', 'shields', 'watch', 'raiding', 'spearwall', 'bow', 'galleys', 'arms', 'chariots',
  // Trade & Seafaring
  'barter', 'longboats', 'seafarers', 'mules', 'marketday', 'obsidian', 'seals', 'emporion', 'weights', 'seaways', 'harbour', 'colonies',
  // Faith & Culture
  'shrines', 'epics', 'offerings', 'tombs', 'games', 'priesthood', 'feasting', 'oracle', 'temple', 'patron',
  // Statecraft & Writing
  'assembly', 'tokens', 'guests', 'law', 'gangs', 'script', 'kingship', 'lawgivers', 'taxation', 'archives',
] as const;
type Id = (typeof TECH_IDS)[number];

const DEFS: Record<Id, TechSpec<Id, WorkId>> = {
  // ------------------------------------------------------------ Agriculture
  sowing: {
    tree: 'agriculture', tier: 1, name: 'Sowing & Harvest', ranks: 3, knowledge: 14, cost: { food: 10 },
    text: 'Seed corn is kept back, sown in rows and reaped together.',
    mods: { output: { farm: 0.08 } },
  },
  olives: {
    tree: 'agriculture', tier: 1, name: 'The Olive', needs: ['sowing'], knowledge: 22, cost: { timber: 25 },
    text: 'The wild olive is grafted and its fruit pressed. The oil feeds, lights and cleans.',
    unlocks: [['farm', 2]],
  },
  herding: {
    tree: 'agriculture', tier: 1, name: 'Herding', knowledge: 18, cost: { food: 20 },
    text: 'Goats are kept in a fold on ground too steep to plough, instead of hunted on the hills.',
    mods: { forage: { food: 6 } }, work: 'goats',
  },
  pithoi: {
    tree: 'agriculture', tier: 1, name: 'Storage Jars', needs: ['sowing'], knowledge: 20, cost: { timber: 20 },
    text: 'Jars as tall as a man, built up in coils, keep grain and oil from one harvest to the next.',
    unlocks: [['storehouse', 1]],
  },
  netting: {
    tree: 'agriculture', tier: 1, name: 'Nets & Traps', knowledge: 18, cost: { timber: 25 },
    text: 'Weighted nets for the shoals, and wicker pots for the octopus that hides in them.',
    mods: { output: { fishery: 0.2 } }, work: 'nets',
  },
  terraces: {
    tree: 'agriculture', tier: 2, name: 'Hillside Terraces', needs: ['olives'], ranks: 3, knowledge: 55, cost: { timber: 40, brick: 40 },
    text: 'Walls of dry stone hold a strip of soil on a slope that had none, one step above another.',
    mods: { output: { farm: 0.1 } }, work: 'terraces',
  },
  plough: {
    tree: 'agriculture', tier: 2, name: 'The Plough', needs: ['herding', 'carpentry'], knowledge: 65, cost: { timber: 60 },
    text: 'An ox and a wooden ard turn in a morning what ten hoes turn in a day.',
    unlocks: [['farm', 3]],
  },
  vines: {
    tree: 'agriculture', tier: 2, name: 'The Vine', needs: ['terraces'], knowledge: 70, cost: { food: 60, timber: 30 },
    text: 'Vines are trained on stakes along the high terraces, where nothing else would grow.',
    unlocks: [['farm', 4]], mods: { forage: { food: 8 } }, work: 'vineyard',
  },
  wine: {
    tree: 'agriculture', tier: 2, name: 'Wine', needs: ['pithoi', 'pottery'], knowledge: 65, cost: { food: 80 },
    text: 'Trodden, strained and laid down in sealed jars. It is poured for the gods first.',
    mods: { growth: 0.15, yields: { shrine: { favour: 3 } } },
  },
  salting: {
    tree: 'agriculture', tier: 2, name: 'Salt Fish', needs: ['netting'], knowledge: 65, cost: { timber: 50, brick: 30 },
    text: 'The sea is let into shallow pans and left to the sun. What it leaves keeps a catch all winter.',
    unlocks: [['fishery', 4]], mods: { eat: -0.05 }, work: 'saltpans',
  },

  // ----------------------------------------------------- Craft & Metallurgy
  pottery: {
    tree: 'craft', tier: 1, name: 'Kiln Pottery', knowledge: 18, cost: { timber: 20 },
    text: 'Clay fired in a closed kiln holds water, oil and grain.',
    mods: { storage: 60 },
  },
  carpentry: {
    tree: 'craft', tier: 1, name: 'Carpentry', knowledge: 16, cost: { timber: 30 },
    text: 'Pegged joints, the adze and the saw: timber that stays where it is put.',
    unlocks: [['woodcutter', 2], ['fishery', 2]],
  },
  weaving: {
    tree: 'craft', tier: 1, name: 'Weaving', knowledge: 20, cost: { food: 20 },
    text: 'Wool spun on a spindle and woven on an upright loom, the warp hung with clay weights.',
    unlocks: [['house', 2]],
  },
  copper: {
    tree: 'craft', tier: 1, name: 'Copper Smelting', needs: ['pottery'], knowledge: 30, cost: { timber: 40 },
    text: 'Green stone, roasted hot enough, runs out as metal.',
    mods: { output: { woodcutter: 0.15 }, buildSpeed: 0.1 },
  },
  wedges: {
    tree: 'craft', tier: 1, name: 'Wedge & Mallet', needs: ['quarrying', 'carpentry'], knowledge: 24, cost: { timber: 30 },
    text: 'Dry wooden wedges are driven into a seam and soaked, and the rock splits where it is told to.',
    unlocks: [['brickyard', 2]],
  },
  wheel: {
    tree: 'craft', tier: 2, name: "Potter's Wheel", needs: ['pottery'], knowledge: 50, cost: { timber: 30, brick: 30 },
    text: 'A spinning table throws in minutes what coiling took a day, and throws it thin enough to paint.',
    mods: { storage: 120 }, work: 'potter',
  },
  bronze: {
    tree: 'craft', tier: 2, name: 'Bronze Casting', needs: ['copper'], knowledge: 70, cost: { timber: 60, brick: 60 },
    text: 'Copper with a little tin, which has to come by sea, makes a metal that keeps an edge.',
    unlocks: [['woodcutter', 3]], mods: { buildSpeed: 0.1 }, work: 'smithy',
  },
  cart: {
    tree: 'craft', tier: 2, name: 'Wheel & Cart', needs: ['carpentry', 'wheel'], knowledge: 80, cost: { timber: 80 },
    text: 'Two solid wheels on an axle, and an ox to pull what twenty men carried.',
    unlocks: [['woodcutter', 4], ['brickyard', 4]],
  },
  purple: {
    tree: 'craft', tier: 2, name: 'Sea Purple', needs: ['weaving'], knowledge: 55, cost: { timber: 40, brick: 30 },
    text: 'Ten thousand sea snails, crushed and left to rot in the sun, dye one cloak a colour that never fades.',
    mods: { barter: 0.05, growth: 0.1 }, work: 'purple',
  },
  tools: {
    tree: 'craft', tier: 2, name: 'Bronze Tools', needs: ['bronze'], ranks: 3, knowledge: 80, cost: { timber: 30, brick: 30 },
    text: 'Saws, chisels, sickles and fish hooks that do not blunt in a season.',
    mods: { output: { farm: 0.04, fishery: 0.04, woodcutter: 0.04, brickyard: 0.04 } },
  },

  // ----------------------------------------------------------- Architecture
  quarrying: {
    tree: 'architecture', tier: 1, name: 'Quarrying', knowledge: 14, cost: { timber: 20 },
    text: 'Stone is levered out of the hillside in blocks, instead of gathered from the fields.',
    unlocks: [['brickyard', 1], ['house', 3]],
  },
  palisade: {
    tree: 'architecture', tier: 1, name: 'Palisade', knowledge: 24, cost: { timber: 40 },
    text: 'A fence of sharpened stakes says where the town ends, and keeps the night out.',
    unlocks: [['wall', 1]],
  },
  springs: {
    tree: 'architecture', tier: 1, name: 'Spring House', knowledge: 18, cost: { timber: 30 },
    text: 'The spring is roofed and led into a stone basin, so the water stays clean and is never far.',
    mods: { growth: 0.1 }, work: 'fountain',
  },
  cisterns: {
    tree: 'architecture', tier: 1, name: 'Cisterns & Cellars', needs: ['pithoi'], knowledge: 22, cost: { timber: 30 },
    text: 'Tanks cut in the rock to catch the winter rain, and cool rooms beside them for the jars.',
    unlocks: [['storehouse', 2]], work: 'cisterns',
  },
  megaron: {
    tree: 'architecture', tier: 1, name: 'The Great Hall', needs: ['quarrying', 'shrines'], knowledge: 36, cost: { brick: 40 },
    text: 'One long room with a porch, a hearth in the middle and a roof high enough for the smoke.',
    unlocks: [['ziggurat', 1]],
  },
  ashlar: {
    tree: 'architecture', tier: 2, name: 'Dressed Stone', needs: ['quarrying', 'copper'], knowledge: 55, cost: { timber: 60, brick: 40 },
    text: 'Blocks sawn square and rubbed flat sit on one another without mortar, and without a gap.',
    unlocks: [['brickyard', 3]],
  },
  upper: {
    tree: 'architecture', tier: 2, name: 'Upper Storeys', needs: ['quarrying', 'springs'], knowledge: 65, cost: { timber: 40, brick: 80 },
    text: 'Stone below and timber above: a second floor, a stair and a balcony over the street.',
    unlocks: [['house', 4]],
  },
  greatwalls: {
    tree: 'architecture', tier: 2, name: 'Great Walls', needs: ['palisade', 'wedges'], knowledge: 80, cost: { brick: 120 },
    text: 'Boulders too big for any man to lift, fitted so closely that later ages will say giants laid them.',
    unlocks: [['wall', 2]],
  },
  paved: {
    tree: 'architecture', tier: 2, name: 'Paved Streets', needs: ['ashlar'], knowledge: 70, cost: { brick: 200 },
    text: 'Flagstones on the main street, with a drain under them, so that it is a street in winter too.',
    mods: { growth: 0.1, buildSpeed: 0.1 }, work: 'paving',
  },
  palace: {
    tree: 'architecture', tier: 2, name: 'The Painted Hall', needs: ['megaron', 'ashlar'], knowledge: 90, cost: { brick: 150, favour: 40 },
    text: 'The hall gains wings and a court, and every wall of it is plastered and painted.',
    unlocks: [['ziggurat', 2]],
  },

  // --------------------------------------------------------------- Warfare
  levy: {
    tree: 'warfare', tier: 1, name: 'Militia Levy', knowledge: 16, cost: { food: 20 },
    text: 'Every household owes a spear when the horn sounds.',
    mods: { growth: 0.08 }, work: 'muster', later: 'Lets the city muster spearmen.',
  },
  slings: {
    tree: 'warfare', tier: 1, name: 'Slings & Javelins', knowledge: 16, cost: { timber: 15 },
    text: 'What brings down a hare brings down a raider.',
    mods: { forage: { food: 5 } }, later: 'Lets the city field skirmishers.',
  },
  shields: {
    tree: 'warfare', tier: 1, name: 'Ox-hide Shields', needs: ['levy', 'herding'], knowledge: 24, cost: { food: 30 },
    text: 'A whole hide stretched on a frame covers a man from chin to shin.',
    mods: { growth: 0.05, forage: { food: 3 } }, later: 'Gives the levy shields.',
  },
  watch: {
    tree: 'warfare', tier: 1, name: 'Lookouts', needs: ['levy'], knowledge: 22, cost: { timber: 40 },
    text: 'A fire on the headland by night, and eyes on the sea by day.',
    mods: { growth: 0.1 }, work: 'watch', later: 'Warns of a raid before it arrives.',
  },
  raiding: {
    tree: 'warfare', tier: 1, name: 'Coastal Raiding', needs: ['levy', 'longboats'], knowledge: 26, cost: { food: 30 },
    text: 'A boat full of spearmen at dawn, and gone again before the next village wakes.',
    mods: { forage: { food: 3, timber: 5 } }, later: 'Lets the city raid by sea.',
  },
  spearwall: {
    tree: 'warfare', tier: 2, name: 'Spear Wall', needs: ['shields'], knowledge: 55, cost: { timber: 40 },
    text: 'Shields locked edge to edge, and long spears over the top of them.',
    mods: { growth: 0.1 }, later: 'Spearmen hold their formation.',
  },
  bow: {
    tree: 'warfare', tier: 2, name: 'Composite Bow', needs: ['slings', 'herding'], knowledge: 55, cost: { timber: 40 },
    text: 'Horn, wood and sinew glued in layers: half the length and twice the reach.',
    mods: { forage: { food: 6 } }, later: 'Lets the city field archers.',
  },
  galleys: {
    tree: 'warfare', tier: 2, name: 'War Galleys', needs: ['longboats', 'spearwall'], knowledge: 65, cost: { timber: 100 },
    text: 'A long hull, twenty-five oars a side and a deck for spearmen. The bay is the city’s other wall.',
    mods: { growth: 0.08, forage: { timber: 6 } }, work: 'galley', later: 'Lets the city fight at sea.',
  },
  arms: {
    tree: 'warfare', tier: 2, name: 'Bronze Arms', needs: ['bronze', 'spearwall'], knowledge: 90, cost: { timber: 60, brick: 60 },
    text: 'A bronze spearhead, a helmet of boar’s tusk and a sword long enough to thrust with.',
    mods: { growth: 0.1 }, later: 'Arms every soldier better.',
  },
  chariots: {
    tree: 'warfare', tier: 2, name: 'Chariots', needs: ['cart', 'arms'], knowledge: 95, cost: { timber: 120 },
    text: 'Two horses, two spoked wheels, a driver and a spearman. Nothing on a plain can catch it.',
    mods: { buildSpeed: 0.08 }, work: 'chariots', later: 'Lets the city field chariots.',
  },

  // ------------------------------------------------------ Trade & Seafaring
  barter: {
    tree: 'trade', tier: 1, name: 'Barter', knowledge: 16, cost: { food: 15 },
    text: 'A fixed place and a fixed day for swapping what one has for what one lacks.',
    unlocks: [['market', 1]],
  },
  longboats: {
    tree: 'trade', tier: 1, name: 'Longboats', knowledge: 16, cost: { timber: 20 },
    text: 'A long, narrow hull with a high prow and a crew of paddlers. It reaches the next island before dark.',
    mods: { output: { fishery: 0.15 } }, work: 'ships',
  },
  seafarers: {
    tree: 'trade', tier: 1, name: 'Island Hopping', needs: ['barter', 'longboats'], knowledge: 20, cost: { food: 30 },
    text: 'Never out of sight of land: each island shows the way to the one after.',
    mods: { barter: 0.05, forage: { knowledge: 4 } },
  },
  mules: {
    tree: 'trade', tier: 1, name: 'Pack Mules', needs: ['herding'], knowledge: 22, cost: { food: 30 },
    text: 'Surer on a mountain path than any cart, and it carries what three men can.',
    mods: { output: { woodcutter: 0.1, brickyard: 0.1 } }, work: 'mules',
  },
  marketday: {
    tree: 'trade', tier: 1, name: 'Market Day', needs: ['barter'], knowledge: 24, cost: { timber: 30 },
    text: 'When everyone comes on the same day, there is always someone who wants what you have.',
    unlocks: [['market', 2]],
  },
  obsidian: {
    tree: 'trade', tier: 1, name: 'Obsidian', needs: ['longboats'], knowledge: 26, cost: { food: 30 },
    text: 'Black glass from one island, sharper than any flint. It goes wherever a boat can.',
    mods: { buildSpeed: 0.08, forage: { brick: 4 } },
  },
  seals: {
    tree: 'trade', tier: 2, name: 'Seal Stones', needs: ['barter', 'pottery'], knowledge: 50, cost: { brick: 30 },
    text: 'A carved stone pressed into wet clay says whose a jar is, and that nobody has opened it.',
    mods: { cost: -0.06 },
  },
  emporion: {
    tree: 'trade', tier: 2, name: 'Trading Station', needs: ['marketday'], knowledge: 55, cost: { timber: 50, brick: 50 },
    text: 'A roofed place by the harbour where a stranger’s goods are safe overnight.',
    unlocks: [['market', 3]],
  },
  weights: {
    tree: 'trade', tier: 2, name: 'Weights & Measures', needs: ['marketday', 'tokens'], knowledge: 65, cost: { brick: 40 },
    text: 'Lead discs for the balance and marked jars for oil, the same in every stall.',
    unlocks: [['market', 4]], mods: { barter: 0.05 },
  },
  seaways: {
    tree: 'trade', tier: 2, name: 'Sea Lanes', needs: ['seafarers', 'mules'], knowledge: 70, cost: { food: 80, timber: 40 },
    text: 'The winds that blow all summer are learned by name, and the ships go out and come back with them.',
    mods: { forage: { timber: 8, brick: 8, knowledge: 5 } }, work: 'shipsheds',
  },
  harbour: {
    tree: 'trade', tier: 2, name: 'Harbour Mole', needs: ['longboats', 'carpentry'], knowledge: 70, cost: { timber: 60, brick: 60 },
    text: 'A wall of boulders run out into the bay, with still water behind it in any weather.',
    unlocks: [['fishery', 3]], mods: { storage: 100 }, work: 'mole',
  },
  colonies: {
    tree: 'trade', tier: 2, name: 'Daughter Towns', needs: ['seaways', 'harbour'], knowledge: 95, cost: { food: 120, timber: 80 },
    text: 'Sons with no land to inherit sail off and found a town of their own, and send its grain home.',
    mods: { growth: 0.15, forage: { food: 10 } },
  },

  // -------------------------------------------------------- Faith & Culture
  shrines: {
    tree: 'faith', tier: 1, name: 'Ancestor Shrines', knowledge: 14, cost: { timber: 15 },
    text: 'The dead are fed and spoken to, and they speak for the city in turn.',
    unlocks: [['shrine', 1]],
  },
  epics: {
    tree: 'faith', tier: 1, name: 'Oral Epics', knowledge: 18, cost: { food: 20 },
    text: 'What happened is sung to the lyre, the same way each time, so it is not forgotten.',
    mods: { forage: { knowledge: 5 }, insight: 30 },
  },
  offerings: {
    tree: 'faith', tier: 1, name: 'Votive Offerings', needs: ['shrines'], ranks: 3, knowledge: 18, cost: { food: 20 },
    text: 'Small gifts, given often, by everyone.',
    mods: { output: { shrine: 0.1 } },
  },
  tombs: {
    tree: 'faith', tier: 1, name: 'Chamber Tombs', needs: ['shrines'], knowledge: 20, cost: { timber: 20 },
    text: 'A family’s dead lie together in a room cut into the hillside, with their cups and their knives.',
    mods: { favourCap: 40, forage: { favour: 3 } }, work: 'tombs',
  },
  games: {
    tree: 'faith', tier: 1, name: 'Bull Games', needs: ['shrines'], knowledge: 22, cost: { food: 40 },
    text: 'The young vault over the horns of a charging bull, and the whole town comes to watch.',
    unlocks: [['shrine', 2]], mods: { growth: 0.1 }, work: 'festival',
  },
  priesthood: {
    tree: 'faith', tier: 2, name: 'Priesthood', needs: ['games', 'tombs'], knowledge: 65, cost: { food: 60, favour: 30 },
    text: 'Serving the gods becomes somebody’s whole work, and their children’s after them.',
    unlocks: [['shrine', 3]],
  },
  feasting: {
    tree: 'faith', tier: 2, name: 'Music & Feasting', needs: ['games', 'wine'], knowledge: 65, cost: { food: 120 },
    text: 'The lyre, the double pipe and a mixing bowl that is never empty.',
    mods: { growth: 0.2 },
  },
  oracle: {
    tree: 'faith', tier: 2, name: 'The Oracle', needs: ['priesthood'], knowledge: 70, cost: { favour: 40 },
    text: 'A woman at a cleft in the rock answers for the god. People bring their questions from far away, and their news.',
    mods: { forage: { knowledge: 8 }, insight: 40 },
  },
  temple: {
    tree: 'faith', tier: 2, name: 'Sacred Lands', needs: ['priesthood', 'pithoi'], knowledge: 80, cost: { brick: 80, favour: 40 },
    text: 'The god owns fields, flocks and olive trees, and feeds those who work them.',
    unlocks: [['shrine', 4]], mods: { yields: { shrine: { food: 8 } } },
  },
  patron: {
    tree: 'faith', tier: 2, name: 'The Lady of the City', needs: ['priesthood', 'palace'], knowledge: 105, cost: { brick: 100, favour: 80 },
    text: 'One goddess above the others takes the city for her own, and lives in the hall on the rock.',
    unlocks: [['ziggurat', 3]], mods: { favourCap: 60 },
  },

  // -------------------------------------------------- Statecraft & Writing
  assembly: {
    tree: 'statecraft', tier: 1, name: 'The Assembly', knowledge: 14, cost: { food: 15 },
    text: 'Every man who carries a spear may stand in the agora and be heard, once.',
    mods: { forage: { knowledge: 6 } }, work: 'assembly',
  },
  tokens: {
    tree: 'statecraft', tier: 1, name: 'Tally Tokens', needs: ['assembly'], knowledge: 22, cost: { timber: 20 },
    text: 'A clay token for every jar and every sheep, kept in a sealed pot.',
    mods: { storage: 40, yields: { storehouse: { knowledge: 4 } } },
  },
  guests: {
    tree: 'statecraft', tier: 1, name: 'Guest-Friendship', needs: ['assembly'], knowledge: 22, cost: { food: 30 },
    text: 'A stranger is fed before he is asked his name, and his sons will feed yours.',
    mods: { barter: 0.05, growth: 0.05, forage: { knowledge: 3 } }, later: 'Opens talks with rival cities.',
  },
  law: {
    tree: 'statecraft', tier: 1, name: 'Customary Law', needs: ['assembly'], knowledge: 24, cost: { food: 30 },
    text: 'What was decided last time is what will be decided this time.',
    mods: { growth: 0.12 },
  },
  gangs: {
    tree: 'statecraft', tier: 1, name: 'Work Gangs', needs: ['law'], knowledge: 34, cost: { food: 50 },
    text: 'Labour is owed to the city, a few days from everyone, under a foreman.',
    mods: { crews: 1 },
  },
  script: {
    tree: 'statecraft', tier: 2, name: 'Palace Script', needs: ['tokens'], knowledge: 70, cost: { brick: 40 },
    text: 'Signs scratched in rows on a leaf of wet clay: so many jars of oil, so many rams, and to whom.',
    mods: { knowledgePct: 0.25, insight: 60 }, work: 'archive',
  },
  kingship: {
    tree: 'statecraft', tier: 2, name: 'Kingship', needs: ['gangs'], knowledge: 90, cost: { food: 100, favour: 40 },
    text: 'One house rules from the great hall, and its word outlasts the season.',
    mods: { crews: 1 },
  },
  lawgivers: {
    tree: 'statecraft', tier: 2, name: 'Written Law', needs: ['script', 'law'], knowledge: 90, cost: { timber: 40, brick: 100 },
    text: 'The laws are cut in stone and stood in the agora, where a poor man can read them as well as a rich one.',
    mods: { growth: 0.1, forage: { knowledge: 10 } }, work: 'lawstone',
  },
  taxation: {
    tree: 'statecraft', tier: 2, name: 'Taxation', needs: ['tokens', 'kingship'], knowledge: 95, cost: { brick: 60 },
    text: 'A share of every harvest and every cargo goes up to the hall, and is written down.',
    unlocks: [['storehouse', 3]], mods: { forage: { food: 6, timber: 6, brick: 6 } },
  },
  archives: {
    tree: 'statecraft', tier: 2, name: 'Archives', needs: ['script', 'taxation'], knowledge: 105, cost: { brick: 80 },
    text: 'Last year’s tablets are baked and shelved, and nobody can say they have already paid.',
    unlocks: [['storehouse', 4]], mods: { cost: -0.05 },
  },
};

export const TECHS = defineTechs(TECH_IDS, DEFS);

/** Two perks for every tier of every tree: learn the whole tier, then choose one. */
export const MASTERY: Record<MasteryKey, readonly [Perk, Perk]> = {
  'agriculture:1': [
    { name: 'Oil in Every Jar', text: 'No slope is left without its olive trees.', mods: { output: { farm: 0.15 } } },
    { name: 'Sea Harvest', text: 'The sea feeds as many as the fields.', mods: { output: { fishery: 0.3 }, forage: { food: 4 } } },
  ],
  'agriculture:2': [
    { name: 'Grain, Oil and Wine', text: 'Three harvests in a year, each when the others need no hands.', mods: { output: { farm: 0.2 } } },
    { name: 'The Common Table', text: 'The men of each street eat together, and nothing is wasted.', mods: { eat: -0.12, growth: 0.15 } },
  ],
  'craft:1': [
    { name: 'Ship Timber', text: 'Felled in winter, and seasoned a year under cover.', mods: { output: { woodcutter: 0.2 } } },
    { name: 'Clean Seams', text: 'The quarrymen read the rock before they strike it.', mods: { output: { brickyard: 0.2 } } },
  ],
  'craft:2': [
    { name: 'Palace Workshops', text: 'Smiths, potters and weavers work under one roof, on one account.', mods: { cost: -0.1 } },
    { name: 'Master Masons', text: 'Foremen who have raised a dozen houses raise the next one faster.', mods: { buildSpeed: 0.2 } },
  ],
  'architecture:1': [
    { name: 'Cool Cellars', text: 'Every house keeps a row of jars under its floor.', mods: { storage: 200 } },
    { name: 'Shared Walls', text: 'Houses lean on one another up the slope, and families share them.', mods: { perHouse: 1 } },
  ],
  'architecture:2': [
    { name: 'Roof upon Roof', text: 'One family’s terrace is the next family’s floor.', mods: { perHouse: 2 } },
    { name: 'Work of Giants', text: 'The city builds for the ages before it builds for itself.', mods: { costOf: { wall: -0.2, ziggurat: -0.2 } } },
  ],
  'warfare:1': [
    { name: 'The Boar Hunt', text: 'The levy trains on boar and wild goat.', mods: { forage: { food: 8 } } },
    { name: 'Safe Anchorage', text: 'Word spreads that this bay is guarded.', mods: { growth: 0.2 } },
  ],
  'warfare:2': [
    { name: 'Land for Spearmen', text: 'Those who serve are given a plot, and stay.', mods: { growth: 0.25 } },
    { name: 'A Tenth to the Goddess', text: 'A share of every prize is hung up in her hall.', mods: { forage: { favour: 6 } } },
  ],
  'trade:1': [
    { name: 'Sharp Bargains', text: 'The market knows what a thing is worth across the water.', mods: { barter: 0.1 } },
    { name: 'Full Holds', text: 'No boat comes home empty.', mods: { forage: { timber: 10, brick: 6 } } },
  ],
  'trade:2': [
    { name: 'Merchant Fleet', text: 'Hulls drawn up along the beach hold as much as any magazine.', mods: { storage: 300 } },
    { name: 'Known in Every Port', text: 'A city that keeps its word hears everything first.', mods: { barter: 0.1, forage: { knowledge: 8 } } },
  ],
  'faith:1': [
    { name: 'Pious City', text: 'No house eats before the gods have eaten.', mods: { output: { shrine: 0.25 } } },
    { name: 'Games Every Season', text: 'There is always another festival coming.', mods: { growth: 0.2 } },
  ],
  'faith:2': [
    { name: 'Voice of the God', text: 'Whoever comes to ask a question leaves an answer behind.', mods: { knowledgePct: 0.25 } },
    { name: 'Holy Ground', text: 'The whole rock is hers, and everything on it.', mods: { favourCap: 150, output: { shrine: 0.2 } } },
  ],
  'statecraft:1': [
    { name: 'Long Memories', text: 'The old men remember what was tried before.', mods: { forage: { knowledge: 8 } } },
    { name: 'Many Hands', text: 'When the assembly calls for labour, everyone comes.', mods: { buildSpeed: 0.15 } },
  ],
  'statecraft:2': [
    { name: 'Works of the Hall', text: 'The king keeps builders on his own account.', mods: { crews: 1 } },
    { name: 'House of Tablets', text: 'Everything the city learns is written, baked and kept.', mods: { knowledgePct: 0.3 } },
  ],
};
