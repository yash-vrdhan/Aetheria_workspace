import React from 'react';
import { BIOMES } from './VectorForestScene';
import { Trees, Sparkles, Image, Sun, CloudRain, CloudLightning, Snowflake, CloudFog } from 'lucide-react';
import { WEATHER_OPTIONS } from '../3d/weatherOptions';

const WEATHER_ICONS = { Sun, CloudRain, CloudLightning, Snowflake, CloudFog };
const WEATHER_COLORS = { clear: '#f59e0b', rain: '#38bdf8', storm: '#a78bfa', snow: '#e0f2fe', mist: '#94a3b8' };

export default function SceneSelector({ currentBiome, setBiome, weather, setWeather, onClose }) {
  const vectorBiomes = Object.values(BIOMES).filter(b => b.category === 'vector');
  const photoBiomes = Object.values(BIOMES).filter(b => b.category === 'photo');
  const threeDBiomes = Object.values(BIOMES).filter(b => b.category === '3d');

  const renderBiomeButton = (biome) => {
    const isActive = currentBiome === biome.id;
    return (
      <button
        key={biome.id}
        onClick={() => setBiome(biome.id)}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          padding: '10px 14px',
          borderRadius: 'var(--radius-md)',
          background: isActive ? 'rgba(255, 255, 255, 0.12)' : 'rgba(255, 255, 255, 0.04)',
          border: isActive ? `1px solid ${biome.accentColor}` : '1px solid var(--glass-border)',
          color: 'var(--text-primary)',
          cursor: 'pointer',
          textAlign: 'left',
          transition: 'all 0.2s ease',
          boxShadow: isActive ? `0 0 16px ${biome.glowColor}` : 'none'
        }}
      >
        <div 
          style={{ 
            width: '12px', 
            height: '12px', 
            borderRadius: '50%', 
            background: biome.accentColor,
            boxShadow: `0 0 8px ${biome.accentColor}`,
            flexShrink: 0
          }} 
        />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: '13px', fontWeight: 600, color: isActive ? biome.accentColor : 'var(--text-primary)' }}>
            {biome.name}
          </div>
          <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '2px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {biome.tagline}
          </div>
        </div>
        {(biome.category === 'photo' || biome.category === '3d') && (
          <div style={{
            fontSize: '9px',
            fontWeight: 700,
            color: biome.accentColor,
            background: `${biome.accentColor}18`,
            padding: '2px 6px',
            borderRadius: '4px',
            letterSpacing: '0.5px',
            textTransform: 'uppercase',
            flexShrink: 0
          }}>
            {biome.category === '3d' ? '3D' : 'HD'}
          </div>
        )}
      </button>
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', maxHeight: '480px', overflowY: 'auto', paddingRight: '4px' }}>
      {/* 3D Interactive Scenes Section */}
      <div>
        <div style={{ 
          display: 'flex', 
          alignItems: 'center', 
          gap: '6px',
          fontSize: '11px', 
          fontWeight: 600, 
          color: 'var(--text-muted)', 
          textTransform: 'uppercase', 
          letterSpacing: '0.8px', 
          marginBottom: '8px' 
        }}>
          <Sparkles size={12} />
          3D Realms
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(1, 1fr)', gap: '8px' }}>
          {threeDBiomes.map(renderBiomeButton)}
        </div>
      </div>

      {/* Immersive Photo Scenes Section */}
      <div style={{ borderTop: '1px solid var(--glass-border)', paddingTop: '14px' }}>
        <div style={{ 
          display: 'flex', 
          alignItems: 'center', 
          gap: '6px',
          fontSize: '11px', 
          fontWeight: 600, 
          color: 'var(--text-muted)', 
          textTransform: 'uppercase', 
          letterSpacing: '0.8px', 
          marginBottom: '8px' 
        }}>
          <Image size={12} />
          Immersive Photo Scenes
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(1, 1fr)', gap: '8px' }}>
          {photoBiomes.map(renderBiomeButton)}
        </div>
      </div>

      {/* Vector Scenes Section */}
      <div style={{ borderTop: '1px solid var(--glass-border)', paddingTop: '14px' }}>
        <div style={{ 
          display: 'flex', 
          alignItems: 'center', 
          gap: '6px',
          fontSize: '11px', 
          fontWeight: 600, 
          color: 'var(--text-muted)', 
          textTransform: 'uppercase', 
          letterSpacing: '0.8px', 
          marginBottom: '8px' 
        }}>
          <Trees size={12} />
          Vector Realms
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(1, 1fr)', gap: '8px' }}>
          {vectorBiomes.map(renderBiomeButton)}
        </div>
      </div>

      {/* Weather Section */}
      <div style={{ borderTop: '1px solid var(--glass-border)', paddingTop: '14px' }}>
        <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: '8px' }}>
          Weather & Atmosphere
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
          {WEATHER_OPTIONS.map((opt) => {
            const Icon = WEATHER_ICONS[opt.icon] || Sun;
            const active = weather === opt.id;
            return (
              <button
                key={opt.id}
                onClick={() => setWeather(opt.id)}
                className={`btn-secondary ${active ? 'active' : ''}`}
                style={{
                  padding: '8px 8px',
                  fontSize: '12px',
                  border: active ? '1px solid var(--accent-current)' : '1px solid var(--glass-border)',
                  background: active ? 'rgba(255, 255, 255, 0.15)' : 'rgba(255, 255, 255, 0.04)'
                }}
              >
                <Icon size={14} style={{ color: WEATHER_COLORS[opt.id] }} /> {opt.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
