import React, { useEffect, useMemo, useRef } from 'react';
import { OrbState, ThemeMode } from '../types/tyranx';

interface TyranxOrbProps {
  state: OrbState;
  audioLevel: number;
  theme: ThemeMode;
  size?: number;
  onClick?: () => void;
  ariaLabel?: string;
}

interface Point3D {
  x: number;
  y: number;
  z: number;
  phase: number;
}

const DOT_COUNT = 700;
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

function generateFibonacciSphere(count: number): Point3D[] {
  const points: Point3D[] = [];
  for (let i = 0; i < count; i++) {
    const y = 1 - (i / (count - 1)) * 2;
    const radiusAtY = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = GOLDEN_ANGLE * i;
    points.push({
      x: Math.cos(theta) * radiusAtY,
      y,
      z: Math.sin(theta) * radiusAtY,
      phase: (i * 0.37) % (Math.PI * 2),
    });
  }
  return points;
}

export const TyranxOrb: React.FC<TyranxOrbProps> = ({
  state,
  audioLevel,
  theme,
  size = 280,
  onClick,
  ariaLabel = 'TYRANX 700-point Fibonacci Orb',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef(state);
  const audioRef = useRef(audioLevel);
  const themeRef = useRef(theme);
  const rotXRef = useRef(0.28);
  const rotYRef = useRef(0);
  const smoothLevelRef = useRef(0);

  stateRef.current = state;
  audioRef.current = audioLevel;
  themeRef.current = theme;

  const basePoints = useMemo(() => generateFibonacciSphere(DOT_COUNT), []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let lastTime = performance.now();

    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetPx = Math.round(size * dpr);
      if (canvas.width !== targetPx || canvas.height !== targetPx) {
        canvas.width = targetPx;
        canvas.height = targetPx;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size, size);

      const activeState = stateRef.current;
      const activeTheme = themeRef.current;
      smoothLevelRef.current += (audioRef.current - smoothLevelRef.current) * 0.22;
      const amp = smoothLevelRef.current;

      const t = now * 0.001;

      // State-specific rotation speed & breathing dynamics per PDF §1.3
      let speedY = 0.24;
      let speedX = 0.08;
      let breath = Math.sin(t * 1.4) * 0.025;
      let baseDotRadius = 1.75;
      let expansion = 1.0 + breath;

      if (activeState === 'LISTENING') {
        speedY = 0.55;
        speedX = 0.16;
        expansion = 1.06 + amp * 0.16;
        baseDotRadius = 2.0 + amp * 0.55;
      } else if (activeState === 'THINKING' || activeState === 'CONNECTING') {
        speedY = 1.45;
        speedX = 0.42;
        expansion = 0.94 + Math.sin(t * 3.8) * 0.04;
        baseDotRadius = 1.35;
      } else if (activeState === 'SPEAKING') {
        speedY = 0.65;
        speedX = 0.2;
        expansion = 1.02 + amp * 0.2;
        baseDotRadius = 1.9 + amp * 0.7;
      } else if (activeState === 'OFFLINE') {
        speedY = 0.06;
        speedX = 0.02;
        expansion = 0.92;
        baseDotRadius = 1.4;
      } else if (activeState === 'ERROR') {
        speedY = 0.12;
        speedX = 0.05;
        expansion = 0.98 + Math.sin(t * 6) * 0.02;
        baseDotRadius = 1.8;
      }

      if (!prefersReduced) {
        rotYRef.current += speedY * dt;
        rotXRef.current += speedX * dt;
      }

      const cosY = Math.cos(rotYRef.current);
      const sinY = Math.sin(rotYRef.current);
      const cosX = Math.cos(rotXRef.current);
      const sinX = Math.sin(rotXRef.current);

      const cx = size / 2;
      const cy = size / 2;
      const sphereRadius = size * 0.34;
      const perspective = size * 1.45;

      // Subtle atmospheric inner glow for active voice states
      if (activeState === 'LISTENING' || activeState === 'SPEAKING' || activeState === 'ERROR') {
        const glow = ctx.createRadialGradient(cx, cy, sphereRadius * 0.1, cx, cy, sphereRadius * 1.25);
        const glowAlpha = activeState === 'ERROR' ? 0.16 : 0.08 + amp * 0.14;
        glow.addColorStop(0, `rgba(220, 38, 38, ${glowAlpha.toFixed(3)})`);
        glow.addColorStop(1, 'rgba(220, 38, 38, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(cx, cy, sphereRadius * 1.25, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const subtle = ctx.createRadialGradient(cx, cy, 4, cx, cy, sphereRadius * 1.15);
        if (activeTheme === 'dark') {
          subtle.addColorStop(0, 'rgba(244, 244, 245, 0.05)');
          subtle.addColorStop(1, 'rgba(244, 244, 245, 0)');
        } else {
          subtle.addColorStop(0, 'rgba(24, 24, 27, 0.06)');
          subtle.addColorStop(1, 'rgba(24, 24, 27, 0)');
        }
        ctx.fillStyle = subtle;
        ctx.beginPath();
        ctx.arc(cx, cy, sphereRadius * 1.15, 0, Math.PI * 2);
        ctx.fill();
      }

      // Project & depth-sort 700 points
      const projected: Array<{ sx: number; sy: number; z: number; wave: number }> = new Array(basePoints.length);

      for (let i = 0; i < basePoints.length; i++) {
        const p = basePoints[i];
        let localScale = expansion;
        let wave = 0;

        if (activeState === 'LISTENING' || activeState === 'SPEAKING') {
          wave = Math.sin(p.y * 8 + t * 7.5 + p.phase) * amp * 0.11;
          localScale += wave;
        } else if (activeState === 'THINKING' || activeState === 'CONNECTING') {
          wave = Math.sin(p.phase * 2 + t * 5.2) * 0.06;
          localScale += wave;
        }

        const px = p.x * sphereRadius * localScale;
        const py = p.y * sphereRadius * localScale;
        const pz = p.z * sphereRadius * localScale;

        // Rotate around Y
        const x1 = px * cosY - pz * sinY;
        const z1 = px * sinY + pz * cosY;

        // Rotate around X
        const y2 = py * cosX - z1 * sinX;
        const z2 = py * sinX + z1 * cosX;

        const scale = perspective / (perspective - z2);
        projected[i] = {
          sx: cx + x1 * scale,
          sy: cy + y2 * scale,
          z: z2,
          wave,
        };
      }

      projected.sort((a, b) => a.z - b.z);

      for (let i = 0; i < projected.length; i++) {
        const pt = projected[i];
        const depth = Math.max(0, Math.min(1, (pt.z + sphereRadius) / (2 * sphereRadius)));
        const dotR = baseDotRadius * (0.48 + depth * 0.95);

        let alpha = 0.16 + depth * 0.78;
        if (activeState === 'STANDBY') {
          alpha = 0.14 + depth * 0.62;
        } else if (activeState === 'OFFLINE') {
          alpha = 0.08 + depth * 0.34;
        }

        if (activeState === 'ERROR') {
          ctx.fillStyle = `rgba(220, 38, 38, ${alpha.toFixed(3)})`;
        } else if ((activeState === 'LISTENING' || activeState === 'SPEAKING') && depth > 0.72 && Math.abs(pt.wave) > 0.03) {
          ctx.fillStyle = `rgba(239, 68, 68, ${Math.min(1, alpha + 0.1).toFixed(3)})`;
        } else if (activeTheme === 'dark') {
          const lum = activeState === 'STANDBY' ? 218 : 244;
          ctx.fillStyle = `rgba(${lum}, ${lum}, ${lum + 3}, ${alpha.toFixed(3)})`;
        } else {
          ctx.fillStyle = `rgba(18, 18, 22, ${alpha.toFixed(3)})`;
        }

        ctx.beginPath();
        ctx.arc(pt.sx, pt.sy, dotR, 0, Math.PI * 2);
        ctx.fill();
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [basePoints, size]);

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      style={{ width: size, height: size }}
      className="relative flex items-center justify-center rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#dc2626] focus-visible:ring-offset-4 focus-visible:ring-offset-[#fafafa] dark:focus-visible:ring-offset-[#070708] transition-transform duration-150 active:scale-[0.97] cursor-pointer"
    >
      <canvas
        ref={canvasRef}
        style={{ width: size, height: size }}
        className="block select-none pointer-events-none"
      />
    </button>
  );
};
