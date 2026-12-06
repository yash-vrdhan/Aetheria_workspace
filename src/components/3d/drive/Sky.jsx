import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useSceneFx } from '../sceneContext';
import { GLSL_NOISE, GLSL_OUT } from '../proc';
import { PALETTE, createSkyUniforms, useDrive } from './driveState';
import { SKY_FN_GLSL, SKY_UNIFORMS_GLSL } from './skyGlsl';

const domeVert = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const domeFrag = /* glsl */ `
  ${SKY_UNIFORMS_GLSL}
  ${GLSL_NOISE}
  ${SKY_FN_GLSL}
  varying vec3 vDir;
  float hash13(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
  void main() {
    vec3 d = normalize(vDir);
    vec3 col = skyBase(d);
    if (d.y > 0.0) {
      // long, golden-hour streak clouds
      vec2 p = d.xz / (d.y + 0.3);
      p = vec2(p.x * 0.5, p.y * 1.6) + vec2(uTime * 0.005, 0.0);
      float n = fbm(p * 1.25) * 0.72 + fbm(p * 3.3 + 7.0) * 0.3;
      float dens = smoothstep(0.5, 0.8, n) * smoothstep(0.0, 0.12, d.y) * uCloud;
      float sunAmt = pow(max(dot(d, normalize(uSunDir)), 0.0), 2.5);
      float lit = clamp(0.2 + sunAmt * 1.3 + (1.0 - smoothstep(0.5, 0.8, n)) * 0.25, 0.0, 1.0);
      vec3 cc = mix(uCloudShade, uCloudLit, lit) * uDim;
      col = mix(col, cc, dens * 0.82 * (1.0 - uMix));
    }
    if (uNight > 0.01 && d.y > 0.0) {
      vec3 q = d * 80.0;
      vec3 id = floor(q);
      float r = hash13(id);
      vec3 pos = vec3(hash13(id + 1.3), hash13(id + 2.7), hash13(id + 4.1));
      float dist = length(fract(q) - pos);
      float star = step(0.965, r) * smoothstep(0.24, 0.0, dist) * (0.55 + 0.45 * sin(uTime * 1.7 + r * 90.0));
      col += vec3(0.85, 0.9, 1.0) * star * 1.5 * uNight * smoothstep(0.03, 0.25, d.y) * (1.0 - uMix);
    }
    gl_FragColor = vec4(col, 1.0);
    ${GLSL_OUT}
  }
`;

export function makeDomeMaterial(uniforms) {
  return new THREE.ShaderMaterial({
    vertexShader: domeVert,
    fragmentShader: domeFrag,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms,
  });
}

const STORM_GREY = new THREE.Color('#252f3d');
const SNOW_WHITE = new THREE.Color('#dfe9f5');
const MIST_GREY = new THREE.Color('#aab6c0');
const FLASH = new THREE.Color('#cfe0ff');
const OVERCAST = {
  top: new THREE.Color('#62748d'),
  mid: new THREE.Color('#8793a0'),
  horizon: new THREE.Color('#aeaba6'),
  fog: new THREE.Color('#a3a3a3'),
  sun: new THREE.Color('#d8d8d8'),
  cloudLit: new THREE.Color('#b0b9c2'),
  cloudShade: new THREE.Color('#68727e'),
  hemiSky: new THREE.Color('#a4b2c8'),
  keyColor: new THREE.Color('#d0d9e6'),
  fillColor: new THREE.Color('#b4c0d2'),
};
const OVERCAST_KEYS = Object.keys(OVERCAST);
const KEY_GOLD = new THREE.Vector3(0.5, 0.4, 0.78).normalize();
const KEY_NIGHT = new THREE.Vector3(0.36, 0.55, 0.75).normalize();

const makeCur = () => ({
  top: new THREE.Color(), mid: new THREE.Color(), horizon: new THREE.Color(), fog: new THREE.Color(),
  sun: new THREE.Color(), cloudLit: new THREE.Color(), cloudShade: new THREE.Color(),
  hemiSky: new THREE.Color(), hemiGround: new THREE.Color(), keyColor: new THREE.Color(), fillColor: new THREE.Color(),
  hemiInt: 0, keyInt: 0, fillInt: 0, fogDensity: 0, glow: 0, env: 0, exposure: 1,
});
const COLOR_KEYS = ['top', 'mid', 'horizon', 'fog', 'sun', 'cloudLit', 'cloudShade', 'hemiSky', 'hemiGround', 'keyColor', 'fillColor'];
const NUM_KEYS = ['hemiInt', 'keyInt', 'fillInt', 'fogDensity', 'glow', 'env', 'exposure'];

function blend(cur, n) {
  const g = PALETTE.golden;
  const k = PALETTE.night;
  for (const key of COLOR_KEYS) cur[key].copy(g[key]).lerp(k[key], n);
  for (const key of NUM_KEYS) cur[key] = g[key] + (k[key] - g[key]) * n;
}

function writeSky(u, cur, n) {
  u.uTop.value.copy(cur.top);
  u.uMid.value.copy(cur.mid);
  u.uHorizon.value.copy(cur.horizon);
  u.uSunColor.value.copy(cur.sun);
  u.uCloudLit.value.copy(cur.cloudLit);
  u.uCloudShade.value.copy(cur.cloudShade);
  u.uSunGlow.value = cur.glow;
  u.uNight.value = n;
}

/**
 * Sky dome + golden-hour/night lighting + fog + image-based lighting baked from the sky itself.
 * Reads the shared weather `fx` and `ds.night`; writes lights, fog, exposure and the shared sky uniforms.
 */
export default function DriveAtmosphere() {
  const ds = useDrive();
  const fx = useSceneFx();
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const keyRef = useRef();
  const fillRef = useRef();
  const hemiRef = useRef();
  const domeRef = useRef();
  const envs = useRef({ gold: null, night: null });
  const fog = useMemo(() => new THREE.FogExp2('#f0b383', 0.0042), []);
  const bg = useMemo(() => new THREE.Color('#f0b383'), []);
  const cur = useMemo(makeCur, []);
  const tmp = useMemo(() => new THREE.Color(), []);
  const dir = useMemo(() => new THREE.Vector3(), []);
  const dome = useMemo(() => makeDomeMaterial(ds.sky), [ds]);

  // Soft shadows for the car only.
  useLayoutEffect(() => {
    const prev = gl.shadowMap.enabled;
    gl.shadowMap.enabled = true;
    gl.shadowMap.type = THREE.PCFShadowMap;
    return () => {
      gl.shadowMap.enabled = prev;
    };
  }, [gl]);

  // Bake the golden and night skies into PMREM environments once (car paint, rails and wet asphalt reflect them).
  useEffect(() => {
    const pm = new THREE.PMREMGenerator(gl);
    const bake = (n) => {
      const u = createSkyUniforms();
      blend(cur, n);
      writeSky(u, cur, n);
      u.uFog.value.copy(cur.fog);
      const mat = makeDomeMaterial(u);
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), mat);
      const s = new THREE.Scene();
      s.add(mesh);
      const rt = pm.fromScene(s, 0.02, 0.1, 200);
      mesh.geometry.dispose();
      mat.dispose();
      return rt;
    };
    const gold = bake(0);
    const night = bake(1);
    envs.current = { gold: gold.texture, night: night.texture };
    scene.environment = gold.texture;
    return () => {
      scene.environment = null;
      gold.dispose();
      night.dispose();
      pm.dispose();
      envs.current = { gold: null, night: null };
    };
  }, [gl, scene, cur]);

  useEffect(() => () => dome.dispose(), [dome]);

  useFrame((state) => {
    const n = ds.night;
    const smoothN = n * n * (3 - 2 * n);
    blend(cur, smoothN);
    // weather pulls the whole palette towards a cool overcast grey (darker at night)
    const ov = Math.min(1, Math.max(fx.rain * 0.9, fx.dark * 1.25, fx.snow * 0.7, fx.mist * 0.55));
    if (ov > 0.001) {
      const b = 1 - smoothN * 0.86;
      for (const key of OVERCAST_KEYS) cur[key].lerp(tmp.copy(OVERCAST[key]).multiplyScalar(b), ov);
      cur.glow *= 1 - ov;
    }

    // fog: palette -> storm grey -> snow white / mist grey -> lightning flash
    const c = fx.fogColor.copy(cur.fog);
    const bright = 0.12 + 0.88 * (1 - smoothN);
    c.lerp(STORM_GREY, fx.dark * 0.8);
    c.lerp(tmp.copy(SNOW_WHITE).multiplyScalar(bright), fx.snow * 0.55);
    c.lerp(tmp.copy(MIST_GREY).multiplyScalar(bright), fx.mist * 0.55);
    c.lerp(FLASH, fx.flash * 0.6);
    fog.color.copy(c);
    fog.density = cur.fogDensity * (1 + fx.mist * 3.4 + fx.rain * 0.7 + fx.snow * 0.8);
    ds.fogDensity = fog.density;
    scene.fog = fog;
    scene.background = bg.copy(c);

    const u = ds.sky;
    writeSky(u, cur, smoothN);
    u.uFog.value.copy(c);
    u.uMix.value = fx.skyMix;
    u.uDim.value = 1 - fx.dark * 0.35 + fx.flash * 0.8;
    u.uCloud.value = 1 - fx.mist * 0.35;
    u.uTime.value = state.clock.elapsedTime;
    domeRef.current?.position.copy(state.camera.position);

    const cut = (1 - fx.dark * 0.85) * (1 - fx.mist * 0.5) * (1 - fx.snow * 0.3);
    const key = keyRef.current;
    if (key) {
      key.intensity = cur.keyInt * cut + fx.flash * 6;
      key.color.copy(cur.keyColor).lerp(FLASH, fx.flash);
      dir.lerpVectors(KEY_GOLD, KEY_NIGHT, smoothN).multiplyScalar(9);
      key.position.copy(dir);
    }
    if (fillRef.current) {
      fillRef.current.intensity = cur.fillInt * (1 - fx.dark * 0.4) + fx.flash * 1.5;
      fillRef.current.color.copy(cur.fillColor);
    }
    if (hemiRef.current) {
      hemiRef.current.intensity = cur.hemiInt * (1 - fx.dark * 0.35) + fx.flash * 2.2;
      hemiRef.current.color.copy(cur.hemiSky).lerp(SNOW_WHITE, fx.snow * 0.4);
      hemiRef.current.groundColor.copy(cur.hemiGround);
    }

    const e = envs.current;
    if (e.gold) {
      const want = smoothN > 0.5 ? e.night : e.gold;
      if (scene.environment !== want) scene.environment = want;
      scene.environmentIntensity = cur.env * (1 - fx.dark * 0.45) * (1 - fx.mist * 0.2) + fx.flash * 0.8;
    }
    gl.toneMappingExposure = cur.exposure * (1 - fx.dark * 0.08);
  });

  return (
    <>
      <mesh ref={domeRef} renderOrder={-10} frustumCulled={false} material={dome}>
        <sphereGeometry args={[420, 40, 24]} />
      </mesh>
      <hemisphereLight ref={hemiRef} args={['#92b4ea', '#7a5a50', 0.5]} />
      <directionalLight
        ref={keyRef}
        castShadow
        position={[4.5, 3.6, 7]}
        intensity={3}
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-3.8}
        shadow-camera-right={3.8}
        shadow-camera-top={3.8}
        shadow-camera-bottom={-3.8}
        shadow-camera-near={1}
        shadow-camera-far={24}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
        shadow-radius={5}
      />
      <directionalLight ref={fillRef} position={[-3, 5, -9]} intensity={0.5} />
    </>
  );
}
