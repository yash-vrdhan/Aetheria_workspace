import React, { useEffect, useState } from 'react';

// Import scene background images
import himalayaImg from '../../assets/scenes/himalaya.jpg';
import sakuraJapanImg from '../../assets/scenes/sakura_japan.jpg';
import nordicFjordImg from '../../assets/scenes/nordic_fjord.jpg';
import tropicalBeachImg from '../../assets/scenes/tropical_beach.jpg';
import enchantedRedwoodImg from '../../assets/scenes/enchanted_redwood.jpg';

export const BIOMES = {
  // ──────────── 3D Interactive Scenes ────────────
  whisperingPines: {
    id: 'whisperingPines',
    name: 'Whispering Pines',
    tagline: 'A living pine forest with fireflies and drifting mist',
    accentColor: '#34d399',
    glowColor: 'rgba(52, 211, 153, 0.35)',
    category: '3d'
  },
  auroraLake: {
    id: 'auroraLake',
    name: 'Aurora Lake',
    tagline: 'Northern lights over a mirror-still mountain lake',
    accentColor: '#2dd4bf',
    glowColor: 'rgba(45, 212, 191, 0.35)',
    category: '3d'
  },
  skyGarden: {
    id: 'skyGarden',
    name: 'Sky Garden',
    tagline: 'Floating blossom islands above a sunset cloud sea',
    accentColor: '#f472b6',
    glowColor: 'rgba(244, 114, 182, 0.35)',
    category: '3d'
  },
  coastalDrive: {
    id: 'coastalDrive',
    name: 'Coastal Drive',
    tagline: 'Endless ocean highway at golden hour',
    accentColor: '#38bdf8',
    glowColor: 'rgba(56, 189, 248, 0.35)',
    category: '3d'
  },
  
  // ──────────── Original Vector Scenes ────────────
  pine: {
    id: 'pine',
    name: 'Misty Pine Highlands',
    tagline: 'Deep evergreen woods with floating morning mist',
    accentColor: '#10b981',
    glowColor: 'rgba(16, 185, 129, 0.35)',
    skyGradient: 'linear-gradient(180deg, #022c22 0%, #064e3b 45%, #065f46 80%, #047857 100%)',
    timeMode: 'morning',
    category: 'vector'
  },
  night: {
    id: 'night',
    name: 'Bioluminescent Glade',
    tagline: 'Mystic midnight grove illuminated by celestial glow',
    accentColor: '#818cf8',
    glowColor: 'rgba(129, 140, 248, 0.35)',
    skyGradient: 'linear-gradient(180deg, #030712 0%, #0f172a 40%, #1e1b4b 75%, #312e81 100%)',
    timeMode: 'night',
    category: 'vector'
  },
  autumn: {
    id: 'autumn',
    name: 'Autumn Amber Woods',
    tagline: 'Golden hour birch forests with warm falling foliage',
    accentColor: '#f59e0b',
    glowColor: 'rgba(245, 158, 11, 0.35)',
    skyGradient: 'linear-gradient(180deg, #451a03 0%, #78350f 40%, #9a3412 75%, #c2410c 100%)',
    timeMode: 'sunset',
    category: 'vector'
  },
  sakura: {
    id: 'sakura',
    name: 'Cherry Blossom Grove',
    tagline: 'Tranquil twilight sanctuary with drifting sakura petals',
    accentColor: '#f472b6',
    glowColor: 'rgba(244, 114, 182, 0.35)',
    skyGradient: 'linear-gradient(180deg, #1e1b4b 0%, #4c1d95 40%, #831843 75%, #be185d 100%)',
    timeMode: 'dusk',
    category: 'vector'
  },
  rainforest: {
    id: 'rainforest',
    name: 'Rainforest Canopy',
    tagline: 'Lush tropical flora washed by calming rain showers',
    accentColor: '#38bdf8',
    glowColor: 'rgba(56, 189, 248, 0.35)',
    skyGradient: 'linear-gradient(180deg, #082f49 0%, #0c4a6e 40%, #064e3b 75%, #022c22 100%)',
    timeMode: 'rain',
    category: 'vector'
  },

  // ──────────── Immersive Photo Scenes ────────────
  himalaya: {
    id: 'himalaya',
    name: 'Himalayan Peaks',
    tagline: 'Majestic snow-capped summits at golden hour',
    accentColor: '#f97316',
    glowColor: 'rgba(249, 115, 22, 0.35)',
    skyGradient: 'linear-gradient(180deg, #1c1917 0%, #292524 40%, #44403c 75%, #78716c 100%)',
    timeMode: 'golden',
    category: 'photo',
    backgroundImage: himalayaImg,
    overlayGradient: 'linear-gradient(180deg, rgba(28,25,23,0.3) 0%, rgba(28,25,23,0.15) 40%, rgba(28,25,23,0.25) 100%)',
    vignetteColor: 'rgba(28,25,23,0.7)'
  },
  sakuraJapan: {
    id: 'sakuraJapan',
    name: 'Spring Sakura Path',
    tagline: 'Dreamy cherry blossom forest in Japan',
    accentColor: '#ec4899',
    glowColor: 'rgba(236, 72, 153, 0.35)',
    skyGradient: 'linear-gradient(180deg, #4a044e 0%, #701a75 40%, #831843 75%, #be185d 100%)',
    timeMode: 'spring',
    category: 'photo',
    backgroundImage: sakuraJapanImg,
    overlayGradient: 'linear-gradient(180deg, rgba(74,4,78,0.25) 0%, rgba(74,4,78,0.1) 40%, rgba(74,4,78,0.3) 100%)',
    vignetteColor: 'rgba(74,4,78,0.6)'
  },
  nordicFjord: {
    id: 'nordicFjord',
    name: 'Nordic Aurora Fjord',
    tagline: 'Northern lights dancing over still fjord waters',
    accentColor: '#22d3ee',
    glowColor: 'rgba(34, 211, 238, 0.35)',
    skyGradient: 'linear-gradient(180deg, #042f2e 0%, #083344 40%, #164e63 75%, #155e75 100%)',
    timeMode: 'aurora',
    category: 'photo',
    backgroundImage: nordicFjordImg,
    overlayGradient: 'linear-gradient(180deg, rgba(4,47,46,0.2) 0%, rgba(4,47,46,0.05) 40%, rgba(4,47,46,0.25) 100%)',
    vignetteColor: 'rgba(4,47,46,0.65)'
  },
  tropicalBeach: {
    id: 'tropicalBeach',
    name: 'Tropical Paradise',
    tagline: 'Crystal waters and golden sunset on white sand',
    accentColor: '#fb923c',
    glowColor: 'rgba(251, 146, 60, 0.35)',
    skyGradient: 'linear-gradient(180deg, #1e3a5f 0%, #7c2d12 40%, #c2410c 75%, #ea580c 100%)',
    timeMode: 'sunset',
    category: 'photo',
    backgroundImage: tropicalBeachImg,
    overlayGradient: 'linear-gradient(180deg, rgba(30,58,95,0.2) 0%, rgba(30,58,95,0.05) 40%, rgba(30,58,95,0.15) 100%)',
    vignetteColor: 'rgba(30,58,95,0.55)'
  },
  enchantedRedwood: {
    id: 'enchantedRedwood',
    name: 'Enchanted Redwood',
    tagline: 'Ancient forest with mystical sunlight rays',
    accentColor: '#84cc16',
    glowColor: 'rgba(132, 204, 22, 0.35)',
    skyGradient: 'linear-gradient(180deg, #14532d 0%, #166534 40%, #15803d 75%, #16a34a 100%)',
    timeMode: 'morning',
    category: 'photo',
    backgroundImage: enchantedRedwoodImg,
    overlayGradient: 'linear-gradient(180deg, rgba(20,83,45,0.25) 0%, rgba(20,83,45,0.08) 40%, rgba(20,83,45,0.3) 100%)',
    vignetteColor: 'rgba(20,83,45,0.65)'
  }
};

// Photo-based background renderer
function PhotoScene({ biome, mousePos }) {
  const px = (mousePos.x - window.innerWidth / 2) / 80;
  const py = (mousePos.y - window.innerHeight / 2) / 80;

  return (
    <div className="photo-scene-container">
      {/* Photo background with subtle parallax */}
      <div
        className="photo-scene-image"
        style={{
          backgroundImage: `url(${biome.backgroundImage})`,
          transform: `translate(${px}px, ${py}px) scale(1.08)`,
        }}
      />

      {/* Color overlay for atmosphere */}
      <div
        className="photo-scene-overlay"
        style={{ background: biome.overlayGradient }}
      />

      {/* Vignette for depth */}
      <div
        className="photo-scene-vignette"
        style={{
          background: `radial-gradient(ellipse at center, transparent 45%, ${biome.vignetteColor} 100%)`
        }}
      />

      {/* Animated atmospheric mist at bottom */}
      <div className="photo-scene-mist" />
    </div>
  );
}

export default function VectorForestScene({ currentBiome = 'pine', mousePos = { x: 0, y: 0 } }) {
  const biome = BIOMES[currentBiome] || BIOMES.pine;
  const isPhoto = biome.category === 'photo';

  // Parallax offsets for vector scenes
  const px = (mousePos.x - window.innerWidth / 2) / 40;
  const py = (mousePos.y - window.innerHeight / 2) / 40;

  // For photo scenes, render the photo background
  if (isPhoto) {
    return (
      <div
        className="vector-forest-scene"
        style={{
          background: biome.skyGradient,
          transition: 'background 1s ease'
        }}
      >
        <PhotoScene biome={biome} mousePos={mousePos} />
      </div>
    );
  }

  // Original vector scene rendering (unchanged)
  return (
    <div 
      className="vector-forest-scene" 
      style={{ 
        background: BIOMES[currentBiome]?.skyGradient || BIOMES.pine.skyGradient,
        transition: 'background 1s ease'
      }}
    >
      {/* Dynamic Celestial Body (Sun/Moon/Aurora) */}
      <div 
        style={{
          position: 'absolute',
          top: currentBiome === 'night' ? '12%' : '18%',
          right: currentBiome === 'night' ? '22%' : '25%',
          transform: `translate(${px * 0.2}px, ${py * 0.2}px)`,
          transition: 'transform 0.2s cubic-bezier(0.16, 1, 0.3, 1), opacity 1s ease',
          pointerEvents: 'none',
          zIndex: 1
        }}
      >
        {currentBiome === 'night' ? (
          /* Bioluminescent Moon */
          <div style={{ position: 'relative', width: '110px', height: '110px' }}>
            <div style={{
              width: '100%',
              height: '100%',
              borderRadius: '50%',
              background: 'radial-gradient(circle at 35% 35%, #e0e7ff 0%, #a5b4fc 60%, #6366f1 100%)',
              boxShadow: '0 0 50px rgba(165, 180, 252, 0.7), 0 0 100px rgba(99, 102, 241, 0.4)'
            }} />
            {/* Crater details */}
            <div style={{ position: 'absolute', top: '25%', left: '35%', width: '18px', height: '18px', borderRadius: '50%', background: 'rgba(79, 70, 229, 0.25)' }} />
            <div style={{ position: 'absolute', top: '55%', left: '50%', width: '26px', height: '26px', borderRadius: '50%', background: 'rgba(79, 70, 229, 0.2)' }} />
            <div style={{ position: 'absolute', top: '40%', left: '20%', width: '12px', height: '12px', borderRadius: '50%', background: 'rgba(79, 70, 229, 0.25)' }} />
          </div>
        ) : (
          /* Ambient Golden/Warm Sun Flare */
          <div style={{
            width: '130px',
            height: '130px',
            borderRadius: '50%',
            background: currentBiome === 'autumn'
              ? 'radial-gradient(circle, #fef08a 0%, #f59e0b 55%, transparent 80%)'
              : currentBiome === 'sakura'
              ? 'radial-gradient(circle, #fce7f3 0%, #f472b6 50%, transparent 80%)'
              : 'radial-gradient(circle, #fef08a 0%, #34d399 50%, transparent 80%)',
            filter: 'blur(4px)',
            boxShadow: `0 0 80px ${BIOMES[currentBiome]?.glowColor || 'rgba(52, 211, 153, 0.5)'}`
          }} />
        )}
      </div>

      {/* Parallax Layer 1: Distant Mountain Silhouettes */}
      <svg 
        viewBox="0 0 1440 600" 
        preserveAspectRatio="none"
        style={{
          position: 'absolute',
          bottom: '15%',
          left: '-5%',
          width: '110%',
          height: '48%',
          transform: `translate(${px * 0.4}px, ${py * 0.3}px)`,
          transition: 'transform 0.1s ease-out',
          opacity: 0.85
        }}
      >
        <path 
          d="M0,320 L180,180 L360,260 L580,120 L820,240 L1080,140 L1300,280 L1440,200 L1440,600 L0,600 Z" 
          fill={
            currentBiome === 'night' ? '#0b0f19' :
            currentBiome === 'autumn' ? '#3d1607' :
            currentBiome === 'sakura' ? '#2e1065' :
            currentBiome === 'rainforest' ? '#042f2e' : '#063028'
          }
          opacity="0.6"
        />
      </svg>

      {/* Parallax Layer 2: Mid-range Forest Ridge */}
      <svg 
        viewBox="0 0 1440 500" 
        preserveAspectRatio="none"
        style={{
          position: 'absolute',
          bottom: '8%',
          left: '-5%',
          width: '110%',
          height: '52%',
          transform: `translate(${px * 0.7}px, ${py * 0.5}px)`,
          transition: 'transform 0.1s ease-out',
          opacity: 0.95
        }}
      >
        {/* Repeating stylized organic tree silhouettes */}
        <path 
          d="M0,280 Q70,220 140,260 Q210,180 290,250 Q380,190 460,270 Q550,170 650,260 Q760,190 870,270 Q980,180 1090,250 Q1200,200 1310,270 Q1380,220 1440,260 L1440,500 L0,500 Z" 
          fill={
            currentBiome === 'night' ? '#111827' :
            currentBiome === 'autumn' ? '#581c87' :
            currentBiome === 'sakura' ? '#4a044e' :
            currentBiome === 'rainforest' ? '#064e3b' : '#044337'
          }
        />
      </svg>

      {/* Parallax Layer 3: Foreground Detailed Tree Canopy and Pines */}
      <svg 
        viewBox="0 0 1440 600" 
        preserveAspectRatio="none"
        style={{
          position: 'absolute',
          bottom: 0,
          left: '-5%',
          width: '110%',
          height: '62%',
          transform: `translate(${px * 1.1}px, ${py * 0.8}px)`,
          transition: 'transform 0.1s ease-out'
        }}
      >
        {/* Layer of Rich Foreground Pine/Deciduous Trees with Stems */}
        <g fill={
          currentBiome === 'night' ? '#090d16' :
          currentBiome === 'autumn' ? '#270c03' :
          currentBiome === 'sakura' ? '#1f0729' :
          currentBiome === 'rainforest' ? '#022c22' : '#02251e'
        }>
          {/* Tree 1 (Left Pine) */}
          <polygon points="60,600 80,300 70,300 85,220 75,220 90,140 105,220 95,220 110,300 100,300 120,600" />
          <polygon points="90,140 70,200 110,200" />
          <polygon points="90,190 60,270 120,270" />
          <polygon points="90,260 50,360 130,360" />

          {/* Tree 2 (Pine) */}
          <polygon points="190,180 160,250 220,250" />
          <polygon points="190,240 150,330 230,330" />
          <polygon points="190,320 140,430 240,430" />
          <rect x="186" y="430" width="8" height="170" />

          {/* Tree 3 (Tall Center-Left Pine) */}
          <polygon points="340,90 305,170 375,170" />
          <polygon points="340,160 290,260 390,260" />
          <polygon points="340,250 270,370 410,370" />
          <polygon points="340,360 250,490 430,490" />
          <rect x="334" y="490" width="12" height="110" />

          {/* Tree 4 (Center Pine) */}
          <polygon points="560,160 530,230 590,230" />
          <polygon points="560,220 515,310 605,310" />
          <polygon points="560,300 500,410 620,410" />
          <rect x="556" y="410" width="8" height="190" />

          {/* Tree 5 (Center-Right Majestic Pine) */}
          <polygon points="820,110 780,200 860,200" />
          <polygon points="820,190 760,300 880,300" />
          <polygon points="820,290 735,420 905,420" />
          <polygon points="820,410 710,540 930,540" />
          <rect x="814" y="540" width="12" height="60" />

          {/* Tree 6 (Right Pine) */}
          <polygon points="1060,140 1025,230 1095,230" />
          <polygon points="1060,220 1010,330 1110,330" />
          <polygon points="1060,320 990,450 1130,450" />
          <rect x="1054" y="450" width="12" height="150" />

          {/* Tree 7 (Far Right Giant Pine) */}
          <polygon points="1280,80 1240,180 1320,180" />
          <polygon points="1280,170 1220,290 1340,290" />
          <polygon points="1280,280 1195,410 1365,410" />
          <polygon points="1280,400 1170,530 1390,530" />
          <rect x="1274" y="530" width="12" height="70" />

          {/* Rolling Foreground Ground Hill */}
          <path d="M0,450 Q300,380 650,440 Q1050,390 1440,430 L1440,600 L0,600 Z" />
        </g>
      </svg>

      {/* Atmospheric Mist Gradient at base */}
      <div 
        style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          width: '100%',
          height: '35%',
          background: currentBiome === 'night' 
            ? 'linear-gradient(to top, rgba(15, 23, 42, 0.7) 0%, transparent 100%)'
            : currentBiome === 'autumn'
            ? 'linear-gradient(to top, rgba(69, 26, 3, 0.6) 0%, transparent 100%)'
            : currentBiome === 'sakura'
            ? 'linear-gradient(to top, rgba(76, 29, 149, 0.5) 0%, transparent 100%)'
            : currentBiome === 'rainforest'
            ? 'linear-gradient(to top, rgba(8, 47, 73, 0.7) 0%, transparent 100%)'
            : 'linear-gradient(to top, rgba(6, 78, 59, 0.6) 0%, transparent 100%)',
          pointerEvents: 'none'
        }}
      />
    </div>
  );
}
