import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import VectorForestScene, { BIOMES } from './VectorForestScene';
import ForestCanvas3D from './ForestCanvas3D';
import Realm3DScene from './Realm3DScene';

const reducedMotion = () => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/**
 * Renders the active biome (3D realm or 2D vector/photo scene) and hides the swap
 * behind a full-screen overlay tinted with the new accent color (~700ms total).
 */
export default function BackgroundStage({ currentBiome, weather, mousePos }) {
  const [shown, setShown] = useState(currentBiome);
  const overlay = useRef(null);
  const tl = useRef(null);

  useEffect(() => {
    if (currentBiome === shown) return undefined;
    const el = overlay.current;
    const accent = (BIOMES[currentBiome] || BIOMES.whisperingPines).accentColor;
    el.style.background = `radial-gradient(ellipse at 50% 55%, ${accent}38 0%, #04070b 72%)`;
    const quick = reducedMotion();
    tl.current?.kill();
    tl.current = gsap
      .timeline()
      .to(el, { opacity: 1, duration: quick ? 0.12 : 0.34, ease: 'power2.in' })
      .call(() => setShown(currentBiome))
      .to(el, { opacity: 0, duration: quick ? 0.15 : 0.36, ease: 'power2.out', delay: 0.04 });
    return undefined;
    // `shown` is only changed by this effect's own timeline
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentBiome]);

  useEffect(() => () => tl.current?.kill(), []);

  const info = BIOMES[shown] || BIOMES.whisperingPines;
  const biomeId = BIOMES[shown] ? shown : 'whisperingPines';

  return (
    <>
      {info.category === '3d' ? (
        <Realm3DScene biome={biomeId} weather={weather} />
      ) : (
        <>
          <VectorForestScene currentBiome={shown} mousePos={mousePos} />
          <ForestCanvas3D currentBiome={shown} weather={weather} mousePos={mousePos} />
        </>
      )}
      <div
        ref={overlay}
        aria-hidden="true"
        style={{ position: 'absolute', inset: 0, opacity: 0, pointerEvents: 'none', zIndex: 40 }}
      />
    </>
  );
}
