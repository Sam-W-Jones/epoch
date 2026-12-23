import {
  ACESFilmicToneMapping,
  CanvasTexture,
  Color,
  DirectionalLight,
  HalfFloatType,
  HemisphereLight,
  type InstancedMesh,
  type Light,
  type Material,
  MathUtils,
  type Mesh,
  OrthographicCamera,
  PCFShadowMap,
  Scene,
  type ShaderMaterial,
  SRGBColorSpace,
  type Texture,
  Vector2,
  Vector3,
  WebGLRenderTarget,
  WebGLRenderer,
} from 'three';
import { MapControls } from 'three/addons/controls/MapControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { kitGlobals } from '../kit/material';
import { GradeShader, TiltShiftShader } from './postShaders';

/** One row of the day/night table. Colours are sRGB hex. */
interface SkyKey {
  hour: number;
  sun: number;
  sunPower: number;
  sky: number;
  ground: number;
  ambient: number;
  top: number;
  bottom: number;
  glow: number;
  exposure: number;
}

const MOON = 0x9db6ff;
const SKY_KEYS: SkyKey[] = [
  { hour: 0, sun: MOON, sunPower: 1.25, sky: 0x3b4f8f, ground: 0x23223a, ambient: 1.55, top: 0x0a0f24, bottom: 0x1c2649, glow: 1, exposure: 1.05 },
  { hour: 4.8, sun: MOON, sunPower: 1.15, sky: 0x41538f, ground: 0x28253a, ambient: 1.55, top: 0x10162f, bottom: 0x2b2f55, glow: 1, exposure: 1.05 },
  { hour: 5.7, sun: MOON, sunPower: 0.15, sky: 0x6b719f, ground: 0x4a3f44, ambient: 1.6, top: 0x2c3566, bottom: 0xb9788a, glow: 0.85, exposure: 1.2 },
  { hour: 6.5, sun: 0xffa868, sunPower: 2.3, sky: 0x93a6cc, ground: 0x705c4a, ambient: 1.5, top: 0x5a70a6, bottom: 0xf3b88a, glow: 0.4, exposure: 1.2 },
  { hour: 8.5, sun: 0xffe0b8, sunPower: 3.0, sky: 0xbcd3f0, ground: 0x8f7758, ambient: 1.7, top: 0x79aad8, bottom: 0xe9dcc2, glow: 0, exposure: 1.0 },
  { hour: 12.5, sun: 0xfff3e0, sunPower: 3.5, sky: 0xcfe2f7, ground: 0x9d8563, ambient: 1.9, top: 0x6aa5db, bottom: 0xdde6e2, glow: 0, exposure: 1.0 },
  { hour: 16, sun: 0xffe2b6, sunPower: 3.3, sky: 0xc4d6ee, ground: 0x9c805b, ambient: 1.8, top: 0x76a6d4, bottom: 0xecdcbb, glow: 0, exposure: 1.0 },
  { hour: 18, sun: 0xffab66, sunPower: 3.0, sky: 0xa7b0d2, ground: 0x8a6448, ambient: 1.6, top: 0x6a7db3, bottom: 0xf6b47c, glow: 0.3, exposure: 1.15 },
  { hour: 19.1, sun: 0xff7646, sunPower: 2.0, sky: 0x7a7daa, ground: 0x4d3c42, ambient: 1.5, top: 0x3c4079, bottom: 0xdc7a5c, glow: 0.8, exposure: 1.3 },
  { hour: 19.7, sun: MOON, sunPower: 0.15, sky: 0x4d588f, ground: 0x2b2636, ambient: 1.6, top: 0x1c2350, bottom: 0x6f4f6c, glow: 1, exposure: 1.2 },
  { hour: 20.6, sun: MOON, sunPower: 1.15, sky: 0x3d5090, ground: 0x24233a, ambient: 1.55, top: 0x0e1430, bottom: 0x232b52, glow: 1, exposure: 1.05 },
  { hour: 24, sun: MOON, sunPower: 1.25, sky: 0x3b4f8f, ground: 0x23223a, ambient: 1.55, top: 0x0a0f24, bottom: 0x1c2649, glow: 1, exposure: 1.05 },
];

const SUNRISE = 5.7, SUNSET = 19.7;

export interface StageOptions {
  /** The point the opening camera looks at. */
  focus?: readonly [number, number, number];
  /** The screen-space extent (world units across and up) the opening view must hold. */
  fitWidth?: number;
  fitHeight?: number;
  /** Half the width of the square the sun's shadow covers. */
  shadowExtent?: number;
  minZoom?: number;
  /** Where the opening camera stands, in degrees: round from the south toward the east, and up from the ground. */
  azimuth?: number;
  elevation?: number;
}

/**
 * Stage — renderer, diorama camera, sun, sky and post-processing.
 * Everything visual that is not a model lives here.
 */
export class Stage {
  readonly renderer: WebGLRenderer;
  readonly scene = new Scene();
  readonly camera: OrthographicCamera;
  readonly controls: MapControls;
  readonly sun: DirectionalLight;
  readonly fill: DirectionalLight;
  readonly hemi: HemisphereLight;
  /** World units visible top-to-bottom at zoom 1. */
  readonly viewHeight = 64;
  /** Sun (or moon) direction, pointing from the scene toward the light. */
  readonly sunDir = new Vector3();
  /** Rough colour of ambient light, for tinting unlit effects such as smoke. */
  readonly ambientTint = new Color();
  /** Moves the picture for one frame without moving the camera: a jolt. In world units, across and up the screen. */
  readonly jolt = new Vector2();
  hour = 15.5;
  /**
   * How lit the windows and lamps are at this stage's hour, 0 by day to 1 at
   * night. The kit's glow uniform is shared by every stage, a battlefield's as
   * well as the city's, so each puts its own back before it draws.
   */
  private glowing = 0;

  get glow(): number {
    return this.glowing;
  }

  private composer: EffectComposer;
  private bloom: UnrealBloomPass;
  private tilt: ShaderPass;
  private grade: ShaderPass;
  private skyCanvas: HTMLCanvasElement;
  private skyTexture: CanvasTexture;
  private focus = new Vector3(0, 0, 3);
  private fitWidth = 112;
  private fitHeight = 78;
  private fitted = false;
  private size = new Vector2(1, 1);
  private pixelRatio = 1;

  /**
   * Let go of the canvas and everything drawn on it: every geometry, every
   * material (shadow materials too) and its textures, the lights' shadow maps,
   * the sky, the post-processing passes and the renderer. A material the
   * renderer has drawn keeps the renderer alive until it is disposed, and some
   * are shared at module level (the kit's static material), so all of them
   * go. A disposed material can still be drawn again by another renderer.
   */
  dispose(): void {
    this.controls.dispose();
    const freed = new Set<Material>();
    const free = (m: Material | Material[] | null | undefined): void => {
      for (const one of Array.isArray(m) ? m : m ? [m] : []) {
        if (freed.has(one)) continue;
        freed.add(one);
        disposeMaterial(one);
      }
    };
    this.scene.traverse((o) => {
      const mesh = o as Mesh;
      mesh.geometry?.dispose();
      free(mesh.material);
      free(mesh.customDepthMaterial);
      free(mesh.customDistanceMaterial);
      if ((o as InstancedMesh).isInstancedMesh) (o as InstancedMesh).dispose();
      if ((o as Light).isLight) (o as Light).dispose();
    });
    this.scene.background = null;
    this.skyTexture.dispose();
    for (const pass of this.composer.passes) pass.dispose();
    this.composer.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }

  constructor(canvas: HTMLCanvasElement, options: StageOptions = {}) {
    if (options.focus) this.focus.set(options.focus[0], options.focus[1], options.focus[2]);
    this.fitWidth = options.fitWidth ?? this.fitWidth;
    this.fitHeight = options.fitHeight ?? this.fitHeight;
    const extent = options.shadowExtent ?? 66;
    this.renderer = new WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;
    this.renderer.toneMapping = ACESFilmicToneMapping;
    this.renderer.outputColorSpace = SRGBColorSpace;

    this.camera = new OrthographicCamera(-1, 1, 1, -1, 1, 700);
    const az = MathUtils.degToRad(options.azimuth ?? 42), el = MathUtils.degToRad(options.elevation ?? 34);
    this.camera.position.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(260).add(this.focus);
    this.camera.lookAt(this.focus);

    this.controls = new MapControls(this.camera, canvas);
    this.controls.target.copy(this.focus);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.12;
    this.controls.screenSpacePanning = false;
    this.controls.minZoom = options.minZoom ?? 0.45;
    this.controls.maxZoom = 7;
    this.controls.zoomToCursor = true;
    this.controls.minPolarAngle = MathUtils.degToRad(30);
    this.controls.maxPolarAngle = MathUtils.degToRad(72);
    this.controls.zoomSpeed = 1.2;
    this.controls.update();

    this.hemi = new HemisphereLight(0xffffff, 0x888888, 1);
    this.scene.add(this.hemi);

    this.sun = new DirectionalLight(0xffffff, 3);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(4096, 4096);
    const sc = this.sun.shadow.camera;
    sc.left = -extent; sc.right = extent; sc.top = extent; sc.bottom = -extent; sc.near = 10; sc.far = 420;
    this.sun.shadow.bias = -0.0006;
    this.sun.shadow.normalBias = 0.05;
    this.sun.shadow.radius = 2.2;
    this.sun.target.position.set(this.focus.x - 2, 0, this.focus.z - 3);
    this.scene.add(this.sun, this.sun.target);

    // A weak shadowless light from the camera side keeps shaded faces readable.
    this.fill = new DirectionalLight(0xbfd4ff, 0.5);
    this.fill.position.set(60, 50, 40);
    this.scene.add(this.fill);

    this.skyCanvas = document.createElement('canvas');
    this.skyCanvas.width = 4;
    this.skyCanvas.height = 256;
    this.skyTexture = new CanvasTexture(this.skyCanvas);
    this.skyTexture.colorSpace = SRGBColorSpace;
    this.scene.background = this.skyTexture;

    const target = new WebGLRenderTarget(4, 4, { type: HalfFloatType, samples: 4 });
    this.composer = new EffectComposer(this.renderer, target);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloom = new UnrealBloomPass(new Vector2(4, 4), 0.2, 0.55, 1.15);
    this.composer.addPass(this.bloom);
    this.tilt = new ShaderPass(TiltShiftShader);
    this.composer.addPass(this.tilt);
    this.composer.addPass(new OutputPass());
    this.grade = new ShaderPass(GradeShader);
    this.composer.addPass(this.grade);

    this.setHour(this.hour);
  }

  /** Call when the canvas' displayed size changes. */
  resize(width: number, height: number): void {
    this.pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    this.size.set(width, height);
    this.renderer.setPixelRatio(this.pixelRatio);
    this.renderer.setSize(width, height, false);
    this.composer.setPixelRatio(this.pixelRatio);
    this.composer.setSize(width, height);
    const aspect = width / Math.max(1, height);
    const halfH = this.viewHeight / 2;
    this.camera.left = -halfH * aspect;
    this.camera.right = halfH * aspect;
    this.camera.top = halfH;
    this.camera.bottom = -halfH;
    if (!this.fitted) {
      // Open on a view that holds the whole diorama, whatever the window shape.
      this.fitted = true;
      this.camera.zoom = MathUtils.clamp(Math.min((this.viewHeight * aspect) / this.fitWidth, this.viewHeight / this.fitHeight), Math.min(0.5, this.controls.minZoom), 1.4);
    }
    this.camera.updateProjectionMatrix();
    (this.tilt.uniforms.uResolution as { value: Vector2 }).value.set(width * this.pixelRatio, height * this.pixelRatio);
  }

  /** Device pixels per world unit at the current zoom. Sizes point sprites. */
  get pixelsPerUnit(): number {
    return (this.size.y * this.pixelRatio * this.camera.zoom) / this.viewHeight;
  }

  /** Set the time of day, 0–24. */
  setHour(hour: number): void {
    this.hour = ((hour % 24) + 24) % 24;
    const h = this.hour;
    let i = 0;
    while (i < SKY_KEYS.length - 2 && h >= (SKY_KEYS[i + 1] as SkyKey).hour) i++;
    const a = SKY_KEYS[i] as SkyKey, b = SKY_KEYS[i + 1] as SkyKey;
    const t = MathUtils.clamp((h - a.hour) / (b.hour - a.hour), 0, 1);
    const mix = (x: number, y: number): Color => _c1.setHex(x).lerp(_c2.setHex(y), t);
    const num = (x: number, y: number): number => x + (y - x) * t;

    this.sun.color.copy(mix(a.sun, b.sun));
    this.sun.intensity = num(a.sunPower, b.sunPower);
    this.hemi.color.copy(mix(a.sky, b.sky));
    this.hemi.groundColor.copy(mix(a.ground, b.ground));
    this.hemi.intensity = num(a.ambient, b.ambient);
    this.fill.intensity = 0.28 * num(a.ambient, b.ambient);
    this.fill.color.copy(this.hemi.color);
    this.renderer.toneMappingExposure = num(a.exposure, b.exposure);
    this.glowing = num(a.glow, b.glow);
    kitGlobals.uGlow.value = this.glowing;
    this.ambientTint.copy(this.hemi.color).multiplyScalar(0.35 * this.hemi.intensity).add(_c1.copy(this.sun.color).multiplyScalar(0.12 * this.sun.intensity));

    // Sky gradient behind the diorama.
    const ctx = this.skyCanvas.getContext('2d') as CanvasRenderingContext2D;
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, `#${mix(a.top, b.top).getHexString()}`);
    grad.addColorStop(1, `#${mix(a.bottom, b.bottom).getHexString()}`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 4, 256);
    this.skyTexture.needsUpdate = true;

    // The light's path: east at dawn, high in the south at noon, west at dusk.
    const day = h >= SUNRISE && h < SUNSET;
    if (day) {
      const arc = ((h - SUNRISE) / (SUNSET - SUNRISE)) * Math.PI;
      const el = Math.max(0.3, Math.sin(arc)) * MathUtils.degToRad(60);
      this.sunDir.set(Math.cos(arc) * Math.cos(el), Math.sin(el), (0.28 + 0.82 * Math.sin(arc)) * Math.cos(el)).normalize();
    } else {
      const span = 24 - SUNSET + SUNRISE;
      const arc = (((h - SUNSET + 24) % 24) / span) * Math.PI;
      const el = (0.5 + 0.5 * Math.sin(arc)) * MathUtils.degToRad(52);
      this.sunDir.set(-0.75 * Math.cos(arc) * Math.cos(el) - 0.25, Math.sin(el), (0.45 + 0.3 * Math.sin(arc)) * Math.cos(el)).normalize();
    }
    this.sun.position.copy(this.sun.target.position).addScaledVector(this.sunDir, 180);

    const night = this.glowing;
    this.bloom.strength = 0.16 + 0.34 * night;
    (this.grade.uniforms.uNight as { value: number }).value = night;
  }

  /** The weather's cast over the picture: a tint, and a haze of the given colour and thickness (0–1). */
  setWeather(tint: Color, haze: Color, amount: number): void {
    (this.grade.uniforms.uTint as { value: Color }).value.copy(tint);
    (this.grade.uniforms.uHaze as { value: Color }).value.copy(haze);
    (this.grade.uniforms.uHazeAmount as { value: number }).value = amount;
  }

  render(timeSeconds: number): void {
    kitGlobals.uTime.value = timeSeconds;
    kitGlobals.uGlow.value = this.glowing;
    this.controls.update();
    (this.grade.uniforms.uTime as { value: number }).value = timeSeconds;
    if (this.jolt.x !== 0 || this.jolt.y !== 0) {
      // Slide the view sideways for this frame only, and put it back before the controls look again.
      const { left, right, top, bottom } = this.camera;
      this.camera.left = left + this.jolt.x;
      this.camera.right = right + this.jolt.x;
      this.camera.top = top + this.jolt.y;
      this.camera.bottom = bottom + this.jolt.y;
      this.camera.updateProjectionMatrix();
      this.composer.render();
      this.camera.left = left;
      this.camera.right = right;
      this.camera.top = top;
      this.camera.bottom = bottom;
      this.camera.updateProjectionMatrix();
      return;
    }
    this.composer.render();
  }
}

const _c1 = new Color(), _c2 = new Color();

/** Dispose a material and any texture it holds, as a property or in a uniform. */
function disposeMaterial(material: Material): void {
  for (const value of Object.values(material)) if ((value as Texture | null)?.isTexture) (value as Texture).dispose();
  const uniforms = (material as ShaderMaterial).uniforms;
  if (uniforms) for (const u of Object.values(uniforms)) if ((u?.value as Texture | null)?.isTexture) (u.value as Texture).dispose();
  material.dispose();
}
