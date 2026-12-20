import type { Kit } from '../kit';
import { Pal } from '../palette';
import { buildModel } from './buildings';
import { buildCamp } from './camp';
import { buildDressing } from './dressing';
import { buildHalt } from './halt';
import { buildKerbs, buildWork } from './works';

/** The kit of the Land of Two Rivers: reed, mudbrick, flat roofs, lapis and gold. */
export const TWO_RIVERS_KIT: Kit = {
  building: buildModel,
  work: buildWork,
  camp: buildCamp,
  kerbs: buildKerbs,
  halt: buildHalt,
  dressing: buildDressing,
  ground: {
    earth: Pal.earth, sand: Pal.sand, soil: Pal.soil, dryGrass: Pal.dryGrass, rock: Pal.limestone, grass: Pal.grass,
    wet: Pal.wetSoil, bed: Pal.riverBed, path: Pal.path,
    strata: [Pal.strataTop, Pal.strataMid, Pal.strataTop, Pal.strataLow],
    waterShallow: Pal.waterShallow, waterDeep: Pal.waterDeep,
  },
  dress: {
    tunics: [Pal.wool, Pal.wool, Pal.madder, Pal.saffron, Pal.olive, Pal.indigo, Pal.mudbrickLight],
    kilts: [Pal.wool, Pal.mudbrickLight, Pal.reed, Pal.wool, Pal.redOchre],
    founders: { tunic: Pal.mudbrickLight, kilt: Pal.wool },
  },
  scaffolded: ['ziggurat'],
  beacons: { watch: 30 },
};

export { buildModel } from './buildings';
export { buildCamp } from './camp';
export { buildHalt } from './halt';
export { buildKerbs, buildWork } from './works';
