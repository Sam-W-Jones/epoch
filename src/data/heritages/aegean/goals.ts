import type { Goal } from '../../../core/goals';

/** What a city of the Aegean is pointed at, in order. */
export const GOALS: readonly Goal[] = [
  { id: 'timber', text: "Set up a woodcutters' camp", hint: 'Choose a pine wood under the rock.', done: (c) => c.finished('woodcutter') >= 1 },
  { id: 'food', text: 'Start a farm or a fishery', hint: 'Fields lie outside the wall; fishing plots are on the beach.', done: (c) => c.finished('farm') + c.finished('fishery') >= 1 },
  { id: 'discover', text: 'Make a first discovery', hint: 'Open Discoveries at the top of the screen, or press T.', done: (c) => c.discoveries().count >= 1 },
  { id: 'homes', text: 'Build three houses', hint: 'People move in while there is room and food.', done: (c) => c.finished('house') >= 3 },
  { id: 'stone', text: 'Open a stone pit', hint: 'First discover Quarrying. Good stone lies west of the upper town.', done: (c) => c.finished('brickyard') >= 1 },
  { id: 'shrine', text: 'Raise a shrine', hint: 'First discover Ancestor Shrines. Shrines earn favour, which the great hall demands.', done: (c) => c.finished('shrine') >= 1 },
  { id: 'hall', text: 'Raise the great hall on the rock', hint: 'It needs The Great Hall, and the top of the acropolis.', done: (c) => c.highest('ziggurat') >= 1 },
  { id: 'people', text: 'Grow to 40 people', hint: 'More houses, and food enough to fill them.', done: (c) => Math.floor(c.state.population) >= 40 || c.state.epoch >= 2 },
  { id: 'learned', text: 'Make eight discoveries in four fields', hint: 'A city is known by what it has learned.', done: (c) => c.state.epoch >= 2 || (c.discoveries().count >= 8 && c.discoveries().trees >= 4) },
  { id: 'epoch', text: 'Become a City-State', hint: 'Open the epoch panel at the top left.', done: (c) => c.state.epoch >= 2 },
  { id: 'tiled', text: 'Rebuild a house under a tiled roof', hint: 'Upgrade a settled stone hut.', done: (c) => c.finished('house', 3) >= 1 },
  { id: 'mastery', text: 'Master a field of knowledge', hint: 'Learn every discovery of one tier, then choose its perk.', done: (c) => Object.keys(c.state.mastery).length >= 1 },
  { id: 'wall', text: 'Close the landward side with a great stone wall', hint: 'It needs Great Walls, and more stone than the city can store at first.', done: (c) => c.highest('wall') >= 2 },
  { id: 'paved', text: 'Pave the streets', hint: 'Dressed Stone, then Paved Streets.', done: (c) => c.knows('paved') },
  { id: 'crown', text: 'Raise the citadel over the great hall', hint: 'The painted hall, the Lady of the City, and a great deal of favour.', done: (c) => c.highest('ziggurat') >= 3 },
];
