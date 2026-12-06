import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence, animate, useMotionValue, useTransform } from 'motion/react';
import { soundSynth } from '../audio/SoundSynth';
import confetti from 'canvas-confetti';
import { Play, Pause, RotateCcw, Flame, CheckCircle, Award, Coffee, Clock } from 'lucide-react';
import { useLocalStorage } from '../../hooks/useLocalStorage';

const MODES = {
  pomo: { name: 'Focus Session', time: 25 * 60, icon: Flame, color: '#10b981' },
  short: { name: 'Short Break', time: 5 * 60, icon: Coffee, color: '#38bdf8' },
  long: { name: 'Long Rest', time: 15 * 60, icon: Clock, color: '#a855f7' }
};

export default function PomodoroTimer({ accentColor = '#34d399' }) {
  const [activeMode, setActiveMode] = useState('pomo');
  const [timeLeft, setTimeLeft] = useState(MODES.pomo.time);
  const [isRunning, setIsRunning] = useState(false);
  const [completedSessions, setCompletedSessions] = useLocalStorage('aetheria_pomo_sessions', 0);
  const [streak] = useLocalStorage('aetheria_pomo_streak', 1);
  const endAtRef = useRef(0);
  const ringScale = useMotionValue(1);
  const glow = useMotionValue(0);

  const mode = MODES[activeMode];
  const totalTime = mode.time;
  const progress = (totalTime - timeLeft) / totalTime;

  useEffect(() => {
    if (!isRunning) return undefined;
    // Wall-clock based so the countdown never drifts or stalls in background tabs.
    const interval = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((endAtRef.current - Date.now()) / 1000));
      setTimeLeft(remaining);
      if (remaining === 0) {
        clearInterval(interval);
        setIsRunning(false);
        soundSynth.playChime();
        // One completion moment: the ring swells and flares, then confetti for focus sessions.
        animate(ringScale, [1, 1.08, 1], { duration: 0.7, ease: 'easeOut' });
        animate(glow, [0, 1, 0], { duration: 1.2, ease: 'easeOut' });
        if (activeMode === 'pomo') {
          setCompletedSessions((c) => c + 1);
          confetti({ particleCount: 80, spread: 70, origin: { y: 0.6 } });
        }
      }
    }, 200);
    return () => clearInterval(interval);
  }, [isRunning, activeMode, setCompletedSessions, ringScale, glow]);

  const switchMode = (modeKey) => {
    setActiveMode(modeKey);
    setIsRunning(false);
    setTimeLeft(MODES[modeKey].time);
  };

  const toggleTimer = () => {
    if (!isRunning) {
      const start = timeLeft === 0 ? totalTime : timeLeft;
      setTimeLeft(start);
      endAtRef.current = Date.now() + start * 1000;
    }
    setIsRunning(!isRunning);
  };

  const resetTimer = () => {
    setIsRunning(false);
    setTimeLeft(totalTime);
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const radius = 80;
  const glowFilter = useTransform(glow, (g) => `drop-shadow(0 0 ${10 + g * 22}px ${mode.color})`);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '18px' }}>
      {/* Mode Selector Tabs */}
      <div 
        style={{ 
          display: 'flex', 
          background: 'rgba(255, 255, 255, 0.05)', 
          padding: '4px', 
          borderRadius: 'var(--radius-full)',
          border: '1px solid var(--glass-border)'
        }}
      >
        {Object.entries(MODES).map(([key, m]) => {
          const isActive = activeMode === key;
          const Icon = m.icon;
          return (
            <button
              key={key}
              onClick={() => switchMode(key)}
              aria-pressed={isActive}
              style={{
                position: 'relative',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 12px',
                borderRadius: 'var(--radius-full)',
                background: 'transparent',
                color: isActive ? '#030712' : 'var(--text-secondary)',
                border: 'none',
                fontSize: '12px',
                fontWeight: isActive ? 600 : 500,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                transition: 'color 0.15s'
              }}
            >
              {isActive && (
                <motion.span
                  layoutId="pomo-mode-pill"
                  transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                  style={{ position: 'absolute', inset: 0, borderRadius: 'var(--radius-full)', background: accentColor }}
                />
              )}
              <span style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Icon size={13} />
                {m.name}
              </span>
            </button>
          );
        })}
      </div>

      {/* Circular Timer Ring */}
      <div style={{ position: 'relative', width: '190px', height: '190px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <motion.svg width="190" height="190" style={{ rotate: -90, scale: ringScale }}>
          <circle cx="95" cy="95" r={radius} stroke="rgba(255, 255, 255, 0.08)" strokeWidth="8" fill="transparent" />
          <motion.circle
            cx="95"
            cy="95"
            r={radius}
            stroke={mode.color}
            strokeWidth="8"
            strokeLinecap="round"
            fill="transparent"
            initial={false}
            animate={{ pathLength: progress, opacity: progress > 0 ? 1 : 0 }}
            transition={isRunning ? { duration: 0.9, ease: 'linear' } : { type: 'spring', stiffness: 160, damping: 26 }}
            style={{ filter: glowFilter }}
          />
        </motion.svg>

        {/* Center Clock Display */}
        <div style={{ position: 'absolute', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <span 
            style={{ 
              fontSize: '36px', 
              fontFamily: 'var(--font-mono)', 
              fontWeight: 700, 
              color: 'var(--text-primary)',
              letterSpacing: '-1px'
            }}
          >
            {formatTime(timeLeft)}
          </span>
          <span style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '2px' }}>
            {isRunning ? (activeMode === 'pomo' ? 'FOCUSING' : 'RESTING') : timeLeft === 0 ? 'DONE' : 'PAUSED'}
          </span>
        </div>
      </div>

      {/* Action Buttons */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <button 
          onClick={resetTimer} 
          className="btn-icon" 
          title="Reset Interval"
          aria-label="Reset timer"
        >
          <RotateCcw size={16} />
        </button>

        <button
          onClick={toggleTimer}
          className="btn-primary"
          style={{
            padding: '10px 24px',
            fontSize: '14px',
            background: mode.color,
            boxShadow: `0 0 18px ${mode.color}66`
          }}
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={isRunning ? 'pause' : 'start'}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              transition={{ duration: 0.1 }}
            >
              {isRunning ? <><Pause size={16} /> Pause</> : <><Play size={16} /> {activeMode === 'pomo' ? 'Start Focus' : 'Start Break'}</>}
            </motion.span>
          </AnimatePresence>
        </button>
      </div>

      {/* Focus Stats Footer */}
      <div 
        style={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-around',
          padding: '10px 14px',
          background: 'rgba(255, 255, 255, 0.04)',
          borderRadius: 'var(--radius-md)',
          border: '1px solid var(--glass-border)'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <CheckCircle size={15} style={{ color: '#10b981' }} />
          <div>
            <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>COMPLETED</div>
            <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>{completedSessions} sessions</div>
          </div>
        </div>

        <div style={{ width: '1px', height: '24px', background: 'var(--glass-border)' }} />

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Award size={15} style={{ color: '#f59e0b' }} />
          <div>
            <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>DAILY STREAK</div>
            <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>{streak} days</div>
          </div>
        </div>
      </div>
    </div>
  );
}
