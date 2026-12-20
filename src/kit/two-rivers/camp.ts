import { Rng } from '../../core/rng';
import { Geo, Surf } from '../geo';
import { Pal, tint, vary } from '../palette';
import { banner, beamEnds, doorway, fireBowl, hearth, jarCluster, parapet, tent } from '../parts';
import type { WorkModel } from '../model';

/**
 * Where the city began. In a settlement it is the founders' camp: hide tents
 * round a fire. A city-state raises a brick court on the spot, with the
 * founders' house at its back and their standard still flying.
 */
export function buildCamp(epoch: number, seed: number, prevEpoch = 0): WorkModel {
  const g = new Geo();
  const rng = new Rng(seed);
  if (epoch <= 1) {
    g.part(() => tent(g, -2.0, 0, -0.9, 0.55, rng));
    g.part(() => tent(g, 0.5, 0, -1.9, -0.25, rng));
    g.part(() => tent(g, 2.7, 0, -0.3, -1.0, rng));
    g.part(() => {
      hearth(g, 0.3, 0, 0.7, rng);
      jarCluster(g, -1.3, 0, 1.3, 4, rng);
      // A log to sit on, and the founders' standard.
      g.strut([1.0, 0.14, 1.7], [2.3, 0.14, 1.5], 0.26, Pal.timber);
      g.strut([-3.2, 0, 0.6], [-3.2, 3.4, 0.6], 0.09, Pal.timberDark);
      g.quad([-3.2, 2.4, 0.6], [-2.3, 2.55, 0.6], [-2.3, 3.25, 0.6], [-3.2, 3.3, 0.6], Pal.madder, Surf.Cloth, true);
    });
    return { geometry: g.build(), core: { x: 0, z: -0.3, w: 7, d: 4.6, h: 2 }, partCount: g.partCount, smoke: [[0.3, 0.4, 0.7]], lamp: [0.3, 0.8, 0.7] };
  }
  const animate = prevEpoch < 2;
  const brick = vary(Pal.mudbrick, 0.04, rng.next());
  g.part(() => {
    // The court: a low brick platform with a step up from the square.
    g.box(0, 0, -0.5, 6.4, 0.22, 4.4, tint(brick, 0.96), { surf: Surf.Brick, grime: 0.4 });
    g.box(0, 0, 1.85, 2.2, 0.11, 0.4, tint(brick, 0.9), { surf: Surf.Brick });
  }, animate);
  g.part(() => {
    // The founders' house at the back.
    g.box(0.3, 0.22, -1.6, 3.6, 2.5, 2.0, brick, { surf: Surf.Brick, taper: 0.97, grime: 0.5 });
  }, animate);
  g.part(() => {
    g.box(0.3, 2.72, -1.6, 3.2, 0.07, 1.65, Pal.roofMud);
    parapet(g, 0.3, 2.72, -1.6, 3.5, 1.94, 0.3, 0.18, tint(brick, 1.05));
    beamEnds(g, -1.1, 1.7, 2.45, -0.63, '+z', 5);
    doorway(g, 0.3, 0.22, -0.62, '+z', 0.95, 1.8, { frame: Pal.timberDark });
    g.box(0.3, 2.22, -0.56, 1.5, 0.14, 0.08, Pal.madder, { surf: Surf.Cloth });
  }, animate);
  g.part(() => {
    // Benches along both sides, for those waiting to be heard.
    for (const s of [-1, 1]) g.box(s * 2.75, 0.22, 0.2, 0.5, 0.36, 2.4, tint(brick, 1.04), { surf: Surf.Brick });
  }, animate);
  g.part(() => {
    fireBowl(g, -1.5, 0.22, 1.35, 0.9);
    fireBowl(g, 1.5, 0.22, 1.35, 0.9);
  }, animate);
  g.part(() => {
    // The same standard, on a taller pole.
    banner(g, -2.6, 0.22, -1.3, 5.2, Pal.madder);
    jarCluster(g, 2.4, 0.22, -1.3, 3, rng);
  }, animate);
  return { geometry: g.build(), core: { x: 0, z: -0.5, w: 6.4, d: 4.4, h: 3 }, partCount: g.partCount, lamp: [0, 1.6, 1.35] };
}
