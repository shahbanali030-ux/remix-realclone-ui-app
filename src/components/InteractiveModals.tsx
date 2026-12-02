import React, { useState, useEffect, useRef } from 'react';
import {
  ASSETS,
  COIN_RATES,
  LUCKY_DRAW_PRIZES,
  CHARM_RANKING_LIST,
  CP_RANKING_LIST,
  FAMILY_RANKING_LIST,
  RoomItem,
} from '../data/mockData';
import { resolveAssetUrl } from '../utils/assetRegistry';
import { shouldRenderFrame60Fps, useTapCooldownGuard } from '../utils/mobilePerf';
import {
  DEFAULT_USER_PROFILE,
  RoomEntryZoomOverlay,
  UserProfileData,
  type FrameAnimationStyle,
  loadGlobalCurrentUser,
} from './AuthLoginFlow';
import { ProfileAvatarFrameRenderer } from './ShopAdminSystem';
import { SvipCenterModal } from './SvipCenterModal';
import { RoomSeatProfileSheet, type SeatProfileTargetState } from './RoomSeatProfileSheet';
import {
  RoomGiftPanel,
  REBATE_PAGES,
  GiftItemData,
  ActiveComboState,
  GiftArtworkRenderer,
  SeatedMicUser,
} from './RoomGiftPanel';
import {
  ComboBanner,
  BezierGiftStreamHandle,
  FlyingGiftProjectile,
  GiftSendingEffectOption,
  SeatComboBurstState,
} from './ComboBanner';
import { RoomGameCenterModal } from './RoomGameCenterModal';
import {
  RoomBasicToolsSheet,
  ROOM_STAGE_THEMES,
  BGM_TRACKS,
  type CustomBgmTrack,
  type RoomSeatCountOption,
  type RoomStageThemeId,
} from './RoomBasicToolsSheet';
import { RoomContributionSheet } from './RoomContributionSheet';
import { Spinning3DRocket } from './Spinning3DRocket';
import { RoomRocketModal } from './RoomRocketModal';
import {
  RocketLaunchShowOverlay,
} from './RoomRocketLaunchEffects';
import {
  UaeGiftStageOverlay,
  isUaeGiftId,
  type UaeGiftStageEvent,
} from './UaeGiftStageOverlay';
import { RoomRocketStageDrawModal } from './RoomRocketStageDrawModal';
import {
  ALL_ROOMS_BANNER_DURATION_MS,
  ROCKET_LAUNCH_SHOW_DURATION_MS,
  emitLocalAndCloudRocketLaunch,
  getActiveRocketBroadcastEvent,
  getRoomRocketActivePercent,
  getRoomRocketState,
  recordRealRoomRocketGift,
  type RealRocketLaunchBroadcastEvent,
} from '../data/roomRocketStore';
import {
  RoomInformationModal,
  loadPersistedRoomMeta,
  savePersistedRoomMeta,
  type PersistedRoomMeta,
} from './RoomInformationModal';

function safeStorageGet(key: string): string | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage.getItem(key) : null;
  } catch {
    return null;
  }
}

function safeStorageSet(key: string, value: string): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(key, value);
    }
  } catch {
    // ignore storage errors
  }
}

function safeStorageRemove(key: string): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(key);
    }
  } catch {
    // ignore storage errors
  }
}
import {
  FruitPartyGameModal,
  CherryBetIcon,
  LemonBetIcon,
  OrangeBetIcon,
  WatermelonBetIcon,
} from './FruitPartyGameModal';
import { playComboHitSound, playUIClick } from '../utils/uiSound';
import {
  recordRealRankingGift,
  getLiveCpRankings,
  bindRealCpPartnerForUser,
  boostRealCpEntry,
  getLiveFamilyRankings,
  boostRealFamilyPower,
  getLiveLeaderboardSnapshot,
  formatRankingScore,
  syncRealLiveRoomMeta,
} from '../data/rankingStore';
import {
  createAndJoinCustomFamily,
  getRealBindableUserProfiles,
  joinFamilyForCurrentUser,
  leaveFamilyForCurrentUser,
  recordRealGiftReceived,
  resolveFullUserProfile,
  type ResolvedUserProfileRecord,
} from '../data/userProfileStore';
import type { ProfileLookupTarget } from './UserProfileHomepageModal';
export {
  ComboBanner,
  RoomGameCenterModal,
  FruitPartyGameModal,
  CherryBetIcon,
  LemonBetIcon,
  OrangeBetIcon,
  WatermelonBetIcon,
};

export interface WinCelebrationEvent {
  id: number;
  title: string;
  subtitle: string;
  rewardText: string;
  badgeType?: 'mission' | 'prize';
}

export interface MinimizedRoomSnapshot {
  room: RoomItem;
  dpUrl: string;
  title: string;
  roomIdCode: string;
  hostName: string;
}

interface ActiveRoomModalProps {
  room: RoomItem;
  userCoins: number;
  onAddCoins: (amount: number) => void;
  onSpendCoins: (amount: number) => boolean;
  onMinimize: (snapshot?: MinimizedRoomSnapshot) => void;
  onClose: () => void;
  onOpenLuckyDraw?: () => void;
  onOpenFruitGame?: () => void;
  onOpenGiftRanking?: () => void;
  onGiftSent?: () => void;
  onWinCelebration?: (event: Omit<WinCelebrationEvent, 'id'>) => void;
  modalOrigin?: { x: string; y: string };
  userProfile?: UserProfileData;
  onOpenUserProfileHomepage?: (target: ProfileLookupTarget) => void;
  onSwitchRoomById?: (roomId: string) => void;
}

/**
 * Auto-Sliding Room Promo Ad Banner Carousel (Widget 3 - Directly Below Coin Box 9650)
 * Matches all 5 screenshots uploaded by user:
 * 1) "परिवार के लिए / लड़ें" (Royal Bronze-Gold Family Battle Banner)
 * 2) "चमकता / सितारा" (Cosmic Starry Night + 3D Star Medal Banner)
 * 3) "धमाका / ऑफ़र" (Festive Sky-Blue + 3D Gift Box & Clouds Banner)
 * 4) "अपग्रेड करें / सिक्के पाएं" (Royal Purple Mystic Wheel + Gold Coins Banner)
 * 5) "जंगल की / पार्टी" (Enchanted Emerald-Teal Forest Party Banner)
 */
interface PromoSlideItem {
  id: string;
  line1: string;
  line2: string;
  dotIndex: number;
  toastText: string;
  isLuckyDraw?: boolean;
}

const ROOM_PROMO_SLIDES: PromoSlideItem[] = [
  {
    id: 'lucky-draw-4k',
    line1: 'लकी ड्रा',
    line2: '',
    dotIndex: 1,
    toastText: '🎰 लकी ड्रा • Spin & Win Mega Coins!',
    isLuckyDraw: true,
  },
  {
    id: 'family-battle',
    line1: 'परिवार के लिए',
    line2: 'लड़ें',
    dotIndex: 0,
    toastText: '⚔️ परिवार के लिए लड़ें • Family Battle Event!',
  },
  {
    id: 'shining-star',
    line1: 'चमकता',
    line2: 'सितारा',
    dotIndex: 2,
    toastText: '⭐ चमकता सितारा • Shining Star Event!',
  },
  {
    id: 'dhamaka-offer',
    line1: 'धमाका',
    line2: 'ऑफ़र',
    dotIndex: 4,
    toastText: '🎁 धमाका ऑफ़र • Special Bonus Coin Offer!',
  },
  {
    id: 'upgrade-coins',
    line1: 'अपग्रेड करें',
    line2: 'सिक्के पाएं',
    dotIndex: 6,
    toastText: '🪙 अपग्रेड करें सिक्के पाएं • Upgrade & Get Coins!',
  },
  {
    id: 'jungle-party',
    line1: 'जंगल की',
    line2: 'पार्टी',
    dotIndex: 7,
    toastText: '🌴 जंगल की पार्टी • Jungle Party Event!',
  },
];

const RoomBottomAdBannerCarousel: React.FC<{
  onSelectBanner: (toastMsg: string, isLuckyDraw?: boolean) => void;
}> = ({ onSelectBanner }) => {
  const totalSlides = ROOM_PROMO_SLIDES.length;
  const [trackIndex, setTrackIndex] = useState<number>(0);
  const [isTransitioning, setIsTransitioning] = useState<boolean>(true);
  const touchStartXRef = useRef<number | null>(null);

  const activeLogicalIndex = trackIndex % totalSlides;
  const activeSlide = ROOM_PROMO_SLIDES[activeLogicalIndex];

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartXRef.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartXRef.current === null) return;
    const deltaX = e.changedTouches[0].clientX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (Math.abs(deltaX) > 16) {
      e.stopPropagation();
      setIsTransitioning(true);
      if (deltaX < 0) {
        setTrackIndex((prev) => (prev + 1) % totalSlides);
      } else {
        setTrackIndex((prev) => (prev <= 0 ? totalSlides - 1 : prev - 1));
      }
    }
  };

  const renderSlideArtwork = (slide: PromoSlideItem, idx: number) => {
    switch (slide.id) {
      case 'lucky-draw-4k':
        return (
          <div
            key={`${slide.id}-${idx}`}
            className="w-[82px] h-[48px] shrink-0 relative overflow-hidden select-none"
          >
            {/* Exact 1:1 4K Ultra-HD "लकी ड्रा" Purple Stage Artwork */}
            <img
              src={ASSETS.LUCKY_DRAW_STAGE_4K}
              alt="लकी ड्रा"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover select-none pointer-events-none"
            />
            {/* Micro Winner Text inside Blue Bottom Pill */}
            <div className="absolute bottom-[3px] inset-x-0 flex items-center justify-center pointer-events-none">
              <span className="text-[4.8px] font-bold text-white/95 tracking-tight leading-none whitespace-nowrap">
                98***42 won coinsx500
              </span>
            </div>
          </div>
        );

      case 'family-battle':
        return (
          <div
            key={`${slide.id}-${idx}`}
            className="w-[82px] h-[48px] shrink-0 relative overflow-hidden flex flex-col items-center justify-center px-1 select-none"
            style={{
              background:
                'radial-gradient(circle at 50% 32%, #92400E 0%, #451A03 58%, #1C0A00 100%)',
            }}
          >
            <svg
              className="absolute inset-0 w-full h-full pointer-events-none"
              viewBox="0 0 90 54"
              fill="none"
            >
              <ellipse cx="45" cy="18" rx="36" ry="18" fill="#F59E0B" fillOpacity="0.28" />
              <path
                d="M3,16 Q11,10 15,20 Q11,34 4,38 Z"
                fill="#FBBF24"
                fillOpacity="0.85"
                stroke="#FEF08A"
                strokeWidth="0.7"
              />
              <path
                d="M87,16 Q79,10 75,20 Q79,34 86,38 Z"
                fill="#FBBF24"
                fillOpacity="0.85"
                stroke="#FEF08A"
                strokeWidth="0.7"
              />
            </svg>
            <div className="relative z-10 flex flex-col items-center justify-center text-center leading-none">
              <span
                className="text-[10.5px] font-black tracking-tight text-[#FFFBEB] whitespace-nowrap"
                style={{
                  textShadow:
                    '0 1.5px 0 #451A03, 0 2.5px 4px rgba(0,0,0,0.95), 0 0 6px rgba(251,191,36,0.55)',
                }}
              >
                {slide.line1}
              </span>
              <span
                className="mt-[2px] text-[13px] font-black text-[#FFD600] whitespace-nowrap"
                style={{
                  textShadow:
                    '0 1.5px 0 #3E1602, 0 2.5px 5px rgba(0,0,0,0.98), 0 0 8px rgba(250,204,21,0.75)',
                }}
              >
                {slide.line2}
              </span>
            </div>
          </div>
        );

      case 'shining-star':
        return (
          <div
            key={`${slide.id}-${idx}`}
            className="w-[82px] h-[48px] shrink-0 relative overflow-hidden flex items-center justify-between px-1.5 select-none"
            style={{
              background:
                'linear-gradient(180deg, #060916 0%, #101A3B 58%, #2A1B58 100%)',
            }}
          >
            <svg
              className="absolute inset-0 w-full h-full pointer-events-none"
              viewBox="0 0 90 54"
              fill="none"
            >
              <ellipse cx="45" cy="54" rx="46" ry="14" fill="#6366F1" fillOpacity="0.38" />
              <g transform="translate(2, 6)">
                <circle
                  cx="17"
                  cy="21"
                  r="10"
                  fill="#1D4ED8"
                  stroke="#FDE047"
                  strokeWidth="1.5"
                />
                <polygon
                  points="17,13 19.2,18 24.6,18.5 20.5,22 21.8,27.2 17,24.4 12.2,27.2 13.5,22 9.4,18.5 14.8,18"
                  fill="#FEF08A"
                />
              </g>
            </svg>
            <div className="relative z-10 ml-auto pr-0.5 flex flex-col items-center justify-center text-center leading-none">
              <span
                className="text-[11px] font-black text-[#FFF59D] whitespace-nowrap"
                style={{
                  textShadow: '0 1.5px 0 #1E1B4B, 0 2.5px 4px rgba(0,0,0,0.95)',
                }}
              >
                {slide.line1}
              </span>
              <span
                className="mt-[2px] text-[12.5px] font-black text-[#FFD600] whitespace-nowrap"
                style={{
                  textShadow: '0 1.5px 0 #1E1B4B, 0 2.5px 5px rgba(0,0,0,0.98)',
                }}
              >
                {slide.line2}
              </span>
            </div>
          </div>
        );

      case 'dhamaka-offer':
        return (
          <div
            key={`${slide.id}-${idx}`}
            className="w-[82px] h-[48px] shrink-0 relative overflow-hidden flex items-center justify-between px-1.5 select-none"
            style={{
              background:
                'linear-gradient(180deg, #38BDF8 0%, #0284C7 52%, #1D4ED8 100%)',
            }}
          >
            <svg
              className="absolute inset-0 w-full h-full pointer-events-none"
              viewBox="0 0 90 54"
              fill="none"
            >
              <g transform="translate(3, 10)">
                <rect
                  x="5"
                  y="14"
                  width="20"
                  height="17"
                  rx="3"
                  fill="#EF4444"
                  stroke="#FDE047"
                  strokeWidth="1.2"
                />
                <rect x="13" y="10.5" width="4" height="20.5" fill="#FDE047" />
              </g>
            </svg>
            <div className="relative z-10 ml-auto pr-0.5 flex flex-col items-center justify-center text-center leading-none">
              <span
                className="text-[11.5px] font-black text-[#FEF08A] whitespace-nowrap"
                style={{
                  textShadow: '0 1.5px 0 #5C1D0C, 0 2.5px 4px rgba(0,0,0,0.9)',
                }}
              >
                {slide.line1}
              </span>
              <span
                className="mt-[2px] text-[13px] font-black text-[#FFD600] whitespace-nowrap"
                style={{
                  textShadow: '0 1.5px 0 #5C1D0C, 0 3px 5px rgba(0,0,0,0.95)',
                }}
              >
                {slide.line2}
              </span>
            </div>
          </div>
        );

      case 'upgrade-coins':
        return (
          <div
            key={`${slide.id}-${idx}`}
            className="w-[82px] h-[48px] shrink-0 relative overflow-hidden flex flex-col items-center justify-center px-1 select-none"
            style={{
              background:
                'radial-gradient(circle at 50% 38%, #7E22CE 0%, #4C1D95 58%, #1E0738 100%)',
            }}
          >
            <div className="relative z-10 flex flex-col items-center justify-center text-center leading-none">
              <span
                className="text-[10.5px] font-black text-[#FFE082] whitespace-nowrap"
                style={{
                  textShadow: '0 1.5px 0 #2E074E, 0 2.5px 4px rgba(0,0,0,0.95)',
                }}
              >
                {slide.line1}
              </span>
              <span
                className="mt-[2px] text-[12px] font-black text-[#FFD54F] whitespace-nowrap"
                style={{
                  textShadow: '0 1.5px 0 #2E074E, 0 2.5px 5px rgba(0,0,0,0.98)',
                }}
              >
                {slide.line2}
              </span>
            </div>
          </div>
        );

      case 'jungle-party':
      default:
        return (
          <div
            key={`${slide.id}-${idx}`}
            className="w-[82px] h-[48px] shrink-0 relative overflow-hidden flex flex-col items-center justify-center px-1 select-none"
            style={{
              background:
                'radial-gradient(circle at 50% 38%, #14B8A6 0%, #047857 58%, #022C22 100%)',
            }}
          >
            <div className="relative z-10 flex flex-col items-center justify-center text-center leading-none">
              <span
                className="text-[11px] font-black text-[#FEF9C3] whitespace-nowrap"
                style={{
                  textShadow: '0 1.5px 0 #022C22, 0 2.5px 4px rgba(0,0,0,0.95)',
                }}
              >
                {slide.line1}
              </span>
              <span
                className="mt-[2px] text-[13px] font-black text-[#FFD600] whitespace-nowrap"
                style={{
                  textShadow: '0 1.5px 0 #022C22, 0 3px 5px rgba(0,0,0,0.98)',
                }}
              >
                {slide.line2}
              </span>
            </div>
          </div>
        );
    }
  };

  const slidesWithClone = [...ROOM_PROMO_SLIDES, ROOM_PROMO_SLIDES[0]];

  return (
    <div
      className="flex flex-col items-center select-none"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* 4K Purple Neon Stage Lucky Draw Banner Frame (82px x 48px) */}
      <button
        type="button"
        onClick={() => onSelectBanner(activeSlide.toastText, activeSlide.isLuckyDraw)}
        aria-label={`${activeSlide.line1} ${activeSlide.line2}`.trim()}
        className="w-[82px] h-[48px] rounded-[7px] relative overflow-hidden border border-[#C084FC]/55 shadow-[0_4px_12px_rgba(0,0,0,0.55),0_0_10px_rgba(168,85,247,0.3)] active:scale-95 transition-transform focus:outline-none cursor-pointer"
      >
        <div
          className="flex h-full"
          style={{
            width: `${slidesWithClone.length * 82}px`,
            transform: `translate3d(-${trackIndex * 82}px, 0, 0)`,
            transition: isTransitioning
              ? 'transform 540ms cubic-bezier(0.22, 1, 0.36, 1)'
              : 'none',
          }}
        >
          {slidesWithClone.map((slide, idx) => renderSlideArtwork(slide, idx))}
        </div>
      </button>

      {/* 8 Carousel Pagination Dots Below Banner matching reference photo */}
      <div className="flex items-center gap-[3.5px] mt-1">
        {Array.from({ length: 8 }).map((_, dotIdx) => {
          const isDotActive = activeSlide.dotIndex === dotIdx;
          return (
            <button
              key={dotIdx}
              type="button"
              aria-label={`Slide dot ${dotIdx + 1}`}
              onClick={(e) => {
                e.stopPropagation();
                const matchedSlideIdx = ROOM_PROMO_SLIDES.findIndex(
                  (s) => s.dotIndex >= dotIdx
                );
                setIsTransitioning(true);
                setTrackIndex(matchedSlideIdx !== -1 ? matchedSlideIdx : 0);
              }}
              className={`rounded-full transition-all duration-300 ${
                isDotActive
                  ? 'w-[4.5px] h-[4.5px] bg-white/85'
                  : 'w-[4px] h-[4px] bg-white/35 hover:bg-white/60'
              }`}
            />
          );
        })}
      </div>
    </div>
  );
};

/**
 * 4K Ultra-HD Royal Red Tufted Velvet & Carved 24k Gold Throne Seat (Host & BOSS Seats)
 * Matches reference photo 100% same-to-same with crimson ring border and hyper-sharp 3D throne
 */
const RoyalRedThroneSeat4K: React.FC<{ label?: string }> = ({ label = 'Throne' }) => (
  <div
    className="w-[54px] h-[54px] rounded-full relative overflow-hidden flex items-center justify-center"
    style={{
      background: '#1B0B1E',
      border: '1.6px solid #CF2A2A',
      boxShadow: '0 4px 12px rgba(0,0,0,0.42)',
    }}
  >
    <img
      src={ASSETS.ROYAL_RED_THRONE_4K}
      alt={label}
      decoding="sync"
      loading="eager"
      referrerPolicy="no-referrer"
      className="w-full h-full object-cover scale-[1.06] translate-y-[2px] select-none pointer-events-none"
    />
  </div>
);

/**
 * Crystal-Clear Neutral Smoke-Glass Sofa Seat Circle (Seats No.1 .. No.8)
 * Zero blur & zero blue tint — matches reference link photo (No.2, No.4, No.5) 100%
 */
const FrostedGlassSofaSeat4K: React.FC = () => (
  <div
    className="w-[52px] h-[52px] rounded-full relative flex items-center justify-center"
    style={{
      background:
        'radial-gradient(circle at 50% 30%, rgba(255, 255, 255, 0.20) 0%, rgba(255, 255, 255, 0.13) 65%, rgba(15, 18, 28, 0.34) 100%)',
      border: '1.25px solid rgba(255, 255, 255, 0.30)',
      boxShadow:
        '0 3px 10px rgba(0, 0, 0, 0.28), inset 0 1px 2px rgba(255, 255, 255, 0.22)',
    }}
  >
    <svg className="w-[23px] h-[23px] relative z-10" viewBox="0 0 32 32" fill="none">
      <path
        d="M8.5 13.2C8.5 9.6 11.4 7.8 16 7.8C20.6 7.8 23.5 9.6 23.5 13.2V17.5H8.5V13.2Z"
        fill="rgba(255, 255, 255, 0.72)"
      />
      <path
        d="M5.2 15.2C5.2 13.7 6.4 12.6 7.8 12.6C9.1 12.6 10.1 13.5 10.2 14.8V16.8H21.8V14.8C21.9 13.5 22.9 12.6 24.2 12.6C25.6 12.6 26.8 13.7 26.8 15.2V19.6C26.8 21.1 25.6 22.2 24.1 22.2H7.9C6.4 22.2 5.2 21.1 5.2 19.6V15.2Z"
        fill="rgba(255, 255, 255, 0.86)"
      />
      <rect x="8.2" y="22" width="2.4" height="2" rx="1" fill="rgba(255, 255, 255, 0.72)" />
      <rect x="21.4" y="22" width="2.4" height="2" rx="1" fill="rgba(255, 255, 255, 0.72)" />
    </svg>
  </div>
);


interface LocalRoomSeatPreset {
  uid: string;
  nickname: string;
  avatar: string;
  gender: 'male' | 'female';
  frameStyle: FrameAnimationStyle;
  vipLevel: number;
  userLevel: number;
}

const LOCAL_ROOM_CHECK_MEMBERS: LocalRoomSeatPreset[] = [
  { uid: '92010001', nickname: 'Aarav', avatar: resolveAssetUrl('/src/assets/images/avatar_vansh_profile_1791287471262.jpg'), gender: 'male', frameStyle: 'pin_frame_1', vipLevel: 3, userLevel: 18 },
  { uid: '92010002', nickname: 'Riya', avatar: resolveAssetUrl('/src/assets/images/charm_girl_avatar_1791287497564.jpg'), gender: 'female', frameStyle: 'pin_frame_2', vipLevel: 4, userLevel: 24 },
  { uid: '92010003', nickname: 'Zoya', avatar: resolveAssetUrl('/src/assets/images/cherry_blossom_room_1791290436318.jpg'), gender: 'female', frameStyle: 'pin_frame_3', vipLevel: 2, userLevel: 15 },
  { uid: '92010004', nickname: 'Kabir', avatar: resolveAssetUrl('/src/assets/images/seat3_sunglasses_boy_1791290419263.jpg'), gender: 'male', frameStyle: 'pin_frame_4', vipLevel: 5, userLevel: 31 },
  { uid: '92010006', nickname: 'Mahi', avatar: resolveAssetUrl('/src/assets/images/alone_cap_portrait_1791287453077.jpg'), gender: 'female', frameStyle: 'pin_frame_2', vipLevel: 2, userLevel: 12 },
  { uid: '92010007', nickname: 'Sameer', avatar: resolveAssetUrl('/src/assets/images/avatar_waseem_seller_1791287484332.jpg'), gender: 'male', frameStyle: 'pin_frame_3', vipLevel: 3, userLevel: 21 },
  { uid: '92010008', nickname: 'Arman', avatar: resolveAssetUrl('/src/assets/images/shehzada_avatar_1791367210867.jpg'), gender: 'male', frameStyle: 'pin_frame_4', vipLevel: 4, userLevel: 27 },
  { uid: '92010009', nickname: 'Danish', avatar: resolveAssetUrl('/src/assets/images/boy_chin_portrait_1791369853040.jpg'), gender: 'male', frameStyle: 'pin_frame_1', vipLevel: 1, userLevel: 9 },
  { uid: '92010005', nickname: 'Raja', avatar: ASSETS.SEAT2_RAJA_AVATAR_4K, gender: 'male', frameStyle: 'pin_frame_1', vipLevel: 6, userLevel: 42 },
  { uid: '92010010', nickname: 'Naina', avatar: resolveAssetUrl('/src/assets/images/charm_girl_avatar_1791287497564.jpg'), gender: 'female', frameStyle: 'pin_frame_2', vipLevel: 3, userLevel: 19 },
  { uid: '92010011', nickname: 'Vikram', avatar: resolveAssetUrl('/src/assets/images/cheery_star_king_login_1791393172520.jpg'), gender: 'male', frameStyle: 'pin_frame_3', vipLevel: 5, userLevel: 36 },
  { uid: '92010012', nickname: 'Sana', avatar: resolveAssetUrl('/src/assets/images/cherry_blossom_room_1791290436318.jpg'), gender: 'female', frameStyle: 'pin_frame_4', vipLevel: 2, userLevel: 14 },
  { uid: '92010013', nickname: 'Faiz', avatar: resolveAssetUrl('/src/assets/images/avatar_vansh_profile_1791287471262.jpg'), gender: 'male', frameStyle: 'pin_frame_1', vipLevel: 3, userLevel: 22 },
  { uid: '92010014', nickname: 'Tanya', avatar: resolveAssetUrl('/src/assets/images/alone_cap_portrait_1791287453077.jpg'), gender: 'female', frameStyle: 'pin_frame_2', vipLevel: 4, userLevel: 26 },
  { uid: '92010015', nickname: 'Rohan', avatar: resolveAssetUrl('/src/assets/images/seat3_sunglasses_boy_1791290419263.jpg'), gender: 'male', frameStyle: 'pin_frame_3', vipLevel: 2, userLevel: 16 },
  { uid: '92010016', nickname: 'Rehan', avatar: ASSETS.SEAT2_RAJA_AVATAR_4K, gender: 'male', frameStyle: 'pin_frame_4', vipLevel: 4, userLevel: 29 },
  { uid: '92010017', nickname: 'Alisha', avatar: resolveAssetUrl('/src/assets/images/charm_girl_avatar_1791287497564.jpg'), gender: 'female', frameStyle: 'pin_frame_1', vipLevel: 3, userLevel: 20 },
  { uid: '92010018', nickname: 'Zaid', avatar: resolveAssetUrl('/src/assets/images/shehzada_avatar_1791367210867.jpg'), gender: 'male', frameStyle: 'pin_frame_2', vipLevel: 2, userLevel: 13 },
];

const LOCAL_BOSS_SEAT_PRESET: LocalRoomSeatPreset = {
  uid: '92010099',
  nickname: 'King BOSS',
  avatar: resolveAssetUrl('/src/assets/images/cheery_star_king_login_1791393172520.jpg'),
  gender: 'male',
  frameStyle: 'pin_frame_4',
  vipLevel: 7,
  userLevel: 52,
};

function buildLocalSeatProfileRecord(
  preset: LocalRoomSeatPreset,
  roomId: string
): ResolvedUserProfileRecord {
  const userProfileForFrame: UserProfileData = {
    isLoggedIn: true,
    loginMethod: 'guest',
    nickname: preset.nickname,
    uid: preset.uid,
    gender: preset.gender,
    birthday: '2001-05-14',
    country: 'India',
    bio: 'Local Room Seat Check User',
    avatar: preset.avatar,
    frameStyle: preset.frameStyle,
    equippedFrame: preset.frameStyle,
    equippedCar: null,
    equippedRing: null,
    equippedBadge: null,
    equippedEntrance: null,
    hasClaimedBestReward: false,
    phoneOrEmail: '',
    vipLevel: preset.vipLevel,
  };
  return {
    uid: preset.uid,
    isSelf: false,
    nickname: preset.nickname,
    avatar: preset.avatar,
    coverPhotoUrl: preset.avatar,
    cardTheme: 'classic_yellow',
    gender: preset.gender,
    birthday: '2001-05-14',
    age: 24,
    country: 'India',
    bio: 'Local Room Seat Check User',
    userLevel: preset.userLevel,
    expPoints: preset.userLevel * 50_000,
    wealthLevel: Math.max(1, Math.floor(preset.userLevel / 2)),
    vipLevel: preset.vipLevel,
    sidTag: null,
    fansCount: 120,
    followingCount: 45,
    charmScore: 0,
    diamondBalance: 0,
    isFollowedByMe: false,
    joinedFamily: null,
    activeRoomId: roomId,
    memberGroups: [],
    userProfileForFrame,
    ownedFrames: [],
    ownedCars: [],
    medals: [],
    receivedGifts: [],
    moments: [],
    directMessages: [],
    cpPartner: null,
  };
}

export const ActiveRoomModal: React.FC<ActiveRoomModalProps> = ({
  room,
  userCoins,
  onAddCoins,
  onSpendCoins,
  onMinimize,
  onClose,
  onOpenLuckyDraw,
  onOpenFruitGame: _onOpenFruitGame,
  onOpenGiftRanking: _onOpenGiftRanking,
  onGiftSent,
  modalOrigin,
  userProfile,
  onOpenUserProfileHomepage,
  onSwitchRoomById,
}) => {
  const activeProfile = userProfile || loadGlobalCurrentUser() || DEFAULT_USER_PROFILE;
  const canFireRoomTap = useTapCooldownGuard(60);
  const [isClosing, setIsClosing] = useState(false);
  const [showPowerExitMenu, setShowPowerExitMenu] = useState(false);
  // Automatically play the real logged-in user's entry animation when entering the room
  const [entryZoomKey, setEntryZoomKey] = useState<number | null>(() => Date.now());

  const handleReplayEntryZoom = () => {
    setEntryZoomKey(Date.now());
  };

  const handleClearEntryZoom = React.useCallback(() => {
    setEntryZoomKey(null);
  }, []);

  const handleAnimatedClose = () => {
    if (isClosing) return;
    setShowPowerExitMenu(false);
    setIsClosing(true);
    window.setTimeout(() => {
      onClose();
    }, 210);
  };

  const displayUserSeatAvatar = activeProfile.avatar || ASSETS.SHEHZADA_AVATAR;
  const displayUserPlainName = activeProfile.nickname || DEFAULT_USER_PROFILE.nickname;

  const HOST_SEAT_ID = 99;
  const BOSS_SEAT_ID = 100;
  const [userExtraSeat, setUserExtraSeat] = useState<number | null>(null);
  const [vacatedLocalSeats, setVacatedLocalSeats] = useState<number[]>([]);
  const [invitedSeatProfiles, setInvitedSeatProfiles] = useState<
    Record<number, ResolvedUserProfileRecord>
  >({});
  const [emptySeatActionTarget, setEmptySeatActionTarget] = useState<number | null>(null);
  const [inviteMicSeatTarget, setInviteMicSeatTarget] = useState<number | null>(null);
  const occupiedSeat = userExtraSeat ?? HOST_SEAT_ID;
  const peerUserName = room.hostName || displayUserPlainName;
  const peerUserAvatar = room.hostAvatar || displayUserSeatAvatar;
  const [isBossMode, setIsBossMode] = useState<boolean>(() => {
    if (typeof room.isBossMode === 'boolean') return room.isBossMode;
    return safeStorageGet(`waki_room_boss_${room.id}`) !== '0';
  });
  const [isLocalFullRoomCheck, setIsLocalFullRoomCheck] = useState<boolean>(() => {
    return safeStorageGet(`waki_room_local_full_${room.id}`) !== '0';
  });
  const [isRoomSoundOn, setIsRoomSoundOn] = useState<boolean>(true);
  const [activeUaeStageEvent, setActiveUaeStageEvent] = useState<UaeGiftStageEvent | null>(null);
  const [selectedRecipientSeats, setSelectedRecipientSeats] = useState<number[]>([HOST_SEAT_ID]);
  const [seatHearts, setSeatHearts] = useState<Record<number, number>>({});
  const [chatTab, setChatTab] = useState<'all' | 'chat'>('all');
  const [isMicOn, setIsMicOn] = useState(true);
  const [showChatInput, setShowChatInput] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [showGiftSheet, setShowGiftSheet] = useState(false);
  const [showGameCenter, setShowGameCenter] = useState(false);
  const [showFruitParty, setShowFruitParty] = useState(false);
  const [showBasicTools, setShowBasicTools] = useState(false);
  const [showRoomContribution, setShowRoomContribution] = useState(false);
  const [showRoomInformation, setShowRoomInformation] = useState(false);
  const [roomMeta, setRoomMeta] = useState<PersistedRoomMeta>(() =>
    loadPersistedRoomMeta(
      room,
      room.title || `${displayUserPlainName}'s Live Room`,
      activeProfile
    )
  );
  const [isBgmPlaying, setIsBgmPlaying] = useState(false);
  const [bgmTrackIndex, setBgmTrackIndex] = useState(0);
  const [customBgmTracks, setCustomBgmTracks] = useState<CustomBgmTrack[]>([]);
  const [activeCustomTrackId, setActiveCustomTrackId] = useState<string | null>(null);
  const customBgmAudioRef = useRef<HTMLAudioElement | null>(null);
  const [bgmVolume, setBgmVolume] = useState(0.45);
  const [roomMode, setRoomMode] = useState<'party8' | 'boss9' | 'lounge'>(() => {
    const bossOn =
      typeof room.isBossMode === 'boolean'
        ? room.isBossMode
        : safeStorageGet(`waki_room_boss_${room.id}`) !== '0';
    return bossOn ? 'boss9' : 'party8';
  });
  const [roomSeatCount, setRoomSeatCount] = useState<RoomSeatCountOption>(() => {
    if (safeStorageGet(`waki_room_4x2_default_applied_${room.id}`) !== '1') {
      return 8;
    }
    const rawSeatCount = safeStorageGet(`waki_room_seat_count_${room.id}`);
    const candidate =
      room.seatCount ??
      (rawSeatCount ? Number(rawSeatCount) : undefined) ??
      room.seats?.length;
    return candidate === 10 || candidate === 12 || candidate === 15 || candidate === 18
      ? candidate
      : 8;
  });
  const prevRoomPropSeatCountRef = useRef<number | undefined>(room.seatCount);
  const [roomThemeId, setRoomThemeId] = useState<RoomStageThemeId>(() => {
    const candidate = (room.roomThemeId ||
      safeStorageGet(`waki_room_theme_${room.id}`)) as RoomStageThemeId | null;
    return candidate && ROOM_STAGE_THEMES.some((t) => t.id === candidate)
      ? candidate
      : 'disco_default';
  });
  const [customRoomBgUrl, setCustomRoomBgUrl] = useState<string | null>(() => {
    return safeStorageGet(`waki_room_custom_bg_${room.id}`) || null;
  });
  const [lockedSeats, setLockedSeats] = useState<number[]>([]);
  const [isPrivateRoom, setIsPrivateRoom] = useState<boolean>(() => {
    return safeStorageGet(`waki_room_private_${room.id}`) === '1';
  });
  const [roomPassword, setRoomPassword] = useState<string>(() => {
    return safeStorageGet(`waki_room_pin_${room.id}`) || '9501';
  });
  const [counterScope, setCounterScope] = useState<'All' | 'Host' | 'Mics'>('All');
  const [isCounterEnabled, setIsCounterEnabled] = useState<boolean>(true);
  const [isPublicScreenOn, setIsPublicScreenOn] = useState<boolean>(true);
  const [roomCustomTitle, setRoomCustomTitle] = useState<string>(() =>
    loadPersistedRoomMeta(
      room,
      room.title || `${displayUserPlainName}'s Live Room`,
      activeProfile
    ).roomName
  );
  const [roomCustomAnnouncement, setRoomCustomAnnouncement] = useState<string>(
    'Official announcement: APP advocates civilized chatting and making friends. If the room name, cover, content, and comments contain vulgarity, temptation, and politics, etc., you will be punished; beware of fraudulent behavior such as depositing value on behalf of you, protect property safety, and avoid losses; inspectors conduct 24-hour online inspections'
  );
  const activeRoomTheme =
    ROOM_STAGE_THEMES.find((t) => t.id === roomThemeId) || ROOM_STAGE_THEMES[0];

  // Ensure rooms migrate once to the spacious 8-seat (2x4) layout without blocking future Seat Management changes
  useEffect(() => {
    if (safeStorageGet(`waki_room_4x2_default_applied_${room.id}`) !== '1') {
      safeStorageSet(`waki_room_4x2_default_applied_${room.id}`, '1');
      safeStorageSet(`waki_room_seat_count_${room.id}`, '8');
      setRoomSeatCount(8);
      prevRoomPropSeatCountRef.current = room.seatCount;
      const isRoomHost =
        Boolean(activeProfile.uid) &&
        (room.hostUid === activeProfile.uid || room.id === `room-user-${activeProfile.uid}`);
      if (isRoomHost && room.seatCount !== 8) {
        syncRealLiveRoomMeta(room.id, { seatCount: 8 }, activeProfile);
      }
    }
  }, [room.id]);

  // Reconcile live Cloud Firestore room updates (seatCount, roomThemeId, isBossMode, title) in real time
  useEffect(() => {
    const nextSeats = room.seatCount;
    if (
      nextSeats !== prevRoomPropSeatCountRef.current &&
      (nextSeats === 8 || nextSeats === 10 || nextSeats === 12 || nextSeats === 15 || nextSeats === 18)
    ) {
      prevRoomPropSeatCountRef.current = nextSeats;
      setRoomSeatCount((prev) => (prev === nextSeats ? prev : nextSeats));
    }
    if (room.roomThemeId && ROOM_STAGE_THEMES.some((t) => t.id === room.roomThemeId)) {
      setRoomThemeId((prev) => (prev === room.roomThemeId ? prev : room.roomThemeId!));
    }
    if (typeof room.isBossMode === 'boolean') {
      setIsBossMode((prev) => (prev === room.isBossMode ? prev : room.isBossMode!));
      setRoomMode(room.isBossMode ? 'boss9' : 'party8');
    }
    if (room.title) {
      setRoomCustomTitle((prev) => (prev === room.title ? prev : room.title));
    }
    setShowPowerExitMenu(false);
  }, [room.id, room.seatCount, room.roomThemeId, room.isBossMode, room.title]);

  const realMinimizedDpUrl =
    (roomMeta.coverUrl && roomMeta.coverUrl !== ASSETS.ROOM_CHANDELIER_4K
      ? roomMeta.coverUrl
      : '') ||
    customRoomBgUrl ||
    room.coverUrl ||
    room.hostAvatar ||
    roomMeta.coverUrl ||
    activeProfile.avatar ||
    ASSETS.ROOM_CHANDELIER_4K;

  const handleAnimatedMinimize = () => {
    if (isClosing) return;
    setShowPowerExitMenu(false);
    setIsClosing(true);
    const snapshot: MinimizedRoomSnapshot = {
      room: {
        ...room,
        title: roomCustomTitle || room.title,
        coverUrl: realMinimizedDpUrl,
        roomIdCode: roomMeta.roomIdCode,
      },
      dpUrl: realMinimizedDpUrl,
      title: roomCustomTitle || room.title,
      roomIdCode: roomMeta.roomIdCode,
      hostName: room.hostName || displayUserPlainName,
    };
    window.setTimeout(() => {
      onMinimize(snapshot);
    }, 210);
  };

  const handleShareRoom = () => {
    playUIClick('tap');
    setShowPowerExitMenu(false);
    const shareTitle = roomCustomTitle || room.title;
    const shareUrl = typeof window !== 'undefined' ? window.location.href : '';
    const shareText = `🎙️ Join "${shareTitle}" (ID:${roomMeta.roomIdCode}) live room! ${shareUrl}`.trim();
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(shareText).catch(() => {});
    }
    triggerToast(`🔗 Room ID:${roomMeta.roomIdCode} link copied!`);
  };

  // Sync Real Uploaded Song Playback (<audio>)
  useEffect(() => {
    const audioEl = customBgmAudioRef.current;
    if (!audioEl) return;
    const selectedCustom = customBgmTracks.find((t) => t.id === activeCustomTrackId) || null;
    if (!selectedCustom) {
      audioEl.pause();
      return;
    }
    if (audioEl.src !== selectedCustom.url) {
      audioEl.src = selectedCustom.url;
    }
    audioEl.volume = isRoomSoundOn ? Math.max(0, Math.min(1, bgmVolume)) : 0;
    if (isBgmPlaying && isRoomSoundOn) {
      audioEl.play().catch(() => {});
    } else {
      audioEl.pause();
    }
  }, [activeCustomTrackId, customBgmTracks, isBgmPlaying, isRoomSoundOn, bgmVolume]);

  // Built-in Synth Loop (only when no custom uploaded song is active)
  useEffect(() => {
    if (!isBgmPlaying || !isRoomSoundOn || activeCustomTrackId !== null) return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    let ctx: AudioContext | null = null;
    let step = 0;
    const track = BGM_TRACKS[bgmTrackIndex] || BGM_TRACKS[0];
    const stepMs = Math.round((60 / track.bpm) * 1000);

    try {
      ctx = new AudioCtx();
    } catch {
      return;
    }

    const playNoteStep = () => {
      if (!ctx) return;
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      const now = ctx.currentTime;
      const freq = track.notes[step % track.notes.length];
      step += 1;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      const peak = Math.max(0.005, Math.min(0.08, bgmVolume * 0.075));
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(peak, now + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + stepMs / 1000);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + stepMs / 1000 + 0.04);
    };

    playNoteStep();
    const timer = window.setInterval(playNoteStep, stepMs);
    return () => {
      window.clearInterval(timer);
      if (ctx) {
        ctx.close().catch(() => {});
      }
    };
  }, [isBgmPlaying, isRoomSoundOn, bgmTrackIndex, bgmVolume, activeCustomTrackId]);

  const [activeCombo, setActiveCombo] = useState<ActiveComboState | null>(null);
  const [peerCombo, setPeerCombo] = useState<ActiveComboState | null>(null);
  const [flyingGifts, setFlyingGifts] = useState<FlyingGiftProjectile[]>([]);
  const [seatComboBursts, setSeatComboBursts] = useState<Record<number, SeatComboBurstState>>({});
  const [giftEffectOption, setGiftEffectOption] = useState<GiftSendingEffectOption>(1);
  const [isToolbarHoldingCombo, setIsToolbarHoldingCombo] = useState(false);
  const giftEffectOptionRef = useRef<GiftSendingEffectOption>(1);
  const activeComboRef = useRef<ActiveComboState | null>(null);
  const selectedRecipientSeatsRef = useRef<number[]>([HOST_SEAT_ID]);
  const isComboHoldActiveRef = useRef<boolean>(false);
  const comboTimerRef = useRef<number | null>(null);
  const comboDissolveTimerRef = useRef<number | null>(null);
  const peerComboTimerRef = useRef<number | null>(null);
  const peerComboDissolveTimerRef = useRef<number | null>(null);
  const peerSyncDelayRef = useRef<number | null>(null);
  const toolbarHoldDelayRef = useRef<number | null>(null);
  const toolbarHoldRafRef = useRef<number | null>(null);
  const toolbarDidHoldRef = useRef<boolean>(false);
  const flyingGiftCleanupTimerRef = useRef<number | null>(null);
  const seatBurstCleanupTimerRef = useRef<number | null>(null);
  const pendingGiftStorageTimerRef = useRef<number | null>(null);
  const pendingGiftPersistenceRef = useRef<{
    totalCoinsSpent: number;
    recipientMap: Record<
      string,
      {
        recipientUid: string;
        recipientName: string;
        recipientAvatar: string;
        giftId: string;
        giftName: string;
        giftPrice: number;
        quantity: number;
        senderName: string;
      }
    >;
  }>({ totalCoinsSpent: 0, recipientMap: {} });
  const seatCoordsCacheRef = useRef<Record<number, { x: number; y: number }>>({});
  const roomContainerRef = useRef<HTMLDivElement | null>(null);
  const senderAvatarRef = useRef<HTMLDivElement | null>(null);
  const comboBannerGiftRef = useRef<HTMLDivElement | null>(null);
  const peerBannerGiftRef = useRef<HTMLDivElement | null>(null);
  const bezierStreamRef = useRef<BezierGiftStreamHandle | null>(null);
  const seatAvatarRefs = useRef<Record<number, HTMLDivElement | null>>({});
  const [showRoomRocketModal, setShowRoomRocketModal] = useState<boolean>(false);
  const [rocketSyncTick, setRocketSyncTick] = useState<number>(0);
  const [activeRocketShowEvent, setActiveRocketShowEvent] =
    useState<RealRocketLaunchBroadcastEvent | null>(null);
  const [stageDrawEvent, setStageDrawEvent] =
    useState<RealRocketLaunchBroadcastEvent | null>(null);
  const bannerScheduleTimerRef = useRef<number | null>(null);
  const [toastBanner, setToastBanner] = useState<string | null>(null);
  const [showRoomMissions, setShowRoomMissions] = useState<boolean>(false);
  const [showRoomSvipCenter, setShowRoomSvipCenter] = useState<boolean>(false);

  // Selected Seat User Profile Bottom Sheet Target (100% Real Data via RoomSeatProfileSheet)
  const [selectedSeatProfile, setSelectedSeatProfile] = useState<SeatProfileTargetState | null>(null);
  const [profileSyncTick, setProfileSyncTick] = useState(0);

  useEffect(() => {
    const onProfilesChanged = () => setProfileSyncTick((t) => t + 1);
    window.addEventListener('waki-user-profiles-updated', onProfilesChanged);
    window.addEventListener('global-user-profile-synced', onProfilesChanged);
    window.addEventListener('waki-real-backpack-updated', onProfilesChanged);
    window.addEventListener('yamistar-real-shop-updated', onProfilesChanged);
    return () => {
      window.removeEventListener('waki-user-profiles-updated', onProfilesChanged);
      window.removeEventListener('global-user-profile-synced', onProfilesChanged);
      window.removeEventListener('waki-real-backpack-updated', onProfilesChanged);
      window.removeEventListener('yamistar-real-shop-updated', onProfilesChanged);
    };
  }, []);

  // Live 100% Real-Data Room Rocket Sync, 2:00 AM Nightly Reset & Cross-Room Launch Broadcast Listener
  useEffect(() => {
    const activateBroadcastForRoom = (ev: RealRocketLaunchBroadcastEvent) => {
      if (giftEffectOptionRef.current === 3) return;
      const elapsed = Date.now() - ev.launchedAtMs;
      if (elapsed >= ROCKET_LAUNCH_SHOW_DURATION_MS + ALL_ROOMS_BANNER_DURATION_MS) {
        return;
      }

      if (bannerScheduleTimerRef.current) {
        window.clearTimeout(bannerScheduleTimerRef.current);
        bannerScheduleTimerRef.current = null;
      }

      if (ev.roomId === room.id && elapsed < ROCKET_LAUNCH_SHOW_DURATION_MS - 350) {
        // Inside the launching room -> close sheets so full-screen rocket launch fills 100% of screen!
        setShowRoomRocketModal(false);
        setShowGiftSheet(false);
        setActiveRocketShowEvent(ev);
      } else {
        setActiveRocketShowEvent(null);
      }
    };

    // Immediately sync any in-flight rocket broadcast when entering/switching rooms
    const existingBroadcast = getActiveRocketBroadcastEvent();
    if (existingBroadcast) {
      activateBroadcastForRoom(existingBroadcast);
    } else {
      setActiveRocketShowEvent(null);
    }

    const onRocketBroadcast = (e: Event) => {
      const customEv = e as CustomEvent<RealRocketLaunchBroadcastEvent>;
      if (!customEv.detail) return;
      setRocketSyncTick((t) => t + 1);
      activateBroadcastForRoom(customEv.detail);
    };

    const onRocketUpdated = () => setRocketSyncTick((t) => t + 1);
    window.addEventListener('waki-room-rocket-updated', onRocketUpdated);
    window.addEventListener('waki-rocket-launch-broadcast', onRocketBroadcast);

    let rocketResetRafId = 0;
    let lastRocketFrameMs = 0;
    let lastRocketCheckMs = performance.now();
    const checkRocketResetTick = (now: number) => {
      if (shouldRenderFrame60Fps(lastRocketFrameMs, now)) {
        lastRocketFrameMs = now;
        if (now - lastRocketCheckMs >= 1000) {
          lastRocketCheckMs = now;
          const { didResetFor2Am } = getRoomRocketState(room.id, new Date());
          if (didResetFor2Am) {
            setRocketSyncTick((t) => t + 1);
            setToastBanner('🕑 2:00 AM Auto-Reset: Room Rocket restarted from Lv.1 (0 XP)!');
            window.setTimeout(() => setToastBanner(null), 2800);
          }
        }
      }
      rocketResetRafId = window.requestAnimationFrame(checkRocketResetTick);
    };
    rocketResetRafId = window.requestAnimationFrame(checkRocketResetTick);
    return () => {
      if (bannerScheduleTimerRef.current) {
        window.clearTimeout(bannerScheduleTimerRef.current);
        bannerScheduleTimerRef.current = null;
      }
      window.removeEventListener('waki-room-rocket-updated', onRocketUpdated);
      window.removeEventListener('waki-rocket-launch-broadcast', onRocketBroadcast);
      if (rocketResetRafId) {
        window.cancelAnimationFrame(rocketResetRafId);
      }
    };
  }, [room.id]);

  const liveRocketState = React.useMemo(
    () => getRoomRocketState(room.id).state,
    [room.id, rocketSyncTick]
  );
  const liveRocketPercent = getRoomRocketActivePercent(liveRocketState);
  const [roomMissions, setRoomMissions] = useState<
    {
      id: string;
      title: string;
      icon: string;
      rewardCoins: number;
      completed: boolean;
    }[]
  >([
    { id: 'room_gift', title: 'Send 1 Gift in Room', icon: '🎁', rewardCoins: 2500, completed: false },
    { id: 'room_chest', title: 'Claim Golden Money Tree (4208)', icon: '🌳', rewardCoins: 4208, completed: false },
    { id: 'room_rocket', title: 'Boost 4K Space Rocket', icon: '🚀', rewardCoins: 5000, completed: false },
  ]);

  const handleCompleteRoomMission = (missionId: string) => {
    const targetMission = roomMissions.find((m) => m.id === missionId);
    if (!targetMission) return;

    setRoomMissions((prev) =>
      prev.map((m) => (m.id === missionId ? { ...m, completed: true } : m))
    );

    onAddCoins(targetMission.rewardCoins);
  };

  const [extraMessages, setExtraMessages] = useState<
    { id: number; sender: string; text: string }[]
  >([]);

  const formatSeatLabel = (seatNum: number) => {
    if (seatNum === HOST_SEAT_ID) return 'Host';
    if (seatNum === BOSS_SEAT_ID) return 'BOSS';
    return `No.${seatNum}`;
  };

  // Resolve real Host profile & real occupied speaker seats (1..roomSeatCount) from userProfileStore
  const hostResolvedProfile = React.useMemo(
    () =>
      resolveFullUserProfile({
        uid: room.hostUid,
        name: room.hostName || displayUserPlainName,
        avatar: room.hostAvatar || displayUserSeatAvatar,
        activeRoomId: room.id,
        currentUser: activeProfile,
      }),
    [room.hostUid, room.hostName, room.hostAvatar, room.id, displayUserPlainName, displayUserSeatAvatar, activeProfile, profileSyncTick]
  );

  const isSelfRoomHost = Boolean(
    hostResolvedProfile.isSelf ||
      (activeProfile.uid &&
        (room.hostUid === activeProfile.uid || room.id === `room-user-${activeProfile.uid}`))
  );

  const realOccupiedRoomSeats = React.useMemo(() => {
    const map: Record<number, ReturnType<typeof resolveFullUserProfile>> = {};
    for (let idx = 0; idx < roomSeatCount; idx++) {
      const seatNumber = idx + 1;
      if (vacatedLocalSeats.includes(seatNumber)) continue;
      if (invitedSeatProfiles[seatNumber]) {
        map[seatNumber] = invitedSeatProfiles[seatNumber];
        continue;
      }
      const seatObj = room.seats[idx];
      if (seatObj && seatObj.avatar && seatObj.name !== room.hostName) {
        map[seatNumber] = resolveFullUserProfile({
          uid: seatObj.uid,
          name: seatObj.name,
          avatar: seatObj.avatar,
          activeRoomId: room.id,
          currentUser: activeProfile,
        });
      } else if (isLocalFullRoomCheck && userExtraSeat !== seatNumber) {
        const localPreset =
          LOCAL_ROOM_CHECK_MEMBERS[(seatNumber - 1) % LOCAL_ROOM_CHECK_MEMBERS.length];
        map[seatNumber] = buildLocalSeatProfileRecord(localPreset, room.id);
      }
    }
    return map;
  }, [
    room.seats,
    room.hostName,
    room.id,
    activeProfile,
    profileSyncTick,
    roomSeatCount,
    isLocalFullRoomCheck,
    userExtraSeat,
    vacatedLocalSeats,
    invitedSeatProfiles,
  ]);

  const localBossProfile = React.useMemo<ResolvedUserProfileRecord | null>(() => {
    if (!isBossMode || vacatedLocalSeats.includes(BOSS_SEAT_ID)) return null;
    if (invitedSeatProfiles[BOSS_SEAT_ID]) return invitedSeatProfiles[BOSS_SEAT_ID];
    if (isLocalFullRoomCheck && userExtraSeat !== BOSS_SEAT_ID) {
      return buildLocalSeatProfileRecord(LOCAL_BOSS_SEAT_PRESET, room.id);
    }
    return null;
  }, [isBossMode, isLocalFullRoomCheck, userExtraSeat, room.id, vacatedLocalSeats, invitedSeatProfiles]);

  const isHostSeatOccupied =
    userExtraSeat === HOST_SEAT_ID ||
    (!vacatedLocalSeats.includes(HOST_SEAT_ID) &&
      (Boolean(invitedSeatProfiles[HOST_SEAT_ID]) ||
        (isSelfRoomHost ? userExtraSeat === null && Boolean(room.hostAvatar || isLocalFullRoomCheck) : Boolean(room.hostAvatar)) ||
        (!isSelfRoomHost && isLocalFullRoomCheck)));

  const isSeatCurrentlyOccupied = (seatNum: number): boolean => {
    if (seatNum === HOST_SEAT_ID) {
      return isHostSeatOccupied;
    }
    if (seatNum === BOSS_SEAT_ID) {
      return Boolean(
        isBossMode &&
          !vacatedLocalSeats.includes(BOSS_SEAT_ID) &&
          (userExtraSeat === BOSS_SEAT_ID || localBossProfile)
      );
    }
    if (seatNum >= 1 && seatNum <= roomSeatCount) {
      return userExtraSeat === seatNum || Boolean(realOccupiedRoomSeats[seatNum]);
    }
    return false;
  };

  // Dynamic list of occupied stage seats available in Gift Panel
  const seatedMicUsers: SeatedMicUser[] = [
    ...(isHostSeatOccupied
      ? [
          {
            seatNumber: HOST_SEAT_ID,
            seatLabel: 'Host',
            name:
              userExtraSeat === HOST_SEAT_ID
                ? displayUserPlainName
                : invitedSeatProfiles[HOST_SEAT_ID]?.nickname || hostResolvedProfile.nickname,
            avatar:
              userExtraSeat === HOST_SEAT_ID
                ? displayUserSeatAvatar
                : invitedSeatProfiles[HOST_SEAT_ID]?.avatar || hostResolvedProfile.avatar,
            isHost: true,
            isSelf:
              userExtraSeat === HOST_SEAT_ID ||
              (isSelfRoomHost && userExtraSeat === null && !vacatedLocalSeats.includes(HOST_SEAT_ID)),
          },
        ]
      : []),
    ...(isBossMode && !vacatedLocalSeats.includes(BOSS_SEAT_ID) && (userExtraSeat === BOSS_SEAT_ID || Boolean(localBossProfile))
      ? [
          {
            seatNumber: BOSS_SEAT_ID,
            seatLabel: 'BOSS',
            name: userExtraSeat === BOSS_SEAT_ID ? displayUserPlainName : localBossProfile!.nickname,
            avatar: userExtraSeat === BOSS_SEAT_ID ? displayUserSeatAvatar : localBossProfile!.avatar,
            isHost: false,
            isSelf: userExtraSeat === BOSS_SEAT_ID,
          },
        ]
      : []),
    ...Array.from({ length: roomSeatCount }).flatMap((_, idx) => {
      const seatNumber = idx + 1;
      if (userExtraSeat === seatNumber) {
        return [
          {
            seatNumber,
            seatLabel: `No.${seatNumber}`,
            name: displayUserPlainName,
            avatar: displayUserSeatAvatar,
            isHost: false,
            isSelf: true,
          },
        ];
      }
      const speaker = realOccupiedRoomSeats[seatNumber];
      if (speaker) {
        return [
          {
            seatNumber,
            seatLabel: `No.${seatNumber}`,
            name: speaker.nickname,
            avatar: speaker.avatar,
            isHost: false,
            isSelf: speaker.isSelf,
          },
        ];
      }
      return [];
    }),
  ];

  const flushPendingGiftPersistence = () => {
    if (pendingGiftStorageTimerRef.current) {
      window.clearTimeout(pendingGiftStorageTimerRef.current);
      pendingGiftStorageTimerRef.current = null;
    }
    const pending = pendingGiftPersistenceRef.current;
    const entries = Object.values(pending.recipientMap);
    if (pending.totalCoinsSpent > 0) {
      const coinsToFlush = pending.totalCoinsSpent;
      pending.totalCoinsSpent = 0;
      recordRealRankingGift({
        coinsSpent: coinsToFlush,
        room,
        recipients: entries.map((e) => ({
          uid: e.recipientUid,
          name: e.recipientName,
          avatar: e.recipientAvatar,
        })),
      });
    }
    if (entries.length > 0) {
      pending.recipientMap = {};
      entries.forEach((entry) => {
        recordRealGiftReceived(entry);
      });
    }
  };

  const queueBatchedGiftPersistence = (
    coinsSpent: number,
    recipients: { uid: string; name: string; avatar: string }[],
    gift: GiftItemData,
    quantity: number
  ) => {
    const pending = pendingGiftPersistenceRef.current;
    pending.totalCoinsSpent += coinsSpent;
    for (let i = 0; i < recipients.length; i++) {
      const r = recipients[i];
      const key = `${r.uid}::${gift.id}`;
      const existing = pending.recipientMap[key];
      if (existing) {
        existing.quantity += quantity;
      } else {
        pending.recipientMap[key] = {
          recipientUid: r.uid,
          recipientName: r.name,
          recipientAvatar: r.avatar,
          giftId: gift.id,
          giftName: gift.name,
          giftPrice: gift.price,
          quantity,
          senderName: displayUserPlainName,
        };
      }
    }
    if (pendingGiftStorageTimerRef.current) {
      window.clearTimeout(pendingGiftStorageTimerRef.current);
    }
    pendingGiftStorageTimerRef.current = window.setTimeout(() => {
      flushPendingGiftPersistence();
    }, 360);
  };

  const clearAllComboTimers = () => {
    if (comboTimerRef.current) {
      window.clearTimeout(comboTimerRef.current);
      comboTimerRef.current = null;
    }
    if (comboDissolveTimerRef.current) {
      window.clearTimeout(comboDissolveTimerRef.current);
      comboDissolveTimerRef.current = null;
    }
    if (peerComboTimerRef.current) {
      window.clearTimeout(peerComboTimerRef.current);
      peerComboTimerRef.current = null;
    }
    if (peerComboDissolveTimerRef.current) {
      window.clearTimeout(peerComboDissolveTimerRef.current);
      peerComboDissolveTimerRef.current = null;
    }
    if (peerSyncDelayRef.current) {
      window.clearTimeout(peerSyncDelayRef.current);
      peerSyncDelayRef.current = null;
    }
    if (toolbarHoldDelayRef.current) {
      window.clearTimeout(toolbarHoldDelayRef.current);
      toolbarHoldDelayRef.current = null;
    }
    if (toolbarHoldRafRef.current !== null) {
      window.cancelAnimationFrame(toolbarHoldRafRef.current);
      toolbarHoldRafRef.current = null;
    }
    if (flyingGiftCleanupTimerRef.current) {
      window.clearTimeout(flyingGiftCleanupTimerRef.current);
      flyingGiftCleanupTimerRef.current = null;
    }
    if (seatBurstCleanupTimerRef.current) {
      window.clearTimeout(seatBurstCleanupTimerRef.current);
      seatBurstCleanupTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      flushPendingGiftPersistence();
      clearAllComboTimers();
    };
  }, []);

  useEffect(() => {
    seatCoordsCacheRef.current = {};
    // If BOSS mode is turned off while user was seated on BOSS throne, move user to Host throne
    if (!isBossMode && userExtraSeat === BOSS_SEAT_ID) {
      setUserExtraSeat(HOST_SEAT_ID);
      return;
    }
    if (
      userExtraSeat !== null &&
      userExtraSeat < HOST_SEAT_ID &&
      userExtraSeat > roomSeatCount
    ) {
      setUserExtraSeat(HOST_SEAT_ID);
      return;
    }
    const nextSeats =
      userExtraSeat !== null && isSeatCurrentlyOccupied(userExtraSeat)
        ? [userExtraSeat]
        : isSeatCurrentlyOccupied(HOST_SEAT_ID)
        ? [HOST_SEAT_ID]
        : seatedMicUsers.length > 0
        ? [seatedMicUsers[0].seatNumber]
        : [];
    selectedRecipientSeatsRef.current = nextSeats;
    setSelectedRecipientSeats(nextSeats);
  }, [occupiedSeat, userExtraSeat, isBossMode, roomSeatCount]);

  useEffect(() => {
    activeComboRef.current = activeCombo;
  }, [activeCombo]);

  useEffect(() => {
    selectedRecipientSeatsRef.current = selectedRecipientSeats;
  }, [selectedRecipientSeats]);

  const handleCloseGiftSheet = () => {
    isComboHoldActiveRef.current = false;
    setIsToolbarHoldingCombo(false);
    flushPendingGiftPersistence();
    clearAllComboTimers();
    setShowGiftSheet(false);
    activeComboRef.current = null;
    setActiveCombo(null);
    setPeerCombo(null);
    setSeatComboBursts({});
  };

  const resetComboAutoHideTimer = () => {
    if (comboTimerRef.current) {
      window.clearTimeout(comboTimerRef.current);
      comboTimerRef.current = null;
    }
    if (comboDissolveTimerRef.current) {
      window.clearTimeout(comboDissolveTimerRef.current);
      comboDissolveTimerRef.current = null;
    }
    if (isComboHoldActiveRef.current) {
      return;
    }
    comboDissolveTimerRef.current = window.setTimeout(() => {
      setActiveCombo((prev) => (prev ? { ...prev, isDissolving: true } : null));
    }, 2200);
    comboTimerRef.current = window.setTimeout(() => {
      flushPendingGiftPersistence();
      activeComboRef.current = null;
      setActiveCombo(null);
      setSeatComboBursts({});
      setShowGiftSheet(false);
    }, 2500);
  };

  const resetPeerComboAutoHideTimer = () => {
    if (peerComboTimerRef.current) {
      window.clearTimeout(peerComboTimerRef.current);
      peerComboTimerRef.current = null;
    }
    if (peerComboDissolveTimerRef.current) {
      window.clearTimeout(peerComboDissolveTimerRef.current);
      peerComboDissolveTimerRef.current = null;
    }
    if (isComboHoldActiveRef.current) {
      return;
    }
    peerComboDissolveTimerRef.current = window.setTimeout(() => {
      setPeerCombo((prev) => (prev ? { ...prev, isDissolving: true } : null));
    }, 2200);
    peerComboTimerRef.current = window.setTimeout(() => {
      setPeerCombo(null);
    }, 2500);
  };

  const handleSetComboHoldActive = (isHolding: boolean) => {
    isComboHoldActiveRef.current = isHolding;
    if (isHolding) {
      if (comboTimerRef.current) window.clearTimeout(comboTimerRef.current);
      if (comboDissolveTimerRef.current) window.clearTimeout(comboDissolveTimerRef.current);
      if (peerComboTimerRef.current) window.clearTimeout(peerComboTimerRef.current);
      if (peerComboDissolveTimerRef.current) window.clearTimeout(peerComboDissolveTimerRef.current);
    } else {
      if (activeComboRef.current) resetComboAutoHideTimer();
      if (peerCombo) resetPeerComboAutoHideTimer();
    }
  };

  const resolveCachedSeatCenter = (seatNum: number, containerEl: HTMLDivElement | null) => {
    if (containerEl) {
      const targetEl = seatAvatarRefs.current[seatNum];
      if (targetEl) {
        const containerRect = containerEl.getBoundingClientRect();
        const targetRect = targetEl.getBoundingClientRect();
        if (targetRect.width > 0 && targetRect.height > 0) {
          const measured = {
            x: Math.round(targetRect.left - containerRect.left + targetRect.width / 2),
            y: Math.round(targetRect.top - containerRect.top + targetRect.height / 2),
          };
          seatCoordsCacheRef.current[seatNum] = measured;
          return measured;
        }
      }
    }
    const cached = seatCoordsCacheRef.current[seatNum];
    if (cached) return cached;
    const cols =
      roomSeatCount === 18 || roomSeatCount === 12
        ? 6
        : roomSeatCount === 15 || roomSeatCount === 10
        ? 5
        : 4;
    const fallbackX =
      seatNum === HOST_SEAT_ID
        ? isBossMode
          ? 138
          : 184
        : seatNum === BOSS_SEAT_ID
        ? 226
        : 38 + ((seatNum - 1) % cols) * Math.round(330 / cols);
    const fallbackY =
      seatNum === HOST_SEAT_ID || seatNum === BOSS_SEAT_ID
        ? 126
        : 206 + Math.floor((seatNum - 1) / cols) * 74;
    return { x: fallbackX, y: fallbackY };
  };

  const spawnFlyingGiftsForSeats = (
    giftId: string,
    targetSeatNums: number[],
    sourceBanner: 'self' | 'peer' = 'self',
    nextComboCount = 1,
    stepMultiplier = 1
  ) => {
    const occupiedTargets = targetSeatNums.filter((sNum) => isSeatCurrentlyOccupied(sNum));
    if (occupiedTargets.length === 0) return;

    const now = performance.now();
    const containerEl = roomContainerRef.current;

    // Launch cleanly from just ABOVE the horizontal center of the Combo Banner ("bainer se upar se gift nikal ke sidha set p jaye")
    const containerRect = containerEl ? containerEl.getBoundingClientRect() : null;
    const bannerGiftEl =
      sourceBanner === 'peer' ? peerBannerGiftRef.current : comboBannerGiftRef.current;
    const bannerPillEl = bannerGiftEl?.closest('[data-combo-banner-pill="1"]') as HTMLElement | null;

    let originX = 148;
    let originY = containerRect
      ? Math.round(containerRect.height - (sourceBanner === 'peer' && activeComboRef.current ? 322 : 270))
      : sourceBanner === 'peer' && activeComboRef.current
      ? 426
      : 478;

    if (bannerPillEl && containerRect) {
      const pillRect = bannerPillEl.getBoundingClientRect();
      if (pillRect.width > 0 && pillRect.height > 0) {
        originX = Math.round(pillRect.left - containerRect.left + pillRect.width / 2);
        originY = Math.round(pillRect.top - containerRect.top - 18);
      }
    } else if (bannerGiftEl && containerRect) {
      const giftRect = bannerGiftEl.getBoundingClientRect();
      if (giftRect.width > 0 && giftRect.height > 0) {
        originX = Math.round(giftRect.left - containerRect.left - 34);
        originY = Math.round(giftRect.top - containerRect.top - 22);
      }
    }

    const projectileSenderAvatar =
      sourceBanner === 'peer'
        ? peerUserAvatar
        : activeProfile.avatar || displayUserSeatAvatar;

    const updatedBursts: Record<number, SeatComboBurstState> = {};

    const newProjectiles: FlyingGiftProjectile[] = [];
    let maxDelayMs = 0;
    const burstCount = stepMultiplier > 1 ? Math.min(stepMultiplier, 4) : 1;

    const resolvedSeats = occupiedTargets.map((targetSeatNum) => ({
      targetSeatNum,
      coords: resolveCachedSeatCenter(targetSeatNum, containerEl),
    }));
    const isMultiAllTarget = resolvedSeats.length > 1;
    const containerCenterX = containerRect ? Math.round(containerRect.width / 2) : 185;
    // Compute the mid-stage pivot right below the lowest seat row (inside the upper chat gap)
    let lowestSeatBottomY = resolveCachedSeatCenter(roomSeatCount, containerEl).y;
    for (let i = 0; i < resolvedSeats.length; i++) {
      if (resolvedSeats[i].coords.y > lowestSeatBottomY) {
        lowestSeatBottomY = resolvedSeats[i].coords.y;
      }
    }
    const redCirclePivotY = Math.round(
      Math.min(
        originY - 56,
        Math.max(lowestSeatBottomY + 54, originY - 125)
      )
    );

    resolvedSeats.forEach(({ targetSeatNum, coords }, idx) => {
      updatedBursts[targetSeatNum] = {
        seatNumber: targetSeatNum,
        giftId,
        comboCount: nextComboCount,
        stepMultiplier,
        senderAvatar: projectileSenderAvatar,
        recipientAvatar: resolveSeatRealTarget(targetSeatNum).avatar,
        hitKey: now + idx + Math.random(),
        x: coords.x,
        y: coords.y,
      };
    });

    for (let b = 0; b < burstCount; b++) {
      resolvedSeats.forEach(({ targetSeatNum, coords }, idx) => {
        const { x: endX, y: endY } = coords;
        const startX = isMultiAllTarget ? containerCenterX : originX;
        const startY = originY;
        const horizontalSpan = Math.abs(endX - startX);
        const arcLift = -Math.round(Math.max(44, Math.min(76, 40 + horizontalSpan * 0.2)));
        const delayMs = (b * resolvedSeats.length + idx) * 85;
        if (delayMs > maxDelayMs) maxDelayMs = delayMs;
        newProjectiles.push({
          id: now + Math.random() + b * 100 + idx,
          giftId,
          targetSeatNum,
          isAllSpread: isMultiAllTarget,
          hubX: containerCenterX,
          startX,
          startY,
          endX,
          endY,
          arcLift,
          apexY: redCirclePivotY,
          multiplier: stepMultiplier > 1 ? stepMultiplier : nextComboCount > 1 ? nextComboCount : undefined,
          option: giftEffectOptionRef.current,
          spawnedAt: now,
          delayMs: 0,
          senderAvatar: projectileSenderAvatar,
        });
      });
    }

    if (bezierStreamRef.current) {
      bezierStreamRef.current.enqueue(newProjectiles);
    } else {
      setFlyingGifts((prev) => {
        const activeOnly = prev.filter(
          (item) => !item.spawnedAt || now - item.spawnedAt - (item.delayMs || 0) < 1800
        );
        return [...activeOnly.slice(-120), ...newProjectiles];
      });

      if (flyingGiftCleanupTimerRef.current) {
        window.clearTimeout(flyingGiftCleanupTimerRef.current);
      }
      flyingGiftCleanupTimerRef.current = window.setTimeout(() => {
        setFlyingGifts([]);
        flyingGiftCleanupTimerRef.current = null;
      }, maxDelayMs + 1850);
    }

    setSeatComboBursts((prev) =>
      sourceBanner === 'self'
        ? updatedBursts
        : {
            ...prev,
            ...updatedBursts,
          }
    );

    if (seatBurstCleanupTimerRef.current) {
      window.clearTimeout(seatBurstCleanupTimerRef.current);
    }
    seatBurstCleanupTimerRef.current = window.setTimeout(() => {
      if (!isComboHoldActiveRef.current) {
        setSeatComboBursts({});
      }
      seatBurstCleanupTimerRef.current = null;
    }, 2500);
  };

  const triggerToast = (msg: string) => {
    setToastBanner(msg);
    setTimeout(() => setToastBanner(null), 2400);
  };

  const applyRealRocketGiftContribution = (coinsSpent: number): boolean => {
    if (coinsSpent <= 0) return false;
    const res = recordRealRoomRocketGift({
      room: {
        id: room.id,
        title: roomCustomTitle || room.title,
        hostName: room.hostName,
        hostAvatar: room.hostAvatar,
      },
      senderProfile: activeProfile,
      coinsSpent,
    });
    setRocketSyncTick((t) => t + 1);
    if (res.launchedLevels.length > 0) {
      const highestLv = res.launchedLevels[res.launchedLevels.length - 1];
      // Immediately clear combo holds, gift panel, and rocket sheet so 100% full-screen Rocket Launch is unobstructed
      isComboHoldActiveRef.current = false;
      setIsToolbarHoldingCombo(false);
      clearAllComboTimers();
      setShowRoomRocketModal(false);
      setShowGiftSheet(false);
      activeComboRef.current = null;
      setActiveCombo(null);
      setPeerCombo(null);
      bezierStreamRef.current?.clear();
      setFlyingGifts([]);
      setSeatComboBursts({});

      handleCompleteRoomMission('room_rocket');
      if (res.userRewardCoinsEarned > 0) {
        onAddCoins(res.userRewardCoinsEarned);
      }
      const top1Winner = res.state.winnersByLevel[highestLv]?.find((w) => w.role === 'top1') || null;
      const launchEv = emitLocalAndCloudRocketLaunch({
        room: {
          id: room.id,
          title: roomCustomTitle || room.title,
        },
        launcherProfile: activeProfile,
        rocketLevel: highestLv,
        top1Profile: top1Winner
          ? {
              uid: top1Winner.uid,
              name: top1Winner.name,
              avatar: top1Winner.avatar,
            }
          : null,
      });
      setActiveRocketShowEvent(launchEv);
      triggerToast(
        `🚀 Rocket Lv.${highestLv} Launched!${
          res.userRewardCoinsEarned > 0
            ? ` +${res.userRewardCoinsEarned.toLocaleString()} Bonus Coins!`
            : ''
        }`
      );
      return true;
    }
    return false;
  };

  const triggerPeerComboHit = (
    referenceGift?: GiftItemData,
    stepJump = 1,
    resetFromStart = false
  ) => {
    const peerGift =
      referenceGift ||
      peerCombo?.gift ||
      REBATE_PAGES[0][1] ||
      REBATE_PAGES[0][0];
    const qtyPerHit = peerCombo?.quantityPerHit || 1;
    const prevPeerCount = peerCombo?.count || 0;
    const nextPeerCount = resetFromStart
      ? 1
      : stepJump > 1
      ? prevPeerCount < stepJump
        ? stepJump
        : prevPeerCount + stepJump
      : prevPeerCount + 1;
    const peerCost = peerGift.price * qtyPerHit;
    const coinRewardPerHit =
      peerGift.badgeType === 'rebate-coin'
        ? Math.max(1, Math.round(peerGift.price * 0.1)) * qtyPerHit
        : 0;

    setSeatHearts((prev) => ({
      ...prev,
      [occupiedSeat]: (prev[occupiedSeat] || 0) + peerCost,
    }));

    spawnFlyingGiftsForSeats(peerGift.id, [occupiedSeat], 'peer', nextPeerCount, stepJump);

    setPeerCombo((prev) => {
      const nextCount = resetFromStart
        ? 1
        : stepJump > 1
        ? prev
          ? prev.count < stepJump
            ? stepJump
            : prev.count + stepJump
          : stepJump
        : prev
        ? prev.count + 1
        : 1;
      const nextTotalCoins = resetFromStart
        ? coinRewardPerHit
        : prev
        ? (prev.totalCoins ?? coinRewardPerHit) + coinRewardPerHit
        : coinRewardPerHit;
      return {
        gift: peerGift,
        count: nextCount,
        quantityPerHit: qtyPerHit,
        recipientLabel: `${displayUserPlainName} (${formatSeatLabel(occupiedSeat)})`,
        burstKey: Date.now() + Math.random(),
        totalCoins: nextTotalCoins,
        isDissolving: false,
      };
    });

    resetPeerComboAutoHideTimer();
  };

  const resolveSeatRealTarget = (seatNum: number) => {
    if (userExtraSeat === seatNum) {
      return {
        uid: activeProfile.uid,
        name: displayUserPlainName,
        avatar: displayUserSeatAvatar,
      };
    }
    if (seatNum === HOST_SEAT_ID) {
      return {
        uid: hostResolvedProfile.uid,
        name: hostResolvedProfile.nickname,
        avatar: hostResolvedProfile.avatar,
      };
    }
    if (seatNum === BOSS_SEAT_ID && localBossProfile) {
      return {
        uid: localBossProfile.uid,
        name: localBossProfile.nickname,
        avatar: localBossProfile.avatar,
      };
    }
    if (seatNum >= 1 && seatNum <= roomSeatCount) {
      const speaker = realOccupiedRoomSeats[seatNum];
      if (speaker) {
        return {
          uid: speaker.uid,
          name: speaker.nickname,
          avatar: speaker.avatar,
        };
      }
    }
    return {
      uid: hostResolvedProfile.uid,
      name: hostResolvedProfile.nickname,
      avatar: hostResolvedProfile.avatar,
    };
  };

  const openSeatUserProfileCard = (seatNum: number) => {
    playUIClick('toggle');
    const seatTarget = resolveSeatRealTarget(seatNum);
    setSelectedSeatProfile({
      seatNumber: seatNum,
      uid: seatTarget.uid,
      name: seatTarget.name,
      avatar: seatTarget.avatar,
    });
  };

  const handleLeaveMicrophone = (seatNum: number) => {
    playUIClick('toggle');
    seatCoordsCacheRef.current = {};
    setVacatedLocalSeats((prev) => (prev.includes(seatNum) ? prev : [...prev, seatNum]));
    setInvitedSeatProfiles((prev) => {
      if (!prev[seatNum]) return prev;
      const next = { ...prev };
      delete next[seatNum];
      return next;
    });
    if (userExtraSeat === seatNum) {
      setUserExtraSeat(null);
    }
    setSelectedSeatProfile(null);
    triggerToast(`🎙️ Left ${formatSeatLabel(seatNum)} microphone`);
  };

  const handleSeatSelfOnTarget = (seatNum: number) => {
    if (seatNum >= 1 && seatNum <= roomSeatCount && lockedSeats.includes(seatNum)) {
      if (!isSelfRoomHost) {
        playUIClick('tap');
        triggerToast(`🔒 Seat No.${seatNum} is locked`);
        return;
      }
      setLockedSeats((prev) => prev.filter((s) => s !== seatNum));
    }
    playUIClick('nav');
    seatCoordsCacheRef.current = {};
    setVacatedLocalSeats((prev) => {
      const cleaned = prev.filter((s) => s !== seatNum);
      if (isSelfRoomHost && seatNum !== HOST_SEAT_ID && !cleaned.includes(HOST_SEAT_ID)) {
        return [...cleaned, HOST_SEAT_ID];
      }
      return cleaned;
    });
    setInvitedSeatProfiles((prev) => {
      if (!prev[seatNum]) return prev;
      const next = { ...prev };
      delete next[seatNum];
      return next;
    });
    setUserExtraSeat(seatNum);
    setEmptySeatActionTarget(null);
    triggerToast(
      seatNum === HOST_SEAT_ID
        ? '👑 Seated on Host Throne'
        : seatNum === BOSS_SEAT_ID
        ? '👑 Seated on BOSS Throne'
        : `🎙️ Seated on No.${seatNum}`
    );
  };

  const handleSeatClick = (seatNum: number) => {
    if (!canFireRoomTap(`seat-${seatNum}`, 220)) return;
    if (isSeatCurrentlyOccupied(seatNum)) {
      openSeatUserProfileCard(seatNum);
      return;
    }
    // Empty seat -> open Screenshot 2 white action sheet (Invite / Mic Locked / Get on mic / Cancel)
    playUIClick('toggle');
    setEmptySeatActionTarget(seatNum);
  };

  const handleSendGiftItem = (
    gift: GiftItemData,
    quantity: number,
    _comboCount = 1,
    targetSeats?: number[]
  ): boolean => {
    const rawCandidateSeats =
      targetSeats && targetSeats.length > 0
        ? targetSeats
        : selectedRecipientSeatsRef.current.length > 0
        ? selectedRecipientSeatsRef.current
        : seatedMicUsers.map((u) => u.seatNumber);

    const occupiedCandidateSeats = Array.from(
      new Set(rawCandidateSeats.filter((sNum) => isSeatCurrentlyOccupied(sNum)))
    );
    const seatsToGift =
      occupiedCandidateSeats.length > 0
        ? occupiedCandidateSeats
        : seatedMicUsers.map((u) => u.seatNumber);

    if (seatsToGift.length === 0) {
      triggerToast('🎙️ No occupied mic seats to send gift!');
      return false;
    }

    selectedRecipientSeatsRef.current = seatsToGift;

    const totalCost = gift.price * quantity * seatsToGift.length;
    if (userCoins > 0 && totalCost > 0) {
      onSpendCoins(Math.min(userCoins, totalCost));
    }

    const recipientTargets = seatsToGift.map((sNum) => resolveSeatRealTarget(sNum));
    queueBatchedGiftPersistence(totalCost, recipientTargets, gift, quantity);

    setSeatHearts((prev) => {
      const next = { ...prev };
      seatsToGift.forEach((sNum) => {
        next[sNum] = (next[sNum] || 0) + gift.price * quantity;
      });
      return next;
    });

    const didLaunchRocket = totalCost > 0 ? applyRealRocketGiftContribution(totalCost) : false;
    if (didLaunchRocket) {
      flushPendingGiftPersistence();
      onGiftSent?.();
      return true;
    }

    const stepMult = quantity > 1 ? quantity : 1;
    const coinRewardPerHit =
      gift.badgeType === 'rebate-coin'
        ? Math.max(1, Math.round(gift.price * 0.1)) * stepMult * seatsToGift.length
        : 0;
    const luckyWinBonus = Math.max(1000, gift.price * stepMult * 2);

    const prevSnap = activeComboRef.current;
    const isSameGiftSnap = Boolean(prevSnap && prevSnap.gift.id === gift.id);
    const optimisticNextCount = isSameGiftSnap
      ? (prevSnap!.count || 0) + (quantity > 1 ? quantity : 1)
      : quantity;

    spawnFlyingGiftsForSeats(gift.id, seatsToGift, 'self', optimisticNextCount, quantity);

    const recipientLabelText =
      seatsToGift.length > 1
        ? `All mics ${seatsToGift.length} people`
        : `${recipientTargets[0].name} (${formatSeatLabel(seatsToGift[0])})`;

    if (isUaeGiftId(gift.id)) {
      setActiveUaeStageEvent({
        eventId: `uae-${gift.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        giftId: gift.id,
        giftName: gift.name,
        senderName: activeProfile.nickname || displayUserPlainName,
        senderAvatar: activeProfile.avatar || ASSETS.SEAT3_BOY_AVATAR,
        recipientLabel: recipientLabelText,
        startedAtMs: Date.now(),
      });
    }

    setActiveCombo((prev) => {
      const isSameGift = prev && prev.gift.id === gift.id;
      const nextCount = isSameGift ? prev.count + (quantity > 1 ? quantity : 1) : quantity;
      const nextTotalCoins = isSameGift
        ? (prev.totalCoins ?? coinRewardPerHit) + coinRewardPerHit
        : coinRewardPerHit;
      const nextState: ActiveComboState = {
        gift,
        count: nextCount,
        quantityPerHit: quantity,
        recipientLabel: recipientLabelText,
        burstKey: Date.now() + Math.random(),
        totalCoins: nextTotalCoins,
        lastStepMultiplier: stepMult,
        luckyWonCoins: isSameGift ? (prev.luckyWonCoins || 0) + luckyWinBonus : luckyWinBonus,
        isDissolving: false,
      };
      activeComboRef.current = nextState;
      return nextState;
    });

    resetComboAutoHideTimer();
    onGiftSent?.();
    return true;
  };

  const handleTriggerComboHit = (stepJump = 1, resetFromStart = false) => {
    const currentCombo = activeComboRef.current;
    const activeGift = currentCombo?.gift || REBATE_PAGES[0][0];
    const baseQty = currentCombo?.quantityPerHit || 1;
    const prevCount = currentCombo?.count || 0;
    const nextComboCount = resetFromStart
      ? 1
      : stepJump > 1
      ? prevCount < stepJump
        ? stepJump
        : prevCount + stepJump
      : prevCount + (baseQty > 1 ? baseQty : 1);
    const deltaUnits = Math.max(1, resetFromStart ? 1 : nextComboCount - prevCount);

    const rawComboSeats =
      selectedRecipientSeatsRef.current.length > 0
        ? selectedRecipientSeatsRef.current
        : seatedMicUsers.map((u) => u.seatNumber);
    const occupiedComboSeats = Array.from(
      new Set(rawComboSeats.filter((sNum) => isSeatCurrentlyOccupied(sNum)))
    );
    const seatsToGift =
      occupiedComboSeats.length > 0
        ? occupiedComboSeats
        : seatedMicUsers.map((u) => u.seatNumber);

    if (seatsToGift.length === 0) {
      return;
    }

    const totalCost = activeGift.price * deltaUnits * seatsToGift.length;
    if (userCoins > 0 && totalCost > 0) {
      onSpendCoins(Math.min(userCoins, totalCost));
    }

    const recipientTargets = seatsToGift.map((sNum) => resolveSeatRealTarget(sNum));
    queueBatchedGiftPersistence(totalCost, recipientTargets, activeGift, deltaUnits);

    setSeatHearts((prev) => {
      const next = { ...prev };
      seatsToGift.forEach((sNum) => {
        next[sNum] = (next[sNum] || 0) + activeGift.price * deltaUnits;
      });
      return next;
    });

    const didLaunchRocket = totalCost > 0 ? applyRealRocketGiftContribution(totalCost) : false;
    if (didLaunchRocket) {
      flushPendingGiftPersistence();
      return;
    }

    const coinRewardPerHit =
      activeGift.badgeType === 'rebate-coin'
        ? Math.max(1, Math.round(activeGift.price * 0.1)) * deltaUnits * seatsToGift.length
        : 0;
    const luckyWinBonus = Math.max(1000, activeGift.price * deltaUnits * 2);

    spawnFlyingGiftsForSeats(activeGift.id, seatsToGift, 'self', nextComboCount, deltaUnits);

    const recipientLabelText =
      seatsToGift.length > 1
        ? `All mics ${seatsToGift.length} people`
        : `${recipientTargets[0].name} (${formatSeatLabel(seatsToGift[0])})`;

    if (isUaeGiftId(activeGift.id)) {
      const activeGiftId = activeGift.id;
      setActiveUaeStageEvent((prev) => {
        if (prev && prev.giftId === activeGiftId) {
          return prev;
        }
        return {
          eventId: `uae-${activeGiftId}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          giftId: activeGiftId,
          giftName: activeGift.name,
          senderName: activeProfile.nickname || displayUserPlainName,
          senderAvatar: activeProfile.avatar || ASSETS.SEAT3_BOY_AVATAR,
          recipientLabel: recipientLabelText,
          startedAtMs: Date.now(),
        };
      });
    }

    setActiveCombo((prev) => {
      const computedCount = resetFromStart
        ? 1
        : stepJump > 1
        ? prev
          ? prev.count < stepJump
            ? stepJump
            : prev.count + stepJump
          : stepJump
        : prev
        ? prev.count + (baseQty > 1 ? baseQty : 1)
        : 1;
      const nextTotalCoins = resetFromStart
        ? coinRewardPerHit
        : prev
        ? (prev.totalCoins ?? coinRewardPerHit) + coinRewardPerHit
        : coinRewardPerHit;
      const nextState: ActiveComboState = {
        gift: activeGift,
        count: computedCount,
        quantityPerHit: baseQty,
        recipientLabel: recipientLabelText,
        burstKey: Date.now() + Math.random(),
        totalCoins: nextTotalCoins,
        lastStepMultiplier: stepJump > 1 ? stepJump : baseQty > 1 ? baseQty : prev?.lastStepMultiplier || 1,
        luckyWonCoins: resetFromStart
          ? luckyWinBonus
          : prev
          ? (prev.luckyWonCoins || 0) + luckyWinBonus
          : luckyWinBonus,
        isDissolving: false,
      };
      activeComboRef.current = nextState;
      return nextState;
    });

    resetComboAutoHideTimer();
  };

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    setExtraMessages((prev) => [
      ...prev.slice(-45),
      {
        id: Date.now(),
        sender: displayUserPlainName,
        text: chatInput.trim(),
      },
    ]);
    setChatInput('');
    setShowChatInput(false);
  };

  const renderHeartScorePill = (count: number, seatNum?: number) => {
    const isCompact = roomSeatCount >= 12 && seatNum !== undefined && seatNum < HOST_SEAT_ID;
    const hiddenByScope =
      !isCounterEnabled ||
      (counterScope === 'Host' && seatNum !== undefined && seatNum < HOST_SEAT_ID) ||
      (counterScope === 'Mics' && seatNum !== undefined && seatNum >= HOST_SEAT_ID);
    if (hiddenByScope) {
      return <div className={isCompact ? 'mt-0.5 h-[12px]' : 'mt-0.5 h-[14px]'} />;
    }
    return (
      <div
        className={`mt-0.5 rounded-full bg-black/38 border border-white/18 inline-flex items-center justify-center gap-0.5 leading-none shadow-[0_1px_4px_rgba(0,0,0,0.35)] ${
          isCompact ? 'h-[12px] min-w-[28px] px-1.5' : 'h-[14px] min-w-[34px] px-2'
        }`}
      >
        <svg className={isCompact ? 'w-[7.5px] h-[7.5px] shrink-0' : 'w-[8.5px] h-[8.5px] shrink-0'} viewBox="0 0 24 24" fill="none">
          <defs>
            <linearGradient id="seatHeartPink4K" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FF85C0" />
              <stop offset="100%" stopColor="#EC4899" />
            </linearGradient>
          </defs>
          <path
            d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
            fill="url(#seatHeartPink4K)"
          />
        </svg>
        <span className={`${isCompact ? 'text-[8.5px]' : 'text-[9.5px]'} font-medium text-white tabular-nums leading-none`}>
          {count}
        </span>
      </div>
    );
  };

  return (
    <div
      className={`absolute inset-0 z-50 flex items-center justify-center bg-[#0A0B2E] active-room-backdrop ${
        isClosing ? 'is-closing' : ''
      }`}
      onClick={handleAnimatedClose}
    >
      {/* Hidden Real Audio Element for User-Uploaded BGM Songs */}
      <audio ref={customBgmAudioRef} loop preload="auto" className="hidden" />

      {/* Full-Height Room Viewport Container (100% covers mobile frame & bottom tab bar without clipping) */}
      <div
        ref={roomContainerRef}
        className={`gpu-accelerate w-full h-full relative flex flex-col justify-between text-white overflow-hidden select-none active-room-modal-fade-zoom ${
          isClosing ? 'is-closing' : ''
        }`}
        onClick={(e) => e.stopPropagation()}
        style={
          {
            contain: 'layout style',
            backgroundColor: activeRoomTheme.baseBg,
            '--room-modal-origin-x': modalOrigin?.x || '50%',
            '--room-modal-origin-y': modalOrigin?.y || '58%',
          } as React.CSSProperties
        }
      >
        {/* ================= SEAMLESS STAGE GRADIENT OR CUSTOM UPLOADED PHOTO WALLPAPER ================= */}
        <div
          className="absolute inset-0 pointer-events-none z-0 overflow-hidden"
          style={{
            background:
              !customRoomBgUrl && activeRoomTheme.stageBackgroundGradient
                ? activeRoomTheme.stageBackgroundGradient
                : activeRoomTheme.baseBg,
          }}
        >
          {customRoomBgUrl ? (
            <>
              <img
                src={customRoomBgUrl}
                alt="Custom Room Wallpaper"
                className="w-full h-full object-cover select-none"
              />
              <div className="absolute inset-0 bg-gradient-to-b from-black/35 via-black/22 to-black/60" />
            </>
          ) : activeRoomTheme.hideStagePhoto ? null : (
            <div className="absolute top-0 left-0 right-0 h-[42.5%] overflow-hidden">
              <img
                src={ASSETS.ROOM_DISCO_STAGE_4K}
                alt="Stage Background"
                referrerPolicy="no-referrer"
                style={{ filter: activeRoomTheme.imageFilter }}
                className="w-full h-full object-cover object-bottom select-none"
              />
              <div
                className="absolute inset-0"
                style={{
                  background: activeRoomTheme.overlayGradient,
                }}
              />
            </div>
          )}
        </div>

        {/* Real Logged-In User Entry Animation Overlay (Renders behind seats & room controls so seats and buttons stay visible) */}
        {entryZoomKey && giftEffectOption !== 3 && (
          <RoomEntryZoomOverlay
            key={entryZoomKey}
            userProfile={activeProfile}
            roomTitle={room.title}
            isSoundEnabled={isRoomSoundOn}
            layerMode="room-background"
            avatarFrameNode={
              <ProfileAvatarFrameRenderer userProfile={activeProfile} size="lg" />
            }
            onComplete={handleClearEntryZoom}
          />
        )}

        {/* Toast Notification */}
        {toastBanner && (
          <div className="absolute top-14 left-1/2 -translate-x-1/2 z-50 bg-black/85 border border-[#FFD600] text-[#FFD600] px-3.5 py-1.5 rounded-full text-xs font-bold shadow-lg whitespace-nowrap">
            {toastBanner}
          </div>
        )}


        {/* Interactive Room Missions & Prizes Popup Card */}
        {showRoomMissions && (
          <div
            className="absolute inset-x-3 top-[78px] z-50 rounded-2xl p-3 border border-[#FFE082] shadow-[0_14px_34px_rgba(0,0,0,0.65)] text-white"
            style={{
              background:
                'linear-gradient(180deg, rgba(22,26,74,0.97) 0%, rgba(11,14,48,0.98) 100%)',
            }}
          >
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-1.5">
                <span className="text-sm">🏆</span>
                <span className="text-xs font-black text-[#FFE066] tracking-wide">
                  Room Ranking &amp; Missions
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowRoomMissions(false)}
                className="w-6 h-6 rounded-full bg-white/10 text-white/80 text-xs font-bold flex items-center justify-center"
              >
                ✕
              </button>
            </div>
            <div className="space-y-1.5">
              {roomMissions.map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-white/8 border border-white/10"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-base shrink-0">{m.icon}</span>
                    <div className="min-w-0">
                      <div className="text-[11px] font-bold text-white truncate">{m.title}</div>
                      <div className="text-[9.5px] font-bold text-[#FFD54F] tabular-nums">
                        🪙 +{m.rewardCoins.toLocaleString()} Coins
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCompleteRoomMission(m.id)}
                    className={`px-2.5 py-1 rounded-full text-[10px] font-black shrink-0 active:scale-95 transition-transform ${
                      m.completed
                        ? 'bg-emerald-500/25 border border-emerald-300/60 text-emerald-200'
                        : 'bg-gradient-to-r from-[#FFEE55] to-[#F59E0B] text-[#3B1503] shadow-xs'
                    }`}
                  >
                    {m.completed ? '✓ Replay Win' : 'Claim Prize'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}


        {/* PHASE 1: FULL-SCREEN GOLDEN ROCKET FLEET LAUNCH SHOW WITH REAL DP & ROCKET AUDIO */}
        {activeRocketShowEvent && giftEffectOption !== 3 && (
          <RocketLaunchShowOverlay
            key={activeRocketShowEvent.eventId}
            event={activeRocketShowEvent}
            isSoundEnabled={isRoomSoundOn}
            onLiftoffComplete={(completedEv) => {
              setActiveRocketShowEvent((prev) =>
                prev?.eventId === completedEv.eventId ? null : prev
              );
              setStageDrawEvent(completedEv);
            }}
          />
        )}

        {/* ================= 2ND PHOTO REWARD DRAW MODAL ("Stage X of APP Rocket Reached! Draw now") ================= */}
        {stageDrawEvent && (
          <RoomRocketStageDrawModal
            isOpen={!!stageDrawEvent}
            event={stageDrawEvent}
            userCoins={userCoins}
            onClose={() => setStageDrawEvent(null)}
            onClaimReward={(claimedCoins, title) => {
              onAddCoins(claimedCoins);
              triggerToast(`🎉 Won +${claimedCoins.toLocaleString()} Lucky Coins (${title})!`);
            }}
          />
        )}

        {/* FULL-SCREEN BEHANCE UAE NATIONAL DAY SVGA/VIDEO GIFT STAGE + EXACT AUDIO */}
        {activeUaeStageEvent && giftEffectOption !== 3 && (
          <UaeGiftStageOverlay
            key={activeUaeStageEvent.eventId}
            event={activeUaeStageEvent}
            isSoundEnabled={isRoomSoundOn}
            onComplete={(completedId) => {
              setActiveUaeStageEvent((prev) =>
                prev?.eventId === completedId ? null : prev
              );
            }}
          />
        )}

        {/* ================= 1. TOP HEADER ROW (RESPONSIVE & SAFE-AREA PROTECTED) ================= */}
        <div className="relative z-[39] pt-[max(8px,env(safe-area-inset-top))] px-2 sm:px-3 flex items-center justify-between gap-1.5 shrink-0">
          {/* Left Room Capsule: Tappable Room DP + Room Name + ID:10207182 (Opens 1:1 Room information) + Winged Pink Heart */}
          <div className="h-[38px] min-w-0 max-w-[calc(100%-96px)] rounded-full bg-[#1C204B]/65 backdrop-blur-md pl-1 pr-1.5 flex items-center border border-white/10 shadow-sm">
            <button
              type="button"
              onClick={() => {
                playUIClick('nav');
                setShowRoomInformation(true);
              }}
              aria-label="Room information"
              className="flex items-center min-w-0 text-left active:scale-95 transition-transform focus:outline-none cursor-pointer"
            >
              <img
                src={roomMeta.coverUrl || ASSETS.ROOM_CHANDELIER_4K}
                alt="Room Cover"
                referrerPolicy="no-referrer"
                className="w-[32px] h-[32px] rounded-[8px] object-cover shrink-0"
              />
              <div className="min-w-0 ml-1.5 sm:ml-2">
                <div className="text-[12px] font-semibold text-white leading-tight whitespace-nowrap flex items-center gap-1 max-w-[92px] min-[375px]:max-w-[128px] sm:max-w-[180px] truncate">
                  <span className="truncate">{roomCustomTitle}</span>
                  {isPrivateRoom && (
                    <span className="text-[9px] text-[#FACC15] shrink-0" title={`Private PIN: ${roomPassword}`}>
                      🔒
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1 mt-0.5">
                  <svg className="w-[12px] h-[13px] shrink-0" viewBox="0 0 16 18" fill="none">
                    <path d="M4 3.5L6.5 1.2L8 3L9.5 1.2L12 3.5H4Z" fill="#FACC15" />
                    <path
                      d="M2.5 4.2H13.5V9.8C13.5 13.2 8 16.5 8 16.5C8 16.5 2.5 13.2 2.5 9.8V4.2Z"
                      fill="#10B981"
                      stroke="#FDE68A"
                      strokeWidth="1.2"
                    />
                    <rect x="5.2" y="6.5" width="1.4" height="5.2" rx="0.5" fill="#FFFFFF" />
                    <rect x="7.3" y="6.5" width="1.4" height="5.2" rx="0.5" fill="#FFFFFF" />
                    <rect x="9.4" y="6.5" width="1.4" height="5.2" rx="0.5" fill="#FFFFFF" />
                  </svg>
                  <span className="text-[10px] text-white/80 tabular-nums leading-none truncate">
                    ID:{roomMeta.roomIdCode}
                  </span>
                </div>
              </div>
            </button>

            {/* 4K Silver-Winged Crowned Pink Crystal Heart Badge */}
            <button
              type="button"
              onClick={() => setShowRoomSvipCenter(true)}
              aria-label="Room Noble Crest"
              className="ml-1.5 sm:ml-4 relative w-[32px] sm:w-[34px] h-[27px] flex items-center justify-center shrink-0 active:scale-95 transition-transform"
            >
              <svg viewBox="0 0 44 34" className="w-full h-full overflow-visible drop-shadow-[0_2px_5px_rgba(244,114,182,0.5)]">
                <defs>
                  <linearGradient id="wingSilver4K" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#FFFFFF" />
                    <stop offset="60%" stopColor="#E2E8F0" />
                    <stop offset="100%" stopColor="#CBD5E1" />
                  </linearGradient>
                  <radialGradient id="heartGemPink4K" cx="0.4" cy="0.35" r="0.65">
                    <stop offset="0%" stopColor="#FFE4F3" />
                    <stop offset="55%" stopColor="#F472B6" />
                    <stop offset="100%" stopColor="#D946EF" />
                  </radialGradient>
                </defs>
                <path
                  d="M12,17 C4,10 1,15 4,20 C2,22 6,25 13,23 Z"
                  fill="url(#wingSilver4K)"
                  stroke="#CBD5E1"
                  strokeWidth="0.6"
                />
                <path
                  d="M32,17 C40,10 43,15 40,20 C42,22 38,25 31,23 Z"
                  fill="url(#wingSilver4K)"
                  stroke="#CBD5E1"
                  strokeWidth="0.6"
                />
                <path
                  d="M16.5,9.2 L19,4.5 L22,7.8 L25,4.5 L27.5,9.2 Z"
                  fill="url(#wingSilver4K)"
                  stroke="#CBD5E1"
                  strokeWidth="0.5"
                />
                <circle cx="22" cy="7.2" r="1" fill="#EC4899" />
                <circle
                  cx="22"
                  cy="18.8"
                  r="9.8"
                  fill="url(#wingSilver4K)"
                  stroke="#FFFFFF"
                  strokeWidth="0.9"
                />
                <circle cx="22" cy="18.8" r="7.5" fill="url(#heartGemPink4K)" />
                <path
                  d="M22,22.2 C22,22.2 18.4,19.4 19.1,17.1 C19.6,15.6 21.2,15.9 22,17.2 C22.8,15.9 24.4,15.6 24.9,17.1 C25.6,19.4 22,22.2 22,22.2 Z"
                  fill="#C026D3"
                />
              </svg>
            </button>
          </div>

          {/* Right 3 Crisp White Action Icons: Megaphone, Share Box-Arrow, Power Exit */}
          <div className="flex items-center gap-1.5 sm:gap-3 pr-0.5 shrink-0">
            {/* 1. Megaphone / Announcement Horn */}
            <button
              type="button"
              onClick={() => triggerToast('📢 Room Notice Broadcasted!')}
              aria-label="Room Announcement"
              className="w-[28px] h-[28px] flex items-center justify-center active:scale-90 transition-transform"
            >
              <svg className="w-[20px] h-[20px]" viewBox="0 0 24 24" fill="none">
                <path
                  d="M18 4L8 8.5H4.5C3.67 8.5 3 9.17 3 10V13C3 13.83 3.67 14.5 4.5 14.5H6L7.6 19.2C7.85 19.9 8.65 20.2 9.3 19.85C9.95 19.5 10.2 18.7 9.9 18L8.6 14.5L18 19V4Z"
                  fill="#FFFFFF"
                />
                <path
                  d="M20.2 9.2C21.2 10.6 21.2 12.4 20.2 13.8"
                  stroke="#FFFFFF"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            </button>

            {/* 2. Share Rounded Box with Outward Arrow */}
            <button
              type="button"
              onClick={handleShareRoom}
              aria-label="Share Room"
              className="w-[28px] h-[28px] flex items-center justify-center active:scale-90 transition-transform"
            >
              <svg className="w-[19px] h-[19px]" viewBox="0 0 24 24" fill="none">
                <path
                  d="M11 4H6.5C4.84 4 3.5 5.34 3.5 7V17.5C3.5 19.16 4.84 20.5 6.5 20.5H17C18.66 20.5 20 19.16 20 17.5V13"
                  stroke="#FFFFFF"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
                <path
                  d="M14.5 4H20.5V10M20 4.5L11.5 13"
                  stroke="#FFFFFF"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>

            {/* 3. Power / Exit Button (Opens 1:1 3-Option Exit / Minimize / Share Overlay) */}
            <button
              type="button"
              onClick={() => {
                playUIClick('toggle');
                setShowPowerExitMenu(true);
              }}
              aria-label="Room Exit, Minimize & Share Options"
              className="w-[28px] h-[28px] flex items-center justify-center active:scale-90 transition-transform cursor-pointer"
            >
              <svg className="w-[19px] h-[19px]" viewBox="0 0 24 24" fill="none">
                <path
                  d="M12 3V11.5M18.36 6.64A8.5 8.5 0 1 1 5.64 6.64"
                  stroke="#FFFFFF"
                  strokeWidth="2.3"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          </div>
        </div>

        {/* ================= 2. SECOND SUB-HEADER ROW (SPEAKER + TROPHY "No ranking yet" + "1 👤") ================= */}
        <div className="relative z-10 px-2.5 mt-1 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            {/* Speaker Volume Pill */}
            <button
              type="button"
              onClick={() => {
                setIsRoomSoundOn((prev) => !prev);
                triggerToast(isRoomSoundOn ? '🔇 Room Speaker Muted' : '🔊 Room Speaker On');
              }}
              aria-label="Toggle Room Speaker"
              className="w-[38px] h-[25px] rounded-full bg-[#242856]/75 border border-white/12 flex items-center justify-center active:scale-95 transition-transform"
            >
              <svg className="w-[15px] h-[15px]" viewBox="0 0 24 24" fill="none">
                <path d="M4 9.5V14.5H8L13.5 19V5L8 9.5H4Z" fill="#FFFFFF" />
                {isRoomSoundOn ? (
                  <path
                    d="M16.5 8.8C17.8 10.4 17.8 13.6 16.5 15.2M19.2 6.5C21.3 9.5 21.3 14.5 19.2 17.5"
                    stroke="#FFFFFF"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                ) : (
                  <path
                    d="M16.5 9.5L20.5 14.5M20.5 9.5L16.5 14.5"
                    stroke="#FF6B6B"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                )}
              </svg>
            </button>

            {/* Silver Trophy + "No ranking yet" Dark Capsule (Opens Contribution list of this room & Room leaderboard Sheet) */}
            <button
              type="button"
              onClick={() => {
                playUIClick('nav');
                setShowRoomContribution(true);
              }}
              aria-label="Contribution list of this room"
              className="h-[25px] pl-2 pr-3 rounded-full bg-[#181B3F]/85 border border-white/12 flex items-center gap-1.5 active:scale-95 transition-transform"
            >
              <svg className="w-[14px] h-[14px] shrink-0" viewBox="0 0 24 24" fill="none">
                <defs>
                  <linearGradient id="trophySilver4K" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#FFFFFF" />
                    <stop offset="50%" stopColor="#CBD5E1" />
                    <stop offset="100%" stopColor="#64748B" />
                  </linearGradient>
                </defs>
                <path
                  d="M7 4H17V9.5C17 12.26 14.76 14.5 12 14.5C9.24 14.5 7 12.26 7 9.5V4Z"
                  fill="url(#trophySilver4K)"
                />
                <path
                  d="M7 6H4.5C4.5 8.8 5.5 10.2 7 10.5M17 6H19.5C19.5 8.8 18.5 10.2 17 10.5M12 14.5V18.5M8.5 19H15.5"
                  stroke="#E2E8F0"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              </svg>
              <span className="text-[11.5px] text-white/95 font-normal whitespace-nowrap leading-none">
                No ranking yet
              </span>
            </button>
          </div>

          {/* Right Online Listener Pill ("👤") */}
          <button
            type="button"
            onClick={() =>
              triggerToast(`👥 ${Math.max(1, seatedMicUsers.length)} Seated / Online in Room`)
            }
            className="h-[25px] px-2.5 rounded-full bg-[#242856]/75 border border-white/12 flex items-center gap-1 text-white/90 text-[11px] active:scale-95 transition-transform"
          >
            <span className="tabular-nums font-medium">{Math.max(1, seatedMicUsers.length)}</span>
            <svg className="w-[13px] h-[13px]" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="8" r="4" fill="rgba(255,255,255,0.75)" />
              <path
                d="M5 19.5C5 16.2 8.1 14 12 14C15.9 14 19 16.2 19 19.5H5Z"
                fill="rgba(255,255,255,0.75)"
              />
            </svg>
          </button>
        </div>

        {/* ================= 3. 4K STAGE SEATS: BOSS TOGGLE + CENTERED SINGLE OR DUAL THRONES + 8-18 SOFA SEATS ================= */}
        <div
          className={`relative z-10 px-2 sm:px-3 pt-2 -mt-0.5 shrink-0 flex flex-col ${
            roomSeatCount === 8 ? 'gap-2.5' : 'gap-1.5'
          } ${
            roomSeatCount >= 15
              ? 'max-h-[48dvh] overflow-y-auto overscroll-y-contain no-scrollbar'
              : 'overflow-visible'
          }`}
        >
          {/* ROW A: BOSS Switch pinned top-left; Host Throne centers when BOSS is OFF, or aligns with No.2 & No.3 when BOSS is ON */}
          <div className="relative flex items-start justify-center min-h-[84px]">
            {/* Left BOSS Purple Toggle Switch */}
            <div className="absolute left-0 top-1.5 z-10 flex items-center justify-start gap-1">
              <span className="text-[10.5px] font-medium text-white tracking-wide">BOSS</span>
              <button
                type="button"
                role="switch"
                aria-checked={isBossMode}
                onClick={() => {
                  playUIClick('toggle');
                  const nextBoss = !isBossMode;
                  setIsBossMode(nextBoss);
                  setRoomMode(nextBoss ? 'boss9' : 'party8');
                  safeStorageSet(`waki_room_boss_${room.id}`, nextBoss ? '1' : '0');
                  syncRealLiveRoomMeta(room.id, { isBossMode: nextBoss }, activeProfile);
                  triggerToast(nextBoss ? '👑 BOSS Dual Throne Enabled' : '👑 Single Host Throne Centered');
                }}
                className={`w-[36px] h-[19px] rounded-full p-[2px] transition-colors duration-200 flex items-center shrink-0 cursor-pointer ${
                  isBossMode
                    ? 'bg-gradient-to-r from-[#AE48FF] to-[#C86BFF] justify-end shadow-[0_0_8px_rgba(174,72,255,0.55)]'
                    : 'bg-white/25 justify-start'
                }`}
              >
                <span className="w-[15px] h-[15px] rounded-full bg-white shadow-sm block" />
              </button>
            </div>

            {/* Center Throne Stage: Dead-center single Host when BOSS is OFF; aligned over center seats when BOSS is ON */}
            <div
              className={
                isBossMode
                  ? 'w-[calc(50%-4px)] mx-auto grid grid-cols-2 gap-x-2 items-start transition-all duration-300'
                  : 'w-full flex items-start justify-center transition-all duration-300'
              }
            >
              {/* Host Throne (HOST_SEAT_ID = 99 — Shows real Host DP + Real Equipped Frame) */}
              <button
                type="button"
                onClick={() => handleSeatClick(HOST_SEAT_ID)}
                className="flex flex-col items-center focus:outline-none active:scale-95 transition-transform cursor-pointer"
              >
                <div
                  ref={(el) => {
                    seatAvatarRefs.current[HOST_SEAT_ID] = el;
                  }}
                  className="relative w-[54px] h-[54px] flex items-center justify-center"
                >
                  {userExtraSeat === HOST_SEAT_ID ? (
                    <ProfileAvatarFrameRenderer userProfile={activeProfile} size="seat" />
                  ) : isHostSeatOccupied && invitedSeatProfiles[HOST_SEAT_ID] ? (
                    <ProfileAvatarFrameRenderer
                      userProfile={invitedSeatProfiles[HOST_SEAT_ID].userProfileForFrame}
                      size="seat"
                    />
                  ) : isHostSeatOccupied && isSelfRoomHost ? (
                    <ProfileAvatarFrameRenderer userProfile={activeProfile} size="seat" />
                  ) : isHostSeatOccupied && room.hostAvatar ? (
                    <ProfileAvatarFrameRenderer
                      userProfile={hostResolvedProfile.userProfileForFrame}
                      size="seat"
                    />
                  ) : (
                    <RoyalRedThroneSeat4K label="Host" />
                  )}
                </div>
                <span className="mt-0.5 text-[11px] font-medium text-white max-w-[82px] truncate leading-tight drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
                  {userExtraSeat === HOST_SEAT_ID
                    ? displayUserPlainName
                    : isHostSeatOccupied && invitedSeatProfiles[HOST_SEAT_ID]
                    ? invitedSeatProfiles[HOST_SEAT_ID].nickname
                    : isHostSeatOccupied && room.hostAvatar
                    ? hostResolvedProfile.nickname
                    : 'Host'}
                </span>
                {renderHeartScorePill(seatHearts[HOST_SEAT_ID] || 0, HOST_SEAT_ID)}
              </button>

              {/* BOSS Throne (BOSS_SEAT_ID = 100 — shown when BOSS toggle is ON) */}
              {isBossMode && (
                <button
                  type="button"
                  onClick={() => handleSeatClick(BOSS_SEAT_ID)}
                  className="flex flex-col items-center focus:outline-none active:scale-95 transition-transform cursor-pointer"
                >
                  <div
                    ref={(el) => {
                      seatAvatarRefs.current[BOSS_SEAT_ID] = el;
                    }}
                    className="relative w-[54px] h-[54px] flex items-center justify-center"
                  >
                    {userExtraSeat === BOSS_SEAT_ID ? (
                      <ProfileAvatarFrameRenderer userProfile={activeProfile} size="seat" />
                    ) : localBossProfile ? (
                      <ProfileAvatarFrameRenderer
                        userProfile={localBossProfile.userProfileForFrame}
                        size="seat"
                      />
                    ) : (
                      <RoyalRedThroneSeat4K label="BOSS" />
                    )}
                  </div>
                  <span className="mt-0.5 text-[11px] font-medium text-white max-w-[82px] truncate leading-tight drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
                    {userExtraSeat === BOSS_SEAT_ID
                      ? displayUserPlainName
                      : localBossProfile
                      ? localBossProfile.nickname
                      : 'BOSS'}
                  </span>
                  {renderHeartScorePill(seatHearts[BOSS_SEAT_ID] || 0, BOSS_SEAT_ID)}
                </button>
              )}
            </div>
          </div>

          {/* EXPANDABLE SPEAKER SEATS (8 / 10 / 12 / 15 / 18 SEATS ON STAGE) */}
          <div
            style={{ contain: 'layout style' }}
            className={
              roomSeatCount === 18
                ? 'gpu-accelerate grid grid-cols-6 gap-y-1 gap-x-1'
                : roomSeatCount === 15
                ? 'gpu-accelerate grid grid-cols-5 gap-y-1 gap-x-1.5'
                : roomSeatCount === 12
                ? 'gpu-accelerate grid grid-cols-6 gap-y-1.5 gap-x-1'
                : roomSeatCount === 10
                ? 'gpu-accelerate grid grid-cols-5 gap-y-1.5 gap-x-1.5'
                : 'gpu-accelerate grid grid-cols-4 gap-y-3 gap-x-3 sm:gap-x-4 px-2 sm:px-3'
            }
          >
            {Array.from({ length: roomSeatCount }).map((_, idx) => {
              const seatNumber = idx + 1;
              const isCurrentUserHere = userExtraSeat === seatNumber;
              const seatedSpeaker = realOccupiedRoomSeats[seatNumber];
              const isSeatLocked = lockedSeats.includes(seatNumber);
              const seatCharmCount =
                seatHearts[seatNumber] ??
                (seatedSpeaker ? room.seats[idx]?.charm || 0 : 0);

              const seatBoxClass =
                roomSeatCount === 18
                  ? 'w-[39px] h-[39px]'
                  : roomSeatCount === 15 || roomSeatCount === 12
                  ? 'w-[41px] h-[41px]'
                  : roomSeatCount === 10
                  ? 'w-[45px] h-[45px]'
                  : 'w-[52px] h-[52px]';

              const frameScaleClass =
                roomSeatCount === 18
                  ? 'scale-[0.74]'
                  : roomSeatCount === 15 || roomSeatCount === 12
                  ? 'scale-[0.78]'
                  : roomSeatCount === 10
                  ? 'scale-[0.86]'
                  : '';

              const labelSizeClass = roomSeatCount >= 12 ? 'text-[9.5px]' : 'text-[11px]';

              return (
                <button
                  key={seatNumber}
                  type="button"
                  onClick={() => handleSeatClick(seatNumber)}
                  className="flex flex-col items-center justify-start focus:outline-none active:scale-95 transition-transform cursor-pointer"
                >
                  <div
                    ref={(el) => {
                      seatAvatarRefs.current[seatNumber] = el;
                    }}
                    className={`relative ${seatBoxClass} flex items-center justify-center`}
                  >
                    {isCurrentUserHere ? (
                      <div className={frameScaleClass}>
                        <ProfileAvatarFrameRenderer userProfile={activeProfile} size="seat" />
                      </div>
                    ) : seatedSpeaker ? (
                      <div className={frameScaleClass}>
                        <ProfileAvatarFrameRenderer
                          userProfile={
                            seatedSpeaker.isSelf
                              ? activeProfile
                              : seatedSpeaker.userProfileForFrame
                          }
                          size="seat"
                        />
                      </div>
                    ) : (
                      <div className={`relative w-full h-full flex items-center justify-center ${frameScaleClass}`}>
                        <FrostedGlassSofaSeat4K />
                        {isSeatLocked && (
                          <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-black/75 border border-white/25 text-[9px] flex items-center justify-center">
                            🔒
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {isCurrentUserHere ? (
                    <span className={`mt-0.5 ${labelSizeClass} font-medium text-white max-w-[68px] truncate leading-tight drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]`}>
                      {displayUserPlainName}
                    </span>
                  ) : seatedSpeaker ? (
                    <span className={`mt-0.5 ${labelSizeClass} font-medium text-white max-w-[68px] truncate leading-tight drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]`}>
                      {seatedSpeaker.nickname}
                    </span>
                  ) : (
                    <span className={`mt-0.5 ${labelSizeClass} font-normal text-white/95 leading-tight drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]`}>
                      No.{seatNumber}
                    </span>
                  )}

                  {renderHeartScorePill(
                    seatCharmCount >= 1000
                      ? Math.round(seatCharmCount / 1000)
                      : seatCharmCount,
                    seatNumber
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* ================= 4. CENTER PULL BAR & "All | Chat" TABS ================= */}
        <div className="relative z-10 px-3 mt-1 shrink-0">
          <div className="w-[38px] h-[3.5px] bg-white rounded-full mx-auto mb-0.5" />

          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => setChatTab('all')}
              className={`text-[13px] pb-1 relative focus:outline-none ${
                chatTab === 'all' ? 'text-white font-semibold' : 'text-white/55 font-normal'
              }`}
            >
              All
              {chatTab === 'all' && (
                <span className="absolute bottom-0 left-0 right-0 h-[2.5px] bg-white rounded-full" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setChatTab('chat')}
              className={`text-[13px] pb-1 relative focus:outline-none ${
                chatTab === 'chat' ? 'text-white font-semibold' : 'text-white/55 font-normal'
              }`}
            >
              Chat
              {chatTab === 'chat' && (
                <span className="absolute bottom-0 left-0 right-0 h-[2.5px] bg-white rounded-full" />
              )}
            </button>
          </div>
        </div>

        {/* ================= 5. LOWER SPLIT AREA: LEFT ANNOUNCEMENTS/CHAT + RIGHT 4K FLOATING WIDGETS ================= */}
        <div className="relative z-10 px-2 sm:px-3 mt-1 flex-1 min-h-[100px] flex items-stretch justify-between gap-2 overflow-hidden">
          {/* LEFT COLUMN: Official Announcement + Support Prompt + Real User Entry Pill */}
          <div className="flex-1 min-w-0 max-h-full flex flex-col justify-start space-y-1.5 overflow-y-auto overscroll-y-contain pr-1 no-scrollbar">
            {isPublicScreenOn ? (
              <>
                {/* Box 1: Official Announcement */}
                <div className="rounded-[8px] bg-[#1F2458]/92 px-2.5 py-2 text-[#8CEBFF] text-[10.5px] leading-[1.34]">
                  {roomCustomAnnouncement}
                </div>

                {/* Box 2: "Ask your followers to support..." + Flag Circle */}
                <div className="rounded-[8px] bg-[#1F2458]/92 px-2.5 py-1.5 flex items-center justify-between gap-2">
                  <span className="text-white text-[11px] leading-snug">
                    Ask your followers to support to make the room more popular
                  </span>
                  <button
                    type="button"
                    onClick={() => triggerToast('🏳️ Followers invited to support the room!')}
                    aria-label="Support Room Flag"
                    className="w-[29px] h-[29px] rounded-full bg-white/22 flex items-center justify-center shrink-0 active:scale-90 transition-transform"
                  >
                    <svg className="w-[15px] h-[15px]" viewBox="0 0 24 24" fill="#FFFFFF">
                      <path d="M5 21V4H18L15.8 8.5L18 13H7V21H5Z" />
                    </svg>
                  </button>
                </div>

                {/* Box 3: Real Logged-In User Entry Pill (Tap to replay real VIP Entry Animation) */}
                <div className="flex flex-wrap items-center gap-1.5 self-start">
                  <button
                    type="button"
                    ref={(el) => {
                      senderAvatarRef.current = el as unknown as HTMLDivElement | null;
                    }}
                    onClick={handleReplayEntryZoom}
                    className="inline-flex items-center gap-1.5 self-start rounded-[8px] bg-[#1F2458]/92 px-2.5 py-1.5 text-[11px] active:scale-95 transition-transform"
                  >
                    <img
                      src={displayUserSeatAvatar}
                      alt={displayUserPlainName}
                      referrerPolicy="no-referrer"
                      className="w-[16px] h-[16px] rounded-full object-cover border border-[#FACC15]/75 shrink-0"
                    />
                    <span className="text-white/95 leading-none">
                      <span className="font-semibold text-[#FDE047]">{displayUserPlainName}</span>{' '}
                      <span className="text-white/90">enters the room</span>
                    </span>
                  </button>
                </div>

                {/* Extra Live Chat Messages */}
                {extraMessages.map((msg) => {
                  const vipBubble =
                    safeStorageGet('equipped_chat_bubble') ||
                    activeProfile.equippedBackpackItems?.bubble;
                  const vipTitle =
                    safeStorageGet('equipped_vip_title_badge') ||
                    activeProfile.equippedTitleTag;
                  return (
                    <div
                      key={msg.id}
                      className="relative inline-flex items-center gap-1.5 self-start rounded-[8px] bg-[#1F2458]/92 px-2.5 py-1 text-[11px]"
                      style={
                        vipBubble
                          ? {
                              backgroundImage: `url(${vipBubble})`,
                              backgroundSize: '100% 100%',
                              backgroundRepeat: 'no-repeat',
                              backgroundColor: 'transparent',
                              border: 'none',
                              padding: '4px 10px',
                            }
                          : undefined
                      }
                    >
                      {vipTitle && (
                        <img
                          src={vipTitle}
                          alt="VIP Title"
                          referrerPolicy="no-referrer"
                          className="h-3.5 object-contain shrink-0 max-w-[56px]"
                        />
                      )}
                      {roomMeta.membershipTagEnabled && (
                        <span
                          className="px-1.5 py-[1px] rounded text-[9px] font-bold text-white shrink-0 leading-tight"
                          style={{ backgroundColor: roomMeta.membershipTagColor }}
                        >
                          {roomMeta.membershipTagText}
                        </span>
                      )}
                      <span className="text-[#38BDF8] font-semibold">{msg.sender}:</span>
                      <span className="text-white font-medium">{msg.text}</span>
                    </div>
                  );
                })}
              </>
            ) : (
              <div className="rounded-[8px] bg-[#1F2458]/70 px-3 py-2 text-white/60 text-[11px]">
                Public Screen is currently turned off.
              </div>
            )}
          </div>

          {/* RIGHT COLUMN: 3 Exact 1:1 Ultra-HD 4K Floating Widgets (4K 3D Rocket "0%", 4K Golden Money Tree "4208", 4K "लकी ड्रा") */}
          <div className="w-[86px] shrink-0 flex flex-col items-center justify-end pb-2.5 gap-[18px]">
            {/* Widget 1: Real-Data 360° Spinning 3D Room Rocket + Live "%" Pill -> Opens 5-Rocket Modal */}
            <button
              type="button"
              onClick={() => {
                playUIClick('nav');
                setShowRoomRocketModal(true);
              }}
              aria-label="Open Room Rocket"
              className="flex flex-col items-center focus:outline-none active:scale-95 transition-transform cursor-pointer"
            >
              <div className="scale-[0.9] origin-bottom">
                <Spinning3DRocket
                  level={liveRocketState.activeLevel}
                  percent={activeRocketShowEvent ? 100 : liveRocketPercent}
                  variant="widget"
                />
              </div>
            </button>

            {/* Widget 2: Exact 4K Golden Bonsai Money Tree in Blue Crystal Orb + "⭐ 4208" Gold Capsule */}
            <button
              type="button"
              onClick={() => {
                onAddCoins(4208);
                setRoomMissions((prev) =>
                  prev.map((m) => (m.id === 'room_chest' ? { ...m, completed: true } : m))
                );
                triggerToast('🌳 Golden Fortune Tree Claimed! +4,208 Coins!');
              }}
              aria-label="Claim Golden Money Tree 4208"
              className="relative flex flex-col items-center focus:outline-none active:scale-95 transition-transform cursor-pointer"
            >
              <div className="w-[49px] h-[49px] rounded-full relative overflow-hidden">
                <img
                  src={ASSETS.GOLDEN_MONEY_TREE_4K}
                  alt="4K Golden Fortune Tree"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover scale-[1.22] select-none pointer-events-none"
                  style={{ mixBlendMode: 'lighten' }}
                />
              </div>

              {/* Exact Glossy Gold Capsule Badge ("⭐ 4208") */}
              <div
                className="-mt-2.5 relative z-20 h-[16px] pl-0.5 pr-2.5 rounded-full flex items-center gap-1 shadow-[0_2px_6px_rgba(0,0,0,0.65)]"
                style={{
                  background:
                    'linear-gradient(180deg, #FFF394 0%, #FBBF24 55%, #EA8C06 100%)',
                  border: '1px solid #FEF9C3',
                }}
              >
                <svg className="w-[13px] h-[13px] shrink-0" viewBox="0 0 16 16" fill="none">
                  <circle cx="8" cy="8" r="7" fill="#F59E0B" stroke="#FEF08A" strokeWidth="1.2" />
                  <polygon
                    points="8,3.4 9.4,6.2 12.4,6.7 10.2,8.8 10.7,11.8 8,10.3 5.3,11.8 5.8,8.8 3.6,6.7 6.6,6.2"
                    fill="#FEF08A"
                  />
                </svg>
                <span className="text-[10px] font-extrabold text-[#4A1D03] tabular-nums leading-none">
                  4208
                </span>
              </div>
            </button>

            {/* Widget 3: 4K "लकी ड्रा" Stage Banner + 8 Pagination Dots */}
            <RoomBottomAdBannerCarousel
              onSelectBanner={(toastMsg, isLuckyDraw) => {
                if (isLuckyDraw && onOpenLuckyDraw) {
                  onOpenLuckyDraw();
                } else {
                  setShowGiftSheet(true);
                }
                triggerToast(toastMsg);
              }}
            />
          </div>
        </div>

        {/* ================= OPTIONAL CHAT INPUT POPUP BAR ================= */}
        {showChatInput && (
          <form
            onSubmit={handleChatSubmit}
            className="relative z-30 px-2.5 py-1.5 bg-[#0A1E36] border-t border-white/15 flex items-center gap-2"
          >
            <input
              type="text"
              autoFocus
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Type a message..."
              className="flex-1 h-8 rounded-full bg-white/10 px-3 text-xs text-white placeholder:text-white/50 focus:outline-none"
            />
            <button
              type="submit"
              className="h-8 px-3 rounded-full bg-[#FFD600] text-black font-bold text-xs"
            >
              Send
            </button>
          </form>
        )}

        {/* ================= LIVE COMBO BANNER, OVER-SEAT COMBOS & SVGA STAGE LAYER ================= */}
        <ComboBanner
          activeCombo={activeCombo}
          peerCombo={peerCombo}
          flyingGifts={flyingGifts}
          bezierStreamRef={bezierStreamRef}
          seatComboBursts={Object.values(seatComboBursts)}
          isGiftSheetOpen={showGiftSheet}
          giftEffectOption={giftEffectOption}
          onChangeGiftEffectOption={(opt) => {
            giftEffectOptionRef.current = opt;
            setGiftEffectOption(opt);
          }}
          comboBannerGiftRef={comboBannerGiftRef}
          peerBannerGiftRef={peerBannerGiftRef}
          senderAvatar={activeProfile.avatar || ASSETS.SEAT3_BOY_AVATAR}
          senderName={activeProfile.nickname || '🦋 A YAN 🕊️'}
          recipientName={peerUserName}
          peerSenderAvatar={peerUserAvatar}
          peerSenderName={peerUserName}
          comboDurationMs={2500}
          onComboHit={handleTriggerComboHit}
          onPeerComboHit={(step, reset) => triggerPeerComboHit(undefined, step || 1, reset)}
        />

        {/* ================= FULL SCREEN GIFT PANEL (UNMOUNTED WHEN CLOSED) ================= */}
        {showGiftSheet && (
          <RoomGiftPanel
            isOpen={showGiftSheet}
            onClose={handleCloseGiftSheet}
            userCoins={userCoins}
            onAddCoins={(amt) => {
              onAddCoins(amt);
              triggerToast(`🪙 +${amt.toLocaleString()} Coins Recharged!`);
            }}
            onSendGiftItem={handleSendGiftItem}
            seatedUsers={seatedMicUsers}
            selectedRecipientSeats={selectedRecipientSeats}
            onChangeSelectedRecipientSeats={(nextSeats) => {
              selectedRecipientSeatsRef.current = nextSeats;
              setSelectedRecipientSeats(nextSeats);
            }}
            recipientAvatar={peerUserAvatar}
            recipientName={peerUserName}
            senderAvatar={activeProfile.avatar || ASSETS.SEAT3_BOY_AVATAR}
            senderName={activeProfile.nickname || '🦋 A YAN 🕊️'}
            activeCombo={activeCombo}
            onTriggerComboHit={handleTriggerComboHit}
            onSetComboHoldActive={handleSetComboHoldActive}
          />
        )}

        {/* ================= ROOM GAME CENTER MODAL ================= */}
        {showGameCenter && (
          <RoomGameCenterModal
            userCoins={userCoins}
            onAddCoins={onAddCoins}
            onSpendCoins={onSpendCoins}
            onOpenFruitGame={() => {
              setShowGameCenter(false);
              setShowFruitParty(true);
            }}
            onOpenLuckyDraw={onOpenLuckyDraw}
            onClose={() => setShowGameCenter(false)}
          />
        )}

        {/* ================= ROOM FRUIT PARTY GAME MODAL ================= */}
        {showFruitParty && (
          <FruitPartyGameModal
            userCoins={userCoins}
            userProfile={activeProfile}
            onAddCoins={onAddCoins}
            onSpendCoins={onSpendCoins}
            onClose={() => setShowFruitParty(false)}
          />
        )}

        {showRoomSvipCenter && (
          <SvipCenterModal
            userCoins={userCoins}
            onAddCoins={onAddCoins}
            userProfile={activeProfile}
            onClose={() => setShowRoomSvipCenter(false)}
          />
        )}

        {/* ================= OCCUPIED SEAT REAL USER PROFILE BOTTOM SHEET (ZERO CP BADGE) ================= */}
        {selectedSeatProfile && (
          <RoomSeatProfileSheet
            seatTarget={selectedSeatProfile}
            room={room}
            currentUserProfile={activeProfile}
            isCurrentUserOnThisSeat={
              userExtraSeat === selectedSeatProfile.seatNumber ||
              (selectedSeatProfile.seatNumber === HOST_SEAT_ID &&
                isSelfRoomHost &&
                userExtraSeat === null &&
                !vacatedLocalSeats.includes(HOST_SEAT_ID))
            }
            onClose={() => setSelectedSeatProfile(null)}
            onSelectAnotherUser={(next) => setSelectedSeatProfile(next)}
            onOpenUserProfileHomepage={onOpenUserProfileHomepage}
            onOpenVipCenter={() => setShowRoomSvipCenter(true)}
            onLeaveMicrophone={(seatNum) => handleLeaveMicrophone(seatNum)}
            onSendGiftToSeat={(targetSeat, nickname) => {
              selectedRecipientSeatsRef.current = [targetSeat];
              setSelectedRecipientSeats([targetSeat]);
              setSelectedSeatProfile(null);
              setShowGiftSheet(true);
              triggerToast(`🎁 Sending Gift to ${nickname} (${formatSeatLabel(targetSeat)})`);
            }}
            onMentionUser={(nickname) => {
              const mentionTag = `@${nickname} `;
              setChatInput(mentionTag);
              setExtraMessages((prev) => [
                ...prev.slice(-45),
                {
                  id: Date.now(),
                  sender: displayUserPlainName,
                  text: `@${nickname} 👋✨`,
                },
              ]);
              setSelectedSeatProfile(null);
              setShowChatInput(true);
              triggerToast(`💬 Mentioned @${nickname} in chat!`);
            }}
            onToast={triggerToast}
          />
        )}

        {/* ================= EMPTY SEAT WHITE ACTION SHEET (Invite / Mic Locked / Get on mic / Cancel) ================= */}
        {emptySeatActionTarget !== null && (
          <div
            className="absolute inset-0 z-50 flex flex-col justify-end bg-black/35 animate-[fadeIn_0.16s_ease-out]"
            onClick={() => setEmptySeatActionTarget(null)}
          >
            <div
              className="w-full bg-white rounded-t-[20px] shadow-[0_-8px_30px_rgba(0,0,0,0.3)] overflow-hidden select-none pb-[max(10px,env(safe-area-inset-bottom))]"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => {
                  playUIClick('nav');
                  const target = emptySeatActionTarget;
                  setEmptySeatActionTarget(null);
                  setInviteMicSeatTarget(target);
                }}
                className="w-full py-[17px] text-center text-[15.5px] font-medium text-[#9333EA] active:bg-purple-50 transition-colors border-b border-[#F3F4F6] cursor-pointer"
              >
                Invite to the microphone
              </button>

              <button
                type="button"
                onClick={() => {
                  playUIClick('toggle');
                  const target = emptySeatActionTarget;
                  const alreadyLocked = lockedSeats.includes(target);
                  setLockedSeats((prev) =>
                    alreadyLocked ? prev.filter((s) => s !== target) : [...prev, target]
                  );
                  setEmptySeatActionTarget(null);
                  triggerToast(
                    alreadyLocked
                      ? `🔓 ${formatSeatLabel(target)} Mic Unlocked`
                      : `🔒 ${formatSeatLabel(target)} Mic Locked`
                  );
                }}
                className="w-full py-[17px] text-center text-[15.5px] font-medium text-[#9333EA] active:bg-purple-50 transition-colors border-b border-[#F3F4F6] cursor-pointer"
              >
                {lockedSeats.includes(emptySeatActionTarget) ? 'Unlock Mic' : 'Mic Locked'}
              </button>

              <button
                type="button"
                onClick={() => handleSeatSelfOnTarget(emptySeatActionTarget)}
                className="w-full py-[17px] text-center text-[15.5px] font-medium text-[#9333EA] active:bg-purple-50 transition-colors cursor-pointer"
              >
                Get on the microphone by yourself
              </button>

              <div className="border-t-[6px] border-[#F4F5F7]">
                <button
                  type="button"
                  onClick={() => {
                    playUIClick('tap');
                    setEmptySeatActionTarget(null);
                  }}
                  className="w-full py-[17px] text-center text-[15.5px] font-normal text-[#9CA3AF] active:bg-gray-50 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ================= INVITE TO MICROPHONE PICKER SHEET ================= */}
        {inviteMicSeatTarget !== null && (
          <div
            className="absolute inset-0 z-50 flex flex-col justify-end bg-black/40 animate-[fadeIn_0.16s_ease-out]"
            onClick={() => setInviteMicSeatTarget(null)}
          >
            <div
              className="w-full max-h-[58dvh] bg-white rounded-t-[20px] shadow-[0_-8px_30px_rgba(0,0,0,0.3)] flex flex-col overflow-hidden text-[#1F2937] pb-[max(12px,env(safe-area-inset-bottom))]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
                <div>
                  <h3 className="text-[14.5px] font-bold text-[#1F2937]">
                    Invite to {formatSeatLabel(inviteMicSeatTarget)} Microphone
                  </h3>
                  <p className="text-[11px] text-gray-500">
                    Select a listener or friend to invite onto this mic seat
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setInviteMicSeatTarget(null)}
                  className="w-7 h-7 rounded-full bg-gray-100 text-gray-500 text-xs font-bold flex items-center justify-center"
                >
                  ✕
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-3 py-2 space-y-2">
                {(() => {
                  const seatedUids = new Set(
                    Object.values(realOccupiedRoomSeats).map((u) => u.uid)
                  );
                  const realAccounts = getRealBindableUserProfiles(activeProfile.uid).map(
                    (cand) => ({
                      uid: cand.uid,
                      nickname: cand.name,
                      avatar: cand.avatar,
                    })
                  );
                  const presetCandidates = LOCAL_ROOM_CHECK_MEMBERS.filter(
                    (m) => !seatedUids.has(m.uid)
                  ).map((m) => ({
                    uid: m.uid,
                    nickname: m.nickname,
                    avatar: m.avatar,
                  }));
                  const combined = [...realAccounts, ...presetCandidates].filter(
                    (item, index, arr) =>
                      arr.findIndex((other) => other.uid === item.uid) === index
                  );

                  if (combined.length === 0) {
                    return (
                      <div className="py-6 text-center text-xs text-gray-500">
                        No online listeners available right now.
                      </div>
                    );
                  }

                  return combined.slice(0, 12).map((cand) => (
                    <div
                      key={cand.uid}
                      className="flex items-center justify-between px-3 py-2 rounded-xl bg-gray-50 border border-gray-100"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <img
                          src={cand.avatar}
                          alt={cand.nickname}
                          referrerPolicy="no-referrer"
                          className="w-9 h-9 rounded-full object-cover border border-purple-200 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="text-[13px] font-semibold text-gray-900 truncate">
                            {cand.nickname}
                          </div>
                          <div className="text-[10.5px] text-gray-500 tabular-nums">
                            UID:{cand.uid}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          playUIClick('reward');
                          const seatNum = inviteMicSeatTarget;
                          const matchedPreset = LOCAL_ROOM_CHECK_MEMBERS.find(
                            (m) => m.uid === cand.uid
                          );
                          const resolvedInvitee = matchedPreset
                            ? buildLocalSeatProfileRecord(matchedPreset, room.id)
                            : resolveFullUserProfile({
                                uid: cand.uid,
                                name: cand.nickname,
                                avatar: cand.avatar,
                                activeRoomId: room.id,
                                currentUser: activeProfile,
                              });
                          setVacatedLocalSeats((prev) => prev.filter((s) => s !== seatNum));
                          setLockedSeats((prev) => prev.filter((s) => s !== seatNum));
                          setInvitedSeatProfiles((prev) => ({
                            ...prev,
                            [seatNum]: resolvedInvitee,
                          }));
                          setExtraMessages((prev) => [
                            ...prev.slice(-45),
                            {
                              id: Date.now(),
                              sender: displayUserPlainName,
                              text: `🎙️ Invited ${cand.nickname} onto ${formatSeatLabel(seatNum)}!`,
                            },
                          ]);
                          setInviteMicSeatTarget(null);
                          triggerToast(
                            `🎙️ Invited ${cand.nickname} to ${formatSeatLabel(seatNum)}`
                          );
                        }}
                        className="px-3 py-1.5 rounded-full bg-[#9333EA] text-white text-[11.5px] font-semibold active:scale-95 transition-transform shrink-0 cursor-pointer"
                      >
                        Invite
                      </button>
                    </div>
                  ));
                })()}
              </div>
            </div>
          </div>
        )}

        {/* ================= 1:1 FULL-SCREEN ROOM INFORMATION PAGE (UNMOUNTED WHEN CLOSED) ================= */}
        {showRoomInformation && (
          <RoomInformationModal
            isOpen={showRoomInformation}
            onClose={() => setShowRoomInformation(false)}
            room={room}
            userProfile={activeProfile}
            roomMeta={roomMeta}
            onUpdateRoomMeta={(nextMeta) => {
              setRoomMeta(nextMeta);
              setRoomCustomTitle(nextMeta.roomName);
              syncRealLiveRoomMeta(
                room.id,
                {
                  title: nextMeta.roomName,
                  coverUrl: nextMeta.coverUrl,
                  countryFlag: nextMeta.countryCode === 'IN' ? 'IN' : 'NONE',
                },
                activeProfile
              );
            }}
            roomAnnouncement={roomCustomAnnouncement}
            onChangeRoomAnnouncement={(nextNotice) => {
              setRoomCustomAnnouncement(nextNotice);
              syncRealLiveRoomMeta(room.id, { roomNotice: nextNotice }, activeProfile);
            }}
            roomMode={roomMode}
            onChangeRoomMode={(mode) => {
              setRoomMode(mode);
              const bossNext = mode === 'boss9';
              setIsBossMode(bossNext);
              safeStorageSet(`waki_room_boss_${room.id}`, bossNext ? '1' : '0');
              syncRealLiveRoomMeta(room.id, { isBossMode: bossNext }, activeProfile);
            }}
            roomThemeId={roomThemeId}
            onChangeRoomTheme={(nextTheme) => {
              setRoomThemeId(nextTheme);
              safeStorageSet(`waki_room_theme_${room.id}`, nextTheme);
              syncRealLiveRoomMeta(room.id, { roomThemeId: nextTheme }, activeProfile);
            }}
            isPrivateRoom={isPrivateRoom}
            roomPassword={roomPassword}
            onUpdatePrivateRoom={(enabled, pin) => {
              setIsPrivateRoom(enabled);
              setRoomPassword(pin);
              safeStorageSet(`waki_room_private_${room.id}`, enabled ? '1' : '0');
              safeStorageSet(`waki_room_pin_${room.id}`, pin);
            }}
            onToast={triggerToast}
          />
        )}

        {/* ================= 1:1 ROOM CONTRIBUTION LIST & ROOM LEADERBOARD BOTTOM SHEET (UNMOUNTED WHEN CLOSED) ================= */}
        {showRoomContribution && (
          <RoomContributionSheet
            isOpen={showRoomContribution}
            onClose={() => setShowRoomContribution(false)}
            room={room}
            roomDisplayTitle={roomCustomTitle}
            userProfile={activeProfile}
            onOpenGiftPanel={() => setShowGiftSheet(true)}
          />
        )}

        {/* ================= 1:1 ROOM ROCKET MODAL (UNMOUNTED WHEN CLOSED) ================= */}
        {showRoomRocketModal && (
          <RoomRocketModal
            isOpen={showRoomRocketModal}
            onClose={() => setShowRoomRocketModal(false)}
            room={{
              ...room,
              title: roomCustomTitle || room.title,
            }}
            userProfile={activeProfile}
            userCoins={userCoins}
            onOpenGiftPanel={() => setShowGiftSheet(true)}
            onQuickSendRocketGift={(coinsAmt, label) => {
              if (coinsAmt <= 0) return;
              if (userCoins > 0) {
                onSpendCoins(Math.min(userCoins, coinsAmt));
              }
              recordRealRankingGift({ coinsSpent: coinsAmt, room });
              const didLaunch = applyRealRocketGiftContribution(coinsAmt);
              if (!didLaunch) {
                triggerToast(`🚀 ${label} fueled! +${coinsAmt.toLocaleString()} Rocket XP`);
              }
            }}
            onDirectLaunchRocketLevel={(targetLevel) => {
              isComboHoldActiveRef.current = false;
              setIsToolbarHoldingCombo(false);
              clearAllComboTimers();
              setShowRoomRocketModal(false);
              setShowGiftSheet(false);
              activeComboRef.current = null;
              setActiveCombo(null);
              setPeerCombo(null);
              setFlyingGifts([]);
              setSeatComboBursts({});

              handleCompleteRoomMission('room_rocket');
              const launchEv = emitLocalAndCloudRocketLaunch({
                room: {
                  id: room.id,
                  title: roomCustomTitle || room.title,
                },
                launcherProfile: activeProfile,
                rocketLevel: targetLevel,
                top1Profile: null,
              });
              setActiveRocketShowEvent(launchEv);
              triggerToast(`🚀 Rocket Lv.${targetLevel} Launched!`);
            }}
            on2AmAutoResetNotice={() => {
              setRocketSyncTick((t) => t + 1);
              triggerToast('🕑 2:00 AM Auto-Reset: Room Rocket restarted from Lv.1 (0 XP)!');
            }}
          />
        )}

        {/* ================= 1:1 ROOM BASIC TOOLS BOTTOM SHEET (UNMOUNTED WHEN CLOSED) ================= */}
        {showBasicTools && (
          <RoomBasicToolsSheet
            isOpen={showBasicTools}
            onClose={() => setShowBasicTools(false)}
            roomTitle={roomCustomTitle}
            onChangeRoomTitle={(nextTitle) => {
              setRoomCustomTitle(nextTitle);
              const updatedMeta = { ...roomMeta, roomName: nextTitle };
              setRoomMeta(updatedMeta);
              savePersistedRoomMeta(room.id, updatedMeta);
              syncRealLiveRoomMeta(room.id, { title: nextTitle }, activeProfile);
            }}
            roomAnnouncement={roomCustomAnnouncement}
            onChangeRoomAnnouncement={(nextNotice) => {
              setRoomCustomAnnouncement(nextNotice);
              syncRealLiveRoomMeta(room.id, { roomNotice: nextNotice }, activeProfile);
            }}
            isRoomSoundOn={isRoomSoundOn}
            onToggleRoomSound={() => {
              const next = !isRoomSoundOn;
              setIsRoomSoundOn(next);
              triggerToast(next ? '🔊 Room Sound On' : '🔇 Room Sound Muted');
            }}
            isBgmPlaying={isBgmPlaying}
            bgmTrackIndex={bgmTrackIndex}
            activeCustomTrackId={activeCustomTrackId}
            customBgmTracks={customBgmTracks}
            onAddCustomBgmTracks={(addedTracks) => {
              if (addedTracks.length === 0) return;
              setCustomBgmTracks((prev) => [...addedTracks, ...prev]);
              setActiveCustomTrackId(addedTracks[0].id);
              setIsBgmPlaying(true);
              triggerToast(`🎵 Playing: ${addedTracks[0].title}`);
            }}
            onSelectCustomBgmTrack={(trackId, playing) => {
              setActiveCustomTrackId(trackId);
              setIsBgmPlaying(playing);
              const found = customBgmTracks.find((t) => t.id === trackId);
              triggerToast(
                playing
                  ? `🎵 Playing: ${found?.title || 'My Song'}`
                  : '⏸️ Room BGM Paused'
              );
            }}
            onRemoveCustomBgmTrack={(trackId) => {
              const target = customBgmTracks.find((t) => t.id === trackId);
              if (target?.url.startsWith('blob:')) {
                URL.revokeObjectURL(target.url);
              }
              setCustomBgmTracks((prev) => prev.filter((t) => t.id !== trackId));
              if (activeCustomTrackId === trackId) {
                setActiveCustomTrackId(null);
                setIsBgmPlaying(false);
              }
              triggerToast('🗑️ Song removed from BGM');
            }}
            bgmVolume={bgmVolume}
            onToggleBgm={(playing, idx) => {
              setActiveCustomTrackId(null);
              if (typeof idx === 'number') setBgmTrackIndex(idx);
              setIsBgmPlaying(playing);
              triggerToast(playing ? '🎵 Room BGM Playing' : '⏸️ Room BGM Paused');
            }}
            onChangeBgmVolume={setBgmVolume}
            roomMode={roomMode}
            onChangeRoomMode={(mode) => {
              setRoomMode(mode);
              const bossNext = mode === 'boss9';
              setIsBossMode(bossNext);
              safeStorageSet(`waki_room_boss_${room.id}`, bossNext ? '1' : '0');
              syncRealLiveRoomMeta(room.id, { isBossMode: bossNext }, activeProfile);
              triggerToast(
                mode === 'boss9'
                  ? `👑 Host + BOSS Throne (${roomSeatCount} Seats)`
                  : mode === 'party8'
                  ? `🎙️ Party Mode (${roomSeatCount} Seats)`
                  : `☕ Mega Chat Lounge (${roomSeatCount} Seats)`
              );
            }}
            roomSeatCount={roomSeatCount}
            onChangeRoomSeatCount={(nextCount) => {
              seatCoordsCacheRef.current = {};
              setRoomSeatCount(nextCount);
              safeStorageSet(`waki_room_seat_count_${room.id}`, String(nextCount));
              syncRealLiveRoomMeta(room.id, { seatCount: nextCount }, activeProfile);
              triggerToast(`🪑 Room Seats Expanded to ${nextCount} Seats!`);
            }}
            isEffectsBlocked={giftEffectOption === 3}
            onToggleBlockEffects={() => {
              const nextOpt: GiftSendingEffectOption = giftEffectOption === 3 ? 1 : 3;
              giftEffectOptionRef.current = nextOpt;
              setGiftEffectOption(nextOpt);
              if (nextOpt === 3) {
                setFlyingGifts([]);
                setEntryZoomKey(null);
              }
              triggerToast(
                nextOpt === 3 ? '🚫 Gift & Entry Effects Blocked' : '✨ Room Effects Restored'
              );
            }}
            roomThemeId={roomThemeId}
            onChangeRoomTheme={(nextTheme) => {
              setRoomThemeId(nextTheme);
              safeStorageSet(`waki_room_theme_${room.id}`, nextTheme);
              syncRealLiveRoomMeta(room.id, { roomThemeId: nextTheme }, activeProfile);
            }}
            customRoomBgUrl={customRoomBgUrl}
            onChangeCustomRoomBg={(nextUrl) => {
              setCustomRoomBgUrl(nextUrl);
              if (nextUrl) {
                safeStorageSet(`waki_room_custom_bg_${room.id}`, nextUrl);
              } else {
                safeStorageRemove(`waki_room_custom_bg_${room.id}`);
              }
            }}
            occupiedSeat={occupiedSeat}
            lockedSeats={lockedSeats}
            onSelectUserSeat={(seatNum) => {
              seatCoordsCacheRef.current = {};
              setUserExtraSeat(seatNum);
              triggerToast(
                seatNum === HOST_SEAT_ID
                  ? '👑 Moved to Host Throne'
                  : `🎙️ Seated on No.${seatNum}`
              );
            }}
            onToggleLockSeat={(seatNum) => {
              const exists = lockedSeats.includes(seatNum);
              setLockedSeats((prev) =>
                prev.includes(seatNum) ? prev.filter((s) => s !== seatNum) : [...prev, seatNum]
              );
              triggerToast(exists ? `🔓 Seat No.${seatNum} Unlocked` : `🔒 Seat No.${seatNum} Locked`);
            }}
            onSetAllSeatsLocked={(locked) => {
              if (locked) {
                setLockedSeats(Array.from({ length: roomSeatCount }, (_, i) => i + 1));
                triggerToast(`🔒 Locked all ${roomSeatCount} mic seats`);
              } else {
                setLockedSeats([]);
                triggerToast('🔓 Unlocked all mic seats');
              }
            }}
            isLocalFullRoomCheck={isLocalFullRoomCheck}
            onToggleLocalFullRoomCheck={() => {
              const nextFull = !isLocalFullRoomCheck;
              setIsLocalFullRoomCheck(nextFull);
              setVacatedLocalSeats([]);
              setInvitedSeatProfiles({});
              safeStorageSet(`waki_room_local_full_${room.id}`, nextFull ? '1' : '0');
              seatCoordsCacheRef.current = {};
              triggerToast(
                nextFull
                  ? `👥 Local Room Full (${roomSeatCount} Seats Occupied)`
                  : '🧹 Local test seats cleared'
              );
            }}
            isPrivateRoom={isPrivateRoom}
            roomPassword={roomPassword}
            onUpdatePrivateRoom={(enabled, pin) => {
              setIsPrivateRoom(enabled);
              setRoomPassword(pin);
              safeStorageSet(`waki_room_private_${room.id}`, enabled ? '1' : '0');
              safeStorageSet(`waki_room_pin_${room.id}`, pin);
            }}
            counterScope={counterScope}
            onChangeCounterScope={(scope) => {
              setCounterScope(scope);
              triggerToast(`🧮 Counter Scope: ${scope}`);
            }}
            isCounterEnabled={isCounterEnabled}
            onToggleCounterEnabled={() => {
              const next = !isCounterEnabled;
              setIsCounterEnabled(next);
              triggerToast(next ? '🧮 Seat Heart Counter Enabled' : '🧮 Seat Heart Counter Hidden');
            }}
            onResetSeatCounter={() => {
              setSeatHearts({});
              triggerToast('🧮 All Seat Counters Reset to 0');
            }}
            isPublicScreenOn={isPublicScreenOn}
            onTogglePublicScreen={() => {
              const next = !isPublicScreenOn;
              setIsPublicScreenOn(next);
              triggerToast(next ? '💬 Public Screen Opened' : '💬 Public Screen Closed');
            }}
            onClearPublicScreen={() => {
              setExtraMessages([]);
              triggerToast('🧹 Public Screen Messages Cleared');
            }}
            onBroadcastRoomMessage={(sender, text) => {
              setIsPublicScreenOn(true);
              setExtraMessages((prev) => [...prev.slice(-45), { id: Date.now() + Math.random(), sender, text }]);
            }}
            onRewardLuckyCoins={(amt) => {
              onAddCoins(amt);
            }}
            onToast={triggerToast}
            currentUserName={displayUserPlainName}
          />
        )}

        {/* ================= 6. BOTTOM 7-ICON ACTION TOOLBAR (100% VISIBLE & SAFE-AREA PROTECTED) ================= */}
        <div
          className={`relative z-[38] px-2 sm:px-3 pt-1.5 pb-[max(10px,env(safe-area-inset-bottom))] flex items-center justify-between gap-1 shrink-0 ${
            activeUaeStageEvent || (entryZoomKey && giftEffectOption !== 3) ? 'backdrop-blur-md' : ''
          }`}
          style={{
            backgroundColor:
              activeUaeStageEvent || (entryZoomKey && giftEffectOption !== 3)
                ? 'rgba(6, 12, 24, 0.72)'
                : customRoomBgUrl
                ? 'rgba(10, 14, 38, 0.78)'
                : activeRoomTheme.baseBg,
          }}
        >
          {/* Left 3 Dark-Indigo Circle Buttons: Solid Chat "...", Solid Mic, Solid Smiley */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* 1. Solid White Speech Bubble with 3 Dark Dots */}
            <button
              type="button"
              onClick={() => setShowChatInput(!showChatInput)}
              aria-label="Open Chat Input"
              className="w-[35px] h-[35px] sm:w-[37px] sm:h-[37px] rounded-full bg-[#242754] border border-white/6 flex items-center justify-center active:scale-90 transition-transform shadow-sm"
            >
              <svg className="w-[20px] h-[20px]" viewBox="0 0 24 24" fill="none">
                <path
                  d="M12 3.5C7.03 3.5 3 7.14 3 11.63C3 13.68 3.84 15.55 5.23 16.98L4.15 20.35C4.04 20.68 4.36 20.99 4.69 20.87L8.24 19.62C9.4 20.03 10.67 20.25 12 20.25C16.97 20.25 21 16.61 21 12.12C21 7.64 16.97 3.5 12 3.5Z"
                  fill="#FFFFFF"
                />
                <circle cx="8.5" cy="11.8" r="1.35" fill="#242754" />
                <circle cx="12" cy="11.8" r="1.35" fill="#242754" />
                <circle cx="15.5" cy="11.8" r="1.35" fill="#242754" />
              </svg>
            </button>

            {/* 2. Solid White Studio Microphone Toggle */}
            <button
              type="button"
              onClick={() => {
                setIsMicOn(!isMicOn);
                triggerToast(isMicOn ? '🔇 Microphone Muted' : '🎙️ Microphone Active');
              }}
              aria-label="Toggle Microphone"
              className="w-[35px] h-[35px] sm:w-[37px] sm:h-[37px] rounded-full bg-[#242754] border border-white/6 flex items-center justify-center relative active:scale-90 transition-transform shadow-sm"
            >
              <svg className="w-[19px] h-[19px]" viewBox="0 0 24 24" fill="none">
                <rect
                  x="8.6"
                  y="3"
                  width="6.8"
                  height="11.2"
                  rx="3.4"
                  fill={isMicOn ? '#FFFFFF' : '#FF5252'}
                />
                <path
                  d="M5.8 11.2C5.8 14.62 8.58 17.4 12 17.4C15.42 17.4 18.2 14.62 18.2 11.2M12 17.4V20.8M9 20.8H15"
                  stroke={isMicOn ? '#FFFFFF' : '#FF5252'}
                  strokeWidth="2.1"
                  strokeLinecap="round"
                />
                {!isMicOn && (
                  <path
                    d="M4.5 4.5L19.5 19.5"
                    stroke="#FF5252"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                  />
                )}
              </svg>
            </button>

            {/* 3. Solid White Happy Smiley Face */}
            <button
              type="button"
              onClick={() => {
                if (!canFireRoomTap('quick-emoji', 180)) return;
                setExtraMessages((prev) => [
                  ...prev.slice(-45),
                  { id: Date.now(), sender: displayUserPlainName, text: '😊✨💖' },
                ]);
              }}
              aria-label="Send Emoji"
              className="w-[35px] h-[35px] sm:w-[37px] sm:h-[37px] rounded-full bg-[#242754] border border-white/6 flex items-center justify-center active:scale-90 transition-transform shadow-sm"
            >
              <svg className="w-[20px] h-[20px]" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="9.2" fill="#FFFFFF" />
                <circle cx="9.1" cy="9.8" r="1.35" fill="#242754" />
                <circle cx="14.9" cy="9.8" r="1.35" fill="#242754" />
                <path
                  d="M8.3 13.3C8.3 15.8 10.05 17.3 12 17.3C13.95 17.3 15.7 15.8 15.7 13.3H8.3Z"
                  fill="#242754"
                />
              </svg>
            </button>
          </div>

          {/* Center 4: Glowing Purple-Pink Gift Button (Transforms into COMBO when Gift Sending Starts) */}
          <button
            type="button"
            onPointerDown={() => {
              if (!activeCombo) {
                if (!canFireRoomTap('open-gift-sheet', 200)) return;
                playUIClick('nav');
                setShowGiftSheet(true);
                return;
              }
              toolbarDidHoldRef.current = false;
              if (toolbarHoldDelayRef.current) window.clearTimeout(toolbarHoldDelayRef.current);
              if (toolbarHoldRafRef.current !== null) {
                window.cancelAnimationFrame(toolbarHoldRafRef.current);
                toolbarHoldRafRef.current = null;
              }

              // Immediately fire combo hit & flying gift on pointerDown so fast taps never miss
              playComboHitSound(activeCombo.count + 1, activeCombo.gift.id);
              handleTriggerComboHit(1, false);
              if (!activeComboRef.current) {
                return;
              }

              toolbarHoldDelayRef.current = window.setTimeout(() => {
                if (!activeComboRef.current) return;
                toolbarDidHoldRef.current = true;
                setIsToolbarHoldingCombo(true);
                handleSetComboHoldActive(true);

                let holdTick = (activeComboRef.current?.count || 1) + 1;
                let lastHoldFrameMs = 0;
                let lastFireMs = performance.now();
                const holdLoop = (now: number) => {
                  if (!activeComboRef.current) {
                    toolbarHoldRafRef.current = null;
                    return;
                  }
                  if (shouldRenderFrame60Fps(lastHoldFrameMs, now)) {
                    lastHoldFrameMs = now;
                    if (now - lastFireMs >= 145) {
                      lastFireMs = now;
                      holdTick += 1;
                      playComboHitSound(holdTick, activeComboRef.current?.gift?.id);
                      handleTriggerComboHit(1, false);
                    }
                  }
                  toolbarHoldRafRef.current = window.requestAnimationFrame(holdLoop);
                };
                toolbarHoldRafRef.current = window.requestAnimationFrame(holdLoop);
              }, 190);
            }}
            onPointerUp={() => {
              if (toolbarHoldDelayRef.current) {
                window.clearTimeout(toolbarHoldDelayRef.current);
                toolbarHoldDelayRef.current = null;
              }
              if (toolbarHoldRafRef.current !== null) {
                window.cancelAnimationFrame(toolbarHoldRafRef.current);
                toolbarHoldRafRef.current = null;
              }
              toolbarDidHoldRef.current = false;
              if (isToolbarHoldingCombo) {
                setIsToolbarHoldingCombo(false);
                handleSetComboHoldActive(false);
              }
            }}
            onPointerLeave={() => {
              if (toolbarHoldDelayRef.current) {
                window.clearTimeout(toolbarHoldDelayRef.current);
                toolbarHoldDelayRef.current = null;
              }
              if (toolbarHoldRafRef.current !== null) {
                window.cancelAnimationFrame(toolbarHoldRafRef.current);
                toolbarHoldRafRef.current = null;
              }
              if (isToolbarHoldingCombo) {
                setIsToolbarHoldingCombo(false);
                handleSetComboHoldActive(false);
              }
            }}
            onPointerCancel={() => {
              if (toolbarHoldDelayRef.current) {
                window.clearTimeout(toolbarHoldDelayRef.current);
                toolbarHoldDelayRef.current = null;
              }
              if (toolbarHoldRafRef.current !== null) {
                window.cancelAnimationFrame(toolbarHoldRafRef.current);
                toolbarHoldRafRef.current = null;
              }
              if (isToolbarHoldingCombo) {
                setIsToolbarHoldingCombo(false);
                handleSetComboHoldActive(false);
              }
            }}
            aria-label={activeCombo ? 'Combo' : 'Gift'}
            title={activeCombo ? 'Tap or Press & Hold to hit Combo!' : 'Open Gift Panel'}
            style={
              isToolbarHoldingCombo
                ? { animation: 'comboHoldPulseGrow 0.34s ease-in-out infinite', willChange: 'transform' }
                : undefined
            }
            className="gpu-accelerate relative w-[42px] h-[42px] sm:w-[45px] sm:h-[45px] rounded-full flex items-center justify-center active:scale-90 transition-transform focus:outline-none select-none shrink-0"
          >
            {activeCombo ? (
              <>
                <svg
                  className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none drop-shadow-[0_0_6px_rgba(250,204,21,0.9)]"
                  viewBox="0 0 48 48"
                >
                  <circle
                    cx="24"
                    cy="24"
                    r="22"
                    fill="none"
                    stroke="rgba(255,255,255,0.22)"
                    strokeWidth="3"
                  />
                  <circle
                    cx="24"
                    cy="24"
                    r="22"
                    fill="none"
                    stroke="#FFD600"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                  />
                </svg>
                <span className="absolute -top-1.5 -right-1.5 z-20 px-1.5 py-[1px] rounded-full bg-gradient-to-r from-[#FACC15] to-[#EA580C] border border-white text-black text-[9px] font-black italic leading-tight shadow">
                  x{activeCombo.count}
                </span>
                <div
                  className="w-[40px] h-[40px] rounded-full flex flex-col items-center justify-center border border-[#FEF08A] shadow-[0_0_12px_rgba(250,204,21,0.85)]"
                  style={{
                    background:
                      'radial-gradient(circle at 50% 30%, #FFFBEB 0%, #FACC15 38%, #EA580C 82%, #7C2D12 100%)',
                  }}
                >
                  <div className="w-5 h-5 -mt-0.5 flex items-center justify-center">
                    <GiftArtworkRenderer giftId={activeCombo.gift.id} size="combo" />
                  </div>
                  <span
                    className="text-[7.5px] font-black tracking-tighter text-[#451A03] leading-none"
                    style={{ textShadow: '0 1px 0 rgba(255,255,255,0.8)' }}
                  >
                    COMBO
                  </span>
                </div>
              </>
            ) : (
              <div className="w-[45px] h-[45px] rounded-full bg-[#9333EA]/25 flex items-center justify-center">
                <div
                  className="w-[40px] h-[40px] rounded-full flex items-center justify-center border border-white/25 shadow-[0_2px_12px_rgba(192,38,211,0.55)]"
                  style={{
                    background:
                      'linear-gradient(180deg, #9855F7 0%, #BD47F4 52%, #E23FE6 100%)',
                  }}
                >
                  <svg className="w-[23px] h-[23px]" viewBox="0 0 32 32" fill="none">
                    {/* Ribbon Bow Loops on Top */}
                    <path
                      d="M16 10.5C13 6.2 8.8 7.5 10.5 10.6C11.8 11.3 16 10.8 16 10.8Z"
                      stroke="#FFFFFF"
                      strokeWidth="2.1"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M16 10.5C19 6.2 23.2 7.5 21.5 10.6C20.2 11.3 16 10.8 16 10.8Z"
                      stroke="#FFFFFF"
                      strokeWidth="2.1"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    {/* Gift Box Lid */}
                    <rect x="6" y="10.8" width="20" height="4.4" rx="1.6" fill="#FFFFFF" />
                    {/* Gift Box Base */}
                    <rect x="7.5" y="16.4" width="17" height="10" rx="2.4" fill="#FFFFFF" />
                    {/* Center Vertical Ribbon Cutout Accent */}
                    <rect x="14.7" y="10.8" width="2.6" height="15.6" rx="0.8" fill="#BD47F4" />
                  </svg>
                </div>
              </div>
            )}
          </button>

          {/* Right 3 Controls: 3D Gold-Amber Gamepad, Envelope with Red "8", 4 Solid Rounded Squares */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* 5. 3D Metallic Gold-Amber Gamepad Controller (Opens Room Game Center Modal) */}
            <button
              type="button"
              onClick={() => {
                playUIClick('nav');
                setShowGameCenter((prev) => !prev);
              }}
              aria-label="Open Room Game Center"
              title="Open Game Center"
              className="w-[35px] h-[35px] sm:w-[38px] sm:h-[37px] flex items-center justify-center relative active:scale-90 transition-transform"
            >
              <svg
                className="w-[34px] h-[26px] drop-shadow-[0_3px_6px_rgba(0,0,0,0.55)]"
                viewBox="0 0 38 28"
                fill="none"
              >
                <defs>
                  <linearGradient id="padGold4K" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#FEF08A" />
                    <stop offset="38%" stopColor="#FBBF24" />
                    <stop offset="78%" stopColor="#D97706" />
                    <stop offset="100%" stopColor="#92400E" />
                  </linearGradient>
                  <linearGradient id="padGoldRim4K" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#FFFBEB" />
                    <stop offset="100%" stopColor="#B45309" />
                  </linearGradient>
                </defs>
                {/* 3D Controller Lower Shadow Base */}
                <path
                  d="M9 7.2H29C33.2 7.2 36.2 11.2 35.2 17.2L33.3 23.8C32.2 26.8 28.2 26.8 26.1 23.8L23 19.8H15L11.9 23.8C9.8 26.8 5.8 26.8 4.7 23.8L2.8 17.2C1.8 11.2 4.8 7.2 9 7.2Z"
                  fill="#78350F"
                />
                {/* 3D Gold-Amber Controller Body */}
                <path
                  d="M9 5.5H29C33.2 5.5 36.2 9.5 35.2 15.5L33.3 22.2C32.2 25.2 28.2 25.2 26.1 22.2L23 18.2H15L11.9 22.2C9.8 25.2 5.8 25.2 4.7 22.2L2.8 15.5C1.8 9.5 4.8 5.5 9 5.5Z"
                  fill="url(#padGold4K)"
                  stroke="url(#padGoldRim4K)"
                  strokeWidth="0.9"
                />
                {/* Top Glossy Specular Highlight */}
                <path
                  d="M10 7.2H28C30.4 7.2 32.2 8.5 32.9 10.4H5.1C5.8 8.5 7.6 7.2 10 7.2Z"
                  fill="#FFFFFF"
                  opacity="0.35"
                />
                {/* Left Dark-Brown "+" D-Pad */}
                <path
                  d="M9.6 10.2H11.8V12.4H14V14.6H11.8V16.8H9.6V14.6H7.4V12.4H9.6V10.2Z"
                  fill="#5C2402"
                />
                {/* Center Start/Select Pills */}
                <rect x="16.5" y="13.2" width="2" height="1.2" rx="0.6" fill="#78350F" />
                <rect x="19.5" y="13.2" width="2" height="1.2" rx="0.6" fill="#78350F" />
                {/* Right 4 Action Buttons */}
                <circle cx="27.2" cy="10.8" r="1.45" fill="#78350F" />
                <circle cx="30.1" cy="13.5" r="1.45" fill="#78350F" />
                <circle cx="24.3" cy="13.5" r="1.45" fill="#78350F" />
                <circle cx="27.2" cy="16.2" r="1.45" fill="#78350F" />
              </svg>
            </button>

            {/* 6. Solid White Envelope Icon with Red "8" Badge */}
            <button
              type="button"
              onClick={() => triggerToast('✉️ 8 Unread Room Messages & Invites')}
              aria-label="Room Messages"
              className="w-[35px] h-[35px] sm:w-[37px] sm:h-[37px] rounded-full bg-[#242754] border border-white/6 flex items-center justify-center relative active:scale-90 transition-transform shadow-sm"
            >
              <svg className="w-[19px] h-[19px]" viewBox="0 0 24 24" fill="none">
                <rect x="3" y="5.5" width="18" height="13" rx="2.4" fill="#FFFFFF" />
                <path
                  d="M3.8 6.5L12 13.1L20.2 6.5"
                  stroke="#242754"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <span className="absolute -top-1 -right-0.5 min-w-[15px] h-[15px] px-1 rounded-full bg-[#EF4444] text-white text-[9.5px] font-bold flex items-center justify-center leading-none shadow">
                8
              </span>
            </button>

            {/* 7. 4 Solid White Rounded Squares / Petals Menu Button (Opens 1:1 Basic tools Sheet) */}
            <button
              type="button"
              onClick={() => {
                playUIClick('nav');
                setShowBasicTools((prev) => !prev);
              }}
              aria-label="Basic tools"
              className="w-[35px] h-[35px] sm:w-[37px] sm:h-[37px] rounded-full bg-[#242754] border border-white/6 flex items-center justify-center active:scale-90 transition-transform shadow-sm"
            >
              <svg className="w-[18px] h-[18px]" viewBox="0 0 24 24" fill="none">
                <rect x="4.5" y="4.5" width="6.5" height="6.5" rx="2.2" fill="#FFFFFF" />
                <rect x="13" y="4.5" width="6.5" height="6.5" rx="2.2" fill="#FFFFFF" />
                <rect x="4.5" y="13" width="6.5" height="6.5" rx="2.2" fill="#FFFFFF" />
                <rect x="13" y="13" width="6.5" height="6.5" rx="2.2" fill="#FFFFFF" />
              </svg>
            </button>
          </div>
        </div>

        {/* ================= 1:1 3-OPTION POWER OVERLAY MENU (EXIT / MINIMIZE / SHARE) ================= */}
        {showPowerExitMenu && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Room Exit, Minimize and Share Menu"
            onClick={() => {
              playUIClick('tap');
              setShowPowerExitMenu(false);
            }}
            className="absolute inset-0 z-[95] bg-[#050710]/72 flex flex-col items-center justify-center gap-[26px] select-none room-power-menu-backdrop"
          >
            {/* 1. Exit */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                playUIClick('nav');
                handleAnimatedClose();
              }}
              aria-label="Exit"
              className="flex flex-col items-center focus:outline-none group cursor-pointer room-power-btn-pop"
            >
              <div className="w-[84px] h-[84px] rounded-full bg-gradient-to-b from-[#FF1405] via-[#FF4E00] to-[#FF8B00] flex items-center justify-center shadow-[0_8px_24px_rgba(0,0,0,0.52)] group-active:scale-92 transition-transform">
                <svg className="w-[40px] h-[40px]" viewBox="0 0 28 28" fill="none">
                  <path
                    d="M17.4 8.5A7.4 7.4 0 1 0 17.4 19.5"
                    stroke="#FFFFFF"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                  />
                  <path
                    d="M12.2 14H22.2M18.9 10.7L22.2 14L18.9 17.3"
                    stroke="#FFFFFF"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
              <span className="mt-2.5 text-[16px] font-bold text-white leading-none tracking-[0.01em] drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)]">
                Exit
              </span>
            </button>

            {/* 2. Minimize (Collapses Room to Spinning Circular Real-Data DP Outside) */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                playUIClick('nav');
                handleAnimatedMinimize();
              }}
              aria-label="Minimize"
              className="flex flex-col items-center focus:outline-none group cursor-pointer room-power-btn-pop [animation-delay:35ms]"
            >
              <div className="w-[84px] h-[84px] rounded-full bg-gradient-to-b from-[#FF1405] via-[#FF4E00] to-[#FF8B00] flex items-center justify-center shadow-[0_8px_24px_rgba(0,0,0,0.52)] group-active:scale-92 transition-transform">
                <svg className="w-[40px] h-[40px]" viewBox="0 0 28 28" fill="none">
                  <path
                    d="M21.8 6.2L15.6 12.4M15.6 7.9V12.4H20.1"
                    stroke="#FFFFFF"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M6.2 21.8L12.4 15.6M7.9 15.6H12.4V20.1"
                    stroke="#FFFFFF"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
              <span className="mt-2.5 text-[16px] font-bold text-white leading-none tracking-[0.01em] drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)]">
                Minimize
              </span>
            </button>

            {/* 3. Share */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleShareRoom();
              }}
              aria-label="Share"
              className="flex flex-col items-center focus:outline-none group cursor-pointer room-power-btn-pop [animation-delay:70ms]"
            >
              <div className="w-[84px] h-[84px] rounded-full bg-gradient-to-b from-[#FF1405] via-[#FF4E00] to-[#FF8B00] flex items-center justify-center shadow-[0_8px_24px_rgba(0,0,0,0.52)] group-active:scale-92 transition-transform">
                <svg className="w-[40px] h-[40px]" viewBox="0 0 28 28" fill="none">
                  <path
                    d="M10.4 11.2H9.2C7.76 11.2 6.6 12.36 6.6 13.8V19C6.6 20.44 7.76 21.6 9.2 21.6H18.8C20.24 21.6 21.4 20.44 21.4 19V13.8C21.4 12.36 20.24 11.2 18.8 11.2H17.6"
                    stroke="#FFFFFF"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M14 16.8V5.8M10.2 9.6L14 5.8L17.8 9.6"
                    stroke="#FFFFFF"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
              <span className="mt-2.5 text-[16px] font-bold text-white leading-none tracking-[0.01em] drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)]">
                Share
              </span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

interface LuckyDrawModalProps {
  userCoins: number;
  onSpendCoins: (amount: number) => boolean;
  onAddCoins: (amount: number) => void;
  onWinCelebration?: (event: Omit<WinCelebrationEvent, 'id'>) => void;
  onClose: () => void;
}

export const LuckyDrawModal: React.FC<LuckyDrawModalProps> = ({
  userCoins,
  onSpendCoins,
  onAddCoins,
  onClose,
}) => {
  const [spinning, setSpinning] = useState(false);
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [winMessage, setWinMessage] = useState<string>('Cremey Won Coinsx500');

  const handleSpin = () => {
    if (spinning) return;
    if (!onSpendCoins(500)) {
      setWinMessage('Not enough coins (Requires 500 Coins)!');
      return;
    }
    setSpinning(true);
    const totalSteps = 18 + Math.floor(Math.random() * LUCKY_DRAW_PRIZES.length);
    let step = 0;

    const interval = setInterval(() => {
      step += 1;
      const currentIdx = step % LUCKY_DRAW_PRIZES.length;
      setActiveIndex(currentIdx);

      if (step >= totalSteps) {
        clearInterval(interval);
        const prize = LUCKY_DRAW_PRIZES[currentIdx];
        onAddCoins(prize.rewardCoins);
        setWinMessage(
          `🎉 You won ${prize.name} (+${prize.rewardCoins.toLocaleString()} Coins)!`
        );
        setSpinning(false);
      }
    }, 90);
  };

  return (
    <div className="absolute inset-0 z-[95] bg-black/75 flex items-center justify-center p-3 sm:p-4">
      <div
        className="w-full max-w-[min(100%,380px)] max-h-[90dvh] overflow-y-auto overscroll-y-contain rounded-3xl p-4 border-2 border-[#FFE082] shadow-2xl text-white relative"
        style={{
          background: 'radial-gradient(circle at 50% 30%, #B85D0B 0%, #542104 65%, #2B0F02 100%)',
        }}
      >
        <div className="flex items-center justify-between mb-2">
          <div>
            <h2 className="text-lg font-black text-[#FFE066] tracking-tight">
              ✨ Lucky Draw
            </h2>
            <p className="text-[11px] text-[#FFF2B2]">{winMessage}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Lucky Draw"
            className="w-7 h-7 rounded-full bg-black/40 text-white font-bold flex items-center justify-center text-xs"
          >
            ✕
          </button>
        </div>

        <div className="mb-2.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/40 border border-[#FFD54F]/50 text-xs font-bold text-[#FFD54F]">
          <span>🪙 Balance:</span>
          <span className="tabular-nums">{userCoins.toLocaleString()} Coins</span>
        </div>

        <div className="grid grid-cols-4 gap-1.5 bg-[#3A1503] p-2 rounded-2xl border-2 border-[#FFD54F]">
          {LUCKY_DRAW_PRIZES.map((prize, idx) => (
            <div
              key={prize.id}
              className={`rounded-xl p-1.5 flex flex-col items-center justify-center text-center border-2 transition-transform ${
                activeIndex === idx
                  ? 'border-[#FFFF00] bg-gradient-to-b from-[#FFE57F] to-[#E65100] scale-105 shadow-[0_0_15px_#FFD600]'
                  : 'border-[#D48817]/50 bg-[#572207]'
              }`}
            >
              <span className="text-xl mb-0.5">{prize.icon}</span>
              <span className="text-[10px] font-black text-[#FFF59D] leading-tight">
                {prize.label}
              </span>
              <span className="text-[8.5px] text-white/80">
                +{(prize.rewardCoins / 1000).toFixed(0)}K
              </span>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={handleSpin}
          disabled={spinning}
          className="mt-3 w-full h-11 rounded-full font-black text-base text-white shadow-lg border-2 border-[#FFF1A8] active:scale-95 transition-transform flex items-center justify-center gap-2"
          style={{
            background: 'linear-gradient(180deg, #FFEE65 0%, #FFB319 52%, #F27A09 100%)',
            textShadow: '0 2px 0 #B33E02',
          }}
        >
          {spinning ? 'Spinning Lucky Wheel...' : 'GO > Spin (500 Coins)'}
        </button>
      </div>
    </div>
  );
};

export const FruitGameModal = FruitPartyGameModal;

interface RankingModalProps {
  initialTab: 'charm' | 'cp' | 'family';
  userProfile?: UserProfileData;
  onClose: () => void;
  onOpenUserProfileHomepage?: (target: ProfileLookupTarget) => void;
  onSpendCoins?: (cost: number) => boolean;
  onOpenRoomById?: (roomId: string) => void;
}

export const RankingModal: React.FC<RankingModalProps> = ({
  initialTab,
  userProfile,
  onClose,
  onOpenUserProfileHomepage,
  onSpendCoins,
  onOpenRoomById,
}) => {
  const [tab, setTab] = useState<'charm' | 'cp' | 'family'>(initialTab);
  const [liveTick, setLiveTick] = useState(0);
  const [familyToast, setFamilyToast] = useState<string | null>(null);
  const [showCreateFam, setShowCreateFam] = useState(false);
  const [newFamName, setNewFamName] = useState('');
  const [newFamTag, setNewFamTag] = useState('');
  const [showBindCpDrawer, setShowBindCpDrawer] = useState(false);

  const activeProfile = userProfile || loadGlobalCurrentUser() || DEFAULT_USER_PROFILE;

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    const onSync = () => setLiveTick((t) => t + 1);
    window.addEventListener('waki-user-profiles-updated', onSync);
    window.addEventListener('waki-ranking-updated', onSync);
    return () => {
      window.removeEventListener('waki-user-profiles-updated', onSync);
      window.removeEventListener('waki-ranking-updated', onSync);
    };
  }, []);

  const selfResolved = React.useMemo(
    () => resolveFullUserProfile({ currentUser: activeProfile }),
    [activeProfile, liveTick]
  );

  const liveCpList = React.useMemo(
    () => getLiveCpRankings(activeProfile),
    [activeProfile, liveTick]
  );

  const liveFamilies = React.useMemo(
    () => getLiveFamilyRankings(activeProfile),
    [activeProfile, liveTick]
  );

  const liveCharmSnapshot = React.useMemo(
    () =>
      getLiveLeaderboardSnapshot({
        category: 'charm',
        period: 'daily',
        region: 'Local',
        userProfile: activeProfile,
      }),
    [activeProfile, liveTick]
  );

  const showFamToast = (msg: string) => {
    setFamilyToast(msg);
    window.setTimeout(() => setFamilyToast((prev) => (prev === msg ? null : prev)), 2400);
  };

  const handleBoostCp = (cpId: string, coupleLabel: string) => {
    playUIClick('reward');
    if (onSpendCoins && !onSpendCoins(50_000)) {
      showFamToast('Need 50,000 Coins to send CP Love Boost!');
      return;
    }
    boostRealCpEntry(cpId, 2_500_000);
    setLiveTick((t) => t + 1);
    showFamToast(`💗 +2.5M CP Love added to ${coupleLabel}!`);
  };

  const handleBoostFamily = (famId: string, famName: string) => {
    playUIClick('reward');
    if (onSpendCoins && !onSpendCoins(50_000)) {
      showFamToast('Need 50,000 Coins to boost Family Power!');
      return;
    }
    boostRealFamilyPower(famId, 5_000_000);
    setLiveTick((t) => t + 1);
    showFamToast(`🛡️ +5.0M Honor Power added to ${famName}!`);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-xs flex items-end md:items-center justify-center p-0 md:p-3">
      <div className="relative w-full md:max-w-[460px] h-[100dvh] md:h-[min(88dvh,860px)] bg-[#000000] text-white rounded-none md:rounded-3xl overflow-hidden border-0 md:border md:border-[#FACC15]/30 shadow-[0_0_40px_rgba(0,0,0,0.95)] flex flex-col">
        {familyToast && (
          <div className="absolute top-14 left-1/2 -translate-x-1/2 z-50 px-3.5 py-1.5 rounded-full bg-[#111827] border border-[#FACC15]/60 text-[#FDE047] text-[11px] font-extrabold whitespace-nowrap shadow-lg">
            {familyToast}
          </div>
        )}

        {/* Royal Emerald-Gold & Black Header */}
        <div
          className="relative px-4 pt-[max(14px,env(safe-area-inset-top))] pb-3 shrink-0 border-b border-[#FACC15]/25"
          style={{
            background:
              tab === 'cp'
                ? 'radial-gradient(circle at 50% 0%, rgba(190,24,93,0.45) 0%, #09050C 68%, #000000 100%)'
                : tab === 'family'
                ? 'radial-gradient(circle at 50% 0%, rgba(13,148,136,0.45) 0%, #041014 68%, #000000 100%)'
                : 'radial-gradient(circle at 50% 0%, rgba(217,119,6,0.45) 0%, #100902 68%, #000000 100%)',
          }}
        >
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <img
                src={
                  tab === 'cp'
                    ? '/assets/home_royal_black/stage_cp_ranking.webp'
                    : tab === 'family'
                    ? '/assets/home_royal_black/stage_family_ranking.webp'
                    : '/assets/home_royal_black/stage_room_ranking.webp'
                }
                alt=""
                className="w-8 h-8 object-contain"
              />
              <div>
                <h2 className="text-[15px] font-black tracking-wide text-[#FEF08A]">
                  {tab === 'cp'
                    ? 'Real CP Couple Ranking'
                    : tab === 'family'
                    ? 'Real Family Honor Ranking'
                    : 'Real Charm Star Ranking'}
                </h2>
                <p className="text-[10px] text-white/60">
                  Live Real-Time Sync • Updates Instantly on Gifts
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Rankings"
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center font-bold text-xs text-white"
            >
              ✕
            </button>
          </div>

          <div className="grid grid-cols-3 gap-1.5 bg-white/8 p-1 rounded-xl border border-white/10">
            <button
              type="button"
              onClick={() => setTab('cp')}
              className={`py-1.5 rounded-lg text-[11.5px] font-extrabold transition-all ${
                tab === 'cp'
                  ? 'bg-gradient-to-r from-[#EC4899] to-[#BE185D] text-white shadow-sm'
                  : 'text-white/70 hover:text-white'
              }`}
            >
              CP Ranking
            </button>
            <button
              type="button"
              onClick={() => setTab('family')}
              className={`py-1.5 rounded-lg text-[11.5px] font-extrabold transition-all ${
                tab === 'family'
                  ? 'bg-gradient-to-r from-[#0D9488] to-[#0F766E] text-[#FEF08A] shadow-sm'
                  : 'text-white/70 hover:text-white'
              }`}
            >
              Family
            </button>
            <button
              type="button"
              onClick={() => setTab('charm')}
              className={`py-1.5 rounded-lg text-[11.5px] font-extrabold transition-all ${
                tab === 'charm'
                  ? 'bg-gradient-to-r from-[#F59E0B] to-[#B45309] text-black shadow-sm'
                  : 'text-white/70 hover:text-white'
              }`}
            >
              Charm
            </button>
          </div>
        </div>

        {/* Scrollable Real Leaderboard Body on #000000 Black */}
        <div className="flex-1 overflow-y-auto p-3 space-y-2.5 bg-[#000000]">
          {/* ==================== TAB 1: REAL LIVE CP RANKING ==================== */}
          {tab === 'cp' && (
            <>
              {/* Top #1 CP Couple Royal Stage Spotlight */}
              {liveCpList[0] && (
                <div
                  className="rounded-2xl p-3.5 border border-[#F472B6]/40 relative overflow-hidden"
                  style={{
                    background:
                      'radial-gradient(circle at 50% 25%, rgba(236,72,153,0.28) 0%, rgba(17,12,24,0.96) 72%, #050507 100%)',
                  }}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-black text-[#F9A8D4] tracking-wide">
                      👑 NO.1 ROYAL CP COUPLE
                    </span>
                    <span className="text-[11px] font-black text-[#FDE047] tabular-nums">
                      CP Lv.{liveCpList[0].cpLevel} • 💗 {formatRankingScore(liveCpList[0].cpPoints)}
                    </span>
                  </div>

                  <div className="flex items-center justify-center gap-4 my-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenUserProfileHomepage?.({
                          uid: liveCpList[0].uidA,
                          name: liveCpList[0].nameA,
                          avatar: liveCpList[0].avatarA,
                        });
                      }}
                      className="flex flex-col items-center gap-1 active:scale-95 transition-transform"
                    >
                      <ProfileAvatarFrameRenderer
                        userProfile={{
                          ...activeProfile,
                          uid: liveCpList[0].uidA,
                          nickname: liveCpList[0].nameA,
                          avatar: liveCpList[0].avatarA,
                          equippedFrame: 'bp_star_family_rose',
                        }}
                        size="sm"
                      />
                      <span className="text-[11px] font-bold text-white max-w-[96px] truncate">
                        {liveCpList[0].nameA}
                      </span>
                    </button>

                    <div className="flex flex-col items-center">
                      <div className="text-2xl leading-none animate-pulse">💞</div>
                      <span className="text-[9.5px] font-extrabold text-[#F9A8D4] mt-1">
                        Lv.{liveCpList[0].cpLevel}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenUserProfileHomepage?.({
                          uid: liveCpList[0].uidB,
                          name: liveCpList[0].nameB,
                          avatar: liveCpList[0].avatarB,
                        });
                      }}
                      className="flex flex-col items-center gap-1 active:scale-95 transition-transform"
                    >
                      <ProfileAvatarFrameRenderer
                        userProfile={{
                          ...activeProfile,
                          uid: liveCpList[0].uidB,
                          nickname: liveCpList[0].nameB,
                          avatar: liveCpList[0].avatarB,
                          equippedFrame: 'wing_star',
                        }}
                        size="sm"
                      />
                      <span className="text-[11px] font-bold text-white max-w-[96px] truncate">
                        {liveCpList[0].nameB}
                      </span>
                    </button>
                  </div>

                  <p className="text-center text-[10.5px] text-white/70 mt-1">
                    {liveCpList[0].sweetDeclaration}
                  </p>
                </div>
              )}

              {/* Bind My CP Partner Interactive Bar */}
              <div className="rounded-xl bg-[#0D1017] border border-[#F472B6]/30 p-2.5">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xs font-extrabold text-white">
                      💍 My Real CP Relationship
                    </div>
                    <div className="text-[10px] text-white/60">
                      Bind a CP partner & send gifts in rooms to climb #1 CP Stage!
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowBindCpDrawer((v) => !v)}
                    className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-[#EC4899] to-[#DB2777] text-white text-[11px] font-extrabold shrink-0 active:scale-95 transition-transform"
                  >
                    {showBindCpDrawer ? 'Close' : 'Bind CP'}
                  </button>
                </div>

                {showBindCpDrawer && (
                  <div className="mt-2.5 pt-2.5 border-t border-white/10 grid grid-cols-1 gap-1.5">
                    {(() => {
                      const realCandidates = getRealBindableUserProfiles(activeProfile.uid);
                      if (realCandidates.length === 0) {
                        return (
                          <div className="px-2.5 py-3 rounded-lg bg-white/5 border border-white/10 text-[11px] text-white/65 text-center">
                            Log in or register a second real user account to bind a real CP partner.
                          </div>
                        );
                      }
                      return realCandidates.map((cand) => (
                        <div
                          key={cand.uid}
                          className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-white/5 border border-white/10"
                        >
                          <div className="flex items-center gap-2">
                            <img
                              src={cand.avatar}
                              alt={cand.name}
                              referrerPolicy="no-referrer"
                              className="w-7 h-7 rounded-full object-cover border border-[#F472B6]"
                            />
                            <span className="text-xs font-bold text-white">{cand.name}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              playUIClick('reward');
                              if (onSpendCoins && !onSpendCoins(50_000)) {
                                showFamToast('Need 50,000 Coins for Golden CP Ring!');
                                return;
                              }
                              bindRealCpPartnerForUser(
                                activeProfile,
                                { uid: cand.uid, name: cand.name, avatar: cand.avatar },
                                50_000
                              );
                              setShowBindCpDrawer(false);
                              setLiveTick((t) => t + 1);
                              showFamToast(`💍 Bound CP with ${cand.name}! Live on CP Ranking!`);
                            }}
                            className="px-2.5 py-1 rounded-md bg-[#FACC15] text-black text-[10.5px] font-black active:scale-95"
                          >
                            💍 Bind (50K)
                          </button>
                        </div>
                      ));
                    })()}
                  </div>
                )}
              </div>

              {/* Full Sorted Live CP Couples List */}
              {liveCpList.map((cp, idx) => (
                <div
                  key={cp.id}
                  className={`flex items-center justify-between p-2.5 rounded-2xl border transition-all ${
                    cp.isCurrentUserCouple
                      ? 'bg-[#1D1020] border-[#F472B6]/60'
                      : 'bg-[#0B0E14] border-white/10'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`w-5 text-center font-black text-xs tabular-nums ${
                        idx === 0
                          ? 'text-[#FACC15]'
                          : idx === 1
                          ? 'text-[#93C5FD]'
                          : idx === 2
                          ? 'text-[#FDBA74]'
                          : 'text-white/50'
                      }`}
                    >
                      #{idx + 1}
                    </span>

                    <div className="flex items-center -space-x-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenUserProfileHomepage?.({
                            uid: cp.uidA,
                            name: cp.nameA,
                            avatar: cp.avatarA,
                          });
                        }}
                        className="w-9 h-9 rounded-full overflow-hidden border-2 border-[#F472B6]"
                      >
                        <img
                          src={cp.avatarA}
                          alt={cp.nameA}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenUserProfileHomepage?.({
                            uid: cp.uidB,
                            name: cp.nameB,
                            avatar: cp.avatarB,
                          });
                        }}
                        className="w-9 h-9 rounded-full overflow-hidden border-2 border-[#38BDF8]"
                      >
                        <img
                          src={cp.avatarB}
                          alt={cp.nameB}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </button>
                    </div>

                    <div className="min-w-0 ml-1">
                      <div className="text-xs font-extrabold text-white truncate">
                        {cp.nameA} <span className="text-[#F472B6]">💞</span> {cp.nameB}
                      </div>
                      <div className="text-[10px] text-white/60 flex items-center gap-1.5 tabular-nums">
                        <span className="text-[#F9A8D4] font-bold">CP Lv.{cp.cpLevel}</span>
                        <span>·</span>
                        <span className="text-[#FDE047] font-bold">
                          💗 {formatRankingScore(cp.cpPoints)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0 ml-2">
                    {cp.linkedRoomId && onOpenRoomById && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenRoomById(cp.linkedRoomId!);
                        }}
                        className="px-2 py-1 rounded-lg bg-white/10 text-white/90 text-[10px] font-bold hover:bg-white/20"
                      >
                        Live
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleBoostCp(cp.id, `${cp.nameA} & ${cp.nameB}`)}
                      className="px-2.5 py-1.5 rounded-lg bg-gradient-to-r from-[#F472B6] to-[#DB2777] text-white text-[10.5px] font-extrabold active:scale-95 transition-transform"
                    >
                      +Boost
                    </button>
                  </div>
                </div>
              ))}
            </>
          )}

          {/* ==================== TAB 2: REAL LIVE FAMILY RANKING ==================== */}
          {tab === 'family' && (
            <>
              {/* Current User Family Status + Create Family Trigger */}
              <div className="rounded-2xl bg-[#091518] border border-[#14B8A6]/35 p-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold text-[#FEF08A] truncate">
                      {selfResolved.joinedFamily
                        ? `🛡️ My Family: ${selfResolved.joinedFamily.name} [${selfResolved.joinedFamily.tag}]`
                        : '🛡️ No Family Joined Yet'}
                    </div>
                    <div className="text-[10.5px] text-white/65 mt-0.5">
                      {selfResolved.joinedFamily
                        ? `Members ${selfResolved.joinedFamily.members}/${selfResolved.joinedFamily.maxMembers} • Room gifts boost Family Power live!`
                        : 'Join a top Family below or create your own Royal Family!'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowCreateFam((v) => !v)}
                    className="px-2.5 py-1.5 rounded-lg bg-gradient-to-r from-[#FACC15] to-[#D97706] text-black text-[11px] font-black shrink-0 active:scale-95"
                  >
                    {showCreateFam ? 'Cancel' : '+ Create'}
                  </button>
                </div>

                {showCreateFam && (
                  <div className="mt-2.5 pt-2.5 border-t border-white/10 flex flex-col gap-2">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={newFamName}
                        onChange={(e) => setNewFamName(e.target.value)}
                        placeholder="Family Name (e.g. ROYAL KINGS)"
                        className="flex-1 px-3 py-1.5 rounded-lg bg-black/70 border border-white/20 text-xs text-white focus:outline-none focus:border-[#FACC15]"
                      />
                      <input
                        type="text"
                        value={newFamTag}
                        onChange={(e) => setNewFamTag(e.target.value.slice(0, 4))}
                        placeholder="TAG"
                        className="w-20 px-2.5 py-1.5 rounded-lg bg-black/70 border border-white/20 text-xs text-white uppercase focus:outline-none focus:border-[#FACC15]"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (!newFamName.trim()) {
                          showFamToast('Enter a Family Name first!');
                          return;
                        }
                        playUIClick('reward');
                        const created = createAndJoinCustomFamily(newFamName, newFamTag || 'STAR');
                        setNewFamName('');
                        setNewFamTag('');
                        setShowCreateFam(false);
                        setLiveTick((t) => t + 1);
                        showFamToast(`👑 Created & Joined ${created.name}!`);
                      }}
                      className="w-full py-2 rounded-lg bg-emerald-500 text-black font-black text-xs active:scale-[0.99]"
                    >
                      Found Royal Family as Patriarch
                    </button>
                  </div>
                )}
              </div>

              {/* Ranked Live Families List */}
              {liveFamilies.map((fam) => (
                <div
                  key={fam.id}
                  className={`flex items-center justify-between p-2.5 rounded-2xl border transition-all ${
                    fam.isJoinedByMe
                      ? 'bg-[#091E22] border-[#2DD4BF]/60'
                      : 'bg-[#0B0E14] border-white/10'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-5 text-center font-black text-xs tabular-nums ${
                        fam.rank === 1
                          ? 'text-[#FACC15]'
                          : fam.rank === 2
                          ? 'text-[#93C5FD]'
                          : fam.rank === 3
                          ? 'text-[#FDBA74]'
                          : 'text-white/50'
                      }`}
                    >
                      #{fam.rank}
                    </span>

                    <img
                      src={resolveAssetUrl(fam.crestImage)}
                      alt={fam.name}
                      decoding="sync"
                      loading="eager"
                      referrerPolicy="no-referrer"
                      className="w-11 h-11 rounded-xl object-cover border-2 border-[#FACC15]/80 shrink-0"
                    />

                    <div className="min-w-0">
                      <div className="font-extrabold text-xs text-white flex items-center gap-1.5 truncate">
                        <span className="truncate">{fam.name}</span>
                        <span className="text-[10px] text-[#5EEAD4] font-black">[{fam.tag}]</span>
                      </div>
                      <div className="text-[10px] text-white/60 mt-0.5 tabular-nums">
                        👥 {fam.members}/{fam.maxMembers} · 🎙️ {fam.activeRoomsCount} Live · Leader:{' '}
                        {fam.leaderName}
                      </div>
                      <div className="text-[10.5px] font-black text-[#FDE047] mt-0.5 tabular-nums">
                        ⚡ Power {formatRankingScore(fam.numericPower)} ({fam.power})
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-1.5 shrink-0 ml-2">
                    <button
                      type="button"
                      onClick={() => {
                        playUIClick('reward');
                        if (fam.isJoinedByMe) {
                          leaveFamilyForCurrentUser();
                          showFamToast(`Left ${fam.name}`);
                        } else {
                          joinFamilyForCurrentUser(fam.id);
                          showFamToast(`🛡️ Joined ${fam.name}!`);
                        }
                        setLiveTick((t) => t + 1);
                      }}
                      className={`px-3 py-1 rounded-lg text-[10.5px] font-extrabold active:scale-95 transition-transform ${
                        fam.isJoinedByMe
                          ? 'bg-emerald-600 text-white'
                          : 'bg-[#FACC15] text-black'
                      }`}
                    >
                      {fam.isJoinedByMe ? 'Joined ✓' : 'Join'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleBoostFamily(fam.id, fam.name)}
                      className="px-2.5 py-0.5 rounded-md bg-white/10 hover:bg-white/20 text-[#FEF08A] text-[9.5px] font-bold"
                    >
                      +Boost Power
                    </button>
                  </div>
                </div>
              ))}
            </>
          )}

          {/* ==================== TAB 3: REAL LIVE CHARM RANKING ==================== */}
          {tab === 'charm' &&
            liveCharmSnapshot.entries.map((item, idx) => {
              const resolvedItem = resolveFullUserProfile({
                uid: item.sidTag?.code || item.id,
                name: item.name,
                avatar: item.avatar,
                currentUser: activeProfile,
              });

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenUserProfileHomepage?.({
                      uid: resolvedItem.uid,
                      name: resolvedItem.nickname,
                      avatar: resolvedItem.avatar,
                    });
                  }}
                  className="w-full flex items-center justify-between p-2.5 rounded-2xl bg-[#0B0E14] hover:bg-white/8 border border-white/10 text-left active:scale-[0.99] transition-all"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-5 text-center font-black text-xs tabular-nums ${
                        idx === 0
                          ? 'text-[#FACC15]'
                          : idx === 1
                          ? 'text-[#93C5FD]'
                          : idx === 2
                          ? 'text-[#FDBA74]'
                          : 'text-white/50'
                      }`}
                    >
                      #{idx + 1}
                    </span>
                    <ProfileAvatarFrameRenderer
                      userProfile={resolvedItem.userProfileForFrame}
                      size="xs"
                    />
                    <div className="min-w-0">
                      <div className="font-bold text-xs text-white truncate">
                        {resolvedItem.nickname}
                      </div>
                      <div className="text-[10px] text-white/55 tabular-nums">
                        ID: {resolvedItem.uid} · Lv.{resolvedItem.userLevel}
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0 ml-2">
                    <div className="text-xs font-black text-[#FACC15] tabular-nums">
                      🔥 {formatRankingScore(item.score)}
                    </div>
                    <div className="text-[9.5px] text-white/60 font-semibold">Profile ›</div>
                  </div>
                </button>
              );
            })}
        </div>
      </div>
    </div>
  );
};

export const WinCelebrationOverlay: React.FC<{
  event: WinCelebrationEvent;
}> = () => null;


