import React, { useRef, useEffect, useState, useCallback, useSyncExternalStore } from 'react';
import { motion, AnimatePresence, animate, useMotionValue } from 'motion/react';

/* ── Tiny shared registry so each window knows whether it is the frontmost one ── */
const registry = new Map();
const listeners = new Set();
let activeId = null;

function recomputeActive() {
  let best = null;
  let bestZ = -Infinity;
  registry.forEach((v, id) => {
    if (v.visible && v.z > bestZ) {
      bestZ = v.z;
      best = id;
    }
  });
  if (best !== activeId) {
    activeId = best;
    listeners.forEach((l) => l());
  }
}
const subscribe = (cb) => {
  listeners.add(cb);
  return () => listeners.delete(cb);
};
const getActive = () => activeId;

const SPRING = { type: 'spring', stiffness: 440, damping: 34, mass: 0.9 };
const LAYOUT_SPRING = { type: 'spring', stiffness: 380, damping: 36 };

const clampPos = (p, s) => ({
  x: Math.max(10, Math.min(Math.max(10, window.innerWidth - s.width - 10), p.x)),
  y: Math.max(10, Math.min(Math.max(10, window.innerHeight - 80), p.y)),
});

export default function GlassWindow({
  id,
  title,
  icon: Icon,
  isOpen,
  isMinimized,
  onClose,
  onMinimize,
  zIndex,
  onFocus,
  onGeometryChange,
  defaultPos = { x: 100, y: 100 },
  defaultSize = { width: 440, height: 480 },
  minWidth = 320,
  minHeight = 280,
  children,
}) {
  const [initial] = useState(() => {
    const size = {
      width: Math.min(defaultSize.width, Math.max(minWidth, window.innerWidth - 20)),
      height: defaultSize.height,
    };
    return { size, pos: clampPos(defaultPos, size) };
  });

  // Geometry lives in motion values: drag/resize write them directly (no re-render per frame).
  const left = useMotionValue(initial.pos.x);
  const top = useMotionValue(initial.pos.y);
  const width = useMotionValue(initial.size.width);
  const height = useMotionValue(initial.size.height);

  const [isMaximized, setIsMaximized] = useState(false);
  const prevGeometry = useRef(null);
  const dragCleanup = useRef(null);

  const activeWindow = useSyncExternalStore(subscribe, getActive);
  const isActive = activeWindow === id && isOpen && !isMinimized;

  useEffect(() => {
    registry.set(id, { z: zIndex ?? 0, visible: !!isOpen && !isMinimized });
    recomputeActive();
  }, [id, zIndex, isOpen, isMinimized]);

  useEffect(
    () => () => {
      registry.delete(id);
      recomputeActive();
    },
    [id]
  );

  useEffect(() => () => dragCleanup.current?.(), []);

  // Where the window flies to when minimized: bottom-centre, where the dock lives.
  const getMinimizeTarget = useCallback(() => {
    const cx = left.get() + width.get() / 2;
    const cy = top.get() + height.get() / 2;
    return {
      x: window.innerWidth / 2 - cx,
      y: window.innerHeight - 48 - cy,
      scale: 0.12,
      opacity: 0,
    };
  }, [left, top, width, height]);

  // Reports the final geometry once per gesture (on mouseup), never per frame.
  const reportGeometry = () => {
    onGeometryChange?.(
      id,
      { x: left.get(), y: top.get() },
      { width: width.get(), height: height.get() }
    );
  };

  const startPointerSession = (onMove, onEnd) => {
    const handleMove = (ev) => onMove(ev);
    const stop = () => {
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mouseup', handleUp);
      dragCleanup.current = null;
    };
    const handleUp = () => {
      stop();
      onEnd?.();
    };
    dragCleanup.current?.();
    window.addEventListener('mousemove', handleMove);
    window.addEventListener('mouseup', handleUp);
    dragCleanup.current = stop;
  };

  const handleMouseDownHeader = (e) => {
    if (e.button !== 0 || e.target.closest('button')) return;
    onFocus(id);
    if (isMaximized) return;
    e.preventDefault(); // avoid text selection while dragging

    const offX = e.clientX - left.get();
    const offY = e.clientY - top.get();
    startPointerSession((ev) => {
      const p = clampPos({ x: ev.clientX - offX, y: ev.clientY - offY }, { width: width.get() });
      left.set(p.x);
      top.set(p.y);
    }, reportGeometry);
  };

  const handleMouseDownResize = (e) => {
    e.stopPropagation();
    e.preventDefault();
    onFocus(id);
    if (isMaximized) return;

    const start = { x: e.clientX, y: e.clientY, w: width.get(), h: height.get() };
    startPointerSession((ev) => {
      width.set(Math.max(minWidth, Math.min(window.innerWidth - left.get() - 20, start.w + ev.clientX - start.x)));
      height.set(Math.max(minHeight, Math.min(window.innerHeight - top.get() - 80, start.h + ev.clientY - start.y)));
    }, reportGeometry);
  };

  const toggleMaximize = () => {
    const targets = isMaximized
      ? prevGeometry.current || { x: left.get(), y: top.get(), w: width.get(), h: height.get() }
      : { x: 30, y: 70, w: window.innerWidth - 60, h: window.innerHeight - 160 };
    if (!isMaximized) {
      prevGeometry.current = { x: left.get(), y: top.get(), w: width.get(), h: height.get() };
    }
    animate(left, targets.x, LAYOUT_SPRING);
    animate(top, targets.y, LAYOUT_SPRING);
    animate(width, targets.w, LAYOUT_SPRING);
    animate(height, targets.h, LAYOUT_SPRING);
    setIsMaximized(!isMaximized);
  };

  const variants = {
    enter: { opacity: 0, scale: 0.92, y: 14, x: 0 },
    open: { opacity: 1, scale: 1, y: 0, x: 0, transition: SPRING },
    minimized: () => ({ ...getMinimizeTarget(), transition: { ...SPRING, stiffness: 360 } }),
    exit: { opacity: 0, scale: 0.94, y: 6, transition: { duration: 0.14, ease: 'easeIn' } },
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key={id}
          role="dialog"
          aria-label={title}
          className={`glass-window ${isMinimized ? 'minimized' : ''} ${isActive ? 'active-window' : ''}`}
          onMouseDown={() => onFocus(id)}
          variants={variants}
          initial={isMinimized ? 'minimized' : 'enter'}
          animate={isMinimized ? 'minimized' : 'open'}
          exit="exit"
          inert={isMinimized || undefined}
          style={{ left, top, width, height, zIndex, transformOrigin: '50% 50%' }}
        >
          {/* Titlebar */}
          <div className="window-titlebar" onMouseDown={handleMouseDownHeader} onDoubleClick={toggleMaximize}>
            <div className="window-title-group">
              {Icon && <Icon size={16} className="window-icon" />}
              <span className="window-title">{title}</span>
            </div>

            <div className="window-controls">
              <button
                className="window-btn window-btn-minimize"
                onClick={() => onMinimize(id)}
                title="Minimize"
                aria-label={`Minimize ${title}`}
              />
              <button
                className="window-btn window-btn-maximize"
                onClick={toggleMaximize}
                title={isMaximized ? 'Restore' : 'Maximize'}
                aria-label={isMaximized ? `Restore ${title}` : `Maximize ${title}`}
              />
              <button
                className="window-btn window-btn-close"
                onClick={() => onClose(id)}
                title="Close"
                aria-label={`Close ${title}`}
              />
            </div>
          </div>

          {/* Content Container */}
          <div className="window-content">{children}</div>

          {/* Resize Handle */}
          {!isMaximized && (
            <div className="window-resize-handle" onMouseDown={handleMouseDownResize}>
              <div className="window-resize-grip" />
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
