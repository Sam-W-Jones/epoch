import type { City } from '../core/city';
import { has } from '../core/contest';
import { realise, type Realised } from '../core/fortune';
import { ROUND_MINUTES, type DawnReport } from '../core/round';
import { GRADE_NAMES, type Grade, type OptionDef, type Outcome } from '../data/cards/types';
import type { BuildingDef, BuildingId, LevelDef, PlotKind } from '../data/buildings';
import { pairingOf } from '../data/ground';
import type { Heritage } from '../data/heritage';
import { RESOURCES, type Bundle } from '../data/resources';
import type { GainId, Mods, TechDef } from '../data/techs';
import type { Has } from '../data/ways';

/**
 * What a rate per minute (the economy's own unit) comes to in a round, as the
 * player is shown it: to one place, and without a trailing nought.
 */
export function perRound(perMinute: number): string {
  const n = Math.abs(perMinute) * ROUND_MINUTES;
  return n >= 10 ? Math.round(n).toString() : Number(n.toFixed(1)).toString();
}

/** What a level gives, as short phrases, on its own ground. */
export function effects(h: Heritage, def: LevelDef): string[] {
  return effectsOn(h, def, 1);
}

/**
 * What a level gives on ground where it yields `share` of its home yield, as short phrases. What it makes is scaled; a
 * house's room, a store's room and a market's rate are not. `barter` is added to a market's own rate, for a pairing that has one.
 */
export function effectsOn(h: Heritage, def: LevelDef, share: number, barter?: number): string[] {
  const out: string[] = [];
  if (def.housing) out.push(`Houses ${def.housing}`);
  if (def.output) {
    for (const r of RESOURCES) {
      const n = def.output[r];
      if (n) out.push(`${perRound(n * share)} ${h.resources[r].name.toLowerCase()} a round`);
    }
  }
  if (def.storage) out.push(`Stores ${def.storage} more of each good`);
  if (def.favourCap) out.push(`Holds ${def.favourCap} more favour`);
  if (def.barter) out.push(`Barter at ${Math.round((def.barter + (barter ?? 0)) * 100)}%`);
  if (def.growth) out.push(`People arrive ${Math.round(def.growth * 100)}% faster`);
  if (def.workers) out.push(`${def.workers} ${def.workers === 1 ? 'worker' : 'workers'}`);
  // What a legendary building does for the whole city while it stands.
  out.push(...modLines(h, def.mods));
  return out;
}

/** A whole number for display. */
export function whole(n: number): string {
  return Math.floor(n + 1e-6).toLocaleString('en-GB');
}

/** A change with its sign, to one place when it is small: what a round brings, or took. */
export function rate(n: number): string {
  const a = Math.abs(n);
  const text = a >= 10 ? Math.round(a).toString() : a.toFixed(1);
  if (a < 0.05) return '0';
  return `${n < 0 ? '−' : '+'}${text}`;
}

/** A length of real time, for the battlefield's own clock. */
export function duration(seconds: number): string {
  if (seconds < 60) return `${Math.round(seconds)}s`;
  const m = Math.floor(seconds / 60), s = Math.round(seconds - m * 60);
  return s ? `${m}m ${s}s` : `${m}m`;
}

/** A building in the middle of a sentence: "dwelling", "hanging garden". */
const one = (def: BuildingDef): string => def.name.replace(/^The /, '').toLowerCase();
const moreOrLess = (n: number): string => (n < 0 ? 'less' : 'more');
const GAIN_ORDER: readonly GainId[] = ['food', 'timber', 'brick', 'favour', 'knowledge'];
const gainName = (h: Heritage, g: GainId): string => (g === 'knowledge' ? 'knowledge' : h.resources[g].name.toLowerCase());
const pct = (n: number): string => `${Math.round(Math.abs(n) * 100)}%`;

/** What a set of modifiers does, as short phrases. `times` is for a discovery held at several ranks. */
export function modLines(h: Heritage, mods: Mods | undefined, times = 1): string[] {
  if (!mods) return [];
  const out: string[] = [];
  const defs = h.buildingIds.map((id) => h.buildings[id] as BuildingDef);
  const goods = `${gainName(h, 'food')}, ${gainName(h, 'timber')} and ${gainName(h, 'brick')}`;
  for (const def of defs) {
    const more = (mods.output?.[def.id] ?? 0) * times;
    if (more) out.push(`${def.many} ${def.unique ? 'produces' : 'produce'} ${pct(more)} ${moreOrLess(more)}`);
  }
  for (const def of defs) {
    const gain = mods.yields?.[def.id];
    if (!gain) continue;
    for (const g of GAIN_ORDER) {
      const n = (gain[g] ?? 0) * times;
      if (n) out.push(`Every ${one(def)} ${n < 0 ? 'loses' : 'gives'} ${perRound(n)} ${gainName(h, g)} a round`);
    }
  }
  for (const g of GAIN_ORDER) {
    const n = (mods.forage?.[g] ?? 0) * times;
    if (n) out.push(`${n > 0 ? '+' : '−'}${perRound(n)} ${gainName(h, g)} a round`);
  }
  const k = (key: 'knowledgePct' | 'storage' | 'favourCap' | 'insight' | 'perHouse' | 'growth' | 'crews' | 'buildSpeed' | 'cost' | 'eat' | 'barter'): number => (mods[key] ?? 0) * times;
  if (k('knowledgePct')) out.push(`${pct(k('knowledgePct'))} ${moreOrLess(k('knowledgePct'))} knowledge`);
  if (k('storage')) out.push(`Stores ${Math.abs(k('storage'))} ${moreOrLess(k('storage'))} ${goods}`);
  if (k('favourCap')) out.push(`Holds ${Math.abs(k('favourCap'))} ${moreOrLess(k('favourCap'))} favour`);
  if (k('insight')) out.push(`Keeps ${Math.abs(k('insight'))} ${moreOrLess(k('insight'))} unspent knowledge`);
  if (k('perHouse')) out.push(`${Math.abs(k('perHouse'))} ${k('perHouse') < 0 ? 'fewer' : 'more'} ${Math.abs(k('perHouse')) === 1 ? 'person' : 'people'} under every roof`);
  if (k('growth')) out.push(`People settle ${pct(k('growth'))} ${k('growth') < 0 ? 'slower' : 'faster'}`);
  if (k('crews')) out.push(k('crews') === 1 ? 'One more building crew' : k('crews') === -1 ? 'One building crew fewer' : `${Math.abs(k('crews'))} ${k('crews') < 0 ? 'fewer' : 'more'} building crews`);
  if (k('buildSpeed')) out.push(`Crews do ${pct(k('buildSpeed'))} ${moreOrLess(k('buildSpeed'))} work each round`);
  if (k('cost')) out.push(`Everything costs ${pct(k('cost'))} ${k('cost') < 0 ? 'less' : 'more'} to build`);
  for (const def of defs) {
    const n = (mods.costOf?.[def.id] ?? 0) * times;
    if (n) out.push(`${def.many} ${def.unique ? 'costs' : 'cost'} ${pct(n)} ${n < 0 ? 'less' : 'more'}`);
  }
  if (k('eat')) out.push(`People eat ${pct(k('eat'))} ${k('eat') < 0 ? 'less' : 'more'}`);
  if (k('barter')) out.push(`Markets give ${pct(k('barter'))} ${moreOrLess(k('barter'))} for every trade`);
  return out;
}

/**
 * The ways of meeting a neighbour that a thing opens or adds to, as phrases: a discovery, a building at one level, a kind of company.
 * Matching is exact, as the pack's `opensWith` and `addsTo` have it: the storehouse opens bounty at its first level only.
 * Given the city, the lines are read against it: a thing the city already has opens nothing and adds nothing more, so it says nothing.
 */
export function wayLines(h: Heritage, thing: Has, city?: City): string[] {
  if (city && has(city, thing)) return [];
  return [...h.opensWith(thing).map((w) => `Opens a way: ${w.name}`), ...h.addsTo(thing).map((w) => `Adds to a way: ${w.name}`)];
}

// -------------------------------------------------------------- ground

/** A kind of ground in the middle of a sentence, with its article: "a field", "an olive grove". */
const aGround = (name: string): string => `${/^[aeiou]/i.test(name) ? 'an' : 'a'} ${name.toLowerCase()}`;

/**
 * How a building does on this kind of ground, in one line; '' on its home ground.
 * A named pairing says its name and words; otherwise the share it gives, or that it does as well as at home.
 */
export function groundLine(h: Heritage, id: BuildingId, kind: PlotKind): string {
  const b = h.buildings[id];
  if (!b || b.kind === kind) return '';
  const pair = pairingOf(id, kind);
  if (pair) {
    const said = h.pairings[pair.id];
    return `${said.name}. ${said.words}`;
  }
  const share = h.yieldOn(id, kind), home = aGround(h.grounds[b.kind].name);
  if (share <= 0) return '';
  return share < 1 ? `Here it gives ${Math.round(share * 100)}% of what it gives on its own ground, ${home}.` : `It does as well here as on ${home}.`;
}

/**
 * Said of a building that gives less than it would at home and needs hands: staffing goes by order of work and not by what a
 * building gives, so it takes its turn as any other of its kind does. '' when it gives all it would, or needs no hands.
 */
export function turnLine(h: Heritage, id: BuildingId, share: number, workers: number): string {
  const b = h.buildings[id];
  return b && share < 1 && workers > 0 ? `When hands are short it still takes its turn as any ${b.name.toLowerCase()} does, whatever it gives here.` : '';
}

/** The building levels a discovery opens, as phrases, and the ways it opens or adds to (read against the city when it is given). */
export function unlockLines(h: Heritage, def: TechDef, city?: City): string[] {
  const out = (def.unlocks ?? []).map(([building, level]) => {
    const b = h.buildings[building] as BuildingDef;
    const name = h.level(building, level)?.name ?? b.name;
    return level === 1 ? `Lets you build: ${name}` : `Lets you build: ${name} (${b.name.toLowerCase()} level ${level})`;
  });
  // What it does for the army: a kind of company it lets the city raise, or something it gives one.
  for (const unit of h.unitList) {
    if (unit.needs.includes(def.id)) {
      const also = unit.needs.filter((t) => t !== def.id).map((t) => h.techs[t]?.name ?? t);
      out.push(`Lets you muster: ${unit.name}${also.length ? ` (with ${also.join(' and ')})` : ''}`);
    }
    for (const up of unit.upgrades) if (up.tech === def.id) out.push(`${unit.name}: ${up.text}`);
  }
  out.push(...wayLines(h, { tech: def.id }, city));
  return out;
}

/** What a discovery puts on the map, if anything. */
export function workLine(h: Heritage, def: TechDef): string | null {
  const work = def.work ? h.works[def.work] : undefined;
  return work ? `In the city: ${work.seen}` : null;
}

/** Knowledge, to one place when it is small. */
export function amount(n: number): string {
  return n >= 100 ? Math.round(n).toString() : n >= 10 ? n.toFixed(0) : n.toFixed(1);
}

const NUMERALS = ['', 'I', 'II', 'III', 'IV', 'V'];
export function numeral(n: number): string {
  return NUMERALS[n] ?? String(n);
}

// ------------------------------------------------------------------ fortune

export interface EffectLine {
  text: string;
  tone: 'good' | 'bad' | 'plain';
}

/**
 * How long something lasts. A card's "days" are rounds, and nothing lasts less
 * than the rest of the round it was played in, so a part of a round is a round.
 */
export function daysText(days: number): string {
  const n = Math.max(1, Math.ceil(days - 1e-9));
  return n === 1 ? 'a round' : `${n} rounds`;
}

/** What is left of something that is running: `until - round.no`, in rounds. */
export function leftText(rounds: number): string {
  const n = Math.max(1, Math.ceil(rounds - 1e-9));
  return n === 1 ? '1 round left' : `${n} rounds left`;
}

/** What a dawn brought, as short pieces for one line: the yield, the learning, the people, the tribute, the mending. */
export function dawnLines(city: City, dawn: DawnReport): EffectLine[] {
  const h = city.heritage;
  const out: EffectLine[] = [];
  const parts: string[] = [];
  const lost: string[] = [];
  // The stores changed by the yield, less what the wanted discoveries cost at this dawn, and plus the tribute, which is told on its own line:
  // put the cost back and take the tribute out, so that "came in" is the yield and nothing else.
  for (const r of RESOURCES) {
    const n = Math.round((dawn.stores[r] ?? 0) + (dawn.spent[r] ?? 0) - (dawn.tribute[r] ?? 0));
    if (n > 0) parts.push(`${whole(n)} ${h.resources[r].name.toLowerCase()}`);
    if (n < 0) lost.push(`${whole(-n)} ${h.resources[r].name.toLowerCase()}`);
  }
  if (dawn.knowledge >= 0.5) parts.push(`${amount(dawn.knowledge)} knowledge`);
  if (parts.length > 0) out.push({ text: `Came in: ${andList(parts)}`, tone: 'good' });
  if (lost.length > 0) out.push({ text: `Went: ${andList(lost)}`, tone: 'bad' });
  // Only what will be printed: a tribute the cap cut to under one unit would read as nought.
  const tribute = RESOURCES.filter((r) => (dawn.tribute[r] ?? 0) + 1e-6 >= 1).map((r) => `${whole(dawn.tribute[r] ?? 0)} ${h.resources[r].name.toLowerCase()}`);
  if (tribute.length > 0) out.push({ text: `Tribute paid: ${andList(tribute)}`, tone: 'good' });
  if (dawn.people > 0) out.push({ text: `${dawn.people} ${dawn.people === 1 ? 'person' : 'people'} arrived`, tone: 'good' });
  if (dawn.people < 0) out.push({ text: `${-dawn.people} ${dawn.people === -1 ? 'person' : 'people'} left`, tone: 'bad' });
  const learned = dawn.learned.map((id) => h.techs[id]?.name).filter((n): n is string => !!n);
  if (learned.length > 0) out.push({ text: `Discovered: ${andList(learned)}`, tone: 'good' });
  const mended = dawn.mended.map((id) => {
    const ps = city.plot(id);
    // A level's name can carry a note after a comma ("Reed house, settled"): the building is what is mended.
    return ps?.building ? (h.level(ps.building, ps.level)?.name ?? h.buildings[ps.building].name).split(',')[0] ?? null : null;
  }).filter((n): n is string => !!n);
  if (mended.length > 0) out.push({ text: `Mended: ${andList(mended)}`, tone: 'good' });
  if (dawn.back > 0) out.push({ text: `${dawn.back} of the wounded back in the ranks`, tone: 'good' });
  return out;
}

/** "a", "a and b", "a, b and c". */
export function andList(items: readonly string[]): string {
  return items.length <= 1 ? (items[0] ?? '') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

/** Roughly how much a set of modifiers helps (above nought) or harms (below it). */
export function modsWeight(m: Mods | undefined): number {
  if (!m) return 0;
  const sum = (o: Partial<Record<string, number>> | undefined): number => Object.values(o ?? {}).reduce((a: number, b) => a + (b ?? 0), 0);
  let w = sum(m.output) + sum(m.forage) / 40 + (m.growth ?? 0) * 0.5 + (m.buildSpeed ?? 0) * 0.7 + (m.knowledgePct ?? 0) * 0.6 + (m.barter ?? 0) + (m.crews ?? 0) * 0.3;
  w -= (m.cost ?? 0) + sum(m.costOf) * 0.5 + (m.eat ?? 0);
  for (const g of Object.values(m.yields ?? {})) w += sum(g) / 20;
  return w;
}

/** Is a set of modifiers, taken together, a help or a harm? */
export function modsTone(m: Mods | undefined): EffectLine['tone'] {
  const w = modsWeight(m);
  return w > 0 ? 'good' : w < 0 ? 'bad' : 'plain';
}

/** Goods, people and knowledge that came or went. */
export function resultLines(h: Heritage, r: Realised): EffectLine[] {
  const out: EffectLine[] = [];
  for (const id of RESOURCES) if (r.gain[id] > 0) out.push({ text: `+${whole(r.gain[id])} ${h.resources[id].name.toLowerCase()}`, tone: 'good' });
  for (const id of RESOURCES) if (r.lose[id] > 0) out.push({ text: `−${whole(r.lose[id])} ${h.resources[id].name.toLowerCase()}`, tone: 'bad' });
  if (r.people > 0) out.push({ text: `+${r.people} ${r.people === 1 ? 'person' : 'people'}`, tone: 'good' });
  if (r.people < 0) out.push({ text: `−${-r.people} ${r.people === -1 ? 'person' : 'people'}`, tone: 'bad' });
  if (r.knowledge >= 0.5) out.push({ text: `+${amount(r.knowledge)} knowledge`, tone: 'good' });
  return out;
}

/** Everything an outcome does that is not goods, people or knowledge. */
export function lastingLines(h: Heritage, outcome: Outcome): EffectLine[] {
  const out: EffectLine[] = [];
  const tone = modsTone(outcome.mods);
  for (const line of modLines(h, outcome.mods)) out.push({ text: `${line}, for ${daysText(outcome.days ?? 1)}`, tone });
  if (outcome.legend) out.push({ text: `The right to raise ${h.buildings[outcome.legend]?.name ?? 'a wonder'}`, tone: 'good' });
  if (outcome.sets?.length) out.push({ text: 'This will be remembered', tone: 'plain' });
  return out;
}

/** What an outcome would do to this city, to the last sheaf. */
export function outcomeLines(city: City, outcome: Outcome, roll: number, bonus?: Bundle): EffectLine[] {
  const h = city.heritage;
  const out = [...resultLines(h, realise(city, outcome, roll, bonus)), ...lastingLines(h, outcome)];
  // A loss the city has nothing to lose to still deserves a line.
  for (const id of RESOURCES) {
    if ((outcome.lose?.[id] ?? 0) > 0 && !out.some((l) => l.tone === 'bad' && l.text.endsWith(h.resources[id].name.toLowerCase()))) {
      out.push({ text: `${h.resources[id].name} would be lost, if there were any`, tone: 'plain' });
    }
  }
  if ((outcome.people ?? 0) > 0 && !out.some((l) => l.text.includes('person') || l.text.includes('people'))) out.push({ text: 'People would come, if there were room for them', tone: 'plain' });
  return out.length > 0 ? out : [{ text: 'Nothing more comes of it', tone: 'plain' }];
}

/** Does an option risk harm? It decides whether its grades are named as a danger or as a chance. */
export function isDanger(option: OptionDef): boolean {
  return option.outcomes.some((o) => !!o.lose || (o.people ?? 0) < 0 || modsTone(o.mods) === 'bad');
}

export function gradeName(option: OptionDef, grade: Grade): string {
  return GRADE_NAMES[isDanger(option) ? 'danger' : 'chance'][grade];
}
