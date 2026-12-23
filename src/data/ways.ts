import type { BuildingId } from './buildings';
import type { AspectId } from './cards/types';
import type { Hold } from './rivals';
import type { TechId } from './techs';
import type { UnitId } from './units';

/**
 * The ways a city can meet its neighbour (section 3 of the one-engagement
 * brief): by arms, by awe, by terms, and the ways that open as the city grows.
 * Every people shares the common rows; a pack patches what it calls by another
 * name, and may add rows of its own. Giving way is not a way.
 *
 * This file is the shape of the data and the common rows. What is open, and
 * how a way is tried, is in `core/contest.ts`.
 */

export type WayId = string;            // like foe and matter ids: heritage.ways[id]
export const YIELD = 'yield';          // giving way is not a way
export type RoleId = string;           // how townsfolk are turned out: the kit's PartyKit knows them

/** Something a city has or has not. */
export type Has =
  | { tech: TechId }                          // city.knows(tech)
  | { building: BuildingId; level: number }   // city.highest(building) >= level
  | { unit: UnitId }                          // a company of this kind fit to march
  | { soldiers: true };                       // canMarch(city.state.army)

export type Throws = { kind: 'host' } | { kind: 'aspect'; aspect: AspectId } | { kind: 'learning' };
export type Answers =
  | { kind: 'host' }
  | { kind: 'ear'; ear: 'awe' | 'terms' }
  | { kind: 'pride'; aspect: AspectId | null };   // null: nobody is proud against it

export interface PartyDef {
  from: { kind: 'host' } | { kind: 'companies'; unit: UnitId } | { kind: 'people' };
  /**
   * How people who are no company are turned out, from the head back. Also who goes when `from` finds no company.
   * Empty when `from.kind` is 'host'; otherwise the shares sum to 1.
   */
  roles: readonly { role: RoleId; share: number }[];
  /** For a party of people: each of these the city has adds a band to the party and BAND to its throw. Three at most count. */
  more: readonly Has[];
  abreast: 2 | 3;
  /** Metres a second. */
  pace: number;
  /** What they do in the moment before stepping off. */
  waits: 'stand' | 'chant' | 'talk';
  /** The party in a sentence: 'your porters'. */
  called: string;
  /** The heading while they go: 'The porters set out'. */
  sets: string;
  /** When the way's companies are wanting and plain townsfolk go in their place. */
  calledBare?: string;
  setsBare?: string;
  /** Who goes, said whole, when plain townsfolk go: 'Elders of the city, for want of heralds.' */
  goesBare?: string;
}

export interface Brings {
  share: number;          // of the stake
  favour?: number;        // per point of the neighbour's weight
  settlers?: number;      // how many times settlersOf(weight, room): 1 by awe, 2 by bounty
  knowledge?: number;     // per point of the neighbour's weight, into insight, up to the cap
  standing: number;       // base worth with a rival city, before its temper's sway
  hold: Hold;             // how a city won this way is held
}

export interface WaySaid {
  /** The party meets the neighbour. Uses {sent} {them} {at}. A clause in lower case with no full stop that ENDS with {at}. */
  met: readonly string[];
  /** The way's own trial. Uses {party} {them}. A clause in lower case with no full stop. Never starts with a placeholder or a name. Empty by arms. */
  won: readonly string[];
  lost: readonly string[];
}

export interface WayDef {
  id: WayId;
  name: string;           // 'By trade'
  verb: string;           // 'Send out the traders'
  text: string;           // one sentence for the choosing screen
  epoch: number;          // first epoch in which it is listed at all
  opens: readonly Has[];  // all must hold; empty: open from the founding
  needs?: { has: readonly Has[]; refusal: string };   // open, but not today
  throws: Throws;
  answers: Answers;
  suits: readonly AspectId[];   // matter aspects it is at home in
  against: AspectId;      // the aspect its own trial is recorded under (Beat.aspect)
  party: PartyDef;
  brings: Brings;
  said: WaySaid;
  /** The neighbour's resistance in words, softest first; null by arms. */
  hears: readonly [string, string, string, string] | null;
  /** Said when the matter is one of `suits`; '' when it never is. */
  home: string;
}

export type WayPatch = Partial<Omit<WayDef, 'party' | 'brings'>> & { id: WayId; party?: Partial<PartyDef>; brings?: Partial<Brings> };

/** The ways every people has, in the order the choosing screen lists them. */
export const COMMON_WAYS: readonly WayDef[] = [
  {
    id: 'arms',
    name: 'By arms',
    verb: 'Send out the host',
    text: 'Your host goes out against theirs: this wins the most and can cost the most, in men as well as in stores.',
    epoch: 1,
    opens: [],
    needs: { has: [{ soldiers: true }], refusal: 'The city has no soldiers fit to march.' },
    throws: { kind: 'host' },
    answers: { kind: 'host' },
    suits: [],
    against: 'might',
    party: { from: { kind: 'host' }, roles: [], more: [], abreast: 3, pace: 2.2, waits: 'stand', called: 'your host', sets: 'The host marches out' },
    brings: { share: 1, standing: 90, hold: 'arms' },
    hears: null,
    home: '',
    said: {
      met: [
        'the word was given, and your spears went to meet {them} {at}',
        'the horns were sounded, and your companies formed their ranks in sight of {them} {at}',
        'your people took up their spears and went to face {them} {at}',
      ],
      won: [],
      lost: [],
    },
  },
  {
    id: 'awe',
    name: 'By awe',
    verb: 'Send out the singers',
    text: 'Your singers go out with the favour of the gods behind them, and a win this way brings goodwill and new settlers but little plunder.',
    epoch: 1,
    opens: [],
    throws: { kind: 'aspect', aspect: 'faith' },
    answers: { kind: 'ear', ear: 'awe' },
    suits: ['faith'],
    against: 'faith',
    party: {
      from: { kind: 'companies', unit: 'priest' }, roles: [{ role: 'elder', share: 1 }], more: [], abreast: 2, pace: 1.8, waits: 'chant',
      called: 'your singers', sets: 'The singers go out', calledBare: 'your elders', setsBare: 'The elders go out to sing', goesBare: 'Elders of the city, for want of singers.',
    },
    brings: { share: 0.45, favour: 4, settlers: 1, standing: 70, hold: 'awe' },
    hears: ['Easily moved by song', 'Open to song', 'Slow to be moved by song', 'Hard to move by song at all'],
    home: 'This is a matter for the gods, and song is at home in it.',
    said: {
      met: [
        '{sent} carried your prayers to {them} {at}',
        '{sent} went singing to meet {them} {at}',
        '{sent} stood and sang to {them} {at}',
      ],
      won: [
        'the old songs were raised, and {them} listened with bowed heads',
        'in the hush after the singing, {them} bowed',
        'before the singing was done, the will to resist had gone out of them',
      ],
      lost: [
        'the old songs were raised, and {them} only laughed',
        'the singing ended, and {them} stood unmoved',
        'the gods seemed far from the city that day, and the singing moved none of them',
      ],
    },
  },
  {
    id: 'terms',
    name: 'By terms',
    verb: 'Send out the heralds',
    text: 'Your heralds bargain with the neighbour: no lives are risked, and a good bargain brings a fair share of what is at stake.',
    epoch: 1,
    opens: [],
    throws: { kind: 'aspect', aspect: 'order' },
    answers: { kind: 'ear', ear: 'terms' },
    suits: ['order'],
    against: 'order',
    party: {
      from: { kind: 'companies', unit: 'envoy' }, roles: [{ role: 'elder', share: 1 }], more: [], abreast: 2, pace: 2.4, waits: 'talk',
      called: 'your heralds', sets: 'The heralds go out', calledBare: 'your elders', setsBare: 'The elders go out to speak', goesBare: 'Elders of the city, for want of heralds.',
    },
    brings: { share: 0.7, standing: 75, hold: 'terms' },
    hears: ['Will always talk', 'Ready to bargain', 'Slow to bargain', 'Hard to bargain with'],
    home: 'This is a matter of law and word, and talk is at home in it.',
    said: {
      met: [
        '{sent} went to speak with {them} {at}',
        '{sent} took your offer to {them} {at}',
        '{sent} sat down with {them} {at}',
      ],
      won: [
        'when the talking was done, {party} had carried the argument, and {them} had no more to say',
        'every objection they raised was answered by {party}, and at last they raised no more',
        'nobody on the other side could answer {party}, and the talk went your way',
      ],
      lost: [
        'the talk went on till dusk, and {them} gave no ground',
        'they would not be moved, whatever {party} offered',
        'when the talking was done, the argument had gone the other way',
      ],
    },
  },
  {
    id: 'bounty',
    name: 'By bounty',
    verb: 'Send out a feast',
    text: 'Your porters carry a feast out to them: what the city can spare against how sure they are of themselves.',
    epoch: 1,
    opens: [{ building: 'storehouse', level: 1 }],
    throws: { kind: 'aspect', aspect: 'plenty' },
    answers: { kind: 'pride', aspect: 'plenty' },
    suits: ['plenty'],
    against: 'plenty',
    party: {
      from: { kind: 'people' }, roles: [{ role: 'porter', share: 1 }], more: [{ tech: 'plough' }, { tech: 'salting' }, { building: 'storehouse', level: 3 }],
      abreast: 2, pace: 1.9, waits: 'stand', called: 'your porters', sets: 'The feast is carried out',
    },
    brings: { share: 0.3, settlers: 2, standing: 60, hold: 'awe' },
    hears: ['Easily won by a full table', 'Glad of a feast', 'Slow to be won by gifts', 'Too proud to be fed'],
    home: 'This is a matter of bread, and a feast is at home in it.',
    said: {
      met: [
        '{sent} carried bread and full jars to {them} {at}',
        '{sent} spread a feast for {them} {at}',
        '{sent} brought the best of your stores to {them} {at}',
      ],
      won: [
        'the feast was long, and by the end of it {them} spoke as guests do',
        'nobody who had eaten so well had a hard word left',
        'bread was broken, and the quarrel went out of them',
      ],
      lost: [
        'the feast was eaten, and {them} gave no thanks for it',
        'the gift was taken as tribute, as if it had been owed',
        'the jars went back empty, and they were no friendlier for it',
      ],
    },
  },
  {
    id: 'trade',
    name: 'By trade',
    verb: 'Send out the traders',
    text: "Your traders lay the city's goods before them: its trade against how sure they are of themselves.",
    epoch: 1,
    opens: [{ building: 'market', level: 1 }],
    throws: { kind: 'aspect', aspect: 'trade' },
    answers: { kind: 'pride', aspect: 'trade' },
    suits: ['trade'],
    against: 'trade',
    party: {
      from: { kind: 'people' }, roles: [{ role: 'factor', share: 0.25 }, { role: 'porter', share: 0.75 }], more: [{ building: 'market', level: 3 }],
      abreast: 2, pace: 2.0, waits: 'stand', called: 'your traders', sets: 'The traders set out',
    },
    brings: { share: 0.7, standing: 50, hold: 'terms' },
    hears: ['Hungry for your goods', 'Glad to trade', 'Slow to buy', 'Hard to sell to'],
    home: 'This is a matter for the market, and trade is at home in it.',
    said: {
      met: [
        '{sent} set out their wares for {them} {at}',
        '{sent} carried bales and jars to {them} {at}',
        '{sent} set up their scales for {them} {at}',
      ],
      won: [
        "the goods spoke for themselves, and {them} took the city's price",
        'they wanted what had been brought, and did not hide it',
        "by the end {them} wanted the city's trade more than the quarrel",
      ],
      lost: [
        'the goods were looked over by {them}, and little was offered',
        'the goods found no buyer, and were carried home again',
        'they named a price that the city could not take',
      ],
    },
  },
  {
    id: 'works',
    name: 'By great works',
    verb: 'Send out the master builders',
    text: 'Your master builders speak of what the city has raised: its works against how sure they are of themselves.',
    epoch: 2,
    opens: [{ building: 'ziggurat', level: 2 }],
    throws: { kind: 'aspect', aspect: 'works' },
    answers: { kind: 'pride', aspect: 'works' },
    suits: ['works'],
    against: 'works',
    party: {
      from: { kind: 'people' }, roles: [{ role: 'builder', share: 1 }], more: [{ tech: 'paved' }, { building: 'wall', level: 2 }, { building: 'ziggurat', level: 3 }],
      abreast: 2, pace: 2.0, waits: 'stand', called: 'your master builders', sets: 'The master builders set out',
    },
    brings: { share: 0.5, standing: 80, hold: 'awe' },
    hears: ['Easily awed by great works', 'Ready to admire', 'Slow to admire', 'Hard to impress with building'],
    home: 'This is a matter of building, and great works are at home in it.',
    said: {
      met: [
        '{sent} went to speak of your great works to {them} {at}',
        '{sent} named your great works one by one to {them} {at}',
        '{sent} showed the measure of your great works to {them} {at}',
      ],
      won: [
        'a silence fell, and {them} had nothing to set beside such building',
        'nothing they had built could stand beside such works, and they knew it',
        'the tale was heard out, and the heart for the quarrel went out of them',
      ],
      lost: [
        'it was all heard out by {them}, and thought no great matter',
        'they had seen greater works, and said so',
        'the tale was heard out, and {them} only shrugged',
      ],
    },
  },
  {
    id: 'learning',
    name: 'By learning',
    verb: 'Send out the scribes',
    text: 'Your scribes argue it from the tablets: everything the city has discovered against how sure they are of themselves.',
    epoch: 2,
    opens: [{ tech: 'archives' }],
    throws: { kind: 'learning' },
    answers: { kind: 'pride', aspect: null },
    suits: [],
    against: 'order',
    party: {
      from: { kind: 'people' }, roles: [{ role: 'scribe', share: 1 }], more: [],
      abreast: 2, pace: 2.0, waits: 'talk', called: 'your scribes', sets: 'The scribes set out',
    },
    brings: { share: 0.4, knowledge: 12, standing: 60, hold: 'terms' },
    hears: ['Easily out-reasoned', 'Ready to listen to reason', 'Slow to be reasoned with', 'Deaf to reason'],
    home: '',
    said: {
      met: [
        '{sent} carried their tablets to {them} {at}',
        '{sent} went to put the matter to {them} {at}',
        '{sent} brought out the old records for {them} {at}',
      ],
      won: [
        'the records were read out, and nobody on the other side could gainsay them',
        'every question put by {them} had its answer, and the argument went your way',
        'they had no answer to what was written, and did not pretend to one',
      ],
      lost: [
        'the records were read out, and {them} cared nothing for tablets',
        'they would not be reasoned with, whatever was read to them',
        'the reading was heard to the end, and {them} gave no sign of heeding it',
      ],
    },
  },
];

/** Giving way, in the words the choosing screen uses. */
export const YIELD_INFO: { name: string; verb: string; text: string } = {
  name: 'Give way',
  verb: 'Give way',
  text: 'You let the neighbour have its way and spare the city the trial, but giving way always costs a share of what is at stake.',
};

/** What a new way must give in full, and its party and its prize. */
const WAY_FIELDS = ['id', 'name', 'verb', 'text', 'epoch', 'opens', 'throws', 'answers', 'suits', 'against', 'party', 'brings', 'said', 'hears', 'home'] as const;
const PARTY_FIELDS = ['from', 'roles', 'more', 'abreast', 'pace', 'waits', 'called', 'sets'] as const;
const BRINGS_FIELDS = ['share', 'standing', 'hold'] as const;

/** The fields of `over` that are given, laid over `base`. */
function overlay<T extends object>(base: T, over: Partial<T> | undefined): T {
  const out = { ...base };
  if (!over) return out;
  for (const [k, v] of Object.entries(over)) if (v !== undefined) (out as Record<string, unknown>)[k] = v;
  return out;
}

/**
 * A people's ways: the common rows with its patches laid over them. A patch
 * with a known id is merged field by field, its party and its prize one level
 * down; `said` and every list are replaced whole. A patch with a new id must be
 * a whole way, and is added at the end. No row can be taken away.
 */
export function defineWays(common: readonly WayDef[], patches: readonly WayPatch[] = []): WayDef[] {
  const out: WayDef[] = [...common];
  for (const patch of patches) {
    const at = out.findIndex((w) => w.id === patch.id);
    if (at >= 0) {
      const base = out[at] as WayDef;
      const { party, brings, ...rest } = patch;
      out[at] = { ...overlay<WayDef>(base, rest), party: overlay(base.party, party), brings: overlay(base.brings, brings) };
      continue;
    }
    const lacks: string[] = WAY_FIELDS.filter((k) => patch[k] === undefined);
    if (patch.party) lacks.push(...PARTY_FIELDS.filter((k) => patch.party?.[k] === undefined).map((k) => `party.${k}`));
    if (patch.brings) lacks.push(...BRINGS_FIELDS.filter((k) => patch.brings?.[k] === undefined).map((k) => `brings.${k}`));
    if (lacks.length > 0) throw new Error(`The new way ${patch.id} lacks ${lacks.join(', ')}.`);
    out.push(patch as WayDef);
  }
  return out;
}
