import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { BIOMES } from '../background/VectorForestScene';
import { Trees, Command, Eye, Clock } from 'lucide-react';

const ROLL = {
  initial: { y: '70%', opacity: 0 },
  animate: { y: 0, opacity: 1 },
  exit: { y: '-70%', opacity: 0 },
};

// One digit that rolls vertically only when its own value changes.
function RollDigit({ value }) {
  return (
    <span className="roll-digit">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={value}
          variants={ROLL}
          initial="initial"
          animate="animate"
          exit="exit"
          transition={{ type: 'spring', stiffness: 500, damping: 36, mass: 0.6 }}
          style={{ display: 'inline-block' }}
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

export default function TopBar({ currentBiome, onOpenCmdPalette, zenMode, setZenMode }) {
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
        <span className="roll-clock" aria-label={timeStr} role="timer">
          {[...timeStr].map((ch, i) => (/\d/.test(ch) ? <RollDigit key={i} value={ch} /> : <span key={i}>{ch}</span>))}
        </span>
        <span className="topbar-date" style={{ color: 'var(--text-muted)', fontSize: '11px', marginLeft: '4px', whiteSpace: 'nowrap' }}>• {dateStr}</span>
      </div>

      <div className="topbar-divider" />

      {/* Biome Status */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)' }}>
        <motion.div
          animate={{ backgroundColor: biomeInfo.accentColor, boxShadow: `0 0 8px ${biomeInfo.accentColor}` }}
          transition={{ duration: 0.4 }}
          style={{ width: '8px', height: '8px', borderRadius: '50%' }}
        />
        <span className="topbar-biome-name">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={biomeInfo.name}
              initial={{ opacity: 0, filter: 'blur(3px)' }}
              animate={{ opacity: 1, filter: 'blur(0px)' }}
              exit={{ opacity: 0, filter: 'blur(3px)' }}
              transition={{ duration: 0.22 }}
              style={{ display: 'inline-block', whiteSpace: 'nowrap' }}
            >
              {biomeInfo.name}
            </motion.span>
          </AnimatePresence>
        </span>
      </div>

      <div className="topbar-divider" />

      {/* Command Palette Button */}
      <button 
        onClick={onOpenCmdPalette}
        className="topbar-btn"
        title="Open Command Palette (Cmd+K)"
      >
        <Command size={12} />
        <span className="topbar-btn-label">Search & Actions</span>
        <kbd style={{ fontSize: '10px', background: 'rgba(255,255,255,0.1)', padding: '1px 5px', borderRadius: '4px', fontFamily: 'var(--font-mono)' }}>⌘K</kbd>
      </button>

      {/* Zen Mode Button */}
      <button
        onClick={() => setZenMode(!zenMode)}
        className={`topbar-btn ${zenMode ? 'active' : ''}`}
        title="Zen Sanctuary (Press H)"
      >
        <Eye size={13} />
        <span className="topbar-btn-label">Zen Sanctuary</span>
      </button>
    </header>
  );
}
