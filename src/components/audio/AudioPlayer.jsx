import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { soundSynth } from './SoundSynth';
import WaveformVisualizer from './WaveformVisualizer';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import { 
  Play, Pause, SkipForward, SkipBack, 
  Disc3, Plus, Sparkles, Tv, TvMinimal 
} from 'lucide-react';

function YoutubeIcon({ size = 16, style = {} }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" style={style}>
      <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
    </svg>
  );
}

const YT_PRESETS = [
  { id: 'jfKfPfyJRdk', name: 'Lofi Girl — Beats to Relax/Study', artist: 'Lofi Girl', genre: 'Lo-Fi Chill' },
  { id: '4xDzrJKXOOY', name: 'Lofi Girl — Synthwave Chill Radio', artist: 'Lofi Girl', genre: 'Synthwave' },
  { id: '5yx6BWlEVcY', name: 'Chillhop Radio — Jazzy Lo-Fi', artist: 'Chillhop Music', genre: 'Jazzy Lofi' },
  { id: 'DWcJFNfaw9c', name: 'Deep Focus Ambient Piano', artist: 'Focus Ambience', genre: 'Piano' },
  { id: 'lP26UCnoZGo', name: 'Rainy Night Coffee Shop Jazz', artist: 'Cafe Music BGM', genre: 'Coffee Jazz' }
];

const SYNTH_CHANNELS = [
  { id: 'lofi', name: 'Generative Lo-Fi Beats', artist: 'Aetheria Soundscape', genre: 'Neo-Soul Lofi' },
  { id: 'piano', name: 'Deep Focus Ambient Piano', artist: 'Solitude Reverie', genre: 'Ambient Piano' },
  { id: 'synth', name: 'Cozy Sunset Synthwave', artist: 'Neon Twilight', genre: 'Analog Synth' },
  { id: 'zen', name: '432Hz Solfeggio Meditation', artist: 'Harmonic Spirit', genre: 'Zen Drone' }
];

export default function AudioPlayer({ accentColor = '#34d399' }) {
  // Mode: 'youtube' or 'synth'
  const [playerMode, setPlayerMode] = useLocalStorage('aetheria_audio_mode', 'youtube');
  const [isPlaying, setIsPlaying] = useState(false);
  
  // YouTube State
  const [ytStations, setYtStations] = useLocalStorage('aetheria_yt_stations', YT_PRESETS);
  const [activeYtId, setActiveYtId] = useLocalStorage('aetheria_active_yt_id', YT_PRESETS[0].id);
  const [customUrl, setCustomUrl] = useState('');
  const [showVideo, setShowVideo] = useState(true);
  const [showAddUrl, setShowAddUrl] = useState(false);

  // Synth State
  const [synthIdx, setSynthIdx] = useState(0);
  const [volume] = useState(0.7);
  const [isMuted] = useState(false);

  // Extract YouTube ID from various URL formats
  const extractYouTubeId = (url) => {
    if (!url) return null;
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=|live\/)([^#&?]*).*/;
    const match = url.trim().match(regExp);
    return (match && match[2].length === 11) ? match[2] : (url.trim().length === 11 ? url.trim() : null);
  };

  const handleAddCustomUrl = (e) => {
    e.preventDefault();
    const id = extractYouTubeId(customUrl);
    if (!id) {
      alert('Please enter a valid YouTube video or live stream URL');
      return;
    }

    const newStation = {
      id: id,
      name: `Custom Stream (${id.slice(0, 5)})`,
      artist: 'Custom Stream',
      genre: 'Live Stream'
    };

    setYtStations(prev => [newStation, ...prev.filter(s => s.id !== id)]);
    setActiveYtId(id);
    setIsPlaying(true);
    setCustomUrl('');
    setShowAddUrl(false);
  };

  const activeYtStation = ytStations.find(s => s.id === activeYtId) || ytStations[0];
  const activeSynthChannel = SYNTH_CHANNELS[synthIdx];

  const togglePlay = () => {
    if (isPlaying) {
      if (playerMode === 'synth') {
        soundSynth.stopGenerativeLofi();
      }
      setIsPlaying(false);
    } else {
      if (playerMode === 'synth') {
        soundSynth.startGenerativeLofi(isMuted ? 0 : volume, activeSynthChannel.id);
      }
      setIsPlaying(true);
    }
  };

  const handleNext = () => {
    if (playerMode === 'youtube') {
      const currIdx = ytStations.findIndex(s => s.id === activeYtId);
      const nextIdx = (currIdx + 1) % ytStations.length;
      setActiveYtId(ytStations[nextIdx].id);
      setIsPlaying(true);
    } else {
      const nextIdx = (synthIdx + 1) % SYNTH_CHANNELS.length;
      setSynthIdx(nextIdx);
      if (isPlaying) {
        soundSynth.startGenerativeLofi(isMuted ? 0 : volume, SYNTH_CHANNELS[nextIdx].id);
      }
    }
  };

  const handlePrev = () => {
    if (playerMode === 'youtube') {
      const currIdx = ytStations.findIndex(s => s.id === activeYtId);
      const prevIdx = (currIdx - 1 + ytStations.length) % ytStations.length;
      setActiveYtId(ytStations[prevIdx].id);
      setIsPlaying(true);
    } else {
      const prevIdx = (synthIdx - 1 + SYNTH_CHANNELS.length) % SYNTH_CHANNELS.length;
      setSynthIdx(prevIdx);
      if (isPlaying) {
        soundSynth.startGenerativeLofi(isMuted ? 0 : volume, SYNTH_CHANNELS[prevIdx].id);
      }
    }
  };

  const handleSwitchMode = (mode) => {
    if (isPlaying && playerMode === 'synth') {
      soundSynth.stopGenerativeLofi();
    }
    setPlayerMode(mode);
    if (mode === 'synth' && isPlaying) {
      soundSynth.startGenerativeLofi(isMuted ? 0 : volume, activeSynthChannel.id);
    }
  };

  const selectYtStation = (id) => {
    setActiveYtId(id);
    setIsPlaying(true);
  };

  const selectSynthChannel = (idx) => {
    setSynthIdx(idx);
    if (!isPlaying) {
      setIsPlaying(true);
    }
    soundSynth.startGenerativeLofi(isMuted ? 0 : volume, SYNTH_CHANNELS[idx].id);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      {/* Mode Switcher Tabs: YouTube Live vs Generative Synth */}
      <div 
        style={{
          display: 'flex',
          background: 'rgba(255, 255, 255, 0.05)',
          padding: '3px',
          borderRadius: 'var(--radius-full)',
          border: '1px solid var(--glass-border)'
        }}
      >
        {[
          { key: 'youtube', label: 'YouTube Live Radio', icon: <YoutubeIcon size={13} />, bg: '#ef4444', fg: '#ffffff' },
          { key: 'synth', label: 'Generative Chords', icon: <Sparkles size={13} />, bg: accentColor, fg: '#030712' }
        ].map(opt => {
          const on = playerMode === opt.key;
          return (
            <button
              key={opt.key}
              onClick={() => handleSwitchMode(opt.key)}
              aria-pressed={on}
              style={{
                position: 'relative',
                flex: 1,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
                padding: '6px 12px',
                borderRadius: 'var(--radius-full)',
                background: 'transparent',
                color: on ? opt.fg : 'var(--text-secondary)',
                border: 'none',
                fontSize: '11px',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'color 0.15s'
              }}
            >
              {on && (
                <motion.span
                  layoutId="audio-mode-pill"
                  transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                  style={{ position: 'absolute', inset: 0, borderRadius: 'var(--radius-full)', background: opt.bg }}
                />
              )}
              <span style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: '6px', whiteSpace: 'nowrap' }}>
                {opt.icon}
                {opt.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Main Player Display */}
      {playerMode === 'youtube' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {/* Embedded YouTube Iframe */}
          <div 
            style={{
              position: 'relative',
              borderRadius: 'var(--radius-md)',
              overflow: 'hidden',
              background: '#000',
              border: '1px solid var(--glass-border)',
              height: showVideo ? '190px' : '0px',
              transition: 'height 0.3s ease'
            }}
          >
            {isPlaying && (
              <iframe
                width="100%"
                height="190"
                src={`https://www.youtube-nocookie.com/embed/${activeYtId}?autoplay=1&enablejsapi=1&origin=${window.location.origin}`}
                title="YouTube Focus Stream"
                frameBorder="0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                style={{ display: showVideo ? 'block' : 'none' }}
              />
            )}
            {!isPlaying && (
              <div 
                style={{ 
                  height: '190px', 
                  display: 'flex', 
                  flexDirection: 'column', 
                  alignItems: 'center', 
                  justifyContent: 'center',
                  background: 'radial-gradient(circle, #1e293b 0%, #0f172a 100%)',
                  gap: '8px'
                }}
              >
                <YoutubeIcon size={36} style={{ color: '#ef4444' }} />
                <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Click Play to start stream</span>
              </div>
            )}
          </div>

          {/* Current Track Info & Video View Toggle */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 4px' }}>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {activeYtStation?.name}
              </div>
              <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                {activeYtStation?.artist} • <span style={{ color: '#ef4444' }}>LIVE</span>
              </div>
            </div>

            <button 
              onClick={() => setShowVideo(!showVideo)} 
              className="btn-icon"
              style={{ width: '30px', height: '30px' }}
              title={showVideo ? 'Hide Video Screen' : 'Show Video Screen'}
            >
              {showVideo ? <TvMinimal size={14} /> : <Tv size={14} />}
            </button>
          </div>
        </div>
      ) : (
        /* Generative Synth Card */
        <div 
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '14px',
            padding: '12px',
            borderRadius: 'var(--radius-lg)',
            background: 'rgba(255, 255, 255, 0.04)',
            border: '1px solid var(--glass-border)'
          }}
        >
          <div 
            style={{
              width: '50px',
              height: '50px',
              borderRadius: '50%',
              background: 'radial-gradient(circle, #1e293b 30%, #0f172a 70%, #020617 100%)',
              border: '2px solid rgba(255, 255, 255, 0.15)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              animation: isPlaying ? 'rotateSlow 8s linear infinite' : 'none',
              boxShadow: isPlaying ? `0 0 20px ${accentColor}` : 'none'
            }}
          >
            <Disc3 size={24} style={{ color: isPlaying ? accentColor : 'var(--text-muted)' }} />
          </div>

          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {activeSynthChannel.name}
            </div>
            <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '2px' }}>
              {activeSynthChannel.artist} • <span style={{ color: accentColor }}>{activeSynthChannel.genre}</span>
            </div>
            <div style={{ marginTop: '6px' }}>
              <WaveformVisualizer isPlaying={isPlaying} accentColor={accentColor} />
            </div>
          </div>
        </div>
      )}

      {/* Play / Next / Prev Controls */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px' }}>
        <button onClick={handlePrev} className="btn-icon" title="Previous Station" aria-label="Previous station">
          <SkipBack size={15} />
        </button>

        <motion.button 
          onClick={togglePlay} 
          whileTap={{ scale: 0.92 }}
          transition={{ type: 'spring', stiffness: 500, damping: 30 }}
          className="btn-primary"
          style={{ 
            width: '46px', 
            height: '46px', 
            borderRadius: '50%', 
            padding: 0,
            background: playerMode === 'youtube' ? '#ef4444' : accentColor,
            boxShadow: playerMode === 'youtube' ? '0 0 16px rgba(239, 68, 68, 0.4)' : `0 0 16px ${accentColor}66`
          }}
          title={isPlaying ? 'Pause' : 'Play'}
          aria-label={isPlaying ? 'Pause' : 'Play'}
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={isPlaying ? 'pause' : 'play'}
              initial={{ scale: 0.5, opacity: 0, rotate: -40 }}
              animate={{ scale: 1, opacity: 1, rotate: 0 }}
              exit={{ scale: 0.5, opacity: 0, rotate: 40 }}
              transition={{ duration: 0.12 }}
              style={{ display: 'flex' }}
            >
              {isPlaying ? <Pause size={18} /> : <Play size={18} style={{ marginLeft: '2px' }} />}
            </motion.span>
          </AnimatePresence>
        </motion.button>

        <button onClick={handleNext} className="btn-icon" title="Next Station" aria-label="Next station">
          <SkipForward size={15} />
        </button>
      </div>

      {/* Custom YouTube Link Paste Form */}
      {playerMode === 'youtube' && (
        <div style={{ borderTop: '1px solid var(--glass-border)', paddingTop: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
            <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.8px' }}>
              Paste YouTube Live URL
            </span>
            <button 
              onClick={() => setShowAddUrl(!showAddUrl)}
              className="btn-secondary"
              style={{ padding: '3px 8px', fontSize: '10px' }}
            >
              <Plus size={11} /> {showAddUrl ? 'Close' : 'Add Stream'}
            </button>
          </div>

          <AnimatePresence initial={false}>
          {showAddUrl && (
            <motion.div
              key="add-url"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 420, damping: 38 }}
              style={{ overflow: 'hidden' }}
            >
            <form onSubmit={handleAddCustomUrl} style={{ display: 'flex', gap: '6px', marginBottom: '8px' }}>
              <input 
                type="text"
                placeholder="https://youtube.com/watch?v=..."
                value={customUrl}
                onChange={e => setCustomUrl(e.target.value)}
                className="input-glass"
                style={{ fontSize: '11px', padding: '6px 10px', flex: 1 }}
                autoFocus
              />
              <button type="submit" className="btn-primary" style={{ padding: '6px 12px', fontSize: '11px', background: '#ef4444' }}>
                Play
              </button>
            </form>
            </motion.div>
          )}
          </AnimatePresence>

          {/* YouTube Station List */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', maxHeight: '150px', overflowY: 'auto' }}>
            {ytStations.map((station) => {
              const isCurrent = activeYtId === station.id;
              return (
                <button
                  key={station.id}
                  onClick={() => selectYtStation(station.id)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '7px 10px',
                    borderRadius: 'var(--radius-md)',
                    background: isCurrent ? 'rgba(239, 68, 68, 0.15)' : 'rgba(255, 255, 255, 0.03)',
                    border: isCurrent ? '1px solid #ef4444' : '1px solid transparent',
                    color: isCurrent ? 'var(--text-primary)' : 'var(--text-secondary)',
                    fontSize: '11px',
                    cursor: 'pointer',
                    transition: 'var(--transition-fast)'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <YoutubeIcon size={13} style={{ color: isCurrent ? '#ef4444' : 'var(--text-muted)' }} />
                    <span style={{ fontWeight: isCurrent ? 600 : 400 }}>{station.name}</span>
                  </div>
                  {isCurrent && isPlaying && (
                    <span style={{ fontSize: '9px', color: '#ef4444', fontWeight: 700 }}>PLAYING</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Generative Synth Station List */}
      {playerMode === 'synth' && (
        <div style={{ borderTop: '1px solid var(--glass-border)', paddingTop: '10px' }}>
          <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: '6px' }}>
            Synth Soundscapes
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
            {SYNTH_CHANNELS.map((ch, idx) => {
              const isCurrent = synthIdx === idx;
              return (
                <button
                  key={ch.id}
                  onClick={() => selectSynthChannel(idx)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '7px 10px',
                    borderRadius: 'var(--radius-md)',
                    background: isCurrent ? 'rgba(255, 255, 255, 0.1)' : 'rgba(255, 255, 255, 0.03)',
                    border: isCurrent ? `1px solid ${accentColor}` : '1px solid transparent',
                    color: isCurrent ? 'var(--text-primary)' : 'var(--text-secondary)',
                    fontSize: '11px',
                    cursor: 'pointer',
                    transition: 'var(--transition-fast)'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Sparkles size={13} style={{ color: isCurrent ? accentColor : 'var(--text-muted)' }} />
                    <span style={{ fontWeight: isCurrent ? 600 : 400 }}>{ch.name}</span>
                  </div>
                  {isCurrent && isPlaying && (
                    <span style={{ fontSize: '9px', color: accentColor, fontWeight: 700 }}>PLAYING</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
