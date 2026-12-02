import React, { useEffect, useRef, useState, useCallback } from 'react';
import { SvipTierNumber } from './VipMobilePreviewScreen';
import { shouldRenderFrame60Fps } from '../utils/mobilePerf';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  decay: number;
  shape: 'star' | 'orb' | 'sparkle' | 'shard';
  rotation: number;
  rotationSpeed: number;
  twinklePhase: number;
  twinkleSpeed: number;
  isAmbient?: boolean;
}

interface Shockwave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  decay: number;
  growth: number;
  color: string;
}

interface VipParticleEmissionEffectProps {
  tier: SvipTierNumber;
  triggerKey?: number;
  onReplay?: () => void;
  className?: string;
}

const TIER_FX_PALETTES: Record<
  5 | 6 | 7 | 8,
  {
    name: string;
    label: string;
    colors: string[];
    ringColor: string;
    glowRgba: string;
    ambientCount: number;
    burstCount: number;
  }
> = {
  5: {
    name: 'Sapphire-Gold Imperial Griffin',
    label: 'Sapphire Aura',
    colors: ['#3B82F6', '#60A5FA', '#93C5FD', '#FDE047', '#FFFFFF'],
    ringColor: 'rgba(59, 130, 246, 0.75)',
    glowRgba: 'rgba(59, 130, 246, 0.30)',
    ambientCount: 10,
    burstCount: 42,
  },
  6: {
    name: 'Magenta-Gold Imperial Lion',
    label: 'Magenta Aura',
    colors: ['#EC4899', '#F472B6', '#F9A8D4', '#FDE047', '#FFFFFF'],
    ringColor: 'rgba(236, 72, 153, 0.78)',
    glowRgba: 'rgba(236, 72, 153, 0.32)',
    ambientCount: 12,
    burstCount: 48,
  },
  7: {
    name: 'Supreme Solar Flame Phoenix',
    label: 'Solar Phoenix Aura',
    colors: ['#EF4444', '#F59E0B', '#FEF08A', '#FDE047', '#FFFFFF'],
    ringColor: 'rgba(245, 158, 11, 0.82)',
    glowRgba: 'rgba(239, 68, 68, 0.36)',
    ambientCount: 14,
    burstCount: 56,
  },
  8: {
    name: 'Supreme Solar Flame Phoenix',
    label: 'Solar Phoenix Aura',
    colors: ['#EF4444', '#F59E0B', '#FEF08A', '#FDE047', '#FFFFFF'],
    ringColor: 'rgba(245, 158, 11, 0.82)',
    glowRgba: 'rgba(239, 68, 68, 0.36)',
    ambientCount: 14,
    burstCount: 56,
  },
};

export const VipParticleEmissionEffect: React.FC<VipParticleEmissionEffectProps> = ({
  tier,
  triggerKey = 0,
  onReplay,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const [showStatusBadge, setShowStatusBadge] = useState<boolean>(true);

  // Validate tier is higher VIP (5, 6, 7)
  const safeTier: 5 | 6 | 7 = tier >= 5 && tier <= 7 ? (tier as 5 | 6 | 7) : 5;
  const currentPalette = TIER_FX_PALETTES[safeTier];

  useEffect(() => {
    setShowStatusBadge(true);
    const timer = setTimeout(() => {
      setShowStatusBadge(false);
    }, 4000);
    return () => clearTimeout(timer);
  }, [tier, triggerKey]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    // Check for user reduced motion preference
    const mediaQuery =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    if (mediaQuery?.matches) {
      return;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = (canvas.width = container.clientWidth || 360);
    let height = (canvas.height = container.clientHeight || 700);

    const handleResize = () => {
      if (!canvas || !container) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = container.clientWidth || 360;
      height = container.clientHeight || 700;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    handleResize();

    let particles: Particle[] = [];
    let shockwaves: Shockwave[] = [];

    // Helper: Draw 4-point sparkle star
    const drawSparkle = (
      c: CanvasRenderingContext2D,
      x: number,
      y: number,
      size: number,
      color: string,
      alpha: number,
      rotation: number
    ) => {
      c.save();
      c.translate(x, y);
      c.rotate(rotation);
      c.fillStyle = color;
      c.globalAlpha = Math.max(0, Math.min(1, alpha));
      c.beginPath();
      // 4-point star path
      const outer = size;
      const inner = size * 0.22;
      for (let i = 0; i < 4; i++) {
        const a1 = (i * Math.PI) / 2;
        const a2 = a1 + Math.PI / 4;
        c.lineTo(Math.cos(a1) * outer, Math.sin(a1) * outer);
        c.lineTo(Math.cos(a2) * inner, Math.sin(a2) * inner);
      }
      c.closePath();
      c.fill();
      c.restore();
    };

    // Helper: Draw diamond crystal shard
    const drawDiamond = (
      c: CanvasRenderingContext2D,
      x: number,
      y: number,
      size: number,
      color: string,
      alpha: number,
      rotation: number
    ) => {
      c.save();
      c.translate(x, y);
      c.rotate(rotation);
      c.fillStyle = color;
      c.globalAlpha = Math.max(0, Math.min(1, alpha));
      c.beginPath();
      c.moveTo(0, -size);
      c.lineTo(size * 0.55, 0);
      c.lineTo(0, size);
      c.lineTo(-size * 0.55, 0);
      c.closePath();
      c.fill();
      c.restore();
    };

    // Helper: Draw glowing orb with radial halo
    const drawGlowingOrb = (
      c: CanvasRenderingContext2D,
      x: number,
      y: number,
      size: number,
      color: string,
      alpha: number
    ) => {
      c.save();
      c.globalAlpha = Math.max(0, Math.min(1, alpha));
      const grad = c.createRadialGradient(x, y, 0, x, y, size * 2.2);
      grad.addColorStop(0, '#FFFFFF');
      grad.addColorStop(0.35, color);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = grad;
      c.beginPath();
      c.arc(x, y, size * 2.2, 0, Math.PI * 2);
      c.fill();
      c.restore();
    };

    // Center coordinates for emission (centered around the top emblem area: ~140px from top)
    const getOrigin = () => {
      return {
        x: width / 2,
        y: Math.min(155, height * 0.22),
      };
    };

    // Spawn Burst of particles upon tier selection/trigger
    const spawnBurst = () => {
      const origin = getOrigin();
      const count = currentPalette.burstCount;
      const newParticles: Particle[] = [];

      // Add 2 concentric radiant shockwave pulses
      shockwaves.push({
        x: origin.x,
        y: origin.y,
        radius: 15,
        maxRadius: Math.max(width, height) * 0.75,
        alpha: 0.95,
        decay: 0.016,
        growth: 4.8,
        color: currentPalette.ringColor,
      });

      shockwaves.push({
        x: origin.x,
        y: origin.y,
        radius: 5,
        maxRadius: Math.max(width, height) * 0.55,
        alpha: 0.8,
        decay: 0.02,
        growth: 3.5,
        color: '#FFFFFF',
      });

      // Spawn radial burst particles
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 4.6 + 1.2;
        const color =
          currentPalette.colors[Math.floor(Math.random() * currentPalette.colors.length)];
        const shapeRand = Math.random();
        const shape: Particle['shape'] =
          shapeRand < 0.4 ? 'sparkle' : shapeRand < 0.7 ? 'star' : shapeRand < 0.88 ? 'shard' : 'orb';

        newParticles.push({
          x: origin.x + (Math.random() - 0.5) * 30,
          y: origin.y + (Math.random() - 0.5) * 30,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.4, // Slight upward lift
          size: Math.random() * 5.5 + 2.5,
          color,
          alpha: Math.random() * 0.3 + 0.7,
          decay: Math.random() * 0.012 + 0.007, // Lives ~1.5 - 3 seconds
          shape,
          rotation: Math.random() * Math.PI * 2,
          rotationSpeed: (Math.random() - 0.5) * 0.12,
          twinklePhase: Math.random() * Math.PI * 2,
          twinkleSpeed: Math.random() * 0.08 + 0.03,
          isAmbient: false,
        });
      }

      particles.push(...newParticles);
    };

    // Spawn subtle ambient rising mote (keeps exclusive aura going continuously)
    const spawnAmbientMote = (): Particle => {
      const origin = getOrigin();
      const spreadX = (Math.random() - 0.5) * (width * 0.85);
      const startY = origin.y + Math.random() * 120 - 40;
      const color =
        currentPalette.colors[Math.floor(Math.random() * currentPalette.colors.length)];
      const shapeRand = Math.random();
      const shape: Particle['shape'] = shapeRand < 0.5 ? 'sparkle' : 'orb';

      return {
        x: origin.x + spreadX,
        y: Math.max(50, startY),
        vx: (Math.random() - 0.5) * 0.6,
        vy: -(Math.random() * 0.75 + 0.35), // Gently rises upward
        size: Math.random() * 3 + 1.5,
        color,
        alpha: Math.random() * 0.4 + 0.4,
        decay: Math.random() * 0.006 + 0.003,
        shape,
        rotation: Math.random() * Math.PI * 2,
        rotationSpeed: (Math.random() - 0.5) * 0.05,
        twinklePhase: Math.random() * Math.PI * 2,
        twinkleSpeed: Math.random() * 0.06 + 0.02,
        isAmbient: true,
      };
    };

    // Initial burst on mount or key trigger
    spawnBurst();

    let lastAmbientSpawn = performance.now();
    let lastRenderMs = 0;
    let isVisible = true;

    const io =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              if (entries[0]) {
                isVisible = entries[0].isIntersecting;
              }
            },
            { threshold: 0.01 }
          )
        : null;
    io?.observe(container);

    const render = (time: number) => {
      if (!isVisible || !shouldRenderFrame60Fps(lastRenderMs, time)) {
        animFrameRef.current = requestAnimationFrame(render);
        return;
      }
      lastRenderMs = time;

      ctx.clearRect(0, 0, width, height);

      // Maintain ambient particle population
      if (time - lastAmbientSpawn > 180) {
        lastAmbientSpawn = time;
        let currentAmbients = 0;
        for (let i = 0; i < particles.length; i++) {
          if (particles[i].isAmbient) currentAmbients++;
        }
        if (currentAmbients < currentPalette.ambientCount) {
          particles.push(spawnAmbientMote());
        }
      }

      // 1. Render & Update Shockwaves (in-place compaction + zero shadowBlur for 60fps mobile Canvas2D)
      let swWrite = 0;
      for (let i = 0; i < shockwaves.length; i++) {
        const sw = shockwaves[i];
        if (sw.alpha <= 0.02 || sw.radius >= sw.maxRadius) continue;
        sw.radius += sw.growth;
        sw.alpha -= sw.decay;
        const clampedAlpha = Math.max(0, Math.min(1, sw.alpha));
        const baseWidth = Math.max(1, 3.5 * (1 - sw.radius / sw.maxRadius));

        ctx.save();
        ctx.strokeStyle = sw.color;
        ctx.globalAlpha = clampedAlpha * 0.28;
        ctx.lineWidth = baseWidth + 4.5;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
        ctx.stroke();

        ctx.globalAlpha = clampedAlpha;
        ctx.lineWidth = baseWidth;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        shockwaves[swWrite++] = sw;
      }
      shockwaves.length = swWrite;

      // 2. Render & Update Particles (in-place compaction — zero GC per frame)
      let pWrite = 0;
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (p.alpha <= 0.02 || p.y <= -20 || p.y >= height + 40) continue;

        p.x += p.vx;
        p.y += p.vy;

        p.vx *= 0.98;
        if (!p.isAmbient) {
          p.vy *= 0.985;
          p.vy -= 0.015;
        }

        p.rotation += p.rotationSpeed;
        p.alpha -= p.decay;
        p.twinklePhase += p.twinkleSpeed;

        const twinkle = 0.8 + 0.2 * Math.sin(p.twinklePhase);
        const renderAlpha = p.alpha * twinkle;

        switch (p.shape) {
          case 'star':
          case 'sparkle':
            drawSparkle(ctx, p.x, p.y, p.size, p.color, renderAlpha, p.rotation);
            break;
          case 'shard':
            drawDiamond(ctx, p.x, p.y, p.size, p.color, renderAlpha, p.rotation);
            break;
          case 'orb':
          default:
            drawGlowingOrb(ctx, p.x, p.y, p.size, p.color, renderAlpha);
            break;
        }

        particles[pWrite++] = p;
      }
      particles.length = pWrite;

      animFrameRef.current = requestAnimationFrame(render);
    };

    animFrameRef.current = requestAnimationFrame(render);

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            handleResize();
          })
        : null;
    resizeObserver?.observe(container);

    return () => {
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current);
        animFrameRef.current = null;
      }
      io?.disconnect();
      resizeObserver?.disconnect();
      particles.length = 0;
      shockwaves.length = 0;
      canvas.width = 0;
      canvas.height = 0;
    };
  }, [tier, triggerKey, currentPalette]);

  return (
    <div
      ref={containerRef}
      className={`absolute inset-0 pointer-events-none z-20 overflow-hidden ${className}`}
      style={{ contain: 'strict' }}
      aria-hidden="true"
    >
      {/* HTML5 Particle Emission Canvas */}
      <canvas
        ref={canvasRef}
        className="w-full h-full block pointer-events-none"
        style={{
          background: 'transparent',
          transform: 'translate3d(0, 0, 0)',
          backfaceVisibility: 'hidden',
          willChange: 'transform',
        }}
      />
    </div>
  );
};
