import { RefObject, useEffect, useRef } from 'react';
import { GameState, TapBurstEvent } from '../types/game';

interface ForgeParticleCanvasProps {
  gameState: GameState;
  comboMultiplier: number;
  critChance: number;
  overclocked: boolean;
  lastTapBurst: TapBurstEvent | null;
  targetButtonRef: RefObject<HTMLButtonElement | null>;
}

interface SparkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  life: number;
  maxLife: number;
  color: string;
  isStar: boolean;
  drag: number;
}

interface ShockwaveRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  lineWidth: number;
  alpha: number;
  color: string;
}

interface AmbientSpark {
  angle: number;
  radius: number;
  angularSpeed: number;
  size: number;
  alpha: number;
  color: string;
}

function getTierPalette(
  combo: number,
  critChance: number,
  overclocked: boolean
): { primary: string[]; critAccent: string; ring: string } {
  const critBlend = Math.min(1, Math.max(0, (critChance - 0.08) / 0.45));

  if (overclocked || combo >= 4.0) {
    return {
      primary: ['#FBBF24', '#F472B6', '#C084FC', '#FFFFFF'],
      critAccent: '#FFFFFF',
      ring: '#F472B6',
    };
  }
  if (combo >= 2.8) {
    return {
      primary:
        critBlend > 0.45
          ? ['#22D3EE', '#A5F3FC', '#C084FC', '#FDE047']
          : ['#06B6D4', '#22D3EE', '#A5F3FC', '#FFFFFF'],
      critAccent: '#FDE047',
      ring: '#22D3EE',
    };
  }
  if (combo >= 1.8) {
    return {
      primary:
        critBlend > 0.45
          ? ['#34D399', '#6EE7B7', '#FBBF24', '#E879F9']
          : ['#10B981', '#34D399', '#A7F3D0', '#FDE68A'],
      critAccent: '#FDE68A',
      ring: '#34D399',
    };
  }
  return {
    primary:
      critBlend > 0.45
        ? ['#F59E0B', '#FBBF24', '#FDE68A', '#E879F9']
        : ['#F59E0B', '#FBBF24', '#FDE68A', '#FB923C'],
    critAccent: '#FFFBEB',
    ring: '#FBBF24',
  };
}

export function ForgeParticleCanvas({
  gameState,
  comboMultiplier,
  critChance,
  overclocked,
  lastTapBurst,
  targetButtonRef,
}: ForgeParticleCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<SparkParticle[]>([]);
  const ringsRef = useRef<ShockwaveRing[]>([]);
  const ambientRef = useRef<AmbientSpark[]>([]);
  const lastBurstIdRef = useRef<number>(0);

  const liveParamsRef = useRef({
    gameState,
    comboMultiplier,
    critChance,
    overclocked,
  });

  liveParamsRef.current = {
    gameState,
    comboMultiplier,
    critChance,
    overclocked,
  };

  const getCoreCenter = (): { cx: number; cy: number } => {
    const canvas = canvasRef.current;
    if (!canvas) return { cx: 0, cy: 0 };
    const canvasRect = canvas.getBoundingClientRect();
    const btn = targetButtonRef.current;
    if (btn) {
      const btnRect = btn.getBoundingClientRect();
      return {
        cx: btnRect.left - canvasRect.left + btnRect.width / 2,
        cy: btnRect.top - canvasRect.top + btnRect.height / 2,
      };
    }
    return { cx: canvasRect.width / 2, cy: canvasRect.height / 2 };
  };

  useEffect(() => {
    if (!lastTapBurst || lastTapBurst.id === lastBurstIdRef.current) return;
    lastBurstIdRef.current = lastTapBurst.id;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const canvasRect = canvas.getBoundingClientRect();
    const fallback = getCoreCenter();

    const originX =
      typeof lastTapBurst.clientX === 'number'
        ? Math.max(24, Math.min(canvasRect.width - 24, lastTapBurst.clientX - canvasRect.left))
        : fallback.cx;
    const originY =
      typeof lastTapBurst.clientY === 'number'
        ? Math.max(24, Math.min(canvasRect.height - 24, lastTapBurst.clientY - canvasRect.top))
        : fallback.cy;

    const comboFactor = Math.max(0, Math.min(1, (lastTapBurst.comboMultiplier - 1) / 5));
    const critFactor = Math.max(0, Math.min(1, (lastTapBurst.critChance - 0.08) / 0.45));
    const palette = getTierPalette(
      lastTapBurst.comboMultiplier,
      lastTapBurst.critChance,
      lastTapBurst.overclocked
    );

    const baseCount = reducedMotion
      ? 6
      : Math.round(
          12 +
            comboFactor * 18 +
            critFactor * 10 +
            (lastTapBurst.overclocked ? 8 : 0) +
            (lastTapBurst.isCrit ? 18 : 0)
        );

    const speedMultiplier =
      1 + comboFactor * 0.75 + critFactor * 0.35 + (lastTapBurst.isCrit ? 0.5 : 0);

    for (let i = 0; i < baseCount; i++) {
      const angle = (Math.PI * 2 * i) / baseCount + (Math.random() - 0.5) * 0.45;
      const speed = (1.8 + Math.random() * 4.4) * speedMultiplier;
      const isCritSpark =
        lastTapBurst.isCrit && i % 3 === 0 ? true : Math.random() < critFactor * 0.45;
      const color = isCritSpark
        ? palette.critAccent
        : palette.primary[Math.floor(Math.random() * palette.primary.length)];

      particlesRef.current.push({
        x: originX + (Math.random() - 0.5) * 18,
        y: originY + (Math.random() - 0.5) * 18,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 0.35,
        size: isCritSpark ? 2.8 + Math.random() * 2.4 : 1.6 + Math.random() * 2.2,
        alpha: 1,
        life: 0,
        maxLife: 26 + Math.floor(Math.random() * 22),
        color,
        isStar: isCritSpark,
        drag: 0.94,
      });
    }

    // Cap particle buffer
    if (particlesRef.current.length > 240) {
      particlesRef.current.splice(0, particlesRef.current.length - 240);
    }

    ringsRef.current.push({
      x: originX,
      y: originY,
      radius: 26,
      maxRadius: 96 + comboFactor * 54 + (lastTapBurst.isCrit ? 46 : 0),
      lineWidth: lastTapBurst.isCrit ? 3.2 : 1.8 + comboFactor * 1.1,
      alpha: lastTapBurst.isCrit ? 0.85 : 0.55 + comboFactor * 0.25,
      color: lastTapBurst.isCrit ? palette.critAccent : palette.ring,
    });

    if (lastTapBurst.isCrit) {
      ringsRef.current.push({
        x: originX,
        y: originY,
        radius: 14,
        maxRadius: 155 + comboFactor * 45,
        lineWidth: 2,
        alpha: 0.7,
        color: palette.ring,
      });
    }

    if (ringsRef.current.length > 16) {
      ringsRef.current.splice(0, ringsRef.current.length - 16);
    }
  }, [lastTapBurst]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = 0;
    let height = 0;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const observer = new ResizeObserver(resize);
    if (canvas.parentElement) {
      observer.observe(canvas.parentElement);
    }

    let animId = 0;

    const renderFrame = () => {
      const { gameState: state, comboMultiplier: combo, critChance: crit, overclocked: oc } =
        liveParamsRef.current;

      ctx.clearRect(0, 0, width, height);

      const { cx, cy } = getCoreCenter();
      const comboFactor = Math.max(0, Math.min(1, (combo - 1) / 5));
      const critFactor = Math.max(0, Math.min(1, (crit - 0.08) / 0.45));
      const palette = getTierPalette(combo, crit, oc);

      // Ambient orbital forge energy motes around the Forge button
      const targetAmbientCount = reducedMotion
        ? 8
        : Math.round(14 + comboFactor * 26 + critFactor * 16 + (oc ? 14 : 0));

      while (ambientRef.current.length < targetAmbientCount && state === 'PLAYING') {
        ambientRef.current.push({
          angle: Math.random() * Math.PI * 2,
          radius: 106 + Math.random() * 34,
          angularSpeed:
            (0.008 + Math.random() * 0.015) *
            (1 + comboFactor * 1.4 + critFactor * 0.6 + (oc ? 0.6 : 0)),
          size: 1.2 + Math.random() * 1.8,
          alpha: 0.25 + Math.random() * 0.45,
          color: palette.primary[Math.floor(Math.random() * palette.primary.length)],
        });
      }
      if (ambientRef.current.length > targetAmbientCount) {
        ambientRef.current.length = targetAmbientCount;
      }

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      // Draw ambient orbital motes
      if (cx > 0 && cy > 0) {
        for (let i = 0; i < ambientRef.current.length; i++) {
          const mote = ambientRef.current[i];
          if (state === 'PLAYING') {
            mote.angle += mote.angularSpeed;
          }
          if (Math.random() < 0.02) {
            mote.color = palette.primary[Math.floor(Math.random() * palette.primary.length)];
          }
          const mx = cx + Math.cos(mote.angle) * mote.radius;
          const my = cy + Math.sin(mote.angle) * mote.radius;
          ctx.beginPath();
          ctx.arc(mx, my, mote.size, 0, Math.PI * 2);
          ctx.fillStyle = mote.color;
          ctx.globalAlpha = mote.alpha * (0.55 + comboFactor * 0.45);
          ctx.fill();
        }
      }

      // Draw expanding shockwave rings
      for (let i = ringsRef.current.length - 1; i >= 0; i--) {
        const ring = ringsRef.current[i];
        ring.radius += (ring.maxRadius - ring.radius) * 0.16 + 1.4;
        ring.alpha *= 0.91;

        if (ring.alpha <= 0.02 || ring.radius >= ring.maxRadius) {
          ringsRef.current.splice(i, 1);
          continue;
        }

        ctx.beginPath();
        ctx.arc(ring.x, ring.y, ring.radius, 0, Math.PI * 2);
        ctx.strokeStyle = ring.color;
        ctx.lineWidth = ring.lineWidth;
        ctx.globalAlpha = ring.alpha;
        ctx.stroke();
      }

      // Draw kinetic tap sparks
      for (let i = particlesRef.current.length - 1; i >= 0; i--) {
        const p = particlesRef.current[i];
        const prevX = p.x;
        const prevY = p.y;

        p.vx *= p.drag;
        p.vy *= p.drag;
        p.vy += 0.04;
        p.x += p.vx;
        p.y += p.vy;
        p.life += 1;

        const lifeRatio = 1 - p.life / p.maxLife;
        if (lifeRatio <= 0) {
          particlesRef.current.splice(i, 1);
          continue;
        }

        ctx.globalAlpha = lifeRatio * p.alpha;

        // Motion streak
        ctx.beginPath();
        ctx.moveTo(prevX, prevY);
        ctx.lineTo(p.x, p.y);
        ctx.strokeStyle = p.color;
        ctx.lineWidth = p.size * 0.85;
        ctx.stroke();

        // Spark head
        if (p.isStar) {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.life * 0.15);
          ctx.fillStyle = p.color;
          const s = p.size * 1.35;
          ctx.beginPath();
          ctx.moveTo(0, -s);
          ctx.lineTo(s * 0.45, 0);
          ctx.lineTo(0, s);
          ctx.lineTo(-s * 0.45, 0);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * 0.75, 0, Math.PI * 2);
          ctx.fillStyle = p.color;
          ctx.fill();
        }
      }

      ctx.restore();
      animId = window.requestAnimationFrame(renderFrame);
    };

    animId = window.requestAnimationFrame(renderFrame);

    return () => {
      window.cancelAnimationFrame(animId);
      observer.disconnect();
    };
  }, [targetButtonRef]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 w-full h-full z-10"
    />
  );
}
