import { Color, DynamicDrawUsage, Group, InstancedMesh, Matrix4, type BufferGeometry } from 'three';
import { Geo, Surf } from './geo';
import { staticKitMaterial } from './material';
import { Pal } from './palette';

/**
 * Puppets: the people of Epoch, soldiers and citizens alike.
 *
 * Every figure shares one rig of ten rigid parts. Each part type is a single
 * InstancedMesh, so a crowd of hundreds costs about ten draw calls. Poses are
 * computed in code from a clip name and a clock; there are no animation files.
 */

export type Clip = 'idle' | 'walk' | 'march' | 'charge' | 'brace' | 'thrust' | 'hit' | 'fall' | 'cheer' | 'hammer';

export interface PuppetLook {
  skin: Color;
  tunic: Color;
  kilt: Color;
  /** Hair colour, or a helmet colour for soldiers. */
  cap: Color;
  shield?: Color;
  spear?: boolean;
  scale?: number;
}

/** Joint angles and offsets for one instant. All angles in radians. */
interface Pose {
  bob: number;
  pitch: number;
  rootPitch: number;
  headPitch: number;
  headYaw: number;
  armLx: number;
  armLz: number;
  armRx: number;
  armRz: number;
  legL: number;
  legR: number;
  spearPitch: number;
  spearSlide: number;
  shieldFwd: number;
}

const POSE_KEYS: (keyof Pose)[] = ['bob', 'pitch', 'rootPitch', 'headPitch', 'headYaw', 'armLx', 'armLz', 'armRx', 'armRz', 'legL', 'legR', 'spearPitch', 'spearSlide', 'shieldFwd'];

function zeroPose(): Pose {
  return { bob: 0, pitch: 0, rootPitch: 0, headPitch: 0, headYaw: 0, armLx: 0, armLz: 0, armRx: 0, armRz: 0, legL: 0, legR: 0, spearPitch: 0, spearSlide: 0, shieldFwd: 0 };
}

/** Metres covered by one step at a walk. */
export const WALK_STEP = 0.74;
/** The longest step at a flat-out run. */
export const RUN_STEP = 1.6;

export class Puppet {
  x = 0;
  y = 0;
  z = 0;
  /** Heading: 0 faces +z, positive turns toward +x. */
  yaw = 0;
  clip: Clip = 'idle';
  /** Seconds since the current clip started. */
  clipTime = 0;
  /** Advances with distance walked, so feet do not slide. */
  stride = 0;
  /** Personal offset so a crowd does not move in unison. */
  readonly phase: number;
  visible = true;
  readonly pose = zeroPose();
  readonly index: number;
  readonly look: PuppetLook;

  constructor(index: number, look: PuppetLook, phase: number) {
    this.index = index;
    this.look = look;
    this.phase = phase;
  }

  play(clip: Clip, restart = false): void {
    if (this.clip !== clip || restart) {
      this.clip = clip;
      this.clipTime = 0;
    }
  }

  /**
   * Move toward a point at a speed; returns true on arrival. Turns to face the way it walks.
   *
   * @param stepLength metres covered by one step: longer at a run, so the legs keep up without whirring.
   */
  stepToward(tx: number, tz: number, speed: number, dt: number, stepLength = WALK_STEP): boolean {
    const dx = tx - this.x, dz = tz - this.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.05) return true;
    const step = Math.min(dist, speed * dt);
    this.x += (dx / dist) * step;
    this.z += (dz / dist) * step;
    this.stride += step * (Math.PI / stepLength);
    this.turnToward(Math.atan2(dx, dz), dt, 9);
    return dist - step < 0.05;
  }

  turnToward(yaw: number, dt: number, rate = 8): void {
    let d = yaw - this.yaw;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    this.yaw += d * Math.min(1, dt * rate);
  }
}

// Rig proportions, in metres, for a figure of scale 1.
const HIP = 0.8;
const TORSO = 0.52;
const SHOULDER_X = 0.25;
const SHOULDER_Y = 0.46;
const ARM = 0.5;
const HIP_X = 0.105;

/** The rig's proportions, for anything else that has to fit a puppet: what it carries, what it rides in. */
export const RIG = { hip: HIP, torso: TORSO, shoulderX: SHOULDER_X, shoulderY: SHOULDER_Y, arm: ARM, hipX: HIP_X } as const;

export type BodyPart = 'torso' | 'kilt' | 'head' | 'cap' | 'armL' | 'armR' | 'legL' | 'legR';
export const BODY_PARTS: readonly BodyPart[] = ['torso', 'kilt', 'head', 'cap', 'armL', 'armR', 'legL', 'legR'];

/** The eight parts of a body, each modelled about its own joint. New geometry on every call. */
export function bodyGeometries(): Record<BodyPart, BufferGeometry> {
  const { torso, kilt, head, cap, armL, armR, legL, legR, spear, shield } = partGeometries();
  spear.dispose();
  shield.dispose();
  return { torso, kilt, head, cap, armL, armR, legL, legR };
}

type PartName = 'torso' | 'kilt' | 'head' | 'cap' | 'armL' | 'armR' | 'legL' | 'legR' | 'spear' | 'shield';
const PART_NAMES: PartName[] = ['torso', 'kilt', 'head', 'cap', 'armL', 'armR', 'legL', 'legR', 'spear', 'shield'];

function partGeometries(): Record<PartName, BufferGeometry> {
  const white = new Color(1, 1, 1);
  const shade = new Color(0.82, 0.82, 0.82);
  const make = (fn: (g: Geo) => void): BufferGeometry => {
    const g = new Geo();
    fn(g);
    return g.build();
  };
  const limb = (len: number, w: number, d: number, foot: boolean): BufferGeometry =>
    make((g) => {
      g.box(0, -len, 0, w, len, d, white, { taper: 1.12, grime: 0.35 });
      if (foot) g.box(0, -len, 0.05, w * 1.05, 0.07, d * 1.7, shade);
    });
  return {
    torso: make((g) => {
      g.box(0, 0, 0, 0.36, TORSO, 0.21, white, { taper: 1.14, surf: Surf.Cloth, grime: 0.3 });
      // A sash across the chest.
      g.box(0, 0.0, 0, 0.38, 0.09, 0.23, shade, { surf: Surf.Cloth });
    }),
    kilt: make((g) => {
      g.box(0, -0.36, 0, 0.46, 0.42, 0.32, white, { taper: 0.74, surf: Surf.Cloth, grime: 0.5 });
      g.box(0, -0.37, 0, 0.48, 0.08, 0.34, shade, { surf: Surf.Cloth });
    }),
    head: make((g) => {
      g.box(0, 0.02, 0, 0.25, 0.26, 0.24, white, { taper: 0.94 });
      g.box(0, 0.1, 0.12, 0.06, 0.08, 0.05, shade);
    }),
    cap: make((g) => {
      g.box(0, 0.2, -0.01, 0.275, 0.12, 0.27, white, { taper: 0.84 });
      g.box(0, 0.06, -0.12, 0.26, 0.18, 0.06, white);
    }),
    armL: limb(ARM, 0.1, 0.1, false),
    armR: limb(ARM, 0.1, 0.1, false),
    legL: limb(HIP, 0.125, 0.135, true),
    legR: limb(HIP, 0.125, 0.135, true),
    spear: make((g) => {
      g.strut([0, -0.8, 0], [0, 1.35, 0], 0.04, Pal.timberLight);
      g.cyl(0, 1.35, 0, 0.05, 0, 0.34, 4, Pal.bronze, { surf: Surf.Glazed, noCaps: true });
    }),
    shield: make((g) => {
      // A tall hide shield with a bronze boss, facing +z.
      g.box(0, -0.42, 0, 0.54, 0.86, 0.05, white, { surf: Surf.Cloth, taper: [0.9, 1] });
      g.box(0, -0.44, 0, 0.58, 0.05, 0.07, shade);
      g.box(0, 0.4, 0, 0.52, 0.05, 0.07, shade);
      g.box(0, -0.07, 0.035, 0.15, 0.15, 0.06, shade, { taper: [0.6, 1] });
    }),
  };
}

export class PuppetCrowd {
  readonly group = new Group();
  readonly puppets: Puppet[] = [];
  private readonly meshes: Record<PartName, InstancedMesh>;
  private readonly capacity: number;

  constructor(capacity: number) {
    this.capacity = capacity;
    const geoms = partGeometries();
    const km = staticKitMaterial();
    const meshes = {} as Record<PartName, InstancedMesh>;
    for (const name of PART_NAMES) {
      const mesh = new InstancedMesh(geoms[name], km.material, capacity);
      mesh.customDepthMaterial = km.depthMaterial;
      mesh.instanceMatrix.setUsage(DynamicDrawUsage);
      mesh.castShadow = true;
      mesh.receiveShadow = false;
      mesh.frustumCulled = false;
      mesh.count = 0;
      meshes[name] = mesh;
      this.group.add(mesh);
    }
    this.meshes = meshes;
  }

  add(look: PuppetLook, phase: number): Puppet {
    if (this.puppets.length >= this.capacity) throw new Error('PuppetCrowd is full');
    const p = new Puppet(this.puppets.length, look, phase);
    this.puppets.push(p);
    const i = p.index;
    const white = _white;
    this.meshes.torso.setColorAt(i, look.tunic);
    this.meshes.kilt.setColorAt(i, look.kilt);
    this.meshes.head.setColorAt(i, look.skin);
    this.meshes.cap.setColorAt(i, look.cap);
    this.meshes.armL.setColorAt(i, look.skin);
    this.meshes.armR.setColorAt(i, look.skin);
    this.meshes.legL.setColorAt(i, look.skin);
    this.meshes.legR.setColorAt(i, look.skin);
    this.meshes.spear.setColorAt(i, white);
    this.meshes.shield.setColorAt(i, look.shield ?? white);
    for (const name of PART_NAMES) {
      const m = this.meshes[name];
      m.count = this.puppets.length;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
    return p;
  }

  /** Advance every puppet's pose and write the instance matrices. */
  update(dt: number, time: number): void {
    const blend = 1 - Math.exp(-dt * 16);
    for (const p of this.puppets) {
      p.clipTime += dt;
      targetPose(p, time, _target);
      for (const k of POSE_KEYS) p.pose[k] += (_target[k] - p.pose[k]) * blend;
      this.writeMatrices(p);
    }
    for (const name of PART_NAMES) this.meshes[name].instanceMatrix.needsUpdate = true;
  }

  private writeMatrices(p: Puppet): void {
    const i = p.index;
    const s = p.visible ? (p.look.scale ?? 1) : 0;
    const q = p.pose;

    // Root: feet on the ground, facing along yaw; rootPitch topples the whole body.
    _root.makeRotationY(p.yaw).setPosition(p.x, p.y, p.z);
    _root.multiply(_tmp.makeScale(s, s, s));
    if (q.rootPitch !== 0) _root.multiply(_tmp.makeRotationX(q.rootPitch));

    // Hips, then the torso leaning from them.
    _hips.copy(_root).multiply(_tmp.makeTranslation(0, HIP + q.bob, 0));
    _body.copy(_hips).multiply(_tmp.makeRotationX(q.pitch));

    this.meshes.torso.setMatrixAt(i, _body);
    this.meshes.kilt.setMatrixAt(i, _out.copy(_hips).multiply(_tmp.makeRotationX(q.pitch * 0.35)));

    _out.copy(_body).multiply(_tmp.makeTranslation(0, TORSO, 0)).multiply(_tmp.makeRotationY(q.headYaw)).multiply(_tmp.makeRotationX(q.headPitch));
    this.meshes.head.setMatrixAt(i, _out);
    this.meshes.cap.setMatrixAt(i, _out);

    _out.copy(_body).multiply(_tmp.makeTranslation(-SHOULDER_X, SHOULDER_Y, 0)).multiply(_tmp.makeRotationX(q.armLx)).multiply(_tmp.makeRotationZ(q.armLz));
    this.meshes.armL.setMatrixAt(i, _out);
    _out.copy(_body).multiply(_tmp.makeTranslation(SHOULDER_X, SHOULDER_Y, 0)).multiply(_tmp.makeRotationX(q.armRx)).multiply(_tmp.makeRotationZ(q.armRz));
    this.meshes.armR.setMatrixAt(i, _out);

    _out.copy(_hips).multiply(_tmp.makeTranslation(-HIP_X, 0, 0)).multiply(_tmp.makeRotationX(q.legL));
    this.meshes.legL.setMatrixAt(i, _out);
    _out.copy(_hips).multiply(_tmp.makeTranslation(HIP_X, 0, 0)).multiply(_tmp.makeRotationX(q.legR));
    this.meshes.legR.setMatrixAt(i, _out);

    if (p.look.spear) {
      // The spear rides in the right hand; its own pitch is independent of the arm.
      const hy = SHOULDER_Y - Math.cos(q.armRx) * ARM * 0.92;
      const hz = -Math.sin(q.armRx) * ARM * 0.92;
      _out.copy(_body).multiply(_tmp.makeTranslation(SHOULDER_X + 0.04, hy, hz)).multiply(_tmp.makeRotationX(q.spearPitch - q.pitch)).multiply(_tmp.makeTranslation(0, q.spearSlide, 0));
      this.meshes.spear.setMatrixAt(i, _out);
    } else {
      this.meshes.spear.setMatrixAt(i, _zero);
    }

    if (p.look.shield) {
      _out.copy(_body).multiply(_tmp.makeTranslation(-SHOULDER_X - 0.06, 0.28, 0.2 + q.shieldFwd)).multiply(_tmp.makeRotationY(-0.3));
      this.meshes.shield.setMatrixAt(i, _out);
    } else {
      this.meshes.shield.setMatrixAt(i, _zero);
    }
  }
}

const _white = new Color(1, 1, 1);
const _root = new Matrix4(), _hips = new Matrix4(), _body = new Matrix4(), _out = new Matrix4(), _tmp = new Matrix4();
const _zero = new Matrix4().makeScale(0, 0, 0);
const _target = zeroPose();

/** The pose a puppet is heading toward, from its clip and clocks. */
function targetPose(p: Puppet, time: number, out: Pose): void {
  for (const k of POSE_KEYS) out[k] = 0;
  const armed = !!p.look.spear;
  const t = p.clipTime;
  const w = time + p.phase * 10;
  const s = Math.sin(p.stride);

  // Soldiers carry the spear upright and keep the shield arm forward.
  if (armed) {
    out.armRx = -0.28;
    out.armLx = -0.5;
    out.spearPitch = 0.05;
  }

  switch (p.clip) {
    case 'idle': {
      out.bob = 0.008 * Math.sin(w * 2.1);
      out.headYaw = 0.3 * Math.sin(w * 0.45);
      if (!armed) {
        out.armLx = 0.05 * Math.sin(w * 1.3);
        out.armRx = -0.05 * Math.sin(w * 1.3);
      }
      break;
    }
    case 'walk':
    case 'march': {
      const amp = p.clip === 'march' ? 0.5 : 0.58;
      out.legL = -amp * s;
      out.legR = amp * s;
      out.bob = 0.03 * Math.abs(Math.cos(p.stride));
      out.pitch = 0.06;
      if (!armed) {
        out.armLx = 0.45 * s;
        out.armRx = -0.45 * s;
      } else {
        out.spearSlide = 0.02 * Math.sin(p.stride * 2);
      }
      break;
    }
    case 'charge': {
      out.legL = -0.85 * s;
      out.legR = 0.85 * s;
      out.bob = 0.05 * Math.abs(Math.cos(p.stride));
      out.pitch = 0.3;
      out.armRx = -0.95;
      out.spearPitch = 1.28;
      out.shieldFwd = 0.1;
      // With nothing to level, the arms pump against the legs: a run.
      if (!armed) {
        out.armLx = 0.8 * s;
        out.armRx = -0.8 * s;
      }
      break;
    }
    case 'brace':
    case 'thrust': {
      out.legL = -0.38;
      out.legR = 0.32;
      out.pitch = 0.16;
      out.armRx = -1.05;
      out.spearPitch = 1.42;
      out.shieldFwd = 0.14;
      out.bob = -0.04;
      if (p.clip === 'thrust') {
        const period = 1.15;
        const u = ((t + p.phase * period) % period) / period;
        if (u < 0.36) {
          // Draw back.
          const k = u / 0.36;
          out.spearSlide = -0.34 * k;
          out.pitch = 0.16 - 0.1 * k;
        } else if (u < 0.5) {
          // Strike.
          const k = (u - 0.36) / 0.14;
          out.spearSlide = -0.34 + 1.0 * k;
          out.pitch = 0.06 + 0.3 * k;
          out.armRx = -1.05 - 0.35 * k;
          out.legL = -0.38 - 0.25 * k;
        } else {
          // Recover.
          const k = (u - 0.5) / 0.5;
          out.spearSlide = 0.66 * (1 - k);
          out.pitch = 0.36 - 0.2 * k;
          out.armRx = -1.4 + 0.35 * k;
        }
      }
      break;
    }
    case 'hit': {
      const k = Math.min(1, t / 0.4);
      const kick = Math.sin(k * Math.PI);
      out.pitch = -0.4 * kick;
      out.headPitch = -0.35 * kick;
      out.legL = -0.2;
      out.legR = 0.35 * kick;
      out.armLz = -0.5 * kick;
      out.spearPitch = 1.0;
      out.armRx = -0.8;
      break;
    }
    case 'fall': {
      const k = Math.min(1, t / 0.55);
      const e = k * k;
      out.rootPitch = -1.48 * e;
      out.armLz = -1.1 * e;
      out.armRz = 1.1 * e;
      out.armLx = -0.3;
      out.armRx = -0.3;
      out.legL = -0.25 * e;
      out.legR = 0.15 * e;
      out.spearPitch = 1.5;
      out.headPitch = -0.3 * e;
      break;
    }
    case 'cheer': {
      const beat = Math.abs(Math.sin(w * 5.2));
      out.bob = 0.07 * beat;
      out.armLx = -2.75 + 0.25 * Math.sin(w * 9);
      out.armLz = -0.25;
      out.armRx = armed ? -2.3 : -2.75 - 0.25 * Math.sin(w * 9);
      out.armRz = armed ? 0 : 0.25;
      out.headPitch = -0.2;
      if (armed) {
        out.spearPitch = 0.0;
        out.spearSlide = 0.25 * beat;
      }
      break;
    }
    case 'hammer': {
      const u = (w * 2.3) % 1;
      // Slow lift, fast blow.
      const lift = u < 0.65 ? u / 0.65 : 1 - (u - 0.65) / 0.35;
      out.armRx = -0.7 - 1.5 * lift;
      out.armLx = -0.55;
      out.pitch = 0.3 - 0.12 * lift;
      out.legL = -0.25;
      out.legR = 0.2;
      out.headPitch = 0.15;
      break;
    }
  }
}
