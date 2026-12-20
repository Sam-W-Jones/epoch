import type { City } from './city';

/**
 * A short ladder of things to do next. Goals never block anything; they give
 * a new city a direction and mark how far it has come.
 */
export interface Goal {
  id: string;
  text: string;
  hint: string;
  done(city: City): boolean;
}

export const GOALS: readonly Goal[] = [
  { id: 'timber', text: "Set up a woodcutters' camp", hint: 'Choose a grove under the northern hills.', done: (c) => c.finished('woodcutter') >= 1 },
  { id: 'food', text: 'Start a farm or a fishery', hint: 'Fields lie outside the wall; fishing plots are on the river bank.', done: (c) => c.finished('farm') + c.finished('fishery') >= 1 },
  { id: 'discover', text: 'Make a first discovery', hint: 'Open Discoveries at the top of the screen, or press T.', done: (c) => c.discoveries().count >= 1 },
  { id: 'homes', text: 'Build three houses', hint: 'People move in while there is room and food.', done: (c) => c.finished('house') >= 3 },
  { id: 'brick', text: 'Dig a clay pit', hint: 'First discover Mudbrick. Clay lies by the river, west of the town.', done: (c) => c.finished('brickyard') >= 1 },
  { id: 'shrine', text: 'Raise a shrine', hint: 'First discover Ancestor Shrines. Shrines earn favour, which the ziggurat demands.', done: (c) => c.finished('shrine') >= 1 },
  { id: 'terrace', text: 'Raise the first terrace of the ziggurat', hint: 'It needs the Temple Mound, and the great plot west of the square.', done: (c) => c.highest('ziggurat') >= 1 },
  { id: 'people', text: 'Grow to 40 people', hint: 'More houses, and food enough to fill them.', done: (c) => Math.floor(c.state.population) >= 40 || c.state.epoch >= 2 },
  { id: 'learned', text: 'Make eight discoveries in four fields', hint: 'A city is known by what it has learned.', done: (c) => c.state.epoch >= 2 || (c.discoveries().count >= 8 && c.discoveries().trees >= 4) },
  { id: 'epoch', text: 'Become a City-State', hint: 'Open the epoch panel at the top left.', done: (c) => c.state.epoch >= 2 },
  { id: 'mudbrick', text: 'Rebuild a house in mudbrick', hint: 'Upgrade a settled reed house.', done: (c) => c.finished('house', 3) >= 1 },
  { id: 'mastery', text: 'Master a field of knowledge', hint: 'Learn all five discoveries of one tier, then choose its perk.', done: (c) => Object.keys(c.state.mastery).length >= 1 },
  { id: 'wall', text: 'Close the valley with a mudbrick wall', hint: 'It needs City Walls, and more brick than the city can store at first.', done: (c) => c.highest('wall') >= 2 },
  { id: 'paved', text: 'Pave the streets', hint: 'Fired Brick, then Paved Streets.', done: (c) => c.knows('paved') },
  { id: 'crown', text: 'Crown the ziggurat with its high shrine', hint: 'Three terraces, the City God, and a great deal of favour.', done: (c) => c.highest('ziggurat') >= 3 },
];

/** The first goal not yet met, with its position, or null when all are done. */
export function currentGoal(city: City): { goal: Goal; index: number } | null {
  for (let i = 0; i < GOALS.length; i++) {
    const goal = GOALS[i] as Goal;
    if (!goal.done(city)) return { goal, index: i };
  }
  return null;
}
