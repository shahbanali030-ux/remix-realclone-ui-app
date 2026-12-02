import React, { useEffect, useRef, useState } from 'react';
import type { RocketLevelNumber } from '../data/roomRocketStore';
import { resolveAssetUrl } from '../utils/assetRegistry';
import { shouldRenderFrame60Fps } from '../utils/mobilePerf';

interface Spinning3DRocketProps {
  level: RocketLevelNumber;
  percent?: number;
  variant?: 'stage' | 'widget' | 'blast';
}

interface BehanceRocketVisualSpec {
  modelUrl: string;
  stageWidthPx: number;
  stageHeightPx: number;
  widgetSizePx: number;
  auraCore: string;
  auraOuter: string;
  plumeColor: string;
}

/**
 * Exact 1:1 Behance 5-Rocket Visual Progression (Small Lv.1 -> Giant Flagship Lv.5):
 * Lv.1: Emerald Jade Fighter (Single Thruster)
 * Lv.2: Ice Sapphire Cruiser (Twin Boosters)
 * Lv.3: Mystic Amethyst Destroyer (Triple Boosters)
 * Lv.4: Blazing Crimson Dreadnought (Quad Boosters + Golden Spiral)
 * Lv.5: Supreme Imperial 24K Solid Gold Flagship (6 Thrusters + Twin Golden Spirals)
 */
const BEHANCE_ROCKET_SPECS: Record<RocketLevelNumber, BehanceRocketVisualSpec> = {
  1: {
    modelUrl: '/assets/room_rocket/rocket_stage_1.webp',
    stageWidthPx: 142,
    stageHeightPx: 152,
    widgetSizePx: 48,
    auraCore: 'rgba(52, 211, 153, 0.44)',
    auraOuter: 'rgba(16, 185, 129, 0.14)',
    plumeColor: '#34D399',
  },
  2: {
    modelUrl: '/assets/room_rocket/rocket_stage_2.webp',
    stageWidthPx: 162,
    stageHeightPx: 172,
    widgetSizePx: 51,
    auraCore: 'rgba(56, 189, 248, 0.46)',
    auraOuter: 'rgba(2, 132, 199, 0.16)',
    plumeColor: '#38BDF8',
  },
  3: {
    modelUrl: '/assets/room_rocket/rocket_stage_3.webp',
    stageWidthPx: 180,
    stageHeightPx: 190,
    widgetSizePx: 54,
    auraCore: 'rgba(192, 132, 252, 0.48)',
    auraOuter: 'rgba(147, 51, 234, 0.18)',
    plumeColor: '#C084FC',
  },
  4: {
    modelUrl: '/assets/room_rocket/rocket_stage_4.webp',
    stageWidthPx: 198,
    stageHeightPx: 206,
    widgetSizePx: 57,
    auraCore: 'rgba(251, 113, 133, 0.50)',
    auraOuter: 'rgba(220, 38, 38, 0.20)',
    plumeColor: '#FB923C',
  },
  5: {
    modelUrl: '/assets/room_rocket/rocket_stage_5.webp',
    stageWidthPx: 220,
    stageHeightPx: 224,
    widgetSizePx: 60,
    auraCore: 'rgba(253, 224, 71, 0.54)',
    auraOuter: 'rgba(234, 179, 8, 0.24)',
    plumeColor: '#FACC15',
  },
};

export const Spinning3DRocket: React.FC<Spinning3DRocketProps> = ({
  level,
  percent = 0,
  variant = 'stage',
}) => {
  const spec = BEHANCE_ROCKET_SPECS[level] || BEHANCE_ROCKET_SPECS[1];
  const resolvedSrc = resolveAssetUrl(spec.modelUrl) || spec.modelUrl;

  const isStage = variant === 'stage';
  const isBlast = variant === 'blast';

  const [dragYawDeg, setDragYawDeg] = useState(0);
  const dragRef = useRef<{ active: boolean; lastX: number }>({ active: false, lastX: 0 });
  const stageBodyRef = useRef<HTMLDivElement | null>(null);

  // Smooth 60fps 3D gimbal perspective motion on Launchpad Stage + interactive drag rotation
  useEffect(() => {
    if (!isStage) return;
    let rafId = 0;
    const start = performance.now();
    let lastRenderMs = 0;
    let isVisible = true;

    const io =
      typeof IntersectionObserver !== 'undefined' && stageBodyRef.current
        ? new IntersectionObserver(
            (entries) => {
              if (entries[0]) {
                isVisible = entries[0].isIntersecting;
              }
            },
            { threshold: 0.01 }
          )
        : null;
    if (stageBodyRef.current) {
      io?.observe(stageBodyRef.current);
    }

    const animate = (now: number) => {
      if (isVisible && shouldRenderFrame60Fps(lastRenderMs, now)) {
        lastRenderMs = now;
        const t = (now - start) / 1000;
        const el = stageBodyRef.current;
        if (el) {
          const hoverY = Math.sin(t * 2.7) * -5.2;
          const autoYaw = Math.sin(t * 1.85) * 18;
          const tiltZ = Math.cos(t * 1.85) * 2.2;
          const totalYaw = autoYaw + dragYawDeg;
          el.style.transform = `perspective(680px) translate3d(0, ${hoverY.toFixed(
            2
          )}px, 0) rotateY(${totalYaw.toFixed(2)}deg) rotateZ(${tiltZ.toFixed(2)}deg)`;
        }
      }
      rafId = window.requestAnimationFrame(animate);
    };

    rafId = window.requestAnimationFrame(animate);
    return () => {
      window.cancelAnimationFrame(rafId);
      io?.disconnect();
    };
  }, [isStage, dragYawDeg]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isStage) return;
    dragRef.current.active = true;
    dragRef.current.lastX = e.clientX;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isStage || !dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.lastX;
    dragRef.current.lastX = e.clientX;
    setDragYawDeg((prev) => Math.max(-45, Math.min(45, prev + dx * 0.45)));
  };

  const handlePointerUp = () => {
    if (!dragRef.current.active) return;
    dragRef.current.active = false;
    setDragYawDeg(0);
  };

  if (variant === 'widget') {
    return (
      <div className="relative flex flex-col items-center select-none gpu-accelerate">
        <div
          className="relative flex items-center justify-center animate-rocket-hover"
          style={{
            width: `${spec.widgetSizePx}px`,
            height: `${spec.widgetSizePx + 4}px`,
          }}
        >
          {/* Ambient Level-Colored Glow Behind Room Widget Rocket (zero filter-blur for mobile 60fps) */}
          <div
            className="pointer-events-none absolute -inset-1 rounded-full"
            style={{
              background: `radial-gradient(circle, ${spec.auraCore} 0%, rgba(0,0,0,0) 72%)`,
              transform: 'translate3d(0, 0, 0)',
              backfaceVisibility: 'hidden',
            }}
          />
          <img
            src={resolvedSrc}
            alt={`Rocket Lv.${level}`}
            decoding="sync"
            loading="eager"
            className="relative z-10 w-full h-full object-contain pointer-events-none select-none drop-shadow-[0_2px_8px_rgba(0,0,0,0.75)]"
            style={{ transform: 'translate3d(0, 0, 0)' }}
          />
        </div>

        {/* In-Room Floating Widget Gold-Bordered "%" Pill */}
        <div className="-mt-1.5 relative z-20 w-[54px] h-[15px] rounded-full bg-[#241E12] border-[1.2px] border-[#EAB308] flex items-center justify-center overflow-hidden shadow-[0_2px_6px_rgba(0,0,0,0.75)]">
          {percent > 0 && (
            <div
              className="absolute left-0 top-0 bottom-0 bg-gradient-to-r from-[#EA580C] to-[#FACC15] opacity-65 transition-transform duration-200 origin-left"
              style={{
                width: '100%',
                transform: `translate3d(0, 0, 0) scaleX(${Math.min(1, percent / 100)})`,
                willChange: 'transform',
              }}
            />
          )}
          <span className="relative z-10 text-[9.5px] font-semibold text-white leading-none tabular-nums">
            {percent}%
          </span>
        </div>
      </div>
    );
  }

  const containerW = isBlast ? 168 : 224;
  const containerH = isBlast ? 182 : 216;

  return (
    <div
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onPointerLeave={handlePointerUp}
      style={{
        width: `${containerW}px`,
        height: `${containerH}px`,
        transform: 'translate3d(0, 0, 0)',
        backfaceVisibility: 'hidden',
        willChange: 'transform',
      }}
      className={`relative flex items-end justify-center select-none ${
        isStage ? 'cursor-grab active:cursor-grabbing touch-pan-y' : 'pointer-events-none'
      }`}
    >
      {/* Level-Specific Cosmic Energy Aura (pure radial feathering — zero GPU blur stall) */}
      <div
        className="pointer-events-none absolute left-1/2 top-1/2 rounded-full transition-transform duration-300"
        style={{
          width: `${Math.round(spec.stageWidthPx * 1.05)}px`,
          height: `${Math.round(spec.stageHeightPx * 0.98)}px`,
          transform: 'translate3d(-50%, -50%, 0)',
          backfaceVisibility: 'hidden',
          willChange: 'transform',
          background: `radial-gradient(circle, ${spec.auraCore} 0%, ${spec.auraOuter} 52%, rgba(0,0,0,0) 80%)`,
        }}
      />

      {/* Progressive 3D Behance Rocket Model (Lv.1 Small -> Lv.5 Giant Flagship) */}
      <div
        ref={stageBodyRef}
        style={{
          width: `${spec.stageWidthPx}px`,
          height: `${spec.stageHeightPx}px`,
          transform: 'translate3d(0, 0, 0)',
          backfaceVisibility: 'hidden',
          willChange: 'transform',
        }}
        className="relative z-10 flex items-center justify-center transition-[width,height] duration-200"
      >
        <img
          src={resolvedSrc}
          alt={`Rocket Lv.${level}`}
          decoding="sync"
          loading="eager"
          draggable={false}
          className="w-full h-full object-contain pointer-events-none select-none drop-shadow-[0_8px_18px_rgba(0,0,0,0.65)]"
        />

        {/* Animated Engine Thruster Core Pulse onto Launchpad Pedestal */}
        <div
          className="pointer-events-none absolute bottom-[2%] left-1/2 w-[50%] h-[25%] rounded-full animate-pulse"
          style={{
            background: `radial-gradient(ellipse at 50% 35%, #FFFFFF 0%, ${spec.plumeColor} 44%, rgba(0,0,0,0) 78%)`,
            opacity: 0.84,
            transform: 'translate3d(-50%, 0, 0)',
            backfaceVisibility: 'hidden',
            willChange: 'opacity, transform',
          }}
        />
      </div>
    </div>
  );
};
