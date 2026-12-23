import type { Choice } from '../core/round';
import type { AspectId } from './cards/types';
import type { BeatLines, MatterPlace } from './matters';

/**
 * How a contest is told, in the words every people shares (section 7.2 of the
 * round brief). Nothing here names a river, a sea, a god, a material or a kind
 * of building that only one people has. In a line, `{mine}` is the city's thing
 * ("your reed shrine", "your 1st Spearmen"), `{theirs}` the neighbour's ("their
 * slingers") and `{them}` the neighbour's name; they arrive ready-made, so a
 * line never puts "the" or "your" before one, never starts with one, and keeps
 * to past tenses that do not change with the number of the thing.
 */

export const WAY_INFO: Readonly<Record<Choice, { name: string; verb: string; text: string }>> = {
  arms: {
    name: 'By arms', verb: 'Send out the host',
    text: 'Your host goes out against theirs: this wins the most and can cost the most, in men as well as in stores.',
  },
  awe: {
    name: 'By awe', verb: 'Send out the singers',
    text: 'Your singers go out with the favour of the gods behind them, and a win this way brings goodwill and new settlers but little plunder.',
  },
  terms: {
    name: 'By terms', verb: 'Send envoys',
    text: 'Your envoys bargain with the neighbour: no lives are risked, and a good bargain brings a fair share of what is at stake.',
  },
  yield: {
    name: 'Give way', verb: 'Give way',
    text: 'You let the neighbour have its way and spare the city the trial, but giving way always costs a share of what is at stake.',
  },
};

/** An ordinary beat: five tellings of a win and five of a loss for each aspect. */
export const ASPECT_LINES: Readonly<Record<AspectId, BeatLines>> = {
  plenty: {
    won: [
      'When the stores were counted, {mine} outdid {theirs}, and {them} saw it.',
      'In the matter of bread, {mine} held out longer than {theirs} could.',
      'In grain and in full bellies, {mine} counted for more than {theirs}.',
      'Against {theirs}, {mine} gave {them} plain proof that the city eats well.',
      'Looking from {mine} to {theirs}, {them} said no more about who could outlast whom.',
    ],
    lost: [
      'When the stores were counted, {theirs} outdid {mine}, and {them} knew it.',
      'In the matter of bread, {mine} fell short of {theirs}.',
      'Against {theirs}, {mine} counted for little where bread was concerned, and {them} did not hide a smile.',
      'When the lean months were reckoned, {mine} could not outlast {theirs}.',
      'Looking from {theirs} to {mine}, {them} saw a city that would go short first.',
    ],
  },
  craft: {
    won: [
      'In what was made and how well, {mine} outdid {theirs}, and it could be seen at a glance.',
      'Set beside {theirs}, {mine} showed finer work and a steadier hand.',
      'Looking for a fault in {mine}, {them} found none, and found plenty in {theirs}.',
      'In skill of hand, {mine} stood above {theirs}.',
      'The makers of the city looked at {theirs} and at {mine}, and were content.',
    ],
    lost: [
      'In what was made and how well, {theirs} outdid {mine}, and it could be seen at a glance.',
      'Set beside {theirs}, {mine} showed coarser work and a less certain hand.',
      'Looking for a fault, {them} found none in {theirs} and plenty in {mine}.',
      'In skill of hand, {mine} stood below {theirs}.',
      'The makers of the city looked at {mine} and at {theirs}, and went quietly back to work.',
    ],
  },
  works: {
    won: [
      'In what had been raised and kept standing, {mine} outdid {theirs}.',
      'For all the labour behind {theirs}, {mine} stood the taller, and {them} could see it.',
      'Set against {theirs}, {mine} stood firm and square, and looked built to last.',
      'Nobody who saw {mine} beside {theirs} could doubt which side builds the better.',
      'Against {theirs}, {mine} held, as good work holds.',
    ],
    lost: [
      'In what had been raised and kept standing, {theirs} outdid {mine}.',
      'For all the labour behind {mine}, {theirs} stood the taller, and {them} knew it.',
      'Set against {theirs}, {mine} looked low and hasty, and not made to last.',
      'Nobody who saw {theirs} beside {mine} could doubt which side builds the better.',
      'Against {theirs}, {mine} went for nothing, as hasty work always does.',
    ],
  },
  might: {
    won: [
      'On the wall and at the gate, {mine} showed a strength that {theirs} could not match.',
      'One look at {mine}, and {them} put less trust in {theirs}.',
      'Against {theirs}, {mine} stood and looked strong, and nobody doubted it.',
      'Before a spear was raised, {mine} outdid {theirs} in the look of strength.',
      'Seen from the walls, {mine} made {theirs} look a poor guard.',
    ],
    lost: [
      'On the wall and at the gate, {theirs} showed a strength that {mine} could not match.',
      'One look at {theirs}, and the city\'s own watch put less trust in {mine}.',
      'Against {theirs}, {mine} stood and looked weak, and nobody doubted it.',
      'Before a spear was raised, {theirs} outdid {mine} in the look of strength.',
      'Seen from the walls, {theirs} made {mine} look a poor guard.',
    ],
  },
  trade: {
    won: [
      'In bargains and goods, {mine} outdid {theirs}.',
      'Set beside {theirs}, {mine} drew the better offers and the fairer weights.',
      'Merchants weighed {mine} against {theirs}, and chose to deal with the city.',
      'Where goods were offered, {mine} answered {theirs} at every turn, and {them} took note.',
      'Against {theirs}, {mine} held the better market, and everyone knew whose scales were true.',
    ],
    lost: [
      'In bargains and goods, {theirs} outdid {mine}.',
      'Set beside {theirs}, {mine} drew the poorer offers and the lighter weights.',
      'Merchants weighed {theirs} against {mine}, and chose to deal elsewhere.',
      'Where goods were offered, {theirs} answered {mine} at every turn, and {them} named the price.',
      'Against {theirs}, {mine} held the poorer market, and everyone knew whose scales were light.',
    ],
  },
  faith: {
    won: [
      'In the eyes of the gods, {mine} outdid {theirs}, and the omens were kind.',
      'Set beside {theirs}, {mine} drew the greater reverence.',
      'The priests looked to {mine} and to {theirs}, and the gods seemed to favour the city.',
      'Against {theirs}, {mine} stood as a sign that the gods are with the city.',
      'Even {them} could not deny that {mine} outdid {theirs} in the favour of the gods.',
    ],
    lost: [
      'In the eyes of the gods, {theirs} outdid {mine}, and the omens were unkind.',
      'Set beside {theirs}, {mine} drew the lesser reverence.',
      'The priests looked to {theirs} and to {mine}, and the gods seemed to favour {them}.',
      'Against {theirs}, {mine} stood as a sign that the gods look elsewhere.',
      'Even your own priests could not deny that {theirs} outdid {mine} in the favour of the gods.',
    ],
  },
  order: {
    won: [
      'In law and record, {mine} outdid {theirs}.',
      'Set beside {theirs}, {mine} kept the clearer tally and the firmer word.',
      'When claims were weighed, {mine} proved sounder than {theirs}, and {them} had no answer.',
      'Against {theirs}, {mine} held, for the city keeps its word and its tallies are true.',
      'Whose word would be obeyed was soon plain, for {mine} carried more weight than {theirs}.',
    ],
    lost: [
      'In law and record, {theirs} outdid {mine}.',
      'Set beside {theirs}, {mine} kept the poorer tally and the looser word.',
      'When claims were weighed, {theirs} proved sounder than {mine}, and the city had no answer.',
      'Against {theirs}, {mine} went for nothing, for {them} had the better of every tally.',
      'Whose word would be obeyed was soon plain, for {theirs} carried more weight than {mine}.',
    ],
  },
};

/** Lost with nothing to bring: only `{theirs}` and `{them}` are known. */
export const NOTHING_LINES: Readonly<Record<AspectId, readonly string[]>> = {
  plenty: [
    'The city had no stores worth showing against {theirs}, and {them} saw it.',
    'Against {theirs}, nobody could point to a full granary, and {them} did not trouble to hide a smile.',
    'There was no bread to set beside {theirs}, and {them} took note of it.',
  ],
  craft: [
    'The city had no work worth showing against {theirs}, and {them} saw it.',
    'Against {theirs}, nobody could point to anything well made, and {them} did not trouble to hide a smile.',
    'There was no skill of hand to set beside {theirs}, and {them} took note of it.',
  ],
  works: [
    'The city had nothing built that could stand beside {theirs}, and {them} saw it.',
    'Against {theirs}, nobody could point to a single fine work, and {them} did not trouble to hide a smile.',
    'There was nothing raised and standing to set beside {theirs}, and {them} took note of it.',
  ],
  might: [
    'The city had no watch worth showing against {theirs}, and {them} saw it.',
    'Against {theirs}, nobody could point to a strong wall, and {them} did not trouble to hide a smile.',
    'There was no show of strength to set beside {theirs}, and {them} took note of it.',
  ],
  trade: [
    'The city had no goods worth showing against {theirs}, and {them} saw it.',
    'Against {theirs}, nobody could point to a busy market, and {them} did not trouble to hide a smile.',
    'There were no bargains to set beside {theirs}, and {them} took note of it.',
  ],
  faith: [
    'The city had no rite worth showing against {theirs}, and {them} saw it.',
    'Against {theirs}, nobody could point to a sign of the gods, and {them} did not trouble to hide a smile.',
    'There was no holy thing to set beside {theirs}, and {them} took note of it.',
  ],
  order: [
    'The city had no law worth showing against {theirs}, and {them} saw it.',
    'Against {theirs}, nobody could point to a true tally, and {them} did not trouble to hide a smile.',
    'There was no record to set beside {theirs}, and {them} took note of it.',
  ],
};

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

/** The deciding beat by awe or by terms. */
export const WAY_LINES: Readonly<Record<'awe' | 'terms', BeatLines>> = {
  awe: {
    won: [
      'The old songs were raised, {mine} answered {theirs}, and {them} listened with bowed heads.',
      'Against {theirs}, {mine} carried the favour of the gods, and the will to resist went out of {them}.',
      'In the hush after the singing, {mine} stood higher than {theirs}, and {them} bowed.',
      'The gods seemed close beside {mine}, and far away from {theirs}.',
      'Before the singing was done, {theirs} had fallen silent, and {mine} had the last word.',
    ],
    lost: [
      'The old songs were raised, {theirs} answered {mine}, and {them} only laughed.',
      'Against {theirs}, {mine} could not win the favour of the gods, and {them} stood unmoved.',
      'In the hush after the singing, {theirs} stood higher than {mine}, and the city bowed its head.',
      'The gods seemed far away from {mine}, and close beside {theirs}.',
      'Before the singing was done, {mine} had fallen silent, and {theirs} had the last word.',
    ],
  },
  terms: {
    won: [
      'The terms were laid out, {mine} answered every objection from {theirs}, and {them} agreed.',
      'Against {theirs}, {mine} carried the argument, and {them} gave way.',
      'When the talking was done, {mine} had outweighed {theirs}, and the bargain went the city\'s way.',
      'With {mine} to speak for the city, {theirs} could find no ground to stand on.',
      'Nobody on the other side could answer {mine}, and {theirs} soon agreed.',
    ],
    lost: [
      'The terms were laid out, {theirs} answered every offer from {mine}, and {them} would not agree.',
      'Against {theirs}, {mine} could not carry the argument, and {them} gave no ground.',
      'When the talking was done, {theirs} had outweighed {mine}, and the bargain went the other way.',
      'With {theirs} behind them, {them} would not be moved, whatever {mine} offered.',
      'Nobody on the other side would heed {mine}, and {theirs} had the better of the bargain.',
    ],
  },
};

/** The deciding beat by arms: how the battle went. `{mine}` is your host, `{theirs}` the neighbour's. */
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
