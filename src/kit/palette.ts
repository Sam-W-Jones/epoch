import { Color } from 'three';

/**
 * The Epoch palette. One place for every colour in the world, so the whole
 * game stays in the same family: sun-baked earth, reed gold, cedar, with
 * lapis blue and madder red reserved as accents.
 *
 * Values are authored as sRGB hex; THREE.Color converts them to the linear
 * working space, which is what vertex colours expect.
 */
const c = (hex: number) => new Color(hex);

export const Pal = {
  // Earth and masonry
  mudbrick: c(0xc9a577),
  mudbrickDark: c(0xa98459),
  mudbrickLight: c(0xdcc199),
  roofMud: c(0xb39672),
  plaster: c(0xeadcc0),
  firedBrick: c(0xb9805a),
  redOchre: c(0xa9543a),
  limestone: c(0xd9cfb6),
  bitumen: c(0x2b2622),

  // Plant materials
  reed: c(0xd2b566),
  reedDark: c(0xa58a45),
  reedGreen: c(0x8e9a4a),
  thatch: c(0xbfa25a),
  timber: c(0x7c5837),
  timberDark: c(0x573b25),
  timberLight: c(0xa07c54),
  palmTrunk: c(0x8b6b49),
  palm: c(0x5c8a3a),
  palmDark: c(0x3e6a2d),
  barley: c(0xb9b24c),
  barleyGreen: c(0x86a046),

  // Accents
  lapis: c(0x2c55a6),
  lapisLight: c(0x4474c9),
  gold: c(0xdcab3e),
  bronze: c(0xb5803d),
  madder: c(0xa93b2e),
  indigo: c(0x35508f),
  saffron: c(0xdba33a),
  wool: c(0xe3d7bd),
  olive: c(0x6f8a4b),

  // Ground and water
  sand: c(0xc4a574),
  earth: c(0xb08f62),
  path: c(0xdcc594),
  soil: c(0x86663f),
  wetSoil: c(0x6a5236),
  grass: c(0x8f9c50),
  dryGrass: c(0xb9ad68),
  riverBed: c(0x7d7450),
  strataTop: c(0x8d6c45),
  strataMid: c(0xb49468),
  strataLow: c(0x6e5740),
  waterDeep: c(0x1f6470),
  waterShallow: c(0x5fb0a2),

  // The Aegean: grey fieldstone and thatch, then whitewash and terracotta, with sea blue kept as its accent.
  fieldstone: c(0xb3a892),
  fieldstoneDark: c(0x8c8270),
  ashlar: c(0xddd5c2),
  whitewash: c(0xf1ecdf),
  marble: c(0xf0ede6),
  terracotta: c(0xc56a43),
  terracottaDark: c(0x9f5236),
  seaBlue: c(0x2c7db3),
  seaBlueDark: c(0x1e5a8c),
  pine: c(0x47714a),
  pineDark: c(0x33583c),
  cypress: c(0x2f5139),
  oliveLeaf: c(0x93a077),
  oliveLeafDark: c(0x70805a),
  vine: c(0x6f9644),
  pitch: c(0x33291f),
  // Its ground: pale rock, red earth, scrub, a white beach and a blue sea.
  bayEarth: c(0xb4825a),
  bayDust: c(0xd0b48e),
  bayScrub: c(0x8f9c5c),
  bayRock: c(0xd6d0c0),
  bayCliff: c(0xb3aa9a),
  bayCrag: c(0x9a9286),
  beach: c(0xe3d3a6),
  wetSand: c(0xbfae84),
  seaBed: c(0x7f9a8a),
  seaShallow: c(0x56b8c2),
  seaDeep: c(0x1b5f93),

  // People
  skin: [c(0xc48d5c), c(0xa9723f), c(0x8c5c35), c(0xd6a473)] as readonly Color[],
  hair: c(0x241a14),

  // Light
  doorDark: c(0x24170f),
  glow: c(0xffb45a),
  fire: c(0xff8a2e),
} as const;

/** A colour nudged by a random amount, for hand-made variation. */
export function vary(base: Color, amount: number, t: number): Color {
  // t in [0,1): shift value and a little hue/saturation around the base.
  const hsl = { h: 0, s: 0, l: 0 };
  base.getHSL(hsl);
  const d = (t - 0.5) * 2 * amount;
  return new Color().setHSL(hsl.h + d * 0.03, clamp01(hsl.s * (1 - d * 0.4)), clamp01(hsl.l * (1 + d)));
}

export function tint(base: Color, factor: number): Color {
  return base.clone().multiplyScalar(factor);
}

export function blend(a: Color, b: Color, t: number): Color {
  return a.clone().lerp(b, t);
}

function clamp01(x: number): number {
  return x < 0 ? 0 : x > 1 ? 1 : x;
}
