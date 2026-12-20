import { BufferGeometry, Color, Float32BufferAttribute, Matrix4, Vector3 } from 'three';

/**
 * Surface types. Stored per vertex and read by the kit shader, which adds the
 * matching procedural detail (brick courses, reed streaks, night-time glow).
 * This lets a whole building be a single mesh with a single material.
 */
export const Surf = {
  Plain: 0,
  Brick: 1,
  Reed: 2,
  Wood: 3,
  /** Dark by day, emits its colour at night (windows, doorways). */
  Glow: 4,
  Cloth: 5,
  Plaster: 6,
  Stone: 7,
  /** Always emissive, flickering (hearths, torches). */
  Fire: 8,
  /** Glossy: glazed brick, bronze, gold leaf. */
  Glazed: 9,
} as const;
export type SurfId = (typeof Surf)[keyof typeof Surf];

export type V3 = readonly [number, number, number];

export interface ShapeOpts {
  surf?: SurfId;
  /** Darkens the base of the shape, 0..1. Fakes ambient occlusion and grime. */
  grime?: number;
  /** Rotation about the shape's own vertical axis, radians. */
  rotY?: number;
}

export interface BoxOpts extends ShapeOpts {
  /** Top size relative to the base: 1 is straight, 0.9 leans in. One value or [x, z]. */
  taper?: number | readonly [number, number];
  noTop?: boolean;
  noBottom?: boolean;
}

export interface CylOpts extends ShapeOpts {
  /** Smooth (radial) normals instead of faceted ones. */
  smooth?: boolean;
  noCaps?: boolean;
}

/**
 * Geo — a small procedural mesh builder.
 *
 * Recipes call box(), cyl(), strut() and friends to describe a building; Geo
 * accumulates triangles with per-vertex colour and surface type, then build()
 * returns one BufferGeometry.
 *
 * Shapes wrapped in part() become "parts": the kit shader can grow each part
 * out of the ground in sequence, which is how construction is animated.
 */
export class Geo {
  private pos: number[] = [];
  private nor: number[] = [];
  private col: number[] = [];
  private surf: number[] = [];
  /** Per vertex: part pivot xyz + build order (-1 = never animated). */
  private partData: number[] = [];

  private matrix = new Matrix4();
  private stack: Matrix4[] = [];
  private inPart = false;
  private nextOrder = 0;

  // ---------------------------------------------------------------- transforms

  /** Run fn with the origin moved to (x, y, z) and turned by rotY. */
  at(x: number, y: number, z: number, rotY: number, fn: () => void): this {
    this.stack.push(this.matrix.clone());
    _m.makeRotationY(rotY).setPosition(x, y, z);
    this.matrix.multiply(_m);
    fn();
    this.matrix.copy(this.stack.pop() as Matrix4);
    return this;
  }

  /** Run fn under an arbitrary extra transform. */
  with(transform: Matrix4, fn: () => void): this {
    this.stack.push(this.matrix.clone());
    this.matrix.multiply(transform);
    fn();
    this.matrix.copy(this.stack.pop() as Matrix4);
    return this;
  }

  // --------------------------------------------------------------------- parts

  /**
   * Group everything fn emits into one construction part. Parts appear in the
   * order they are declared. With animated = false the part is always present
   * (used for what already stood before an upgrade).
   */
  part(fn: () => void, animated = true): this {
    if (this.inPart) {
      fn();
      return this;
    }
    const start = this.pos.length / 3;
    this.inPart = true;
    fn();
    this.inPart = false;
    const end = this.pos.length / 3;
    if (end === start) return this;

    let minX = Infinity, maxX = -Infinity, minY = Infinity, minZ = Infinity, maxZ = -Infinity;
    for (let i = start; i < end; i++) {
      const x = this.pos[i * 3] as number, y = this.pos[i * 3 + 1] as number, z = this.pos[i * 3 + 2] as number;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (z < minZ) minZ = z;
      if (z > maxZ) maxZ = z;
    }
    const order = animated ? this.nextOrder++ : -1;
    for (let i = start; i < end; i++) {
      this.partData[i * 4] = (minX + maxX) / 2;
      this.partData[i * 4 + 1] = minY;
      this.partData[i * 4 + 2] = (minZ + maxZ) / 2;
      this.partData[i * 4 + 3] = order;
    }
    return this;
  }

  /** Number of animated parts declared so far. */
  get partCount(): number {
    return this.nextOrder;
  }

  get vertexCount(): number {
    return this.pos.length / 3;
  }

  // ---------------------------------------------------------------- primitives

  /** A triangle, counter-clockwise seen from outside. Points are local. */
  tri(a: V3, b: V3, c: V3, color: Color, surf: SurfId = Surf.Plain): this {
    this.emitTri(this.tp(a), this.tp(b), this.tp(c), color, color, color, surf, null);
    return this;
  }

  /** A flat quad, counter-clockwise seen from outside. Points are local. */
  quad(a: V3, b: V3, c: V3, d: V3, color: Color, surf: SurfId = Surf.Plain, twoSided = false): this {
    const A = this.tp(a), B = this.tp(b), C = this.tp(c), D = this.tp(d);
    this.emitQuad(A, B, C, D, color, color, color, color, surf);
    if (twoSided) this.emitQuad(D, C, B, A, color, color, color, color, surf);
    return this;
  }

  /**
   * A box standing on y0, centred on (cx, cz). w runs along x, d along z.
   */
  box(cx: number, y0: number, cz: number, w: number, h: number, d: number, color: Color, o: BoxOpts = {}): this {
    const tx = typeof o.taper === 'number' ? o.taper : o.taper ? o.taper[0] : 1;
    const tz = typeof o.taper === 'number' ? o.taper : o.taper ? o.taper[1] : 1;
    const hw = w / 2, hd = d / 2;
    const rot = o.rotY ?? 0;
    const cos = Math.cos(rot), sin = Math.sin(rot);
    const P = (x: number, y: number, z: number): Vector3 =>
      this.tp([cx + x * cos + z * sin, y, cz - x * sin + z * cos]);

    const b0 = P(-hw, y0, -hd), b1 = P(hw, y0, -hd), b2 = P(hw, y0, hd), b3 = P(-hw, y0, hd);
    const y1 = y0 + h;
    const t0 = P(-hw * tx, y1, -hd * tz), t1 = P(hw * tx, y1, -hd * tz);
    const t2 = P(hw * tx, y1, hd * tz), t3 = P(-hw * tx, y1, hd * tz);
    this.hexa(b0, b1, b2, b3, t0, t1, t2, t3, color, o);
    return this;
  }

  /**
   * A square-section beam from a to b. Good for poles, rails, braces, rungs.
   */
  strut(a: V3, b: V3, thick: number, color: Color, o: ShapeOpts = {}): this {
    const A = _v1.set(a[0], a[1], a[2]);
    const B = _v2.set(b[0], b[1], b[2]);
    const dir = _v3.subVectors(B, A);
    if (dir.lengthSq() < 1e-10) return this;
    dir.normalize();
    const up = Math.abs(dir.y) > 0.99 ? _v4.set(1, 0, 0) : _v4.set(0, 1, 0);
    const side = new Vector3().crossVectors(dir, up).normalize();
    const up2 = new Vector3().crossVectors(side, dir).normalize();
    const h = thick / 2;
    const corner = (base: Vector3, sx: number, sz: number): Vector3 =>
      this.tp([
        base.x + side.x * sx * h + up2.x * sz * h,
        base.y + side.y * sx * h + up2.y * sz * h,
        base.z + side.z * sx * h + up2.z * sz * h,
      ]);
    const A0 = A.clone(), B0 = B.clone();
    this.hexa(
      corner(A0, -1, -1), corner(A0, 1, -1), corner(A0, 1, 1), corner(A0, -1, 1),
      corner(B0, -1, -1), corner(B0, 1, -1), corner(B0, 1, 1), corner(B0, -1, 1),
      color,
      { surf: o.surf ?? Surf.Wood, grime: o.grime ?? 0 },
    );
    return this;
  }

  /**
   * An n-sided frustum standing on y0: radius r0 at the base, r1 at the top.
   */
  cyl(cx: number, y0: number, cz: number, r0: number, r1: number, h: number, sides: number, color: Color, o: CylOpts = {}): this {
    const surf = o.surf ?? Surf.Plain;
    const cb = o.grime ? color.clone().multiplyScalar(1 - 0.32 * o.grime) : color;
    const rot = o.rotY ?? 0;
    const y1 = y0 + h;
    const ring = (r: number, y: number): Vector3[] => {
      const out: Vector3[] = [];
      for (let i = 0; i < sides; i++) {
        const a = rot + (i / sides) * Math.PI * 2;
        out.push(this.tp([cx + Math.cos(a) * r, y, cz + Math.sin(a) * r]));
      }
      return out;
    };
    const bottom = ring(r0, y0), top = ring(r1, y1);
    const axisB = this.tp([cx, y0, cz]), axisT = this.tp([cx, y1, cz]);
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides;
      const Bi = bottom[i] as Vector3, Bj = bottom[j] as Vector3, Ti = top[i] as Vector3, Tj = top[j] as Vector3;
      if (o.smooth) {
        const ni = radial(Bi, axisB, Ti, axisT), nj = radial(Bj, axisB, Tj, axisT);
        if (r1 > 1e-6) {
          this.emitTri(Bj, Bi, Ti, cb, cb, color, surf, [nj, ni, ni]);
          this.emitTri(Bj, Ti, Tj, cb, color, color, surf, [nj, ni, nj]);
        } else {
          this.emitTri(Bj, Bi, Ti, cb, cb, color, surf, [nj, ni, ni]);
        }
      } else if (r1 > 1e-6) {
        this.emitQuad(Bj, Bi, Ti, Tj, cb, cb, color, color, surf);
      } else {
        this.emitTri(Bj, Bi, Ti, cb, cb, color, surf, null);
      }
      if (!o.noCaps) {
        if (r1 > 1e-6) this.emitTri(axisT, Tj, Ti, color, color, color, surf, null);
        if (r0 > 1e-6) this.emitTri(axisB, Bi, Bj, cb, cb, cb, surf, null);
      }
    }
    return this;
  }

  /**
   * A shape turned on a lathe: profile is a list of [radius, height] pairs
   * from bottom to top. Used for jars, bowls, column drums.
   */
  lathe(cx: number, y0: number, cz: number, profile: readonly (readonly [number, number])[], sides: number, color: Color, o: CylOpts = {}): this {
    for (let i = 0; i < profile.length - 1; i++) {
      const [r0, h0] = profile[i] as readonly [number, number];
      const [r1, h1] = profile[i + 1] as readonly [number, number];
      const first = i === 0, last = i === profile.length - 2;
      // Only the very bottom and very top get caps.
      this.cylSection(cx, y0 + h0, cz, r0, r1, h1 - h0, sides, color, o, first, last);
    }
    return this;
  }

  /**
   * Extrude a convex outline. The outline is given in the local XY plane
   * (x across, y up), counter-clockwise seen from +z, and is swept from z0 to
   * z1. Used for arched gables, stair cheek walls, wedges.
   */
  extrude(outline: readonly (readonly [number, number])[], z0: number, z1: number, color: Color, o: ShapeOpts & { noEnds?: boolean; grimeHeight?: number } = {}): this {
    const surf = o.surf ?? Surf.Plain;
    const n = outline.length;
    let minY = Infinity, maxY = -Infinity;
    for (const p of outline) {
      if (p[1] < minY) minY = p[1];
      if (p[1] > maxY) maxY = p[1];
    }
    const span = Math.max(1e-6, o.grimeHeight ?? maxY - minY);
    const shade = (y: number): Color => {
      if (!o.grime) return color;
      const t = Math.min(1, (y - minY) / span);
      return color.clone().multiplyScalar(1 - 0.32 * o.grime * (1 - t));
    };
    const front = outline.map((p) => this.tp([p[0], p[1], z1]));
    const back = outline.map((p) => this.tp([p[0], p[1], z0]));
    const cols = outline.map((p) => shade(p[1]));
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      this.emitQuad(front[i] as Vector3, back[i] as Vector3, back[j] as Vector3, front[j] as Vector3, cols[i] as Color, cols[i] as Color, cols[j] as Color, cols[j] as Color, surf);
    }
    if (!o.noEnds) {
      for (let i = 1; i < n - 1; i++) {
        this.emitTri(front[0] as Vector3, front[i] as Vector3, front[i + 1] as Vector3, cols[0] as Color, cols[i] as Color, cols[i + 1] as Color, surf, null);
        this.emitTri(back[0] as Vector3, back[i + 1] as Vector3, back[i] as Vector3, cols[0] as Color, cols[i + 1] as Color, cols[i] as Color, surf, null);
      }
    }
    return this;
  }

  // ----------------------------------------------------------------- finishing

  build(): BufferGeometry {
    const g = new BufferGeometry();
    const total = Math.max(1, this.nextOrder);
    const part = new Float32Array(this.partData.length);
    for (let i = 0; i < this.partData.length; i += 4) {
      part[i] = this.partData[i] as number;
      part[i + 1] = this.partData[i + 1] as number;
      part[i + 2] = this.partData[i + 2] as number;
      const order = this.partData[i + 3] as number;
      part[i + 3] = order < 0 ? -1 : order / total;
    }
    g.setAttribute('position', new Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new Float32BufferAttribute(this.col, 3));
    g.setAttribute('aSurf', new Float32BufferAttribute(this.surf, 1));
    g.setAttribute('aPart', new Float32BufferAttribute(part, 4));
    g.computeBoundingBox();
    g.computeBoundingSphere();
    return g;
  }

  // ------------------------------------------------------------------ internal

  private cylSection(cx: number, y0: number, cz: number, r0: number, r1: number, h: number, sides: number, color: Color, o: CylOpts, capBottom: boolean, capTop: boolean): void {
    // A frustum without the grime gradient restarting on every section.
    const surf = o.surf ?? Surf.Plain;
    const y1 = y0 + h;
    const pts = (r: number, y: number): Vector3[] => {
      const out: Vector3[] = [];
      for (let i = 0; i < sides; i++) {
        const a = (i / sides) * Math.PI * 2;
        out.push(this.tp([cx + Math.cos(a) * r, y, cz + Math.sin(a) * r]));
      }
      return out;
    };
    const bottom = pts(r0, y0), top = pts(r1, y1);
    const axisB = this.tp([cx, y0, cz]), axisT = this.tp([cx, y1, cz]);
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides;
      const Bi = bottom[i] as Vector3, Bj = bottom[j] as Vector3, Ti = top[i] as Vector3, Tj = top[j] as Vector3;
      if (r0 > 1e-6 && r1 > 1e-6) {
        if (o.smooth) {
          const ni = slopeNormal(Bi, Ti, axisB, axisT), nj = slopeNormal(Bj, Tj, axisB, axisT);
          this.emitTri(Bj, Bi, Ti, color, color, color, surf, [nj, ni, ni]);
          this.emitTri(Bj, Ti, Tj, color, color, color, surf, [nj, ni, nj]);
        } else {
          this.emitQuad(Bj, Bi, Ti, Tj, color, color, color, color, surf);
        }
      } else if (r0 > 1e-6) {
        this.emitTri(Bj, Bi, axisT, color, color, color, surf, null);
      } else if (r1 > 1e-6) {
        this.emitTri(axisB, Ti, Tj, color, color, color, surf, null);
      }
      if (capTop && r1 > 1e-6 && !o.noCaps) this.emitTri(axisT, Tj, Ti, color, color, color, surf, null);
      if (capBottom && r0 > 1e-6 && !o.noCaps) this.emitTri(axisB, Bi, Bj, color, color, color, surf, null);
    }
  }

  /** Six faces from eight already-transformed corners (b = base ring, t = top ring). */
  private hexa(b0: Vector3, b1: Vector3, b2: Vector3, b3: Vector3, t0: Vector3, t1: Vector3, t2: Vector3, t3: Vector3, color: Color, o: BoxOpts): void {
    const surf = o.surf ?? Surf.Plain;
    const cb = o.grime ? color.clone().multiplyScalar(1 - 0.32 * o.grime) : color;
    const ct = color;
    this.emitQuad(b3, b2, t2, t3, cb, cb, ct, ct, surf); // +z
    this.emitQuad(b2, b1, t1, t2, cb, cb, ct, ct, surf); // +x
    this.emitQuad(b1, b0, t0, t1, cb, cb, ct, ct, surf); // -z
    this.emitQuad(b0, b3, t3, t0, cb, cb, ct, ct, surf); // -x
    if (!o.noTop) this.emitQuad(t3, t2, t1, t0, ct, ct, ct, ct, surf);
    if (!o.noBottom) this.emitQuad(b0, b1, b2, b3, cb, cb, cb, cb, surf);
  }

  /** Transform a local point by the current matrix. */
  private tp(p: V3): Vector3 {
    return new Vector3(p[0], p[1], p[2]).applyMatrix4(this.matrix);
  }

  private emitQuad(a: Vector3, b: Vector3, c: Vector3, d: Vector3, ca: Color, cb: Color, cc: Color, cd: Color, surf: SurfId): void {
    // One shared face normal keeps tapered quads looking flat.
    const n = faceNormal(a, b, d);
    const ns: [Vector3, Vector3, Vector3] = [n, n, n];
    this.emitTri(a, b, c, ca, cb, cc, surf, ns);
    this.emitTri(a, c, d, ca, cc, cd, surf, ns);
  }

  private emitTri(a: Vector3, b: Vector3, c: Vector3, ca: Color, cb: Color, cc: Color, surf: SurfId, normals: readonly [Vector3, Vector3, Vector3] | null): void {
    const n = normals ?? (() => {
      const f = faceNormal(a, b, c);
      return [f, f, f] as const;
    })();
    this.pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
    this.nor.push(n[0].x, n[0].y, n[0].z, n[1].x, n[1].y, n[1].z, n[2].x, n[2].y, n[2].z);
    this.col.push(ca.r, ca.g, ca.b, cb.r, cb.g, cb.b, cc.r, cc.g, cc.b);
    this.surf.push(surf, surf, surf);
    this.partData.push(0, 0, 0, -1, 0, 0, 0, -1, 0, 0, 0, -1);
  }
}

const _m = new Matrix4();
const _v1 = new Vector3(), _v2 = new Vector3(), _v3 = new Vector3(), _v4 = new Vector3();

function faceNormal(a: Vector3, b: Vector3, c: Vector3): Vector3 {
  const ab = new Vector3().subVectors(b, a);
  const ac = new Vector3().subVectors(c, a);
  const n = ab.cross(ac);
  const len = n.length();
  return len > 1e-12 ? n.divideScalar(len) : n.set(0, 1, 0);
}

/** Outward horizontal normal for a point on a (possibly transformed) cylinder. */
function radial(p: Vector3, axisBottom: Vector3, pTop: Vector3, axisTop: Vector3): Vector3 {
  const n = new Vector3().subVectors(p, axisBottom);
  if (n.lengthSq() < 1e-10) n.subVectors(pTop, axisTop);
  return n.lengthSq() < 1e-10 ? n.set(0, 1, 0) : n.normalize();
}

/** Normal for a lathe section that accounts for the slope of the profile. */
function slopeNormal(pBottom: Vector3, pTop: Vector3, axisBottom: Vector3, axisTop: Vector3): Vector3 {
  const out = new Vector3().subVectors(pBottom, axisBottom);
  if (out.lengthSq() < 1e-10) out.subVectors(pTop, axisTop);
  out.normalize();
  const along = new Vector3().subVectors(pTop, pBottom).normalize();
  // Remove the component along the surface so the normal is perpendicular to it.
  const n = out.sub(along.clone().multiplyScalar(out.dot(along)));
  return n.lengthSq() < 1e-10 ? radial(pBottom, axisBottom, pTop, axisTop) : n.normalize();
}
