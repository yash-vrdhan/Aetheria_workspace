import { useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { Cloud, Clouds, Float } from '@react-three/drei';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import CameraRig from '../CameraRig';
import Atmosphere from '../Atmosphere';
import { useSceneFx } from '../sceneContext';
import { CelestialDisc, Fireflies, GradientSky } from '../SkyParts';
import { GLSL_OUT, fbm, mulberry32, paintGeometry, patchSway, smoothstep } from '../proc';

const PALETTE = {
  bright: 0.8,
  fog: '#e8a392',
  fogDensity: 0.0075,
  hemiSky: '#ffd3c4',
  hemiGround: '#7a4f86',
  hemiIntensity: 0.95,
  sun: '#ffbb80',
  sunIntensity: 2.5,
  sunPosition: [30, 22, 14],
};

const ISLANDS = [
  { p: [9, 3, -38], R: 12, seed: 1, speed: 0.8 },
  { p: [-23, 9, -54], R: 8.5, seed: 2, speed: 1.1 },
  { p: [27, 13, -64], R: 6.5, seed: 3, speed: 1.3 },
  { p: [-11, -3, -22], R: 5, seed: 4, speed: 1.0 },
  { p: [-38, -1, -32], R: 6, seed: 5, speed: 0.9 },
  { p: [4, 18, -92], R: 10, seed: 6, speed: 0.7 },
  { p: [-50, 12, -82], R: 7.5, seed: 7, speed: 1.0 },
];

/** Floating rock: grassy dome on top, inverted noisy cone below. Returns geometry + tree spots. */
function makeIsland(seed, R) {
  const g = new THREE.IcosahedronGeometry(1, 3);
  const pos = g.attributes.position;
  const s = seed * 17.3;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const n = fbm(x * 2.1 + s, z * 2.1 + y * 1.4 + s, 3);
    if (y >= 0) {
      pos.setXYZ(i, x * R * (1 + n * 0.22), y * R * 0.3 * (1 + n * 0.5) + n * 0.25, z * R * (1 + n * 0.22));
    } else {
      const t = -y;
      const taper = 0.12 + 0.88 * Math.pow(1 - t, 0.85);
      pos.setXYZ(i, x * R * taper * (1 + n * 0.5), -t * R * 1.45 * (1 + n * 0.6), z * R * taper * (1 + n * 0.5));
    }
  }
  g.computeVertexNormals();
  const grassA = new THREE.Color('#86d070');
  const grassB = new THREE.Color('#4fa86a');
  const rockTop = new THREE.Color('#a58797');
  const rockBot = new THREE.Color('#3b2f52');
  const spots = [];
  paintGeometry(g, (c, x, y, z, ny) => {
    const n = fbm(x * 0.35 + s, z * 0.35, 2) + 0.5;
    const rim = -R * 0.06 + (n - 0.5) * R * 0.12;
    if (y > rim && ny > 0.35) {
      c.copy(grassB).lerp(grassA, smoothstep(0.3, 0.8, n));
      if (ny > 0.8 && Math.hypot(x, z) < R * 0.72 && y > R * 0.04) spots.push([x, y, z]);
    } else {
      c.copy(rockBot).lerp(rockTop, smoothstep(-R * 1.45, 0, y));
      c.multiplyScalar(0.8 + n * 0.4);
    }
  });
  return { geo: g, spots };
}

function makeBlossomTreeGeometry() {
  const parts = [];
  const trunk = new THREE.CylinderGeometry(0.05, 0.09, 0.75, 5).toNonIndexed();
  trunk.translate(0, 0.37, 0);
  paintGeometry(trunk, (c) => c.set('#5d3f52'));
  parts.push(trunk);
  const blobs = [
    [0, 1.0, 0, 0.42],
    [0.28, 0.82, 0.1, 0.3],
    [-0.26, 0.88, -0.1, 0.33],
    [0.04, 1.28, 0.04, 0.28],
    [-0.05, 0.84, 0.3, 0.26],
  ];
  const low = new THREE.Color('#d9568f');
  const mid = new THREE.Color('#ff8fb8');
  const top = new THREE.Color('#ffd6e6');
  blobs.forEach(([x, y, z, r]) => {
    const b = new THREE.IcosahedronGeometry(r, 1);
    b.translate(x, y, z);
    paintGeometry(b, (c, vx, vy) => {
      const k = smoothstep(y - r, y + r, vy);
      c.copy(low).lerp(mid, smoothstep(0, 0.5, k)).lerp(top, smoothstep(0.55, 1, k));
    });
    parts.push(b);
  });
  const merged = mergeGeometries(parts);
  parts.forEach((p) => p.dispose());
  return merged;
}

const crystalMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff9fd8').multiplyScalar(3.2), toneMapped: false });
const crystalGeo = new THREE.OctahedronGeometry(0.28, 0);

function Island({ cfg, treeGeo, treeMat, rockMat }) {
  const data = useMemo(() => makeIsland(cfg.seed, cfg.R), [cfg]);
  const trees = useMemo(() => {
    const rnd = mulberry32(cfg.seed * 31);
    const want = Math.max(3, Math.round(cfg.R * 0.55));
    const picked = [];
    let guard = 0;
    while (picked.length < want && guard++ < 400 && data.spots.length) {
      const sp = data.spots[(rnd() * data.spots.length) | 0];
      if (picked.every((q) => Math.hypot(q[0] - sp[0], q[2] - sp[2]) > cfg.R * 0.24)) picked.push(sp);
    }
    const im = new THREE.InstancedMesh(treeGeo, treeMat, picked.length);
    const d = new THREE.Object3D();
    picked.forEach((sp, i) => {
      const sc = cfg.R * 0.15 + rnd() * cfg.R * 0.1;
      d.position.set(sp[0], sp[1] - 0.05, sp[2]);
      d.rotation.set(0, rnd() * 6.28, (rnd() - 0.5) * 0.1);
      d.scale.setScalar(sc);
      d.updateMatrix();
      im.setMatrixAt(i, d.matrix);
    });
    im.frustumCulled = false;
    const top = data.spots.reduce((a, b) => (b[1] > a[1] ? b : a), data.spots[0] || [0, 1, 0]);
    return { im, crystal: top };
  }, [cfg, data, treeGeo, treeMat]);

  useEffect(
    () => () => {
      data.geo.dispose();
      trees.im.dispose();
    },
    [data, trees],
  );

  return (
    <Float speed={cfg.speed} rotationIntensity={0.12} floatIntensity={1.2} floatingRange={[-0.7, 0.7]}>
      <group position={cfg.p}>
        <mesh geometry={data.geo} material={rockMat} />
        <primitive object={trees.im} />
        <mesh
          geometry={crystalGeo}
          material={crystalMat}
          position={[trees.crystal[0] * 0.5 + cfg.R * 0.1, trees.crystal[1] + 0.5, trees.crystal[2] * 0.5]}
        />
      </group>
    </Float>
  );
}

/* ───────────── Falling petals (all motion on the GPU) ───────────── */
const PETALS = 3600;
const petalVert = /* glsl */ `
  attribute vec4 aSeed;
  uniform float uTime, uWind, uSnow;
  varying vec3 vCol;
  varying vec2 vUv;
  varying float vShade;
  mat3 rotY(float a) { float c = cos(a), s = sin(a); return mat3(c, 0, -s, 0, 1, 0, s, 0, c); }
  mat3 rotX(float a) { float c = cos(a), s = sin(a); return mat3(1, 0, 0, 0, c, s, 0, -s, c); }
  void main() {
    float speed = 0.8 + aSeed.w * 0.9;
    vec3 c;
    c.y = mod(aSeed.y * 56.0 - uTime * speed, 56.0) - 16.0;
    float sway = sin(uTime * 0.55 + aSeed.x * 30.0) * 2.2 + sin(uTime * 1.3 + aSeed.z * 20.0) * 0.6;
    c.x = mod((aSeed.x - 0.5) * 110.0 + sway + uTime * 0.5 * uWind + 55.0, 110.0) - 55.0;
    c.z = (aSeed.z - 0.5) * 84.0 + cos(uTime * 0.45 + aSeed.y * 25.0) * 1.8 - 14.0;
    mat3 rot = rotY(uTime * (0.7 + aSeed.w * 1.6) + aSeed.x * 6.28) * rotX(uTime * (0.5 + aSeed.z * 1.5) + aSeed.y * 6.28);
    vec3 lp = position;
    lp.z += lp.x * lp.x * 0.9;                        // cupped petal
    vec3 world = c + rot * (lp * (0.2 + aSeed.w * 0.16));
    vec3 n = rot * vec3(0.0, 0.0, 1.0);
    vShade = 0.62 + 0.38 * abs(dot(n, normalize(vec3(0.5, 0.7, 0.4))));
    vec3 pink = mix(vec3(1.0, 0.38, 0.62), vec3(1.0, 0.7, 0.82), aSeed.x);
    vCol = mix(pink, vec3(0.95, 0.98, 1.0), uSnow);
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(world, 1.0);
  }
`;
const petalFrag = /* glsl */ `
  varying vec3 vCol;
  varying vec2 vUv;
  varying float vShade;
  void main() {
    vec2 p = (vUv - 0.5) * vec2(2.0, 2.4);
    float d = length(p * vec2(1.0, 0.85 + 0.35 * (p.y + 1.0) * 0.5));
    if (d > 1.0) discard;
    gl_FragColor = vec4(vCol * vShade * (0.75 + 0.25 * (1.0 - d)), 1.0);
    ${GLSL_OUT}
  }
`;

function Petals() {
  const fx = useSceneFx();
  const { geo, mat } = useMemo(() => {
    const base = new THREE.PlaneGeometry(1, 1.2, 3, 1);
    const g = new THREE.InstancedBufferGeometry().copy(base);
    base.dispose();
    const rnd = mulberry32(404);
    const seeds = new Float32Array(PETALS * 4);
    for (let i = 0; i < seeds.length; i++) seeds[i] = rnd();
    g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 4));
    g.instanceCount = PETALS;
    const m = new THREE.ShaderMaterial({
      vertexShader: petalVert,
      fragmentShader: petalFrag,
      side: THREE.DoubleSide,
      uniforms: { uTime: { value: 0 }, uWind: { value: 1 }, uSnow: { value: 0 } },
    });
    return { geo: g, mat: m };
  }, []);
  useEffect(
    () => () => {
      geo.dispose();
      mat.dispose();
    },
    [geo, mat],
  );
  useFrame((state) => {
    const u = mat.uniforms;
    u.uTime.value = state.clock.elapsedTime * (fx.reduced ? 0.5 : 1);
    u.uWind.value = fx.wind;
    u.uSnow.value = fx.snow;
  });
  return <mesh geometry={geo} material={mat} frustumCulled={false} />;
}

/* ───────────── Clouds with a procedural puff texture (drei's default is a CDN URL) ───────────── */
let cloudTextureUrl = null;
function getCloudTexture() {
  if (cloudTextureUrl) return cloudTextureUrl;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d');
  const rnd = mulberry32(12);
  ctx.clearRect(0, 0, 128, 128);
  for (let i = 0; i < 26; i++) {
    const x = 64 + (rnd() - 0.5) * 56;
    const y = 64 + (rnd() - 0.5) * 56;
    const r = 18 + rnd() * 26;
    const grd = ctx.createRadialGradient(x, y, 0, x, y, r);
    grd.addColorStop(0, 'rgba(255,255,255,0.55)');
    grd.addColorStop(0.55, 'rgba(255,255,255,0.22)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, 128, 128);
  }
  cloudTextureUrl = c.toDataURL('image/png');
  return cloudTextureUrl;
}

const CLOUD_COLORS = ['#ffd2c0', '#ffb8cc', '#fff0e4', '#c9a6e0', '#ffc9a8'];
function CloudSea() {
  const items = useMemo(() => {
    const rnd = mulberry32(61);
    const list = [];
    for (let i = 0; i < 16; i++) {
      list.push({
        position: [(rnd() - 0.5) * 190, -24 + rnd() * 12, -rnd() * 120 + 20],
        volume: 16 + rnd() * 14,
        bounds: [26, 4, 16],
        color: CLOUD_COLORS[i % CLOUD_COLORS.length],
        opacity: 0.55 + rnd() * 0.25,
        seed: i + 1,
      });
    }
    for (let i = 0; i < 5; i++) {
      list.push({
        position: [(rnd() - 0.5) * 220, 8 + rnd() * 14, -125 - rnd() * 30],
        volume: 14,
        bounds: [34, 2, 8],
        color: CLOUD_COLORS[(i + 2) % CLOUD_COLORS.length],
        opacity: 0.35,
        seed: 40 + i,
      });
    }
    return list;
  }, []);
  return (
    <Clouds material={THREE.MeshBasicMaterial} texture={getCloudTexture()} limit={500}>
      {items.map((c) => (
        <Cloud key={c.seed} segments={20} speed={0.15} growth={3} fade={60} {...c} />
      ))}
    </Clouds>
  );
}

export default function SkyGarden() {
  const fx = useSceneFx();
  const sunDir = useMemo(() => [0.14, 0.07, -1], []);
  const discPos = useMemo(() => new THREE.Vector3(...sunDir).normalize().multiplyScalar(380).toArray(), [sunDir]);
  const uniforms = useMemo(() => ({ uTime: { value: 0 }, uWind: { value: 1 } }), []);
  const { treeGeo, treeMat, rockMat } = useMemo(
    () => ({
      treeGeo: makeBlossomTreeGeometry(),
      treeMat: patchSway(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, flatShading: true }), uniforms, 0.04),
      rockMat: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true }),
    }),
    [uniforms],
  );
  useEffect(
    () => () => {
      treeGeo.dispose();
      treeMat.dispose();
      rockMat.dispose();
    },
    [treeGeo, treeMat, rockMat],
  );
  useFrame((state) => {
    uniforms.uTime.value = state.clock.elapsedTime;
    uniforms.uWind.value = (0.8 + fx.wind * 0.7) * (fx.reduced ? 0.4 : 1);
  });

  return (
    <>
      <CameraRig position={[0, 6.5, 32]} target={[0, 6, -40]} fov={52} fromHeight={18} fromDistance={26} />
      <Atmosphere palette={PALETTE} />
      <GradientSky top="#2a1c66" mid="#c24f8f" horizon="#ffb36a" sunDir={sunDir} sunColor="#ffb27a" sunGlow={1.2} />
      <CelestialDisc position={discPos} size={190} color="#ffc48a" intensity={2.4} radius={0.15} />

      {ISLANDS.map((cfg) => (
        <Island key={cfg.seed} cfg={cfg} treeGeo={treeGeo} treeMat={treeMat} rockMat={rockMat} />
      ))}
      <Petals />
      <Fireflies count={140} area={[80, 30, 60]} center={[0, 6, -30]} color="#ffb4dc" size={0.4} intensity={0.7} seed={21} weatherDim />
      <CloudSea />
    </>
  );
}
