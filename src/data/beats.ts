import type { AspectId } from './cards/types';
import type { MatterPlace } from './matters';

/**
 * How a contest is told, in the words every people shares (section 7.2 of the
 * round brief). Nothing here names a river, a sea, a god, a material or a kind
 * of building that only one people has. In a line, `{mine}` is the city's
 * ("your host") and `{theirs}` and `{them}` the neighbour's name; they arrive
 * ready-made, so a line never puts "the" or "your" before one, never starts
 * with one, and keeps to past tenses that do not change with the number of the
 * thing. The way's own lines are in `data/ways.ts`, the tails in `data/telling.ts`.
 */

/**
 * What stands for `{mine}` when the city has nothing in that aspect and had
 * the better of the beat all the same.
 */
export const BARE: Readonly<Record<AspectId, string>> = {
  plenty: 'your people\'s thrift',
  craft: 'your people\'s own handiwork',
  works: 'your huts and fences',
  might: 'your people\'s stubbornness',
  trade: 'your few goods',
  faith: 'your people\'s plain prayers',
  order: 'your word alone',
};

/** The deciding beat by arms: how the battle went. `{mine}` is your host, `{theirs}` the neighbour's name. */
export const ARMS_LINES: {
  readonly won: Readonly<Record<'crushing' | 'clear' | 'hard' | 'pyrrhic', readonly string[]>>;
  readonly knelt: readonly string[];
  readonly treated: readonly string[];
  readonly lost: readonly string[];
  readonly held: readonly string[];
} = {
  won: {
    crushing: [
      'In the first onset, {mine} broke {theirs}, and the field was clear before noon.',
      'Against {theirs}, {mine} hardly stopped to draw breath, and the rout was complete.',
      'There was hardly a fight: {mine} scattered {theirs} across the field.',
    ],
    clear: [
      'After a fair fight, {mine} drove {theirs} from the field.',
      'Against {theirs}, {mine} held its line and then pushed forward, and the day was won.',
      'It was settled in the end: {mine} stood where {theirs} had stood.',
    ],
    hard: [
      'It was a hard fight, but {mine} outlasted {theirs} and kept the field.',
      'Against {theirs}, {mine} gave ground and took it back, and won by a little.',
      'For a long while nobody could say, but in the end {mine} held and {theirs} gave way.',
    ],
    pyrrhic: [
      'The field was won, but {mine} came out of it battered, and {theirs} left it only barely beaten.',
      'Against {theirs}, {mine} won at a bitter price, and few could call it a triumph.',
      'It was a victory, and {mine} bled for it: {theirs} very nearly held.',
    ],
  },
  knelt: [
    'Before the singers who marched with {mine}, {theirs} laid down their arms and knelt.',
    'The singing from {mine} carried across the field, and {theirs} would not fight on.',
    'In the thick of the fight, the singers with {mine} raised the old songs, and {theirs} knelt in the dust.',
  ],
  treated: [
    'When the heralds went out from {mine}, {theirs} agreed to talk, and the fight was over.',
    'The heralds with {mine} spoke with {theirs} between the lines, and terms were taken.',
    'Against {theirs}, {mine} won more with words than with spears, and the fighting stopped.',
  ],
  lost: [
    'In the first onset, {theirs} broke {mine}, and the field was lost before noon.',
    'Against {theirs}, {mine} could not hold the line, and fell back.',
    'It was a hard day: {mine} gave way before {theirs}, and was driven from the field.',
    'The day went slowly against {mine}, and by dusk {theirs} held the field.',
  ],
  held: [
    'All day {mine} and {theirs} struggled, and neither could break the other.',
    'Against {theirs}, {mine} held and was held, and the day ended with nothing settled.',
    'At dusk {mine} and {theirs} drew apart, and the field belonged to nobody.',
  ],
};

/** The neighbour arrives at the place where the matter will be settled. */
export const ARRIVAL_LINES: Readonly<Record<MatterPlace, readonly string[]>> = {
  gate: [
    'At the gate, {them} waited to be heard.',
    'At the gate, {them} asked for the city\'s ear and would not be put off.',
    'Word ran through the streets that {them} stood at the gate.',
  ],
  water: [
    'At the water, {them} drew up and sent word to the city.',
    'By the water, {them} waited, and the watchers there sent for you.',
    'Down at the water, {them} made it known that a matter must be settled.',
  ],
  fields: [
    'In the fields, {them} halted among the workers and asked for the city\'s answer.',
    'Out in the fields, {them} waited, and the workers stopped to watch.',
    'Along the edge of the fields, {them} made camp and sent a messenger in.',
  ],
  plaza: [
    'In the square, {them} stood before the whole city and asked to be heard.',
    'In the square, {them} gathered, and the people came out to look.',
    'In the middle of the square, {them} stopped and waited for you.',
  ],
  road: [
    'On the road, {them} stopped and sent word ahead to the city.',
    'Along the road, {them} could be seen from far off, and the watch gave warning.',
    'At the end of the road, {them} waited with a matter to settle.',
  ],
};

/** The city gave way without a contest. */
export const YIELD_LINES: readonly string[] = [
  'You sent word that the city would not stand in the way of {them}, and the matter was closed.',
  'Nobody in the city had the heart for a quarrel, and {them} had what they asked.',
  'You let {them} have the matter, and the city went on with its day.',
  'The city gave way, and {them} went home satisfied.',
];
