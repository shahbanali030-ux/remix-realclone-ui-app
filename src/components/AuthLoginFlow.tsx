import React, { useState, useRef, useEffect } from 'react';
import type { ConfirmationResult, User as FirebaseUser } from 'firebase/auth';
import { ASSETS } from '../data/mockData';
import { resolveAssetUrl } from '../utils/assetRegistry';
import { IndiaFlagIcon } from './RoomCoverPosters';
import { playUIClick } from '../utils/uiSound';
import {
  BLUEPRINT_LIMITS,
  FIREBASE_OAUTH_HANDLER_URI,
  FIREBASE_PROJECT_ID,
  allocateUniquePermanentAppUid,
  classifyFirebaseAuthError,
  clearRecaptchaVerifier,
  compressImageFileToDataUrl,
  computeDeterministic8DigitUid,
  detectLoginProviderFromUser,
  encodeShopFrameStyleForCloud,
  ensureStarterPinFramesInBackpack,
  extractReadableErrorMessage,
  fetchExistingCloudUserAccount,
  getRealUserBackpackSync,
  isUsableRenderMediaUrl,
  normalizeMobileToE164,
  registerFirstTimeCloudUserAccount,
  resolveCustomFrameMediaUrl,
  sendMobileOtpCode,
  signInWithFacebookPopup,
  signInWithGooglePopup,
  signOutFirebaseAccount,
  verifyMobileOtpCode,
  type CloudUserAccountDoc,
  type SupportedAppLoginMethod,
} from '../lib/firebase';

export type FrameAnimationStyle =
  | 'none'
  | 'pin_frame_1'
  | 'pin_frame_2'
  | 'pin_frame_3'
  | 'pin_frame_4'
  | 'dragon_crown'
  | 'wing_star'
  | 'royal_gold'
  | 'customer_care'
  | 'coin_seller'
  | 'crown_leader'
  | 'silver_shield'
  | 'bp_gold_wing_heart'
  | 'bp_vip1_ice_wolf'
  | 'bp_star_family_rose'
  | 'bp_star_family_crimson'
  | 'bp_emerald_halo_ring'
  | 'bp_solar_halo_ring'
  | 'vip_frame_1'
  | 'vip_frame_2'
  | 'vip_frame_3'
  | 'vip_frame_4'
  | 'vip_frame_5'
  | 'vip_frame_6'
  | 'vip_frame_7'
  | 'vip_frame_8'
  | `sf_${string}`;

export const PIN_ANIMATED_FRAME_URLS: Record<
  'pin_frame_1' | 'pin_frame_2' | 'pin_frame_3' | 'pin_frame_4',
  string
> = {
  pin_frame_1: '/assets/pin_frames/pin_frame_1.webp',
  pin_frame_2: '/assets/pin_frames/pin_frame_2.webp',
  pin_frame_3: '/assets/pin_frames/pin_frame_3.webp',
  pin_frame_4: '/assets/pin_frames/pin_frame_4.webp',
};

export type EntryMountStyle = 'royal_chariot' | 'dragon_entry' | 'star_wings';

export type BackpackSlotCategory =
  | 'ring'
  | 'keepsake'
  | 'frame'
  | 'car'
  | 'entrance'
  | 'entry_effect'
  | 'lucky_account'
  | 'profile_card_bg'
  | 'bubble';

export type BackpackActiveItemsMap = Record<BackpackSlotCategory, string | null>;

export interface UserProfileData {
  authUid?: string;
  isLoggedIn: boolean;
  loginMethod: 'google' | 'facebook' | 'discord' | 'phone' | 'guest';
  nickname: string;
  uid: string;
  gender: 'male' | 'female';
  birthday: string;
  country: string;
  bio: string;
  avatar: string;
  frameStyle: FrameAnimationStyle;
  equippedFrame?: FrameAnimationStyle;
  customFrameUrl?: string | null;
  equippedCar?: string | null;
  customCarUrl?: string | null;
  equippedEntryEffectUrl?: string | null;
  equippedEntryEffectFormat?: string | null;
  equippedEntryEffectName?: string | null;
  equippedRing?: string | null;
  equippedBadge?: string | null;
  equippedEntrance?: string | null;
  hasClaimedBestReward: boolean;
  phoneOrEmail: string;
  vipLevel?: number;
  equippedTitleTag?: string;
  equippedStatusTag?: string;
  equippedBadgeId?: 'headset_verified' | 'trader_verified' | 'crown_leader' | 'silver_shield';
  equippedEntryMount?: EntryMountStyle;
  equippedBackpackItems?: BackpackActiveItemsMap;
}

export const DEFAULT_USER_PROFILE: UserProfileData = {
  authUid: 'shahban_ali_41062499',
  isLoggedIn: true,
  loginMethod: 'guest',
  nickname: 'shahban ali',
  uid: '41062499',
  gender: 'male',
  birthday: '2002-08-15',
  country: 'India',
  bio: 'Official Cheery Star Member',
  avatar: ASSETS.SEAT3_BOY_AVATAR,
  frameStyle: 'pin_frame_1',
  equippedFrame: 'pin_frame_1',
  equippedCar: null,
  equippedRing: null,
  equippedBadge: null,
  equippedEntrance: null,
  hasClaimedBestReward: false,
  phoneOrEmail: '',
  equippedBackpackItems: {
    ring: null,
    keepsake: null,
    frame: 'pin-anim-frame-1',
    car: null,
    entrance: null,
    entry_effect: null,
    lucky_account: null,
    profile_card_bg: null,
    bubble: null,
  },
};

/**
 * Synchronizes currentUser state across localStorage ('currentUser' & 'cheery_star_user_profile_v2')
 * and window.currentUser so equippedFrame, equippedCar, equippedRing, and equippedBadge
 * are globally accessible across Profile Page, Room Seats (No.1 to No.15), and Rank Lists.
 */
export const syncGlobalCurrentUser = (
  profile: UserProfileData,
  emitEvent = true
): UserProfileData => {
  const isFrameRemoved =
    profile.equippedFrame === 'none' ||
    (!profile.equippedFrame && profile.frameStyle === 'none');
  const activeFrame = (
    isFrameRemoved
      ? 'none'
      : profile.equippedFrame || profile.frameStyle || 'pin_frame_1'
  ) as FrameAnimationStyle;
  const activeCar =
    profile.equippedCar ??
    profile.equippedBackpackItems?.car ??
    profile.equippedEntryMount ??
    null;
  const activeRing =
    profile.equippedRing ??
    profile.equippedBackpackItems?.ring ??
    null;
  const activeBadge =
    profile.equippedBadge ??
    profile.equippedBadgeId ??
    profile.equippedBackpackItems?.keepsake ??
    null;
  const activeEntrance =
    profile.equippedEntrance ??
    profile.equippedBackpackItems?.entrance ??
    null;

  const isBuiltInPinFrame = activeFrame in PIN_ANIMATED_FRAME_URLS;
  const candidateCustomFrame =
    isFrameRemoved || isBuiltInPinFrame
      ? null
      : resolveCustomFrameMediaUrl(activeFrame, profile.uid, profile.customFrameUrl);
  const resolvedCustomFrameUrl =
    candidateCustomFrame && isUsableRenderMediaUrl(candidateCustomFrame)
      ? resolveAssetUrl(candidateCustomFrame)
      : null;

  const mergedBackpackItems: BackpackActiveItemsMap = {
    ...(DEFAULT_USER_PROFILE.equippedBackpackItems as BackpackActiveItemsMap),
    ...(profile.equippedBackpackItems || {}),
  };
  if (isFrameRemoved) {
    mergedBackpackItems.frame = null;
  } else if (isBuiltInPinFrame) {
    mergedBackpackItems.frame = `pin-anim-frame-${activeFrame.slice(-1)}`;
  }

  const normalized: UserProfileData = {
    ...profile,
    avatar: profile.avatar ? resolveAssetUrl(profile.avatar) : ASSETS.BOY_CHIN_AVATAR,
    customFrameUrl: resolvedCustomFrameUrl,
    customCarUrl: profile.customCarUrl ? resolveAssetUrl(profile.customCarUrl) : profile.customCarUrl,
    equippedEntryEffectUrl: profile.equippedEntryEffectUrl
      ? resolveAssetUrl(profile.equippedEntryEffectUrl)
      : profile.equippedEntryEffectUrl,
    frameStyle: activeFrame,
    equippedFrame: activeFrame,
    equippedCar: activeCar,
    equippedRing: activeRing,
    equippedBadge: activeBadge,
    equippedEntrance: activeEntrance,
    equippedBackpackItems: mergedBackpackItems,
  };

  if (typeof window !== 'undefined') {
    (window as unknown as { currentUser: UserProfileData }).currentUser = normalized;
    try {
      const jsonStr = JSON.stringify(normalized);
      localStorage.setItem('currentUser', jsonStr);
      localStorage.setItem('cheery_star_user_profile_v2', jsonStr);
      if (normalized.authUid) {
        localStorage.setItem(`cheery_star_auth_cache_${normalized.authUid}`, jsonStr);
      }
    } catch {
      try {
        const lightCopy: UserProfileData = {
          ...normalized,
          equippedEntryEffectUrl:
            normalized.equippedEntryEffectUrl && normalized.equippedEntryEffectUrl.length > 400000
              ? null
              : normalized.equippedEntryEffectUrl,
          customCarUrl:
            normalized.customCarUrl && normalized.customCarUrl.length > 400000
              ? null
              : normalized.customCarUrl,
        };
        const lightJson = JSON.stringify(lightCopy);
        localStorage.setItem('currentUser', lightJson);
        localStorage.setItem('cheery_star_user_profile_v2', lightJson);
        if (lightCopy.authUid) {
          localStorage.setItem(`cheery_star_auth_cache_${lightCopy.authUid}`, lightJson);
        }
      } catch {
        // Ignore storage quota errors
      }
    }
    if (emitEvent) {
      queueMicrotask(() => {
        window.dispatchEvent(
          new CustomEvent('global-user-profile-synced', { detail: normalized })
        );
      });
    }
  }

  return normalized;
};

export const loadGlobalCurrentUser = (): UserProfileData => {
  if (typeof window !== 'undefined') {
    const inMemory = (window as unknown as { currentUser?: UserProfileData }).currentUser;
    if (inMemory && inMemory.uid) {
      return { ...inMemory, isLoggedIn: true };
    }
    try {
      const savedCurrent = localStorage.getItem('currentUser');
      if (savedCurrent) {
        const parsed = JSON.parse(savedCurrent) as Partial<UserProfileData>;
        if (parsed.uid) {
          const resolvedFrame = (parsed.equippedFrame ||
            parsed.frameStyle ||
            DEFAULT_USER_PROFILE.frameStyle) as FrameAnimationStyle;
          return syncGlobalCurrentUser(
            {
              ...DEFAULT_USER_PROFILE,
              ...parsed,
              isLoggedIn: true,
              frameStyle: resolvedFrame,
              equippedFrame: resolvedFrame,
            },
            false
          );
        }
      }
    } catch {
      // Ignore parse errors
    }
  }
  return syncGlobalCurrentUser(DEFAULT_USER_PROFILE, false);
};

const RANDOM_NICKNAMES = [
  '👑 ROYAL KING',
  '🦋 STAR ANGEL',
  '🔥 CHEERY STAR',
  '💎 SULTAN 786',
  '⚡ COSMIC PRINCE',
  '🌙 QUEEN ZOYA',
];

/**
 * Animated 3D Ruby Crown & Coiled Fire Dragon Avatar Frame
 * Exact frame from Screenshot 2 ('Me' Profile: 🖤SHEHZADA ↠) with live CSS/SVG animations
 */
export const ShehzadaDragonCrownFrame: React.FC<{
  avatarSrc?: string;
  avatarUrl?: string;
  alt?: string;
  onClick?: () => void;
}> = ({ avatarSrc, avatarUrl, alt = 'Avatar', onClick }) => {
  const resolvedSrc = avatarSrc || avatarUrl || ASSETS.SHEHZADA_AVATAR;
  return (
    <div
      onClick={onClick}
      className={`avatar-frame-container size-md shrink-0 select-none ${
        onClick ? 'cursor-pointer active:scale-95 transition-transform' : ''
      }`}
    >
      {/* Soft Golden-Crimson Aura Pulse (grid-area: 1 / 1) */}
      <div
        className="w-[92%] h-[92%] rounded-full pointer-events-none animate-pulse"
        style={{
          gridArea: '1 / 1',
          background:
            'radial-gradient(circle, rgba(251,191,36,0.45) 0%, rgba(220,38,38,0.22) 60%, transparent 78%)',
        }}
      />

      {/* Profile Image (grid-area: 1 / 1; border-radius: 50%; object-fit: cover;) */}
      <img
        src={resolvedSrc}
        alt={alt}
        referrerPolicy="no-referrer"
        className="avatar-profile-img border-[2px] border-[#FDE047] shadow-md bg-[#1a1a1a]"
      />

      {/* Rotating Subtle Shimmer Ring */}
      <svg
        className="avatar-frame-overlay animate-spin"
        style={{ animationDuration: '12s', zIndex: 2, '--avatar-frame-scale': '1.38' } as React.CSSProperties}
        viewBox="0 0 96 96"
      >
        <circle
          cx="48"
          cy="48"
          r="29.5"
          fill="none"
          stroke="#FEF08A"
          strokeWidth="1.2"
          strokeDasharray="6 14"
          opacity="0.75"
        />
      </svg>

      {/* Ornate 3D Ruby Crown & Coiled Fire Dragon SVG Frame Overlay */}
      <svg
        className="avatar-frame-overlay drop-shadow-[0_3px_6px_rgba(0,0,0,0.35)]"
        style={{ '--avatar-frame-scale': '1.38' } as React.CSSProperties}
        viewBox="0 0 96 96"
      >
        <defs>
          <linearGradient id="goldCrownGradAnim" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFFBEB" />
            <stop offset="30%" stopColor="#FDE047" />
            <stop offset="70%" stopColor="#D97706" />
            <stop offset="100%" stopColor="#78350F" />
          </linearGradient>
          <linearGradient id="rubyDragonGradAnim" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FCA5A5" />
            <stop offset="40%" stopColor="#EF4444" />
            <stop offset="85%" stopColor="#991B1B" />
            <stop offset="100%" stopColor="#450A0A" />
          </linearGradient>
        </defs>

        {/* Outer Coiled Dragon Ring */}
        <circle
          cx="48"
          cy="50"
          r="28"
          fill="none"
          stroke="url(#goldCrownGradAnim)"
          strokeWidth="4.5"
        />
        <circle
          cx="48"
          cy="50"
          r="30.5"
          fill="none"
          stroke="url(#rubyDragonGradAnim)"
          strokeWidth="2.2"
          strokeDasharray="12 5"
        />

        {/* Left & Right Dragon Wing / Flame Horns */}
        <path
          d="M18,52 C8,44 6,30 15,22 C13,32 17,38 22,42 Z"
          fill="url(#rubyDragonGradAnim)"
          stroke="url(#goldCrownGradAnim)"
          strokeWidth="1.2"
        />
        <path
          d="M78,52 C88,44 90,30 81,22 C83,32 79,38 74,42 Z"
          fill="url(#rubyDragonGradAnim)"
          stroke="url(#goldCrownGradAnim)"
          strokeWidth="1.2"
        />

        {/* Left & Right Golden Dragon Claws / Filigree */}
        <path
          d="M14,58 C8,62 12,72 22,72 C17,67 17,62 21,58 Z"
          fill="url(#goldCrownGradAnim)"
        />
        <path
          d="M82,58 C88,62 84,72 74,72 C79,67 79,62 75,58 Z"
          fill="url(#goldCrownGradAnim)"
        />

        {/* Top 3D Royal Ruby & Gold Crown */}
        <g className=" origin-center animate-[pulse_2.4s_ease-in-out_infinite]">
          <path
            d="M27,26 L22,11 L36,19 L48,5 L60,19 L74,11 L69,26 Z"
            fill="url(#goldCrownGradAnim)"
            stroke="#78350F"
            strokeWidth="1"
          />
          {/* Inner Velvet Cap of Crown */}
          <path d="M30,25 L36,15 L48,21 L60,15 L66,25 Z" fill="url(#rubyDragonGradAnim)" />
          {/* Crown Center Ruby Gem */}
          <polygon
            points="48,11 52,17 48,23 44,17"
            fill="#EF4444"
            stroke="#FEF08A"
            strokeWidth="1"
          />
          {/* Crown Pearls */}
          <circle cx="22" cy="10" r="2.2" fill="#FEF08A" />
          <circle cx="48" cy="4.5" r="2.6" fill="#FEF08A" />
          <circle cx="74" cy="10" r="2.2" fill="#FEF08A" />
        </g>

        {/* Bottom Dragon Tail Emblem & Red Gem */}
        <path
          d="M32,75 Q48,86 64,75 L58,83 Q48,90 38,83 Z"
          fill="url(#goldCrownGradAnim)"
          stroke="#78350F"
          strokeWidth="0.8"
        />
        <circle
          cx="48"
          cy="80"
          r="4.2"
          fill="url(#rubyDragonGradAnim)"
          stroke="#FEF08A"
          strokeWidth="1.2"
        />

        {/* Animated Sparkles */}
        <circle
          cx="14"
          cy="30"
          r="1.8"
          fill="#FFFBEB"
          className="animate-ping"
          style={{ animationDuration: '2.2s' }}
        />
        <circle
          cx="82"
          cy="30"
          r="1.8"
          fill="#FFFBEB"
          className="animate-ping"
          style={{ animationDuration: '2.8s' }}
        />
      </svg>
    </div>
  );
};

/**
 * Animated 3D Winged "Star Room" Frame for Seat No.3 (🦋 A YAN 🕊️) in Voice Room
 * Exact frame from Screenshot 4 with live wing shimmer & rotating star aura
 */
export const StarRoomWingedFrame: React.FC<{
  avatarSrc?: string;
  avatarUrl?: string;
  alt?: string;
}> = ({ avatarSrc, avatarUrl, alt = 'Seat 3 Avatar' }) => {
  const resolvedSrc = avatarSrc || avatarUrl || ASSETS.SEAT3_BOY_AVATAR;
  return (
    <div className="avatar-frame-container size-seat">
      {/* Subtle Golden Glow Pulse (grid-area: 1 / 1) */}
      <div
        className="w-[92%] h-[92%] rounded-full pointer-events-none animate-pulse"
        style={{
          gridArea: '1 / 1',
          background:
            'radial-gradient(circle, rgba(250,204,21,0.35) 0%, rgba(239,68,68,0.18) 65%, transparent 80%)',
        }}
      />

      {/* Base Circular Avatar (grid-area: 1 / 1; border-radius: 50%; object-fit: cover;) */}
      <img
        src={resolvedSrc}
        alt={alt}
        referrerPolicy="no-referrer"
        className="avatar-profile-img border-[1.5px] border-[#FBBF24]"
      />

      {/* Rotating Starlight Ring */}
      <svg
        className="avatar-frame-overlay animate-spin"
        style={{ animationDuration: '10s', zIndex: 2, '--avatar-frame-scale': '1.34' } as React.CSSProperties}
        viewBox="0 0 80 80"
      >
        <circle
          cx="40"
          cy="40"
          r="26"
          fill="none"
          stroke="#FEF08A"
          strokeWidth="1.1"
          strokeDasharray="5 12"
          opacity="0.8"
        />
      </svg>

      {/* Ornate Crimson-Gold Winged Frame Overlay */}
      <svg
        className="avatar-frame-overlay drop-shadow-[0_2px_6px_rgba(239,68,68,0.5)]"
        style={{ '--avatar-frame-scale': '1.42' } as React.CSSProperties}
        viewBox="0 0 90 90"
      >
        <defs>
          <linearGradient id="wingGoldGradAnim" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FEF08A" />
            <stop offset="50%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#DC2626" />
          </linearGradient>
        </defs>
        {/* Outer Golden Ring */}
        <circle
          cx="45"
          cy="45"
          r="26"
          fill="none"
          stroke="url(#wingGoldGradAnim)"
          strokeWidth="3.5"
        />
        {/* Left Feathered Wing */}
        <path
          d="M19 45 C8 38, 4 26, 12 18 C14 26, 18 30, 22 33 C12 28, 10 20, 18 14 C20 22, 24 27, 27 30"
          stroke="url(#wingGoldGradAnim)"
          strokeWidth="3"
          fill="none"
          strokeLinecap="round"
        />
        {/* Right Feathered Wing */}
        <path
          d="M71 45 C82 38, 86 26, 78 18 C76 26, 72 30, 68 33 C78 28, 80 20, 72 14 C70 22, 66 27, 63 30"
          stroke="url(#wingGoldGradAnim)"
          strokeWidth="3"
          fill="none"
          strokeLinecap="round"
        />
        {/* Top Crown Gem */}
        <polygon
          points="45,12 49,19 45,22 41,19"
          fill="#EF4444"
          stroke="#FEF08A"
          strokeWidth="1.2"
        />
        <circle cx="36" cy="18" r="2" fill="#FEF08A" />
        <circle cx="54" cy="18" r="2" fill="#FEF08A" />
      </svg>

      {/* Bottom Ribbon Pill: "Star Room" */}
      <div
        className="absolute -bottom-1 z-30 px-2 py-[1px] rounded-full border border-[#FEF08A] shadow-sm"
        style={{
          background: 'linear-gradient(90deg, #DC2626 0%, #F59E0B 50%, #DC2626 100%)',
        }}
      >
        <span className="text-[7.5px] font-black text-white tracking-tight leading-none block">
          Star Room
        </span>
      </div>
    </div>
  );
};

/**
 * Full-Screen Room Entry & Entry Effect Overlay (100vw x 100vh, position: fixed, z-index: 9999)
 * Preserves native embedded audio for MP4/SVGA entry videos (muted = false, autoplay, playsinline)
 * and automatically removes the player container once the animation finishes.
 */
export const RoomEntryZoomOverlay: React.FC<{
  userProfile: UserProfileData;
  roomTitle?: string;
  avatarFrameNode?: React.ReactNode;
  overrideEffectUrl?: string;
  overrideEffectFormat?: string;
  overrideEffectName?: string;
  isSoundEnabled?: boolean;
  layerMode?: 'foreground' | 'room-background';
  onComplete?: () => void;
}> = ({
  userProfile,
  roomTitle = 'Star Room',
  avatarFrameNode,
  overrideEffectUrl,
  overrideEffectFormat,
  overrideEffectName,
  isSoundEnabled = true,
  layerMode = 'foreground',
  onComplete,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const fallbackAudioRef = useRef<HTMLAudioElement | null>(null);
  const fallbackAudioStartedRef = useRef(false);
  const completedRef = useRef(false);
  const safetyTimerRef = useRef<number | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const isSoundEnabledRef = useRef(isSoundEnabled);
  isSoundEnabledRef.current = isSoundEnabled;

  const finishOnce = React.useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    if (safetyTimerRef.current !== null) {
      window.clearTimeout(safetyTimerRef.current);
      safetyTimerRef.current = null;
    }
    if (fallbackAudioRef.current) {
      try {
        fallbackAudioRef.current.pause();
        fallbackAudioRef.current.currentTime = 0;
      } catch {
        // Ignore cleanup errors
      }
      fallbackAudioRef.current = null;
    }
    if (videoRef.current) {
      try {
        videoRef.current.pause();
      } catch {
        // Ignore cleanup errors
      }
    }
    onCompleteRef.current?.();
  }, []);

  // Resolve active Entry Effect / Car from override props, equipped profile URL, or store_assets
  const resolvedEntryEffect = React.useMemo(() => {
    if (overrideEffectUrl) {
      const resolvedUrl = resolveAssetUrl(overrideEffectUrl) || overrideEffectUrl;
      const lower = resolvedUrl.toLowerCase();
      return {
        url: resolvedUrl,
        format:
          overrideEffectFormat ||
          (resolvedUrl.startsWith('data:video/') ||
          resolvedUrl.startsWith('blob:') ||
          lower.endsWith('.mp4')
            ? 'MP4'
            : 'SVGA'),
        name: overrideEffectName || 'VIP Entry Effect',
      };
    }

    const activeId =
      userProfile.equippedCar ||
      userProfile.equippedBackpackItems?.car ||
      userProfile.equippedBackpackItems?.entry_effect ||
      userProfile.equippedEntrance ||
      userProfile.equippedBackpackItems?.entrance;

    const directProfileUrl = userProfile.equippedEntryEffectUrl || userProfile.customCarUrl || '';
    if (directProfileUrl) {
      const resolvedUrl = resolveAssetUrl(directProfileUrl) || directProfileUrl;
      const lower = resolvedUrl.toLowerCase();
      return {
        url: resolvedUrl,
        format:
          userProfile.equippedEntryEffectFormat ||
          (resolvedUrl.startsWith('data:video/') ||
          resolvedUrl.startsWith('blob:') ||
          lower.endsWith('.mp4')
            ? 'MP4'
            : 'SVGA'),
        name: userProfile.equippedEntryEffectName || 'VIP Entry Effect',
      };
    }

    if (activeId === 'car-dragon-treasure-svga') {
      return {
        url:
          resolveAssetUrl('/assets/dragon_treasure_entry/dragon_treasure.mp4') ||
          '/assets/dragon_treasure_entry/dragon_treasure.mp4',
        format: 'MP4',
        name: "Dragon's Treasure",
      };
    }

    if (
      activeId === 'car-fire-dragon-svga' ||
      userProfile.equippedEntryMount === 'dragon_entry'
    ) {
      return {
        url: resolveAssetUrl('/assets/fire_dragon_entry/fire_dragon.mp4') || '/assets/fire_dragon_entry/fire_dragon.mp4',
        format: 'MP4',
        name: 'Fire Dragon',
      };
    }

    if (typeof window !== 'undefined') {
      try {
        const memList =
          (
            window as unknown as {
              __MEMORY_STORE_ASSETS__?: Array<Record<string, unknown>>;
            }
          ).__MEMORY_STORE_ASSETS__ || [];
        const rawStore = localStorage.getItem('store_assets');
        const lsList = rawStore ? (JSON.parse(rawStore) as Array<Record<string, unknown>>) : [];
        const combinedMap = new Map<string, Record<string, unknown>>();
        [...memList, ...lsList].forEach((item) => {
          if (item && typeof item.id === 'string' && !combinedMap.has(item.id)) {
            combinedMap.set(item.id, item);
          }
        });
        const storeList = Array.from(combinedMap.values());

        const exactMatch = activeId
          ? storeList.find(
              (item) =>
                item.id === activeId &&
                (item.category === 'entry_effect' || item.assetType === 'Entry Effect')
            )
          : undefined;

        const fallbackMatch =
          exactMatch ||
          storeList.find(
            (item) =>
              (item.category === 'entry_effect' || item.assetType === 'Entry Effect') &&
              Boolean(item.thumbnailDataUrl || item.svgaUrl)
          );

        if (fallbackMatch) {
          const mediaUrl = String(fallbackMatch.thumbnailDataUrl || fallbackMatch.svgaUrl || '');
          if (
            mediaUrl &&
            (mediaUrl.startsWith('data:') ||
              mediaUrl.startsWith('blob:') ||
              mediaUrl.startsWith('http') ||
              mediaUrl.startsWith('/'))
          ) {
            const resolvedUrl = resolveAssetUrl(mediaUrl) || mediaUrl;
            const fmt = String(
              fallbackMatch.format ||
                (resolvedUrl.startsWith('data:video/') || resolvedUrl.toLowerCase().endsWith('.mp4')
                  ? 'MP4'
                  : 'SVGA')
            );
            return {
              url: resolvedUrl,
              format: fmt,
              name: String(fallbackMatch.name || 'VIP Entry Effect'),
            };
          }
        }
      } catch {
        // Ignore parse errors
      }
    }

    return null;
  }, [
    overrideEffectUrl,
    overrideEffectFormat,
    overrideEffectName,
    userProfile.equippedBackpackItems,
    userProfile.equippedEntrance,
    userProfile.equippedCar,
    userProfile.equippedEntryMount,
    userProfile.equippedEntryEffectUrl,
    userProfile.equippedEntryEffectFormat,
    userProfile.equippedEntryEffectName,
    userProfile.customCarUrl,
  ]);

  const isMp4Video = Boolean(
    resolvedEntryEffect &&
      (resolvedEntryEffect.format === 'MP4' ||
        resolvedEntryEffect.url.startsWith('data:video/') ||
        resolvedEntryEffect.url.toLowerCase().endsWith('.mp4'))
  );

  const mp3FallbackUrl = React.useMemo(() => {
    if (!resolvedEntryEffect?.url) return null;
    if (resolvedEntryEffect.url.includes('/assets/dragon_treasure_entry/dragon_treasure.mp4')) {
      return '/assets/dragon_treasure_entry/dragon_treasure.mp3';
    }
    if (resolvedEntryEffect.url.includes('/assets/fire_dragon_entry/fire_dragon.mp4')) {
      return '/assets/fire_dragon_entry/fire_dragon.mp3';
    }
    return null;
  }, [resolvedEntryEffect]);

  const isFullSceneEntryVideo = Boolean(
    resolvedEntryEffect?.url?.includes('/assets/dragon_treasure_entry/dragon_treasure.mp4')
  );

  const startFallbackMp3Once = React.useCallback(() => {
    if (
      fallbackAudioStartedRef.current ||
      !isSoundEnabledRef.current ||
      !mp3FallbackUrl ||
      typeof Audio === 'undefined'
    ) {
      return;
    }
    fallbackAudioStartedRef.current = true;
    try {
      const audio = new Audio(mp3FallbackUrl);
      audio.volume = 0.95;
      audio.muted = !isSoundEnabledRef.current;
      fallbackAudioRef.current = audio;
      audio.play().catch(() => {
        fallbackAudioStartedRef.current = false;
      });
    } catch {
      fallbackAudioStartedRef.current = false;
    }
  }, [mp3FallbackUrl]);

  React.useEffect(() => {
    completedRef.current = false;
    fallbackAudioStartedRef.current = false;

    if (isMp4Video && videoRef.current) {
      const vid = videoRef.current;
      vid.volume = 1.0;
      vid.muted = !isSoundEnabledRef.current;

      const playPromise = vid.play();
      if (playPromise !== undefined) {
        playPromise.catch(() => {
          vid.muted = true;
          vid.play().catch(() => {});
          startFallbackMp3Once();
        });
      }

      const fallbackDurationMs = isFullSceneEntryVideo ? 14500 : 6500;
      safetyTimerRef.current = window.setTimeout(() => {
        finishOnce();
      }, fallbackDurationMs);

      return () => {
        if (safetyTimerRef.current !== null) {
          window.clearTimeout(safetyTimerRef.current);
          safetyTimerRef.current = null;
        }
        if (fallbackAudioRef.current) {
          try {
            fallbackAudioRef.current.pause();
            fallbackAudioRef.current.currentTime = 0;
          } catch {
            // Ignore cleanup
          }
          fallbackAudioRef.current = null;
        }
      };
    }

    // Non-video SVGA / GIF / 3D entry animations: finish automatically once complete
    const timer = window.setTimeout(() => {
      finishOnce();
    }, 3000);
    return () => window.clearTimeout(timer);
  }, [isMp4Video, isFullSceneEntryVideo, resolvedEntryEffect?.url, startFallbackMp3Once, finishOnce]);

  React.useEffect(() => {
    if (videoRef.current) {
      videoRef.current.muted = !isSoundEnabled;
    }
    if (fallbackAudioRef.current) {
      fallbackAudioRef.current.muted = !isSoundEnabled;
    }
  }, [isSoundEnabled]);

  const hasEquippedCar = Boolean(
    userProfile.equippedCar ||
      userProfile.equippedBackpackItems?.car ||
      userProfile.equippedEntryMount === 'royal_chariot'
  );
  const hasEquippedEntrance = Boolean(
    resolvedEntryEffect ||
      userProfile.equippedEntrance ||
      userProfile.equippedBackpackItems?.entrance ||
      userProfile.equippedBackpackItems?.entry_effect ||
      userProfile.equippedEntryMount === 'dragon_entry'
  );

  // Full-display MP4 Entry Effect:
  // - Inside a room (`room-background`), full-scene animations play behind seats/chat/buttons (`zIndex: 5`)
  //   and screen-blended black-matte animations play below the header/bottom toolbar (`zIndex: 35`) so all buttons & seats stay visible.
  // - In Shop Preview (`foreground`), renders at `zIndex: 9999` above modals.
  if (isMp4Video && resolvedEntryEffect?.url) {
    const resolvedOverlayZIndex =
      layerMode === 'room-background' ? (isFullSceneEntryVideo ? 5 : 35) : 9999;

    return (
      <div
        className="entry-effect-fullscreen-overlay"
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          zIndex: resolvedOverlayZIndex,
          pointerEvents: 'none',
          overflow: 'hidden',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          mixBlendMode: isFullSceneEntryVideo ? 'normal' : 'screen',
          WebkitMaskImage:
            layerMode === 'room-background'
              ? 'linear-gradient(180deg, rgba(0,0,0,0.08) 0%, rgba(0,0,0,1) 7%, rgba(0,0,0,1) 92%, rgba(0,0,0,0.4) 100%)'
              : 'linear-gradient(180deg, rgba(0,0,0,0.45) 0%, rgba(0,0,0,1) 6%, rgba(0,0,0,1) 92%, rgba(0,0,0,0.45) 100%)',
          maskImage:
            layerMode === 'room-background'
              ? 'linear-gradient(180deg, rgba(0,0,0,0.08) 0%, rgba(0,0,0,1) 7%, rgba(0,0,0,1) 92%, rgba(0,0,0,0.4) 100%)'
              : 'linear-gradient(180deg, rgba(0,0,0,0.45) 0%, rgba(0,0,0,1) 6%, rgba(0,0,0,1) 92%, rgba(0,0,0,0.45) 100%)',
        }}
      >
        <video
          ref={videoRef}
          src={resolvedEntryEffect.url}
          autoPlay
          loop={false}
          playsInline
          preload="auto"
          muted={!isSoundEnabled}
          onLoadedMetadata={(e) => {
            const vid = e.currentTarget;
            vid.volume = 1.0;
            vid.muted = !isSoundEnabledRef.current;
            if (Number.isFinite(vid.duration) && vid.duration > 0.5) {
              if (safetyTimerRef.current !== null) {
                window.clearTimeout(safetyTimerRef.current);
              }
              safetyTimerRef.current = window.setTimeout(() => {
                finishOnce();
              }, Math.ceil(vid.duration * 1000) + 450);
            }
            if (vid.paused) {
              vid.play().catch(() => {
                vid.muted = true;
                vid.play().catch(() => {});
                startFallbackMp3Once();
              });
            }
          }}
          onEnded={finishOnce}
          onError={finishOnce}
          style={{
            width: '100%',
            height: '100%',
            pointerEvents: 'none',
            objectFit: 'cover',
          }}
        />
        {layerMode === 'room-background' && isFullSceneEntryVideo && (
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: 0,
              pointerEvents: 'none',
              background:
                'linear-gradient(180deg, rgba(8,10,28,0.42) 0%, rgba(8,10,28,0.18) 46%, rgba(8,10,28,0.46) 100%)',
            }}
          />
        )}
      </div>
    );
  }

  return (
    <div
      className="entry-effect-fullscreen-overlay animate-[roomEntryFadeOut_3s_ease-out_forwards]"
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        zIndex: layerMode === 'room-background' ? 35 : 9999,
        pointerEvents: 'none',
        objectFit: 'cover',
      }}
    >
      <style>{`
        @keyframes roomEntryFadeOut {
          0% { opacity: 0; transform: scale(0.92); }
          14% { opacity: 1; transform: scale(1); }
          86% { opacity: 1; transform: scale(1); }
          100% { opacity: 0; transform: scale(1.04); visibility: hidden; }
        }
        @keyframes entryBannerSlide {
          0% { transform: translateY(24px) scale(0.9); opacity: 0; }
          22% { transform: translateY(0) scale(1); opacity: 1; }
          82% { transform: translateY(0) scale(1); opacity: 1; }
          100% { transform: translateY(-14px) scale(0.95); opacity: 0; }
        }
      `}</style>

      {/* FULL-SCREEN CUSTOM SVGA / GIF / PNG ENTRY EFFECT OVERLAY */}
      {resolvedEntryEffect?.url &&
        (resolvedEntryEffect.url.startsWith('data:image/') ||
          resolvedEntryEffect.url.startsWith('blob:') ||
          resolvedEntryEffect.url.startsWith('http') ||
          resolvedEntryEffect.url.startsWith('/src/')) &&
        !resolvedEntryEffect.url.endsWith('.svga') && (
          <img
            src={resolvedEntryEffect.url}
            alt={resolvedEntryEffect.name}
            referrerPolicy="no-referrer"
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              zIndex: 9999,
              pointerEvents: 'none',
              objectFit: 'cover',
            }}
          />
        )}

      {/* Radial Golden Burst & User Avatar Stage */}
      <div
        className="relative z-[10000] w-[300px] h-[320px] rounded-full flex flex-col items-center justify-center"
        style={{
          background:
            'radial-gradient(circle, rgba(250,204,21,0.36) 0%, rgba(220,38,38,0.2) 52%, transparent 74%)',
        }}
      >
        <div className="scale-125 mb-3">
          {avatarFrameNode || (
            <ShehzadaDragonCrownFrame avatarSrc={userProfile.avatar} alt={userProfile.nickname} />
          )}
        </div>

        {/* Equipped Car / Entrance Show HD 3D Entry Effect */}
        {(hasEquippedCar || hasEquippedEntrance || userProfile.equippedEntryMount) && (
          <div className="mb-2 flex flex-col items-center">
            {resolvedEntryEffect?.url &&
            (resolvedEntryEffect.url.startsWith('data:image/') ||
              resolvedEntryEffect.url.startsWith('blob:') ||
              resolvedEntryEffect.url.startsWith('/')) ? (
              <img
                src={resolveAssetUrl(resolvedEntryEffect.url)}
                alt={resolvedEntryEffect.name}
                decoding="sync"
                loading="eager"
                referrerPolicy="no-referrer"
                className="w-28 h-20 object-contain mb-1.5 drop-shadow-[0_6px_18px_rgba(250,204,21,0.75)] shop-hd-3d-img"
              />
            ) : (
              <img
                src={resolveAssetUrl(
                  hasEquippedCar
                    ? '/src/assets/images/shop_car_hd_3d_1791624579592.jpg'
                    : '/src/assets/images/shop_entrance_show_hd_3d_1791624589284.jpg'
                )}
                alt="Equipped VIP Entry Effect"
                decoding="sync"
                loading="eager"
                referrerPolicy="no-referrer"
                className="w-28 h-20 object-contain mb-1.5 drop-shadow-[0_6px_18px_rgba(250,204,21,0.75)] shop-hd-3d-img"
                style={{
                  maskImage: 'radial-gradient(ellipse at 50% 50%, #000000 58%, transparent 95%)',
                  WebkitMaskImage:
                    'radial-gradient(ellipse at 50% 50%, #000000 58%, transparent 95%)',
                }}
              />
            )}
            <div className="px-3.5 py-0.5 rounded-full bg-gradient-to-r from-[#FDE047] via-[#F59E0B] to-[#EA580C] text-[#451A03] text-[10.5px] font-black shadow-md border border-white/70">
              {resolvedEntryEffect?.name
                ? `✨ ${resolvedEntryEffect.name.toUpperCase()}`
                : hasEquippedCar
                ? '🏎️ VIP LUXURY CAR ENTRY'
                : hasEquippedEntrance
                ? '🦁 GOLDEN LION ENTRANCE SHOW'
                : userProfile.equippedEntryMount === 'royal_chariot'
                ? '🐎 3D ROYAL CHARIOT VIP ENTRY'
                : userProfile.equippedEntryMount === 'dragon_entry'
                ? '🐉 DRAGON LORD VIP ENTRY'
                : '🪽 CELESTIAL STAR WINGS ENTRY'}
            </div>
          </div>
        )}

        {/* Royal VIP Entry Banner */}
        <div
          className="px-4 py-1.5 rounded-full border border-[#FDE047] shadow-[0_0_20px_rgba(250,204,21,0.6)] flex items-center gap-2"
          style={{
            background: 'linear-gradient(90deg, #7F1D1D 0%, #B91C1C 50%, #7F1D1D 100%)',
            animation: 'entryBannerSlide 2.6s ease-out forwards',
          }}
        >
          <span className="px-1.5 py-0.2 rounded bg-gradient-to-r from-[#FDE047] to-[#F59E0B] text-[#78350F] text-[9px] font-black">
            {userProfile.equippedTitleTag || 'VIP ENTRY'}
          </span>
          <span className="text-xs font-extrabold text-[#FEF08A] truncate max-w-[140px]">
            {userProfile.nickname}
          </span>
          <IndiaFlagIcon />
        </div>

        <span className="mt-1.5 text-[10.5px] font-bold text-white/95 drop-shadow">
          Joined {roomTitle} ✨
        </span>
      </div>
    </div>
  );
};

/**
 * Post-Login "Best Reward" Celebration Modal for Every Logged-in User
 * Styled in the exact Royal Gold & Emerald Palace aesthetic
 */
export const BestRewardModal: React.FC<{
  userProfile: UserProfileData;
  onUpdateProfile?: (partial: Partial<UserProfileData>) => void;
  onClaimReward: (goToRoomImmediately?: boolean) => void;
  onClose?: () => void;
}> = ({ userProfile, onClaimReward }) => {
  return (
    <div className="absolute inset-0 z-50 bg-black/65 backdrop-blur-[2px] flex items-center justify-center p-4 select-none">
      <div
        className="w-full max-w-[325px] rounded-[24px] p-5 text-center relative overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.5)] border-2 border-[#DFB859]"
        style={{
          background: 'linear-gradient(180deg, #FBF8F0 0%, #F5EFE0 55%, #EFE7D4 100%)',
        }}
      >
        {/* Top Royal Header Badge */}
        <div
          className="mx-auto inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-[10.5px] font-black text-[#3B260E] shadow-xs border border-[#DFB859]"
          style={{
            background: 'linear-gradient(90deg, #FDE68A 0%, #F59E0B 50%, #FDE68A 100%)',
          }}
        >
          <span>👑</span>
          <span>WELCOME BEST REWARD</span>
          <span>✨</span>
        </div>

        <h3
          className="text-[20px] font-extrabold text-[#3B260E] mt-2 tracking-tight"
          style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
        >
          Welcome, {userProfile.nickname}!
        </h3>
        <p className="text-[11.5px] text-[#6C665D] mt-0.5 font-medium">
          Exclusive login gift pack unlocked for your account
        </p>

        {/* Center Animated Avatar Frame Preview */}
        <div className="my-3.5 flex flex-col items-center justify-center">
          <div className="scale-110">
            <ShehzadaDragonCrownFrame avatarSrc={userProfile.avatar} alt={userProfile.nickname} />
          </div>
          <span className="mt-2 text-[10.5px] font-extrabold text-[#92400E] bg-[#FEF3C7] px-2.5 py-0.5 rounded-full border border-[#F59E0B]/40">
            🐉 3D Dragon Crown Frame (Activated)
          </span>
        </div>

        {/* 3 Reward Cards Row */}
        <div className="grid grid-cols-3 gap-2 my-3">
          {/* Card 1: Coin Box */}
          <div className="rounded-xl p-2 bg-white border border-[#E2DAC7] flex flex-col items-center shadow-2xs">
            <img
              src={ASSETS.WALLET_TREASURE_CHEST}
              alt="Coin Box"
              referrerPolicy="no-referrer"
              className="w-9 h-9 rounded-lg object-cover border border-[#FDE047]"
            />
            <span className="text-[10.5px] font-extrabold text-[#2B2723] mt-1">
              +50,000,000
            </span>
            <span className="text-[9px] font-bold text-[#B45309]">Gold Coins</span>
          </div>

          {/* Card 2: Frame Animation */}
          <div className="rounded-xl p-2 bg-white border border-[#E2DAC7] flex flex-col items-center justify-between shadow-2xs">
            <span className="text-xl mt-0.5">👑</span>
            <span className="text-[10.5px] font-extrabold text-[#2B2723] mt-1">
              VIP Frame
            </span>
            <span className="text-[9px] font-bold text-[#B45309]">3D Animated</span>
          </div>

          {/* Card 3: Room Entry Zoom */}
          <div className="rounded-xl p-2 bg-white border border-[#E2DAC7] flex flex-col items-center justify-between shadow-2xs">
            <span className="text-xl mt-0.5">🚀</span>
            <span className="text-[10.5px] font-extrabold text-[#2B2723] mt-1">
              Entry Zoom
            </span>
            <span className="text-[9px] font-bold text-[#B45309]">Room Effect</span>
          </div>
        </div>

        {/* Claim Buttons */}
        <div className="mt-3.5 flex flex-col gap-2">
          <button
            type="button"
            onClick={() => {
              playUIClick('reward');
              onClaimReward(false);
            }}
            className="w-full h-[46px] rounded-full font-bold text-[15px] text-white active:scale-95 transition-transform"
            style={{
              background: 'linear-gradient(180deg, #48B96E 0%, #2C9751 52%, #1D7A3D 100%)',
              border: '1.5px solid #D4AF47',
              boxShadow:
                '0 5px 14px rgba(27, 118, 58, 0.3), inset 0 1.5px 0.5px rgba(255, 255, 255, 0.45)',
            }}
          >
            Claim Best Reward
          </button>
        </div>
      </div>
    </div>
  );
};

const COSMIC_LOGIN_ARTWORK_URL = '/assets/cheery_star_cosmic_login.jpg';

export function buildProfileFromCloudAccount(
  cloud: CloudUserAccountDoc,
  emailOrPhoneFallback = '',
  loginMethodOverride?: SupportedAppLoginMethod
): UserProfileData {
  let cachedCosmetics: Partial<UserProfileData> = {};
  if (typeof window !== 'undefined') {
    try {
      const raw = localStorage.getItem(`cheery_star_auth_cache_${cloud.authUid}`);
      if (raw) {
        cachedCosmetics = JSON.parse(raw) as Partial<UserProfileData>;
      }
    } catch {
      // ignore
    }
  }

  const nowMs = Date.now();
  const realBp = getRealUserBackpackSync(cloud.appUid).filter(
    (it) => it.expiresAtMs === 0 || it.expiresAtMs > nowMs
  );
  const equippedBpFrame = realBp.find(
    (it) => it.shopCategory === 'profile_photo_frame' && it.isEquipped
  );
  const equippedBpCar = realBp.find((it) => it.shopCategory === 'car' && it.isEquipped);
  const equippedBpEntrance = realBp.find(
    (it) => it.shopCategory === 'entrance_show' && it.isEquipped
  );
  const equippedBpRing = realBp.find((it) => it.shopCategory === 'ring' && it.isEquipped);
  const equippedBpKeepsake = realBp.find(
    (it) => it.shopCategory === 'keepsake' && it.isEquipped
  );
  const equippedBpLucky = realBp.find(
    (it) => it.shopCategory === 'lucky_account' && it.isEquipped
  );

  let resolvedFrame = (cloud.frameStyle ||
    cachedCosmetics.equippedFrame ||
    'pin_frame_1') as FrameAnimationStyle;

  if (
    resolvedFrame !== 'none' &&
    equippedBpFrame &&
    !equippedBpFrame.itemId.startsWith('pin-anim-frame-') &&
    (resolvedFrame === 'bp_gold_wing_heart' || resolvedFrame === 'pin_frame_1')
  ) {
    resolvedFrame = encodeShopFrameStyleForCloud(equippedBpFrame.itemId) as FrameAnimationStyle;
  }

  const isFrameRemoved = resolvedFrame === 'none';
  const isBuiltInPinFrame = resolvedFrame in PIN_ANIMATED_FRAME_URLS;
  const resolvedCustomFrameUrl =
    isFrameRemoved || isBuiltInPinFrame
      ? null
      : resolveCustomFrameMediaUrl(
          resolvedFrame,
          cloud.appUid,
          cachedCosmetics.customFrameUrl
        );

  const resolvedBpItems: BackpackActiveItemsMap = {
    ...(DEFAULT_USER_PROFILE.equippedBackpackItems as BackpackActiveItemsMap),
    ...(cachedCosmetics.equippedBackpackItems || {}),
    frame: isFrameRemoved
      ? null
      : isBuiltInPinFrame
      ? `pin-anim-frame-${resolvedFrame.slice(-1)}`
      : equippedBpFrame?.itemId ?? cachedCosmetics.equippedBackpackItems?.frame ?? null,
    car: equippedBpCar?.itemId ?? cachedCosmetics.equippedBackpackItems?.car ?? null,
    entrance:
      equippedBpEntrance?.itemId ?? cachedCosmetics.equippedBackpackItems?.entrance ?? null,
    entry_effect:
      equippedBpEntrance?.itemId ?? cachedCosmetics.equippedBackpackItems?.entry_effect ?? null,
    ring: equippedBpRing?.itemId ?? cachedCosmetics.equippedBackpackItems?.ring ?? null,
    keepsake:
      equippedBpKeepsake?.itemId ?? cachedCosmetics.equippedBackpackItems?.keepsake ?? null,
    lucky_account:
      equippedBpLucky?.itemId ?? cachedCosmetics.equippedBackpackItems?.lucky_account ?? null,
  };

  const resolvedMethod: UserProfileData['loginMethod'] =
    loginMethodOverride ||
    (cachedCosmetics.loginMethod === 'facebook' || cachedCosmetics.loginMethod === 'phone'
      ? cachedCosmetics.loginMethod
      : 'google');

  const activePlayableEntry = equippedBpEntrance || equippedBpCar;

  return {
    ...DEFAULT_USER_PROFILE,
    ...cachedCosmetics,
    authUid: cloud.authUid,
    isLoggedIn: true,
    loginMethod: resolvedMethod,
    uid: cloud.appUid,
    nickname: cloud.nickname,
    gender: cloud.gender,
    birthday: cloud.birthday,
    country: cloud.country,
    bio: cloud.bio,
    avatar: cloud.avatar || ASSETS.BOY_CHIN_AVATAR,
    frameStyle: resolvedFrame,
    equippedFrame: resolvedFrame,
    customFrameUrl: resolvedCustomFrameUrl,
    equippedCar: equippedBpCar?.itemId ?? cachedCosmetics.equippedCar ?? null,
    customCarUrl:
      (equippedBpCar && isUsableRenderMediaUrl(equippedBpCar.mediaUrl)
        ? equippedBpCar.mediaUrl
        : cachedCosmetics.customCarUrl) ?? null,
    equippedEntrance: equippedBpEntrance?.itemId ?? cachedCosmetics.equippedEntrance ?? null,
    equippedEntryEffectUrl:
      (activePlayableEntry && isUsableRenderMediaUrl(activePlayableEntry.mediaUrl)
        ? activePlayableEntry.mediaUrl
        : cachedCosmetics.equippedEntryEffectUrl) ?? null,
    equippedEntryEffectFormat:
      activePlayableEntry?.mediaFormat ?? cachedCosmetics.equippedEntryEffectFormat ?? null,
    equippedEntryEffectName:
      activePlayableEntry?.name ?? cachedCosmetics.equippedEntryEffectName ?? null,
    equippedRing: equippedBpRing?.itemId ?? cachedCosmetics.equippedRing ?? null,
    equippedBadge: equippedBpKeepsake?.itemId ?? cachedCosmetics.equippedBadge ?? null,
    equippedTitleTag:
      (equippedBpLucky ? equippedBpLucky.specialNumber || equippedBpLucky.name : undefined) ??
      cachedCosmetics.equippedTitleTag,
    equippedBackpackItems: resolvedBpItems,
    vipLevel: cloud.vipLevel,
    hasClaimedBestReward: cloud.hasClaimedBestReward,
    phoneOrEmail: emailOrPhoneFallback || cachedCosmetics.phoneOrEmail || '',
  };
}

const COUNTRY_DIAL_OPTIONS = [
  { code: '+91', label: 'India (+91)', short: '+91 IN', countryName: 'India' },
  { code: '+971', label: 'UAE (+971)', short: '+971 AE', countryName: 'UAE' },
  { code: '+966', label: 'Saudi Arabia (+966)', short: '+966 SA', countryName: 'Saudi Arabia' },
  { code: '+92', label: 'Pakistan (+92)', short: '+92 PK', countryName: 'Pakistan' },
  { code: '+880', label: 'Bangladesh (+880)', short: '+880 BD', countryName: 'India' },
  { code: '+977', label: 'Nepal (+977)', short: '+977 NP', countryName: 'India' },
  { code: '+1', label: 'USA / Canada (+1)', short: '+1 US', countryName: 'India' },
  { code: '+44', label: 'UK (+44)', short: '+44 GB', countryName: 'India' },
] as const;

function looksLikePhoneDigits(input: string): boolean {
  const trimmed = input.trim();
  if (!trimmed || trimmed.includes('@')) return false;
  const digits = trimmed.replace(/\D/g, '');
  return digits.length >= 6 && /^[\d+\-\s()]+$/.test(trimmed);
}

/**
 * 1:1 Cosmic "Cheery Star — Sign in to continue" Real Multi-Provider Cloud Login System
 * - Real Google Login (`GoogleAuthProvider` + `signInWithPopup`)
 * - Real Facebook Number / Account Login (`FacebookAuthProvider` + `signInWithPopup`)
 * - Real Mobile Number SMS OTP Login (`RecaptchaVerifier` + `signInWithPhoneNumber` + 6-digit OTP)
 * - Permanent One-Time 8-Digit User ID (`appUid`) persisted in Cloud Firestore across all 3 methods
 */
export const AuthLoginFlow: React.FC<{
  initialProfile: UserProfileData;
  pendingFirebaseUser?: FirebaseUser | null;
  onCompleteLoginDetails: (
    profile: UserProfileData,
    meta?: { isNewAccount: boolean; cloudAccount?: CloudUserAccountDoc }
  ) => void;
}> = ({ initialProfile, pendingFirebaseUser, onCompleteLoginDetails }) => {
  const [step, setStep] = useState<'login' | 'phone_otp' | 'facebook' | 'details'>('login');
  const [activeFbUser, setActiveFbUser] = useState<FirebaseUser | null>(
    pendingFirebaseUser || null
  );
  const [allocatedAppUid, setAllocatedAppUid] = useState<string>('');
  const [pendingPhoneHint, setPendingPhoneHint] = useState<string>('');
  const [isBusy, setIsBusy] = useState<boolean>(false);
  const [busyMessage, setBusyMessage] = useState<string>('');
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [authErrorBanner, setAuthErrorBanner] = useState<{
    title: string;
    message: string;
  } | null>(null);
  const [providerSetupModal, setProviderSetupModal] = useState<'phone' | 'facebook' | null>(
    null
  );

  // Step 1 Cosmic Login Interactive Fields
  const [usernameOrEmail, setUsernameOrEmail] = useState<string>('');
  const [passwordInput, setPasswordInput] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [rememberMe, setRememberMe] = useState<boolean>(true);
  const [userFieldFocused, setUserFieldFocused] = useState<boolean>(false);
  const [passFieldFocused, setPassFieldFocused] = useState<boolean>(false);

  // Mobile Number OTP State
  const [dialCode, setDialCode] = useState<string>('+91');
  const [phoneDigits, setPhoneDigits] = useState<string>('');
  const [otpConfirmation, setOtpConfirmation] = useState<ConfirmationResult | null>(null);
  const [otpSentToNumber, setOtpSentToNumber] = useState<string>('');
  const [otpDigits, setOtpDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [otpResendSec, setOtpResendSec] = useState<number>(0);

  // Facebook Number / Account State
  const [fbDialCode, setFbDialCode] = useState<string>('+91');
  const [fbMobileOrEmail, setFbMobileOrEmail] = useState<string>('');

  // First-Time Profile Registration State
  const [nickname, setNickname] = useState<string>(
    initialProfile.nickname && initialProfile.nickname !== 'Star User'
      ? initialProfile.nickname
      : ''
  );
  const [gender, setGender] = useState<'male' | 'female'>(initialProfile.gender || 'male');
  const [birthday, setBirthday] = useState<string>(initialProfile.birthday || '2002-08-15');
  const [country, setCountry] = useState<string>(initialProfile.country || 'India');
  const [avatar, setAvatar] = useState<string>(
    initialProfile.avatar || ASSETS.BOY_CHIN_AVATAR
  );

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const usernameInputRef = useRef<HTMLInputElement | null>(null);
  const passwordInputRef = useRef<HTMLInputElement | null>(null);
  const otpInputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const busyRequestIdRef = useRef<number>(0);
  const hydratedPendingUidRef = useRef<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showNotice = (msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => setToastMsg(null), 4200);
  };

  const startBusyOperation = (message: string): number => {
    setAuthErrorBanner(null);
    const nextOpId = busyRequestIdRef.current + 1;
    busyRequestIdRef.current = nextOpId;
    setIsBusy(true);
    setBusyMessage(message);
    return nextOpId;
  };

  const finishBusyOperation = (opId: number) => {
    if (busyRequestIdRef.current === opId) {
      setIsBusy(false);
      setBusyMessage('');
    }
  };

  const handleCancelBusyOperation = () => {
    busyRequestIdRef.current += 1;
    setIsBusy(false);
    setBusyMessage('');
    showNotice('Cancelled — choose any login option below.');
  };

  // Safety watchdog: guarantees no auth spinner can ever hang indefinitely in sandbox browsers
  useEffect(() => {
    if (!isBusy) return;
    const watchdog = window.setTimeout(() => {
      busyRequestIdRef.current += 1;
      setIsBusy(false);
      setBusyMessage('');
      setAuthErrorBanner({
        title: 'Sign-In Timed Out',
        message:
          'Popup ya cloud request se response nahi aaya. Popup allow karke niche Continue with Google dubara dabayein.',
      });
    }, 26000);
    return () => window.clearTimeout(watchdog);
  }, [isBusy]);

  // Cleanup reCAPTCHA verifier & toast timer on unmount
  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
      clearRecaptchaVerifier();
    };
  }, []);

  // Live 1-second OTP resend countdown timer
  useEffect(() => {
    if (otpResendSec <= 0) return;
    const timer = window.setInterval(() => {
      setOtpResendSec((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [otpResendSec]);


  /**
   * Synchronous, zero-spinner hydration if Firebase Auth already has a verified signed-in user
   * awaiting first-time profile creation. Never blocks login buttons or loops on re-renders!
   */
  useEffect(() => {
    if (!pendingFirebaseUser) {
      hydratedPendingUidRef.current = null;
      setActiveFbUser(null);
      return;
    }
    if (hydratedPendingUidRef.current === pendingFirebaseUser.uid) {
      return;
    }
    hydratedPendingUidRef.current = pendingFirebaseUser.uid;
    const previewUid = computeDeterministic8DigitUid(pendingFirebaseUser.uid, 0);
    setActiveFbUser(pendingFirebaseUser);
    setAllocatedAppUid((prev) => prev || previewUid);
    setPendingPhoneHint(pendingFirebaseUser.phoneNumber || '');
    const defaultName = (
      pendingFirebaseUser.displayName || `Star_${previewUid.slice(-4)}`
    ).slice(0, BLUEPRINT_LIMITS.NICKNAME_MAX);
    setNickname((prev) => prev || defaultName);
    if (pendingFirebaseUser.photoURL) {
      setAvatar(pendingFirebaseUser.photoURL);
    }
    setStep('details');
  }, [pendingFirebaseUser]);

  /**
   * Shared cloud lookup & 1-time permanent ID onboarding across Google, Facebook, and Mobile OTP.
   */
  const finalizeAuthenticatedFirebaseUser = async (
    fbUser: FirebaseUser,
    opId: number,
    phoneHint?: string
  ) => {
    hydratedPendingUidRef.current = fbUser.uid;
    const providerMeta = detectLoginProviderFromUser(fbUser);
    setBusyMessage('Loading your permanent ID from cloud...');

    const existingCloud = await fetchExistingCloudUserAccount(fbUser.uid);
    if (busyRequestIdRef.current !== opId) return;

    if (existingCloud) {
      const restoredProfile = buildProfileFromCloudAccount(
        existingCloud,
        providerMeta.contactLabel || phoneHint || '',
        providerMeta.loginMethod
      );
      finishBusyOperation(opId);
      onCompleteLoginDetails(restoredProfile, {
        isNewAccount: false,
        cloudAccount: existingCloud,
      });
      return;
    }

    // First-time user on this Google / Facebook / Mobile OTP account: allocate permanent 8-digit UID once
    let uniqueUid = computeDeterministic8DigitUid(fbUser.uid, 0);
    try {
      uniqueUid = await allocateUniquePermanentAppUid(fbUser.uid);
    } catch (uidErr) {
      console.warn('Preview UID allocation fallback used; atomic reservation will run on submit:', uidErr);
    }
    if (busyRequestIdRef.current !== opId) return;

    setActiveFbUser(fbUser);
    setAllocatedAppUid(uniqueUid);

    const resolvedPhone = fbUser.phoneNumber || phoneHint || '';
    setPendingPhoneHint(resolvedPhone);

    // Auto-select matching country from E.164 dial code when available
    if (resolvedPhone.startsWith('+')) {
      const matchedCountry = COUNTRY_DIAL_OPTIONS.find((opt) =>
        resolvedPhone.startsWith(opt.code)
      );
      if (matchedCountry) {
        setCountry(matchedCountry.countryName);
      }
    }

    const typedHandle =
      usernameOrEmail.trim() && !looksLikePhoneDigits(usernameOrEmail)
        ? usernameOrEmail.includes('@')
          ? usernameOrEmail.split('@')[0]
          : usernameOrEmail.trim()
        : '';

    const suggestedName = (
      typedHandle ||
      fbUser.displayName ||
      `Star_${uniqueUid.slice(-4)}`
    ).slice(0, BLUEPRINT_LIMITS.NICKNAME_MAX);

    setNickname(suggestedName);
    setAvatar(fbUser.photoURL || ASSETS.BOY_CHIN_AVATAR);
    setStep('details');
  };

  const handleDirectLogin = () => {
    playUIClick('reward');
    const existing = loadGlobalCurrentUser();
    const directUser: UserProfileData = syncGlobalCurrentUser({
      ...DEFAULT_USER_PROFILE,
      ...existing,
      nickname: usernameOrEmail.trim() || existing.nickname || DEFAULT_USER_PROFILE.nickname || 'shahban ali',
      uid: existing.uid || DEFAULT_USER_PROFILE.uid || '41062499',
      isLoggedIn: true,
      loginMethod: 'guest',
    });
    onCompleteLoginDetails(directUser, { isNewAccount: false });
  };

  const openMobileOtpScreen = () => {
    playUIClick('nav');
    setAuthErrorBanner(null);
    if (looksLikePhoneDigits(usernameOrEmail) && !phoneDigits) {
      const raw = usernameOrEmail.trim();
      if (raw.startsWith('+')) {
        const matched = COUNTRY_DIAL_OPTIONS.find((o) => raw.startsWith(o.code));
        if (matched) {
          setDialCode(matched.code);
          setPhoneDigits(raw.slice(matched.code.length).replace(/\D/g, ''));
        } else {
          setPhoneDigits(raw.replace(/\D/g, ''));
        }
      } else {
        setPhoneDigits(raw.replace(/\D/g, ''));
      }
    }
    setStep('phone_otp');
  };

  const openFacebookLoginScreen = () => {
    playUIClick('nav');
    setAuthErrorBanner(null);
    if (usernameOrEmail.trim() && !fbMobileOrEmail) {
      setFbMobileOrEmail(usernameOrEmail.trim());
    }
    setStep('facebook');
  };

  const handleSendMobileOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (isBusy) return;
    playUIClick('reward');

    const e164Phone = normalizeMobileToE164(dialCode, phoneDigits);
    if (!BLUEPRINT_LIMITS.PHONE_E164_PATTERN.test(e164Phone)) {
      showNotice('Kripya sahi country code aur mobile number dalein (e.g. 9876543210)');
      return;
    }

    const opId = startBusyOperation(`Sending 6-digit OTP to ${e164Phone}...`);
    try {
      const confirmation = await sendMobileOtpCode(e164Phone, 'firebase-recaptcha-container');
      if (busyRequestIdRef.current !== opId) return;
      setOtpConfirmation(confirmation);
      setOtpSentToNumber(e164Phone);
      setOtpDigits(['', '', '', '', '', '']);
      setOtpResendSec(30);
      showNotice(`OTP sent to ${e164Phone}`);
      window.setTimeout(() => {
        otpInputRefs.current[0]?.focus();
      }, 80);
    } catch (err) {
      if (busyRequestIdRef.current !== opId) return;
      const info = classifyFirebaseAuthError(err, 'phone');
      if (info.needsConsoleEnable) {
        setProviderSetupModal('phone');
      }
      setAuthErrorBanner({
        title: info.title,
        message: info.message,
      });
      showNotice(info.message);
    } finally {
      finishBusyOperation(opId);
    }
  };

  const handleVerifyMobileOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isBusy) return;
    if (!otpConfirmation) {
      void handleSendMobileOtp();
      return;
    }
    const code = otpDigits.join('').replace(/\D/g, '');
    if (code.length !== 6) {
      showNotice('Kripya pura 6-digit OTP code darj karein');
      return;
    }

    playUIClick('reward');
    const opId = startBusyOperation('Verifying OTP & checking permanent ID...');
    try {
      const fbUser = await verifyMobileOtpCode(otpConfirmation, code);
      if (busyRequestIdRef.current !== opId) return;
      await finalizeAuthenticatedFirebaseUser(fbUser, opId, otpSentToNumber);
    } catch (err) {
      if (busyRequestIdRef.current !== opId) return;
      const info = classifyFirebaseAuthError(err, 'phone');
      setAuthErrorBanner({
        title: info.title,
        message: info.message,
      });
      showNotice(info.message);
    } finally {
      finishBusyOperation(opId);
    }
  };

  const handleOtpDigitChange = (index: number, rawVal: string) => {
    const clean = rawVal.replace(/\D/g, '');
    if (!clean) {
      setOtpDigits((prev) => {
        const next = [...prev];
        next[index] = '';
        return next;
      });
      return;
    }
    // Support multi-digit paste or autofill into a single box
    if (clean.length > 1) {
      const chars = clean.slice(0, 6).split('');
      setOtpDigits((prev) => {
        const next = [...prev];
        for (let i = 0; i < 6; i++) {
          next[i] = chars[i] || '';
        }
        return next;
      });
      const focusIdx = Math.min(5, chars.length - 1);
      otpInputRefs.current[focusIdx]?.focus();
      return;
    }

    const digit = clean.slice(-1);
    setOtpDigits((prev) => {
      const next = [...prev];
      next[index] = digit;
      return next;
    });
    if (index < 5) {
      otpInputRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      otpInputRefs.current[index - 1]?.focus();
      setOtpDigits((prev) => {
        const next = [...prev];
        next[index - 1] = '';
        return next;
      });
    } else if (e.key === 'ArrowLeft' && index > 0) {
      otpInputRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < 5) {
      otpInputRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;
    e.preventDefault();
    const chars = pasted.split('');
    setOtpDigits([
      chars[0] || '',
      chars[1] || '',
      chars[2] || '',
      chars[3] || '',
      chars[4] || '',
      chars[5] || '',
    ]);
    otpInputRefs.current[Math.min(5, pasted.length - 1)]?.focus();
  };

  const handleRealFacebookLogin = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (isBusy) return;
    playUIClick('reward');

    let computedFbPhoneHint = '';
    const rawFb = fbMobileOrEmail.trim();
    if (rawFb && !rawFb.includes('@')) {
      const candidate = normalizeMobileToE164(fbDialCode, rawFb);
      if (BLUEPRINT_LIMITS.PHONE_E164_PATTERN.test(candidate)) {
        computedFbPhoneHint = candidate;
      }
    }

    const opId = startBusyOperation('Opening Facebook Sign-In...');
    try {
      const fbUser = await signInWithFacebookPopup(true);
      if (busyRequestIdRef.current !== opId) return;
      await finalizeAuthenticatedFirebaseUser(fbUser, opId, computedFbPhoneHint);
    } catch (err) {
      if (busyRequestIdRef.current !== opId) return;
      const info = classifyFirebaseAuthError(err, 'facebook');
      if (info.needsConsoleEnable) {
        setProviderSetupModal('facebook');
      }
      setAuthErrorBanner({
        title: info.title,
        message: info.message,
      });
      showNotice(info.message);
    } finally {
      finishBusyOperation(opId);
    }
  };

  const handlePrimaryCosmicSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (looksLikePhoneDigits(usernameOrEmail)) {
      openMobileOtpScreen();
      return;
    }
    handleDirectLogin();
  };

  const handleRandomNickname = () => {
    playUIClick('tap');
    const pool = RANDOM_NICKNAMES.filter((n) => n !== nickname);
    const pick = pool[Math.floor(Math.random() * pool.length)] || RANDOM_NICKNAMES[0];
    setNickname(pick.slice(0, BLUEPRINT_LIMITS.NICKNAME_MAX));
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const opId = startBusyOperation('Optimizing avatar photo...');
    try {
      const compressedDataUrl = await compressImageFileToDataUrl(file, 280, 0.78);
      if (busyRequestIdRef.current !== opId) return;
      setAvatar(compressedDataUrl);
      showNotice('Profile photo updated!');
    } catch {
      showNotice('Could not process selected photo');
    } finally {
      finishBusyOperation(opId);
    }
  };

  const handleFinishDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeFbUser || isBusy) {
      if (!activeFbUser) {
        setStep('login');
      }
      return;
    }

    playUIClick('reward');
    const opId = startBusyOperation('Creating your permanent 8-digit ID in cloud...');

    try {
      const providerMeta = detectLoginProviderFromUser(activeFbUser);
      const cleanName = (
        nickname.trim() ||
        activeFbUser.displayName ||
        `Star_${allocatedAppUid.slice(-4) || '7788'}`
      ).slice(0, BLUEPRINT_LIMITS.NICKNAME_MAX);

      const createdAccount = await registerFirstTimeCloudUserAccount({
        firebaseUser: activeFbUser,
        nickname: cleanName,
        gender,
        birthday,
        country,
        avatar,
        defaultAvatarFallback: ASSETS.BOY_CHIN_AVATAR,
        frameStyle: 'pin_frame_1',
        initialCoins: 0,
        phoneHint: pendingPhoneHint,
      });
      if (busyRequestIdRef.current !== opId) return;

      await ensureStarterPinFramesInBackpack({
        ownerAppUid: createdAccount.appUid,
        isNewAccount: true,
        activeFrameStyle: 'pin_frame_1',
      });

      const completedProfile = buildProfileFromCloudAccount(
        createdAccount,
        providerMeta.contactLabel || pendingPhoneHint || '',
        providerMeta.loginMethod
      );

      finishBusyOperation(opId);
      onCompleteLoginDetails(completedProfile, {
        isNewAccount: true,
        cloudAccount: createdAccount,
      });
    } catch (err) {
      if (busyRequestIdRef.current !== opId) return;
      const readable = extractReadableErrorMessage(err, 'Failed to create permanent ID');
      setAuthErrorBanner({
        title: 'Could Not Save Permanent ID',
        message: readable,
      });
      showNotice(`⚠️ ${readable.slice(0, 80)}`);
    } finally {
      finishBusyOperation(opId);
    }
  };

  const handleCopyText = async (val: string, label: string) => {
    try {
      await navigator.clipboard.writeText(val);
      showNotice(`${label} copied!`);
    } catch {
      showNotice(val);
    }
  };

  const showUsernameOverlayBacking = userFieldFocused || usernameOrEmail.length > 0;
  const showPasswordOverlayBacking = passFieldFocused || passwordInput.length > 0;
  const isPhoneTypedInMain = looksLikePhoneDigits(usernameOrEmail);

  return (
    <div className="relative w-full h-full flex flex-col justify-between overflow-hidden select-none bg-[#07030F] text-white">
      <style>{`
        @keyframes cosmicOtpPulseGlow {
          0%, 100% { opacity: 0.22; transform: scale(0.98); }
          50% { opacity: 0.55; transform: scale(1.03); }
        }
      `}</style>

      {/* Persistent Invisible reCAPTCHA Anchor for Real Firebase Mobile OTP */}
      <div
        id="firebase-recaptcha-container"
        className="fixed bottom-0 left-0 z-10 pointer-events-none"
      />

      {/* Toast Notification */}
      {toastMsg && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-50 max-w-[92%] truncate bg-[#120826]/95 text-[#E0F2FE] px-4 py-1.5 rounded-full text-[11.5px] font-bold shadow-[0_0_20px_rgba(59,130,246,0.55)] border border-[#60A5FA]/70">
          {toastMsg}
        </div>
      )}

      {/* Dismissible Inline Auth / Token-API / Popup Alert Card (Never Covers Login Buttons) */}
      {authErrorBanner && !isBusy && (
        <div className="absolute top-11 inset-x-3 z-40 rounded-2xl bg-[#1E0B2E]/96 border border-amber-400/80 px-3.5 py-2.5 shadow-[0_8px_28px_rgba(0,0,0,0.65)] space-y-2">
          <div className="flex items-start justify-between gap-2.5">
            <div className="min-w-0 space-y-0.5 text-left">
              <div className="text-[12px] font-extrabold text-amber-300 leading-tight">
                {authErrorBanner.title}
              </div>
              <p className="text-[11px] text-white/85 leading-snug">
                {authErrorBanner.message}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setAuthErrorBanner(null)}
              aria-label="Dismiss message"
              className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 text-white/85 flex items-center justify-center text-xs font-bold shrink-0 cursor-pointer"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* User-Cancellable Cloud Auth Overlay (Only Shown After Explicit Button Click) */}
      {isBusy && (
        <div className="absolute inset-0 z-50 bg-black/72 backdrop-blur-xs flex flex-col items-center justify-center gap-3.5 px-6 text-center">
          <div className="w-11 h-11 rounded-full border-3 border-[#60A5FA] border-t-transparent animate-spin" />
          <p className="text-xs font-extrabold text-[#E0F2FE] tracking-wide max-w-[270px]">
            {busyMessage || 'Connecting to Cloud...'}
          </p>
          <button
            type="button"
            onClick={handleCancelBusyOperation}
            className="mt-1 min-h-[38px] px-4 rounded-xl bg-white/12 hover:bg-white/20 border border-white/25 text-[12px] font-bold text-white cursor-pointer active:scale-95 transition-transform"
          >
            Cancel &amp; Back to Login Options
          </button>
        </div>
      )}

      {/* ================= STEP 1: COSMIC "CHEERY STAR" MULTI-PROVIDER LOGIN ================= */}
      {step === 'login' && (
        <form
          onSubmit={handlePrimaryCosmicSubmit}
          className="relative w-full h-full overflow-hidden bg-[#07030F]"
        >
          {/* Full-Bleed Cosmic Cheery Star Reference Artwork */}
          <img
            src={COSMIC_LOGIN_ARTWORK_URL}
            alt="Cheery Star — Sign in to continue"
            decoding="sync"
            loading="eager"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-fill pointer-events-none select-none"
          />

          {/* Subtle Live Cosmic Aura Shimmer Behind Crowned Diamond Shield */}
          <div
            className="absolute left-1/2 top-[18.5%] -translate-x-1/2 -translate-y-1/2 w-[190px] h-[190px] rounded-full pointer-events-none"
            style={{
              background:
                'radial-gradient(circle, rgba(96,165,250,0.28) 0%, rgba(139,92,246,0.12) 52%, transparent 74%)',
              animation: 'cosmicOtpPulseGlow 3.2s ease-in-out infinite',
            }}
          />

          {/* Top Real Cloud Permanent ID Kicker (or 1-Tap Resume if Firebase User Already Authenticated) */}
          <div className="absolute top-[max(10px,env(safe-area-inset-top))] inset-x-0 z-20 flex justify-center px-3">
            {activeFbUser ? (
              <button
                type="button"
                onClick={() => {
                  playUIClick('reward');
                  setAuthErrorBanner(null);
                  setStep('details');
                }}
                className="min-h-[32px] px-3.5 py-1 rounded-xl bg-[#0F172A]/92 border border-sky-400/75 text-[11px] font-extrabold text-sky-200 shadow-md active:scale-95 transition-transform cursor-pointer truncate max-w-full"
              >
                Finish Permanent ID ({allocatedAppUid || computeDeterministic8DigitUid(activeFbUser.uid, 0)}) ›
              </button>
            ) : (
              <span className="text-[11px] font-bold text-[#BAE6FD]/90 tracking-wide drop-shadow pointer-events-none">
                Google · Mobile OTP · Facebook — 1 Permanent ID Forever
              </span>
            )}
          </div>

          {/* 1. INTERACTIVE CAPSULE 1: Mobile Number / Facebook / Email Hint */}
          <div
            onClick={() => usernameInputRef.current?.focus()}
            style={{ top: '43.0%', height: '7.7%', left: '2.5%', right: '2.5%' }}
            className="absolute z-20 rounded-full flex items-center cursor-text"
          >
            <div
              style={{
                left: '17.2%',
                right: '7.5%',
                top: '21%',
                bottom: '21%',
                background: showUsernameOverlayBacking
                  ? 'linear-gradient(90deg, rgba(33,15,49,0.97) 0%, rgba(52,29,76,0.96) 52%, rgba(28,13,43,0.97) 100%)'
                  : 'transparent',
                boxShadow: showUsernameOverlayBacking
                  ? '0 0 10px rgba(33,15,49,0.9)'
                  : 'none',
              }}
              className="absolute rounded-full flex items-center px-2 transition-opacity duration-150"
            >
              <input
                ref={usernameInputRef}
                type="text"
                value={usernameOrEmail}
                maxLength={BLUEPRINT_LIMITS.NICKNAME_MAX}
                onFocus={() => setUserFieldFocused(true)}
                onBlur={() => setUserFieldFocused(false)}
                onChange={(e) => setUsernameOrEmail(e.target.value)}
                placeholder={
                  showUsernameOverlayBacking ? 'Mobile Number / Facebook / Email' : ''
                }
                aria-label="Mobile Number, Facebook, or Email"
                autoComplete="username"
                className="w-full h-full bg-transparent text-[13.5px] font-semibold text-white placeholder:text-white/60 focus:outline-none tracking-wide"
              />
            </div>
          </div>

          {/* 2. INTERACTIVE CAPSULE 2: Password + Eye Toggle */}
          <div
            onClick={() => passwordInputRef.current?.focus()}
            style={{ top: '51.9%', height: '7.7%', left: '2.5%', right: '2.5%' }}
            className="absolute z-20 rounded-full flex items-center cursor-text"
          >
            <div
              style={{
                left: '17.2%',
                right: '15.2%',
                top: '21%',
                bottom: '21%',
                background: showPasswordOverlayBacking
                  ? 'linear-gradient(90deg, rgba(33,15,49,0.97) 0%, rgba(52,29,76,0.96) 52%, rgba(28,13,43,0.97) 100%)'
                  : 'transparent',
                boxShadow: showPasswordOverlayBacking
                  ? '0 0 10px rgba(33,15,49,0.9)'
                  : 'none',
              }}
              className="absolute rounded-full flex items-center px-2 transition-opacity duration-150"
            >
              <input
                ref={passwordInputRef}
                type={showPassword ? 'text' : 'password'}
                value={passwordInput}
                onFocus={() => setPassFieldFocused(true)}
                onBlur={() => setPassFieldFocused(false)}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder={showPasswordOverlayBacking ? 'Password / OTP' : ''}
                aria-label="Password"
                autoComplete="current-password"
                className="w-full h-full bg-transparent text-[13.5px] font-semibold text-white placeholder:text-white/60 focus:outline-none tracking-wide"
              />
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                playUIClick('toggle');
                setShowPassword((prev) => !prev);
              }}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              style={{ right: '3.2%' }}
              className="absolute top-1/2 -translate-y-1/2 w-[44px] h-[44px] rounded-full flex items-center justify-center active:scale-90 transition-transform focus:outline-none cursor-pointer"
            >
              {showPassword && (
                <span className="w-[26px] h-[24px] rounded-full bg-[#241136]/95 flex items-center justify-center border border-[#E2E8F0]/45 shadow-xs">
                  <svg className="w-4 h-4 text-white" viewBox="0 0 24 24" fill="none">
                    <path
                      d="M2 12C4.2 7.6 7.8 5 12 5C16.2 5 19.8 7.6 22 12C19.8 16.4 16.2 19 12 19C7.8 19 4.2 16.4 2 12Z"
                      stroke="currentColor"
                      strokeWidth="2"
                    />
                    <circle cx="12" cy="12" r="3" fill="currentColor" />
                  </svg>
                </span>
              )}
            </button>
          </div>

          {/* 3. Remember Me Checkbox & OTP Quick Recovery */}
          <button
            type="button"
            role="checkbox"
            aria-checked={rememberMe}
            onClick={() => {
              playUIClick('toggle');
              setRememberMe((prev) => !prev);
            }}
            style={{ top: '60.1%', height: '4.4%', left: '2.4%', width: '36%' }}
            className="absolute z-20 flex items-center focus:outline-none cursor-pointer active:opacity-80"
          >
            {!rememberMe && (
              <span
                style={{ left: '2.2%', width: '16.5%', height: '62%' }}
                className="absolute rounded-[5px] bg-[#180C2B] border border-[#94A3B8]/80 block"
              />
            )}
          </button>

          <button
            type="button"
            onClick={openMobileOtpScreen}
            style={{ top: '60.1%', height: '4.4%', right: '2.2%', width: '34%' }}
            className="absolute z-20 focus:outline-none cursor-pointer active:opacity-75"
            aria-label="Login via Mobile OTP"
          />

          {/* 4. PRIMARY COSMIC CTA: Direct Login (Seedhe Login) */}
          <button
            type="submit"
            aria-label={isPhoneTypedInMain ? 'Continue with Mobile OTP' : 'Direct Login'}
            style={{ top: '65.1%', height: '8.1%', left: '2.4%', right: '2.4%' }}
            className="absolute z-20 rounded-full focus:outline-none active:scale-[0.985] transition-transform cursor-pointer overflow-hidden flex items-center justify-center gap-2.5 bg-gradient-to-r from-[#059669] via-[#10B981] to-[#047857] border border-[#6EE7B7]/90 shadow-[0_0_24px_rgba(16,185,129,0.7)]"
          >
            {isPhoneTypedInMain ? (
              <>
                <span className="w-6 h-6 rounded-full bg-emerald-400/25 border border-emerald-300/70 flex items-center justify-center shrink-0">
                  <svg className="w-3.5 h-3.5 text-emerald-200" viewBox="0 0 24 24" fill="none">
                    <rect
                      x="6"
                      y="2"
                      width="12"
                      height="20"
                      rx="3"
                      stroke="currentColor"
                      strokeWidth="2"
                    />
                    <circle cx="12" cy="18" r="1" fill="currentColor" />
                  </svg>
                </span>
                <span className="text-[15px] font-black text-white tracking-wide whitespace-nowrap">
                  Continue with Mobile OTP
                </span>
              </>
            ) : (
              <>
                <span className="w-6 h-6 rounded-full bg-white flex items-center justify-center shrink-0 shadow-xs">
                  <svg className="w-4 h-4 text-emerald-600" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                </span>
                <span className="text-[15px] font-black text-white tracking-wide drop-shadow whitespace-nowrap">
                  ⚡ Direct Login (Seedhe Login Karein)
                </span>
              </>
            )}
          </button>

          {/* 5. DEDICATED COSMIC DOCK: MOBILE NUMBER OTP & FACEBOOK NUMBER / LOGIN */}
          <div
            style={{ top: '74.2%', bottom: '0%', left: '0%', right: '0%' }}
            className="absolute z-20 px-3 pt-2.5 pb-[max(12px,env(safe-area-inset-bottom))] flex flex-col justify-between bg-gradient-to-t from-[#07030F] via-[#0B051B]/96 to-[#0E0722]/90 border-t border-white/12"
          >
            <div className="flex items-center gap-2 px-1">
              <div className="h-px flex-1 bg-white/15" />
              <span className="text-[11px] font-semibold text-white/70 whitespace-nowrap">
                Or sign in with Mobile OTP or Facebook
              </span>
              <div className="h-px flex-1 bg-white/15" />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {/* Mobile Number OTP Button */}
              <button
                type="button"
                onClick={openMobileOtpScreen}
                className="min-h-[48px] px-3 rounded-2xl flex items-center justify-center gap-2 bg-gradient-to-r from-[#065F46] via-[#059669] to-[#0D9488] border border-[#6EE7B7]/75 shadow-[0_4px_16px_rgba(16,185,129,0.32)] active:scale-[0.98] transition-transform cursor-pointer focus:outline-none"
              >
                <span className="w-6 h-6 rounded-full bg-white/18 flex items-center justify-center shrink-0">
                  <svg className="w-3.5 h-3.5 text-white" viewBox="0 0 24 24" fill="none">
                    <rect
                      x="6"
                      y="2"
                      width="12"
                      height="20"
                      rx="2.5"
                      stroke="currentColor"
                      strokeWidth="2"
                    />
                    <circle cx="12" cy="18" r="1" fill="currentColor" />
                  </svg>
                </span>
                <span className="text-[13px] font-extrabold text-white whitespace-nowrap">
                  Mobile OTP
                </span>
              </button>

              {/* Facebook Number / Account Login Button */}
              <button
                type="button"
                onClick={openFacebookLoginScreen}
                className="min-h-[48px] px-3 rounded-2xl flex items-center justify-center gap-2 bg-gradient-to-r from-[#1877F2] via-[#1D4ED8] to-[#1E40AF] border border-[#93C5FD]/80 shadow-[0_4px_16px_rgba(24,119,242,0.38)] active:scale-[0.98] transition-transform cursor-pointer focus:outline-none"
              >
                <span className="w-6 h-6 rounded-full bg-white flex items-center justify-center shrink-0">
                  <svg className="w-3.5 h-3.5 text-[#1877F2]" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M13.5 22v-8.2h2.8l.4-3.2h-3.2V8.5c0-.9.3-1.6 1.6-1.6h1.7V4.1c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3v2.3H7.3v3.2h2.8V22h3.4z" />
                  </svg>
                </span>
                <span className="text-[13px] font-extrabold text-white whitespace-nowrap">
                  Facebook Login
                </span>
              </button>
            </div>

            {/* Quick 3-Provider Direct Row */}
            <div className="flex items-center justify-center gap-5 pt-0.5 text-[11px] text-white/65">
              <button
                type="button"
                onClick={handleDirectLogin}
                className="min-h-[32px] px-1.5 text-emerald-400 font-bold hover:text-white transition-colors whitespace-nowrap cursor-pointer"
              >
                ⚡ Direct ID Login
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={openMobileOtpScreen}
                className="min-h-[32px] px-1.5 hover:text-white transition-colors whitespace-nowrap cursor-pointer"
              >
                SMS OTP (+91)
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={openFacebookLoginScreen}
                className="min-h-[32px] px-1.5 hover:text-white transition-colors whitespace-nowrap cursor-pointer"
              >
                Facebook Number
              </button>
            </div>
          </div>
        </form>
      )}

      {/* ================= STEP 1B: REAL MOBILE NUMBER + 6-DIGIT SMS OTP LOGIN ================= */}
      {step === 'phone_otp' && (
        <form
          onSubmit={handleVerifyMobileOtp}
          className="relative z-10 flex-1 flex flex-col justify-between px-4 sm:px-5 pt-[max(16px,env(safe-area-inset-top))] pb-[max(20px,env(safe-area-inset-bottom))] overflow-y-auto overscroll-y-contain"
          style={{
            background:
              'radial-gradient(ellipse at 50% 0%, #0F393B 0%, #100926 56%, #07030F 100%)',
          }}
        >
          <div className="space-y-4">
            {/* Top Bar */}
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  playUIClick('nav');
                  setStep('login');
                }}
                aria-label="Back to Login"
                className="w-11 h-11 rounded-full bg-white/8 border border-white/20 flex items-center justify-center text-white text-[24px] font-light active:scale-90 transition-transform cursor-pointer"
              >
                ‹
              </button>
              <div className="text-center">
                <h2 className="text-[18px] font-black text-white">Mobile Number OTP</h2>
                <p className="text-[11px] text-emerald-200/80">
                  Same number always restores your permanent ID
                </p>
              </div>
              <div className="w-11" />
            </div>

            {/* Country Code + Mobile Number Input */}
            <div className="space-y-2.5 pt-1">
              <label className="block text-[12px] font-semibold text-white/75">
                Enter Mobile Number
              </label>
              <div className="flex items-center gap-2">
                <div className="h-[50px] px-3 rounded-2xl bg-white/8 border border-white/20 flex items-center shrink-0">
                  <select
                    value={dialCode}
                    onChange={(e) => setDialCode(e.target.value)}
                    aria-label="Country Dial Code"
                    className="bg-transparent text-[14px] font-bold text-white focus:outline-none tabular-nums cursor-pointer"
                  >
                    {COUNTRY_DIAL_OPTIONS.map((opt) => (
                      <option
                        key={opt.code}
                        value={opt.code}
                        className="bg-[#120826] text-white"
                      >
                        {opt.short}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex-1 h-[50px] px-4 rounded-2xl bg-white/8 border border-white/20 focus-within:border-emerald-400 flex items-center">
                  <input
                    type="tel"
                    inputMode="numeric"
                    value={phoneDigits}
                    onChange={(e) =>
                      setPhoneDigits(e.target.value.replace(/[^\d+\s-]/g, '').slice(0, 16))
                    }
                    placeholder="98765 43210"
                    aria-label="Mobile Number"
                    className="w-full bg-transparent text-[16px] font-bold text-white placeholder:text-white/35 focus:outline-none tabular-nums tracking-wider"
                  />
                </div>
              </div>

              <button
                type="button"
                disabled={isBusy || (Boolean(otpConfirmation) && otpResendSec > 0)}
                onClick={() => void handleSendMobileOtp()}
                className="w-full min-h-[46px] rounded-2xl font-extrabold text-[14px] text-white bg-gradient-to-r from-[#059669] to-[#0D9488] border border-emerald-300/60 shadow-[0_4px_16px_rgba(16,185,129,0.3)] active:scale-[0.98] transition-transform cursor-pointer disabled:opacity-55 whitespace-nowrap"
              >
                {otpConfirmation
                  ? otpResendSec > 0
                    ? `Resend OTP in ${otpResendSec}s`
                    : 'Resend 6-Digit OTP'
                  : 'Send 6-Digit SMS OTP'}
              </button>
            </div>

            {/* 6-Digit OTP Entry Boxes */}
            <div className="pt-2 space-y-2.5">
              <div className="flex items-center justify-between text-[12px]">
                <span className="font-semibold text-white/80">6-Digit Verification OTP</span>
                {otpSentToNumber && (
                  <span className="text-emerald-300 font-bold tabular-nums">
                    Sent to {otpSentToNumber}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-6 gap-2">
                {otpDigits.map((digit, idx) => (
                  <input
                    key={idx}
                    ref={(el) => {
                      otpInputRefs.current[idx] = el;
                    }}
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={digit}
                    onChange={(e) => handleOtpDigitChange(idx, e.target.value)}
                    onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                    onPaste={handleOtpPaste}
                    aria-label={`OTP Digit ${idx + 1}`}
                    className={`h-[52px] rounded-xl text-center text-[20px] font-black tabular-nums bg-white/8 border transition-colors focus:outline-none ${
                      digit
                        ? 'border-emerald-400 text-white bg-emerald-500/15'
                        : 'border-white/20 text-white focus:border-emerald-300'
                    }`}
                  />
                ))}
              </div>

              <p className="text-[11.5px] text-white/55 leading-relaxed">
                Apna mobile number daalkar <strong className="text-white/85">Send 6-Digit SMS OTP</strong> dabayein. Aap chahe 100 saal baad isi number se login karein, aapka wahi purana Permanent ID khulega.
              </p>
            </div>
          </div>

          <div className="pt-4 space-y-2.5">
            <button
              type="submit"
              disabled={isBusy || !otpConfirmation || otpDigits.join('').length !== 6}
              className="w-full min-h-[52px] rounded-full font-extrabold text-[15.5px] text-white active:scale-[0.98] transition-transform cursor-pointer flex items-center justify-center gap-2 disabled:opacity-45 whitespace-nowrap"
              style={{
                background: 'linear-gradient(90deg, #065F46 0%, #059669 50%, #0D9488 100%)',
                border: '1.5px solid rgba(167,243,208,0.8)',
                boxShadow: '0 0 22px rgba(16,185,129,0.45)',
              }}
            >
              <span>Verify OTP &amp; Continue</span>
            </button>

            <button
              type="button"
              onClick={() => setProviderSetupModal('phone')}
              className="w-full min-h-[38px] text-[11.5px] font-semibold text-emerald-200/80 hover:text-white transition-colors cursor-pointer"
            >
              OTP nahi aa raha? Firebase Phone Auth setup dekhein
            </button>
          </div>
        </form>
      )}

      {/* ================= STEP 1C: REAL FACEBOOK NUMBER / ACCOUNT LOGIN ================= */}
      {step === 'facebook' && (
        <form
          onSubmit={(e) => void handleRealFacebookLogin(e)}
          className="relative z-10 flex-1 flex flex-col justify-between px-4 sm:px-5 pt-[max(16px,env(safe-area-inset-top))] pb-[max(20px,env(safe-area-inset-bottom))] overflow-y-auto overscroll-y-contain"
          style={{
            background:
              'radial-gradient(ellipse at 50% 0%, #172554 0%, #100826 58%, #07030F 100%)',
          }}
        >
          <div className="space-y-4">
            {/* Top Bar */}
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  playUIClick('nav');
                  setStep('login');
                }}
                aria-label="Back to Login"
                className="w-11 h-11 rounded-full bg-white/8 border border-white/20 flex items-center justify-center text-white text-[24px] font-light active:scale-90 transition-transform cursor-pointer"
              >
                ‹
              </button>
              <div className="text-center">
                <h2 className="text-[18px] font-black text-white">Facebook Login</h2>
                <p className="text-[11px] text-blue-200/85">
                  Login with Facebook Mobile Number or Account
                </p>
              </div>
              <div className="w-11" />
            </div>

            {/* Facebook Emblem Header */}
            <div className="pt-2 flex flex-col items-center text-center space-y-2">
              <div className="w-16 h-16 rounded-2xl bg-[#1877F2] border border-blue-300/60 shadow-[0_6px_24px_rgba(24,119,242,0.5)] flex items-center justify-center">
                <svg className="w-9 h-9 text-white" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M13.5 22v-8.2h2.8l.4-3.2h-3.2V8.5c0-.9.3-1.6 1.6-1.6h1.7V4.1c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3v2.3H7.3v3.2h2.8V22h3.4z" />
                </svg>
              </div>
              <p className="text-[12.5px] text-white/75 max-w-[310px] leading-relaxed">
                Jis mobile number ya email se aapka Facebook bana hai, usse sign in karein. Har Facebook account ko ek permanent 8-digit ID milta hai.
              </p>
            </div>

            {/* Optional Facebook Mobile Number / Email Field */}
            <div className="space-y-2 pt-1">
              <label className="block text-[12px] font-semibold text-white/75">
                Facebook Mobile Number or Email (Optional)
              </label>
              <div className="flex items-center gap-2">
                <div className="h-[50px] px-3 rounded-2xl bg-white/8 border border-white/20 flex items-center shrink-0">
                  <select
                    value={fbDialCode}
                    onChange={(e) => setFbDialCode(e.target.value)}
                    aria-label="Facebook Country Code"
                    className="bg-transparent text-[14px] font-bold text-white focus:outline-none tabular-nums cursor-pointer"
                  >
                    {COUNTRY_DIAL_OPTIONS.map((opt) => (
                      <option
                        key={opt.code}
                        value={opt.code}
                        className="bg-[#120826] text-white"
                      >
                        {opt.short}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex-1 h-[50px] px-3.5 rounded-2xl bg-white/8 border border-white/20 focus-within:border-blue-400 flex items-center gap-2">
                  <input
                    type="text"
                    value={fbMobileOrEmail}
                    onChange={(e) => setFbMobileOrEmail(e.target.value.slice(0, 80))}
                    placeholder="Facebook mobile number / email"
                    aria-label="Facebook mobile number or email"
                    className="w-full bg-transparent text-[14.5px] font-bold text-white placeholder:text-white/35 focus:outline-none tabular-nums"
                  />
                  {fbMobileOrEmail.trim() && (
                    <button
                      type="button"
                      onClick={() =>
                        void handleCopyText(
                          fbMobileOrEmail.includes('@')
                            ? fbMobileOrEmail.trim()
                            : normalizeMobileToE164(fbDialCode, fbMobileOrEmail),
                          'Facebook number'
                        )
                      }
                      className="px-2 py-1 rounded-lg bg-white/12 text-[11px] font-bold text-blue-200 hover:bg-white/20 shrink-0 cursor-pointer"
                    >
                      Copy
                    </button>
                  )}
                </div>
              </div>
              <p className="text-[11px] text-white/50">
                Tap Continue niche — official Facebook login window me apna Facebook mobile number aur password dalein.
              </p>
            </div>
          </div>

          <div className="pt-4 space-y-2.5">
            <button
              type="submit"
              disabled={isBusy}
              className="w-full min-h-[52px] rounded-full font-extrabold text-[15.5px] text-white active:scale-[0.98] transition-transform cursor-pointer flex items-center justify-center gap-2.5 disabled:opacity-55 whitespace-nowrap"
              style={{
                background: 'linear-gradient(90deg, #1877F2 0%, #1D4ED8 55%, #1E3A8A 100%)',
                border: '1.5px solid rgba(191,219,254,0.85)',
                boxShadow: '0 0 24px rgba(24,119,242,0.5)',
              }}
            >
              <span className="w-6 h-6 rounded-full bg-white flex items-center justify-center shrink-0">
                <svg className="w-3.5 h-3.5 text-[#1877F2]" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M13.5 22v-8.2h2.8l.4-3.2h-3.2V8.5c0-.9.3-1.6 1.6-1.6h1.7V4.1c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3v2.3H7.3v3.2h2.8V22h3.4z" />
                </svg>
              </span>
              <span>Continue with Facebook</span>
            </button>

            <button
              type="button"
              onClick={() => setProviderSetupModal('facebook')}
              className="w-full min-h-[38px] text-[11.5px] font-semibold text-blue-200/80 hover:text-white transition-colors cursor-pointer"
            >
              Facebook provider enable karne ke steps dekhein
            </button>
          </div>
        </form>
      )}

      {/* ================= STEP 2: FIRST-TIME PERMANENT PROFILE REGISTRATION ================= */}
      {step === 'details' && (
        <form
          onSubmit={handleFinishDetails}
          className="relative z-10 flex-1 flex flex-col justify-between gap-5 px-4 sm:px-5 pt-[max(16px,env(safe-area-inset-top))] pb-[max(20px,env(safe-area-inset-bottom))] overflow-y-auto overscroll-y-contain"
          style={{
            background:
              'radial-gradient(ellipse at 50% 0%, #23124F 0%, #100724 58%, #07030F 100%)',
          }}
        >
          <div>
            {/* Top Bar */}
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  playUIClick('nav');
                  setStep('login');
                }}
                aria-label="Back"
                className="w-11 h-11 rounded-full bg-white/8 border border-white/20 flex items-center justify-center text-white text-[24px] font-light active:scale-90 transition-transform cursor-pointer shrink-0"
              >
                ‹
              </button>
              <div className="text-center min-w-0">
                <span className="block text-[18px] font-black bg-gradient-to-r from-[#E0F2FE] via-[#BAE6FD] to-[#E9D5FF] bg-clip-text text-transparent">
                  Create Permanent ID
                </span>
                {allocatedAppUid && (
                  <span className="block mt-0.5 text-[11px] font-extrabold text-[#FEF08A] tabular-nums truncate">
                    Permanent UID: {allocatedAppUid} · Created Once Forever
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  playUIClick('nav');
                  hydratedPendingUidRef.current = null;
                  setActiveFbUser(null);
                  void signOutFirebaseAccount().catch(() => {});
                  setStep('login');
                }}
                title="Switch Account"
                className="min-h-[36px] px-2.5 rounded-xl bg-white/8 hover:bg-white/15 border border-white/20 text-[10.5px] font-bold text-white/85 cursor-pointer shrink-0"
              >
                Switch
              </button>
            </div>

            {/* 1. Circular Avatar with Live Animated Dragon Crown Frame + Camera Upload */}
            <div className="mt-3.5 flex flex-col items-center">
              <div className="relative">
                <div className="scale-110">
                  <ShehzadaDragonCrownFrame
                    avatarSrc={avatar}
                    alt={nickname || 'Avatar'}
                    onClick={() => fileInputRef.current?.click()}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  title="Upload photo"
                  className="absolute -bottom-1 -right-1 z-30 w-[32px] h-[32px] rounded-full border-2 border-white shadow flex items-center justify-center active:scale-90 transition-transform cursor-pointer"
                  style={{
                    background: 'linear-gradient(180deg, #60A5FA 0%, #2563EB 100%)',
                  }}
                >
                  <svg className="w-4 h-4 text-white" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M9 3L7.17 5H4C2.9 5 2 5.9 2 7V19C2 20.1 2.9 21 4 21H20C21.1 21 22 20.1 22 19V7C22 5.9 21.1 5 20 5H16.83L15 3H9ZM12 18C9.24 18 7 15.76 7 13C7 10.24 9.24 8 12 8C14.76 8 17 10.24 17 13C17 15.76 14.76 18 12 18Z" />
                  </svg>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarUpload}
                  className="hidden"
                />
              </div>
              <span className="mt-2 text-[11px] font-semibold text-white/65">
                Tap avatar to change photo
              </span>
            </div>

            {/* 2. Gender Selector (Male / Female — Immutable Once Saved) */}
            <div className="mt-4">
              <div className="grid grid-cols-2 gap-3.5">
                <button
                  type="button"
                  onClick={() => {
                    playUIClick('toggle');
                    setGender('male');
                  }}
                  className="h-[46px] rounded-full flex items-center justify-center gap-2 font-bold text-[15px] transition-all cursor-pointer"
                  style={
                    gender === 'male'
                      ? {
                          background:
                            'linear-gradient(90deg, rgba(37,99,235,0.45) 0%, rgba(79,70,229,0.55) 100%)',
                          border: '1.5px solid #93C5FD',
                          color: '#FFFFFF',
                          boxShadow: '0 0 16px rgba(59,130,246,0.38)',
                        }
                      : {
                          background: 'rgba(255,255,255,0.06)',
                          border: '1.5px solid rgba(255,255,255,0.16)',
                          color: 'rgba(255,255,255,0.6)',
                        }
                  }
                >
                  <span className="text-[#38BDF8] text-base font-black leading-none">♂</span>
                  <span>Male</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    playUIClick('toggle');
                    setGender('female');
                  }}
                  className="h-[46px] rounded-full flex items-center justify-center gap-2 font-bold text-[15px] transition-all cursor-pointer"
                  style={
                    gender === 'female'
                      ? {
                          background:
                            'linear-gradient(90deg, rgba(219,39,119,0.45) 0%, rgba(147,51,234,0.55) 100%)',
                          border: '1.5px solid #F9A8D4',
                          color: '#FFFFFF',
                          boxShadow: '0 0 16px rgba(236,72,153,0.38)',
                        }
                      : {
                          background: 'rgba(255,255,255,0.06)',
                          border: '1.5px solid rgba(255,255,255,0.16)',
                          color: 'rgba(255,255,255,0.6)',
                        }
                  }
                >
                  <span className="text-[#F472B6] text-base font-black leading-none">♀</span>
                  <span>Female</span>
                </button>
              </div>
              <p className="text-center text-[11px] text-white/50 mt-2">
                Your UID &amp; Gender are locked permanently on first registration
              </p>
            </div>

            {/* 3. Cosmic Nebula Capsule Form Rows (Nickname, Birthday, Country) */}
            <div className="mt-3.5 space-y-3">
              {/* Nickname Row */}
              <div
                className="h-[50px] rounded-full px-4 flex items-center justify-between gap-2"
                style={{
                  background:
                    'linear-gradient(90deg, rgba(30,17,56,0.92) 0%, rgba(46,25,78,0.88) 100%)',
                  border: '1.5px solid rgba(226,232,240,0.48)',
                }}
              >
                <span className="text-[13px] font-semibold text-white/65 w-[74px] shrink-0">
                  Nickname
                </span>
                <input
                  type="text"
                  required
                  minLength={BLUEPRINT_LIMITS.NICKNAME_MIN}
                  maxLength={BLUEPRINT_LIMITS.NICKNAME_MAX}
                  value={nickname}
                  onChange={(e) =>
                    setNickname(e.target.value.slice(0, BLUEPRINT_LIMITS.NICKNAME_MAX))
                  }
                  placeholder="Enter your nickname"
                  className="flex-1 bg-transparent text-[14.5px] font-bold text-white focus:outline-none min-w-0"
                />
                <button
                  type="button"
                  onClick={handleRandomNickname}
                  title="Random nickname"
                  className="w-9 h-9 flex items-center justify-center text-base active:rotate-90 transition-transform shrink-0 cursor-pointer"
                >
                  🎲
                </button>
              </div>

              {/* Birthday Row */}
              <div
                className="h-[50px] rounded-full px-4 flex items-center justify-between gap-2"
                style={{
                  background:
                    'linear-gradient(90deg, rgba(30,17,56,0.92) 0%, rgba(46,25,78,0.88) 100%)',
                  border: '1.5px solid rgba(226,232,240,0.48)',
                }}
              >
                <span className="text-[13px] font-semibold text-white/65 w-[74px] shrink-0">
                  Birthday
                </span>
                <input
                  type="date"
                  value={birthday}
                  onChange={(e) => setBirthday(e.target.value)}
                  className="flex-1 bg-transparent text-[14px] font-bold text-white focus:outline-none scheme-dark"
                />
                <span className="text-white/55 text-lg">›</span>
              </div>

              {/* Country Row */}
              <div
                className="h-[50px] rounded-full px-4 flex items-center justify-between gap-2"
                style={{
                  background:
                    'linear-gradient(90deg, rgba(30,17,56,0.92) 0%, rgba(46,25,78,0.88) 100%)',
                  border: '1.5px solid rgba(226,232,240,0.48)',
                }}
              >
                <span className="text-[13px] font-semibold text-white/65 w-[74px] shrink-0">
                  Country
                </span>
                <div className="flex-1 flex items-center gap-2">
                  <IndiaFlagIcon />
                  <select
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="bg-transparent text-[14.5px] font-bold text-white focus:outline-none flex-1 appearance-none"
                  >
                    <option value="India" className="bg-[#120826] text-white">
                      India
                    </option>
                    <option value="UAE" className="bg-[#120826] text-white">
                      UAE
                    </option>
                    <option value="Saudi Arabia" className="bg-[#120826] text-white">
                      Saudi Arabia
                    </option>
                    <option value="Pakistan" className="bg-[#120826] text-white">
                      Pakistan
                    </option>
                  </select>
                </div>
                <span className="text-white/55 text-lg">›</span>
              </div>
            </div>
          </div>

          {/* Bottom Enter Cheery Star Cosmic Sapphire Button */}
          <div>
            <button
              type="submit"
              disabled={isBusy}
              className="w-full h-[54px] rounded-full font-extrabold text-[16px] text-white active:scale-[0.98] transition-transform cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60 whitespace-nowrap"
              style={{
                background:
                  'linear-gradient(90deg, #1E3A8A 0%, #2563EB 48%, #4F46E5 78%, #1E1B4B 100%)',
                border: '1.5px solid rgba(191,219,254,0.8)',
                boxShadow:
                  '0 0 24px rgba(59,130,246,0.55), inset 0 1.5px 1px rgba(255,255,255,0.45)',
              }}
            >
              <span>Activate Permanent ID &amp; Enter</span>
              <span>✦</span>
            </button>
          </div>
        </form>
      )}

      {/* ================= FIREBASE CONSOLE PROVIDER SETUP GUIDE (PHONE / FACEBOOK) ================= */}
      {providerSetupModal && (
        <div
          className="absolute inset-0 z-50 bg-black/75 backdrop-blur-xs flex flex-col justify-end"
          onClick={() => setProviderSetupModal(null)}
        >
          <div
            className="w-full rounded-t-3xl bg-[#110924] border-t border-white/20 p-5 space-y-3.5 text-left shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1.5 bg-white/25 rounded-full mx-auto -mt-1 mb-1" />
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[16px] font-black text-white">
                {providerSetupModal === 'phone'
                  ? 'Enable Mobile OTP in Firebase Console'
                  : 'Enable Facebook Login in Firebase Console'}
              </h3>
              <button
                type="button"
                onClick={() => setProviderSetupModal(null)}
                aria-label="Close setup guide"
                className="w-8 h-8 rounded-full bg-white/10 text-white/80 flex items-center justify-center text-sm font-bold cursor-pointer shrink-0"
              >
                ✕
              </button>
            </div>

            <div className="text-[12px] text-white/80 space-y-2.5 leading-relaxed">
              <p>
                Firebase Project:{' '}
                <strong className="text-sky-300 font-mono">{FIREBASE_PROJECT_ID}</strong>
              </p>

              {providerSetupModal === 'phone' ? (
                <ol className="list-decimal pl-4 space-y-1.5 text-white/85">
                  <li>
                    Open <strong>Firebase Console</strong> → select project{' '}
                    <span className="font-mono text-sky-300">{FIREBASE_PROJECT_ID}</span>.
                  </li>
                  <li>
                    Go to <strong>Authentication → Sign-in method → Add new provider → Phone</strong>, turn <strong>Enable ON</strong>, and click <strong>Save</strong>.
                  </li>
                  <li>
                    Free testing tip: Under <strong>Phone numbers for testing</strong>, add your number (e.g.{' '}
                    <span className="font-mono text-emerald-300">+91 9876543210</span> ={' '}
                    <span className="font-mono text-emerald-300">123456</span>) to test OTP instantly without SMS billing; for live carrier SMS, enable Blaze billing on the project.
                  </li>
                </ol>
              ) : (
                <div className="space-y-2">
                  <ol className="list-decimal pl-4 space-y-1.5 text-white/85">
                    <li>
                      Open <strong>Meta for Developers</strong> (<span className="font-mono">developers.facebook.com</span>) → create/open your App → copy <strong>App ID</strong> &amp; <strong>App Secret</strong>.
                    </li>
                    <li>
                      In <strong>Firebase Console</strong> (<span className="font-mono text-sky-300">{FIREBASE_PROJECT_ID}</span>) → <strong>Authentication → Sign-in method → Facebook</strong> → turn <strong>Enable ON</strong> and paste App ID &amp; App Secret.
                    </li>
                    <li>
                      Paste this OAuth Redirect URI into Facebook Login → <strong>Valid OAuth Redirect URIs</strong>:
                    </li>
                  </ol>
                  <div className="p-2.5 rounded-xl bg-black/40 border border-white/15 flex items-center justify-between gap-2">
                    <span className="text-[11px] font-mono text-blue-200 truncate">
                      {FIREBASE_OAUTH_HANDLER_URI}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        void handleCopyText(FIREBASE_OAUTH_HANDLER_URI, 'OAuth Redirect URI')
                      }
                      className="px-2.5 py-1 rounded-lg bg-blue-600 text-white text-[11px] font-bold shrink-0 cursor-pointer"
                    >
                      Copy URI
                    </button>
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setProviderSetupModal(null)}
              className="w-full min-h-[44px] rounded-xl bg-white/12 hover:bg-white/18 text-white font-bold text-[13px] cursor-pointer"
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </div>
  );
};



