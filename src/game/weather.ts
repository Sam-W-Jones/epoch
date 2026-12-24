import { BufferAttribute, BufferGeometry, Color, LineSegments, NormalBlending, PointLight, ShaderMaterial, type Mesh, type MeshStandardMaterial, type Scene } from 'three';
import type { City } from '../core/city';
import { outcomeAt } from '../core/fortune';
import { Rng } from '../core/rng';
import { SKIES, type SkyId } from '../data/cards';
import { plotToWorld, type MapDef, type PlotDef } from '../data/map';
import { kitGlobals } from '../kit/material';
import { Pal } from '../kit/palette';
import type { Kit } from '../kit/kit';
import type { Particles } from '../render/particles';
import { Site } from '../render/site';
import type { Stage } from '../render/stage';
import { buildWater } from '../render/terrain';

/** How far the river rises in flood, and how far it sinks in a dry year. */
const FLOOD_RISE = 0.36, DROUGHT_FALL = 0.13;
const RAIN_STREAKS = 1100, RAIN_HEIGHT = 30;
const HALT_SEED = 6151;

const WHITE = new Color(1, 1, 1);
const CASTS: Partial<Record<SkyId, Color>> = {
  rain: new Color(0.78, 0.85, 0.96),
  flood: new Color(0.9, 0.93, 0.97),
  drought: new Color(1.08, 1.0, 0.82),
  dust: new Color(0.97, 0.9, 0.78),
  locusts: new Color(0.9, 0.91, 0.84),
  festival: new Color(1.04, 1.01, 0.96),
};
const DUST = new Color(0.76, 0.6, 0.38), DRY = new Color(0.95, 0.84, 0.58), MURK = new Color(0.6, 0.46, 0.27);
const LOCUST = new Color(0.13, 0.14, 0.05), SOOT = new Color(0.1, 0.09, 0.08), EMBER = new Color(1.0, 0.5, 0.14);
const STARLIGHT = new Color(1.0, 0.94, 0.74);
const BRIGHT = [Pal.madder, Pal.saffron, Pal.indigo, Pal.wool];

/** Which skies the city's running effects call for. */
export function skiesOf(city: City): Set<SkyId> {
  const out = new Set<SkyId>();
  for (const e of city.state.fortune.effects) {
    const option = city.heritage.cards[e.card]?.options[e.option];
    const sky = option ? outcomeAt(option, e.grade).sky : undefined;
    if (sky) out.add(sky);
  }
  return out;
}

/**
 * What the cards do to the look of the valley: rain, the river in flood or
 * shrunk by drought, dust, locusts over the fields, a fire in the town, a
 * festival in the square, visitors halted at the gate, a new star. Each one
 * fades in and out; none of it changes anything in the city.
 */
export class Weather {
  private readonly stage: Stage;
  private readonly particles: Particles;
  private readonly map: MapDef;
  private readonly water: Mesh;
  private readonly flood: Mesh;
  private readonly rain: LineSegments;
  private readonly halt: Site;
  private readonly blaze = new PointLight(0xff7a2a, 0, 30, 1.6);
  private readonly kit: Kit;
  private readonly rng = new Rng(4099);
  private readonly level = Object.fromEntries(SKIES.map((s) => [s, 0])) as Record<SkyId, number>;
  private readonly owed = Object.fromEntries(SKIES.map((s) => [s, 0])) as Record<SkyId, number>;
  private readonly tint = new Color();
  private readonly haze = new Color();
  private burning: { x: number; y: number; z: number } | null = null;
  private smokeClock = 0;

  constructor(stage: Stage, particles: Particles, map: MapDef, water: Mesh, kit: Kit) {
    this.stage = stage;
    this.kit = kit;
    this.particles = particles;
    this.map = map;
    this.water = water;
    const scene: Scene = stage.scene;

    // The river in flood is a second sheet of water, cut for the higher level and muddier.
    this.flood = buildWater({ slab: map.slab, waterY: map.waterY + FLOOD_RISE, heightAt: (x, z) => map.heightAt(x, z), waterDistance: (x, z) => map.waterDistance(x, z), townMask: (x, z) => map.townMask(x, z), roadness: (x, z) => map.roadness(x, z), soil: (x, z) => map.soil(x, z) }, kit.ground);
    const col = this.flood.geometry.getAttribute('color') as BufferAttribute;
    for (let i = 0; i < col.count; i++) {
      // Thin over the drowned banks, thick and brown in the channel.
      const depth = Math.max(0, Math.min(1, (col.getW(i) - 0.5) / 0.4));
      col.setXYZ(i, col.getX(i) * 0.22 + MURK.r * 0.78, col.getY(i) * 0.22 + MURK.g * 0.78, col.getZ(i) * 0.22 + MURK.b * 0.78);
      col.setW(i, 0.16 + 0.78 * Math.pow(depth, 0.6));
    }
    this.flood.visible = false;
    this.flood.renderOrder = 3;
    scene.add(this.flood);

    this.rain = buildRain(map);
    scene.add(this.rain);

    this.halt = new Site(particles, map.halt.x, map.heightAt(map.halt.x, map.halt.z), map.halt.z, map.halt.rot, HALT_SEED);
    scene.add(this.halt.group, this.blaze);
  }

  /** Give back the visitors' camp's materials. The flood, the rain and the glare are in the scene, and the stage frees them. */
  dispose(): void {
    this.halt.dispose();
  }

  /** Match the city at once, with nothing fading. */
  sync(city: City): void {
    const active = skiesOf(city);
    for (const s of SKIES) this.level[s] = active.has(s) ? 1 : 0;
    this.halt.clear();
    if (active.has('visitors')) this.halt.place(this.kit.halt(HALT_SEED));
    this.burning = null;
  }

  update(dt: number, time: number, city: City): void {
    const active = skiesOf(city);
    const L = this.level;
    for (const s of SKIES) {
      const target = active.has(s) ? 1 : 0;
      L[s] += Math.max(-dt * 0.35, Math.min(dt * 0.5, target - L[s]));
    }
    const night = this.stage.glow;

    // ---- The cast over the picture.
    this.tint.copy(WHITE);
    for (const s of SKIES) {
      const cast = CASTS[s];
      if (cast && L[s] > 0) this.tint.multiply(_c.copy(WHITE).lerp(cast, L[s]));
    }
    const dusty = L.dust * 0.36, dry = L.drought * 0.1;
    this.haze.copy(DUST).lerp(DRY, dry / Math.max(1e-4, dusty + dry));
    this.stage.setWeather(this.tint, this.haze, Math.min(0.5, dusty + dry));

    // ---- The river.
    this.water.position.y = -DROUGHT_FALL * L.drought;
    const flood = this.flood.material as MeshStandardMaterial;
    this.flood.visible = L.flood > 0.01;
    flood.opacity = Math.min(1, L.flood * 1.6);
    this.flood.position.y = -(1 - L.flood) * (FLOOD_RISE - 0.03);

    // ---- Rain.
    const rain = this.rain.material as ShaderMaterial;
    this.rain.visible = L.rain > 0.01;
    (rain.uniforms.uStrength as { value: number }).value = L.rain;
    (rain.uniforms.uDim as { value: number }).value = 1 - 0.55 * night;

    this.halt.update(dt);
    if (active.has('visitors') && !this.halt.current && !this.halt.busy) this.halt.build(this.kit.halt(HALT_SEED), { duration: 2.5, scaffold: false });
    else if (!active.has('visitors') && this.halt.current && !this.halt.busy) this.halt.raze();

    if (dt <= 0) return;
    const rng = this.rng, map = this.map, S = map.slab, P = this.particles;
    const each = (sky: SkyId, perSecond: number, emit: () => void): void => {
      if (L[sky] <= 0.01) return;
      this.owed[sky] += perSecond * L[sky] * dt;
      while (this.owed[sky] >= 1) {
        this.owed[sky] -= 1;
        emit();
      }
    };

    // ---- Dust, driven up the valley from the east.
    each('dust', 70, () => {
      const x = rng.range(S.x0, S.x1 + 14), z = rng.range(S.z0, S.z1);
      P.emit({ x, y: rng.range(0.5, 9), z, vx: rng.range(-11, -7), vy: rng.range(-0.2, 0.6), vz: rng.range(0.4, 1.6), life: rng.range(2.2, 3.6), size: rng.range(2.5, 4), sizeEnd: rng.range(5, 8), color: DUST, alpha: 0.13, lift: 0.1 });
    });

    // ---- Locusts: a cloud that drifts over the fields and never settles.
    const field = this.fields(city);
    each('locusts', 280, () => {
      const cx = field.x + Math.sin(time * 0.21) * 9 + Math.sin(time * 0.53) * 3, cz = field.z + Math.cos(time * 0.17) * 11;
      const a = rng.range(0, Math.PI * 2), r = Math.sqrt(rng.next()) * 8.5;
      P.emit({ x: cx + Math.cos(a) * r, y: rng.range(0.4, 5.5), z: cz + Math.sin(a) * r, vx: rng.range(-4, 4), vy: rng.range(-1.2, 1.2), vz: rng.range(-4, 4), life: rng.range(0.7, 1.4), size: rng.range(0.3, 0.46), sizeEnd: 0.3, color: LOCUST, alpha: 1 });
    });

    // ---- A festival: bright scraps and sparks over the square.
    each('festival', 30, () => {
      const pz = map.plaza;
      P.emit({ x: pz.x + rng.range(-7, 7), y: map.heightAt(pz.x, pz.z) + rng.range(0.4, 2.5), z: pz.z + rng.range(-8, 8), vx: rng.range(-0.5, 0.5), vy: rng.range(0.9, 2.2), vz: rng.range(-0.5, 0.5), life: rng.range(1.8, 3.4), size: rng.range(0.16, 0.3), sizeEnd: 0.08, color: rng.pick(BRIGHT), alpha: 0.95, lift: -0.25, glow: 0.12 + 0.7 * night });
    });

    // ---- Fire in the town: one house's worth of smoke and sparks, and its glare.
    if (L.fire > 0.01) {
      this.burning ??= this.hearthOf(city);
      const b = this.burning;
      each('fire', 26, () => {
        if (rng.chance(0.45)) P.emit({ x: b.x + rng.range(-1.6, 1.6), y: b.y + rng.range(1.2, 2.6), z: b.z + rng.range(-1.6, 1.6), vx: rng.range(0.2, 0.9), vy: rng.range(1.6, 2.6), vz: rng.range(-0.5, 0.1), life: rng.range(4.5, 7), size: 1.1, sizeEnd: rng.range(4, 6.5), color: SOOT, alpha: 0.36, lift: 0.3 });
        else P.emit({ x: b.x + rng.range(-1.8, 1.8), y: b.y + rng.range(0.6, 2.4), z: b.z + rng.range(-1.8, 1.8), vx: rng.range(-0.6, 0.9), vy: rng.range(2, 4.5), vz: rng.range(-0.7, 0.5), life: rng.range(0.7, 1.5), size: rng.range(0.2, 0.42), sizeEnd: 0.05, color: EMBER, alpha: 1, lift: 0.8, glow: 1 });
      });
      this.blaze.position.set(b.x, b.y + 2.6, b.z);
      this.blaze.intensity = L.fire * (70 + 30 * Math.sin(time * 11) * Math.sin(time * 6.3)) * (0.35 + 0.65 * night);
    } else {
      this.blaze.intensity = 0;
      this.burning = null;
    }

    // ---- A new star, low over the hills, with a tail.
    each('star', 26, () => {
      const x = map.view.x - 30, y = 30, z = map.view.z - 30;
      const strength = 0.45 + 0.55 * night;
      if (rng.chance(0.25)) P.emit({ x, y, z, life: 0.5, size: 1.5, sizeEnd: 1.1, color: STARLIGHT, alpha: 0.9 * strength, glow: 1 });
      else P.emit({ x: x + rng.range(-0.15, 0.15), y: y + rng.range(-0.15, 0.15), z, vx: rng.range(-4.6, -3.4), vy: rng.range(3.2, 4.4), vz: rng.range(3.4, 4.6), life: rng.range(1.0, 1.9), size: 0.6, sizeEnd: 0.08, color: STARLIGHT, alpha: 0.5 * strength, glow: 1 });
    });

    // ---- The visitors' fire.
    this.smokeClock += dt;
    if (this.smokeClock > 0.45) {
      this.smokeClock = 0;
      const src = this.halt.busy ? undefined : this.halt.current?.smoke?.[0];
      if (src) {
        const [x, z] = plotToWorld({ x: map.halt.x, z: map.halt.z, rot: map.halt.rot } as PlotDef, src[0], src[2]);
        P.emit({ x, y: this.halt.group.position.y + src[1], z, vx: 0.35, vy: 0.85, vz: -0.15, life: 5, size: 0.3, sizeEnd: 2.2, color: SMOKE, alpha: 0.2, lift: 0.12 });
      }
    }
  }

  /** The middle of the tilled land: where a swarm would come down. */
  private fields(city: City): { x: number; z: number } {
    let x = 0, z = 0, n = 0;
    for (const p of this.map.plots) {
      if (p.kind !== 'field' || !city.unlocked(p.id)) continue;
      x += p.x;
      z += p.z;
      n++;
    }
    return n > 0 ? { x: x / n, z: z / n } : { x: this.map.plaza.x, z: this.map.plaza.z };
  }

  /** A house to burn (for show): one that stands, or the founders' camp if none does. */
  private hearthOf(city: City): { x: number; y: number; z: number } {
    const houses = this.map.plots.filter((p) => { const ps = city.plot(p.id); return ps?.building === 'house' && ps.level > 0; });
    const p = houses.length > 0 ? (houses[Math.floor(this.rng.next() * houses.length) % houses.length] as PlotDef) : null;
    const at = p ? { x: p.x, z: p.z } : this.map.camp;
    return { x: at.x, y: this.map.heightAt(at.x, at.z), z: at.z };
  }
}

const SMOKE = new Color(0.62, 0.6, 0.58);
const _c = new Color();

/** Rain as slanting streaks, falling for ever; the shader moves them. */
function buildRain(map: MapDef): LineSegments {
  const S = map.slab, rng = new Rng(7331);
  const pos = new Float32Array(RAIN_STREAKS * 6), seed = new Float32Array(RAIN_STREAKS * 4);
  for (let i = 0; i < RAIN_STREAKS; i++) {
    const x = rng.range(S.x0 - 8, S.x1 + 2), z = rng.range(S.z0 - 2, S.z1 + 2), phase = rng.next();
    pos.set([x, 0, z, x, 0, z], i * 6);
    seed.set([phase, 0, phase, 1], i * 4);
  }
  const geom = new BufferGeometry();
  geom.setAttribute('position', new BufferAttribute(pos, 3));
  geom.setAttribute('aSeed', new BufferAttribute(seed, 2));
  const material = new ShaderMaterial({
    uniforms: { uTime: kitGlobals.uTime, uStrength: { value: 0 }, uDim: { value: 1 } },
    vertexShader: /* glsl */ `
      attribute vec2 aSeed;
      uniform float uTime;
      uniform float uStrength;
      varying float vAlpha;
      void main() {
        float H = ${RAIN_HEIGHT.toFixed(1)};
        float fall = mod(aSeed.x * H * 7.0 + uTime * 34.0, H) + aSeed.y * 1.5;
        vec3 p = position;
        p.y = H - 3.0 - fall;
        p.x += fall * 0.2;
        // Fewer streaks in a light rain; each one brighter at its head.
        vAlpha = step(fract(aSeed.x * 13.37), uStrength) * (0.5 - 0.38 * aSeed.y);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uDim;
      varying float vAlpha;
      void main() {
        if (vAlpha < 0.01) discard;
        gl_FragColor = vec4(vec3(0.78, 0.86, 1.0) * uDim, vAlpha);
      }`,
    transparent: true,
    depthWrite: false,
    blending: NormalBlending,
  });
  const lines = new LineSegments(geom, material);
  lines.frustumCulled = false;
  lines.renderOrder = 6;
  lines.visible = false;
  return lines;
}
