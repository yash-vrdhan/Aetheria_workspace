import { useEffect, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { useSceneFx } from './sceneContext';

// Guards the bloom chain against NaN/Inf texels (they would smear into black screen-wide).
const SanitizeShader = {
  uniforms: { tDiffuse: { value: null } },
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    varying vec2 vUv;
    void main() {
      vec4 c = texture2D(tDiffuse, vUv);
      if (any(isnan(c)) || any(isinf(c))) c = vec4(0.0, 0.0, 0.0, 1.0);
      gl_FragColor = vec4(clamp(c.rgb, 0.0, 64.0), 1.0);
    }
  `,
};

// Vignette + subtle animated film grain in one pass.
const GradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uVignette: { value: 0.38 },
    uGrain: { value: 0.0175 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uTime, uVignette, uGrain;
    varying vec2 vUv;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main() {
      vec4 c = texture2D(tDiffuse, vUv);
      vec2 d = vUv - 0.5;
      float v = smoothstep(0.85, 0.2, length(d * vec2(1.0, 0.9)));
      c.rgb *= mix(1.0 - uVignette, 1.0, v);
      float g = hash(vUv * 1024.0 + fract(uTime) * 91.7) - 0.5;
      c.rgb += g * uGrain * (0.4 + 0.6 * (1.0 - dot(c.rgb, vec3(0.333))));
      gl_FragColor = c;
    }
  `,
};

/**
 * Takes over rendering (positive useFrame priority): RenderPass -> UnrealBloom ->
 * vignette/grain -> OutputPass (tone mapping + sRGB). Falls back to a plain render
 * when `enabled` is false (weak GPU).
 */
export default function PostFX({ enabled = true, strength = 0.5, radius = 0.6, threshold = 0.85 }) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  const dpr = useThree((s) => s.viewport.dpr);
  const fx = useSceneFx();

  const parts = useMemo(() => {
    const target = new THREE.WebGLRenderTarget(size.width, size.height, {
      type: THREE.HalfFloatType,
      samples: 4,
    });
    const composer = new EffectComposer(gl, target);
    const bloom = new UnrealBloomPass(new THREE.Vector2(size.width, size.height), strength, radius, threshold);
    const grade = new ShaderPass(GradeShader);
    composer.addPass(new RenderPass(scene, camera));
    composer.addPass(new ShaderPass(SanitizeShader));
    composer.addPass(bloom);
    composer.addPass(grade);
    composer.addPass(new OutputPass());
    return { composer, bloom, grade };
    // size/dpr changes are handled in the resize effect below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gl, scene, camera]);

  useEffect(() => {
    parts.composer.setPixelRatio(dpr);
    parts.composer.setSize(size.width, size.height);
  }, [parts, size.width, size.height, dpr]);

  useEffect(() => {
    parts.bloom.radius = radius;
    parts.bloom.threshold = threshold;
  }, [parts, radius, threshold]);

  useEffect(
    () => () => {
      parts.composer.passes.forEach((p) => p.dispose?.());
      parts.composer.renderTarget1.dispose();
      parts.composer.renderTarget2.dispose();
      parts.composer.dispose?.();
    },
    [parts],
  );

  useFrame((_, delta) => {
    if (!enabled || fx.low) {
      gl.render(scene, camera);
      return;
    }
    parts.bloom.strength = strength + fx.flash * 1.1;
    parts.grade.uniforms.uTime.value += delta;
    parts.composer.render(Math.min(delta, 0.1));
  }, 1);

  return null;
}
