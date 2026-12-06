import React, { Suspense, lazy, memo } from 'react';
import SceneShell from '../3d/SceneShell';
import WeatherFX from '../3d/WeatherFX';

// Each realm is its own chunk, loaded the first time it is visited.
const WhisperingPines = lazy(() => import('../3d/realms/WhisperingPines'));
const AuroraLake = lazy(() => import('../3d/realms/AuroraLake'));
const SkyGarden = lazy(() => import('../3d/realms/SkyGarden'));
const Drive3DScene = lazy(() => import('./Drive3DScene'));

// Per-realm look: bloom strength/radius/threshold, exposure and the pre-load backdrop.
const REALMS = {
  whisperingPines: {
    Component: WhisperingPines,
    bloom: { strength: 0.5, radius: 0.7, threshold: 0.9 },
    exposure: 1.0,
    background: '#0c1d1a',
  },
  auroraLake: {
    Component: AuroraLake,
    bloom: { strength: 0.55, radius: 0.8, threshold: 0.7 },
    exposure: 1.1,
    background: '#02040f',
  },
  skyGarden: {
    Component: SkyGarden,
    bloom: { strength: 0.5, radius: 0.7, threshold: 0.88 },
    exposure: 1.0,
    background: '#2a1c66',
  },
};

function Realm3DScene({ biome, weather }) {
  if (biome === 'coastalDrive') {
    return (
      <Suspense fallback={<div style={{ position: 'absolute', inset: 0, background: '#0b1626' }} />}>
        <Drive3DScene weather={weather} />
      </Suspense>
    );
  }
  const realm = REALMS[biome] || REALMS.whisperingPines;
  const { Component } = realm;
  return (
    <SceneShell bloom={realm.bloom} exposure={realm.exposure} background={realm.background}>
      <Component key={biome} />
      <WeatherFX weather={weather} />
    </SceneShell>
  );
}

// memo: App re-renders on every mouse move, the 3D tree must not.
export default memo(Realm3DScene);
