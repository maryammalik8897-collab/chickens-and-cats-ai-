import React, { useEffect, useRef } from 'react';
import { SNOW_PRESETS, SnowIntensity } from '../utils/snowPresets';

interface SnowCanvasProps {
  intensity: SnowIntensity;
}

interface Snowflake {
  x: number;
  y: number;
  radius: number;
  speedY: number;
  swayPhase: number;
  swaySpeed: number;
  swayAmp: number;
  bucket: 0 | 1 | 2;
}

export const SnowCanvas: React.FC<SnowCanvasProps> = ({ intensity }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const preset = SNOW_PRESETS[intensity];
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let animationId = 0;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);

    if (preset.flakeCount === 0) {
      ctx.clearRect(0, 0, width, height);
      return () => window.removeEventListener('resize', handleResize);
    }

    const createFlake = (randomY: boolean): Snowflake => {
      const r = Math.random();
      const bucket: 0 | 1 | 2 = r < 0.45 ? 0 : r < 0.8 ? 1 : 2;
      const depth = bucket === 0 ? 0.25 : bucket === 1 ? 0.6 : 0.95;
      const speedY = preset.speedMin + depth * (preset.speedMax - preset.speedMin);
      return {
        x: Math.random() * (width + 80) - 40,
        y: randomY ? Math.random() * height : -12 - Math.random() * 80,
        radius: 1.0 + depth * 2.1,
        speedY,
        swayPhase: Math.random() * Math.PI * 2,
        swaySpeed: 0.015 + Math.random() * 0.025,
        swayAmp: 0.25 + depth * 0.55,
        bucket,
      };
    };

    const flakes: Snowflake[] = Array.from({ length: preset.flakeCount }, () =>
      createFlake(true)
    );

    const bucketFills = [
      'rgba(226, 241, 255, 0.24)',
      'rgba(226, 241, 255, 0.45)',
      'rgba(241, 248, 255, 0.72)',
    ];

    const drawFrame = (stepPhysics: boolean) => {
      ctx.clearRect(0, 0, width, height);

      // Batch snowflakes into 3 depth-sorted fill passes for smooth CPU efficiency
      for (let b = 0; b < 3; b++) {
        ctx.beginPath();
        ctx.fillStyle = bucketFills[b];

        for (let i = 0; i < flakes.length; i++) {
          const f = flakes[i];
          if (f.bucket !== b) continue;
          ctx.moveTo(f.x + f.radius, f.y);
          ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
        }
        ctx.fill();
      }

      if (stepPhysics) {
        for (let i = 0; i < flakes.length; i++) {
          const f = flakes[i];
          f.swayPhase += f.swaySpeed;
          f.x += Math.sin(f.swayPhase) * f.swayAmp + preset.windDrift;
          f.y += f.speedY;

          if (f.x > width + 20) f.x = -20;
          if (f.x < -20) f.x = width + 20;
          if (f.y > height + 10) {
            flakes[i] = createFlake(false);
          }
        }
      }
    };

    if (reducedMotion) {
      drawFrame(false);
      return () => window.removeEventListener('resize', handleResize);
    }

    let lastTick = 0;
    const tick = (now: number) => {
      if (now - lastTick >= 40) {
        lastTick = now;
        drawFrame(true);
      }
      animationId = requestAnimationFrame(tick);
    };
    animationId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener('resize', handleResize);
    };
  }, [intensity]);

  return (
    <canvas
      ref={canvasRef}
      data-testid="snow-canvas"
      data-intensity={intensity}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-30 h-full w-full"
    />
  );
};
