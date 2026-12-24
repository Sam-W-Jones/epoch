import { BufferGeometry, Float32BufferAttribute } from 'three';
import type { BuildingId, PlotKind } from '../data/buildings';
import type { V3 } from './geo';
import type { BuildingModel } from './model';

/**
 * The height of a yard's or a deck's top above the plot's ground. A building that stands on one is lifted by as much.
 * It must clear the ground everywhere inside a site: the bay's fields rise up to 0.11 m above their origins.
 */
export const LIFT = 0.15;
/** How far a bank deck reaches out past the plot's front edge, toward the water. */
export const DECK = 3.5;
/** How far a deck's sides stand out past the plot's. */
export const DECK_SIDE = 0.3;

/** Where a building is put on ground that is not its own, in the plot's frame. Nothing is ever turned. */
export interface Seat {
  dx: number;
  dz: number;
  /** In the model's own frame: a part whose pivot lies outside this box is left off whole. */
  keep?: { x0: number; x1: number; z0: number; z1: number };
}

export type SeatTable = Readonly<Partial<Record<BuildingId, Readonly<Partial<Record<PlotKind, Seat>>>>>>;

const ITEMS: readonly (readonly [string, number])[] = [['position', 3], ['normal', 3], ['color', 3], ['aSurf', 1], ['aPart', 4]];

function read(geometry: BufferGeometry, name: string): Float32Array {
  return geometry.getAttribute(name).array as Float32Array;
}

function make(data: Readonly<Record<string, number[]>>): BufferGeometry {
  const g = new BufferGeometry();
  for (const [name, size] of ITEMS) g.setAttribute(name, new Float32BufferAttribute(data[name] as number[], size));
  g.computeBoundingBox();
  g.computeBoundingSphere();
  return g;
}

/**
 * The same model moved by the seat and lifted by dy, with the parts the seat does not keep left off. The core is
 * moved and lifted as the parts are, and is not made smaller for what is left off. The model given is not changed.
 */
export function seatModel(model: BuildingModel, seat: Seat, dy = 0): BuildingModel {
  const src = model.geometry, keep = seat.keep;
  const part = read(src, 'aPart');
  const out: Record<string, number[]> = { position: [], normal: [], color: [], aSurf: [], aPart: [] };
  // The geometry is not indexed: every three vertices are a triangle, and a triangle belongs to one part, whose pivot each of its vertices carries.
  for (let v = 0; v + 2 < part.length / 4; v += 3) {
    const px = part[v * 4] as number, pz = part[v * 4 + 2] as number;
    if (keep && (px < keep.x0 || px > keep.x1 || pz < keep.z0 || pz > keep.z1)) continue;
    for (const [name, size] of ITEMS) {
      const from = read(src, name), to = out[name] as number[];
      for (let i = v * size; i < (v + 3) * size; i++) to.push(from[i] as number);
    }
  }
  const pos = out.position as number[], pivot = out.aPart as number[];
  for (let i = 0; i < pos.length; i += 3) {
    pos[i] = (pos[i] as number) + seat.dx;
    pos[i + 1] = (pos[i + 1] as number) + dy;
    pos[i + 2] = (pos[i + 2] as number) + seat.dz;
  }
  for (let i = 0; i < pivot.length; i += 4) {
    pivot[i] = (pivot[i] as number) + seat.dx;
    pivot[i + 1] = (pivot[i + 1] as number) + dy;
    pivot[i + 2] = (pivot[i + 2] as number) + seat.dz;
  }
  const move = (p: V3): V3 => [p[0] + seat.dx, p[1] + dy, p[2] + seat.dz];
  return {
    geometry: make(out),
    core: { ...model.core, x: model.core.x + seat.dx, z: model.core.z + seat.dz, ...(dy ? { y: (model.core.y ?? 0) + dy } : {}) },
    partCount: model.partCount,
    ...(model.smoke ? { smoke: model.smoke.map(move) } : {}),
    ...(model.lamp ? { lamp: move(model.lamp) } : {}),
  };
}

/**
 * One model of two: what a building stands on, and the building. The parts of
 * the first rise before the parts of the second. The core, the smoke and the
 * lamp are the building's.
 */
export function joinModels(under: BuildingModel, over: BuildingModel): BuildingModel {
  const nu = under.partCount, no = over.partCount, total = Math.max(1, nu + no);
  const out: Record<string, number[]> = { position: [], normal: [], color: [], aSurf: [], aPart: [] };
  for (const [model, first, count] of [[under, 0, nu], [over, nu, no]] as const) {
    for (const [name] of ITEMS) {
      const from = read(model.geometry, name), to = out[name] as number[];
      for (let i = 0; i < from.length; i++) {
        const n = from[i] as number;
        // aPart's fourth figure is the part's order as a share of its own model's parts, or -1 for what already stood.
        to.push(name === 'aPart' && i % 4 === 3 && n >= 0 ? (first + n * Math.max(1, count)) / total : n);
      }
    }
  }
  return {
    geometry: make(out),
    core: over.core,
    partCount: nu + no,
    ...(over.smoke ? { smoke: over.smoke } : {}),
    ...(over.lamp ? { lamp: over.lamp } : {}),
  };
}
