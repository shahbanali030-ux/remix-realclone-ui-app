import React, { useEffect, useMemo, useState } from 'react';
import type { UserProfileData } from './AuthLoginFlow';
import { type RoomItem } from '../data/mockData';
import {
  type RankingCategory,
  type RankingEntry,
  type RankingPeriod,
  type RankingRegion,
  type LevelPillSpec,
  formatRankingScore,
  getLiveIstCountdownText,
  getLiveLeaderboardSnapshot,
  loadPersistedLiveRooms,
  recordRealRankingGift,
} from '../data/rankingStore';

import palaceBlueBg from '../assets/ranking_system/palace_blue_bg.jpg';
import palaceGoldBg from '../assets/ranking_system/palace_gold_bg.jpg';
import palacePinkBg from '../assets/ranking_system/palace_pink_bg.jpg';

import archBlue from '../assets/ranking_system/arch_blue.webp';
import archGold from '../assets/ranking_system/arch_gold.webp';
import archPink from '../assets/ranking_system/arch_pink.webp';

import frameSqTop1 from '../assets/ranking_system/frame_sq_top1.webp';
import frameSqTop2 from '../assets/ranking_system/frame_sq_top2.webp';
import frameSqTop3 from '../assets/ranking_system/frame_sq_top3.webp';

import frameCircTop1 from '../assets/ranking_system/frame_circ_top1.webp';
import frameCircGiftTop1 from '../assets/ranking_system/frame_circ_gift_top1.webp';
import frameCircTop2 from '../assets/ranking_system/frame_circ_top2.webp';
import frameCircTop3 from '../assets/ranking_system/frame_circ_top3.webp';

import giftBoxTop from '../assets/ranking_system/gift_box_top.webp';
import coinStarIcon from '../assets/ranking_system/coin_star.webp';
import heartPinkIcon from '../assets/ranking_system/heart_pink.webp';

import badgeHonor from '../assets/ranking_system/badge_honor.webp';
import badgeVip8 from '../assets/ranking_system/badge_vip8.webp';
import badgeVip7 from '../assets/ranking_system/badge_vip7.webp';
import badgeVip6 from '../assets/ranking_system/badge_vip6.webp';
import badgeVip4 from '../assets/ranking_system/badge_vip4.webp';
import badgeVip2 from '../assets/ranking_system/badge_vip2.webp';

import { recordRealGiftReceived } from '../data/userProfileStore';
import type { ProfileLookupTarget } from './UserProfileHomepageModal';

interface GiftRankingModalProps {
  initialCategory?: RankingCategory;
  userProfile?: UserProfileData;
  userCoins?: number;
  onSpendCoins?: (amount: number) => boolean | void;
  onEnterRoom?: (room: RoomItem) => void;
  onOpenUserProfileHomepage?: (target: ProfileLookupTarget) => void;
  onClose: () => void;
}

const VIP_BADGE_MAP: Record<number, string> = {
  8: badgeVip8,
  7: badgeVip7,
  6: badgeVip6,
  4: badgeVip4,
  2: badgeVip2,
};

/** Crisp rectangular India Flag SVG matching screenshot proportions */
const IndiaFlagRect: React.FC<{ flag?: 'IN' | 'GLOBAL'; small?: boolean }> = ({
  flag = 'IN',
  small = false,
}) => {
  const sizeCls = small ? 'w-[17px] h-[11.5px]' : 'w-[20px] h-[13.5px]';
  if (flag === 'GLOBAL') {
    return (
      <span
        className={`inline-flex items-center justify-center ${sizeCls} rounded-[1.5px] bg-gradient-to-b from-[#38BDF8] to-[#1D4ED8] text-[8px] text-white font-bold shrink-0 shadow-xs`}
      >
        🌍
      </span>
    );
  }
  return (
    <svg
      className={`${sizeCls} rounded-[1.5px] shrink-0 shadow-[0_1px_2px_rgba(0,0,0,0.5)] overflow-hidden`}
      viewBox="0 0 24 16"
    >
      <rect width="24" height="5.34" y="0" fill="#FF9933" />
      <rect width="24" height="5.34" y="5.33" fill="#FFFFFF" />
      <rect width="24" height="5.34" y="10.66" fill="#138808" />
      <circle cx="12" cy="8" r="2.1" fill="none" stroke="#000080" strokeWidth="0.65" />
      <circle cx="12" cy="8" r="0.55" fill="#000080" />
    </svg>
  );
};

/** Room crest icon next to room names in Room ranking */
const RoomCrestBadge: React.FC<{ type?: RankingEntry['roomCrest'] }> = ({ type }) => {
  if (!type) return null;
  const isGreen = type === 'greenHome';
  const isLotus = type === 'lotus';
  return (
    <span
      className={`inline-flex items-center justify-center w-[14px] h-[14px] rounded-full shrink-0 border ${
        isGreen
          ? 'bg-gradient-to-b from-[#4ADE80] to-[#15803D] border-[#BBF7D0]'
          : isLotus
          ? 'bg-gradient-to-b from-[#FB7185] to-[#BE123C] border-[#FDE047]'
          : 'bg-gradient-to-b from-[#FBBF24] to-[#B45309] border-[#FEF08A]'
      }`}
    >
      <svg className="w-[8.5px] h-[8.5px]" viewBox="0 0 16 16" fill="none">
        <path d="M8 2.2L2.5 7H4.4V13.2H11.6V7H13.5L8 2.2Z" fill="#FFFFFF" />
      </svg>
    </span>
  );
};

/** SID / SSID royal badge pill */
const SidBadgePill: React.FC<{ type: 'SID' | 'SSID'; code: string; compact?: boolean }> = ({
  type,
  code,
  compact = false,
}) => {
  const isSsid = type === 'SSID';
  return (
    <div className="inline-flex items-center h-[15px] shrink-0 select-none">
      <div
        className={`relative z-10 px-[4px] h-[15px] rounded-l-[4px] rounded-r-[3px] flex items-center justify-center border border-[#FDE047] shadow-xs ${
          isSsid
            ? 'bg-gradient-to-b from-[#FEF08A] via-[#F59E0B] to-[#92400E]'
            : 'bg-gradient-to-b from-[#FDE047] via-[#D97706] to-[#78350F]'
        }`}
      >
        <span className="text-[7.5px] font-black tracking-tighter text-[#2E1065] leading-none drop-shadow-[0_0.5px_0_rgba(255,255,255,0.7)]">
          {type}
        </span>
      </div>
      <div
        className={`-ml-[2px] pl-[5px] pr-[6px] h-[13.5px] rounded-r-full flex items-center border-y border-r ${
          isSsid
            ? 'bg-gradient-to-r from-[#DB2777] via-[#EC4899] to-[#F43F5E] border-[#FBCFE8]/60'
            : 'bg-gradient-to-r from-[#7E22CE] via-[#A855F7] to-[#EC4899] border-[#E9D5FF]/50'
        }`}
      >
        <span
          className={`${
            compact ? 'text-[8.5px]' : 'text-[9px]'
          } font-extrabold tracking-tight leading-none ${
            isSsid ? 'text-[#FEF08A]' : 'text-[#67E8F9]'
          }`}
        >
          {code}
        </span>
      </div>
    </div>
  );
};

/** Ornate Wealth / Charm Level Pill (Lv.22, Lv.111, Lv.39, etc.) */
const OrnateLevelPill: React.FC<{ spec: LevelPillSpec }> = ({ spec }) => {
  const themeStyles: Record<
    LevelPillSpec['theme'],
    { bg: string; border: string; gem: string }
  > = {
    ice: {
      bg: 'from-[#1E3A8A] via-[#2563EB] to-[#3B82F6]',
      border: 'border-[#93C5FD]',
      gem: '#60A5FA',
    },
    ruby: {
      bg: 'from-[#881337] via-[#E11D48] to-[#BE123C]',
      border: 'border-[#FDBA74]',
      gem: '#FB7185',
    },
    emerald: {
      bg: 'from-[#065F46] via-[#10B981] to-[#059669]',
      border: 'border-[#FDE047]',
      gem: '#34D399',
    },
    jade: {
      bg: 'from-[#14532D] via-[#22C55E] to-[#15803D]',
      border: 'border-[#BBF7D0]',
      gem: '#86EFAC',
    },
    purpleGold: {
      bg: 'from-[#581C87] via-[#9333EA] to-[#7E22CE]',
      border: 'border-[#FACC15]',
      gem: '#E879F9',
    },
    amber: {
      bg: 'from-[#78350F] via-[#D97706] to-[#B45309]',
      border: 'border-[#FEF08A]',
      gem: '#FBBF24',
    },
    royalBlue: {
      bg: 'from-[#1E40AF] via-[#0284C7] to-[#1D4ED8]',
      border: 'border-[#FDE047]',
      gem: '#38BDF8',
    },
    silver: {
      bg: 'from-[#334155] via-[#475569] to-[#1E293B]',
      border: 'border-[#CBD5E1]',
      gem: '#E2E8F0',
    },
  };

  const st = themeStyles[spec.theme];

  return (
    <div
      className={`inline-flex items-center h-[14.5px] pl-[2px] pr-[6px] rounded-full bg-gradient-to-r ${st.bg} border ${st.border} shadow-xs shrink-0 select-none gap-[3px]`}
    >
      <span className="w-[11px] h-[11px] rounded-full bg-black/35 flex items-center justify-center border border-white/50">
        <svg className="w-[7px] h-[7px]" viewBox="0 0 12 12">
          <polygon points="6,1 11,6 6,11 1,6" fill={st.gem} />
        </svg>
      </span>
      <span className="text-[8.5px] font-bold text-white leading-none tracking-tight">
        Lv.{spec.level}
      </span>
    </div>
  );
};

/** Mini crystal/gold honor medals row */
const MiniMedalsCluster: React.FC<{ colors?: RankingEntry['medalColors'] }> = ({ colors }) => {
  if (!colors || colors.length === 0) return null;
  const colorMap: Record<string, string> = {
    gold: 'from-[#FEF08A] via-[#F59E0B] to-[#92400E] border-[#FDE047]',
    blue: 'from-[#BAE6FD] via-[#2563EB] to-[#1E3A8A] border-[#93C5FD]',
    purple: 'from-[#F5D0FE] via-[#A855F7] to-[#581C87] border-[#E9D5FF]',
    green: 'from-[#BBF7D0] via-[#16A34A] to-[#14532D] border-[#86EFAC]',
    red: 'from-[#FECDD3] via-[#E11D48] to-[#881337] border-[#FDA4AF]',
  };
  return (
    <div className="inline-flex items-center gap-[2.5px] shrink-0">
      {colors.map((c, idx) => (
        <span
          key={idx}
          className={`w-[12.5px] h-[12.5px] rounded-full bg-gradient-to-b ${
            colorMap[c] || colorMap.gold
          } border flex items-center justify-center shadow-xs`}
        >
          <span className="w-[4.5px] h-[4.5px] rotate-45 bg-white/90 block" />
        </span>
      ))}
    </div>
  );
};

/** Purple live speaking equalizer pill at bottom of circular avatars */
const LiveVoicePill: React.FC<{ small?: boolean }> = ({ small = false }) => (
  <div
    className={`bg-gradient-to-r from-[#A855F7] via-[#C026D3] to-[#D946EF] border-[1.2px] border-white rounded-full flex items-center justify-center gap-[2px] shadow-[0_2px_6px_rgba(0,0,0,0.55)] ${
      small ? 'w-[24px] h-[11px]' : 'w-[28px] h-[12.5px]'
    }`}
  >
    <span className="w-[1.8px] h-[5px] bg-white rounded-full animate-pulse" />
    <span className="w-[1.8px] h-[7px] bg-white rounded-full animate-pulse" />
    <span className="w-[1.8px] h-[4.5px] bg-white rounded-full animate-pulse" />
  </div>
);

export const GiftRankingModal: React.FC<GiftRankingModalProps> = ({
  initialCategory = 'room',
  userProfile,
  userCoins = 0,
  onSpendCoins,
  onEnterRoom,
  onOpenUserProfileHomepage,
  onClose,
}) => {
  const [activeCategory, setActiveCategory] = useState<RankingCategory>(initialCategory);
  const [activePeriod, setActivePeriod] = useState<RankingPeriod>('daily');
  const [manualCategoryLock, setManualCategoryLock] = useState(false);
  const [region, setRegion] = useState<RankingRegion>('Local');
  const [showRegionMenu, setShowRegionMenu] = useState(false);
  const [showRewardsSheet, setShowRewardsSheet] = useState(false);
  const [selectedEntry, setSelectedEntry] = useState<{
    entry: RankingEntry;
    rank: number;
  } | null>(null);
  const [countdownText, setCountdownText] = useState(() => getLiveIstCountdownText('daily'));
  const [refreshTick, setRefreshTick] = useState(0);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 2200);
  };

  // Live 1-second IST (UTC+5:30) countdown ticker
  useEffect(() => {
    setCountdownText(getLiveIstCountdownText(activePeriod));
    const timer = window.setInterval(() => {
      setCountdownText(getLiveIstCountdownText(activePeriod));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [activePeriod]);

  // Subscribe to real-time gift events from rooms or boost actions
  useEffect(() => {
    const handleUpdate = () => setRefreshTick((t) => t + 1);
    window.addEventListener('waki-ranking-updated', handleUpdate);
    return () => window.removeEventListener('waki-ranking-updated', handleUpdate);
  }, []);

  const snapshot = useMemo(
    () =>
      getLiveLeaderboardSnapshot({
        category: activeCategory,
        period: activePeriod,
        region,
        userProfile,
      }),
    [activeCategory, activePeriod, region, userProfile, refreshTick]
  );

  const top1 = snapshot.entries[0];
  const top2 = snapshot.entries[1];
  const top3 = snapshot.entries[2];
  const listEntries = snapshot.entries.slice(3);

  // Tapping Room | Gift | Charm top tabs locks manual category mode so user can inspect all 9 combinations
  const handleSelectCategory = (cat: RankingCategory) => {
    setActiveCategory(cat);
    setManualCategoryLock(true);
    setShowRegionMenu(false);
  };

  // Tapping Daily | Weekly | Monthly switches period AND in default tour mode showcases Link 1 -> Link 2 -> Link 3!
  const handleSelectPeriod = (p: RankingPeriod) => {
    setActivePeriod(p);
    if (!manualCategoryLock) {
      if (p === 'daily') setActiveCategory('room');
      else if (p === 'weekly') setActiveCategory('gift');
      else setActiveCategory('charm');
    }
    setShowRegionMenu(false);
  };

  const palaceBg =
    activeCategory === 'room'
      ? palaceBlueBg
      : activeCategory === 'gift'
      ? palaceGoldBg
      : palacePinkBg;

  const dividerArch =
    activeCategory === 'room' ? archBlue : activeCategory === 'gift' ? archGold : archPink;

  const scoreIcon = activeCategory === 'charm' ? heartPinkIcon : coinStarIcon;
  const isSquareMode = activeCategory === 'room';

  const getActivePeriodPillClasses = () => {
    if (activeCategory === 'room') {
      return 'bg-gradient-to-b from-[#08122E] via-[#132F74] to-[#1D4ED8] border border-[#93C5FD]/80 text-[#FDE047] shadow-[inset_0_-3px_8px_rgba(59,130,246,0.65)]';
    }
    if (activeCategory === 'gift') {
      return 'bg-gradient-to-b from-[#431407] via-[#C2410C] to-[#F97316] border border-[#FDBA74]/85 text-[#FDE68A] shadow-[inset_0_-3px_8px_rgba(251,146,60,0.65)]';
    }
    return 'bg-gradient-to-b from-[#4A044E] via-[#A21CAF] to-[#EC4899] border border-[#F9A8D4]/85 text-[#FDE047] shadow-[inset_0_-3px_8px_rgba(244,114,182,0.7)]';
  };

  const getNameClass = (highlight?: RankingEntry['nameHighlight']) => {
    if (highlight === 'gold') return 'text-[#FACC15] font-extrabold';
    if (highlight === 'fire')
      return 'bg-gradient-to-r from-[#FB7185] via-[#F97316] to-[#FACC15] bg-clip-text text-transparent font-extrabold';
    if (highlight === 'orange') return 'text-[#FB923C] font-extrabold';
    if (highlight === 'cyan') return 'text-[#38BDF8] font-extrabold';
    return 'text-white font-bold';
  };

  const renderVipPill = (vip?: number, heightClass = 'h-[15.5px]') => {
    if (!vip) return null;
    const src = VIP_BADGE_MAP[vip] || badgeVip7;
    return (
      <img
        src={src}
        alt={`VIP${vip}`}
        className={`${heightClass} w-auto object-contain shrink-0 select-none`}
      />
    );
  };

  const handleSendRealBoost = (coinsAmount: number, label: string) => {
    if (userCoins >= coinsAmount && onSpendCoins) {
      onSpendCoins(coinsAmount);
    }
    const persistedRooms = loadPersistedLiveRooms(userProfile);
    const targetRoom =
      selectedEntry?.entry.linkedRoomId
        ? persistedRooms.find((r) => r.id === selectedEntry.entry.linkedRoomId) ||
          persistedRooms[0]
        : persistedRooms[0];

    recordRealRankingGift({
      coinsSpent: coinsAmount,
      room: targetRoom,
      recipients: selectedEntry
        ? [
            {
              uid: selectedEntry.entry.sidTag?.code || selectedEntry.entry.id,
              name: selectedEntry.entry.subtitle || selectedEntry.entry.name,
              avatar: selectedEntry.entry.avatar,
            },
          ]
        : undefined,
      targetCategory: activeCategory,
      targetEntryId: selectedEntry?.entry.id,
    });

    if (selectedEntry) {
      const mappedGiftId =
        coinsAmount >= 100_000_000
          ? 'obsidian-dragon'
          : coinsAmount >= 1_000_000
          ? 'fire-sports-car'
          : 'fresh-flowers';
      recordRealGiftReceived({
        recipientUid: selectedEntry.entry.sidTag?.code,
        recipientName: selectedEntry.entry.subtitle || selectedEntry.entry.name,
        recipientAvatar: selectedEntry.entry.avatar,
        giftId: mappedGiftId,
        giftPrice: coinsAmount,
        quantity: 1,
        senderName: userProfile?.nickname || 'Supporter',
      });
    }

    setSelectedEntry(null);
    showToast(`🚀 Sent ${label}! Live Ranking Updated (+${formatRankingScore(coinsAmount)})`);
  };

  /** Renders clean royal vacant podium slot when fewer than 3 real entries exist */
  const renderVacantPodiumSlot = (rank: 1 | 2 | 3) => {
    if (rank === 1) {
      return (
        <div className="mt-[1px] flex flex-col items-center select-none opacity-95">
          <div className="relative w-[228px] h-[119px] flex items-center justify-center">
            {isSquareMode ? (
              <>
                <div className="absolute left-[35.6%] top-[31.2%] w-[28.8%] h-[53.5%] overflow-hidden rounded-[6px] z-10 bg-[#12131A]/95 flex items-center justify-center text-[#FDE047] text-[18px] font-black">
                  🏠
                </div>
                <img
                  src={frameSqTop1}
                  alt="Vacant Top 1 Frame"
                  decoding="sync"
                  loading="eager"
                  className="relative z-20 w-full h-full object-contain pointer-events-none"
                />
              </>
            ) : (
              <>
                <div className="absolute left-[37.9%] top-[33.8%] w-[24.2%] h-[46.2%] overflow-hidden rounded-full z-10 bg-[#12131A]/95 flex items-center justify-center text-[#FDE047] text-[18px] font-black">
                  +
                </div>
                <img
                  src={activeCategory === 'gift' ? frameCircGiftTop1 : frameCircTop1}
                  alt="Vacant Top 1 Frame"
                  decoding="sync"
                  loading="eager"
                  className="relative z-20 w-full h-full object-contain pointer-events-none"
                />
              </>
            )}
          </div>
          <div className="flex flex-col items-center text-center gap-[2px] -mt-[2px]">
            <span className="text-[11.5px] font-semibold text-white/75">Vacant</span>
            <span className="text-[11px] font-bold text-[#FACC15]/80 tabular-nums">0</span>
          </div>
        </div>
      );
    }

    const frameImg = isSquareMode
      ? rank === 2
        ? frameSqTop2
        : frameSqTop3
      : rank === 2
      ? frameCircTop2
      : frameCircTop3;

    return (
      <div className="flex flex-col items-center select-none opacity-90">
        <div className="relative w-[96px] h-[78px] flex items-center justify-center">
          {isSquareMode ? (
            <div className="absolute left-[27.2%] top-[24.5%] w-[45.6%] h-[56%] overflow-hidden rounded-[5px] z-10 bg-[#12131A]/95 flex items-center justify-center text-[#FDE047]/85 text-[14px] font-black">
              +
            </div>
          ) : (
            <div className="absolute left-[26.5%] top-[22.8%] w-[47%] h-[58%] overflow-hidden rounded-full z-10 bg-[#181B24]/95 flex items-center justify-center text-[#FDE047]/85 text-[15px] font-black">
              +
            </div>
          )}
          <img
            src={frameImg}
            alt={`Vacant Top ${rank} Frame`}
            decoding="sync"
            loading="eager"
            className="relative z-20 w-full h-full object-contain pointer-events-none"
          />
        </div>
        <div className="flex flex-col items-center text-center gap-[2px] -mt-[2px]">
          <span className="text-[10.5px] font-medium text-white/65">Vacant</span>
          <span className="text-[10.5px] font-semibold text-white/55 tabular-nums">0</span>
        </div>
      </div>
    );
  };

  /** Renders Top #1, #2, or #3 Winged Podium Frame with dynamic inner photo */
  const renderPodiumFrame = (entry: RankingEntry, rank: 1 | 2 | 3) => {
    if (rank === 1) {
      return (
        <div className="relative w-[228px] h-[119px] flex items-center justify-center select-none">
          {isSquareMode ? (
            <>
              <div className="absolute left-[35.6%] top-[31.2%] w-[28.8%] h-[53.5%] overflow-hidden rounded-[6px] z-10 bg-[#12131A]">
                <img
                  src={entry.avatar}
                  alt={entry.name}
                  decoding="sync"
                  loading="eager"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <img
                src={frameSqTop1}
                alt="Top 1 Frame"
                decoding="sync"
                loading="eager"
                className="relative z-20 w-full h-full object-contain pointer-events-none"
              />
            </>
          ) : (
            <>
              <div className="absolute left-[37.9%] top-[33.8%] w-[24.2%] h-[46.2%] overflow-hidden rounded-full z-10 bg-[#12131A]">
                <img
                  src={entry.avatar}
                  alt={entry.name}
                  decoding="sync"
                  loading="eager"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <img
                src={activeCategory === 'gift' ? frameCircGiftTop1 : frameCircTop1}
                alt="Top 1 Frame"
                decoding="sync"
                loading="eager"
                className="relative z-20 w-full h-full object-contain pointer-events-none"
              />
              {entry.isLiveSpeaking && (
                <div className="absolute bottom-[13px] left-1/2 -translate-x-1/2 z-30">
                  <LiveVoicePill />
                </div>
              )}
            </>
          )}
        </div>
      );
    }

    const frameImg = isSquareMode
      ? rank === 2
        ? frameSqTop2
        : frameSqTop3
      : rank === 2
      ? frameCircTop2
      : frameCircTop3;

    return (
      <div className="relative w-[96px] h-[78px] flex items-center justify-center select-none">
        {isSquareMode ? (
          <div className="absolute left-[27.2%] top-[24.5%] w-[45.6%] h-[56%] overflow-hidden rounded-[5px] z-10 bg-[#12131A]">
            <img
              src={entry.avatar}
              alt={entry.name}
              decoding="sync"
              loading="eager"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        ) : (
          <div className="absolute left-[26.5%] top-[22.8%] w-[47%] h-[58%] overflow-hidden rounded-full z-10 bg-[#181B24]">
            <img
              src={entry.avatar}
              alt={entry.name}
              decoding="sync"
              loading="eager"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        )}
        <img
          src={frameImg}
          alt={`Top ${rank} Frame`}
          decoding="sync"
          loading="eager"
          className="relative z-20 w-full h-full object-contain pointer-events-none"
        />
        {!isSquareMode && entry.isLiveSpeaking && (
          <div className="absolute bottom-[6px] left-1/2 -translate-x-1/2 z-30">
            <LiveVoicePill small />
          </div>
        )}
      </div>
    );
  };

  /** Renders metadata stack under Podium #1, #2, #3 */
  const renderPodiumInfo = (entry: RankingEntry, rank: 1 | 2 | 3) => {
    const isRank1 = rank === 1;
    return (
      <div className="flex flex-col items-center text-center gap-[2.5px] -mt-[2px] px-1 max-w-full">
        {/* Title + Crest + Flag */}
        <div className="flex items-center justify-center gap-1 max-w-full">
          <span
            className={`${
              isRank1 ? 'text-[12.5px] max-w-[165px]' : 'text-[11.5px] max-w-[125px]'
            } truncate leading-tight drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)] ${getNameClass(
              entry.nameHighlight
            )}`}
          >
            {entry.name}
          </span>
          <RoomCrestBadge type={entry.roomCrest} />
          <IndiaFlagRect flag={entry.flag} small={!isRank1} />
        </div>

        {/* Subtitle + optional Honor badge (Room mode) */}
        {(entry.subtitle || (isSquareMode && entry.hasHonorBadge)) && (
          <div className="flex items-center justify-center gap-1 max-w-full">
            {entry.subtitle && (
              <span className="text-[10.5px] text-white/90 font-medium truncate max-w-[115px] leading-tight">
                {entry.subtitle}
              </span>
            )}
            {isSquareMode && entry.hasHonorBadge && (
              <img
                src={badgeHonor}
                alt="Honor"
                className="h-[14px] w-auto object-contain shrink-0"
              />
            )}
          </div>
        )}

        {/* SID / SSID Pill */}
        {entry.sidTag && (
          <div className="flex items-center justify-center">
            <SidBadgePill
              type={entry.sidTag.type}
              code={entry.sidTag.code}
              compact={!isRank1}
            />
          </div>
        )}

        {/* Non-room Honor + VIP row OR Room VIP + Medals row */}
        {isSquareMode ? (
          <div className="flex items-center justify-center gap-1 flex-wrap">
            {renderVipPill(entry.vipLevel, 'h-[14.5px]')}
            <MiniMedalsCluster colors={entry.medalColors} />
          </div>
        ) : (
          <>
            {(entry.hasHonorBadge || entry.vipLevel) && (
              <div className="flex items-center justify-center gap-1 flex-wrap">
                {entry.hasHonorBadge && (
                  <img
                    src={badgeHonor}
                    alt="Honor"
                    className="h-[14px] w-auto object-contain shrink-0"
                  />
                )}
                {renderVipPill(entry.vipLevel, 'h-[14.5px]')}
              </div>
            )}
            {entry.levelPills && entry.levelPills.length > 0 && (
              <div className="flex items-center justify-center gap-1 flex-wrap">
                {entry.levelPills.map((lp, idx) => (
                  <OrnateLevelPill key={idx} spec={lp} />
                ))}
              </div>
            )}
            {entry.medalColors && entry.medalColors.length > 0 && (
              <MiniMedalsCluster colors={entry.medalColors} />
            )}
          </>
        )}

        {/* Score Row */}
        <div className="flex items-center justify-center gap-1 mt-[1px]">
          <img
            src={scoreIcon}
            alt="score"
            className="w-[14px] h-[14px] object-contain shrink-0"
          />
          <span className="text-[11.5px] font-bold text-white tabular-nums leading-none drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
            {formatRankingScore(entry.score)}
          </span>
        </div>
      </div>
    );
  };

  const userBar = snapshot.currentUserBar;

  return (
    <div className="absolute inset-0 z-[85] w-full h-full bg-[#171717] flex flex-col overflow-hidden select-none">
      {/* ================= FIXED TOP NAVIGATION BAR ================= */}
      <div className="absolute top-0 inset-x-0 z-30 min-h-[44px] px-3 pt-[max(6px,env(safe-area-inset-top))] pb-1 flex items-center justify-between bg-gradient-to-b from-[#05070B] via-[#05070B]/90 to-transparent shrink-0">
        <button
          type="button"
          onClick={onClose}
          aria-label="Back"
          className="w-8 h-8 flex items-center justify-start text-white active:scale-90 transition-transform cursor-pointer"
        >
          <svg className="w-[20px] h-[20px]" viewBox="0 0 24 24" fill="none">
            <path
              d="M15 5L8 12L15 19"
              stroke="#FFFFFF"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>

        {/* Room | Gift | Charm Tabs */}
        <div className="flex items-center gap-7">
          {(
            [
              { id: 'room', label: 'Room' },
              { id: 'gift', label: 'Gift' },
              { id: 'charm', label: 'Charm' },
            ] as const
          ).map((tab) => {
            const isActive = activeCategory === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleSelectCategory(tab.id)}
                className="relative flex flex-col items-center py-1 cursor-pointer active:scale-95 transition-transform"
              >
                <span
                  className={`text-[15.5px] tracking-tight leading-none transition-colors ${
                    isActive
                      ? 'text-[#FDE047] font-extrabold drop-shadow-[0_0_8px_rgba(253,224,71,0.35)]'
                      : 'text-[#B4B6BE] font-semibold'
                  }`}
                >
                  {tab.label}
                </span>
                {isActive && (
                  <span className="mt-[3px] w-[12px] h-[3px] rounded-full bg-[#FDE047]" />
                )}
              </button>
            );
          })}
        </div>

        {/* Top-Right 3D Red-Gold Gift Box Button */}
        <button
          type="button"
          onClick={() => setShowRewardsSheet(true)}
          aria-label="Ranking Rewards"
          className="w-8 h-8 flex items-center justify-end active:scale-90 transition-transform cursor-pointer"
        >
          <img
            src={giftBoxTop}
            alt="Rewards"
            className="w-[24px] h-[27px] object-contain drop-shadow-[0_2px_6px_rgba(0,0,0,0.6)]"
          />
        </button>
      </div>

      {/* ================= SCROLLABLE PALACE + RANK LIST BODY ================= */}
      <div className="relative flex-1 min-h-0 overflow-y-auto overscroll-y-contain overflow-x-hidden no-scrollbar pb-[calc(70px+env(safe-area-inset-bottom))]">
        {/* PALACE STAIRCASE HERO & TOP 1-2-3 PODIUM */}
        <div className="relative w-full bg-[#000000] pt-[calc(46px+env(safe-area-inset-top))] pb-1">
          {/* Spotless Palace Staircase Backdrop */}
          <img
            src={palaceBg}
            alt="Palace Backdrop"
            decoding="sync"
            loading="eager"
            className="absolute top-0 left-0 w-full h-[335px] object-cover object-top pointer-events-none select-none"
          />

          <div className="relative z-10 flex flex-col items-center">
            {/* ( Daily | Weekly | Monthly ) Gold-Rimmed Capsule */}
            <div className="w-[218px] h-[32px] rounded-full bg-black/95 border border-[#D4AF37]/85 p-[1.5px] grid grid-cols-3 items-center shadow-[0_4px_12px_rgba(0,0,0,0.65)]">
              {(
                [
                  { id: 'daily', label: 'Daily' },
                  { id: 'weekly', label: 'Weekly' },
                  { id: 'monthly', label: 'Monthly' },
                ] as const
              ).map((p) => {
                const isPeriodActive = activePeriod === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleSelectPeriod(p.id)}
                    className={`h-full rounded-full flex items-center justify-center text-[12px] font-extrabold tracking-tight transition-all cursor-pointer ${
                      isPeriodActive ? getActivePeriodPillClasses() : 'text-white/95'
                    }`}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>

            {/* Live UTC+5:30 Countdown + Interactive Local/Global Selector */}
            <div className="relative w-full px-3 mt-[6px] flex items-center justify-center min-h-[22px]">
              <span className="text-[10.8px] font-medium text-white/95 tracking-tight tabular-nums drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">
                {countdownText}
              </span>

              <div className="absolute right-3 top-1/2 -translate-y-1/2">
                <button
                  type="button"
                  onClick={() => setShowRegionMenu((prev) => !prev)}
                  className="h-[22px] px-2.5 rounded-[5px] bg-black/38 backdrop-blur-xs border border-white/15 flex items-center gap-1 text-[10.5px] text-white font-medium active:scale-95 transition-transform cursor-pointer"
                >
                  <span>{region}</span>
                  <svg className="w-[10px] h-[10px]" viewBox="0 0 16 16" fill="none">
                    <path
                      d="M4 6L8 10L12 6"
                      stroke="#FFFFFF"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>

                {showRegionMenu && (
                  <div className="absolute right-0 mt-1 w-[88px] rounded-lg bg-[#181920]/95 border border-[#D4AF37]/50 shadow-xl overflow-hidden z-40">
                    {(['Local', 'Global'] as const).map((rOpt) => (
                      <button
                        key={rOpt}
                        type="button"
                        onClick={() => {
                          setRegion(rOpt);
                          setShowRegionMenu(false);
                        }}
                        className={`w-full px-2.5 py-1.5 text-left text-[11px] font-semibold flex items-center justify-between cursor-pointer ${
                          region === rOpt
                            ? 'bg-[#D4AF37]/20 text-[#FDE047]'
                            : 'text-white/85 hover:bg-white/5'
                        }`}
                      >
                        <span>{rOpt}</span>
                        <span>{rOpt === 'Local' ? '🇮🇳' : '🌍'}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* TOP #1 CENTER CHAMPION */}
            {top1 ? (
              <div
                onClick={() => setSelectedEntry({ entry: top1, rank: 1 })}
                className="mt-[1px] flex flex-col items-center cursor-pointer active:scale-[0.98] transition-transform"
              >
                {renderPodiumFrame(top1, 1)}
                {renderPodiumInfo(top1, 1)}
              </div>
            ) : (
              renderVacantPodiumSlot(1)
            )}

            {/* TOP #2 (LEFT) & TOP #3 (RIGHT) */}
            <div className="w-full grid grid-cols-2 items-start px-1.5 -mt-[6px]">
              {top2 ? (
                <div
                  onClick={() => setSelectedEntry({ entry: top2, rank: 2 })}
                  className="flex flex-col items-center cursor-pointer active:scale-[0.98] transition-transform"
                >
                  {renderPodiumFrame(top2, 2)}
                  {renderPodiumInfo(top2, 2)}
                </div>
              ) : (
                renderVacantPodiumSlot(2)
              )}
              {top3 ? (
                <div
                  onClick={() => setSelectedEntry({ entry: top3, rank: 3 })}
                  className="flex flex-col items-center cursor-pointer active:scale-[0.98] transition-transform"
                >
                  {renderPodiumFrame(top3, 3)}
                  {renderPodiumInfo(top3, 3)}
                </div>
              ) : (
                renderVacantPodiumSlot(3)
              )}
            </div>
          </div>
        </div>

        {/* 3D GOLD CURVED DIVIDER ARCH (Seamless #000000 -> #171717 join) */}
        <img
          src={dividerArch}
          alt="Gold Divider"
          decoding="sync"
          loading="eager"
          className="w-full h-auto block select-none pointer-events-none -mt-[1px]"
        />

        {/* ================= RANK 4+ DARK LIST (#171717) ================= */}
        <div className="bg-[#171717] px-3 pt-1 pb-3 flex flex-col gap-3 min-h-[160px]">
          {listEntries.length === 0 && (
            <div className="py-8 text-center text-[11.5px] text-white/50 font-medium">
              Send gifts in Live Party Rooms to climb real-time rankings
            </div>
          )}
          {listEntries.map((entry, idx) => {
            const rankNum = idx + 4;
            return (
              <div
                key={entry.id}
                onClick={() => setSelectedEntry({ entry, rank: rankNum })}
                className="flex items-center justify-between gap-2.5 py-1 active:bg-white/[0.04] rounded-xl transition-colors cursor-pointer"
              >
                {/* Rank Number */}
                <span className="w-[22px] text-center text-[13.5px] font-semibold text-[#9CA3AF] tabular-nums shrink-0">
                  {rankNum}
                </span>

                {/* Avatar (Rounded Square for Room, Circle for Gift/Charm) */}
                <div className="relative shrink-0">
                  <img
                    src={entry.avatar}
                    alt={entry.name}
                    decoding="sync"
                    loading="eager"
                    referrerPolicy="no-referrer"
                    className={`w-[48px] h-[48px] object-cover border border-white/10 ${
                      isSquareMode ? 'rounded-[9px]' : 'rounded-full'
                    }`}
                  />
                  {!isSquareMode && entry.isLiveSpeaking && (
                    <div className="absolute -bottom-[3px] left-1/2 -translate-x-1/2">
                      <LiveVoicePill small />
                    </div>
                  )}
                </div>

                {/* Middle Info Column */}
                <div className="flex-1 min-w-0 flex flex-col gap-[3px]">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className={`text-[13px] truncate leading-tight ${getNameClass(
                        entry.nameHighlight
                      )}`}
                    >
                      {entry.name}
                    </span>
                    <RoomCrestBadge type={entry.roomCrest} />
                    <IndiaFlagRect flag={entry.flag} small />
                  </div>

                  {entry.subtitle && (
                    <span className="text-[11px] text-[#D1D5DB] truncate leading-tight">
                      {entry.subtitle}
                    </span>
                  )}

                  {(entry.sidTag || entry.vipLevel || entry.hasHonorBadge) && (
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {entry.sidTag && (
                        <SidBadgePill
                          type={entry.sidTag.type}
                          code={entry.sidTag.code}
                          compact
                        />
                      )}
                      {entry.hasHonorBadge && (
                        <img
                          src={badgeHonor}
                          alt="Honor"
                          className="h-[14px] w-auto object-contain"
                        />
                      )}
                      {renderVipPill(entry.vipLevel, 'h-[15px]')}
                      {isSquareMode && <MiniMedalsCluster colors={entry.medalColors} />}
                    </div>
                  )}

                  {!isSquareMode &&
                    ((entry.levelPills && entry.levelPills.length > 0) ||
                      (entry.medalColors && entry.medalColors.length > 0)) && (
                      <div className="flex items-center gap-1 flex-wrap">
                        {entry.levelPills?.map((lp, pIdx) => (
                          <OrnateLevelPill key={pIdx} spec={lp} />
                        ))}
                        <MiniMedalsCluster colors={entry.medalColors} />
                      </div>
                    )}
                </div>

                {/* Right Coin / Heart Score */}
                <div className="flex items-center gap-1 shrink-0 pl-1">
                  <img
                    src={scoreIcon}
                    alt="score"
                    className="w-[15.5px] h-[15.5px] object-contain"
                  />
                  <span className="text-[12.5px] font-semibold text-white tabular-nums">
                    {formatRankingScore(entry.score)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ================= PINNED BOTTOM CURRENT-USER RANK BAR ================= */}
      <div
        onClick={() =>
          setSelectedEntry({
            entry: userBar.entry,
            rank: Number(userBar.rankLabel) || 0,
          })
        }
        className="absolute bottom-0 inset-x-0 z-30 min-h-[62px] bg-[#121215] border-t border-[#D4AF37]/80 rounded-t-[14px] px-3 py-2 pb-[max(8px,env(safe-area-inset-bottom))] flex items-center justify-between gap-2.5 shadow-[0_-6px_20px_rgba(0,0,0,0.85)] cursor-pointer active:brightness-110"
      >
        <span className="w-[30px] text-center text-[12.5px] font-semibold text-[#D1D5DB] tabular-nums shrink-0">
          {userBar.rankLabel}
        </span>

        <img
          src={userBar.entry.avatar}
          alt={userBar.entry.name}
          referrerPolicy="no-referrer"
          className={`w-[44px] h-[44px] object-cover border border-white/15 shrink-0 ${
            isSquareMode ? 'rounded-[8px]' : 'rounded-full'
          }`}
        />

        <div className="flex-1 min-w-0 flex flex-col gap-[2px]">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="text-[12.5px] font-bold text-[#38BDF8] truncate leading-tight">
              {userBar.entry.name}
            </span>
            <IndiaFlagRect flag="IN" small />
          </div>

          {isSquareMode ? (
            <>
              <span className="text-[10.5px] text-white/80 truncate leading-tight">
                {userBar.entry.subtitle}
              </span>
              <div className="flex items-center gap-1">
                {renderVipPill(userBar.entry.vipLevel, 'h-[13.5px]')}
                <MiniMedalsCluster colors={userBar.entry.medalColors} />
              </div>
            </>
          ) : (
            <>
              <div className="flex items-center gap-1.5">
                {userBar.entry.sidTag && (
                  <SidBadgePill
                    type={userBar.entry.sidTag.type}
                    code={userBar.entry.sidTag.code}
                    compact
                  />
                )}
                {renderVipPill(userBar.entry.vipLevel, 'h-[13.5px]')}
              </div>
              <div className="flex items-center gap-1">
                {userBar.entry.levelPills?.map((lp, idx) => (
                  <OrnateLevelPill key={idx} spec={lp} />
                ))}
                <MiniMedalsCluster colors={userBar.entry.medalColors} />
              </div>
            </>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <img
            src={scoreIcon}
            alt="score"
            className="w-[15.5px] h-[15.5px] object-contain"
          />
          <span className="text-[12.5px] font-semibold text-white tabular-nums">
            {formatRankingScore(userBar.entry.score)}
          </span>
        </div>
      </div>

      {/* ================= INTERACTIVE ENTRY / REAL RANKING BOOST SHEET ================= */}
      {selectedEntry && (
        <div
          onClick={() => setSelectedEntry(null)}
          className="absolute inset-0 z-40 bg-black/70 backdrop-blur-xs flex items-end justify-center"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-h-[86dvh] overflow-y-auto overscroll-y-contain bg-gradient-to-b from-[#1E202B] to-[#12131A] border-t border-[#D4AF37]/60 rounded-t-2xl p-4 pb-[max(16px,env(safe-area-inset-bottom))] flex flex-col gap-3"
          >
            <div className="flex items-center justify-between gap-2">
              <div
                onClick={() => {
                  if (!onOpenUserProfileHomepage) return;
                  const entryObj = selectedEntry.entry;
                  setSelectedEntry(null);
                  onClose();
                  onOpenUserProfileHomepage({
                    uid: entryObj.sidTag?.code,
                    name: isSquareMode && entryObj.subtitle ? entryObj.subtitle : entryObj.name,
                    avatar: entryObj.avatar,
                    rankingEntry: entryObj,
                    activeRoomId: entryObj.linkedRoomId || null,
                  });
                }}
                className="flex items-center gap-2.5 min-w-0 cursor-pointer"
              >
                <img
                  src={selectedEntry.entry.avatar}
                  alt={selectedEntry.entry.name}
                  decoding="sync"
                  loading="eager"
                  referrerPolicy="no-referrer"
                  className={`w-[46px] h-[46px] object-cover border border-[#FACC15]/70 ${
                    isSquareMode ? 'rounded-[9px]' : 'rounded-full'
                  }`}
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[14px] font-extrabold text-white truncate">
                      {selectedEntry.entry.name}
                    </span>
                    <IndiaFlagRect flag={selectedEntry.entry.flag} small />
                  </div>
                  <div className="flex items-center gap-1.5 mt-0.5 text-[11px] text-[#FDE047] font-semibold">
                    <span>
                      {selectedEntry.rank > 0 ? `Rank #${selectedEntry.rank}` : 'Your Ranking'}
                    </span>
                    <span>•</span>
                    <span>{formatRankingScore(selectedEntry.entry.score)} pts</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {onOpenUserProfileHomepage && (
                  <button
                    type="button"
                    onClick={() => {
                      const entryObj = selectedEntry.entry;
                      setSelectedEntry(null);
                      onClose();
                      onOpenUserProfileHomepage({
                        uid: entryObj.sidTag?.code,
                        name: isSquareMode && entryObj.subtitle ? entryObj.subtitle : entryObj.name,
                        avatar: entryObj.avatar,
                        rankingEntry: entryObj,
                        activeRoomId: entryObj.linkedRoomId || null,
                      });
                    }}
                    className="px-2.5 py-1.5 rounded-full bg-[#06F0FF] text-[#062C33] text-[11px] font-extrabold active:scale-95 transition-transform cursor-pointer"
                  >
                    Profile ›
                  </button>
                )}

                {selectedEntry.entry.linkedRoomId && onEnterRoom && (
                  <button
                    type="button"
                    onClick={() => {
                      const persistedRooms = loadPersistedLiveRooms(userProfile);
                      const found =
                        persistedRooms.find(
                          (r) => r.id === selectedEntry.entry.linkedRoomId
                        ) || persistedRooms[0];
                      setSelectedEntry(null);
                      onClose();
                      if (found) {
                        onEnterRoom(found);
                      }
                    }}
                    className="px-2.5 py-1.5 rounded-full bg-gradient-to-r from-[#FACC15] to-[#F59E0B] text-[#18181B] text-[11px] font-extrabold active:scale-95 transition-transform cursor-pointer"
                  >
                    Room ›
                  </button>
                )}
              </div>
            </div>

            <div className="text-[11px] text-white/75 font-medium">
              Send gifts in any Party Room or boost directly below to climb Daily, Weekly & Monthly rankings live:
            </div>

            <div className="grid grid-cols-3 gap-2">
              {[
                { label: '🌹 Rose Pack', pts: 50_000 },
                { label: '🏎️ Luxury Car', pts: 2_500_000 },
                { label: '🚀 Royal Rocket', pts: 250_000_000 },
              ].map((b) => (
                <button
                  key={b.label}
                  type="button"
                  onClick={() => handleSendRealBoost(b.pts, b.label)}
                  className="py-2 px-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-[#D4AF37]/40 flex flex-col items-center gap-0.5 active:scale-95 transition-transform cursor-pointer"
                >
                  <span className="text-[11px] font-bold text-white">{b.label}</span>
                  <span className="text-[10.5px] font-extrabold text-[#FDE047]">
                    +{formatRankingScore(b.pts)}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ================= TOP-RIGHT GIFT BOX REWARDS MODAL ================= */}
      {showRewardsSheet && (
        <div
          onClick={() => setShowRewardsSheet(false)}
          className="absolute inset-0 z-40 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full rounded-2xl bg-gradient-to-b from-[#231F31] to-[#13131A] border border-[#D4AF37]/70 p-4 flex flex-col gap-3 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <img src={giftBoxTop} alt="Rewards" className="w-[24px] h-[26px] object-contain" />
                <span className="text-[14.5px] font-extrabold text-[#FDE047]">
                  Ranking Crown & Honor Rewards
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowRewardsSheet(false)}
                className="text-white/70 hover:text-white text-[16px] font-bold px-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-1">
              {[
                { title: 'Top 1 Crown', frame: frameCircTop1, reward: 'Golden Eagle Wings + 500K' },
                { title: 'Top 2 Crown', frame: frameCircTop2, reward: 'Ice Silver Wings + 250K' },
                { title: 'Top 3 Crown', frame: frameCircTop3, reward: 'Emerald Bronze + 100K' },
              ].map((item) => (
                <div
                  key={item.title}
                  className="rounded-xl bg-black/45 border border-white/10 p-2 flex flex-col items-center text-center gap-1"
                >
                  <img
                    src={item.frame}
                    alt={item.title}
                    className="h-[44px] w-auto object-contain"
                  />
                  <span className="text-[10.5px] font-extrabold text-[#FDE047]">{item.title}</span>
                  <span className="text-[9.5px] text-white/80 leading-tight">{item.reward}</span>
                </div>
              ))}
            </div>

            <p className="text-[10.5px] text-white/70 leading-relaxed">
              Rankings reset automatically at 00:00 (UTC+5:30). Every gift sent in Party Rooms updates Daily, Weekly, and Monthly scores in real time.
            </p>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toastMsg && (
        <div className="absolute top-[52px] left-1/2 -translate-x-1/2 z-50 px-3.5 py-1.5 rounded-full bg-black/85 border border-[#FDE047]/60 text-[11px] font-bold text-[#FDE047] whitespace-nowrap shadow-lg pointer-events-none">
          {toastMsg}
        </div>
      )}
    </div>
  );
};
