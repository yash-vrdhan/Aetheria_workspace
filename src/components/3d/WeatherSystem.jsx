import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useSceneFx } from './sceneContext';
import { GLSL_NOISE, GLSL_OUT, mulberry32 } from './proc';
import { useDrive } from './drive/driveState';

/* ───────────── tyre spray: soft puffs thrown up behind the rear wheels on wet roads ───────────── */
const SPRAY = 240;
const sprayVert = /* glsl */ `
  attribute vec4 aSeed;
  uniform float uTime, uAmount, uSpeed, uScale;
  varying float vA;
  void main() {
    float side = aSeed.w < 0.5 ? -1.0 : 1.0;
    float life = fract(uTime * (0.8 + aSeed.z * 0.7) + aSeed.x);
    vec3 p;
    p.x = side * (0.84 + (aSeed.y - 0.5) * 0.35) + side * life * (0.2 + aSeed.y * 0.6);
    p.y = 0.08 + life * (0.35 + aSeed.z * 0.75);
    p.z = -1.95 - life * (1.5 + uSpeed * 0.2) * (0.6 + aSeed.y * 0.8);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = (0.3 + life * 1.1) * uScale / -mv.z;
    vA = pow(1.0 - life, 2.0) * uAmount * smoothstep(8.0, 22.0, uSpeed) * 0.2;
  }
`;
const sprayFrag = /* glsl */ `
  uniform vec3 uColor;
  varying float vA;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.0, d) * vA;
    if (a < 0.004) discard;
    gl_FragColor = vec4(uColor, a);
    ${GLSL_OUT}
  }
`;

function TireSpray() {
  const ds = useDrive();
  const fx = useSceneFx();
  const size = useThree((s) => s.size);
  const gl = useThree((s) => s.gl);
  const ref = useRef();
  const { geo, mat } = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SPRAY * 3), 3));
    const rnd = mulberry32(61);
    const seeds = new Float32Array(SPRAY * 4);
    for (let i = 0; i < seeds.length; i++) seeds[i] = rnd();
    g.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 4));
    const m = new THREE.ShaderMaterial({
      vertexShader: sprayVert,
      fragmentShader: sprayFrag,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uAmount: { value: 0 },
        uSpeed: { value: 20 },
        uScale: { value: 800 },
        uColor: { value: new THREE.Color('#cdd6e2') },
      },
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
    u.uTime.value = state.clock.elapsedTime;
    u.uAmount.value = Math.max(fx.rain, ds.wet * 0.6);
    u.uSpeed.value = ds.speed;
    u.uScale.value = size.height * gl.getPixelRatio() * 0.5;
    u.uColor.value.copy(fx.fogColor).multiplyScalar(0.9 - ds.night * 0.5);
    if (ref.current) {
      ref.current.visible = u.uAmount.value > 0.05;
      ref.current.position.x = ds.carX;
    }
  });
  return <points ref={ref} geometry={geo} material={mat} frustumCulled={false} visible={false} />;
}

/* ───────────── rain beads on the windscreen (cockpit view only, kept sparse so the road stays readable) ───────────── */
const glassVert = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;
const glassFrag = /* glsl */ `
  uniform float uTime, uAmount, uAspect;
  varying vec2 vUv;
  ${GLSL_NOISE}
  void main() {
    vec2 uv = vUv * vec2(uAspect, 1.0) * 9.0;
    vec2 id = floor(uv);
    vec2 f = fract(uv) - 0.5;
    float r = hash21(id);
    vec2 off = (vec2(hash21(id + 1.7), hash21(id + 3.3)) - 0.5) * 0.55;
    float life = 0.5 + 0.5 * sin(uTime * 0.25 + r * 40.0);
    float on = step(r, uAmount * 0.55) * smoothstep(0.0, 0.5, life);
    vec2 q = (f - off) * vec2(1.0, 1.2);
    float rad = 0.07 + 0.11 * hash21(id + 9.1);
    float d = length(q);
    float body = smoothstep(rad, rad * 0.55, d) * on;
    float rim = smoothstep(rad * 0.7, rad, d) * smoothstep(rad * 1.15, rad, d) * on;
    float hi = smoothstep(rad * 0.5, 0.0, length(q - vec2(-0.03, 0.04)));
    vec3 col = vec3(0.75, 0.82, 0.92) * (0.25 + hi * 1.2);
    float a = body * 0.2 + rim * 0.22 + hi * on * 0.25;
    if (a < 0.003) discard;
    gl_FragColor = vec4(col, a);
  }
`;

function Windscreen() {
  const ds = useDrive();
  const fx = useSceneFx();
  const size = useThree((s) => s.size);
  const ref = useRef();
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: glassVert,
        fragmentShader: glassFrag,
        transparent: true,
        depthTest: false,
        depthWrite: false,
        uniforms: { uTime: { value: 0 }, uAmount: { value: 0 }, uAspect: { value: 1.6 } },
      }),
    [],
  );
  const geo = useMemo(() => new THREE.PlaneGeometry(2, 2), []);
  useEffect(
    () => () => {
      mat.dispose();
      geo.dispose();
    },
    [mat, geo],
  );
  useFrame((state) => {
    const on = ds.cam === 'cockpit' && fx.rain > 0.05;
    if (ref.current) ref.current.visible = on;
    if (!on) return;
    mat.uniforms.uTime.value = state.clock.elapsedTime;
    mat.uniforms.uAmount.value = fx.rain;
    mat.uniforms.uAspect.value = size.width / size.height;
  });
  return <mesh ref={ref} geometry={geo} material={mat} frustumCulled={false} renderOrder={999} visible={false} />;
}

/* ───────────── rain + snow that streak past the moving car ───────────── */
const BOX = { x: 60, y: 28, z: 64 };
const ORIGIN = { x: -30, y: -3, z: -10 };
const precipVert = /* glsl */ `
  attribute vec4 aSeed;
  uniform float uAmount, uFallPhase, uWindPhase, uDistZ, uShutter, uWidthPx, uSpeed, uFall, uWind, uSway, uDpr;
  uniform vec2 uRes;
  varying float vAlpha;
  varying vec2 vUv;
  void main() {
    vec3 box = vec3(${BOX.x.toFixed(1)}, ${BOX.y.toFixed(1)}, ${BOX.z.toFixed(1)});
    vec3 p;
    p.x = mod(aSeed.x * box.x - uWindPhase + sin(uWindPhase * 0.4 + aSeed.w * 30.0) * uSway, box.x) + ${ORIGIN.x.toFixed(1)};
    p.y = mod(aSeed.y * box.y - uFallPhase * (0.85 + aSeed.w * 0.3), box.y) + ${ORIGIN.y.toFixed(1)};
    p.z = mod(aSeed.z * box.z - uDistZ, box.z) + ${ORIGIN.z.toFixed(1)};
    // velocity seen from the car: falling + the road rushing backwards + wind. The streak is head -> tail in screen space.
    vec3 vel = vec3(-uWind, -uFall, -uSpeed);
    float shutter = uShutter * (0.7 + 0.6 * aSeed.w);
    vec4 c0 = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
    vec4 c1 = projectionMatrix * modelViewMatrix * vec4(p - vel * shutter, 1.0);
    vUv = uv;
    float vis = step(0.5, min(c0.w, c1.w));
    float w0 = max(c0.w, 0.5);
    float w1 = max(c1.w, 0.5);
    vec2 s0 = c0.xy / w0;
    vec2 s1 = c1.xy / w1;
    float along = position.y + 0.5;
    float w = mix(w0, w1, along);
    vec2 s = mix(s0, s1, along) + vec2(position.x * uWidthPx * uDpr * 2.0 / uRes.x, 0.0);
    gl_Position = vec4(s * w, mix(c0.z, c1.z, along), w);
    gl_Position.xy += (1.0 - vis) * 4.0 * w;
    float on = step(aSeed.w, uAmount);
    vAlpha = vis * on * (1.0 - smoothstep(8.0, 62.0, w)) * smoothstep(0.6, 3.0, w) * (0.35 + 0.5 * aSeed.w);
  }
`;
const precipFrag = /* glsl */ `
  uniform vec3 uColor;
  uniform float uSoft;
  varying float vAlpha;
  varying vec2 vUv;
  void main() {
    vec2 d = abs(vUv - 0.5) * 2.0;
    float a = (1.0 - smoothstep(1.0 - uSoft, 1.0, d.x)) * (1.0 - smoothstep(0.6, 1.0, d.y)) * vAlpha;
    if (a < 0.004) discard;
    gl_FragColor = vec4(uColor, a);
    ${GLSL_OUT}
  }
`;

function Precip({ kind }) {
  const ds = useDrive();
  const fx = useSceneFx();
  const ref = useRef();
  const phase = useRef({ fall: 0, wind: 0 });
  const isRain = kind === 'rain';
  const count = isRain ? 6500 : 2600;
  const { geo, mat } = useMemo(() => {
    const quad = new THREE.PlaneGeometry(1, 1);
    const g = new THREE.InstancedBufferGeometry().copy(quad);
    quad.dispose();
    const rnd = mulberry32(isRain ? 11 : 12);
    const seeds = new Float32Array(count * 4);
    for (let i = 0; i < seeds.length; i++) seeds[i] = rnd();
    g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 4));
    g.instanceCount = count;
    const m = new THREE.ShaderMaterial({
      vertexShader: precipVert,
      fragmentShader: precipFrag,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uAmount: { value: 0 },
        uFallPhase: { value: 0 },
        uWindPhase: { value: 0 },
        uDistZ: { value: 0 },
        uShutter: { value: isRain ? 0.05 : 0.03 },
        uWidthPx: { value: isRain ? 1.3 : 3.2 },
        uDpr: { value: 1 },
        uRes: { value: new THREE.Vector2(800, 600) },
        uSpeed: { value: 20 },
        uFall: { value: isRain ? 15 : 1.6 },
        uWind: { value: 0 },
        uSway: { value: isRain ? 0 : 1.4 },
        uSoft: { value: isRain ? 0.5 : 1.0 },
        uColor: { value: new THREE.Color(isRain ? '#d6e6f7' : '#f2f7ff') },
      },
    });
    return { geo: g, mat: m };
  }, [isRain, count]);
  useEffect(
    () => () => {
      geo.dispose();
      mat.dispose();
    },
    [geo, mat],
  );
  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const u = mat.uniforms;
    u.uRes.value.set(state.size.width * state.viewport.dpr, state.size.height * state.viewport.dpr);
    u.uDpr.value = state.viewport.dpr;
    const amount = isRain ? fx.rain : fx.snow;
    const m = ref.current;
    if (m) {
      m.visible = amount > 0.01;
      m.position.copy(state.camera.position);
    }
    if (amount <= 0.01) return;
    const P = phase.current;
    const fall = isRain ? 15 + fx.storm * 4 : 1.6;
    const wind = (isRain ? 1.6 : 0.6) * fx.wind;
    P.fall = (P.fall + fall * dt) % BOX.y;
    P.wind = (P.wind + wind * dt) % BOX.x;
    u.uAmount.value = amount;
    u.uFallPhase.value = P.fall;
    u.uWindPhase.value = P.wind;
    u.uDistZ.value = ds.dist % BOX.z;
    u.uSpeed.value = ds.speed;
    u.uFall.value = fall;
    u.uWind.value = wind;
    // tint with the fog so rain reads in golden light and at night
    u.uColor.value.copy(fx.fogColor).lerp(WHITE, isRain ? 0.45 : 0.75).multiplyScalar(isRain ? 0.95 - ds.night * 0.55 : 1.05 - ds.night * 0.6);
  });
  return <mesh ref={ref} geometry={geo} material={mat} frustumCulled={false} visible={false} />;
}
const WHITE = new THREE.Color('#ffffff');

// Target intensities per weather id (eased towards each frame), same vocabulary as the other realms.
const TARGETS = {
  clear: { rain: 0, snow: 0, mist: 0, dark: 0, storm: 0, wind: 1 },
  rain: { rain: 0.8, snow: 0, mist: 0.25, dark: 0.4, storm: 0, wind: 1.5 },
  storm: { rain: 1, snow: 0, mist: 0.3, dark: 0.65, storm: 1, wind: 2.8 },
  snow: { rain: 0, snow: 1, mist: 0.3, dark: 0.14, storm: 0, wind: 0.8 },
  mist: { rain: 0, snow: 0, mist: 1, dark: 0.18, storm: 0, wind: 0.6 },
};

/** Eases the shared weather intensities (same fields WeatherFX drives for the other realms) and schedules lightning. */
function WeatherState({ weather }) {
  const fx = useSceneFx();
  const lightning = useRef({ next: 5, second: -1 });
  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = TARGETS[weather] || TARGETS.clear;
    const k = 1 - Math.exp(-dt * 1.4);
    fx.rain += (t.rain - fx.rain) * k;
    fx.snow += (t.snow - fx.snow) * k;
    fx.mist += (t.mist - fx.mist) * k;
    fx.dark += (t.dark - fx.dark) * k;
    fx.storm += (t.storm - fx.storm) * k;
    fx.wind += (t.wind - fx.wind) * k;
    fx.skyMix = Math.min(1, fx.mist * 0.7 + fx.rain * 0.4 + fx.snow * 0.45 + fx.dark * 0.35);
    const L = lightning.current;
    if (weather === 'storm') {
      L.next -= dt;
      if (L.next <= 0) {
        fx.flash = 1;
        L.next = 3 + Math.random() * 7;
        L.second = 0.09 + Math.random() * 0.12;
      }
      if (L.second > 0) {
        L.second -= dt;
        if (L.second <= 0) fx.flash = Math.max(fx.flash, 0.7);
      }
    }
    fx.flash *= Math.exp(-dt * 7);
    if (fx.flash < 0.002) fx.flash = 0;
  });
  return null;
}

/**
 * Weather for the drive: eased fx state + lightning (shared with the other realms through the scene fx),
 * rain and snow that streak past the moving car, tyre spray and windscreen beads. Wet asphalt and sea
 * state are driven from the same fx by CoastalEnvironment/Ocean; fog and light colour by DriveAtmosphere.
 */
export default function WeatherSystem({ weather }) {
  return (
    <>
      <WeatherState weather={weather} />
      <Precip kind="rain" />
      <Precip kind="snow" />
      <TireSpray />
      <Windscreen />
    </>
  );
}
