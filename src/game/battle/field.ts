import { Vector3 } from 'three';
import { deep, frontage } from '../../core/battle/formation';
import { PHASE_NAME, S, type BattleLog, type SquadInfo } from '../../core/battle/types';
import { smoothstep } from '../../core/noise';
import type { HeritageId } from '../../data/heritage';
import { KITS } from '../../kit/kits';
import { FIELD_SLAB, fieldHeight } from '../../kit/warband';
import { WAR_KITS } from '../../kit/warkits';
import { Particles } from '../../render/particles';
import { Stage } from '../../render/stage';
import { buildTerrain, type Ground } from '../../render/terrain';
import { field, type FieldRate } from '../store';
import { Playback } from './playback';

/** The ground of a battlefield, as the terrain builder wants it: open, dry, and trodden bare where the armies meet. */
const GROUND: Ground = {
  slab: FIELD_SLAB,
  waterY: -40,
  heightAt: fieldHeight,
  waterDistance: () => 40,
  townMask: (x, z) => (1 - smoothstep(18, 46, Math.abs(x))) * (1 - smoothstep(30, 44, Math.abs(z))),
  roadness: () => 9,
  soil: () => 0,
};

/** How long the winners are left to cheer before the report comes up. */
const LINGER = 2.6;
/** How much of real time passes at the moment a battle turns. */
const SLOW = 0.3;

/**
 * The battlefield: a second diorama, on its own canvas over the city's, that
 * lasts as long as one battle is being watched. It plays a log. It decides
 * nothing: the battle was fought, and its cost paid, before the first frame.
 */
export class BattleScene {
  private readonly stage: Stage;
  private readonly particles = new Particles(2400);
  private readonly play: Playback;
  private readonly ends: number;
  private rate: FieldRate = 1;
  private running = false;
  private last = 0;
  private published = 0;
  private reported = false;
  /** The camera keeps the fighting in view until the player takes hold of it. */
  private follow = true;
  /** The widest the camera opens by itself: the whole field. */
  private wide = 0;
  private readonly unlisten: () => void;

  constructor(canvas: HTMLCanvasElement, private readonly log: BattleLog, home: HeritageId) {
    this.stage = new Stage(canvas, { focus: [0, 0, 3], fitWidth: 118, fitHeight: 66, shadowExtent: 76, minZoom: 0.5, azimuth: 14, elevation: 37 });
    this.stage.controls.maxZoom = 9;
    // Battles are fought in the morning or the late afternoon, when the light is long.
    this.stage.setHour(log.setup.seed % 2 ? 9.2 : 16.3);
    const scene = this.stage.scene;
    scene.add(buildTerrain(GROUND, KITS[home].ground));
    scene.add(WAR_KITS[home].dressing(log.setup.seed));
    scene.add(this.particles.points);
    this.play = new Playback(log, WAR_KITS, this.particles);
    scene.add(this.play.group);
    const end = log.events.find((e) => e.type === 'end');
    this.ends = Math.min(this.play.duration, (end ? end.t : this.play.duration) + LINGER);
    const letGo = (): void => this.setFollow(false);
    canvas.addEventListener('pointerdown', letGo);
    canvas.addEventListener('wheel', letGo, { passive: true });
    this.unlisten = () => {
      canvas.removeEventListener('pointerdown', letGo);
      canvas.removeEventListener('wheel', letGo);
    };
    field.setState({ time: 0, duration: this.play.duration, rate: 1, report: false, caption: null, slow: false, follow: true, transport: this });
  }

  // ---------------------------------------------------------------- camera

  setFollow(on: boolean): void {
    if (this.follow === on) return;
    this.follow = on;
    field.setState({ follow: on });
  }

  /**
   * Keep whoever is still fighting in the picture: close when the lines are
   * together, wide when they are apart. Men running away are let go.
   */
  private frameUp(ease: number): void {
    const cam = this.stage.camera, controls = this.stage.controls;
    if (this.wide === 0) this.wide = cam.zoom;
    _right.setFromMatrixColumn(cam.matrixWorld, 0);
    _up.setFromMatrixColumn(cam.matrixWorld, 1);
    let r0 = Infinity, r1 = -Infinity, u0 = Infinity, u1 = -Infinity, any = false;
    this.log.squads.forEach((info: SquadInfo, i) => {
      const q = this.play.company(i);
      if (q.count === 0 || q.state === S.off || q.state === S.dead || (q.state === S.rout && q.broken > 2.5)) return;
      const reach = Math.max(frontage(info, q.men), deep(info, q.men)) / 2 + 2.5;
      for (let c = 0; c < 8; c++) {
        _p.set(q.x + (c & 1 ? reach : -reach), c & 4 ? 3.6 : 0, q.z + (c & 2 ? reach : -reach));
        const r = _p.dot(_right), u = _p.dot(_up);
        r0 = Math.min(r0, r);
        r1 = Math.max(r1, r);
        u0 = Math.min(u0, u);
        u1 = Math.max(u1, u);
      }
      any = true;
    });
    if (!any) return;
    // Leave room for what is drawn over the field: the plates down the sides, the bars above and below.
    const across = (cam.right - cam.left) * 0.62, down = (cam.top - cam.bottom) * 0.62;
    const zoom = Math.max(this.wide, Math.min(2.3, across / Math.max(8, r1 - r0), down / Math.max(6, u1 - u0)));
    // Slide the camera and what it looks at together, across the screen and up it, until the middle of them is the middle of the picture.
    const dr = (r0 + r1) / 2 - controls.target.dot(_right), du = (u0 + u1) / 2 - controls.target.dot(_up);
    // A step along the ground moves the picture up the screen by only as much of it as the camera's tilt lets through.
    _flat.copy(_up).setY(0);
    _p.copy(_right).multiplyScalar(dr * ease).addScaledVector(_flat, (du * ease) / Math.max(0.05, _flat.lengthSq()));
    _p.y = 0;
    controls.target.add(_p);
    cam.position.add(_p);
    cam.zoom += (zoom - cam.zoom) * ease;
    cam.updateProjectionMatrix();
  }

  // ------------------------------------------------------------- transport

  setRate(rate: FieldRate): void {
    this.rate = rate;
    field.setState({ rate });
  }

  seek(time: number): void {
    this.play.seek(time);
    this.reported = this.play.time >= this.ends;
    if (this.follow) this.frameUp(1);
    field.setState({ time: this.play.time, report: false });
  }

  /** Straight to the end and the report. */
  skip(): void {
    this.play.seek(this.play.duration);
    this.reported = true;
    if (this.follow) this.frameUp(1);
    field.setState({ time: this.play.time, report: true, caption: null, slow: false });
  }

  /** From the first horn again. */
  replay(): void {
    this.play.seek(0);
    this.reported = false;
    this.rate = 1;
    this.setFollow(true);
    this.frameUp(1);
    field.setState({ time: 0, report: false, rate: 1 });
  }

  // ------------------------------------------------------------------ loop

  start(): void {
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    const tick = (now: number): void => {
      if (!this.running) return;
      this.frame(now);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  dispose(): void {
    this.running = false;
    this.unlisten();
    field.setState({ transport: null });
    this.play.dispose();
    this.stage.dispose();
  }

  resize(width: number, height: number): void {
    this.stage.resize(width, height);
    if (this.wide === 0) {
      // The first look: the armies as they are drawn up.
      this.stage.camera.updateMatrixWorld();
      this.frameUp(1);
    }
  }

  frame(now: number): void {
    const real = Math.min(0.05, Math.max(0, (now - this.last) / 1000));
    this.last = now;
    const play = this.play;
    const over = play.time >= play.duration;

    // The moment the battle turns is worth seeing: at the ordinary speed, time drags through it.
    const slow = this.rate === 1 && play.decisive >= 0 && play.time > play.decisive - 0.6 && play.time < play.decisive + 1.5;
    const step = real * this.rate * (slow ? SLOW : 1);
    play.advance(step, this.rate > 0 || over ? real : 0);
    if (this.follow) this.frameUp(1 - Math.exp(-real / 0.8));

    const s = play.shake * play.shake;
    this.stage.jolt.set(s * 0.55 * Math.sin(now * 0.071), s * 0.4 * Math.sin(now * 0.093 + 1.3));
    this.particles.update(over ? real : step, this.stage.pixelsPerUnit, this.stage.ambientTint);
    this.stage.render(now / 1000);

    if (!this.reported && play.time >= this.ends) {
      this.reported = true;
      field.setState({ report: true });
    }
    if (now - this.published > 110) {
      this.published = now;
      let caption: string | null = null;
      for (const e of this.log.events) {
        if (e.t > play.time) break;
        if (e.type === 'phase' && play.time - e.t < 3.2) caption = PHASE_NAME[e.phase];
      }
      const state = field.getState();
      if (state.time !== play.time || state.caption !== caption || state.slow !== slow) field.setState({ time: play.time, caption, slow });
    }
  }

  /** How a company stands at this moment: for anything that wants to draw it. */
  get playback(): Playback {
    return this.play;
  }
}

const _right = new Vector3(), _up = new Vector3(), _flat = new Vector3(), _p = new Vector3();
