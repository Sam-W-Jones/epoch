import type { Color } from 'three';
import { Rng } from '../../core/rng';
import { Geo, Surf } from '../geo';
import { Pal, tint, vary } from '../palette';
import { banner, doorway, fireBowl, hearth, jar } from '../parts';
import type { WorkModel } from '../model';
import { boat, column, horns, pithos, pitchedRoof } from './parts';

/**
 * Where the city began: on the beach. In a settlement it is the founders'
 * camp, their boats drawn up and their sails pitched as tents round a fire.
 * A city-state paves the spot, builds the founders a house on it, and keeps
 * the ship that brought them on stone cradles, out of the weather.
 */
export function buildCamp(epoch: number, seed: number, prevEpoch = 0): WorkModel {
  const g = new Geo();
  const rng = new Rng(seed);
  if (epoch <= 1) {
    g.part(() => boat(g, -2.75, 0, -0.9, Math.PI + 0.22, rng, { length: 4.4, mast: 'none', oars: 2, eye: true }));
    g.part(() => {
      // Propped upright on its keel with a pole each side.
      for (const s of [-1, 1]) g.strut([-2.75 + s * 1.0, 0, -0.8 + s * 0.2], [-2.75 + s * 0.55, 0.62, -0.9 + s * 0.1], 0.07, Pal.timberLight, { surf: Surf.Wood });
    });
    g.part(() => sailTent(g, 0.4, -1.5, 0.35, rng, Pal.seaBlue));
    g.part(() => sailTent(g, 2.5, -0.3, -0.9, rng, Pal.madder));
    g.part(() => {
      hearth(g, 0.5, 0, 0.8, rng);
      // A spar to sit on, jars of water and oil, and the steering oar stood up as a standard.
      g.strut([1.3, 0.13, 1.7], [2.6, 0.13, 1.45], 0.2, Pal.timber, { surf: Surf.Wood });
      jar(g, -0.7, 0, 1.4, 1.0, rng, 'amphora');
      jar(g, -1.05, 0, 1.75, 0.9, rng);
      pithos(g, -0.45, 0, 1.95, 0.6, rng);
    });
    g.part(() => {
      g.strut([3.1, 0, 1.3], [3.1, 3.5, 1.3], 0.09, Pal.timberDark, { surf: Surf.Wood });
      g.box(3.1, 3.3, 1.3, 0.07, 0.5, 0.26, Pal.timber, { surf: Surf.Wood });
      g.quad([3.1, 2.3, 1.3], [2.25, 2.42, 1.3], [2.25, 3.1, 1.3], [3.1, 3.15, 1.3], Pal.seaBlue, Surf.Cloth, true);
    });
    return { geometry: g.build(), core: { x: 0, z: -0.3, w: 7, d: 4.6, h: 2 }, partCount: g.partCount, smoke: [[0.5, 0.4, 0.8]], lamp: [0.5, 0.8, 0.8] };
  }

  const animate = prevEpoch < 2;
  const white = tint(Pal.whitewash, 0.97);
  g.part(() => {
    // The court: a platform of squared stone with a step up from the sand.
    g.box(0, -0.2, -0.4, 6.6, 0.42, 4.6, Pal.ashlar, { surf: Surf.Stone, grime: 0.5 });
    g.box(0, 0.22, -0.4, 6.3, 0.03, 4.3, tint(Pal.bayRock, 1.02));
    g.box(0.4, -0.1, 2.05, 2.4, 0.21, 0.4, tint(Pal.ashlar, 0.93), { surf: Surf.Stone });
  }, animate);
  // The founders' house: one room and a porch, kept swept and empty.
  const hx = -1.55, hz = -1.45;
  g.part(() => {
    g.box(hx, 0.22, hz, 2.9, 0.5, 2.1, Pal.ashlar, { surf: Surf.Stone });
    g.box(hx, 0.72, hz, 2.8, 1.9, 2.0, white, { surf: Surf.Plaster, grime: 0.2 });
  }, animate);
  g.part(() => {
    for (const s of [-1, 1]) column(g, hx + s * 1.05, 0.25, hz + 1.95, 2.37, { radius: 0.17 });
    g.box(hx, 2.42, hz + 1.95, 2.8, 0.2, 0.26, Pal.timberDark, { surf: Surf.Wood });
  }, animate);
  g.part(() => pitchedRoof(g, hx, 2.62, hz + 0.55, 2.8, 3.1, 0.66, { kind: 'tile', ridge: 'z', eaves: 0.28, verge: 0.2, gable: white }), animate);
  g.part(() => {
    doorway(g, hx, 0.25, hz + 1.01, '+z', 0.9, 1.75, { frame: Pal.seaBlue, glow: true });
    g.box(hx, 2.66, hz + 2.13, 1.9, 0.16, 0.05, Pal.seaBlue);
    horns(g, hx, 3.34, hz + 2.1, 0.7);
  }, animate);
  // The ship, on its cradles.
  g.part(() => {
    for (const z of [-1.7, 0.1]) g.box(1.9, 0.22, z, 1.3, 0.5, 0.5, tint(Pal.ashlar, 0.95), { surf: Surf.Stone, taper: [0.8, 1] });
  }, animate);
  g.part(() => boat(g, 1.9, 0.62, -0.8, 0.08, rng, { length: 4.3, mast: 'none', eye: true, hull: Pal.pitch }), animate);
  g.part(() => {
    fireBowl(g, -0.95, 0.22, 1.55, 0.95);
    fireBowl(g, 3.0, 0.22, 1.55, 0.95);
  }, animate);
  g.part(() => {
    // The same standard, on a taller pole, and oil for the lamps.
    banner(g, -3.0, 0.22, 1.3, 5.4, Pal.seaBlue);
    pithos(g, 0.05, 0.25, -2.2, 0.8, rng);
    jar(g, 0.15, 0.25, -1.35, 0.9, rng, 'amphora');
  }, animate);
  return { geometry: g.build(), core: { x: 0, z: -0.4, w: 6.6, d: 4.6, h: 3 }, partCount: g.partCount, lamp: [1.0, 1.7, 1.55] };
}

/** A sail slung over a spar between two pairs of crossed oars. */
function sailTent(g: Geo, x: number, z: number, rotY: number, rng: Rng, stripe: Color): void {
  g.at(x, 0, z, rotY, () => {
    const L = 2.5, H = 1.5, W = 1.2;
    for (const s of [-1, 1]) {
      g.strut([-W * 0.7, 0, (s * L) / 2], [W * 0.13, H + 0.28, (s * L) / 2], 0.07, Pal.timberLight, { surf: Surf.Wood });
      g.strut([W * 0.7, 0, (s * L) / 2], [-W * 0.13, H + 0.28, (s * L) / 2], 0.07, Pal.timberLight, { surf: Surf.Wood });
    }
    g.strut([0, H, -L / 2 - 0.3], [0, H, L / 2 + 0.3], 0.08, Pal.timber, { surf: Surf.Wood });
    const cloth = vary(Pal.wool, 0.05, rng.next());
    const at = (s: number, t: number, zz: number, lift = 0): [number, number, number] => [s * W * t, H + 0.03 - (H - 0.06) * t + lift, zz];
    for (const s of [-1, 1]) {
      g.quad(at(s, 0, -L / 2), at(s, 0, L / 2), at(s, 1, L / 2 + 0.12), at(s, 1, -L / 2 - 0.12), cloth, Surf.Cloth, true);
      g.quad(at(s, 0.5, -L / 2 - 0.06, 0.02), at(s, 0.5, L / 2 + 0.06, 0.02), at(s, 0.66, L / 2 + 0.08, 0.02), at(s, 0.66, -L / 2 - 0.08, 0.02), stripe, Surf.Cloth, true);
      // Stones on the hem.
      for (const zz of [-L / 2, 0, L / 2]) g.box(s * (W + 0.02), 0, zz, 0.24, 0.14, 0.2, vary(Pal.bayRock, 0.1, rng.next()), { surf: Surf.Stone, taper: 0.8 });
    }
  });
}
