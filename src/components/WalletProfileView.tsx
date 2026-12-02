import React, { useState, useEffect, useRef } from 'react';
import { ASSETS, COIN_RATES, RoomItem } from '../data/mockData';
import { IndiaFlagIcon } from './RoomCoverPosters';
import {
  ShehzadaDragonCrownFrame,
  DEFAULT_USER_PROFILE,
  UserProfileData,
} from './AuthLoginFlow';
import {
  ProfileAvatarFrameRenderer,
  ProfileEquippedTagsRow,
} from './ShopAdminSystem';
import { SvipCenterModal, SVIP_TIERS_DATA, SvipTierNumber } from './SvipCenterModal';
import {
  USER_LEVEL_STEP_EXP,
  exchangeRealUserDiamondsForCoins,
  recordRealUserExp,
  resolveFullUserProfile,
} from '../data/userProfileStore';
import { formatRankingScore } from '../data/rankingStore';
import { readRealUserCheckInStreak, resolveUserMedalKit } from '../data/medalKitStore';
import { MedalEmblemGraphic } from './MedalOfHonorModal';

const LEVEL_UP_COIN_PARTICLES: {
  tx: string;
  tyPeak: string;
  tyEnd: string;
  rot: string;
  scale: string;
  dur: string;
  delay: string;
}[] = [
  { tx: '-88px', tyPeak: '-68px', tyEnd: '36px', rot: '-260deg', scale: '1.1', dur: '1.35s', delay: '0s' },
  { tx: '-62px', tyPeak: '-82px', tyEnd: '28px', rot: '-190deg', scale: '0.95', dur: '1.45s', delay: '0.12s' },
  { tx: '-38px', tyPeak: '-92px', tyEnd: '34px', rot: '-140deg', scale: '1.15', dur: '1.28s', delay: '0.06s' },
  { tx: '-16px', tyPeak: '-98px', tyEnd: '24px', rot: '-85deg', scale: '1.0', dur: '1.4s', delay: '0.18s' },
  { tx: '16px', tyPeak: '-98px', tyEnd: '24px', rot: '85deg', scale: '1.05', dur: '1.38s', delay: '0.08s' },
  { tx: '38px', tyPeak: '-92px', tyEnd: '34px', rot: '145deg', scale: '1.15', dur: '1.3s', delay: '0.15s' },
  { tx: '64px', tyPeak: '-82px', tyEnd: '28px', rot: '195deg', scale: '0.95', dur: '1.46s', delay: '0.04s' },
  { tx: '88px', tyPeak: '-68px', tyEnd: '36px', rot: '260deg', scale: '1.1', dur: '1.34s', delay: '0.2s' },
  { tx: '-74px', tyPeak: '-46px', tyEnd: '48px', rot: '-220deg', scale: '0.9', dur: '1.5s', delay: '0.24s' },
  { tx: '74px', tyPeak: '-46px', tyEnd: '48px', rot: '220deg', scale: '0.9', dur: '1.5s', delay: '0.28s' },
  { tx: '-26px', tyPeak: '-64px', tyEnd: '42px', rot: '-120deg', scale: '1.08', dur: '1.32s', delay: '0.32s' },
  { tx: '26px', tyPeak: '-64px', tyEnd: '42px', rot: '120deg', scale: '1.08', dur: '1.32s', delay: '0.36s' },
];

interface WalletProfileViewProps {
  userCoins: number;
  onAddCoins: (amount: number) => void;
  onOpenFamilyRanking: () => void;
  onNavigateTab: (tab: 'party' | 'moments' | 'coins' | 'messages' | 'profile') => void;
  navRipple?: {
    tab: 'party' | 'moments' | 'coins' | 'messages' | 'profile' | 'family';
    key: number;
  } | null;
  userProfile?: UserProfileData;
  onOpenBestReward?: () => void;
  onSwitchAccount?: () => void;
  onOpenShopModal?: () => void;
  onOpenBackpackModal?: () => void;
  onOpenAdminPanel?: () => void;
  onOpenVipNobleAdmin?: () => void;
  savedRooms?: RoomItem[];
  onOpenRoom?: (room: RoomItem) => void;
  onToggleFavoriteRoom?: (roomId: string) => void;
  onOpenUserProfileHomepage?: (target?: {
    uid?: string;
    name?: string;
    avatar?: string;
  }) => void;
  onOpenMedalOfHonor?: (target?: {
    uid?: string;
    name?: string;
    openAdmin?: boolean;
  }) => void;
}

/**
 * Ornate 3D Golden Filigree Frame Overlay for Wallet, VIP & User Level Banners
 */
const OrnateGoldBannerFrameSVG: React.FC<{ idPrefix: string; isWide?: boolean }> = ({
  idPrefix,
  isWide = false,
}) => (
  <svg
    className="absolute inset-0 w-full h-full pointer-events-none z-20"
    viewBox={isWide ? '0 0 340 78' : '0 0 166 64'}
    preserveAspectRatio="none"
  >
    <defs>
      <linearGradient id={`${idPrefix}-gFrame`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#FFFBEB" />
        <stop offset="28%" stopColor="#FDE047" />
        <stop offset="65%" stopColor="#D97706" />
        <stop offset="100%" stopColor="#78350F" />
      </linearGradient>
    </defs>

    {/* Outer Sculpted Gold Border */}
    <rect
      x="1.5"
      y="1.5"
      width={isWide ? '337' : '163'}
      height={isWide ? '75' : '61'}
      rx="7"
      fill="none"
      stroke={`url(#${idPrefix}-gFrame)`}
      strokeWidth="3"
    />
    {/* Inner Fine Gold Beaded Line */}
    <rect
      x="4.5"
      y="4.5"
      width={isWide ? '331' : '157'}
      height={isWide ? '69' : '55'}
      rx="5"
      fill="none"
      stroke="#FEF08A"
      strokeWidth="0.8"
      strokeDasharray="3 1.5"
      opacity="0.85"
    />

    {/* 4 Corner Baroque Gold Scroll Flourishes */}
    <path
      d="M0,16 C0,5 5,0 16,0 L12,5 C6,5 5,6 5,12 Z"
      fill={`url(#${idPrefix}-gFrame)`}
    />
    <path
      d={
        isWide
          ? 'M340,16 C340,5 335,0 324,0 L328,5 C334,5 335,6 335,12 Z'
          : 'M166,16 C166,5 161,0 150,0 L154,5 C160,5 161,6 161,12 Z'
      }
      fill={`url(#${idPrefix}-gFrame)`}
    />
    <path
      d={
        isWide
          ? 'M0,62 C0,73 5,78 16,78 L12,73 C6,73 5,72 5,66 Z'
          : 'M0,48 C0,59 5,64 16,64 L12,59 C6,59 5,58 5,52 Z'
      }
      fill={`url(#${idPrefix}-gFrame)`}
    />
    <path
      d={
        isWide
          ? 'M340,62 C340,73 335,78 324,78 L328,73 C334,73 335,72 335,66 Z'
          : 'M166,48 C166,59 161,64 150,64 L154,59 C160,59 161,58 161,52 Z'
      }
      fill={`url(#${idPrefix}-gFrame)`}
    />
  </svg>
);

/**
 * 3D Gold + Mint-Teal Menu Row Icon (Matches all 10 icons in Screenshot 1 & 2)
 */
const Menu3DGoldTealIcon: React.FC<{
  type:
    | 'invite'
    | 'medal'
    | 'customize'
    | 'shop'
    | 'props'
    | 'family'
    | 'cp_nest'
    | 'rewards'
    | 'feedback'
    | 'setting';
}> = ({ type }) => {
  return (
    <svg className="w-[26px] h-[26px] shrink-0 drop-shadow-[0_1.5px_2px_rgba(217,119,6,0.28)]" viewBox="0 0 32 32">
      <defs>
        <linearGradient id="iconGold3D" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="50%" stopColor="#FACC15" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
        <linearGradient id="iconGoldDark" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
        <linearGradient id="iconTeal3D" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#5EEAD4" />
          <stop offset="55%" stopColor="#14B8A6" />
          <stop offset="100%" stopColor="#0F766E" />
        </linearGradient>
      </defs>

      {type === 'invite' && (
        <>
          {/* 3D Gold Envelope Back & Flap */}
          <rect x="4" y="10" width="24" height="17" rx="3.5" fill="url(#iconGoldDark)" />
          {/* White/Cream Inner Card with Teal Outgoing Arrow */}
          <rect x="7" y="5" width="18" height="14" rx="2.5" fill="#FEF9C3" stroke="#FACC15" strokeWidth="1" />
          <path
            d="M16,7.5 L20.5,11.5 L16,15.5 V13 C12.5,13 10.5,14.2 9.5,16.5 C10,12.5 12,10 16,10 V7.5 Z"
            fill="url(#iconTeal3D)"
          />
          {/* Envelope Front Pocket */}
          <path
            d="M4,12 L16,20 L28,12 V24 C28,25.8 26.5,27 24.5,27 H7.5 C5.5,27 4,25.8 4,24 Z"
            fill="url(#iconGold3D)"
          />
        </>
      )}

      {type === 'medal' && (
        <>
          {/* Top Gold Ribbon Loop */}
          <path d="M11,4 H21 L19,9 H13 Z" fill="url(#iconGoldDark)" />
          {/* Scalloped 6-Point Gold Star Medal Body */}
          <path
            d="M16,6 L20,9.5 L25,9.5 L25,14.5 L28,18.5 L25,22.5 L25,27 L20,27 L16,29.5 L12,27 L7,27 L7,22.5 L4,18.5 L7,14.5 L7,9.5 L12,9.5 Z"
            fill="url(#iconGold3D)"
            stroke="#F59E0B"
            strokeWidth="0.8"
          />
          {/* Center Teal 5-Point Star */}
          <polygon
            points="16,11.5 17.8,15.5 22,16 18.8,19 19.6,23.2 16,21 12.4,23.2 13.2,19 10,16 14.2,15.5"
            fill="url(#iconTeal3D)"
          />
        </>
      )}

      {type === 'customize' && (
        <>
          {/* Rounded Gold Square/Circle Base */}
          <rect x="4" y="4" width="24" height="24" rx="8" fill="url(#iconGold3D)" stroke="#F59E0B" strokeWidth="0.8" />
          {/* Diagonal Teal Magic Paintbrush / Pencil */}
          <path
            d="M19.5,8.5 L23.5,12.5 L14,22 L10,22 L10,18 Z"
            fill="url(#iconTeal3D)"
          />
          <polygon points="10,18 14,22 8.5,23.5" fill="#0F766E" />
          <path d="M18,10 L22,14" stroke="#FEF9C3" strokeWidth="1.5" />
        </>
      )}

      {type === 'shop' && (
        <>
          {/* Store Base */}
          <rect x="6" y="13" width="20" height="14" rx="2.5" fill="url(#iconGold3D)" />
          {/* Teal Arched Doorway */}
          <path d="M12.5,27 V19.5 C12.5,17.5 19.5,17.5 19.5,19.5 V27 Z" fill="url(#iconTeal3D)" />
          {/* 3D Scalloped Gold Store Awning Roof */}
          <path
            d="M4,12 L7,6 H25 L28,12 C28,14.2 25.5,15.5 23.5,14 C22,15.5 19,15.5 17.5,14 C16,15.5 13,15.5 11.5,14 C9.5,15.5 6.5,15.5 5,14 C4.3,13.5 4,12.8 4,12 Z"
            fill="url(#iconGoldDark)"
          />
          <path
            d="M5,11.5 L7.5,6.5 H24.5 L27,11.5 Z"
            fill="#FEF08A"
            opacity="0.65"
          />
        </>
      )}

      {type === 'props' && (
        <>
          {/* Top Shopping Bag Handle */}
          <path
            d="M11,11 V8.5 C11,5.8 13.2,4 16,4 C18.8,4 21,5.8 21,8.5 V11"
            fill="none"
            stroke="url(#iconGoldDark)"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          {/* 3D Gold Shopping Bag Body */}
          <path
            d="M6,11 H26 L24.5,26 C24.3,27.2 23.2,28 22,28 H10 C8.8,28 7.7,27.2 7.5,26 Z"
            fill="url(#iconGold3D)"
            stroke="#F59E0B"
            strokeWidth="0.7"
          />
          {/* Center Teal Star */}
          <polygon
            points="16,14 17.6,17.5 21.5,18 18.6,20.6 19.4,24.4 16,22.5 12.6,24.4 13.4,20.6 10.5,18 14.4,17.5"
            fill="url(#iconTeal3D)"
          />
        </>
      )}

      {type === 'family' && (
        <>
          {/* Left & Right Minaret Towers */}
          <rect x="5" y="13" width="4" height="14" rx="1" fill="url(#iconGoldDark)" />
          <rect x="23" y="13" width="4" height="14" rx="1" fill="url(#iconGoldDark)" />
          {/* Center Mosque / Palace Onion Dome */}
          <path
            d="M9,27 V16 C9,11 16,6 16,6 C16,6 23,11 23,16 V27 Z"
            fill="url(#iconGold3D)"
          />
          <line x1="16" y1="3.5" x2="16" y2="6.5" stroke="#D97706" strokeWidth="1.8" strokeLinecap="round" />
          {/* Center Teal Arched Entrance */}
          <path d="M13,27 V20.5 C13,18.5 19,18.5 19,20.5 V27 Z" fill="url(#iconTeal3D)" />
          {/* Base Line */}
          <rect x="3.5" y="26" width="25" height="2.2" rx="1" fill="url(#iconGoldDark)" />
        </>
      )}

      {type === 'cp_nest' && (
        <>
          {/* 3D Gold House Body */}
          <path
            d="M6,15 L16,6 L26,15 V26 C26,27.1 25.1,28 24,28 H8 C6.9,28 6,27.1 6,26 Z"
            fill="url(#iconGold3D)"
          />
          {/* Roof Overhang */}
          <path
            d="M3.5,16 L16,5 L28.5,16"
            fill="none"
            stroke="url(#iconGoldDark)"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Center Teal Heart */}
          <path
            d="M16,24.5 C16,24.5 10.5,20.5 10.5,16.8 C10.5,14.8 12.1,13.5 13.8,13.5 C14.9,13.5 15.6,14.1 16,14.8 C16.4,14.1 17.1,13.5 18.2,13.5 C19.9,13.5 21.5,14.8 21.5,16.8 C21.5,20.5 16,24.5 16,24.5 Z"
            fill="url(#iconTeal3D)"
          />
        </>
      )}

      {type === 'rewards' && (
        <>
          {/* 3D Gold Circle Base */}
          <circle cx="16" cy="16" r="12" fill="url(#iconGold3D)" stroke="#F59E0B" strokeWidth="0.8" />
          {/* Inner Teal Gift Box */}
          <rect x="10.5" y="14.5" width="11" height="8" rx="1.5" fill="url(#iconTeal3D)" />
          <rect x="9.5" y="11.5" width="13" height="3.2" rx="1" fill="#0D9488" />
          {/* Gold Ribbon Cross */}
          <rect x="15" y="11.5" width="2" height="11" fill="#FEF08A" />
          <path d="M16,11.5 C13.5,8.5 11.5,9.5 13,11.5 M16,11.5 C18.5,8.5 20.5,9.5 19,11.5" stroke="#D97706" strokeWidth="1.5" fill="none" />
        </>
      )}

      {type === 'feedback' && (
        <>
          {/* 3D Gold Chat Bubble Square */}
          <path
            d="M5,7 C5,5.3 6.3,4 8,4 H24 C25.7,4 27,5.3 27,7 V21 C27,22.7 25.7,24 24,24 H13 L8,28 V24 H8 C6.3,24 5,22.7 5,21 Z"
            fill="url(#iconGold3D)"
            stroke="#F59E0B"
            strokeWidth="0.7"
          />
          {/* Teal Edit Pen & Line Inside */}
          <path d="M18.5,8.5 L21.5,11.5 L14,19 H11 V16 Z" fill="url(#iconTeal3D)" />
          <rect x="10" y="20" width="12" height="1.8" rx="0.9" fill="url(#iconTeal3D)" />
        </>
      )}

      {type === 'setting' && (
        <>
          {/* 3D Gold 8-Tooth Gear */}
          <path
            d="M14,3.5 H18 L18.8,6.8 L21.6,8 L24.5,6.2 L27.3,9 L25.5,11.9 L26.7,14.7 L30,15.5 V19.5 L26.7,20.3 L25.5,23.1 L27.3,26 L24.5,28.8 L21.6,27 L18.8,28.2 L18,31.5 H14 L13.2,28.2 L10.4,27 L7.5,28.8 L4.7,26 L6.5,23.1 L5.3,20.3 L2,19.5 V15.5 L5.3,14.7 L6.5,11.9 L4.7,9 L7.5,6.2 L10.4,8 L13.2,6.8 Z"
            fill="url(#iconGold3D)"
            stroke="#D97706"
            strokeWidth="0.7"
          />
          {/* Center Teal Ring */}
          <circle cx="16" cy="17.5" r="5" fill="url(#iconTeal3D)" />
          <circle cx="16" cy="17.5" r="2" fill="#FEF9C3" />
        </>
      )}
    </svg>
  );
};

export const WalletProfileView: React.FC<WalletProfileViewProps> = ({
  userCoins,
  onAddCoins,
  onOpenFamilyRanking,
  onNavigateTab,
  navRipple,
  userProfile,
  onOpenBestReward,
  onSwitchAccount,
  onOpenShopModal,
  onOpenBackpackModal,
  onOpenAdminPanel,
  onOpenVipNobleAdmin,
  savedRooms = [],
  onOpenRoom,
  onToggleFavoriteRoom,
  onOpenUserProfileHomepage,
  onOpenMedalOfHonor,
}) => {
  const activeProfile = userProfile || DEFAULT_USER_PROFILE;
  const [toastText, setToastText] = useState<string | null>(null);
  const [isWalletDrawerOpen, setIsWalletDrawerOpen] = useState(false);
  const [walletTab, setWalletTab] = useState<'coin' | 'diamond'>('coin');
  const [selectedRechargeMethod, setSelectedRechargeMethod] = useState<
    'cheery' | 'visa' | 'upi' | 'gpay' | null
  >(null);
  const [activeSubModal, setActiveSubModal] = useState<string | null>(null);
  const [isSvipCenterOpen, setIsSvipCenterOpen] = useState<boolean>(false);
  const [profileStoreTick, setProfileStoreTick] = useState<number>(0);
  const [localRipple, setLocalRipple] = useState<{
    tab: 'party' | 'moments' | 'coins' | 'messages' | 'profile' | 'family';
    key: number;
  } | null>(null);

  useEffect(() => {
    const syncStore = () => setProfileStoreTick((t) => t + 1);
    window.addEventListener('waki-user-profiles-updated', syncStore);
    window.addEventListener('waki-medal-kit-updated', syncStore);
    window.addEventListener('waki-ranking-updated', syncStore);
    return () => {
      window.removeEventListener('waki-user-profiles-updated', syncStore);
      window.removeEventListener('waki-medal-kit-updated', syncStore);
      window.removeEventListener('waki-ranking-updated', syncStore);
    };
  }, []);

  const resolvedSelf = React.useMemo(
    () => resolveFullUserProfile({ currentUser: activeProfile }),
    [activeProfile, profileStoreTick]
  );

  const selfMedalRowPreview = React.useMemo(() => {
    const streak = readRealUserCheckInStreak(resolvedSelf.uid);
    const kit = resolveUserMedalKit({
      uid: resolvedSelf.uid,
      userLevel: resolvedSelf.userLevel,
      expPoints: resolvedSelf.expPoints,
      vipLevel: resolvedSelf.vipLevel,
      charmScore: resolvedSelf.charmScore,
      fansCount: resolvedSelf.fansCount,
      hasFamily: Boolean(resolvedSelf.joinedFamily),
      hasCpPartner: Boolean(resolvedSelf.cpPartner),
      checkInStreak: streak,
    });
    const list =
      kit.showcaseMedals.length > 0 ? kit.showcaseMedals : kit.unlockedMedals;
    return list.slice(0, 3);
  }, [resolvedSelf, profileStoreTick]);

  // Real per-user Coin & Diamond balances (0 on brand-new IDs; updated by real actions)
  const walletCoinBalance = Math.max(0, Math.floor(userCoins));
  const walletDiamondBalance = Math.max(0, Math.floor(resolvedSelf.diamondBalance));
  const unreadDirectCount = resolvedSelf.directMessages.length;

  const openSelfHomepage = () => {
    onOpenUserProfileHomepage?.({
      uid: activeProfile.uid,
      name: activeProfile.nickname,
      avatar: activeProfile.avatar,
    });
  };

  const activeRipple = localRipple || navRipple;

  // Real User Experience Level & Milestone Calculation (0 on brand-new IDs; +1 level per 50,000 real EXP)
  const LEVEL_UP_BONUS_COINS = 25000;
  const ackLevelStorageKey = `waki_ack_level_v3_${activeProfile.uid || 'guest'}`;

  const [acknowledgedLevel, setAcknowledgedLevel] = useState<number>(() => {
    try {
      const savedAck = localStorage.getItem(`waki_ack_level_v3_${activeProfile.uid || 'guest'}`);
      if (savedAck !== null) {
        const parsed = parseInt(savedAck, 10);
        if (Number.isFinite(parsed) && parsed >= 0) {
          return Math.min(parsed, resolvedSelf.userLevel);
        }
      }
    } catch {
      // ignore storage errors
    }
    return resolvedSelf.userLevel;
  });

  const [levelUpModal, setLevelUpModal] = useState<{
    fromLevel: number;
    toLevel: number;
    bonusCoins: number;
  } | null>(null);
  const [animatedBonusCoins, setAnimatedBonusCoins] = useState<number>(0);
  const [coinBurstKey, setCoinBurstKey] = useState<number>(0);
  const triggeredForLevelRef = useRef<number | null>(null);

  useEffect(() => {
    triggeredForLevelRef.current = null;
    try {
      const savedAck = localStorage.getItem(ackLevelStorageKey);
      if (savedAck !== null) {
        const parsed = parseInt(savedAck, 10);
        if (Number.isFinite(parsed) && parsed >= 0) {
          setAcknowledgedLevel(Math.min(parsed, resolvedSelf.userLevel));
          return;
        }
      }
    } catch {
      // ignore
    }
    setAcknowledgedLevel(resolvedSelf.userLevel);
  }, [ackLevelStorageKey]);

  const persistAcknowledgedLevel = (lvl: number) => {
    setAcknowledgedLevel(lvl);
    try {
      localStorage.setItem(ackLevelStorageKey, String(lvl));
    } catch {
      // ignore
    }
  };

  const currentLevel = levelUpModal ? levelUpModal.toLevel : resolvedSelf.userLevel;
  const nextLevel = acknowledgedLevel + 1;
  const currentLevelStartExp = Math.max(0, acknowledgedLevel * USER_LEVEL_STEP_EXP);
  const nextLevelMilestoneExp = nextLevel * USER_LEVEL_STEP_EXP;
  const expIntoCurrentLevel = Math.max(0, resolvedSelf.expPoints - currentLevelStartExp);
  const xpProgressPercent =
    resolvedSelf.userLevel > acknowledgedLevel
      ? 100
      : Math.min(100, Math.max(0, Math.round((expIntoCurrentLevel / USER_LEVEL_STEP_EXP) * 100)));

  // Trigger celebratory Level Up modal when real EXP advances resolvedSelf.userLevel
  useEffect(() => {
    if (
      resolvedSelf.userLevel > acknowledgedLevel &&
      !levelUpModal &&
      triggeredForLevelRef.current !== resolvedSelf.userLevel
    ) {
      triggeredForLevelRef.current = resolvedSelf.userLevel;
      setLevelUpModal({
        fromLevel: acknowledgedLevel,
        toLevel: resolvedSelf.userLevel,
        bonusCoins: LEVEL_UP_BONUS_COINS,
      });
      setCoinBurstKey(Date.now());
      onAddCoins(LEVEL_UP_BONUS_COINS);
    }
  }, [resolvedSelf.userLevel, acknowledgedLevel, levelUpModal, onAddCoins]);

  // Animate bonus coin reward counter from 0 to +25,000 when Level Up modal opens
  useEffect(() => {
    if (!levelUpModal) {
      setAnimatedBonusCoins(0);
      return;
    }
    let frame = 0;
    const totalFrames = 25;
    const timer = window.setInterval(() => {
      frame += 1;
      if (frame >= totalFrames) {
        setAnimatedBonusCoins(levelUpModal.bonusCoins);
        window.clearInterval(timer);
      } else {
        setAnimatedBonusCoins(
          Math.round((levelUpModal.bonusCoins * frame) / totalFrames)
        );
      }
    }, 26);
    return () => window.clearInterval(timer);
  }, [levelUpModal, coinBurstKey]);

  const handleBoostToNextLevel = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (!activeProfile.uid) return;
    const neededExp = Math.max(1000, nextLevelMilestoneExp - resolvedSelf.expPoints);
    recordRealUserExp(activeProfile.uid, neededExp);
  };

  const handleCloseLevelUpModal = () => {
    if (!levelUpModal) return;
    const syncedLevel = Math.max(levelUpModal.toLevel, resolvedSelf.userLevel);
    persistAcknowledgedLevel(syncedLevel);
    setLevelUpModal(null);
    showToast(
      `🎉 Congratulations on LV.${syncedLevel}! +${levelUpModal.bonusCoins.toLocaleString()} Bonus Coins rewarded!`
    );
  };

  const triggerTealNavClick = (
    tab: 'party' | 'moments' | 'coins' | 'messages' | 'profile' | 'family',
    callback: () => void
  ) => {
    setLocalRipple({ tab, key: Date.now() });
    callback();
  };

  const showToast = (msg: string) => {
    setToastText(msg);
    setTimeout(() => setToastText(null), 2400);
  };

  const handleCopyUid = () => {
    const code = activeProfile.uid || '--------';
    if (navigator.clipboard && activeProfile.uid) {
      navigator.clipboard.writeText(code).catch(() => {});
    }
    showToast(`✅ Permanent UID:${code} Copied!`);
  };

  const group1Items = [
    {
      id: 'invite',
      icon: 'invite' as const,
      label: 'Invite new users to earn coins',
      action: () => {
        onAddCoins(10000);
        showToast('🎁 Invite Link Copied! +10,000 Bonus Coins earned!');
      },
    },
    {
      id: 'medal',
      icon: 'medal' as const,
      label: 'Medal of Honor',
      action: () => {
        if (onOpenMedalOfHonor) {
          onOpenMedalOfHonor({
            uid: activeProfile.uid,
            name: activeProfile.nickname,
          });
        } else if (onOpenUserProfileHomepage) {
          openSelfHomepage();
        } else {
          setActiveSubModal('Medal of Honor');
        }
      },
    },
    {
      id: 'customize',
      icon: 'customize' as const,
      label: 'Customization Center',
      action: () => {
        if (onOpenBestReward) {
          onOpenBestReward();
        } else {
          setActiveSubModal('Customization Center');
        }
      },
    },
    {
      id: 'shop',
      icon: 'shop' as const,
      label: 'Shop',
      action: () => {
        if (onOpenShopModal) {
          onOpenShopModal();
        } else {
          setActiveSubModal('Shop');
        }
      },
    },
    {
      id: 'props',
      icon: 'props' as const,
      label: 'Props',
      action: () => {
        if (onOpenBackpackModal) {
          onOpenBackpackModal();
        } else if (onOpenShopModal) {
          onOpenShopModal();
        } else {
          setActiveSubModal('Props');
        }
      },
    },
    {
      id: 'family',
      icon: 'family' as const,
      label: 'Family',
      action: () => onOpenFamilyRanking(),
    },
    {
      id: 'cp_nest',
      icon: 'cp_nest' as const,
      label: 'CP Nest',
      action: () => setActiveSubModal('CP Nest'),
    },
  ];

  const group2Items = [
    {
      id: 'rewards',
      icon: 'rewards' as const,
      label: 'Reward Records',
      action: () => setActiveSubModal('Reward Records'),
    },
    {
      id: 'feedback',
      icon: 'feedback' as const,
      label: 'Feedback',
      action: () => setActiveSubModal('Feedback'),
    },
    {
      id: 'vip_center',
      icon: 'props' as const,
      label: '👑 VIP Noble Center (VIP 1–8)',
      action: () => setIsSvipCenterOpen(true),
    },
    ...(onOpenAdminPanel
      ? [
          {
            id: 'shop_store_admin',
            icon: 'shop' as const,
            label: '🛠️ Admin Shop & Store Panel',
            action: () => onOpenAdminPanel(),
          },
        ]
      : []),
    {
      id: 'vip_admin',
      icon: 'setting' as const,
      label: '⚡ VIP Noble Admin Panel',
      action: () => {
        if (onOpenVipNobleAdmin) {
          onOpenVipNobleAdmin();
        } else if (onOpenAdminPanel) {
          onOpenAdminPanel();
        }
      },
    },
    ...(onOpenMedalOfHonor
      ? [
          {
            id: 'medal_admin',
            icon: 'medal' as const,
            label: '🏅 Medal of Honor Admin Panel',
            action: () =>
              onOpenMedalOfHonor({
                uid: activeProfile.uid,
                name: activeProfile.nickname,
                openAdmin: true,
              }),
          },
        ]
      : []),
    {
      id: 'setting',
      icon: 'setting' as const,
      label: 'Setting',
      action: () => setActiveSubModal('Setting'),
    },
    ...(onSwitchAccount
      ? [
          {
            id: 'logout_switch',
            icon: 'setting' as const,
            label: '🚪 Log Out / Switch Account',
            action: () => onSwitchAccount(),
          },
        ]
      : []),
  ];

  return (
    <div className="relative z-10 flex-1 min-h-0 flex flex-col justify-between bg-[#F7F8FA] overflow-hidden select-none">
      {/* Toast Notification */}
      {toastText && (
        <div className="absolute top-12 left-1/2 -translate-x-1/2 z-50 bg-black/85 text-[#FDE047] px-3.5 py-1.5 rounded-full text-xs font-bold shadow-lg whitespace-nowrap border border-[#FACC15]/50">
          {toastText}
        </div>
      )}

      {/* ================= SCROLLABLE PROFILE & WALLET BODY ================= */}
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-y-contain pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
        {/* 1. TOP PURE WHITE & SUBTLE GOLD LANTERN HEADER & PROFILE SECTION */}
        <div className="relative pt-[max(28px,calc(env(safe-area-inset-top)+18px))] pb-3 px-4 sm:px-5 overflow-visible bg-white">
          {/* Pure White & Soft Pearl-Gold Lanterns Backdrop SVG (Zero Green) */}
          <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
            <svg
              className="absolute top-0 left-0 right-0 w-full h-[148px] pointer-events-none z-0"
              viewBox="0 0 368 150"
              preserveAspectRatio="none"
            >
              <defs>
                <linearGradient id="meTealHeader" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#FFFFFF" />
                  <stop offset="55%" stopColor="#FFFDF7" />
                  <stop offset="100%" stopColor="#FFFFFF" />
                </linearGradient>
                <linearGradient id="meArchGold" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#FEF08A" />
                  <stop offset="50%" stopColor="#F59E0B" />
                  <stop offset="100%" stopColor="#B45309" />
                </linearGradient>
                <radialGradient id="fanoosGlow" cx="0.5" cy="0.5" r="0.5">
                  <stop offset="0%" stopColor="#FEF08A" stopOpacity="0.55" />
                  <stop offset="60%" stopColor="#FDE68A" stopOpacity="0.18" />
                  <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
                </radialGradient>
              </defs>

              {/* Pure White Header Surface */}
              <rect width="368" height="150" fill="url(#meTealHeader)" />

              {/* Subtle Pearl-Ivory Corner Accents with Gold Trim */}
              <path
                d="M0,0 H72 C50,10 36,24 24,46 C15,55 7,64 0,74 Z"
                fill="#FFFBEB"
                stroke="url(#meArchGold)"
                strokeWidth="1.5"
                opacity="0.75"
              />
              <path
                d="M368,0 H296 C318,10 332,24 344,46 C353,55 361,64 368,74 Z"
                fill="#FFFBEB"
                stroke="url(#meArchGold)"
                strokeWidth="1.5"
                opacity="0.75"
              />

              {/* Hanging Golden Ramadan Lanterns (Fanoos), Crescents & Stars */}
              {/* Left Lantern 1 */}
              <line x1="25" y1="0" x2="25" y2="14" stroke="#FACC15" strokeWidth="1" />
              <circle cx="25" cy="22" r="14" fill="url(#fanoosGlow)" />
              <path d="M19,14 H31 L33,26 L25,31 L17,26 Z" fill="url(#meArchGold)" />
              <rect x="21" y="17" width="8" height="8" rx="2" fill="#FEF9C3" />

              {/* Left Crescent Moon */}
              <line x1="40" y1="0" x2="40" y2="34" stroke="#FACC15" strokeWidth="0.9" />
              <path
                d="M42,36 A6,6 0 1,0 48,44 A4.5,4.5 0 1,1 42,36 Z"
                fill="#FACC15"
              />

              {/* Left Center Hanging Lantern 2 */}
              <line x1="118" y1="0" x2="118" y2="12" stroke="#FACC15" strokeWidth="1" />
              <circle cx="118" cy="22" r="16" fill="url(#fanoosGlow)" />
              <path d="M111,12 H125 L128,27 L118,33 L108,27 Z" fill="url(#meArchGold)" />
              <rect x="114" y="15" width="8" height="10" rx="2" fill="#FEF9C3" />

              {/* Right Center Hanging Lantern 3 */}
              <line x1="252" y1="0" x2="252" y2="12" stroke="#FACC15" strokeWidth="1" />
              <circle cx="252" cy="22" r="16" fill="url(#fanoosGlow)" />
              <path d="M245,12 H259 L262,27 L252,33 L242,27 Z" fill="url(#meArchGold)" />
              <rect x="248" y="15" width="8" height="10" rx="2" fill="#FEF9C3" />

              {/* Right Crescent Moon & Lantern 4 */}
              <line x1="328" y1="0" x2="328" y2="34" stroke="#FACC15" strokeWidth="0.9" />
              <path
                d="M330,36 A6,6 0 1,0 336,44 A4.5,4.5 0 1,1 330,36 Z"
                fill="#FACC15"
              />
              <line x1="343" y1="0" x2="343" y2="14" stroke="#FACC15" strokeWidth="1" />
              <path d="M337,14 H349 L351,26 L343,31 L335,26 Z" fill="url(#meArchGold)" />
              <rect x="339" y="17" width="8" height="8" rx="2" fill="#FEF9C3" />

              {/* Hanging Golden Star Outlines */}
              <polygon
                points="89,14 91,18 95,18 92,21 93,25 89,22.5 85,25 86,21 83,18 87,18"
                fill="none"
                stroke="#F59E0B"
                strokeWidth="1"
              />
              <polygon
                points="280,14 282,18 286,18 283,21 284,25 280,22.5 276,25 277,21 274,18 278,18"
                fill="none"
                stroke="#F59E0B"
                strokeWidth="1"
              />
            </svg>
          </div>

          {/* PROFILE AVATAR + NAME + UID ROW */}
          <div className="relative z-10 flex items-center gap-5 pl-3 sm:pl-4 mt-1.5 overflow-visible">
            {/* Avatar with Equipped Official Frame -> Opens Full 1:1 Personal Profile Homepage */}
            <ProfileAvatarFrameRenderer
              userProfile={activeProfile}
              onClick={() => {
                if (onOpenUserProfileHomepage) {
                  openSelfHomepage();
                } else {
                  onOpenBestReward?.();
                }
              }}
            />

            {/* Right Column: Name + India Flag + UID + Level 10 Pill */}
            <div className="min-w-0 flex-1 pt-1">
              <div className="flex items-center justify-between gap-1.5">
                <button
                  type="button"
                  onClick={openSelfHomepage}
                  className="flex items-center gap-1.5 flex-wrap text-left focus:outline-none active:opacity-80"
                >
                  {/* 3D Glossy Black Heart + Stylized Nickname */}
                  <div className="flex items-center gap-1">
                    <svg className="w-[18px] h-[18px] shrink-0 drop-shadow-2xs" viewBox="0 0 24 24">
                      <defs>
                        <radialGradient id="blkHeart3D" cx="0.35" cy="0.3" r="0.7">
                          <stop offset="0%" stopColor="#6B7280" />
                          <stop offset="45%" stopColor="#1F2937" />
                          <stop offset="100%" stopColor="#030712" />
                        </radialGradient>
                      </defs>
                      <path
                        d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
                        fill="url(#blkHeart3D)"
                      />
                      <ellipse cx="7.5" cy="7.2" rx="2.2" ry="1.2" transform="rotate(-25 7.5 7.2)" fill="#FFFFFF" opacity="0.45" />
                    </svg>
                    <span
                      className="text-[16px] font-bold text-[#374151] tracking-wide"
                      style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
                    >
                      {activeProfile.nickname.replace(/^🖤\s*/, '') || 'Star User'}
                    </span>
                  </div>

                  {/* India Flag Icon */}
                  <IndiaFlagIcon />
                </button>

                {/* Direct Personal Homepage Chevron Pill */}
                <button
                  type="button"
                  onClick={openSelfHomepage}
                  aria-label="Open Personal Profile Homepage"
                  className="shrink-0 px-2 py-0.5 rounded-full bg-[#FEF3C7] border border-[#FCD34D] text-[#92400E] text-[10.5px] font-extrabold flex items-center gap-0.5 active:scale-95 transition-transform"
                >
                  <span>Profile</span>
                  <span className="text-[12px] leading-none">›</span>
                </button>
              </div>

              {/* UID + Copy Button + Cyan Shield "10" Pill */}
              <div className="flex items-center gap-1.5 mt-1.5">
                <span className="text-[12.5px] font-semibold text-[#757A82] tabular-nums">
                  UID:{activeProfile.uid || '--------'}
                </span>

                {/* Copy Icon */}
                <button
                  type="button"
                  onClick={handleCopyUid}
                  aria-label="Copy UID"
                  className="w-[16px] h-[16px] text-[#9CA3AF] hover:text-[#4B5563] flex items-center justify-center active:scale-90"
                >
                  <svg viewBox="0 0 20 20" fill="none" className="w-3.5 h-3.5">
                    <rect
                      x="6"
                      y="6"
                      width="10"
                      height="10"
                      rx="2"
                      stroke="currentColor"
                      strokeWidth="1.8"
                    />
                    <path
                      d="M4 13V5C4 3.9 4.9 3 6 3H13"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                    />
                  </svg>
                </button>

                {/* Glossy Sky-Blue / Teal Shield Level Badge */}
                <div
                  className="ml-1 h-[18px] pl-1 pr-2 rounded-full flex items-center gap-1 shadow-2xs"
                  style={{
                    background: 'linear-gradient(90deg, #4B9EBA 0%, #58C0E0 100%)',
                  }}
                >
                  <svg className="w-[12px] h-[12px]" viewBox="0 0 16 16">
                    <polygon
                      points="8,1 14,4 12,13 8,15 4,13 2,4"
                      fill="#E0F2FE"
                      stroke="#0284C7"
                      strokeWidth="1"
                    />
                    <polygon points="8,3.5 11.5,8 8,12.5 4.5,8" fill="#0284C7" />
                  </svg>
                  <span className="text-white text-[10.5px] font-bold leading-none tabular-nums">
                    {resolvedSelf.userLevel}
                  </span>
                </div>
              </div>

              {/* Official Auto-Injected Title Tags & Status Badges */}
              <ProfileEquippedTagsRow userProfile={activeProfile} />
            </div>
          </div>

          {/* 2. THREE-COLUMN LIVE STATS ROW (Follow | Fans | Charm synced with Personal Homepage!) */}
          <div className="relative z-10 mt-3.5 grid grid-cols-3 items-center text-center">
            <button
              type="button"
              onClick={openSelfHomepage}
              className="flex flex-col items-center focus:outline-none"
            >
              <span className="text-[17px] font-bold text-[#2C2E33] leading-tight tabular-nums">
                {formatRankingScore(resolvedSelf.followingCount)}
              </span>
              <span className="text-[11.5px] text-[#8C9198] mt-0.5">Follow</span>
            </button>

            <div className="relative flex flex-col items-center">
              <span className="absolute left-0 top-1/2 -translate-y-1/2 w-[1px] h-[22px] bg-[#E5E7EB]" />
              <button
                type="button"
                onClick={openSelfHomepage}
                className="flex flex-col items-center focus:outline-none"
              >
                <span className="text-[17px] font-bold text-[#2C2E33] leading-tight tabular-nums">
                  {formatRankingScore(resolvedSelf.fansCount)}
                </span>
                <span className="text-[11.5px] text-[#8C9198] mt-0.5">Fans</span>
              </button>
              <span className="absolute right-0 top-1/2 -translate-y-1/2 w-[1px] h-[22px] bg-[#E5E7EB]" />
            </div>

            <button
              type="button"
              onClick={openSelfHomepage}
              className="flex flex-col items-center focus:outline-none"
            >
              <span className="text-[17px] font-bold text-[#2C2E33] leading-tight tabular-nums">
                {formatRankingScore(resolvedSelf.charmScore)}
              </span>
              <span className="text-[11.5px] text-[#8C9198] mt-0.5">Charm</span>
            </button>
          </div>

          {/* 3. ORNATE GOLDEN "Wallet" BANNER WITH OVERFLOWING 3D TREASURE CHEST */}
          <div className="mt-3.5 relative">
            <button
              type="button"
              onClick={() => setIsWalletDrawerOpen(true)}
              className="w-full h-[74px] rounded-[8px] relative flex items-center justify-between px-4 active:scale-[0.99] transition-transform focus:outline-none shadow-xs"
              style={{
                background:
                  'linear-gradient(90deg, #FDE047 0%, #FACC15 45%, #FDE047 100%)',
              }}
            >
              {/* Subtle Golden Arabesque Brocade Pattern */}
              <div
                className="absolute inset-0 rounded-[8px] opacity-25 pointer-events-none"
                style={{
                  backgroundImage:
                    'radial-gradient(#B45309 1px, transparent 1px), radial-gradient(#B45309 1px, #FACC15 1px)',
                  backgroundSize: '14px 14px',
                  backgroundPosition: '0 0, 7px 7px',
                }}
              />

              <OrnateGoldBannerFrameSVG idPrefix="wal" isWide />

              {/* Left Overflowing 3D Emerald & Gold Treasure Chest */}
              <div className="relative z-30 -mt-3 ml-1 w-[86px] min-[375px]:w-[108px] h-[74px] min-[375px]:h-[82px] flex items-center justify-center pointer-events-none shrink-0">
                <img
                  src={ASSETS.WALLET_TREASURE_CHEST}
                  alt="Wallet Treasure Chest"
                  referrerPolicy="no-referrer"
                  className="w-[82px] min-[375px]:w-[96px] h-[68px] min-[375px]:h-[76px] object-cover rounded-[6px] mix-blend-multiply contrast-125"
                />
                {/* Extra Sparkling Gold Coin Highlights */}
                <span className="absolute -top-1 left-8 text-[10px] animate-pulse">✨</span>
                <span className="absolute bottom-1 right-1 text-[10px] animate-pulse">✨</span>
              </div>

              {/* Right 3D Extruded "Wallet" Typography */}
              <div className="relative z-30 pr-3 sm:pr-7">
                <span
                  aria-hidden="true"
                  className="block font-black text-[21px] sm:text-[25px] tracking-wide"
                  style={{
                    fontFamily: '"Arial Rounded MT Bold", "Arial Black", sans-serif',
                    color: '#78350F',
                    WebkitTextStroke: '3.5px #78350F',
                    transform: 'translateY(1.5px)',
                  }}
                >
                  Wallet
                </span>
                <span
                  className="absolute inset-0 block font-black text-[21px] sm:text-[25px] tracking-wide bg-gradient-to-b from-[#FFFFFF] via-[#FEF08A] to-[#F59E0B] bg-clip-text text-transparent"
                  style={{
                    fontFamily: '"Arial Rounded MT Bold", "Arial Black", sans-serif',
                    WebkitTextStroke: '0.7px #92400E',
                  }}
                >
                  Wallet
                </span>
              </div>
            </button>
          </div>

          {/* 4. TWO SIDE-BY-SIDE ORNATE BANNERS: "VIP" (PURPLE) & "User level LV.10" (TEAL) */}
          <div className="mt-2.5 grid grid-cols-2 gap-2">
            {/* Left Card: Royal Purple "VIP / Not obtained" + 3D Winged Beast Crest (Opens VIP 1-7 Center) */}
            <button
              type="button"
              onClick={() => setIsSvipCenterOpen(true)}
              className="h-[62px] rounded-[8px] relative overflow-hidden flex items-center justify-between pl-3 pr-1.5 text-left active:scale-95 transition-transform focus:outline-none"
              style={{
                background:
                  'linear-gradient(135deg, #9333EA 0%, #A855F7 52%, #581C87 100%)',
              }}
            >
              <OrnateGoldBannerFrameSVG idPrefix="vip" />

              {/* Left Text */}
              <div className="relative z-10 leading-tight">
                <div className="text-[13.5px] font-extrabold text-[#FDE047]">VIP</div>
                <div className="text-[11.5px] font-medium text-white mt-1 whitespace-nowrap">
                  {activeProfile.vipLevel
                    ? `VIP ${Math.min(7, activeProfile.vipLevel)}`
                    : 'Not obtained'}
                </div>
              </div>

              {/* Right 3D Winged Beast Crest for Current VIP Tier */}
              <div className="relative z-10 w-[56px] h-[54px] shrink-0 flex items-center justify-center">
                <img
                  src={
                    SVIP_TIERS_DATA[
                      (activeProfile.vipLevel && activeProfile.vipLevel >= 1
                        ? Math.min(7, activeProfile.vipLevel)
                        : 1) as SvipTierNumber
                    ].crestImage
                  }
                  alt="VIP Crest"
                  decoding="sync"
                  loading="eager"
                  referrerPolicy="no-referrer"
                  className="w-[52px] h-[52px] object-contain pointer-events-none select-none drop-shadow-[0_2px_6px_rgba(0,0,0,0.45)]"
                />
              </div>
            </button>

            {/* Right Card: Emerald-Teal "User level" + Crowned Cyan Diamond Shield */}
            <button
              type="button"
              onClick={() => setActiveSubModal(`User Level LV.${resolvedSelf.userLevel}`)}
              className="h-[62px] rounded-[8px] relative overflow-hidden flex items-center justify-between pl-3 pr-1.5 text-left active:scale-95 transition-transform focus:outline-none"
              style={{
                background:
                  'linear-gradient(135deg, #0D9488 0%, #14B8A6 52%, #0F766E 100%)',
              }}
            >
              <OrnateGoldBannerFrameSVG idPrefix="lvl" />

              {/* Left Text */}
              <div className="relative z-10 leading-tight">
                <div className="text-[13px] font-extrabold text-[#FDE047] whitespace-nowrap">
                  User level
                </div>
                <div
                  className="text-[16.5px] font-black italic text-[#FACC15] mt-1 tracking-tight leading-none tabular-nums"
                  style={{
                    fontFamily: '"Arial Black", sans-serif',
                    WebkitTextStroke: '0.8px #78350F',
                    textShadow: '0 1.5px 1px rgba(0,0,0,0.5)',
                  }}
                >
                  LV.{resolvedSelf.userLevel}
                </div>
              </div>

              {/* Right 3D Silver-Blue Crowned Diamond Shield SVG */}
              <div className="relative z-10 w-[54px] h-[54px] shrink-0 flex items-center justify-center">
                {/* Warm Golden Glow Behind Shield */}
                <div className="absolute inset-1 rounded-full bg-[#FDE047]/35 blur-[5px]" />
                <svg viewBox="0 0 64 64" className="w-full h-full relative z-10 drop-shadow-[0_2px_3px_rgba(0,0,0,0.55)]">
                  <defs>
                    <linearGradient id="lvlShieldSilv" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#FFFFFF" />
                      <stop offset="50%" stopColor="#CBD5E1" />
                      <stop offset="100%" stopColor="#475569" />
                    </linearGradient>
                    <linearGradient id="lvlCyanGem" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#BAE6FD" />
                      <stop offset="50%" stopColor="#38BDF8" />
                      <stop offset="100%" stopColor="#0284C7" />
                    </linearGradient>
                  </defs>
                  {/* Top 3D Silver Crown */}
                  <polygon
                    points="20,16 18,6 26,11 32,3 38,11 46,6 44,16"
                    fill="url(#lvlShieldSilv)"
                    stroke="#475569"
                    strokeWidth="1"
                  />
                  {/* Outer Winged Silver Shield Frame */}
                  <path
                    d="M32,14 L52,22 C52,38 44,49 32,57 C20,49 12,38 12,22 Z"
                    fill="url(#lvlShieldSilv)"
                    stroke="#F8FAFC"
                    strokeWidth="1.2"
                  />
                  {/* Inner Dark-Teal Shield Recess */}
                  <path
                    d="M32,18 L47,24 C47,36 40,45 32,52 C24,45 17,36 17,24 Z"
                    fill="#0F766E"
                  />
                  {/* Center Glowing Faceted Sky-Blue Diamond Gem */}
                  <polygon
                    points="32,22 42,34 32,46 22,34"
                    fill="url(#lvlCyanGem)"
                    stroke="#E0F2FE"
                    strokeWidth="1.2"
                  />
                  <polygon points="32,25 37,34 32,43 27,34" fill="#E0F2FE" opacity="0.65" />
                </svg>
              </div>
            </button>
          </div>
        </div>

        {/* 5. FIRST WHITE MENU CARD (7 ITEMS: Invite .. CP Nest) */}
        <div className="mx-3 mt-2.5 bg-white rounded-[14px] px-3.5 py-1 shadow-[0_1px_4px_rgba(0,0,0,0.03)]">
          {group1Items.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={item.action}
              className="w-full h-[50px] flex items-center justify-between active:bg-gray-50 transition-colors rounded-lg px-0.5 focus:outline-none"
            >
              <div className="flex items-center gap-3 min-w-0">
                <Menu3DGoldTealIcon type={item.icon} />
                <span className="text-[14.5px] font-normal text-[#333333] truncate">
                  {item.label}
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {item.id === 'medal' && selfMedalRowPreview.length > 0 && (
                  <div className="flex items-center gap-1 mr-0.5">
                    {selfMedalRowPreview.map((m) => (
                      <MedalEmblemGraphic
                        key={m.id}
                        artVariant={m.artVariant}
                        imageUrl={m.imageUrl}
                        name={m.name}
                        size={24}
                      />
                    ))}
                  </div>
                )}
                <span className="text-[#C5C9D3] text-[18px] leading-none font-light">›</span>
              </div>
            </button>
          ))}
        </div>

        {/* 6. SECOND WHITE MENU CARD (3 ITEMS: Reward Records, Feedback, Setting) */}
        <div className="mx-3 mt-2.5 bg-white rounded-[14px] px-3.5 py-1 shadow-[0_1px_4px_rgba(0,0,0,0.03)]">
          {group2Items.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={item.action}
              className="w-full h-[50px] flex items-center justify-between active:bg-gray-50 transition-colors rounded-lg px-0.5 focus:outline-none"
            >
              <div className="flex items-center gap-3 min-w-0">
                <Menu3DGoldTealIcon type={item.icon} />
                <span className="text-[14.5px] font-normal text-[#333333] truncate">
                  {item.label}
                </span>
              </div>
              <span className="text-[#C5C9D3] text-[18px] leading-none font-light">›</span>
            </button>
          ))}
        </div>
      </div>

      {/* ================= 7. PURE WHITE 5-BUTTON BOTTOM NAVIGATION BAR ================= */}
      <nav
        aria-label="Profile Bottom Navigation"
        className="w-full min-h-[58px] h-auto pt-1 pb-[max(4px,env(safe-area-inset-bottom))] relative grid grid-cols-5 items-center px-1 z-40 shrink-0 overflow-hidden bg-white border-t border-slate-200/90 shadow-[0_-4px_16px_rgba(15,23,42,0.06)]"
      >
        {/* 1. Party (3D Gold Palace Dome Icon) */}
        <button
          type="button"
          onClick={() => triggerTealNavClick('party', () => onNavigateTab('party'))}
          className="relative z-10 h-full flex flex-col items-center justify-center overflow-hidden focus:outline-none active:scale-95 transition-transform"
        >
          <img
            src="/assets/home_royal_black/nav_icon_party.webp"
            alt=""
            decoding="sync"
            loading="eager"
            className="w-[30px] h-[25px] object-contain opacity-85"
          />
          <span className="text-[10.5px] text-[#64748B] font-semibold leading-none mt-1 relative z-10">
            Party
          </span>
        </button>

        {/* 2. Discover (3D Gold Drum Icon) */}
        <button
          type="button"
          onClick={() => triggerTealNavClick('moments', () => onNavigateTab('moments'))}
          className="relative z-10 h-full flex flex-col items-center justify-center overflow-hidden focus:outline-none active:scale-95 transition-transform"
        >
          <img
            src="/assets/home_royal_black/nav_icon_discover.webp"
            alt=""
            decoding="sync"
            loading="eager"
            className="w-[30px] h-[25px] object-contain opacity-85"
          />
          <span className="text-[10.5px] text-[#64748B] font-semibold leading-none mt-1 relative z-10">
            Discover
          </span>
        </button>

        {/* 3. Family (3D Gold Family Emblem) */}
        <button
          type="button"
          onClick={() => triggerTealNavClick('family', onOpenFamilyRanking)}
          className="relative z-10 h-full flex flex-col items-center justify-center overflow-hidden focus:outline-none active:scale-95 transition-transform"
        >
          <img
            src="/assets/home_royal_black/nav_icon_family.webp"
            alt=""
            decoding="sync"
            loading="eager"
            className="w-[30px] h-[25px] object-contain opacity-90"
          />
          <span className="text-[10.5px] text-[#64748B] font-semibold leading-none mt-1 relative z-10">
            Family
          </span>
        </button>

        {/* 4. Message (3D Gold Bell with Single Crisp "99+" Red Pill Badge) */}
        <button
          type="button"
          onClick={() => triggerTealNavClick('messages', () => onNavigateTab('messages'))}
          className="relative z-10 h-full flex flex-col items-center justify-center overflow-hidden focus:outline-none active:scale-95 transition-transform"
        >
          <div className="relative z-10">
            <img
              src="/assets/home_royal_black/nav_icon_message.webp"
              alt=""
              decoding="sync"
              loading="eager"
              className="w-[30px] h-[25px] object-contain opacity-85"
            />
            {unreadDirectCount > 0 && (
              <span className="absolute -top-1 -right-3 px-1.5 py-[0.5px] rounded-full bg-[#EF4444] text-white text-[8.5px] font-black leading-tight border border-white shadow-2xs tabular-nums">
                {unreadDirectCount > 99 ? '99+' : unreadDirectCount}
              </span>
            )}
          </div>
          <span className="text-[10.5px] text-[#64748B] font-semibold leading-none mt-1 relative z-10">
            Message
          </span>
        </button>

        {/* 5. Active "Me" Tab */}
        <button
          type="button"
          onClick={() => triggerTealNavClick('profile', () => onNavigateTab('profile'))}
          className="relative z-10 h-full flex flex-col items-center justify-center overflow-hidden focus:outline-none active:scale-95 transition-transform"
        >
          <img
            src="/assets/home_royal_black/nav_icon_me.webp"
            alt=""
            decoding="sync"
            loading="eager"
            className="w-[30px] h-[25px] object-contain scale-105 drop-shadow-[0_2px_4px_rgba(245,158,11,0.35)]"
          />
          <span className="text-[10.5px] text-[#111827] font-black leading-none mt-1 relative z-10">
            Me
          </span>
        </button>
      </nav>

      {/* ================= FULL-SCREEN INNER WALLET VIEW (COIN & DIAMOND TABS + RECHARGE SHEETS) ================= */}
      {isWalletDrawerOpen && (
        <div className="absolute inset-0 z-50 bg-white flex flex-col overflow-hidden select-none">
          {/* Top Aqua-Turquoise Gradient & Hanging Lanterns / Crescents Backdrop */}
          <div className="relative flex-1 min-h-0 overflow-y-auto overscroll-y-contain flex flex-col">
            <svg
              className="absolute top-0 left-0 right-0 w-full h-[235px] pointer-events-none z-0"
              viewBox="0 0 368 235"
              preserveAspectRatio="none"
            >
              <defs>
                <linearGradient id="innerWalAquaBg" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#FFFFFF" />
                  <stop offset="50%" stopColor="#FFFDF7" />
                  <stop offset="100%" stopColor="#FFFFFF" />
                </linearGradient>
                <pattern
                  id="innerWalGeoPattern"
                  width="36"
                  height="36"
                  patternUnits="userSpaceOnUse"
                >
                  <polygon
                    points="18,2 23,13 34,18 23,23 18,34 13,23 2,18 13,13"
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth="0.7"
                    opacity="0.24"
                  />
                  <circle
                    cx="18"
                    cy="18"
                    r="11"
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth="0.5"
                    opacity="0.18"
                  />
                </pattern>
              </defs>

              {/* Main Aqua-to-White Gradient */}
              <rect width="368" height="235" fill="url(#innerWalAquaBg)" />
              <rect width="368" height="190" fill="url(#innerWalGeoPattern)" />
            </svg>

            {/* 1. Top Header Bar (< Back | Wallet) */}
            <div className="relative z-10 pt-[max(14px,env(safe-area-inset-top))] px-3.5 flex items-center justify-between shrink-0">
              <button
                type="button"
                onClick={() => {
                  setSelectedRechargeMethod(null);
                  setIsWalletDrawerOpen(false);
                }}
                aria-label="Back"
                className="w-8 h-8 flex items-center justify-start text-[#2A3B3C] active:scale-90 transition-transform focus:outline-none"
              >
                <svg className="w-[22px] h-[22px]" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M15 5L8 12L15 19"
                    stroke="#2A3B3C"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
              <h2 className="text-[17.5px] font-bold text-[#111111] tracking-tight">
                Wallet
              </h2>
              <div className="w-8" />
            </div>

            {/* 2. Sub-Tabs Row (Coin | Diamond) */}
            <div className="relative z-10 mt-3 grid grid-cols-2 items-center text-center shrink-0">
              <button
                type="button"
                onClick={() => {
                  setWalletTab('coin');
                  setSelectedRechargeMethod(null);
                }}
                className="flex flex-col items-center focus:outline-none py-1"
              >
                <span
                  className={`text-[18px] leading-tight transition-colors ${
                    walletTab === 'coin'
                      ? 'font-bold text-[#0F292A]'
                      : 'font-normal text-[#4B7A78]'
                  }`}
                >
                  Coin
                </span>
                <span
                  className={`w-[16px] h-[4px] rounded-full mt-0.5 transition-opacity ${
                    walletTab === 'coin' ? 'bg-[#0F292A] opacity-100' : 'opacity-0'
                  }`}
                />
              </button>

              <button
                type="button"
                onClick={() => {
                  setWalletTab('diamond');
                  setSelectedRechargeMethod(null);
                }}
                className="flex flex-col items-center focus:outline-none py-1"
              >
                <span
                  className={`text-[18px] leading-tight transition-colors ${
                    walletTab === 'diamond'
                      ? 'font-bold text-[#0F292A]'
                      : 'font-normal text-[#4B7A78]'
                  }`}
                >
                  Diamond
                </span>
                <span
                  className={`w-[16px] h-[4px] rounded-full mt-0.5 transition-opacity ${
                    walletTab === 'diamond' ? 'bg-[#0F292A] opacity-100' : 'opacity-0'
                  }`}
                />
              </button>
            </div>

            {/* ================= TAB 1: COIN VIEW ================= */}
            {walletTab === 'coin' ? (
              <div className="relative z-10 flex-1 flex flex-col pb-[max(24px,env(safe-area-inset-bottom))]">
                {/* Golden Balance Card */}
                <div
                  className="mx-3.5 mt-2.5 h-[116px] rounded-[14px] relative overflow-hidden px-5 flex items-center justify-between border-[1.5px] border-[#DFC15E] shadow-[0_2px_10px_rgba(217,155,38,0.18)] shrink-0"
                  style={{
                    background:
                      'linear-gradient(135deg, #D99B26 0%, #F7DA4C 48%, #DF9F28 100%)',
                  }}
                >
                  {/* Subtle Ornate Damask Mandala Pattern Overlay */}
                  <div
                    className="absolute inset-0 opacity-10 pointer-events-none"
                    style={{
                      backgroundImage:
                        'radial-gradient(#FFF 1px, transparent 1px), radial-gradient(#B45309 1px, transparent 1px)',
                      backgroundSize: '20px 20px',
                      backgroundPosition: '0 0, 10px 10px',
                    }}
                  />

                  {/* Left: Star Coin Icon + "balance:" + 45193 */}
                  <div className="relative z-10">
                    <div className="flex items-center gap-2">
                      <svg className="w-[20px] h-[20px] shrink-0" viewBox="0 0 24 24">
                        <circle cx="12" cy="12" r="10.5" fill="#FDE047" stroke="#D97706" strokeWidth="1.2" />
                        <circle cx="12" cy="12" r="8" fill="#D97706" />
                        <polygon
                          points="12,5.5 13.9,9.6 18.4,10.1 15,13.2 15.9,17.6 12,15.3 8.1,17.6 9,13.2 5.6,10.1 10.1,9.6"
                          fill="#FDE047"
                        />
                      </svg>
                      <span className="text-[15.5px] text-white/95 font-normal leading-none">
                        balance:
                      </span>
                    </div>
                    <div className="text-[32px] font-bold text-white leading-none tracking-tight mt-3 tabular-nums">
                      {walletCoinBalance}
                    </div>
                  </div>

                  {/* Right: Glossy 3D "Recharge records" Pill Button */}
                  <button
                    type="button"
                    onClick={() => showToast('📋 No recent recharge abnormalities')}
                    className="relative z-10 px-3.5 py-[7px] rounded-full text-[12px] font-normal text-[#4A2E04] active:scale-95 transition-transform focus:outline-none"
                    style={{
                      background: 'linear-gradient(180deg, #FEE76A 0%, #E4A216 100%)',
                      boxShadow:
                        'inset 0 1px 0 rgba(255,255,255,0.8), 0 2px 3px rgba(130,75,5,0.55)',
                      border: '1px solid #FDE047',
                    }}
                  >
                    Recharge records
                  </button>
                </div>

                {/* "Recharge methods" Header Row + Location Pin & India Flag Pill */}
                <div className="mx-3.5 mt-3.5 flex items-center justify-between shrink-0">
                  <span className="text-[16px] font-bold text-[#333333]">
                    Recharge methods
                  </span>
                  <div className="h-[28px] px-2.5 rounded-full border border-[#CCCCCC] bg-white flex items-center gap-1.5 shadow-2xs">
                    <svg className="w-[14px] h-[14px]" viewBox="0 0 20 20" fill="none">
                      <path
                        d="M10 2C6.686 2 4 4.686 4 8C4 12.25 10 18 10 18C10 18 16 12.25 16 8C16 4.686 13.314 2 10 2Z"
                        stroke="#5B3896"
                        strokeWidth="1.8"
                      />
                      <circle cx="10" cy="8" r="2.2" fill="#5B3896" />
                    </svg>
                    <IndiaFlagIcon />
                  </div>
                </div>

                {/* 4 Recharge Method Cards */}
                <div className="mx-3.5 mt-2.5 space-y-2.5">
                  {/* 1. Cheery Star Official agent (Coin Box Photo + The best discount Ribbon) */}
                  <button
                    type="button"
                    onClick={() => setSelectedRechargeMethod('cheery')}
                    className="w-full h-[54px] rounded-[10px] bg-[#F3F4F6] px-3 flex items-center relative overflow-hidden active:bg-[#E5E7EB] transition-colors focus:outline-none text-left"
                  >
                    {/* Top-Right Coral-Red Ribbon: "The best discount" */}
                    <div
                      className="absolute top-0 right-0 h-[21px] px-3.5 rounded-bl-[10px] flex items-center justify-center shadow-2xs"
                      style={{
                        background: 'linear-gradient(90deg, #FF7582 0%, #F85C6A 100%)',
                      }}
                    >
                      <span className="text-[11.5px] text-white font-normal leading-none">
                        The best discount
                      </span>
                    </div>

                    {/* Left: Circular Coin Box Photo (Replaced mascot with coin box per user request) */}
                    <div className="w-[42px] h-[42px] rounded-full overflow-hidden border-[1.5px] border-[#FACC15] bg-[#FEF08A] shrink-0 shadow-2xs flex items-center justify-center">
                      <img
                        src={ASSETS.WALLET_TREASURE_CHEST}
                        alt="Cheery Star Coin Box"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover scale-110"
                      />
                    </div>

                    {/* Center Text: "Cheery Star" + "Official agent" */}
                    <div className="ml-2 flex items-baseline min-w-0 pt-1">
                      <span
                        className="text-[16.5px] font-black text-[#222222] tracking-tight shrink-0"
                        style={{ fontFamily: '"Arial Rounded MT Bold", "Arial Black", sans-serif' }}
                      >
                        Cheery Star
                      </span>
                      <span className="text-[15.5px] font-normal text-[#555555] ml-2 truncate">
                        Official agent
                      </span>
                    </div>
                  </button>

                  {/* 2. Global VISA */}
                  <button
                    type="button"
                    onClick={() => setSelectedRechargeMethod('visa')}
                    className="w-full h-[54px] rounded-[10px] bg-[#F3F4F6] px-3.5 flex items-center active:bg-[#E5E7EB] transition-colors focus:outline-none text-left"
                  >
                    <div className="w-[122px] flex items-center gap-3 pl-2 shrink-0">
                      <span
                        className="text-[16.5px] font-black italic text-[#1434CB] tracking-tight"
                        style={{ fontFamily: 'Arial, sans-serif' }}
                      >
                        VISA
                      </span>
                      <svg className="w-[30px] h-[19px]" viewBox="0 0 32 20">
                        <circle cx="11" cy="10" r="8.5" fill="#EB001B" />
                        <circle cx="21" cy="10" r="8.5" fill="#F79E1B" fillOpacity="0.9" />
                      </svg>
                    </div>
                    <span className="text-[15.5px] font-normal text-[#555555]">
                      Global VISA
                    </span>
                  </button>

                  {/* 3. UPI */}
                  <button
                    type="button"
                    onClick={() => setSelectedRechargeMethod('upi')}
                    className="w-full h-[54px] rounded-[10px] bg-[#F3F4F6] px-3 flex items-center active:bg-[#E5E7EB] transition-colors focus:outline-none text-left"
                  >
                    <div className="w-[122px] flex items-center shrink-0">
                      <div className="w-[106px] h-[36px] bg-black rounded-[2px] flex flex-col justify-between px-1.5 py-0.5 overflow-hidden">
                        <svg className="w-full h-[24px]" viewBox="0 0 100 24">
                          {/* Stylized Slanted "UPI" Letters */}
                          <path
                            d="M6,3 L2,19 H26 L30,3 H24 L21,15 H9 L12,3 Z M35,3 L31,19 H37 L39,13 H52 L55,3 Z M41,7 H49 L48,10 H40 Z M60,3 L56,19 H62 L66,3 Z"
                            fill="#8C8D90"
                          />
                          {/* Orange & Green Arrow Triangles */}
                          <polygon points="73,3 82,11 69,19" fill="#F97316" />
                          <polygon points="78,3 87,11 74,19" fill="#16A34A" opacity="0.85" />
                        </svg>
                        <span className="text-[4.3px] text-[#A1A1AA] tracking-[0.04em] leading-none font-sans truncate">
                          UNIFIED PAYMENTS INTERFACE
                        </span>
                      </div>
                    </div>
                    <span className="text-[15.5px] font-normal text-[#555555]">
                      UPI
                    </span>
                  </button>

                  {/* 4. Google Pay */}
                  <button
                    type="button"
                    onClick={() => setSelectedRechargeMethod('gpay')}
                    className="w-full h-[54px] rounded-[10px] bg-[#F3F4F6] px-3.5 flex items-center active:bg-[#E5E7EB] transition-colors focus:outline-none text-left"
                  >
                    <div className="w-[122px] flex items-center pl-2.5 shrink-0">
                      <svg className="w-[18px] h-[18px]" viewBox="0 0 24 24">
                        <path
                          fill="#4285F4"
                          d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                        />
                        <path
                          fill="#34A853"
                          d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
                        />
                        <path
                          fill="#EA4335"
                          d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                        />
                      </svg>
                      <span className="text-[17px] font-medium text-[#5F6368] ml-1">
                        Pay
                      </span>
                    </div>
                    <span className="text-[15.5px] font-normal text-[#555555]">
                      Google Pay
                    </span>
                  </button>
                </div>

                {/* Bottom Footer Link */}
                <button
                  type="button"
                  onClick={() => showToast('💬 Official Customer Service is online')}
                  className="mt-8 text-center text-[13px] text-[#666666] font-normal focus:outline-none"
                >
                  Consult the customer service
                </button>
              </div>
            ) : (
              /* ================= TAB 2: DIAMOND VIEW (SCREENSHOT 5) ================= */
              <div className="relative z-10 flex-1 flex flex-col pb-6">
                {/* Purple-Violet Diamond Balance Card */}
                <div
                  className="mx-3.5 mt-2.5 h-[116px] rounded-[14px] relative overflow-hidden px-5 flex items-center justify-between border-[1.5px] border-[#9F7AEA] shadow-[0_2px_10px_rgba(124,58,237,0.2)] shrink-0"
                  style={{
                    background:
                      'linear-gradient(135deg, #7C3AED 0%, #B48CF9 48%, #8B46F6 100%)',
                  }}
                >
                  {/* Subtle Ornate Damask Mandala Pattern Overlay */}
                  <div
                    className="absolute inset-0 opacity-10 pointer-events-none"
                    style={{
                      backgroundImage:
                        'radial-gradient(#FFF 1px, transparent 1px), radial-gradient(#4C1D95 1px, transparent 1px)',
                      backgroundSize: '20px 20px',
                      backgroundPosition: '0 0, 10px 10px',
                    }}
                  />

                  {/* Left: Pink Diamond Icon + "balance:" + 501475 */}
                  <div className="relative z-10">
                    <div className="flex items-center gap-2">
                      <svg className="w-[20px] h-[18px] shrink-0" viewBox="0 0 24 22">
                        <polygon points="5,2 19,2 23,8 12,20 1,8" fill="#F472B6" />
                        <polygon points="5,2 19,2 16,8 8,8" fill="#FBCFE8" />
                        <polygon points="8,8 16,8 12,20" fill="#EC4899" />
                        <polygon points="1,8 8,8 12,20" fill="#DB2777" />
                      </svg>
                      <span className="text-[15.5px] text-white/95 font-normal leading-none">
                        balance:
                      </span>
                    </div>
                    <div className="text-[32px] font-bold text-white leading-none tracking-tight mt-3 tabular-nums">
                      {walletDiamondBalance}
                    </div>
                  </div>

                  {/* Right: Glossy 3D Golden "Diamond Record" Pill Button */}
                  <button
                    type="button"
                    onClick={() =>
                      showToast(
                        `💎 Diamond Record: ${walletDiamondBalance.toLocaleString()} Diamonds available`
                      )
                    }
                    className="relative z-10 px-3.5 py-[7px] rounded-full text-[12px] font-normal text-[#4A2E04] active:scale-95 transition-transform focus:outline-none"
                    style={{
                      background: 'linear-gradient(180deg, #FEE76A 0%, #E4A216 100%)',
                      boxShadow:
                        'inset 0 1px 0 rgba(255,255,255,0.8), 0 2px 3px rgba(88,28,135,0.55)',
                      border: '1px solid #FDE047',
                    }}
                  >
                    Diamond Record
                  </button>
                </div>

                {/* 5 Diamond-to-Coin Exchange Rows */}
                <div className="mt-4 px-5 space-y-5">
                  {[
                    { coins: 162000, diamonds: 540000 },
                    { coins: 1004400, diamonds: 3240000 },
                    { coins: 2126250, diamonds: 6750000 },
                    { coins: 10368000, diamonds: 32400000 },
                    { coins: 21937500, diamonds: 67500000 },
                  ].map((row, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between py-0.5"
                    >
                      {/* Left: 3D Gold Star Coin + Coin Amount */}
                      <div className="flex items-center gap-2">
                        <svg className="w-[22px] h-[22px] shrink-0" viewBox="0 0 24 24">
                          <circle cx="12" cy="12" r="10.5" fill="#FDE047" stroke="#D97706" strokeWidth="1.2" />
                          <circle cx="12" cy="12" r="8" fill="#D97706" />
                          <polygon
                            points="12,5.5 13.9,9.6 18.4,10.1 15,13.2 15.9,17.6 12,15.3 8.1,17.6 9,13.2 5.6,10.1 10.1,9.6"
                            fill="#FDE047"
                          />
                        </svg>
                        <span className="text-[16.5px] font-normal text-[#C68A12] tabular-nums">
                          {row.coins}
                        </span>
                      </div>

                      {/* Right: Grey Pill with Pink Diamond + Diamond Cost */}
                      <button
                        type="button"
                        onClick={() => {
                          if (
                            !activeProfile.uid ||
                            !exchangeRealUserDiamondsForCoins(activeProfile.uid, row.diamonds)
                          ) {
                            showToast('💎 Insufficient Diamond balance for this tier');
                            return;
                          }
                          onAddCoins(row.coins);
                          showToast(`✅ Exchanged ${row.diamonds} Diamonds for +${row.coins} Coins!`);
                        }}
                        className="h-[27px] px-3.5 rounded-full bg-[#D9D9D9] active:scale-95 transition-transform flex items-center gap-1.5 focus:outline-none"
                      >
                        <svg className="w-[15px] h-[14px] shrink-0" viewBox="0 0 24 22">
                          <polygon points="5,2 19,2 23,8 12,20 1,8" fill="#F472B6" />
                          <polygon points="5,2 19,2 16,8 8,8" fill="#FBCFE8" />
                          <polygon points="8,8 16,8 12,20" fill="#EC4899" />
                          <polygon points="1,8 8,8 12,20" fill="#DB2777" />
                        </svg>
                        <span className="text-[13.5px] font-normal text-[#7C3A1D] tabular-nums">
                          {row.diamonds}
                        </span>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ================= BOTTOM SHEET RECHARGE PACKAGES MODAL (SCREENSHOTS 2, 3, 4) ================= */}
            {selectedRechargeMethod && (
              <div
                className="absolute inset-0 z-40 flex flex-col justify-end"
                onClick={() => setSelectedRechargeMethod(null)}
              >
                <div
                  className="w-full bg-white rounded-t-[18px] pt-3.5 pb-5 px-3.5 shadow-[0_-6px_24px_rgba(0,0,0,0.12)]"
                  onClick={(e) => e.stopPropagation()}
                >
                  {/* Sheet Header */}
                  <div className="flex items-center justify-between px-0.5">
                    <h3 className="text-[17.5px] font-bold text-[#222222]">
                      {selectedRechargeMethod === 'gpay'
                        ? 'Google Pay'
                        : selectedRechargeMethod === 'upi'
                        ? 'UPI'
                        : selectedRechargeMethod === 'visa'
                        ? 'Global VISA'
                        : 'Cheery Star'}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setSelectedRechargeMethod(null)}
                      aria-label="Close"
                      className="w-7 h-7 flex items-center justify-center text-[#999999] hover:text-[#333333] focus:outline-none"
                    >
                      <svg className="w-[18px] h-[18px]" viewBox="0 0 24 24" fill="none">
                        <path
                          d="M6 6L18 18M18 6L6 18"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                        />
                      </svg>
                    </button>
                  </div>

                  {/* 3-Column Packages Grid */}
                  <div className="mt-3.5 grid grid-cols-3 gap-2.5">
                    {(selectedRechargeMethod === 'gpay'
                      ? [
                          {
                            coins: '3000000',
                            numericCoins: 3000000,
                            bonusPercent: null,
                            bonusCoins: null,
                            price: '₹130.00',
                            iconType: 'single' as const,
                          },
                          {
                            coins: '15000000',
                            numericCoins: 15300000,
                            bonusPercent: '+2.0%',
                            bonusCoins: '+300000',
                            price: '₹650.00',
                            iconType: 'double' as const,
                          },
                          {
                            coins: '30000000',
                            numericCoins: 31200000,
                            bonusPercent: '+4.0%',
                            bonusCoins: '+1200000',
                            price: '₹1,300.00',
                            iconType: 'stack' as const,
                          },
                        ]
                      : selectedRechargeMethod === 'upi'
                      ? [
                          {
                            coins: '9000000',
                            numericCoins: 9360000,
                            bonusPercent: '+4.0%',
                            bonusCoins: '+360000',
                            price: 'INR 330',
                            iconType: 'single' as const,
                          },
                          {
                            coins: '15000000',
                            numericCoins: 15900000,
                            bonusPercent: '+6.0%',
                            bonusCoins: '+900000',
                            price: 'INR 550',
                            iconType: 'double' as const,
                          },
                          {
                            coins: '30000000',
                            numericCoins: 32400000,
                            bonusPercent: '+8.0%',
                            bonusCoins: '+2400000',
                            price: 'INR 1100',
                            iconType: 'stack' as const,
                          },
                          {
                            coins: '60000000',
                            numericCoins: 65400000,
                            bonusPercent: '+9.0%',
                            bonusCoins: '+5400000',
                            price: 'INR 2200',
                            iconType: 'none' as const,
                          },
                          {
                            coins: '150000000',
                            numericCoins: 164250000,
                            bonusPercent: '+9.5%',
                            bonusCoins: '+14250000',
                            price: 'INR 5500',
                            iconType: 'none' as const,
                          },
                          {
                            coins: '300000000',
                            numericCoins: 330000000,
                            bonusPercent: '+10.0%',
                            bonusCoins: '+30000000',
                            price: 'INR 11000',
                            iconType: 'none' as const,
                          },
                        ]
                      : [
                          {
                            coins: '3000000',
                            numericCoins: 3000000,
                            bonusPercent: null,
                            bonusCoins: null,
                            price: 'USD 1',
                            iconType: 'single' as const,
                          },
                          {
                            coins: '15000000',
                            numericCoins: 15900000,
                            bonusPercent: '+6.0%',
                            bonusCoins: '+900000',
                            price: 'USD 5',
                            iconType: 'double' as const,
                          },
                          {
                            coins: '30000000',
                            numericCoins: 32400000,
                            bonusPercent: '+8.0%',
                            bonusCoins: '+2400000',
                            price: 'USD 10',
                            iconType: 'stack' as const,
                          },
                          {
                            coins: '60000000',
                            numericCoins: 65400000,
                            bonusPercent: '+9.0%',
                            bonusCoins: '+5400000',
                            price: 'USD 20',
                            iconType: 'none' as const,
                          },
                          {
                            coins: '150000000',
                            numericCoins: 164250000,
                            bonusPercent: '+9.5%',
                            bonusCoins: '+14250000',
                            price: 'USD 50',
                            iconType: 'none' as const,
                          },
                          {
                            coins: '300000000',
                            numericCoins: 330000000,
                            bonusPercent: '+10.0%',
                            bonusCoins: '+30000000',
                            price: 'USD 100',
                            iconType: 'none' as const,
                          },
                        ]
                    ).map((pkg, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          onAddCoins(pkg.numericCoins);
                          setSelectedRechargeMethod(null);
                          showToast(`✅ Recharged +${pkg.coins} Coins (${pkg.price})!`);
                        }}
                        className={`rounded-[10px] bg-[#F8F6F9] overflow-hidden flex flex-col justify-between relative active:scale-95 transition-transform focus:outline-none ${
                          pkg.iconType === 'none' ? 'h-[118px] pt-7' : 'h-[132px] pt-4'
                        }`}
                      >
                        {/* Top-Right Orange Bonus Percent Tag */}
                        {pkg.bonusPercent && (
                          <div
                            className="absolute top-0 right-0 px-2 py-[2px] rounded-bl-[8px] rounded-tr-[10px] text-[10.5px] font-normal text-white leading-tight"
                            style={{
                              background: 'linear-gradient(90deg, #FBBF24 0%, #F97316 100%)',
                            }}
                          >
                            {pkg.bonusPercent}
                          </div>
                        )}

                        {/* 3D Gold Star-Coin Illustration (Top Row Packages) */}
                        {pkg.iconType !== 'none' && (
                          <div className="w-full h-[42px] flex items-center justify-center mt-1">
                            {pkg.iconType === 'single' && (
                              <svg className="w-[38px] h-[36px]" viewBox="0 0 44 40">
                                <g transform="rotate(-24 22 20)">
                                  <ellipse cx="22" cy="23" rx="15" ry="11" fill="#D97706" />
                                  <ellipse cx="22" cy="20" rx="15" ry="11" fill="#FDE047" stroke="#F59E0B" strokeWidth="1" />
                                  <ellipse cx="22" cy="20" rx="11.5" ry="8.2" fill="#FACC15" stroke="#D97706" strokeWidth="0.8" />
                                  <polygon
                                    points="22,13.5 24,17.8 29,18.3 25.2,21.2 26.2,25.5 22,23.2 17.8,25.5 18.8,21.2 15,18.3 20,17.8"
                                    fill="#FDE047"
                                  />
                                </g>
                              </svg>
                            )}
                            {pkg.iconType === 'double' && (
                              <svg className="w-[54px] h-[38px]" viewBox="0 0 60 42">
                                {/* Right Coin Stack */}
                                <ellipse cx="38" cy="28" rx="14" ry="9" fill="#B45309" />
                                <ellipse cx="38" cy="25" rx="14" ry="9" fill="#D97706" />
                                <ellipse cx="38" cy="22" rx="14" ry="9" fill="#FDE047" stroke="#F59E0B" strokeWidth="1" />
                                <polygon
                                  points="38,16 39.8,19.8 44,20.2 40.8,22.8 41.6,26.5 38,24.5 34.4,26.5 35.2,22.8 32,20.2 36.2,19.8"
                                  fill="#F59E0B"
                                />
                                {/* Left Tilted Coin */}
                                <g transform="rotate(-24 21 22)">
                                  <ellipse cx="21" cy="25" rx="14" ry="10" fill="#D97706" />
                                  <ellipse cx="21" cy="22" rx="14" ry="10" fill="#FDE047" stroke="#F59E0B" strokeWidth="1" />
                                  <polygon
                                    points="21,16 22.8,19.8 27,20.2 23.8,22.8 24.6,26.5 21,24.5 17.4,26.5 18.2,22.8 15,20.2 19.2,19.8"
                                    fill="#F59E0B"
                                  />
                                </g>
                              </svg>
                            )}
                            {pkg.iconType === 'stack' && (
                              <svg className="w-[62px] h-[40px]" viewBox="0 0 68 44">
                                {/* Tall Right Coin Stack */}
                                <ellipse cx="44" cy="31" rx="14" ry="8.5" fill="#92400E" />
                                <ellipse cx="44" cy="28" rx="14" ry="8.5" fill="#B45309" />
                                <ellipse cx="44" cy="25" rx="14" ry="8.5" fill="#D97706" />
                                <ellipse cx="44" cy="22" rx="14" ry="8.5" fill="#FACC15" />
                                <ellipse cx="44" cy="18" rx="14" ry="8.5" fill="#FDE047" stroke="#F59E0B" strokeWidth="1" />
                                <polygon
                                  points="44,12.5 45.8,16 50,16.5 46.8,19 47.6,22.5 44,20.5 40.4,22.5 41.2,19 38,16.5 42.2,16"
                                  fill="#F59E0B"
                                />
                                {/* Middle Coin */}
                                <g transform="rotate(-18 28 25)">
                                  <ellipse cx="28" cy="28" rx="13" ry="9" fill="#D97706" />
                                  <ellipse cx="28" cy="25" rx="13" ry="9" fill="#FDE047" stroke="#F59E0B" strokeWidth="1" />
                                  <polygon
                                    points="28,19.5 29.6,23 33.5,23.5 30.5,26 31.2,29.5 28,27.5 24.8,29.5 25.5,26 22.5,23.5 26.4,23"
                                    fill="#F59E0B"
                                  />
                                </g>
                                {/* Far Left Coin */}
                                <g transform="rotate(-28 16 28)">
                                  <ellipse cx="16" cy="30" rx="11.5" ry="8" fill="#D97706" />
                                  <ellipse cx="16" cy="28" rx="11.5" ry="8" fill="#FDE047" stroke="#F59E0B" strokeWidth="1" />
                                </g>
                              </svg>
                            )}
                          </div>
                        )}

                        {/* Coin Amount + Optional Bonus Subtext */}
                        <div className="flex flex-col items-center justify-center px-1 my-auto">
                          <span className="text-[14.5px] font-bold text-[#4A3B32] leading-tight tracking-tight tabular-nums">
                            {pkg.coins}
                          </span>
                          {pkg.bonusCoins ? (
                            <span className="text-[10.5px] font-normal text-[#F97316] leading-tight mt-0.5 tabular-nums">
                              {pkg.bonusCoins}
                            </span>
                          ) : (
                            <span className="h-[13px]" />
                          )}
                        </div>

                        {/* Bottom Golden Price Footer Bar */}
                        <div
                          className="w-full h-[26px] flex items-center justify-center text-[12px] font-normal text-[#5C3A08] shrink-0"
                          style={{
                            background:
                              'linear-gradient(90deg, #EAA820 0%, #FDE468 50%, #EAA820 100%)',
                          }}
                        >
                          {pkg.price}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================= FULL-SCREEN ANIMATED SVIP 1 TO SVIP 7 CENTER MODAL ================= */}
      {isSvipCenterOpen && (
        <SvipCenterModal
          userCoins={userCoins}
          onAddCoins={onAddCoins}
          userProfile={activeProfile}
          onOpenShopModal={onOpenShopModal}
          onClose={() => setIsSvipCenterOpen(false)}
        />
      )}

      {/* ================= INTERACTIVE SUB-MODAL FOR MENU ITEMS ================= */}
      {activeSubModal && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => setActiveSubModal(null)}
        >
          <div
            className="w-full max-w-[320px] rounded-2xl bg-white p-4 space-y-3 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-[#1E1E1E]">{activeSubModal}</h3>
              <button
                type="button"
                onClick={() => setActiveSubModal(null)}
                className="w-6 h-6 rounded-full bg-gray-100 text-gray-600 text-xs font-bold"
              >
                ✕
              </button>
            </div>
            <p className="text-xs text-gray-600">
              Account: <strong className="text-gray-900">{activeProfile.nickname}</strong> (Permanent UID:{' '}
              <strong className="text-indigo-700 tabular-nums">{activeProfile.uid || '--------'}</strong>) · Login:{' '}
              <strong className="text-gray-800">
                {activeProfile.loginMethod === 'phone'
                  ? 'Mobile OTP'
                  : activeProfile.loginMethod === 'facebook'
                  ? 'Facebook'
                  : 'Google'}
              </strong>{' '}
              · Gender: <strong className="text-gray-800 capitalize">{activeProfile.gender}</strong>
            </p>
            {onOpenShopModal && (
              <button
                type="button"
                onClick={() => {
                  setActiveSubModal(null);
                  onOpenShopModal();
                }}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#27174E] via-[#3A2272] to-[#1D0F38] text-white border border-[#5A3E9E] font-black text-xs shadow-xs flex items-center justify-center gap-2"
              >
                <span>🛍️</span>
                <span>Open Shop (My backpack &amp; Single item purchase)</span>
              </button>
            )}
            {onOpenAdminPanel && (
              <button
                type="button"
                onClick={() => {
                  setActiveSubModal(null);
                  onOpenAdminPanel();
                }}
                className="w-full py-2 rounded-xl bg-gradient-to-r from-[#312E81] via-[#4C1D95] to-[#1E1B4B] text-[#FEF08A] border border-[#FACC15] font-black text-xs shadow-xs"
              >
                ⚡ Open Admin Panel (1-Tap Shop Populator)
              </button>
            )}
            {onOpenBestReward && (
              <button
                type="button"
                onClick={() => {
                  setActiveSubModal(null);
                  onOpenBestReward();
                }}
                className="w-full py-2 rounded-xl bg-gradient-to-r from-[#FEF08A] via-[#FACC15] to-[#F59E0B] text-[#78350F] font-black text-xs shadow-xs"
              >
                🎁 Open Best Reward (Frame &amp; Room Entry Zoom)
              </button>
            )}
            {onSwitchAccount && (
              <button
                type="button"
                onClick={() => {
                  setActiveSubModal(null);
                  onSwitchAccount();
                }}
                className="w-full py-2 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 font-extrabold text-xs"
              >
                🚪 Log Out / Switch Account
              </button>
            )}
            <div className="p-2.5 rounded-xl bg-teal-50/70 border border-teal-200/70 space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-bold">
                <span className="text-teal-900">LV.{currentLevel} Progress ({xpProgressPercent}%)</span>
                <span className="text-amber-700">Next: LV.{nextLevel}</span>
              </div>
              <div className="profile-xp-track">
                <div
                  className="profile-xp-fill"
                  style={{ width: `${xpProgressPercent}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[10px] text-gray-600 tabular-nums">
                <span>EXP: {resolvedSelf.expPoints.toLocaleString()}</span>
                <span>Milestone: {nextLevelMilestoneExp.toLocaleString()} EXP</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setActiveSubModal(null);
                  handleBoostToNextLevel();
                }}
                className="w-full mt-1 py-1.5 rounded-lg bg-gradient-to-r from-[#F59E0B] to-[#D97706] text-white font-extrabold text-[11px] shadow-xs active:scale-95 transition-transform"
              >
                ⚡ Boost Progress to 100% (Trigger Level Up)
              </button>
            </div>
            <button
              type="button"
              onClick={() => setActiveSubModal(null)}
              className="w-full py-2 rounded-xl bg-gradient-to-r from-[#14B8A6] to-[#0D9488] text-white font-bold text-xs"
            >
              OK
            </button>
          </div>
        </div>
      )}

      {/* ================= CELEBRATORY LEVEL UP MODAL (100% PROGRESS BAR TRIGGER) ================= */}
      {levelUpModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="level-up-modal-title"
          className="fixed inset-0 z-[70] bg-black/75 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={handleCloseLevelUpModal}
        >
          <div
            className="w-full max-w-[324px] rounded-[20px] p-5 text-center overflow-hidden level-up-modal-card"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Rotating Sunburst Rays Behind Emblem */}
            <div className="level-up-sunburst" />

            {/* Top Close Button */}
            <button
              type="button"
              onClick={handleCloseLevelUpModal}
              aria-label="Close Level Up Modal"
              className="absolute top-3 right-3 z-40 w-7 h-7 rounded-full bg-black/25 text-[#FEF08A] hover:bg-black/40 flex items-center justify-center text-xs font-bold focus:outline-none"
            >
              ✕
            </button>

            {/* Top Kicker Ribbon */}
            <div className="relative z-20 inline-flex items-center gap-1 px-3 py-0.5 rounded-full bg-[#FEF08A]/20 border border-[#FDE047]/60 text-[#FEF08A] text-[10px] font-black tracking-wider uppercase">
              <span>✨</span>
              <span>100% EXP Milestone Reached</span>
              <span>✨</span>
            </div>

            {/* 3D Winged Emerald-Cyan & Gold Shield Crest */}
            <div className="relative z-20 my-2.5 flex flex-col items-center justify-center">
              <div className="relative w-[92px] h-[92px] flex items-center justify-center level-up-shield-emblem">
                <svg className="w-[92px] h-[92px]" viewBox="0 0 96 96">
                  <defs>
                    <linearGradient id="lvlUpGold" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#FFFBEB" />
                      <stop offset="35%" stopColor="#FDE047" />
                      <stop offset="75%" stopColor="#F59E0B" />
                      <stop offset="100%" stopColor="#B45309" />
                    </linearGradient>
                    <linearGradient id="lvlUpCyan" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#67E8F9" />
                      <stop offset="50%" stopColor="#06B6D4" />
                      <stop offset="100%" stopColor="#0E7490" />
                    </linearGradient>
                  </defs>
                  {/* Golden Wings Left & Right */}
                  <path
                    d="M18,46 C6,42 2,30 8,22 C14,28 20,30 26,34 C16,36 12,40 18,46 Z"
                    fill="url(#lvlUpGold)"
                  />
                  <path
                    d="M78,46 C90,42 94,30 88,22 C82,28 76,30 70,34 C80,36 84,40 78,46 Z"
                    fill="url(#lvlUpGold)"
                  />
                  {/* Top Royal Crown */}
                  <polygon
                    points="34,22 30,10 41,16 48,6 55,16 66,10 62,22"
                    fill="url(#lvlUpGold)"
                    stroke="#78350F"
                    strokeWidth="1"
                  />
                  {/* Outer Gold Shield */}
                  <polygon
                    points="48,18 76,30 68,68 48,84 28,68 20,30"
                    fill="url(#lvlUpGold)"
                    stroke="#FEF9C3"
                    strokeWidth="1.5"
                  />
                  {/* Inner Faceted Cyan Diamond Shield */}
                  <polygon
                    points="48,23 70,33 63,64 48,77 33,64 26,33"
                    fill="url(#lvlUpCyan)"
                    stroke="#E0F2FE"
                    strokeWidth="1.2"
                  />
                  <polygon
                    points="48,29 62,48 48,69 34,48"
                    fill="#CFFAFE"
                    opacity="0.35"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center pt-2">
                  <span className="text-[9px] font-black text-[#FEF9C3] tracking-widest leading-none">
                    LEVEL
                  </span>
                  <span className="text-[24px] font-black text-white leading-none drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)] tabular-nums">
                    {levelUpModal.toLevel}
                  </span>
                </div>
              </div>

              {/* Level Transition Pill */}
              <div className="mt-1 inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-black/30 border border-[#FDE047]/40 text-xs font-extrabold text-white tabular-nums">
                <span className="text-[#99F6E4]">LV.{levelUpModal.fromLevel}</span>
                <span className="text-[#FDE047]">➔</span>
                <span className="text-[#FDE047]">LV.{levelUpModal.toLevel}</span>
              </div>
            </div>

            {/* Celebratory "Congratulations!" Headline */}
            <h2
              id="level-up-modal-title"
              className="relative z-20 text-[22px] font-black tracking-wide bg-gradient-to-b from-[#FFFFFF] via-[#FEF08A] to-[#F59E0B] bg-clip-text text-transparent drop-shadow-[0_2px_6px_rgba(0,0,0,0.35)]"
            >
              Congratulations!
            </h2>
            <p className="relative z-20 mt-0.5 text-[11.5px] font-medium text-[#E2E8F0]">
              Your experience bar hit <strong className="text-[#FEF08A]">100%</strong>! You
              unlocked <strong className="text-[#FEF08A]">LV.{levelUpModal.toLevel}</strong>{' '}
              status &amp; a bonus coin reward!
            </p>

            {/* Completed 100% Progress Bar Preview */}
            <div className="relative z-20 mt-2.5 px-3 py-1.5 rounded-xl bg-black/25 border border-white/15">
              <div className="flex items-center justify-between text-[10px] font-extrabold text-[#FEF08A] mb-1">
                <span>EXP Progress</span>
                <span>100% MAX</span>
              </div>
              <div className="profile-xp-track">
                <div className="profile-xp-fill" style={{ width: '100%' }} />
              </div>
            </div>

            {/* Celebratory Bonus Coin Reward Animation Showcase */}
            <div className="relative z-20 mt-3 py-3 px-3.5 rounded-2xl bg-gradient-to-b from-[#FEF9C3]/20 to-[#F59E0B]/20 border border-[#FDE047]/60 overflow-visible">
              {/* Fountain of 12 Animated 3D Gold Coins */}
              <div key={coinBurstKey} className="absolute inset-0 pointer-events-none overflow-visible">
                {LEVEL_UP_COIN_PARTICLES.map((p, idx) => (
                  <span
                    key={idx}
                    className="level-up-reward-coin"
                    style={
                      {
                        '--coin-tx': p.tx,
                        '--coin-ty-peak': p.tyPeak,
                        '--coin-ty-end': p.tyEnd,
                        '--coin-rot': p.rot,
                        '--coin-scale': p.scale,
                        '--coin-dur': p.dur,
                        '--coin-delay': p.delay,
                      } as React.CSSProperties
                    }
                  />
                ))}
              </div>

              <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#FDE047]">
                🎁 Level Up Bonus Reward
              </div>

              <div className="mt-1.5 flex items-center justify-center gap-2 level-up-bonus-pill">
                {/* 3D Gold Star Coin SVG */}
                <svg className="w-7 h-7 shrink-0 drop-shadow-[0_2px_6px_rgba(250,204,21,0.8)]" viewBox="0 0 36 36">
                  <circle cx="18" cy="18" r="16" fill="#F59E0B" stroke="#FEF08A" strokeWidth="2" />
                  <circle cx="18" cy="18" r="12.5" fill="#FACC15" stroke="#D97706" strokeWidth="1" />
                  <polygon
                    points="18,9 20.6,14.5 26.5,15.3 22.2,19.4 23.3,25.2 18,22.4 12.7,25.2 13.8,19.4 9.5,15.3 15.4,14.5"
                    fill="#FFFBEB"
                  />
                </svg>
                <span className="text-[22px] font-black text-[#FEF08A] tracking-tight tabular-nums drop-shadow-[0_2px_8px_rgba(245,158,11,0.65)]">
                  +{animatedBonusCoins.toLocaleString()}
                </span>
                <span className="text-xs font-extrabold text-white">Coins</span>
              </div>
            </div>

            {/* Action Buttons: Replay Burst & Collect / Continue */}
            <div className="relative z-20 mt-3.5 flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCoinBurstKey(Date.now())}
                className="px-3 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-[#FEF08A] font-extrabold text-xs active:scale-95 transition-transform focus:outline-none"
              >
                🪙 Burst
              </button>
              <button
                type="button"
                onClick={handleCloseLevelUpModal}
                className="flex-1 py-2.5 rounded-xl font-black text-[13px] text-[#78350F] shadow-[0_4px_14px_rgba(250,204,21,0.5)] active:scale-95 transition-transform focus:outline-none"
                style={{
                  background: 'linear-gradient(90deg, #FEF08A 0%, #FACC15 50%, #F59E0B 100%)',
                }}
              >
                🎉 Claim &amp; Continue
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
