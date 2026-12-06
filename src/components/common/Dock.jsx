import React, { useRef, useState } from 'react';
import { motion, AnimatePresence, animate, useMotionValue, useSpring, useTransform } from 'motion/react';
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

const BASE = 46;
const MAGNIFY = 1.6;
const SPREAD = 150;
const SIZE_SPRING = { stiffness: 420, damping: 32, mass: 0.5 };

function DockIcon({ mouseX, icon: Icon, label, onClick, isOpen = false, isMinimized = false, active = false, pressed }) {
  const ref = useRef(null);
  const [showTip, setShowTip] = useState(false);
  const bounceY = useMotionValue(0);

  const distance = useTransform(mouseX, (x) => {
    const rect = ref.current?.getBoundingClientRect();
    if (!rect || !Number.isFinite(x)) return SPREAD * 2;
    return x - (rect.left + rect.width / 2);
  });
  const targetSize = useTransform(distance, [-SPREAD, 0, SPREAD], [BASE, BASE * MAGNIFY, BASE]);
  const size = useSpring(targetSize, SIZE_SPRING);
  const iconScale = useTransform(size, (s) => s / BASE);

  const handleClick = () => {
    animate(bounceY, [0, -16, 0, -6, 0], { duration: 0.5, ease: 'easeOut' });
    onClick();
  };

  return (
    <motion.button
      ref={ref}
      type="button"
      className={`dock-item ${isOpen && !isMinimized ? 'open' : ''} ${active ? 'is-active' : ''}`}
      style={{ width: size, height: size, y: bounceY }}
      onClick={handleClick}
      onHoverStart={() => setShowTip(true)}
      onHoverEnd={() => setShowTip(false)}
      onFocus={(e) => setShowTip(e.currentTarget.matches(':focus-visible'))}
      onBlur={() => setShowTip(false)}
      whileTap={{ scale: 0.92 }}
      aria-label={label}
      aria-pressed={pressed}
    >
      <motion.span className="dock-icon" style={{ scale: iconScale }}>
        <Icon size={20} />
      </motion.span>

      <AnimatePresence>
        {showTip && (
          <motion.span
            className="dock-tooltip"
            role="tooltip"
            initial={{ opacity: 0, y: 4, x: '-50%' }}
            animate={{ opacity: 1, y: 0, x: '-50%' }}
            exit={{ opacity: 0, y: 2, x: '-50%', transition: { duration: 0.08 } }}
            transition={{ type: 'spring', stiffness: 500, damping: 34 }}
          >
            {label}
          </motion.span>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isOpen && (
          <motion.span
            className="dock-dot"
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: isMinimized ? 0.45 : 1 }}
            exit={{ scale: 0, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 500, damping: 30 }}
          />
        )}
      </AnimatePresence>
    </motion.button>
  );
}

export default function Dock({ windowsState, toggleWindow, zenMode, setZenMode }) {
  const mouseX = useMotionValue(Infinity);

  return (
    <motion.nav
      className="dock-container"
      aria-label="Dock"
      onPointerMove={(e) => {
        if (e.pointerType === 'mouse') mouseX.set(e.clientX);
      }}
      onPointerLeave={() => mouseX.set(Infinity)}
    >
      {DOCK_ITEMS.map((item) => {
        const win = windowsState[item.id];
        return (
          <DockIcon
            key={item.id}
            mouseX={mouseX}
            icon={item.icon}
            label={item.label}
            isOpen={!!win?.isOpen}
            isMinimized={!!win?.isMinimized}
            onClick={() => toggleWindow(item.id)}
          />
        );
      })}

      <div className="dock-divider" />

      <DockIcon
        mouseX={mouseX}
        icon={zenMode ? EyeOff : Eye}
        label={zenMode ? 'Exit Zen Mode (H)' : 'Zen Sanctuary Mode (H)'}
        active={zenMode}
        pressed={zenMode}
        onClick={() => setZenMode(!zenMode)}
      />
    </motion.nav>
  );
}
