import { Color, Matrix4, type BufferGeometry } from 'three';
import type { HeritageId } from '../data/heritage';
import { Geo, Surf } from './geo';
import type { DressLook } from './kit';
import { Pal, blend, tint, vary } from './palette';
import type { GearDef, SideColours, SoldierLook, Weapon, WarKit } from './warband';
import { WAR_KITS } from './warkits';

/**
 * The people a city sends to a contest who are not soldiers: elders, porters
 * under their loads, traders, master builders and scribes.
 *
 * They are drawn by the same `Warband` as the host, so each of them is a
 * `SoldierLook`: a few colours and a list of gear ids. Nothing here makes a new
 * body. A people's war kit is copied with five new pieces added to its gear
 * (`PARTY_PIECES`); the copy shares every old piece of gear with the real
 * soldiers, and `Warband.finish` keys its meshes by the `GearDef` object, so
 * a robe or a sash costs no more for being worn by an elder than by a herald.
 *
 * Every role wears exactly one piece that takes the side colour, and no cap
 * takes it: that one sash, headband or waist band is what keeps the city's
 * people the city's colour, and everything else on them is their own cloth.
 * Their tunics and kilts come from the people's own `dress`, so they read as
 * townsfolk and not as soldiers. None of them is ever in a colour that reads as
 * the foe's red (`readsAsFoe`), whatever a people's dress holds, so that nobody
 * in the city's party can be taken for the other side.
 *
 * This file knows nothing of the ways a city meets its neighbours: a role is
 * a plain string, and one that is not in `ROLE_IDS` is turned out as an elder.
 */

export const ROLE_IDS = ['elder', 'porter', 'factor', 'builder', 'scribe'] as const;
export type RoleId = (typeof ROLE_IDS)[number];

/** The pieces this file adds to a people's gear: what the party carries that a soldier does not. */
export const PARTY_PIECES = ['sackBack', 'basketHead', 'jarShoulder', 'tablet', 'mallet'] as const;
export type PartyPiece = (typeof PARTY_PIECES)[number];

export interface PartyKit {
  /** The people's war kit with the party's pieces added to its gear: what the Warband is given for everyone. */
  kit: WarKit;
  /** How one person of a role is turned out. A role this kit does not know is turned out as an elder. */
  role(id: string, dress: DressLook, side: SideColours, pick: number): SoldierLook;
}

// ------------------------------------------------------------------- helpers

const make = (fn: (g: Geo) => void): BufferGeometry => {
  const g = new Geo();
  fn(g);
  return g.build();
};

/** A number in [0, 1) that is a pick's own, for one purpose: the same pick always gives the same number, and different purposes do not move together. */
const frac = (pick: number, k: number, offset: number): number => {
  const v = (pick * k + offset) % 1;
  return v < 0 ? v + 1 : v;
};

/**
 * The foe's side colour: the main colour of the second side in
 * `game/battle/playback.ts` (`SIDE_COLOURS[1]`), which a kit may not import.
 * A test pins that the two agree.
 */
export const FOE_RED = new Color(0xb53d2c);

/**
 * How near a colour may come to the foe's red before it is taken for it: a
 * distance of 25 in CIE L*a*b* (the plain CIE76 difference, D65, from the
 * colour's sRGB). Madder is 6 from it; the nearest clay colours, red ochre and
 * terracotta, are 16 and 19; the next colour in either people's palette is
 * 34 off, and the city's own blues are over 80. So the line falls in a gap
 * with room either side, and a colour a later people adds is judged the same way.
 */
const FOE_RED_WITHIN = 25;

/** CIE L*a*b* of a colour, from its sRGB value. */
function lab(c: Color): readonly [number, number, number] {
  const hex = c.getHex();
  const [r, g, b] = [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255].map((v) => {
    const s = v / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  const x = (0.4124564 * r + 0.3575761 * g + 0.1804375 * b) / 0.95047;
  const y = 0.2126729 * r + 0.7151522 * g + 0.072175 * b;
  const z = (0.0193339 * r + 0.119192 * g + 0.9503041 * b) / 1.08883;
  const f = (t: number): number => (t > 216 / 24389 ? Math.cbrt(t) : ((24389 / 27) * t + 16) / 116);
  return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))];
}

const FOE_LAB = lab(FOE_RED);

/** Whether a colour is near enough the foe's red to be taken for it. */
export function readsAsFoe(c: Color): boolean {
  const [l, a, b] = lab(c);
  return Math.hypot(l - FOE_LAB[0], a - FOE_LAB[1], b - FOE_LAB[2]) < FOE_RED_WITHIN;
}

/**
 * One colour of a list, by a number in [0, 1), leaving out any that reads as
 * the foe's red. The list is the people's own; its colour is copied, never
 * shared. With nothing left, the fallback; and if that is red too, plain wool.
 */
function choose(list: readonly Color[], t: number, fallback: Color): Color {
  const safe = list.filter((c) => !readsAsFoe(c));
  const c = safe[Math.min(safe.length - 1, Math.floor(t * safe.length))];
  return (c ?? (readsAsFoe(fallback) ? Pal.wool : fallback)).clone();
}

/** A colour that must be kept if it can be: the founders'. If it reads as the foe's red, one of the people's own takes its place. */
function keep(own: Color, list: readonly Color[], t: number): Color {
  return readsAsFoe(own) ? choose(list, t, own) : own.clone();
}

/** A flat mark on the front of a tablet, seen from both sides: a line of writing. */
function mark(g: Geo, x: number, y: number, z: number, hw: number, hh: number, color: Color): void {
  g.quad([x - hw, y - hh, z], [x + hw, y - hh, z], [x + hw, y + hh, z], [x - hw, y + hh, z], color, Surf.Plain, true);
}

// -------------------------------------------------------------- the new gear

/**
 * A grain sack on the back, hung from a strap over each shoulder: a fat bag
 * behind the torso with its mouth gathered and tied above the shoulders.
 * Eighty-four triangles.
 */
function sack(cloth: Color, tie: Color, strap: Color): GearDef {
  return {
    anchor: 'body',
    geo: make((g) => {
      g.box(0, -0.02, -0.22, 0.36, 0.56, 0.28, cloth, { taper: [0.8, 0.75], surf: Surf.Cloth });
      g.box(0, 0.5, -0.22, 0.17, 0.22, 0.15, cloth, { taper: 0.65, surf: Surf.Cloth });
      g.box(0, 0.5, -0.22, 0.21, 0.04, 0.18, tie, { surf: Surf.Cloth });
      for (const s of [-1, 1]) {
        // Over the shoulder, and down the chest.
        g.box(s * 0.1, 0.5, -0.015, 0.06, 0.05, 0.27, strap, { surf: Surf.Cloth });
        g.box(s * 0.1, 0.08, 0.12, 0.06, 0.44, 0.03, strap, { surf: Surf.Cloth });
      }
    }),
  };
}

/**
 * A basket carried on the head, on a pad of cloth: a flaring woven bowl, its
 * rim, and goods heaped in it. It rises about 0.3 m above the head. A hundred
 * and eight triangles.
 */
function basket(weave: Color, rim: Color, pad: Color, goods: Color, lump: Color): GearDef {
  return {
    anchor: 'head',
    geo: make((g) => {
      g.cyl(0, 0.3, 0, 0.14, 0.14, 0.035, 8, pad, { surf: Surf.Cloth, noCaps: true });
      g.cyl(0, 0.33, 0, 0.17, 0.27, 0.19, 8, weave, { surf: Surf.Reed });
      g.cyl(0, 0.5, 0, 0.27, 0.285, 0.04, 8, rim, { surf: Surf.Reed, noCaps: true });
      g.cyl(0, 0.52, 0, 0.23, 0.12, 0.1, 8, goods);
      g.box(0.08, 0.6, -0.04, 0.11, 0.07, 0.1, lump, { rotY: 0.5, taper: 0.8 });
    }),
  };
}

/** The matrix that sets a jar on the right shoulder, leaning out so that it clears the head. */
const ON_THE_SHOULDER = new Matrix4().makeTranslation(0.27, 0.4, 0).multiply(new Matrix4().makeRotationZ(-0.35));

/** A tablet's marks, and its colours, are the people's own; where it sits in the hand is the same for both. */
const TABLET_AT = { x: 0.05, z: 0.09 } as const;

// ------------------------------------------------------------ the Two Rivers

const CLAY = Pal.mudbrickLight;
const CLAY_DARK = tint(Pal.mudbrickLight, 0.55);

const TWO_RIVERS_PIECES: Readonly<Record<PartyPiece, GearDef>> = {
  sackBack: sack(blend(Pal.reed, Pal.wool, 0.5), Pal.timberDark, Pal.timber),
  basketHead: basket(Pal.reed, Pal.reedDark, tint(Pal.wool, 0.82), Pal.barley, Pal.mudbrickLight),
  /** A round-bellied storage jar of fired clay, with a dark band round it and a cloth tied over its mouth. A hundred and twelve triangles. */
  jarShoulder: {
    anchor: 'body',
    geo: make((g) => {
      g.with(ON_THE_SHOULDER, () => {
        g.lathe(0, 0, 0, [[0.07, 0], [0.15, 0.1], [0.15, 0.24], [0.08, 0.36], [0.095, 0.4]], 7, Pal.firedBrick);
        g.cyl(0, 0.17, 0, 0.152, 0.152, 0.04, 7, tint(Pal.firedBrick, 0.6), { noCaps: true });
        g.cyl(0, 0.4, 0, 0.1, 0.08, 0.05, 7, Pal.wool, { surf: Surf.Cloth });
      });
    }),
  },
  /** A clay tablet held up in the left hand, with lines of wedge-marks across its face. Twenty-eight triangles. */
  tablet: {
    anchor: 'handL',
    geo: make((g) => {
      g.box(TABLET_AT.x, -0.03, TABLET_AT.z, 0.22, 0.3, 0.05, CLAY, { taper: [0.97, 0.88] });
      [0.05, 0.1, 0.15, 0.2].forEach((y, i) => mark(g, TABLET_AT.x, y, TABLET_AT.z + 0.029, i === 3 ? 0.05 : 0.08, 0.011, CLAY_DARK));
    }),
  },
  /** A builder's mallet: a wooden head with a copper band at each end, on a long handle. Sixty triangles. */
  mallet: {
    anchor: 'handR',
    geo: make((g) => {
      g.strut([0, -0.12, 0], [0, 0.3, 0], 0.05, Pal.timberLight);
      g.box(0, 0.22, 0, 0.27, 0.17, 0.15, Pal.timber, { taper: [1, 0.92], surf: Surf.Wood });
      for (const s of [-1, 1]) g.box(s * 0.1, 0.215, 0, 0.045, 0.18, 0.16, Pal.bronze, { surf: Surf.Glazed });
      g.box(0, -0.12, 0, 0.065, 0.11, 0.065, Pal.timberDark, { surf: Surf.Wood });
    }),
  },
};

// ---------------------------------------------------------------- the Aegean

const WAX_CLAY = blend(Pal.plaster, Pal.mudbrickLight, 0.35);
const WAX_CLAY_DARK = tint(WAX_CLAY, 0.5);
const BRONZE_BRIGHT = blend(Pal.bronze, Pal.gold, 0.35);

const AEGEAN_PIECES: Readonly<Record<PartyPiece, GearDef>> = {
  sackBack: sack(tint(Pal.wool, 0.88), Pal.madder, Pal.timberDark),
  basketHead: basket(Pal.timberLight, Pal.timber, tint(Pal.whitewash, 0.85), Pal.oliveLeaf, Pal.olive),
  /** A two-handled amphora with a pointed foot, a dark band on its belly and a ring at its lip. A hundred and eight triangles. */
  jarShoulder: {
    anchor: 'body',
    geo: make((g) => {
      g.with(ON_THE_SHOULDER, () => {
        g.lathe(0, 0, 0, [[0, 0], [0.1, 0.1], [0.15, 0.25], [0.1, 0.38], [0.055, 0.45], [0.075, 0.49]], 6, Pal.terracotta);
        g.cyl(0, 0.22, 0, 0.152, 0.152, 0.04, 6, Pal.pitch, { noCaps: true });
        for (const s of [-1, 1]) g.strut([s * 0.055, 0.44, 0], [s * 0.145, 0.3, 0], 0.035, Pal.terracottaDark);
      });
    }),
  },
  /** A leaf-shaped clay tablet, as the palaces keep their accounts, with lines of signs across it. Thirty-two triangles. */
  tablet: {
    anchor: 'handL',
    geo: make((g) => {
      g.extrude([[-0.02, -0.03], [0.12, -0.03], [0.115, 0.27], [0.05, 0.34], [-0.015, 0.27]], 0.065, 0.105, WAX_CLAY);
      [0.05, 0.11, 0.17, 0.23].forEach((y, i) => mark(g, TABLET_AT.x, y, 0.108, i === 3 ? 0.04 : 0.05, 0.011, WAX_CLAY_DARK));
    }),
  },
  /** A mason's maul: an olive-wood head with a bronze cap at each end, on a dark handle. Sixty triangles. */
  mallet: {
    anchor: 'handR',
    geo: make((g) => {
      g.strut([0, -0.12, 0], [0, 0.3, 0], 0.05, Pal.timberDark);
      g.box(0, 0.22, 0, 0.25, 0.19, 0.17, Pal.timberLight, { taper: [1, 0.92], surf: Surf.Wood });
      for (const s of [-1, 1]) g.box(s * 0.1, 0.215, 0, 0.045, 0.2, 0.18, BRONZE_BRIGHT, { surf: Surf.Glazed });
      g.box(0, -0.12, 0, 0.065, 0.11, 0.065, Pal.timber, { surf: Surf.Wood });
    }),
  },
};

// -------------------------------------------------------------------- roles

interface RoleSpec {
  weapon: Weapon;
  /** The ids of everything he wears and carries, from his people's kit and the party's pieces. */
  gear(pick: number): readonly string[];
  /** Wears the colours of the city's founders and not the people's ordinary dress. */
  founders?: true;
  /** Shaven: his hair is the colour of his skin, since no piece of gear makes a bald head. */
  shaven?: true;
}

/** What a porter bears, by his pick: a third a sack, a third a basket, the rest a jar. */
const load = (pick: number): PartyPiece => (pick < 1 / 3 ? 'sackBack' : pick < 2 / 3 ? 'basketHead' : 'jarShoulder');

const TWO_RIVERS_ROLES: Readonly<Record<RoleId, RoleSpec>> = {
  elder: { weapon: 'none', gear: () => ['heraldRobe', 'beard', 'sash'] },
  porter: { weapon: 'none', gear: (pick) => ['headband', 'belt', load(pick)] },
  factor: { weapon: 'none', gear: () => ['heraldRobe', 'heraldCap', 'sash', 'tablet'] },
  builder: { weapon: 'blade', gear: () => ['capLeather', 'belt', 'sash', 'mallet'], founders: true },
  scribe: { weapon: 'none', gear: () => ['heraldRobe', 'sash', 'tablet'], shaven: true },
};

const AEGEAN_ROLES: Readonly<Record<RoleId, RoleSpec>> = {
  elder: { weapon: 'none', gear: () => ['robeLong', 'beard', 'sash'] },
  porter: { weapon: 'none', gear: (pick) => ['headband', 'kiltBorder', load(pick)] },
  factor: { weapon: 'none', gear: () => ['robeLong', 'petasos', 'sash', 'tablet'] },
  builder: { weapon: 'blade', gear: () => ['capLeather', 'kiltBorder', 'waistBand', 'mallet'], founders: true },
  scribe: { weapon: 'none', gear: () => ['robeLong', 'diadem', 'sash', 'tablet'] },
};

const isRole = (id: string): id is RoleId => (ROLE_IDS as readonly string[]).includes(id);

interface People {
  heritage: HeritageId;
  pieces: Readonly<Record<PartyPiece, GearDef>>;
  roles: Readonly<Record<RoleId, RoleSpec>>;
  /** Skin and hair as the people's own soldiers have them, so that a herald and an elder are of one stock. */
  skin(pick: number): Color;
  hair(pick: number): Color;
}

const TWO_RIVERS_PEOPLE: People = {
  heritage: 'two-rivers',
  pieces: TWO_RIVERS_PIECES,
  roles: TWO_RIVERS_ROLES,
  skin: (pick) => vary(Pal.skin[Math.min(Pal.skin.length - 1, Math.floor(pick * Pal.skin.length))] as Color, 0.05, (pick * 7.31) % 1),
  hair: () => Pal.hair.clone(),
};

const AEGEAN_PEOPLE: People = {
  heritage: 'aegean',
  pieces: AEGEAN_PIECES,
  roles: AEGEAN_ROLES,
  skin: (pick) => (Pal.skin[Math.floor(pick * Pal.skin.length) % Pal.skin.length] as Color).clone(),
  hair: (pick) => vary(Pal.hair, 0.3, (pick * 7.7) % 1),
};

function partyKit(people: People): PartyKit {
  const base = WAR_KITS[people.heritage];
  return {
    kit: { ...base, gear: { ...base.gear, ...people.pieces } },
    role(id, dress, _side, pick) {
      const spec = people.roles[isRole(id) ? id : 'elder'];
      const skin = people.skin(pick);
      return {
        skin,
        tunic: spec.founders ? keep(dress.founders.tunic, dress.tunics, frac(pick, 3.77, 0.31)) : choose(dress.tunics, frac(pick, 3.77, 0.31), dress.founders.tunic),
        kilt: spec.founders ? keep(dress.founders.kilt, dress.kilts, frac(pick, 5.37, 0.13)) : choose(dress.kilts, frac(pick, 5.37, 0.13), dress.founders.kilt),
        hair: spec.shaven ? skin.clone() : people.hair(pick),
        weapon: spec.weapon,
        gear: spec.gear(pick),
      };
    },
  };
}

/** What each people sends besides soldiers: its war kit with the party's pieces added, and how to turn out one person of a role. */
export const PARTY_KITS: Readonly<Record<HeritageId, PartyKit>> = {
  'two-rivers': partyKit(TWO_RIVERS_PEOPLE),
  aegean: partyKit(AEGEAN_PEOPLE),
};
