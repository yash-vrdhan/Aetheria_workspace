import { useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import CameraRig from '../CameraRig';
import Atmosphere from '../Atmosphere';
import { useSceneFx } from '../sceneContext';
import { CelestialDisc, Fireflies, GradientSky, MistLayer, StarField } from '../SkyParts';
import { GLSL_NOISE, GLSL_OUT, fbm, mulberry32, paintGeometry, smoothstep } from '../proc';

const PALETTE = {
  bright: 0.12,
  fog: '#0b1d33',
  fogDensity: 0.011,
  hemiSky: '#4c78c9',
  hemiGround: '#06101c',
  hemiIntensity: 0.7,
  sun: '#a7c4ff',
  sunIntensity: 1.1,
  sunPosition: [-30, 40, -30],
};

/* ───────────── Aurora curtains ───────────── */
const auroraVert = /* glsl */ `
  uniform float uTime, uSway;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec3 p = position;
    float u = uv.x;
    // bend the plane into an arc and let it ripple
    p.z += p.x * p.x * 0.0032 + sin(u * 6.0 + uTime * 0.25) * uSway + sin(u * 13.0 - uTime * 0.4) * uSway * 0.35;
    p.x += sin(uv.y * 3.0 + uTime * 0.3 + u * 4.0) * uSway * 0.4;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;
const auroraFrag = /* glsl */ `
  uniform float uTime, uOffset, uIntensity;
  uniform vec3 uA, uB, uC;
  varying vec2 vUv;
  ${GLSL_NOISE}
  void main() {
    float u = vUv.x, v = vUv.y;
    // tall vertical rays drifting sideways
    float rays = fbm(vec2(u * 22.0 + uTime * 0.12 + uOffset, uTime * 0.07)) ;
    float rays2 = vnoise(vec2(u * 60.0 - uTime * 0.2, uOffset));
    float curtain = smoothstep(0.25, 0.85, rays * 0.8 + rays2 * 0.35);
    // bright lower hem fading upward
    float vert = smoothstep(0.0, 0.09, v) * pow(max(1.0 - v, 0.0), 1.7);
    float hq = (v - 0.07) / 0.05;
    float hem = exp(-hq * hq) * 0.7;
    float flow = 0.65 + 0.35 * sin(uTime * 0.5 + u * 5.0 + uOffset * 3.0);
    float edge = smoothstep(0.0, 0.12, u) * (1.0 - smoothstep(0.88, 1.0, u));
    float a = (curtain * vert + hem * curtain) * flow * edge;
    vec3 col = mix(uA, uB, smoothstep(0.0, 0.3, v));
    col = mix(col, uC, smoothstep(0.28, 0.75, v));
    gl_FragColor = vec4(col * (0.9 + hem * 0.9) * a * uIntensity, a * uIntensity);
    ${GLSL_OUT}
  }
`;

const RIBBONS = [
  { pos: [-10, 50, -112], rot: [0, 0.12, 0], size: [210, 52], offset: 0.0, a: '#2bff7a', b: '#4dffa6', c: '#9a5cff', sway: 3.5 },
  { pos: [34, 54, -138], rot: [0, -0.22, 0], size: [190, 60], offset: 3.7, a: '#3dff8c', b: '#5affc0', c: '#c06bff', sway: 4.5 },
  { pos: [-52, 44, -86], rot: [0, 0.55, 0], size: [150, 42], offset: 7.1, a: '#38ff9a', b: '#4dffd0', c: '#8a5cff', sway: 3 },
];

function Aurora() {
  const fx = useSceneFx();
  const items = useMemo(
    () =>
      RIBBONS.map((r) => {
        const geo = new THREE.PlaneGeometry(r.size[0], r.size[1], 140, 1);
        const mat = new THREE.ShaderMaterial({
          vertexShader: auroraVert,
          fragmentShader: auroraFrag,
          transparent: true,
          depthWrite: false,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          fog: false,
          uniforms: {
            uTime: { value: 0 },
            uSway: { value: r.sway },
            uOffset: { value: r.offset },
            uIntensity: { value: 1.2 },
            uA: { value: new THREE.Color(r.a) },
            uB: { value: new THREE.Color(r.b) },
            uC: { value: new THREE.Color(r.c) },
          },
        });
        return { geo, mat, r };
      }),
    [],
  );
  useEffect(
    () => () =>
      items.forEach((i) => {
        i.geo.dispose();
        i.mat.dispose();
      }),
    [items],
  );
  useFrame((state) => {
    // clouds, rain and mist dim the lights; a lightning flash makes them flare
    const k = Math.max(0, 1 - fx.skyMix * 0.8) * 0.95 + fx.flash * 0.3;
    for (let i = 0; i < items.length; i++) {
      const u = items[i].mat.uniforms;
      u.uTime.value = state.clock.elapsedTime * (fx.reduced ? 0.4 : 1);
      u.uIntensity.value = k;
    }
  });
  return (
    <group>
      {items.map((it, i) => (
        <mesh key={i} geometry={it.geo} material={it.mat} position={it.r.pos} rotation={it.r.rot} frustumCulled={false} renderOrder={1} />
      ))}
    </group>
  );
}

/* ───────────── Mountain ring ───────────── */
function Mountains() {
  const { geo, mat } = useMemo(() => {
    const rnd = mulberry32(99);
    const parts = [];
    const lowC = new THREE.Color('#0d1b2e');
    const highC = new THREE.Color('#2a4a6e');
    const snow = new THREE.Color('#9fc2e8');
    const N = 46;
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2 + rnd() * 0.1;
      const front = Math.sin(a) > 0.55; // keep a gap behind the camera shorter
      const r = (front ? 75 : 80) + rnd() * 60;
      const h = front ? 16 + rnd() * 26 : 22 + rnd() * 48;
      const w = 18 + rnd() * 26;
      const g = new THREE.ConeGeometry(w, h, 5 + ((rnd() * 3) | 0), 3).toNonIndexed();
      const p = g.attributes.position;
      for (let k = 0; k < p.count; k++) {
        const y = p.getY(k);
        if (y < h * 0.48) {
          p.setX(k, p.getX(k) + (rnd() - 0.5) * 3);
          p.setZ(k, p.getZ(k) + (rnd() - 0.5) * 3);
        }
      }
      g.translate(0, h / 2, 0);
      g.rotateY(rnd() * 6);
      g.translate(Math.cos(a) * r, 0, -Math.sin(a) * r * 0.9 - 30);
      g.computeVertexNormals();
      paintGeometry(g, (c, x, y) => {
        const k = smoothstep(0, h, y);
        c.copy(lowC).lerp(highC, k);
        c.lerp(snow, smoothstep(0.68, 0.9, k) * 0.85);
        c.multiplyScalar(0.8 + fbm(x * 0.2, y * 0.2, 2) * 0.6);
      });
      parts.push(g);
    }
    const merged = mergeGeometries(parts);
    parts.forEach((p) => p.dispose());
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true });
    return { geo: merged, mat: m };
  }, []);
  useEffect(
    () => () => {
      geo.dispose();
      mat.dispose();
    },
    [geo, mat],
  );
  return <mesh geometry={geo} material={mat} frustumCulled={false} />;
}

/** A few low islets and rocks breaking the surface give the reflection foreground interest. */
function Islets() {
  const { geo, mat, matrices } = useMemo(() => {
    const g = new THREE.IcosahedronGeometry(1, 1);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const f = 0.82 + fbm(p.getX(i) * 2.2, p.getZ(i) * 2.2 + p.getY(i), 3) * 0.7;
      p.setXYZ(i, p.getX(i) * f, p.getY(i) * f * 0.7, p.getZ(i) * f);
    }
    g.computeVertexNormals();
    const m = new THREE.MeshStandardMaterial({ color: '#16283d', roughness: 0.95, flatShading: true });
    const rnd = mulberry32(5);
    const d = new THREE.Object3D();
    const list = [];
    const spots = [[-9, 14], [12, 8], [-22, -6], [26, -14], [4, -4], [-34, -22], [18, -30]];
    spots.forEach(([x, z]) => {
      const s = 1.4 + rnd() * 3.2;
      d.position.set(x, -0.2, z);
      d.rotation.set(0, rnd() * 6, 0);
      d.scale.set(s * 1.4, s, s);
      d.updateMatrix();
      list.push(d.matrix.clone());
    });
    return { geo: g, mat: m, matrices: list };
  }, []);
  useEffect(
    () => () => {
      geo.dispose();
      mat.dispose();
    },
    [geo, mat],
  );
  return (
    <group>
      {matrices.map((mx, i) => (
        <mesh key={i} geometry={geo} material={mat} matrixAutoUpdate={false} matrix={mx} />
      ))}
    </group>
  );
}

/* ───────────── Water: dark translucent plane over mirrored scenery ───────────── */
const waterFrag = /* glsl */ `
  uniform float uTime;
  varying vec3 vW;
  ${GLSL_NOISE}
  void main() {
    vec2 p = vW.xz;
    // stretched along x so ripples read as horizontal glints at grazing angles
    float n = fbm(vec2(p.x * 0.35, p.y * 1.4) + vec2(uTime * 0.04, uTime * 0.09));
    float n2 = vnoise(vec2(p.x * 0.9 + uTime * 0.12, p.y * 3.2 - uTime * 0.18));
    float glint = smoothstep(0.58, 0.8, n * 0.7 + n2 * 0.4);
    vec3 deep = vec3(0.004, 0.022, 0.05);
    vec3 col = deep + vec3(0.12, 0.3, 0.42) * glint * 0.35;
    float a = 0.5 + glint * 0.1;
    gl_FragColor = vec4(col, a);
    ${GLSL_OUT}
  }
`;

function Water() {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
        fragmentShader: waterFrag,
        transparent: true,
        depthWrite: false,
        fog: false,
        uniforms: { uTime: { value: 0 } },
      }),
    [],
  );
  useEffect(() => () => mat.dispose(), [mat]);
  useFrame((state) => {
    mat.uniforms.uTime.value = state.clock.elapsedTime;
  });
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -40]} material={mat} renderOrder={5} frustumCulled={false}>
      <planeGeometry args={[420, 420]} />
    </mesh>
  );
}

/** Scenery mirrored about the waterline; the water plane above darkens and softens it. */
function Mirror({ children }) {
  return <group scale={[1, -1, 1]}>{children}</group>;
}

export default function AuroraLake() {
  const sunDir = useMemo(() => [-0.3, 0.34, -1], []);
  const discPos = useMemo(() => new THREE.Vector3(...sunDir).normalize().multiplyScalar(380).toArray(), [sunDir]);

  return (
    <>
      <CameraRig position={[0, 2.4, 30]} target={[0, 22, -60]} fov={52} fromHeight={20} fromDistance={24} />
      <Atmosphere palette={PALETTE} />
      <GradientSky top="#02040f" mid="#071a33" horizon="#12385a" sunDir={sunDir} sunColor="#7fa8ff" sunGlow={0.25} />
      <StarField count={4500} />
      <CelestialDisc position={discPos} size={70} color="#dce8ff" intensity={1.8} radius={0.22} craters={1} />

      <Aurora />
      <Mountains />
      <Islets />

      <Mirror>
        <Aurora />
        <Mountains />
        <Islets />
      </Mirror>
      <CelestialDisc position={[discPos[0], -discPos[1], discPos[2]]} size={70} color="#dce8ff" intensity={1.2} radius={0.22} craters={1} />
      <Water />

      <MistLayer y={0.7} size={200} opacity={0.3} scale={5} seed={1} position={[0, 0, -30]} />
      <MistLayer y={1.8} size={240} opacity={0.2} scale={4} seed={2} position={[0, 0, -70]} />
      <MistLayer y={0.4} size={120} opacity={0.22} scale={6} seed={3} position={[0, 0, 0]} />
      <Fireflies count={120} area={[70, 5, 50]} center={[0, 2.5, 4]} color="#7ff0ff" size={0.34} intensity={0.8} seed={11} />
    </>
  );
}
