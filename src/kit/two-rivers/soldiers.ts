import { Color, Matrix4, type BufferGeometry, type Mesh } from 'three';
import { Rng } from '../../core/rng';
import type { TechId } from '../../data/techs';
import type { UnitId } from '../../data/units';
import { Geo, Surf, type SurfId, type V3 } from '../geo';
import { kitMesh, type KitMaterial } from '../material';
import { Pal, blend, tint, vary } from '../palette';
import { palm, poplar, reedClump, rock, shrub, tamarisk, wattleFence } from '../parts';
import { sheep } from '../props';
import { FIELD_SLAB, fieldHeight, type Anchor, type BeastDef, type CartDef, type GearDef, type SideColours, type SoldierLook, type StandardDef, type WarKit } from '../warband';

/**
 * The war kit of the Land of Two Rivers: the spearmen of the Early Dynastic
 * cities behind their tall hide shields, herd boys with slings, axemen in
 * studded cloaks, horn bows, the four-wheeled battle cart behind its team of
 * onagers, the standard with its crescent, and the farmland round the field.
 *
 * Everything is built once, at load. A soldier is only a list of piece ids and
 * a few colours: what a man carries tells his kind, what is tinted tells his side.
 */

// ------------------------------------------------------------------- colours

const W = new Color(1, 1, 1);
/** Light greys, for shading pieces that take the army's colour. */
const G = new Color(0.84, 0.84, 0.84);
const G2 = new Color(0.68, 0.68, 0.68);

const COPPER = new Color(0xc0693f);
const COPPER_DARK = new Color(0x9c4f31);
const COPPER_LIGHT = new Color(0xd48458);
const EDGE = new Color(0xe3c27f);
const LEATHER = new Color(0x6e4a2e);
const LEATHER_DARK = new Color(0x4b3220);
const HORN = new Color(0x3d2d22);
const FLINT = new Color(0x77705f);
const STONE_GREY = new Color(0x8f897b);
const LEOPARD = new Color(0xd8a85a);
const SPOT = new Color(0x3b2a1c);
const ONAGER = new Color(0xc9a06a);
const ONAGER_PALE = new Color(0xe6d8b8);
const MANE = new Color(0x54402c);
const SHEAF = new Color(0xc8b25a);
const STONE = blend(Pal.limestone, Pal.bitumen, 0.3);
const STONE_DARK = blend(Pal.limestone, Pal.bitumen, 0.55);

// ------------------------------------------------------------------- helpers

const make = (fn: (g: Geo) => void): BufferGeometry => {
  const g = new Geo();
  fn(g);
  return g.build();
};

const piece = (anchor: Anchor, geo: BufferGeometry, sided = false): GearDef => (sided ? { anchor, geo, sided: true } : { anchor, geo });

/** Turns a shape built along y so that it runs along x. */
const TURN_Z = new Matrix4().makeRotationZ(Math.PI / 2);

/** Turns a shape built along y so that its length runs along +z. */
const DRUM_FACE = new Matrix4().makeTranslation(0, 0.4, 0).multiply(new Matrix4().makeRotationX(Math.PI / 2));

/**
 * A low frustum standing out of a surface that faces +z: bosses, studs, round
 * cut-outs. Thirteen triangles at five sides.
 */
function boss(g: Geo, x: number, y: number, z: number, r: number, h: number, sides: number, color: Color, surf: SurfId = Surf.Glazed, shrink = 0.55): void {
  const base: V3[] = [], top: V3[] = [];
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * Math.PI * 2;
    base.push([x + Math.cos(a) * r, y + Math.sin(a) * r, z]);
    top.push([x + Math.cos(a) * r * shrink, y + Math.sin(a) * r * shrink, z + h]);
  }
  for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides;
    g.quad(base[i] as V3, base[j] as V3, top[j] as V3, top[i] as V3, color, surf);
    if (i > 0 && i < sides - 1) g.tri(top[0] as V3, top[i] as V3, top[i + 1] as V3, color, surf);
  }
}

/** A flat square, seen from both sides, facing -z or +z: studs and spots on a cloak. */
function dab(g: Geo, x: number, y: number, z: number, sx: number, sy: number, color: Color, surf: SurfId = Surf.Plain): void {
  g.quad([x - sx, y - sy, z], [x + sx, y - sy, z], [x + sx, y + sy, z], [x - sx, y + sy, z], color, surf, true);
}

// ------------------------------------------------------------------ the gear

const GEAR: Record<string, GearDef> = {
  // ---- right hand
  /** A spear before bronze: a fire-hardened point of dark wood and a flint leaf. */
  spearFlint: piece('handR', make((g) => {
    g.strut([0, -0.75, 0], [0, 1.2, 0], 0.045, Pal.timberLight);
    g.box(0, 1.06, 0, 0.075, 0.12, 0.075, LEATHER_DARK);
    g.cyl(0, 1.2, 0, 0.07, 0, 0.24, 4, FLINT, { rotY: Math.PI / 4 });
  })),
  spearBronze: piece('handR', make((g) => {
    g.strut([0, -0.75, 0], [0, 1.15, 0], 0.045, Pal.timberLight);
    g.cyl(0, 1.06, 0, 0.06, 0.06, 0.12, 5, Pal.bronze, { surf: Surf.Glazed });
    g.cyl(0, 1.16, 0, 0.09, 0, 0.3, 4, Pal.bronze, { surf: Surf.Glazed, rotY: Math.PI / 4 });
  })),
  /** The guard's spear: longer, stouter, with a gold ferrule and ring. */
  spearGuard: piece('handR', make((g) => {
    g.strut([0, -0.75, 0], [0, 1.32, 0], 0.055, Pal.timberLight);
    g.box(0, -0.8, 0, 0.085, 0.12, 0.085, Pal.gold, { surf: Surf.Glazed });
    g.box(0, 0.95, 0, 0.095, 0.07, 0.095, Pal.gold, { surf: Surf.Glazed });
    g.cyl(0, 1.2, 0, 0.065, 0.065, 0.12, 5, Pal.gold, { surf: Surf.Glazed });
    g.cyl(0, 1.3, 0, 0.105, 0, 0.42, 4, Pal.bronze, { surf: Surf.Glazed, rotY: Math.PI / 4 });
  })),
  javelin: piece('handR', make((g) => {
    g.strut([0, -0.5, 0], [0, 0.9, 0], 0.04, Pal.timberLight);
    g.cyl(0, 0.86, 0, 0.065, 0, 0.19, 4, Pal.bronze, { surf: Surf.Glazed, rotY: Math.PI / 4 });
  })),
  /** A big bronze axe: the blade is built in the plane of the swing, its edge toward +z. */
  axe: piece('handR', make((g) => {
    g.strut([0, -0.15, 0], [0, 0.62, 0], 0.055, Pal.timber);
    g.box(0, 0.34, 0, 0.085, 0.3, 0.1, Pal.bronze, { surf: Surf.Glazed });
    g.at(0, 0, 0, -Math.PI / 2, () => {
      g.extrude([[0.04, 0.4], [0.2, 0.34], [0.3, 0.5], [0.3, 0.66], [0.2, 0.8], [0.04, 0.72]], -0.03, 0.03, Pal.bronze, { surf: Surf.Glazed });
    });
    g.box(0, 0.5, 0.285, 0.075, 0.16, 0.03, EDGE, { surf: Surf.Glazed });
    g.box(0, 0.5, -0.1, 0.055, 0.07, 0.17, Pal.bronze, { surf: Surf.Glazed });
  })),
  /** A sling hangs from the hand: two cords, a pouch and a stone. */
  sling: piece('handR', make((g) => {
    g.strut([-0.025, 0, 0], [-0.02, 0.46, 0], 0.03, Pal.reedDark);
    g.strut([0.025, 0, 0], [0.02, 0.46, 0], 0.03, Pal.reedDark);
    g.box(0, 0.45, 0, 0.11, 0.1, 0.08, LEATHER);
    g.box(0, 0.51, 0, 0.075, 0.075, 0.075, STONE_GREY);
  })),

  // ---- left hand
  /** A horn bow, its limbs curving back and the string on the -z side. */
  bow: piece('handL', make((g) => {
    g.strut([0, -0.55, -0.2], [0, -0.27, -0.04], 0.05, HORN);
    g.strut([0, -0.27, -0.04], [0, 0, 0.02], 0.07, LEATHER_DARK);
    g.strut([0, 0, 0.02], [0, 0.27, -0.04], 0.07, LEATHER_DARK);
    g.strut([0, 0.27, -0.04], [0, 0.55, -0.2], 0.05, HORN);
    g.strut([0, -0.55, -0.2], [0, 0.55, -0.2], 0.03, Pal.wool);
  })),

  /** A round frame drum held up by a short handle, its hide skin facing +z. */
  frameDrum: piece('handL', make((g) => {
    g.box(0, 0, 0, 0.045, 0.2, 0.045, Pal.timberDark, { surf: Surf.Wood });
    g.with(DRUM_FACE, () => {
      g.cyl(0, -0.025, 0, 0.21, 0.21, 0.07, 8, Pal.timberDark, { surf: Surf.Wood });
      g.cyl(0, 0.04, 0, 0.185, 0.185, 0.03, 8, Pal.plaster, { surf: Surf.Cloth });
    });
  })),
  /** A sistrum: a copper U-frame on a handle, with two rods that rattle. */
  sistrum: piece('handR', make((g) => {
    g.box(0, -0.02, 0, 0.04, 0.14, 0.04, Pal.timberDark, { surf: Surf.Wood });
    g.box(0, 0.11, 0, 0.17, 0.035, 0.04, COPPER, { surf: Surf.Glazed });
    for (const s of [-1, 1]) g.box(s * 0.07, 0.11, 0, 0.035, 0.19, 0.04, COPPER, { surf: Surf.Glazed });
    g.box(0, 0.285, 0, 0.17, 0.035, 0.04, COPPER_LIGHT, { surf: Surf.Glazed });
    for (const y of [0.17, 0.23]) g.box(0, y, 0, 0.14, 0.015, 0.015, Pal.bronze, { surf: Surf.Glazed });
  })),
  /** A herald's staff, tall as the man, with a small gold finial. */
  heraldStaff: piece('handR', make((g) => {
    g.strut([0, -0.95, 0], [0, 0.72, 0], 0.045, Pal.timberLight);
    g.box(0, -0.98, 0, 0.07, 0.1, 0.07, Pal.bronze, { surf: Surf.Glazed });
    g.cyl(0, 0.66, 0, 0.06, 0.06, 0.06, 5, Pal.gold, { surf: Surf.Glazed });
    g.cyl(0, 0.72, 0, 0.075, 0, 0.17, 4, Pal.gold, { surf: Surf.Glazed, rotY: Math.PI / 4 });
  })),
  /** Two ribbons streaming from under the finial, in the army's colour. */
  heraldRibbons: piece('handR', make((g) => {
    g.box(0, 0.6, 0, 0.09, 0.05, 0.09, W, { surf: Surf.Cloth });
    g.box(0.07, 0.3, 0.02, 0.07, 0.32, 0.02, W, { taper: [0.8, 1], surf: Surf.Cloth });
    g.box(-0.07, 0.24, -0.02, 0.07, 0.38, 0.02, G, { taper: [0.8, 1], surf: Surf.Cloth });
  }), true),

  // ---- shields
  /** The levy's shield: a tall hide face in the army's colour, a dark stripe up the middle. */
  shieldFace: piece('shield', make((g) => {
    g.box(0, -0.72, 0, 0.5, 1.1, 0.05, W, { surf: Surf.Cloth, taper: [0.92, 1] });
    g.box(0, -0.72, 0, 0.1, 1.1, 0.06, G2, { surf: Surf.Cloth, taper: [0.92, 1] });
  }), true),
  shieldFit: piece('shield', make((g) => {
    g.box(0, 0.36, 0, 0.5, 0.06, 0.09, Pal.timberDark);
    g.box(0, -0.74, 0, 0.54, 0.06, 0.09, Pal.timberDark);
    for (const y of [0.2, -0.17, -0.54]) boss(g, 0, y, 0.025, 0.08, 0.04, 5, Pal.bronze);
  })),
  /** The guard's great shield, nearly as tall as the man. */
  guardShieldFace: piece('shield', make((g) => {
    g.box(0, -0.88, 0, 0.62, 1.36, 0.06, W, { surf: Surf.Cloth });
    g.box(0, -0.88, 0, 0.12, 1.36, 0.07, G2, { surf: Surf.Cloth });
    g.box(0, 0.34, 0, 0.62, 0.12, 0.07, G, { surf: Surf.Cloth });
    g.box(0, -0.88, 0, 0.62, 0.12, 0.07, G, { surf: Surf.Cloth });
  }), true),
  guardShieldFit: piece('shield', make((g) => {
    g.box(0, 0.46, 0, 0.66, 0.05, 0.1, Pal.gold, { surf: Surf.Glazed });
    g.box(0, -0.9, 0, 0.66, 0.05, 0.1, Pal.gold, { surf: Surf.Glazed });
    for (const s of [-1, 1]) g.box(s * 0.32, -0.88, 0, 0.04, 1.36, 0.1, Pal.gold, { surf: Surf.Glazed });
  })),
  guardShieldDiscs: piece('shield', make((g) => {
    for (const y of [0.18, -0.12, -0.42, -0.72]) boss(g, 0, y, 0.03, 0.09, 0.045, 5, Pal.bronze);
    boss(g, 0, -0.27, 0.03, 0.13, 0.06, 5, Pal.gold);
  })),

  // ---- head
  capLeather: piece('head', make((g) => {
    g.box(0, 0.15, -0.01, 0.3, 0.14, 0.31, LEATHER, { taper: 0.95, surf: Surf.Cloth });
    g.box(0, 0.28, -0.01, 0.27, 0.09, 0.28, tint(LEATHER, 1.15), { taper: 0.7, surf: Surf.Cloth });
    g.box(0, 0.05, -0.15, 0.3, 0.11, 0.05, LEATHER_DARK, { surf: Surf.Cloth });
  })),
  /** The band round a cap or helmet that shows whose man he is. */
  capBand: piece('head', make((g) => {
    g.box(0, 0.2, -0.01, 0.32, 0.07, 0.335, W, { surf: Surf.Cloth });
  }), true),
  headband: piece('head', make((g) => {
    g.box(0, 0.2, -0.01, 0.29, 0.06, 0.285, W, { surf: Surf.Cloth });
    g.box(0, 0.12, -0.17, 0.07, 0.2, 0.04, W, { surf: Surf.Cloth });
  }), true),
  archerCap: piece('head', make((g) => {
    g.box(0, 0.15, -0.01, 0.31, 0.1, 0.32, Pal.wool, { taper: 0.98, surf: Surf.Cloth });
    g.box(0, 0.24, -0.01, 0.29, 0.13, 0.3, Pal.wool, { taper: 0.8, surf: Surf.Cloth });
    g.box(0, 0.05, -0.15, 0.3, 0.11, 0.05, Pal.wool, { surf: Surf.Cloth });
  })),
  archerBand: piece('head', make((g) => {
    g.box(0, 0.2, -0.01, 0.325, 0.05, 0.335, W, { surf: Surf.Cloth });
  }), true),
  /** A copper helmet: rounded, with a slight point, ear guards and a neck guard. */
  helmet: piece('head', make((g) => {
    g.box(0, 0.14, -0.01, 0.31, 0.15, 0.33, COPPER, { taper: 0.94, surf: Surf.Glazed });
    g.box(0, 0.28, -0.01, 0.28, 0.12, 0.3, COPPER_LIGHT, { taper: 0.62, surf: Surf.Glazed });
    g.cyl(0, 0.39, -0.01, 0.045, 0, 0.09, 4, COPPER_LIGHT, { noCaps: true });
    for (const s of [-1, 1]) g.box(s * 0.155, 0.03, 0.02, 0.035, 0.17, 0.14, COPPER_DARK, { surf: Surf.Glazed });
    g.box(0, 0.05, -0.15, 0.3, 0.11, 0.05, COPPER_DARK, { surf: Surf.Glazed });
  })),
  plume: piece('head', make((g) => {
    g.box(0, 0.37, -0.01, 0.07, 0.13, 0.3, W, { taper: [1, 0.9], surf: Surf.Cloth });
  }), true),
  helmetGold: piece('head', make((g) => {
    g.box(0, 0.2, -0.01, 0.325, 0.045, 0.34, Pal.gold, { surf: Surf.Glazed });
    g.box(0, 0.2, 0.16, 0.07, 0.07, 0.03, Pal.gold, { surf: Surf.Glazed });
  })),
  plumeGreat: piece('head', make((g) => {
    g.box(0, 0.37, -0.01, 0.1, 0.22, 0.36, W, { taper: [0.5, 0.85], surf: Surf.Cloth });
    g.box(0, 0.37, -0.01, 0.12, 0.06, 0.38, G, { surf: Surf.Cloth });
  }), true),

  /** A herald's round felt cap, with a brim. */
  heraldCap: piece('head', make((g) => {
    const felt = blend(Pal.wool, LEATHER, 0.45);
    g.box(0, 0.07, -0.01, 0.37, 0.04, 0.38, felt, { surf: Surf.Cloth });
    g.box(0, 0.11, -0.01, 0.3, 0.17, 0.31, felt, { taper: 0.97, surf: Surf.Cloth });
    g.box(0, 0.28, -0.01, 0.26, 0.08, 0.27, tint(felt, 1.1), { taper: 0.7, surf: Surf.Cloth });
  })),
  /** A full dark beard on the chin. */
  beard: piece('head', make((g) => {
    g.box(0, -0.1, 0.09, 0.2, 0.2, 0.09, LEATHER_DARK, { taper: [0.7, 1], surf: Surf.Cloth });
  })),

  // ---- body
  /** The axeman's leather cloak over one shoulder, hanging down the back. */
  capeLeather: piece('body', make((g) => {
    g.box(0, -0.4, -0.19, 0.42, 0.95, 0.05, LEATHER, { surf: Surf.Cloth });
    g.box(-0.15, 0.4, -0.04, 0.24, 0.12, 0.32, LEATHER, { surf: Surf.Cloth, taper: 0.95 });
  })),
  capeTrim: piece('body', make((g) => {
    g.strut([-0.2, 0.5, 0.12], [0.14, 0.06, 0.12], 0.06, W, { surf: Surf.Cloth });
    g.box(0, -0.44, -0.19, 0.45, 0.07, 0.07, W, { surf: Surf.Cloth });
    g.box(-0.15, 0.52, -0.04, 0.26, 0.03, 0.34, W, { surf: Surf.Cloth });
  }), true),
  capeStuds: piece('body', make((g) => {
    for (const y of [0.35, 0.1, -0.15]) for (const x of [-0.1, 0.1]) dab(g, x, y, -0.222, 0.035, 0.035, Pal.bronze, Surf.Glazed);
  })),
  /** The guard's cloak: leopard-spotted hide and a gold collar. */
  guardCape: piece('body', make((g) => {
    g.box(0, -0.46, -0.19, 0.46, 1.02, 0.05, LEOPARD, { surf: Surf.Cloth });
    g.box(-0.15, 0.4, -0.04, 0.26, 0.12, 0.32, LEOPARD, { surf: Surf.Cloth, taper: 0.95 });
    for (const [x, y, s] of [[-0.12, 0.44, 0.04], [0.08, 0.32, 0.045], [-0.02, 0.12, 0.04], [0.14, -0.02, 0.04], [-0.14, -0.08, 0.045], [0.02, -0.2, 0.04], [-0.1, -0.32, 0.04], [0.13, -0.36, 0.035], [0.0, 0.5, 0.035]] as const) {
      dab(g, x, y, -0.222, s, s * 0.9, SPOT);
    }
    g.box(0, 0.5, 0, 0.44, 0.06, 0.28, Pal.gold, { surf: Surf.Glazed });
  })),
  guardCapeTrim: piece('body', make((g) => {
    g.strut([-0.2, 0.5, 0.12], [0.14, 0.04, 0.12], 0.07, W, { surf: Surf.Cloth });
    g.box(0, -0.5, -0.19, 0.5, 0.07, 0.07, W, { surf: Surf.Cloth });
    g.box(-0.15, 0.52, -0.04, 0.28, 0.03, 0.34, W, { surf: Surf.Cloth });
  }), true),
  /** A sash across the chest. */
  sash: piece('body', make((g) => {
    g.strut([0.19, 0.52, 0.1], [-0.18, 0.04, 0.12], 0.07, W, { surf: Surf.Cloth });
  }), true),
  quiver: piece('body', make((g) => {
    g.strut([0.07, 0, -0.19], [0.15, 0.62, -0.24], 0.13, LEATHER, { surf: Surf.Cloth });
    g.strut([0.12, 0.58, -0.23], [0.11, 0.88, -0.24], 0.03, Pal.reed);
    g.box(0.11, 0.74, -0.24, 0.075, 0.14, 0.075, Pal.wool, { surf: Surf.Cloth });
    g.strut([0.19, 0.6, -0.24], [0.22, 0.85, -0.24], 0.03, Pal.reed);
    g.box(0.21, 0.72, -0.24, 0.075, 0.14, 0.075, Pal.wool, { surf: Surf.Cloth });
  })),

  // ---- hips
  /** Kaunakes: tiers of fleece on the kilt, in the army's colour, and a fringe of tufts. */
  fleece: piece('hips', make((g) => {
    g.box(0, -0.4, 0, 0.52, 0.12, 0.37, W, { surf: Surf.Cloth });
    g.box(0, -0.29, 0, 0.47, 0.1, 0.33, G, { surf: Surf.Cloth });
    for (const x of [-0.14, 0, 0.14]) g.box(x, -0.52, 0.17, 0.09, 0.15, 0.07, W, { surf: Surf.Cloth });
  }), true),
  belt: piece('hips', make((g) => {
    g.box(0, -0.1, 0, 0.39, 0.07, 0.29, LEATHER, { surf: Surf.Cloth });
    g.box(0, -0.11, 0.145, 0.09, 0.08, 0.03, Pal.bronze, { surf: Surf.Glazed });
  })),
  beltGold: piece('hips', make((g) => {
    g.box(0, -0.1, 0, 0.395, 0.08, 0.295, Pal.gold, { surf: Surf.Glazed });
  })),
  slingPouch: piece('hips', make((g) => {
    g.box(0, -0.1, 0, 0.39, 0.07, 0.29, LEATHER, { surf: Surf.Cloth });
    g.box(0.23, -0.28, 0.02, 0.1, 0.17, 0.17, LEATHER_DARK, { surf: Surf.Cloth });
    g.box(0.22, -0.13, 0, 0.06, 0.06, 0.06, STONE_GREY);
    g.box(0.25, -0.13, 0.05, 0.06, 0.06, 0.06, STONE_GREY);
  })),
  /** A singer's kaunakes: a long skirt of pale tufted wool in three tiers, from the waist almost to the ankle. */
  singerSkirt: piece('hips', make((g) => {
    const wool = Pal.wool, tier = tint(Pal.wool, 0.9);
    g.box(0, -0.3, 0, 0.4, 0.27, 0.31, wool, { taper: 0.95, surf: Surf.Cloth });
    g.box(0, -0.5, 0, 0.45, 0.22, 0.36, tier, { taper: 0.93, surf: Surf.Cloth });
    g.box(0, -0.72, 0, 0.5, 0.24, 0.42, wool, { taper: 0.92, surf: Surf.Cloth });
    // Tufts of fleece along the front of each tier.
    for (const x of [-0.12, 0, 0.12]) {
      g.box(x, -0.4, 0.17, 0.09, 0.1, 0.05, tier, { surf: Surf.Cloth });
      g.box(x, -0.62, 0.2, 0.1, 0.12, 0.05, wool, { surf: Surf.Cloth });
    }
  })),
  /** The broad band at a singer's waist, in the army's colour. */
  singerBand: piece('hips', make((g) => {
    g.box(0, -0.12, 0, 0.4, 0.12, 0.31, W, { surf: Surf.Cloth });
  }), true),
  /** A shawl over the left shoulder and across the chest, in the army's colour. */
  singerShawl: piece('body', make((g) => {
    g.strut([-0.18, 0.5, 0.06], [0.16, 0.0, 0.14], 0.13, W, { surf: Surf.Cloth });
    g.box(-0.15, 0.4, -0.04, 0.24, 0.12, 0.32, W, { surf: Surf.Cloth, taper: 0.95 });
    g.box(-0.15, 0.0, -0.17, 0.2, 0.42, 0.04, G, { surf: Surf.Cloth });
  }), true),
  /** A small round cap of pale wool, for the few singers who cover their heads. */
  singerCap: piece('head', make((g) => {
    g.box(0, 0.12, -0.01, 0.28, 0.12, 0.29, Pal.wool, { taper: 0.9, surf: Surf.Cloth });
    g.box(0, 0.24, -0.01, 0.22, 0.06, 0.23, tint(Pal.wool, 0.9), { taper: 0.7, surf: Surf.Cloth });
  })),
  /** The herald's long robe: plain cloth to the ankle, with a dark fringed hem. */
  heraldRobe: piece('hips', make((g) => {
    g.box(0, -0.78, 0, 0.47, 0.78, 0.38, tint(Pal.wool, 0.96), { taper: 0.9, surf: Surf.Cloth });
    g.box(0, -0.78, 0, 0.5, 0.07, 0.42, LEATHER, { surf: Surf.Cloth });
    for (const x of [-0.18, -0.09, 0, 0.09, 0.18]) g.box(x, -0.83, 0.2, 0.05, 0.1, 0.03, LEATHER_DARK, { surf: Surf.Cloth });
    g.box(0, -0.12, 0, 0.4, 0.07, 0.31, LEATHER, { surf: Surf.Cloth });
  })),
  /** The herald's wrap, drawn diagonally over one shoulder in the army's colour. */
  heraldWrap: piece('body', make((g) => {
    g.strut([0.19, 0.52, 0.08], [-0.18, -0.02, 0.14], 0.14, W, { surf: Surf.Cloth });
    g.box(0.15, 0.4, -0.04, 0.24, 0.12, 0.32, W, { surf: Surf.Cloth, taper: 0.95 });
    g.box(0.15, -0.02, -0.17, 0.2, 0.46, 0.04, G, { surf: Surf.Cloth });
  }), true),
  /** The archer's long robe, hanging below the kilt. */
  robe: piece('hips', make((g) => {
    g.box(0, -0.7, 0, 0.5, 0.4, 0.37, W, { taper: 0.9, surf: Surf.Cloth });
    g.box(0, -0.7, 0, 0.51, 0.05, 0.38, G, { surf: Surf.Cloth });
  }), true),
};

// ------------------------------------------------------------------ soldiers

function soldier(unit: UnitId, knows: (tech: TechId) => boolean, side: SideColours, pick: number, crew?: 'driver' | 'fighter'): SoldierLook {
  const skin = vary(Pal.skin[Math.min(Pal.skin.length - 1, Math.floor(pick * Pal.skin.length))] as Color, 0.05, (pick * 7.31) % 1);
  const mix = (c: Color, amount = 0.07): Color => vary(c, amount, (pick * 3.77 + 0.31) % 1);
  const hair = Pal.hair.clone();
  switch (unit) {
    case 'spear': {
      const arms = knows('arms');
      const gear = [arms ? 'spearBronze' : 'spearFlint', 'fleece'];
      if (knows('shields')) gear.push('shieldFace', 'shieldFit');
      if (arms) gear.push('helmet', 'plume');
      else gear.push('capLeather', 'capBand');
      return { skin, tunic: mix(side.pale), kilt: mix(side.dark), hair, weapon: 'spear', gear };
    }
    case 'skirmish':
      return { skin, tunic: skin, kilt: mix(side.main), hair, scale: 0.94, weapon: 'sling', gear: ['sling', 'headband', 'sash', 'slingPouch'] };
    case 'shock':
      return { skin, tunic: skin, kilt: mix(side.main), hair, weapon: 'blade', gear: ['axe', 'capeLeather', 'capeTrim', 'capeStuds', 'helmet', 'plume', 'belt'] };
    case 'archer':
      // The robe is the army's colour exactly, so the kilt, the tunic and the skirt below them are one cloth.
      return { skin, tunic: side.main.clone(), kilt: side.main.clone(), hair, weapon: 'bow', gear: ['bow', 'quiver', 'sash', 'robe', 'archerCap', 'archerBand'] };
    case 'cart': {
      const fighter = crew === 'fighter';
      const gear = ['helmet', 'plume', 'capeLeather', 'capeTrim', 'belt'];
      if (fighter) gear.push('javelin');
      return { skin, tunic: mix(side.pale), kilt: mix(side.main), hair, weapon: fighter ? 'javelin' : 'none', gear };
    }
    case 'guard':
      return {
        skin, tunic: mix(side.pale, 0.03), kilt: mix(side.dark, 0.04), hair, scale: 1.06, weapon: 'spear',
        gear: ['spearGuard', 'guardShieldFace', 'guardShieldFit', 'guardShieldDiscs', 'helmet', 'helmetGold', 'plumeGreat', 'guardCape', 'guardCapeTrim', 'fleece', 'beltGold'],
      };
    case 'priest': {
      // Shaven heads: the hair is the colour of the skin. A third drum, a third sistrum, the rest sing with open arms.
      const part = (pick * 5.37 + 0.13) % 1, head = (pick * 11.7) % 1;
      const gear = ['singerSkirt', 'singerBand', 'singerShawl'];
      if (part < 0.33) gear.push('frameDrum');
      else if (part < 0.66) gear.push('sistrum');
      if (head < 0.15) gear.push('singerCap');
      else if (head < 0.3) gear.push('headband');
      return { skin, tunic: skin, kilt: mix(Pal.wool, 0.03), hair: skin.clone(), weapon: 'none', gear };
    }
    case 'envoy': {
      const gear = ['heraldRobe', 'heraldWrap', 'heraldStaff', 'heraldRibbons', 'heraldCap', 'capBand'];
      if (pick > 0.4) gear.push('beard');
      return { skin, tunic: mix(side.main), kilt: mix(side.dark), hair, weapon: 'staff', gear };
    }
  }
}

// ---------------------------------------------------------------------- cart

const WHEEL_R = 0.4;
const HUB_Z = [-0.58, -1.48] as const;
const HUB_X = 0.62;
const YOKE_Z = 1.3;
const TEAM_X = [-0.78, -0.26, 0.26, 0.78] as const;
const TEAM_Z = 0.9;

const WHEEL = make((g) => {
  const planks = Pal.timberLight, seam = Pal.timberDark;
  // Three planks pegged into one solid disc, with two cleats across them.
  g.with(TURN_Z, () => g.cyl(0, -0.065, 0, WHEEL_R, WHEEL_R, 0.13, 12, planks, { surf: Surf.Wood, grime: 0.3 }));
  for (const z of [-0.13, 0.13]) g.box(0, -0.36, z, 0.14, 0.72, 0.03, seam, { surf: Surf.Wood });
  for (const y of [-0.235, 0.165]) g.box(0, y, 0, 0.17, 0.07, 0.56, seam, { surf: Surf.Wood });
  g.with(TURN_Z, () => g.cyl(0, -0.12, 0, 0.1, 0.1, 0.24, 6, Pal.bronze, { surf: Surf.Glazed }));
});

const CAR = make((g) => {
  const wood = Pal.timber, dark = Pal.timberDark, light = Pal.timberLight;
  // The floor, its two runners and the axles.
  g.box(0, 0.5, -1.15, 0.86, 0.07, 1.4, light, { surf: Surf.Wood });
  for (const s of [-1, 1]) g.box(s * 0.3, 0.41, -1.15, 0.09, 0.09, 1.5, dark, { surf: Surf.Wood });
  for (const z of HUB_Z) g.strut([-0.66, 0.4, z], [0.66, 0.4, z], 0.08, dark);
  for (const s of [-1, 1]) g.strut([s * 0.43, 0.93, -1.85], [s * 0.43, 0.93, -0.5], 0.05, wood);
  // The tall front board, with its two round cut-outs and the quiver of javelins.
  g.box(0, 0.57, -0.5, 0.9, 0.63, 0.07, wood, { surf: Surf.Wood });
  g.box(0, 1.2, -0.5, 0.96, 0.06, 0.1, dark, { surf: Surf.Wood });
  for (const x of [0.02, 0.3]) boss(g, x, 0.88, -0.465, 0.09, 0.012, 6, Pal.bitumen, Surf.Plain, 0.95);
  g.strut([-0.3, 0.58, -0.42], [-0.34, 1.02, -0.42], 0.11, LEATHER, { surf: Surf.Cloth });
  for (const [dx, tx] of [[-0.33, -0.4], [-0.3, -0.3], [-0.27, -0.2]] as const) g.strut([dx, 0.95, -0.42], [tx, 1.52, -0.42], 0.03, light);
  // The pole, the yoke on the necks of the team, and the reins from the driver's hands.
  g.strut([0, 0.62, -0.5], [0, 1.02, YOKE_Z], 0.09, light);
  g.strut([-0.95, 1.03, YOKE_Z], [0.95, 1.03, YOKE_Z], 0.08, dark);
  for (const x of TEAM_X) g.box(x, 0.97, YOKE_Z, 0.14, 0.12, 0.14, dark, { surf: Surf.Wood });
  for (const [hx, tx] of [[-0.28, TEAM_X[0]], [-0.28, TEAM_X[1]], [0.28, TEAM_X[2]], [0.28, TEAM_X[3]]] as const) {
    g.strut([hx, 1.6, -0.38], [tx, 1.08, YOKE_Z + 0.05], 0.03, Pal.reedDark);
  }
});

const CAR_TRIM = make((g) => {
  for (const s of [-1, 1]) g.box(s * 0.405, 0.57, -1.17, 0.05, 0.34, 1.36, W, { surf: Surf.Cloth });
  g.box(0, 0.57, -1.83, 0.86, 0.3, 0.05, W, { surf: Surf.Cloth });
});

const ONAGER_BODY = make((g) => {
  g.box(0, 0.66, -0.26, 0.34, 0.46, 0.5, ONAGER, { taper: 0.95 });
  g.box(0, 0.66, 0.2, 0.37, 0.48, 0.6, ONAGER, { taper: 0.96 });
  g.box(0, 0.62, -0.02, 0.36, 0.16, 0.9, ONAGER_PALE);
  g.box(0, 1.12, -0.05, 0.05, 0.03, 0.9, MANE);
  // A thick neck, a big head with a pale muzzle, tall ears and an upright mane.
  g.strut([0, 0.9, 0.4], [0, 1.1, 0.66], 0.22, ONAGER);
  g.box(0, 0.98, 0.7, 0.2, 0.24, 0.44, ONAGER, { taper: 0.92 });
  g.box(0, 0.98, 0.88, 0.15, 0.15, 0.1, ONAGER_PALE);
  for (const s of [-1, 1]) g.box(s * 0.065, 1.2, 0.56, 0.05, 0.18, 0.05, tint(ONAGER, 0.8));
  g.strut([0, 1.02, 0.38], [0, 1.3, 0.68], 0.07, MANE);
  g.strut([0, 1.0, -0.5], [0, 0.62, -0.6], 0.06, MANE);
});

const ONAGER_LEG = make((g) => {
  g.box(0, -0.66, 0, 0.075, 0.66, 0.085, blend(ONAGER, ONAGER_PALE, 0.35), { taper: 1.7 });
  g.box(0, -0.72, 0.005, 0.09, 0.07, 0.11, MANE);
});

const BEAST: BeastDef = {
  body: ONAGER_BODY,
  leg: ONAGER_LEG,
  hips: [[0.1, 0.72, 0.3], [-0.1, 0.72, 0.3], [0.1, 0.72, -0.34], [-0.1, 0.72, -0.34]],
  stride: 1.6,
};

const CART: CartDef = {
  body: CAR,
  trim: CAR_TRIM,
  wheel: WHEEL,
  hubs: [[-HUB_X, WHEEL_R, HUB_Z[0]], [HUB_X, WHEEL_R, HUB_Z[0]], [-HUB_X, WHEEL_R, HUB_Z[1]], [HUB_X, WHEEL_R, HUB_Z[1]]],
  radius: WHEEL_R,
  beast: BEAST,
  team: TEAM_X.map((x) => [x, TEAM_Z] as const),
  crew: [[0, 0.57, -0.8], [0.14, 0.57, -1.32]],
};

// ------------------------------------------------------------------ standard

const STANDARD: StandardDef = {
  pole: make((g) => {
    g.strut([0, 0, 0], [0, 2.95, 0], 0.09, Pal.timber);
    g.box(0, 2.4, 0, 0.14, 0.09, 0.14, Pal.bronze, { surf: Surf.Glazed });
    g.strut([0, 2.62, 0], [0.75, 2.62, 0], 0.07, Pal.timberDark);
    // A crescent, horns up, round a spike.
    const arc: V3[] = [];
    for (let k = 0; k <= 4; k++) {
      const a = ((150 + k * 60) * Math.PI) / 180;
      arc.push([Math.cos(a) * 0.3, 3.12 + Math.sin(a) * 0.3, 0]);
    }
    for (let k = 0; k < 4; k++) g.strut(arc[k] as V3, arc[k + 1] as V3, 0.1, Pal.gold, { surf: Surf.Glazed });
    g.cyl(0, 2.95, 0, 0.05, 0, 0.45, 4, Pal.gold, { surf: Surf.Glazed });
    g.box(0, 3.07, 0, 0.11, 0.11, 0.11, Pal.gold, { surf: Surf.Glazed });
  }),
  cloth: make((g) => {
    // A thick hanging panel with three tassels, hung from the cross-bar on the +x side.
    g.box(0.4, 1.82, 0, 0.58, 0.8, 0.1, W, { surf: Surf.Cloth });
    g.box(0.4, 2.2, 0, 0.6, 0.1, 0.12, G2, { surf: Surf.Cloth });
    for (const x of [0.2, 0.4, 0.6]) g.box(x, 1.58, 0, 0.08, 0.26, 0.06, G, { surf: Surf.Cloth });
  }),
};

// ----------------------------------------------------------------- dressing

interface Zone { x0: number; x1: number; z0: number; z1: number }
/** The far side, where the sun-bleached backdrop stands. */
const FAR: Zone = { x0: -75, x1: 75, z0: -58, z1: -49.5 };
/** The near edge, under the camera: nothing tall. */
const NEAR: Zone = { x0: -75, x1: 75, z0: 47.5, z1: 58 };
const WEST: Zone = { x0: -75, x1: -62, z0: -57, z1: 57 };
const EAST: Zone = { x0: 62, x1: 75, z0: -57, z1: 57 };
/** Where trees may stand at the ends: back from the near corners, and the east end clear of the sight-lines. */
const WEST_TALL: Zone = { ...WEST, z1: 38 };
const EAST_TALL: Zone = { ...EAST, z1: 0 };

const X_LIMIT = FIELD_SLAB.x1 - 1.5;
const Z_LIMIT = FIELD_SLAB.z1 - 1.5;

/** A boundary stone: plinth, tapering shaft, a tiara of bands and the signs of the gods. */
function kudurru(g: Geo, x: number, y: number, z: number, rot: number): void {
  g.at(x, y, z, rot, () => {
    g.box(0, -0.15, 0, 0.95, 0.35, 0.75, STONE_DARK, { grime: 0.6 });
    g.box(0, 0.2, 0, 0.64, 0.95, 0.44, STONE, { taper: [0.88, 0.9], grime: 0.4 });
    g.box(0, 0.5, 0, 0.7, 0.07, 0.5, STONE_DARK);
    g.box(0, 1.15, 0, 0.52, 0.42, 0.38, STONE, { taper: 0.72 });
    g.cyl(0, 1.57, 0, 0.17, 0, 0.36, 6, STONE_DARK);
    boss(g, -0.14, 0.88, 0.2, 0.09, 0.03, 6, Pal.saffron, Surf.Plain, 0.9);
    boss(g, 0.14, 0.88, 0.2, 0.09, 0.03, 6, Pal.lapis, Surf.Plain, 0.9);
    boss(g, 0, 0.7, 0.2, 0.06, 0.03, 5, Pal.madder, Surf.Plain, 0.9);
    g.strut([0.16, 0.45, 0.2], [0.04, 0.34, 0.2], 0.04, STONE_DARK);
    g.strut([0.04, 0.34, 0.2], [0.18, 0.22, 0.2], 0.04, STONE_DARK);
    g.strut([0.18, 0.22, 0.2], [0.04, 0.1, 0.2], 0.04, STONE_DARK);
  });
}

/** A stele in registers, like the Stele of the Vultures: a slab with bands of carving and a round head. */
function stele(g: Geo, x: number, y: number, z: number, rot: number): void {
  g.at(x, y, z, rot, () => {
    g.box(0, -0.2, 0, 1.2, 0.35, 0.5, STONE_DARK, { grime: 0.6 });
    g.box(0, 0.15, 0, 0.95, 1.9, 0.24, STONE, { taper: [0.9, 1], grime: 0.4 });
    for (const y0 of [0.4, 0.95, 1.5]) g.box(0, y0, 0.11, 0.8, 0.28, 0.05, tint(STONE, 0.78));
    for (const [vx, vy] of [[-0.22, 1.58], [0.1, 1.64], [0.26, 1.54]] as const) g.box(vx, vy, 0.145, 0.12, 0.08, 0.03, SPOT);
    g.box(0, 2.05, 0, 0.8, 0.22, 0.24, STONE, { taper: [0.6, 1] });
  });
}

/** A roadside shrine: a mudbrick cella on a platform, an altar, horned roof corners and a pole with a cloth. */
function shrine(g: Geo, x: number, y: number, z: number, rot: number): void {
  g.at(x, y, z, rot, () => {
    g.box(0, -0.4, 0, 4.0, 0.65, 3.6, Pal.mudbrickDark, { surf: Surf.Brick, grime: 0.6 });
    g.box(0, 0.25, -0.2, 2.3, 1.55, 1.8, Pal.plaster, { surf: Surf.Plaster, grime: 0.4 });
    g.box(0, 1.8, -0.2, 2.5, 0.2, 2.0, Pal.mudbrickLight, { surf: Surf.Brick });
    for (const s of [-1, 1]) g.box(s * 1.0, 2.0, 0.62, 0.22, 0.32, 0.22, Pal.mudbrickLight, { taper: 0.5, surf: Surf.Brick });
    g.box(0, 0.25, 0.7, 0.8, 1.1, 0.06, Pal.doorDark);
    g.box(0, 0.25, 1.4, 0.7, 0.45, 0.5, Pal.limestone, { surf: Surf.Stone });
    g.box(0, 0.7, 1.4, 0.36, 0.07, 0.3, Pal.bronze, { surf: Surf.Glazed });
    for (const s of [-1, 1]) g.box(s * 1.8, 0.25, 1.25, 0.25, 0.5, 1.1, Pal.mudbrick, { surf: Surf.Brick });
    g.strut([1.5, 0.25, 1.4], [1.5, 2.6, 1.4], 0.07, Pal.timber);
    g.quad([1.5, 2.55, 1.4], [2.05, 2.5, 1.4], [2.05, 1.9, 1.4], [1.5, 1.95, 1.4], Pal.madder, Surf.Cloth, true);
  });
}

/** A shaduf: two mudbrick pillars, a lever with a counterweight, a bucket and the pit it dips into. */
function shaduf(g: Geo, x: number, y: number, z: number, rot: number): void {
  g.at(x, y, z, rot, () => {
    for (const s of [-1, 1]) g.box(s * 0.5, -0.2, 0, 0.42, 2.2, 0.42, Pal.mudbrick, { surf: Surf.Brick, taper: 0.9, grime: 0.5 });
    g.strut([-0.6, 2.0, 0], [0.6, 2.0, 0], 0.12, Pal.timberDark);
    g.strut([0, 2.4, -1.25], [0, 1.65, 1.6], 0.1, Pal.timber);
    g.box(0, 1.95, -1.3, 0.5, 0.45, 0.5, Pal.earth, { grime: 0.5 });
    g.strut([0, 1.65, 1.6], [0, 0.5, 1.6], 0.03, Pal.reedDark);
    g.cyl(0, 0.1, 1.6, 0.2, 0.26, 0.4, 6, LEATHER);
    g.box(0, -0.3, 2.0, 1.3, 0.4, 0.9, Pal.waterShallow);
    g.box(0, -0.3, 2.6, 1.7, 0.5, 0.3, Pal.mudbrickDark, { surf: Surf.Brick });
    g.box(0, -0.3, 1.4, 1.7, 0.5, 0.3, Pal.mudbrickDark, { surf: Surf.Brick });
    for (const s of [-1, 1]) g.box(s * 0.8, -0.3, 2.0, 0.3, 0.5, 0.9, Pal.mudbrickDark, { surf: Surf.Brick });
  });
}

/** A low irrigation ditch along x: a bank each side and a strip of water between. */
function ditch(g: Geo, x0: number, x1: number, z: number, rng: Rng): void {
  for (let x = x0; x < x1; x += 2) {
    const cx = x + 1;
    const hc = fieldHeight(cx, z);
    for (const s of [-1, 1]) {
      const zz = z + s * 0.95, hh = fieldHeight(cx, zz);
      g.box(cx, hh - 0.35, zz, 2.02, 0.7 + rng.range(0, 0.06), 0.75, vary(Pal.mudbrickDark, 0.08, rng.next()), { taper: [1, 0.78], surf: Surf.Brick, grime: 0.4 });
    }
    g.box(cx, hc - 0.2, z, 2.05, 0.24, 1.15, Pal.waterShallow);
  }
}

/** A patch of stubble with a few stooks of barley sheaves standing in it. */
function stubble(g: Geo, x0: number, z0: number, cols: number, rows: number, rng: Rng): void {
  const sx = 3.4, sz = 3.0;
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      const cx = x0 + i * sx + sx / 2, cz = z0 + j * sz + sz / 2;
      const hs = [fieldHeight(cx - sx / 2, cz - sz / 2), fieldHeight(cx + sx / 2, cz - sz / 2), fieldHeight(cx - sx / 2, cz + sz / 2), fieldHeight(cx + sx / 2, cz + sz / 2)];
      const lo = Math.min(...hs), hi = Math.max(...hs);
      g.box(cx, lo - 0.1, cz, sx - 0.08, hi - lo + 0.14, sz - 0.08, blend(Pal.dryGrass, Pal.barley, 0.4 + 0.3 * ((i + j) % 2)), { noBottom: true });
    }
  }
  for (let n = 0; n < 8; n++) {
    const x = x0 + rng.range(1, cols * sx - 1), z = z0 + rng.range(1, rows * sz - 1);
    g.box(x, fieldHeight(x, z) - 0.1, z, 0.46, 0.8, 0.46, vary(SHEAF, 0.1, rng.next()), { taper: 0.35, surf: Surf.Reed });
  }
}

/** Mudbrick stubs: what is left of a field's boundary wall. */
function stubs(g: Geo, x0: number, x1: number, z: number, rng: Rng): void {
  for (let x = x0; x < x1; x += rng.range(1.0, 2.0)) {
    if (rng.chance(0.25)) continue;
    const zz = z + rng.range(-0.15, 0.15);
    g.box(x, fieldHeight(x, zz) - 0.2, zz, rng.range(0.7, 1.3), 0.2 + rng.range(0.25, 0.5), 0.5, vary(Pal.mudbrick, 0.1, rng.next()), { surf: Surf.Brick, rotY: rng.range(-0.1, 0.1), grime: 0.5 });
  }
}

/** A wattle fence along a line, in stretches that each follow the ground. */
function fenceRun(g: Geo, x0: number, x1: number, z: number, height: number, rng: Rng): void {
  for (let x = x0; x < x1; x += 4) {
    const xe = Math.min(x1, x + 4);
    const base = Math.min(fieldHeight(x, z), fieldHeight(xe, z)) - 0.12;
    wattleFence(g, [x, z], [xe, z], base, height, rng);
  }
}

function buildDressing(seed: number, km?: KitMaterial): Mesh {
  const rng = new Rng(seed);
  const g = new Geo();
  const taken: { x: number; z: number; r: number }[] = [];

  const legal = (x: number, z: number): boolean => (Math.abs(x) > 60 || Math.abs(z) > 46) && Math.abs(x) < X_LIMIT && Math.abs(z) < Z_LIMIT;
  const free = (x: number, z: number, r: number): boolean => legal(x, z) && taken.every((t) => Math.hypot(t.x - x, t.z - z) > t.r + r);
  const claim = (x: number, z: number, r: number): void => {
    taken.push({ x, z, r });
  };
  const claimLine = (x0: number, z0: number, x1: number, z1: number, r: number): void => {
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / (r * 1.5)));
    for (let i = 0; i <= n; i++) claim(x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n, r);
  };
  /** Try to put `count` things in a zone, each clear of everything claimed so far. */
  const scatter = (zone: Zone, count: number, r: number, place: (x: number, z: number) => void): void => {
    for (let n = 0, tries = 0; n < count && tries < count * 14; tries++) {
      const x = rng.range(zone.x0, zone.x1), z = rng.range(zone.z0, zone.z1);
      if (!free(x, z, r)) continue;
      claim(x, z, r);
      place(x, z);
      n++;
    }
  };
  const ground = (x: number, z: number): number => fieldHeight(x, z);

  // ---- The things with character come first, and keep their ground.
  kudurru(g, -18, ground(-18, -50.5) - 0.1, -50.5, 0.15);
  claim(-18, -50.5, 1.8);
  stele(g, 31, ground(31, -50) - 0.15, -50, -0.2);
  claim(31, -50, 1.8);
  shrine(g, -68, ground(-68, 12) + 0.1, 12, Math.PI / 2);
  claim(-68, 12, 4.8);
  shaduf(g, -69, ground(-69, -20) + 0.1, -20, Math.PI / 2);
  claim(-69, -20, 3.6);
  for (const [rx, rz] of [[-72.5, -13], [-71, -11.5], [-72.8, -10.5]] as const) {
    g.box(rx, ground(rx, rz) - 0.1, rz, 0.95, 1.5, 0.95, vary(Pal.reed, 0.1, rng.next()), { taper: 0.25, surf: Surf.Reed });
  }
  claim(-72, -12, 2.2);

  // A sheepfold at the east end, with its flock.
  {
    const cx = 69, cz = -26, hw = 2.4, hd = 1.9;
    const base = Math.min(ground(cx - hw, cz - hd), ground(cx + hw, cz - hd), ground(cx - hw, cz + hd), ground(cx + hw, cz + hd)) - 0.12;
    wattleFence(g, [cx - hw, cz - hd], [cx + hw, cz - hd], base, 0.85, rng);
    wattleFence(g, [cx - hw, cz + hd], [cx + hw, cz + hd], base, 0.85, rng);
    wattleFence(g, [cx - hw, cz - hd], [cx - hw, cz + hd], base, 0.85, rng);
    wattleFence(g, [cx + hw, cz - hd], [cx + hw, cz + hd], base, 0.85, rng);
    for (const [dx, dz] of [[-0.9, -0.5], [0.4, 0.4], [1.2, -0.6]] as const) sheep(g, cx + dx, ground(cx + dx, cz + dz), cz + dz, rng.range(0, Math.PI * 2), rng, rng.chance(0.4));
    claim(cx, cz, 4.2);
  }

  // The near edge: an irrigation ditch and its fence on the left, a stubble field and its boundary on the right.
  ditch(g, -52, -24, 51.5, rng);
  claimLine(-52, 51.5, -24, 51.5, 1.8);
  fenceRun(g, -56, -30, 55.6, 0.7, rng);
  claimLine(-56, 55.6, -30, 55.6, 1.2);
  stubble(g, 12, 49.5, 10, 2, rng);
  for (const sx of [17, 26, 35, 44]) claim(sx, 52.5, 8);
  stubs(g, 12, 47, 48.3, rng);
  for (const [rx, rz, rs] of [[-53.5, 51.5, 0.45], [-52.4, 52.6, 0.4], [-23, 51.2, 0.45], [-22, 52.4, 0.4], [-24.5, 50.6, 0.4]] as const) reedClump(g, rx, ground(rx, rz), rz, rng, rs);

  // ---- The far side: a line of date palms, a second rank, and reeds under them.
  for (let x = -73; x < 74; x += rng.range(4.8, 7.2)) {
    if (rng.chance(0.2)) continue;
    const z = -rng.range(51, 54.5);
    if (!free(x, z, 1.4)) continue;
    claim(x, z, 1.4);
    palm(g, x, ground(x, z) - 0.15, z, rng.range(4, 6.5), rng);
  }
  scatter({ x0: -73, x1: 73, z0: -58, z1: -55.5 }, 5, 2, (x, z) => palm(g, x, ground(x, z) - 0.15, z, rng.range(4.2, 6.8), rng));
  scatter(WEST_TALL, 5, 2.2, (x, z) => palm(g, x, ground(x, z) - 0.15, z, rng.range(4, 6.4), rng));
  scatter(EAST_TALL, 3, 2.2, (x, z) => palm(g, x, ground(x, z) - 0.15, z, rng.range(4, 6.4), rng));
  // The reed bed along the far ditch.
  for (let n = 0, tries = 0; n < 18 && tries < 60; tries++) {
    const x = rng.range(-46, 14), z = -rng.range(47.6, 50);
    if (!free(x, z, 0.5)) continue;
    reedClump(g, x, ground(x, z), z, rng, rng.range(0.9, 1.3));
    n++;
  }

  // ---- Trees: poplars at the corners, tamarisk in the scrub.
  scatter({ x0: -75, x1: -62, z0: -58, z1: -40 }, 2, 2.2, (x, z) => poplar(g, x, ground(x, z), z, rng.range(5.5, 8), rng));
  scatter({ x0: 62, x1: 75, z0: -58, z1: -35 }, 2, 2.2, (x, z) => poplar(g, x, ground(x, z), z, rng.range(5.5, 8), rng));
  scatter(FAR, 1, 2.2, (x, z) => poplar(g, x, ground(x, z), z, rng.range(5.5, 7.5), rng));
  scatter(FAR, 4, 2.2, (x, z) => tamarisk(g, x, ground(x, z), z, rng.range(2.6, 3.8), rng));
  scatter(WEST_TALL, 3, 2.2, (x, z) => tamarisk(g, x, ground(x, z), z, rng.range(2.6, 3.6), rng));
  scatter(EAST_TALL, 2, 2.2, (x, z) => tamarisk(g, x, ground(x, z), z, rng.range(2.6, 3.6), rng));

  // ---- Low things anywhere: scrub, reeds on the near edge, stones.
  scatter(NEAR, 8, 1.2, (x, z) => shrub(g, x, ground(x, z), z, rng, rng.range(0.7, 1)));
  scatter(WEST, 5, 1.2, (x, z) => shrub(g, x, ground(x, z), z, rng, rng.range(0.8, 1.3)));
  scatter(EAST, 5, 1.2, (x, z) => shrub(g, x, ground(x, z), z, rng, rng.range(0.8, 1.3)));
  scatter(FAR, 5, 1.2, (x, z) => shrub(g, x, ground(x, z), z, rng, rng.range(0.8, 1.3)));
  scatter(NEAR, 8, 0.8, (x, z) => reedClump(g, x, ground(x, z), z, rng, rng.range(0.38, 0.5)));
  scatter(EAST, 3, 0.9, (x, z) => reedClump(g, x, ground(x, z), z, rng, rng.range(0.8, 1.2)));
  scatter(NEAR, 4, 1.1, (x, z) => rock(g, x, ground(x, z), z, rng, rng.range(0.6, 1)));
  scatter(FAR, 3, 1.4, (x, z) => rock(g, x, ground(x, z), z, rng, rng.range(0.8, 1.5)));
  scatter(WEST, 3, 1.4, (x, z) => rock(g, x, ground(x, z), z, rng, rng.range(0.8, 1.4)));
  scatter(EAST, 3, 1.4, (x, z) => rock(g, x, ground(x, z), z, rng, rng.range(0.8, 1.4)));

  const mesh = kitMesh(g.build(), km);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

// ----------------------------------------------------------------------- kit

export const TWO_RIVERS_WAR: WarKit = {
  gear: GEAR,
  soldier,
  cart: CART,
  standard: STANDARD,
  dust: blend(blend(Pal.sand, Pal.path, 0.6), Pal.wool, 0.2),
  dressing: buildDressing,
};
