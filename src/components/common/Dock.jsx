import React from 'react';
import { 
  Trees, Music, Sliders, Timer, Calendar, 
  Bot, FileText, CheckSquare, Eye, EyeOff 
} from 'lucide-react';

export const DOCK_ITEMS = [
  { id: 'biomes', label: 'Forest Realms & Weather', icon: Trees },
  { id: 'audio', label: 'Lo-Fi Focus Radio', icon: Music },
  { id: 'mixer', label: 'Ambient Nature Mixer', icon: Sliders },
  { id: 'timer', label: 'Pomodoro Focus Timer', icon: Timer },
  { id: 'calendar', label: 'Interactive Calendar', icon: Calendar },
  { id: 'ai', label: 'Gemini & ChatGPT Copilot', icon: Bot },
  { id: 'notes', label: 'Notion-Style Rich Notes', icon: FileText },
  { id: 'board', label: 'Action Kanban Board', icon: CheckSquare }
];

export default function Dock({ windowsState, toggleWindow, zenMode, setZenMode }) {
  return (
    <div className="dock-container">
      {DOCK_ITEMS.map(item => {
        const Icon = item.icon;
        const win = windowsState[item.id];
        const isOpen = win?.isOpen;
        const isMinimized = win?.isMinimized;

        return (
          <div
            key={item.id}
            className={`dock-item ${isOpen && !isMinimized ? 'open' : ''}`}
            onClick={() => toggleWindow(item.id)}
          >
            <Icon size={20} />
            <div className="dock-tooltip">{item.label}</div>
          </div>
        );
      })}

      <div style={{ width: '1px', height: '24px', background: 'var(--glass-border)', margin: '0 4px' }} />

      {/* Zen Mode Button */}
      <div 
        className="dock-item"
        onClick={() => setZenMode(!zenMode)}
        style={{ color: zenMode ? 'var(--accent-current)' : 'var(--text-secondary)' }}
      >
        {zenMode ? <EyeOff size={20} /> : <Eye size={20} />}
        <div className="dock-tooltip">{zenMode ? 'Exit Zen Mode (H)' : 'Zen Sanctuary Mode (H)'}</div>
      </div>
    </div>
  );
}
