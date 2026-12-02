import React, { useEffect, useRef, useState } from 'react';
import { ASSETS } from '../data/mockData';
import { resolveAssetUrl } from '../utils/assetRegistry';
import {
  ALL_ROOMS_BANNER_DURATION_MS,
  ROCKET_LAUNCH_SHOW_DURATION_MS,
  type RealRocketLaunchBroadcastEvent,
  type RocketLevelNumber,
} from '../data/roomRocketStore';
import { playLevelRocketSound, playRocketLaunchSound, playUIClick } from '../utils/uiSound';
import { loadGlobalCurrentUser } from './AuthLoginFlow';
import { shouldRenderFrame60Fps } from '../utils/mobilePerf';

interface BehanceLaunchLevelSpec {
  videoUrl: string;
  posterUrl: string;
  bezelUrl: string;
  /** Exact center X in 592x1280 video space */
  dpCxPx: number;
  /** Exact center Y in 592x1280 video space */
  dpCyPx: number;
  /** Exact DP circle diameter in 592x1280 video space */
  dpDiamPx: number;
  /** Backdrop radial gradient matching Rocket Lv.1..5 color signature */
  backdropGradient: string;
  /** Accent border/glow color for TOP 1 name plaque */
  accentHex: string;
}

/**
 * Exact 1:1 Pixel-Locked Coordinates for All 5 Behance Rockets (`592 x 1280` canvas):
 * Lv.1: Emerald Jade Rocket (`苍绿箭影`)
 * Lv.2: Ice Sapphire Rocket (`冰蓝箭啸`)
 * Lv.3: Mystic Amethyst Rocket (`幻紫魔箭`)
 * Lv.4: Blazing Crimson Rocket (`赤焰焚天`)
 * Lv.5: Supreme Imperial 24K Solid Gold Rocket (`鎏金帝焰`)
 */
const BEHANCE_LAUNCH_SPECS: Record<RocketLevelNumber, BehanceLaunchLevelSpec> = {
  1: {
    videoUrl: '/assets/room_rocket/behance_rocket_launch_1.mp4',
    posterUrl: '/assets/room_rocket/behance_rocket_poster_1.webp',
    bezelUrl: '/assets/room_rocket/top1_bezel_1.webp',
    dpCxPx: 293,
    dpCyPx: 262,
    dpDiamPx: 136,
    backdropGradient:
      'radial-gradient(ellipse at 50% 48%, rgba(6, 78, 59, 0.92) 0%, rgba(6, 28, 28, 0.96) 58%, rgba(4, 10, 18, 0.98) 100%)',
    accentHex: '#34D399',
  },
  2: {
    videoUrl: '/assets/room_rocket/behance_rocket_launch_2.mp4',
    posterUrl: '/assets/room_rocket/behance_rocket_poster_2.webp',
    bezelUrl: '/assets/room_rocket/top1_bezel_2.webp',
    dpCxPx: 294,
    dpCyPx: 258,
    dpDiamPx: 142,
    backdropGradient:
      'radial-gradient(ellipse at 50% 48%, rgba(12, 74, 110, 0.92) 0%, rgba(10, 25, 64, 0.96) 58%, rgba(4, 10, 26, 0.98) 100%)',
    accentHex: '#38BDF8',
  },
  3: {
    videoUrl: '/assets/room_rocket/behance_rocket_launch_3.mp4',
    posterUrl: '/assets/room_rocket/behance_rocket_poster_3.webp',
    bezelUrl: '/assets/room_rocket/top1_bezel_3.webp',
    dpCxPx: 295,
    dpCyPx: 258,
    dpDiamPx: 144,
    backdropGradient:
      'radial-gradient(ellipse at 50% 48%, rgba(88, 28, 135, 0.92) 0%, rgba(30, 12, 68, 0.96) 58%, rgba(8, 5, 24, 0.98) 100%)',
    accentHex: '#C084FC',
  },
  4: {
    videoUrl: '/assets/room_rocket/behance_rocket_launch_4.mp4',
    posterUrl: '/assets/room_rocket/behance_rocket_poster_4.webp',
    bezelUrl: '/assets/room_rocket/top1_bezel_4.webp',
    dpCxPx: 296,
    dpCyPx: 254,
    dpDiamPx: 134,
    backdropGradient:
      'radial-gradient(ellipse at 50% 48%, rgba(127, 29, 29, 0.92) 0%, rgba(45, 10, 20, 0.96) 58%, rgba(12, 5, 10, 0.98) 100%)',
    accentHex: '#FB7185',
  },
  5: {
    videoUrl: '/assets/room_rocket/behance_rocket_launch_5.mp4',
    posterUrl: '/assets/room_rocket/behance_rocket_poster_5.webp',
    bezelUrl: '/assets/room_rocket/top1_bezel_5.webp',
    dpCxPx: 300,
    dpCyPx: 256,
    dpDiamPx: 132,
    backdropGradient:
      'radial-gradient(ellipse at 50% 48%, rgba(120, 53, 15, 0.94) 0%, rgba(42, 20, 8, 0.96) 58%, rgba(12, 7, 4, 0.98) 100%)',
    accentHex: '#FACC15',
  },
};

export interface RocketLaunchShowOverlayProps {
  event: RealRocketLaunchBroadcastEvent;
  isSoundEnabled: boolean;
  onLiftoffComplete: (event: RealRocketLaunchBroadcastEvent) => void;
}

/**
 * PHASE 1 — Full-Screen Behance 5-Rocket Launch Show (`Lv.1` Emerald -> `Lv.5` Imperial Gold)
 * - Plays the exact level-specific Rocket animation & original AAC rocket launch audio
 * - Mounts the Real TOP 1 / Launcher User's Circular DP seamlessly inside the Winged `TOP1` Crown Emblem
 *   with foreground crown-tip & `TOP1` plaque compositing (`top1_bezel_{level}.webp`)
 */
export const RocketLaunchShowOverlay: React.FC<RocketLaunchShowOverlayProps> = ({
  event,
  isSoundEnabled,
  onLiftoffComplete,
}) => {
  const lv: RocketLevelNumber =
    event.rocketLevel >= 1 && event.rocketLevel <= 5 ? event.rocketLevel : 1;
  const spec = BEHANCE_LAUNCH_SPECS[lv];

  const activeUser = typeof window !== 'undefined' ? loadGlobalCurrentUser() : null;
  const heroAvatarRaw = event.top1Avatar || event.launcherAvatar || activeUser?.avatar;
  const heroName = event.top1Name || event.launcherName || activeUser?.nickname || 'Star User';
  const resolvedHeroAvatar =
    (heroAvatarRaw && heroAvatarRaw !== ASSETS.BOY_CHIN_AVATAR
      ? resolveAssetUrl(heroAvatarRaw)
      : (activeUser?.avatar && activeUser.avatar !== ASSETS.BOY_CHIN_AVATAR
          ? resolveAssetUrl(activeUser.avatar)
          : ASSETS.SEAT2_RAJA_AVATAR_4K)) || ASSETS.SEAT2_RAJA_AVATAR_4K;
  const resolvedPoster = resolveAssetUrl(spec.posterUrl) || spec.posterUrl;
  const resolvedBezel = resolveAssetUrl(spec.bezelUrl) || spec.bezelUrl;

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const completedRef = useRef(false);

  const finishOnce = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    onLiftoffComplete(event);
  };

  useEffect(() => {
    completedRef.current = false;
    const elapsed = Math.max(0, Date.now() - event.launchedAtMs);
    const remainingMs = Math.max(750, ROCKET_LAUNCH_SHOW_DURATION_MS - elapsed);

    const videoEl = videoRef.current;
    if (videoEl) {
      if (elapsed > 250 && elapsed < 4800) {
        try {
          videoEl.currentTime = elapsed / 1000;
        } catch {
          // Ignore seek before metadata ready
        }
      }
      videoEl.muted = !isSoundEnabled;
      const playPromise = videoEl.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          // If browser blocks unmuted autoplay on a passive remote viewer tab, play video muted + trigger WebAudio launch sound
          videoEl.muted = true;
          videoEl.play().catch(() => {});
          if (isSoundEnabled) {
            playLevelRocketSound(lv);
          }
        });
      }
    } else if (isSoundEnabled) {
      playLevelRocketSound(lv);
    }

    const timer = window.setTimeout(() => {
      finishOnce();
    }, remainingMs);

    return () => {
      window.clearTimeout(timer);
    };
  }, [event.eventId]);

  // Keep mute state synced if room speaker toggle changes mid-launch
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.muted = !isSoundEnabled;
    }
  }, [isSoundEnabled]);

  // Exact percentage geometry inside the 592 x 1280 locked aspect container
  const dpLeftPct = (spec.dpCxPx / 592) * 100;
  const dpTopPct = (spec.dpCyPx / 1280) * 100;
  const dpWidthPct = (spec.dpDiamPx / 592) * 100;
  const dpHeightPct = (spec.dpDiamPx / 1280) * 100;

  // Bezel overlay is 220x220 centered on (dpCxPx, dpCyPx)
  const bezelWidthPct = (220 / 592) * 100;
  const bezelHeightPct = (220 / 1280) * 100;
  const nameTopPct = ((spec.dpCyPx + 96) / 1280) * 100;

  return (
    <div
      className="absolute inset-0 z-[98] pointer-events-none overflow-hidden flex items-center justify-center select-none"
      style={{ background: spec.backdropGradient }}
    >
      {/* Pixel-Locked 592:1280 Full-Screen Rocket Stage (Zero Coordinate Drift Across Any Phone Aspect Ratio) */}
      <div className="relative h-full aspect-[592/1280] min-w-full flex items-center justify-center overflow-hidden">
        {/* Layer 1: Exact Level-Specific Behance Rocket Launch Video + Embedded AAC Rocket Audio */}
        <video
          ref={videoRef}
          src={spec.videoUrl}
          poster={resolvedPoster}
          autoPlay
          playsInline
          preload="auto"
          muted={!isSoundEnabled}
          onEnded={finishOnce}
          className="absolute inset-0 w-full h-full object-fill select-none pointer-events-none"
        />

        {/* Soft Top & Bottom Cosmic Space Vignette */}
        <div
          className="absolute inset-x-0 top-0 h-[8.2%] z-10 pointer-events-none"
          style={{
            background:
              'linear-gradient(180deg, rgba(5, 8, 22, 0.92) 0%, rgba(5, 8, 22, 0.55) 58%, rgba(5, 8, 22, 0) 100%)',
          }}
        />
        <div
          className="absolute inset-x-0 bottom-0 h-[9.5%] z-10 pointer-events-none"
          style={{
            background:
              'linear-gradient(0deg, rgba(5, 8, 22, 0.92) 0%, rgba(5, 8, 22, 0.45) 55%, rgba(5, 8, 22, 0) 100%)',
          }}
        />

        {/* Layer 2 & 3: Synchronized Real TOP 1 User Circular DP + Foreground Crown/TOP1 Plaque Bezel */}
        <div className="rocket-top1-emblem-sync absolute inset-0 z-20 pointer-events-none">
          {/* Real TOP 1 / Launcher User DP */}
          <div
            className="absolute rounded-full overflow-hidden bg-[#090D1E]"
            style={{
              left: `${dpLeftPct.toFixed(3)}%`,
              top: `${dpTopPct.toFixed(3)}%`,
              width: `${dpWidthPct.toFixed(3)}%`,
              height: `${dpHeightPct.toFixed(3)}%`,
              transform: 'translate3d(-50%, -50%, 0)',
              backfaceVisibility: 'hidden',
              willChange: 'transform',
            }}
          >
            <img
              src={resolvedHeroAvatar}
              alt={heroName}
              decoding="sync"
              loading="eager"
              referrerPolicy="no-referrer"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = ASSETS.SEAT2_RAJA_AVATAR_4K;
              }}
              className="w-full h-full object-cover select-none"
            />
          </div>

          {/* Foreground Level-Specific Crown Tip + Inner Gold Rim + TOP1 Metallic Plaque */}
          <img
            src={resolvedBezel}
            alt=""
            decoding="sync"
            loading="eager"
            style={{
              left: `${dpLeftPct.toFixed(3)}%`,
              top: `${dpTopPct.toFixed(3)}%`,
              width: `${bezelWidthPct.toFixed(3)}%`,
              height: `${bezelHeightPct.toFixed(3)}%`,
              transform: 'translate3d(-50%, -50%, 0)',
              backfaceVisibility: 'hidden',
              willChange: 'transform',
            }}
            className="absolute object-fill select-none pointer-events-none"
          />

          {/* Real TOP 1 User Name Label Below TOP1 Plaque */}
          <div
            className="absolute left-1/2 flex items-center justify-center max-w-[68%]"
            style={{
              top: `${nameTopPct.toFixed(2)}%`,
              transform: 'translate3d(-50%, 0, 0)',
              backfaceVisibility: 'hidden',
            }}
          >
            <span
              className="px-2.5 py-0.5 text-[12px] font-extrabold text-white tracking-wide truncate"
              style={{
                textShadow: `0 1.5px 4px rgba(0,0,0,0.95), 0 0 10px ${spec.accentHex}`,
              }}
            >
              {heroName} • Rocket Lv.{lv}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

interface RocketBannerSpec {
  frameUrl: string;
  rocketModelUrl: string;
  badgeLabel: string;
  badgeBgClass: string;
  badgeBorderClass: string;
  levelTitle: string;
  accentHex: string;
  plumeColor: string;
  scale: number;
}

const ROCKET_BANNER_SPECS: Record<RocketLevelNumber, RocketBannerSpec> = {
  1: {
    frameUrl: '/assets/room_rocket/rocket_banner_frame_1.webp',
    rocketModelUrl: '/assets/room_rocket/rocket_stage_1.webp',
    badgeLabel: 'Lv.1',
    badgeBgClass: 'bg-emerald-500 text-white',
    badgeBorderClass: 'border-emerald-300 shadow-[0_0_8px_#34D399]',
    levelTitle: 'Emerald Jet',
    accentHex: '#34D399',
    plumeColor: '#34D399',
    scale: 0.9,
  },
  2: {
    frameUrl: '/assets/room_rocket/rocket_banner_frame_2.webp',
    rocketModelUrl: '/assets/room_rocket/rocket_stage_2.webp',
    badgeLabel: 'Lv.2',
    badgeBgClass: 'bg-sky-500 text-white',
    badgeBorderClass: 'border-sky-300 shadow-[0_0_8px_#38BDF8]',
    levelTitle: 'Sapphire Cruiser',
    accentHex: '#38BDF8',
    plumeColor: '#38BDF8',
    scale: 0.98,
  },
  3: {
    frameUrl: '/assets/room_rocket/rocket_banner_frame_3.webp',
    rocketModelUrl: '/assets/room_rocket/rocket_stage_3.webp',
    badgeLabel: 'Lv.3',
    badgeBgClass: 'bg-purple-500 text-white',
    badgeBorderClass: 'border-purple-300 shadow-[0_0_8px_#C084FC]',
    levelTitle: 'Amethyst Destroyer',
    accentHex: '#C084FC',
    plumeColor: '#C084FC',
    scale: 1.08,
  },
  4: {
    frameUrl: '/assets/room_rocket/rocket_banner_frame_4.webp',
    rocketModelUrl: '/assets/room_rocket/rocket_stage_4.webp',
    badgeLabel: 'Lv.4',
    badgeBgClass: 'bg-rose-500 text-white',
    badgeBorderClass: 'border-rose-300 shadow-[0_0_8px_#FB7185]',
    levelTitle: 'Crimson Dreadnought',
    accentHex: '#FB7185',
    plumeColor: '#FB923C',
    scale: 1.18,
  },
  5: {
    frameUrl: '/assets/room_rocket/rocket_banner_frame_5.webp',
    rocketModelUrl: '/assets/room_rocket/rocket_stage_5.webp',
    badgeLabel: 'Lv.5 VIP',
    badgeBgClass: 'bg-gradient-to-r from-[#FACC15] to-[#F59E0B] text-[#3B1503]',
    badgeBorderClass: 'border-amber-200 shadow-[0_0_10px_#FACC15]',
    levelTitle: 'Imperial 24K Fleet',
    accentHex: '#FACC15',
    plumeColor: '#FACC15',
    scale: 1.30,
  },
};

export interface AllRoomsRocketBannerProps {
  event: RealRocketLaunchBroadcastEvent;
  onPressGo: (event: RealRocketLaunchBroadcastEvent) => void;
  onComplete: (event: RealRocketLaunchBroadcastEvent) => void;
}

/**
 * PHASE 2 — Authentic Winged Cosmic Rocket Banner with 5-Second Flight Animation
 * - Authentic 1:1 original Rocket Banner Artwork matching User Turn 1 reference
 * - Enters from RIGHT -> Pauses & hovers in flight center for 5 seconds (5s..1s) -> Hyper-speed blastoff to LEFT
 * - Level-specific cosmic frame colors (Lv.1 Emerald to Lv.5 Imperial Gold)
 * - Distinct 3D Rocket Model on the left (Lv.1 to Lv.5) with size progression
 * - Real Launcher / TOP 1 Circular DP in the porthole with metallic glowing ring
 * - Real username + "100% chance of winning • {levelTitle}" in center nebula
 * - Live 5s..1s countdown badge inside the top-right orb ring + interactive "GO" orbital button
 */
export const AllRoomsRocketBanner: React.FC<AllRoomsRocketBannerProps> = ({
  event,
  onPressGo,
  onComplete,
}) => {
  const lv: RocketLevelNumber =
    event.rocketLevel >= 1 && event.rocketLevel <= 5 ? event.rocketLevel : 1;
  const spec = ROCKET_BANNER_SPECS[lv];

  const [initialBannerElapsedMs] = useState<number>(() => {
    const raw = Date.now() - (event.launchedAtMs + ROCKET_LAUNCH_SHOW_DURATION_MS);
    return Math.max(0, Math.min(ALL_ROOMS_BANNER_DURATION_MS - 400, raw > 180 ? raw : 0));
  });

  const [secondsLeft, setSecondsLeft] = useState<number>(() => {
    const centerElapsed = Math.max(0, initialBannerElapsedMs - 550);
    return Math.max(1, Math.min(5, 5 - Math.floor(centerElapsed / 1000)));
  });

  const activeUser = typeof window !== 'undefined' ? loadGlobalCurrentUser() : null;
  const heroAvatarRaw = event.top1Avatar || event.launcherAvatar || activeUser?.avatar;
  const heroName = event.top1Name || event.launcherName || activeUser?.nickname || 'Star User';
  const resolvedAvatar =
    (heroAvatarRaw && heroAvatarRaw !== ASSETS.BOY_CHIN_AVATAR
      ? resolveAssetUrl(heroAvatarRaw)
      : (activeUser?.avatar && activeUser.avatar !== ASSETS.BOY_CHIN_AVATAR
          ? resolveAssetUrl(activeUser.avatar)
          : ASSETS.SEAT2_RAJA_AVATAR_4K)) || ASSETS.SEAT2_RAJA_AVATAR_4K;

  useEffect(() => {
    let rafId = 0;
    const mountPerfMs = performance.now();
    let lastFrameMs = 0;
    let lastShownSec = Math.max(
      1,
      Math.min(5, 5 - Math.floor(Math.max(0, initialBannerElapsedMs - 550) / 1000))
    );

    const tick = (now: number) => {
      if (shouldRenderFrame60Fps(lastFrameMs, now)) {
        lastFrameMs = now;
        const elapsedMs = initialBannerElapsedMs + (now - mountPerfMs);
        if (elapsedMs >= ALL_ROOMS_BANNER_DURATION_MS) {
          onComplete(event);
          return;
        }

        const centerElapsed = Math.max(0, elapsedMs - 550);
        const nextSec = Math.max(1, Math.min(5, 5 - Math.floor(centerElapsed / 1000)));
        if (nextSec !== lastShownSec) {
          lastShownSec = nextSec;
          setSecondsLeft(nextSec);
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [event.eventId, initialBannerElapsedMs]);

  return (
    <div className="absolute top-[52px] inset-x-1.5 z-[150] pointer-events-none select-none py-1">
      <div
        className="all-rooms-rocket-banner-anim relative w-full aspect-[1020/280] pointer-events-auto"
        style={
          initialBannerElapsedMs > 0
            ? { animationDelay: `-${initialBannerElapsedMs}ms` }
            : undefined
        }
      >
        {/* Layer 1: Pristine Cosmic Banner Frame (Level-themed colors: Lv.1 Emerald, Lv.2 Sapphire, Lv.3 Amethyst, Lv.4 Crimson, Lv.5 24K Gold) */}
        <img
          src={spec.frameUrl}
          alt={`Rocket Lv.${lv} Broadcast Banner`}
          decoding="sync"
          loading="eager"
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).src = '/assets/room_rocket/all_rooms_rocket_banner.webp';
          }}
          className="relative z-10 w-full h-full object-contain pointer-events-none select-none drop-shadow-[0_6px_16px_rgba(0,0,0,0.62)]"
        />

        {/* Layer 2: Authentic 3D Level Rocket Model (Lv.1 to Lv.5) leading the flight - shifted inward so left wings & thrusters are NEVER cut off */}
        <div
          className="banner-rocket-model absolute z-20 pointer-events-none flex items-center justify-center"
          style={{
            left: '11.8%',
            top: '46%',
            width: '14.5%',
            height: '62%',
            ['--rocket-scale' as any]: spec.scale,
          }}
        >
          <img
            src={spec.rocketModelUrl}
            alt={`Rocket Lv.${lv}`}
            decoding="sync"
            loading="eager"
            className="w-full h-full object-contain drop-shadow-[0_4px_10px_rgba(0,0,0,0.85)] select-none pointer-events-none"
          />
        </div>

        {/* Layer 3: Real Launcher / TOP 1 Circular DP with Glowing Metallic Crown Ring */}
        <div
          className="absolute z-30 rounded-full overflow-hidden bg-[#0A2540]"
          style={{
            left: '21.0%',
            top: '42.5%',
            width: '5.8%',
            height: '21.0%',
            transform: 'translate3d(-50%, -50%, 0)',
            backfaceVisibility: 'hidden',
            willChange: 'transform',
            boxShadow: `0 0 0 1.8px ${spec.accentHex}, 0 0 10px ${spec.accentHex}cc`,
          }}
        >
          <img
            src={resolvedAvatar}
            alt={heroName}
            decoding="sync"
            loading="eager"
            referrerPolicy="no-referrer"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).src = ASSETS.SEAT2_RAJA_AVATAR_4K;
            }}
            className="w-full h-full object-cover select-none"
          />
        </div>

        {/* Layer 4: Distinct Level Badge Pill */}
        <div
          className="absolute z-30 flex items-center justify-center pointer-events-none"
          style={{
            left: '21.0%',
            top: '63.5%',
            transform: 'translate3d(-50%, -50%, 0)',
            backfaceVisibility: 'hidden',
          }}
        >
          <span
            className={`px-1.5 py-0.5 rounded-full text-[8.5px] font-black tracking-wide border leading-none shadow-md ${spec.badgeBgClass} ${spec.badgeBorderClass}`}
          >
            {spec.badgeLabel}
          </span>
        </div>

        {/* Layer 5: Real TOP 1 / Launcher Name & Level Title in Center Nebula */}
        <div
          className="absolute z-30 flex flex-col justify-center pointer-events-none overflow-hidden"
          style={{
            left: '28.8%',
            right: '27.0%',
            top: '21.5%',
            bottom: '28.5%',
          }}
        >
          <div
            className="text-[13px] font-extrabold text-white leading-[1.18] truncate flex items-center gap-1.5"
            style={{ textShadow: '0 1.5px 3px rgba(4, 24, 38, 0.95)' }}
          >
            <span className="truncate">{heroName}</span>
            <span
              className="text-[10.5px] font-black shrink-0 px-1 py-0.2 rounded"
              style={{
                color: spec.accentHex,
                textShadow: `0 0 8px ${spec.accentHex}aa`,
              }}
            >
              • {spec.badgeLabel}
            </span>
          </div>
          <div
            className="mt-[2px] text-[12px] font-extrabold text-white leading-[1.15] whitespace-nowrap truncate"
            style={{ textShadow: '0 1.5px 3px rgba(4, 24, 38, 0.95)' }}
          >
            100% chance of winning • {spec.levelTitle}
          </div>
        </div>

        {/* Layer 6: Live 5s..1s Countdown Badge Centered Inside Top-Right Dark Circle */}
        <div
          className="absolute z-30 flex items-center justify-center pointer-events-none"
          style={{
            left: '92.89%',
            top: '29.29%',
            width: '5.2%',
            height: '18.5%',
            transform: 'translate3d(-50%, -50%, 0)',
            backfaceVisibility: 'hidden',
          }}
        >
          <span className="text-[9.5px] font-extrabold text-white tabular-nums leading-none">
            {secondsLeft}s
          </span>
        </div>

        {/* Layer 7: Interactive "GO" Touch Target (>= 44px Hitbox) */}
        <button
          type="button"
          aria-label={`Go to ${heroName}'s Rocket Room`}
          onClick={(e) => {
            e.stopPropagation();
            playUIClick('reward');
            onPressGo(event);
          }}
          className="absolute z-40 cursor-pointer rounded-full active:scale-95 transition-transform focus:outline-none focus-visible:ring-2 focus-visible:ring-[#67E8F9]"
          style={{
            right: '2%',
            top: '12%',
            bottom: '14%',
            width: '24%',
            minWidth: '64px',
            minHeight: '44px',
          }}
        />
      </div>
    </div>
  );
};
