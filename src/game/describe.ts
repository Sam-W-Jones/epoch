import type { City } from '../core/city';
import { DAY_SECONDS } from '../core/clock';
import { realise, type Realised } from '../core/fortune';
import { GRADE_NAMES, type Grade, type OptionDef, type Outcome } from '../data/cards/types';
import type { BuildingDef, LevelDef } from '../data/buildings';
import type { Heritage } from '../data/heritage';
import { RESOURCES, type Bundle } from '../data/resources';
import type { GainId, Mods, TechDef } from '../data/techs';

/** What a level gives, as short phrases. */
export function effects(h: Heritage, def: LevelDef): string[] {
  const out: string[] = [];
  if (def.housing) out.push(`Houses ${def.housing}`);
  if (def.output) {
    for (const r of RESOURCES) {
      const n = def.output[r];
      if (n) out.push(`${n} ${h.resources[r].name.toLowerCase()} a minute`);
    }
  }
  if (def.storage) out.push(`Stores ${def.storage} more of each good`);
  if (def.favourCap) out.push(`Holds ${def.favourCap} more favour`);
  if (def.barter) out.push(`Barter at ${Math.round(def.barter * 100)}%`);
  if (def.growth) out.push(`People arrive ${Math.round(def.growth * 100)}% faster`);
  if (def.workers) out.push(`${def.workers} workers`);
  // What a legendary building does for the whole city while it stands.
  out.push(...modLines(h, def.mods));
  return out;
}

/** A whole number for display. */
export function whole(n: number): string {
  return Math.floor(n + 1e-6).toLocaleString('en-GB');
}

/** A rate per minute with its sign. */
export function rate(n: number): string {
  const a = Math.abs(n);
  const text = a >= 10 ? Math.round(a).toString() : a.toFixed(1);
  if (a < 0.05) return '0';
  return `${n < 0 ? '−' : '+'}${text}`;
}

export function clock(hour: number): string {
  const h = Math.floor(hour), m = Math.floor((hour - h) * 60);
  return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
}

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
      if (n) out.push(`Every ${one(def)} ${n < 0 ? 'loses' : 'gives'} ${Math.abs(n)} ${gainName(h, g)} a minute`);
    }
  }
  for (const g of GAIN_ORDER) {
    const n = (mods.forage?.[g] ?? 0) * times;
    if (n) out.push(`${n > 0 ? '+' : '−'}${Math.abs(n)} ${gainName(h, g)} a minute`);
  }
  const k = (key: 'knowledgePct' | 'storage' | 'favourCap' | 'insight' | 'perHouse' | 'growth' | 'crews' | 'buildSpeed' | 'cost' | 'eat' | 'barter'): number => (mods[key] ?? 0) * times;
  if (k('knowledgePct')) out.push(`${pct(k('knowledgePct'))} ${moreOrLess(k('knowledgePct'))} knowledge`);
  if (k('storage')) out.push(`Stores ${Math.abs(k('storage'))} ${moreOrLess(k('storage'))} ${goods}`);
  if (k('favourCap')) out.push(`Holds ${Math.abs(k('favourCap'))} ${moreOrLess(k('favourCap'))} favour`);
  if (k('insight')) out.push(`Keeps ${Math.abs(k('insight'))} ${moreOrLess(k('insight'))} unspent knowledge`);
  if (k('perHouse')) out.push(`${Math.abs(k('perHouse'))} ${k('perHouse') < 0 ? 'fewer' : 'more'} ${Math.abs(k('perHouse')) === 1 ? 'person' : 'people'} under every roof`);
  if (k('growth')) out.push(`People settle ${pct(k('growth'))} ${k('growth') < 0 ? 'slower' : 'faster'}`);
  if (k('crews')) out.push(k('crews') === 1 ? 'One more building crew' : k('crews') === -1 ? 'One building crew fewer' : `${Math.abs(k('crews'))} ${k('crews') < 0 ? 'fewer' : 'more'} building crews`);
  if (k('buildSpeed')) out.push(`Crews build ${pct(k('buildSpeed'))} ${k('buildSpeed') < 0 ? 'slower' : 'faster'}`);
  if (k('cost')) out.push(`Everything costs ${pct(k('cost'))} ${k('cost') < 0 ? 'less' : 'more'} to build`);
  for (const def of defs) {
    const n = (mods.costOf?.[def.id] ?? 0) * times;
    if (n) out.push(`${def.many} ${def.unique ? 'costs' : 'cost'} ${pct(n)} ${n < 0 ? 'less' : 'more'}`);
  }
  if (k('eat')) out.push(`People eat ${pct(k('eat'))} ${k('eat') < 0 ? 'less' : 'more'}`);
  if (k('barter')) out.push(`The market gives ${pct(k('barter'))} ${moreOrLess(k('barter'))} for every trade`);
  return out;
}

/** The building levels a discovery opens, as phrases. */
export function unlockLines(h: Heritage, def: TechDef): string[] {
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

/** How long something lasts, in the words of someone living through it. */
export function daysText(days: number): string {
  if (days < 0.45) return 'a few hours';
  if (days < 0.8) return 'half a day';
  if (days === 1) return 'a day';
  return `${Number.isInteger(days) ? days : days.toFixed(1)} days`;
}

/** The time left of something that is running, from seconds of game time. */
export function leftText(seconds: number): string {
  if (seconds >= DAY_SECONDS) return `${(seconds / DAY_SECONDS).toFixed(1)} days left`;
  const hours = Math.max(1, Math.round((seconds / DAY_SECONDS) * 24));
  return hours === 1 ? 'an hour left' : `${hours} hours left`;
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
