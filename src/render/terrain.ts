import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Group, Mesh, MeshStandardMaterial, type WebGLProgramParametersWithUniforms } from 'three';
import { fbm2, smoothstep } from '../core/noise';
import { Geo } from '../kit/geo';
import type { GroundLook } from '../kit/kit';
import { kitGlobals, kitMesh } from '../kit/material';
import { Pal } from '../kit/palette';

/** What the terrain builder needs to know about a piece of ground. A MapDef is one. */
export interface Ground {
  slab: { x0: number; x1: number; z0: number; z1: number; floor: number };
  waterY: number;
  heightAt(x: number, z: number): number;
  /** Distance from the water's edge: negative in the water. */
  waterDistance(x: number, z: number): number;
  /** 1 inside the built-up area, falling to 0 outside it. */
  townMask(x: number, z: number): number;
  /** Distance to the nearest road as a fraction of its half width (<1 = on it). */
  roadness(x: number, z: number): number;
  /** 0–1: how strongly the ground is tilled soil. */
  soil(x: number, z: number): number;
  /** 0–1: how strongly the ground is dug clay. */
  clay?(x: number, z: number): number;
}

const STEP = 0.5;

/** The river valley's colours: what the ground wears when no kit says otherwise. */
const VALLEY: GroundLook = {
  earth: Pal.earth, sand: Pal.sand, soil: Pal.soil, dryGrass: Pal.dryGrass, rock: Pal.limestone, grass: Pal.grass,
  wet: Pal.wetSoil, bed: Pal.riverBed, path: Pal.path,
  strata: [Pal.strataTop, Pal.strataMid, Pal.strataTop, Pal.strataLow],
  waterShallow: Pal.waterShallow, waterDeep: Pal.waterDeep,
};

/** The ground: a height-field slab with cut earth sides, like a museum diorama. */
export function buildTerrain(ground: Ground, look: GroundLook = VALLEY): Group {
  const SLAB = ground.slab;
  const group = new Group();
  const nx = Math.round((SLAB.x1 - SLAB.x0) / STEP) + 1;
  const nz = Math.round((SLAB.z1 - SLAB.z0) / STEP) + 1;

  const pos = new Float32Array(nx * nz * 3);
  const col = new Float32Array(nx * nz * 3);
  const c = new Color();
  for (let iz = 0; iz < nz; iz++) {
    for (let ix = 0; ix < nx; ix++) {
      const x = SLAB.x0 + ix * STEP, z = SLAB.z0 + iz * STEP;
      const h = ground.heightAt(x, z);
      const i = (iz * nx + ix) * 3;
      pos[i] = x;
      pos[i + 1] = h;
      pos[i + 2] = z;
      groundColor(ground, look, x, z, h, c);
      col[i] = c.r;
      col[i + 1] = c.g;
      col[i + 2] = c.b;
    }
  }
  const index: number[] = [];
  for (let iz = 0; iz < nz - 1; iz++) {
    for (let ix = 0; ix < nx - 1; ix++) {
      const a = iz * nx + ix, b = a + 1, d = a + nx, e = d + 1;
      index.push(a, d, b, b, d, e);
    }
  }
  const geom = new BufferGeometry();
  geom.setAttribute('position', new Float32BufferAttribute(pos, 3));
  geom.setAttribute('color', new Float32BufferAttribute(col, 3));
  geom.setIndex(index);
  geom.computeVertexNormals();
  const surface = kitMesh(geom);
  surface.castShadow = false;
  group.add(surface);

  group.add(buildSkirt(ground, look));
  return group;
}

/** Colour of the ground at a point. */
function groundColor(ground: Ground, look: GroundLook, x: number, z: number, h: number, out: Color): void {
  const WATER_Y = ground.waterY;
  const town = ground.townMask(x, z);
  const n1 = fbm2(x * 0.11, z * 0.11, 3, 11);
  const n2 = fbm2(x * 0.045 + 40, z * 0.045 + 7, 3, 17);
  const fine = fbm2(x * 0.9, z * 0.9, 2, 29);

  out.copy(look.earth).lerp(look.sand, n1 * 0.85);
  out.lerp(look.soil, smoothstep(0.55, 0.8, fbm2(x * 0.2 + 3, z * 0.2, 2, 47)) * 0.18);
  // Dry grass in drifts, thicker away from the trodden town.
  const grass = smoothstep(0.46, 0.7, n2) * (1 - 0.65 * town);
  out.lerp(look.dryGrass, grass * 0.7);
  // Northern hills bleach toward limestone.
  out.lerp(look.rock, smoothstep(1.2, 3.2, h) * 0.45);

  // The river bank greens up, then turns to wet mud and bed.
  const d = ground.waterDistance(x, z);
  const lush = smoothstep(6.0, 1.4, d);
  out.lerp(look.grass, lush * (0.55 + 0.3 * n1));
  out.lerp(look.wet, smoothstep(0.35, -0.15, h - WATER_Y) * 0.8);
  out.lerp(look.bed, smoothstep(-0.1, -0.9, h - WATER_Y));

  // Bare rock on anything steep: a cliff, the face of a terrace.
  if (look.cliff) {
    const e = 0.4;
    const slope = Math.hypot(ground.heightAt(x + e, z) - ground.heightAt(x - e, z), ground.heightAt(x, z + e) - ground.heightAt(x, z - e)) / (2 * e);
    out.lerp(look.cliff, smoothstep(0.45, 1.1, slope) * (0.75 + 0.25 * n1) * smoothstep(-0.1, 0.4, h - WATER_Y));
  }

  // Tilled soil under the fields, and dug clay by the pits.
  const soil = ground.soil(x, z);
  if (soil > 0) out.lerp(look.soil, soil);
  const clay = ground.clay ? ground.clay(x, z) : 0;
  if (clay > 0) out.lerp(look.dug ?? look.wet, (look.dug ? 0.7 : 0.5) * clay * (0.7 + 0.6 * n1));

  // Paths: paler, packed earth with soft edges.
  const r = ground.roadness(x, z);
  out.lerp(look.path, (1 - smoothstep(0.5, 1.2, r)) * 0.95);
  // A darker verge where feet stop and weeds begin.
  out.multiplyScalar(1 - 0.1 * smoothstep(0.9, 1.25, r) * (1 - smoothstep(1.25, 2.0, r)));

  out.multiplyScalar(0.93 + 0.14 * fine);
}

/** The cut sides of the slab, in bands like soil strata. */
function buildSkirt(ground: Ground, look: GroundLook): Mesh {
  const SLAB = ground.slab;
  const heightAt = (x: number, z: number): number => ground.heightAt(x, z);
  const g = new Geo();
  const bands: [number, Color][] = [[-1.1, look.strata[0]], [-2.6, look.strata[1]], [-4.4, look.strata[2]], [SLAB.floor, look.strata[3]]];

  const side = (ax: number, az: number, bx: number, bz: number, outX: number, outZ: number): void => {
    const len = Math.hypot(bx - ax, bz - az);
    const n = Math.round(len / STEP);
    for (let i = 0; i < n; i++) {
      const x0 = ax + ((bx - ax) * i) / n, z0 = az + ((bz - az) * i) / n;
      const x1 = ax + ((bx - ax) * (i + 1)) / n, z1 = az + ((bz - az) * (i + 1)) / n;
      let top0 = heightAt(x0, z0), top1 = heightAt(x1, z1);
      for (const [depth, colour] of bands) {
        const lo0 = Math.min(top0 - 0.02, depth), lo1 = Math.min(top1 - 0.02, depth);
        // Order the corners so the face looks outward.
        const a: [number, number, number] = [x0, lo0, z0], b: [number, number, number] = [x1, lo1, z1];
        const cTop1: [number, number, number] = [x1, top1, z1], cTop0: [number, number, number] = [x0, top0, z0];
        const nxz = (z1 - z0) * 1 * outX + -(x1 - x0) * outZ; // sign of (edge × up) · outward
        if (nxz > 0) g.quad(b, a, cTop0, cTop1, colour);
        else g.quad(a, b, cTop1, cTop0, colour);
        top0 = lo0;
        top1 = lo1;
      }
    }
  };
  side(SLAB.x0, SLAB.z1, SLAB.x1, SLAB.z1, 0, 1);
  side(SLAB.x1, SLAB.z1, SLAB.x1, SLAB.z0, 1, 0);
  side(SLAB.x1, SLAB.z0, SLAB.x0, SLAB.z0, 0, -1);
  side(SLAB.x0, SLAB.z0, SLAB.x0, SLAB.z1, -1, 0);

  const mesh = kitMesh(g.build());
  mesh.castShadow = false;
  return mesh;
}

/** The river: a translucent surface tinted by depth, with drifting ripples. */
export function buildWater(ground: Ground, look: GroundLook = VALLEY): Mesh {
  const SLAB = ground.slab, WATER_Y = ground.waterY;
  const heightAt = (x: number, z: number): number => ground.heightAt(x, z);
  const step = 1.0;
  const nx = Math.round((SLAB.x1 - SLAB.x0) / step);
  const nz = Math.round((SLAB.z1 - SLAB.z0) / step);
  const pos: number[] = [], col: number[] = [];
  const inset = 0.02;
  const shallow = look.waterShallow, deep = look.waterDeep;

  const vertex = (x: number, z: number): void => {
    const depth = WATER_Y - heightAt(x, z);
    const t = smoothstep(0.0, 1.15, depth);
    pos.push(x, WATER_Y, z);
    col.push(shallow.r + (deep.r - shallow.r) * t, shallow.g + (deep.g - shallow.g) * t, shallow.b + (deep.b - shallow.b) * t, 0.5 + 0.4 * t);
  };

  for (let iz = 0; iz < nz; iz++) {
    for (let ix = 0; ix < nx; ix++) {
      let x0 = SLAB.x0 + ix * step, x1 = x0 + step;
      let z0 = SLAB.z0 + iz * step, z1 = z0 + step;
      const wet = heightAt(x0, z0) < WATER_Y || heightAt(x1, z0) < WATER_Y || heightAt(x0, z1) < WATER_Y || heightAt(x1, z1) < WATER_Y;
      if (!wet) continue;
      if (ix === 0) x0 += inset;
      if (ix === nx - 1) x1 -= inset;
      if (iz === 0) z0 += inset;
      if (iz === nz - 1) z1 -= inset;
      vertex(x0, z0); vertex(x0, z1); vertex(x1, z0);
      vertex(x1, z0); vertex(x0, z1); vertex(x1, z1);
    }
  }

  // Where the river meets the slab edge, close the cut with a vertical face.
  const wall = (x: number, za: number, zb: number): void => {
    const ha = heightAt(x, za), hb = heightAt(x, zb);
    if (ha >= WATER_Y && hb >= WATER_Y) return;
    const xi = x < 0 ? x + inset : x - inset;
    const push = (y: number, z: number): void => {
      pos.push(xi, y, z);
      col.push(deep.r, deep.g, deep.b, 0.86);
    };
    const ya = Math.min(WATER_Y, ha), yb = Math.min(WATER_Y, hb);
    push(WATER_Y, za); push(ya, za); push(WATER_Y, zb);
    push(WATER_Y, zb); push(ya, za); push(yb, zb);
  };
  for (let iz = 0; iz < nz * 2; iz++) {
    const za = SLAB.z0 + iz * 0.5, zb = za + 0.5;
    wall(SLAB.x0, za, zb);
    wall(SLAB.x1, za, zb);
  }
  // A sea meets the north and south edges too, where a river never does.
  const wallZ = (z: number, xa: number, xb: number): void => {
    const ha = heightAt(xa, z), hb = heightAt(xb, z);
    if (ha >= WATER_Y && hb >= WATER_Y) return;
    const zi = z < 0 ? z + inset : z - inset;
    const push = (y: number, x: number): void => {
      pos.push(x, y, zi);
      col.push(deep.r, deep.g, deep.b, 0.86);
    };
    const ya = Math.min(WATER_Y, ha), yb = Math.min(WATER_Y, hb);
    push(WATER_Y, xa); push(ya, xa); push(WATER_Y, xb);
    push(WATER_Y, xb); push(ya, xa); push(yb, xb);
  };
  for (let ix = 0; ix < nx * 2; ix++) {
    const xa = SLAB.x0 + ix * 0.5, xb = xa + 0.5;
    wallZ(SLAB.z0, xa, xb);
    wallZ(SLAB.z1, xa, xb);
  }

  const geom = new BufferGeometry();
  geom.setAttribute('position', new Float32BufferAttribute(pos, 3));
  geom.setAttribute('color', new Float32BufferAttribute(col, 4));
  geom.computeVertexNormals();

  const material = new MeshStandardMaterial({ vertexColors: true, transparent: true, roughness: 0.16, metalness: 0, side: DoubleSide, depthWrite: false });
  material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms) => {
    shader.uniforms.uTime = kitGlobals.uTime;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWaterWorld;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvWaterWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;\nvarying vec3 vWaterWorld;')
      .replace(
        '#include <color_fragment>',
        /* glsl */ `#include <color_fragment>
        {
          vec2 p = vWaterWorld.xz;
          // Slow bands of lighter water drifting downstream.
          float flow = sin(p.x * 0.7 - uTime * 0.55 + sin(p.y * 0.9 + uTime * 0.2) * 1.6);
          diffuseColor.rgb *= 0.94 + 0.07 * flow;
          // A pale lip where the water thins out at the bank.
          float shore = 1.0 - smoothstep(0.52, 0.66, diffuseColor.a);
          float lap = 0.5 + 0.5 * sin(p.x * 3.1 + p.y * 2.3 + uTime * 1.7);
          diffuseColor.rgb += shore * 0.10 * lap;
        }`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        /* glsl */ `#include <normal_fragment_maps>
        {
          vec2 p = vWaterWorld.xz;
          float a = sin(p.x * 1.9 + uTime * 1.2 + sin(p.y * 1.4 + uTime * 0.8));
          float b = sin(p.y * 2.6 - uTime * 1.0 + sin(p.x * 2.1 - uTime * 0.6));
          float c2 = sin((p.x + p.y) * 5.3 + uTime * 2.1);
          vec3 bump = vec3(a * 0.05 + c2 * 0.018, 0.0, b * 0.05 - c2 * 0.018);
          normal = normalize(normal + (viewMatrix * vec4(bump, 0.0)).xyz);
        }`,
      );
  };
  material.customProgramCacheKey = () => 'epoch-water';

  const mesh = new Mesh(geom, material);
  mesh.receiveShadow = true;
  mesh.renderOrder = 2;
  return mesh;
}
