import { Rng } from '../../core/rng';
import { Geo } from '../geo';
import { Pal } from '../palette';
import { awning, banner, basket, cart, hearth, jarCluster, sacks } from '../parts';
import { type WorkModel } from '../model';
import { donkey } from '../props';

/**
 * Visitors halted on the roadside outside the gate: a striped shade with their
 * goods under it, a fire, pack animals and a cart. It stands only while they
 * stay. Long and narrow, x along the road.
 */
export function buildHalt(seed: number): WorkModel {
  const g = new Geo();
  const rng = new Rng(seed);
  const cloth = rng.pick([Pal.madder, Pal.indigo, Pal.saffron]);
  g.part(() => {
    awning(g, -3.2, 0, 0.1, 2.1, 1.5, 1.6, cloth, { stripes: Pal.wool, drop: 0.3 });
    jarCluster(g, -3.6, 0, 0.0, 3, rng);
    sacks(g, -2.7, 0, 0.2, 4, rng);
    basket(g, -2.3, 0, -0.35, 1, Pal.saffron);
  });
  g.part(() => {
    banner(g, -4.5, 0, 0.5, 3.4, cloth);
    hearth(g, -1.3, 0, 0.3, rng);
    g.strut([-1.0, 0.13, -0.55], [-0.1, 0.13, -0.4], 0.24, Pal.timber);
  });
  g.part(() => {
    donkey(g, 0.3, 0, 0.4, -Math.PI / 2 + rng.range(-0.2, 0.2), rng, true);
    donkey(g, 1.1, 0, -0.4, -Math.PI / 2 + rng.range(-0.2, 0.2), rng, true);
    sacks(g, 0.2, 0, -0.5, 3, rng);
  });
  g.part(() => {
    donkey(g, 2.5, 0, 0.1, -Math.PI / 2, rng);
    cart(g, 4.2, 0, 0.1, Math.PI, rng, { load: 'sacks' });
  });
  return { geometry: g.build(), core: { x: 0, z: 0, w: 9.6, d: 1.9, h: 1.8 }, partCount: g.partCount, smoke: [[-1.3, 0.4, 0.3]], lamp: [-1.3, 0.8, 0.3] };
}
