import { Color, Matrix4, type BufferGeometry, type Mesh } from 'three';
import { Rng } from '../../core/rng';
import { Geo, Surf } from '../geo';
import { kitMesh, type KitMaterial } from '../material';
import { Pal, blend, tint, vary } from '../palette';
import { rock, shrub } from '../parts';
import { FIELD_SLAB, fieldHeight, type GearDef, type WarKit } from '../warband';
import { cypress, drystone, horns, olive, pine, pithos, vineRow } from './parts';

/**
 * The war kit of the Aegean: figure-of-eight and tower shields of ox-hide,
 * helmets of boar's tusk, bronze corslets of the Dendra kind, long spears,
 * light two-horse chariots and a labrys on a pole. The field is a coastal
 * plain under hills: an olive grove behind a terrace wall, pines and cypresses
 * on the far side, scrub and stones near the camera.
 *
 * Gear is modelled the way warband.ts asks: along +y with the grip at the
 * origin for the hands, facing +z for the shield. Pieces that take the army's
 * colour (`sided`) are modelled in white and light grey.
 */

// ------------------------------------------------------------------ colours

const WHITE = new Color(1, 1, 1);
const SHADE = new Color(0.8, 0.8, 0.8);
const GREY = new Color(0.62, 0.62, 0.62);
const BRONZE = Pal.bronze;
const BRONZE_DARK = tint(Pal.bronze, 0.78);
const BRONZE_BRIGHT = blend(Pal.bronze, Pal.gold, 0.35);
const IVORY = new Color(0xe9e0c6);
const IVORY_DARK = new Color(0xb9a982);
const LEATHER = new Color(0x7a4a2d);
const HORSE = new Color(0x86512f);
const HORSE_DARK = new Color(0x6a3e24);
const MANE = new Color(0x2b1c14);
const OCHRE_DUST = blend(Pal.bayDust, Pal.bayEarth, 0.3);

const make = (fn: (g: Geo) => void): BufferGeometry => {
  const g = new Geo();
  fn(g);
  return g.build();
};

// --------------------------------------------------------------------- gear

type V2 = readonly [number, number];

/** An octagon, counter-clockwise, as one lobe of a figure-of-eight shield. */
function lobe(cx: number, cy: number, rx: number, ry: number): V2[] {
  const out: V2[] = [];
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) * Math.PI) / 4;
    out.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
  }
  return out;
}

/** A tall shield outline with a curved top, counter-clockwise from +z. */
function towerOutline(hw: number, y0: number, y1: number, arch: number): V2[] {
  return [[-hw, y0], [hw, y0], [hw, y1 - arch], [hw * 0.72, y1 - arch * 0.35], [0, y1], [-hw * 0.72, y1 - arch * 0.35], [-hw, y1 - arch]];
}

/** A spear: shaft from butt to tip, then a leaf-shaped head. */
function spear(g: Geo, butt: number, tip: number, shaft: number, head: number, headW: number, headCol: Color): void {
  g.strut([0, butt, 0], [0, tip, 0], shaft, Pal.timberLight);
  g.lathe(0, tip - 0.04, 0, [[shaft * 0.9, 0], [headW, head * 0.32], [0, head]], 4, headCol, { surf: Surf.Glazed });
}

function javelin(g: Geo, head: Color): void {
  g.strut([0, -0.5, 0], [0, 0.9, 0], 0.045, Pal.timberLight);
  g.lathe(0, 0.88, 0, [[0.03, 0], [0.055, 0.04], [0, 0.17]], 4, head, { surf: Surf.Glazed });
}

/** A boar's-tusk helmet: a pale ridged cone with a knob. */
function tuskHelm(g: Geo): void {
  g.lathe(0, 0.15, 0, [[0.19, 0], [0.19, 0.09], [0.145, 0.19], [0.04, 0.27]], 6, IVORY, { noCaps: true });
  g.cyl(0, 0.2, 0, 0.2, 0.2, 0.04, 6, IVORY_DARK, { noCaps: true });
  g.cyl(0, 0.285, 0, 0.175, 0.175, 0.035, 6, IVORY_DARK, { noCaps: true });
  g.box(0, 0.39, 0, 0.07, 0.08, 0.07, IVORY_DARK, { taper: 0.7 });
}

/** A Dendra corslet: breastplate, high collar, shoulder pieces and a belt plate. */
function corslet(g: Geo): void {
  g.box(0, 0.08, 0, 0.39, 0.4, 0.26, BRONZE, { taper: [1.06, 1.0], surf: Surf.Glazed });
  g.box(0, 0.44, 0, 0.3, 0.13, 0.26, BRONZE_BRIGHT, { taper: 1.1, surf: Surf.Glazed });
  for (const s of [-1, 1]) g.box(s * 0.255, 0.38, 0, 0.15, 0.12, 0.19, BRONZE_BRIGHT, { taper: 0.9, surf: Surf.Glazed });
  g.box(0, -0.04, 0, 0.42, 0.13, 0.27, BRONZE_DARK, { surf: Surf.Glazed });
}

/** The four flounces of a priestess's bell skirt, top to bottom: [y of the bottom, height, width and depth at the bottom, width and depth at the top]. */
const FLOUNCES: readonly (readonly [number, number, number, number, number, number])[] = [
  [-0.22, 0.17, 0.42, 0.34, 0.38, 0.3],
  [-0.39, 0.17, 0.46, 0.38, 0.42, 0.34],
  [-0.56, 0.17, 0.5, 0.42, 0.46, 0.38],
  [-0.72, 0.16, 0.55, 0.46, 0.5, 0.42],
];

/** One flounce of that skirt, in one colour. */
function flounce(g: Geo, i: number, color: Color): void {
  const [y0, h, wb, db, wt, dt] = FLOUNCES[i] as readonly [number, number, number, number, number, number];
  g.box(0, y0, 0, wb, h, db, color, { taper: [wt / wb, dt / db], surf: Surf.Cloth });
}

/** The wood of a herald's staff, and the grey-brown of an elder's beard. */
const OLIVE_WOOD = blend(Pal.timberLight, Pal.olive, 0.2);
const BEARD = new Color(0x3d2f27);

const GEAR: Record<string, GearDef> = {
  // ---- the right hand
  spearFlint: { anchor: 'handR', geo: make((g) => spear(g, -0.75, 1.14, 0.05, 0.25, 0.065, Pal.bayCrag)) },
  spearBronze: { anchor: 'handR', geo: make((g) => spear(g, -0.75, 1.1, 0.05, 0.36, 0.085, BRONZE_BRIGHT)) },
  spearGuard: {
    anchor: 'handR',
    geo: make((g) => {
      spear(g, -0.85, 1.3, 0.055, 0.48, 0.1, BRONZE_BRIGHT);
      g.cyl(0, 1.2, 0, 0.065, 0.065, 0.1, 6, BRONZE_DARK, { surf: Surf.Glazed });
      g.cyl(0, -0.95, 0, 0, 0.05, 0.12, 4, BRONZE_DARK, { surf: Surf.Glazed });
    }),
  },
  javelinFlint: { anchor: 'handR', geo: make((g) => javelin(g, Pal.bayCrag)) },
  javelinBronze: { anchor: 'handR', geo: make((g) => javelin(g, BRONZE_BRIGHT)) },
  sword: {
    anchor: 'handR',
    geo: make((g) => {
      g.box(0, -0.1, 0, 0.07, 0.07, 0.07, BRONZE_DARK, { surf: Surf.Glazed });
      g.strut([0, -0.04, 0], [0, 0.07, 0], 0.05, LEATHER);
      g.box(0, 0.04, 0, 0.06, 0.05, 0.24, BRONZE_DARK, { surf: Surf.Glazed });
      g.box(0, 0.08, 0, 0.035, 0.67, 0.12, BRONZE_BRIGHT, { taper: [1, 0.45], surf: Surf.Glazed });
    }),
  },

  // A herald's staff: an olive-wood shaft with a small bronze acorn on top.
  heraldStaff: {
    anchor: 'handR',
    geo: make((g) => {
      g.strut([0, -0.95, 0], [0, 0.72, 0], 0.05, OLIVE_WOOD);
      g.lathe(0, 0.7, 0, [[0.03, 0], [0.065, 0.04], [0.05, 0.09], [0, 0.15]], 6, BRONZE_BRIGHT, { surf: Surf.Glazed });
    }),
  },
  // Two fillets of wool knotted just under the top, in the army's colour.
  heraldFillets: {
    anchor: 'handR', sided: true,
    geo: make((g) => {
      g.box(0, 0.57, 0, 0.09, 0.05, 0.09, SHADE, { surf: Surf.Cloth });
      for (const s of [-1, 1]) g.quad([s * 0.03, 0.6, -0.02], [s * 0.03, 0.6, 0.02], [s * 0.13, 0.34, 0.03], [s * 0.13, 0.34, -0.01], WHITE, Surf.Cloth, true);
    }),
  },
  // A sistrum: a bronze loop with a cross-bar, on a wooden handle.
  sistrum: {
    anchor: 'handR',
    geo: make((g) => {
      g.strut([0, -0.06, 0], [0, 0.07, 0], 0.05, Pal.timberDark);
      const loop: readonly (readonly [number, number, number])[] = [[-0.09, 0.07, 0], [-0.1, 0.2, 0], [-0.05, 0.27, 0], [0.05, 0.27, 0], [0.1, 0.2, 0], [0.09, 0.07, 0]];
      for (let i = 0; i < loop.length - 1; i++) g.strut(loop[i] as readonly [number, number, number], loop[i + 1] as readonly [number, number, number], 0.035, BRONZE_BRIGHT, { surf: Surf.Glazed });
      g.strut([-0.09, 0.07, 0], [0.09, 0.07, 0], 0.035, BRONZE_BRIGHT, { surf: Surf.Glazed });
      g.strut([-0.095, 0.15, 0], [0.095, 0.15, 0], 0.025, BRONZE_DARK, { surf: Surf.Glazed });
    }),
  },

  // ---- the left hand
  // A lyre: a sound box, two arms, a cross-bar and two strings, facing +z.
  lyre: {
    anchor: 'handL',
    geo: make((g) => {
      g.box(0, -0.13, 0, 0.13, 0.13, 0.08, Pal.timberLight);
      for (const s of [-1, 1]) {
        g.strut([s * 0.05, 0, 0], [s * 0.15, 0.12, 0], 0.035, Pal.timber);
        g.strut([s * 0.15, 0.12, 0], [s * 0.12, 0.26, 0], 0.035, Pal.timber);
        g.strut([s * 0.03, -0.01, 0.005], [s * 0.03, 0.24, 0.005], 0.012, IVORY);
      }
      g.strut([-0.14, 0.26, 0], [0.14, 0.26, 0], 0.04, BRONZE_BRIGHT, { surf: Surf.Glazed });
    }),
  },
  bow: {
    anchor: 'handL',
    geo: make((g) => {
      const pts: readonly (readonly [number, number, number])[] = [[0, -0.5, -0.22], [0, -0.27, -0.07], [0, -0.07, 0], [0, 0.07, 0], [0, 0.27, -0.07], [0, 0.5, -0.22]];
      for (let i = 0; i < pts.length - 1; i++) g.strut(pts[i] as readonly [number, number, number], pts[i + 1] as readonly [number, number, number], 0.05, Pal.timberDark);
      g.strut([0, -0.5, -0.22], [0, 0.5, -0.22], 0.03, Pal.wool);
      g.box(0, -0.06, 0.005, 0.07, 0.12, 0.07, LEATHER);
    }),
  },

  // ---- shields
  figShield: {
    anchor: 'shield', sided: true,
    geo: make((g) => {
      g.extrude(lobe(0, 0.17, 0.225, 0.24), 0, 0.04, WHITE, { surf: Surf.Cloth });
      g.extrude(lobe(0, -0.38, 0.25, 0.33), 0, 0.04, WHITE, { surf: Surf.Cloth });
    }),
  },
  figShieldTrim: {
    anchor: 'shield',
    geo: make((g) => {
      g.extrude(lobe(0, 0.17, 0.28, 0.29), -0.035, 0.02, Pal.whitewash, { surf: Surf.Cloth });
      g.extrude(lobe(0, -0.38, 0.31, 0.4), -0.035, 0.02, Pal.whitewash, { surf: Surf.Cloth });
      g.box(0, -0.66, 0.04, 0.07, 1.06, 0.03, Pal.pitch, { surf: Surf.Cloth });
    }),
  },
  towerFace: {
    anchor: 'shield', sided: true,
    geo: make((g) => g.extrude(towerOutline(0.25, -0.71, 0.38, 0.17), 0, 0.04, WHITE, { surf: Surf.Cloth })),
  },
  towerRim: {
    anchor: 'shield',
    geo: make((g) => {
      g.extrude(towerOutline(0.31, -0.77, 0.44, 0.18), -0.035, 0.02, BRONZE, { surf: Surf.Glazed });
      g.box(0, -0.06, 0.04, 0.15, 0.15, 0.05, BRONZE_BRIGHT, { taper: 0.6, surf: Surf.Glazed });
      g.box(0, -0.71, 0.04, 0.05, 1.09, 0.03, BRONZE_DARK, { surf: Surf.Glazed });
    }),
  },

  // ---- the head
  capLeather: { anchor: 'head', geo: make((g) => g.cyl(0, 0.16, 0, 0.175, 0.15, 0.17, 8, LEATHER, { surf: Surf.Cloth })) },
  tuskHelm: { anchor: 'head', geo: make(tuskHelm) },
  bronzeHelm: {
    anchor: 'head',
    geo: make((g) => {
      g.cyl(0, 0.15, 0, 0.185, 0.13, 0.2, 8, BRONZE_BRIGHT, { surf: Surf.Glazed });
      for (const s of [-1, 1]) g.box(s * 0.145, 0.0, 0.01, 0.04, 0.22, 0.2, BRONZE, { surf: Surf.Glazed });
    }),
  },
  headband: { anchor: 'head', sided: true, geo: make((g) => g.cyl(0, 0.19, 0, 0.16, 0.16, 0.055, 8, WHITE, { surf: Surf.Cloth, noCaps: true })) },
  shockPlume: {
    anchor: 'head', sided: true,
    geo: make((g) => {
      g.box(0, 0.33, -0.02, 0.06, 0.2, 0.36, WHITE, { taper: [1, 0.7], surf: Surf.Cloth });
      g.strut([0, 0.48, -0.2], [0, 0.14, -0.3], 0.06, WHITE, { surf: Surf.Cloth });
    }),
  },
  plumeTall: {
    anchor: 'head', sided: true,
    geo: make((g) => {
      g.strut([0, 0.38, 0], [0, 0.5, 0], 0.06, SHADE, { surf: Surf.Cloth });
      g.box(0, 0.46, -0.02, 0.07, 0.42, 0.32, WHITE, { taper: [0.75, 0.45], surf: Surf.Cloth });
      g.strut([0, 0.82, -0.06], [0, 0.48, -0.3], 0.06, SHADE, { surf: Surf.Cloth });
    }),
  },

  // Long dark hair hanging down the back to the shoulders, and a lock in front of each ear.
  hairLong: {
    anchor: 'head',
    geo: make((g) => {
      g.box(0, -0.2, -0.15, 0.25, 0.48, 0.07, MANE, { taper: [0.8, 1] });
      for (const s of [-1, 1]) g.box(s * 0.14, -0.1, 0.0, 0.04, 0.34, 0.1, MANE, { taper: [1, 0.8] });
    }),
  },
  // A tall flat-topped polos, with a gold band at its foot.
  polos: {
    anchor: 'head',
    geo: make((g) => {
      g.cyl(0, 0.27, 0, 0.15, 0.17, 0.24, 8, Pal.whitewash, { surf: Surf.Cloth });
      g.cyl(0, 0.27, 0, 0.16, 0.16, 0.045, 8, BRONZE_BRIGHT, { surf: Surf.Glazed, noCaps: true });
    }),
  },
  // A thin gold diadem across the brow.
  diadem: { anchor: 'head', geo: make((g) => g.cyl(0, 0.2, 0, 0.165, 0.165, 0.04, 8, BRONZE_BRIGHT, { surf: Surf.Glazed, noCaps: true })) },
  // A broad low travelling hat of straw.
  petasos: {
    anchor: 'head',
    geo: make((g) => {
      g.cyl(0, 0.24, 0, 0.29, 0.27, 0.03, 8, Pal.timberLight, { surf: Surf.Cloth });
      g.cyl(0, 0.26, 0, 0.17, 0.14, 0.1, 8, Pal.timberLight, { surf: Surf.Cloth });
    }),
  },
  // A short grey-brown beard.
  beard: { anchor: 'head', geo: make((g) => g.box(0, -0.06, 0.1, 0.2, 0.2, 0.06, BEARD, { taper: [0.7, 1] })) },

  // ---- the body
  // A bodice cinched at the waist with a band in the army's colour.
  waistBand: { anchor: 'body', sided: true, geo: make((g) => g.box(0, -0.06, 0, 0.42, 0.14, 0.29, WHITE, { surf: Surf.Cloth })) },
  // A herald's cloak: a long panel down the back with the shoulders covered.
  heraldCloak: {
    anchor: 'body', sided: true,
    geo: make((g) => {
      g.box(0, -0.55, -0.16, 0.56, 1.05, 0.05, WHITE, { taper: [0.82, 1], surf: Surf.Cloth });
      for (const s of [-1, 1]) g.box(s * 0.2, 0.39, 0, 0.2, 0.1, 0.28, WHITE, { surf: Surf.Cloth });
    }),
  },
  // A pale wrap over the left shoulder and across the chest, with a fringe.
  heraldMantle: {
    anchor: 'body',
    geo: make((g) => {
      g.strut([-0.18, 0.47, 0.15], [0.08, 0.0, 0.16], 0.1, Pal.wool, { surf: Surf.Cloth });
      g.strut([0.08, 0.0, 0.17], [0.12, -0.12, 0.17], 0.1, Pal.saffron, { surf: Surf.Cloth });
    }),
  },
  corslet: { anchor: 'body', geo: make(corslet) },
  sash: { anchor: 'body', sided: true, geo: make((g) => g.strut([0.17, 0.47, 0.135], [-0.15, 0.02, 0.135], 0.075, WHITE, { surf: Surf.Cloth })) },
  sashOver: { anchor: 'body', sided: true, geo: make((g) => g.strut([0.17, 0.46, 0.155], [-0.15, 0.02, 0.155], 0.075, WHITE, { surf: Surf.Cloth })) },
  javelinsBack: {
    anchor: 'body',
    geo: make((g) => {
      for (const s of [-1, 1]) {
        g.strut([s * 0.1, -0.15, -0.17], [-s * 0.08, 0.72, -0.17], 0.04, Pal.timberLight);
        g.lathe(-s * 0.08, 0.7, -0.17, [[0.025, 0], [0.045, 0.035], [0, 0.13]], 4, Pal.bayCrag);
      }
    }),
  },
  quiver: {
    anchor: 'body',
    geo: make((g) => {
      g.strut([0.1, -0.02, -0.19], [0.18, 0.6, -0.19], 0.14, LEATHER, { surf: Surf.Cloth });
      g.box(0.14, 0.2, -0.19, 0.2, 0.05, 0.16, BRONZE_DARK);
    }),
  },
  quiverFlights: {
    anchor: 'body', sided: true,
    geo: make((g) => {
      for (const [x, tilt] of [[0.14, -0.05], [0.185, 0], [0.23, 0.05]] as const) g.strut([0.18 + tilt * 0.5, 0.58, -0.19], [x + 0.02, 0.78, -0.19 + tilt], 0.05, WHITE, { surf: Surf.Cloth });
    }),
  },
  shockCloak: {
    anchor: 'body', sided: true,
    geo: make((g) => {
      g.box(0, 0.1, -0.15, 0.46, 0.4, 0.05, WHITE, { surf: Surf.Cloth });
      for (const s of [-1, 1]) g.box(s * 0.2, 0.39, 0, 0.2, 0.1, 0.28, WHITE, { surf: Surf.Cloth });
    }),
  },
  cloakGuard: { anchor: 'body', sided: true, geo: make((g) => g.box(0, -0.12, -0.15, 0.46, 0.64, 0.05, WHITE, { surf: Surf.Cloth })) },

  // ---- the kilt
  // A priestess's skirt: whitewash and saffron flounces, the middle one left for the army's colour.
  flouncesSaffron: {
    anchor: 'hips',
    geo: make((g) => {
      flounce(g, 0, Pal.whitewash);
      flounce(g, 2, Pal.saffron);
      flounce(g, 3, Pal.whitewash);
    }),
  },
  flouncesBlue: {
    anchor: 'hips',
    geo: make((g) => {
      flounce(g, 0, Pal.saffron);
      flounce(g, 2, Pal.seaBlue);
      flounce(g, 3, Pal.whitewash);
    }),
  },
  flounceSided: { anchor: 'hips', sided: true, geo: make((g) => flounce(g, 1, WHITE)) },
  // A herald's long robe to the calf, with a red border at the hem.
  robeLong: {
    anchor: 'hips',
    geo: make((g) => {
      g.box(0, -0.58, 0, 0.46, 0.3, 0.34, Pal.wool, { taper: 0.94, surf: Surf.Cloth });
      g.box(0, -0.58, 0, 0.485, 0.06, 0.355, Pal.madder, { surf: Surf.Cloth });
    }),
  },
  kiltBorder: { anchor: 'hips', geo: make((g) => g.box(0, -0.435, 0, 0.5, 0.075, 0.35, Pal.whitewash, { surf: Surf.Cloth })) },
  kiltBorderBlue: { anchor: 'hips', geo: make((g) => g.box(0, -0.435, 0, 0.5, 0.075, 0.35, Pal.seaBlue, { surf: Surf.Cloth })) },
  longTunic: { anchor: 'hips', sided: true, geo: make((g) => g.box(0, -0.53, 0, 0.5, 0.21, 0.36, WHITE, { taper: 0.96, surf: Surf.Cloth })) },
  hemLong: { anchor: 'hips', geo: make((g) => g.box(0, -0.59, 0, 0.53, 0.07, 0.38, Pal.whitewash, { surf: Surf.Cloth })) },
  tassets: { anchor: 'hips', geo: make((g) => g.box(0, -0.2, 0, 0.46, 0.22, 0.33, BRONZE, { taper: 0.82, surf: Surf.Glazed })) },
};

// ------------------------------------------------------------------ chariot

const CAR_Z = -1.35;
const WHEEL_R = 0.5;
const WHEEL_X = 0.72;

/** A car's side profile from the front to the back: [z, height of the top rail]. */
const RAIL: readonly V2[] = [[-0.82, 1.12], [-1.1, 1.02], [-1.5, 0.88], [-1.88, 0.8]];

const CAR_BODY = make((g) => {
  // The floor, and the axle it rides on.
  g.box(0, 0.5, CAR_Z + 0.01, 1.04, 0.06, 1.08, Pal.timberLight);
  g.strut([-0.86, 0.5, CAR_Z], [0.86, 0.5, CAR_Z], 0.08, Pal.timberDark);
  for (const s of [-1, 1]) {
    // The side rails follow the curve; an upright holds the front.
    for (let i = 0; i < RAIL.length - 1; i++) {
      const a = RAIL[i] as V2, b = RAIL[i + 1] as V2;
      g.strut([s * 0.52, a[1], a[0]], [s * 0.52, b[1], b[0]], 0.055, Pal.timber);
    }
    g.strut([s * 0.52, 0.52, -0.82], [s * 0.52, 1.12, -0.82], 0.07, Pal.timber);
    g.box(s * 0.52, 0.5, -1.88, 0.06, 0.32, 0.06, Pal.timber);
    // A bronze knob on each end of the yoke.
    g.box(s * 0.6, 1.33, 1.0, 0.1, 0.12, 0.1, BRONZE, { surf: Surf.Glazed });
  }
  // The pole climbs from under the car to the yoke between the horses.
  g.strut([0, 0.52, -1.4], [0, 1.38, 1.02], 0.08, Pal.timberDark);
  g.strut([-0.58, 1.38, 1.02], [0.58, 1.38, 1.02], 0.07, Pal.timber);
  // The reins, from the driver's hands to the yoke.
  for (const s of [-1, 1]) g.strut([s * 0.2, 1.06, -0.85], [s * 0.42, 1.38, 1.0], 0.03, LEATHER);
});

const CAR_TRIM = make((g) => {
  // The hide-covered front and the curved side panels.
  g.box(0, 0.55, -0.85, 1.08, 0.6, 0.07, WHITE, { taper: [0.94, 1], surf: Surf.Cloth });
  for (const s of [-1, 1]) {
    for (let i = 0; i < RAIL.length - 1; i++) {
      const a = RAIL[i] as V2, b = RAIL[i + 1] as V2;
      g.quad([s * 0.52, 0.58, a[0]], [s * 0.52, 0.58, b[0]], [s * 0.52, b[1], b[0]], [s * 0.52, a[1], a[0]], WHITE, Surf.Cloth, true);
    }
  }
});

const WHEEL = make((g) => {
  const R = 0.455;
  const at = (a: number, r: number): readonly [number, number, number] => [0, Math.cos(a) * r, Math.sin(a) * r];
  for (let k = 0; k < 8; k++) g.strut(at((k * Math.PI) / 4, R), at(((k + 1) * Math.PI) / 4, R), 0.09, Pal.timberLight);
  g.strut([0, -0.45, 0], [0, 0.45, 0], 0.07, Pal.timber);
  g.strut([0, 0, -0.45], [0, 0, 0.45], 0.07, Pal.timber);
  g.box(0, -0.09, -0.09, 0.16, 0.18, 0.18, BRONZE, { surf: Surf.Glazed });
});

const HORSE_BODY = make((g) => {
  g.box(0, 0.76, -0.1, 0.34, 0.5, 0.95, HORSE, { taper: [0.92, 1] });
  g.box(0, 1.05, 0.17, 0.3, 0.25, 0.34, HORSE);
  g.box(0, 0.78, -0.5, 0.32, 0.44, 0.3, HORSE_DARK, { taper: 0.92 });
  g.strut([0, 1.12, 0.28], [0, 1.45, 0.45], 0.2, HORSE);
  g.strut([0, 1.42, 0.45], [0, 1.64, 0.65], 0.17, HORSE);
  g.strut([0, 1.64, 0.64], [0, 1.37, 0.92], 0.14, HORSE);
  g.box(0, 1.28, 0.96, 0.1, 0.12, 0.14, HORSE_DARK);
  for (const s of [-1, 1]) g.box(s * 0.05, 1.68, 0.6, 0.04, 0.12, 0.04, MANE);
  g.strut([0, 1.24, 0.17], [0, 1.58, 0.46], 0.07, MANE);
  g.strut([0, 1.56, 0.46], [0, 1.72, 0.64], 0.07, MANE);
  g.strut([0, 1.18, -0.57], [0, 0.75, -0.85], 0.1, MANE);
  g.box(0, 0.5, -0.88, 0.09, 0.28, 0.09, MANE);
});

const HORSE_LEG = make((g) => {
  g.box(0, -0.72, 0, 0.08, 0.72, 0.1, HORSE, { taper: 1.6 });
  g.box(0, -0.8, 0.01, 0.1, 0.1, 0.13, Pal.pitch);
});

const CART = {
  body: CAR_BODY,
  trim: CAR_TRIM,
  wheel: WHEEL,
  hubs: [[-WHEEL_X, WHEEL_R, CAR_Z], [WHEEL_X, WHEEL_R, CAR_Z]],
  radius: WHEEL_R,
  beast: {
    body: HORSE_BODY,
    leg: HORSE_LEG,
    hips: [[0.1, 0.8, 0.2], [-0.1, 0.8, 0.2], [0.1, 0.8, -0.42], [-0.1, 0.8, -0.42]],
    stride: 2.2,
  },
  team: [[-0.375, 0.7], [0.375, 0.7]],
  crew: [[-0.21, 0.55, -1.32], [0.21, 0.55, -1.32]],
} as const;

// ----------------------------------------------------------------- standard

const STANDARD_POLE = make((g) => {
  g.strut([0, 0, 0], [0, 3.3, 0], 0.08, Pal.timberDark);
  g.cyl(0, 0, 0, 0.07, 0.06, 0.25, 6, BRONZE, { surf: Surf.Glazed });
  // The cross-bars the cloths hang from.
  g.strut([-0.1, 3.0, 0], [0.72, 3.0, 0], 0.05, BRONZE, { surf: Surf.Glazed });
  g.strut([0, 3.0, -0.1], [0, 3.0, 0.45], 0.05, BRONZE, { surf: Surf.Glazed });
  // The labrys: a double axe, one pair of blades across the other.
  g.box(0, 3.14, 0, 0.1, 0.1, 0.1, BRONZE_BRIGHT, { surf: Surf.Glazed });
  const blades = (): void => {
    g.extrude([[0.04, 3.1], [0.36, 2.94], [0.36, 3.34], [0.04, 3.18]], -0.025, 0.025, BRONZE_BRIGHT, { surf: Surf.Glazed });
    g.extrude([[-0.36, 2.94], [-0.04, 3.1], [-0.04, 3.18], [-0.36, 3.34]], -0.025, 0.025, BRONZE_BRIGHT, { surf: Surf.Glazed });
  };
  blades();
  g.at(0, 0, 0, Math.PI / 2, blades);
  g.cyl(0, 3.28, 0, 0.05, 0, 0.12, 4, BRONZE_BRIGHT, { surf: Surf.Glazed });
});

const STANDARD_CLOTH = make((g) => {
  // A long swallow-tailed pennant on the +x side…
  g.quad([0.05, 2.97, 0], [0.05, 2.8, 0], [0.65, 2.8, 0], [0.65, 2.97, 0], WHITE, Surf.Cloth, true);
  g.quad([0.05, 2.8, 0], [0.05, 2.7, 0], [0.65, 2.7, 0], [0.65, 2.8, 0], GREY, Surf.Cloth, true);
  g.quad([0.05, 2.7, 0], [0.05, 2.5, 0], [0.65, 2.5, 0], [0.65, 2.7, 0], WHITE, Surf.Cloth, true);
  g.tri([0.05, 2.5, 0], [0.05, 2.1, 0], [0.35, 2.5, 0], WHITE, Surf.Cloth);
  g.tri([0.35, 2.5, 0], [0.05, 2.1, 0], [0.05, 2.5, 0], WHITE, Surf.Cloth);
  g.tri([0.35, 2.5, 0], [0.65, 2.1, 0], [0.65, 2.5, 0], WHITE, Surf.Cloth);
  g.tri([0.65, 2.5, 0], [0.65, 2.1, 0], [0.35, 2.5, 0], WHITE, Surf.Cloth);
  // …and a shorter streamer on the +z side, so it reads from any way round.
  g.quad([0, 2.97, 0.05], [0, 2.4, 0.05], [0, 2.4, 0.4], [0, 2.97, 0.4], SHADE, Surf.Cloth, true);
  g.quad([0, 2.75, 0.05], [0, 2.65, 0.05], [0, 2.65, 0.4], [0, 2.75, 0.4], GREY, Surf.Cloth, true);
});

// ---------------------------------------------------------------- the kit

export const AEGEAN_WAR: WarKit = {
  gear: GEAR,

  soldier(unit, knows, side, pick, crew) {
    const fr = (n: number): number => (pick * n) % 1;
    const skin = (Pal.skin[Math.floor(pick * Pal.skin.length) % Pal.skin.length] as Color).clone();
    const hair = vary(Pal.hair, 0.3, fr(7.7));
    const main = vary(side.main, 0.07, fr(11.3));
    const arms = knows('arms');
    switch (unit) {
      case 'skirmish':
        return {
          skin, tunic: skin.clone(), kilt: main, hair, scale: 0.95, weapon: 'javelin',
          gear: [arms ? 'javelinBronze' : 'javelinFlint', 'javelinsBack', 'headband', 'sash', 'kiltBorder'],
        };
      case 'shock':
        return {
          skin, tunic: skin.clone(), kilt: main, hair, weapon: 'blade',
          gear: ['sword', 'bronzeHelm', 'shockPlume', 'shockCloak', 'kiltBorder'],
        };
      case 'archer':
        return {
          skin, tunic: blend(side.pale, Pal.whitewash, 0.4), kilt: main, hair, weapon: 'bow',
          gear: ['bow', 'quiver', 'quiverFlights', 'headband', 'longTunic', 'hemLong'],
        };
      case 'cart':
        return {
          skin, tunic: skin.clone(), kilt: main, hair, weapon: crew === 'fighter' ? 'spear' : 'none',
          gear: crew === 'fighter'
            ? [arms ? 'spearBronze' : 'spearFlint', 'corslet', 'tuskHelm', 'sashOver', 'kiltBorderBlue']
            : ['corslet', 'tuskHelm', 'sashOver', 'kiltBorderBlue'],
        };
      case 'guard':
        return {
          skin, tunic: tint(side.dark, 0.9), kilt: main, hair, scale: 1.06, weapon: 'spear',
          gear: ['spearGuard', 'towerFace', 'towerRim', 'corslet', 'tassets', 'tuskHelm', 'plumeTall', 'cloakGuard', 'kiltBorderBlue'],
        };
      case 'priest': {
        // The chorus: women of the shrine. A lyre, a sistrum or just a voice, by thirds.
        const gear = [fr(5.3) < 0.5 ? 'flouncesSaffron' : 'flouncesBlue', 'flounceSided', 'waistBand', 'hairLong'];
        if (pick < 1 / 3) gear.push('lyre');
        else if (pick < 2 / 3) gear.push('sistrum');
        const crown = fr(9.7);
        if (crown < 0.4) gear.push('polos');
        else if (crown < 0.7) gear.push('diadem');
        return {
          skin: blend(skin, Pal.whitewash, 0.2), tunic: blend(side.pale, Pal.whitewash, 0.35), kilt: Pal.whitewash.clone(), hair: MANE.clone(), weapon: 'none', gear,
        };
      }
      case 'envoy': {
        // Heralds: a long robe, the army's cloak, a fillet or a travelling hat, and the staff.
        const gear = ['heraldStaff', 'heraldFillets', 'heraldCloak', 'heraldMantle', 'robeLong', fr(5.3) < 0.5 ? 'petasos' : 'headband'];
        if (fr(9.7) < 0.55) gear.push('beard');
        return {
          skin, tunic: blend(side.pale, Pal.whitewash, 0.5), kilt: blend(side.pale, Pal.whitewash, 0.5), hair, weapon: 'staff', gear,
        };
      }
      default: {
        // Spearmen, and anyone a later kit adds that we have no gear for.
        const gear = [arms ? 'spearBronze' : 'spearFlint', arms ? 'tuskHelm' : 'capLeather', 'kiltBorder'];
        if (knows('shields')) gear.push('figShield', 'figShieldTrim');
        return { skin, tunic: skin.clone(), kilt: main, hair, weapon: 'spear', gear };
      }
    }
  },

  cart: CART,
  standard: { pole: STANDARD_POLE, cloth: STANDARD_CLOTH },
  dust: OCHRE_DUST,
  dressing,
};

// ---------------------------------------------------------------- the field

/** Hills, a grove and a terrace wall behind; pines and cypresses at the ends; scrub and stones in front. */
function dressing(seed: number, km?: KitMaterial): Mesh {
  const g = new Geo();
  const rng = new Rng(seed);
  const X = FIELD_SLAB.x1 - 1.5, Z0 = FIELD_SLAB.z0 + 1.5;
  const ground = fieldHeight;

  // Trees and landmarks claim a circle so nothing grows through anything else.
  const placed: (readonly [number, number, number])[] = [];
  const free = (x: number, z: number, r: number): boolean => placed.every((p) => Math.hypot(p[0] - x, p[1] - z) > p[2] + r);
  const claim = (x: number, z: number, r: number): void => void placed.push([x, z, r]);
  const tries = (n: number, fn: () => boolean): void => {
    for (let i = 0; i < n * 12 && n > 0; i++) if (fn()) n--;
  };
  const endX = (lo: number, hi: number): number => rng.sign() * rng.range(lo, hi);

  // ---- Things with character, at the ends where the camera will find them.
  {
    const x = 67, z = 20, y = ground(x, z) - 0.05;
    claim(x, z, 2.4);
    // A wayside shrine: a stone base, a whitewashed box with a dark niche, and horns on the roof.
    g.box(x, y - 0.1, z, 1.6, 0.3, 1.2, Pal.fieldstone, { surf: Surf.Stone, grime: 0.6 });
    g.box(x, y + 0.2, z, 1.1, 0.95, 0.8, Pal.whitewash, { surf: Surf.Plaster, taper: 0.94, grime: 0.3 });
    g.box(x, y + 0.35, z + 0.4, 0.4, 0.6, 0.04, Pal.doorDark);
    g.box(x, y + 1.15, z, 1.3, 0.14, 1.0, Pal.bayRock, { surf: Surf.Stone });
    horns(g, x, y + 1.29, z, 0.75, Pal.whitewash, 'z');
    g.box(x + 0.45, y + 0.2, z + 0.85, 0.3, 0.14, 0.3, Pal.fieldstoneDark, { surf: Surf.Stone, rotY: 0.3 });
  }
  {
    // A cairn.
    const x = -67, z = 28, y = ground(x, z);
    claim(x, z, 1.4);
    let w = 1.2, h = 0.34, yy = y - 0.1;
    for (let i = 0; i < 5; i++) {
      g.box(x + rng.range(-0.1, 0.1), yy, z + rng.range(-0.1, 0.1), w, h, w * 0.85, vary(Pal.bayRock, 0.12, rng.next()), { surf: Surf.Stone, taper: 0.8, rotY: rng.range(0, 3), grime: 0.5 });
      yy += h * 0.8;
      w *= 0.76;
      h *= 0.92;
    }
  }
  {
    // A broken pithos lying on its side with its shards about it.
    const x = 65, z = -30, y = ground(x, z);
    claim(x, z, 2);
    g.with(new Matrix4().makeRotationY(0.6).setPosition(x, y + 0.42, z), () => g.with(new Matrix4().makeRotationZ(1.45), () => pithos(g, 0, 0, 0, 0.8, rng)));
    for (let i = 0; i < 6; i++) {
      const a = rng.range(0, 6.28), d = rng.range(0.6, 1.6);
      g.box(x + Math.cos(a) * d, y - 0.04, z + Math.sin(a) * d, rng.range(0.15, 0.3), 0.07, rng.range(0.12, 0.25), vary(Pal.firedBrick, 0.15, rng.next()), { taper: 0.6, rotY: rng.range(0, 3) });
    }
  }

  // ---- Far side: umbrella pines and a few tall ones among the hills.
  tries(5, () => {
    const x = rng.range(-70, 70), z = rng.range(-55.5, -51), h = rng.range(5.4, 7);
    if (!free(x, z, 2.4)) return false;
    claim(x, z, 2.4);
    pine(g, x, ground(x, z) - 0.1, z, h, rng, true);
    return true;
  });
  tries(4, () => {
    const x = rng.range(-70, 70), z = rng.range(-55, -50.5), h = rng.range(6, 7.8);
    if (!free(x, z, 1.7)) return false;
    claim(x, z, 1.7);
    pine(g, x, ground(x, z) - 0.1, z, h, rng, false);
    return true;
  });
  tries(4, () => {
    const x = rng.range(-70, 70), z = rng.range(-56, -50), h = rng.range(4, 6.2);
    if (!free(x, z, 0.9)) return false;
    claim(x, z, 0.9);
    cypress(g, x, ground(x, z) - 0.05, z, h, rng);
    return true;
  });

  // ---- The two ends: pines, cypresses and a few olives, all beyond |x| 62.
  tries(6, () => {
    const x = endX(64.5, 72.5), z = rng.range(-42, 30), h = rng.range(5.2, 6.6);
    if (!free(x, z, 2.4)) return false;
    claim(x, z, 2.4);
    pine(g, x, ground(x, z) - 0.1, z, h, rng);
    return true;
  });
  tries(7, () => {
    const x = endX(63.5, 74), z = rng.range(-44, 34), h = rng.range(4, 6.2);
    if (!free(x, z, 0.9)) return false;
    claim(x, z, 0.9);
    cypress(g, x, ground(x, z) - 0.05, z, h, rng);
    if (rng.chance(0.4) && free(x + 1.1, z + 0.4, 0.7)) {
      cypress(g, x + 1.1, ground(x + 1.1, z + 0.4) - 0.05, z + 0.4, h * 0.75, rng);
      claim(x + 1.1, z + 0.4, 0.7);
    }
    return true;
  });
  tries(5, () => {
    const x = endX(64.5, 72), z = rng.range(-40, 34);
    if (!free(x, z, 1.4)) return false;
    claim(x, z, 1.4);
    olive(g, x, ground(x, z) - 0.05, z, rng.range(2.3, 3.1), rng);
    return true;
  });

  // ---- The olive grove, in two loose rows behind the terrace wall.
  for (const rowZ of [-51.2, -55.4]) {
    for (let x = -72 + rng.range(0, 3); x < 72; x += rng.range(5.4, 7)) {
      if ((x > 6 && x < 11) || rng.chance(0.22)) continue;
      const z = rowZ + rng.range(-0.6, 0.6);
      if (!free(x, z, 1.3)) continue;
      claim(x, z, 1.3);
      olive(g, x, ground(x, z) - 0.05, z, rng.range(2.4, 3.4), rng);
    }
  }

  // ---- The terrace wall along the far edge, with a gap where the track goes through, and a low field wall in front.
  for (let x = -60; x < 60;) {
    const len = rng.range(2.6, 4);
    const x1 = Math.min(60, x + len);
    if (!((x < 11 && x1 > 6) || rng.chance(0.06))) {
      const z0 = -49 + rng.range(-0.15, 0.15), z1 = -49 + rng.range(-0.15, 0.15);
      drystone(g, [x, z0], [x1, z1], ground((x + x1) / 2, -49) - 0.12, 0.85, rng, { thick: 0.5 });
    }
    x = x1;
  }
  for (const [x0, x1, z] of [[12, 22, 51.5], [26, 36, 52.5]] as const) {
    drystone(g, [x0, z], [x1, z], ground((x0 + x1) / 2, z) - 0.1, 0.7, rng, { thick: 0.45 });
  }
  drystone(g, [12, 51.5], [11.4, 56], ground(12, 53) - 0.1, 0.7, rng, { thick: 0.45 });

  // ---- Vine stumps along the near edge, at a height that will not hide the armies.
  for (const z of [54.5, 56.8]) vineRow(g, [-56, z], [-36, z], 0, rng, ground);

  // ---- Boulders and scrub, in the three zones.
  const roll = (zone: 'far' | 'near' | 'end'): readonly [number, number] => {
    if (zone === 'far') return [rng.range(-74, 74), rng.range(-57.5, -46.8)];
    if (zone === 'near') return [rng.range(-74, 74), rng.range(47, 57.5)];
    return [endX(61, 75.5), rng.range(-45, 45)];
  };
  const scatter = (n: number, zone: 'far' | 'near' | 'end', fn: (x: number, z: number, y: number) => void): void =>
    tries(n, () => {
      const [x, z] = roll(zone);
      if (Math.abs(x) > X || z < Z0 || !free(x, z, 0.6)) return false;
      fn(x, z, ground(x, z));
      return true;
    });
  scatter(14, 'far', (x, z, y) => rock(g, x, y, z, rng, rng.range(0.9, 2.2)));
  scatter(8, 'end', (x, z, y) => rock(g, x, y, z, rng, rng.range(0.7, 1.6)));
  scatter(14, 'near', (x, z, y) => rock(g, x, y, z, rng, rng.range(0.5, 1.3)));
  scatter(10, 'far', (x, z, y) => shrub(g, x, y, z, rng, rng.range(0.8, 1.5)));
  scatter(8, 'end', (x, z, y) => shrub(g, x, y, z, rng, rng.range(0.7, 1.4)));
  scatter(12, 'near', (x, z, y) => shrub(g, x, y, z, rng, rng.range(0.7, 1.3)));

  const mesh = kitMesh(g.build(), km);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}
