import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useSceneFx } from './sceneContext';
import { GLSL_NOISE, GLSL_OUT } from './proc';

/* ───────────── Gradient sky dome (blends into fog colour during weather) ───────────── */
const skyVert = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    vec4 p = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * p;
  }
`;
const skyFrag = /* glsl */ `
  uniform vec3 uTop, uMid, uHorizon, uFog, uSunColor;
  uniform vec3 uSunDir;
  uniform float uMix, uSunGlow, uDim;
  varying vec3 vDir;
  void main() {
    vec3 d = normalize(vDir);
    float h = max(d.y, 0.0);
    vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.28, h));
    col = mix(col, uTop, smoothstep(0.22, 0.85, h));
    float s = max(dot(d, normalize(uSunDir)), 0.0);
    col += uSunColor * (pow(s, 6.0) * 0.28 + pow(s, 48.0) * 0.55) * uSunGlow;
    col *= uDim;
    col = mix(col, uFog * mix(1.0, 0.9, h), uMix);
    gl_FragColor = vec4(col, 1.0);
    ${GLSL_OUT}
  }
`;

export function GradientSky({ top, mid, horizon, sunDir = [0, 0.2, -1], sunColor = '#ffd9a0', sunGlow = 0 }) {
  const fx = useSceneFx();
  const camera = useThree((s) => s.camera);
  const ref = useRef();
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: skyVert,
        fragmentShader: skyFrag,
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: {
          uTop: { value: new THREE.Color(top) },
          uMid: { value: new THREE.Color(mid) },
          uHorizon: { value: new THREE.Color(horizon) },
          uFog: { value: new THREE.Color() },
          uSunColor: { value: new THREE.Color(sunColor) },
          uSunDir: { value: new THREE.Vector3(...sunDir) },
          uMix: { value: 0 },
          uSunGlow: { value: sunGlow },
          uDim: { value: 1 },
        },
      }),
    [top, mid, horizon, sunColor, sunGlow, sunDir],
  );
  useEffect(() => () => mat.dispose(), [mat]);

  useFrame(() => {
    const u = mat.uniforms;
    u.uFog.value.copy(fx.fogColor);
    u.uMix.value = fx.skyMix;
    u.uDim.value = 1 - fx.dark * 0.35 + fx.flash * 0.8;
    ref.current?.position.copy(camera.position);
  });

  return (
    <mesh ref={ref} renderOrder={-10} frustumCulled={false} material={mat}>
      <sphereGeometry args={[420, 32, 20]} />
    </mesh>
  );
}

/* ───────────── Sun / moon disc with glow (blooms) ───────────── */
const discFrag = /* glsl */ `
  uniform vec3 uColor;
  uniform float uIntensity, uRadius, uCraters;
  varying vec2 vUv;
  ${GLSL_NOISE}
  void main() {
    float d = length(vUv - 0.5) * 2.0;
    float disc = smoothstep(uRadius, uRadius - 0.025, d);
    float glow = pow(max(1.0 - d, 0.0), 3.0) * 0.55 + pow(max(1.0 - d, 0.0), 9.0) * 0.6;
    float crater = 1.0 - uCraters * smoothstep(0.45, 0.8, fbm((vUv - 0.5) * 9.0 + 3.0)) * 0.35;
    vec3 c = uColor * (disc * uIntensity * crater + glow);
    float a = clamp(disc + glow, 0.0, 1.0);
    gl_FragColor = vec4(c, a);
    ${GLSL_OUT}
  }
`;

export function CelestialDisc({ position, size = 30, color = '#fff2cf', intensity = 2.2, radius = 0.2, craters = 0 }) {
  const fx = useSceneFx();
  const ref = useRef();
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        fragmentShader: discFrag,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        fog: false,
        uniforms: {
          uColor: { value: new THREE.Color(color) },
          uIntensity: { value: intensity },
          uRadius: { value: radius },
          uCraters: { value: craters },
        },
      }),
    [color, intensity, radius, craters],
  );
  useEffect(() => () => mat.dispose(), [mat]);
  useFrame((state) => {
    const m = ref.current;
    if (!m) return;
    m.lookAt(state.camera.position);
    mat.uniforms.uIntensity.value = intensity * Math.pow(1 - fx.skyMix, 1.6) * (1 - fx.dark * 0.4);
  });
  return (
    <mesh ref={ref} position={position} renderOrder={-9} frustumCulled={false} material={mat}>
      <planeGeometry args={[size, size]} />
    </mesh>
  );
}

/* ───────────── Drifting ground mist plane ───────────── */
const mistFrag = /* glsl */ `
  uniform vec3 uColor;
  uniform float uTime, uOpacity, uScale;
  varying vec2 vUv;
  ${GLSL_NOISE}
  void main() {
    vec2 p = vUv * uScale;
    float n = fbm(p + vec2(uTime * 0.03, uTime * 0.012)) * 0.65 + fbm(p * 2.1 - vec2(uTime * 0.02, 0.0)) * 0.35;
    float edge = 1.0 - smoothstep(0.18, 0.5, length(vUv - 0.5));
    float a = smoothstep(0.3, 0.75, n) * edge * uOpacity;
    gl_FragColor = vec4(uColor, a);
    ${GLSL_OUT}
  }
`;

export function MistLayer({ y = 0.6, size = 160, opacity = 0.35, scale = 5, seed = 0, position = [0, 0, 0] }) {
  const fx = useSceneFx();
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        fragmentShader: mistFrag,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        fog: false,
        uniforms: {
          uColor: { value: new THREE.Color() },
          uTime: { value: seed * 37 },
          uOpacity: { value: opacity },
          uScale: { value: scale },
        },
      }),
    [opacity, scale, seed],
  );
  useEffect(() => () => mat.dispose(), [mat]);
  useFrame((state) => {
    const u = mat.uniforms;
    u.uTime.value = state.clock.elapsedTime + seed * 37;
    u.uColor.value.copy(fx.fogColor).multiplyScalar(1.05);
    u.uOpacity.value = opacity * (1 + fx.mist * 1.6 - fx.snow * 0.2);
  });
  return (
    <mesh position={[position[0], y, position[2]]} rotation={[-Math.PI / 2, 0, seed]} material={mat} frustumCulled={false}>
      <planeGeometry args={[size, size]} />
    </mesh>
  );
}

/* ───────────── Fireflies / motes (additive points that bloom) ───────────── */
const flyVert = /* glsl */ `
  attribute vec4 aSeed;
  uniform float uTime, uScale, uSize, uIntensity;
  uniform vec3 uArea, uCenter;
  varying float vAlpha;
  void main() {
    vec3 p = uCenter + (aSeed.xyz - 0.5) * uArea;
    float t = uTime * (0.25 + aSeed.w * 0.35);
    p += vec3(sin(t * 1.3 + aSeed.y * 40.0), sin(t * 1.7 + aSeed.x * 31.0) * 0.6, cos(t * 1.1 + aSeed.z * 27.0)) * (0.8 + aSeed.w * 1.4);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uSize * (0.6 + aSeed.w) * uScale / -mv.z;
    float tw = 0.5 + 0.5 * sin(uTime * (0.8 + aSeed.w * 1.6) + aSeed.x * 60.0);
    vAlpha = uIntensity * (0.25 + 0.75 * tw * tw) * smoothstep(90.0, 20.0, -mv.z);
  }
`;
const flyFrag = /* glsl */ `
  uniform vec3 uColor;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    float core = smoothstep(0.35, 0.0, d);
    float glow = pow(max(1.0 - d, 0.0), 2.5);
    float a = (core * 1.4 + glow * 0.5) * vAlpha;
    if (a < 0.005) discard;
    gl_FragColor = vec4(uColor * (0.6 + core * 2.2), a);
    ${GLSL_OUT}
  }
`;

export function Fireflies({
  count = 200,
  area = [60, 10, 60],
  center = [0, 3, 0],
  color = '#d9ff7a',
  size = 0.35,
  intensity = 1,
  seed = 1,
  weatherDim = true,
}) {
  const fx = useSceneFx();
  const size3 = useThree((s) => s.size);
  const gl = useThree((s) => s.gl);
  const { geo, mat } = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    const arr = new Float32Array(count * 4);
    let s = seed * 9301 + 49297;
    for (let i = 0; i < arr.length; i++) {
      s = (s * 9301 + 49297) % 233280;
      arr[i] = s / 233280;
    }
    g.setAttribute('aSeed', new THREE.BufferAttribute(arr, 4));
    const m = new THREE.ShaderMaterial({
      vertexShader: flyVert,
      fragmentShader: flyFrag,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
      uniforms: {
        uTime: { value: 0 },
        uScale: { value: 800 },
        uSize: { value: size },
        uIntensity: { value: intensity },
        uArea: { value: new THREE.Vector3(...area) },
        uCenter: { value: new THREE.Vector3(...center) },
        uColor: { value: new THREE.Color(color) },
      },
    });
    return { geo: g, mat: m };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count, seed, color, size]);
  useEffect(
    () => () => {
      geo.dispose();
      mat.dispose();
    },
    [geo, mat],
  );
  useFrame((state) => {
    const u = mat.uniforms;
    u.uTime.value = state.clock.elapsedTime;
    u.uScale.value = size3.height * gl.getPixelRatio() * 0.5;
    u.uIntensity.value = intensity * (weatherDim ? Math.max(0, 1 - fx.rain * 0.85 - fx.snow * 0.3 - fx.mist * 0.2) : 1);
  });
  return <points geometry={geo} material={mat} frustumCulled={false} />;
}

/* ───────────── Faint volumetric light shafts (additive tapered cones) ───────────── */
const shaftVert = /* glsl */ `
  varying vec3 vN;
  varying vec3 vV;
  varying float vH;
  void main() {
    vN = normalize(normalMatrix * normal);
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vV = -mv.xyz;
    vH = uv.y;
    gl_Position = projectionMatrix * mv;
  }
`;
const shaftFrag = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity, uTime, uPhase;
  varying vec3 vN;
  varying vec3 vV;
  varying float vH;
  void main() {
    float facing = abs(dot(normalize(vN), normalize(vV)));
    float soft = pow(facing, 2.2);
    float fade = smoothstep(0.0, 0.25, vH) * smoothstep(1.0, 0.55, vH); // uv.y: 0 at bottom, 1 at top
    float pulse = 0.75 + 0.25 * sin(uTime * 0.35 + uPhase);
    gl_FragColor = vec4(uColor, soft * fade * uOpacity * pulse);
    ${GLSL_OUT}
  }
`;

/** shafts: [{ from: [x,y,z] (top), to: [x,y,z] (bottom), rTop, rBottom }] */
export function LightShafts({ shafts, color = '#fff0c4', opacity = 0.07, boost = 1 }) {
  const fx = useSceneFx();
  const items = useMemo(
    () =>
      shafts.map((s, i) => {
        const from = new THREE.Vector3(...s.from);
        const to = new THREE.Vector3(...s.to);
        const dir = from.clone().sub(to);
        const length = dir.length();
        const geo = new THREE.CylinderGeometry(s.rTop ?? 1, s.rBottom ?? 8, length, 24, 1, true);
        const mid = from.clone().add(to).multiplyScalar(0.5);
        const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
        const mat = new THREE.ShaderMaterial({
          vertexShader: shaftVert,
          fragmentShader: shaftFrag,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide,
          fog: false,
          uniforms: {
            uColor: { value: new THREE.Color(color) },
            uOpacity: { value: opacity },
            uTime: { value: 0 },
            uPhase: { value: i * 1.9 },
          },
        });
        return { geo, mat, mid, quat };
      }),
    [shafts, color, opacity],
  );
  useEffect(
    () => () =>
      items.forEach((it) => {
        it.geo.dispose();
        it.mat.dispose();
      }),
    [items],
  );
  useFrame((state) => {
    const o = opacity * boost * (1 + fx.mist * 1.4) * Math.max(0, 1 - fx.rain * 0.7 - fx.snow * 0.3);
    for (let i = 0; i < items.length; i++) {
      const u = items[i].mat.uniforms;
      u.uTime.value = state.clock.elapsedTime;
      u.uOpacity.value = o;
    }
  });
  return (
    <group>
      {items.map((it, i) => (
        <mesh key={i} geometry={it.geo} material={it.mat} position={it.mid} quaternion={it.quat} frustumCulled={false} renderOrder={2} />
      ))}
    </group>
  );
}

/* ───────────── Stars that hide behind thick weather ───────────── */
import { Stars } from '@react-three/drei';
export function StarField({ count = 3500, radius = 300, factor = 5 }) {
  const fx = useSceneFx();
  const ref = useRef();
  useFrame(() => {
    if (ref.current) ref.current.visible = fx.skyMix < 0.6;
  });
  return (
    <group ref={ref}>
      <Stars radius={radius} depth={40} count={count} factor={factor} saturation={0.2} fade speed={0.6} />
    </group>
  );
}
