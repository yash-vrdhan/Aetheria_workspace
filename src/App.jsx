import React, { useState, useEffect } from 'react';
import { BIOMES } from './components/background/VectorForestScene';
import BackgroundStage from './components/background/BackgroundStage';
import SceneSelector from './components/background/SceneSelector';
import AudioPlayer from './components/audio/AudioPlayer';
import AmbientMixer from './components/audio/AmbientMixer';
import PomodoroTimer from './components/timer/PomodoroTimer';
import CalendarWidget from './components/calendar/CalendarWidget';
import AiSubwindow from './components/ai/AiSubwindow';
import NotionEditor from './components/notes/NotionEditor';
import TaskBoard from './components/habits/TaskBoard';
import GlassWindow from './components/common/GlassWindow';
import Dock from './components/common/Dock';
import TopBar from './components/common/TopBar';
import CommandPalette from './components/common/CommandPalette';
import { useLocalStorage } from './hooks/useLocalStorage';
import { 
  Trees, Music, Sliders, Timer, Calendar, 
  Bot, FileText, CheckSquare, Eye
} from 'lucide-react';

const INITIAL_WINDOWS = {
  timer: { isOpen: true, isMinimized: false, zIndex: 10, pos: { x: 40, y: 80 }, size: { width: 360, height: 420 } },
  notes: { isOpen: true, isMinimized: false, zIndex: 11, pos: { x: window.innerWidth > 1200 ? window.innerWidth - 480 : 420, y: 80 }, size: { width: 440, height: 480 } },
  audio: { isOpen: false, isMinimized: false, zIndex: 9, pos: { x: 40, y: 320 }, size: { width: 360, height: 440 } },
  mixer: { isOpen: false, isMinimized: false, zIndex: 8, pos: { x: 40, y: 220 }, size: { width: 400, height: 480 } },
  calendar: { isOpen: false, isMinimized: false, zIndex: 7, pos: { x: window.innerWidth > 1200 ? window.innerWidth - 480 : 420, y: 120 }, size: { width: 440, height: 500 } },
  ai: { isOpen: false, isMinimized: false, zIndex: 12, pos: { x: window.innerWidth > 1200 ? window.innerWidth - 460 : 380, y: 90 }, size: { width: 420, height: 520 } },
  board: { isOpen: false, isMinimized: false, zIndex: 6, pos: { x: 260, y: 140 }, size: { width: 560, height: 460 } },
  biomes: { isOpen: false, isMinimized: false, zIndex: 15, pos: { x: window.innerWidth / 2 - 180, y: 60 }, size: { width: 380, height: 580 } }
};

// One-time migration: everyone lands in the new flagship 3D realm once.
try {
  if (!localStorage.getItem('aetheria_v2_realms')) {
    localStorage.setItem('aetheria_active_biome', JSON.stringify('whisperingPines'));
    localStorage.setItem('aetheria_v2_realms', '1');
  }
} catch { /* storage unavailable */ }

export default function App() {
  const [currentBiome, setBiome] = useLocalStorage('aetheria_active_biome', 'whisperingPines');
  const [weather, setWeather] = useLocalStorage('aetheria_active_weather', 'clear');
  const [windows, setWindows] = useLocalStorage('aetheria_windows_state', INITIAL_WINDOWS);
  const [topZIndex, setTopZIndex] = useState(20);
  const [zenMode, setZenMode] = useState(false);
  const [isCmdOpen, setIsCmdOpen] = useState(false);
  const [mousePos, setMousePos] = useState({ x: window.innerWidth / 2, y: window.innerHeight / 2 });

  const activeBiomeInfo = BIOMES[currentBiome] || BIOMES.whisperingPines;

  // Track dynamic CSS variable for current accent color
  useEffect(() => {
    document.documentElement.style.setProperty('--accent-current', activeBiomeInfo.accentColor);
    document.documentElement.style.setProperty('--accent-current-glow', activeBiomeInfo.glowColor);
  }, [currentBiome, activeBiomeInfo]);

  // Track mouse coordinates for 3D parallax depth
  useEffect(() => {
    const handleMouseMove = (e) => {
      setMousePos({ x: e.clientX, y: e.clientY });
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  // Keyboard Shortcuts: Cmd+K for Command Palette, H for Zen Mode
  useEffect(() => {
    const handleKeyDown = (e) => {
      const isInputActive = ['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName) || document.activeElement?.isContentEditable;
      
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCmdOpen(prev => !prev);
      } else if (e.key.toLowerCase() === 'h' && !isInputActive && !isCmdOpen) {
        setZenMode(prev => !prev);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isCmdOpen]);

  const bringToFocus = (id) => {
    const newZ = topZIndex + 1;
    setTopZIndex(newZ);
    setWindows(prev => ({
      ...prev,
      [id]: { ...prev[id], zIndex: newZ, isMinimized: false }
    }));
  };

  const toggleWindow = (id, forceOpen = false) => {
    setWindows(prev => {
      const current = prev[id] || { isOpen: false, isMinimized: false, zIndex: 10, pos: { x: 100, y: 100 }, size: { width: 420, height: 460 } };
      const newZ = topZIndex + 1;
      setTopZIndex(newZ);

      if (forceOpen) {
        return {
          ...prev,
          [id]: { ...current, isOpen: true, isMinimized: false, zIndex: newZ }
        };
      }

      if (!current.isOpen) {
        return {
          ...prev,
          [id]: { ...current, isOpen: true, isMinimized: false, zIndex: newZ }
        };
      } else if (current.isMinimized) {
        return {
          ...prev,
          [id]: { ...current, isMinimized: false, zIndex: newZ }
        };
      } else {
        return {
          ...prev,
          [id]: { ...current, isMinimized: true }
        };
      }
    });
  };

  const closeWindow = (id) => {
    setWindows(prev => ({
      ...prev,
      [id]: { ...prev[id], isOpen: false }
    }));
  };

  const minimizeWindow = (id) => {
    setWindows(prev => ({
      ...prev,
      [id]: { ...prev[id], isMinimized: true }
    }));
  };

  const updateWindowGeometry = (id, pos, size) => {
    setWindows(prev => ({
      ...prev,
      [id]: { ...prev[id], pos, size }
    }));
  };

  return (
    <div className="desktop-viewport">
      {/* 3D & Vector Living Forest Environment */}
      <div className="forest-world-container">
        <BackgroundStage currentBiome={currentBiome} weather={weather} mousePos={mousePos} />
        <div className="world-lighting-vignette" />
      </div>

      {/* Zen Mode Exit Notification Pill */}
      {zenMode && (
        <button className="zen-exit-pill" onClick={() => setZenMode(false)}>
          <Eye size={14} />
          <span>Exit Zen Mode (Press H)</span>
        </button>
      )}

      {/* UI Desktop Layer (Fades out seamlessly in Zen Mode) */}
      <div className={`desktop-ui-layer ${zenMode ? 'zen-mode' : ''}`}>
        {/* Top Status Header */}
        <TopBar
          currentBiome={currentBiome}
          onOpenCmdPalette={() => setIsCmdOpen(true)}
          zenMode={zenMode}
          setZenMode={setZenMode}
        />

        {/* Floating Glass Windows */}
        {/* 1. Biomes & Atmosphere Selector */}
        <GlassWindow
          id="biomes"
          title="Forest Realms & Atmosphere"
          icon={Trees}
          isOpen={windows.biomes?.isOpen}
          isMinimized={windows.biomes?.isMinimized}
          zIndex={windows.biomes?.zIndex}
          defaultPos={windows.biomes?.pos}
          defaultSize={windows.biomes?.size}
          onClose={closeWindow}
          onMinimize={minimizeWindow}
          onFocus={bringToFocus}
          onGeometryChange={updateWindowGeometry}
        >
          <SceneSelector
            currentBiome={currentBiome}
            setBiome={setBiome}
            weather={weather}
            setWeather={setWeather}
            onClose={() => closeWindow('biomes')}
          />
        </GlassWindow>

        {/* 2. Lo-Fi Focus Music Radio */}
        <GlassWindow
          id="audio"
          title="Lo-Fi Focus Radio"
          icon={Music}
          isOpen={windows.audio?.isOpen}
          isMinimized={windows.audio?.isMinimized}
          zIndex={windows.audio?.zIndex}
          defaultPos={windows.audio?.pos}
          defaultSize={windows.audio?.size}
          onClose={closeWindow}
          onMinimize={minimizeWindow}
          onFocus={bringToFocus}
          onGeometryChange={updateWindowGeometry}
        >
          <AudioPlayer accentColor={activeBiomeInfo.accentColor} />
        </GlassWindow>

        {/* 3. Ambient Nature Soundscape Mixer */}
        <GlassWindow
          id="mixer"
          title="Ambient Soundscape Mixer"
          icon={Sliders}
          isOpen={windows.mixer?.isOpen}
          isMinimized={windows.mixer?.isMinimized}
          zIndex={windows.mixer?.zIndex}
          defaultPos={windows.mixer?.pos}
          defaultSize={windows.mixer?.size}
          onClose={closeWindow}
          onMinimize={minimizeWindow}
          onFocus={bringToFocus}
          onGeometryChange={updateWindowGeometry}
        >
          <AmbientMixer accentColor={activeBiomeInfo.accentColor} />
        </GlassWindow>

        {/* 4. Pomodoro Focus Timer */}
        <GlassWindow
          id="timer"
          title="Pomodoro Focus Timer"
          icon={Timer}
          isOpen={windows.timer?.isOpen}
          isMinimized={windows.timer?.isMinimized}
          zIndex={windows.timer?.zIndex}
          defaultPos={windows.timer?.pos}
          defaultSize={windows.timer?.size}
          onClose={closeWindow}
          onMinimize={minimizeWindow}
          onFocus={bringToFocus}
          onGeometryChange={updateWindowGeometry}
        >
          <PomodoroTimer accentColor={activeBiomeInfo.accentColor} />
        </GlassWindow>

        {/* 5. Interactive Notion Calendar & Schedule */}
        <GlassWindow
          id="calendar"
          title="Interactive Calendar & Agenda"
          icon={Calendar}
          isOpen={windows.calendar?.isOpen}
          isMinimized={windows.calendar?.isMinimized}
          zIndex={windows.calendar?.zIndex}
          defaultPos={windows.calendar?.pos}
          defaultSize={windows.calendar?.size}
          onClose={closeWindow}
          onMinimize={minimizeWindow}
          onFocus={bringToFocus}
          onGeometryChange={updateWindowGeometry}
        >
          <CalendarWidget accentColor={activeBiomeInfo.accentColor} />
        </GlassWindow>

        {/* 6. Gemini & ChatGPT Copilot */}
        <GlassWindow
          id="ai"
          title="Gemini & ChatGPT Copilot"
          icon={Bot}
          isOpen={windows.ai?.isOpen}
          isMinimized={windows.ai?.isMinimized}
          zIndex={windows.ai?.zIndex}
          defaultPos={windows.ai?.pos}
          defaultSize={windows.ai?.size}
          onClose={closeWindow}
          onMinimize={minimizeWindow}
          onFocus={bringToFocus}
          onGeometryChange={updateWindowGeometry}
        >
          <AiSubwindow accentColor={activeBiomeInfo.accentColor} />
        </GlassWindow>

        {/* 7. Notion-Style Rich Notes & Journal */}
        <GlassWindow
          id="notes"
          title="Notion Notes & Sanctuary Journal"
          icon={FileText}
          isOpen={windows.notes?.isOpen}
          isMinimized={windows.notes?.isMinimized}
          zIndex={windows.notes?.zIndex}
          defaultPos={windows.notes?.pos}
          defaultSize={windows.notes?.size}
          onClose={closeWindow}
          onMinimize={minimizeWindow}
          onFocus={bringToFocus}
          onGeometryChange={updateWindowGeometry}
        >
          <NotionEditor accentColor={activeBiomeInfo.accentColor} />
        </GlassWindow>

        {/* 8. Action Kanban Board */}
        <GlassWindow
          id="board"
          title="Action Kanban Board"
          icon={CheckSquare}
          isOpen={windows.board?.isOpen}
          isMinimized={windows.board?.isMinimized}
          zIndex={windows.board?.zIndex}
          defaultPos={windows.board?.pos}
          defaultSize={windows.board?.size}
          onClose={closeWindow}
          onMinimize={minimizeWindow}
          onFocus={bringToFocus}
          onGeometryChange={updateWindowGeometry}
        >
          <TaskBoard accentColor={activeBiomeInfo.accentColor} />
        </GlassWindow>

        {/* VisionOS / macOS Floating Dock */}
        <Dock
          windowsState={windows}
          toggleWindow={toggleWindow}
          zenMode={zenMode}
          setZenMode={setZenMode}
        />
      </div>

      {/* Global Command Palette (Cmd+K) */}
      <CommandPalette
        isOpen={isCmdOpen}
        onClose={() => setIsCmdOpen(false)}
        setBiome={setBiome}
        setWeather={setWeather}
        toggleWindow={toggleWindow}
        setZenMode={setZenMode}
      />
    </div>
  );
}
