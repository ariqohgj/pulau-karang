import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';

/**
 * Stylized Cartoon Post-Processing Pipeline for Pulau Karang:
 *  1. MSAA HalfFloat RenderPass (crisp anti-aliased HDR buffer)
 *  2. Selective UnrealBloomPass (high threshold in daylight so only lanterns, crystals,
 *     sparkles, sun glints & embers bloom softly — zero blown-out white walls!)
 *  3. OutputPass (ACESFilmic tone mapping + linear->sRGB)
 *  4. CozyColorGradeShader (perceptual stylized cartoon color grading: warm/cool split-tone,
 *     smart vibrance, subtle S-curve contrast, temperature/tint, gentle storybook vignette)
 */

export type GradeMood =
  | 'semi_day'
  | 'panas_day'
  | 'gugur_day'
  | 'hujan_day'
  | 'sunset'
  | 'night'
  | 'interior'
  | 'mine'
  | 'reef';

interface GradeSettings {
  bloomStrength: number;
  bloomRadius: number;
  bloomThreshold: number;
  vibrance: number;
  saturation: number;
  contrast: number;
  brightness: number;
  warmth: number;
  tint: number;
  vignette: number;
  shadowTint: [number, number, number];
  highlightTint: [number, number, number];
}

const GRADE_PRESETS: Record<GradeMood, GradeSettings> = {
  // Crisp sunny Coral Island / Animal Crossing spring day
  semi_day: {
    bloomStrength: 0.28,
    bloomRadius: 0.55,
    bloomThreshold: 0.96,
    vibrance: 0.16,
    saturation: 1.05,
    contrast: 1.045,
    brightness: 0.012,
    warmth: 0.025,
    tint: 0.008,
    vignette: 0.11,
    shadowTint: [0.96, 1.0, 1.04],
    highlightTint: [1.03, 1.01, 0.97],
  },
  // Radiant golden-turquoise high summer
  panas_day: {
    bloomStrength: 0.33,
    bloomRadius: 0.58,
    bloomThreshold: 0.95,
    vibrance: 0.2,
    saturation: 1.07,
    contrast: 1.06,
    brightness: 0.016,
    warmth: 0.04,
    tint: -0.005,
    vignette: 0.1,
    shadowTint: [0.94, 1.01, 1.05],
    highlightTint: [1.05, 1.02, 0.95],
  },
  // Cozy amber autumn honey glow
  gugur_day: {
    bloomStrength: 0.34,
    bloomRadius: 0.6,
    bloomThreshold: 0.92,
    vibrance: 0.18,
    saturation: 1.06,
    contrast: 1.055,
    brightness: 0.01,
    warmth: 0.075,
    tint: 0.015,
    vignette: 0.14,
    shadowTint: [0.98, 0.97, 1.03],
    highlightTint: [1.06, 1.0, 0.93],
  },
  // Soft Ghibli rainy coastal teal
  hujan_day: {
    bloomStrength: 0.35,
    bloomRadius: 0.62,
    bloomThreshold: 0.85,
    vibrance: 0.11,
    saturation: 0.98,
    contrast: 1.03,
    brightness: 0.005,
    warmth: -0.03,
    tint: 0.015,
    vignette: 0.15,
    shadowTint: [0.95, 1.0, 1.06],
    highlightTint: [1.0, 1.02, 1.03],
  },
  // Dreamy peach-apricot sunset with glowing warm streetlamps
  sunset: {
    bloomStrength: 0.46,
    bloomRadius: 0.65,
    bloomThreshold: 0.78,
    vibrance: 0.21,
    saturation: 1.08,
    contrast: 1.06,
    brightness: 0.01,
    warmth: 0.095,
    tint: 0.032,
    vignette: 0.16,
    shadowTint: [0.99, 0.94, 1.06],
    highlightTint: [1.08, 0.99, 0.9],
  },
  // Cozy sapphire starry night with dreamy amber lantern halos
  night: {
    bloomStrength: 0.56,
    bloomRadius: 0.68,
    bloomThreshold: 0.66,
    vibrance: 0.15,
    saturation: 1.05,
    contrast: 1.06,
    brightness: 0.015,
    warmth: -0.035,
    tint: 0.018,
    vignette: 0.2,
    shadowTint: [0.94, 0.97, 1.08],
    highlightTint: [1.07, 1.01, 0.92],
  },
  // Warm cottage & shop interior diorama
  interior: {
    bloomStrength: 0.34,
    bloomRadius: 0.56,
    bloomThreshold: 0.84,
    vibrance: 0.14,
    saturation: 1.04,
    contrast: 1.045,
    brightness: 0.014,
    warmth: 0.055,
    tint: 0.01,
    vignette: 0.18,
    shadowTint: [0.98, 0.97, 1.02],
    highlightTint: [1.05, 1.01, 0.95],
  },
  // Crystal cavern with popping cyan crystal & warm torch bloom
  mine: {
    bloomStrength: 0.62,
    bloomRadius: 0.64,
    bloomThreshold: 0.68,
    vibrance: 0.18,
    saturation: 1.06,
    contrast: 1.07,
    brightness: 0.016,
    warmth: -0.015,
    tint: 0.01,
    vignette: 0.22,
    shadowTint: [0.93, 0.97, 1.07],
    highlightTint: [1.04, 1.02, 0.98],
  },
  // Crystal sunlit turquoise underwater reef
  reef: {
    bloomStrength: 0.5,
    bloomRadius: 0.66,
    bloomThreshold: 0.74,
    vibrance: 0.22,
    saturation: 1.08,
    contrast: 1.05,
    brightness: 0.015,
    warmth: -0.045,
    tint: -0.012,
    vignette: 0.17,
    shadowTint: [0.9, 1.01, 1.08],
    highlightTint: [0.98, 1.05, 1.04],
  },
};

const CozyColorGradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    uVibrance: { value: 0.16 },
    uSaturation: { value: 1.05 },
    uContrast: { value: 1.045 },
    uBrightness: { value: 0.012 },
    uWarmth: { value: 0.025 },
    uTint: { value: 0.008 },
    uVignette: { value: 0.11 },
    uShadowTint: { value: new THREE.Vector3(0.96, 1.0, 1.04) },
    uHighlightTint: { value: new THREE.Vector3(1.03, 1.01, 0.97) },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uVibrance;
    uniform float uSaturation;
    uniform float uContrast;
    uniform float uBrightness;
    uniform float uWarmth;
    uniform float uTint;
    uniform float uVignette;
    uniform vec3 uShadowTint;
    uniform vec3 uHighlightTint;
    varying vec2 vUv;

    void main() {
      vec4 texel = texture2D(tDiffuse, vUv);
      vec3 col = texel.rgb;

      // 1. Subtle painterly split-tone (cool/aqua shadow harmony + warm sunlit highlights)
      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      float shadowMask = smoothstep(0.55, 0.05, luma);
      float highMask = smoothstep(0.42, 0.95, luma);
      col *= mix(vec3(1.0), uShadowTint, shadowMask * 0.65);
      col *= mix(vec3(1.0), uHighlightTint, highMask * 0.65);

      // 2. White-balance temperature & tint
      col.r += uWarmth * 0.24;
      col.b -= uWarmth * 0.22;
      col.g += uTint * 0.12;

      // 3. Smart cartoon vibrance (boosts muted hues without clipping vivid reds/skin tones)
      float maxC = max(col.r, max(col.g, col.b));
      float minC = min(col.r, min(col.g, col.b));
      float curSat = maxC - minC;
      float vibAmt = uVibrance * (1.0 - smoothstep(0.15, 0.85, curSat));
      float luma2 = dot(col, vec3(0.299, 0.587, 0.114));
      col = mix(vec3(luma2), col, uSaturation + vibAmt);

      // 4. Clean S-curve contrast & brightness lift (keeps cartoon diorama bright & punchy)
      col = (col - 0.5) * uContrast + 0.5 + uBrightness;
      vec3 sCurve = col * col * (3.0 - 2.0 * clamp(col, 0.0, 1.0));
      col = mix(col, sCurve, 0.08);

      // 5. Ultra-soft storybook vignette framing edges gently
      vec2 centered = (vUv - 0.5) * vec2(1.18, 1.0);
      float dist = dot(centered, centered);
      float vig = 1.0 - smoothstep(0.24, 0.88, dist) * uVignette;
      col *= vig;

      gl_FragColor = vec4(clamp(col, 0.0, 1.0), texel.a);
    }
  `,
};

export class PostProcessPipeline {
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private gradePass: ShaderPass | null = null;
  private targetMood: GradeMood = 'semi_day';
  private initializedMood = false;

  constructor(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera) {
    this.renderer = renderer;
    this.scene = scene;
    this.camera = camera;

    try {
      const w = Math.max(1, window.innerWidth);
      const h = Math.max(1, window.innerHeight);
      const isWebGL2 = renderer.capabilities.isWebGL2;

      const rt = new THREE.WebGLRenderTarget(w, h, {
        type: THREE.HalfFloatType,
        samples: isWebGL2 ? 4 : 0,
      });

      const composer = new EffectComposer(renderer, rt);
      composer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      composer.setSize(w, h);

      const renderPass = new RenderPass(scene, camera);
      const initPreset = GRADE_PRESETS.semi_day;
      const bloomPass = new UnrealBloomPass(
        new THREE.Vector2(w, h),
        initPreset.bloomStrength,
        initPreset.bloomRadius,
        initPreset.bloomThreshold
      );
      const outputPass = new OutputPass();
      const gradePass = new ShaderPass(CozyColorGradeShader);

      composer.addPass(renderPass);
      composer.addPass(bloomPass);
      composer.addPass(outputPass);
      composer.addPass(gradePass);

      this.composer = composer;
      this.bloomPass = bloomPass;
      this.gradePass = gradePass;
    } catch {
      this.composer = null;
    }
  }

  public setMood(mood: GradeMood, immediate = false): void {
    this.targetMood = mood;
    if (immediate || !this.initializedMood) {
      this.initializedMood = true;
      this.applySettings(GRADE_PRESETS[mood], 1.0);
    }
  }

  public update(dt: number): void {
    if (!this.bloomPass || !this.gradePass) return;
    const preset = GRADE_PRESETS[this.targetMood];
    const alpha = Math.min(1, dt * 3.5);
    this.applySettings(preset, alpha);
  }

  private applySettings(p: GradeSettings, alpha: number): void {
    if (!this.bloomPass || !this.gradePass) return;
    const u = this.gradePass.uniforms;
    this.bloomPass.strength = THREE.MathUtils.lerp(this.bloomPass.strength, p.bloomStrength, alpha);
    this.bloomPass.radius = THREE.MathUtils.lerp(this.bloomPass.radius, p.bloomRadius, alpha);
    this.bloomPass.threshold = THREE.MathUtils.lerp(this.bloomPass.threshold, p.bloomThreshold, alpha);

    u.uVibrance.value = THREE.MathUtils.lerp(u.uVibrance.value, p.vibrance, alpha);
    u.uSaturation.value = THREE.MathUtils.lerp(u.uSaturation.value, p.saturation, alpha);
    u.uContrast.value = THREE.MathUtils.lerp(u.uContrast.value, p.contrast, alpha);
    u.uBrightness.value = THREE.MathUtils.lerp(u.uBrightness.value, p.brightness, alpha);
    u.uWarmth.value = THREE.MathUtils.lerp(u.uWarmth.value, p.warmth, alpha);
    u.uTint.value = THREE.MathUtils.lerp(u.uTint.value, p.tint, alpha);
    u.uVignette.value = THREE.MathUtils.lerp(u.uVignette.value, p.vignette, alpha);

    const sh = u.uShadowTint.value as THREE.Vector3;
    sh.lerp(new THREE.Vector3(p.shadowTint[0], p.shadowTint[1], p.shadowTint[2]), alpha);
    const hi = u.uHighlightTint.value as THREE.Vector3;
    hi.lerp(new THREE.Vector3(p.highlightTint[0], p.highlightTint[1], p.highlightTint[2]), alpha);
  }

  public setSize(width: number, height: number): void {
    if (!this.composer || !this.bloomPass) return;
    this.composer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.composer.setSize(width, height);
    this.bloomPass.setSize(width, height);
  }

  public render(): void {
    if (this.composer) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }
}
