import { useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import CameraRig from '../CameraRig';
import Atmosphere from '../Atmosphere';
import { useSceneFx } from '../sceneContext';
import { CelestialDisc, Fireflies, GradientSky, LightShafts, MistLayer, StarField } from '../SkyParts';
import { dayPhase, fbm, lerp, makePineGeometry, mulberry32, noise2, paintGeometry, patchSway, smoothstep } from '../proc';

const CLEARING = { x: 0, z: 8 };

/** Rolling hills that rise towards the back, with a flat clearing for the camera. */
function terrainH(x, z) {
  const big = fbm(x * 0.022 + 10, z * 0.022, 4) * 11;
  const rise = Math.max(0, -z - 6) * 0.17;
  const detail = fbm(x * 0.09, z * 0.09, 3) * 1.6;
  let h = big + rise + detail + 1;
  const d = Math.hypot((x - CLEARING.x) * 0.75, z - CLEARING.z);
  h = lerp(h, 0.5 + fbm(x * 0.2, z * 0.2, 2) * 0.3, smoothstep(22, 8, d));
  return h;
}

const mixHex = (a, b, t) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();

function useRealmPalette() {
  return useMemo(() => {
    const ph = dayPhase();
    const night = { top: '#050a1e', mid: '#0b1838', horizon: '#1d3358', fog: '#101f36', hemiSky: '#5a78c4', hemiGround: '#0b1220', sun: '#a9c1ff' };
    const day = { top: '#4c97d4', mid: '#8cc3e0', horizon: '#d2e8dc', fog: '#9bc3b1', hemiSky: '#d2e9ff', hemiGround: '#436f50', sun: '#fff0cf' };
    const warm = { top: '#5b6fb0', mid: '#d88aa0', horizon: '#ffb682', fog: '#d9a98f', hemiSky: '#ffd2b0', hemiGround: '#3b4a3c', sun: '#ffae62' };
    const pick = (k) => mixHex(mixHex(night[k], day[k], ph.day), warm[k], ph.warm * 0.7);
    const sunIntensity = lerp(1.0, 2.7, ph.day) * (1 + ph.warm * 0.1);
    return {
      ph,
      sky: { top: pick('top'), mid: pick('mid'), horizon: pick('horizon') },
      atmosphere: {
        bright: ph.day * 0.85 + ph.warm * 0.15,
        fog: pick('fog'),
        fogDensity: lerp(0.024, 0.0125, ph.day),
        hemiSky: pick('hemiSky'),
        hemiGround: pick('hemiGround'),
        hemiIntensity: lerp(0.65, 1.0, ph.day),
        sun: pick('sun'),
        sunIntensity,
        sunPosition: [-45, 32, -10],
      },
      disc: {
        color: mixHex('#dbe6ff', mixHex('#fff1cc', '#ffb070', ph.warm), ph.day),
        size: lerp(105, 130, ph.day),
        intensity: lerp(1.9, 1.5, ph.day),
        craters: ph.night,
      },
    };
  }, []);
}

function Terrain() {
  const { geo, mat } = useMemo(() => {
    const g = new THREE.PlaneGeometry(260, 260, 170, 170);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      pos.setY(i, terrainH(pos.getX(i), pos.getZ(i) - 40));
    }
    g.computeVertexNormals();
    const moss = new THREE.Color('#2f6b43');
    const dark = new THREE.Color('#183a30');
    const meadow = new THREE.Color('#4e8d4f');
    const rock = new THREE.Color('#5a5f55');
    paintGeometry(g, (c, x, y, z, ny) => {
      c.copy(dark).lerp(moss, smoothstep(0, 14, y));
      c.lerp(meadow, smoothstep(0.5, 0.8, noise2(x * 0.05, z * 0.05)) * 0.5 * smoothstep(8, 1, y));
      c.lerp(rock, smoothstep(0.82, 0.62, ny) * 0.75);
    });
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 });
    return { geo: g, mat: m };
  }, []);
  useEffect(
    () => () => {
      geo.dispose();
      mat.dispose();
    },
    [geo, mat],
  );
  return <mesh geometry={geo} material={mat} position={[0, 0, -40]} />;
}

function PineForest({ uniforms, count = 1500 }) {
  const mesh = useMemo(() => {
    const geo = makePineGeometry(mergeGeometries);
    const mat = patchSway(
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0, flatShading: true }),
      uniforms,
      0.06,
    );
    const im = new THREE.InstancedMesh(geo, mat, count);
    const rnd = mulberry32(7);
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    const tints = ['#ffffff', '#d8ffe8', '#eaffd2', '#cfe6ff', '#bfeed8'];
    let n = 0;
    let guard = 0;
    while (n < count && guard++ < count * 40) {
      const x = (rnd() - 0.5) * 190;
      const z = 24 - rnd() * 125;
      const d = Math.hypot((x - CLEARING.x) * 0.75, z - CLEARING.z);
      if (d < 15) continue;
      // patchy density creates meadows and tight groves
      if (noise2(x * 0.045 + 3, z * 0.045) < 0.3 && rnd() < 0.7) continue;
      const y = terrainH(x, z);
      const s = 2.6 + rnd() * 3.2 + smoothstep(8, 50, d) * 2.4;
      dummy.position.set(x, y - 0.1 * s, z);
      dummy.rotation.set(0, rnd() * 6.28, 0);
      dummy.scale.set(s * (0.75 + rnd() * 0.35), s * (0.9 + rnd() * 0.3), s * (0.75 + rnd() * 0.35));
      dummy.updateMatrix();
      im.setMatrixAt(n, dummy.matrix);
      col.set(tints[(rnd() * tints.length) | 0]).multiplyScalar(0.72 + rnd() * 0.4);
      im.setColorAt(n, col);
      n++;
    }
    im.count = n;
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.frustumCulled = false;
    return im;
  }, [uniforms, count]);
  useEffect(
    () => () => {
      mesh.geometry.dispose();
      mesh.material.dispose();
      mesh.dispose();
    },
    [mesh],
  );
  return <primitive object={mesh} />;
}

function Rocks() {
  const mesh = useMemo(() => {
    const geo = new THREE.IcosahedronGeometry(1, 0);
    const mat = new THREE.MeshStandardMaterial({ color: '#6b7168', roughness: 1, flatShading: true });
    const n = 38;
    const im = new THREE.InstancedMesh(geo, mat, n);
    const rnd = mulberry32(21);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < n; i++) {
      const a = rnd() * Math.PI * 2;
      const r = 8 + rnd() * 26;
      const x = CLEARING.x + Math.cos(a) * r * 1.3;
      const z = CLEARING.z + Math.sin(a) * r * 0.8 - 6;
      const s = 0.25 + rnd() * rnd() * 1.4;
      dummy.position.set(x, terrainH(x, z) + s * 0.1, z);
      dummy.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3);
      dummy.scale.set(s * 1.3, s * 0.8, s);
      dummy.updateMatrix();
      im.setMatrixAt(i, dummy.matrix);
    }
    return im;
  }, []);
  useEffect(
    () => () => {
      mesh.geometry.dispose();
      mesh.material.dispose();
      mesh.dispose();
    },
    [mesh],
  );
  return <primitive object={mesh} />;
}

// Shafts descend from the sun side towards the forest floor.
const SHAFTS = [
  { from: [-52, 58, -78], to: [-18, 0, -34], rTop: 1.5, rBottom: 8 },
  { from: [-34, 60, -86], to: [4, 0, -44], rTop: 1.5, rBottom: 11 },
  { from: [-14, 60, -90], to: [20, 0, -38], rTop: 1.5, rBottom: 7 },
  { from: [6, 58, -92], to: [34, 0, -50], rTop: 1.5, rBottom: 10 },
  { from: [-62, 55, -70], to: [-40, 0, -22], rTop: 1.2, rBottom: 6 },
];

export default function WhisperingPines() {
  const fx = useSceneFx();
  const realm = useRealmPalette();
  const { ph } = realm;
  const uniforms = useMemo(() => ({ uTime: { value: 0 }, uWind: { value: 1 } }), []);
  const sunDir = useMemo(() => [-0.28, 0.14 + 0.2 * ph.day, -1], [ph.day]);
  const discPos = useMemo(() => new THREE.Vector3(...sunDir).normalize().multiplyScalar(380).toArray(), [sunDir]);

  useFrame((state) => {
    uniforms.uTime.value = state.clock.elapsedTime;
    uniforms.uWind.value = (0.7 + fx.wind * 0.8) * (fx.reduced ? 0.4 : 1);
  });

  return (
    <>
      <CameraRig position={[0, terrainH(0, 20) + 3.2, 20]} target={[0, 7, -34]} fov={52} />
      <Atmosphere palette={realm.atmosphere} />
      <GradientSky {...realm.sky} sunDir={sunDir} sunColor={realm.disc.color} sunGlow={0.4 + ph.day * 0.2 + ph.warm * 0.6} />
      {ph.night > 0.45 && <StarField />}
      <CelestialDisc position={discPos} {...realm.disc} />

      <Terrain />
      <PineForest uniforms={uniforms} />
      <Rocks />

      <MistLayer y={1.6} size={190} opacity={0.3} scale={4} seed={1} position={[0, 0, -20]} />
      <MistLayer y={4.5} size={220} opacity={0.22} scale={5} seed={2} position={[0, 0, -50]} />
      <MistLayer y={0.5} size={120} opacity={0.12} scale={6} seed={3} position={[0, 0, -10]} />

      <LightShafts shafts={SHAFTS} color={realm.disc.color} opacity={0.05 + ph.day * 0.035 + ph.warm * 0.03} boost={ph.night > 0.6 ? 0.55 : 1} />
      <Fireflies count={260} area={[56, 9, 64]} center={[0, 3.2, -8]} color="#c9ff72" size={0.42} intensity={0.45 + ph.night * 1.1} seed={3} />
      <Fireflies count={90} area={[30, 5, 26]} center={[0, 2.6, 6]} color="#ffe9a0" size={0.3} intensity={0.35 + ph.night * 0.9} seed={8} />
    </>
  );
}
