import React, { useEffect, useMemo, useState } from 'react';
import { ASSETS } from '../data/mockData';
import { UserProfileData, loadGlobalCurrentUser } from './AuthLoginFlow';
import { IndiaFlagIcon } from './RoomCoverPosters';
import {
  RealCpRankingEntry,
  bindRealCpPartnerForUser,
  boostRealCpEntry,
  getLiveBestFriendRankings,
  getLiveCpRankings,
  getLiveCpWeeklyCountdownParts,
  getLiveLastWeekCpTop3,
  unbindRealCpPartnerForUser,
} from '../data/rankingStore';
import {
  getRealBindableUserProfiles,
  type RealBindableProfileOption,
} from '../data/userProfileStore';
import { playUIClick } from '../utils/uiSound';
import type { ProfileLookupTarget } from './UserProfileHomepageModal';

export interface CpRankingModalProps {
  userProfile?: UserProfileData;
  userCoins?: number;
  onSpendCoins: (amount: number) => boolean;
  onOpenRoomById?: (roomId: string) => void;
  onOpenUserProfileHomepage?: (target: ProfileLookupTarget) => void;
  onClose: () => void;
}

type RelationMode = 'cp' | 'bestfriend';
type SubViewTab = 'square' | 'rank' | 'reward';
type RegionScope = 'Local' | 'Global';

interface OrbitingGondolaAnchor {
  rank: 1 | 2 | 3 | 4 | 5;
  posClass: string;
}

/**
 * Exact 72-degree evenly spaced orbital anchors at radius R=39% on the slow-motion spinning wheel:
 * - TOP5: -18° (top-left)
 * - TOP4:  54° (upper-right)
 * - TOP2: 126° (lower-right)
 * - TOP1: 198° (bottom-left)
 * - TOP3: 270° (middle-left)
 */
const ORBITING_GONDOLA_ANCHORS: OrbitingGondolaAnchor[] = [
  { rank: 1, posClass: 'left-[37.95%] top-[87.09%]' },
  { rank: 2, posClass: 'left-[81.55%] top-[72.92%]' },
  { rank: 3, posClass: 'left-[11.00%] top-[50.00%]' },
  { rank: 4, posClass: 'left-[81.55%] top-[27.08%]' },
  { rank: 5, posClass: 'left-[37.95%] top-[12.91%]' },
];

const SWEET_GIFTS = [
  { id: 'rose_999', name: '99 Roses', icon: '🌹', cost: 999 },
  { id: 'ring_5200', name: 'Diamond Ring', icon: '💍', cost: 5200 },
  { id: 'ferris_19999', name: 'Ferris Romance', icon: '🎡', cost: 19999 },
  { id: 'palace_99999', name: 'Crown Palace', icon: '👑', cost: 99999 },
];

const CP_WEEKLY_REWARDS = [
  {
    rankLabel: 'TOP 1 Couple / BestFriend',
    badge: '👑',
    perks: [
      'Golden Diamond Ferris Wheel Entry Effect (7 Days)',
      'Exclusive TOP1 Golden Winged Rose Couple Avatar Frame (7 Days)',
      'Special Sweetheart Homepage Badge + 5,000,000 Honour Bonus',
    ],
  },
  {
    rankLabel: 'TOP 2 Couple / BestFriend',
    badge: '💎',
    perks: [
      'Romantic Pink Carriage Entry Mount (7 Days)',
      'TOP2 Rose-Bronze Couple Avatar Frame (7 Days)',
      '2,000,000 Intimacy Honour Points',
    ],
  },
  {
    rankLabel: 'TOP 3 – TOP 5 Couples',
    badge: '🌸',
    perks: [
      'Orchid & Blush Rose Couple Avatar Frame (5 Days)',
      'Couple Heartbeat Profile Wing Tag (5 Days)',
      '800,000 Intimacy Honour Points',
    ],
  },
];

export function formatCpFerrisScore(points: number): string {
  if (!points || points <= 0) return '0';
  if (points >= 1_000_000) {
    return `${(points / 1_000_000).toFixed(2).replace(/\.?0+$/, '')}M`;
  }
  if (points >= 1_000) {
    return `${(points / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  }
  return points.toLocaleString('en-US');
}

/**
 * 3D Glossy Pink Heart Icon used in Gondola score bars and Podium oval pills
 */
const GlossyPinkHeartBadge: React.FC<{ sizeClass?: string }> = ({ sizeClass = 'w-3.5 h-3.5' }) => (
  <svg viewBox="0 0 32 32" className={`${sizeClass} shrink-0 drop-shadow-[0_1px_2px_rgba(136,19,55,0.45)]`}>
    <defs>
      <radialGradient id="cpPinkHeartGrad" cx="35%" cy="28%" r="70%">
        <stop offset="0%" stopColor="#FFD1E3" />
        <stop offset="38%" stopColor="#FF5C97" />
        <stop offset="78%" stopColor="#E11D64" />
        <stop offset="100%" stopColor="#9F1239" />
      </radialGradient>
    </defs>
    <path
      d="M16 28.4C15.2 28.4 4 21.1 4 11.6C4 6.9 7.6 3.5 11.8 3.5C14.1 3.5 15.4 4.7 16 5.8C16.6 4.7 17.9 3.5 20.2 3.5C24.4 3.5 28 6.9 28 11.6C28 21.1 16.8 28.4 16 28.4Z"
      fill="url(#cpPinkHeartGrad)"
      stroke="#FFF1F5"
      strokeWidth="1.2"
    />
    <ellipse cx="10.8" cy="9.2" rx="3.1" ry="1.8" transform="rotate(-28 10.8 9.2)" fill="#FFFFFF" fillOpacity="0.72" />
  </svg>
);

/**
 * 3D Metallic Gold Italic "TOP1" / "TOP2" / "TOP3" Calligraphy Emblem with Swooping Gold Underline (matches cp_ref_1.jpg)
 */
const GoldTopCalligraphyTitle: React.FC<{ rank: 1 | 2 | 3; large?: boolean }> = ({
  rank,
  large = false,
}) => (
  <svg
    viewBox="0 0 220 76"
    className={`${large ? 'w-[132px] h-[46px]' : 'w-[92px] h-[34px]'} mx-auto overflow-visible select-none pointer-events-none drop-shadow-[0_3px_5px_rgba(120,53,15,0.42)]`}
  >
    <defs>
      <linearGradient id={`cpGoldTopText-${rank}`} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#FFFCE0" />
        <stop offset="28%" stopColor="#FFE57F" />
        <stop offset="58%" stopColor="#F5B016" />
        <stop offset="85%" stopColor="#B86B08" />
        <stop offset="100%" stopColor="#FFE082" />
      </linearGradient>
      <linearGradient id={`cpGoldSwoosh-${rank}`} x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor="#FDE68A" stopOpacity="0.2" />
        <stop offset="30%" stopColor="#FFFBEB" />
        <stop offset="65%" stopColor="#F59E0B" />
        <stop offset="100%" stopColor="#92400E" stopOpacity="0.85" />
      </linearGradient>
    </defs>
    {/* Deep 3D Gold Extrusion Shadow */}
    <text
      x="108"
      y="46"
      textAnchor="middle"
      fontFamily="Georgia, 'Times New Roman', serif"
      fontWeight="900"
      fontStyle="italic"
      fontSize="44"
      fill="#6D3405"
      stroke="#5C2804"
      strokeWidth="5"
      strokeLinejoin="round"
    >
      {`TOP${rank}`}
    </text>
    {/* Bright 24k Gold Bevel Fill */}
    <text
      x="106"
      y="43"
      textAnchor="middle"
      fontFamily="Georgia, 'Times New Roman', serif"
      fontWeight="900"
      fontStyle="italic"
      fontSize="44"
      fill={`url(#cpGoldTopText-${rank})`}
      stroke="#FFFBEB"
      strokeWidth="0.9"
    >
      {`TOP${rank}`}
    </text>
    {/* Swooping Golden Ribbon Flourish Underneath */}
    <path
      d="M36 58 Q108 44 176 50 Q122 57 74 68 Q94 58 36 58 Z"
      fill={`url(#cpGoldSwoosh-${rank})`}
      stroke="#92400E"
      strokeWidth="0.8"
    />
  </svg>
);

/**
 * White-Winged Glossy Pink 3D Heart + ECG Heartbeat Pulse Line (matches cp_ref_2.jpg & bottom dock)
 */
const WingedPinkHeartbeatCenterpiece: React.FC<{ scoreText: string }> = ({ scoreText }) => (
  <div className="relative flex flex-col items-center justify-center w-full select-none pointer-events-none">
    <svg viewBox="0 0 240 86" className="w-full h-[60px] overflow-visible">
      <defs>
        <radialGradient id="cpCenterJellyHeart" cx="36%" cy="28%" r="68%">
          <stop offset="0%" stopColor="#FFD8E6" />
          <stop offset="40%" stopColor="#FF75A3" />
          <stop offset="78%" stopColor="#EC3874" />
          <stop offset="100%" stopColor="#BE185D" />
        </radialGradient>
        <linearGradient id="cpWingFeatherGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="70%" stopColor="#FFF5F8" />
          <stop offset="100%" stopColor="#FBCFE8" />
        </linearGradient>
      </defs>

      {/* Tiny Floating Sweet Hearts Above */}
      <path
        d="M118 12 C118 9.5 114.5 9.5 114.5 12 C114.5 14.5 118 16.5 118 16.5 C118 16.5 121.5 14.5 121.5 12 C121.5 9.5 118 9.5 118 12 Z"
        fill="#FF6B9E"
        opacity="0.78"
      />
      <path
        d="M127 18 C127 16 124.2 16 124.2 18 C124.2 20 127 21.6 127 21.6 C127 21.6 129.8 20 129.8 18 C129.8 16 127 16 127 18 Z"
        fill="#FFF1F6"
        stroke="#FF6B9E"
        strokeWidth="0.9"
      />

      {/* Left & Right Glowing Pink-White ECG Heartbeat Pulse Line */}
      <path
        d="M 2 52 L 32 52 L 40 44 L 47 58 L 56 38 L 66 64 L 76 47 L 86 52 L 154 52 L 163 45 L 171 62 L 180 41 L 189 56 L 196 52 L 238 52"
        fill="none"
        stroke="#FF4D8D"
        strokeWidth="4.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.45"
      />
      <path
        d="M 2 52 L 32 52 L 40 44 L 47 58 L 56 38 L 66 64 L 76 47 L 86 52 L 154 52 L 163 45 L 171 62 L 180 41 L 189 56 L 196 52 L 238 52"
        fill="none"
        stroke="#FFF5F8"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Left Angel Wing */}
      <g fill="url(#cpWingFeatherGrad)" stroke="#F9A8D4" strokeWidth="0.7">
        <path d="M98 44 C82 28, 66 20, 62 24 C60 28, 70 36, 86 44 Z" />
        <path d="M96 50 C78 38, 63 34, 61 39 C60 43, 72 49, 88 53 Z" />
        <path d="M97 56 C81 49, 68 48, 67 53 C67 57, 78 60, 92 60 Z" />
        <path d="M100 62 C87 58, 76 59, 76 63 C77 66, 87 67, 98 65 Z" />
      </g>

      {/* Right Angel Wing */}
      <g fill="url(#cpWingFeatherGrad)" stroke="#F9A8D4" strokeWidth="0.7">
        <path d="M142 44 C158 28, 174 20, 178 24 C180 28, 170 36, 154 44 Z" />
        <path d="M144 50 C162 38, 177 34, 179 39 C180 43, 168 49, 152 53 Z" />
        <path d="M143 56 C159 49, 172 48, 173 53 C173 57, 162 60, 148 60 Z" />
        <path d="M140 62 C153 58, 164 59, 164 63 C163 66, 153 67, 142 65 Z" />
      </g>

      {/* Center Plump 3D Glossy Pink Heart */}
      <path
        d="M120 77 C117.5 77 91 59.5 91 40.5 C91 29.8 99.4 22.5 108.8 22.5 C114.4 22.5 118.2 25.6 120 28.8 C121.8 25.6 125.6 22.5 131.2 22.5 C140.6 22.5 149 29.8 149 40.5 C149 59.5 122.5 77 120 77 Z"
        fill="url(#cpCenterJellyHeart)"
        stroke="#FFD9E8"
        strokeWidth="1.6"
      />
      {/* Specular Jelly Shine */}
      <ellipse
        cx="106.5"
        cy="34.5"
        rx="6.8"
        ry="3.6"
        transform="rotate(-26 106.5 34.5)"
        fill="#FFFFFF"
        fillOpacity="0.68"
      />
    </svg>

    <span className="-mt-1 text-[15px] font-extrabold text-white tracking-tight tabular-nums drop-shadow-[0_1px_2px_rgba(92,28,16,0.75)]">
      {scoreText}
    </span>
  </div>
);

/**
 * Upright Orbiting Pearl & Gold Couple Gondola Cabin for the Slow-Motion Ferris Wheel ("Jhula")
 */
const OrbitingPearlGondola: React.FC<{
  rank: 1 | 2 | 3 | 4 | 5;
  couple?: RealCpRankingEntry;
  onSelect: () => void;
}> = ({ rank, couple, onSelect }) => (
  <button
    type="button"
    onClick={onSelect}
    aria-label={
      couple
        ? `TOP ${rank}: ${couple.nameA} & ${couple.nameB}`
        : `Vacant TOP ${rank} Gondola - Tap to Bind`
    }
    className="relative w-[108px] flex flex-col items-center group focus:outline-none active:scale-95 transition-transform"
  >
    {/* Golden Suspension Hanger Pin Connecting Cabin to Spinning Wheel Rim */}
    <div className="w-2.5 h-2.5 rounded-full bg-gradient-to-b from-[#FFFBEB] via-[#FACC15] to-[#B45309] border border-[#78350F] shadow-sm -mb-1 z-30" />

    {/* Ruby & 24k Gold Crown Header ("TOP1" .. "TOP5") */}
    <div className="relative z-20 px-2.5 py-[1.5px] rounded-t-xl bg-gradient-to-b from-[#9F1239] via-[#BE185D] to-[#831843] border-x-2 border-t-2 border-[#FDE047] shadow-[0_2px_6px_rgba(0,0,0,0.35)]">
      <span className="block text-[9.5px] font-black tracking-wider text-[#FEF08A] leading-tight drop-shadow-[0_1px_1px_rgba(0,0,0,0.8)]">
        {`TOP${rank}`}
      </span>
    </div>

    {/* Twin Golden Rose-Vine Couple Rings Cabin Body */}
    <div className="relative z-10 -mt-0.5 w-full px-1.5 pt-1.5 pb-1 rounded-2xl bg-gradient-to-b from-[#FFFDF9]/95 via-[#FCE7F3]/92 to-[#F5D0FE]/90 border-2 border-[#F59E0B] shadow-[0_6px_14px_rgba(112,26,55,0.32)]">
      <div className="flex items-center justify-center gap-1">
        {/* Partner A Ring */}
        <div className="relative w-[42px] h-[42px] flex items-center justify-center shrink-0">
          <div className="w-[70%] h-[70%] rounded-full overflow-hidden bg-[#4A152B] flex items-center justify-center">
            {couple ? (
              <img
                src={couple.avatarA}
                alt={couple.nameA}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="text-[11px] font-bold text-pink-200/80">+</span>
            )}
          </div>
          <img
            src="/assets/cp_ranking/cp_rose_ring.webp"
            alt=""
            decoding="sync"
            className="absolute inset-0 w-full h-full object-contain pointer-events-none"
          />
        </div>

        {/* Partner B Ring */}
        <div className="relative w-[42px] h-[42px] flex items-center justify-center shrink-0">
          <div className="w-[70%] h-[70%] rounded-full overflow-hidden bg-[#4A152B] flex items-center justify-center">
            {couple ? (
              <img
                src={couple.avatarB}
                alt={couple.nameB}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="text-[11px] font-bold text-pink-200/80">+</span>
            )}
          </div>
          <img
            src="/assets/cp_ranking/cp_rose_ring.webp"
            alt=""
            decoding="sync"
            className="absolute inset-0 w-full h-full object-contain pointer-events-none"
          />
        </div>
      </div>

      {/* Pearl Gondola Score Bar */}
      <div className="mt-1 px-1.5 py-[1.5px] rounded-full bg-white/95 border border-[#FDE68A] flex items-center justify-center gap-1 shadow-inner">
        <GlossyPinkHeartBadge sizeClass="w-3 h-3" />
        <span className="text-[9.5px] font-extrabold text-[#6E342A] tabular-nums leading-none truncate">
          {couple ? formatCpFerrisScore(couple.cpPoints) : '0'}
        </span>
      </div>
    </div>
  </button>
);

/**
 * Golden Angel-Winged Double-Ring Couple Podium Emblem for "Last week TOP 1-3" (1:1 with cp_ref_1.jpg)
 */
const WingedCouplePodiumEmblem: React.FC<{
  rank: 1 | 2 | 3;
  couple?: RealCpRankingEntry;
  large?: boolean;
  onSelect: () => void;
}> = ({ rank, couple, large = false, onSelect }) => (
  <div className="flex flex-col items-center">
    <GoldTopCalligraphyTitle rank={rank} large={large} />

    <button
      type="button"
      onClick={onSelect}
      aria-label={
        couple
          ? `Last week TOP ${rank}: ${couple.nameA} & ${couple.nameB}`
          : `Last week TOP ${rank} vacant`
      }
      className="relative -mt-1.5 w-full aspect-[1045/852] block focus:outline-none active:scale-[0.98] transition-transform"
    >
      {/* Left Circular Couple Avatar (Exact measured hole: cx=33.06%, cy=50.29%) */}
      <div className="absolute left-[33.06%] top-[50.29%] w-[24.8%] h-[31.2%] -translate-x-1/2 -translate-y-1/2 rounded-full overflow-hidden bg-gradient-to-b from-[#591832] to-[#2E0B19] flex items-center justify-center z-10">
        {couple ? (
          <img
            src={couple.avatarA}
            alt={couple.nameA}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        ) : (
          <span className={`${large ? 'text-xl' : 'text-sm'} font-bold text-pink-200/70`}>+</span>
        )}
      </div>

      {/* Right Circular Couple Avatar (Exact measured hole: cx=66.75%, cy=50.35%) */}
      <div className="absolute left-[66.75%] top-[50.35%] w-[24.8%] h-[31.2%] -translate-x-1/2 -translate-y-1/2 rounded-full overflow-hidden bg-gradient-to-b from-[#591832] to-[#2E0B19] flex items-center justify-center z-10">
        {couple ? (
          <img
            src={couple.avatarB}
            alt={couple.nameB}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        ) : (
          <span className={`${large ? 'text-xl' : 'text-sm'} font-bold text-pink-200/70`}>+</span>
        )}
      </div>

      {/* 3D 24k Gold Angel-Winged Double-Ring Frame with Roses, Pearls & Pink Diamond */}
      <img
        src="/assets/cp_ranking/cp_winged_podium_frame.webp"
        alt=""
        decoding="sync"
        loading="eager"
        className="relative z-20 w-full h-full object-contain pointer-events-none"
      />

      {/* Translucent Pink Silk Couple Name Ribbon Across Lower Rings */}
      <div
        className={`absolute inset-x-[18%] top-[64.5%] -translate-y-1/2 z-30 rounded-full bg-gradient-to-r from-[#F9BBD0]/85 via-[#FDE8EF]/95 to-[#F9BBD0]/85 border-y border-white/80 shadow-sm flex items-center justify-between ${
          large ? 'px-3 py-1 gap-2' : 'px-1.5 py-[2px] gap-1'
        } pointer-events-none`}
      >
        <div className="flex items-center gap-1 min-w-0 flex-1 justify-center">
          <IndiaFlagIcon />
          <span
            className={`${
              large ? 'text-[11.5px]' : 'text-[8.5px]'
            } font-extrabold text-[#5B1C24] truncate`}
          >
            {couple ? couple.nameA : 'Vacant'}
          </span>
        </div>
        <div className="flex items-center gap-1 min-w-0 flex-1 justify-center">
          <IndiaFlagIcon />
          <span
            className={`${
              large ? 'text-[11.5px]' : 'text-[8.5px]'
            } font-extrabold text-[#5B1C24] truncate`}
          >
            {couple ? couple.nameB : 'Bind CP'}
          </span>
        </div>
      </div>

      {/* Bottom Golden Baroque Oval Score Pill */}
      <div className="absolute left-1/2 top-[80.3%] -translate-x-1/2 -translate-y-1/2 z-30 flex items-center justify-center gap-1 px-2 pointer-events-none">
        <GlossyPinkHeartBadge sizeClass={large ? 'w-4 h-4' : 'w-2.5 h-2.5'} />
        <span
          className={`${
            large ? 'text-[13.5px]' : 'text-[9.5px]'
          } font-extrabold text-white tracking-tight tabular-nums whitespace-nowrap drop-shadow-[0_1px_2px_rgba(92,38,6,0.95)]`}
        >
          {couple ? formatCpFerrisScore(couple.cpPoints) : '0'}
        </span>
      </div>
    </button>
  </div>
);

/**
 * Ornate Baroque Couple Card for "This week" (top1 Gold, top2 Rose-Bronze, top3 Orchid-Purple, top4+ Blush-Pink — 1:1 with cp_ref_2.jpg)
 */
const ThisWeekBaroqueCoupleCard: React.FC<{
  rank: number;
  couple?: RealCpRankingEntry;
  onSelectCard: () => void;
  onOpenPartnerProfile: (uid: string, name: string, avatar: string, roomId?: string) => void;
}> = ({ rank, couple, onSelectCard, onOpenPartnerProfile }) => {
  const theme =
    rank === 1
      ? {
          outerBorder: 'from-[#FFF6BD] via-[#D89F2A] to-[#8C5608]',
          innerBg: 'from-[#FAF0C4] via-[#DFB75B] to-[#CCA042]',
          notchBg: 'from-[#FFF8CC] via-[#E9C15C] to-[#C89428]',
          notchBorder: 'border-[#9B630E]/60',
          notchText: 'text-[#4B190E]',
          cornerStroke: '#FFF5B8',
        }
      : rank === 2
      ? {
          outerBorder: 'from-[#FFEAD9] via-[#CD8A64] to-[#7D4124]',
          innerBg: 'from-[#FBE7D9] via-[#E2AA8A] to-[#CF9270]',
          notchBg: 'from-[#FFF0E5] via-[#E7B395] to-[#C98865]',
          notchBorder: 'border-[#8D4B2C]/60',
          notchText: 'text-[#4B1812]',
          cornerStroke: '#FFE8D6',
        }
      : rank === 3
      ? {
          outerBorder: 'from-[#FCEBFF] via-[#C675D7] to-[#762E88]',
          innerBg: 'from-[#FAE5FD] via-[#DD96E9] to-[#CA7FD9]',
          notchBg: 'from-[#FDF0FF] via-[#E6A6F1] to-[#C674D6]',
          notchBorder: 'border-[#823694]/60',
          notchText: 'text-[#491335]',
          cornerStroke: '#FCE8FF',
        }
      : {
          outerBorder: 'from-[#FFECF3] via-[#DF83AA] to-[#8C3258]',
          innerBg: 'from-[#FDE7F0] via-[#EF9FC0] to-[#E288AD]',
          notchBg: 'from-[#FFF0F6] via-[#F4B1CD] to-[#DC7EA5]',
          notchBorder: 'border-[#94395F]/60',
          notchText: 'text-[#4B1427]',
          cornerStroke: '#FFEBF3',
        };

  return (
    <div
      onClick={onSelectCard}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelectCard();
        }
      }}
      className={`relative w-full rounded-[20px] p-[3px] bg-gradient-to-b ${theme.outerBorder} shadow-[0_6px_16px_rgba(136,39,69,0.22)] cursor-pointer active:scale-[0.99] transition-transform select-none`}
    >
      {/* Inner Satin Metallic Card Surface */}
      <div
        className={`relative w-full rounded-[17px] bg-gradient-to-b ${theme.innerBg} border border-white/65 px-3 pt-6 pb-2.5 overflow-hidden`}
      >
        {/* Subtle Corner Baroque Filigree Flourishes */}
        <svg
          viewBox="0 0 400 130"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full pointer-events-none opacity-65"
        >
          <path
            d="M8 26 Q8 8 28 8 M372 8 Q392 8 392 26 M8 104 Q8 122 28 122 M372 122 Q392 122 392 104"
            fill="none"
            stroke={theme.cornerStroke}
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>

        {/* Top Centered Baroque Ribbon Notch ("top1", "top2", "top3", "top4"...) */}
        <div
          className={`absolute top-0 left-1/2 -translate-x-1/2 w-[48%] h-[23px] rounded-b-2xl bg-gradient-to-b ${theme.notchBg} border-x border-b ${theme.notchBorder} shadow-sm flex items-center justify-center`}
        >
          <span className={`text-[13.5px] font-black tracking-tight leading-none ${theme.notchText}`}>
            {`top${rank}`}
          </span>
        </div>

        {/* 3-Column Couple Row: Partner A | Winged Pink ECG Heartbeat + Score | Partner B */}
        <div className="relative z-10 grid grid-cols-[90px_1fr_90px] items-center gap-1 pt-0.5">
          {/* Left Partner A */}
          <div className="flex flex-col items-center min-w-0">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (couple) {
                  onOpenPartnerProfile(
                    couple.uidA,
                    couple.nameA,
                    couple.avatarA,
                    couple.linkedRoomId
                  );
                } else {
                  onSelectCard();
                }
              }}
              className="relative w-[78px] h-[78px] flex items-center justify-center focus:outline-none active:scale-95 transition-transform"
            >
              <div className="w-[69%] h-[69%] rounded-full overflow-hidden bg-[#9F324C] flex items-center justify-center">
                {couple ? (
                  <img
                    src={couple.avatarA}
                    alt={couple.nameA}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-white text-xl font-normal leading-none">+</span>
                )}
              </div>
              <img
                src="/assets/cp_ranking/cp_rose_ring.webp"
                alt=""
                decoding="sync"
                className="absolute inset-0 w-full h-full object-contain pointer-events-none"
              />
            </button>

            <div className="mt-0.5 w-full flex items-center justify-center gap-1 px-0.5">
              <IndiaFlagIcon />
              <span className="text-[11px] font-bold text-white drop-shadow-[0_1px_2px_rgba(92,28,16,0.75)] truncate">
                {couple ? couple.nameA : 'Bind CP'}
              </span>
            </div>
          </div>

          {/* Center Winged Pink 3D Heart + ECG Pulse + Live Score */}
          <WingedPinkHeartbeatCenterpiece
            scoreText={couple ? formatCpFerrisScore(couple.cpPoints) : '0'}
          />

          {/* Right Partner B */}
          <div className="flex flex-col items-center min-w-0">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (couple) {
                  onOpenPartnerProfile(
                    couple.uidB,
                    couple.nameB,
                    couple.avatarB,
                    couple.linkedRoomId
                  );
                } else {
                  onSelectCard();
                }
              }}
              className="relative w-[78px] h-[78px] flex items-center justify-center focus:outline-none active:scale-95 transition-transform"
            >
              <div className="w-[69%] h-[69%] rounded-full overflow-hidden bg-[#9F324C] flex items-center justify-center">
                {couple ? (
                  <img
                    src={couple.avatarB}
                    alt={couple.nameB}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-white text-xl font-normal leading-none">+</span>
                )}
              </div>
              <img
                src="/assets/cp_ranking/cp_rose_ring.webp"
                alt=""
                decoding="sync"
                className="absolute inset-0 w-full h-full object-contain pointer-events-none"
              />
            </button>

            <div className="mt-0.5 w-full flex items-center justify-center gap-1 px-0.5">
              <IndiaFlagIcon />
              <span className="text-[11px] font-bold text-white drop-shadow-[0_1px_2px_rgba(92,28,16,0.75)] truncate">
                {couple ? couple.nameB : 'Partner'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const CpRankingModal: React.FC<CpRankingModalProps> = ({
  userProfile,
  onSpendCoins,
  onOpenRoomById,
  onOpenUserProfileHomepage,
  onClose,
}) => {
  const [relationMode, setRelationMode] = useState<RelationMode>('cp');
  const [subTab, setSubTab] = useState<SubViewTab>('rank');
  const [region, setRegion] = useState<RegionScope>('Local');
  const [isRegionMenuOpen, setIsRegionMenuOpen] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);
  const [countdownParts, setCountdownParts] = useState(() => getLiveCpWeeklyCountdownParts());

  const [selectedCouple, setSelectedCouple] = useState<{
    entry: RealCpRankingEntry;
    rank: number;
  } | null>(null);
  const [isBindModalOpen, setIsBindModalOpen] = useState(false);
  const [customFriendName, setCustomFriendName] = useState('');
  const [customFriendUid, setCustomFriendUid] = useState('');
  const [customDeclaration, setCustomDeclaration] = useState('');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Real-time ranking & profile updates + 1-second live IST weekly countdown
  useEffect(() => {
    const onUpdate = () => setRefreshTick((t) => t + 1);
    window.addEventListener('waki-ranking-updated', onUpdate);
    window.addEventListener('waki-user-profiles-updated', onUpdate);

    const timer = window.setInterval(() => {
      setCountdownParts(getLiveCpWeeklyCountdownParts());
    }, 1000);

    return () => {
      window.removeEventListener('waki-ranking-updated', onUpdate);
      window.removeEventListener('waki-user-profiles-updated', onUpdate);
      window.clearInterval(timer);
    };
  }, []);

  void refreshTick;

  const activeUser = userProfile || loadGlobalCurrentUser();
  const selfUid = activeUser.uid || '10176759';

  // 100% Real Bound Couples / BestFriends List (Top 20, strictly zero fake seeded entries)
  const rankedList = useMemo(() => {
    const base =
      relationMode === 'bestfriend'
        ? getLiveBestFriendRankings(activeUser)
        : getLiveCpRankings(activeUser);

    if (region === 'Global') {
      return base;
    }
    return base.filter((c) => (c.countryA || 'IN') === 'IN' || c.isCurrentUserCouple);
  }, [relationMode, region, activeUser, refreshTick]);

  // 100% Real Last Week TOP 1–3 Couples / BestFriends
  const lastWeekTop3 = useMemo(
    () => getLiveLastWeekCpTop3(relationMode, activeUser),
    [relationMode, activeUser, refreshTick]
  );

  // Real registered app profiles for binding
  const realBindableProfiles = useMemo(
    () => getRealBindableUserProfiles(selfUid),
    [selfUid, refreshTick, isBindModalOpen]
  );

  const myCoupleIndex = rankedList.findIndex(
    (c) => c.isCurrentUserCouple || c.uidA === selfUid || c.uidB === selfUid
  );
  const myCouple = myCoupleIndex >= 0 ? rankedList[myCoupleIndex] : null;
  const myRankNumber = myCoupleIndex >= 0 ? myCoupleIndex + 1 : null;

  const myDisplayPartner = useMemo(() => {
    if (!myCouple) return null;
    const iAmA = myCouple.uidA === selfUid || myCouple.uidB !== selfUid;
    return {
      uid: iAmA ? myCouple.uidB : myCouple.uidA,
      name: iAmA ? myCouple.nameB : myCouple.nameA,
      avatar: iAmA ? myCouple.avatarB : myCouple.avatarA,
    };
  }, [myCouple, selfUid]);

  // Build "This week" visible card slots: all real ranked pairs (up to 20), minimum 4 slots (top1..top4) matching cp_ref_2.jpg
  const thisWeekSlotsCount = Math.min(20, Math.max(4, rankedList.length));

  const triggerToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 2400);
  };

  const handleBindRealPartner = (candidate: {
    uid: string;
    name: string;
    avatar: string;
    activeRoomId?: string | null;
  }) => {
    const ringCost = 5200;
    const paid = onSpendCoins(ringCost);
    const initialCoins = paid ? ringCost : 0;

    bindRealCpPartnerForUser(
      activeUser,
      candidate,
      initialCoins,
      relationMode,
      customDeclaration
    );
    playUIClick('reward');
    setIsBindModalOpen(false);
    setCustomFriendName('');
    setCustomFriendUid('');
    setCustomDeclaration('');
    setRefreshTick((t) => t + 1);
    triggerToast(
      paid
        ? `💍 Bound ${relationMode === 'cp' ? 'CP' : 'BestFriend'} with ${candidate.name} (+${ringCost.toLocaleString()} pts)!`
        : `💖 Bound ${relationMode === 'cp' ? 'CP' : 'BestFriend'} with ${candidate.name}! Send gifts to climb TOP 1!`
    );
  };

  const handleBindCustomFriend = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = customFriendName.trim();
    if (!trimmedName) {
      triggerToast('Enter your partner nickname to bind');
      return;
    }
    const cleanUid =
      customFriendUid.trim().replace(/[^0-9A-Za-z]/g, '') ||
      String(1000000 + (Date.now() % 8999999));

    const matchedExisting = realBindableProfiles.find(
      (p) =>
        p.uid === cleanUid || p.name.trim().toLowerCase() === trimmedName.toLowerCase()
    );

    handleBindRealPartner({
      uid: matchedExisting?.uid || cleanUid,
      name: matchedExisting?.name || trimmedName,
      avatar: matchedExisting?.avatar || activeUser.avatar || ASSETS.SHEHZADA_AVATAR,
      activeRoomId: matchedExisting?.activeRoomId || null,
    });
  };

  const handleUnbindCurrentPartner = () => {
    unbindRealCpPartnerForUser(activeUser, relationMode);
    playUIClick('toggle');
    setSelectedCouple(null);
    setRefreshTick((t) => t + 1);
    triggerToast(`Unbound ${relationMode === 'cp' ? 'CP' : 'BestFriend'} partner`);
  };

  const handleSendSweetGift = (
    targetEntry: RealCpRankingEntry,
    gift: (typeof SWEET_GIFTS)[number]
  ) => {
    const ok = onSpendCoins(gift.cost);
    if (!ok) {
      triggerToast(`Not enough coins (${gift.cost.toLocaleString()} needed)`);
      return;
    }
    playUIClick('reward');
    const updatedList = boostRealCpEntry(targetEntry.id, gift.cost, relationMode);
    const refreshed = updatedList.find((c) => c.id === targetEntry.id);
    const refreshedIdx = updatedList.findIndex((c) => c.id === targetEntry.id);
    if (refreshed) {
      setSelectedCouple({ entry: refreshed, rank: refreshedIdx + 1 });
    }
    setRefreshTick((t) => t + 1);
    triggerToast(
      `${gift.icon} Sent ${gift.name}! +${formatCpFerrisScore(gift.cost)} Real Intimacy`
    );
  };

  const openPartnerProfile = (uid: string, name: string, avatar: string, roomId?: string) => {
    if (!onOpenUserProfileHomepage) return;
    playUIClick('card');
    onOpenUserProfileHomepage({
      uid,
      name,
      avatar,
      activeRoomId: roomId,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75">
      <div className="relative app-viewport-shell flex flex-col overflow-hidden bg-[#F8CCD8] select-none shadow-2xl">
        {/* Toast Notification */}
        {toastMsg && (
          <div className="absolute top-14 left-1/2 -translate-x-1/2 z-50 px-4 py-1.5 rounded-full bg-[#4A1228]/95 border border-[#FFD54F]/70 text-[#FFE8A3] text-xs font-extrabold shadow-lg whitespace-nowrap pointer-events-none">
            {toastMsg}
          </div>
        )}

        {/* ================= SCROLLABLE ROMANTIC STAGE + LAST WEEK TOP 1-3 + THIS WEEK ================= */}
        <div className="relative flex-1 min-h-0 w-full overflow-y-auto overscroll-y-contain overflow-x-hidden bg-gradient-to-b from-[#D59AA8] via-[#F7C9D6] to-[#FAD3DE]">
          {/* STICKY TOP NAVIGATION HEADER (< | CP | BestFriend | Local v) */}
          <div className="sticky top-0 z-40 w-full min-h-14 h-auto pt-[max(6px,env(safe-area-inset-top))] pb-1 -mb-14 px-2 flex items-center justify-between bg-gradient-to-b from-[#C88493]/85 via-[#DF9EAE]/55 to-transparent backdrop-blur-[2px]">
            {/* Back Button */}
            <button
              type="button"
              onClick={() => {
                playUIClick('close');
                onClose();
              }}
              aria-label="Back"
              className="w-11 h-11 flex items-center justify-center text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.45)] active:scale-90 transition-transform focus:outline-none"
            >
              <svg
                viewBox="0 0 24 24"
                className="w-7 h-7 stroke-current fill-none"
                strokeWidth={2.6}
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M15 18l-6-6 6-6" />
              </svg>
            </button>

            {/* Center Mode Switcher: CP | BestFriend with Ornate Pink-Crystal Rose Plaque */}
            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => {
                  playUIClick('nav');
                  setRelationMode('cp');
                }}
                className="relative w-[110px] h-[50px] flex items-center justify-center focus:outline-none active:scale-95 transition-transform"
              >
                {relationMode === 'cp' && (
                  <img
                    src="/assets/cp_ranking/cp_top_plaque.webp"
                    alt=""
                    decoding="sync"
                    className="absolute inset-0 w-full h-full object-contain pointer-events-none"
                  />
                )}
                <span
                  className={`relative z-10 tracking-tight ${
                    relationMode === 'cp'
                      ? 'text-[17px] font-extrabold text-[#932432] drop-shadow-[0_1px_1px_rgba(255,255,255,0.85)]'
                      : 'text-[16px] font-bold text-[#7D2E38]'
                  }`}
                >
                  CP
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  playUIClick('nav');
                  setRelationMode('bestfriend');
                }}
                className="relative w-[122px] h-[50px] flex items-center justify-center focus:outline-none active:scale-95 transition-transform"
              >
                {relationMode === 'bestfriend' && (
                  <img
                    src="/assets/cp_ranking/cp_top_plaque.webp"
                    alt=""
                    decoding="sync"
                    className="absolute inset-0 w-full h-full object-contain pointer-events-none"
                  />
                )}
                <span
                  className={`relative z-10 tracking-tight ${
                    relationMode === 'bestfriend'
                      ? 'text-[14.5px] font-extrabold text-[#932432] drop-shadow-[0_1px_1px_rgba(255,255,255,0.85)]'
                      : 'text-[16px] font-bold text-[#7D2E38]'
                  }`}
                >
                  BestFriend
                </span>
              </button>
            </div>

            {/* Right Region Selector Pill */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  playUIClick('toggle');
                  setIsRegionMenuOpen((prev) => !prev);
                }}
                className="min-h-[32px] px-2.5 py-1 rounded-full bg-[#4A222D]/70 backdrop-blur-[2px] text-white text-[11.5px] font-semibold flex items-center gap-1 shadow-sm focus:outline-none"
              >
                <span>{region}</span>
                <svg
                  viewBox="0 0 20 20"
                  className={`w-3.5 h-3.5 stroke-current fill-none transition-transform ${
                    isRegionMenuOpen ? 'rotate-180' : ''
                  }`}
                  strokeWidth={2}
                >
                  <path d="M5 7.5l5 5 5-5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>

              {isRegionMenuOpen && (
                <div className="absolute right-0 mt-1 w-24 rounded-xl bg-[#3A1E28]/95 border border-pink-200/30 shadow-lg overflow-hidden z-50">
                  {(['Local', 'Global'] as RegionScope[]).map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => {
                        playUIClick('nav');
                        setRegion(opt);
                        setIsRegionMenuOpen(false);
                      }}
                      className={`block w-full px-3.5 py-1.5 text-left text-xs font-bold ${
                        region === opt
                          ? 'bg-pink-500/30 text-[#FFE082]'
                          : 'text-white/90 hover:bg-white/10'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* ================= 1. TOP ROYAL PALACE & SLOW-MOTION FERRIS WHEEL ("JHULA") STAGE ================= */}
          <div className="relative w-full aspect-[1080/1740] overflow-hidden">
            {/* Layer 1: Stationary Royal Pink Marble Palace + Golden A-Frame Stand + Foreground Crystal Roses */}
            <img
              src="/assets/cp_ranking/cp_palace_stage_bg.webp"
              alt="CP Royal Palace Stage"
              decoding="sync"
              loading="eager"
              className="w-full h-full object-cover block pointer-events-none"
            />

            {/* Layer 2: Slow-Motion Rotating Golden Ferris Wheel ("Jhula") + 5 Upright Orbiting Gondolas */}
            <div className="absolute left-1/2 top-[44.5%] w-[86%] aspect-square -translate-x-1/2 -translate-y-1/2 z-10">
              {/* 2A: Slow-Motion 360° Spinning 24k Gold Filigree & Sapphire-Diamond Wheel Rim + Spokes */}
              <img
                src="/assets/cp_ranking/cp_wheel_rim_spokes.webp"
                alt=""
                decoding="sync"
                loading="eager"
                className="w-full h-full object-contain pointer-events-none cp-ferris-wheel-spin drop-shadow-[0_8px_18px_rgba(120,53,15,0.28)]"
              />

              {/* 2B: Stationary Central Faceted Pink-Crystal Heart Axle Hub */}
              <div className="absolute left-1/2 top-1/2 w-[25%] aspect-square z-20 pointer-events-none cp-heart-hub-gleam">
                <div className="w-full h-full rounded-full p-1 bg-gradient-to-b from-[#FFFDF2]/90 via-[#FDE68A]/80 to-[#F59E0B]/80 shadow-[0_0_20px_rgba(255,182,213,0.85)] flex items-center justify-center">
                  <img
                    src="/assets/cp_ranking/cp_countdown_heart.webp"
                    alt=""
                    decoding="sync"
                    className="w-full h-full object-contain drop-shadow-[0_2px_6px_rgba(136,19,55,0.45)]"
                  />
                </div>
              </div>

              {/* 2C: 5 Phase-Locked Upright Orbiting Pearl Couple Gondolas (TOP1 .. TOP5) */}
              {subTab === 'rank' && (
                <div className="absolute inset-0 z-30 pointer-events-none cp-ferris-wheel-spin">
                  {ORBITING_GONDOLA_ANCHORS.map((slot) => {
                    const couple = rankedList[slot.rank - 1];
                    return (
                      <div
                        key={slot.rank}
                        className={`absolute ${slot.posClass} -translate-x-1/2 -translate-y-1/2 pointer-events-auto`}
                      >
                        <div className="cp-ferris-cabin-upright">
                          <OrbitingPearlGondola
                            rank={slot.rank}
                            couple={couple}
                            onSelect={() => {
                              playUIClick('card');
                              if (couple) {
                                setSelectedCouple({ entry: couple, rank: slot.rank });
                              } else {
                                setIsBindModalOpen(true);
                              }
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Layer 3: SQUARE SUB-VIEW OVERLAY (Real Bound Pairs & Sweet Declarations Only) */}
            {subTab === 'square' && (
              <div className="absolute inset-x-3 top-[12.5%] bottom-[11.5%] z-30 rounded-3xl bg-[#49152B]/84 backdrop-blur-md border border-pink-200/40 p-3.5 flex flex-col overflow-hidden shadow-2xl">
                <div className="flex items-center justify-between pb-2.5 border-b border-pink-200/20 shrink-0">
                  <div>
                    <h3 className="text-xs font-black text-[#FFE6EE] tracking-wide">
                      💞 {relationMode === 'cp' ? 'CP Sweetheart Square' : 'BestFriend Honour Square'}
                    </h3>
                    <p className="text-[10px] text-pink-200/80">
                      Real bound couples &amp; live intimacy blessings
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      playUIClick('card');
                      setIsBindModalOpen(true);
                    }}
                    className="min-h-[34px] px-3 py-1 rounded-xl bg-gradient-to-r from-[#FF7EB3] to-[#FF4D88] text-white text-[11px] font-black shadow-sm active:scale-95 transition-transform"
                  >
                    + Bind Now
                  </button>
                </div>

                {rankedList.length === 0 ? (
                  <div className="flex-1 flex flex-col items-center justify-center text-center px-4 gap-3">
                    <div className="w-16 h-16 rounded-full bg-white/10 border border-pink-200/30 flex items-center justify-center text-3xl">
                      💍
                    </div>
                    <div className="space-y-1">
                      <p className="text-xs font-extrabold text-white">
                        No {relationMode === 'cp' ? 'CP Couples' : 'BestFriend Pairs'} bound yet
                      </p>
                      <p className="text-[11px] text-pink-200/80 leading-relaxed">
                        Bind with a real partner and send gifts in party rooms to claim TOP 1 on the
                        Golden Ferris Wheel!
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsBindModalOpen(true)}
                      className="min-h-[40px] px-5 py-2 rounded-xl bg-gradient-to-r from-[#FFE082] to-[#F59E0B] text-[#451A03] text-xs font-black shadow-md active:scale-95 transition-transform"
                    >
                      Bind Real Partner +
                    </button>
                  </div>
                ) : (
                  <div className="flex-1 overflow-y-auto pt-2.5 space-y-2.5 pr-0.5">
                    {rankedList.map((pair, idx) => (
                      <button
                        key={pair.id}
                        type="button"
                        onClick={() => {
                          playUIClick('card');
                          setSelectedCouple({ entry: pair, rank: idx + 1 });
                        }}
                        className="w-full text-left rounded-2xl bg-gradient-to-r from-white/15 via-pink-300/15 to-amber-200/15 border border-pink-200/30 p-2.5 hover:bg-white/20 transition-colors"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="w-6 h-6 rounded-full bg-gradient-to-b from-[#FFE082] to-[#F59E0B] text-[#4A1C07] text-[10.5px] font-black flex items-center justify-center shrink-0">
                              #{idx + 1}
                            </span>
                            <div className="flex items-center -space-x-2 shrink-0">
                              <img
                                src={pair.avatarA}
                                alt={pair.nameA}
                                referrerPolicy="no-referrer"
                                className="w-9 h-9 rounded-full object-cover border-2 border-[#FFD54F]"
                              />
                              <img
                                src={pair.avatarB}
                                alt={pair.nameB}
                                referrerPolicy="no-referrer"
                                className="w-9 h-9 rounded-full object-cover border-2 border-[#FF80AB]"
                              />
                            </div>
                            <div className="min-w-0">
                              <div className="text-[11.5px] font-extrabold text-white truncate">
                                {pair.nameA} &amp; {pair.nameB}
                              </div>
                              <div className="text-[10px] text-pink-200/90 truncate">
                                {pair.sweetDeclaration}
                              </div>
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <div className="text-[11px] font-black text-[#FFE082] tabular-nums">
                              💗 {formatCpFerrisScore(pair.cpPoints)}
                            </div>
                            <div className="text-[9.5px] text-pink-200/80 font-semibold">
                              Lv.{pair.cpLevel}
                            </div>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Layer 3B: REWARD SUB-VIEW OVERLAY */}
            {subTab === 'reward' && (
              <div className="absolute inset-x-3 top-[12.5%] bottom-[11.5%] z-30 rounded-3xl bg-[#49152B]/86 backdrop-blur-md border border-amber-200/45 p-3.5 flex flex-col overflow-hidden shadow-2xl">
                <div className="pb-2 border-b border-amber-200/25 shrink-0">
                  <h3 className="text-xs font-black text-[#FFE082] tracking-wide">
                    🏆 Weekly {relationMode === 'cp' ? 'CP' : 'BestFriend'} Ranking Rewards
                  </h3>
                  <p className="text-[10px] text-pink-100/85">
                    Send gifts in live rooms or boost your bound partner to win weekly honours
                  </p>
                </div>

                <div className="flex-1 overflow-y-auto pt-2.5 space-y-2.5">
                  {CP_WEEKLY_REWARDS.map((tier) => (
                    <div
                      key={tier.rankLabel}
                      className="rounded-2xl bg-gradient-to-br from-amber-300/20 via-pink-400/15 to-purple-900/30 border border-amber-200/35 p-3 space-y-1.5"
                    >
                      <div className="flex items-center gap-1.5 text-xs font-black text-[#FFE082]">
                        <span>{tier.badge}</span>
                        <span>{tier.rankLabel}</span>
                      </div>
                      <ul className="space-y-1 text-[11px] text-white/95 leading-snug">
                        {tier.perks.map((perk) => (
                          <li key={perk} className="flex items-start gap-1.5">
                            <span className="text-pink-300 shrink-0">✦</span>
                            <span>{perk}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Layer 4: 3 Baroque Sub-Tab Plaques at Bottom of Ferris Stage: Square | Rank | Reward */}
            <div className="absolute inset-x-1.5 bottom-1.5 h-[58px] z-30 grid grid-cols-3 gap-1">
              {(
                [
                  { id: 'square' as SubViewTab, label: 'Square' },
                  { id: 'rank' as SubViewTab, label: 'Rank' },
                  { id: 'reward' as SubViewTab, label: 'Reward' },
                ] as const
              ).map((btn) => {
                const isActive = subTab === btn.id;
                return (
                  <button
                    key={btn.id}
                    type="button"
                    onClick={() => {
                      playUIClick('nav');
                      setSubTab(btn.id);
                    }}
                    aria-pressed={isActive}
                    className="relative w-full h-full flex items-center justify-center focus:outline-none active:scale-95 transition-transform"
                  >
                    <img
                      src={
                        isActive
                          ? '/assets/cp_ranking/cp_btn_gold.webp'
                          : '/assets/cp_ranking/cp_btn_silver.webp'
                      }
                      alt=""
                      decoding="sync"
                      className="absolute inset-0 w-full h-full object-contain pointer-events-none"
                    />
                    <span
                      className={`relative z-10 mt-1 text-[15px] font-extrabold tracking-wide ${
                        isActive
                          ? 'text-white drop-shadow-[0_1px_3px_rgba(146,64,14,0.95)]'
                          : 'text-white drop-shadow-[0_1px_3px_rgba(100,75,65,0.85)]'
                      }`}
                    >
                      {btn.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* ================= 2. RANK SCROLL SECTIONS: LAST WEEK TOP 1-3 + COUNTDOWN + THIS WEEK ================= */}
          {subTab === 'rank' && (
            <div className="relative w-full bg-gradient-to-b from-[#F9CED9] via-[#FAD5E0] to-[#F8C4D3] pt-3 pb-[max(28px,env(safe-area-inset-bottom))] px-2.5 space-y-5 overflow-hidden">
              {/* Soft Romantic Glowing Translucent Pink Crystal Heart Backdrop Behind TOP1 */}
              <svg
                viewBox="0 0 400 360"
                className="absolute top-12 left-1/2 -translate-x-1/2 w-[96%] pointer-events-none opacity-45"
              >
                <defs>
                  <radialGradient id="cpSoftBgHeartAura" cx="50%" cy="45%" r="55%">
                    <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.9" />
                    <stop offset="55%" stopColor="#F9A8D4" stopOpacity="0.55" />
                    <stop offset="100%" stopColor="#F472B6" stopOpacity="0" />
                  </radialGradient>
                </defs>
                <path
                  d="M200 332 C190 332 24 228 24 108 C24 48 72 14 128 14 C164 14 188 34 200 54 C212 34 236 14 272 14 C328 14 376 48 376 108 C376 228 210 332 200 332 Z"
                  fill="url(#cpSoftBgHeartAura)"
                  stroke="#FFFFFF"
                  strokeWidth="2"
                  strokeOpacity="0.6"
                />
              </svg>

              {/* -------- SECTION A (cp_ref_1.jpg): Last week TOP 1-3 -------- */}
              <div className="relative z-10 space-y-2">
                {/* Golden Baroque Section Header Plaque: "Last week TOP 1-3" */}
                <div className="relative w-[68%] max-w-[276px] mx-auto aspect-[640/210] flex items-center justify-center">
                  <img
                    src="/assets/cp_ranking/cp_section_plaque.webp"
                    alt=""
                    decoding="sync"
                    loading="eager"
                    className="absolute inset-0 w-full h-full object-contain pointer-events-none drop-shadow-[0_4px_8px_rgba(146,64,14,0.28)]"
                  />
                  <span className="relative z-10 text-[15px] font-extrabold text-white tracking-tight drop-shadow-[0_1.5px_2px_rgba(110,44,8,0.92)]">
                    Last week TOP 1-3
                  </span>
                </div>

                {/* TOP 1 Center Hero Golden Angel-Winged Couple Emblem */}
                <div className="w-[92%] mx-auto">
                  <WingedCouplePodiumEmblem
                    rank={1}
                    large
                    couple={lastWeekTop3[0]}
                    onSelect={() => {
                      playUIClick('card');
                      if (lastWeekTop3[0]) {
                        setSelectedCouple({ entry: lastWeekTop3[0], rank: 1 });
                      } else {
                        setIsBindModalOpen(true);
                      }
                    }}
                  />
                </div>

                {/* TOP 2 & TOP 3 Side-by-Side Golden Angel-Winged Couple Emblems */}
                <div className="grid grid-cols-2 gap-1 pt-1">
                  <WingedCouplePodiumEmblem
                    rank={2}
                    couple={lastWeekTop3[1]}
                    onSelect={() => {
                      playUIClick('card');
                      if (lastWeekTop3[1]) {
                        setSelectedCouple({ entry: lastWeekTop3[1], rank: 2 });
                      } else {
                        setIsBindModalOpen(true);
                      }
                    }}
                  />
                  <WingedCouplePodiumEmblem
                    rank={3}
                    couple={lastWeekTop3[2]}
                    onSelect={() => {
                      playUIClick('card');
                      if (lastWeekTop3[2]) {
                        setSelectedCouple({ entry: lastWeekTop3[2], rank: 3 });
                      } else {
                        setIsBindModalOpen(true);
                      }
                    }}
                  />
                </div>
              </div>

              {/* -------- SECTION B (cp_ref_2.jpg): 4 Pink Crystal Heart Countdown + This week -------- */}
              <div className="relative z-10 pt-2 space-y-3.5">
                {/* 4 Faceted Pink-Diamond Hearts Live Countdown (DD : HH : MM : SS) */}
                <div className="flex items-center justify-center gap-1.5 px-2">
                  {[
                    { key: 'days', val: countdownParts.days },
                    { key: 'hours', val: countdownParts.hours },
                    { key: 'mins', val: countdownParts.mins },
                    { key: 'secs', val: countdownParts.secs },
                  ].map((unit, idx) => (
                    <React.Fragment key={unit.key}>
                      <div className="relative w-[68px] h-[64px] flex items-center justify-center shrink-0">
                        <img
                          src="/assets/cp_ranking/cp_countdown_heart.webp"
                          alt=""
                          decoding="sync"
                          loading="eager"
                          className="absolute inset-0 w-full h-full object-contain pointer-events-none drop-shadow-[0_3px_6px_rgba(157,23,77,0.28)]"
                        />
                        <span className="relative z-10 -mt-1 text-[20px] font-black text-[#9B1B47] tabular-nums tracking-tight drop-shadow-[0_1px_1px_rgba(255,255,255,0.9)]">
                          {unit.val}
                        </span>
                      </div>
                      {idx < 3 && (
                        <div className="flex flex-col items-center justify-center gap-1.5 px-0.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#9D174D]" />
                          <span className="w-1.5 h-1.5 rounded-full bg-[#9D174D]" />
                        </div>
                      )}
                    </React.Fragment>
                  ))}
                </div>

                {/* Golden Baroque Section Header Plaque: "This week" */}
                <div className="relative w-[64%] max-w-[260px] mx-auto aspect-[640/210] flex items-center justify-center">
                  <img
                    src="/assets/cp_ranking/cp_section_plaque.webp"
                    alt=""
                    decoding="sync"
                    loading="eager"
                    className="absolute inset-0 w-full h-full object-contain pointer-events-none drop-shadow-[0_4px_8px_rgba(146,64,14,0.28)]"
                  />
                  <span className="relative z-10 text-[16px] font-extrabold text-white tracking-tight drop-shadow-[0_1.5px_2px_rgba(110,44,8,0.92)]">
                    This week
                  </span>
                </div>

                {/* Ranked Baroque Couple Cards List (top1 Gold, top2 Bronze, top3 Purple, top4+ Pink) */}
                <div className="space-y-3 pt-0.5">
                  {Array.from({ length: thisWeekSlotsCount }, (_, idx) => {
                    const rankNum = idx + 1;
                    const pair = rankedList[idx];
                    return (
                      <ThisWeekBaroqueCoupleCard
                        key={pair ? pair.id : `vacant-this-week-${rankNum}`}
                        rank={rankNum}
                        couple={pair}
                        onSelectCard={() => {
                          playUIClick('card');
                          if (pair) {
                            setSelectedCouple({ entry: pair, rank: rankNum });
                          } else {
                            setIsBindModalOpen(true);
                          }
                        }}
                        onOpenPartnerProfile={openPartnerProfile}
                      />
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ================= STICKY BOTTOM GOLDEN ROSE-VINE USER CP STATUS DOCK ================= */}
        <div className="relative w-full aspect-[1080/372] shrink-0 bg-[#EFC977] z-30 shadow-[0_-4px_16px_rgba(120,53,15,0.22)]">
          {/* Layer 1A: Current Real User Avatar Inside Left Golden Rose-Vine Ring */}
          <button
            type="button"
            onClick={() => {
              if (onOpenUserProfileHomepage) {
                onOpenUserProfileHomepage({
                  uid: activeUser.uid,
                  name: activeUser.nickname,
                  avatar: activeUser.avatar,
                });
              }
            }}
            aria-label="Your profile"
            className="absolute left-[19.35%] top-[56.72%] w-[14.9%] aspect-square -translate-x-1/2 -translate-y-1/2 rounded-full overflow-hidden bg-[#2D1418] z-10 focus:outline-none"
          >
            <img
              src={activeUser.avatar || ASSETS.SHEHZADA_AVATAR}
              alt={activeUser.nickname}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </button>

          {/* Layer 1B: Right Partner Slot Inside Right Golden Rose-Vine Ring ("+" Burgundy Circle or Real Bound Partner) */}
          <button
            type="button"
            onClick={() => {
              playUIClick('card');
              if (myCouple && myRankNumber) {
                setSelectedCouple({ entry: myCouple, rank: myRankNumber });
              } else {
                setIsBindModalOpen(true);
              }
            }}
            aria-label={myDisplayPartner ? `Bound with ${myDisplayPartner.name}` : 'Bind CP Partner'}
            className="absolute left-[80.65%] top-[56.72%] w-[14.9%] aspect-square -translate-x-1/2 -translate-y-1/2 rounded-full overflow-hidden bg-[#AF374E] flex items-center justify-center z-10 focus:outline-none"
          >
            {myDisplayPartner ? (
              <img
                src={myDisplayPartner.avatar}
                alt={myDisplayPartner.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="text-white text-[28px] font-normal leading-none select-none">
                +
              </span>
            )}
          </button>

          {/* Layer 2: Genuine 1:1 Golden Ribbon + Rose-Vine Rings + Winged Pink Heartbeat Dock Artwork */}
          <img
            src="/assets/cp_ranking/cp_bottom_dock.webp"
            alt=""
            decoding="sync"
            loading="eager"
            className="relative z-20 w-full h-full object-cover block pointer-events-none"
          />

          {/* Layer 3A: Top Golden Ribbon Status ("Not on the list" or Live Real Rank) */}
          <div className="absolute inset-x-0 top-[8.2%] z-30 flex items-center justify-center pointer-events-none">
            <span className="text-[12.5px] font-extrabold text-[#471808] tracking-tight">
              {myRankNumber ? `TOP ${myRankNumber} on the list` : 'Not on the list'}
            </span>
          </div>

          {/* Layer 3B: Clickable Hit Zone over Right "+" / Partner Circle */}
          <button
            type="button"
            onClick={() => {
              playUIClick('card');
              if (myCouple && myRankNumber) {
                setSelectedCouple({ entry: myCouple, rank: myRankNumber });
              } else {
                setIsBindModalOpen(true);
              }
            }}
            aria-label="Bind or view partner"
            className="absolute left-[80.65%] top-[56.72%] w-[17%] aspect-square -translate-x-1/2 -translate-y-1/2 rounded-full z-30 focus:outline-none active:scale-95 transition-transform"
          />

          {/* Layer 3C: Center Real Intimacy Score Below Pink Winged Heart */}
          <div className="absolute left-1/2 top-[83.5%] -translate-x-1/2 -translate-y-1/2 z-30 pointer-events-none">
            <span className="text-[15px] font-extrabold text-white drop-shadow-[0_1px_2px_rgba(120,53,15,0.65)] tabular-nums">
              {myCouple ? formatCpFerrisScore(myCouple.cpPoints) : '0'}
            </span>
          </div>

          {/* Layer 3D: Left Current Real User Flag + Truncated Name */}
          <div className="absolute left-[19.35%] top-[90.8%] -translate-x-1/2 -translate-y-1/2 w-[28%] z-30 flex items-center justify-center gap-1 pointer-events-none">
            <IndiaFlagIcon />
            <span className="text-[11px] font-bold text-white drop-shadow-[0_1px_2px_rgba(120,53,15,0.75)] truncate">
              {activeUser.nickname || '🖤SHEHZADA'}
            </span>
          </div>

          {/* Layer 3E: Right "Bind with ..." or Real Bound Partner Name */}
          <button
            type="button"
            onClick={() => {
              playUIClick('card');
              setIsBindModalOpen(true);
            }}
            className="absolute left-[80.65%] top-[90.8%] -translate-x-1/2 -translate-y-1/2 w-[28%] z-30 flex items-center justify-center gap-1 focus:outline-none"
          >
            {myDisplayPartner && <IndiaFlagIcon />}
            <span className="text-[11px] font-bold text-white drop-shadow-[0_1px_2px_rgba(120,53,15,0.75)] truncate">
              {myDisplayPartner ? myDisplayPartner.name : 'Bind with ...'}
            </span>
          </button>
        </div>

        {/* ================= COUPLE DETAIL & REAL SWEET GIFT BOOST SHEET ================= */}
        {selectedCouple && (
          <div
            className="absolute inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-[2px]"
            onClick={() => setSelectedCouple(null)}
          >
            <div
              className="w-full rounded-t-3xl bg-gradient-to-b from-[#6B1D3A] via-[#471126] to-[#2B0917] border-t border-pink-200/40 p-4 space-y-3.5 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-[#FFE082] tracking-wide">
                  🎡 TOP {selectedCouple.rank}{' '}
                  {relationMode === 'cp' ? 'CP Couple' : 'BestFriend Pair'} · Lv.
                  {selectedCouple.entry.cpLevel}
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedCouple(null)}
                  className="w-8 h-8 rounded-full bg-white/15 text-white text-xs font-bold flex items-center justify-center"
                >
                  ✕
                </button>
              </div>

              {/* Couple Avatars & Names */}
              <div className="flex items-center justify-around py-2.5 rounded-2xl bg-white/10 border border-pink-200/25">
                <button
                  type="button"
                  onClick={() => {
                    const c = selectedCouple.entry;
                    setSelectedCouple(null);
                    openPartnerProfile(c.uidA, c.nameA, c.avatarA, c.linkedRoomId);
                  }}
                  className="flex flex-col items-center gap-1 max-w-[120px]"
                >
                  <img
                    src={selectedCouple.entry.avatarA}
                    alt={selectedCouple.entry.nameA}
                    referrerPolicy="no-referrer"
                    className="w-14 h-14 rounded-full object-cover border-2 border-[#FFD54F] shadow-md"
                  />
                  <span className="text-xs font-extrabold text-white truncate max-w-full">
                    {selectedCouple.entry.nameA}
                  </span>
                </button>

                <div className="flex flex-col items-center">
                  <span className="text-2xl">💖</span>
                  <span className="text-xs font-black text-[#FFE082] tabular-nums">
                    {formatCpFerrisScore(selectedCouple.entry.cpPoints)}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const c = selectedCouple.entry;
                    setSelectedCouple(null);
                    openPartnerProfile(c.uidB, c.nameB, c.avatarB, c.linkedRoomId);
                  }}
                  className="flex flex-col items-center gap-1 max-w-[120px]"
                >
                  <img
                    src={selectedCouple.entry.avatarB}
                    alt={selectedCouple.entry.nameB}
                    referrerPolicy="no-referrer"
                    className="w-14 h-14 rounded-full object-cover border-2 border-[#FF80AB] shadow-md"
                  />
                  <span className="text-xs font-extrabold text-white truncate max-w-full">
                    {selectedCouple.entry.nameB}
                  </span>
                </button>
              </div>

              <p className="text-center text-[11.5px] text-pink-100/90 italic">
                &ldquo;{selectedCouple.entry.sweetDeclaration}&rdquo;
              </p>

              {/* Send Real Sweet CP Gift Row (1:1 Real Coin Cost = Real Intimacy Points) */}
              <div className="grid grid-cols-4 gap-1.5">
                {SWEET_GIFTS.map((gift) => (
                  <button
                    key={gift.id}
                    type="button"
                    onClick={() => handleSendSweetGift(selectedCouple.entry, gift)}
                    className="rounded-xl bg-white/10 hover:bg-white/20 border border-pink-200/30 py-2 px-1 flex flex-col items-center gap-0.5 active:scale-95 transition-transform"
                  >
                    <span className="text-base">{gift.icon}</span>
                    <span className="text-[9.5px] font-extrabold text-white truncate max-w-full">
                      {gift.name}
                    </span>
                    <span className="text-[9.5px] font-bold text-[#FFE082] tabular-nums">
                      🪙 {gift.cost.toLocaleString()}
                    </span>
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                {selectedCouple.entry.linkedRoomId && onOpenRoomById && (
                  <button
                    type="button"
                    onClick={() => {
                      const roomId = selectedCouple.entry.linkedRoomId!;
                      setSelectedCouple(null);
                      onClose();
                      onOpenRoomById(roomId);
                    }}
                    className="flex-1 min-h-[42px] py-2.5 rounded-xl bg-gradient-to-r from-[#FFE082] via-[#FACC15] to-[#F59E0B] text-[#451A03] font-black text-xs shadow-md active:scale-[0.99] transition-transform"
                  >
                    🎙️ Enter Live Party Room
                  </button>
                )}

                {selectedCouple.entry.isCurrentUserCouple && (
                  <button
                    type="button"
                    onClick={handleUnbindCurrentPartner}
                    className="min-h-[42px] px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-pink-200/30 text-pink-200 font-bold text-xs active:scale-95 transition-transform"
                  >
                    Unbind
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ================= BIND REAL CP / BESTFRIEND PARTNER MODAL ================= */}
        {isBindModalOpen && (
          <div
            className="absolute inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-[2px]"
            onClick={() => setIsBindModalOpen(false)}
          >
            <div
              className="w-full max-h-[84%] rounded-t-3xl bg-gradient-to-b from-[#6B1D3A] via-[#451024] to-[#260713] border-t border-pink-200/40 p-4 flex flex-col gap-3 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between shrink-0">
                <div>
                  <h3 className="text-sm font-black text-[#FFE082]">
                    💍 Bind Real {relationMode === 'cp' ? 'CP Sweetheart' : 'BestFriend'} Partner
                  </h3>
                  <p className="text-[10.5px] text-pink-200/85">
                    Bind with a real user or enter Friend ID to appear live on CP Ranking
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsBindModalOpen(false)}
                  className="w-8 h-8 rounded-full bg-white/15 text-white text-xs font-bold flex items-center justify-center"
                >
                  ✕
                </button>
              </div>

              {/* Custom Real Friend UID / Nickname Bind Form */}
              <form
                onSubmit={handleBindCustomFriend}
                className="rounded-2xl bg-white/10 border border-pink-200/25 p-2.5 space-y-2 shrink-0"
              >
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={customFriendName}
                    onChange={(e) => setCustomFriendName(e.target.value)}
                    placeholder="Partner Nickname"
                    className="w-full px-2.5 py-2 rounded-xl bg-black/30 border border-pink-200/25 text-white placeholder-pink-200/50 text-xs focus:outline-none focus:border-[#FFE082]"
                  />
                  <input
                    type="text"
                    value={customFriendUid}
                    onChange={(e) => setCustomFriendUid(e.target.value)}
                    placeholder="Friend ID (Optional)"
                    className="w-full px-2.5 py-2 rounded-xl bg-black/30 border border-pink-200/25 text-white placeholder-pink-200/50 text-xs focus:outline-none focus:border-[#FFE082]"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={customDeclaration}
                    onChange={(e) => setCustomDeclaration(e.target.value)}
                    placeholder="Sweet promise message (Optional)"
                    className="flex-1 px-2.5 py-2 rounded-xl bg-black/30 border border-pink-200/25 text-white placeholder-pink-200/50 text-xs focus:outline-none focus:border-[#FFE082]"
                  />
                  <button
                    type="submit"
                    className="min-h-[36px] px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#FF7EB3] to-[#FF4D88] text-white text-xs font-black shrink-0 active:scale-95 transition-transform"
                  >
                    Bind ID
                  </button>
                </div>
              </form>

              {/* Real Stored App User Profiles List */}
              <div className="flex-1 min-h-0 overflow-y-auto space-y-2 pr-0.5">
                {realBindableProfiles.map((cand: RealBindableProfileOption) => (
                  <div
                    key={cand.uid}
                    className="flex items-center justify-between rounded-2xl bg-white/10 border border-pink-200/25 px-3 py-2"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img
                        src={cand.avatar}
                        alt={cand.name}
                        referrerPolicy="no-referrer"
                        className="w-10 h-10 rounded-full object-cover border border-[#FFD54F]"
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold text-white truncate">
                          {cand.name}
                        </div>
                        <div className="text-[10px] text-pink-200/80 truncate">
                          ID:{cand.uid} · {cand.roleTag}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleBindRealPartner(cand)}
                      className="min-h-[36px] px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-[#FFE082] to-[#F59E0B] text-[#451A03] text-[11px] font-black shrink-0 active:scale-95 transition-transform"
                    >
                      Bind +
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
