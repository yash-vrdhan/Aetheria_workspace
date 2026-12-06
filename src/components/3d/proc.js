// Small procedural helpers shared by the 3D realms (no assets, fully offline).
import * as THREE from 'three';

/** Deterministic PRNG so every visit builds the same landscape. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const hash2 = (ix, iy) => {
  let h = (ix * 374761393 + iy * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const fade = (t) => t * t * (3 - 2 * t);

/** 2D value noise in [0,1]. */
export function noise2(x, y) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = fade(x - ix);
  const fy = fade(y - iy);
  const a = hash2(ix, iy);
  const b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1);
  const d = hash2(ix + 1, iy + 1);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}

/** Fractal noise, roughly in [-0.5, 0.5]. */
export function fbm(x, y, octaves = 4) {
  let sum = 0;
  let amp = 0.5;
  let f = 1;
  for (let i = 0; i < octaves; i++) {
    sum += (noise2(x * f, y * f) - 0.5) * amp;
    amp *= 0.5;
    f *= 2.03;
  }
  return sum;
}

export const smoothstep = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
export const lerp = (a, b, t) => a + (b - a) * t;

/** Where the sun is for the user's local clock. night/day are 0..1, warm peaks at dawn/dusk. */
export function dayPhase(date = new Date()) {
  const hour = date.getHours() + date.getMinutes() / 60;
  const sun = Math.sin(((hour - 6) / 12) * Math.PI); // 0 at 06:00 and 18:00, 1 at noon
  const day = smoothstep(-0.12, 0.4, sun);
  const warm = Math.exp(-Math.pow(sun / 0.28, 2));
  return { hour, sun, day, night: 1 - day, warm };
}

/** Paint a BufferGeometry with a vertex-color callback (x, y, z, normalY) -> THREE.Color. */
export function paintGeometry(geo, fn) {
  const pos = geo.attributes.position;
  const nor = geo.attributes.normal;
  const col = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    fn(c, pos.getX(i), pos.getY(i), pos.getZ(i), nor ? nor.getY(i) : 0);
    col[i * 3] = c.r;
    col[i * 3 + 1] = c.g;
    col[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return geo;
}

/**
 * Low-poly pine: trunk + three stacked cones merged into one geometry with baked
 * vertex colors (dark at the base, lighter at the tips). Height ~ 1 unit * scale.
 */
export function makePineGeometry(mergeGeometries, { foliage = '#2a7a55', tip = '#4fbf8a', trunk = '#4a3326' } = {}) {
  const parts = [];
  const trunkGeo = new THREE.CylinderGeometry(0.07, 0.11, 0.5, 6).toNonIndexed();
  trunkGeo.translate(0, 0.25, 0);
  paintGeometry(trunkGeo, (c) => c.set(trunk));
  parts.push(trunkGeo);
  const tiers = [
    { r: 0.55, h: 0.62, y: 0.38 },
    { r: 0.42, h: 0.55, y: 0.72 },
    { r: 0.28, h: 0.5, y: 1.04 },
  ];
  const base = new THREE.Color(foliage);
  const top = new THREE.Color(tip);
  tiers.forEach((t, i) => {
    const g = new THREE.ConeGeometry(t.r, t.h, 7, 1).toNonIndexed();
    g.translate(0, t.y + t.h / 2, 0);
    paintGeometry(g, (c, x, y) => {
      const k = Math.min(1, Math.max(0, (y - t.y) / t.h));
      c.copy(base).lerp(top, k * 0.7 + i * 0.08);
      c.multiplyScalar(0.55 + 0.45 * k); // baked ambient occlusion toward the skirt
    });
    parts.push(g);
  });
  const merged = mergeGeometries(parts);
  parts.forEach((p) => p.dispose());
  merged.computeVertexNormals();
  return merged;
}

/**
 * Patch a standard material so instances sway in the wind. Sway grows with local
 * height squared so trunks stay planted and tips move. Shared uniforms object:
 * { uTime: {value}, uWind: {value} } is updated by the realm each frame.
 */
export function patchSway(material, uniforms, amount = 0.05) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.uniforms.uWind = uniforms.uWind;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;\nuniform float uWind;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        {
          vec4 iw = vec4(0.0, 0.0, 0.0, 1.0);
          #ifdef USE_INSTANCING
            iw = instanceMatrix * iw;
          #endif
          float h = max(position.y, 0.0);
          float ph = uTime * 1.3 + iw.x * 0.17 + iw.z * 0.11;
          float gust = sin(uTime * 0.45 + iw.x * 0.05) * 0.5 + 0.5;
          float s = (sin(ph) * 0.6 + sin(ph * 2.3 + 1.7) * 0.4) * (0.5 + gust) * uWind;
          transformed.x += s * h * h * ${amount.toFixed(3)};
          transformed.z += cos(ph * 0.9) * h * h * ${(amount * 0.6).toFixed(3)} * uWind;
        }`,
      );
  };
  material.customProgramCacheKey = () => `sway-${amount}`;
  return material;
}

/** Shared GLSL: tone mapping + sRGB conversion so custom shaders also look right without the composer. */
export const GLSL_OUT = '#include <tonemapping_fragment>\n#include <colorspace_fragment>';

/** Shared GLSL value-noise helpers. */
export const GLSL_NOISE = /* glsl */ `
  float hash21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float vnoise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash21(i), hash21(i + vec2(1, 0)), f.x), mix(hash21(i + vec2(0, 1)), hash21(i + vec2(1, 1)), f.x), f.y);
  }
  float fbm(vec2 p) {
    float s = 0.0, a = 0.5;
    for (int i = 0; i < 4; i++) { s += vnoise(p) * a; p = p * 2.03 + 11.7; a *= 0.5; }
    return s;
  }
`;
