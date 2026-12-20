import { BufferAttribute, BufferGeometry, Color, NormalBlending, Points, ShaderMaterial } from 'three';

export interface Puff {
  x: number;
  y: number;
  z: number;
  vx?: number;
  vy?: number;
  vz?: number;
  /** Seconds to live. */
  life: number;
  /** Diameter in metres at birth and at death. */
  size: number;
  sizeEnd?: number;
  color: Color;
  alpha?: number;
  /** Upward acceleration (positive floats, negative falls). */
  lift?: number;
  /** 0–1: how much the puff ignores scene lighting (sparks, embers). */
  glow?: number;
}

/**
 * Soft round sprites for dust, smoke and sparks. A fixed pool, updated on the
 * CPU; a few hundred particles is plenty for a diorama.
 */
export class Particles {
  readonly points: Points;
  private readonly max: number;
  private readonly position: Float32Array;
  private readonly color: Float32Array;
  private readonly params: Float32Array; // size, alpha, glow
  private readonly vel: Float32Array;
  private readonly life: Float32Array;
  private readonly lifeMax: Float32Array;
  private readonly size0: Float32Array;
  private readonly size1: Float32Array;
  private readonly alpha0: Float32Array;
  private readonly lift: Float32Array;
  private cursor = 0;
  private readonly material: ShaderMaterial;

  constructor(max = 900) {
    this.max = max;
    this.position = new Float32Array(max * 3);
    this.color = new Float32Array(max * 3);
    this.params = new Float32Array(max * 3);
    this.vel = new Float32Array(max * 3);
    this.life = new Float32Array(max);
    this.lifeMax = new Float32Array(max).fill(1);
    this.size0 = new Float32Array(max);
    this.size1 = new Float32Array(max);
    this.alpha0 = new Float32Array(max);
    this.lift = new Float32Array(max);

    const geom = new BufferGeometry();
    geom.setAttribute('position', new BufferAttribute(this.position, 3));
    geom.setAttribute('color', new BufferAttribute(this.color, 3));
    geom.setAttribute('aParams', new BufferAttribute(this.params, 3));

    this.material = new ShaderMaterial({
      uniforms: { uPxPerUnit: { value: 10 }, uLight: { value: new Color(1, 1, 1) } },
      vertexShader: /* glsl */ `
        attribute vec3 aParams;
        uniform float uPxPerUnit;
        varying vec3 vCol;
        varying float vAlpha;
        varying float vGlow;
        void main() {
          vCol = color;
          vAlpha = aParams.y;
          vGlow = aParams.z;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = max(1.0, aParams.x * uPxPerUnit);
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uLight;
        varying vec3 vCol;
        varying float vAlpha;
        varying float vGlow;
        void main() {
          float d = length(gl_PointCoord - 0.5) * 2.0;
          float a = smoothstep(1.0, 0.25, d) * vAlpha;
          if (a < 0.004) discard;
          vec3 lit = vCol * mix(uLight, vec3(2.4), vGlow);
          gl_FragColor = vec4(lit, a);
        }`,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: NormalBlending,
    });

    this.points = new Points(geom, this.material);
    this.points.frustumCulled = false;
    this.points.renderOrder = 5;
  }

  emit(p: Puff): void {
    const i = this.cursor;
    this.cursor = (this.cursor + 1) % this.max;
    this.position[i * 3] = p.x;
    this.position[i * 3 + 1] = p.y;
    this.position[i * 3 + 2] = p.z;
    this.vel[i * 3] = p.vx ?? 0;
    this.vel[i * 3 + 1] = p.vy ?? 0;
    this.vel[i * 3 + 2] = p.vz ?? 0;
    this.color[i * 3] = p.color.r;
    this.color[i * 3 + 1] = p.color.g;
    this.color[i * 3 + 2] = p.color.b;
    this.life[i] = p.life;
    this.lifeMax[i] = p.life;
    this.size0[i] = p.size;
    this.size1[i] = p.sizeEnd ?? p.size * 1.8;
    this.alpha0[i] = p.alpha ?? 0.5;
    this.lift[i] = p.lift ?? 0;
    this.params[i * 3 + 2] = p.glow ?? 0;
  }

  update(dt: number, pixelsPerUnit: number, light: Color): void {
    (this.material.uniforms.uPxPerUnit as { value: number }).value = pixelsPerUnit;
    (this.material.uniforms.uLight as { value: Color }).value.copy(light);
    const drag = Math.exp(-dt * 1.6);
    for (let i = 0; i < this.max; i++) {
      const life = this.life[i] as number;
      if (life <= 0) {
        this.params[i * 3 + 1] = 0;
        continue;
      }
      const remaining = life - dt;
      this.life[i] = remaining;
      const t = 1 - Math.max(0, remaining) / (this.lifeMax[i] as number); // 0 → 1 over the lifetime
      this.vel[i * 3] = (this.vel[i * 3] as number) * drag;
      this.vel[i * 3 + 1] = (this.vel[i * 3 + 1] as number) * drag + (this.lift[i] as number) * dt;
      this.vel[i * 3 + 2] = (this.vel[i * 3 + 2] as number) * drag;
      this.position[i * 3] = (this.position[i * 3] as number) + (this.vel[i * 3] as number) * dt;
      this.position[i * 3 + 1] = (this.position[i * 3 + 1] as number) + (this.vel[i * 3 + 1] as number) * dt;
      this.position[i * 3 + 2] = (this.position[i * 3 + 2] as number) + (this.vel[i * 3 + 2] as number) * dt;
      this.params[i * 3] = (this.size0[i] as number) + ((this.size1[i] as number) - (this.size0[i] as number)) * t;
      // Fade in fast, fade out slowly.
      const fade = Math.min(1, t * 8) * (1 - t) * (1 - t * 0.3);
      this.params[i * 3 + 1] = remaining > 0 ? (this.alpha0[i] as number) * fade : 0;
    }
    const g = this.points.geometry;
    (g.getAttribute('position') as BufferAttribute).needsUpdate = true;
    (g.getAttribute('color') as BufferAttribute).needsUpdate = true;
    (g.getAttribute('aParams') as BufferAttribute).needsUpdate = true;
  }
}
