import React, { useState } from 'react';
import { motion } from 'motion/react';
import { soundSynth } from './SoundSynth';
import { 
  CloudRain, Wind, Waves, Bird, Bug, Flame, CloudLightning, 
  Sparkles
} from 'lucide-react';

const SOUNDS = [
  { id: 'rain', name: 'Rainfall', icon: CloudRain, color: '#38bdf8' },
  { id: 'wind', name: 'Breeze', icon: Wind, color: '#94a3b8' },
  { id: 'birds', name: 'Songbirds', icon: Bird, color: '#34d399' },
  { id: 'stream', name: 'River Stream', icon: Waves, color: '#60a5fa' },
  { id: 'crickets', name: 'Crickets', icon: Bug, color: '#a78bfa' },
  { id: 'campfire', name: 'Campfire', icon: Flame, color: '#fb923c' },
  { id: 'thunder', name: 'Thunder', icon: CloudLightning, color: '#facc15' },
  { id: 'noise', name: 'Pink Noise', icon: Sparkles, color: '#e879f9' }
];

const PRESETS = [
  { name: 'Rainy Forest Cabin', values: { rain: 0.6, thunder: 0.35, campfire: 0.5, wind: 0.2 } },
  { name: 'Sunny Bird Meadow', values: { birds: 0.65, wind: 0.3, stream: 0.45 } },
  { name: 'Midnight Campfire', values: { campfire: 0.7, crickets: 0.5, wind: 0.25 } },
  { name: 'Deep Flow State', values: { stream: 0.35, noise: 0.45, rain: 0.25 } }
];

export default function AmbientMixer({ accentColor = '#34d399' }) {
  // Seed from the live synth so reopening the window shows what is actually playing.
  const [volumes, setVolumes] = useState(() =>
    Object.fromEntries(SOUNDS.map(({ id }) => [id, soundSynth.channels?.[id]?.gain?.gain?.value ?? 0]))
  );

  const handleVolumeChange = (id, value) => {
    const val = parseFloat(value);
    setVolumes(prev => ({ ...prev, [id]: val }));
    soundSynth.setChannelVolume(id, val);
  };

  const applyPreset = (preset) => {
    const newVolumes = {
      rain: 0,
      wind: 0,
      birds: 0,
      stream: 0,
      crickets: 0,
      campfire: 0,
      thunder: 0,
      noise: 0,
      ...preset.values
    };
    setVolumes(newVolumes);
    Object.keys(newVolumes).forEach(id => {
      soundSynth.setChannelVolume(id, newVolumes[id]);
    });
  };

  const handleMuteAll = () => {
    const zeroVolumes = {
      rain: 0,
      wind: 0,
      birds: 0,
      stream: 0,
      crickets: 0,
      campfire: 0,
      thunder: 0,
      noise: 0
    };
    setVolumes(zeroVolumes);
    Object.keys(zeroVolumes).forEach(id => {
      soundSynth.setChannelVolume(id, 0);
    });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Soundscape Presets */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
          <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.8px' }}>
            Atmospheric Mix Presets
          </span>
          <button 
            onClick={handleMuteAll}
            style={{ 
              background: 'transparent', 
              border: 'none', 
              color: 'var(--text-muted)', 
              fontSize: '11px', 
              cursor: 'pointer',
              textDecoration: 'underline'
            }}
          >
            Mute All
          </button>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '6px' }}>
          {PRESETS.map(p => (
            <motion.button
              key={p.name}
              onClick={() => applyPreset(p)}
              whileTap={{ scale: 0.96 }}
              transition={{ type: 'spring', stiffness: 500, damping: 30 }}
              className="btn-secondary"
              style={{ padding: '6px 10px', fontSize: '11px', justifyContent: 'flex-start' }}
            >
              <Sparkles size={12} style={{ color: accentColor }} />
              <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.name}</span>
            </motion.button>
          ))}
        </div>
      </div>

      {/* 8-Channel Mixer Sliders */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.8px' }}>
          Sound Channels
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '10px' }}>
          {SOUNDS.map(sound => {
            const Icon = sound.icon;
            const currentVal = volumes[sound.id] || 0;
            const isActive = currentVal > 0;

            return (
              <motion.div
                key={sound.id}
                initial={false}
                animate={{
                  backgroundColor: isActive ? 'rgba(255, 255, 255, 0.08)' : 'rgba(255, 255, 255, 0.03)',
                  borderColor: isActive ? sound.color : 'rgba(255, 255, 255, 0.1)'
                }}
                transition={{ duration: 0.2 }}
                style={{
                  padding: '10px',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '6px'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Icon size={14} style={{ color: isActive ? sound.color : 'var(--text-muted)' }} />
                    <span style={{ fontSize: '12px', fontWeight: 500, color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)' }}>
                      {sound.name}
                    </span>
                  </div>
                  <span style={{ fontSize: '10px', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>
                    {Math.round(currentVal * 100)}%
                  </span>
                </div>

                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.02"
                  value={currentVal}
                  onChange={(e) => handleVolumeChange(sound.id, e.target.value)}
                  aria-label={`${sound.name} volume`}
                />
              </motion.div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
