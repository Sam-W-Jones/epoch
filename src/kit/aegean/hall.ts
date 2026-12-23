import { Rng } from '../../core/rng';
import { Geo, Surf } from '../geo';
import { Pal, tint, vary } from '../palette';
import { banner, beamEnds, discZ, doorway, fireBowl, parapet, windowSlit } from '../parts';
import type { BuildingModel } from '../model';
import { column, cypress, horns, pithoi, pithos, pitchedRoof, shedRoof } from './parts';

/**
 * The great hall on the rock, levels 1–3.
 *
 *   1  megaron: one long hall under a tiled roof, a deep porch facing the
 *      town, and a lantern on four posts over the hearth
 *   2  + a wing either side, red columns, paint, and a paved court
 *   3  + an upper storey, a columned gate, and horns along the roofs
 *
 * The front is +z, toward the stair that climbs from the town. Nothing that
 * stands is ever rebuilt: the hall only grows.
 */
const MW = 6.8; // the megaron, across
const BACK = -7.4, FRONT = 2.2, PORCH = -0.4; // its back wall, the front of its porch, the wall between
const POD = 0.6; // the height of its floor
const WALL = 4.0; // and of its walls above that
const EAVES = POD + WALL;
const RISE = 1.45;
const HEARTH_Z = -3.9;
const WING_Z0 = -7.2, WING_Z1 = 0.2, WING_W = 3.4;
const COURT_Z = 8.2, COURT_X = 7.4;

export function buildHall(level: number, prevLevel: number): BuildingModel {
  const g = new Geo();
  const rng = new Rng(1207);
  const fresh = (since: number): boolean => prevLevel < since;
  const cz = (BACK + FRONT) / 2, len = FRONT - BACK;
  const white = tint(Pal.whitewash, 0.97);

  megaron(g, rng, fresh(1));

  if (level >= 2) {
    const add = fresh(2);
    const r2 = new Rng(1208);
    const wx = MW / 2 + WING_W / 2, wz = (WING_Z0 + WING_Z1) / 2, wd = WING_Z1 - WING_Z0;

    // The court: paved from the porch to the edge of the rock.
    g.part(() => {
      g.box(0, 0, (WING_Z1 + COURT_Z) / 2, COURT_X * 2, 0.1, COURT_Z - WING_Z1, tint(Pal.ashlar, 1.04), { surf: Surf.Plain });
      // A band of paler stone leads from the gate to the steps.
      g.box(0, 0.1, (3.9 + COURT_Z) / 2, 2.6, 0.02, COURT_Z - 3.9, Pal.marble);
      for (let z = 4.4; z < COURT_Z - 0.3; z += 1.25) g.box(0, 0.1, z, 14.4, 0.015, 0.06, tint(Pal.ashlar, 0.84));
    }, add);

    // West wing: a block of rooms under a flat roof, where the household lives.
    g.part(() => {
      g.box(-wx, -0.3, wz, WING_W + 0.1, 1.2, wd + 0.1, Pal.ashlar, { surf: Surf.Stone, grime: 0.6 });
      g.box(-wx, 0.9, wz, WING_W, 2.8, wd, white, { surf: Surf.Plaster, grime: 0.25 });
    }, add);
    g.part(() => {
      g.box(-wx, 3.7, wz, WING_W - 0.3, 0.06, wd - 0.3, tint(Pal.bayRock, 0.9));
      parapet(g, -wx, 3.7, wz, WING_W + 0.08, wd + 0.08, 0.42, 0.22, white, Surf.Plaster);
      g.box(-wx, 3.36, WING_Z1 + 0.02, WING_W + 0.06, 0.24, 0.05, Pal.seaBlue);
    }, add);

    // East wing: stores and workrooms under a lean-to of tile.
    g.part(() => {
      g.box(wx, -0.3, wz, WING_W + 0.1, 1.2, wd + 0.1, Pal.ashlar, { surf: Surf.Stone, grime: 0.6 });
      g.extrude([[MW / 2, 0.9], [MW / 2 + WING_W, 0.9], [MW / 2 + WING_W, 3.4], [MW / 2, 4.12]], WING_Z0, WING_Z1, white, { surf: Surf.Plaster, grime: 0.25 });
    }, add);
    g.part(() => shedRoof(g, wx + 0.1, wz, WING_W + 0.5, wd + 0.4, 4.2, 3.42, '+x', 'tile'), add);
    g.part(() => {
      // Doors and windows, their woodwork painted the blue of deep water.
      for (const s of [-1, 1]) {
        doorway(g, s * wx, 0.1, WING_Z1 + 0.01, '+z', 0.95, 1.95, { frame: Pal.seaBlue, glow: s < 0 });
        for (const dx of [-1.05, 1.05]) shuttered(g, s * wx + dx, 1.75, WING_Z1, '+z');
      }
      for (const z of [-5.6, -3.5, -1.4]) shuttered(g, MW / 2 + WING_W, 1.7, z, '+x');
    }, add);

    // A porch before each wing, on columns painted red.
    for (const s of [-1, 1]) {
      g.part(() => {
        for (const dx of [-1.15, 1.15]) column(g, s * wx + dx, 0.1, 1.75, 2.5, { radius: 0.19 });
        g.box(s * wx, 2.6, 1.75, WING_W, 0.2, 0.24, Pal.timberDark, { surf: Surf.Wood });
      }, add);
      g.part(() => shedRoof(g, s * wx, (WING_Z1 + 2.0) / 2, WING_W + 0.2, 2.0 - WING_Z1, 3.2, 2.84, '+z', 'tile'), add);
    }

    // The megaron's own posts become columns, and its walls are painted.
    g.part(() => {
      for (const s of [-1, 1]) column(g, s * 1.2, POD, FRONT - 0.3, WALL - 0.4, { radius: 0.3 });
    }, add);
    g.part(() => {
      // A band of blue under the eaves, and a wheel of red and blue in the gable.
      for (const s of [-1, 1]) g.box(s * (MW / 2 + 0.02), EAVES - 0.62, cz, 0.05, 0.3, len - 0.2, Pal.seaBlue);
      g.box(0, EAVES + 0.03, FRONT + 0.03, MW - 0.9, 0.2, 0.05, Pal.seaBlue);
      discZ(g, 0, EAVES + 0.72, FRONT + 0.04, 0.4, Pal.madder, 0.05, Surf.Plain);
      discZ(g, 0, EAVES + 0.72, FRONT + 0.07, 0.24, Pal.seaBlue, 0.05, Surf.Plain);
      discZ(g, 0, EAVES + 0.72, FRONT + 0.1, 0.1, Pal.saffron, 0.05, Surf.Plain);
      // Dados of red on the ends of the porch walls.
      for (const s of [-1, 1]) {
        g.box(s * (MW / 2 - 0.3), POD, FRONT + 0.03, 0.5, 1.2, 0.05, Pal.madder);
        g.box(s * (MW / 2 - 0.3), POD + 1.2, FRONT + 0.03, 0.5, 0.12, 0.05, Pal.seaBlue);
      }
    }, add);

    // The court's wall, low enough to see the town over, with a gap for the way in.
    g.part(() => {
      const cop = Pal.seaBlue;
      for (const s of [-1, 1]) {
        g.box(s * COURT_X, 0, (2.2 + COURT_Z) / 2, 0.34, 0.95, COURT_Z - 2.2, white, { surf: Surf.Plaster, grime: 0.4 });
        g.box(s * COURT_X, 0.95, (2.2 + COURT_Z) / 2, 0.42, 0.1, COURT_Z - 2.2 + 0.08, cop);
        const x0 = s * 1.75, x1 = s * (COURT_X + 0.17);
        g.box((x0 + x1) / 2, 0, COURT_Z, Math.abs(x1 - x0), 0.95, 0.34, white, { surf: Surf.Plaster, grime: 0.4 });
        g.box((x0 + x1) / 2, 0.95, COURT_Z, Math.abs(x1 - x0) + 0.08, 0.1, 0.42, cop);
      }
    }, add);
    g.part(() => {
      for (const s of [-1, 1]) fireBowl(g, s * 3.25, 0.1, 3.5, 1.15);
    }, add);
    g.part(() => pithoi(g, [MW / 2 + WING_W + 0.75, -6.2], [MW / 2 + WING_W + 0.75, -1.2], 0, 5, r2, 0.95), add);
    g.part(() => {
      cypress(g, -8.3, 0, -7.4, 6.4, r2);
      cypress(g, 8.3, 0, -7.6, 5.6, r2);
      cypress(g, -8.4, 0, 1.2, 5.0, r2);
    }, add);
  }

  if (level >= 3) {
    const add = fresh(3);
    const r3 = new Rng(1209);
    const wx = -(MW / 2 + WING_W / 2);
    const uz0 = WING_Z0 + 0.1, uz1 = -1.9, uw = WING_W - 0.2;
    const floor = 3.76, top = 6.5;

    // The upper storey, over the west wing: the first rooms in the city with a view.
    g.part(() => {
      g.box(wx, floor, (uz0 + uz1) / 2, uw + 0.1, 0.16, uz1 - uz0 + 0.1, Pal.timberDark, { surf: Surf.Wood });
      g.box(wx, floor + 0.16, (uz0 + uz1) / 2, uw, top - floor - 0.16, uz1 - uz0, white, { surf: Surf.Plaster, grime: 0.2 });
    }, add);
    g.part(() => {
      g.box(wx + uw / 2 + 0.02, top - 0.42, (uz0 + uz1) / 2, 0.05, 0.26, uz1 - uz0 - 0.1, Pal.seaBlue);
      for (const z of [-6.1, -4.5, -2.9]) shuttered(g, wx + uw / 2, 4.75, z, '+x');
      doorway(g, wx, floor + 0.16, uz1 + 0.01, '+z', 0.9, 1.75, { frame: Pal.seaBlue, glow: true });
    }, add);
    g.part(() => pitchedRoof(g, wx, top, (uz0 + uz1) / 2, uw, uz1 - uz0, 0.72, { kind: 'tile', ridge: 'z', eaves: 0.3, verge: 0.25, gable: white }), add);
    // A loggia on what is left of the roof below.
    g.part(() => {
      for (const dx of [-1.25, 1.25]) column(g, wx + dx, floor, -0.45, 1.95, { radius: 0.15 });
      g.box(wx, floor + 1.95, -0.45, uw, 0.14, 0.2, Pal.timberDark, { surf: Surf.Wood });
    }, add);
    g.part(() => shedRoof(g, wx, (uz1 - 0.2) / 2, uw + 0.2, -0.2 - uz1 + 0.5, 6.22, 5.86, '+z', 'tile'), add);

    // The gate: two columns between two piers, under a gable of its own.
    const gz = COURT_Z - 0.35;
    g.part(() => {
      g.box(0, 0, gz, 5.0, 0.26, 1.7, Pal.ashlar, { surf: Surf.Stone });
      g.box(0, 0, gz + 1.0, 3.4, 0.13, 0.36, tint(Pal.ashlar, 0.94), { surf: Surf.Stone });
      for (const s of [-1, 1]) {
        g.box(s * 2.05, 0.26, gz, 0.7, 0.7, 1.3, Pal.ashlar, { surf: Surf.Stone });
        g.box(s * 2.05, 0.96, gz, 0.62, 2.0, 1.22, white, { surf: Surf.Plaster });
      }
    }, add);
    g.part(() => {
      for (const s of [-1, 1]) column(g, s * 0.78, 0.26, gz, 2.7, { radius: 0.23 });
    }, add);
    g.part(() => {
      g.box(0, 2.96, gz, 4.8, 0.44, 1.36, white, { surf: Surf.Plaster });
      g.box(0, 3.06, gz + 0.69, 4.7, 0.22, 0.04, Pal.seaBlue);
      for (let i = -3; i <= 3; i++) discZ(g, i * 0.62, 3.17, gz + 0.72, 0.085, Pal.madder, 0.03, Surf.Plain);
    }, add);
    g.part(() => pitchedRoof(g, 0, 3.4, gz, 4.8, 1.36, 0.8, { kind: 'tile', ridge: 'z', eaves: 0.26, verge: 0.2, gable: white }), add);

    // Horns of consecration: on the gate, on the gables, and along the roof of the wing.
    g.part(() => {
      horns(g, 0, 3.4 + 0.86, gz + 0.5, 0.95);
      horns(g, 0, EAVES + RISE + 0.08, FRONT + 0.16, 1.25);
      horns(g, wx, top + 0.8, uz1 + 0.1, 0.8);
    }, add);
    g.part(() => {
      for (const dx of [-1.15, 0, 1.15]) horns(g, wx + dx, 4.12, WING_Z1 - 0.07, 0.62);
      for (const z of [-0.5, -1.4]) horns(g, wx - WING_W / 2 + 0.07, 4.12, z, 0.62, Pal.whitewash, 'x');
      horns(g, ALTAR_X, 0.96, ALTAR_Z, 0.8);
    }, add);
    g.part(() => {
      for (const s of [-1, 1]) banner(g, s * 3.6, 0.1, gz - 0.2, 4.6, Pal.seaBlue);
      pithos(g, -6.3, 0.1, 6.9, 0.9, r3);
      pithos(g, -5.4, 0.1, 7.2, 0.75, r3);
    }, add);
  }

  const core = level <= 1
    ? { x: 0, z: cz, w: MW, d: len, h: 6.2 }
    : { x: 0, z: cz, w: MW + WING_W * 2, d: len, h: level >= 3 ? 7.2 : 6.2 };
  return { geometry: g.build(), core, partCount: g.partCount, smoke: [[0, 7.0, HEARTH_Z]], lamp: [0, 2.6, FRONT + 0.4] };
}

const ALTAR_X = 3.3, ALTAR_Z = 5.9;

function megaron(g: Geo, rng: Rng, animated: boolean): void {
  const cz = (BACK + FRONT) / 2, len = FRONT - BACK;
  const roomZ = (BACK + PORCH) / 2, roomD = PORCH - BACK;
  const plaster = tint(Pal.whitewash, 0.94);
  const stone = vary(Pal.fieldstone, 0.04, rng.next());

  // The platform, of the biggest stones the rock would give up.
  g.part(() => {
    g.box(0, -0.4, cz + 0.2, MW + 1.2, POD + 0.4, len + 1.4, tint(stone, 0.92), { surf: Surf.Stone, grime: 0.8, taper: 0.985 });
    // Three steps down to the rock.
    for (let i = 0; i < 3; i++) g.box(0, -0.2, FRONT + 0.9 + 0.16 + i * 0.32, 5.2, 0.2 + POD - (i + 1) * 0.2, 0.32, tint(Pal.bayRock, 0.96 - i * 0.03), { surf: Surf.Stone });
  }, animated);

  // The room: a course of rubble, then plastered wall laced with timber.
  g.part(() => {
    g.box(0, POD, roomZ, MW + 0.1, 1.15, roomD + 0.1, stone, { surf: Surf.Stone, grime: 0.7 });
    g.box(0, POD + 1.15, roomZ, MW, WALL - 1.15, roomD, plaster, { surf: Surf.Plaster, grime: 0.2 });
    g.box(0, POD + 1.15, roomZ, MW + 0.12, 0.15, roomD + 0.12, Pal.timberDark, { surf: Surf.Wood });
    g.box(0, POD + 2.55, roomZ, MW + 0.08, 0.13, roomD + 0.08, Pal.timberDark, { surf: Surf.Wood });
  }, animated);
  // The porch walls, run on past the door.
  g.part(() => {
    for (const s of [-1, 1]) {
      const x = s * (MW / 2 - 0.3), z = (PORCH + FRONT) / 2, d = FRONT - PORCH;
      g.box(x, POD, z, 0.7, 1.15, d + 0.1, stone, { surf: Surf.Stone, grime: 0.7 });
      g.box(x, POD + 1.15, z, 0.6, WALL - 1.15, d, plaster, { surf: Surf.Plaster, grime: 0.2 });
      g.box(x, POD + 1.15, z, 0.72, 0.15, d + 0.12, Pal.timberDark, { surf: Surf.Wood });
      g.box(x, POD + 2.55, z, 0.68, 0.13, d + 0.08, Pal.timberDark, { surf: Surf.Wood });
    }
  }, animated);
  // Two posts and the great beam that carries the gable.
  g.part(() => {
    for (const s of [-1, 1]) column(g, s * 1.2, POD, FRONT - 0.3, WALL - 0.45, { style: 'post', radius: 0.12 });
    g.box(0, EAVES - 0.45, FRONT - 0.3, MW, 0.45, 0.5, Pal.timber, { surf: Surf.Wood });
    beamEnds(g, -2.9, 2.9, EAVES - 0.3, FRONT - 0.04, '+z', 9);
  }, animated);
  g.part(() => pitchedRoof(g, 0, EAVES, cz, MW, len, RISE, { kind: 'tile', ridge: 'z', eaves: 0.42, verge: 0.3, gable: plaster }), animated);
  // The door, twice the height of a man, with the hearth's light behind it.
  g.part(() => {
    doorway(g, 0, POD, PORCH + 0.01, '+z', 1.7, 3.0, { frame: Pal.timberDark, glow: true });
    g.box(0, POD + 3.0, PORCH + 0.05, 2.5, 0.22, 0.16, Pal.timber, { surf: Surf.Wood });
    for (const s of [-1, 1]) g.box(s * 2.3, POD, PORCH + 0.55, 1.2, 0.42, 0.5, tint(Pal.bayRock, 0.95), { surf: Surf.Stone });
  }, animated);
  // The lantern: where the smoke of the great hearth goes out, on its four posts.
  g.part(() => {
    g.box(0, EAVES + 0.7, HEARTH_Z, 2.3, 1.0, 2.3, plaster, { surf: Surf.Plaster });
    g.box(0, EAVES + 1.7, HEARTH_Z, 2.42, 0.1, 2.42, Pal.timberDark, { surf: Surf.Wood });
    g.box(0, EAVES + 1.72, HEARTH_Z, 1.7, 0.1, 1.7, Pal.doorDark);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.box(sx * 0.98, EAVES + 1.8, HEARTH_Z + sz * 0.98, 0.2, 0.75, 0.2, Pal.timber, { surf: Surf.Wood });
  }, animated);
  g.part(() => pitchedRoof(g, 0, EAVES + 2.55, HEARTH_Z, 2.5, 2.5, 0.5, { kind: 'tile', ridge: 'z', eaves: 0.3, verge: 0.3 }), animated);

  // Outside: an altar, the standard, jars of oil, and flags to walk on.
  g.part(() => {
    g.box(ALTAR_X, 0, ALTAR_Z, 1.5, 0.3, 1.1, tint(Pal.bayRock, 0.92), { surf: Surf.Stone });
    g.box(ALTAR_X, 0.3, ALTAR_Z, 1.2, 0.66, 0.8, tint(Pal.ashlar, 1.02), { surf: Surf.Stone, taper: 0.94 });
    g.cyl(ALTAR_X - 0.9, 0, ALTAR_Z + 0.9, 0.2, 0.26, 0.5, 8, Pal.bronze, { surf: Surf.Glazed });
    g.cyl(ALTAR_X - 0.9, 0.46, ALTAR_Z + 0.9, 0.2, 0, 0.5, 6, Pal.fire, { surf: Surf.Fire, noCaps: true });
  }, animated);
  g.part(() => {
    banner(g, -3.4, 0, 5.4, 5.0, Pal.seaBlue);
    pithos(g, -2.45, POD, FRONT - 1.3, 0.85, rng);
    pithos(g, 2.45, POD, FRONT - 1.3, 0.85, rng);
  }, animated);
  g.part(() => {
    for (let z = 4.3; z < 8.2; z += 0.95) {
      g.box(rng.range(-0.25, 0.25), 0, z, rng.range(1.3, 1.9), 0.06, rng.range(0.7, 0.85), vary(Pal.bayRock, 0.08, rng.next()), { surf: Surf.Stone, rotY: rng.range(-0.12, 0.12) });
    }
  }, animated);
}

/** A window with a pair of blue shutters folded back. */
function shuttered(g: Geo, x: number, y: number, z: number, facing: '+x' | '+z'): void {
  windowSlit(g, x, y, z, facing, 0.5, 0.75);
  for (const s of [-1, 1]) {
    if (facing === '+z') g.box(x + s * 0.4, y - 0.02, z + 0.03, 0.26, 0.79, 0.05, Pal.seaBlue, { surf: Surf.Wood });
    else g.box(x + 0.03, y - 0.02, z + s * 0.4, 0.05, 0.79, 0.26, Pal.seaBlue, { surf: Surf.Wood });
  }
}
