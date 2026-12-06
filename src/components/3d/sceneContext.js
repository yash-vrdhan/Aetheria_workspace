import { createContext, useContext } from 'react';
import * as THREE from 'three';

/**
 * Mutable per-scene state shared by the weather system, atmosphere, sky shaders and
 * post-processing. Plain object mutated inside useFrame - never React state - so
 * nothing re-renders while weather eases in and out.
 */
export function createFx() {
  return {
    // eased weather intensities, 0..1
    rain: 0,
    snow: 0,
    mist: 0,
    dark: 0,
    storm: 0,
    flash: 0, // lightning pulse, decays on its own
    wind: 1,
    skyMix: 0, // how much skies should blend toward the fog color
    fogColor: new THREE.Color('#9fb4c4'),
    low: false, // weak GPU: post-processing off
    reduced: false, // prefers-reduced-motion
  };
}

export const SceneFxContext = createContext(null);
export const useSceneFx = () => useContext(SceneFxContext);

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
