import type { Goal } from '../core/goals';
import type { BuildingDef, BuildingId, LegendId, LevelDef, PlotKind } from './buildings';
import type { CardDef } from './cards/types';
import { epochDef } from './epochs';
import { GROUND, PAIRING_IDS, type PairingId, type Under } from './ground';
import type { MapDef } from './map';
import type { MatterDef, Things } from './matters';
import { QUARTER_IDS, QUARTERS, type QuarterId, type QuarterWords } from './quarters';
import { RESOURCE_INFO, type ResourceId } from './resources';
import type { Perk, TechDef, TechId, TreeId } from './techs';
import type { BandDef, RegionDef, RivalDef } from './rivals';
import type { FoeDef, UnitDef, UnitId } from './units';
import { COMMON_WAYS, defineWays, type Has, type WayDef, type WayPatch } from './ways';
import type { WorkId, WorkInfo } from './works';

/**
 * A heritage: the people whose city this is. It is chosen at the founding and
 * fixed for the campaign. It decides what the city is built of, what it looks
 * like in every age and what it is able to learn.
 *
 * A heritage is content, not code. Everything that differs between two
 * heritages is in a pack: the tables under heritages/<id>/ and the recipes
 * under kit/<id>/. The simulation, the scene and the interface are handed a
 * Heritage and ask it for whatever they need; none of them knows which one is
 * in play.
 */
export const HERITAGE_IDS = ['two-rivers', 'aegean'] as const;
export type HeritageId = (typeof HERITAGE_IDS)[number];

/** Every kind of footing, each of which every people has words for. A record, so that a new kind cannot be left out. */
const UNDERS: Readonly<Record<Under, true>> = { deck: true, yard: true };

/** What a pack supplies. */
export interface HeritagePack {
  id: HeritageId;
  name: string;
  /** What its people are called: "the people of …". */
  people: string;
  /** The history it follows. */
  follows: string;
  /** Two sentences for the founding screen. */
  blurb: string;
  /** What sets it apart, a line each. */
  facts: { ground: string; builtOf: string; roofs: string; monument: string; leans: string };
  /** The field in which it has a sixth discovery in every tier. */
  favoured: TreeId;
  map: MapDef;
  /** What each kind of ground is on its map. */
  grounds: Readonly<Record<PlotKind, { name: string; blurb: string }>>;
  /** What it calls the goods, where that is not what everyone calls them. */
  resources?: Partial<Record<ResourceId, { name: string; blurb: string }>>;
  /** All ten lineages, and its legends. */
  buildings: readonly BuildingDef[];
  /** What it calls its quarters. Every QuarterId, with one name a rank. */
  quarters: Readonly<Record<QuarterId, QuarterWords>>;
  /** What it calls the pairings that have a name. */
  pairings: Readonly<Record<PairingId, { name: string; words: string }>>;
  /** What a building stands on where the ground will not do, each as one sentence. */
  standing: Readonly<Record<Under, string>>;
  techs: readonly TechDef[];
  /** Two perks for every tier of every tree, by `tree:tier`. */
  mastery: Readonly<Record<string, readonly [Perk, Perk]>>;
  works: Readonly<Record<WorkId, WorkInfo>>;
  cards: readonly CardDef[];
  goals: readonly Goal[];
  /** All six kinds of company, in its own arms. */
  units: readonly UnitDef[];
  /** The hosts it may have to face, weakest first. */
  foes: readonly FoeDef[];
  /** The country round its home: the rival cities and the bands in it. Each is also one of the foes. */
  region: RegionDef;
  /** What it quarrels with its neighbours over. */
  matters: readonly MatterDef[];
  /** What each neighbour sets against the city in each aspect, by foe id. */
  things: Readonly<Record<string, Things>>;
  /** What it changes in the common ways of meeting a neighbour, and any ways of its own. */
  ways?: readonly WayPatch[];
  /** How the city looks in each epoch it can reach, by epoch. */
  looks: Readonly<Record<number, string>>;
}

export class Heritage {
  readonly id: HeritageId;
  readonly name: string;
  readonly people: string;
  readonly follows: string;
  readonly blurb: string;
  readonly facts: HeritagePack['facts'];
  readonly favoured: TreeId;
  readonly map: MapDef;
  readonly grounds: HeritagePack['grounds'];
  readonly resources: Readonly<Record<ResourceId, { name: string; blurb: string }>>;
  /** By id. Only this heritage's own buildings are here. */
  readonly buildings: Readonly<Record<string, BuildingDef>>;
  readonly buildingIds: readonly BuildingId[];
  readonly legendIds: readonly LegendId[];
  /** What it calls its quarters. Every QuarterId, with one name a rank. */
  readonly quarters: HeritagePack['quarters'];
  /** What it calls the pairings that have a name. */
  readonly pairings: HeritagePack['pairings'];
  /** What a building stands on where the ground will not do, each as one sentence. */
  readonly standing: HeritagePack['standing'];
  /** By id. */
  readonly techs: Readonly<Record<TechId, TechDef>>;
  /** Every discovery, in the order the trees list them. */
  readonly techList: readonly TechDef[];
  /** The highest tier that has any discoveries in it. */
  readonly lastTier: number;
  readonly mastery: Readonly<Record<string, readonly [Perk, Perk]>>;
  readonly works: Readonly<Record<WorkId, WorkInfo>>;
  readonly workIds: readonly WorkId[];
  readonly cards: Readonly<Record<string, CardDef | undefined>>;
  readonly cardList: readonly CardDef[];
  readonly goals: readonly Goal[];
  /** By kind. */
  readonly units: Readonly<Record<UnitId, UnitDef>>;
  readonly unitList: readonly UnitDef[];
  readonly foes: Readonly<Record<string, FoeDef | undefined>>;
  readonly foeList: readonly FoeDef[];
  readonly region: RegionDef;
  /** The rival cities, by id (which is also the id of the host each sends) and in the order they are met. */
  readonly rivals: Readonly<Record<string, RivalDef | undefined>>;
  readonly rivalList: readonly RivalDef[];
  /** The neighbours with no city, by id (which is also the id of the host each sends) and in the order they are met. */
  readonly bands: Readonly<Record<string, BandDef | undefined>>;
  readonly bandList: readonly BandDef[];
  /** What a contest can be about, by id, and in the pack's order. */
  readonly matters: Readonly<Record<string, MatterDef | undefined>>;
  readonly matterList: readonly MatterDef[];
  /** What each neighbour sets against the city, by foe id. Every foe has its things. */
  readonly things: Readonly<Record<string, Things>>;
  /** The ways of meeting a neighbour, by id, and in the order the choosing screen lists them. */
  readonly ways: Readonly<Record<string, WayDef | undefined>>;
  readonly wayList: readonly WayDef[];
  private readonly looks: Readonly<Record<number, string>>;
  private readonly gates = new Map<string, TechId>();

  constructor(pack: HeritagePack) {
    this.id = pack.id;
    this.name = pack.name;
    this.people = pack.people;
    this.follows = pack.follows;
    this.blurb = pack.blurb;
    this.facts = pack.facts;
    this.favoured = pack.favoured;
    this.map = pack.map;
    this.grounds = pack.grounds;
    this.resources = { ...RESOURCE_INFO, ...pack.resources };
    this.buildings = Object.fromEntries(pack.buildings.map((b) => [b.id, b]));
    this.buildingIds = pack.buildings.map((b) => b.id);
    this.legendIds = pack.buildings.filter((b) => b.legend).map((b) => b.id as LegendId);
    this.quarters = pack.quarters;
    this.pairings = pack.pairings;
    this.standing = pack.standing;
    this.techs = Object.fromEntries(pack.techs.map((t) => [t.id, t]));
    this.techList = pack.techs;
    this.lastTier = pack.techs.reduce((best, t) => Math.max(best, t.tier), 1);
    this.mastery = pack.mastery;
    this.works = pack.works;
    this.workIds = Object.keys(pack.works);
    this.cards = Object.fromEntries(pack.cards.map((c) => [c.id, c]));
    this.cardList = pack.cards;
    this.goals = pack.goals;
    this.units = Object.fromEntries(pack.units.map((u) => [u.id, u])) as Record<UnitId, UnitDef>;
    this.unitList = pack.units;
    this.foes = Object.fromEntries(pack.foes.map((f) => [f.id, f]));
    this.foeList = pack.foes;
    this.region = pack.region;
    this.rivalList = pack.region.rivals;
    this.rivals = Object.fromEntries(pack.region.rivals.map((r) => [r.id, r]));
    for (const r of pack.region.rivals) if (!this.foes[r.id]) throw new Error(`Rival ${r.id} of ${pack.id} has no host.`);
    this.bandList = pack.region.bands;
    this.bands = Object.fromEntries(pack.region.bands.map((b) => [b.id, b]));
    for (const b of pack.region.bands) if (!this.foes[b.id]) throw new Error(`Band ${b.id} of ${pack.id} has no host.`);
    this.matterList = pack.matters;
    this.matters = Object.fromEntries(pack.matters.map((m) => [m.id, m]));
    this.things = pack.things;
    // Every foe is a neighbour, a city or a band, and has something to set against the city.
    for (const f of pack.foes) {
      if (!this.rivals[f.id] && !this.bands[f.id]) throw new Error(`Foe ${f.id} of ${pack.id} is neither a rival city nor a band.`);
      if (!Object.hasOwn(pack.things, f.id)) throw new Error(`Foe ${f.id} of ${pack.id} has no things.`);
    }
    this.wayList = defineWays(COMMON_WAYS, pack.ways);
    this.ways = Object.fromEntries(this.wayList.map((w) => [w.id, w]));
    // Every way asks only for things the people has, and every neighbour can be moved by song and by talk.
    for (const w of this.wayList) {
      const asks: Has[] = [...w.opens, ...(w.needs?.has ?? []), ...w.party.more];
      if (w.party.from.kind === 'companies') asks.push({ unit: w.party.from.unit });
      for (const h of asks) if (!this.knowsOf(h)) throw new Error(`The way ${w.id} of ${pack.id} asks for ${JSON.stringify(h)}, which it does not have.`);
    }
    for (const f of pack.foes) if (f.faith === undefined || f.order === undefined) throw new Error(`Foe ${f.id} of ${pack.id} has no faith or no order.`);
    // Every building is at home on its own ground, every quarter has a name for each rank, and every pairing and every kind of footing has its words.
    for (const b of pack.buildings) if (GROUND[b.id][b.kind] !== 1) throw new Error(`Building ${b.id} of ${pack.id} is not at home on its own ground, ${b.kind}.`);
    for (const q of QUARTER_IDS) {
      const ranks = Object.hasOwn(pack.quarters, q) ? pack.quarters[q].ranks.length : 0;
      if (ranks !== QUARTERS[q].length) throw new Error(`The ${q} quarter of ${pack.id} has ${ranks} names for ${QUARTERS[q].length} ranks.`);
    }
    for (const id of PAIRING_IDS) if (!Object.hasOwn(pack.pairings, id)) throw new Error(`The pairing ${id} of ${pack.id} has no words.`);
    for (const u of Object.keys(UNDERS)) if (!Object.hasOwn(pack.standing, u)) throw new Error(`What a building stands on, ${u}, has no words in ${pack.id}.`);
    this.looks = pack.looks;
    for (const t of pack.techs) for (const [building, level] of t.unlocks ?? []) this.gates.set(`${building}:${level}`, t.id);
  }

  /** Is this one of the heritage's buildings? */
  has(id: unknown): id is BuildingId {
    return typeof id === 'string' && Object.hasOwn(this.buildings, id);
  }

  /** The definition of a building at a level (1-based), or undefined past the last. */
  level(id: BuildingId, level: number): LevelDef | undefined {
    return this.buildings[id]?.levels[level - 1];
  }

  maxLevel(id: BuildingId): number {
    return this.buildings[id]?.levels.length ?? 0;
  }

  /** Buildings that may be founded on a plot of this kind: those at home on it first, then the rest, each in the pack's order. */
  buildingsFor(kind: PlotKind): BuildingId[] {
    const may = this.buildingIds.filter((id) => this.standsOn(id, kind));
    const home = (id: BuildingId): boolean => (this.buildings[id] as BuildingDef).kind === kind;
    return [...may.filter(home), ...may.filter((id) => !home(id))];
  }

  /** May this building be founded on this kind of ground? */
  standsOn(id: BuildingId, kind: PlotKind): boolean {
    return this.has(id) && typeof GROUND[id][kind] === 'number';
  }

  /** The share of its home yield a building gives on this kind of ground: 1 at home, 0 where it may not stand. */
  yieldOn(id: BuildingId, kind: PlotKind): number {
    const cell = this.has(id) ? GROUND[id][kind] : 0;
    return typeof cell === 'number' ? cell : 0;
  }

  /** Why a building may not be founded on a kind of ground, as the player is told it; null where it may. */
  refusal(id: BuildingId, kind: PlotKind): string | null {
    const b = this.buildings[id];
    if (!b) return 'These people build no such thing.';
    const cell = GROUND[id][kind];
    if (typeof cell === 'number') return null;
    const subject = b.legend ? b.name : `A ${b.name.toLowerCase()}`;
    const bank = this.grounds.river.name.toLowerCase();
    if (cell === 'water') return `${subject} needs water. It can stand only on a ${bank}.`;
    if (cell === 'deck') return `${subject} needs more room than a ${bank} has. Only a house, a store, a shrine or a market is built out from it on a platform.`;
    if (b.kind === 'wall' || b.kind === 'monument') return `${b.many} keeps its own site.`;
    const own = this.buildingIds.map((x) => this.buildings[x] as BuildingDef).find((x) => x.kind === kind && !x.legend);
    return own ? `Nothing but ${own.many.toLowerCase()} can stand here.` : 'Nothing can be built here.';
  }

  isLegend(id: unknown): id is LegendId {
    return this.has(id) && !!(this.buildings[id] as BuildingDef).legend;
  }

  isTech(id: unknown): id is TechId {
    return typeof id === 'string' && Object.hasOwn(this.techs, id);
  }

  /** The discoveries of one tree in one tier, in order. */
  techsIn(tree: TreeId, tier: number): TechDef[] {
    return this.techList.filter((t) => t.tree === tree && t.tier === tier);
  }

  /** The discovery a building level cannot be built without, if there is one. */
  gateOf(building: BuildingId, level: number): TechId | undefined {
    return this.gates.get(`${building}:${level}`);
  }

  /** The discovery that adds a public work to the map. */
  techOfWork(work: WorkId): TechDef {
    const def = this.techList.find((t) => t.work === work);
    if (!def) throw new Error(`No discovery of ${this.name} builds the ${work}`);
    return def;
  }

  /** Ways one of whose `opens` is exactly this thing (the same discovery, or the same building at the same level). */
  opensWith(has: Has): WayDef[] {
    return this.wayList.filter((w) => w.opens.some((o) => sameHas(o, has)));
  }

  /** Ways one of whose `party.more` is exactly this thing. */
  addsTo(has: Has): WayDef[] {
    return this.wayList.filter((w) => w.party.more.some((o) => sameHas(o, has)));
  }

  /** Does the pack have the discovery, the building at that level, or the kind of company a way asks for? */
  private knowsOf(h: Has): boolean {
    if ('tech' in h) return Object.hasOwn(this.techs, h.tech);
    if ('building' in h) return Object.hasOwn(this.buildings, h.building) && Number.isInteger(h.level) && h.level >= 1 && h.level <= this.maxLevel(h.building);
    if ('unit' in h) return Object.hasOwn(this.units, h.unit);
    return true;
  }

  isMasteryKey(key: string): boolean {
    return Object.hasOwn(this.mastery, key);
  }

  /** How a city of this heritage looks in an epoch. */
  look(epoch: number): string {
    return this.looks[epoch] ?? epochDef(epoch).look;
  }
}

/** The same thing a city can have: the same discovery, the same building at the same level, the same kind of company. */
function sameHas(a: Has, b: Has): boolean {
  if ('tech' in a) return 'tech' in b && a.tech === b.tech;
  if ('building' in a) return 'building' in b && a.building === b.building && a.level === b.level;
  if ('unit' in a) return 'unit' in b && a.unit === b.unit;
  return 'soldiers' in b;
}
