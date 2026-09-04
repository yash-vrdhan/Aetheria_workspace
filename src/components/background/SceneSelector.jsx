import React from 'react';
import { BIOMES } from './VectorForestScene';
import { Trees, Sparkles, CloudRain, Sun, Moon, Flame, Mountain, Image } from 'lucide-react';

export default function SceneSelector({ currentBiome, setBiome, weather, setWeather, onClose }) {
  const vectorBiomes = Object.values(BIOMES).filter(b => b.category === 'vector');
  const photoBiomes = Object.values(BIOMES).filter(b => b.category === 'photo');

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
        {biome.category === 'photo' && (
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
            HD
          </div>
        )}
      </button>
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', maxHeight: '480px', overflowY: 'auto', paddingRight: '4px' }}>
      {/* Immersive Photo Scenes Section */}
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
        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            onClick={() => setWeather('clear')}
            className={`btn-secondary ${weather === 'clear' ? 'active' : ''}`}
            style={{
              flex: 1,
              padding: '8px 12px',
              fontSize: '12px',
              border: weather === 'clear' ? '1px solid var(--accent-current)' : '1px solid var(--glass-border)',
              background: weather === 'clear' ? 'rgba(255, 255, 255, 0.15)' : 'rgba(255, 255, 255, 0.04)'
            }}
          >
            <Sun size={14} style={{ color: '#f59e0b' }} /> Clear Sky
          </button>

          <button
            onClick={() => setWeather('rain')}
            className={`btn-secondary ${weather === 'rain' ? 'active' : ''}`}
            style={{
              flex: 1,
              padding: '8px 12px',
              fontSize: '12px',
              border: weather === 'rain' ? '1px solid var(--accent-current)' : '1px solid var(--glass-border)',
              background: weather === 'rain' ? 'rgba(255, 255, 255, 0.15)' : 'rgba(255, 255, 255, 0.04)'
            }}
          >
            <CloudRain size={14} style={{ color: '#38bdf8' }} /> Rain Shower
          </button>
        </div>
      </div>
    </div>
  );
}
