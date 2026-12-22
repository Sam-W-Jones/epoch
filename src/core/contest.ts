import type { BuildingId } from '../data/buildings';
import type { AspectId } from '../data/cards/types';
import { ARMS_LINES, ARRIVAL_LINES, ASPECT_LINES, BARE, NOTHING_LINES, WAY_LINES, YIELD_LINES } from '../data/beats';
import type { Heritage } from '../data/heritage';
import type { MatterDef } from '../data/matters';
import { RESOURCES, type Bundle, type ResourceId } from '../data/resources';
import type { Way } from '../data/rivals';
import type { TechId } from '../data/techs';
import type { UnitId } from '../data/units';
import { AWE_FAVOUR, SPOILS_SHARE, canMarch, companyName, isReady, type BattleRecord, type Company } from './army';
import { simulate } from './battle/sim';
import type { BattleSetup } from './battle/types';
import type { City } from './city';
import { ASPECT_OF, aspectOf, aspects } from './fortune';
import { figuresOf, lost as lostTo, themOf, won as wonOver, worthOf, type NeighbourFigures, type Shift } from './region';
import { Rng, mix32 } from './rng';
import type { Choice, Meeting } from './round';

/**
 * The contest: every round the city meets one neighbour over one matter, and
 * the player chooses a way (section 3 of the round brief). The contest is a
 * handful of beats, each won, lost or held; the points decide it.
 *
 * The ordinary beats are the matter's aspects, each worth a point, each the
 * city's standing in that aspect against the neighbour's strength in it. The
 * way chosen adds a decisive beat worth as much as all of those together: the
 * city's faith and singers against the neighbour's ear for awe, its order and
 * heralds against its ear for terms, or a battle. A seeded roll stands for the
 * grade, so the odds of every beat can be shown before the choice.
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
/** Companies of singers or heralds that can be heard at once. */
export const MOST_VOICES = 3;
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

export interface ContestRecord {
  round: number;
  foe: string;
  matter: string;
  choice: Choice;
  /** What the win is reckoned as; null unless won. */
  how: Way | null;
  /** Empty when the city gave way. */
  beats: Beat[];
  /** The city's, then the neighbour's. */
  points: [number, number];
  result: 'won' | 'lost' | 'even' | 'yielded';
  sweep: boolean;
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
}

export interface Forecast {
  beats: { aspect: AspectId; decisive: boolean; weight: number; mine: number; theirs: number; chance: number; held: number; thing: ThingRef }[];
  /** They sum to 1. */
  win: number;
  even: number;
  lose: number;
  /** Part of win. */
  sweep: number;
  /** Part of lose: the loss that can damage a building. */
  rout: number;
  /** By arms, how many trial battles the figure rests on; 0 otherwise. */
  trials: number;
  /** A win without a sweep, before caps. `standing` is how far it would move. */
  won: { spoils: Bundle; favour: number; settlers: number; standing: number | null; orbit: boolean };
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

/** The city's ready companies of singers or heralds, fullest first. */
function voicesOf(city: City, kind: 'priest' | 'envoy'): Company[] {
  return city.state.army.companies.filter((c) => c.unit === kind && isReady(c)).sort((a, b) => b.men - a.men);
}

/** What the city's singers or heralds add to it: the fullest three ready companies, each as a share of a full one. */
export function voices(city: City, kind: 'priest' | 'envoy'): number {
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
  for (const p of city.map.plots) {
    const ps = city.state.plots[p.id];
    if (!ps?.building || ps.level < 1) continue;
    const def = city.heritage.buildings[ps.building];
    if (!def) continue;
    const [a, worth] = aspectOf(def);
    if (a === aspect && worth > 0) out.push({ thing: { kind: 'building', building: ps.building, level: ps.level }, weight: worth * ps.level });
  }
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

/**
 * A contest as it would be fought in a round: its beats, their figures and
 * their draws. The neighbour is read as it stands today, whatever round's
 * draws are used. By arms it runs the trial battles, on the seeds `odds`
 * uses; with no soldiers to send, the decisive beat has no chance at all.
 */
export function planContest(city: City, meeting: Meeting, choice: Choice, round: number, trials = TRIALS): Plan {
  const heritage = city.heritage, s = city.state;
  const matter = heritage.matters[meeting.matter] ?? (heritage.matterList[0] as MatterDef);
  const figures = figuresOf(heritage, s.region, meeting.foe, s.round.no);
  const mine = aspects(city);
  // Giving way has no beats.
  if (choice === 'yield') return { meeting, matter, choice, round, figures, beats: [], trials: 0, setup: null };
  const beats: PlannedBeat[] = matter.aspects.map((aspect, i) => {
    const rng = contestRoll(s.seed, round, i);
    const roll = rng.next(), line = Math.floor(rng.next() * 1e6), pick = rng.next();
    const m = mine[aspect], t = figures.strengths[aspect];
    return { aspect, decisive: false, weight: 1, mine: m, theirs: t, chance: beatChance(m, t), held: 0, roll, line, thing: drawThing(thingsFor(city, aspect), pick) };
  });
  let setup: BattleSetup | null = null, run = 0;
  const n = beats.length, rng = contestRoll(s.seed, round, n);
  const roll = rng.next(), line = Math.floor(rng.next() * 1e6), pick = rng.next();
  if (choice === 'arms') {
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
      aspect: 'might', decisive: true, weight: n, mine: worthOf(battle.sides[0]), theirs: worthOf(battle.sides[1]),
      chance: run > 0 ? won / run : 0, held: run > 0 ? drawn / run : 0, roll: -1, line, thing: { kind: 'host', companies },
    });
  } else {
    const aspect: AspectId = choice === 'awe' ? 'faith' : 'order', kind = choice === 'awe' ? 'priest' : 'envoy';
    const m = mine[aspect] + VOICE * voices(city, kind), t = figures.ear[choice];
    const lead = voicesOf(city, kind)[0];
    const thing: ThingRef = lead ? { kind: 'company', unit: lead.unit, no: lead.no } : drawThing(thingsFor(city, aspect), pick);
    beats.push({ aspect, decisive: true, weight: n, mine: m, theirs: t, chance: beatChance(m, t), held: 0, roll, line, thing });
  }
  return { meeting, matter, choice, round, figures, beats, trials: run, setup };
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

/** What a win reckoned this way brings home from the stake, before caps. Awe's own favour is not in it. */
export function spoilsOf(matter: MatterDef, weight: number, how: Way, sweep: boolean): Bundle {
  const out: Bundle = {};
  for (const [r, n] of Object.entries(stakeOf(matter, weight)) as [ResourceId, number][]) {
    const got = Math.round(n * SPOILS_SHARE[how] * (sweep ? SWEEP : 1));
    if (got > 0) out[r] = got;
  }
  return out;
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
  let win = 0, even = 0, lose = 0, sweep = 0, rout = 0;
  if (plan.choice === 'yield') {
    lose = 1;
  } else {
    const fall = plan.beats.map((b): [number, BeatResult][] =>
      b.decisive && plan.choice === 'arms' ? [[b.chance, 'won'], [b.held, 'held'], [Math.max(0, 1 - b.chance - b.held), 'lost']] : [[b.chance, 'won'], [1 - b.chance, 'lost']],
    );
    const walk = (i: number, p: number, mine: number, theirs: number, all: boolean, none: boolean): void => {
      if (p <= 0) return;
      if (i === plan.beats.length) {
        if (mine > theirs) win += p;
        else if (mine < theirs) lose += p;
        else even += p;
        if (all) sweep += p;
        if (none) rout += p;
        return;
      }
      const w = (plan.beats[i] as PlannedBeat).weight;
      for (const [q, r] of fall[i] as [number, BeatResult][]) {
        walk(i + 1, p * q, mine + (r === 'won' ? w : 0), theirs + (r === 'lost' ? w : 0), all && r === 'won', none && r === 'lost');
      }
    };
    walk(0, 1, 0, 0, true, true);
  }

  const w = plan.figures.weight, rival = heritage.rivals[plan.meeting.foe], st = rival ? s.region.rivals[rival.id] : undefined;
  let won: Forecast['won'] = { spoils: {}, favour: 0, settlers: 0, standing: null, orbit: false };
  if (plan.choice !== 'yield') {
    const how = plan.choice, eco = city.economy;
    const spoils = spoilsOf(plan.matter, w, how, false), favour = how === 'awe' ? aweFavour(w) : 0;
    if (favour > 0) spoils.favour = (spoils.favour ?? 0) + favour;
    const settlers = how === 'awe' ? settlersOf(w, Math.floor(eco.housing - s.population)) : 0;
    const shift = rival && st ? wonOver(rival, { ...st }, how, s.round.no) : null;
    won = { spoils, favour, settlers, standing: shift ? shift.after - shift.before : null, orbit: !!shift?.entered };
  }
  const fell = st ? lostTo({ ...st }) : null;
  return {
    beats: plan.beats.map(({ aspect, decisive, weight, mine, theirs, chance, held, thing }) => ({ aspect, decisive, weight, mine, theirs, chance, held, thing })),
    win, even, lose, sweep, rout, trials: plan.trials,
    won, lost: { losses: lossesOf(plan.matter, w, s.resources), standing: fell ? fell.after - fell.before : null },
  };
}

/** The roll that chooses which of `n` buildings a rout damages. */
export function damageRoll(seed: number, round: number, n: number): number {
  return Math.floor(contestRoll(seed, round, DAMAGE_ROLL).next() * n);
}

// ------------------------------------------------------------------ telling

/** A contest in words, as every screen and every test tells it. */
export interface Telling {
  /** The neighbour comes to the matter's place. */
  arrival: string;
  /** One sentence a beat, in order. */
  beats: string[];
  /** The matter's own ending, or a giving-way line. */
  ending: string;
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

const lineOf = (set: readonly string[], n: number): string => set[n % set.length] ?? '';
const capital = (line: string): string => line.charAt(0).toUpperCase() + line.slice(1);
const fill = (line: string, them: string, mine = '', theirs = ''): string => capital(line.split('{them}').join(them).split('{mine}').join(mine).split('{theirs}').join(theirs));

/** Turn a contest into words. */
export function tell(heritage: Heritage, record: ContestRecord): Telling {
  const matter = heritage.matters[record.matter];
  const them = themOf(heritage, record.foe), things = heritage.things[record.foe];
  const k = mix32(record.seed ^ record.round);
  const arrival = matter ? fill(lineOf(ARRIVAL_LINES[matter.place], k), them) : '';
  const beats = record.beats.map((b) => {
    const mine = thingName(heritage, b.thing, b.aspect);
    if (b.decisive && record.choice === 'arms') {
      const battle = record.battle;
      let set: readonly string[] = ARMS_LINES.lost;
      if (b.result === 'held') set = ARMS_LINES.held;
      else if (b.result === 'won') {
        const ending = battle?.ending, verdict = battle?.verdict;
        set = ending === 'awe' ? ARMS_LINES.knelt : ending === 'terms' ? ARMS_LINES.treated : ARMS_LINES.won[verdict && verdict !== 'draw' ? verdict : 'hard'];
      }
      return fill(lineOf(set, b.line), them, mine, them);
    }
    const theirs = things?.[b.aspect] ?? them;
    const won = b.result === 'won';
    if (b.decisive && (record.choice === 'awe' || record.choice === 'terms')) return fill(lineOf(won ? WAY_LINES[record.choice].won : WAY_LINES[record.choice].lost, b.line), them, mine, theirs);
    if (!won && b.thing.kind === 'none') return fill(lineOf(NOTHING_LINES[b.aspect], b.line), them, mine, theirs);
    return fill(lineOf(won ? ASPECT_LINES[b.aspect].won : ASPECT_LINES[b.aspect].lost, b.line), them, mine, theirs);
  });
  const ending = record.result === 'yielded' ? fill(lineOf(YIELD_LINES, k), them) : matter ? fill(matter.ends[record.result], them) : '';
  return { arrival, beats, ending };
}
