import { Rng } from '../../core/rng';
import { Geo, Surf } from '../geo';
import { Pal } from '../palette';
import { awning, banner, basket, cart, hearth, jar, sacks } from '../parts';
import { type WorkModel } from '../model';
import { donkey } from '../props';
import { pithos } from './parts';

/**
 * Visitors halted on the roadside outside the gate: a shade of striped
 * sailcloth with their jars under it, a fire, a string of mules and a cart.
 * It stands only while they stay. Long and narrow, x along the road.
 */
export function buildHalt(seed: number): WorkModel {
  const g = new Geo();
  const rng = new Rng(seed);
  const cloth = rng.pick([Pal.seaBlue, Pal.saffron, Pal.madder]);
  g.part(() => {
    awning(g, -3.2, 0, 0.1, 2.1, 1.5, 1.6, Pal.wool, { stripes: cloth, drop: 0.3 });
    // Amphorae stood in a rack of poles, the way they travel.
    g.strut([-4.1, 0.5, -0.1], [-2.9, 0.5, -0.1], 0.06, Pal.timber, { surf: Surf.Wood });
    for (let i = 0; i < 4; i++) jar(g, -3.95 + i * 0.32, 0, -0.1 + (i % 2) * 0.06, 0.9, rng, 'amphora');
    pithos(g, -2.6, 0, 0.35, 0.62, rng);
    basket(g, -3.3, 0, 0.45, 1, Pal.oliveLeaf);
  });
  g.part(() => {
    banner(g, -4.5, 0, 0.5, 3.4, cloth);
    hearth(g, -1.3, 0, 0.3, rng);
    g.strut([-1.0, 0.13, -0.55], [-0.1, 0.13, -0.4], 0.24, Pal.timber, { surf: Surf.Wood });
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
