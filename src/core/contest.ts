import type { BuildingId } from '../data/buildings';
import { ARMS_LINES, ARRIVAL_LINES, BARE, YIELD_LINES } from '../data/beats';
import { ASPECT_INFO, type AspectId } from '../data/cards/types';
import type { Heritage, HeritageId } from '../data/heritage';
import { heritageOf } from '../data/heritages';
import type { MatterDef } from '../data/matters';
import { RESOURCES, type Bundle, type ResourceId } from '../data/resources';
import type { Hold } from '../data/rivals';
import type { TechId } from '../data/techs';
import { AT, CROSS, TAIL } from '../data/telling';
import type { UnitId } from '../data/units';
import { YIELD, type Has, type WayDef, type WayId } from '../data/ways';
import { AWE_FAVOUR, SPOILS_SHARE, canMarch, companyName, isReady, type BattleRecord, type Company } from './army';
import { simulate } from './battle/sim';
import type { BattleSetup } from './battle/types';
import type { City } from './city';
import { ASPECT_OF, aspectOf, aspects, standingWorths } from './fortune';
import { figuresOf, lost as lostTo, resistanceOf, themOf, won as wonOver, worthOf, type NeighbourFigures, type Shift } from './region';
import { Rng, mix32 } from './rng';
import type { Choice, Meeting } from './round';

/**
 * The contest: every round the city meets one neighbour over one matter, and
 * the player chooses a way (section 3 of the round brief, and of the
 * one-engagement brief). The contest is a handful of beats, each won, lost or
 * held; the points decide it. The player is shown one outcome, never the beats.
 *
 * The ordinary beats are the matter's aspects, each worth a point, each the
 * city's standing in that aspect against the neighbour's strength in it. The
 * way chosen adds its own trial, worth as much as all of those together: a
 * battle, or what the way throws (an aspect of the city's, or all it has
 * learned) and the party it sends, against how the neighbour answers it. A
 * seeded roll stands for the grade, so the odds can be told before the choice.
 *
 * Here are the pure parts: the odds, the plan of a contest and its forecast,
 * what is won and lost, and the words it is told in. City applies a contest to
 * itself.
 */

/** How quickly the chance of a beat moves away from even as the figures part. */
export const SPREAD = 1.5;
/** The chance of a beat is never less than this, however far behind the city is... */
export const LEAST = 0.15;
/** ...and never more than this, however far ahead. */
export const SUREST = 0.85;
/** What a full company of singers, or of heralds, adds to the city's figure in the decisive beat. */
export const VOICE = 1;
/** What a contest is worth, in goods, for each point of the neighbour's weight. */
export const STAKE = 40;
/** What a sweep multiplies the spoils by. */
export const SWEEP = 1.5;
/** The most of a store a lost contest can take. */
export const LOSS_SHARE = 0.2;
/** No building is damaged by a rout before this round. */
export const FIRST_DAMAGE_ROUND = 4;
/** How many contests the annals keep. */
export const ANNALS_MAX = 200;
/** Trial battles a forecast by arms rests on, unless it is asked for more. */
export const TRIALS = 12;
/** The smallest neighbour is still worth meeting: stakes are reckoned on at least this weight. */
export const MIN_STAKE_WEIGHT = 2;
/** Companies of singers or heralds that can be heard at once, and bands of townsfolk beyond the first that count. */
export const MOST_VOICES = 3;
/** What a way's own trial is lifted by in a matter it is at home in. */
export const HOME = 1.5;
/** A trial is overwhelming when the city's figure is this many times the neighbour's... */
export const WEIGHT_TIMES = 3;
/** ...and also leads it by this much. */
export const WEIGHT_CLEAR = 10;
/** What a day won by weight brings, as a share of what a day won brings. */
export const WEIGHT_SPOILS = 0.5;
/** The rank of a quarter a city must hold to be "one thing". */
export const WEIGHT_RANK = 2;

export function overwhelming(mine: number, theirs: number): boolean {
  return mine >= WEIGHT_TIMES * theirs && mine - theirs >= WEIGHT_CLEAR;
}

/** Whether the city is one thing in the aspect this way throws: it holds rank WEIGHT_RANK of the quarter whose buildings count toward it. */
export function weighty(city: City, way: WayDef): boolean {
  if (way.throws.kind !== 'aspect') return false;
  const aspect = way.throws.aspect;
  return city.quarters().some((q) => {
    const def = city.heritage.buildings[q.id];
    return q.rank >= WEIGHT_RANK && !!def && aspectOf(def)[0] === aspect;
  });
}
/** What each band of townsfolk beyond the first adds to a party's throw. */
export const BAND = 1;
/** Heads in a band of townsfolk. */
export const BAND_HEADS = 4;
/** Discoveries, each counted one and each further rank a half, that make one of learning. */
export const LEARNED_PER = 2.75;
/** The contest roll that chooses the building a rout damages. */
const DAMAGE_ROLL = 15;

export type BeatResult = 'won' | 'lost' | 'held';

/** What of the city's was set against the neighbour in a beat. */
export type ThingRef =
  | { kind: 'building'; building: BuildingId; level: number }
  | { kind: 'tech'; tech: TechId }
  | { kind: 'company'; unit: UnitId; no: number }
  | { kind: 'host'; companies: number }
  | { kind: 'none' };

export interface Beat {
  aspect: AspectId;
  decisive: boolean;
  /** 1, or the number of ordinary beats. */
  weight: number;
  /** What was compared; for a battle, what each host is worth (`region.worthOf`). */
  mine: number;
  theirs: number;
  /** Of winning it, as it stood; for a battle, trial battles won / trials. */
  chance: number;
  /** For a battle, trial battles drawn / trials; 0 otherwise. */
  held: number;
  /** -1 for a battle. */
  roll: number;
  result: BeatResult;
  thing: ThingRef;
  /** Which telling of it: floor(second draw * 1e6). */
  line: number;
}

/** One band of the party a way sends: a company, or townsfolk. */
export interface SentBand {
  /** The kind of company, or null for a band of townsfolk. */
  unit: UnitId | null;
  /** Fit men of the company, or heads in the band. Always 1 or more. */
  heads: number;
  /** One of a way's own companies (singers, heralds): its number, as `thingName` says it. */
  no?: number;
  /** A company lent by a city in the orbit: whose, and how it is turned out. */
  ally?: string;
  heritage?: HeritageId;
  arms?: readonly TechId[];
  /** A band of townsfolk beyond the first: the thing of the city's that put it there. */
  by?: ThingRef;
}

/** Who sets out, as they stood before anything befell them. */
export interface Sent {
  /** In the order the rules found them. Empty when nobody goes. */
  bands: SentBand[];
  /** The way's own companies were wanting, and plain townsfolk go in their place. */
  bare: boolean;
  /** What the city's smiths know (`city.arms`), for turning out its own companies. */
  arms: readonly TechId[];
}

/** Whether the way is at home in the matter, and whether the neighbour is proud of what it throws. */
export interface Leans {
  home: boolean;
  proud: boolean;
}

export interface ContestRecord {
  round: number;
  foe: string;
  matter: string;
  /** A way's id, or 'yield'. */
  choice: Choice;
  /** What the win is reckoned as: the way chosen, or by arms 'awe' or 'terms' when the battle ended so; null unless won. */
  how: WayId | null;
  /** Empty when the city gave way. */
  beats: Beat[];
  /** The city's, then the neighbour's. */
  points: [number, number];
  result: 'won' | 'lost' | 'even' | 'yielded';
  sweep: boolean;
  /** Won by weight: the day stood even, its trial won, and the city was one thing in what the way throws and overwhelming in it (`weighty`, `overwhelming`). What it brought is at WEIGHT_SPOILS. */
  byWeight: boolean;
  rout: boolean;
  /** The first time this neighbour has been bested. */
  first: boolean;
  /** What went into the stores. */
  spoils: Bundle;
  /** What there was no room for. */
  spilt: Bundle;
  losses: Bundle;
  /** The part of spoils.favour that awe added. */
  favour: number;
  settlers: number;
  renown: number;
  /** The plot whose building was damaged. */
  damaged: string | null;
  /** Cities only. */
  standing: Shift | null;
  /** By arms: enough to watch it again. */
  battle: BattleRecord | null;
  /** The city's seed, which picks the lines of the telling that no beat picks. */
  seed: number;
  /** Who set out, as they stood before anything befell them. */
  sent: Sent;
  leans: Leans;
  /** What a win put into the city's knowledge, after the cap. */
  knowledge: number;
}

export interface Forecast {
  beats: { aspect: AspectId; decisive: boolean; weight: number; mine: number; theirs: number; chance: number; held: number; thing: ThingRef }[];
  /** The way's id, or 'yield'. */
  way: Choice;
  sent: Sent;
  leans: Leans;
  /** The neighbour's resistance to this way; null by arms and for a giving-way. For choosing a word, never printed. */
  hears: number | null;
  /** Band sources (party.more) the city has not got: what would also count. */
  wants: Has[];
  /** They sum to 1. */
  win: number;
  even: number;
  lose: number;
  /** Part of win. */
  sweep: number;
  /** Part of win: the days that would stand even with the trial won, carried by the city's weight. 0 unless the city is `weighty` and its trial `overwhelming`. */
  byWeight: number;
  /** Part of lose: the loss that can damage a building. */
  rout: number;
  /** By arms, how many trial battles the figure rests on; 0 otherwise. */
  trials: number;
  /** A win without a sweep, before caps but for knowledge, which is after the cap as the city stands. `standing` is how far it would move. */
  won: { spoils: Bundle; favour: number; settlers: number; knowledge: number; standing: number | null; orbit: boolean };
  lost: { losses: Bundle; standing: number | null };
}

/** A contest as the annals keep it, newest last. */
export interface Annal {
  round: number;
  foe: string;
  matter: string;
  choice: Choice;
  result: ContestRecord['result'];
  points: [number, number];
}

/** A beat as it will be, before its roll is read. */
export type PlannedBeat = Omit<Beat, 'result'>;

/** A contest as it would be fought: the neighbour's figures, read once, and every beat with its draws. */
export interface Plan {
  meeting: Meeting;
  matter: MatterDef;
  choice: Choice;
  /** The round whose draws it uses. */
  round: number;
  figures: NeighbourFigures;
  beats: PlannedBeat[];
  /** Trial battles run, by arms; 0 otherwise. */
  trials: number;
  /** The battle that would be fought, by arms with soldiers to send. */
  setup: BattleSetup | null;
  /** The way chosen; null for a giving-way. */
  way: WayDef | null;
  sent: Sent;
  leans: Leans;
}

// --------------------------------------------------------------------- odds

/** The chance of winning a beat: even at equal figures, and never surer than `SUREST` either way. */
export function beatChance(mine: number, theirs: number): number {
  return Math.min(SUREST, Math.max(LEAST, 1 / (1 + Math.exp(-(mine - theirs) / SPREAD))));
}

/** The draws of one beat of a round's contest. The same city in the same round always draws the same. */
export function contestRoll(seed: number, round: number, index: number): Rng {
  return new Rng(mix32(seed ^ Math.imul(round * 131 + index + 3, 0x165667b1)));
}

/** The city's ready companies of a kind, fullest first. */
function voicesOf(city: City, kind: UnitId): Company[] {
  return city.state.army.companies.filter((c) => c.unit === kind && isReady(c)).sort((a, b) => b.men - a.men);
}

/** What the city's singers or heralds add to it: the fullest three ready companies, each as a share of a full one. */
export function voices(city: City, kind: UnitId): number {
  let sum = 0;
  for (const c of voicesOf(city, kind).slice(0, MOST_VOICES)) sum += c.men / city.heritage.units[c.unit].stats.men;
  return sum;
}

/**
 * Everything of the city's that counts toward an aspect, each weighted by
 * what it counts for: discoveries in the pack's order, then standing
 * buildings in the map's. Mastery counts toward an aspect but is not a thing.
 */
export function thingsFor(city: City, aspect: AspectId): { thing: ThingRef; weight: number }[] {
  const out: { thing: ThingRef; weight: number }[] = [];
  for (const t of city.heritage.techList) {
    const rank = city.techRank(t.id);
    if (rank > 0 && ASPECT_OF[t.tree] === aspect) out.push({ thing: { kind: 'tech', tech: t.id }, weight: 1 + 0.5 * (rank - 1) });
  }
  for (const w of standingWorths(city)) if (w.aspect === aspect) out.push({ thing: { kind: 'building', building: w.building, level: w.level }, weight: w.weight });
  return out;
}

function drawThing(list: readonly { thing: ThingRef; weight: number }[], roll: number): ThingRef {
  let total = 0;
  for (const e of list) total += e.weight;
  if (total <= 0) return { kind: 'none' };
  let at = roll * total;
  for (const e of list) {
    at -= e.weight;
    if (at < 0) return e.thing;
  }
  return (list[list.length - 1] as { thing: ThingRef }).thing;
}

// ------------------------------------------------------------------- the ways

/** Does the city have this thing? */
export function has(city: City, h: Has): boolean {
  if ('tech' in h) return city.knows(h.tech);
  if ('building' in h) return city.highest(h.building) >= h.level;
  if ('unit' in h) return city.state.army.companies.some((c) => c.unit === h.unit && isReady(c));
  return canMarch(city.state.army);
}

/** A thing a city can have, by name: 'Writing', 'Market stalls', 'Heralds', 'Soldiers fit to march'. */
export function hasName(heritage: Heritage, h: Has): string {
  if ('tech' in h) return heritage.techs[h.tech]?.name ?? h.tech;
  if ('building' in h) return ((heritage.level(h.building, h.level)?.name ?? heritage.buildings[h.building]?.name ?? h.building).split(',')[0] as string).trim();
  if ('unit' in h) return heritage.units[h.unit]?.name ?? h.unit;
  return 'Soldiers fit to march';
}

/** Is the way open to the city: is it of the city's epoch or earlier, and has the city all that opens it? */
export function isOpen(city: City, way: WayDef): boolean {
  return city.state.epoch >= way.epoch && way.opens.every((h) => has(city, h));
}

/** What opens a way that the city has not yet got. */
export function lacksOf(city: City, way: WayDef): Has[] {
  return way.opens.filter((h) => !has(city, h));
}

/** All the city has learned, as a way throws it: each discovery known counts one, each further rank of one a half. */
export function learningOf(city: City): number {
  let sum = 0;
  for (const t of city.heritage.techList) {
    const rank = city.techRank(t.id);
    if (rank > 0) sum += 1 + 0.5 * (rank - 1);
  }
  return sum / LEARNED_PER;
}

/** What the party adds to a way's throw: its own companies, as singers and heralds add, or its bands of townsfolk beyond the first. */
export function backingOf(city: City, way: WayDef): number {
  const from = way.party.from;
  if (from.kind === 'companies') return VOICE * voices(city, from.unit);
  if (from.kind === 'people') return BAND * Math.min(MOST_VOICES, way.party.more.filter((h) => has(city, h)).length);
  return 0;
}

/** What the way throws of the city's, before its party. */
function throwOf(city: City, way: WayDef, mine: Readonly<Record<AspectId, number>>): number {
  switch (way.throws.kind) {
    case 'aspect':
      return mine[way.throws.aspect];
    case 'learning':
      return learningOf(city);
    case 'host':
      return 0;
  }
}

/** The thing of the city's that put a further band in a party: the discovery, or the building at the city's highest level. */
function byOf(city: City, h: Has): ThingRef | null {
  if ('tech' in h) return { kind: 'tech', tech: h.tech };
  if ('building' in h) return { kind: 'building', building: h.building, level: city.highest(h.building) };
  return null;
}

/** Nobody goes. */
const nobody = (): Sent => ({ bands: [], bare: false, arms: [] });

/**
 * Who a way sends, worked out before any roll, so it cannot know the result:
 * the host's companies as they take the field; a way's own companies, the
 * fullest three, or plain townsfolk when it has none; or a band of townsfolk
 * and one more for each thing of the way's the city has, three at most.
 */
export function sentOf(city: City, way: WayDef, setup: BattleSetup | null): Sent {
  const arms = city.arms, from = way.party.from;
  if (from.kind === 'host') {
    const bands: SentBand[] = [];
    for (const q of setup?.sides[0].squads ?? []) {
      if (q.men <= 0) continue;
      const band: SentBand = { unit: q.unit, heads: q.men };
      if (q.ally !== undefined) band.ally = q.ally;
      if (q.heritage !== undefined) band.heritage = q.heritage;
      if (q.arms !== undefined) band.arms = [...q.arms];
      bands.push(band);
    }
    return { bands, bare: false, arms };
  }
  if (from.kind === 'companies') {
    const ready = voicesOf(city, from.unit).slice(0, MOST_VOICES);
    if (ready.length === 0) return { bands: [{ unit: null, heads: 3 }], bare: true, arms };
    return { bands: ready.map((c): SentBand => ({ unit: c.unit, heads: c.men, no: c.no })), bare: false, arms };
  }
  const bands: SentBand[] = [{ unit: null, heads: BAND_HEADS }];
  for (const h of way.party.more) {
    if (bands.length > MOST_VOICES) break;
    if (!has(city, h)) continue;
    const band: SentBand = { unit: null, heads: BAND_HEADS }, by = byOf(city, h);
    if (by) band.by = by;
    bands.push(band);
  }
  return { bands, bare: false, arms };
}

/** By learning, the thing named for the trial: the last discovery the way names that the city knows. */
function learnedThing(city: City, way: WayDef): ThingRef {
  let thing: ThingRef = { kind: 'none' };
  for (const h of [...way.opens, ...way.party.more]) if ('tech' in h && city.knows(h.tech)) thing = { kind: 'tech', tech: h.tech };
  return thing;
}

/**
 * A contest as it would be fought in a round: its beats, their figures and
 * their draws. The neighbour is read as it stands today, whatever round's
 * draws are used. By a way that throws a host it runs the trial battles, on
 * the seeds `odds` uses; with no soldiers to send, the trial has no chance at
 * all. It works for any way the people has, open or not.
 */
export function planContest(city: City, meeting: Meeting, choice: Choice, round: number, trials = TRIALS): Plan {
  const heritage = city.heritage, s = city.state;
  const matter = heritage.matters[meeting.matter] ?? (heritage.matterList[0] as MatterDef);
  const figures = figuresOf(heritage, s.region, meeting.foe, s.round.no);
  const mine = aspects(city);
  // Giving way has no beats, and nobody goes.
  if (choice === YIELD) return { meeting, matter, choice, round, figures, beats: [], trials: 0, setup: null, way: null, sent: nobody(), leans: { home: false, proud: false } };
  const way = Object.hasOwn(heritage.ways, choice) ? heritage.ways[choice] : undefined;
  if (!way) throw new Error(`${heritage.id} has no way ${choice}`);
  const beats: PlannedBeat[] = matter.aspects.map((aspect, i) => {
    const rng = contestRoll(s.seed, round, i);
    const roll = rng.next(), line = Math.floor(rng.next() * 1e6), pick = rng.next();
    const m = mine[aspect], t = figures.strengths[aspect];
    return { aspect, decisive: false, weight: 1, mine: m, theirs: t, chance: beatChance(m, t), held: 0, roll, line, thing: drawThing(thingsFor(city, aspect), pick) };
  });
  let setup: BattleSetup | null = null, run = 0;
  const n = beats.length, rng = contestRoll(s.seed, round, n);
  const roll = rng.next(), line = Math.floor(rng.next() * 1e6), pick = rng.next();
  if (way.throws.kind === 'host') {
    const battle = city.battleSetup(meeting.foe) as BattleSetup;
    let won = 0, drawn = 0;
    if (canMarch(s.army)) {
      setup = battle;
      run = trials;
      for (let k = 0; k < trials; k++) {
        const r = simulate({ ...battle, seed: (battle.seed ^ Math.imul(k + 1, 0x9e3779b1)) >>> 0 }).result;
        if (r.winner === 0) won++;
        else if (r.winner === -1) drawn++;
      }
    }
    const companies = battle.sides[0].squads.filter((q) => q.company !== undefined).length;
    beats.push({
      aspect: way.against, decisive: true, weight: n, mine: worthOf(battle.sides[0]), theirs: worthOf(battle.sides[1]),
      chance: run > 0 ? won / run : 0, held: run > 0 ? drawn / run : 0, roll: -1, line, thing: { kind: 'host', companies },
    });
  } else {
    // What the way throws and the party behind it, lifted in a matter it is at home in, against how the neighbour answers it.
    const aspect = way.against, from = way.party.from;
    const m = throwOf(city, way, mine) + backingOf(city, way) + (matter.aspects.some((a) => way.suits.includes(a)) ? HOME : 0);
    const t = resistanceOf(way.answers, figures);
    let thing: ThingRef;
    if (way.throws.kind === 'learning') thing = learnedThing(city, way);
    else {
      const lead = from.kind === 'companies' ? voicesOf(city, from.unit)[0] : undefined;
      thing = lead ? { kind: 'company', unit: lead.unit, no: lead.no } : drawThing(thingsFor(city, aspect), pick);
    }
    beats.push({ aspect, decisive: true, weight: n, mine: m, theirs: t, chance: beatChance(m, t), held: 0, roll, line, thing });
  }
  const leans: Leans = {
    home: matter.aspects.some((a) => way.suits.includes(a)),
    proud: way.answers.kind === 'pride' && way.answers.aspect !== null && figures.values.includes(way.answers.aspect),
  };
  return { meeting, matter, choice, round, figures, beats, trials: run, setup, way, sent: sentOf(city, way, setup), leans };
}

// ----------------------------------------------------------- what changes hands

/** Each good of a matter's stake as a share of the whole. */
export function stakeShare(matter: MatterDef): Partial<Record<ResourceId, number>> {
  let sum = 0;
  for (const r of RESOURCES) sum += matter.stake[r] ?? 0;
  const out: Partial<Record<ResourceId, number>> = {};
  for (const r of RESOURCES) if ((matter.stake[r] ?? 0) > 0) out[r] = (matter.stake[r] as number) / sum;
  return out;
}

/** What a neighbour of this weight puts at stake in a matter, before any share is taken: favour at a quarter. */
function stakeOf(matter: MatterDef, weight: number): Partial<Record<ResourceId, number>> {
  const ws = Math.max(weight, MIN_STAKE_WEIGHT), out: Partial<Record<ResourceId, number>> = {};
  for (const [r, share] of Object.entries(stakeShare(matter)) as [ResourceId, number][]) out[r] = STAKE * ws * share * (r === 'favour' ? 0.25 : 1);
  return out;
}

/** What a win that takes this share of the stake brings home, before caps. A way's own favour is not in it. */
export function spoilsBy(matter: MatterDef, weight: number, share: number, sweep: boolean): Bundle {
  const out: Bundle = {};
  for (const [r, n] of Object.entries(stakeOf(matter, weight)) as [ResourceId, number][]) {
    const got = Math.round(n * share * (sweep ? SWEEP : 1));
    if (got > 0) out[r] = got;
  }
  return out;
}

/** What a win held this way brings home from the stake, at the old shares of arms, terms and awe, before caps. Awe's own favour is not in it. */
export function spoilsOf(matter: MatterDef, weight: number, how: Hold, sweep: boolean): Bundle {
  return spoilsBy(matter, weight, SPOILS_SHARE[how], sweep);
}

/** Favour a win by awe brings over and above the stake. */
export function aweFavour(weight: number): number {
  return Math.round(AWE_FAVOUR * weight);
}

/** People of a neighbour won over by awe who come to live in the city: at least one, and never more than there is room for. */
export function settlersOf(weight: number, room: number): number {
  return Math.min(Math.max(1, Math.round(weight / 2)), Math.max(0, room));
}

/** What a contest lost, or given up, takes from the stores: a share of each good at stake, never more than the neighbour itself stood to lose. */
export function lossesOf(matter: MatterDef, weight: number, stores: Readonly<Record<ResourceId, number>>): Bundle {
  const out: Bundle = {};
  for (const [r, n] of Object.entries(stakeOf(matter, weight)) as [ResourceId, number][]) {
    const lose = Math.max(0, Math.min(Math.floor(stores[r] * LOSS_SHARE), Math.round(n)));
    if (lose > 0) out[r] = lose;
  }
  return out;
}

/**
 * The chances of each result, by going through every way the beats can fall,
 * and what a win and a loss would bring.
 */
export function forecastOf(city: City, plan: Plan): Forecast {
  const s = city.state, heritage = city.heritage;
  let win = 0, even = 0, lose = 0, sweep = 0, byWeight = 0, rout = 0;
  if (plan.choice === YIELD) {
    lose = 1;
  } else {
    const fall = plan.beats.map((b): [number, BeatResult][] =>
      b.decisive && plan.way?.throws.kind === 'host' ? [[b.chance, 'won'], [b.held, 'held'], [Math.max(0, 1 - b.chance - b.held), 'lost']] : [[b.chance, 'won'], [1 - b.chance, 'lost']],
    );
    // An even day with the trial won is carried by weight exactly when City.contend would carry it.
    const trial = plan.beats.find((b) => b.decisive);
    const heavy = !!plan.way && weighty(city, plan.way) && !!trial && overwhelming(trial.mine, trial.theirs);
    const walk = (i: number, p: number, mine: number, theirs: number, all: boolean, none: boolean, carried: boolean): void => {
      if (p <= 0) return;
      if (i === plan.beats.length) {
        if (mine > theirs) win += p;
        else if (mine < theirs) lose += p;
        else if (carried && heavy) {
          win += p;
          byWeight += p;
        } else even += p;
        if (all) sweep += p;
        if (none) rout += p;
        return;
      }
      const b = plan.beats[i] as PlannedBeat, w = b.weight;
      for (const [q, r] of fall[i] as [number, BeatResult][]) {
        walk(i + 1, p * q, mine + (r === 'won' ? w : 0), theirs + (r === 'lost' ? w : 0), all && r === 'won', none && r === 'lost', carried || (b.decisive && r === 'won'));
      }
    };
    walk(0, 1, 0, 0, true, true, false);
  }

  const w = plan.figures.weight, rival = heritage.rivals[plan.meeting.foe], st = rival ? s.region.rivals[rival.id] : undefined;
  let won: Forecast['won'] = { spoils: {}, favour: 0, settlers: 0, knowledge: 0, standing: null, orbit: false };
  const way = plan.way;
  if (way) {
    // What the way brings, read as City.contend reads it, so that forecast and play agree.
    const brings = way.brings, eco = city.economy;
    const spoils = spoilsBy(plan.matter, w, brings.share, false), favour = Math.round((brings.favour ?? 0) * w);
    if (favour > 0) spoils.favour = (spoils.favour ?? 0) + favour;
    const room = Math.floor(eco.housing - s.population);
    const settlers = brings.settlers ? Math.min(Math.max(0, room), Math.round(brings.settlers * settlersOf(w, room))) : 0;
    const knowledge = brings.knowledge ? Math.max(0, Math.min(Math.round(brings.knowledge * w), eco.insightCap - s.insight)) : 0;
    const shift = rival && st ? wonOver(rival, { ...st }, brings, s.round.no) : null;
    won = { spoils, favour, settlers, knowledge, standing: shift ? shift.after - shift.before : null, orbit: !!shift?.entered };
  }
  const fell = st ? lostTo({ ...st }) : null;
  return {
    beats: plan.beats.map(({ aspect, decisive, weight, mine, theirs, chance, held, thing }) => ({ aspect, decisive, weight, mine, theirs, chance, held, thing })),
    way: plan.choice, sent: plan.sent, leans: plan.leans,
    hears: way && way.answers.kind !== 'host' ? resistanceOf(way.answers, plan.figures) : null,
    wants: way ? way.party.more.filter((h) => !has(city, h)) : [],
    win, even, lose, sweep, byWeight, rout, trials: plan.trials,
    won, lost: { losses: lossesOf(plan.matter, w, s.resources), standing: fell ? fell.after - fell.before : null },
  };
}

/** The roll that chooses which of `n` buildings a rout damages. */
export function damageRoll(seed: number, round: number, n: number): number {
  return Math.floor(contestRoll(seed, round, DAMAGE_ROLL).next() * n);
}

// ------------------------------------------------------------------ telling

/** One thing of the city's that told in a contest. */
export interface ToldThing {
  aspect: AspectId;
  /** The way's own trial: the party sent. */
  own: boolean;
  /** As the telling names it (`toldName`), in lower case: "your market hall", "your heralds", "your host", "your tally tokens". */
  mine: string;
  /** The city had nothing of the kind. Since the lead's rulings after wave 1b a bare thing is named in neither list, so this is always false there; it is kept for the tests. */
  bare: boolean;
}

/** A contest in words. */
export interface Telling {
  /** The neighbour at the matter's place, as today. Kept; no screen of this stage shows it. */
  arrival: string;
  /** The heading while they go ("The heralds go out"), who goes (`sentLine`), and "To meet Keshur." All '' for a giving-way. */
  sets: string;
  goes: string;
  meets: string;
  /** Exactly three sentences, each whole; two for a giving-way. Joined with a space they are the one passage. */
  passage: string[];
  /** What told for the city: at most three, the party first when its trial was won, then things it has that won their test. And against. */
  for: ToldThing[];
  against: ToldThing[];
  /** "Told for you: your heralds and your market hall." or "Nothing told for you." '' for a giving-way. */
  toldFor: string;
  /** "Told against you: your raised granary.", "Told against you: only what the city lacks." or "Nothing told against you." '' for a giving-way. */
  toldAgainst: string;
  /** At most one line, naming every aspect of the matter in which the city had nothing: "The city has nothing yet that counts for plenty or might." Empty when it had something in each. */
  teaching: string[];
  /** A drawn battle: "Your host and theirs fought to a standstill." Otherwise ''. */
  standstill: string;
  /** `leanLines` for this record, then for a day won by weight one more: "The day stood even until the weight of the city's faith told." */
  notes: string[];
}

/** A building's level name as it reads after "your": a legend's "The" is dropped, any other name starts in lower case. */
function lowerName(name: string): string {
  return name.startsWith('The ') ? name.slice(4) : name.charAt(0).toLowerCase() + name.slice(1);
}

/** A name as it reads in a sentence: "Sowing & Harvest" is sowing and harvest there. */
const inProse = (name: string): string => name.split(' & ').join(' and ');

/** How a thing of the city's is named in a line: "your reed shrine", "your 1st Spearmen", "your host". */
export function thingName(heritage: Heritage, thing: ThingRef, aspect: AspectId): string {
  switch (thing.kind) {
    case 'building': {
      // A level named with a comma ("Reed house, settled") is named by what comes before it.
      const name = (heritage.level(thing.building, thing.level)?.name ?? heritage.buildings[thing.building]?.name ?? thing.building).split(',')[0] as string;
      return `your ${inProse(lowerName(name.trim()))}`;
    }
    case 'tech':
      return `your knowledge of ${inProse(heritage.techs[thing.tech]?.name ?? thing.tech).toLowerCase()}`;
    case 'company':
      return `your ${inProse(companyName(heritage, thing))}`;
    case 'host':
      return 'your host';
    case 'none':
      return BARE[aspect];
  }
}

/**
 * How the telling names a thing of the city's, in the passage and the two told
 * lines: as `thingName` does, but a discovery is "your tally tokens", not "your
 * knowledge of tally tokens", and a leading "the" is dropped ("your assembly").
 */
export function toldName(heritage: Heritage, thing: ThingRef, aspect: AspectId): string {
  if (thing.kind !== 'tech') return thingName(heritage, thing, aspect);
  return `your ${inProse(heritage.techs[thing.tech]?.name ?? thing.tech).toLowerCase().replace(/^the /, '')}`;
}

const lineOf = (set: readonly string[], n: number): string => set[n % set.length] ?? '';
const capital = (line: string): string => line.charAt(0).toUpperCase() + line.slice(1);

/** 'a', 'a and b', 'a, b and c'; or with "or". */
function list(items: readonly string[], last: 'and' | 'or' = 'and'): string {
  return items.length <= 1 ? (items[0] ?? '') : `${items.slice(0, -1).join(', ')} ${last} ${items[items.length - 1]}`;
}

/** Each name once, in the order first met. */
const distinct = <T>(items: readonly T[]): T[] => [...new Set(items)];

/**
 * A line made a whole sentence: every `{name}` given is put in, the first
 * letter is a capital, and a full stop ends it unless it already ends in one,
 * or in `!` or `?`. The way's lines and the tails are clauses; the arms lines,
 * the giving-way lines and the matters' ends are sentences already.
 */
function sentence(line: string, words: Readonly<Record<string, string>>): string {
  let out = line;
  for (const [name, word] of Object.entries(words)) out = out.split(`{${name}}`).join(word);
  if (!out) return '';
  out = capital(out);
  return /[.!?]$/.test(out) ? out : `${out}.`;
}

/** The way a record was met by; null for a giving-way. */
function wayOf(heritage: Heritage, choice: Choice): WayDef | null {
  return choice === YIELD || !Object.hasOwn(heritage.ways, choice) ? null : (heritage.ways[choice] ?? null);
}

/** A unit's name in a list of who went: "The chorus" is "Chorus" there, as in a company's name. */
function unitWord(heritage: Heritage, unit: UnitId): string {
  const name = heritage.units[unit]?.name ?? unit;
  return name.startsWith('The ') ? name.charAt(4).toUpperCase() + name.slice(5) : name;
}

/** The party as the way's lines name it: "your heralds", or "your elders" when they went in the heralds' place. */
function partyWord(way: WayDef, sent: Sent): string {
  return sent.bare ? (way.party.calledBare ?? way.party.called) : way.party.called;
}

/** Who went, as the passage first names them: "your host", "your 1st Heralds", "your elders", "your traders". */
export function sentName(heritage: Heritage, record: ContestRecord): string {
  const way = wayOf(heritage, record.choice);
  if (!way) return '';
  const party = way.party, sent = record.sent, lead = sent.bands[0];
  if (way.throws.kind === 'host') return 'your host';
  if (!sent.bands.length) return party.called;
  if (sent.bare) return party.calledBare ?? party.called;
  if (party.from.kind === 'companies' && lead?.unit && lead.no !== undefined) return thingName(heritage, { kind: 'company', unit: lead.unit, no: lead.no }, way.against);
  return party.called;
}

/**
 * Who goes, in words and with no number of men: "Spearmen, Slingers and
 * Archers, with Spearmen of Ubara.", "1st Heralds and 2nd Heralds.", "Your
 * traders, the more of them for your knowledge of pack donkeys and your market hall."
 */
export function sentLine(heritage: Heritage, way: WayDef, sent: Sent): string {
  const party = way.party, called = `${capital(party.called)}.`;
  if (!sent.bands.length) return called;
  if (sent.bare) return party.goesBare ?? called;
  switch (party.from.kind) {
    case 'host': {
      const own = distinct(sent.bands.flatMap((b) => (b.unit && !b.ally ? [unitWord(heritage, b.unit)] : [])));
      const lent = distinct(sent.bands.flatMap((b) => (b.unit && b.ally ? [`${unitWord(b.heritage ? heritageOf(b.heritage) : heritage, b.unit)} of ${themOf(heritage, b.ally)}`] : [])));
      const parts = [list(own), list(lent)].filter((part) => part !== '');
      return parts.length ? `${capital(parts.join(', with '))}.` : called;
    }
    case 'companies': {
      const names = sent.bands.flatMap((b) => (b.unit && b.no !== undefined ? [companyName(heritage, { unit: b.unit, no: b.no })] : []));
      return names.length ? `${list(names)}.` : called;
    }
    case 'people': {
      const by = sent.bands.flatMap((b) => (b.by && b.by.kind !== 'none' ? [thingName(heritage, b.by, way.against)] : []));
      return by.length ? `${capital(party.called)}, the more of them for ${list(by)}.` : called;
    }
  }
}

/** What leaned on the day: the way at home in the matter, and the neighbour proud of what it throws. */
export function leanLines(heritage: Heritage, way: WayDef, leans: Leans, foe: string): string[] {
  const out: string[] = [];
  if (leans.home && way.home !== '') out.push(way.home);
  if (leans.proud && way.answers.kind === 'pride' && way.answers.aspect) {
    out.push(`Nobody is prouder of their ${ASPECT_INFO[way.answers.aspect].name.toLowerCase()} than ${themOf(heritage, foe)}.`);
  }
  return out;
}

/** The deciding battle in a sentence, chosen by how it ended. */
function armsLine(record: ContestRecord, dec: Beat, them: string): string {
  const battle = record.battle;
  let set: readonly string[] = ARMS_LINES.lost;
  if (dec.result === 'held') set = ARMS_LINES.held;
  else if (dec.result === 'won') {
    const ending = battle?.ending, verdict = battle?.verdict;
    set = ending === 'awe' ? ARMS_LINES.knelt : ending === 'terms' ? ARMS_LINES.treated : ARMS_LINES.won[verdict && verdict !== 'draw' ? verdict : 'hard'];
  }
  return sentence(lineOf(set, dec.line), { mine: 'your host', theirs: them, them });
}

/**
 * Turn a contest into words (section 7 of the one-engagement brief): three
 * sentences, who went and what told for and against them, how the party
 * fared, and how the matter ended; then the plain lines under them. Every
 * pick comes from the record, so a reload tells the same.
 */
export function tell(heritage: Heritage, record: ContestRecord): Telling {
  const matter = heritage.matters[record.matter];
  const them = themOf(heritage, record.foe);
  const k = mix32(record.seed ^ record.round);
  const pick = (set: readonly string[], salt: number): string => set[mix32(k + salt) % set.length] ?? '';
  const arrival = matter ? sentence(lineOf(ARRIVAL_LINES[matter.place], k), { them }) : '';
  const way = wayOf(heritage, record.choice);
  if (!way) {
    return {
      arrival, sets: '', goes: '', meets: '',
      passage: [sentence(lineOf(YIELD_LINES, k), { them }), matter ? sentence(matter.ends.lost, { them }) : ''],
      for: [], against: [], toldFor: '', toldAgainst: '', teaching: [], standstill: '', notes: [],
    };
  }

  const sent = record.sent, host = way.throws.kind === 'host', party = partyWord(way, sent);
  const dec = record.beats.find((b) => b.decisive) ?? null;
  const ord = record.beats.flatMap((b, i) => (b.decisive ? [] : [{ b, i }]));
  type Ord = (typeof ord)[number];
  const edge = (x: Ord): number => x.b.mine - x.b.theirs;
  const named = (x: Ord): string => toldName(heritage, x.b.thing, x.b.aspect);
  // What told for the city, the most telling first, and what told against it, the worst first; a test where it had nothing is in neither.
  const wonOrd = ord.filter((x) => x.b.result === 'won' && x.b.thing.kind !== 'none').sort((x, y) => edge(y) - edge(x) || x.i - y.i);
  const lostOrd = ord.filter((x) => x.b.result === 'lost' && x.b.thing.kind !== 'none').sort((x, y) => edge(x) - edge(y) || x.i - y.i);
  const F = wonOrd[0], A = lostOrd[0];
  const tail = F && A ? 'both' : F ? 'for' : A ? 'against' : null;

  const met = sentence(pick(way.said.met, 1) + (tail ? pick(TAIL[tail], 2) : ''), {
    sent: sentName(heritage, record), them, at: matter ? AT[matter.place] : '', for: F ? named(F) : '', against: A ? named(A) : '',
  });
  let trial = '';
  if (dec && host) trial = armsLine(record, dec, them);
  else if (dec) {
    const won = dec.result === 'won';
    const cross = (tail === 'for' && dec.result === 'lost') || (tail === 'against' && won) ? pick(CROSS, 4) : '';
    trial = sentence(cross + lineOf(won ? way.said.won : way.said.lost, dec.line), { party, them });
  }
  const end = matter ? sentence(matter.ends[record.result === 'yielded' ? 'lost' : record.result], { them }) : '';

  const own: ToldThing | null = dec ? { aspect: dec.aspect, own: true, mine: host ? 'your host' : party, bare: false } : null;
  const told = (x: Ord): ToldThing => ({ aspect: x.b.aspect, own: false, mine: named(x), bare: x.b.thing.kind === 'none' });
  const forList = [...(own && dec?.result === 'won' ? [own] : []), ...wonOrd.map(told)].slice(0, 3);
  const againstList = [...(own && dec?.result === 'lost' ? [own] : []), ...lostOrd.map(told)].slice(0, 3);
  const lacked = ord.some((x) => x.b.result === 'lost' && x.b.thing.kind === 'none');
  // Every aspect in which the city had nothing, in the matter's order, in one line.
  const bare = ord.flatMap((x) => (x.b.thing.kind === 'none' ? [x.b.aspect] : []));
  const lacking = distinct([...(matter?.aspects.filter((a) => bare.includes(a)) ?? []), ...bare]).map((a) => ASPECT_INFO[a].name.toLowerCase());
  return {
    arrival,
    sets: sent.bare ? (way.party.setsBare ?? way.party.sets) : way.party.sets,
    goes: sentLine(heritage, way, sent),
    meets: `To meet ${them}.`,
    passage: dec ? [met, trial, end] : [met, end],
    for: forList,
    against: againstList,
    toldFor: forList.length ? `Told for you: ${list(forList.map((t) => t.mine))}.` : 'Nothing told for you.',
    toldAgainst: againstList.length
      ? `Told against you: ${list(againstList.map((t) => t.mine))}.`
      : lacked ? 'Told against you: only what the city lacks.' : 'Nothing told against you.',
    teaching: lacking.length ? [`The city has nothing yet that counts for ${list(lacking, 'or')}.`] : [],
    standstill: dec?.result === 'held' ? 'Your host and theirs fought to a standstill.' : '',
    notes: [
      ...leanLines(heritage, way, record.leans, record.foe),
      ...(record.byWeight && way.throws.kind === 'aspect' ? [`The day stood even until the weight of the city's ${ASPECT_INFO[way.throws.aspect].name.toLowerCase()} told.`] : []),
    ],
  };
}
