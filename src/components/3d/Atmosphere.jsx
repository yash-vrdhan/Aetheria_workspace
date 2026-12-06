import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useSceneFx } from './sceneContext';

const STORM_GREY = new THREE.Color('#252f3d');
const SNOW_WHITE = new THREE.Color('#dfe9f5');
const MIST_GREY = new THREE.Color('#aab6c0');
const FLASH = new THREE.Color('#cfe0ff');

/**
 * Per-realm lights + fog that react to the shared weather state.
 * palette: { bright (0..1 daylight), fog, fogDensity, hemiSky, hemiGround, hemiIntensity, sun, sunIntensity, sunPosition, bg? }
 * Writes the eased fog color to fx.fogColor so custom sky shaders can blend into it.
 */
export default function Atmosphere({ palette }) {
  const fx = useSceneFx();
  const scene = useThree((s) => s.scene);
  const hemi = useRef();
  const sun = useRef();
  const fog = useMemo(() => new THREE.FogExp2(palette.fog, palette.fogDensity), [palette.fog, palette.fogDensity]);
  const tmp = useMemo(
    () => ({ base: new THREE.Color(palette.fog), sky: new THREE.Color(palette.hemiSky), sun: new THREE.Color(palette.sun), tint: new THREE.Color() }),
    [palette],
  );
  const bgColor = useMemo(() => new THREE.Color(palette.fog), [palette.fog]);

  useFrame(() => {
    // fog color: base -> storm grey -> snow white / mist grey -> lightning flash
    const c = fx.fogColor.copy(tmp.base);
    c.lerp(STORM_GREY, fx.dark * 0.8);
    const b = 0.12 + 0.88 * (palette.bright ?? 1); // snow/mist stay dark at night
    c.lerp(tmp.tint.copy(SNOW_WHITE).multiplyScalar(b), fx.snow * 0.55);
    c.lerp(tmp.tint.copy(MIST_GREY).multiplyScalar(b), fx.mist * 0.45);
    c.lerp(FLASH, fx.flash * 0.6);
    fog.color.copy(c);
    fog.density = palette.fogDensity * (1 + fx.mist * 2.6 + fx.rain * 0.5 + fx.snow * 0.6);
    scene.fog = fog;
    scene.background = bgColor.copy(c);

    if (hemi.current) {
      hemi.current.intensity = palette.hemiIntensity * (1 - fx.dark * 0.4) + fx.flash * 2.2;
      hemi.current.color.copy(tmp.sky).lerp(SNOW_WHITE, fx.snow * 0.4);
    }
    if (sun.current) {
      sun.current.intensity = palette.sunIntensity * (1 - fx.dark * 0.85) * (1 - fx.mist * 0.45) + fx.flash * 6;
      sun.current.color.copy(tmp.sun).lerp(SNOW_WHITE, fx.snow * 0.5).lerp(FLASH, fx.flash);
    }
  });

  return (
    <>
      <hemisphereLight ref={hemi} args={[palette.hemiSky, palette.hemiGround, palette.hemiIntensity]} />
      <directionalLight ref={sun} position={palette.sunPosition} intensity={palette.sunIntensity} color={palette.sun} />
    </>
  );
}
