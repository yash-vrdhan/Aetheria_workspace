import React, { useState, useEffect } from 'react';
import { 
  Search, Trees, Music, Sliders, Timer, Calendar, 
  Bot, FileText, CheckSquare, Eye, Sun, CloudRain, Sparkles, ArrowRight 
} from 'lucide-react';

export default function CommandPalette({
  isOpen,
  onClose,
  onAction,
  setBiome,
  setWeather,
  toggleWindow,
  setZenMode
}) {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);

  const actions = [
    { id: 'open-music', title: 'Open Lo-Fi Focus Music Radio', category: 'Apps', icon: Music, run: () => toggleWindow('audio', true) },
    { id: 'open-timer', title: 'Start Pomodoro Focus Timer', category: 'Apps', icon: Timer, run: () => toggleWindow('timer', true) },
    { id: 'open-cal', title: 'Open Notion Calendar & Schedule', category: 'Apps', icon: Calendar, run: () => toggleWindow('calendar', true) },
    { id: 'open-ai', title: 'Consult Gemini / ChatGPT AI Copilot', category: 'Apps', icon: Bot, run: () => toggleWindow('ai', true) },
    { id: 'open-notes', title: 'Open Notion Rich Notes & Journal', category: 'Apps', icon: FileText, run: () => toggleWindow('notes', true) },
    { id: 'open-board', title: 'Open Action Kanban Board', category: 'Apps', icon: CheckSquare, run: () => toggleWindow('board', true) },
    { id: 'open-mixer', title: 'Open Nature Soundscape Mixer', category: 'Apps', icon: Sliders, run: () => toggleWindow('mixer', true) },
    { id: 'open-biomes', title: 'Change Forest Biome & Atmosphere', category: 'Apps', icon: Trees, run: () => toggleWindow('biomes', true) },
    
    // Biomes
    { id: 'biome-pine', title: 'Switch to Misty Pine Highlands', category: 'Biomes', icon: Trees, run: () => setBiome('pine') },
    { id: 'biome-night', title: 'Switch to Bioluminescent Night Glade', category: 'Biomes', icon: Sparkles, run: () => setBiome('night') },
    { id: 'biome-autumn', title: 'Switch to Autumn Amber Woodland', category: 'Biomes', icon: Trees, run: () => setBiome('autumn') },
    { id: 'biome-sakura', title: 'Switch to Cherry Blossom Spirit Grove', category: 'Biomes', icon: Sparkles, run: () => setBiome('sakura') },
    { id: 'biome-rain', title: 'Switch to Rainforest Canopy', category: 'Biomes', icon: CloudRain, run: () => setBiome('rainforest') },

    // Weather & Modes
    { id: 'weather-rain', title: 'Toggle Rain Shower Weather', category: 'Weather', icon: CloudRain, run: () => setWeather('rain') },
    { id: 'weather-clear', title: 'Toggle Clear Sunny Weather', category: 'Weather', icon: Sun, run: () => setWeather('clear') },
    { id: 'mode-zen', title: 'Toggle Zen Sanctuary Mode (Hide UI)', category: 'View', icon: Eye, run: () => setZenMode(z => !z) }
  ];

  const filtered = actions.filter(a => 
    a.title.toLowerCase().includes(query.toLowerCase()) || 
    a.category.toLowerCase().includes(query.toLowerCase())
  );

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (!isOpen) return;
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex(prev => (prev + 1) % (filtered.length || 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex(prev => (prev - 1 + filtered.length) % (filtered.length || 1));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (filtered[selectedIndex]) {
          filtered[selectedIndex].run();
          onClose();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, filtered, selectedIndex, onClose]);

  if (!isOpen) return null;

  return (
    <div className="cmd-palette-backdrop" onClick={onClose}>
      <div className="cmd-palette-card" onClick={e => e.stopPropagation()}>
        {/* Search Input Bar */}
        <div className="cmd-palette-input-wrap">
          <Search size={18} style={{ color: 'var(--text-muted)' }} />
          <input
            type="text"
            placeholder="Type a command, app, or scenery to launch..."
            value={query}
            onChange={e => setQuery(e.target.value)}
            className="cmd-palette-input"
            autoFocus
          />
          <kbd style={{ fontSize: '11px', background: 'rgba(255,255,255,0.1)', padding: '2px 6px', borderRadius: '4px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
            ESC
          </kbd>
        </div>

        {/* Results List */}
        <div className="cmd-palette-results">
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
                  className={`cmd-palette-item ${isSelected ? 'selected' : ''}`}
                  onClick={() => {
                    action.run();
                    onClose();
                  }}
                  onMouseEnter={() => setSelectedIndex(index)}
                >
                  <div className="cmd-palette-item-left">
                    <Icon size={16} style={{ color: isSelected ? 'var(--accent-current)' : 'var(--text-secondary)' }} />
                    <span style={{ fontSize: '13px', fontWeight: isSelected ? 600 : 400 }}>{action.title}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span className="cmd-palette-badge">{action.category}</span>
                    <ArrowRight size={13} style={{ opacity: isSelected ? 1 : 0 }} />
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
