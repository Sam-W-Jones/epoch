import type { Bundle } from './resources';
import type { Mods } from './techs';

/**
 * Building definitions: what each level costs, does and looks like.
 *
 * A building is a lineage: one thing that is rebuilt in the materials of each
 * epoch, two levels per epoch. So far levels 1–2 (Epoch I, reed and timber)
 * and 3–4 (Epoch II, mudbrick) exist; later epochs append levels to the same
 * lists. Odd levels rebuild the building; even levels add to what is there.
 * Outputs are per minute of game time at full staffing.
 */
export type BuildingId = 'house' | 'farm' | 'fishery' | 'woodcutter' | 'brickyard' | 'storehouse' | 'shrine' | 'market' | 'wall' | 'ziggurat' | LegendId;

/**
 * Legendary buildings. They are on no tech tree: the right to raise one comes
 * only from a card (see cards/legendary.ts), so no run sees them all.
 */
export type LegendId = 'garden' | 'tower' | 'weir';

/** What kind of ground a plot is, which decides what can stand on it. */
export type PlotKind = 'lot' | 'field' | 'river' | 'grove' | 'clay' | 'wall' | 'monument';

export interface LevelDef {
  /** What the building is called at this level. */
  name: string;
  /** What reaching this level adds that you can see. */
  adds: string;
  cost: Bundle;
  /** Seconds of work at normal speed. */
  seconds: number;
  /** The epoch (see epochs.ts) the city must have reached. */
  epoch: number;
  /** True when the old structure is torn down and replaced. */
  rebuild?: boolean;
  housing?: number;
  workers?: number;
  /** Produced per minute when fully staffed. */
  output?: Bundle;
  /** Added to the storage cap of food, timber and brick. */
  storage?: number;
  /** Added to the storage cap of favour. */
  favourCap?: number;
  /** Units received per unit given when bartering. */
  barter?: number;
  /** Added to how fast people settle: 0.25 means a quarter faster. */
  growth?: number;
  /** Changes to the numbers the whole city runs on while this stands. */
  mods?: Mods;
}

export interface BuildingDef {
  id: BuildingId;
  name: string;
  kind: PlotKind;
  blurb: string;
  /** Lower numbers are staffed first when workers are short. */
  staffOrder: number;
  /** Only one of these may exist. */
  unique?: boolean;
  /** A legendary building: it can be raised only once fortune has offered it. */
  legend?: boolean;
  levels: readonly LevelDef[];
}

export const BUILDINGS: Record<BuildingId, BuildingDef> = {
  house: {
    id: 'house', name: 'Dwelling', kind: 'lot', staffOrder: 99,
    blurb: 'Homes. People move in while there is room and food.',
    levels: [
      { name: 'Reed house', adds: 'A vaulted reed house with a hearth outside.', cost: { timber: 20 }, seconds: 10, epoch: 1, housing: 5 },
      { name: 'Reed house, settled', adds: 'A store hut, a fenced yard and a shade over the door.', cost: { timber: 30 }, seconds: 10, epoch: 1, housing: 8 },
      { name: 'Mudbrick house', adds: 'Rebuilt in mudbrick with a flat roof and a ladder up to it.', cost: { timber: 30, brick: 60 }, seconds: 20, epoch: 2, rebuild: true, housing: 12 },
      { name: 'Mudbrick house, extended', adds: 'An annex, a walled yard with an oven, and an awning on the roof.', cost: { timber: 40, brick: 90 }, seconds: 16, epoch: 2, housing: 16 },
    ],
  },
  farm: {
    id: 'farm', name: 'Farm', kind: 'field', staffOrder: 1,
    blurb: 'Barley fields. The dependable way to feed a city.',
    levels: [
      { name: 'Barley plot', adds: 'A tilled plot with a reed shelter.', cost: { timber: 25 }, seconds: 12, epoch: 1, workers: 3, output: { food: 20 } },
      { name: 'Watered fields', adds: 'The whole field under barley, an irrigation ditch and a shaduf to fill it.', cost: { timber: 40 }, seconds: 12, epoch: 1, workers: 3, output: { food: 30 } },
      { name: 'Farmstead', adds: 'A mudbrick farmhouse and a threshing floor.', cost: { timber: 40, brick: 50 }, seconds: 20, epoch: 2, rebuild: true, workers: 4, output: { food: 44 } },
      { name: 'Estate farm', adds: 'Grain bins, a cart, and palms along the ditch.', cost: { timber: 60, brick: 90 }, seconds: 16, epoch: 2, workers: 5, output: { food: 60 } },
    ],
  },
  fishery: {
    id: 'fishery', name: 'Fishery', kind: 'river', staffOrder: 2,
    blurb: 'Reed boats and drying racks. Food from few hands.',
    levels: [
      { name: 'Fishing camp', adds: 'A reed hut, a short jetty and a boat.', cost: { timber: 30 }, seconds: 12, epoch: 1, workers: 2, output: { food: 14 } },
      { name: 'Fishing jetty', adds: 'A longer jetty, a second boat and nets hung out to dry.', cost: { timber: 45 }, seconds: 12, epoch: 1, workers: 2, output: { food: 21 } },
      { name: 'Fish quay', adds: 'A mudbrick boathouse and a plank quay.', cost: { timber: 60, brick: 40 }, seconds: 20, epoch: 2, rebuild: true, workers: 3, output: { food: 32 } },
      { name: 'Fish market quay', adds: 'A smokehouse, salting jars and a sailing boat.', cost: { timber: 70, brick: 80 }, seconds: 16, epoch: 2, workers: 3, output: { food: 44 } },
    ],
  },
  woodcutter: {
    id: 'woodcutter', name: 'Woodcutter', kind: 'grove', staffOrder: 3,
    blurb: 'Fells the poplar groves for timber.',
    levels: [
      { name: "Woodcutters' camp", adds: 'A lean-to, a chopping block and the first log pile.', cost: { timber: 15 }, seconds: 10, epoch: 1, workers: 3, output: { timber: 36 } },
      { name: 'Timber camp', adds: 'A saw-horse, stacked logs and a hand cart.', cost: { timber: 45 }, seconds: 12, epoch: 1, workers: 3, output: { timber: 52 } },
      { name: 'Timber yard', adds: 'A mudbrick workshop with planks stacked to season.', cost: { timber: 50, brick: 50 }, seconds: 20, epoch: 2, rebuild: true, workers: 4, output: { timber: 76 } },
      { name: "Carpenters' yard", adds: 'A covered bench, a second stack and a wagon.', cost: { timber: 60, brick: 90 }, seconds: 16, epoch: 2, workers: 4, output: { timber: 104 } },
    ],
  },
  brickyard: {
    id: 'brickyard', name: 'Brickyard', kind: 'clay', staffOrder: 4,
    blurb: 'Digs clay, moulds it and dries it in the sun.',
    levels: [
      { name: 'Clay pit', adds: 'A pit, a moulding table and bricks drying in rows.', cost: { timber: 45 }, seconds: 14, epoch: 1, workers: 3, output: { brick: 30 } },
      { name: 'Brickfield', adds: 'More drying rows, a stack of finished brick and a shade.', cost: { timber: 50, brick: 30 }, seconds: 12, epoch: 1, workers: 3, output: { brick: 46 } },
      { name: 'Brick kiln', adds: 'A beehive kiln that fires brick hard.', cost: { timber: 60, brick: 70 }, seconds: 22, epoch: 2, rebuild: true, workers: 4, output: { brick: 68 } },
      { name: 'Brickworks', adds: 'A second kiln, a covered stack and a cart.', cost: { timber: 80, brick: 120 }, seconds: 18, epoch: 2, workers: 4, output: { brick: 96 } },
    ],
  },
  storehouse: {
    id: 'storehouse', name: 'Storehouse', kind: 'lot', staffOrder: 6,
    blurb: 'Raises how much food, timber and brick the city can keep.',
    levels: [
      { name: 'Raised granary', adds: 'Reed bins on a timber platform, out of reach of the damp.', cost: { timber: 50 }, seconds: 14, epoch: 1, workers: 1, storage: 200 },
      { name: 'Granary yard', adds: 'A second platform, a fence and a row of jars.', cost: { timber: 60, brick: 30 }, seconds: 12, epoch: 1, workers: 1, storage: 350 },
      { name: 'Magazine', adds: 'A long mudbrick store with a vaulted roof.', cost: { timber: 70, brick: 100 }, seconds: 22, epoch: 2, rebuild: true, workers: 2, storage: 600 },
      { name: 'Great magazine', adds: 'A second vault, a walled court and a weighing shade.', cost: { timber: 90, brick: 160 }, seconds: 18, epoch: 2, workers: 2, storage: 900 },
    ],
  },
  shrine: {
    id: 'shrine', name: 'Shrine', kind: 'lot', staffOrder: 5,
    blurb: 'Earns the favour of the gods, which monuments demand.',
    levels: [
      { name: 'Reed shrine', adds: 'A reed sanctuary with ring-post standards and an altar fire.', cost: { timber: 40 }, seconds: 14, epoch: 1, workers: 1, output: { favour: 14 }, favourCap: 50 },
      { name: 'Shrine precinct', adds: 'A fenced court, offering jars and banners.', cost: { timber: 50, brick: 30 }, seconds: 12, epoch: 1, workers: 1, output: { favour: 22 }, favourCap: 90 },
      { name: 'Temple', adds: 'A plastered mudbrick temple on a platform, with a niched front.', cost: { timber: 60, brick: 120, favour: 30 }, seconds: 24, epoch: 2, rebuild: true, workers: 2, output: { favour: 34 }, favourCap: 150 },
      { name: 'Temple of the city god', adds: 'A walled forecourt, gilded horns and twin fire bowls.', cost: { timber: 80, brick: 170, favour: 60 }, seconds: 18, epoch: 2, workers: 2, output: { favour: 50 }, favourCap: 220 },
    ],
  },
  market: {
    id: 'market', name: 'Market', kind: 'lot', staffOrder: 7, unique: true,
    blurb: 'Lets you barter one good for another. Better markets give better terms.',
    levels: [
      { name: 'Market stalls', adds: 'Two shaded stalls and their wares.', cost: { timber: 60, brick: 20 }, seconds: 14, epoch: 1, workers: 2, barter: 0.5 },
      { name: 'Market day', adds: 'Four stalls round a banner pole.', cost: { timber: 70, brick: 50 }, seconds: 12, epoch: 1, workers: 2, barter: 0.6 },
      { name: 'Market hall', adds: 'A pillared mudbrick hall with stalls along its front.', cost: { timber: 80, brick: 130 }, seconds: 22, epoch: 2, rebuild: true, workers: 3, barter: 0.7 },
      { name: 'Great market', adds: 'A paved square, a weigh-house and awnings on the roof.', cost: { timber: 100, brick: 190 }, seconds: 18, epoch: 2, workers: 3, barter: 0.8 },
    ],
  },
  wall: {
    id: 'wall', name: 'City wall', kind: 'wall', staffOrder: 99, unique: true,
    blurb: 'Closes the valley between the hills and the river. People settle faster behind a wall.',
    levels: [
      { name: 'Timber palisade', adds: 'Sharpened logs, a gate and a watch platform.', cost: { timber: 160 }, seconds: 30, epoch: 1, growth: 0.25 },
      { name: 'Mudbrick wall', adds: 'A battered brick wall with towers and a gatehouse.', cost: { timber: 100, brick: 420 }, seconds: 50, epoch: 2, rebuild: true, growth: 0.5 },
    ],
  },
  ziggurat: {
    id: 'ziggurat', name: 'Ziggurat', kind: 'monument', staffOrder: 99, unique: true,
    blurb: 'The house of the city god, raised a terrace at a time.',
    levels: [
      { name: 'First terrace', adds: 'A great brick platform with a triple stair.', cost: { food: 60, timber: 60, brick: 150, favour: 30 }, seconds: 40, epoch: 1, output: { favour: 4 }, favourCap: 50 },
      { name: 'Second terrace', adds: 'A second terrace in fired red brick.', cost: { food: 150, timber: 80, brick: 420, favour: 90 }, seconds: 50, epoch: 2, output: { favour: 8 }, favourCap: 100 },
      { name: 'High shrine', adds: 'A plastered third terrace crowned with a lapis shrine.', cost: { food: 300, timber: 150, brick: 650, favour: 180 }, seconds: 60, epoch: 2, output: { favour: 14 }, favourCap: 200 },
    ],
  },
  garden: {
    id: 'garden', name: 'The Hanging Garden', kind: 'lot', staffOrder: 99, unique: true, legend: true,
    blurb: 'Terraces of trees in the middle of a brick city, watered from the river by a screw of bronze.',
    levels: [
      { name: 'The Hanging Garden', adds: 'Three brick terraces planted with palms and fruit trees, with water running down from the top.', cost: { food: 220, timber: 260, brick: 520, favour: 80 }, seconds: 90, epoch: 2, workers: 2, output: { favour: 6 }, favourCap: 60, growth: 0.5, mods: { eat: -0.08 } },
    ],
  },
  tower: {
    id: 'tower', name: 'The Star Tower', kind: 'lot', staffOrder: 99, unique: true, legend: true,
    blurb: 'A tower for watching the sky, built where the star fell. Those who keep it write down everything.',
    levels: [
      { name: 'The Star Tower', adds: 'A tall stepped tower with a blue-glazed crown and a sighting platform.', cost: { timber: 300, brick: 600, favour: 100 }, seconds: 100, epoch: 2, workers: 2, mods: { knowledgePct: 0.3, insight: 100 } },
    ],
  },
  weir: {
    id: 'weir', name: 'The Great Weir', kind: 'river', staffOrder: 99, unique: true, legend: true,
    blurb: 'A barrage of fired brick across the river. It holds the flood back and lets it out as the fields need it.',
    levels: [
      { name: 'The Great Weir', adds: 'Brick piers and timber sluices across the river, with a keeper’s house on the bank.', cost: { timber: 350, brick: 650, favour: 60 }, seconds: 110, epoch: 2, workers: 3, mods: { output: { farm: 0.25, fishery: 0.2 } } },
    ],
  },
};

export const BUILDING_IDS = Object.keys(BUILDINGS) as BuildingId[];
export const LEGEND_IDS = BUILDING_IDS.filter((id) => BUILDINGS[id].legend) as LegendId[];

export function isLegend(id: string): id is LegendId {
  return id in BUILDINGS && !!BUILDINGS[id as BuildingId].legend;
}

/** The definition of a building at a level (1-based), or undefined past the last. */
export function levelDef(id: BuildingId, level: number): LevelDef | undefined {
  return BUILDINGS[id].levels[level - 1];
}

export function maxLevel(id: BuildingId): number {
  return BUILDINGS[id].levels.length;
}

/** Buildings that may be founded on a plot of this kind. */
export function buildingsFor(kind: PlotKind): BuildingId[] {
  return BUILDING_IDS.filter((id) => BUILDINGS[id].kind === kind);
}
