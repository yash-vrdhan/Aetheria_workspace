import React, { useState, useRef, useEffect } from 'react';
import { Minus, Square, X, Maximize2, Minimize2 } from 'lucide-react';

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
  defaultPos = { x: 100, y: 100 },
  defaultSize = { width: 440, height: 480 },
  minWidth = 320,
  minHeight = 280,
  children
}) {
  const [pos, setPos] = useState(defaultPos);
  const [size, setSize] = useState(defaultSize);
  const [isMaximized, setIsMaximized] = useState(false);
  const [prevPosSize, setPrevPosSize] = useState(null);

  const windowRef = useRef(null);
  const isDraggingRef = useRef(false);
  const isResizingRef = useRef(false);
  const dragOffsetRef = useRef({ x: 0, y: 0 });
  const resizeStartRef = useRef({ x: 0, y: 0, width: 0, height: 0 });

  // Handle Dragging
  const handleMouseDownHeader = (e) => {
    if (e.target.closest('button')) return;
    onFocus(id);
    if (isMaximized) return;

    isDraggingRef.current = true;
    dragOffsetRef.current = {
      x: e.clientX - pos.x,
      y: e.clientY - pos.y
    };

    const handleMouseMove = (moveEvent) => {
      if (!isDraggingRef.current) return;
      const newX = Math.max(10, Math.min(window.innerWidth - size.width - 10, moveEvent.clientX - dragOffsetRef.current.x));
      const newY = Math.max(10, Math.min(window.innerHeight - 80, moveEvent.clientY - dragOffsetRef.current.y));
      setPos({ x: newX, y: newY });
    };

    const handleMouseUp = () => {
      isDraggingRef.current = false;
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  };

  // Handle Resizing
  const handleMouseDownResize = (e) => {
    e.stopPropagation();
    onFocus(id);
    if (isMaximized) return;

    isResizingRef.current = true;
    resizeStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      width: size.width,
      height: size.height
    };

    const handleMouseMove = (moveEvent) => {
      if (!isResizingRef.current) return;
      const deltaX = moveEvent.clientX - resizeStartRef.current.x;
      const deltaY = moveEvent.clientY - resizeStartRef.current.y;
      
      const newWidth = Math.max(minWidth, Math.min(window.innerWidth - pos.x - 20, resizeStartRef.current.width + deltaX));
      const newHeight = Math.max(minHeight, Math.min(window.innerHeight - pos.y - 80, resizeStartRef.current.height + deltaY));
      
      setSize({ width: newWidth, height: newHeight });
    };

    const handleMouseUp = () => {
      isResizingRef.current = false;
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  };

  const toggleMaximize = () => {
    if (isMaximized) {
      if (prevPosSize) {
        setPos(prevPosSize.pos);
        setSize(prevPosSize.size);
      }
      setIsMaximized(false);
    } else {
      setPrevPosSize({ pos, size });
      setPos({ x: 30, y: 70 });
      setSize({ width: window.innerWidth - 60, height: window.innerHeight - 160 });
      setIsMaximized(true);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      ref={windowRef}
      className={`glass-window ${isMinimized ? 'minimized' : ''}`}
      onMouseDown={() => onFocus(id)}
      style={{
        left: `${pos.x}px`,
        top: `${pos.y}px`,
        width: `${size.width}px`,
        height: `${size.height}px`,
        zIndex: zIndex
      }}
    >
      {/* Titlebar */}
      <div className="window-titlebar" onMouseDown={handleMouseDownHeader}>
        <div className="window-title-group">
          {Icon && <Icon size={16} className="window-icon" />}
          <span className="window-title">{title}</span>
        </div>

        <div className="window-controls">
          <button 
            className="window-btn window-btn-minimize" 
            onClick={() => onMinimize(id)}
            title="Minimize"
          />
          <button 
            className="window-btn window-btn-maximize" 
            onClick={toggleMaximize}
            title={isMaximized ? 'Restore' : 'Maximize'}
          />
          <button 
            className="window-btn window-btn-close" 
            onClick={() => onClose(id)}
            title="Close"
          />
        </div>
      </div>

      {/* Content Container */}
      <div className="window-content">
        {children}
      </div>

      {/* Resize Handle */}
      {!isMaximized && (
        <div
          onMouseDown={handleMouseDownResize}
          style={{
            position: 'absolute',
            bottom: 0,
            right: 0,
            width: '18px',
            height: '18px',
            cursor: 'nwse-resize',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 10
          }}
        >
          <div style={{
            width: '8px',
            height: '8px',
            borderBottom: '2px solid rgba(255, 255, 255, 0.4)',
            borderRight: '2px solid rgba(255, 255, 255, 0.4)',
            borderRadius: '1px'
          }} />
        </div>
      )}
    </div>
  );
}
