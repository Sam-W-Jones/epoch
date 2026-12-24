import { ASPECTS, type AspectId } from '../data/cards/types';
import { LAST_PLAYABLE_EPOCH } from '../data/epochs';
import type { Heritage } from '../data/heritage';
import { FIRST_HERITAGE, HERITAGES, isHeritageId } from '../data/heritages';
import { RESOURCES, emptyBundle, type Bundle, type ResourceId } from '../data/resources';
import { HOLDS } from '../data/rivals';
import { techCost, type MasteryKey, type TechId } from '../data/techs';
import { STANCES, UNIT_IDS, SECTORS, SECTOR_ROOM, VETERANCY, WINGS, type Sector, type Stance, type UnitId } from '../data/units';
import { YIELD, type WayDef } from '../data/ways';
import { canStand, newArmy, type ArmyState, type BattleRecord, type Company } from './army';
import type { ArmySetup, BattleSetup, SquadSetup } from './battle/types';
import { City, QUEUE_MAX, START_INSIGHT, type CityState, type PlotState } from './city';
import { ANNALS_MAX, BAND_HEADS, type Annal, type Beat, type ContestRecord, type Leans, type Sent, type SentBand, type ThingRef } from './contest';
import { CHRONICLE_MAX, HAND_SIZE, OWED_MAX, newFortune, type FortuneState } from './fortune';
import { GROW_DAYS, MAX_GROWN, ORBIT, ORBIT_KEEP, newRegion, type RegionState, type Shift } from './region';
import { RECENT_MATTERS, isKnown, openMeetings, pickMeeting, type Choice, type DawnReport, type Meeting, type RoundState } from './round';

/**
 * Saved games: versioned JSON. Loading never trusts the file. Everything is
 * checked against the current content, so a save that names a building or a
 * plot that no longer exists still loads, minus that piece.
 *
 * A save says whose city it is, and is read against that heritage's content.
 * Saves from before there were heritages (versions 1 to 3) are cities of the
 * Land of Two Rivers. Saves from before there were armies (versions 1 to 4)
 * are cities with nobody under arms. Saves from before the round (versions 1
 * to 6) ran on a clock, and are brought into the round they had reached.
 * Contests saved before the party that set out was kept (version 7) are read
 * with the party the rules would have sent. Version 9 changes no shape: it is
 * the first whose buildings may stand off their home ground, which an older
 * build would drop, so an older build refuses it.
 */
export const SAVE_VERSION = 9;
const SHARE_PREFIX = 'EPOCH1:';
/** Seconds in a day of the old clock, and where on it a new city was founded: as `clock.ts` had them before the round. */
const OLD_DAY = 300;
const OLD_START = 0.13142857;

export interface SaveFile {
  game: 'epoch';
  version: number;
  /** ISO timestamp, for the player's benefit only. */
  savedAt: string;
  city: CityState;
}

export type LoadResult = { ok: true; state: CityState; savedAt: string } | { ok: false; reason: string };

export function serialize(state: CityState, savedAt: string): string {
  const file: SaveFile = { game: 'epoch', version: SAVE_VERSION, savedAt, city: state };
  return JSON.stringify(file);
}

export function parseSave(text: string): LoadResult {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, reason: 'That is not a saved city.' };
  }
  if (!isObject(raw) || raw.game !== 'epoch' || !isObject(raw.city)) return { ok: false, reason: 'That is not a saved city.' };
  const version = num(raw.version, 0);
  if (version < 1) return { ok: false, reason: 'That save has no version.' };
  if (version > SAVE_VERSION) return { ok: false, reason: 'That city was saved by a newer version of the game.' };
  const c = raw.city;
  if (c.heritage !== undefined && !isHeritageId(c.heritage)) return { ok: false, reason: 'That city belongs to a people this version of the game does not know.' };
  const heritage = HERITAGES[isHeritageId(c.heritage) ? c.heritage : FIRST_HERITAGE];
  const map = heritage.map;
  if (c.map !== map.id) return { ok: false, reason: 'That city stands on a different map.' };

  // A city from before the round ran on a clock: it is brought into the round it had reached, its day.
  const legacy = version < 7;
  const time = Math.max(0, num(c.time, 0));
  const no = legacy ? 1 + Math.floor(time / OLD_DAY + OLD_START) : Math.max(1, Math.floor(num(isObject(c.round) ? c.round.no : 1, 1)));

  const resources = emptyBundle();
  const savedRes = isObject(c.resources) ? c.resources : {};
  for (const r of RESOURCES) resources[r] = Math.max(0, num(savedRes[r], 0));

  const plots: Record<string, PlotState> = {};
  const savedPlots = isObject(c.plots) ? c.plots : {};
  for (const def of map.plots) {
    const p = savedPlots[def.id];
    plots[def.id] = { building: null, level: 0 };
    if (!isObject(p) || !heritage.has(p.building)) continue;
    const building = p.building;
    if (!heritage.standsOn(building, def.kind)) continue;
    const top = heritage.maxLevel(building);
    let level = clampInt(num(p.level, 0), 0, top);
    // A building job in hand is finished.
    if (legacy && isObject(p.job) && clampInt(num(p.job.level, 0), 1, top) === level + 1) level += 1;
    if (level === 0) continue;
    const plot: PlotState = { building, level };
    if (!legacy && p.damaged === true) plot.damaged = true;
    plots[def.id] = plot;
  }

  // Version 1 had no discoveries: anything could be built. Such a city is taken
  // to have learned whatever its buildings needed.
  const techs = version < 2 ? impliedTechs(heritage, plots) : readTechs(heritage, c.techs);
  const mastery: Partial<Record<MasteryKey, 0 | 1>> = {};
  if (isObject(c.mastery)) {
    for (const [key, pick] of Object.entries(c.mastery)) if (heritage.isMasteryKey(key) && (pick === 0 || pick === 1)) mastery[key as MasteryKey] = pick;
  }
  const epoch = clampInt(num(c.epoch, 1), 1, LAST_PLAYABLE_EPOCH);
  const ranksOf = (id: TechId): number => heritage.techs[id]?.ranks ?? 0;
  const workable = (id: unknown): id is TechId => heritage.isTech(id) && (heritage.techs[id]?.tier ?? Infinity) <= epoch && (techs[id] ?? 0) < ranksOf(id);
  // The list of wanted discoveries holds only those that could still be wanted, each after what it needs.
  // An old city's discovery in hand heads it if anything listed needs it, or if there is room.
  const inHand = legacy && isObject(c.research) && workable(c.research.tech) ? c.research.tech : null;
  const held = inHand && heritage.techs[inHand].needs.every((n) => (techs[n] ?? 0) > 0) ? inHand : null;
  const queue: TechId[] = [], leans = new Set<TechId>();
  if (Array.isArray(c.queue)) {
    for (const id of c.queue) {
      if (!workable(id) || id === held || queue.includes(id) || queue.length >= QUEUE_MAX) continue;
      const needs = heritage.techs[id].needs;
      if (!needs.every((n) => (techs[n] ?? 0) > 0 || queue.includes(n) || n === held)) continue;
      queue.push(id);
      // It needs the discovery in hand, itself or through something listed before it.
      if (needs.some((n) => n === held || leans.has(n))) leans.add(id);
    }
  }
  if (held && (leans.size > 0 || queue.length < QUEUE_MAX)) {
    queue.unshift(held);
    queue.length = Math.min(queue.length, QUEUE_MAX);
  }

  const blank: Meeting = { foe: '', matter: '' };
  const state: CityState = {
    heritage: heritage.id,
    map: map.id,
    seed: Math.floor(num(c.seed, 1)),
    epoch,
    population: Math.max(0, num(c.population, map.start.population)),
    resources,
    plots,
    starving: c.starving === true,
    techs,
    mastery,
    queue,
    insight: Math.max(0, num(c.insight, version < 2 ? START_INSIGHT : 0)),
    // Version 2 had no deck. Such a city is dealt its first hand at the next dawn.
    fortune: readFortune(heritage, c.fortune, no, legacy ? time : null),
    army: readArmy(heritage, c.army),
    // Versions before 6 had no rival cities. Such a city meets them as a new one would.
    region: readRegion(heritage, c.region, no, legacy),
    round: { no, phase: 'day', built: 0, carry: 0, epochAt: Math.max(1, no - 4), meets: blank, next: blank, recent: [], dawn: null, contest: null },
    annals: legacy ? [] : readAnnals(heritage, c.annals),
  };
  if (legacy || !isObject(c.round)) openMeetings(heritage, state);
  else readRound(heritage, c.round, state);

  // A discovery that was in hand gives back what was put into it, up to the caps.
  if (legacy && isObject(c.research) && workable(c.research.tech)) {
    const id = c.research.tech, eco = new City(heritage, state).economy;
    const { cost } = techCost(heritage.techs[id], (techs[id] ?? 0) + 1);
    for (const r of RESOURCES) resources[r] = Math.max(resources[r], Math.min(eco.caps[r], resources[r] + (cost[r] ?? 0)));
    state.insight = Math.max(state.insight, Math.min(eco.insightCap, state.insight + Math.max(0, num(c.research.done, 0))));
  }

  // Nobody is under arms who does not live in the city.
  let over = state.army.companies.reduce((n, co) => n + co.men + co.wounded, 0) - Math.floor(state.population);
  while (over > 0 && state.army.companies.length) {
    const last = state.army.companies[state.army.companies.length - 1] as Company;
    over -= last.men + last.wounded;
    state.army.companies.pop();
  }
  return { ok: true, state, savedAt: typeof raw.savedAt === 'string' ? raw.savedAt : '' };
}

function readTechs(heritage: Heritage, saved: unknown): Partial<Record<TechId, number>> {
  const out: Partial<Record<TechId, number>> = {};
  if (!isObject(saved)) return out;
  for (const [id, rank] of Object.entries(saved)) {
    if (!heritage.isTech(id)) continue;
    const r = clampInt(num(rank, 0), 0, heritage.techs[id]?.ranks ?? 0);
    if (r > 0) out[id] = r;
  }
  return out;
}

/**
 * The deck as it was saved, minus anything that names a card or a building
 * that no longer exists. `time` is the old clock, for a save from before the
 * round, whose effects ran until a time rather than a round.
 */
function readFortune(heritage: Heritage, saved: unknown, no: number, time: number | null): FortuneState {
  const out = newFortune(no);
  if (!isObject(saved)) return out;
  const card = (id: unknown): id is string => typeof id === 'string' && !!heritage.cards[id];
  const grade = (g: unknown): 0 | 1 | 2 => (g === 1 || g === 2 ? g : 0);
  const days = (from: unknown): Record<string, number> => {
    const into: Record<string, number> = {};
    if (isObject(from)) for (const [key, day] of Object.entries(from)) if (key.length <= 60 && typeof day === 'number' && Number.isFinite(day)) into[key] = Math.floor(day);
    return into;
  };
  out.draws = Math.max(0, Math.floor(num(saved.draws, 0)));
  out.owed = clampInt(num(saved.owed, 0), 0, OWED_MAX);
  out.flags = days(saved.flags);
  out.dealt = Object.fromEntries(Object.entries(days(saved.dealt)).filter(([id]) => card(id)));
  out.played = Object.fromEntries(Object.entries(days(saved.played)).filter(([id]) => card(id)));
  if (isObject(saved.hand) && Array.isArray(saved.hand.cards)) {
    const cards: { id: string; roll: number }[] = [];
    for (const c of saved.hand.cards) {
      if (isObject(c) && card(c.id) && cards.length < HAND_SIZE && !cards.some((x) => x.id === c.id)) cards.push({ id: c.id, roll: Math.min(1, Math.max(0, num(c.roll, 0.5))) });
    }
    if (cards.length > 0) out.hand = { day: clampInt(num(saved.hand.day, no), 1, no), extra: saved.hand.extra === true, cards };
  }
  if (Array.isArray(saved.effects)) {
    for (const e of saved.effects) {
      if (!isObject(e) || !card(e.card) || out.effects.some((x) => x.card === e.card)) continue;
      const option = clampInt(num(e.option, 0), 0, (heritage.cards[e.card] as { options: readonly unknown[] }).options.length - 1);
      const until = num(e.until, 0);
      // An effect that ran until a time on the old clock runs until the round that time fell in.
      if (time !== null) {
        if (until > time) out.effects.push({ card: e.card, option, grade: grade(e.grade), until: no + Math.max(1, Math.ceil((until - time) / OLD_DAY)) });
      } else if (until > no) {
        // Kept as it was: a card may run for part of a round.
        out.effects.push({ card: e.card, option, grade: grade(e.grade), until });
      }
    }
  }
  if (Array.isArray(saved.looming)) {
    for (const l of saved.looming) {
      if (isObject(l) && card(l.card) && !out.looming.some((x) => x.card === l.card)) out.looming.push({ card: l.card, due: Math.max(no + 1, Math.floor(num(l.due, no + 1))) });
    }
  }
  if (Array.isArray(saved.legends)) {
    for (const id of saved.legends) if (heritage.isLegend(id) && !out.legends.includes(id)) out.legends.push(id);
  }
  if (Array.isArray(saved.chronicle)) {
    for (const e of saved.chronicle.slice(-CHRONICLE_MAX)) {
      if (!isObject(e) || !card(e.card)) continue;
      const option = clampInt(num(e.option, 0), 0, (heritage.cards[e.card] as { options: readonly unknown[] }).options.length - 1);
      out.chronicle.push({ day: Math.max(1, Math.floor(num(e.day, 1))), card: e.card, option, grade: grade(e.grade), how: e.how === 'struck' ? 'struck' : 'chosen' });
    }
  }
  return out;
}

const isUnit = (v: unknown): v is UnitId => typeof v === 'string' && (UNIT_IDS as readonly string[]).includes(v);
const isSector = (v: unknown): v is Sector => typeof v === 'string' && (SECTORS as readonly string[]).includes(v);
const isStance = (v: unknown): v is Stance => typeof v === 'string' && (STANCES as readonly string[]).includes(v);

/** The army as it was saved, minus anything this version of the game does not know how to field. */
function readArmy(heritage: Heritage, saved: unknown): ArmyState {
  const out = newArmy();
  if (!isObject(saved)) return out;
  const used: Record<Sector, number> = { skirmish: 0, left: 0, centre: 0, right: 0, reserve: 0 };
  if (Array.isArray(saved.companies)) {
    for (const c of saved.companies) {
      if (!isObject(c) || !isUnit(c.unit)) continue;
      const def = heritage.units[c.unit];
      const men = clampInt(num(c.men, 0), 0, def.stats.men);
      const wounded = clampInt(num(c.wounded, 0), 0, def.stats.men - men);
      if (men + wounded <= 0) continue;
      const id = Math.max(1, Math.floor(num(c.id, 0)));
      if (out.companies.some((x) => x.id === id)) continue;
      // A company whose place is taken or is not one it can stand in goes wherever there is room.
      let sector = isSector(c.sector) && canStand(def, c.sector) && used[c.sector] < SECTOR_ROOM[c.sector] ? c.sector : null;
      sector ??= SECTORS.find((s) => canStand(def, s) && used[s] < SECTOR_ROOM[s]) ?? null;
      if (!sector) continue;
      used[sector] += 1;
      let no = clampInt(num(c.no, 1), 1, 99);
      while (out.companies.some((x) => x.unit === c.unit && x.no === no)) no += 1;
      out.companies.push({
        id, unit: c.unit, no, men, wounded, sector,
        xp: Math.min(VETERANCY[VETERANCY.length - 1].xp * 4, Math.max(0, num(c.xp, 0))),
        battles: Math.max(0, Math.floor(num(c.battles, 0))),
        kills: Math.max(0, Math.floor(num(c.kills, 0))),
      });
      out.seq = Math.max(out.seq, id + 1);
    }
  }
  out.seq = Math.max(out.seq, Math.floor(num(saved.seq, 1)));
  if (isObject(saved.stances)) {
    for (const w of WINGS) {
      const st = saved.stances[w];
      if (isStance(st) && !(w === 'centre' && st === 'flank')) out.stances[w] = st;
    }
  }
  out.renown = Math.max(0, Math.floor(num(saved.renown, 0)));
  if (isObject(saved.beaten)) {
    for (const [id, n] of Object.entries(saved.beaten)) if (heritage.foes[id] && num(n, 0) >= 1) out.beaten[id] = Math.floor(num(n, 0));
  }
  if (isObject(saved.how)) {
    for (const [id, e] of Object.entries(saved.how)) {
      const ending = ENDINGS.find((x) => x === e);
      if (out.beaten[id] && ending && ending !== 'none') out.how[id] = ending;
    }
  }
  for (const id of Object.keys(out.beaten)) out.how[id] ??= 'arms';
  out.fought = Math.max(0, Math.floor(num(saved.fought, 0)));
  return out;
}

const ENDINGS = ['arms', 'awe', 'terms', 'none'] as const;
const VERDICTS = ['crushing', 'clear', 'hard', 'pyrrhic', 'draw'] as const;

/** A battle fought in a contest, if every part of it still makes sense. A record that does not is dropped whole. */
function readBattle(heritage: Heritage, saved: unknown): BattleRecord | null {
  if (!isObject(saved) || typeof saved.foe !== 'string' || !heritage.foes[saved.foe] || !isObject(saved.setup)) return null;
  const sides = saved.setup.sides;
  if (!Array.isArray(sides) || sides.length !== 2) return null;
  const armies: ArmySetup[] = [];
  for (const a of sides) {
    if (!isObject(a) || !isHeritageId(a.heritage) || !Array.isArray(a.squads) || !isObject(a.stances) || a.squads.length > 24) return null;
    const theirs = HERITAGES[a.heritage];
    const squads: SquadSetup[] = [];
    for (const q of a.squads) {
      if (!isObject(q) || !isUnit(q.unit) || !isSector(q.sector)) return null;
      // A company lent by another city is of its own people.
      const whose = isHeritageId(q.heritage) ? HERITAGES[q.heritage] : theirs;
      const men = clampInt(num(q.men, 0), 0, whose.units[q.unit].stats.men);
      if (men <= 0) continue;
      const squad: SquadSetup = { unit: q.unit, men, rank: clampInt(num(q.rank, 0), 0, VETERANCY.length - 1), sector: q.sector };
      if (typeof q.company === 'number' && Number.isFinite(q.company)) squad.company = Math.floor(q.company);
      if (typeof q.name === 'string') squad.name = q.name.slice(0, 40);
      if (typeof q.ally === 'string' && heritage.rivals[q.ally]) squad.ally = q.ally;
      if (isHeritageId(q.heritage)) squad.heritage = q.heritage;
      if (Array.isArray(q.arms)) squad.arms = q.arms.filter((t): t is TechId => whose.isTech(t));
      squads.push(squad);
    }
    const stances = { left: 'advance', centre: 'advance', right: 'advance' } as ArmySetup['stances'];
    for (const w of WINGS) {
      const st = a.stances[w];
      if (isStance(st)) stances[w] = st;
    }
    armies.push({
      heritage: a.heritage, name: typeof a.name === 'string' ? a.name.slice(0, 60) : '', squads, stances,
      arms: Array.isArray(a.arms) ? a.arms.filter((t): t is TechId => theirs.isTech(t)) : [],
      faith: Math.max(0, Math.min(99, num(a.faith, 2))), order: Math.max(0, Math.min(99, num(a.order, 2))),
    });
  }
  const setup: BattleSetup = { seed: Math.floor(num(saved.setup.seed, 1)) >>> 0, sides: [armies[0] as ArmySetup, armies[1] as ArmySetup] };
  const winner = saved.winner === 0 || saved.winner === 1 ? saved.winner : -1;
  const verdict = VERDICTS.find((v) => v === saved.verdict) ?? 'draw';
  const ending = ENDINGS.find((e) => e === saved.ending) ?? (winner >= 0 ? 'arms' : 'none');
  const promoted: [number, number][] = [];
  if (Array.isArray(saved.promoted)) {
    for (const p of saved.promoted.slice(0, 24)) if (Array.isArray(p) && typeof p[0] === 'number' && typeof p[1] === 'number') promoted.push([Math.floor(p[0]), clampInt(p[1], 0, VETERANCY.length - 1)]);
  }
  const lost = Array.isArray(saved.lost) ? saved.lost.filter((n): n is string => typeof n === 'string').slice(0, 24).map((n) => n.slice(0, 40)) : [];
  return { setup, foe: saved.foe, round: Math.max(1, Math.floor(num(saved.round, 1))), winner, verdict, ending, promoted, lost };
}

function readBundle(saved: unknown): Bundle {
  const out: Bundle = {};
  if (!isObject(saved)) return out;
  for (const r of RESOURCES) {
    const n = Math.floor(num(saved[r], 0));
    if (n > 0) out[r] = n;
  }
  return out;
}

/** Amounts as saved, parts and all: what a cap lets into a store is not always whole. Only those above nothing are kept. */
function readAmounts(saved: unknown): Bundle {
  const out: Bundle = {};
  if (!isObject(saved)) return out;
  for (const r of RESOURCES) {
    const n = num(saved[r], 0);
    if (n > 0) out[r] = n;
  }
  return out;
}

const standingOf = (v: unknown, or: number): number => Math.max(-100, Math.min(ORBIT, num(v, or)));

function readShift(saved: unknown): Shift | null {
  if (!isObject(saved)) return null;
  return { before: standingOf(saved.before, 0), after: standingOf(saved.after, 0), entered: saved.entered === true, left: saved.left === true };
}

/** The region as it was saved. A rival this version does not know is forgotten; one the save does not know is met afresh. */
function readRegion(heritage: Heritage, saved: unknown, no: number, legacy: boolean): RegionState {
  const out = newRegion(heritage, no);
  // A city from before the round: every rival starts to grow again from the round it is brought into.
  if (legacy) for (const st of Object.values(out.rivals)) st.growAt = no + GROW_DAYS;
  if (!isObject(saved)) return out;
  if (isObject(saved.rivals)) {
    for (const def of heritage.rivalList) {
      const r = saved.rivals[def.id], st = out.rivals[def.id];
      if (!isObject(r) || !st) continue;
      st.standing = standingOf(r.standing, def.standing);
      const hold = HOLDS.find((w) => w === r.hold) ?? null;
      // Nothing holds a city whose standing has fallen out of the orbit.
      st.hold = hold && st.standing >= ORBIT_KEEP ? hold : null;
      st.grown = clampInt(num(r.grown, 0), 0, MAX_GROWN);
      // A city from before the round starts to grow again from the round it is brought into.
      st.growAt = legacy ? no + GROW_DAYS : clampInt(num(r.growAt, 0), 0, no + GROW_DAYS);
    }
  }
  if (!legacy && isObject(saved.tally)) {
    for (const [id, t] of Object.entries(saved.tally)) {
      if (!heritage.foes[id] || !isObject(t)) continue;
      out.tally[id] = { met: Math.max(0, Math.floor(num(t.met, 0))), won: Math.max(0, Math.floor(num(t.won, 0))), lost: Math.max(0, Math.floor(num(t.lost, 0))) };
    }
  }
  out.hegemony = saved.hegemony === true && heritage.rivalList.every((d) => out.rivals[d.id]?.hold);
  return out;
}

const RESULTS = ['won', 'lost', 'even', 'yielded'] as const;

/** A choice this people has: giving way, or one of its ways. A way the pack no longer has is no choice. */
function choiceOf(heritage: Heritage, v: unknown): Choice | undefined {
  return v === YIELD || (typeof v === 'string' && Object.hasOwn(heritage.ways, v)) ? (v as Choice) : undefined;
}
const BEAT_RESULTS = ['won', 'lost', 'held'] as const;
const isAspect = (v: unknown): v is AspectId => typeof v === 'string' && (ASPECTS as readonly string[]).includes(v);
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

function readPoints(v: unknown): [number, number] | null {
  return Array.isArray(v) && v.length === 2 && isNum(v[0]) && isNum(v[1]) ? [Math.max(0, v[0]), Math.max(0, v[1])] : null;
}

/** The contests the city remembers, minus any that name a neighbour or a matter this version does not know. */
function readAnnals(heritage: Heritage, saved: unknown): Annal[] {
  const out: Annal[] = [];
  if (!Array.isArray(saved)) return out;
  for (const a of saved.slice(-ANNALS_MAX)) {
    if (!isObject(a) || typeof a.foe !== 'string' || !heritage.foes[a.foe] || typeof a.matter !== 'string' || !heritage.matters[a.matter]) continue;
    const choice = choiceOf(heritage, a.choice), result = RESULTS.find((x) => x === a.result), points = readPoints(a.points);
    if (!choice || !result || !points) continue;
    out.push({ round: Math.max(1, Math.floor(num(a.round, 1))), foe: a.foe, matter: a.matter, choice, result, points });
  }
  return out;
}

function readThing(heritage: Heritage, v: unknown): ThingRef | null {
  if (!isObject(v)) return null;
  switch (v.kind) {
    case 'building':
      return heritage.has(v.building) && isNum(v.level) && v.level >= 1 && v.level <= heritage.maxLevel(v.building) ? { kind: 'building', building: v.building, level: Math.floor(v.level) } : null;
    case 'tech':
      return heritage.isTech(v.tech) ? { kind: 'tech', tech: v.tech } : null;
    case 'company':
      return isUnit(v.unit) && isNum(v.no) && v.no >= 1 ? { kind: 'company', unit: v.unit, no: Math.floor(v.no) } : null;
    case 'host':
      return isNum(v.companies) && v.companies >= 0 ? { kind: 'host', companies: Math.floor(v.companies) } : null;
    case 'none':
      return { kind: 'none' };
    default:
      return null;
  }
}

function readBeat(heritage: Heritage, v: unknown): Beat | null {
  if (!isObject(v) || !isAspect(v.aspect) || typeof v.decisive !== 'boolean') return null;
  const result = BEAT_RESULTS.find((x) => x === v.result), thing = readThing(heritage, v.thing);
  const nums = [v.weight, v.mine, v.theirs, v.chance, v.held, v.roll, v.line];
  if (!result || !thing || !nums.every(isNum)) return null;
  return {
    aspect: v.aspect, decisive: v.decisive, weight: v.weight as number, mine: v.mine as number, theirs: v.theirs as number,
    chance: v.chance as number, held: v.held as number, roll: v.roll as number, result, thing, line: Math.max(0, Math.floor(v.line as number)),
  };
}

/** A company of the host as it took the field, as a band of the party: as `sentOf` makes one. */
function squadBand(q: SquadSetup): SentBand {
  const band: SentBand = { unit: q.unit, heads: q.men };
  if (q.ally !== undefined) band.ally = q.ally;
  if (q.heritage !== undefined) band.heritage = q.heritage;
  if (q.arms !== undefined) band.arms = [...q.arms];
  return band;
}

/**
 * The party of a contest saved before the party was kept: by the battle, if
 * one was fought; else by what the way sends, the lead company the record
 * names, or elders in place of the singers or heralds it had not.
 */
function sentBefore(heritage: Heritage, way: WayDef | null, beats: readonly Beat[], battle: BattleRecord | null): Sent {
  if (!way) return { bands: [], bare: false, arms: [] };
  if (battle) {
    const side = battle.setup.sides[0];
    return { bands: side.squads.filter((q) => q.men > 0).map(squadBand), bare: false, arms: [...side.arms] };
  }
  const from = way.party.from.kind;
  if (from === 'host') return { bands: [], bare: false, arms: [] };
  if (from === 'companies') {
    const thing = beats.find((b) => b.decisive)?.thing;
    if (thing?.kind === 'company') return { bands: [{ unit: thing.unit, heads: heritage.units[thing.unit].stats.men, no: thing.no }], bare: false, arms: [] };
    return { bands: [{ unit: null, heads: 3 }], bare: true, arms: [] };
  }
  return { bands: [{ unit: null, heads: BAND_HEADS }], bare: false, arms: [] };
}

/**
 * The party a contest sent, as `contend` wrote it, if every band of it still
 * makes sense; read rule for rule as `readBattle` reads the host. A band of no
 * heads is dropped. Only a way of companies can have sent townsfolk in their place.
 */
function readSent(heritage: Heritage, way: WayDef, saved: unknown): Sent | null {
  if (!isObject(saved) || !Array.isArray(saved.bands) || saved.bands.length > 24) return null;
  const from = way.party.from.kind, bands: SentBand[] = [];
  for (const b of saved.bands) {
    if (!isObject(b)) return null;
    const unit = b.unit === null ? null : isUnit(b.unit) ? b.unit : undefined;
    if (unit === undefined || (unit === null && from === 'host') || (unit !== null && from === 'people')) return null;
    // A company lent by another city is of its own people.
    const whose = isHeritageId(b.heritage) ? HERITAGES[b.heritage] : heritage;
    const heads = clampInt(num(b.heads, 0), 0, unit === null ? BAND_HEADS : whose.units[unit].stats.men);
    if (heads < 1) continue;
    const band: SentBand = { unit, heads };
    if (isNum(b.no) && b.no >= 1) band.no = Math.floor(b.no);
    if (typeof b.ally === 'string' && heritage.rivals[b.ally]) band.ally = b.ally;
    if (isHeritageId(b.heritage)) band.heritage = b.heritage;
    if (Array.isArray(b.arms)) band.arms = b.arms.filter((t): t is TechId => whose.isTech(t));
    const by = readThing(heritage, b.by);
    if (by) band.by = by;
    bands.push(band);
  }
  return { bands, bare: saved.bare === true && from === 'companies', arms: Array.isArray(saved.arms) ? saved.arms.filter((t): t is TechId => heritage.isTech(t)) : [] };
}

/** Today's contest, if every part of it still makes sense. */
function readContest(heritage: Heritage, v: unknown, map: ReadonlySet<string>): ContestRecord | null {
  if (!isObject(v) || typeof v.foe !== 'string' || !heritage.foes[v.foe] || typeof v.matter !== 'string' || !heritage.matters[v.matter]) return null;
  const choice = choiceOf(heritage, v.choice), result = RESULTS.find((x) => x === v.result), points = readPoints(v.points);
  if (!choice || !result || !points || !Array.isArray(v.beats) || v.beats.length > 4) return null;
  const how = v.how === null ? null : typeof v.how === 'string' && Object.hasOwn(heritage.ways, v.how) ? v.how : undefined;
  if (how === undefined) return null;
  const beats: Beat[] = [];
  for (const b of v.beats) {
    const beat = readBeat(heritage, b);
    if (!beat) return null;
    beats.push(beat);
  }
  const battle = v.battle === null ? null : readBattle(heritage, v.battle);
  if (v.battle !== null && !battle) return null;
  const damaged = typeof v.damaged === 'string' && map.has(v.damaged) ? v.damaged : null;
  if (v.damaged !== null && !damaged) return null;
  // What a file has not got is read as the rules would have it, whatever its version. Giving way sends nobody.
  const way = choice === YIELD ? null : (heritage.ways[choice] as WayDef);
  const sent = !way ? sentBefore(heritage, null, beats, battle) : v.sent === undefined ? sentBefore(heritage, way, beats, battle) : readSent(heritage, way, v.sent);
  if (!sent) return null;
  const leans: Leans = isObject(v.leans) ? { home: v.leans.home === true, proud: v.leans.proud === true } : { home: false, proud: false };
  return {
    round: Math.max(1, Math.floor(num(v.round, 1))), foe: v.foe, matter: v.matter, choice, how, beats, points, result,
    sweep: v.sweep === true, byWeight: v.byWeight === true, rout: v.rout === true, first: v.first === true,
    spoils: readBundle(v.spoils), spilt: readBundle(v.spilt), losses: readBundle(v.losses),
    favour: Math.max(0, num(v.favour, 0)), settlers: Math.max(0, Math.floor(num(v.settlers, 0))), renown: Math.max(0, Math.floor(num(v.renown, 0))),
    damaged, standing: v.standing === null ? null : readShift(v.standing), battle, seed: Math.floor(num(v.seed, 0)),
    sent, leans, knowledge: Math.max(0, num(v.knowledge, 0)),
  };
}

/** What the last dawn brought, if every part of it still makes sense. */
function readDawn(heritage: Heritage, v: unknown, map: ReadonlySet<string>): DawnReport | null {
  if (!isObject(v) || !isObject(v.stores) || !isNum(v.knowledge) || !isNum(v.people) || !isNum(v.back)) return null;
  const stores = emptyBundle();
  for (const r of RESOURCES) {
    const n = v.stores[r];
    if (!isNum(n)) return null;
    stores[r as ResourceId] = n;
  }
  if (!Array.isArray(v.learned) || !v.learned.every((t) => heritage.isTech(t))) return null;
  if (!Array.isArray(v.mended) || !v.mended.every((p) => typeof p === 'string' && map.has(p))) return null;
  // A save from before the dawn kept what its discoveries cost reads as nothing spent.
  return { stores, tribute: readAmounts(v.tribute), knowledge: v.knowledge, people: Math.floor(v.people), learned: v.learned as TechId[], spent: readBundle(v.spent), mended: v.mended as string[], back: Math.max(0, Math.floor(v.back)) };
}

/**
 * The round as it was saved. A meeting that names a neighbour the city does
 * not know, one in its orbit, or a matter there is no such thing as is picked
 * afresh. A city in the reckoning stays there, with or without its contest.
 */
function readRound(heritage: Heritage, saved: Record<string, unknown>, state: CityState): void {
  const r: RoundState = state.round, map = new Set(heritage.map.plots.map((p) => p.id));
  r.phase = saved.phase === 'reckoning' ? 'reckoning' : 'day';
  r.built = Math.max(0, Math.floor(num(saved.built, 0)));
  const carry = num(saved.carry, 0);
  r.carry = carry >= 0 && carry < 1 ? carry : 0;
  r.epochAt = clampInt(num(saved.epochAt, 1), 1, r.no);
  r.recent = Array.isArray(saved.recent) ? saved.recent.filter((m): m is string => typeof m === 'string' && !!heritage.matters[m]).slice(-RECENT_MATTERS) : [];
  const meeting = (v: unknown, round: number): Meeting | null => {
    if (!isObject(v) || typeof v.foe !== 'string' || typeof v.matter !== 'string' || !heritage.foes[v.foe] || !heritage.matters[v.matter]) return null;
    if (!isKnown(heritage, v.foe, state.epoch, r.epochAt, round)) return null;
    if (heritage.rivals[v.foe] && state.region.rivals[v.foe]?.hold) return null;
    return { foe: v.foe, matter: v.matter };
  };
  r.meets = meeting(saved.meets, r.no) ?? pickMeeting(heritage, state, r.no);
  r.next = meeting(saved.next, r.no + 1) ?? pickMeeting(heritage, state, r.no + 1);
  r.dawn = readDawn(heritage, saved.dawn, map);
  r.contest = readContest(heritage, saved.contest, map);
}

/** The discoveries a city must have made to have built what stands in it. */
function impliedTechs(heritage: Heritage, plots: Record<string, PlotState>): Partial<Record<TechId, number>> {
  const out: Partial<Record<TechId, number>> = {};
  const learn = (id: TechId): void => {
    if (out[id]) return;
    out[id] = 1;
    for (const need of heritage.techs[id]?.needs ?? []) learn(need);
  };
  for (const p of Object.values(plots)) {
    if (!p.building) continue;
    for (let level = 1; level <= p.level; level++) {
      const gate = heritage.gateOf(p.building, level);
      if (gate) learn(gate);
    }
  }
  return out;
}

/** A save as one line of text that survives being pasted into a chat or an email. */
export function encodeShare(json: string): string {
  const bytes = new TextEncoder().encode(json);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return SHARE_PREFIX + btoa(bin);
}

/** The JSON inside a shared save, or null if the text is not one. Plain JSON is passed through. */
export function decodeShare(text: string): string | null {
  const t = text.trim();
  if (t.startsWith('{')) return t;
  if (!t.startsWith(SHARE_PREFIX)) return null;
  try {
    const bin = atob(t.slice(SHARE_PREFIX.length));
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  } catch {
    return null;
  }
}

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function num(v: unknown, fallback: number): number {
  return typeof v === 'number' && Number.isFinite(v) ? v : fallback;
}

function clampInt(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, Math.floor(v)));
}
