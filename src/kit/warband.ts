import { Color, DynamicDrawUsage, Group, InstancedMesh, Matrix4, type BufferGeometry, type Mesh } from 'three';
import { fbm2, smoothstep } from '../core/noise';
import type { TechId } from '../data/techs';
import type { UnitId } from '../data/units';
import { staticKitMaterial, type KitMaterial } from './material';
import { BODY_PARTS, RIG, bodyGeometries, type BodyPart } from './puppet';

/**
 * Soldiers, their gear, their carts and their standards.
 *
 * A soldier is a puppet: the same eight-part body as the people of the city.
 * What makes him a spearman of the Two Rivers or a swordsman of the Aegean is
 * his gear, which a heritage's war kit supplies as small pieces of geometry
 * that ride on an anchor of the rig: a hand, the shield arm, the head, the
 * body. Every piece is one InstancedMesh shared by all who carry it, so two
 * armies of a hundred and fifty men cost a few dozen draw calls.
 *
 * Nothing here knows what a battle is. The playback tells each soldier where
 * he is and what he is doing; this file turns that into poses and matrices.
 */

// ------------------------------------------------------------------ the kit

/** Where on the rig a piece of gear rides. */
export type Anchor =
  /** The right hand. Model the piece along +y with the grip at the origin: a spear, an axe, a sling. */
  | 'handR'
  /** The left hand, kept upright whatever the arm does: a bow. Model it along +y with the grip at the origin. */
  | 'handL'
  /** The shield arm: in front of the left shoulder, pushed forward to meet a blow. Model the shield facing +z, centred on the origin. */
  | 'shield'
  /** The head. The origin is the base of the neck; the head itself is a box from y 0.02 to 0.28, 0.25 wide. */
  | 'head'
  /** The torso. The origin is the waist; shoulders are at y 0.46, the chest is toward +z and the back toward -z. */
  | 'body'
  /** The hips. The origin is the waist; the kilt hangs below it to y -0.36. */
  | 'hips';

export interface GearDef {
  anchor: Anchor;
  geo: BufferGeometry;
  /** Takes the colour of the army that carries it: model it white. */
  sided?: boolean;
}

/**
 * What is in the right hand decides how a man stands, marches and fights.
 * A `staff` is carried upright like a spear and never levelled: a herald's.
 * Singers carry `none`: what they have in either hand is an instrument, and
 * the `chant` clip plays whatever is there.
 */
export type Weapon = 'spear' | 'blade' | 'bow' | 'sling' | 'javelin' | 'staff' | 'none';

export interface SoldierLook {
  skin: Color;
  tunic: Color;
  kilt: Color;
  hair: Color;
  scale?: number;
  weapon: Weapon;
  /** Ids of the pieces he carries, from his kit's `gear`. */
  gear: readonly string[];
}

/** The colours that tell one army from the other. */
export interface SideColours {
  main: Color;
  dark: Color;
  pale: Color;
}

/** A draught animal: a body with four legs that swing. */
export interface BeastDef {
  /** Standing on the ground at the origin, facing +z, without its legs. */
  body: BufferGeometry;
  /** One leg, hanging down from its joint at the origin. */
  leg: BufferGeometry;
  /** Where the four legs join the body: front left, front right, hind left, hind right. */
  hips: readonly (readonly [number, number, number])[];
  /** Metres covered in one full stride. */
  stride: number;
}

export interface CartDef {
  /** The car, pole and yoke: on the ground at the origin, facing +z, the axle (or the middle of the wheelbase) at z 0. */
  body: BufferGeometry;
  /** Parts of the car that take the army's colour, if any: model them white. */
  trim?: BufferGeometry;
  /** One wheel, its axle along x, the hub at the origin. */
  wheel: BufferGeometry;
  hubs: readonly (readonly [number, number, number])[];
  radius: number;
  beast: BeastDef;
  /** Where each animal of the team stands, as [x, z] from the cart's origin. */
  team: readonly (readonly [number, number])[];
  /** Where the driver and the fighting man stand, feet at this point. */
  crew: readonly [readonly [number, number, number], readonly [number, number, number]];
}

export interface StandardDef {
  /** The pole and whatever tops it, foot at the origin. */
  pole: BufferGeometry;
  /** What hangs from it, in the army's colour: model it white. */
  cloth: BufferGeometry;
}

/** The slab of ground a battle is fought on. The armies stay inside |x| < 58, |z| < 44. */
export const FIELD_SLAB = { x0: -78, x1: 78, z0: -60, z1: 60, floor: -6 } as const;

/** The height of that ground: dead flat where the armies fight, rolling a little round the edges, most on the far side. */
export function fieldHeight(x: number, z: number): number {
  const out = Math.max(Math.abs(x) - 58, (Math.abs(z) - 44) * 1.2);
  if (out <= 0) return 0;
  const rise = smoothstep(0, 16, out);
  return rise * (0.2 + 2.2 * fbm2(x * 0.045 + 7, z * 0.045 + 3, 3, 91)) * (z < 0 ? 1.4 : 0.55);
}

/** Everything a heritage brings to a battle. */
export interface WarKit {
  gear: Readonly<Record<string, GearDef>>;
  /**
   * How one soldier of a kind is turned out.
   *
   * @param knows what his city's smiths have discovered: shields, bronze.
   * @param pick a number in [0, 1) that is this man's own, for variety.
   * @param crew for the `cart` kind: which of the two men aboard this is.
   */
  soldier(unit: UnitId, knows: (tech: TechId) => boolean, side: SideColours, pick: number, crew?: 'driver' | 'fighter'): SoldierLook;
  cart: CartDef;
  standard: StandardDef;
  /** The dust its home ground gives up under marching feet. */
  dust: Color;
  /**
   * Whatever stands round the field: trees, rocks, walls, scrub. One mesh, the
   * same for the same seed. The armies fight on the flat ground inside
   * |x| < 58, |z| < 44, where nothing may stand; outside it, things stand on
   * `fieldHeight`. Drawn with `km`, or the shared kit material if none is given.
   */
  dressing(seed: number, km?: KitMaterial): Mesh;
}

// ------------------------------------------------------------------ soldiers

export type WarClip =
  | 'stand' | 'march' | 'run' | 'charge' | 'brace' | 'fight'
  /** Missile troops between shots, and the shot itself: `loose` plays once and settles into `ready`. */
  | 'ready' | 'loose'
  | 'flee' | 'fall' | 'cheer'
  /** Singing at the enemy: beating or plucking whatever is in the hands, or with both arms raised. */
  | 'chant'
  /** Down on the knees with arms laid on the ground: a company that has lost its nerve to the singers. */
  | 'kneel'
  /** A herald saying his piece, and soldiers stopped to hear it. */
  | 'talk' | 'listen'
  /** Aboard a cart. */
  | 'ride';

interface Pose {
  bob: number;
  pitch: number;
  /** Topples the whole body: negative falls on its back, positive on its face. */
  rootPitch: number;
  headPitch: number;
  headYaw: number;
  armLx: number;
  armLz: number;
  armRx: number;
  armRz: number;
  legL: number;
  legR: number;
  /** Pitch of whatever is in the right hand: 0 is upright, a quarter turn points it ahead. */
  item: number;
  slide: number;
  /** Pitch of whatever is in the left hand. */
  itemL: number;
  shield: number;
}

const POSE_KEYS: (keyof Pose)[] = ['bob', 'pitch', 'rootPitch', 'headPitch', 'headYaw', 'armLx', 'armLz', 'armRx', 'armRz', 'legL', 'legR', 'item', 'slide', 'itemL', 'shield'];
const zeroPose = (): Pose => ({ bob: 0, pitch: 0, rootPitch: 0, headPitch: 0, headYaw: 0, armLx: 0, armLz: 0, armRx: 0, armRz: 0, legL: 0, legR: 0, item: 0, slide: 0, itemL: 0, shield: 0 });

/** Seconds a `loose` takes, by weapon. */
export const LOOSE_TIME: Readonly<Record<Weapon, number>> = { bow: 1.1, sling: 1.2, javelin: 0.9, spear: 0.9, blade: 0.9, staff: 0.9, none: 0.9 };
/** The moment in a `loose` at which the missile leaves the hand, as a share of it. */
export const LOOSE_AT = 0.56;

export class Soldier {
  x = 0;
  y = 0;
  z = 0;
  /** Heading: 0 faces +z, positive turns toward +x. */
  yaw = 0;
  clip: WarClip = 'stand';
  clipTime = 0;
  /** Advances with distance covered, so feet do not slide. */
  stride = 0;
  visible = true;
  /** Has thrown away his shield to run faster. */
  dropped = false;
  /** Which way he goes down: on his back or on his face. */
  fallDir: 1 | -1;
  readonly pose = zeroPose();
  readonly shielded: boolean;
  /** Has something in the left hand, and in the right. */
  readonly leftHand: boolean;
  readonly rightHand: boolean;
  /** Filled in when the band is finished. */
  readonly pieces: { mesh: InstancedMesh; index: number; anchor: Anchor }[] = [];

  constructor(readonly index: number, readonly kit: WarKit, readonly look: SoldierLook, readonly side: SideColours, readonly phase: number) {
    this.shielded = look.gear.some((id) => kit.gear[id]?.anchor === 'shield');
    this.leftHand = look.gear.some((id) => kit.gear[id]?.anchor === 'handL');
    this.rightHand = look.gear.some((id) => kit.gear[id]?.anchor === 'handR');
    this.fallDir = phase < 0.62 ? -1 : 1;
  }

  play(clip: WarClip, restart = false): void {
    if (this.clip !== clip || restart) {
      this.clip = clip;
      this.clipTime = 0;
    }
  }

  /** Turn toward a heading at a rate, the short way round. */
  turnToward(yaw: number, dt: number, rate = 8): void {
    let d = yaw - this.yaw;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    this.yaw += d * Math.min(1, dt * rate);
  }
}

const WHITE = new Color(1, 1, 1);

function instanced(geo: BufferGeometry, capacity: number, km: KitMaterial): InstancedMesh {
  const mesh = new InstancedMesh(geo, km.material, Math.max(1, capacity));
  mesh.customDepthMaterial = km.depthMaterial;
  mesh.instanceMatrix.setUsage(DynamicDrawUsage);
  mesh.castShadow = true;
  mesh.receiveShadow = false;
  mesh.frustumCulled = false;
  mesh.count = capacity;
  return mesh;
}

/**
 * Every soldier on the field, of both armies. Add them all, then `finish`.
 *
 * @param km what they are drawn with. A battlefield brings its own, so that
 *   disposing the field never touches the city's shared kit material.
 */
export class Warband {
  readonly group = new Group();
  readonly soldiers: Soldier[] = [];
  private body: Record<BodyPart, InstancedMesh> | null = null;
  private gear: InstancedMesh[] = [];
  private owned: BufferGeometry[] = [];

  constructor(private readonly km: KitMaterial = staticKitMaterial()) {}

  add(kit: WarKit, look: SoldierLook, side: SideColours, phase: number): Soldier {
    if (this.body) throw new Error('This band is finished: nobody else can join it');
    const s = new Soldier(this.soldiers.length, kit, look, side, phase);
    this.soldiers.push(s);
    return s;
  }

  /** Make the meshes, now that it is known who carries what. */
  finish(): void {
    if (this.body) return;
    const n = this.soldiers.length;
    const geos = bodyGeometries();
    const body = {} as Record<BodyPart, InstancedMesh>;
    for (const part of BODY_PARTS) {
      this.owned.push(geos[part]);
      body[part] = instanced(geos[part], n, this.km);
      this.group.add(body[part]);
    }
    for (const s of this.soldiers) {
      const l = s.look;
      body.torso.setColorAt(s.index, l.tunic);
      body.kilt.setColorAt(s.index, l.kilt);
      body.head.setColorAt(s.index, l.skin);
      body.cap.setColorAt(s.index, l.hair);
      for (const part of ['armL', 'armR', 'legL', 'legR'] as const) body[part].setColorAt(s.index, l.skin);
    }
    this.body = body;

    // One mesh for each piece of gear of each kit, as big as the number who carry it.
    const users = new Map<GearDef, Soldier[]>();
    for (const s of this.soldiers) {
      for (const id of s.look.gear) {
        const def = s.kit.gear[id];
        if (!def) throw new Error(`A soldier carries ${id}, which his kit does not make`);
        let list = users.get(def);
        if (!list) users.set(def, (list = []));
        list.push(s);
      }
    }
    for (const [def, list] of users) {
      const mesh = instanced(def.geo, list.length, this.km);
      list.forEach((s, i) => {
        mesh.setColorAt(i, def.sided ? s.side.main : WHITE);
        s.pieces.push({ mesh, index: i, anchor: def.anchor });
      });
      this.gear.push(mesh);
      this.group.add(mesh);
    }
    this.snap(0);
  }

  /**
   * Advance every soldier's pose and write the matrices.
   *
   * @param dt how far the clips move on: nothing, while the battle is stopped.
   * @param time a clock that keeps running, for breathing and cheering.
   * @param settle how long bodies have had to ease toward their poses.
   */
  update(dt: number, time: number, settle = dt): void {
    this.write(dt, time, 1 - Math.exp(-settle * 16));
  }

  /** Put everyone straight into the pose he is heading for: after a jump in time. */
  snap(time: number): void {
    this.write(0, time, 1);
  }

  private write(dt: number, time: number, blend: number): void {
    const body = this.body;
    if (!body) return;
    for (const s of this.soldiers) {
      s.clipTime += dt;
      if (s.clip === 'loose' && s.clipTime >= LOOSE_TIME[s.look.weapon]) s.play('ready');
      targetPose(s, time, _target);
      for (const k of POSE_KEYS) s.pose[k] += (_target[k] - s.pose[k]) * blend;
      writeSoldier(s, body);
    }
    for (const part of BODY_PARTS) body[part].instanceMatrix.needsUpdate = true;
    for (const mesh of this.gear) mesh.instanceMatrix.needsUpdate = true;
  }

  dispose(): void {
    for (const g of this.owned) g.dispose();
    if (this.body) for (const part of BODY_PARTS) this.body[part].dispose();
    for (const mesh of this.gear) mesh.dispose();
  }
}

const _root = new Matrix4(), _hips = new Matrix4(), _body = new Matrix4(), _head = new Matrix4(), _out = new Matrix4(), _tmp = new Matrix4();
const _handR = new Matrix4(), _handL = new Matrix4(), _shield = new Matrix4(), _kilt = new Matrix4();
const _zero = new Matrix4().makeScale(0, 0, 0);
const _target = zeroPose();

function writeSoldier(s: Soldier, body: Record<BodyPart, InstancedMesh>): void {
  const i = s.index;
  const q = s.pose;
  if (!s.visible) {
    for (const part of BODY_PARTS) body[part].setMatrixAt(i, _zero);
    for (const p of s.pieces) p.mesh.setMatrixAt(p.index, _zero);
    return;
  }
  const sc = s.look.scale ?? 1;
  _root.makeRotationY(s.yaw).setPosition(s.x, s.y, s.z);
  if (sc !== 1) _root.multiply(_tmp.makeScale(sc, sc, sc));
  if (q.rootPitch !== 0) _root.multiply(_tmp.makeRotationX(q.rootPitch));

  _hips.copy(_root).multiply(_tmp.makeTranslation(0, RIG.hip + q.bob, 0));
  _body.copy(_hips).multiply(_tmp.makeRotationX(q.pitch));
  _kilt.copy(_hips).multiply(_tmp.makeRotationX(q.pitch * 0.35));
  body.torso.setMatrixAt(i, _body);
  body.kilt.setMatrixAt(i, _kilt);

  _head.copy(_body).multiply(_tmp.makeTranslation(0, RIG.torso, 0)).multiply(_tmp.makeRotationY(q.headYaw)).multiply(_tmp.makeRotationX(q.headPitch));
  body.head.setMatrixAt(i, _head);
  body.cap.setMatrixAt(i, _head);

  _out.copy(_body).multiply(_tmp.makeTranslation(-RIG.shoulderX, RIG.shoulderY, 0)).multiply(_tmp.makeRotationX(q.armLx)).multiply(_tmp.makeRotationZ(q.armLz));
  body.armL.setMatrixAt(i, _out);
  _out.copy(_body).multiply(_tmp.makeTranslation(RIG.shoulderX, RIG.shoulderY, 0)).multiply(_tmp.makeRotationX(q.armRx)).multiply(_tmp.makeRotationZ(q.armRz));
  body.armR.setMatrixAt(i, _out);

  _out.copy(_hips).multiply(_tmp.makeTranslation(-RIG.hipX, 0, 0)).multiply(_tmp.makeRotationX(q.legL));
  body.legL.setMatrixAt(i, _out);
  _out.copy(_hips).multiply(_tmp.makeTranslation(RIG.hipX, 0, 0)).multiply(_tmp.makeRotationX(q.legR));
  body.legR.setMatrixAt(i, _out);

  if (!s.pieces.length) return;
  // Hands: where the arms end. What they hold keeps its own pitch whatever the arm does.
  const reach = RIG.arm * 0.92;
  _handR.copy(_body)
    .multiply(_tmp.makeTranslation(RIG.shoulderX + 0.04 + Math.sin(q.armRz) * reach * 0.6, RIG.shoulderY - Math.cos(q.armRx) * reach, -Math.sin(q.armRx) * reach))
    .multiply(_tmp.makeRotationX(q.item - q.pitch))
    .multiply(_tmp.makeTranslation(0, q.slide, 0));
  _handL.copy(_body)
    .multiply(_tmp.makeTranslation(-RIG.shoulderX - 0.04, RIG.shoulderY - Math.cos(q.armLx) * reach, -Math.sin(q.armLx) * reach))
    .multiply(_tmp.makeRotationX(q.itemL - q.pitch));
  _shield.copy(_body).multiply(_tmp.makeTranslation(-RIG.shoulderX - 0.06, 0.28, 0.2 + q.shield)).multiply(_tmp.makeRotationY(-0.3));
  for (const p of s.pieces) {
    switch (p.anchor) {
      case 'handR': p.mesh.setMatrixAt(p.index, _handR); break;
      case 'handL': p.mesh.setMatrixAt(p.index, _handL); break;
      case 'shield': p.mesh.setMatrixAt(p.index, s.dropped ? _zero : _shield); break;
      case 'head': p.mesh.setMatrixAt(p.index, _head); break;
      case 'body': p.mesh.setMatrixAt(p.index, _body); break;
      case 'hips': p.mesh.setMatrixAt(p.index, _kilt); break;
    }
  }
}

const ramp = (u: number, a: number, b: number): number => (u <= a ? 0 : u >= b ? 1 : (u - a) / (b - a));

/** The pose a soldier is heading toward, from what he carries, his clip and his clocks. */
function targetPose(s: Soldier, time: number, out: Pose): void {
  for (const k of POSE_KEYS) out[k] = 0;
  const weapon = s.look.weapon;
  const t = s.clipTime;
  const w = time + s.phase * 10;
  const st = Math.sin(s.stride);
  const shielded = s.shielded && !s.dropped;

  // How he carries what he has when nothing is happening.
  switch (weapon) {
    case 'spear': out.armRx = -0.28; out.item = 0.05; break;
    case 'staff': out.armRx = -0.34; out.item = 0.03; break;
    case 'javelin': out.armRx = -0.3; out.item = 0.12; break;
    case 'blade': out.armRx = -0.4; out.item = 0.55; break;
    case 'bow': out.armLx = -0.45; out.itemL = 0.12; break;
    case 'sling': out.armRx = -0.15; out.item = 2.9; break;
    case 'none': break;
  }
  if (shielded) out.armLx = -0.5;

  switch (s.clip) {
    case 'stand': {
      out.bob = 0.008 * Math.sin(w * 2.1);
      out.headYaw = 0.3 * Math.sin(w * 0.45);
      break;
    }
    case 'march':
    case 'run': {
      const run = s.clip === 'run';
      const amp = run ? 0.8 : 0.5;
      out.legL = -amp * st;
      out.legR = amp * st;
      out.bob = (run ? 0.045 : 0.03) * Math.abs(Math.cos(s.stride));
      out.pitch = run ? 0.2 : 0.06;
      if (!shielded && weapon !== 'bow') out.armLx = 0.42 * st;
      if (weapon === 'none' || weapon === 'sling') out.armRx = -0.42 * st;
      else out.slide = 0.02 * Math.sin(s.stride * 2);
      break;
    }
    case 'charge': {
      out.legL = -0.85 * st;
      out.legR = 0.85 * st;
      out.bob = 0.05 * Math.abs(Math.cos(s.stride));
      out.pitch = 0.3;
      out.shield = 0.1;
      if (weapon === 'spear' || weapon === 'javelin') {
        out.armRx = -0.95;
        out.item = 1.28;
      } else if (weapon === 'blade') {
        // Up over the shoulder, ready to come down.
        out.armRx = -2.5;
        out.item = -0.5;
      } else {
        out.armRx = -0.6 * st;
        if (!shielded) out.armLx = 0.6 * st;
      }
      break;
    }
    case 'brace':
    case 'fight': {
      out.legL = -0.38;
      out.legR = 0.32;
      out.pitch = 0.16;
      out.shield = 0.14;
      out.bob = -0.04;
      const fighting = s.clip === 'fight';
      if (weapon === 'spear' || weapon === 'javelin') {
        out.armRx = -1.05;
        out.item = 1.42;
        if (fighting) {
          const period = 1.15;
          const u = ((t + s.phase * period) % period) / period;
          if (u < 0.36) {
            const k = u / 0.36;
            out.slide = -0.34 * k;
            out.pitch = 0.16 - 0.1 * k;
          } else if (u < 0.5) {
            const k = (u - 0.36) / 0.14;
            out.slide = -0.34 + 1.0 * k;
            out.pitch = 0.06 + 0.3 * k;
            out.armRx = -1.05 - 0.35 * k;
            out.legL = -0.38 - 0.25 * k;
          } else {
            const k = (u - 0.5) / 0.5;
            out.slide = 0.66 * (1 - k);
            out.pitch = 0.36 - 0.2 * k;
            out.armRx = -1.4 + 0.35 * k;
          }
        }
      } else {
        // A cut: up, down hard, and back to guard. Men with no real weapon do the same with whatever they have.
        out.armRx = -1.0;
        if (weapon === 'blade') out.item = 0.9;
        if (fighting) {
          const period = weapon === 'blade' ? 1.0 : 1.3;
          const u = ((t + s.phase * period) % period) / period;
          if (u < 0.42) {
            const k = u / 0.42;
            out.armRx = -1.0 - 1.7 * k;
            out.pitch = 0.16 - 0.2 * k;
            if (weapon === 'blade') out.item = 0.9 - 1.5 * k;
          } else if (u < 0.56) {
            const k = (u - 0.42) / 0.14;
            out.armRx = -2.7 + 2.1 * k;
            out.pitch = -0.04 + 0.42 * k;
            out.legL = -0.38 - 0.25 * k;
            if (weapon === 'blade') out.item = -0.6 + 2.2 * k;
          } else {
            const k = (u - 0.56) / 0.44;
            out.armRx = -0.6 - 0.4 * k;
            out.pitch = 0.38 - 0.22 * k;
            if (weapon === 'blade') out.item = 1.6 - 0.7 * k;
          }
        }
      }
      break;
    }
    case 'ready':
    case 'loose': {
      out.bob = 0.008 * Math.sin(w * 2.1);
      out.legL = -0.16;
      out.legR = 0.14;
      const u = s.clip === 'loose' ? Math.min(1, t / LOOSE_TIME[weapon]) : -1;
      if (weapon === 'bow') {
        // Bow arm half up between shots; straight out, with the string hand back at the cheek, to shoot.
        const up = u < 0 ? 0 : ramp(u, 0, 0.3) * (1 - ramp(u, 0.75, 1));
        const drawn = u < 0 ? 0 : ramp(u, 0.2, 0.5) * (1 - ramp(u, LOOSE_AT, LOOSE_AT + 0.04));
        const flung = u < 0 ? 0 : ramp(u, LOOSE_AT, LOOSE_AT + 0.05) * (1 - ramp(u, 0.75, 1));
        out.armLx = -0.8 - 0.95 * up;
        out.itemL = 0.1 - 0.25 * up;
        out.armRx = -0.35 - 1.2 * Math.max(drawn, flung * 0.8);
        out.armRz = 0.55 * drawn + 1.0 * flung;
        out.pitch = -0.12 * up;
        out.headPitch = -0.12 * up;
      } else if (weapon === 'sling') {
        // Round the head three times and let go.
        const whirl = u < 0 ? 0 : ramp(u, 0, 0.15) * (1 - ramp(u, LOOSE_AT, LOOSE_AT + 0.1));
        const cast = u < 0 ? 0 : ramp(u, LOOSE_AT - 0.04, LOOSE_AT + 0.06) * (1 - ramp(u, 0.8, 1));
        out.armRx = -0.5 - 2.3 * whirl - 0.7 * cast;
        out.armRz = u < 0 ? 0 : 0.35 * whirl * Math.sin(u * Math.PI * 6);
        out.item = 2.9 + (whirl > 0 ? (Math.min(u, LOOSE_AT) / LOOSE_AT) * Math.PI * 6 : 0);
        out.pitch = -0.1 * whirl + 0.28 * cast;
        out.legL = -0.16 - 0.25 * cast;
      } else {
        // A javelin, or anything else thrown overarm: back over the shoulder, then through.
        const back = u < 0 ? 0.55 : ramp(u, 0, 0.4) * (1 - ramp(u, LOOSE_AT - 0.06, LOOSE_AT + 0.04));
        const cast = u < 0 ? 0 : ramp(u, LOOSE_AT - 0.06, LOOSE_AT + 0.06) * (1 - ramp(u, 0.8, 1));
        out.armRx = -1.3 - 1.4 * back + 0.5 * cast;
        out.item = 1.25 - 0.15 * back + 0.35 * cast;
        out.slide = -0.3 * back + 0.5 * cast;
        out.pitch = -0.2 * back + 0.34 * cast;
        out.legL = -0.16 - 0.3 * cast;
      }
      break;
    }
    case 'flee': {
      out.legL = -0.95 * st;
      out.legR = 0.95 * st;
      out.bob = 0.05 * Math.abs(Math.cos(s.stride));
      out.pitch = 0.36;
      out.armLx = 0.8 * st;
      out.armRx = weapon === 'none' || weapon === 'sling' ? -0.8 * st : -0.5 - 0.2 * st;
      // Whatever he still has trails behind him.
      if (weapon === 'spear' || weapon === 'javelin' || weapon === 'staff') out.item = 1.9;
      if (weapon === 'blade') out.item = 1.2;
      out.headYaw = 0.9 * Math.max(0, Math.sin(w * 0.9));
      break;
    }
    case 'fall': {
      const k = Math.min(1, t / 0.55);
      const e = k * k;
      const face = s.fallDir > 0 ? 1 : 0;
      out.rootPitch = 1.5 * e * s.fallDir;
      out.armLz = -1.1 * e;
      out.armRz = 1.1 * e;
      out.armLx = -0.3 - 0.9 * e * face;
      out.armRx = -0.3 - 0.9 * e * face;
      out.legL = -0.25 * e;
      out.legR = 0.15 * e;
      // Whatever was in his hand lies along him.
      out.item = face ? 0.2 : -0.12;
      out.headPitch = 0.3 * e * s.fallDir;
      break;
    }
    case 'cheer': {
      const beat = Math.abs(Math.sin(w * 5.2));
      out.bob = 0.07 * beat;
      out.headPitch = -0.2;
      if (!shielded) {
        out.armLx = -2.75 + 0.25 * Math.sin(w * 9);
        out.armLz = -0.25;
      }
      out.armRx = -2.4;
      out.item = weapon === 'sling' ? 2.9 + w * 6 : 0;
      out.slide = 0.25 * beat;
      if (weapon === 'bow') {
        out.armLx = -2.6;
        out.itemL = 0;
        out.armRx = -2.6 - 0.2 * Math.sin(w * 9);
      }
      break;
    }
    case 'chant': {
      // The whole body keeps the time.
      const beat = Math.sin(w * 6.2);
      out.bob = 0.02 * Math.abs(Math.sin(w * 3.1));
      out.pitch = 0.07 * Math.sin(w * 1.55);
      out.headPitch = -0.28 + 0.06 * Math.sin(w * 1.55);
      out.headYaw = 0.12 * Math.sin(w * 0.8);
      out.legL = -0.06;
      out.legR = 0.06;
      if (s.leftHand) {
        // A drum or a lyre held out at the chest, and the other hand working it.
        out.armLx = -1.05;
        out.itemL = 0;
        out.armRx = -0.95 + 0.3 * beat;
        out.armRz = -0.55;
        out.item = 0.5 + 0.5 * beat;
      } else if (s.rightHand) {
        // A rattle or a censer held high and shaken, the empty hand open to the sky.
        out.armRx = -2.3 + 0.28 * beat;
        out.item = 0.25 * Math.sin(w * 12.4);
        out.armLx = -1.5 + 0.1 * Math.sin(w * 1.55);
        out.armLz = -0.5;
      } else {
        // Nothing but a voice: both arms up, and swaying.
        out.armLx = -2.55 + 0.2 * Math.sin(w * 1.55);
        out.armRx = -2.55 + 0.2 * Math.sin(w * 1.55 + 0.6);
        out.armLz = -0.3;
        out.armRz = 0.3;
      }
      break;
    }
    case 'kneel': {
      // Down in two movements: the knees, then the head. With one joint to a leg, kneeling is sitting back on the
      // heels; the back stays straight, or from across a field he is one more body on the ground.
      const k = Math.min(1, t / 0.8);
      const e = k * k * (3 - 2 * k);
      const low = Math.min(1, Math.max(0, (t - 0.5) / 0.9));
      out.bob = -(RIG.hip - 0.11) * e;
      out.legL = 1.46 * e;
      out.legR = 1.46 * e;
      out.pitch = 0.1 * e + 0.12 * low + 0.02 * Math.sin(w * 1.3);
      out.headPitch = 0.25 * e + 0.4 * low;
      // Hands on the thighs.
      out.armLx = -0.55 * e;
      out.armRx = -0.55 * e;
      out.armLz = 0.12 * e;
      out.armRz = -0.12 * e;
      // Whatever he was carrying is laid down in front of him, pointing away.
      out.item = 1.52 * e;
      out.itemL = 1.45 * e;
      out.slide = -0.15 * e;
      out.shield = -0.12 * e;
      break;
    }
    case 'talk': {
      // The staff planted, the free hand making the argument.
      out.bob = 0.008 * Math.sin(w * 2.1);
      out.legL = -0.08;
      out.legR = 0.08;
      out.pitch = 0.05 + 0.04 * Math.sin(w * 0.9);
      out.headPitch = 0.05 * Math.sin(w * 1.9);
      out.headYaw = 0.35 * Math.sin(w * 0.6);
      out.armLx = -1.05 + 0.45 * Math.sin(w * 1.3) * Math.max(0, Math.sin(w * 0.37 + 1));
      out.armLz = -0.35 - 0.2 * Math.sin(w * 0.8);
      out.armRx = -0.5;
      out.item = 0;
      break;
    }
    case 'listen': {
      // Stood at ease to hear them out: weight on one leg, weapon grounded, heads together.
      out.bob = 0.008 * Math.sin(w * 2.1);
      out.legL = -0.1;
      out.legR = 0.06;
      out.headYaw = 0.5 * Math.sin(w * 0.35 + s.phase * 6);
      out.headPitch = 0.08;
      out.shield = -0.06;
      break;
    }
    case 'ride': {
      // Feet planted wide on a moving floor.
      out.legL = -0.12;
      out.legR = 0.12;
      out.bob = 0.02 * Math.sin(s.stride * 2 + s.phase * 6);
      out.pitch = 0.12;
      if (weapon === 'none') {
        // The reins.
        out.armLx = -1.15 + 0.06 * Math.sin(s.stride * 2);
        out.armRx = -1.15 - 0.06 * Math.sin(s.stride * 2);
      } else if (weapon === 'spear' || weapon === 'javelin') {
        out.armLx = -0.9;
        out.armRx = -2.0;
        out.item = 1.3;
      } else if (weapon === 'bow') {
        out.armLx = -1.5;
        out.itemL = 0;
        out.armRx = -1.2;
        out.armRz = 0.5;
      }
      break;
    }
  }
}

// --------------------------------------------------------------------- carts

export class Cart {
  x = 0;
  y = 0;
  z = 0;
  yaw = 0;
  /** Metres it has rolled, for the wheels and the team's legs. */
  rolled = 0;
  /** Metres a second, for how hard the team is working. */
  pace = 0;
  visible = true;
  /** Seconds since it was wrecked, or -1 while it runs. */
  wrecked = -1;
  constructor(readonly index: number, readonly side: SideColours, readonly phase: number) {}

  /** Where a point of the cart is in the world. */
  place(local: readonly [number, number, number], out: { x: number; y: number; z: number }): void {
    const c = Math.cos(this.yaw), s = Math.sin(this.yaw);
    out.x = this.x + local[0] * c + local[2] * s;
    out.y = this.y + local[1];
    out.z = this.z - local[0] * s + local[2] * c;
  }
}

/** Every cart of one kit on the field. */
export class CartRig {
  readonly group = new Group();
  readonly carts: Cart[] = [];
  private readonly body: InstancedMesh;
  private readonly trim: InstancedMesh | null;
  private readonly wheels: InstancedMesh;
  private readonly beasts: InstancedMesh;
  private readonly legs: InstancedMesh;

  constructor(private readonly def: CartDef, private readonly capacity: number, km: KitMaterial = staticKitMaterial()) {
    this.body = instanced(def.body, capacity, km);
    this.trim = def.trim ? instanced(def.trim, capacity, km) : null;
    this.wheels = instanced(def.wheel, capacity * def.hubs.length, km);
    this.beasts = instanced(def.beast.body, capacity * def.team.length, km);
    this.legs = instanced(def.beast.leg, capacity * def.team.length * 4, km);
    this.group.add(this.body, this.wheels, this.beasts, this.legs);
    if (this.trim) this.group.add(this.trim);
    for (const m of this.meshes()) m.count = 0;
  }

  private meshes(): InstancedMesh[] {
    return this.trim ? [this.body, this.trim, this.wheels, this.beasts, this.legs] : [this.body, this.wheels, this.beasts, this.legs];
  }

  add(side: SideColours, phase: number): Cart {
    if (this.carts.length >= this.capacity) throw new Error('This rig has all the carts it was made for');
    const cart = new Cart(this.carts.length, side, phase);
    this.carts.push(cart);
    const n = this.carts.length;
    this.body.count = n;
    this.wheels.count = n * this.def.hubs.length;
    this.beasts.count = n * this.def.team.length;
    this.legs.count = n * this.def.team.length * 4;
    if (this.trim) {
      this.trim.count = n;
      this.trim.setColorAt(cart.index, side.main);
      if (this.trim.instanceColor) this.trim.instanceColor.needsUpdate = true;
    }
    return cart;
  }

  update(): void {
    const { def } = this;
    const hubs = def.hubs.length, team = def.team.length;
    for (const c of this.carts) {
      const i = c.index;
      if (!c.visible) {
        this.body.setMatrixAt(i, _zero);
        this.trim?.setMatrixAt(i, _zero);
        for (let k = 0; k < hubs; k++) this.wheels.setMatrixAt(i * hubs + k, _zero);
        for (let k = 0; k < team; k++) this.beasts.setMatrixAt(i * team + k, _zero);
        for (let k = 0; k < team * 4; k++) this.legs.setMatrixAt(i * team * 4 + k, _zero);
        continue;
      }
      // A wreck goes over on its side and its team is gone.
      const over = c.wrecked < 0 ? 0 : Math.min(1, c.wrecked / 0.5);
      const jolt = c.wrecked < 0 ? 0.012 * Math.sin(c.rolled * 3.1 + c.phase * 9) * Math.min(1, c.pace / 3) : 0;
      _root.makeRotationY(c.yaw).setPosition(c.x, c.y, c.z);
      _body.copy(_root).multiply(_tmp.makeRotationZ(over * over * 1.25 * (c.phase < 0.5 ? 1 : -1) + jolt));
      this.body.setMatrixAt(i, _body);
      this.trim?.setMatrixAt(i, _body);
      const spin = c.rolled / def.radius;
      def.hubs.forEach((h, k) => {
        _out.copy(_body).multiply(_tmp.makeTranslation(h[0], h[1], h[2])).multiply(_tmp.makeRotationX(spin));
        this.wheels.setMatrixAt(i * hubs + k, _out);
      });
      const gait = (c.rolled / def.beast.stride) * Math.PI * 2;
      const amp = c.pace > 0.05 ? Math.min(0.75, 0.16 + c.pace * 0.085) : 0;
      def.team.forEach((at, k) => {
        const b = i * team + k;
        if (over > 0) {
          this.beasts.setMatrixAt(b, _zero);
          for (let l = 0; l < 4; l++) this.legs.setMatrixAt(b * 4 + l, _zero);
          return;
        }
        const own = gait + k * 1.7 + c.phase * 6;
        _hips.copy(_root).multiply(_tmp.makeTranslation(at[0], 0.05 * amp * Math.abs(Math.sin(own)), at[1]));
        this.beasts.setMatrixAt(b, _hips);
        def.beast.hips.forEach((hip, l) => {
          // Front and hind pairs swing against each other; the two of a pair a little apart, as a canter is.
          const swing = amp * Math.sin(own + (l < 2 ? 0 : Math.PI) + (l % 2 ? 0.7 : 0));
          _out.copy(_hips).multiply(_tmp.makeTranslation(hip[0], hip[1], hip[2])).multiply(_tmp.makeRotationX(swing));
          this.legs.setMatrixAt(b * 4 + l, _out);
        });
      });
    }
    for (const m of this.meshes()) m.instanceMatrix.needsUpdate = true;
  }

  dispose(): void {
    for (const m of this.meshes()) m.dispose();
  }
}

// ----------------------------------------------------------------- standards

export class Standard {
  x = 0;
  z = 0;
  yaw = 0;
  /** 0 upright, 1 lying on the ground. */
  down = 0;
  visible = true;
  constructor(readonly index: number, readonly phase: number) {}
}

/** The standards of every company of one kit. */
export class StandardRig {
  readonly group = new Group();
  readonly standards: Standard[] = [];
  private readonly pole: InstancedMesh;
  private readonly cloth: InstancedMesh;

  constructor(def: StandardDef, private readonly capacity: number, km: KitMaterial = staticKitMaterial()) {
    this.pole = instanced(def.pole, capacity, km);
    this.cloth = instanced(def.cloth, capacity, km);
    this.pole.count = 0;
    this.cloth.count = 0;
    this.group.add(this.pole, this.cloth);
  }

  add(side: SideColours, phase: number): Standard {
    if (this.standards.length >= this.capacity) throw new Error('This rig has all the standards it was made for');
    const st = new Standard(this.standards.length, phase);
    this.standards.push(st);
    this.pole.count = this.cloth.count = this.standards.length;
    this.cloth.setColorAt(st.index, side.main);
    if (this.cloth.instanceColor) this.cloth.instanceColor.needsUpdate = true;
    return st;
  }

  update(time: number): void {
    for (const st of this.standards) {
      if (!st.visible) {
        this.pole.setMatrixAt(st.index, _zero);
        this.cloth.setMatrixAt(st.index, _zero);
        continue;
      }
      const sway = 0.03 * Math.sin(time * 1.3 + st.phase * 9) * (1 - st.down);
      _root.makeRotationY(st.yaw).setPosition(st.x, 0, st.z).multiply(_tmp.makeRotationX(-st.down * st.down * 1.5 + sway));
      this.pole.setMatrixAt(st.index, _root);
      // The cloth lifts and falls a little in whatever wind there is.
      this.cloth.setMatrixAt(st.index, _out.copy(_root).multiply(_tmp.makeRotationY(0.25 * Math.sin(time * 2.2 + st.phase * 7))));
    }
    this.pole.instanceMatrix.needsUpdate = true;
    this.cloth.instanceMatrix.needsUpdate = true;
  }

  dispose(): void {
    this.pole.dispose();
    this.cloth.dispose();
  }
}
