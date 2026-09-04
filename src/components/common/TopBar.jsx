import React, { useState, useEffect } from 'react';
import { BIOMES } from '../background/VectorForestScene';
import { Trees, Sparkles, Command, Eye, Sun, CloudRain, Clock } from 'lucide-react';

export default function TopBar({ currentBiome, weather, onOpenCmdPalette, zenMode, setZenMode }) {
  const [timeStr, setTimeStr] = useState('');
  const [dateStr, setDateStr] = useState('');

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTimeStr(now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
      setDateStr(now.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' }));
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  const biomeInfo = BIOMES[currentBiome] || BIOMES.pine;

  return (
    <header className="topbar-container">
      {/* Brand */}
      <div className="topbar-brand">
        <Trees size={16} className="topbar-brand-icon" />
        <span>AETHERIA</span>
      </div>

      {/* Clock */}
      <div className="topbar-clock">
        <Clock size={13} style={{ color: 'var(--text-muted)' }} />
        <span>{timeStr}</span>
        <span style={{ color: 'var(--text-muted)', fontSize: '11px', marginLeft: '4px' }}>• {dateStr}</span>
      </div>

      <div className="topbar-divider" />

      {/* Biome Status */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)' }}>
        <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: biomeInfo.accentColor, boxShadow: `0 0 8px ${biomeInfo.accentColor}` }} />
        <span>{biomeInfo.name}</span>
      </div>

      <div className="topbar-divider" />

      {/* Command Palette Button */}
      <button 
        onClick={onOpenCmdPalette}
        className="topbar-btn"
        title="Open Command Palette (Cmd+K)"
      >
        <Command size={12} />
        <span>Search & Actions</span>
        <kbd style={{ fontSize: '10px', background: 'rgba(255,255,255,0.1)', padding: '1px 5px', borderRadius: '4px', fontFamily: 'var(--font-mono)' }}>⌘K</kbd>
      </button>

      {/* Zen Mode Button */}
      <button
        onClick={() => setZenMode(!zenMode)}
        className={`topbar-btn ${zenMode ? 'active' : ''}`}
        title="Zen Sanctuary (Press H)"
      >
        <Eye size={13} />
        <span>Zen Sanctuary</span>
      </button>
    </header>
  );
}
