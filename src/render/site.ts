import { Color, Group, type Mesh } from 'three';
import { Rng } from '../core/rng';
import type { BuildingModel } from '../kit/model';
import { buildScaffold } from '../kit/scaffold';
import { createKitMaterial, kitMesh, type KitMaterial } from '../kit/material';
import { Pal } from '../kit/palette';
import type { Particles } from './particles';

type Phase = 'idle' | 'demolish' | 'scaffoldUp' | 'held' | 'build' | 'scaffoldDown' | 'settle' | 'driven' | 'raze';

export interface BuildOptions {
  /** Seconds for the main build phase. */
  duration?: number;
  /** Tear the old structure down first (a stage change) instead of adding to it. */
  replace?: boolean;
  scaffold?: boolean;
  /**
   * Wait for `go()` before the building itself rises: the old one comes down
   * and the scaffold goes up at once, then the site waits, dusty, for at
   * most this many seconds. Absent: no wait.
   */
  hold?: number;
  onDone?: () => void;
}

/**
 * Site — one building plot in the world, and the choreography that raises a
 * building on it: demolish the old, raise scaffolding, grow the structure
 * part by part, strike the scaffolding, settle with a flourish.
 */
export class Site {
  readonly group = new Group();
  private readonly km: KitMaterial = createKitMaterial();
  private readonly scaffoldKm: KitMaterial = createKitMaterial();
  private mesh: Mesh | null = null;
  private scaffold: Mesh | null = null;
  private model: BuildingModel | null = null;
  private pending: BuildingModel | null = null;
  private phase: Phase = 'idle';
  private t = 0;
  private duration = 6;
  private useScaffold = true;
  private replacing = false;
  /** Whether the building may rise once the scaffold is up, and how long a held raising may still wait. */
  private released = true;
  private holdFor = 0;
  private onDone: (() => void) | undefined;
  private dustClock = 0;
  private readonly rng: Rng;
  private readonly particles: Particles;

  constructor(particles: Particles, x: number, y: number, z: number, rotY = 0, seed = 1) {
    this.particles = particles;
    this.group.position.set(x, y, z);
    this.group.rotation.y = rotY;
    this.rng = new Rng(seed * 7919 + 13);
  }

  get busy(): boolean {
    return this.phase !== 'idle';
  }

  /** 0–1 progress of the main build phase, for UI. */
  get progress(): number {
    return this.phase === 'build' ? Math.min(1, this.t / this.duration) : this.phase === 'idle' ? 1 : this.phase === 'scaffoldDown' || this.phase === 'settle' ? 1 : 0;
  }

  /** The model standing (or rising) here, if any. */
  get current(): BuildingModel | null {
    return this.model;
  }

  /** Place a finished building with no animation. */
  place(model: BuildingModel): void {
    this.snap();
    this.swapMesh(model);
    this.km.uBuild.value = 1;
  }

  /** Stop any animation where it stands, leaving a finished building (or bare ground). */
  snap(): void {
    this.pending = null;
    this.replacing = false;
    this.released = true;
    this.holdFor = 0;
    this.removeScaffold();
    this.group.scale.set(1, 1, 1);
    this.km.uBuild.value = 1;
    this.phase = 'idle';
    this.onDone = undefined;
  }

  /** Remove whatever stands here at once. */
  clear(): void {
    this.snap();
    if (this.mesh) {
      this.group.remove(this.mesh);
      this.mesh.geometry.dispose();
      this.mesh = null;
    }
    this.model = null;
  }

  /** A small bounce where it stands: the city greeting something. Does nothing while building. */
  hop(): void {
    if (this.phase !== 'idle' || !this.mesh) return;
    this.onDone = undefined;
    this.phase = 'settle';
    this.t = 0;
  }

  /** Pull the building down in a cloud of dust. */
  raze(): void {
    this.snap();
    if (!this.mesh || !this.model) return;
    this.burst(this.model, 30, 1.1);
    this.phase = 'raze';
    this.t = 0;
  }

  /**
   * Start a build whose pace something else sets: call setProgress as the work
   * goes on and finish when it is done. The old building comes down first when
   * `replace` is set.
   */
  begin(model: BuildingModel, options: { replace?: boolean; scaffold?: boolean } = {}): void {
    this.snap();
    this.pending = model;
    this.useScaffold = options.scaffold ?? true;
    this.replacing = !!options.replace && !!this.mesh;
    this.phase = 'driven';
    if (this.replacing) this.burst(this.model as BuildingModel, 26, 1.0);
    else this.raise();
  }

  /** How far a driven build has come, 0–1. */
  setProgress(p: number): void {
    if (this.phase !== 'driven') return;
    const tearDown = this.replacing ? 0.1 : 0;
    if (this.pending) {
      if (p < tearDown) {
        this.km.uBuild.value = Math.max(0, 1 - p / tearDown) * 0.999;
        return;
      }
      this.raise();
    }
    const q = Math.max(0, (p - tearDown) / (1 - tearDown));
    const up = this.scaffold ? 0.14 : 0;
    if (this.scaffold) this.scaffoldKm.uBuild.value = q >= up ? 1 : (q / up) * 0.999;
    this.km.uBuild.value = Math.min(0.999, easeInOut((q - up) / (1 - up)));
  }

  /** The driven build is done: strike the scaffold and settle. `final` replaces the model shown. */
  finish(final?: BuildingModel): void {
    if (this.pending) this.raise();
    if (final) this.swapMesh(final);
    this.replacing = false;
    this.km.uBuild.value = 1;
    this.t = 0;
    if (this.scaffold) {
      this.scaffoldKm.uBuild.value = 1;
      this.phase = 'scaffoldDown';
    } else {
      this.phase = 'settle';
      this.flourish();
    }
  }

  /** Raise a building with the full construction sequence. */
  build(model: BuildingModel, options: BuildOptions = {}): void {
    if (this.busy) return;
    this.pending = model;
    this.duration = options.duration ?? 6;
    this.useScaffold = options.scaffold ?? true;
    this.released = options.hold === undefined;
    this.holdFor = options.hold ?? 0;
    this.onDone = options.onDone;
    this.t = 0;
    if (options.replace && this.mesh) {
      this.phase = 'demolish';
      this.burst(this.model as BuildingModel, 26, 1.0);
    } else {
      this.beginScaffold();
    }
  }

  /** A held raising may go on: the building rises as soon as the scaffold is up, or now if it already is. */
  go(): void {
    this.released = true;
    if (this.phase === 'held') {
      this.phase = 'build';
      this.t = 0;
    }
  }

  /** Give the graphics memory back: the meshes and both materials. The site cannot be drawn again. */
  dispose(): void {
    this.snap();
    this.mesh?.geometry.dispose();
    for (const km of [this.km, this.scaffoldKm]) {
      km.material.dispose();
      km.depthMaterial.dispose();
    }
  }

  update(dt: number): void {
    if (this.phase === 'idle') return;
    this.t += dt;

    switch (this.phase) {
      case 'driven':
        this.dust(dt, this.pending ? 0.6 : 0.8);
        break;
      case 'raze': {
        const d = 0.8;
        this.km.uBuild.value = Math.max(0, 1 - this.t / d) * 0.999;
        if (this.t >= d) this.clear();
        break;
      }
      case 'demolish': {
        const d = 0.9;
        this.km.uBuild.value = Math.max(0, 1 - this.t / d) * 0.999;
        if (this.t >= d) this.beginScaffold();
        break;
      }
      case 'scaffoldUp': {
        const d = 1.25;
        this.scaffoldKm.uBuild.value = Math.min(0.999, this.t / d);
        this.dust(dt, 0.5);
        if (this.t >= d) {
          this.scaffoldKm.uBuild.value = 1;
          this.startBuild();
        }
        break;
      }
      case 'held': {
        // Waiting for the builders: a little dust, and never for ever.
        this.dust(dt, 0.35);
        if (this.t >= this.holdFor) this.go();
        break;
      }
      case 'build': {
        this.km.uBuild.value = Math.min(0.999, easeInOut(this.t / this.duration));
        this.dust(dt, 1);
        if (this.t >= this.duration) {
          this.km.uBuild.value = 1;
          this.phase = this.scaffold ? 'scaffoldDown' : 'settle';
          this.t = 0;
          if (!this.scaffold) this.flourish();
        }
        break;
      }
      case 'scaffoldDown': {
        const d = 0.85;
        this.scaffoldKm.uBuild.value = Math.max(0, 1 - this.t / d) * 0.999;
        if (this.t >= d) {
          this.removeScaffold();
          this.phase = 'settle';
          this.t = 0;
          this.flourish();
        }
        break;
      }
      case 'settle': {
        // A small proud bounce as the finished building is revealed.
        const d = 0.5;
        const k = Math.min(1, this.t / d);
        const s = 1 + 0.035 * Math.sin(k * Math.PI) * (1 - k * 0.4);
        this.group.scale.set(1 + (s - 1) * 0.4, s, 1 + (s - 1) * 0.4);
        if (this.t >= d) {
          this.group.scale.set(1, 1, 1);
          this.phase = 'idle';
          const cb = this.onDone;
          this.onDone = undefined;
          cb?.();
        }
        break;
      }
    }
  }

  // ------------------------------------------------------------------ internal

  private beginScaffold(): void {
    this.raise();
    this.t = 0;
    if (this.scaffold) this.phase = 'scaffoldUp';
    else this.startBuild();
  }

  /** The ground is ready: build now, or wait for `go()` if the raising is held. */
  private startBuild(): void {
    this.t = 0;
    this.phase = this.released ? 'build' : 'held';
  }

  /** Put the pending model on the ground, unbuilt, with its scaffold ready to rise. */
  private raise(): void {
    const model = this.pending as BuildingModel;
    this.pending = null;
    this.swapMesh(model);
    this.km.uBuild.value = 0;
    this.removeScaffold();
    if (this.useScaffold) {
      const c = model.core;
      this.scaffold = kitMesh(buildScaffold(c.w, c.d, c.h, this.rng.int(1, 1e6)), this.scaffoldKm);
      this.scaffold.position.set(c.x, c.y ?? 0, c.z);
      this.scaffoldKm.uBuild.value = 0;
      this.group.add(this.scaffold);
    }
  }

  private swapMesh(model: BuildingModel): void {
    if (this.mesh) {
      this.group.remove(this.mesh);
      this.mesh.geometry.dispose();
    }
    this.model = model;
    this.mesh = kitMesh(model.geometry, this.km);
    // The construction animation moves vertices in the shader, so the static
    // bounding volume cannot be trusted for culling.
    this.mesh.frustumCulled = false;
    this.group.add(this.mesh);
  }

  private removeScaffold(): void {
    if (!this.scaffold) return;
    this.group.remove(this.scaffold);
    this.scaffold.geometry.dispose();
    this.scaffold = null;
  }

  /** Working dust drifting off the site. */
  private dust(dt: number, rate: number): void {
    if (!this.model) return;
    this.dustClock += dt * rate * 14;
    const c = this.model.core;
    while (this.dustClock > 1) {
      this.dustClock -= 1;
      const edge = this.rng.int(0, 3);
      const u = this.rng.range(-0.5, 0.5);
      const lx = c.x + (edge < 2 ? u * c.w : (edge === 2 ? -0.5 : 0.5) * c.w);
      const lz = c.z + (edge < 2 ? (edge === 0 ? -0.5 : 0.5) * c.d : u * c.d);
      const p = this.toWorld(lx, (c.y ?? 0) + this.rng.range(0, 0.4 + c.h * this.km.uBuild.value), lz);
      this.particles.emit({
        x: p.x, y: p.y, z: p.z,
        vx: this.rng.range(-0.4, 0.4), vy: this.rng.range(0.2, 0.7), vz: this.rng.range(-0.4, 0.4),
        life: this.rng.range(1.2, 2.2), size: this.rng.range(0.5, 0.9), sizeEnd: this.rng.range(1.6, 2.6),
        color: DUST, alpha: 0.3, lift: 0.15,
      });
    }
  }

  /** A ring of dust at the base. */
  private burst(model: BuildingModel, count: number, strength: number): void {
    const c = model.core;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + this.rng.range(-0.2, 0.2);
      const rx = (c.w / 2) * 1.05, rz = (c.d / 2) * 1.05;
      const p = this.toWorld(c.x + Math.cos(a) * rx, (c.y ?? 0) + 0.3, c.z + Math.sin(a) * rz);
      const out = this.toWorldDir(Math.cos(a), Math.sin(a));
      this.particles.emit({
        x: p.x, y: p.y, z: p.z,
        vx: out.x * this.rng.range(1.6, 3.2) * strength, vy: this.rng.range(0.4, 1.3), vz: out.z * this.rng.range(1.6, 3.2) * strength,
        life: this.rng.range(1.4, 2.4), size: this.rng.range(0.9, 1.5), sizeEnd: this.rng.range(2.6, 4.2),
        color: DUST, alpha: 0.42, lift: 0.1,
      });
    }
  }

  /** Completion: dust ring plus a rising shower of golden motes. */
  private flourish(): void {
    const model = this.model as BuildingModel;
    this.burst(model, 30, 1.15);
    const c = model.core;
    for (let i = 0; i < 46; i++) {
      const p = this.toWorld(c.x + this.rng.range(-0.5, 0.5) * c.w, (c.y ?? 0) + this.rng.range(0.2, c.h), c.z + this.rng.range(-0.5, 0.5) * c.d);
      this.particles.emit({
        x: p.x, y: p.y, z: p.z,
        vx: this.rng.range(-0.3, 0.3), vy: this.rng.range(1.2, 3.0), vz: this.rng.range(-0.3, 0.3),
        life: this.rng.range(0.9, 1.8), size: this.rng.range(0.16, 0.3), sizeEnd: 0.05,
        color: MOTE, alpha: 0.95, lift: 0.6, glow: 1,
      });
    }
  }

  private toWorld(lx: number, ly: number, lz: number): { x: number; y: number; z: number } {
    const r = this.group.rotation.y, cos = Math.cos(r), sin = Math.sin(r);
    return { x: this.group.position.x + lx * cos + lz * sin, y: this.group.position.y + ly, z: this.group.position.z - lx * sin + lz * cos };
  }

  private toWorldDir(lx: number, lz: number): { x: number; z: number } {
    const r = this.group.rotation.y, cos = Math.cos(r), sin = Math.sin(r);
    return { x: lx * cos + lz * sin, z: -lx * sin + lz * cos };
  }
}

const DUST = new Color().copy(Pal.sand).lerp(new Color(1, 1, 1), 0.25);
const MOTE = new Color().copy(Pal.gold).lerp(new Color(1, 0.95, 0.7), 0.4);

function easeInOut(t: number): number {
  const k = Math.min(1, Math.max(0, t));
  return k * k * (3 - 2 * k);
}
