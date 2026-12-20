import { type BufferGeometry, Mesh, MeshDepthMaterial, MeshStandardMaterial, type WebGLProgramParametersWithUniforms } from 'three';

/**
 * The kit material: one lit material for every procedural building and prop.
 *
 * It reads two custom vertex attributes written by Geo:
 *   aSurf — surface type; selects procedural detail in the fragment shader
 *   aPart — part pivot + build order; drives the construction animation
 *
 * uBuild runs 0 → 1 while something is being built: parts grow out of their
 * base one after another. At 1 the animation code is skipped entirely.
 */

/** Uniforms shared by every kit material. Update once per frame. */
export const kitGlobals = {
  /** 0 by day, 1 at night: how strongly windows and doorways glow. */
  uGlow: { value: 0 },
  uTime: { value: 0 },
};

export interface KitMaterial {
  material: MeshStandardMaterial;
  depthMaterial: MeshDepthMaterial;
  /** Construction progress for everything drawn with this material. */
  uBuild: { value: number };
}

const VERTEX_PARS = /* glsl */ `
attribute vec4 aPart;
attribute float aSurf;
uniform float uBuild;
varying vec3 vKitWorld;
varying vec3 vKitNormal;
varying float vKitSurf;

float kitEaseOutBack(float t) {
  float c1 = 1.70158;
  float c3 = c1 + 1.0;
  float u = t - 1.0;
  return 1.0 + c3 * u * u * u + c1 * u * u;
}

vec3 kitBuild(vec3 p) {
  float order = aPart.w;
  if (order < 0.0 || uBuild >= 1.0) return p;
  float win = 0.22;
  float t = clamp((uBuild * (1.0 + win) - order) / win, 0.0, 1.0);
  if (t <= 0.0) return aPart.xyz;
  float sy = kitEaseOutBack(t);
  float sxz = mix(0.84, 1.0, smoothstep(0.0, 0.6, t));
  return aPart.xyz + (p - aPart.xyz) * vec3(sxz, sy, sxz);
}
`;

const VERTEX_DEPTH_PARS = /* glsl */ `
attribute vec4 aPart;
uniform float uBuild;
float kitEaseOutBack(float t) {
  float c1 = 1.70158;
  float c3 = c1 + 1.0;
  float u = t - 1.0;
  return 1.0 + c3 * u * u * u + c1 * u * u;
}
vec3 kitBuild(vec3 p) {
  float order = aPart.w;
  if (order < 0.0 || uBuild >= 1.0) return p;
  float win = 0.22;
  float t = clamp((uBuild * (1.0 + win) - order) / win, 0.0, 1.0);
  if (t <= 0.0) return aPart.xyz;
  float sy = kitEaseOutBack(t);
  float sxz = mix(0.84, 1.0, smoothstep(0.0, 0.6, t));
  return aPart.xyz + (p - aPart.xyz) * vec3(sxz, sy, sxz);
}
`;

const VERTEX_NORMAL = /* glsl */ `
{
  vec3 kitN = objectNormal;
  #ifdef USE_INSTANCING
    kitN = mat3(instanceMatrix) * kitN;
  #endif
  vKitNormal = normalize(mat3(modelMatrix) * kitN);
  vKitSurf = aSurf;
}
`;

const VERTEX_WORLD = /* glsl */ `
{
  vec4 kitWp = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    kitWp = instanceMatrix * kitWp;
  #endif
  vKitWorld = (modelMatrix * kitWp).xyz;
}
`;

const FRAGMENT_PARS = /* glsl */ `
uniform float uGlow;
uniform float uTime;
varying vec3 vKitWorld;
varying vec3 vKitNormal;
varying float vKitSurf;

float kitHash(vec3 p) {
  p = fract(p * 0.3183099 + 0.1);
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}

float kitNoise(vec3 x) {
  vec3 i = floor(x);
  vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(kitHash(i), kitHash(i + vec3(1, 0, 0)), f.x), mix(kitHash(i + vec3(0, 1, 0)), kitHash(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(kitHash(i + vec3(0, 0, 1)), kitHash(i + vec3(1, 0, 1)), f.x), mix(kitHash(i + vec3(0, 1, 1)), kitHash(i + vec3(1, 1, 1)), f.x), f.y),
    f.z);
}

// Mortar lines for coursed masonry. Returns 0 on a joint, 1 inside a brick,
// and writes a per-brick random value.
float kitCourses(vec3 wp, vec3 an, float courseH, float brickL, out float perBrick) {
  float along = an.x > an.z ? wp.z : wp.x;
  float row = wp.y / courseH;
  float stagger = mod(floor(row), 2.0) * 0.5;
  float col = along / brickL + stagger;
  float jy = smoothstep(0.40, 0.5, abs(fract(row) - 0.5));
  float jx = smoothstep(0.44, 0.5, abs(fract(col) - 0.5));
  perBrick = kitHash(vec3(floor(row), floor(col), 7.0));
  return 1.0 - max(jy, jx);
}
`;

const FRAGMENT_COLOR = /* glsl */ `
{
  int kitSurf = int(vKitSurf + 0.5);
  vec3 wp = vKitWorld;
  vec3 an = abs(vKitNormal);
  float wallish = 1.0 - smoothstep(0.45, 0.85, an.y);
  float mottle = kitNoise(wp * 0.7) * 0.6 + kitNoise(wp * 2.9) * 0.4;
  float grain = kitNoise(wp * 13.0);
  float k = 1.0;

  if (kitSurf == 1) {
    // Mudbrick: soft courses, slight per-brick tone, weathering blotches.
    float perBrick;
    float body = kitCourses(wp, an, 0.17, 0.44, perBrick);
    k *= 1.0 - wallish * 0.15 * (1.0 - body);
    k *= 1.0 + wallish * (perBrick - 0.5) * 0.09;
    k *= 0.87 + 0.26 * mottle;
    k *= 0.96 + 0.08 * grain;
  } else if (kitSurf == 2) {
    // Reed and thatch: fine vertical streaks.
    float streak = kitNoise(vec3(wp.x * 9.0, wp.y * 1.1, wp.z * 9.0));
    float bands = kitNoise(vec3(wp.x * 0.8, wp.y * 5.0, wp.z * 0.8));
    k *= 0.78 + 0.34 * streak;
    k *= 0.93 + 0.14 * bands;
  } else if (kitSurf == 3) {
    // Timber.
    float g = kitNoise(wp * vec3(5.0, 5.0, 5.0)) * 0.5 + grain * 0.5;
    k *= 0.84 + 0.30 * g;
  } else if (kitSurf == 5) {
    // Cloth.
    k *= 0.93 + 0.12 * grain;
  } else if (kitSurf == 6) {
    // Plaster: broad stains, faint streaks running down the wall.
    float streak = kitNoise(vec3(wp.x * 3.5, wp.y * 0.45, wp.z * 3.5));
    k *= 0.90 + 0.14 * mottle;
    k *= 1.0 - wallish * 0.08 * streak;
  } else if (kitSurf == 7 || kitSurf == 9) {
    // Dressed stone and glazed brick: larger, crisper blocks.
    float perBrick;
    float body = kitCourses(wp, an, kitSurf == 7 ? 0.34 : 0.22, kitSurf == 7 ? 0.8 : 0.5, perBrick);
    k *= 1.0 - wallish * 0.20 * (1.0 - body);
    k *= 1.0 + wallish * (perBrick - 0.5) * (kitSurf == 7 ? 0.10 : 0.16);
    k *= 0.93 + 0.12 * mottle;
  } else if (kitSurf == 0) {
    k *= 0.90 + 0.18 * mottle;
    k *= 0.97 + 0.06 * grain;
  }

  diffuseColor.rgb *= k;
  if (kitSurf == 4) diffuseColor.rgb = mix(vec3(0.035, 0.024, 0.018), diffuseColor.rgb * 0.25, uGlow);
  if (kitSurf == 8) diffuseColor.rgb *= 0.4;
}
`;

const FRAGMENT_ROUGHNESS = /* glsl */ `
{
  int kitSurf = int(vKitSurf + 0.5);
  if (kitSurf == 9) roughnessFactor = 0.32;
  else if (kitSurf == 5) roughnessFactor = 0.95;
}
`;

const FRAGMENT_EMISSIVE = /* glsl */ `
{
  int kitSurf = int(vKitSurf + 0.5);
  if (kitSurf == 4) {
    totalEmissiveRadiance += vColor.rgb * uGlow * 2.6;
  } else if (kitSurf == 8) {
    float flicker = 0.78 + 0.22 * sin(uTime * 11.0 + vKitWorld.x * 5.0) * sin(uTime * 7.3 + vKitWorld.z * 3.0);
    totalEmissiveRadiance += vColor.rgb * (1.3 + 1.8 * uGlow) * flicker;
  }
}
`;

function inject(source: string, anchor: string, code: string, where: 'before' | 'after'): string {
  if (!source.includes(anchor)) throw new Error(`kit material: shader anchor not found: ${anchor}`);
  return source.replace(anchor, where === 'after' ? `${anchor}\n${code}` : `${code}\n${anchor}`);
}

/**
 * Create a kit material. Static scenery can share one; anything that is being
 * built needs its own so it has its own uBuild.
 */
export function createKitMaterial(): KitMaterial {
  const uBuild = { value: 1 };

  const material = new MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0 });
  material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms) => {
    shader.uniforms.uBuild = uBuild;
    shader.uniforms.uGlow = kitGlobals.uGlow;
    shader.uniforms.uTime = kitGlobals.uTime;

    let vs = shader.vertexShader;
    vs = inject(vs, '#include <common>', VERTEX_PARS, 'after');
    vs = inject(vs, '#include <defaultnormal_vertex>', VERTEX_NORMAL, 'after');
    vs = inject(vs, '#include <begin_vertex>', 'transformed = kitBuild(transformed);', 'after');
    vs = inject(vs, '#include <project_vertex>', VERTEX_WORLD, 'after');
    shader.vertexShader = vs;

    let fs = shader.fragmentShader;
    fs = inject(fs, '#include <common>', FRAGMENT_PARS, 'after');
    fs = inject(fs, '#include <color_fragment>', FRAGMENT_COLOR, 'after');
    fs = inject(fs, '#include <roughnessmap_fragment>', FRAGMENT_ROUGHNESS, 'after');
    fs = inject(fs, '#include <emissivemap_fragment>', FRAGMENT_EMISSIVE, 'after');
    shader.fragmentShader = fs;
  };
  material.customProgramCacheKey = () => 'epoch-kit';

  // Shadows must follow the construction animation too, so the depth pass
  // gets the same vertex code.
  const depthMaterial = new MeshDepthMaterial();
  depthMaterial.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms) => {
    shader.uniforms.uBuild = uBuild;
    let vs = shader.vertexShader;
    vs = inject(vs, '#include <common>', VERTEX_DEPTH_PARS, 'after');
    vs = inject(vs, '#include <begin_vertex>', 'transformed = kitBuild(transformed);', 'after');
    shader.vertexShader = vs;
  };
  depthMaterial.customProgramCacheKey = () => 'epoch-kit-depth';

  return { material, depthMaterial, uBuild };
}

let shared: KitMaterial | null = null;

/** The material for finished, static scenery. */
export function staticKitMaterial(): KitMaterial {
  shared ??= createKitMaterial();
  return shared;
}

/** A shadow-casting mesh drawn with a kit material. */
export function kitMesh(geometry: BufferGeometry, km: KitMaterial = staticKitMaterial()): Mesh {
  const mesh = new Mesh(geometry, km.material);
  mesh.customDepthMaterial = km.depthMaterial;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}
