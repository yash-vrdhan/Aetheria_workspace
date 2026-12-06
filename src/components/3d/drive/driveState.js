// Shared, mutable state for the Coastal Drive scene. Plain objects mutated in useFrame,
// never React state, so nothing re-renders while the car drives.
import { createContext, useContext } from 'react';
import * as THREE from 'three';

/** The world scrolls in chunks of this length (all periodic content repeats every PERIOD metres). */
export const PERIOD = 288;
/** Local z range covered by the scrolling group. */
export const Z_MIN = -40;
export const Z_MAX = 692;

const TAU = Math.PI * 2;
const w = (k) => (TAU * k) / PERIOD;
export const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/* ───────────── Shared terrain functions (also baked into the ocean shader) ───────────── */
export const WATER_Y = -1.15;
export const ROAD = { left: -2.6, right: 6.2, laneEdgeL: -1.8, laneEdgeR: 5.4, centre: 1.8, bed: -0.12 };
// [amplitude, wave number (integer, so it tiles every PERIOD), phase]
export const SHORE_TERMS = [
  [1.9, 3, 1.1],
  [1.3, 7, 0.0],
  [0.8, 13, 2.0],
];
export const SHORE_BASE = 17;

export function shoreX(z) {
  let s = SHORE_BASE;
  for (const [a, k, ph] of SHORE_TERMS) s += a * Math.sin(w(k) * z + ph);
  return s;
}

/** Depth of the seabed below the water plane for dx metres past the shoreline. */
export const seaDepth = (dx) => (dx <= 0 ? 0 : 0.09 * dx + 0.012 * dx * dx);

export function landNoise(x, z) {
  return (
    Math.sin(w(2) * z + x * 0.021 + 0.3) * 1.0 +
    Math.sin(w(5) * z - x * 0.034 + 1.7) * 0.55 +
    Math.sin(w(9) * z + x * 0.05 + 2.9) * 0.3 +
    Math.sin(w(17) * z + x * 0.09 + 0.2) * 0.12 +
    Math.sin(w(3) * z + 4.1) * Math.sin(x * 0.045 + 0.6) * 0.8
  );
}

/** Road-cut banks: steep cliffs next to the road in places. */
export function bankAt(z) {
  return smooth(0.35, 0.8, (Math.sin(w(4) * z + 0.5) + Math.sin(w(11) * z + 2) * 0.5) * 0.4 + 0.5);
}

export function terrainHeight(x, z) {
  if (x < ROAD.left - 0.8) {
    const d = Math.min(-x - 3.4, 140);
    const base = 2.0 * (1 - Math.exp(-d / 5)) + 0.065 * d;
    const amp = smooth(2, 34, d) * (1.4 + d * 0.05) * (1 - smooth(80, 120, d));
    const bank = bankAt(z) * 2.3 * (1 - Math.exp(-d / 1.6)) * (1 - smooth(5, 11, d));
    return ROAD.bed + base + amp * landNoise(x, z) * 0.55 + bank;
  }
  if (x <= ROAD.right) return ROAD.bed;
  const sx = shoreX(z);
  if (x >= sx) return WATER_Y - seaDepth(x - sx);
  const sand = WATER_Y + 0.065 * (sx - x);
  const dune = 0.13 * Math.sin(w(7) * z + x * 0.8) * smooth(7, 9, x) * smooth(sx - 1.5, sx - 5, x);
  return THREE.MathUtils.lerp(ROAD.bed, sand, smooth(ROAD.right, ROAD.right + 2.2, x)) + dune;
}

/* ───────────── Palettes (golden hour / night) ───────────── */
const C = (h) => new THREE.Color(h);
export const PALETTE = {
  golden: {
    top: C('#2c4f96'),
    mid: C('#e8896a'),
    horizon: C('#ffc275'),
    fog: C('#f0b383'),
    sun: C('#ffbb70'),
    cloudLit: C('#ffc890'),
    cloudShade: C('#a2638a'),
    hemiSky: C('#92b4ea'),
    hemiGround: C('#7a5a50'),
    hemiInt: 0.5,
    keyColor: C('#ffc088'),
    keyInt: 3.2,
    fillColor: C('#ffd2bc'),
    fillInt: 0.5,
    fogDensity: 0.0042,
    glow: 1,
    env: 0.85,
    exposure: 1.05,
  },
  night: {
    top: C('#050a1e'),
    mid: C('#0e1d42'),
    horizon: C('#20386a'),
    fog: C('#16284a'),
    sun: C('#7f9cff'),
    cloudLit: C('#34508e'),
    cloudShade: C('#0b1430'),
    hemiSky: C('#5575c0'),
    hemiGround: C('#0c1020'),
    hemiInt: 0.55,
    keyColor: C('#8eaaff'),
    keyInt: 0.95,
    fillColor: C('#4a5fa8'),
    fillInt: 0.25,
    fogDensity: 0.0052,
    glow: 0,
    env: 0.5,
    exposure: 1.05,
  },
};

export const SUN_DIR = new THREE.Vector3(0.42, 0.075, 0.9).normalize();
export const MOON_DIR = new THREE.Vector3(0.36, 0.34, 0.87).normalize();

/** The uniform objects every sky-aware material (dome, ocean) shares by reference. */
export function createSkyUniforms() {
  return {
    uTop: { value: new THREE.Color() },
    uMid: { value: new THREE.Color() },
    uHorizon: { value: new THREE.Color() },
    uFog: { value: new THREE.Color() },
    uSunColor: { value: new THREE.Color() },
    uCloudLit: { value: new THREE.Color() },
    uCloudShade: { value: new THREE.Color() },
    uSunDir: { value: SUN_DIR.clone() },
    uMoonDir: { value: MOON_DIR.clone() },
    uSunGlow: { value: 1 },
    uNight: { value: 0 },
    uMix: { value: 0 },
    uDim: { value: 1 },
    uTime: { value: 0 },
    uCloud: { value: 1 },
  };
}

export function createDriveState() {
  return {
    cam: 'chase',
    speedTarget: 75, // km/h
    speed: 75 / 3.6, // m/s, eased
    accel: 0,
    dist: 0,
    scroll: 0, // dist mod PERIOD
    night: 0,
    nightTarget: 0,
    wet: 0,
    lamps: 0,
    carColor: '#0284c7',
    carX: 0,
    carYaw: 0,
    carRoll: 0,
    carPitch: 0,
    bob: 0,
    sky: createSkyUniforms(),
    fogDensity: 0.0042,
  };
}

export const DriveCtx = createContext(null);
export const useDrive = () => useContext(DriveCtx);
