import React, { useEffect, useImperativeHandle, useRef, useState } from 'react';
import { ASSETS } from '../data/mockData';
import { playComboHitSound } from '../utils/uiSound';
import {
  ActiveComboState,
  GiftArtworkRenderer,
} from './RoomGiftPanel';
import { shouldRenderFrame60Fps } from '../utils/mobilePerf';

export type GiftSendingEffectOption = 1 | 2 | 3;

export interface FlyingGiftProjectile {
  id: number;
  giftId: string;
  targetSeatNum?: number;
  isAllSpread?: boolean;
  hubX?: number;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  arcLift: number;
  apexY?: number;
  senderAvatar?: string;
  multiplier?: number;
  option?: GiftSendingEffectOption;
  spawnedAt?: number;
  delayMs?: number;
}

export interface BezierGiftStreamHandle {
  enqueue: (projectiles: FlyingGiftProjectile[]) => void;
  clear: () => void;
}

export interface SeatComboBurstState {
  seatNumber: number;
  giftId: string;
  comboCount: number;
  stepMultiplier: number;
  senderAvatar: string;
  recipientAvatar?: string;
  hitKey: number;
  x: number;
  y: number;
}

export interface ComboBannerProps {
  activeCombo: ActiveComboState | null;
  peerCombo?: ActiveComboState | null;
  flyingGifts?: FlyingGiftProjectile[];
  bezierStreamRef?: React.RefObject<BezierGiftStreamHandle | null>;
  seatComboBursts?: SeatComboBurstState[];
  isGiftSheetOpen?: boolean;
  giftEffectOption?: GiftSendingEffectOption;
  onChangeGiftEffectOption?: (opt: GiftSendingEffectOption) => void;
  comboBannerGiftRef?: React.RefObject<HTMLDivElement | null>;
  peerBannerGiftRef?: React.RefObject<HTMLDivElement | null>;
  senderAvatar?: string;
  senderName?: string;
  recipientName?: string;
  peerSenderAvatar?: string;
  peerSenderName?: string;
  comboDurationMs?: number;
  onComboHit: (stepJump?: number, resetFromStart?: boolean) => void;
  onPeerComboHit?: (stepJump?: number, resetFromStart?: boolean) => void;
}

function getMultiplierPalette(count: number) {
  if (count >= 250) {
    return {
      textGrad: 'linear-gradient(180deg, #FFFDF5 0%, #FFE082 32%, #FF4081 68%, #AA00FF 100%)',
      ringColor: '#FF4081',
      glowColor: 'rgba(255, 64, 129, 0.9)',
      tierTag: 'GODLIKE',
    };
  }
  if (count >= 100) {
    return {
      textGrad: 'linear-gradient(180deg, #FFFFFF 0%, #7CE8FF 38%, #00B0FF 72%, #FACC15 100%)',
      ringColor: '#38BDF8',
      glowColor: 'rgba(56, 189, 248, 0.9)',
      tierTag: 'ULTRA',
    };
  }
  if (count >= 10) {
    return {
      textGrad: 'linear-gradient(180deg, #FFFBEB 0%, #FDE047 38%, #FB7185 75%, #E11D48 100%)',
      ringColor: '#FB7185',
      glowColor: 'rgba(244, 63, 94, 0.88)',
      tierTag: 'MEGA',
    };
  }
  return {
    textGrad: 'linear-gradient(180deg, #FFFDF2 0%, #FEF08A 45%, #FACC15 85%, #CA8A04 100%)',
    ringColor: '#FACC15',
    glowColor: 'rgba(250, 204, 21, 0.85)',
    tierTag: '',
  };
}

function formatCompactCoins(val: number): string {
  if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (val >= 100_000) return `${Math.round(val / 1_000)}K`;
  return String(val);
}

export const SvgaFullScreenGiftStageRenderer: React.FC<{
  activeCombo: ActiveComboState | null;
  seatComboBursts: SeatComboBurstState[];
  senderAvatar: string;
  senderName?: string;
  recipientName?: string;
}> = React.memo(() => {
  return null;
});

/**
 * Coalesced 60 FPS Over-Seat Multiplier Badge Renderer.
 */
export const OverSeatComboEffectsLayer: React.FC<{
  seatComboBursts: SeatComboBurstState[];
}> = React.memo(() => {
  return null;
});



interface ActiveStraightFlight {
  uid: number;
  giftId: string;
  routeKey: string;
  isAllSpread: boolean;
  hubX: number;
  apexY: number;
  p0x: number;
  p0y: number;
  p3x: number;
  p3y: number;
  launchAt: number;
  durationMs: number;
}

interface StreamSpriteSlot {
  uid: number;
  giftId: string;
}

const SLOW_MOTION_FLIGHT_MS = 1200;
const MIN_STREAM_GAP_MS = 240;
const MAX_STREAM_BACKLOG_MS = 1050;
const MAX_ACTIVE_PER_ROUTE = 4;
const MAX_TOTAL_STREAM_GIFTS = 80;

/**
 * - Single seat ("ak pe"): 100% straight single-file glide from combo banner straight onto target seat DP.
 * - All seats ("All"): Smooth center rise into the mid-stage hub just below the seats, then simultaneous horizontal fan straight onto every occupied seat DP.
 */
function evalFlightPosition(
  u: number,
  f: ActiveStraightFlight
): { x: number; y: number } {
  if (!f.isAllSpread) {
    const ease = 0.72 * u + 0.28 * (1 - Math.pow(1 - u, 1.5));
    return {
      x: f.p0x + (f.p3x - f.p0x) * ease,
      y: f.p0y + (f.p3y - f.p0y) * ease,
    };
  }

  const splitU = 0.34;
  const fanT = Math.max(0, (u - 0.14) / 0.86);
  const fanEase = Math.pow(fanT, 1.25);
  const x = f.hubX + (f.p3x - f.hubX) * fanEase;

  let y: number;
  if (u <= splitU) {
    const riseT = u / splitU;
    const riseEase = 1 - Math.pow(1 - riseT, 1.6);
    y = f.p0y + (f.apexY - f.p0y) * riseEase;
  } else {
    const legT = (u - splitU) / (1 - splitU);
    const legEase = 0.65 * legT + 0.35 * (1 - Math.pow(1 - legT, 1.4));
    y = f.apexY + (f.p3y - f.apexY) * legEase;
  }

  return { x, y };
}

/**
 * High-Performance 60 FPS GPU Gift Stream Layer
 * - Launches upright gift sprites cleanly from above the horizontal center of the Combo Banner.
 * - Glides in slow motion along straight lines directly to each selected seat DP.
 * - Caps visible gifts per target ray to 4 (spaced 350ms apart) so streams never crowd or overlap.
 */
export const ComboFlyingGiftLayer: React.FC<{
  flyingGifts?: FlyingGiftProjectile[];
  streamHandleRef?: React.RefObject<BezierGiftStreamHandle | null>;
  defaultOption?: GiftSendingEffectOption;
  senderAvatar?: string;
}> = React.memo(({ flyingGifts, streamHandleRef }) => {
  const layerRef = useRef<HTMLDivElement | null>(null);
  const flightsRef = useRef<ActiveStraightFlight[]>([]);
  const lastLaunchByRouteRef = useRef<Map<string, number>>(new Map());
  const nodeMapRef = useRef<Map<number, HTMLDivElement>>(new Map());
  const rafIdRef = useRef<number | null>(null);
  const lastFrameMsRef = useRef<number>(0);
  const uidCounterRef = useRef<number>(1);
  const seenPropIdsRef = useRef<Set<number>>(new Set());

  const [sprites, setSprites] = useState<StreamSpriteSlot[]>([]);

  const ensureRafRunning = () => {
    if (rafIdRef.current !== null) return;

    const tick = (now: number) => {
      if (!shouldRenderFrame60Fps(lastFrameMsRef.current, now)) {
        if (flightsRef.current.length > 0) {
          rafIdRef.current = window.requestAnimationFrame(tick);
        } else {
          rafIdRef.current = null;
        }
        return;
      }
      lastFrameMsRef.current = now;

      const remainingFlights: ActiveStraightFlight[] = [];
      let completedAny = false;

      for (let i = 0; i < flightsRef.current.length; i++) {
        const f = flightsRef.current[i];
        const el = nodeMapRef.current.get(f.uid);

        if (now < f.launchAt) {
          if (el) {
            el.style.opacity = '0';
          }
          remainingFlights.push(f);
          continue;
        }

        const rawT = (now - f.launchAt) / f.durationMs;

        if (rawT >= 1) {
          if (el) {
            el.style.opacity = '0';
            el.style.transform = 'translate3d(-9999px, -9999px, 0)';
          }
          completedAny = true;
          continue;
        }

        const { x, y } = evalFlightPosition(rawT, f);

        // Smooth slow-motion scale pulse mid-flight, tapering cleanly onto target DP
        const scale =
          rawT < 0.12
            ? 0.85 + (rawT / 0.12) * 0.23
            : rawT < 0.86
            ? 1.08 - ((rawT - 0.12) / 0.74) * 0.06
            : Math.max(0.5, 1.02 - ((rawT - 0.86) / 0.14) * 0.52);

        const alpha =
          rawT < 0.03
            ? rawT / 0.03
            : rawT > 0.9
            ? Math.max(0, (1 - rawT) / 0.1)
            : 1;

        if (el) {
          el.style.transform = `translate3d(${(x - 27).toFixed(1)}px, ${(y - 27).toFixed(1)}px, 0) scale(${scale.toFixed(3)})`;
          el.style.opacity = alpha.toFixed(3);
        }

        remainingFlights.push(f);
      }

      flightsRef.current = remainingFlights;

      if (completedAny) {
        if (remainingFlights.length === 0) {
          setSprites([]);
        } else {
          const activeUids = new Set(remainingFlights.map((rf) => rf.uid));
          setSprites((prev) => {
            const filtered = prev.filter((item) => activeUids.has(item.uid));
            return filtered.length === prev.length ? prev : filtered;
          });
        }
      }

      if (flightsRef.current.length > 0) {
        rafIdRef.current = window.requestAnimationFrame(tick);
      } else {
        rafIdRef.current = null;
      }
    };

    rafIdRef.current = window.requestAnimationFrame(tick);
  };

  const enqueueProjectiles = (projectiles: FlyingGiftProjectile[]) => {
    if (!projectiles || projectiles.length === 0) return;
    const now = performance.now();
    const addedSlots: StreamSpriteSlot[] = [];

    for (let i = 0; i < projectiles.length; i++) {
      if (flightsRef.current.length >= MAX_TOTAL_STREAM_GIFTS) {
        break;
      }
      const p = projectiles[i];
      const routeKey =
        p.targetSeatNum !== undefined
          ? `seat:${p.targetSeatNum}`
          : `seat:${Math.round(p.endX / 12)},${Math.round(p.endY / 12)}`;

      let activeOnRoute = 0;
      for (let j = 0; j < flightsRef.current.length; j++) {
        if (flightsRef.current[j].routeKey === routeKey) {
          activeOnRoute += 1;
        }
      }
      if (activeOnRoute >= MAX_ACTIVE_PER_ROUTE) {
        continue;
      }

      const prevLaunch = lastLaunchByRouteRef.current.get(routeKey) || 0;
      const requestedLaunch = now + (p.delayMs || 0);
      const spacedLaunch = Math.max(requestedLaunch, prevLaunch + MIN_STREAM_GAP_MS);
      if (spacedLaunch > now + MAX_STREAM_BACKLOG_MS) {
        continue;
      }
      lastLaunchByRouteRef.current.set(routeKey, spacedLaunch);

      const uid = uidCounterRef.current++;
      flightsRef.current.push({
        uid,
        giftId: p.giftId,
        routeKey,
        isAllSpread: Boolean(p.isAllSpread),
        hubX: p.hubX ?? p.startX,
        apexY: p.apexY ?? Math.round((p.startY + p.endY) * 0.5),
        p0x: p.startX,
        p0y: p.startY,
        p3x: p.endX,
        p3y: p.endY,
        launchAt: spacedLaunch,
        durationMs: SLOW_MOTION_FLIGHT_MS,
      });
      addedSlots.push({ uid, giftId: p.giftId });
    }

    if (addedSlots.length === 0) return;

    const activeUids = new Set(flightsRef.current.map((rf) => rf.uid));
    setSprites((prev) => [
      ...prev.filter((item) => activeUids.has(item.uid)),
      ...addedSlots,
    ]);
    ensureRafRunning();
  };

  const clearAllStreams = () => {
    flightsRef.current = [];
    lastLaunchByRouteRef.current.clear();
    if (rafIdRef.current !== null) {
      window.cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
    setSprites([]);
  };

  useImperativeHandle(streamHandleRef, () => ({
    enqueue: enqueueProjectiles,
    clear: clearAllStreams,
  }));

  useEffect(() => {
    if (!flyingGifts || flyingGifts.length === 0) return;
    const unseen = flyingGifts.filter((fg) => !seenPropIdsRef.current.has(fg.id));
    if (unseen.length > 0) {
      unseen.forEach((fg) => seenPropIdsRef.current.add(fg.id));
      if (seenPropIdsRef.current.size > 200) {
        seenPropIdsRef.current.clear();
      }
      enqueueProjectiles(unseen);
    }
  }, [flyingGifts]);

  useEffect(() => {
    return () => {
      if (rafIdRef.current !== null) {
        window.cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
      flightsRef.current = [];
      lastLaunchByRouteRef.current.clear();
      nodeMapRef.current.clear();
      seenPropIdsRef.current.clear();
    };
  }, []);

  return (
    <div
      ref={layerRef}
      className="absolute inset-0 z-[78] pointer-events-none overflow-hidden select-none"
      style={{ contain: 'strict' }}
      aria-hidden="true"
    >
      {sprites.map((sprite) => (
        <div
          key={sprite.uid}
          ref={(el) => {
            if (el) {
              nodeMapRef.current.set(sprite.uid, el);
            } else {
              nodeMapRef.current.delete(sprite.uid);
            }
          }}
          className="absolute left-0 top-0 w-[54px] h-[54px] flex items-center justify-center pointer-events-none drop-shadow-[0_0_12px_rgba(253,224,71,0.75)]"
          style={{
            opacity: 0,
            transform: 'translate3d(-9999px, -9999px, 0)',
            backfaceVisibility: 'hidden',
            willChange: 'transform, opacity',
            contain: 'layout style',
          }}
        >
          <GiftArtworkRenderer giftId={sprite.giftId} size="normal" />
        </div>
      ))}
    </div>
  );
});

export const GIFT_EFFECT_OPTIONS: {
  id: GiftSendingEffectOption;
  shortLabel: string;
  title: string;
}[] = [
  { id: 1, shortLabel: 'Opt 1: Fast DP', title: 'Option 1: Fast Sender DP -> Seat DP Stream' },
  { id: 2, shortLabel: 'Opt 2: SVGA Stage', title: 'Option 2: Full-Screen SVGA Hologram Stage' },
  { id: 3, shortLabel: 'Opt 3: Barrage', title: 'Option 3: Multi-Seat Super Combo Barrage' },
];

interface SingleComboStreamerRowProps {
  combo: ActiveComboState;
  senderAvatar: string;
  senderName: string;
  durationSec: string;
  giftIconRef?: React.RefObject<HTMLDivElement | null>;
  accentVariant?: 'gold-pink' | 'cyan-purple';
  onTapBanner: (stepJump?: number) => void;
}

/**
 * Clean Teal-Cyan -> Violet -> Magenta "+Coins Pro" Combo Banner
 */
const SingleComboStreamerRow: React.FC<SingleComboStreamerRowProps> = React.memo(
  ({
    combo,
    senderAvatar,
    senderName,
    giftIconRef,
    onTapBanner,
  }) => {
    const isRebateGift = combo.gift.badgeType === 'rebate-coin';
    const totalCoins = isRebateGift
      ? combo.totalCoins ?? Math.max(1, Math.round(combo.gift.price * 0.1)) * combo.count
      : 0;
    const showRebatePill = isRebateGift && totalCoins > 0;

    return (
      <div
        className={`relative h-[44px] flex items-center select-none shrink-0 ${
          combo.isDissolving ? 'animate-[comboDissolveOut_0.2s_ease-in_forwards]' : ''
        }`}
      >
        <div
          data-combo-banner-pill="1"
          onPointerDown={(e) => {
            e.stopPropagation();
            playComboHitSound(combo.count + 1, combo.gift.id);
            onTapBanner(1);
          }}
          title="Tap to extend Gift Combo!"
          className={`cursor-pointer relative h-[44px] flex items-center pl-1 ${
            showRebatePill ? 'pr-0' : 'pr-3.5'
          } rounded-full border border-[#67E8F9]/60 shadow-[0_6px_18px_rgba(0,0,0,0.75),0_0_12px_rgba(56,189,248,0.45)] active:scale-95 transition-transform overflow-visible`}
          style={{
            background:
              'linear-gradient(90deg, rgba(13,148,136,0.92) 0%, rgba(14,165,233,0.9) 34%, rgba(124,58,237,0.92) 66%, rgba(192,38,211,0.96) 100%)',
          }}
        >
          {/* Left Circular Sender DP */}
          <div className="relative w-[34px] h-[34px] rounded-full p-[1.5px] bg-gradient-to-tr from-[#38BDF8] via-[#FEF08A] to-[#EC4899] shrink-0 shadow">
            <img
              src={senderAvatar}
              alt={senderName}
              decoding="sync"
              loading="eager"
              referrerPolicy="no-referrer"
              className="w-full h-full rounded-full object-cover border border-black/50"
            />
          </div>

          {/* Sender Name + Recipient Target */}
          <div className="flex flex-col justify-center w-[92px] pl-1.5 pr-1 shrink-0">
            <span className="text-[10.5px] font-bold text-white leading-tight truncate drop-shadow">
              {senderName}
            </span>
            <div className="flex items-center gap-1 mt-[1px]">
              <span className="inline-block w-2 h-2 rounded-sm bg-[#FB923C] shrink-0" />
              <span className="text-[8.5px] text-white/95 truncate leading-none font-medium">
                {combo.recipientLabel}
              </span>
            </div>
          </div>

          {/* Framed Gift Thumbnail + Cyan/Gold Combo Count */}
          <div
            ref={giftIconRef}
            className="relative w-[32px] h-[32px] rounded-lg bg-black/30 border border-white/30 flex items-center justify-center shrink-0"
          >
            <div className="w-[26px] h-[26px] flex items-center justify-center">
              <GiftArtworkRenderer giftId={combo.gift.id} size="combo" />
            </div>
          </div>

          <div className="flex items-baseline pl-1.5 pr-2 shrink-0">
            <span
              className="text-[19px] font-black italic tracking-tighter text-[#FDE047] leading-none tabular-nums"
              style={{
                textShadow:
                  '0 1.5px 0 #0369A1, -1px 0 0 #0284C7, 0 0 8px rgba(56,189,248,0.85)',
              }}
            >
              x{combo.count}
            </span>
          </div>

          {/* Far-Right Slanted Magenta "+Coin" Reward Pill + Gold "Pro" Corner Tag (Strictly for Rebate Gifts) */}
          {showRebatePill && (
            <div
              className="relative h-full pl-2.5 pr-3.5 rounded-r-full flex items-center justify-center shrink-0 border-l border-white/25"
              style={{
                background: 'linear-gradient(135deg, #A21CAF 0%, #D946EF 50%, #9333EA 100%)',
              }}
            >
              <span
                className="text-[15.5px] font-black italic tracking-tight text-[#FEF08A] leading-none tabular-nums drop-shadow"
                style={{
                  textShadow: '0 2px 4px rgba(0,0,0,0.65)',
                }}
              >
                +{formatCompactCoins(totalCoins)}
              </span>
              <span className="absolute -bottom-1 right-1 px-1.5 py-[0.5px] rounded-full bg-gradient-to-r from-[#FDE047] to-[#D97706] border border-[#FFFBEB]/80 text-[#451A03] text-[7.5px] font-black leading-none shadow">
                Pro
              </span>
            </div>
          )}
        </div>
      </div>
    );
  }
);

/**
 * Clean ComboBanner + Over-Seat Multiplier Badges + Straight Slow-Motion Banner-to-Seat Gift Stream
 */
export const ComboBanner: React.FC<ComboBannerProps> = ({
  activeCombo,
  peerCombo = null,
  flyingGifts = [],
  bezierStreamRef,
  seatComboBursts = [],
  giftEffectOption = 1,
  comboBannerGiftRef,
  peerBannerGiftRef,
  senderAvatar = ASSETS.SEAT3_BOY_AVATAR,
  senderName = '🦋 A YAN 🕊️',
  peerSenderAvatar = ASSETS.CHARM_GIRL_AVATAR,
  peerSenderName = '👑 Z O Y A 🕊️',
  comboDurationMs = 1800,
  onComboHit,
  onPeerComboHit,
}) => {
  const durationSec = (comboDurationMs / 1000).toFixed(2);

  const stackedBanners = [
    activeCombo
      ? {
          id: 'self-combo-slot',
          combo: activeCombo,
          avatar: senderAvatar,
          name: senderName,
          giftRef: comboBannerGiftRef,
          variant: 'gold-pink' as const,
          onTap: (step = 1) => onComboHit(step),
        }
      : null,
    peerCombo
      ? {
          id: 'peer-combo-slot',
          combo: peerCombo,
          avatar: peerSenderAvatar,
          name: peerSenderName,
          giftRef: peerBannerGiftRef,
          variant: 'cyan-purple' as const,
          onTap: (step = 1) =>
            onPeerComboHit ? onPeerComboHit(step) : onComboHit(step),
        }
      : null,
  ].filter((slot): slot is NonNullable<typeof slot> => slot !== null);

  return (
    <>
      {/* 1. STRAIGHT / FANNING GIFT STREAM FROM BANNER TO SEATS */}
      <ComboFlyingGiftLayer
        flyingGifts={flyingGifts}
        streamHandleRef={bezierStreamRef}
        defaultOption={giftEffectOption}
        senderAvatar={senderAvatar}
      />

      {/* 3. SINGLE SLEEK TEAL->PURPLE "+COINS PRO" COMBO BANNER */}
      {stackedBanners.length > 0 && (
        <div
          className="absolute left-2.5 bottom-[208px] z-[75] pointer-events-auto flex flex-col-reverse items-start gap-2 select-none"
          role="status"
          aria-live="polite"
        >
          {stackedBanners.map((slot) => (
            <SingleComboStreamerRow
              key={slot.id}
              combo={slot.combo}
              senderAvatar={slot.avatar}
              senderName={slot.name}
              durationSec={durationSec}
              giftIconRef={slot.giftRef}
              accentVariant={slot.variant}
              onTapBanner={slot.onTap}
            />
          ))}
        </div>
      )}
    </>
  );
};

export default ComboBanner;
