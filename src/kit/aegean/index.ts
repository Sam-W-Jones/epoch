import type { Kit } from '../kit';
import { Pal } from '../palette';
import { buildModel } from './buildings';
import { buildCamp } from './camp';
import { buildDressing } from './dressing';
import { buildHalt } from './halt';
import { buildKerbs, buildWork } from './works';

/** The Aegean kit: fieldstone and thatch, then whitewash, terracotta tile and painted columns, with sea blue as its accent. */
export const AEGEAN_KIT: Kit = {
  building: buildModel,
  work: buildWork,
  camp: buildCamp,
  kerbs: buildKerbs,
  halt: buildHalt,
  dressing: buildDressing,
  ground: {
    earth: Pal.bayEarth, sand: Pal.bayDust, soil: Pal.soil, dryGrass: Pal.bayScrub, rock: Pal.bayRock, grass: Pal.beach,
    wet: Pal.wetSand, bed: Pal.seaBed, path: Pal.path,
    strata: [Pal.strataTop, Pal.bayCliff, Pal.strataMid, Pal.strataLow],
    waterShallow: Pal.seaShallow, waterDeep: Pal.seaDeep,
    cliff: Pal.bayCliff, dug: Pal.bayRock,
  },
  dress: {
    tunics: [Pal.wool, Pal.whitewash, Pal.seaBlue, Pal.saffron, Pal.madder, Pal.wool, Pal.terracotta],
    kilts: [Pal.wool, Pal.seaBlueDark, Pal.madder, Pal.wool, Pal.saffron],
    founders: { tunic: Pal.wool, kilt: Pal.seaBlueDark },
  },
  scaffolded: ['ziggurat'],
  beacons: { watch: 30 },
};

export { buildModel } from './buildings';
export { buildCamp } from './camp';
export { buildHalt } from './halt';
export { buildKerbs, buildWork } from './works';
