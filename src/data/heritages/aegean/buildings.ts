import type { BuildingDef } from '../../buildings';

/**
 * The buildings of the Aegean heritage. Levels 1–2 (epoch I) are fieldstone,
 * timber and thatch; levels 3–4 (epoch II) are rebuilt in squared stone and
 * whitewash under low roofs of terracotta tile.
 *
 * The ids are the ten lineages every heritage has: here the `brickyard` is a
 * quarry, and the `ziggurat` is the great hall on the rock.
 */
const TABLE = {
  house: {
    id: 'house', name: 'House', many: 'Houses', kind: 'lot', staffOrder: 99,
    blurb: 'Homes. People move in while there is room and food.',
    levels: [
      { name: 'Stone hut', adds: 'A one-room hut of fieldstone under thatch, with a hearth by the door.', cost: { timber: 20 }, seconds: 10, epoch: 1, housing: 5 },
      { name: 'Stone hut, settled', adds: 'A lean-to store, a drystone yard wall and a vine over the door.', cost: { timber: 30 }, seconds: 10, epoch: 1, housing: 8 },
      { name: 'Tiled house', adds: 'Rebuilt in squared stone and whitewash, with a timber porch and a roof of terracotta tile.', cost: { timber: 30, brick: 60 }, seconds: 20, epoch: 2, rebuild: true, housing: 12 },
      { name: 'Tiled house, extended', adds: 'An upper room with a balcony, a walled court and an olive tree in it.', cost: { timber: 40, brick: 90 }, seconds: 16, epoch: 2, housing: 16 },
    ],
  },
  farm: {
    id: 'farm', name: 'Farm', many: 'Farms', kind: 'field', staffOrder: 1,
    blurb: 'Barley, olives and vines on thin soil. It feeds fewer than a river field would.',
    levels: [
      { name: 'Barley plot', adds: 'A tilled plot behind a drystone wall, with a field hut.', cost: { timber: 25 }, seconds: 12, epoch: 1, workers: 3, output: { food: 18 } },
      { name: 'Olive grove', adds: 'Olives planted down one side of the field, and a stone press for their oil.', cost: { timber: 40 }, seconds: 12, epoch: 1, workers: 3, output: { food: 27 } },
      { name: 'Farmstead', adds: 'A tiled farmhouse and a paved threshing floor.', cost: { timber: 40, brick: 50 }, seconds: 20, epoch: 2, rebuild: true, workers: 4, output: { food: 40 } },
      { name: 'Estate', adds: 'A vine arbour, oil jars as tall as a man and a cart.', cost: { timber: 60, brick: 90 }, seconds: 16, epoch: 2, workers: 5, output: { food: 54 } },
    ],
  },
  fishery: {
    id: 'fishery', name: 'Fishery', many: 'Fisheries', kind: 'river', staffOrder: 2,
    blurb: 'Boats off the beach. The sea feeds more than the hills do, and from few hands.',
    levels: [
      { name: 'Fishing beach', adds: 'A hut on the sand, a boat drawn up and nets on poles.', cost: { timber: 30 }, seconds: 12, epoch: 1, workers: 2, output: { food: 17 } },
      { name: 'Fishing boats', adds: 'A timber slip, a second boat and octopus hung out to dry.', cost: { timber: 45 }, seconds: 12, epoch: 1, workers: 2, output: { food: 25 } },
      { name: 'Fish quay', adds: 'A stone quay with a tiled boathouse.', cost: { timber: 60, brick: 40 }, seconds: 20, epoch: 2, rebuild: true, workers: 3, output: { food: 38 } },
      { name: 'Harbour quay', adds: 'A salting shed, rows of amphorae and a sailing boat.', cost: { timber: 70, brick: 80 }, seconds: 16, epoch: 2, workers: 3, output: { food: 52 } },
    ],
  },
  woodcutter: {
    id: 'woodcutter', name: 'Woodcutter', many: 'Woodcutters', kind: 'grove', staffOrder: 3,
    blurb: 'Fells the pine woods for timber: for roofs, and for ships.',
    levels: [
      { name: "Woodcutters' camp", adds: 'A brush shelter, a chopping block and the first log pile.', cost: { timber: 15 }, seconds: 10, epoch: 1, workers: 3, output: { timber: 36 } },
      { name: 'Timber camp', adds: 'A saw-horse, stacked logs and a charcoal clamp.', cost: { timber: 45 }, seconds: 12, epoch: 1, workers: 3, output: { timber: 52 } },
      { name: 'Timber yard', adds: 'A stone workshop with ship timbers stacked to season.', cost: { timber: 50, brick: 50 }, seconds: 20, epoch: 2, rebuild: true, workers: 4, output: { timber: 76 } },
      { name: "Shipwrights' yard", adds: 'A covered bench, a keel on its stocks and a wagon.', cost: { timber: 60, brick: 90 }, seconds: 16, epoch: 2, workers: 4, output: { timber: 104 } },
    ],
  },
  brickyard: {
    id: 'brickyard', name: 'Quarry', many: 'Quarries', kind: 'clay', staffOrder: 4,
    blurb: 'Cuts building stone out of the hillside.',
    levels: [
      { name: 'Stone pit', adds: 'A cut in the hillside, a sledge and blocks of rough stone.', cost: { timber: 45 }, seconds: 14, epoch: 1, workers: 3, output: { brick: 30 } },
      { name: 'Quarry', adds: 'A deeper face, a lifting frame of poles and a shelter for the masons.', cost: { timber: 50, brick: 30 }, seconds: 12, epoch: 1, workers: 3, output: { brick: 46 } },
      { name: 'Ashlar quarry', adds: 'Stepped benches of cut stone, and a yard where the blocks are squared.', cost: { timber: 60, brick: 70 }, seconds: 22, epoch: 2, rebuild: true, workers: 4, output: { brick: 68 } },
      { name: 'Great quarry', adds: 'A second face, a treadwheel crane and a cart for the long blocks.', cost: { timber: 80, brick: 120 }, seconds: 18, epoch: 2, workers: 4, output: { brick: 96 } },
    ],
  },
  storehouse: {
    id: 'storehouse', name: 'Storehouse', many: 'Storehouses', kind: 'lot', staffOrder: 6,
    blurb: 'Raises how much food, timber and stone the city can keep.',
    levels: [
      { name: 'Jar store', adds: 'Tall storage jars under a thatched shelter.', cost: { timber: 50 }, seconds: 14, epoch: 1, workers: 1, storage: 200 },
      { name: 'Jar yard', adds: 'A second shelter, a drystone wall and more jars.', cost: { timber: 60, brick: 30 }, seconds: 12, epoch: 1, workers: 1, storage: 350 },
      { name: 'Magazine', adds: 'A long stone store under a tiled roof, with jars sunk in its floor.', cost: { timber: 70, brick: 100 }, seconds: 22, epoch: 2, rebuild: true, workers: 2, storage: 600 },
      { name: 'Great magazines', adds: 'A second range, a paved court and a porch for the tally-keeper.', cost: { timber: 90, brick: 160 }, seconds: 18, epoch: 2, workers: 2, storage: 900 },
    ],
  },
  shrine: {
    id: 'shrine', name: 'Shrine', many: 'Shrines', kind: 'lot', staffOrder: 5,
    blurb: 'Earns the favour of the gods, which the great hall demands.',
    levels: [
      { name: 'Altar', adds: 'A stone altar under a thatched canopy, crowned with a pair of horns.', cost: { timber: 40 }, seconds: 14, epoch: 1, workers: 1, output: { favour: 14 }, favourCap: 50 },
      { name: 'Sacred enclosure', adds: 'A drystone precinct, an offering table and a sacred tree.', cost: { timber: 50, brick: 30 }, seconds: 12, epoch: 1, workers: 1, output: { favour: 22 }, favourCap: 90 },
      { name: 'Temple', adds: 'A whitewashed temple with a porch of two columns under a tiled gable.', cost: { timber: 60, brick: 120, favour: 30 }, seconds: 24, epoch: 2, rebuild: true, workers: 2, output: { favour: 34 }, favourCap: 150 },
      { name: 'Columned temple', adds: 'A colonnade down each side, a painted gable and an altar court.', cost: { timber: 80, brick: 170, favour: 60 }, seconds: 18, epoch: 2, workers: 2, output: { favour: 50 }, favourCap: 220 },
    ],
  },
  market: {
    id: 'market', name: 'Market', many: 'Markets', kind: 'lot', staffOrder: 7, unique: true,
    blurb: 'Lets you barter one good for another. Better markets give better terms.',
    levels: [
      { name: 'Market stalls', adds: 'Two shaded stalls and their wares.', cost: { timber: 60, brick: 20 }, seconds: 14, epoch: 1, workers: 2, barter: 0.5 },
      { name: 'Market day', adds: 'Four stalls round a boundary stone.', cost: { timber: 70, brick: 50 }, seconds: 12, epoch: 1, workers: 2, barter: 0.6 },
      { name: 'Stoa', adds: 'A long colonnade with shops behind it.', cost: { timber: 80, brick: 130 }, seconds: 22, epoch: 2, rebuild: true, workers: 3, barter: 0.7 },
      { name: 'Great stoa', adds: 'A second wing, a paved court and a weighing table.', cost: { timber: 100, brick: 190 }, seconds: 18, epoch: 2, workers: 3, barter: 0.8 },
    ],
  },
  wall: {
    id: 'wall', name: 'City wall', many: 'The wall', kind: 'wall', staffOrder: 99, unique: true,
    blurb: 'Closes the landward side, from the hills to the sea. People settle faster behind a wall.',
    levels: [
      { name: 'Stockade', adds: 'A fence of stakes on a bank of rubble, a gate and a lookout.', cost: { timber: 160 }, seconds: 30, epoch: 1, growth: 0.25 },
      { name: 'Great stone wall', adds: 'A wall of fitted boulders with bastions, and a gate under a carved lintel.', cost: { timber: 100, brick: 420 }, seconds: 50, epoch: 2, rebuild: true, growth: 0.5 },
    ],
  },
  ziggurat: {
    id: 'ziggurat', name: 'Great hall', many: 'The great hall', kind: 'monument', staffOrder: 99, unique: true,
    blurb: 'The hall on the rock, where the hearth of the whole city is kept.',
    levels: [
      { name: 'Megaron', adds: 'A great hall on the rock: a deep porch, a tiled roof, and a lantern on four posts over the round hearth.', cost: { food: 60, timber: 60, brick: 150, favour: 30 }, seconds: 40, epoch: 1, output: { favour: 4 }, favourCap: 50 },
      { name: 'Painted hall', adds: 'Wings either side, a paved court and columns painted red.', cost: { food: 150, timber: 80, brick: 420, favour: 90 }, seconds: 50, epoch: 2, output: { favour: 8 }, favourCap: 100 },
      { name: 'Citadel', adds: 'An upper storey, a columned gate and horns of consecration along the roof.', cost: { food: 300, timber: 150, brick: 650, favour: 180 }, seconds: 60, epoch: 2, output: { favour: 14 }, favourCap: 200 },
    ],
  },
  labyrinth: {
    id: 'labyrinth', name: 'The Labyrinth', many: 'The Labyrinth', kind: 'lot', staffOrder: 99, unique: true, legend: true, aspect: ['craft', 3],
    blurb: 'A house of so many rooms and turnings that only its builder knows the way through. Everything of value in the city is somewhere inside.',
    levels: [
      { name: 'The Labyrinth', adds: 'A maze of walled passages round a sunken court, with red columns at its one door.', cost: { timber: 280, brick: 600, favour: 80 }, seconds: 100, epoch: 2, workers: 2, storage: 400, mods: { cost: -0.08, buildSpeed: 0.15 } },
    ],
  },
  beacon: {
    id: 'beacon', name: 'The Beacon Tower', many: 'The Beacon Tower', kind: 'river', staffOrder: 99, unique: true, legend: true, aspect: ['trade', 3],
    blurb: 'A tower on the shore with a fire at its head that is never let go out. Every ship on this sea steers by it.',
    levels: [
      { name: 'The Beacon Tower', adds: 'A tall stone tower on the beach, stepped in three stages, with a great fire bowl on top.', cost: { timber: 350, brick: 620, favour: 60 }, seconds: 110, epoch: 2, workers: 2, mods: { barter: 0.1, output: { fishery: 0.25 }, forage: { timber: 8, brick: 8 } } },
    ],
  },
  tholos: {
    id: 'tholos', name: 'The Beehive Tomb', many: 'The Beehive Tomb', kind: 'lot', staffOrder: 99, unique: true, legend: true, aspect: ['faith', 3],
    blurb: 'A vault of fitted stone raised over the founders of the city and buried under a mound. The dead are honoured there, and they are generous.',
    levels: [
      { name: 'The Beehive Tomb', adds: 'A great corbelled dome under a green mound, reached by a long stone-lined passage and a tall door.', cost: { food: 200, timber: 200, brick: 560, favour: 120 }, seconds: 90, epoch: 2, workers: 1, output: { favour: 8 }, favourCap: 120, growth: 0.4 },
    ],
  },
} satisfies Record<string, BuildingDef>;

export const BUILDINGS: readonly BuildingDef[] = Object.values(TABLE);
