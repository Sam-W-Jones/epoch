import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Mesh, MeshBasicMaterial } from 'three';
import { plotToWorld, type MapDef, type PlotDef } from '../data/map';

export type MarkerState = 'hidden' | 'empty' | 'queued' | 'locked' | 'hover' | 'selected';

const LOOK: Record<Exclude<MarkerState, 'hidden'>, { color: Color; opacity: number }> = {
  empty: { color: new Color(1.0, 0.93, 0.78), opacity: 0.42 },
  queued: { color: new Color(1.0, 0.72, 0.3), opacity: 0.8 },
  locked: { color: new Color(0.7, 0.75, 0.9), opacity: 0.4 },
  hover: { color: new Color(1.15, 1.08, 0.92), opacity: 0.95 },
  selected: { color: new Color(1.35, 1.02, 0.36), opacity: 1 },
};

/**
 * The outline of a plot, drawn on the ground: corner brackets joined by a
 * dashed line. It is how the player sees where they may build.
 */
export class PlotMarker {
  readonly mesh: Mesh;
  private readonly material: MeshBasicMaterial;
  private state: MarkerState = 'hidden';

  constructor(map: MapDef, plot: PlotDef) {
    const pos: number[] = [], col: number[] = [];
    const hw = plot.w / 2, hd = plot.d / 2;
    const corners: [number, number][] = [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]];
    const width = 0.2;
    const arm = Math.min(2.4, Math.min(plot.w, plot.d) * 0.28);

    /** A strip of ground-hugging quads from a to b (plot frame), lying inside the edge. */
    const strip = (a: [number, number], b: [number, number], from: number, to: number, alpha: number): void => {
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const ux = (b[0] - a[0]) / len, uz = (b[1] - a[1]) / len;
      // Corners run clockwise seen from above, so the inside is to the right of travel.
      const nx = -uz, nz = ux;
      const pieces = Math.max(1, Math.ceil((to - from) / 1.2));
      for (let i = 0; i < pieces; i++) {
        const t0 = from + ((to - from) * i) / pieces, t1 = from + ((to - from) * (i + 1)) / pieces;
        const quad: [number, number][] = [
          [a[0] + ux * t0, a[1] + uz * t0], [a[0] + ux * t1, a[1] + uz * t1],
          [a[0] + ux * t1 + nx * width, a[1] + uz * t1 + nz * width], [a[0] + ux * t0 + nx * width, a[1] + uz * t0 + nz * width],
        ];
        const v = quad.map(([lx, lz]) => {
          const [x, z] = plotToWorld(plot, plot.cx + lx, plot.cz + lz);
          return [x, Math.max(map.heightAt(x, z), map.waterY) + 0.09, z] as const;
        });
        for (const k of [0, 1, 2, 0, 2, 3]) {
          const p = v[k] as readonly [number, number, number];
          pos.push(p[0], p[1], p[2]);
          col.push(1, 1, 1, alpha);
        }
      }
    };

    for (let i = 0; i < 4; i++) {
      const a = corners[i] as [number, number], b = corners[(i + 1) % 4] as [number, number];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      strip(a, b, 0, arm, 1);
      strip(a, b, len - arm, len, 1);
      // Dashes between the brackets.
      const span = len - arm * 2 - 0.8;
      const dashes = Math.max(0, Math.floor(span / 1.5));
      for (let d = 0; d < dashes; d++) {
        const t = arm + 0.4 + (span * (d + 0.5)) / dashes;
        strip(a, b, t - 0.42, t + 0.42, 0.5);
      }
    }

    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(pos, 3));
    geometry.setAttribute('color', new Float32BufferAttribute(col, 4));
    this.material = new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    this.mesh = new Mesh(geometry, this.material);
    this.mesh.visible = false;
    this.mesh.renderOrder = 2;
    this.mesh.frustumCulled = false;
  }

  set(state: MarkerState, time: number): void {
    if (state !== this.state) {
      this.state = state;
      this.mesh.visible = state !== 'hidden';
      if (state !== 'hidden') this.material.color.copy(LOOK[state].color);
    }
    if (state === 'hidden') return;
    const pulse = state === 'selected' ? 0.8 + 0.2 * Math.sin(time * 4.5) : state === 'queued' ? 0.75 + 0.25 * Math.sin(time * 2.5) : 1;
    this.material.opacity = LOOK[state].opacity * pulse;
  }
}
