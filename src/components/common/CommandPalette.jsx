import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Search, Trees, Music, Sliders, Timer, Calendar,
  Bot, FileText, CheckSquare, Eye, Sun, CloudRain, CloudLightning,
  Snowflake, CloudFog, Sparkles, ArrowRight
} from 'lucide-react';
import { BIOMES } from '../background/VectorForestScene';
import { WEATHER_OPTIONS } from '../3d/weatherOptions';

const WEATHER_ICONS = { Sun, CloudRain, CloudLightning, Snowflake, CloudFog };

function buildActions({ setBiome, setWeather, toggleWindow, setZenMode }) {
  const apps = [
    { id: 'open-music', title: 'Open Lo-Fi Focus Music Radio', icon: Music, run: () => toggleWindow('audio', true) },
    { id: 'open-timer', title: 'Start Pomodoro Focus Timer', icon: Timer, run: () => toggleWindow('timer', true) },
    { id: 'open-cal', title: 'Open Notion Calendar & Schedule', icon: Calendar, run: () => toggleWindow('calendar', true) },
    { id: 'open-ai', title: 'Consult Gemini / ChatGPT AI Copilot', icon: Bot, run: () => toggleWindow('ai', true) },
    { id: 'open-notes', title: 'Open Notion Rich Notes & Journal', icon: FileText, run: () => toggleWindow('notes', true) },
    { id: 'open-board', title: 'Open Action Kanban Board', icon: CheckSquare, run: () => toggleWindow('board', true) },
    { id: 'open-mixer', title: 'Open Nature Soundscape Mixer', icon: Sliders, run: () => toggleWindow('mixer', true) },
    { id: 'open-biomes', title: 'Change Forest Biome & Atmosphere', icon: Trees, run: () => toggleWindow('biomes', true) },
  ].map((a) => ({ ...a, category: 'Apps' }));

  const biomes = Object.entries(BIOMES).map(([key, b]) => ({
    id: `biome-${key}`,
    title: `Switch to ${b.name}`,
    category: 'Biomes',
    icon: b.category === '3d' ? Sparkles : Trees,
    run: () => setBiome(b.id || key),
  }));

  const weather = WEATHER_OPTIONS.map((w) => ({
    id: `weather-${w.id}`,
    title: `Set Weather: ${w.label}`,
    category: 'Weather',
    icon: WEATHER_ICONS[w.icon] || Sun,
    run: () => setWeather(w.id),
  }));

  const view = [
    { id: 'mode-zen', title: 'Toggle Zen Sanctuary Mode (Hide UI)', category: 'View', icon: Eye, run: () => setZenMode((z) => !z) },
  ];

  return [...apps, ...biomes, ...weather, ...view];
}

function PaletteCard({ onClose, handlers }) {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const listRef = useRef(null);

  const { setBiome, setWeather, toggleWindow, setZenMode } = handlers;
  const actions = useMemo(
    () => buildActions({ setBiome, setWeather, toggleWindow, setZenMode }),
    [setBiome, setWeather, toggleWindow, setZenMode]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return actions;
    return actions.filter((a) => a.title.toLowerCase().includes(q) || a.category.toLowerCase().includes(q));
  }, [actions, query]);

  const handleQuery = (value) => {
    setQuery(value);
    setSelectedIndex(0);
  };

  const runAction = (action) => {
    action.run();
    onClose();
  };

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev + 1) % (filtered.length || 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev - 1 + filtered.length) % (filtered.length || 1));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const action = filtered[selectedIndex];
        if (action) {
          action.run();
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [filtered, selectedIndex, onClose]);

  // Keep the keyboard selection visible.
  useEffect(() => {
    listRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [selectedIndex, filtered]);

  return (
    <motion.div
      className="cmd-palette-card"
      role="dialog"
      aria-label="Command palette"
      onClick={(e) => e.stopPropagation()}
      initial={{ opacity: 0, scale: 0.96, y: -10 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97, y: -6, transition: { duration: 0.12 } }}
      transition={{ type: 'spring', stiffness: 460, damping: 34 }}
    >
      <div className="cmd-palette-input-wrap">
        <Search size={18} style={{ color: 'var(--text-muted)' }} />
        <input
          type="text"
          placeholder="Type a command, app, or scenery to launch..."
          value={query}
          onChange={(e) => handleQuery(e.target.value)}
          className="cmd-palette-input"
          role="combobox"
          aria-expanded="true"
          aria-controls="cmd-palette-list"
          autoFocus
        />
        <kbd className="cmd-palette-kbd">ESC</kbd>
      </div>

      <div className="cmd-palette-results" id="cmd-palette-list" role="listbox" ref={listRef}>
        {filtered.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '24px 0', color: 'var(--text-muted)', fontSize: '13px' }}>
            No matching commands or destinations found.
          </div>
        ) : (
          filtered.map((action, index) => {
            const Icon = action.icon;
            const isSelected = index === selectedIndex;
            return (
              <div
                key={action.id}
                role="option"
                aria-selected={isSelected}
                className={`cmd-palette-item ${isSelected ? 'selected' : ''}`}
                onClick={() => runAction(action)}
                onMouseMove={() => !isSelected && setSelectedIndex(index)}
              >
                {isSelected && (
                  <motion.div
                    layoutId="cmd-highlight"
                    className="cmd-palette-highlight"
                    transition={{ type: 'spring', stiffness: 500, damping: 38 }}
                  />
                )}
                <div className="cmd-palette-item-left">
                  <Icon size={16} style={{ color: isSelected ? 'var(--accent-current)' : 'var(--text-secondary)' }} />
                  <span style={{ fontSize: '13px', fontWeight: isSelected ? 600 : 400 }}>{action.title}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span className="cmd-palette-badge">{action.category}</span>
                  <ArrowRight size={13} style={{ opacity: isSelected ? 1 : 0, transition: 'opacity 0.12s' }} />
                </div>
              </div>
            );
          })
        )}
      </div>
    </motion.div>
  );
}

export default function CommandPalette({ isOpen, onClose, setBiome, setWeather, toggleWindow, setZenMode }) {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="cmd-backdrop"
          className="cmd-palette-backdrop"
          onClick={onClose}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.14 } }}
          transition={{ duration: 0.16 }}
        >
          <PaletteCard onClose={onClose} handlers={{ setBiome, setWeather, toggleWindow, setZenMode }} />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
