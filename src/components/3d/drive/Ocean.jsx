import { useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useSceneFx } from '../sceneContext';
import { GLSL_NOISE, GLSL_OUT } from '../proc';
import { PERIOD, SHORE_BASE, SHORE_TERMS, WATER_Y, useDrive } from './driveState';
import { SKY_FN_GLSL, SKY_UNIFORMS_GLSL } from './skyGlsl';

const shoreGlsl = `
  float shoreX(float z) {
    float s = ${SHORE_BASE.toFixed(2)};
    ${SHORE_TERMS.map(([a, k, ph]) => `s += ${a.toFixed(3)} * sin(${((Math.PI * 2 * k) / PERIOD).toFixed(6)} * z + ${ph.toFixed(3)});`).join('\n    ')}
    return s;
  }
  float seaDepth(float dx) { return dx <= 0.0 ? 0.0 : 0.09 * dx + 0.012 * dx * dx; }
`;

const vert = /* glsl */ `
  uniform float uTime, uShift, uAmp;
  varying vec3 vWorld;
  varying vec3 vN;
  varying float vDX, vZl, vH;
  ${shoreGlsl}
  const float TAU = 6.2831853;
  vec3 wave(vec2 p, vec2 d, float wl, float a, float q, float damp, inout vec3 dn) {
    float k = TAU / wl;
    float c = sqrt(9.8 / k) * 0.5;
    float f = k * (dot(d, p) - c * uTime);
    float A = a * damp;
    dn.x -= d.x * k * A * cos(f);
    dn.z -= d.y * k * A * cos(f);
    dn.y -= q * k * A * sin(f);
    return vec3(d.x * q * A * cos(f), A * sin(f), d.y * q * A * cos(f));
  }
  void main() {
    vec3 p = position;
    float zl = p.z + uShift;
    float dx = p.x - shoreX(zl);
    float damp = mix(0.18, 1.0, smoothstep(0.0, 16.0, dx)) * uAmp;
    vec3 dn = vec3(0.0);
    vec3 disp = vec3(0.0);
    disp += wave(p.xz, normalize(vec2(-1.0, 0.25)), 42.0, 0.34, 0.5, damp, dn);
    disp += wave(p.xz, normalize(vec2(-0.8, -0.55)), 23.0, 0.2, 0.5, damp, dn);
    disp += wave(p.xz, normalize(vec2(-0.55, 0.8)), 15.0, 0.11, 0.5, damp, dn);
    disp += wave(p.xz, normalize(vec2(-1.0, -0.1)), 9.5, 0.06, 0.4, damp, dn);
    p += disp;
    vWorld = p;
    vN = normalize(vec3(dn.x, 1.0 + dn.y, dn.z));
    vDX = dx;
    vZl = zl;
    vH = disp.y;
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  }
`;

const frag = /* glsl */ `
  ${SKY_UNIFORMS_GLSL}
  uniform float uChop, uFogDensity;
  varying vec3 vWorld;
  varying vec3 vN;
  varying float vDX, vZl, vH;
  ${GLSL_NOISE}
  ${SKY_FN_GLSL}
  ${shoreGlsl}
  void main() {
    vec3 toCam = cameraPosition - vWorld;
    float dist = length(toCam);
    vec3 V = toCam / dist;
    float t = uTime;

    // fine wind ripples, flattened with distance but never fully (keeps the glitter alive)
    vec2 q = vWorld.xz * 0.42;
    float e = 0.15;
    vec2 a1 = q * 1.7 + vec2(t * 0.30, t * 0.11);
    float n1 = vnoise(a1);
    vec2 g1 = vec2(vnoise(a1 + vec2(e, 0.0)) - n1, vnoise(a1 + vec2(0.0, e)) - n1) / e;
    vec2 a2 = q * 4.1 - vec2(t * 0.22, t * 0.37);
    float n2 = vnoise(a2);
    vec2 g2 = vec2(vnoise(a2 + vec2(e, 0.0)) - n2, vnoise(a2 + vec2(0.0, e)) - n2) / e;
    float rip = (0.07 + 0.09 * uChop) * mix(1.0, 0.45, smoothstep(40.0, 260.0, dist));
    vec3 N = normalize(vN + vec3(g1.x + g2.x * 0.5, 0.0, g1.y + g2.y * 0.5) * rip);

    float cosT = clamp(dot(N, V), 0.0, 1.0);
    float F = clamp(0.025 + 0.72 * pow(1.0 - cosT, 4.5), 0.0, 1.0);
    vec3 R = reflect(-V, N);
    R.y = max(abs(R.y), 0.004);
    vec3 refl = skyBase(normalize(R));

    float depth = seaDepth(vDX);
    vec3 deep = vec3(0.012, 0.16, 0.2);
    vec3 mid = vec3(0.02, 0.33, 0.37);
    vec3 shallow = vec3(0.16, 0.62, 0.55);
    vec3 body = mix(shallow, mid, smoothstep(0.1, 2.6, depth));
    body = mix(body, deep, smoothstep(2.0, 9.0, depth));
    body += vec3(0.02, 0.1, 0.08) * smoothstep(0.05, 0.4, vH) * (1.0 - uNight);

    vec3 amb = mix(uTop, uHorizon, 0.6) * 0.9 + 0.08;
    vec3 sunDir = normalize(uSunDir);
    float diff = max(dot(N, sunDir), 0.0);
    vec3 lit = amb + uSunColor * uSunGlow * (0.35 * diff + 0.25 * pow(max(dot(normalize(sunDir + vec3(0.0, 0.25, 0.0)), V), 0.0), 3.0));
    lit += vec3(0.5, 0.62, 1.0) * uNight * 0.12;
    vec3 col = mix(body * lit, refl * 0.82, F * 0.9);

    // sun glitter: a warm sheen plus sparkling facets along the reflection path
    float sr = max(dot(normalize(R), sunDir), 0.0);
    float tw = vnoise(vWorld.xz * 1.3 + vec2(t * 0.8, -t * 0.5));
    float glitter = pow(sr, 300.0) * 0.8 + pow(sr, 3000.0) * 14.0 * smoothstep(0.3, 0.75, tw);
    col += uSunColor * uSunGlow * glitter * (1.0 - uMix) * mix(0.35, 1.0, F);
    float mr = max(dot(normalize(R), normalize(uMoonDir)), 0.0);
    col += vec3(0.6, 0.72, 1.0) * uNight * (1.0 - uMix) * (pow(mr, 260.0) * 0.35 + pow(mr, 3000.0) * 5.0 * smoothstep(0.3, 0.75, tw));

    // shoreline: swash, trailing lines and a breaking line further out
    float sd = vDX;
    float surge = 0.5 + 0.5 * sin(t * 0.55 + vZl * 0.045);
    float nz = vnoise(vec2(vZl * 0.32, sd * 0.7 - t * 0.2));
    float swash = smoothstep(0.0, 0.2, sd) * (1.0 - smoothstep(0.4, 1.6 + 2.0 * surge, sd + (nz - 0.5) * 1.6));
    float line = smoothstep(0.78, 1.0, sin(sd * 0.85 - t * 0.9 + nz * 3.0) * 0.5 + 0.5) * smoothstep(1.2, 3.0, sd) * (1.0 - smoothstep(4.0, 8.0, sd));
    float foam = clamp(swash + 0.5 * line, 0.0, 1.0);
    foam *= smoothstep(0.18, 0.55, vnoise(vWorld.xz * 1.9 + t * 0.05) + swash * 0.35);
    vec3 foamCol = mix(vec3(0.92, 0.96, 1.0), uSunColor, 0.22 * uSunGlow) * (amb * 0.75 + 0.35 * uSunGlow + 0.05);
    col = mix(col, foamCol * uDim, foam * 0.92);

    // distance fog to the exact sky colour at the horizon in this direction
    vec3 fd = (vWorld - cameraPosition) / dist;
    float f = 1.0 - exp(-pow(dist * uFogDensity, 2.0));
    col = mix(col, skyBase(normalize(vec3(fd.x, 0.012, fd.z))), f);

    float alpha = max(smoothstep(0.0, 0.8, depth) * 0.96 + 0.04, foam);
    gl_FragColor = vec4(col, alpha);
    ${GLSL_OUT}
  }
`;

function buildGrid() {
  const xs = [];
  const NX = 150;
  for (let i = 0; i <= NX; i++) xs.push(6 + 900 * Math.pow(i / NX, 2.4));
  const zs = [];
  for (let z = -80; z <= 400; z += 3) zs.push(z);
  for (let z = 430; z <= 1000; z += 30) zs.push(z);
  const nx = xs.length;
  const nz = zs.length;
  const pos = new Float32Array(nx * nz * 3);
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      const o = (j * nx + i) * 3;
      pos[o] = xs[i];
      pos[o + 1] = WATER_Y;
      pos[o + 2] = zs[j];
    }
  }
  const idx = new Uint32Array((nx - 1) * (nz - 1) * 6);
  let k = 0;
  for (let j = 0; j < nz - 1; j++) {
    for (let i = 0; i < nx - 1; i++) {
      const a = j * nx + i;
      const b = a + 1;
      const c = a + nx;
      const d = c + 1;
      // upward-facing: (a, c, b) with +x right, +z towards the viewer
      idx[k++] = a;
      idx[k++] = c;
      idx[k++] = b;
      idx[k++] = b;
      idx[k++] = c;
      idx[k++] = d;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  return g;
}

export default function Ocean() {
  const ds = useDrive();
  const fx = useSceneFx();
  const { geo, mat } = useMemo(() => {
    const geo = buildGrid();
    const mat = new THREE.ShaderMaterial({
      vertexShader: vert,
      fragmentShader: frag,
      transparent: true,
      fog: false,
      uniforms: {
        ...ds.sky,
        uShift: { value: 0 },
        uAmp: { value: 1 },
        uChop: { value: 0 },
        uFogDensity: { value: 0.0042 },
      },
    });
    return { geo, mat };
  }, [ds]);
  useEffect(
    () => () => {
      geo.dispose();
      mat.dispose();
    },
    [geo, mat],
  );
  useFrame(() => {
    const u = mat.uniforms;
    u.uShift.value = ds.scroll;
    u.uAmp.value = 0.8 + fx.rain * 0.35 + fx.storm * 0.9 - fx.mist * 0.2;
    u.uChop.value = Math.min(1.5, fx.rain * 0.5 + fx.storm * 0.9 + (fx.wind - 1) * 0.15);
    u.uFogDensity.value = ds.fogDensity;
  });
  return <mesh geometry={geo} material={mat} frustumCulled={false} renderOrder={1} />;
}
