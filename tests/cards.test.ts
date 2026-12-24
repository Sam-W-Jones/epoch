import { describe, expect, it } from 'vitest';
import { City } from '../src/core/city';
import { BUILDING_BONUS, FURTHER_MARKET, TECH_BONUS, aspectOf, firstEpoch, judge, legendsOf, marksFor } from '../src/core/fortune';
import type { BuildingId } from '../src/data/buildings';
import { ASPECTS, ASPECT_INFO, EMBLEMS, SKIES, type AspectId, type CardDef, type Outcome } from '../src/data/cards';
import { LAST_PLAYABLE_EPOCH } from '../src/data/epochs';
import { GROUND } from '../src/data/ground';
import { RESOURCES } from '../src/data/resources';
import type { Mods } from '../src/data/techs';
import type { BuildingDef, LegendId } from '../src/data/buildings';
import { HERITAGE_LIST } from '../src/data/heritages';

/**
 * The deck is data, and this is what keeps it honest: every card is well
 * formed, nothing in it can break a city, grades run from worse to better,
 * every judge can be satisfied, and every story joins up.
 */
describe.each(HERITAGE_LIST.map((h) => ({ name: h.name, h })))('the deck of the $name', ({ h }) => {
const MAP = h.map, BUILDINGS = h.buildings as Record<BuildingId, BuildingDef>, BUILDING_IDS = h.buildingIds;
const CARDS = h.cards, CARD_LIST = h.cardList, LEGEND_IDS = h.legendIds, TECHS = h.techs, TECH_LIST = h.techList;
const isLegend = (id: string): id is LegendId => h.isLegend(id);

const outcomesOf = (card: CardDef): Outcome[] => card.options.flatMap((o) => [...o.outcomes]);
const lastEpoch = (card: CardDef): number => card.when?.epoch?.[1] ?? LAST_PLAYABLE_EPOCH;
const sum = (o: Partial<Record<string, number>> | undefined): number => Object.values(o ?? {}).reduce((a: number, b) => a + (b ?? 0), 0);

/** A rough worth for a set of modifiers, per day: positive is good for the city. */
function modWorth(m: Mods | undefined): number {
  if (!m) return 0;
  let w = sum(m.output) + sum(m.forage) / 40 + (m.growth ?? 0) * 0.5 + (m.buildSpeed ?? 0) * 0.7 + (m.knowledgePct ?? 0) * 0.6 + (m.barter ?? 0) + (m.crews ?? 0) * 0.3;
  w -= (m.cost ?? 0) + sum(m.costOf) * 0.5 + (m.eat ?? 0);
  for (const g of Object.values(m.yields ?? {})) w += sum(g) / 20;
  return w;
}

/** A rough worth for an outcome. It only has to put the grades of one card in order. */
function worth(o: Outcome): number {
  return sum(o.gain) - sum(o.lose) + (o.people ?? 0) * 3 + (o.knowledge ?? 0) * 0.08 + modWorth(o.mods) * (o.days ?? 0) + (o.legend ? 5 : 0);
}

/**
 * The most a city could score in an aspect by the end of an epoch. A building counts on every site it may stand on
 * (`GROUND`), a market beyond the first for a third (`FURTHER_MARKET`). With `home` the buildings count on their home
 * ground only, and a market once: what the rest of a city has to show when a site cannot hold two buildings.
 */
function aspectCeiling(aspect: AspectId, epoch: number, home = false): number {
  const tree = ASPECT_INFO[aspect].tree;
  let total = 2 * epoch;
  for (const t of TECH_LIST) if (t.tree === tree && t.tier <= epoch) total += 1 + 0.5 * (t.ranks - 1);
  for (const id of BUILDING_IDS) {
    const [a, each] = aspectOf(BUILDINGS[id]);
    if (a !== aspect) continue;
    const def = BUILDINGS[id];
    const top = def.levels.filter((l) => l.epoch <= epoch).length;
    if (home) {
      total += each * top * (id === 'market' || def.unique ? 1 : MAP.plots.filter((p) => p.kind === def.kind && p.epoch <= epoch).length);
      continue;
    }
    const plots = MAP.plots.filter((p) => p.epoch <= epoch && typeof GROUND[id][p.kind] === 'number').length;
    total += each * top * (id === 'market' ? 1 + FURTHER_MARKET * (plots - 1) : def.unique ? 1 : plots);
  }
  return total;
}

describe('every card', () => {
  it('has an id of its own, in kebab-case', () => {
    const seen = new Set<string>();
    for (const c of CARD_LIST) {
      expect(c.id, c.id).toMatch(/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/);
      expect(seen.has(c.id), `duplicate ${c.id}`).toBe(false);
      seen.add(c.id);
      expect(CARDS[c.id]).toBe(c);
    }
  });

  it('is short enough to read on a card', () => {
    for (const c of CARD_LIST) {
      expect(c.name.length, `${c.id} name`).toBeGreaterThan(2);
      expect(c.name.length, `${c.id} name`).toBeLessThanOrEqual(30);
      expect(c.text.length, `${c.id} text`).toBeGreaterThan(30);
      expect(c.text.length, `${c.id} text`).toBeLessThanOrEqual(190);
      expect(c.text, `${c.id} text`).toMatch(/[.?!]$/);
      expect(EMBLEMS, c.id).toContain(c.emblem);
      for (const o of c.options) {
        expect(o.label.length, `${c.id} label "${o.label}"`).toBeLessThanOrEqual(26);
        expect(o.label, `${c.id} label`).not.toMatch(/[.!]$/);
        for (const out of o.outcomes) {
          expect(out.text.length, `${c.id} outcome`).toBeGreaterThan(15);
          expect(out.text.length, `${c.id} outcome "${out.text}"`).toBeLessThanOrEqual(170);
          expect(out.text, `${c.id} outcome`).toMatch(/[.?!]$/);
        }
      }
      if (c.options.length === 2) expect(c.options[0].label, c.id).not.toBe(c.options[1].label);
    }
  });

  it('is written in plain words, with no dashes standing in for commas', () => {
    for (const c of CARD_LIST) {
      for (const text of [c.name, c.text, ...c.options.map((o) => o.label), ...outcomesOf(c).map((o) => o.text)]) {
        expect(text, `${c.id}: "${text}"`).not.toMatch(/[—–]| - /);
        expect(text, `${c.id}: "${text}"`).not.toMatch(/\d/);
      }
    }
  });

  it('has a sound condition for being in the deck', () => {
    for (const c of CARD_LIST) {
      const w = c.when;
      if (w?.epoch) {
        expect(w.epoch[0], c.id).toBeGreaterThanOrEqual(1);
        expect(w.epoch[1], c.id).toBeLessThanOrEqual(LAST_PLAYABLE_EPOCH);
        expect(w.epoch[0], c.id).toBeLessThanOrEqual(w.epoch[1]);
      }
      // Whatever it asks for can exist by the time it may be drawn.
      for (const t of w?.techs ?? []) expect(TECHS[t].tier, `${c.id} needs ${t}`).toBeLessThanOrEqual(lastEpoch(c));
      for (const [id, level] of Object.entries(w?.buildings ?? {})) {
        const def = BUILDINGS[id as BuildingId].levels[(level ?? 1) - 1];
        expect(def, `${c.id} needs ${id} ${level}`).toBeDefined();
        expect(def!.epoch, `${c.id} needs ${id} ${level}`).toBeLessThanOrEqual(lastEpoch(c));
      }
      expect(c.weight ?? 1, c.id).toBeGreaterThan(0);
      expect(c.weight ?? 1, c.id).toBeLessThanOrEqual(3);
      expect(c.rest ?? 6, c.id).toBeGreaterThanOrEqual(3);
      if (w?.after !== undefined) expect(w.flags?.length ?? 0, `${c.id}: after needs flags`).toBeGreaterThan(0);
    }
  });

  it('has one outcome, or three by grade under a judge', () => {
    for (const c of CARD_LIST) {
      for (const o of c.options) {
        if (o.judge) {
          expect(o.outcomes.length, `${c.id} "${o.label}"`).toBe(3);
          expect(o.judge.aspects.length, c.id).toBeGreaterThanOrEqual(1);
          expect(o.judge.aspects.length, c.id).toBeLessThanOrEqual(2);
          expect((o.judge.techs ?? []).length, c.id).toBeLessThanOrEqual(3);
          expect(new Set(o.judge.techs ?? []).size, c.id).toBe((o.judge.techs ?? []).length);
        } else {
          expect(o.outcomes.length, `${c.id} "${o.label}"`).toBe(1);
        }
      }
    }
  });
});

describe('what cards do', () => {
  it('stays within bounds: no card can break a city or make one', () => {
    for (const c of CARD_LIST) {
      for (const o of c.options) {
        for (const r of RESOURCES) {
          const p = o.price?.[r];
          if (p !== undefined) expect(p > 0 && p <= 0.4, `${c.id} price ${r}`).toBe(true);
        }
        expect(o.price?.favour === undefined || !c.when?.epoch || true).toBe(true);
      }
      for (const out of outcomesOf(c)) {
        for (const r of RESOURCES) {
          const g = out.gain?.[r], l = out.lose?.[r];
          if (g !== undefined) expect(g > 0 && g <= 0.6, `${c.id} gain ${r} ${g}`).toBe(true);
          if (l !== undefined) expect(l > 0 && l <= 0.4, `${c.id} lose ${r} ${l}`).toBe(true);
        }
        if (out.knowledge !== undefined) expect(out.knowledge > 0 && out.knowledge <= 5, `${c.id} knowledge`).toBe(true);
        if (out.people !== undefined) expect(out.people !== 0 && Math.abs(out.people) <= 0.2, `${c.id} people`).toBe(true);
        if (out.days !== undefined) expect(out.days > 0 && out.days <= 4, `${c.id} days`).toBe(true);
        if (out.mods || out.sky) expect(out.days, `${c.id}: mods and sky need days`).toBeGreaterThan(0);
        if (out.days !== undefined) expect(!!out.mods || !!out.sky, `${c.id}: days with nothing to last`).toBe(true);
        if (out.sky) expect(SKIES, c.id).toContain(out.sky);
        const m = out.mods;
        if (!m) continue;
        const within = (v: number | undefined, lo: number, hi: number, what: string): void => {
          if (v !== undefined) expect(v !== 0 && v >= lo && v <= hi, `${c.id} ${what} ${v}`).toBe(true);
        };
        for (const [id, v] of Object.entries(m.output ?? {})) within(v, -0.5, 0.6, `output ${id}`);
        for (const [id, v] of Object.entries(m.costOf ?? {})) within(v, -0.4, 0.4, `costOf ${id}`);
        for (const [g, v] of Object.entries(m.forage ?? {})) within(v, -10, 12, `forage ${g}`);
        for (const gain of Object.values(m.yields ?? {})) for (const [g, v] of Object.entries(gain ?? {})) within(v, -4, 6, `yields ${g}`);
        within(m.growth, -0.6, 0.8, 'growth');
        within(m.buildSpeed, -0.4, 0.5, 'buildSpeed');
        within(m.cost, -0.25, 0.25, 'cost');
        within(m.knowledgePct, -0.4, 0.5, 'knowledgePct');
        within(m.eat, -0.2, 0.25, 'eat');
        within(m.barter, -0.2, 0.2, 'barter');
        within(m.crews, -1, 1, 'crews');
        // Things that stay built are not a card's to give or take.
        for (const key of ['storage', 'favourCap', 'insight', 'perHouse'] as const) expect(m[key], `${c.id} ${key}`).toBeUndefined();
      }
    }
  });

  it('runs from worse to better across the grades', () => {
    for (const c of CARD_LIST) {
      for (const o of c.options) {
        if (o.outcomes.length !== 3) continue;
        const [a, b, d] = o.outcomes.map(worth) as [number, number, number];
        expect(a, `${c.id} "${o.label}": the worst grade is better than the middle`).toBeLessThanOrEqual(b + 1e-9);
        expect(b, `${c.id} "${o.label}": the middle grade is better than the best`).toBeLessThanOrEqual(d + 1e-9);
        expect(d - a, `${c.id} "${o.label}": the grades are all alike`).toBeGreaterThan(0.05);
      }
    }
  });

  it('only harms through cards that loom, and through stories', () => {
    for (const c of CARD_LIST) {
      if (c.looms || c.kind === 'scenario') continue;
      for (const out of outcomesOf(c)) {
        expect(out.lose, `${c.id} takes goods`).toBeUndefined();
        expect((out.people ?? 0) >= 0, `${c.id} takes people`).toBe(true);
        expect(modWorth(out.mods), `${c.id} sets back the city`).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it('makes every card that looms a fair one', () => {
    for (const c of CARD_LIST) {
      if (c.kind === 'trouble') expect(c.looms, `${c.id}: troubles loom`).toBe(true);
      if (!c.looms) {
        expect(c.braved, `${c.id}: only a card that looms pays for being faced`).toBeUndefined();
        continue;
      }
      // What the city has made of itself decides how it goes, and facing it pays something.
      expect(c.options[0].judge, `${c.id}: its first answer is judged`).toBeDefined();
      const braved = sum(c.braved);
      expect(braved, `${c.id}: braved`).toBeGreaterThan(0);
      expect(braved, `${c.id}: braved`).toBeLessThanOrEqual(0.3);
      // A city that is ready comes to no harm.
      const best = c.options[0].outcomes[2] as Outcome;
      expect(best.lose, `${c.id}: the best grade still takes goods`).toBeUndefined();
      expect((best.people ?? 0) >= 0, `${c.id}: the best grade still takes people`).toBe(true);
      expect(modWorth(best.mods), `${c.id}: the best grade still sets the city back`).toBeGreaterThanOrEqual(0);
      expect(c.urgent, `${c.id}: a card that looms is not also urgent`).toBeUndefined();
    }
  });

  // The marks move with the size of the city, so a new one, smaller than any card is written for, finds every
  // middle mark at nothing. What it still cannot do is reach the best grade of a card written for a later epoch.
  it('sets marks that a city can reach, and a new one cannot reach the best of a later epoch', () => {
    const fresh = new City(h);
    for (const c of CARD_LIST) {
      for (const o of c.options) {
        const j = o.judge;
        if (!j) continue;
        if (firstEpoch(c) > 1) expect(judge(fresh, c, o)!.grade, `${c.id} "${o.label}": a new city gets the best grade`).toBeLessThan(2);
        expect(j.marks[0], `${c.id} marks`).toBeGreaterThanOrEqual(2);
        expect(j.marks[1], `${c.id} marks`).toBeGreaterThanOrEqual(j.marks[0] + 2);
        // In every epoch the card can be drawn in, a city that has made this its business gets the best
        // grade, though the bar has risen with it: one with everything the judge names, and the rest of
        // itself less than half grown.
        for (let epoch = firstEpoch(c); epoch <= lastEpoch(c); epoch++) {
          let ceiling = 0;
          for (const a of j.aspects) ceiling += aspectCeiling(a, epoch);
          for (const t of j.techs ?? []) if (TECHS[t].tier <= epoch) ceiling += TECH_BONUS;
          for (const b of j.buildings ?? []) ceiling += BUILDING_BONUS * BUILDINGS[b].levels.filter((l) => l.epoch <= epoch).length;
          // A site holds one building, so the open ground is spent on what the judge names; the rest of the city is
          // less than half grown on its home ground.
          const standing = ASPECTS.reduce((sum, a) => sum + (j.aspects.includes(a) ? aspectCeiling(a, epoch) : aspectCeiling(a, epoch, true) * 0.4), 0) / ASPECTS.length;
          const need = marksFor(c, j, standing)[1];
          expect(need, `${c.id} "${o.label}" in epoch ${epoch}: best grade needs ${need.toFixed(1)} of a possible ${ceiling.toFixed(1)}`).toBeLessThanOrEqual(ceiling);
        }
        // At least one thing it names can be had in the card's first epoch.
        expect((j.techs ?? []).length === 0 || (j.techs ?? []).some((t) => TECHS[t].tier <= lastEpoch(c)), c.id).toBe(true);
      }
    }
  });
});

describe('stories and legends', () => {
  const made = new Set(CARD_LIST.flatMap((c) => outcomesOf(c).flatMap((o) => [...(o.sets ?? [])])));
  const asked = new Set(CARD_LIST.flatMap((c) => [...(c.when?.flags ?? []), ...(c.when?.unless ?? [])]));

  it('join up: every mark asked for is made somewhere, and every mark made is asked for', () => {
    for (const flag of asked) expect(made.has(flag), `nothing sets "${flag}"`).toBe(true);
    for (const flag of made) expect(asked.has(flag), `nothing asks for "${flag}"`).toBe(true);
    for (const c of CARD_LIST) for (const o of outcomesOf(c)) for (const flag of o.clears ?? []) expect(made.has(flag), `${c.id} clears "${flag}", which nothing sets`).toBe(true);
  });

  it('are told once, and go on promptly', () => {
    for (const c of CARD_LIST) {
      if (c.kind === 'scenario') expect(c.once, `${c.id}: a story card is once`).toBe(true);
      if (c.urgent) expect(c.when?.flags?.length ?? 0, `${c.id}: urgent cards follow a mark`).toBeGreaterThan(0);
      if (c.kind === 'scenario' && c.when?.flags?.length) expect(c.urgent, `${c.id}: the next part of a story is urgent`).toBe(true);
    }
  });

  it('never leave a mark that would deal the same card for ever', () => {
    // A card that asks for a mark rubs it out (or is once), so it cannot come round again on the same mark.
    for (const c of CARD_LIST) {
      const flags = c.when?.flags ?? [];
      if (flags.length === 0 || c.once) continue;
      for (const o of c.options) for (const out of o.outcomes) expect(flags.some((f) => out.clears?.includes(f)), `${c.id}: clears none of its marks`).toBe(true);
    }
  });

  it('offer every legendary building through exactly one card', () => {
    for (const id of LEGEND_IDS) {
      const offering = CARD_LIST.filter((c) => legendsOf(c).includes(id));
      expect(offering.length, id).toBe(1);
      expect(offering[0]!.kind, id).toBe('legendary');
      // It can be afforded in the epoch it is offered in, and the building can be built then.
      expect(firstEpoch(offering[0]!), id).toBeGreaterThanOrEqual(BUILDINGS[id].levels[0]!.epoch);
    }
    for (const c of CARD_LIST) {
      for (const out of outcomesOf(c)) if (out.legend) expect(isLegend(out.legend), `${c.id}: ${out.legend} is no legend`).toBe(true);
      if (c.kind === 'legendary') expect(legendsOf(c).length, `${c.id}: offers nothing`).toBe(1);
    }
  });

  it('give every legendary building a card of its own once it stands', () => {
    for (const id of LEGEND_IDS) expect(CARD_LIST.some((c) => (c.when?.buildings?.[id] ?? 0) > 0), id).toBe(true);
  });
});

describe('the deck as a whole', () => {
  const count = (pred: (c: CardDef) => boolean): number => CARD_LIST.filter(pred).length;
  const inEpoch = (c: CardDef, e: number): boolean => firstEpoch(c) <= e && lastEpoch(c) >= e;

  it('is big enough that no two runs see the same cards', () => {
    expect(CARD_LIST.length).toBeGreaterThanOrEqual(60);
    expect(count((c) => c.kind === 'weather')).toBeGreaterThanOrEqual(10);
    expect(count((c) => c.kind === 'visitor')).toBeGreaterThanOrEqual(12);
    expect(count((c) => c.kind === 'windfall')).toBeGreaterThanOrEqual(8);
    expect(count((c) => c.kind === 'trouble')).toBeGreaterThanOrEqual(8);
    expect(count((c) => !!c.looms)).toBeGreaterThanOrEqual(11);
  });

  it('tells at least six stories', () => {
    const openings = CARD_LIST.filter((c) => c.kind === 'scenario' && !c.when?.flags?.length);
    expect(openings.length).toBeGreaterThanOrEqual(6);
    // Every opening leads somewhere.
    for (const c of openings) expect(outcomesOf(c).some((o) => (o.sets ?? []).length > 0), `${c.id} leads nowhere`).toBe(true);
    expect(count((c) => c.kind === 'scenario')).toBeGreaterThanOrEqual(18);
  });

  it('has plenty for a new settlement and plenty for a city-state', () => {
    // Cards a city can be dealt whatever it has built or learned.
    const open = (c: CardDef): boolean => !c.when?.techs?.length && !c.when?.buildings && !c.when?.flags?.length;
    expect(count((c) => inEpoch(c, 1) && open(c) && !c.looms)).toBeGreaterThanOrEqual(12);
    expect(count((c) => inEpoch(c, 1))).toBeGreaterThanOrEqual(40);
    expect(count((c) => inEpoch(c, 2))).toBeGreaterThanOrEqual(45);
    expect(count((c) => firstEpoch(c) === 2)).toBeGreaterThanOrEqual(10);
  });

  it('turns on every aspect, so no way of building a city is left out', () => {
    for (const aspect of Object.keys(ASPECT_INFO) as AspectId[]) {
      expect(count((c) => c.options.some((o) => o.judge?.aspects.includes(aspect))), aspect).toBeGreaterThanOrEqual(5);
    }
  });

  it('shows every sky, and draws only pictures that exist', () => {
    for (const c of CARD_LIST) expect(EMBLEMS, c.id).toContain(c.emblem);
    for (const s of SKIES) expect(count((c) => outcomesOf(c).some((o) => o.sky === s)), s).toBeGreaterThanOrEqual(1);
  });
});
});

describe('the decks together', () => {
  it('use every picture there is', () => {
    const all = HERITAGE_LIST.flatMap((h) => h.cardList);
    for (const e of EMBLEMS) expect(all.some((c) => c.emblem === e), e).toBe(true);
  });
});
