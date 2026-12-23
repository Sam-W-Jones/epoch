import { Color, Vector2 } from 'three';

const FULLSCREEN_VERTEX = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

/**
 * Tilt-shift: a sharp band across the middle of the screen with the top and
 * bottom falling out of focus. This is what makes the city read as a
 * miniature. Runs on linear HDR colour, before tone mapping, so bright points
 * blur into proper highlights.
 */
export const TiltShiftShader = {
  name: 'TiltShiftShader',
  uniforms: {
    tDiffuse: { value: null },
    uResolution: { value: new Vector2(1, 1) },
    uFocus: { value: 0.5 },
    uBand: { value: 0.23 },
    uFalloff: { value: 0.4 },
    uMaxBlur: { value: 4.2 },
  },
  vertexShader: FULLSCREEN_VERTEX,
  fragmentShader: /* glsl */ `
uniform sampler2D tDiffuse;
uniform vec2 uResolution;
uniform float uFocus;
uniform float uBand;
uniform float uFalloff;
uniform float uMaxBlur;
varying vec2 vUv;

void main() {
  float d = abs(vUv.y - uFocus);
  float amount = smoothstep(uBand, uBand + uFalloff, d);
  float radius = amount * uMaxBlur * (uResolution.y / 1080.0);
  // Explicit LOD: the taps sit behind an early return, where implicit derivatives are undefined.
  vec4 base = textureLod(tDiffuse, vUv, 0.0);
  if (radius < 0.35) {
    gl_FragColor = base;
    return;
  }
  // Golden-angle disc: an even spread of taps with no visible pattern.
  vec3 sum = base.rgb;
  float total = 1.0;
  const float GOLDEN = 2.39996323;
  for (int i = 1; i <= 22; i++) {
    float fi = float(i);
    float r = sqrt(fi / 22.0) * radius;
    float a = fi * GOLDEN;
    vec2 offset = vec2(cos(a), sin(a)) * r / uResolution;
    sum += textureLod(tDiffuse, vUv + offset, 0.0).rgb;
    total += 1.0;
  }
  gl_FragColor = vec4(sum / total, base.a);
}
`,
};

/**
 * Final grade, applied to display-referred colour: gentle contrast curve,
 * warm shadows by day and cooler ones at night, vignette, and a trace of
 * grain to stop gradients banding.
 */
export const GradeShader = {
  name: 'GradeShader',
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uNight: { value: 0 },
    uVignette: { value: 0.34 },
    uSaturation: { value: 1.08 },
    uContrast: { value: 1.06 },
    uTint: { value: new Color(1, 1, 1) },
    uHaze: { value: new Color(0.7, 0.55, 0.35) },
    uHazeAmount: { value: 0 },
  },
  vertexShader: FULLSCREEN_VERTEX,
  fragmentShader: /* glsl */ `
uniform sampler2D tDiffuse;
uniform float uTime;
uniform float uNight;
uniform float uVignette;
uniform float uSaturation;
uniform float uContrast;
uniform vec3 uTint;
uniform vec3 uHaze;
uniform float uHazeAmount;
varying vec2 vUv;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
}

void main() {
  vec4 src = texture2D(tDiffuse, vUv);
  vec3 c = src.rgb;

  float luma = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(vec3(luma), c, uSaturation);
  c = (c - 0.5) * uContrast + 0.5;

  // Split tone: lift shadows toward warm umber by day, toward blue at night.
  vec3 shadowTint = mix(vec3(0.035, 0.012, -0.02), vec3(-0.015, 0.0, 0.04), uNight);
  c += shadowTint * (1.0 - smoothstep(0.0, 0.55, luma));

  // Weather: a cast over the whole picture, and dust or murk hanging in the air.
  c *= uTint;
  c = mix(c, uHaze * (0.45 + 0.75 * luma), uHazeAmount);

  vec2 q = vUv - 0.5;
  float vig = smoothstep(0.85, 0.25, length(q * vec2(1.0, 1.15)));
  c *= mix(1.0 - uVignette, 1.0, vig);

  c += (hash(vUv * 1000.0 + fract(uTime) * 100.0) - 0.5) * 0.012;
  gl_FragColor = vec4(clamp(c, 0.0, 1.0), src.a);
}
`,
};
