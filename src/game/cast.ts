import { contestRoll, type Sent, type SentBand } from '../core/contest';
import type { HeritageId } from '../data/heritage';
import type { TechId } from '../data/techs';
import { BASE_STATS, type UnitId } from '../data/units';
import type { PartyDef } from '../data/ways';

/**
 * Who stands where in the column a city sends out of its gate: the cast of
 * the setting-out (one-engagement brief, section 8.2).
 *
 * Pure: no three.js, no window, no game. Everything comes from who was sent,
 * how the way turns its party out, and the contest's seed and round, so the
 * same contest always musters the same column and a reload shows it again.
 * Nothing here knows or could know how the day went: `Sent` is drawn up before
 * any roll is read.
 *
 * Distances are along the march: `back` is metres behind the head of the
 * column, `side` metres to the right of the line it walks.
 */

export interface CastFigure {
  /** Index into `sent.bands`. */
  band: number;
  unit: UnitId | null;
  /** How a townsman is turned out (a RoleId), or null for a soldier, a singer or a herald. */
  role: string | null;
  /** Whose gear. */
  heritage: HeritageId;
  arms: readonly TechId[];
  /** Aboard a war cart: which of the two. */
  crew: 'driver' | 'fighter' | null;
  /** The cart he rides, or -1. */
  rig: number;
  /** Metres behind the head of the column. */
  back: number;
  /** Metres to the right of its line. */
  side: number;
  pick: number;
  phase: number;
}

/** A war cart in the column. */
export interface CastRig {
  heritage: HeritageId;
  /** Where the cart's own origin (its team) is, in metres behind the head. */
  back: number;
  phase: number;
}

export interface Cast {
  pace: number;
  waits: 'stand' | 'chant' | 'talk';
  /** Head to last heel, metres. */
  length: number;
  figures: CastFigure[];
  rigs: CastRig[];
}

/** Figures on foot at most. */
export const MOST_ON_FOOT = 30;
/** War carts at most: further ones are not drawn. */
export const MOST_CARTS = 3;
/** Figures on foot at least, when there are heads enough. */
const LEAST_ON_FOOT = 3;
/** Heads to a figure: of a company of the host, and of a way's own companies. Townsfolk are one a head. */
const HOST_HEADS = 4, VOICE_HEADS = 2, TOWN_HEADS = 1;
/** Metres between files, and for a party with porters among it, whose loads reach out to the side. */
const FILES = 0.7, FILES_LADEN = 0.95;
/** Metres between ranks, and the gap more between one company and the next. */
const RANK = 1.05, BETWEEN = 0.6;
/** Metres of the column a cart and its team take, and how far its origin (the team) is behind its front. */
const CART_ROOM = 4.6, CART_NOSE = 1.6;
/** The most a figure stands off its mark, either way. */
const JITTER = 0.07;
/** Behind the last heel's mark: half a stride. */
const HEEL = 0.3;
/** The contest roll the cast draws from: 0 to 3 and 15 are in use (`src/core/contest.ts`). */
const CAST_ROLL = 32;
/** Rigs draw from forks past every figure's. */
const RIG_FORK = 1000;

/** Order from the head of the column. Townsfolk come after every company; carts are at the tail. */
const ORDER: readonly UnitId[] = ['guard', 'spear', 'shock', 'archer', 'skirmish', 'priest', 'envoy'];

const isCart = (unit: UnitId | null): unit is UnitId => unit !== null && (BASE_STATS[unit]?.crew ?? 1) > 1;

/** One company or one role of townsfolk: what starts a new rank in the column. */
interface Group {
  /** Its place in the order from the head. */
  key: number;
  members: { band: number; unit: UnitId | null; role: string | null; heritage: HeritageId; arms: readonly TechId[] }[];
}

/**
 * Who stands where in the column. The same arguments always give the same
 * cast. Nothing in them holds a result.
 *
 * @param heritage the city's own people: its companies' gear, and its townsfolk's.
 */
export function castOf(sent: Sent, party: PartyDef, heritage: HeritageId, seed: number, round: number): Cast {
  const bands = sent.bands;
  const roles = party.roles.length > 0 ? party.roles : [{ role: 'elder', share: 1 }];
  const own = (b: SentBand): boolean => b.ally === undefined;
  const gearOf = (b: SentBand): HeritageId => (own(b) ? heritage : b.heritage ?? heritage);
  const armsOf = (b: SentBand): readonly TechId[] => (own(b) ? sent.arms : b.arms ?? []);

  // Rule 4: a cart company is one cart, with its driver and its fighter; the first three only.
  const carts: number[] = [];
  bands.forEach((b, i) => {
    if (isCart(b.unit) && b.heads >= 1 && carts.length < MOST_CARTS) carts.push(i);
  });
  const onFoot = bands.map((b, i) => ({ b, i })).filter(({ b }) => b.heads >= 1 && !isCart(b.unit));
  const headsOnFoot = onFoot.reduce((n, { b }) => n + Math.floor(b.heads), 0);

  // Rules 1 to 3: a figure for so many heads, at least one a company, never more than its heads, thirty at most.
  const base = party.from.kind === 'host' ? HOST_HEADS : party.from.kind === 'companies' ? VOICE_HEADS : TOWN_HEADS;
  const divisorOf = (b: SentBand, raise: number): number => (b.unit === null ? TOWN_HEADS : base) + raise;
  const sized = (raise: number): number[] => onFoot.map(({ b }) => Math.min(Math.floor(b.heads), Math.max(1, Math.floor(b.heads / divisorOf(b, raise)))));
  let raise = 0;
  let counts = sized(0);
  while (counts.reduce((n, c) => n + c, 0) > MOST_ON_FOOT && raise < 1000) counts = sized(++raise);

  // Rule 5: at least three on foot, as far as the heads on foot allow it (a host of two men is two figures): the fullest companies take the extra.
  let total = counts.reduce((n, c) => n + c, 0);
  const least = Math.min(LEAST_ON_FOOT, headsOnFoot);
  if (total < least) {
    const fullest = onFoot.map((_, k) => k).sort((a, z) => (onFoot[z] as { b: SentBand }).b.heads - (onFoot[a] as { b: SentBand }).b.heads || a - z);
    while (total < least) {
      const k = fullest.find((j) => (counts[j] as number) < Math.floor((onFoot[j] as { b: SentBand }).b.heads));
      if (k === undefined) break;
      counts[k] = (counts[k] as number) + 1;
      total++;
    }
  }

  // Rule 6: the order from the head. The city's own companies by kind, then the lent ones by kind; then townsfolk by role.
  const groups: Group[] = [];
  const town = new Map<number, Group>();
  onFoot.forEach(({ b, i }, k) => {
    const n = counts[k] as number;
    if (b.unit === null) {
      // Townsfolk: each role takes its share of the band, the last role the rest; each role walks together.
      let left = n;
      roles.forEach((r, j) => {
        const take = j === roles.length - 1 ? left : Math.min(left, Math.round(r.share * n));
        left -= take;
        let g = town.get(j);
        if (!g) {
          g = { key: ORDER.length * 2 + j, members: [] };
          town.set(j, g);
          groups.push(g);
        }
        for (let m = 0; m < take; m++) g.members.push({ band: i, unit: null, role: r.role, heritage, arms: sent.arms });
      });
      return;
    }
    const kind = ORDER.indexOf(b.unit);
    groups.push({
      key: (own(b) ? 0 : ORDER.length) + (kind < 0 ? ORDER.length - 1 : kind),
      members: Array.from({ length: n }, () => ({ band: i, unit: b.unit, role: null, heritage: gearOf(b), arms: armsOf(b) })),
    });
  });
  // A stable sort: two companies of a kind keep the order core found them in.
  const ordered = groups.map((g, n) => ({ g, n })).sort((a, z) => a.g.key - z.g.key || a.n - z.n).map(({ g }) => g);

  // Rule 7: ranks across the road, a company to its own ranks, the short last rank centred.
  const walking = ordered.reduce((n, g) => n + g.members.length, 0);
  const abreast = walking < 7 ? 2 : party.abreast;
  const files = party.roles.some((r) => r.role === 'porter') ? FILES_LADEN : FILES;
  const rng = contestRoll(seed, round, CAST_ROLL);
  const figures: CastFigure[] = [];
  /** The mark of the rank last placed, and the column's last heel so far. */
  let lastMark = -1;
  let end = 0;
  for (const g of ordered) {
    if (g.members.length === 0) continue;
    const front = lastMark < 0 ? 0 : lastMark + RANK + BETWEEN;
    g.members.forEach((m, k) => {
      const rank = Math.floor(k / abreast), at = k % abreast;
      const inRank = Math.min(abreast, g.members.length - rank * abreast);
      const draw = rng.fork(figures.length);
      const mark = front + rank * RANK;
      const back = mark + draw.range(-JITTER, JITTER);
      const side = (at - (inRank - 1) / 2) * files + draw.range(-JITTER, JITTER);
      figures.push({ ...m, crew: null, rig: -1, back, side, pick: draw.next(), phase: draw.next() });
      lastMark = Math.max(lastMark, mark);
      end = Math.max(end, mark + HEEL);
    });
  }

  // Carts at the tail, each with its crew aboard: a cart's room runs from its team's nose to a little behind its car.
  const rigs: CastRig[] = [];
  let room = lastMark < 0 ? 0 : lastMark + RANK + BETWEEN;
  for (const i of carts) {
    const b = bands[i] as SentBand;
    const rig = rigs.length;
    const back = room + CART_NOSE;
    rigs.push({ heritage: gearOf(b), back, phase: rng.fork(RIG_FORK + rig).next() });
    const crew: ('driver' | 'fighter')[] = b.heads >= 2 ? ['driver', 'fighter'] : ['driver'];
    for (const c of crew) {
      const draw = rng.fork(figures.length);
      figures.push({ band: i, unit: b.unit, role: null, heritage: gearOf(b), arms: armsOf(b), crew: c, rig, back, side: 0, pick: draw.next(), phase: draw.next() });
    }
    room += CART_ROOM;
    end = room;
  }

  return { pace: party.pace, waits: party.waits, length: figures.length === 0 ? 0 : end, figures, rigs };
}
