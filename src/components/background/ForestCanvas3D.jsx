import React, { useRef, useEffect } from 'react';

export default function ForestCanvas3D({ currentBiome = 'pine', weather = 'clear' }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animationId;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);

    // ── Particle counts based on biome ──
    const isNight = currentBiome === 'night' || currentBiome === 'nordicFjord';
    const isSakuraType = currentBiome === 'sakura' || currentBiome === 'sakuraJapan';
    const isSnowy = currentBiome === 'himalaya' || weather === 'snow';
    const isStorm = weather === 'storm';
    const isMist = weather === 'mist';
    const isBeach = currentBiome === 'tropicalBeach';
    const isRedwood = currentBiome === 'enchantedRedwood';

    const fireflyCount = isNight ? 40 : isRedwood ? 30 : 22;
    const leafCount = isSakuraType ? 35 : currentBiome === 'autumn' ? 30 : 12;
    const starCount = isNight ? 70 : 20;

    // 1. Serene Gentle Fireflies
    const fireflies = Array.from({ length: fireflyCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      size: 1.2 + Math.random() * 2.0,
      speedX: (Math.random() - 0.5) * 0.25,
      speedY: (Math.random() - 0.5) * 0.25,
      pulse: Math.random() * Math.PI * 2,
      pulseSpeed: 0.015 + Math.random() * 0.02,
      color: isNight
        ? (Math.random() > 0.5 ? 'rgba(129, 140, 248,' : 'rgba(52, 211, 153,')
        : isSakuraType
        ? 'rgba(244, 114, 182,'
        : currentBiome === 'autumn'
        ? 'rgba(251, 191, 36,'
        : currentBiome === 'himalaya'
        ? 'rgba(253, 230, 138,'
        : currentBiome === 'tropicalBeach'
        ? 'rgba(251, 191, 36,'
        : currentBiome === 'enchantedRedwood'
        ? 'rgba(163, 230, 53,'
        : 'rgba(110, 231, 183,'
    }));

    // 2. Slow Drifting Leaves / Sakura Petals / Snowflakes
    const leaves = Array.from({ length: isSnowy ? (weather === 'snow' ? 110 : 50) : leafCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      size: isSnowy ? (2.0 + Math.random() * 3.5) : (3.5 + Math.random() * 5.5),
      speedY: isSnowy ? (0.6 + Math.random() * 1.2) : (0.4 + Math.random() * 0.7),
      speedX: isSnowy ? (0.1 + Math.random() * 0.3) : (0.2 + Math.random() * 0.4),
      rotation: Math.random() * 360,
      rotSpeed: (Math.random() - 0.5) * 0.8,
      oscillation: Math.random() * Math.PI * 2,
      color: isSnowy
        ? `rgba(255, 255, 255, ${0.4 + Math.random() * 0.4})`
        : isSakuraType
        ? 'rgba(244, 114, 182, 0.7)'
        : currentBiome === 'autumn'
        ? (Math.random() > 0.5 ? 'rgba(245, 158, 11, 0.75)' : 'rgba(220, 38, 38, 0.75)')
        : 'rgba(52, 211, 153, 0.45)'
    }));

    // 3. Twinkling Night Stars
    const stars = Array.from({ length: starCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * (height * 0.55),
      size: 0.6 + Math.random() * 1.4,
      alpha: Math.random(),
      speed: 0.008 + Math.random() * 0.015
    }));

    // 4. Smooth Rain Drops
    const rainDrops = Array.from({ length: isStorm ? 260 : 90 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      length: 10 + Math.random() * 14,
      speed: (isStorm ? 14 : 9) + Math.random() * 6,
      thickness: 0.9 + Math.random() * 0.8,
      alpha: 0.15 + Math.random() * 0.25
    }));

    // 5. Dust Motes / Golden Particles (for Redwood sunlight rays)
    const dustMotes = Array.from({ length: isRedwood ? 45 : isBeach ? 30 : 0 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      size: 1.0 + Math.random() * 2.5,
      speedY: -0.15 + Math.random() * 0.3,
      speedX: (Math.random() - 0.5) * 0.2,
      pulse: Math.random() * Math.PI * 2,
      pulseSpeed: 0.01 + Math.random() * 0.015,
      color: isRedwood
        ? `rgba(253, 224, 71, ${0.3 + Math.random() * 0.4})`
        : `rgba(255, 255, 255, ${0.2 + Math.random() * 0.3})`
    }));

    // 6. Aurora shimmer particles (for Nordic Fjord)
    const auroraParticles = Array.from({ length: currentBiome === 'nordicFjord' ? 35 : 0 }, () => ({
      x: Math.random() * width,
      y: Math.random() * (height * 0.5),
      size: 1.5 + Math.random() * 3.0,
      speedX: (Math.random() - 0.5) * 0.4,
      speedY: (Math.random() - 0.5) * 0.15,
      pulse: Math.random() * Math.PI * 2,
      pulseSpeed: 0.008 + Math.random() * 0.015,
      hue: Math.random() > 0.5 ? 160 : 280  // green or purple
    }));

    // 7. Mist haze blobs + storm lightning state
    const hazeBlobs = Array.from({ length: isMist ? 9 : 0 }, () => ({
      x: Math.random() * width,
      y: height * (0.3 + Math.random() * 0.7),
      r: 220 + Math.random() * 280,
      speed: 0.08 + Math.random() * 0.18
    }));
    let flash = 0;
    let secondStrike = true;
    let nextFlash = 120 + Math.random() * 240; // frames

    const splashes = [];

    // Animation Loop
    let time = 0;
    const render = () => {
      time += 0.012;
      ctx.clearRect(0, 0, width, height);

      // Render Stars (if night/aurora biome)
      if (isNight || isSakuraType) {
        stars.forEach(star => {
          star.alpha += star.speed;
          const currentAlpha = (Math.sin(star.alpha) + 1) / 2 * 0.75 + 0.15;
          ctx.beginPath();
          ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255, 255, 255, ${currentAlpha})`;
          ctx.fill();
        });
      }

      // Render Aurora Wave in Night Mode or Nordic Fjord
      if (currentBiome === 'night' || currentBiome === 'nordicFjord') {
        ctx.save();
        ctx.globalAlpha = currentBiome === 'nordicFjord' ? 0.08 : 0.12;
        const grad = ctx.createLinearGradient(0, 0, width, height * 0.5);
        
        if (currentBiome === 'nordicFjord') {
          grad.addColorStop(0, 'rgba(34, 211, 238, 0)');
          grad.addColorStop(0.2, 'rgba(34, 211, 238, 0.35)');
          grad.addColorStop(0.5, 'rgba(52, 211, 153, 0.3)');
          grad.addColorStop(0.8, 'rgba(168, 85, 247, 0.25)');
          grad.addColorStop(1, 'rgba(168, 85, 247, 0)');
        } else {
          grad.addColorStop(0, 'rgba(16, 185, 129, 0)');
          grad.addColorStop(0.3, 'rgba(52, 211, 153, 0.35)');
          grad.addColorStop(0.7, 'rgba(129, 140, 248, 0.3)');
          grad.addColorStop(1, 'rgba(99, 102, 241, 0)');
        }

        ctx.beginPath();
        ctx.moveTo(0, height * 0.2);
        for (let x = 0; x <= width; x += 40) {
          const y = height * 0.2 + Math.sin(x * 0.003 + time * 0.5) * 35 + Math.cos(x * 0.005 + time * 0.3) * 20;
          ctx.lineTo(x, y);
        }
        ctx.lineTo(width, height * 0.5);
        ctx.lineTo(0, height * 0.5);
        ctx.closePath();
        ctx.fillStyle = grad;
        ctx.fill();
        ctx.restore();
      }

      // Render Rain Streaks & Splashes
      const isRaining = weather === 'rain' || isStorm || currentBiome === 'rainforest';
      if (isRaining) {
        rainDrops.forEach(drop => {
          drop.y += drop.speed;
          drop.x += isStorm ? 2.2 : 0.8;
          if (drop.y > height - 30) {
            splashes.push({
              x: drop.x,
              y: drop.y + Math.random() * 15,
              radius: 1,
              maxRadius: 4 + Math.random() * 6,
              alpha: 0.4
            });
            drop.y = -15;
            drop.x = Math.random() * width;
          }

          ctx.beginPath();
          ctx.moveTo(drop.x, drop.y);
          ctx.lineTo(drop.x + 1.2, drop.y + drop.length);
          ctx.strokeStyle = `rgba(186, 230, 253, ${drop.alpha})`;
          ctx.lineWidth = drop.thickness;
          ctx.stroke();
        });

        // Update & Render Splashes
        for (let i = splashes.length - 1; i >= 0; i--) {
          const splash = splashes[i];
          splash.radius += 0.35;
          splash.alpha -= 0.025;
          if (splash.alpha <= 0 || splash.radius >= splash.maxRadius) {
            splashes.splice(i, 1);
            continue;
          }
          ctx.beginPath();
          ctx.ellipse(splash.x, splash.y, splash.radius, splash.radius * 0.35, 0, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(186, 230, 253, ${splash.alpha})`;
          ctx.lineWidth = 0.8;
          ctx.stroke();
        }
      }

      // Render Falling Leaves / Sakura Petals / Snowflakes
      if (isSakuraType || currentBiome === 'autumn' || currentBiome === 'pine' || isSnowy) {
        leaves.forEach(leaf => {
          leaf.y += leaf.speedY;
          leaf.oscillation += 0.015;
          leaf.x += Math.sin(leaf.oscillation) * leaf.speedX + (isSnowy ? 0.3 : 0.2);
          leaf.rotation += leaf.rotSpeed;

          if (leaf.y > height + 20) {
            leaf.y = -20;
            leaf.x = Math.random() * width;
          }

          ctx.save();
          ctx.translate(leaf.x, leaf.y);
          ctx.rotate((leaf.rotation * Math.PI) / 180);

          if (isSnowy) {
            // Snowflakes: small circles with soft glow
            ctx.beginPath();
            ctx.arc(0, 0, leaf.size, 0, Math.PI * 2);
            ctx.fillStyle = leaf.color;
            ctx.fill();
            // Soft glow around snowflake
            ctx.beginPath();
            ctx.arc(0, 0, leaf.size * 2, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(255, 255, 255, 0.08)`;
            ctx.fill();
          } else {
            // Petals / Leaves
            ctx.beginPath();
            ctx.ellipse(0, 0, leaf.size, leaf.size * 0.55, 0, 0, Math.PI * 2);
            ctx.fillStyle = leaf.color;
            ctx.fill();
          }

          ctx.restore();
        });
      }

      // Render Dust Motes / Golden Particles (Redwood and Beach)
      dustMotes.forEach(mote => {
        mote.pulse += mote.pulseSpeed;
        const currentAlpha = (Math.sin(mote.pulse) + 1) / 2;

        mote.x += mote.speedX + Math.sin(time * 0.5 + mote.pulse) * 0.15;
        mote.y += mote.speedY + Math.cos(time * 0.3 + mote.pulse) * 0.1;

        // Boundary wrap
        if (mote.x < 0) mote.x = width;
        if (mote.x > width) mote.x = 0;
        if (mote.y < 0) mote.y = height;
        if (mote.y > height) mote.y = 0;

        // Outer soft glow
        ctx.beginPath();
        ctx.arc(mote.x, mote.y, mote.size * 3, 0, Math.PI * 2);
        const glowColor = isRedwood ? `rgba(253, 224, 71, ${currentAlpha * 0.12})` : `rgba(255, 255, 255, ${currentAlpha * 0.08})`;
        ctx.fillStyle = glowColor;
        ctx.fill();

        // Core
        ctx.beginPath();
        ctx.arc(mote.x, mote.y, mote.size, 0, Math.PI * 2);
        ctx.fillStyle = mote.color;
        ctx.fill();
      });

      // Render Aurora shimmer particles (Nordic Fjord)
      auroraParticles.forEach(particle => {
        particle.pulse += particle.pulseSpeed;
        const currentAlpha = (Math.sin(particle.pulse) + 1) / 2 * 0.5 + 0.1;

        particle.x += particle.speedX + Math.sin(time * 0.3 + particle.pulse) * 0.3;
        particle.y += particle.speedY + Math.cos(time * 0.2 + particle.pulse) * 0.15;

        // Boundary wrap
        if (particle.x < 0) particle.x = width;
        if (particle.x > width) particle.x = 0;
        if (particle.y < 0) particle.y = height * 0.5;
        if (particle.y > height * 0.5) particle.y = 0;

        // Outer glow
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, particle.size * 4, 0, Math.PI * 2);
        ctx.fillStyle = `hsla(${particle.hue}, 80%, 70%, ${currentAlpha * 0.15})`;
        ctx.fill();

        // Core
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
        ctx.fillStyle = `hsla(${particle.hue}, 80%, 70%, ${currentAlpha})`;
        ctx.fill();
      });

      // Mist haze: soft drifting fog banks over a pale veil
      if (isMist) {
        ctx.fillStyle = 'rgba(205, 220, 230, 0.10)';
        ctx.fillRect(0, 0, width, height);
        hazeBlobs.forEach(b => {
          b.x += b.speed;
          if (b.x - b.r > width) b.x = -b.r;
          const g = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r);
          g.addColorStop(0, 'rgba(220, 232, 240, 0.16)');
          g.addColorStop(1, 'rgba(220, 232, 240, 0)');
          ctx.fillStyle = g;
          ctx.fillRect(b.x - b.r, b.y - b.r, b.r * 2, b.r * 2);
        });
      }

      // Storm: occasional double-strike lightning flash across the whole screen
      if (isStorm) {
        nextFlash -= 1;
        if (nextFlash <= 0) {
          flash = 1;
          secondStrike = false;
          nextFlash = 180 + Math.random() * 420;
        }
        if (flash > 0.02) {
          ctx.fillStyle = `rgba(214, 226, 255, ${flash * 0.32})`;
          ctx.fillRect(0, 0, width, height);
          flash *= 0.88;
          if (!secondStrike && flash < 0.3) {
            flash = 0.75; // quick second strike
            secondStrike = true;
          }
        }
      }

      // Render Calming Bioluminescent Fireflies (Smooth, serene natural floating)
      fireflies.forEach(fly => {
        fly.pulse += fly.pulseSpeed;
        const currentAlpha = (Math.sin(fly.pulse) + 1) / 2 * 0.75 + 0.2;

        fly.x += fly.speedX + Math.sin(time + fly.pulse) * 0.2;
        fly.y += fly.speedY + Math.cos(time + fly.pulse) * 0.2;

        // Boundary wrap
        if (fly.x < 0) fly.x = width;
        if (fly.x > width) fly.x = 0;
        if (fly.y < 0) fly.y = height;
        if (fly.y > height) fly.y = 0;

        // Outer soft ambient glow
        ctx.beginPath();
        ctx.arc(fly.x, fly.y, fly.size * 3.0, 0, Math.PI * 2);
        ctx.fillStyle = `${fly.color} ${currentAlpha * 0.2})`;
        ctx.fill();

        // Core bright warm ember
        ctx.beginPath();
        ctx.arc(fly.x, fly.y, fly.size, 0, Math.PI * 2);
        ctx.fillStyle = `${fly.color} ${currentAlpha})`;
        ctx.fill();
      });

      animationId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener('resize', handleResize);
    };
  }, [currentBiome, weather]);

  return <canvas ref={canvasRef} className="forest-canvas-3d" />;
}
