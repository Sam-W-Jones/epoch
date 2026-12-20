import { defineTechs, type MasteryKey, type Perk, type TechSpec } from '../../techs';
import type { WorkId } from './works';

/**
 * The discoveries of the Land of Two Rivers, epochs I and II: irrigation,
 * brick, writing and the rule of kings. Statecraft & Writing is its favoured
 * field, with a sixth discovery in every tier.
 */
export const TECH_IDS = [
  // Agriculture
  'sowing', 'shaduf', 'herding', 'granaries', 'weirs', 'canals', 'plough', 'orchards', 'brewing', 'salting',
  // Craft & Metallurgy
  'pottery', 'carpentry', 'weaving', 'copper', 'moulds', 'wheel', 'bronze', 'cart', 'dye', 'tools',
  // Architecture
  'mudbrick', 'palisade', 'wells', 'pits', 'mound', 'fired', 'courtyard', 'citywalls', 'paved', 'stepped',
  // Warfare
  'levy', 'slings', 'shields', 'watch', 'earthworks', 'spearwall', 'bow', 'ladders', 'arms', 'warcarts',
  // Trade & Seafaring
  'barter', 'boats', 'traders', 'donkeys', 'marketday', 'seals', 'post', 'weights', 'caravans', 'barges',
  // Faith & Culture
  'shrines', 'epics', 'offerings', 'burial', 'festivals', 'priesthood', 'feasting', 'omens', 'temple', 'citygod',
  // Statecraft & Writing
  'council', 'tokens', 'envoys', 'law', 'gangs', 'bounds', 'writing', 'kingship', 'school', 'taxation', 'archives', 'census',
] as const;
type Id = (typeof TECH_IDS)[number];

const DEFS: Record<Id, TechSpec<Id, WorkId>> = {
  // ------------------------------------------------------------ Agriculture
  sowing: {
    tree: 'agriculture', tier: 1, name: 'Sowing & Harvest', ranks: 3, knowledge: 14, cost: { food: 10 },
    text: 'Seed corn is kept back, sown in rows and reaped together.',
    mods: { output: { farm: 0.08 } },
  },
  shaduf: {
    tree: 'agriculture', tier: 1, name: 'Ditch & Shaduf', needs: ['sowing'], knowledge: 22, cost: { timber: 25 },
    text: 'A ditch from the river, and a swinging bucket to lift the water into it.',
    unlocks: [['farm', 2]],
  },
  herding: {
    tree: 'agriculture', tier: 1, name: 'Herding', knowledge: 18, cost: { food: 20 },
    text: 'Sheep and goats are kept in a fold instead of hunted on the hills.',
    mods: { forage: { food: 6 } }, work: 'sheepfold',
  },
  granaries: {
    tree: 'agriculture', tier: 1, name: 'Granaries', needs: ['sowing'], knowledge: 20, cost: { timber: 20 },
    text: 'Grain kept off the damp ground lasts until the next harvest.',
    unlocks: [['storehouse', 1]],
  },
  weirs: {
    tree: 'agriculture', tier: 1, name: 'Fish Weirs', knowledge: 18, cost: { timber: 25 },
    text: 'Fences of stakes across the shallows turn the current into a trap.',
    mods: { output: { fishery: 0.2 } }, work: 'weirs',
  },
  canals: {
    tree: 'agriculture', tier: 2, name: 'Irrigation Canals', needs: ['shaduf'], ranks: 3, knowledge: 55, cost: { timber: 40, brick: 40 },
    text: 'Dug channels carry the river out to fields it never reached.',
    mods: { output: { farm: 0.1 } }, work: 'canals',
  },
  plough: {
    tree: 'agriculture', tier: 2, name: 'The Plough', needs: ['herding', 'carpentry'], knowledge: 65, cost: { timber: 60 },
    text: 'An ox and a wooden ard turn in a morning what ten hoes turn in a day.',
    unlocks: [['farm', 3]],
  },
  orchards: {
    tree: 'agriculture', tier: 2, name: 'Orchards', needs: ['canals'], knowledge: 70, cost: { food: 60, timber: 30 },
    text: 'Date palms planted in rows, with gardens in their shade.',
    unlocks: [['farm', 4]], mods: { forage: { food: 8 } }, work: 'orchard',
  },
  brewing: {
    tree: 'agriculture', tier: 2, name: 'Brewing', needs: ['granaries', 'pottery'], knowledge: 65, cost: { food: 80 },
    text: "Barley beer: safer than river water, and wages for a day's work.",
    mods: { growth: 0.15, yields: { shrine: { favour: 3 } } },
  },
  salting: {
    tree: 'agriculture', tier: 2, name: 'Smoking & Salting', needs: ['weirs'], knowledge: 65, cost: { timber: 50, brick: 30 },
    text: 'Fish split, salted and smoked keeps for months.',
    unlocks: [['fishery', 4]], mods: { eat: -0.05 },
  },

  // ------------------------------------------------------ Craft & Metallurgy
  pottery: {
    tree: 'craft', tier: 1, name: 'Kiln Pottery', knowledge: 18, cost: { timber: 20 },
    text: 'Jars fired hard enough to hold grain, oil and water.',
    mods: { storage: 60 },
  },
  carpentry: {
    tree: 'craft', tier: 1, name: 'Carpentry', knowledge: 16, cost: { timber: 30 },
    text: 'Mortise, peg and adze: timber that fits, instead of timber that is lashed.',
    unlocks: [['woodcutter', 2], ['fishery', 2]],
  },
  weaving: {
    tree: 'craft', tier: 1, name: 'Weaving', knowledge: 20, cost: { food: 20 },
    text: 'Wool and flax on an upright loom, and reed mats for every floor.',
    unlocks: [['house', 2]],
  },
  copper: {
    tree: 'craft', tier: 1, name: 'Copper Smelting', needs: ['pottery'], knowledge: 30, cost: { timber: 40 },
    text: 'Green stone roasted in a clay furnace runs out as metal.',
    mods: { output: { woodcutter: 0.15 }, buildSpeed: 0.1 },
  },
  moulds: {
    tree: 'craft', tier: 1, name: 'Brick Moulds', needs: ['mudbrick', 'carpentry'], knowledge: 24, cost: { timber: 30 },
    text: 'A wooden frame makes every brick the same size, and makes them fast.',
    unlocks: [['brickyard', 2]],
  },
  wheel: {
    tree: 'craft', tier: 2, name: "Potter's Wheel", needs: ['pottery'], knowledge: 50, cost: { timber: 30, brick: 30 },
    text: 'A spinning table turns out in an hour what took a day by hand.',
    mods: { storage: 120 }, work: 'potter',
  },
  bronze: {
    tree: 'craft', tier: 2, name: 'Bronze Casting', needs: ['copper'], knowledge: 70, cost: { timber: 60, brick: 60 },
    text: 'Copper and a little tin, poured into moulds: harder than either.',
    unlocks: [['woodcutter', 3]], mods: { buildSpeed: 0.1 }, work: 'smithy',
  },
  cart: {
    tree: 'craft', tier: 2, name: 'Wheel & Cart', needs: ['carpentry', 'wheel'], knowledge: 80, cost: { timber: 80 },
    text: 'Solid wheels on an axle, and oxen to pull what backs could not carry.',
    unlocks: [['woodcutter', 4], ['brickyard', 4]],
  },
  dye: {
    tree: 'craft', tier: 2, name: 'Dye Works', needs: ['weaving'], knowledge: 55, cost: { timber: 40, brick: 30 },
    text: 'Madder red, indigo blue and saffron: cloth that people cross the valley for.',
    mods: { barter: 0.05, growth: 0.1 }, work: 'dyeworks',
  },
  tools: {
    tree: 'craft', tier: 2, name: 'Bronze Tools', needs: ['bronze'], ranks: 3, knowledge: 80, cost: { timber: 30, brick: 30 },
    text: 'Bronze sickles, axes and adzes in every working hand.',
    mods: { output: { farm: 0.04, fishery: 0.04, woodcutter: 0.04, brickyard: 0.04 } },
  },

  // ----------------------------------------------------------- Architecture
  mudbrick: {
    tree: 'architecture', tier: 1, name: 'Mudbrick', knowledge: 14, cost: { timber: 20 },
    text: 'River clay and chopped straw, shaped by hand and dried in the sun.',
    unlocks: [['brickyard', 1], ['house', 3]],
  },
  palisade: {
    tree: 'architecture', tier: 1, name: 'Palisade', knowledge: 24, cost: { timber: 40 },
    text: 'Sharpened logs set side by side in a trench.',
    unlocks: [['wall', 1]],
  },
  wells: {
    tree: 'architecture', tier: 1, name: 'Wells', knowledge: 18, cost: { timber: 30 },
    text: 'Clean water inside the town, however low the river runs.',
    mods: { growth: 0.1 }, work: 'well',
  },
  pits: {
    tree: 'architecture', tier: 1, name: 'Storage Pits', needs: ['granaries'], knowledge: 22, cost: { timber: 30 },
    text: "Clay-lined pits with tight lids keep a second year's grain.",
    unlocks: [['storehouse', 2]], work: 'pits',
  },
  mound: {
    tree: 'architecture', tier: 1, name: 'Temple Mound', needs: ['mudbrick', 'shrines'], knowledge: 36, cost: { brick: 40 },
    text: "A raised brick platform lifts the god's house above flood and street.",
    unlocks: [['ziggurat', 1]],
  },
  fired: {
    tree: 'architecture', tier: 2, name: 'Fired Brick', needs: ['mudbrick', 'pottery'], knowledge: 55, cost: { timber: 60, brick: 40 },
    text: 'Brick baked in a kiln sheds the rain that melts mudbrick.',
    unlocks: [['brickyard', 3]],
  },
  courtyard: {
    tree: 'architecture', tier: 2, name: 'Courtyard Houses', needs: ['mudbrick', 'wells'], knowledge: 65, cost: { timber: 40, brick: 80 },
    text: 'Rooms round a private yard, with an oven and a stair to the roof.',
    unlocks: [['house', 4]],
  },
  citywalls: {
    tree: 'architecture', tier: 2, name: 'City Walls', needs: ['palisade', 'moulds'], knowledge: 80, cost: { brick: 120 },
    text: 'A brick wall with towers and a gatehouse, thick enough to walk on.',
    unlocks: [['wall', 2]],
  },
  paved: {
    tree: 'architecture', tier: 2, name: 'Paved Streets', needs: ['fired'], knowledge: 70, cost: { brick: 200 },
    text: 'Fired brick laid in sand along the main streets and across the square.',
    mods: { growth: 0.1, buildSpeed: 0.1 }, work: 'paving',
  },
  stepped: {
    tree: 'architecture', tier: 2, name: 'Stepped Platform', needs: ['mound', 'fired'], knowledge: 90, cost: { brick: 150, favour: 40 },
    text: 'Terrace set upon terrace, each smaller than the last.',
    unlocks: [['ziggurat', 2]],
  },

  // ---------------------------------------------------------------- Warfare
  levy: {
    tree: 'warfare', tier: 1, name: 'Militia Levy', knowledge: 16, cost: { food: 20 },
    text: 'Every household owes a spear when the horn sounds.',
    mods: { growth: 0.08 }, work: 'muster', later: 'Lets the city muster spearmen.',
  },
  slings: {
    tree: 'warfare', tier: 1, name: 'Slings & Javelins', knowledge: 16, cost: { timber: 15 },
    text: "Hunters' weapons, and the first to reach an enemy.",
    mods: { forage: { food: 5 } }, later: 'Lets the city field skirmishers.',
  },
  shields: {
    tree: 'warfare', tier: 1, name: 'Hide Shields', needs: ['levy', 'herding'], knowledge: 24, cost: { food: 30 },
    text: 'Oxhide stretched on a wicker frame, and herdsmen who can hold a line.',
    mods: { growth: 0.05, forage: { food: 3 } }, later: 'Gives the levy shields.',
  },
  watch: {
    tree: 'warfare', tier: 1, name: 'Watch Posts', needs: ['levy'], knowledge: 22, cost: { timber: 40 },
    text: 'Towers on the high ground, and a fire ready to light.',
    mods: { growth: 0.1 }, work: 'watch', later: 'Warns of a raid before it arrives.',
  },
  earthworks: {
    tree: 'warfare', tier: 1, name: 'Earthworks', needs: ['palisade'], knowledge: 26, cost: { timber: 30 },
    text: 'A ditch in front and the spoil heaped behind: half a wall, for the digging.',
    mods: { costOf: { wall: -0.25 } }, later: 'Slows attackers at the wall.',
  },
  spearwall: {
    tree: 'warfare', tier: 2, name: 'Spear Wall', needs: ['shields'], knowledge: 55, cost: { timber: 40 },
    text: 'Shields overlapped and spears levelled: a line that does not break.',
    mods: { growth: 0.1 }, later: 'Spearmen hold their formation.',
  },
  bow: {
    tree: 'warfare', tier: 2, name: 'Composite Bow', needs: ['slings', 'herding'], knowledge: 55, cost: { timber: 40 },
    text: 'Horn, wood and sinew glued in layers: twice the reach of a plain stave.',
    mods: { forage: { food: 6 } }, later: 'Lets the city field archers.',
  },
  ladders: {
    tree: 'warfare', tier: 2, name: 'Scaling Ladders', needs: ['carpentry', 'spearwall'], knowledge: 65, cost: { timber: 80 },
    text: 'Long ladders, good rope, and the nerve to climb.',
    mods: { buildSpeed: 0.08 }, later: 'Lets an army storm a wall.',
  },
  arms: {
    tree: 'warfare', tier: 2, name: 'Bronze Arms', needs: ['bronze', 'spearwall'], knowledge: 90, cost: { timber: 60, brick: 60 },
    text: 'Socketed spearheads, axes and daggers of cast bronze.',
    mods: { growth: 0.1 }, later: 'Arms every soldier better.',
  },
  warcarts: {
    tree: 'warfare', tier: 2, name: 'War Carts', needs: ['cart', 'arms'], knowledge: 95, cost: { timber: 120 },
    text: 'Four solid wheels, a team of onagers and a quiver of javelins.',
    mods: { buildSpeed: 0.08 }, work: 'cartshed', later: 'Lets the city field war carts.',
  },

  // ------------------------------------------------------ Trade & Seafaring
  barter: {
    tree: 'trade', tier: 1, name: 'Barter', knowledge: 16, cost: { food: 15 },
    text: 'A fixed place and a fixed day to swap what you have for what you lack.',
    unlocks: [['market', 1]],
  },
  boats: {
    tree: 'trade', tier: 1, name: 'Reed Boats', knowledge: 16, cost: { timber: 20 },
    text: 'Bundled reeds lashed tight and tarred: light to carry, sound on the river.',
    mods: { output: { fishery: 0.15 } }, work: 'boats',
  },
  traders: {
    tree: 'trade', tier: 1, name: 'Wandering Traders', needs: ['barter'], knowledge: 20, cost: { food: 30 },
    text: 'Strangers with obsidian, shell and stories from beyond the hills.',
    mods: { barter: 0.05, forage: { knowledge: 4 } },
  },
  donkeys: {
    tree: 'trade', tier: 1, name: 'Pack Donkeys', needs: ['herding'], knowledge: 22, cost: { food: 30 },
    text: 'A donkey carries what four people can, and complains less.',
    mods: { output: { woodcutter: 0.1, brickyard: 0.1 } }, work: 'donkeys',
  },
  marketday: {
    tree: 'trade', tier: 1, name: 'Market Day', needs: ['barter'], knowledge: 24, cost: { timber: 30 },
    text: 'Stalls round a banner pole, and people in from every farm.',
    unlocks: [['market', 2]],
  },
  seals: {
    tree: 'trade', tier: 2, name: 'Seals', needs: ['barter', 'pottery'], knowledge: 50, cost: { brick: 30 },
    text: 'A carved stone pressed into wet clay: this jar is mine, and has not been opened.',
    mods: { cost: -0.06 },
  },
  post: {
    tree: 'trade', tier: 2, name: 'Trading Post', needs: ['marketday'], knowledge: 55, cost: { timber: 50, brick: 50 },
    text: "A hall where foreign merchants lodge and deal under the city's eye.",
    unlocks: [['market', 3]],
  },
  weights: {
    tree: 'trade', tier: 2, name: 'Weights & Measures', needs: ['marketday', 'tokens'], knowledge: 65, cost: { brick: 40 },
    text: 'Stone weights and a marked rod that mean the same to buyer and seller.',
    unlocks: [['market', 4]], mods: { barter: 0.05 },
  },
  caravans: {
    tree: 'trade', tier: 2, name: 'Caravans', needs: ['donkeys', 'traders'], knowledge: 70, cost: { food: 80, timber: 40 },
    text: 'Strings of donkeys over the passes, a month out and a month back.',
    mods: { forage: { timber: 8, brick: 8, knowledge: 5 } }, work: 'caravan',
  },
  barges: {
    tree: 'trade', tier: 2, name: 'River Barges', needs: ['boats', 'carpentry'], knowledge: 70, cost: { timber: 100 },
    text: 'Broad plank boats that carry a harvest downstream on the current.',
    unlocks: [['fishery', 3]], mods: { storage: 100 }, work: 'barge',
  },

  // -------------------------------------------------------- Faith & Culture
  shrines: {
    tree: 'faith', tier: 1, name: 'Ancestor Shrines', knowledge: 14, cost: { timber: 15 },
    text: 'A place for the dead of each house, and an offering at every meal.',
    unlocks: [['shrine', 1]],
  },
  epics: {
    tree: 'faith', tier: 1, name: 'Oral Epics', knowledge: 18, cost: { food: 20 },
    text: 'Long songs of the flood and the founders, learned by heart.',
    mods: { forage: { knowledge: 5 }, insight: 30 },
  },
  offerings: {
    tree: 'faith', tier: 1, name: 'Votive Offerings', needs: ['shrines'], ranks: 3, knowledge: 18, cost: { food: 20 },
    text: 'Small clay figures left with a prayer, and never taken back.',
    mods: { output: { shrine: 0.1 } },
  },
  burial: {
    tree: 'faith', tier: 1, name: 'Burial Rites', needs: ['shrines'], knowledge: 20, cost: { timber: 20 },
    text: 'The dead are laid under mounds across the water, with what they will need.',
    mods: { favourCap: 40, forage: { favour: 3 } }, work: 'burial',
  },
  festivals: {
    tree: 'faith', tier: 1, name: 'Festivals', needs: ['shrines'], knowledge: 22, cost: { food: 40 },
    text: 'Days when no one works and everyone eats.',
    unlocks: [['shrine', 2]], mods: { growth: 0.1 }, work: 'festival',
  },
  priesthood: {
    tree: 'faith', tier: 2, name: 'Priesthood', needs: ['festivals', 'burial'], knowledge: 65, cost: { food: 60, favour: 30 },
    text: 'Men and women who serve the god and do nothing else.',
    unlocks: [['shrine', 3]],
  },
  feasting: {
    tree: 'faith', tier: 2, name: 'Music & Feasting', needs: ['festivals', 'brewing'], knowledge: 65, cost: { food: 120 },
    text: "Harps, drums and beer by the jar on the god's days.",
    mods: { growth: 0.2 },
  },
  omens: {
    tree: 'faith', tier: 2, name: 'Omens', needs: ['priesthood'], knowledge: 70, cost: { favour: 40 },
    text: "Sheep's livers, flights of birds and the stars, all noted down with what followed.",
    mods: { forage: { knowledge: 8 }, insight: 40 },
  },
  temple: {
    tree: 'faith', tier: 2, name: 'Temple Economy', needs: ['priesthood', 'granaries'], knowledge: 80, cost: { brick: 80, favour: 40 },
    text: 'The god owns fields, flocks and workshops, and the temple runs them.',
    unlocks: [['shrine', 4]], mods: { yields: { shrine: { food: 8 } } },
  },
  citygod: {
    tree: 'faith', tier: 2, name: 'The City God', needs: ['priesthood', 'stepped'], knowledge: 105, cost: { brick: 100, favour: 80 },
    text: 'One god above the others, who owns the city and lives on its highest roof.',
    unlocks: [['ziggurat', 3]], mods: { favourCap: 60 },
  },

  // --------------------------------------------------- Statecraft & Writing
  council: {
    tree: 'statecraft', tier: 1, name: 'Council of Elders', knowledge: 14, cost: { food: 15 },
    text: 'The heads of the houses meet in the square and decide together.',
    mods: { forage: { knowledge: 6 } }, work: 'council',
  },
  tokens: {
    tree: 'statecraft', tier: 1, name: 'Tally Tokens', needs: ['council'], knowledge: 22, cost: { timber: 20 },
    text: 'Clay counters for sheep, jars and measures of grain.',
    mods: { storage: 40, yields: { storehouse: { knowledge: 4 } } },
  },
  envoys: {
    tree: 'statecraft', tier: 1, name: 'Envoys', needs: ['council'], knowledge: 22, cost: { food: 30 },
    text: 'A trusted voice sent to the next valley with gifts.',
    mods: { barter: 0.05, forage: { knowledge: 3 } }, later: 'Opens talks with rival cities.',
  },
  law: {
    tree: 'statecraft', tier: 1, name: 'Customary Law', needs: ['council'], knowledge: 24, cost: { food: 30 },
    text: 'What has always been done, said aloud and held to.',
    mods: { growth: 0.12 },
  },
  gangs: {
    tree: 'statecraft', tier: 1, name: 'Work Gangs', needs: ['law'], knowledge: 34, cost: { food: 50 },
    text: "Each household gives days of labour to the city's works.",
    mods: { crews: 1 },
  },
  bounds: {
    tree: 'statecraft', tier: 1, name: 'Boundary Stones', needs: ['council'], knowledge: 26, cost: { food: 30 },
    text: 'A stone at the corner of every field, with a curse on whoever moves it.',
    mods: { output: { farm: 0.06 }, growth: 0.05 },
  },
  writing: {
    tree: 'statecraft', tier: 2, name: 'Writing', needs: ['tokens'], knowledge: 70, cost: { brick: 40 },
    text: 'Marks pressed in clay that say the same thing to anyone who can read them.',
    mods: { knowledgePct: 0.25, insight: 60 }, work: 'stele',
  },
  kingship: {
    tree: 'statecraft', tier: 2, name: 'Kingship', needs: ['gangs'], knowledge: 90, cost: { food: 100, favour: 40 },
    text: 'One house above the others, and one voice that ends an argument.',
    mods: { crews: 1 },
  },
  school: {
    tree: 'statecraft', tier: 2, name: 'Scribal School', needs: ['writing'], knowledge: 90, cost: { timber: 60, brick: 100 },
    text: 'The tablet house, where boys copy lists until their hands know the signs.',
    mods: { forage: { knowledge: 14 } }, work: 'school',
  },
  taxation: {
    tree: 'statecraft', tier: 2, name: 'Taxation', needs: ['tokens', 'kingship'], knowledge: 95, cost: { brick: 60 },
    text: "A tenth of every harvest, counted and carried to the city's stores.",
    unlocks: [['storehouse', 3]], mods: { forage: { food: 6, timber: 6, brick: 6 } },
  },
  archives: {
    tree: 'statecraft', tier: 2, name: 'Archives', needs: ['writing', 'taxation'], knowledge: 105, cost: { brick: 80 },
    text: 'Shelves of tablets: who owes what, who owns what, and since when.',
    unlocks: [['storehouse', 4]], mods: { cost: -0.05 },
  },
  census: {
    tree: 'statecraft', tier: 2, name: 'The Census', needs: ['writing', 'kingship'], knowledge: 100, cost: { brick: 60, favour: 20 },
    text: 'Every head, every ox and every date palm is counted, and the count is kept.',
    mods: { growth: 0.15, forage: { food: 8 }, knowledgePct: 0.1 },
  },
};

export const TECHS = defineTechs(TECH_IDS, DEFS);

export const MASTERY: Record<MasteryKey, readonly [Perk, Perk]> = {
  'agriculture:1': [
    { name: 'Deep Furrows', text: 'The best ground is kept for barley.', mods: { output: { farm: 0.15 } } },
    { name: 'River Harvest', text: 'The river feeds as many as the fields.', mods: { output: { fishery: 0.3 }, forage: { food: 4 } } },
  ],
  'agriculture:2': [
    { name: 'Second Harvest', text: 'Watered land is cropped twice a year.', mods: { output: { farm: 0.2 } } },
    { name: 'Full Tables', text: 'Nothing is wasted between the field and the bowl.', mods: { eat: -0.12, growth: 0.15 } },
  ],
  'craft:1': [
    { name: 'Seasoned Timber', text: 'Felled in winter and stacked a year before it is used.', mods: { output: { woodcutter: 0.2 } } },
    { name: 'True Bricks', text: 'Every brick square, and none wasted in the laying.', mods: { output: { brickyard: 0.2 } } },
  ],
  'craft:2': [
    { name: 'Guild Secrets', text: 'Each craft keeps its methods, and its prices, in the family.', mods: { cost: -0.1 } },
    { name: 'Master Builders', text: 'Foremen who have raised a dozen houses raise the next one faster.', mods: { buildSpeed: 0.2 } },
  ],
  'architecture:1': [
    { name: 'Deep Cellars', text: 'Every house keeps a store under its floor.', mods: { storage: 200 } },
    { name: 'Close Quarters', text: 'Houses share walls, and families share houses.', mods: { perHouse: 1 } },
  ],
  'architecture:2': [
    { name: 'City of Courtyards', text: 'A second storey round every yard.', mods: { perHouse: 2 } },
    { name: 'Monumental Works', text: 'The city builds for the gods before it builds for itself.', mods: { costOf: { wall: -0.2, ziggurat: -0.2 } } },
  ],
  'warfare:1': [
    { name: 'The Hunt', text: 'The levy trains on gazelle and boar.', mods: { forage: { food: 8 } } },
    { name: 'Safe Hearths', text: 'Word spreads that this valley is guarded.', mods: { growth: 0.2 } },
  ],
  'warfare:2': [
    { name: "Veterans' Plots", text: 'Those who serve are given land, and stay.', mods: { growth: 0.25 } },
    { name: 'Spoils to the Temple', text: 'A share of every victory is laid before the god.', mods: { forage: { favour: 6 } } },
  ],
  'trade:1': [
    { name: 'Sharp Bargains', text: 'The market knows what a thing is worth elsewhere.', mods: { barter: 0.1 } },
    { name: 'Open Road', text: 'Timber and brick come in with every traveller.', mods: { forage: { timber: 10, brick: 6 } } },
  ],
  'trade:2': [
    { name: 'Merchant Fleet', text: 'Hulls moored along the bank hold as much as any magazine.', mods: { storage: 300 } },
    { name: 'Fair Dealing', text: 'Traders prefer a city that keeps its word, and talk freely there.', mods: { barter: 0.1, forage: { knowledge: 8 } } },
  ],
  'faith:1': [
    { name: 'Pious City', text: 'No house eats before the god has eaten.', mods: { output: { shrine: 0.25 } } },
    { name: 'Feast Days', text: 'There is always another festival coming.', mods: { growth: 0.2 } },
  ],
  'faith:2': [
    { name: 'The Oracle', text: 'People bring their questions from far away, and their news with them.', mods: { knowledgePct: 0.25 } },
    { name: 'Divine Mandate', text: 'The city is the god’s own estate.', mods: { favourCap: 150, output: { shrine: 0.2 } } },
  ],
  'statecraft:1': [
    { name: 'Wise Elders', text: 'The council remembers what was tried before.', mods: { forage: { knowledge: 8 } } },
    { name: 'Strong Backs', text: 'When the council calls for labour, everyone comes.', mods: { buildSpeed: 0.15 } },
  ],
  'statecraft:2': [
    { name: 'Royal Works', text: 'The king keeps builders on his own account.', mods: { crews: 1 } },
    { name: 'House of Tablets', text: 'Everything the city learns is written, copied and kept.', mods: { knowledgePct: 0.3 } },
  ],
};
