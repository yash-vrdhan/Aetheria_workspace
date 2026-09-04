import React, { useRef, useEffect } from 'react';

export default function WaveformVisualizer({ isPlaying = false, accentColor = '#34d399' }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animId;

    const barCount = 24;
    const bars = Array.from({ length: barCount }, () => ({
      height: 4,
      targetHeight: 4,
      speed: 0.1 + Math.random() * 0.15
    }));

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const width = canvas.width;
      const height = canvas.height;
      const barWidth = (width / barCount) - 2;

      bars.forEach((bar, i) => {
        if (isPlaying) {
          // Dynamic pulsating sound waves
          if (Math.random() > 0.7) {
            bar.targetHeight = 4 + Math.random() * (height - 8);
          }
        } else {
          bar.targetHeight = 3;
        }

        bar.height += (bar.targetHeight - bar.height) * bar.speed;

        const x = i * (barWidth + 2);
        const y = (height - bar.height) / 2;

        ctx.fillStyle = accentColor;
        ctx.shadowColor = accentColor;
        ctx.shadowBlur = isPlaying ? 6 : 0;
        
        ctx.beginPath();
        ctx.roundRect(x, y, barWidth, bar.height, 2);
        ctx.fill();
      });

      animId = requestAnimationFrame(render);
    };

    render();

    return () => cancelAnimationFrame(animId);
  }, [isPlaying, accentColor]);

  return (
    <canvas 
      ref={canvasRef} 
      width={140} 
      height={30} 
      style={{ display: 'block', borderRadius: '4px' }} 
    />
  );
}
