import React, { useState, useEffect, useRef } from 'react';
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
  const [streak, setStreak] = useLocalStorage('aetheria_pomo_streak', 1);

  const totalTime = MODES[activeMode].time;
  const progress = ((totalTime - timeLeft) / totalTime) * 100;

  useEffect(() => {
    let interval = null;
    if (isRunning && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft(prev => prev - 1);
      }, 1000);
    } else if (timeLeft === 0 && isRunning) {
      // Completed!
      soundSynth.playChime();
      setIsRunning(false);

      if (activeMode === 'pomo') {
        setCompletedSessions(c => c + 1);
        confetti({
          particleCount: 80,
          spread: 70,
          origin: { y: 0.6 }
        });
      }
    }

    return () => clearInterval(interval);
  }, [isRunning, timeLeft, activeMode]);

  const switchMode = (modeKey) => {
    setActiveMode(modeKey);
    setIsRunning(false);
    setTimeLeft(MODES[modeKey].time);
  };

  const toggleTimer = () => {
    setIsRunning(!isRunning);
  };

  const resetTimer = () => {
    setIsRunning(false);
    setTimeLeft(MODES[activeMode].time);
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const radius = 80;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (progress / 100) * circumference;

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
        {Object.entries(MODES).map(([key, mode]) => {
          const isActive = activeMode === key;
          const Icon = mode.icon;
          return (
            <button
              key={key}
              onClick={() => switchMode(key)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 14px',
                borderRadius: 'var(--radius-full)',
                background: isActive ? accentColor : 'transparent',
                color: isActive ? '#030712' : 'var(--text-secondary)',
                border: 'none',
                fontSize: '12px',
                fontWeight: isActive ? 600 : 500,
                cursor: 'pointer',
                transition: 'var(--transition-fast)'
              }}
            >
              <Icon size={13} />
              {mode.name}
            </button>
          );
        })}
      </div>

      {/* Circular Timer Ring */}
      <div style={{ position: 'relative', width: '190px', height: '190px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <svg width="190" height="190" style={{ transform: 'rotate(-90deg)' }}>
          {/* Background circle */}
          <circle
            cx="95"
            cy="95"
            r={radius}
            stroke="rgba(255, 255, 255, 0.08)"
            strokeWidth="8"
            fill="transparent"
          />
          {/* Animated Glowing Progress circle */}
          <circle
            cx="95"
            cy="95"
            r={radius}
            stroke={MODES[activeMode].color}
            strokeWidth="8"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            fill="transparent"
            style={{
              transition: 'stroke-dashoffset 0.5s ease',
              filter: `drop-shadow(0 0 10px ${MODES[activeMode].color})`
            }}
          />
        </svg>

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
            {isRunning ? 'FOCUSING' : 'PAUSED'}
          </span>
        </div>
      </div>

      {/* Action Buttons */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <button 
          onClick={resetTimer} 
          className="btn-icon" 
          title="Reset Interval"
        >
          <RotateCcw size={16} />
        </button>

        <button
          onClick={toggleTimer}
          className="btn-primary"
          style={{
            padding: '10px 24px',
            fontSize: '14px',
            background: MODES[activeMode].color,
            boxShadow: `0 0 18px ${MODES[activeMode].color}66`
          }}
        >
          {isRunning ? (
            <>
              <Pause size={16} /> Pause
            </>
          ) : (
            <>
              <Play size={16} /> Start Focus
            </>
          )}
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
