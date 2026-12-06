import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useSceneFx } from './sceneContext';
import { GLSL_OUT, mulberry32 } from './proc';

// Target intensities per weather id (eased towards each frame).
const TARGETS = {
  clear: { rain: 0, snow: 0, mist: 0, dark: 0, storm: 0, wind: 1 },
  rain: { rain: 0.8, snow: 0, mist: 0.25, dark: 0.35, storm: 0, wind: 1.5 },
  storm: { rain: 1, snow: 0, mist: 0.3, dark: 0.6, storm: 1, wind: 2.8 },
  snow: { rain: 0, snow: 1, mist: 0.3, dark: 0.12, storm: 0, wind: 0.8 },
  mist: { rain: 0, snow: 0, mist: 1, dark: 0.18, storm: 0, wind: 0.6 },
};

const RAIN_COUNT = 7000;
const SNOW_COUNT = 3200;
const BOX = 70; // width/depth of the weather volume that follows the camera
const HEIGHT = 40;

const rainVert = /* glsl */ `
  attribute vec4 aSeed;
  uniform float uTime, uAmount, uWind;
  varying float vAlpha;
  void main() {
    float speed = 26.0 + aSeed.z * 10.0;
    vec3 p;
    p.y = mod(aSeed.y * ${HEIGHT.toFixed(1)} - uTime * speed, ${HEIGHT.toFixed(1)}) - 4.0;
    p.x = (aSeed.x - 0.5) * ${BOX.toFixed(1)} + p.y * 0.12 * uWind;
    p.z = (aSeed.z - 0.5) * ${BOX.toFixed(1)};
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    // streak direction in view space (falling, slanted by wind)
    vec3 dir = normalize((viewMatrix * vec4(-0.12 * uWind, -1.0, 0.0, 0.0)).xyz);
    vec3 side = normalize(cross(dir, normalize(mv.xyz)));
    float len = 0.9 + aSeed.w * 0.7;
    mv.xyz += dir * position.y * len + side * position.x * 0.05;
    gl_Position = projectionMatrix * mv;
    float on = step(aSeed.w, uAmount);                // density grows with intensity
    float dist = -mv.z;
    vAlpha = on * smoothstep(60.0, 8.0, dist) * (0.4 + 0.45 * aSeed.w);
  }
`;
const rainFrag = /* glsl */ `
  uniform vec3 uColor;
  varying float vAlpha;
  void main() { gl_FragColor = vec4(uColor, vAlpha);
    ${GLSL_OUT}
  }
`;

const snowVert = /* glsl */ `
  attribute vec4 aSeed;
  uniform float uTime, uAmount, uScale;
  varying float vAlpha;
  void main() {
    float speed = 1.1 + aSeed.w * 1.3;
    vec3 p;
    p.y = mod(aSeed.y * ${HEIGHT.toFixed(1)} - uTime * speed, ${HEIGHT.toFixed(1)}) - 4.0;
    p.x = (aSeed.x - 0.5) * ${BOX.toFixed(1)} + sin(uTime * 0.6 + aSeed.z * 20.0) * 1.2 + uTime * 0.2;
    p.x = mod(p.x + ${(BOX / 2).toFixed(1)}, ${BOX.toFixed(1)}) - ${(BOX / 2).toFixed(1)};
    p.z = (aSeed.z - 0.5) * ${BOX.toFixed(1)} + cos(uTime * 0.5 + aSeed.x * 17.0) * 1.0;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = (0.07 + aSeed.w * 0.09) * uScale / -mv.z;
    vAlpha = step(aSeed.w, uAmount) * smoothstep(55.0, 6.0, -mv.z) * 0.9;
  }
`;
const snowFrag = /* glsl */ `
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.1, d) * vAlpha;
    if (a < 0.01) discard;
    gl_FragColor = vec4(vec3(0.92, 0.96, 1.0), a);
    ${GLSL_OUT}
  }
`;

/**
 * Weather for every 3D realm. Eases the shared `fx` intensities, schedules lightning,
 * and renders GPU-animated rain streaks + snow flakes inside a volume that follows the camera.
 * Realm lighting/fog/sky read `fx` (see Atmosphere) so the whole scene reacts.
 */
export default function WeatherFX({ weather = 'clear' }) {
  const fx = useSceneFx();
  const group = useRef();
  const rainRef = useRef();
  const snowRef = useRef();
  const size = useThree((s) => s.size);
  const gl = useThree((s) => s.gl);
  const lightning = useRef({ next: 5, second: -1 });

  const rain = useMemo(() => {
    const quad = new THREE.PlaneGeometry(1, 1);
    const geo = new THREE.InstancedBufferGeometry().copy(quad);
    quad.dispose();
    const rnd = mulberry32(11);
    const seeds = new Float32Array(RAIN_COUNT * 4);
    for (let i = 0; i < seeds.length; i++) seeds[i] = rnd();
    geo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 4));
    geo.instanceCount = RAIN_COUNT;
    const mat = new THREE.ShaderMaterial({
      vertexShader: rainVert,
      fragmentShader: rainFrag,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uAmount: { value: 0 },
        uWind: { value: 1 },
        uColor: { value: new THREE.Color('#d2e4f8') },
      },
    });
    return { geo, mat };
  }, []);

  const snow = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SNOW_COUNT * 3), 3));
    const rnd = mulberry32(12);
    const seeds = new Float32Array(SNOW_COUNT * 4);
    for (let i = 0; i < seeds.length; i++) seeds[i] = rnd();
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 4));
    const mat = new THREE.ShaderMaterial({
      vertexShader: snowVert,
      fragmentShader: snowFrag,
      transparent: true,
      depthWrite: false,
      uniforms: { uTime: { value: 0 }, uAmount: { value: 0 }, uScale: { value: 800 } },
    });
    return { geo, mat };
  }, []);

  useEffect(
    () => () => {
      rain.geo.dispose();
      rain.mat.dispose();
      snow.geo.dispose();
      snow.mat.dispose();
    },
    [rain, snow],
  );

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = TARGETS[weather] || TARGETS.clear;
    const k = 1 - Math.exp(-dt * 1.4); // ~2s easing
    fx.rain += (t.rain - fx.rain) * k;
    fx.snow += (t.snow - fx.snow) * k;
    fx.mist += (t.mist - fx.mist) * k;
    fx.dark += (t.dark - fx.dark) * k;
    fx.storm += (t.storm - fx.storm) * k;
    fx.wind += (t.wind - fx.wind) * k;
    fx.skyMix = Math.min(1, fx.mist * 0.75 + fx.rain * 0.35 + fx.snow * 0.4 + fx.dark * 0.3);

    // Lightning: bright flash, short pause, weaker second strike, exponential decay.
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

    // Follow the camera so the volume always surrounds the view.
    const g = group.current;
    if (g) g.position.set(state.camera.position.x, state.camera.position.y - 6, state.camera.position.z);

    const time = state.clock.elapsedTime;
    const rm = rain.mat.uniforms;
    rm.uTime.value = time;
    rm.uAmount.value = fx.rain;
    rm.uWind.value = fx.wind;
    if (rainRef.current) rainRef.current.visible = fx.rain > 0.01;

    const sm = snow.mat.uniforms;
    sm.uTime.value = time;
    sm.uAmount.value = fx.snow;
    sm.uScale.value = size.height * gl.getPixelRatio() * 0.5;
    if (snowRef.current) snowRef.current.visible = fx.snow > 0.01;
  });

  return (
    <group ref={group}>
      <mesh ref={rainRef} geometry={rain.geo} material={rain.mat} frustumCulled={false} visible={false} />
      <points ref={snowRef} geometry={snow.geo} material={snow.mat} frustumCulled={false} visible={false} />
    </group>
  );
}
