import { describe, expect, it } from 'vitest';
import { City } from '../src/core/city';
import type { Sent, SentBand } from '../src/core/contest';
import type { Heritage, HeritageId } from '../src/data/heritage';
import { HERITAGE_IDS } from '../src/data/heritage';
import { HERITAGES, HERITAGE_LIST } from '../src/data/heritages';
import { plotToWorld } from '../src/data/map';
import type { TechId } from '../src/data/techs';
import type { UnitId } from '../src/data/units';
import { MOST_CARTS, MOST_ON_FOOT, castOf, type Cast, type CastFigure } from '../src/game/cast';
import { SIDE_COLOURS } from '../src/game/battle/playback';
import { MUSTER_AHEAD, MarchOut, STEP_OFF, along, covered, marchPath, type MarchPath } from '../src/game/march';
import { KITS } from '../src/kit/kits';
import { PARTY_KITS, ROLE_IDS } from '../src/kit/parties';
import type { Cart, Soldier } from '../src/kit/warband';
import { open, scriptedPlayer } from './helpers';

/**
 * The party setting out from the gate (stage R1b, brief sections 8.2 and 9.1):
 * who stands where in the column, the road they walk, and the march's clock.
 * What a figure looks like is `warkit.test.ts`; whether the party is seen at
 * all (the Middle Sea's level 2 gate hides whoever is in its passage) is for
 * the eye, and nothing here asserts it.
 */

/** Everything a smith can know by the end of the second epoch. */
const ARMS: TechId[] = ['levy', 'slings', 'shields', 'spearwall', 'bow', 'arms', 'warcarts', 'chariots', 'kingship'];
const OTHER: Record<HeritageId, HeritageId> = { 'two-rivers': 'aegean', aegean: 'two-rivers' };

const sentOf = (bands: SentBand[], bare = false, arms: TechId[] = ARMS): Sent => ({ bands, bare, arms });
const own = (unit: UnitId, heads: number): SentBand => ({ unit, heads });
const numbered = (unit: UnitId, heads: number, no: number): SentBand => ({ unit, heads, no });
const lent = (unit: UnitId, heads: number, heritage: HeritageId): SentBand => ({ unit, heads, ally: 'ubara', heritage, arms: [] });
const folk = (heads: number): SentBand => ({ unit: null, heads });

/** A cast, as the scene makes it. */
const castFor = (h: HeritageId, way: string, sent: Sent, seed = 1, round = 3): Cast => castOf(sent, wayOf(h, way).party, h, seed, round);
const wayOf = (h: HeritageId, way: string) => {
  const def = HERITAGES[h].ways[way];
  if (!def) throw new Error(`${h} has no way ${way}`);
  return def;
};

const onFoot = (c: Cast): CastFigure[] => c.figures.filter((f) => f.crew === null);
const ofBand = (c: Cast, band: number): CastFigure[] => c.figures.filter((f) => f.band === band);

/** Heads on foot between the bands of a sent party: what rule 5 is counted in. */
const headsOnFoot = (s: Sent): number => s.bands.filter((b) => b.unit !== 'cart').reduce((n, b) => n + b.heads, 0);

/** The ranks of a column: figures grouped by how far back they stand, a gap of over half a metre starting a new rank. */
function ranks(figures: readonly CastFigure[]): CastFigure[][] {
  const sorted = [...figures].sort((a, b) => a.back - b.back);
  const out: CastFigure[][] = [];
  for (const f of sorted) {
    const last = out[out.length - 1];
    if (last && f.back - (last[last.length - 1] as CastFigure).back < 0.5) last.push(f);
    else out.push([f]);
  }
  return out;
}
const mean = (xs: readonly number[]): number => xs.reduce((a, b) => a + b, 0) / xs.length;

// ---------------------------------------------------------------------------- the cast

describe.each(HERITAGE_IDS)('who goes in the column of the %s', (h) => {
  const HOST = (...bands: SentBand[]): Sent => sentOf(bands);
  const host = (...bands: SentBand[]): Cast => castFor(h, 'arms', HOST(...bands));
  const A_HOST = [own('spear', 16), own('spear', 12), own('guard', 12), own('archer', 10), own('skirmish', 10), own('shock', 12), own('cart', 6), lent('spear', 12, OTHER[h])];

  it('is the same whenever it is made, and another round, or another contest, makes another', () => {
    const a = host(...A_HOST), b = host(...A_HOST);
    expect(b).toEqual(a);
    // The sent party is rebuilt from nothing: only what it holds counts.
    expect(castFor(h, 'arms', sentOf(A_HOST.map((x) => ({ ...x })), false, [...ARMS]))).toEqual(a);

    const key = (c: Cast): string => JSON.stringify(c.figures.map((f) => [f.back, f.side, f.pick, f.phase]));
    const anotherRound = castFor(h, 'arms', HOST(...A_HOST), 1, 4), anotherSeed = castFor(h, 'arms', HOST(...A_HOST), 2, 3);
    expect(key(anotherRound)).not.toBe(key(a));
    expect(key(anotherSeed)).not.toBe(key(a));
    // They are the same people in the same places for all that: a draw moves a figure a hand's breadth.
    expect(anotherRound.figures.map((f) => [f.band, f.unit, f.role])).toEqual(a.figures.map((f) => [f.band, f.unit, f.role]));
    expect(Math.max(...anotherRound.figures.map((f, i) => Math.abs(f.back - (a.figures[i] as CastFigure).back)))).toBeLessThan(0.2);
  });

  it('holds at least one figure for every company', () => {
    for (let heads = 1; heads <= 40; heads++) {
      const bands = [own('spear', heads), own('archer', 1), own('guard', heads), own('cart', heads)];
      const c = host(...bands);
      bands.forEach((_, i) => expect(ofBand(c, i).length, `a company of ${bands[i]?.unit} with ${bands[i]?.heads} heads`).toBeGreaterThanOrEqual(1));
    }
    const c = castFor(h, 'awe', sentOf([numbered('priest', 1, 1), numbered('priest', 2, 2), numbered('priest', 9, 3)]));
    for (const i of [0, 1, 2]) expect(ofBand(c, i).length).toBeGreaterThanOrEqual(1);
  });

  it('never holds more figures than there are heads', () => {
    // A host of two fit men is two figures, and so is one of one.
    expect(onFoot(host(own('spear', 2)))).toHaveLength(2);
    expect(onFoot(host(own('spear', 1)))).toHaveLength(1);
    expect(onFoot(host(own('spear', 1), own('archer', 1)))).toHaveLength(2);
    // A host of one cart company is one cart and its two crew, and nobody on foot.
    const cart = host(own('cart', 6));
    expect(cart.rigs).toHaveLength(1);
    expect(onFoot(cart)).toHaveLength(0);
    expect(cart.figures.map((f) => f.crew).sort()).toEqual(['driver', 'fighter']);
    // A cart company of one head is one cart, and its driver alone.
    const one = host(own('cart', 1));
    expect(one.rigs).toHaveLength(1);
    expect(one.figures).toHaveLength(1);
    expect(one.figures[0]?.crew).toBe('driver');

    for (let heads = 1; heads <= 60; heads++) {
      const bands = [own('spear', heads), own('shock', Math.ceil(heads / 2)), own('skirmish', 1)];
      const c = host(...bands);
      bands.forEach((b, i) => expect(ofBand(c, i).length, `${b.unit} of ${b.heads}`).toBeLessThanOrEqual(b.heads));
      expect(onFoot(c).length).toBeLessThanOrEqual(headsOnFoot(HOST(...bands)));
    }
    for (const way of ['awe', 'terms']) {
      const f = HERITAGES[h].ways[way]?.party.from;
      if (f?.kind !== 'companies') throw new Error(`${way} is not sent by companies`);
      for (let heads = 1; heads <= 20; heads++) expect(ofBand(castFor(h, way, sentOf([numbered(f.unit, heads, 1)])), 0).length).toBeLessThanOrEqual(heads);
    }
    for (let heads = 1; heads <= 16; heads++) expect(castFor(h, 'trade', sentOf([folk(heads)])).figures.length).toBeLessThanOrEqual(heads);
  });

  it('puts at least three on foot whenever there are three heads on foot to put there', () => {
    const lists: SentBand[][] = [
      [own('spear', 3)], [own('spear', 2), own('archer', 1)], [own('spear', 1), own('archer', 1), own('shock', 1)], [own('spear', 5)], [own('spear', 4), own('guard', 3)],
      [own('spear', 3), own('cart', 6)], [own('spear', 2), own('cart', 6), own('cart', 6)], [own('spear', 11)], [own('spear', 2)], [own('spear', 1)],
    ];
    for (const bands of lists) {
      const c = host(...bands), heads = headsOnFoot(HOST(...bands));
      expect(onFoot(c).length, `${JSON.stringify(bands)}`).toBeGreaterThanOrEqual(Math.min(3, heads));
    }
    for (let heads = 1; heads <= 16; heads++) expect(castFor(h, 'bounty', sentOf([folk(heads)])).figures.length).toBeGreaterThanOrEqual(Math.min(3, heads));
    for (const [way, unit] of [['awe', 'priest'], ['terms', 'envoy']] as const) {
      for (let heads = 1; heads <= 12; heads++) expect(castFor(h, way, sentOf([numbered(unit, heads, 1)])).figures.length, `${way} of ${heads}`).toBeGreaterThanOrEqual(Math.min(3, heads));
    }
  });

  it('puts at most thirty on foot and three carts, however great the host', () => {
    const twelve = Array.from({ length: 12 }, (_, i) => own((['spear', 'guard', 'shock', 'archer', 'skirmish', 'spear'] as const)[i % 6] as UnitId, 30 + i));
    const big = host(...twelve);
    expect(onFoot(big).length).toBeLessThanOrEqual(MOST_ON_FOOT);
    expect(MOST_ON_FOOT).toBe(30);
    for (const bands of [twelve, [...twelve, own('cart', 6), own('cart', 6), own('cart', 6), own('cart', 6), own('cart', 6)]]) {
      const c = host(...bands);
      expect(onFoot(c).length).toBeLessThanOrEqual(30);
      expect(c.rigs.length).toBeLessThanOrEqual(3);
      expect(c.figures.filter((f) => f.crew !== null).length).toBeLessThanOrEqual(6);
    }
    // Five cart companies: three are drawn, each with its two crew.
    const carts = host(own('spear', 8), ...Array.from({ length: 5 }, () => own('cart', 6)));
    expect(MOST_CARTS).toBe(3);
    expect(carts.rigs).toHaveLength(3);
    expect(carts.figures.filter((f) => f.crew !== null)).toHaveLength(6);
    // Each crewman rides the cart that is his, and a man on foot rides none.
    for (const f of carts.figures) expect(f.rig >= 0, `${f.unit} ${f.crew}`).toBe(f.crew !== null);
    expect(new Set(carts.figures.filter((f) => f.rig >= 0).map((f) => f.rig))).toEqual(new Set([0, 1, 2]));
    // A host of carts alone is its carts and their crews, with nobody on foot.
    const alone = host(own('cart', 6), own('cart', 4), own('cart', 6));
    expect(alone.rigs).toHaveLength(3);
    expect(onFoot(alone)).toHaveLength(0);
    expect(alone.figures).toHaveLength(6);
  });

  it('keeps every figure within 0.95 m of the line, in every way a city can go', () => {
    const casts: Cast[] = [host(...A_HOST), host(own('spear', 40)), host(own('spear', 2))];
    for (const def of HERITAGES[h].wayList) {
      const p = def.party;
      if (p.from.kind === 'host') continue;
      for (const heads of [1, 3, 4, 8, 16]) {
        const bands = p.from.kind === 'companies' ? [numbered(p.from.unit, heads * 2, 1), numbered(p.from.unit, heads, 2), numbered(p.from.unit, 30, 3)] : [folk(heads), folk(heads), folk(heads), folk(heads)];
        casts.push(castFor(h, def.id, sentOf(bands)));
      }
      casts.push(castFor(h, def.id, sentOf([folk(3)], true)));
    }
    for (const c of casts) for (const f of c.figures) expect(Math.abs(f.side), `${f.unit ?? f.role} at ${f.side}`).toBeLessThanOrEqual(0.95);
  });

  it('never gives a fuller company fewer figures', () => {
    // As long as the column fits on foot at the first divisor (rule 3 is for what does not).
    const count = (c: Cast): number => c.figures.length;
    let lastHost = 0, lastBehind = 0, lastSingers = 0, lastTown = 0;
    for (let heads = 1; heads <= 57; heads++) {
      const a = count(host(own('spear', heads))), b = count(host(own('guard', 10), own('spear', heads), own('archer', 12)));
      const s = count(castFor(h, 'awe', sentOf([numbered('priest', heads, 1), numbered('priest', 5, 2)])));
      expect(s, `singers of ${heads} fit on foot`).toBeLessThanOrEqual(MOST_ON_FOOT);
      expect(a, `a host of ${heads}`).toBeGreaterThanOrEqual(lastHost);
      expect(b, `a host with a company of ${heads}`).toBeGreaterThanOrEqual(lastBehind);
      expect(s, `singers of ${heads}`).toBeGreaterThanOrEqual(lastSingers);
      [lastHost, lastBehind, lastSingers] = [a, b, s];
    }
    for (let heads = 1; heads <= 16; heads++) {
      const n = count(castFor(h, 'trade', sentOf([folk(heads)])));
      expect(n, `traders of ${heads}`).toBeGreaterThanOrEqual(lastTown);
      lastTown = n;
    }
    // Within one cast, too: the company with more men has at least as many figures as the one with fewer.
    const c = host(own('spear', 7), own('spear', 30));
    expect(ofBand(c, 1).length).toBeGreaterThanOrEqual(ofBand(c, 0).length);
  });

  it('raises the divisor for every company at once when the column will not fit on foot, so the fuller of two never has fewer', () => {
    // Past thirty the whole column is counted again at a larger divisor: the total may step down (57 singers and a company of five are 30 figures, 58 are 20), but
    // it stays within thirty and each company keeps its place in the order of size.
    for (let heads = 40; heads <= 120; heads++) {
      const c = castFor(h, 'awe', sentOf([numbered('priest', heads, 1), numbered('priest', 5, 2)]));
      expect(c.figures.length, `singers of ${heads}`).toBeLessThanOrEqual(MOST_ON_FOOT);
      expect(ofBand(c, 0).length).toBeGreaterThanOrEqual(ofBand(c, 1).length);
      const d = host(own('spear', heads), own('guard', 16), own('archer', 3));
      expect(onFoot(d).length, `a host with a company of ${heads}`).toBeLessThanOrEqual(MOST_ON_FOOT);
      expect(ofBand(d, 0).length).toBeGreaterThanOrEqual(ofBand(d, 1).length);
      expect(ofBand(d, 1).length).toBeGreaterThanOrEqual(ofBand(d, 2).length);
    }
  });

  it('sends three elders when the way has no companies, and a trade party of four is one factor and three porters', () => {
    for (const way of ['awe', 'terms']) {
      const party = wayOf(h, way).party;
      const c = castOf(sentOf([folk(3)], true, []), party, h, 1, 3);
      expect(c.figures).toHaveLength(3);
      expect(c.figures.map((f) => f.role)).toEqual(['elder', 'elder', 'elder']);
      expect(c.figures.every((f) => f.unit === null && f.crew === null && f.rig === -1), way).toBe(true);
      expect(c.rigs).toHaveLength(0);
      expect(c.waits).toBe(party.waits);
      expect(c.pace).toBe(party.pace);
    }
    const trade = castFor(h, 'trade', sentOf([folk(4)]));
    expect(trade.figures.map((f) => f.role).sort()).toEqual(['factor', 'porter', 'porter', 'porter']);
    // The factor goes at the head of them, ahead of the porters (roles are named from the head back).
    expect((trade.figures.slice().sort((a, b) => a.back - b.back)[0] as CastFigure).role).toBe('factor');
    // Two bands of traders: the factors go together at the front, and the porters in a body behind.
    const more = castFor(h, 'trade', sentOf([folk(4), folk(4)]));
    expect(more.figures.filter((f) => f.role === 'factor')).toHaveLength(2);
    expect(more.figures.filter((f) => f.role === 'porter')).toHaveLength(6);
    expect(Math.max(...more.figures.filter((f) => f.role === 'factor').map((f) => f.back))).toBeLessThan(Math.min(...more.figures.filter((f) => f.role === 'porter').map((f) => f.back)));
    // Each band still has people from it in the column.
    for (const band of [0, 1]) expect(ofBand(more, band).length).toBeGreaterThan(0);
    // The builders and the scribes are what their ways say they are.
    expect(castFor(h, 'works', sentOf([folk(4)])).figures.map((f) => f.role)).toEqual(['builder', 'builder', 'builder', 'builder']);
    expect(castFor(h, 'learning', sentOf([folk(4)])).figures.map((f) => f.role)).toEqual(['scribe', 'scribe', 'scribe', 'scribe']);
    expect(castFor(h, 'bounty', sentOf([folk(4)])).figures.map((f) => f.role)).toEqual(['porter', 'porter', 'porter', 'porter']);
  });

  it('goes in the order the brief gives: guard, spear, shock, archer, skirmish, priest, envoy; its own before lent; carts at the tail', () => {
    const c = host(own('envoy', 8), own('priest', 8), own('skirmish', 8), own('archer', 8), own('shock', 8), own('spear', 8), own('guard', 8), lent('guard', 8, OTHER[h]), lent('archer', 8, OTHER[h]), own('cart', 6));
    const down = c.figures.filter((f) => f.crew === null).sort((a, b) => a.back - b.back);
    const seq: string[] = [];
    for (const f of down) {
      const tag = `${f.unit}${f.band >= 7 && f.band < 9 ? ' (lent)' : ''}`;
      if (seq[seq.length - 1] !== tag) seq.push(tag);
    }
    expect(seq).toEqual(['guard', 'spear', 'shock', 'archer', 'skirmish', 'priest', 'envoy', 'guard (lent)', 'archer (lent)']);
    const lastOnFoot = Math.max(...down.map((f) => f.back));
    for (const f of c.figures.filter((g) => g.crew !== null)) expect(f.back, 'a cart is at the tail').toBeGreaterThan(lastOnFoot);
    // A lent company wears its own people's gear and arms; the city's own wear the city's, and what its smiths know.
    for (const f of c.figures) {
      if (f.band >= 7 && f.band < 9) {
        expect(f.heritage).toBe(OTHER[h]);
        expect(f.arms).toEqual([]);
      } else {
        expect(f.heritage).toBe(h);
        expect(f.arms).toEqual(ARMS);
      }
    }
    // The head of the column is the front rank: the first figure is at the head, within a hand's breadth.
    expect(Math.min(...down.map((f) => f.back))).toBeGreaterThanOrEqual(-0.07);
    expect(Math.min(...down.map((f) => f.back))).toBeLessThanOrEqual(0.07);
  });

  it('walks abreast in ranks, a company to its own, with room between them and for a cart', () => {
    // Forty spearmen: ten figures, three abreast, in ranks of three, three, three and one, the short one centred.
    const forty = host(own('spear', 40));
    const rs = ranks(forty.figures);
    expect(rs.map((r) => r.length)).toEqual([3, 3, 3, 1]);
    for (let i = 1; i < rs.length; i++) expect(mean((rs[i] as CastFigure[]).map((f) => f.back)) - mean((rs[i - 1] as CastFigure[]).map((f) => f.back)), `rank ${i}`).toBeCloseTo(1.05, 0);
    for (const r of rs.slice(0, 3)) [-0.7, 0, 0.7].forEach((want, i) => expect((r.slice().sort((a, b) => a.side - b.side)[i] as CastFigure).side).toBeCloseTo(want, 0));
    expect(Math.abs((rs[3] as CastFigure[])[0]?.side ?? 9)).toBeLessThan(0.1);
    // Six on foot walk two abreast.
    expect(ranks(host(own('spear', 24)).figures).map((r) => r.length)).toEqual([2, 2, 2]);
    // Porters, whose loads reach out to the side, walk with their files 0.95 m apart.
    const porters = castFor(h, 'bounty', sentOf([folk(4), folk(4), folk(4), folk(4)]));
    for (const r of ranks(porters.figures).filter((x) => x.length === 2)) expect(Math.abs((r[0] as CastFigure).side - (r[1] as CastFigure).side)).toBeCloseTo(0.95, 0);
    // A company starts a new rank, and there is 0.6 m between one company and the next.
    const two = host(own('spear', 8), own('archer', 8));
    const [first, second] = ranks(two.figures).map((r) => mean(r.map((f) => f.back)));
    expect(ranks(two.figures)).toHaveLength(2);
    expect((second as number) - (first as number)).toBeCloseTo(1.65, 0);
    // A cart takes 4.6 m, and the first stands behind everyone on foot.
    const carts = host(own('spear', 8), own('cart', 6), own('cart', 6), own('cart', 6));
    expect(carts.rigs.map((r, i) => (i === 0 ? 0 : r.back - (carts.rigs[i - 1] as { back: number }).back)).slice(1)).toEqual([expect.closeTo(4.6, 9), expect.closeTo(4.6, 9)]);
    expect(Math.min(...carts.rigs.map((r) => r.back))).toBeGreaterThan(Math.max(...onFoot(carts).map((f) => f.back)));
    expect(carts.length).toBeGreaterThanOrEqual(Math.max(...carts.rigs.map((r) => r.back)));
  });

  it('carries how it was told to go: the way\'s pace, and what it does while it waits', () => {
    for (const def of HERITAGES[h].wayList) {
      const bands = def.party.from.kind === 'host' ? [own('spear', 8)] : def.party.from.kind === 'companies' ? [numbered(def.party.from.unit, 8, 1)] : [folk(4)];
      const c = castFor(h, def.id, sentOf(bands));
      expect([def.id, c.pace, c.waits]).toEqual([def.id, def.party.pace, def.party.waits]);
      expect(c.length, `${def.id}: head to last heel`).toBeGreaterThan(0);
      expect(c.length).toBeGreaterThanOrEqual(Math.max(...c.figures.map((f) => f.back)));
    }
    // Nobody going is an empty column.
    const empty = castFor(h, 'arms', sentOf([]));
    expect(empty).toMatchObject({ figures: [], rigs: [], length: 0 });
  });
});

describe('the roles a way names', () => {
  it('are all roles the figures know how to turn out, so that a misspelt one cannot quietly become an elder', () => {
    for (const heritage of HERITAGE_LIST) {
      for (const way of heritage.wayList) {
        for (const r of way.party.roles) expect(ROLE_IDS as readonly string[], `${heritage.id}: ${way.id} names ${r.role}`).toContain(r.role);
        // A host has no roles; every other party has them, and their shares make the whole party.
        if (way.party.from.kind === 'host') expect(way.party.roles, `${heritage.id}: ${way.id}`).toEqual([]);
        else expect(way.party.roles.reduce((n, r) => n + r.share, 0), `${heritage.id}: ${way.id}`).toBeCloseTo(1, 12);
      }
    }
  });

  it('are every one turned out by a cast of every way, and a bare party is elders', () => {
    for (const heritage of HERITAGE_LIST) {
      for (const way of heritage.wayList) {
        const bands = way.party.from.kind === 'host' ? [own('spear', 8)] : [folk(16)];
        for (const f of castOf(sentOf(bands), way.party, heritage.id, 1, 1).figures) if (f.unit === null) expect(ROLE_IDS as readonly string[]).toContain(f.role);
        if (way.party.from.kind !== 'host') for (const f of castOf(sentOf([folk(3)], true, []), way.party, heritage.id, 1, 1).figures) expect(ROLE_IDS as readonly string[]).toContain(f.role);
      }
    }
  });
});

// ---------------------------------------------------------------------------- the road

describe.each(HERITAGE_IDS)('the road out of the %s city', (id) => {
  const map = HERITAGES[id].map;
  const path = marchPath(map);
  const at = (s: number): { x: number; z: number; hx: number; hz: number } => {
    const o = { x: 0, z: 0, hx: 0, hz: 0 };
    along(path, s, o);
    return o;
  };

  it('is the main street run backwards, from its town end to the valley\'s edge', () => {
    const main = map.roads[0]?.pts ?? [];
    expect(path.pts).toEqual([...main].reverse());
    expect(at(0).x).toBeCloseTo((path.pts[0] as readonly number[])[0] as number, 9);
    expect(path.end).toBeGreaterThan(path.gate);
    expect(path.gate).toBeGreaterThan(0);
  });

  it('has its gate at the wall\'s outer face, where the road crosses it', () => {
    const wall = map.plots.find((p) => p.kind === 'wall');
    if (!wall) throw new Error('no wall');
    // The two faces of the wall, where the road meets them: the outer is the one nearer the valley's edge.
    const faces = [wall.cx - wall.w / 2, wall.cx + wall.w / 2].map((lx) => plotToWorld(wall, lx, wall.gateZ ?? wall.cz));
    const edge = path.pts[path.pts.length - 1] as readonly number[];
    faces.sort((a, b) => Math.hypot(a[0] - (edge[0] as number), a[1] - (edge[1] as number)) - Math.hypot(b[0] - (edge[0] as number), b[1] - (edge[1] as number)));
    const [outer, inner] = faces as [[number, number], [number, number]];
    const g = at(path.gate);
    // Along the road at the gate, the outer face is no further than a hand's breadth off, and the inner a wall's thickness back.
    expect((outer[0] as number - g.x) * g.hx + (outer[1] as number - g.z) * g.hz).toBeCloseTo(0, 6);
    expect((outer[0] as number - (inner[0] as number)) * g.hx + (outer[1] as number - (inner[1] as number)) * g.hz).toBeCloseTo(wall.w, 6);
    // And it is on the road there, so not off in the fields: the road's own line passes through the point.
    expect(map.roadness(g.x, g.z)).toBeLessThan(1);
    // Before the gate is inside the town, and after it is out in the valley.
    expect(at(path.gate - 1).x).toBeLessThan(g.x);
    expect(at(path.gate + 1).x).toBeGreaterThan(g.x);
  });

  it('has its end on the slab\'s edge, and everything before it on the slab', () => {
    const S = map.slab;
    const e = at(path.end);
    const on = [Math.abs(e.x - S.x0), Math.abs(e.x - S.x1), Math.abs(e.z - S.z0), Math.abs(e.z - S.z1)];
    expect(Math.min(...on), 'the end is on one of the slab\'s four edges').toBeLessThan(1e-6);
    const inside = (p: { x: number; z: number }): boolean => p.x >= S.x0 - 1e-6 && p.x <= S.x1 + 1e-6 && p.z >= S.z0 - 1e-6 && p.z <= S.z1 + 1e-6;
    for (let s = path.gate; s <= path.end; s += 0.5) expect(inside(at(s)), `${s} m along`).toBe(true);
    expect(at(path.end - 0.5)).toSatisfy((p: { x: number; z: number }) => Math.min(Math.abs(p.x - S.x1), Math.abs(p.x - S.x0), Math.abs(p.z - S.z0), Math.abs(p.z - S.z1)) > 1e-6);
    // The road runs on, straight, past its end and before its start.
    expect(at(path.end + 10).x).toBeGreaterThan(e.x - 1e-9);
  });

  it('is walked at the pace of the way: a stand until 0.6 s, a quarter second\'s lift, and then the pace', () => {
    expect(STEP_OFF).toBeCloseTo(0.6, 12);
    for (const pace of [1.8, 2.0, 2.2, 2.4]) {
      expect(covered(0, pace)).toBe(0);
      expect(covered(0.6, pace)).toBe(0);
      expect(covered(5, pace)).toBeCloseTo(pace * 4.2, 9);
      expect(covered(1.0, pace)).toBeCloseTo(pace * 0.2, 9);
      // Never going backwards, and never faster than the pace.
      let last = 0;
      for (let t = 0; t <= 8; t += 0.05) {
        const c = covered(t, pace);
        expect(c).toBeGreaterThanOrEqual(last - 1e-12);
        expect(c - last).toBeLessThanOrEqual(pace * 0.05 + 1e-9);
        last = c;
      }
    }
    // The host's pace, five seconds in: the head is 9.24 m out.
    expect(covered(5, wayOf(id, 'arms').party.pace)).toBeCloseTo(9.24, 9);
  });
});

// ---------------------------------------------------------------------------- the march

/** The nearest point of the path to a point, in metres along it. */
function metresAlong(path: MarchPath, x: number, z: number): number {
  let best = 0, bestD = Infinity, s0 = 0;
  for (let i = 0; i + 1 < path.pts.length; i++) {
    const [ax, az] = path.pts[i] as readonly [number, number], [bx, bz] = path.pts[i + 1] as readonly [number, number];
    const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz);
    const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (len * len)));
    const d = Math.hypot(ax + dx * t - x, az + dz * t - z);
    if (d < bestD) [best, bestD] = [s0 + t * len, d];
    s0 += len;
  }
  return best;
}

const walkers = (m: MarchOut): Soldier[] => m['band'].soldiers;
const wagons = (m: MarchOut): Cart[] => m['carts'];

/** Everything the march puts anywhere, to compare one march with another. */
function picture(m: MarchOut): number[][] {
  return [
    ...walkers(m).map((s) => [s.x, s.y, s.z, s.yaw, s.visible ? 1 : 0, s.stride]),
    ...wagons(m).map((c) => [c.x, c.y, c.z, c.yaw, c.visible ? 1 : 0, c.rolled]),
  ];
}
/** Only where everyone is. */
const places = (m: MarchOut): number[][] => [...walkers(m).map((s) => [s.x, s.y, s.z]), ...wagons(m).map((c) => [c.x, c.y, c.z])];

/** Who goes in each way, as a city that had everything would send them: the party of a way, and what makes it. */
function partyOf(h: Heritage, way: string): Sent {
  const p = wayOf(h.id, way).party;
  if (p.from.kind === 'host') return sentOf([own('spear', 16), own('guard', 12), own('archer', 10), own('shock', 12), own('cart', 6), own('cart', 4), lent('spear', 12, OTHER[h.id])]);
  if (p.from.kind === 'companies') return sentOf([numbered(p.from.unit, 12, 1), numbered(p.from.unit, 9, 2), numbered(p.from.unit, 6, 3)]);
  return sentOf([folk(4), ...p.more.slice(0, 3).map((): SentBand => ({ unit: null, heads: 4, by: { kind: 'tech', tech: 'plough' } }))]);
}

describe.each(HERITAGE_IDS)('the party setting out of the %s city', (id) => {
  const h = HERITAGES[id];
  const map = h.map;
  const path = marchPath(map);
  const make = (sent: Sent, way: string, ahead?: number, seed = 1, round = 3): { m: MarchOut; cast: Cast } => {
    const cast = castFor(id, way, sent, seed, round);
    return { m: new MarchOut(cast, path, map, PARTY_KITS, KITS[id].dress, SIDE_COLOURS[0], ahead), cast };
  };
  /** The figure at the head of the column: the first on foot. */
  const headOf = (m: MarchOut, cast: Cast): Soldier => {
    const first = cast.figures.map((f, i) => ({ f, i })).filter(({ f }) => f.crew === null).sort((a, b) => a.f.back - b.f.back)[0];
    if (!first) throw new Error('nobody on foot');
    return walkers(m)[first.i] as Soldier;
  };

  /** Everyone on foot stands on the ground, every cart's wheels on it, and whoever rides stands on his cart. */
  const onGround = (m: MarchOut, cast: Cast): void => {
    walkers(m).forEach((w, i) => {
      const f = cast.figures[i] as CastFigure;
      if (f.crew === null) expect(w.y, `${f.unit ?? f.role} on foot`).toBeCloseTo(map.heightAt(w.x, w.z), 9);
      else expect(w.y, `${f.crew} aboard`).toBeGreaterThan((wagons(m)[f.rig] as Cart).y);
    });
    for (const c of wagons(m)) expect(c.y).toBeCloseTo(map.heightAt(c.x, c.z), 9);
  };

  it.each(h.wayList.map((w) => w.id))('marches by %s as the clock says, and no other way', (way) => {
    const { m, cast } = make(partyOf(h, way), way);
    const pace = wayOf(id, way).party.pace, head = headOf(m, cast);
    const s = (x: Soldier): number => metresAlong(path, x.x, x.z);

    expect(m.time).toBe(0);
    expect(m.gone).toBe(false);
    expect(m.group.children.length).toBeGreaterThan(0);
    // The head of the column stands in the gate's mouth at the start, and the weight is on the ground, wherever they stand.
    m.seek(0);
    expect(Math.abs(s(head) - (path.gate + MUSTER_AHEAD))).toBeLessThan(0.2);
    onGround(m, cast);
    expect(walkers(m).every((w) => w.visible)).toBe(true);
    // Nobody is out of the gate before 0.6 s.
    m.seek(0.6);
    expect(Math.abs(s(head) - path.gate)).toBeLessThan(0.2);

    // Five seconds in the hold ends: the head has walked what the clock says it has.
    m.seek(5);
    expect(m.time).toBe(5);
    expect(Math.abs(s(head) - (path.gate + MUSTER_AHEAD + covered(5, pace)))).toBeLessThan(0.2);
    expect(s(head) - path.gate).toBeCloseTo(pace * 4.2, 0);
    onGround(m, cast);
    expect(m.gone, 'the head is not yet at the valley\'s edge').toBe(false);
    // They are walking: every figure on foot has gone some way in his stride.
    for (const w of walkers(m)) if (w.visible && w.clip === 'march') expect(w.stride).toBeGreaterThan(pace * 3);

    // A minute on, they have walked out of the valley.
    m.seek(60);
    expect(m.gone).toBe(true);
    expect(walkers(m).every((w) => !w.visible)).toBe(true);
    expect(wagons(m).every((c) => !c.visible)).toBe(true);

    // The same moment is the same picture, whichever way it was come to.
    m.seek(3);
    const fresh = make(partyOf(h, way), way).m;
    fresh.seek(3);
    expect(picture(m)).toEqual(picture(fresh));
    expect(m.gone).toBe(false);
    m.dispose();
    fresh.dispose();
  }, 60_000);

  it.each(h.wayList.map((w) => w.id))('steps by %s in sixtieths of a second to where the clock puts it', (way) => {
    const stepped = make(partyOf(h, way), way).m, jumped = make(partyOf(h, way), way).m;
    for (let i = 0; i < 60; i++) stepped.update(0.05);
    jumped.seek(3);
    expect(stepped.time).toBeCloseTo(3, 9);
    const a = places(stepped), b = places(jumped);
    expect(a).toHaveLength(b.length);
    a.forEach((p, i) => p.forEach((v, k) => expect(v, `figure ${i} coordinate ${k}`).toBeCloseTo((b[i] as number[])[k] as number, 9)));
    // It runs on from there by the same rule, and update(0) moves nobody.
    const before = places(stepped);
    stepped.update(0);
    expect(places(stepped)).toEqual(before);
    stepped.dispose();
    jumped.dispose();
  }, 60_000);

  it('stands a muster the further out of the gate by what it is told, and looks at the road outside it', () => {
    const sent = partyOf(h, 'arms');
    const a = make(sent, 'arms').m, b = make(sent, 'arms', 10).m;
    a.seek(2);
    b.seek(2);
    const pa = places(a), pb = places(b);
    pa.forEach((p, i) => expect(metresAlong(path, (pb[i] as number[])[0] as number, (pb[i] as number[])[2] as number) - metresAlong(path, p[0] as number, p[2] as number)).toBeCloseTo(10, 0));
    const point = { x: 0, z: 0 };
    a.focus(point);
    const out = { x: 0, z: 0, hx: 0, hz: 0 };
    along(path, path.gate + 3.5, out);
    expect(point).toEqual({ x: out.x, z: out.z });
    a.dispose();
    b.dispose();
  }, 60_000);

  it('can be taken down twice, and builds again from the same cast the same', () => {
    const { m, cast } = make(partyOf(h, 'arms'), 'arms');
    m.seek(1.7);
    const was = picture(m);
    expect(() => {
      m.dispose();
      m.dispose();
    }).not.toThrow();
    const again = new MarchOut(cast, path, map, PARTY_KITS, KITS[id].dress, SIDE_COLOURS[0]);
    again.seek(1.7);
    expect(picture(again)).toEqual(was);
    again.dispose();
  }, 60_000);

  it('marches what a city really sends: the forecast\'s party for each way, as the scene would build it', () => {
    const marched: string[] = [];
    // Every way a fresh city can be asked about; the ones with companies get them from a city that has played on.
    const played = scriptedPlayer(h, 1, { way: 'arms', most: 14, stopAtEpoch: false }).city;
    for (const def of h.wayList) {
      const city = def.party.from.kind === 'host' ? played : open(new City(h, City.found(h, 1)), def.id);
      const f = city.forecast(def.id);
      if (f.sent.bands.length === 0) continue;
      const cast = castOf(f.sent, def.party, id, 1, 5);
      expect(cast.figures.length, def.id).toBeGreaterThan(0);
      for (const fig of cast.figures) if (fig.unit === null) expect(ROLE_IDS as readonly string[]).toContain(fig.role);
      const m = new MarchOut(cast, path, map, PARTY_KITS, KITS[id].dress, SIDE_COLOURS[0]);
      m.seek(0);
      m.seek(5);
      expect(m.gone).toBe(false);
      m.seek(60);
      expect(m.gone).toBe(true);
      m.dispose();
      marched.push(def.id);
    }
    // At least the host, the way's bare parties and every party of townsfolk went.
    expect(marched).toEqual(expect.arrayContaining(['arms', 'awe', 'terms', 'bounty', 'trade']));
  }, 60_000);
});
