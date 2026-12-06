import React, { Component, Suspense, useEffect, useMemo, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { AdaptiveDpr, PerformanceMonitor } from '@react-three/drei';
import * as THREE from 'three';
import PostFX from './PostFX';
import { SceneFxContext, createFx, prefersReducedMotion } from './sceneContext';
import VectorForestScene from '../background/VectorForestScene';

/** If WebGL or a realm blows up, fall back to the 2D vector forest instead of a blank screen. */
class SceneErrorBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error) {
    console.warn('[Aetheria] 3D scene failed, using vector fallback:', error?.message || error);
  }
  render() {
    if (this.state.failed) return <VectorForestScene currentBiome="pine" />;
    return this.props.children;
  }
}

const MAX_DPR = Math.min(typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1, 2);

/**
 * Shared full-screen R3F canvas for every realm: ACES tone mapping, sRGB output,
 * adaptive resolution, bloom/grade post-FX and a paused render loop while the tab is hidden.
 */
export default function SceneShell({ children, bloom, exposure = 1, background = '#05080c' }) {
  const [dpr, setDpr] = useState(MAX_DPR);
  const [hidden, setHidden] = useState(() => typeof document !== 'undefined' && document.hidden);
  const fx = useMemo(() => {
    const f = createFx();
    f.reduced = prefersReducedMotion();
    return f;
  }, []);

  // Save battery: stop rendering entirely while the tab is hidden.
  useEffect(() => {
    const onVis = () => setHidden(document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  return (
    <SceneErrorBoundary>
      <div style={{ position: 'absolute', inset: 0, background }}>
        <Canvas
          dpr={dpr}
          frameloop={hidden ? 'never' : 'always'}
          eventSource={document.documentElement}
          eventPrefix="client"
          camera={{ position: [0, 4, 20], fov: 50, near: 0.1, far: 900 }}
          gl={{ antialias: true, powerPreference: 'high-performance', alpha: false }}
          onCreated={(st) => {
            const { gl } = st;
            gl.toneMapping = THREE.ACESFilmicToneMapping;
            gl.outputColorSpace = THREE.SRGBColorSpace;
          }}
          style={{ position: 'absolute', inset: 0 }}
        >
          <ExposureSync exposure={exposure} />
          <PerformanceMonitor
            flipflops={3}
            onChange={({ factor }) => setDpr(Math.min(MAX_DPR, Math.max(1, 0.8 + factor * 1.2)))}
            onFallback={() => {
              fx.low = true;
              setDpr(1);
            }}
          />
          <AdaptiveDpr />
          <SceneFxContext.Provider value={fx}>
            <Suspense fallback={null}>{children}</Suspense>
            <PostFX enabled strength={bloom?.strength} radius={bloom?.radius} threshold={bloom?.threshold} />
          </SceneFxContext.Provider>
        </Canvas>
      </div>
    </SceneErrorBoundary>
  );
}

function ExposureSync({ exposure }) {
  const gl = useThree((st) => st.gl);
  useEffect(() => {
    gl.toneMappingExposure = exposure;
  }, [gl, exposure]);
  return null;
}
