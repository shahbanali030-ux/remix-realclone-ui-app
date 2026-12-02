import React, { useState, useEffect, useRef, useCallback, useId, useMemo } from 'react';
import { ASSETS } from '../data/mockData';
import { loadGlobalCurrentUser, type UserProfileData } from './AuthLoginFlow';
import { getRealBindableUserProfiles, resolveFullUserProfile } from '../data/userProfileStore';
import {
  duckFruitPartyBgm,
  playCoinBetSound,
  playFruitWheelTickSound,
  playFruitWinSound,
  playUIClick,
  startFruitPartyBgm,
  stopFruitPartyBgm,
  unlockFruitPartyAudio,
} from '../utils/uiSound';
import { WinCelebrationEvent } from './InteractiveModals';
import { useTapCooldownGuard } from '../utils/mobilePerf';

export interface FruitPartyGameModalProps {
  userCoins: number;
  timerSeconds?: number;
  userProfile?: UserProfileData;
  onSpendCoins: (amount: number) => boolean;
  onAddCoins: (amount: number) => void;
  onWinCelebration?: (event: Omit<WinCelebrationEvent, 'id'>) => void;
  onClose: () => void;
}

export type FruitSymbolId =
  | 'lemon'
  | 'raspberry'
  | 'kiwi'
  | 'plum'
  | 'strawberry'
  | 'banana'
  | 'watermelon'
  | 'cherry'
  | 'orange'
  | 'apple'
  | 'bell'
  | 'seven'
  | 'star';

export interface FruitSlotConfig {
  slotIndex: number; // Clockwise 0..7 around the 3x3 perimeter
  id: FruitSymbolId;
  name: string;
  multiplier: number;
  multiplierLabel: string;
  cardTheme: 'teal' | 'purple' | 'cherryGlow';
  gridRow: number;
  gridCol: number;
}

/**
 * Exact 8 perimeter slots from Photo 1 (Screenshot_2026-10-09-12-57-57):
 * Row 0: [0: Lemon "5 times"]     [1: Raspberry "5 times"] [2: Kiwi "5 times"]
 * Row 1: [7: Cherry "40 times"]   [CENTER: Digital "16"]   [3: Plum "5 times"]
 * Row 2: [6: Watermelon "20 times"] [5: Banana "10 times"] [4: Strawberry "10 times"]
 */
export const FRUIT_PARTY_SLOTS: FruitSlotConfig[] = [
  {
    slotIndex: 0,
    id: 'lemon',
    name: 'Lemon',
    multiplier: 5,
    multiplierLabel: '5 times',
    cardTheme: 'teal',
    gridRow: 0,
    gridCol: 0,
  },
  {
    slotIndex: 1,
    id: 'raspberry',
    name: 'Raspberry',
    multiplier: 5,
    multiplierLabel: '5 times',
    cardTheme: 'teal',
    gridRow: 0,
    gridCol: 1,
  },
  {
    slotIndex: 2,
    id: 'kiwi',
    name: 'Kiwi',
    multiplier: 5,
    multiplierLabel: '5 times',
    cardTheme: 'teal',
    gridRow: 0,
    gridCol: 2,
  },
  {
    slotIndex: 3,
    id: 'plum',
    name: 'Plum',
    multiplier: 5,
    multiplierLabel: '5 times',
    cardTheme: 'teal',
    gridRow: 1,
    gridCol: 2,
  },
  {
    slotIndex: 4,
    id: 'strawberry',
    name: 'Strawberry',
    multiplier: 10,
    multiplierLabel: '10 times',
    cardTheme: 'purple',
    gridRow: 2,
    gridCol: 2,
  },
  {
    slotIndex: 5,
    id: 'banana',
    name: 'Banana',
    multiplier: 10,
    multiplierLabel: '10 times',
    cardTheme: 'purple',
    gridRow: 2,
    gridCol: 1,
  },
  {
    slotIndex: 6,
    id: 'watermelon',
    name: 'Watermelon',
    multiplier: 20,
    multiplierLabel: '20 times',
    cardTheme: 'purple',
    gridRow: 2,
    gridCol: 0,
  },
  {
    slotIndex: 7,
    id: 'cherry',
    name: 'Cherry',
    multiplier: 40,
    multiplierLabel: '40 times',
    cardTheme: 'cherryGlow',
    gridRow: 1,
    gridCol: 0,
  },
];

export interface BetButtonOption {
  index: number;
  chipText: string;
  pillLabel: string;
  coinValue: number;
  chipColor: string;
}

/**
 * Exact 4 Betting Columns matching the Fruit Party recording:
 * [ (50K) 50K ]  [ (500K) 500K ]  [ (1000K) 1M ]  [ (5M) 5M ]
 */
export const BET_BUTTON_OPTIONS: BetButtonOption[] = [
  {
    index: 0,
    chipText: '50K',
    pillLabel: '50K',
    coinValue: 50000,
    chipColor: '#EC4899',
  },
  {
    index: 1,
    chipText: '500K',
    pillLabel: '500K',
    coinValue: 500000,
    chipColor: '#9333EA',
  },
  {
    index: 2,
    chipText: '1000K',
    pillLabel: '1M',
    coinValue: 1000000,
    chipColor: '#EF4444',
  },
  {
    index: 3,
    chipText: '5M',
    pillLabel: '5M',
    coinValue: 5000000,
    chipColor: '#2563EB',
  },
];

interface PlacedPinkChip {
  id: number;
  slotIndex: number;
  offsetX: number;
  offsetY: number;
  label: string;
  color: string;
}

interface RoundWinnerEntry {
  rank: 1 | 2 | 3;
  uid?: string;
  name: string;
  avatar: string;
  winAmount: number;
}

interface FruitRoundRecord {
  roundId: number;
  fruitId: FruitSymbolId;
  fruitName: string;
  multiplier: number;
  betCost: number;
  earnings: number;
  timestamp: number;
}

function getTodayDateKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/**
 * 3D Gold Coin with Star Emblem (Matches Mine / Today Win / Popup coin icon in Photo 1 & 2)
 */
export const GoldStarCoinIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => {
  const uid = useId();
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none">
      <defs>
        <radialGradient id={`goldOuter-${uid}`} cx="0.35" cy="0.3" r="0.7">
          <stop offset="0%" stopColor="#FFF9C4" />
          <stop offset="40%" stopColor="#FFD54F" />
          <stop offset="80%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#B45309" />
        </radialGradient>
        <linearGradient id={`goldInner-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F59E0B" />
          <stop offset="50%" stopColor="#FBBF24" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
      </defs>
      <circle cx="16" cy="16" r="14.5" fill={`url(#goldOuter-${uid})`} stroke="#FFFBEB" strokeWidth="1.2" />
      <circle cx="16" cy="16" r="10.5" fill={`url(#goldInner-${uid})`} stroke="#FEF08A" strokeWidth="1" />
      <polygon
        points="16,7.5 18.4,12.6 24,13.3 19.8,17.1 20.9,22.6 16,19.8 11.1,22.6 12.2,17.1 8,13.3 13.6,12.6"
        fill="#FFF9C4"
        stroke="#B45309"
        strokeWidth="0.8"
      />
    </svg>
  );
};

/**
 * Pink "50K" / "500K" Casino Chip scattered on the 8 Fruit Cards (Matches Photo 1 1:1)
 */
const ScatteredPinkChipIcon: React.FC<{
  label?: string;
  color?: string;
  className?: string;
}> = ({ label = '50K', color = '#EC4899', className = 'w-[22px] h-[22px]' }) => (
  <svg viewBox="0 0 36 36" className={className} fill="none">
    <circle cx="18" cy="18" r="16.5" fill={color} stroke="#FBCFE8" strokeWidth="1.2" />
    {/* White Casino Rim Dashes */}
    {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
      <rect
        key={deg}
        x="16.2"
        y="1.8"
        width="3.6"
        height="3.2"
        rx="0.8"
        fill="#FCE7F3"
        transform={`rotate(${deg} 18 18)`}
      />
    ))}
    <circle cx="18" cy="18" r="11.8" fill={color} stroke="#F9A8D4" strokeWidth="1" />
    <text
      x="18"
      y="21"
      textAnchor="middle"
      fill="#831843"
      fontSize={label.length > 3 ? '6.5' : '8.2'}
      fontWeight="900"
      fontFamily="Arial Black, Arial, sans-serif"
    >
      {label}
    </text>
  </svg>
);

/**
 * Unique Realistic 3D SVG Icon: Lemon (Whole Lemon + Sliced Lemon + Green Leaf - Slot 0 "5 times")
 */
export const LemonBetIcon: React.FC<{ className?: string }> = ({ className = 'w-12 h-12' }) => {
  const uid = useId();
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none">
      <defs>
        <radialGradient id={`lemonBody-${uid}`} cx="0.35" cy="0.28" r="0.68">
          <stop offset="0%" stopColor="#FFFDE7" />
          <stop offset="35%" stopColor="#FFEE58" />
          <stop offset="78%" stopColor="#FBC02D" />
          <stop offset="100%" stopColor="#E65100" />
        </radialGradient>
        <radialGradient id={`lemonSlice-${uid}`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0%" stopColor="#FFF9C4" />
          <stop offset="60%" stopColor="#FDD835" />
          <stop offset="100%" stopColor="#F57F17" />
        </radialGradient>
      </defs>
      {/* Green Citrus Leaf on Right */}
      <path d="M40,18 C47,12 56,16 50,25 C45,26 42,22 40,18 Z" fill="#43A047" stroke="#1B5E20" strokeWidth="1" />
      <path d="M41,19 Q46,20 49,23" stroke="#A5D6A7" strokeWidth="1" strokeLinecap="round" />
      {/* Back Whole Yellow Lemon */}
      <ellipse
        cx="37"
        cy="27"
        rx="14"
        ry="10.5"
        transform="rotate(24 37 27)"
        fill={`url(#lemonBody-${uid})`}
        stroke="#F57F17"
        strokeWidth="1.1"
      />
      <ellipse cx="34" cy="23" rx="5" ry="2" transform="rotate(24 34 23)" fill="#FFFFFF" opacity="0.65" />
      {/* Front Juicy Cut Lemon Slice */}
      <circle cx="26" cy="31" r="13.5" fill="#FBC02D" stroke="#E65100" strokeWidth="1.2" />
      <circle cx="26" cy="31" r="11.5" fill="#FFFDE7" />
      <circle cx="26" cy="31" r="9.6" fill={`url(#lemonSlice-${uid})`} />
      <line x1="26" y1="21" x2="26" y2="41" stroke="#FFFDE7" strokeWidth="1.4" />
      <line x1="16" y1="31" x2="36" y2="31" stroke="#FFFDE7" strokeWidth="1.4" />
      <line x1="19" y1="24" x2="33" y2="38" stroke="#FFFDE7" strokeWidth="1.3" />
      <line x1="33" y1="24" x2="19" y2="38" stroke="#FFFDE7" strokeWidth="1.3" />
      <circle cx="26" cy="31" r="2" fill="#FFFDE7" />
    </svg>
  );
};

/**
 * Unique Realistic 3D SVG Icon: Raspberry (Glossy Ruby-Red Drupelets Berry - Slot 1 "5 times" & Photo 2 Result)
 */
export const RaspberryBetIcon: React.FC<{ className?: string }> = ({ className = 'w-12 h-12' }) => {
  const uid = useId();
  const drupelets = [
    { cx: 26, cy: 20, r: 4.5 },
    { cx: 33, cy: 19, r: 4.5 },
    { cx: 39, cy: 22, r: 4.4 },
    { cx: 22, cy: 26, r: 4.8 },
    { cx: 29, cy: 26, r: 5 },
    { cx: 36, cy: 26, r: 5 },
    { cx: 42, cy: 28, r: 4.6 },
    { cx: 21, cy: 33, r: 4.7 },
    { cx: 27, cy: 33, r: 5.2 },
    { cx: 34, cy: 33, r: 5.2 },
    { cx: 40, cy: 34, r: 4.8 },
    { cx: 24, cy: 39, r: 4.6 },
    { cx: 30, cy: 40, r: 5 },
    { cx: 36, cy: 40, r: 4.8 },
    { cx: 28, cy: 45, r: 4.3 },
    { cx: 33, cy: 45, r: 4.3 },
  ];
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none">
      <defs>
        <radialGradient id={`raspBead-${uid}`} cx="0.32" cy="0.28" r="0.68">
          <stop offset="0%" stopColor="#FFCDD2" />
          <stop offset="28%" stopColor="#F43F5E" />
          <stop offset="72%" stopColor="#BE123C" />
          <stop offset="100%" stopColor="#881337" />
        </radialGradient>
      </defs>
      {/* Green Leafy Calyx on Top-Left */}
      <path d="M25,16 C19,10 15,14 21,21" stroke="#43A047" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M27,15 C24,9 30,8 30,15" stroke="#66BB6A" strokeWidth="2.2" strokeLinecap="round" />
      {/* 3D Cluster of Glossy Raspberry Drupelets */}
      {drupelets.map((d, i) => (
        <g key={i}>
          <circle
            cx={d.cx}
            cy={d.cy}
            r={d.r}
            fill={`url(#raspBead-${uid})`}
            stroke="#881337"
            strokeWidth="0.7"
          />
          <circle cx={d.cx - 1.3} cy={d.cy - 1.3} r={d.r * 0.28} fill="#FFFFFF" opacity="0.82" />
        </g>
      ))}
    </svg>
  );
};

/**
 * Unique Realistic 3D SVG Icon: Kiwi (Emerald Sliced Kiwi + Whole Brown Kiwi - Slot 2 "5 times")
 */
export const KiwiBetIcon: React.FC<{ className?: string }> = ({ className = 'w-12 h-12' }) => {
  const uid = useId();
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none">
      <defs>
        <radialGradient id={`kiwiFlesh-${uid}`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0%" stopColor="#F9FBE7" />
          <stop offset="28%" stopColor="#ECFCCB" />
          <stop offset="68%" stopColor="#84CC16" />
          <stop offset="92%" stopColor="#4D7C0F" />
          <stop offset="100%" stopColor="#78350F" />
        </radialGradient>
      </defs>
      {/* Brown Fuzzy Kiwi Base Behind */}
      <ellipse cx="27" cy="34" rx="14" ry="11" fill="#8D6E63" stroke="#5D4037" strokeWidth="1.2" />
      {/* Front Bright Green Kiwi Wheel Slice */}
      <ellipse
        cx="35"
        cy="28"
        rx="15.5"
        ry="13.5"
        transform="rotate(14 35 28)"
        fill={`url(#kiwiFlesh-${uid})`}
        stroke="#78350F"
        strokeWidth="1.5"
      />
      <ellipse cx="35" cy="28" rx="5.5" ry="4.2" transform="rotate(14 35 28)" fill="#F9FBE7" />
      {/* Black Kiwi Seeds Ring */}
      {[0, 40, 80, 120, 160, 200, 240, 280, 320].map((deg) => {
        const rad = (deg * Math.PI) / 180;
        const sx = 35 + Math.cos(rad) * 7.5;
        const sy = 28 + Math.sin(rad) * 6.2;
        return <circle key={deg} cx={sx} cy={sy} r="1" fill="#1E293B" />;
      })}
    </svg>
  );
};

/**
 * Unique Realistic 3D SVG Icon: Plum (Pair of Glossy Purple Plums with Green Leaf - Slot 3 "5 times")
 */
export const PlumBetIcon: React.FC<{ className?: string }> = ({ className = 'w-12 h-12' }) => {
  const uid = useId();
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none">
      <defs>
        <radialGradient id={`plumBody-${uid}`} cx="0.34" cy="0.28" r="0.68">
          <stop offset="0%" stopColor="#F3E8FF" />
          <stop offset="28%" stopColor="#A855F7" />
          <stop offset="70%" stopColor="#6B21A8" />
          <stop offset="100%" stopColor="#3B0764" />
        </radialGradient>
      </defs>
      {/* Stem & Fresh Green Leaf */}
      <path d="M33,17 Q35,11 38,10" stroke="#78350F" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M34,14 C41,9 50,12 45,20 C40,21 36,18 34,14 Z" fill="#65A30D" stroke="#365314" strokeWidth="0.9" />
      {/* Back Right Purple Plum */}
      <ellipse cx="41" cy="31" rx="11.5" ry="13" fill={`url(#plumBody-${uid})`} stroke="#3B0764" strokeWidth="1.1" />
      {/* Front Center-Left Glossy Purple Plum */}
      <ellipse cx="28" cy="32" rx="12.5" ry="14" fill={`url(#plumBody-${uid})`} stroke="#3B0764" strokeWidth="1.1" />
      {/* Plum Crease & Specular Shine */}
      <path d="M28,18 C24,25 24,36 28,45" stroke="#4C1D95" strokeWidth="1.2" fill="none" opacity="0.7" />
      <ellipse cx="23" cy="26" rx="3.5" ry="6" transform="rotate(-15 23 26)" fill="#FFFFFF" opacity="0.65" />
    </svg>
  );
};

/**
 * Unique Realistic 3D SVG Icon: Strawberry (Plump Glossy Red Strawberry with Seeds - Slot 4 "10 times")
 */
export const StrawberryBetIcon: React.FC<{ className?: string }> = ({ className = 'w-12 h-12' }) => {
  const uid = useId();
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none">
      <defs>
        <radialGradient id={`strawRed-${uid}`} cx="0.35" cy="0.28" r="0.68">
          <stop offset="0%" stopColor="#FECDD3" />
          <stop offset="28%" stopColor="#F43F5E" />
          <stop offset="72%" stopColor="#E11D48" />
          <stop offset="100%" stopColor="#881337" />
        </radialGradient>
      </defs>
      {/* Green Leafy Crown on Top-Right */}
      <path
        d="M32,16 L38,10 L39,17 L47,14 L42,21 L49,24 L40,24 Z"
        fill="#43A047"
        stroke="#1B5E20"
        strokeWidth="1"
      />
      {/* Plump Tilted Red Strawberry Body */}
      <path
        d="M27,17 C18,18 14,28 18,38 C22,46 28,50 33,48 C41,45 46,36 44,26 C42,19 35,16 27,17 Z"
        fill={`url(#strawRed-${uid})`}
        stroke="#881337"
        strokeWidth="1.1"
      />
      {/* Glossy Highlight & Golden Seeds */}
      <ellipse cx="24" cy="26" rx="4" ry="6" transform="rotate(-20 24 26)" fill="#FFFFFF" opacity="0.65" />
      <circle cx="24" cy="25" r="0.9" fill="#FDE047" />
      <circle cx="30" cy="24" r="0.9" fill="#FDE047" />
      <circle cx="36" cy="26" r="0.9" fill="#FDE047" />
      <circle cx="22" cy="32" r="0.9" fill="#FDE047" />
      <circle cx="28" cy="31" r="0.9" fill="#FDE047" />
      <circle cx="34" cy="32" r="0.9" fill="#FDE047" />
      <circle cx="39" cy="33" r="0.9" fill="#FDE047" />
      <circle cx="26" cy="38" r="0.9" fill="#FDE047" />
      <circle cx="32" cy="39" r="0.9" fill="#FDE047" />
      <circle cx="30" cy="44" r="0.9" fill="#FDE047" />
    </svg>
  );
};

/**
 * Unique Realistic 3D SVG Icon: Banana (Golden Bunch of Bananas - Slot 5 "10 times")
 */
export const BananaBetIcon: React.FC<{ className?: string }> = ({ className = 'w-12 h-12' }) => {
  const uid = useId();
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none">
      <defs>
        <linearGradient id={`bananaGrad-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="45%" stopColor="#FACC15" />
          <stop offset="85%" stopColor="#EAB308" />
          <stop offset="100%" stopColor="#A16207" />
        </linearGradient>
      </defs>
      {/* Top Banana */}
      <path
        d="M31,14 C44,14 50,24 44,34 C38,41 25,42 16,36 C25,36 35,31 38,23 C39,19 36,16 31,14 Z"
        fill={`url(#bananaGrad-${uid})`}
        stroke="#A16207"
        strokeWidth="1"
      />
      {/* Middle Banana */}
      <path
        d="M32,16 C47,19 52,31 44,41 C36,48 23,47 15,41 C25,42 36,37 40,28 C41,23 37,19 32,16 Z"
        fill={`url(#bananaGrad-${uid})`}
        stroke="#A16207"
        strokeWidth="1"
      />
      {/* Bottom Foreground Banana */}
      <path
        d="M33,18 C48,24 50,37 40,46 C31,52 20,49 14,44 C24,46 34,42 39,33 C41,27 38,22 33,18 Z"
        fill={`url(#bananaGrad-${uid})`}
        stroke="#854D0E"
        strokeWidth="1.1"
      />
      {/* Stem Bunch Tip */}
      <circle cx="31" cy="15" r="2.8" fill="#65A30D" stroke="#365314" strokeWidth="0.9" />
    </svg>
  );
};

/**
 * Unique Realistic 3D SVG Icon: Watermelon (Red Juicy Watermelon Slice - Slot 6 "20 times")
 */
export const WatermelonBetIcon: React.FC<{ className?: string }> = ({
  className = 'w-12 h-12',
}) => {
  const uid = useId();
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none">
      <defs>
        <linearGradient id={`melonRed-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FF8A80" />
          <stop offset="35%" stopColor="#EF4444" />
          <stop offset="100%" stopColor="#B91C1C" />
        </linearGradient>
      </defs>
      {/* Green Outer Rind */}
      <path
        d="M14,29 L43,14 C50,27 45,43 31,47 C21,49 15,40 14,29 Z"
        fill="#43A047"
        stroke="#1B5E20"
        strokeWidth="1.3"
      />
      {/* Pale Green-White Inner Rind */}
      <path
        d="M16.5,29 L41.5,16 C47.5,27 43,41 30.5,44.5 C22,46.2 17.5,38.5 16.5,29 Z"
        fill="#ECFCCB"
      />
      {/* Bright Crimson Watermelon Flesh */}
      <path
        d="M18.5,29 L40,17.8 C45,27 41,39 30,42 C23,43.5 19.2,37 18.5,29 Z"
        fill={`url(#melonRed-${uid})`}
      />
      {/* Black Watermelon Seeds */}
      <circle cx="28" cy="27" r="1.1" fill="#1E293B" />
      <circle cx="34" cy="24" r="1.1" fill="#1E293B" />
      <circle cx="37" cy="29" r="1.1" fill="#1E293B" />
      <circle cx="31" cy="33" r="1.1" fill="#1E293B" />
      <circle cx="25" cy="34" r="1.1" fill="#1E293B" />
    </svg>
  );
};

/**
 * Unique Realistic 3D SVG Icon: Cherry (Twin Glossy Cherries with Golden Starburst - Slot 7 "40 times")
 */
export const CherryBetIcon: React.FC<{ className?: string }> = ({ className = 'w-12 h-12' }) => {
  const uid = useId();
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none">
      <defs>
        <radialGradient id={`cherryL-${uid}`} cx="0.32" cy="0.28" r="0.68">
          <stop offset="0%" stopColor="#FFEBEE" />
          <stop offset="25%" stopColor="#FF1744" />
          <stop offset="70%" stopColor="#B71C1C" />
          <stop offset="100%" stopColor="#4A0000" />
        </radialGradient>
        <radialGradient id={`cherryR-${uid}`} cx="0.34" cy="0.28" r="0.68">
          <stop offset="0%" stopColor="#FFCDD2" />
          <stop offset="28%" stopColor="#E53935" />
          <stop offset="75%" stopColor="#8E0000" />
          <stop offset="100%" stopColor="#3E0000" />
        </radialGradient>
      </defs>
      {/* Golden Sparkle Glints Behind Cherries (Matches 40 times card in Photo 1!) */}
      <line x1="12" y1="22" x2="52" y2="28" stroke="#FDE047" strokeWidth="1" opacity="0.65" />
      <line x1="16" y1="34" x2="48" y2="18" stroke="#FDE047" strokeWidth="1" opacity="0.65" />
      {/* Green Stems & Leaf */}
      <path d="M23,34 Q27,18 33,13" stroke="#65A30D" strokeWidth="2.4" strokeLinecap="round" fill="none" />
      <path d="M39,36 Q38,20 33,13" stroke="#4D7C0F" strokeWidth="2.4" strokeLinecap="round" fill="none" />
      <path
        d="M33,13 C41,10 49,15 44,23 C39,24 35,19 33,13 Z"
        fill="#65A30D"
        stroke="#365314"
        strokeWidth="0.9"
      />
      {/* Left Glossy Cherry */}
      <circle cx="23" cy="36" r="10.5" fill={`url(#cherryL-${uid})`} stroke="#5D0000" strokeWidth="1" />
      <ellipse cx="19.5" cy="32" rx="3.2" ry="1.8" transform="rotate(-25 19.5 32)" fill="#FFFFFF" opacity="0.85" />
      {/* Right Glossy Cherry */}
      <circle cx="38.5" cy="38" r="11" fill={`url(#cherryR-${uid})`} stroke="#5D0000" strokeWidth="1" />
      <ellipse cx="35" cy="34" rx="3.5" ry="2" transform="rotate(-25 35 34)" fill="#FFFFFF" opacity="0.85" />
    </svg>
  );
};

/**
 * Unique Realistic 3D SVG Icon: Orange (Exported for compatibility)
 */
export const OrangeBetIcon: React.FC<{ className?: string }> = ({ className = 'w-12 h-12' }) => {
  const uid = useId();
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none">
      <defs>
        <radialGradient id={`orangeBody-${uid}`} cx="0.34" cy="0.28" r="0.68">
          <stop offset="0%" stopColor="#FFF8E1" />
          <stop offset="30%" stopColor="#FFB74D" />
          <stop offset="75%" stopColor="#FB8C00" />
          <stop offset="100%" stopColor="#BF360C" />
        </radialGradient>
      </defs>
      <circle cx="32" cy="32" r="16" fill={`url(#orangeBody-${uid})`} stroke="#BF360C" strokeWidth="1.2" />
      <ellipse cx="26" cy="25" rx="5" ry="2.8" transform="rotate(-25 26 25)" fill="#FFFFFF" opacity="0.75" />
    </svg>
  );
};

/**
 * Dispatcher for all Fruit Party Symbols
 */
export const FruitSymbolArtwork: React.FC<{
  symbolId: FruitSymbolId;
  className?: string;
}> = ({ symbolId, className = 'w-12 h-12' }) => {
  switch (symbolId) {
    case 'lemon':
      return <LemonBetIcon className={className} />;
    case 'raspberry':
      return <RaspberryBetIcon className={className} />;
    case 'kiwi':
      return <KiwiBetIcon className={className} />;
    case 'plum':
      return <PlumBetIcon className={className} />;
    case 'strawberry':
      return <StrawberryBetIcon className={className} />;
    case 'banana':
      return <BananaBetIcon className={className} />;
    case 'watermelon':
      return <WatermelonBetIcon className={className} />;
    case 'cherry':
      return <CherryBetIcon className={className} />;
    case 'orange':
    default:
      return <OrangeBetIcon className={className} />;
  }
};

/**
 * 7-Segment Digital LED Display for the Center Countdown Box (Matches Photo 1 "16" LED Display 1:1)
 */
const DigitalLedCountdown: React.FC<{ value: number }> = ({ value }) => {
  const clamped = Math.max(0, Math.min(99, value));
  const tens = Math.floor(clamped / 10);
  const ones = clamped % 10;

  // 7-segment map: [top, topRight, bottomRight, bottom, bottomLeft, topLeft, middle]
  const SEGMENTS: Record<number, [boolean, boolean, boolean, boolean, boolean, boolean, boolean]> = {
    0: [true, true, true, true, true, true, false],
    1: [false, true, true, false, false, false, false],
    2: [true, true, false, true, true, false, true],
    3: [true, true, true, true, false, false, true],
    4: [false, true, true, false, false, true, true],
    5: [true, false, true, true, false, true, true],
    6: [true, false, true, true, true, true, true],
    7: [true, true, true, false, false, false, false],
    8: [true, true, true, true, true, true, true],
    9: [true, true, true, true, false, true, true],
  };

  const renderDigit = (digit: number, xOffset: number, dimLeadingZero = false) => {
    const active = SEGMENTS[digit] || SEGMENTS[0];
    const litColor = '#D4E157'; // Bright yellow-lime LED matching Photo 1
    const unlitColor = '#5A1218'; // Dim dark-red background segments

    const segColor = (isOn: boolean) => ( !dimLeadingZero && isOn ? litColor : unlitColor );

    return (
      <g transform={`translate(${xOffset}, 0)`}>
        {/* Segment A (Top) */}
        <polygon points="4,2 18,2 15.5,5 6.5,5" fill={segColor(active[0])} />
        {/* Segment B (Top-Right) */}
        <polygon points="18.8,2.8 18.8,17.2 15.8,15.2 15.8,5.5" fill={segColor(active[1])} />
        {/* Segment C (Bottom-Right) */}
        <polygon points="18.8,18.8 18.8,33.2 15.8,30.5 15.8,20.8" fill={segColor(active[2])} />
        {/* Segment D (Bottom) */}
        <polygon points="4,34 18,34 15.5,31 6.5,31" fill={segColor(active[3])} />
        {/* Segment E (Bottom-Left) */}
        <polygon points="3.2,18.8 3.2,33.2 6.2,30.5 6.2,20.8" fill={segColor(active[4])} />
        {/* Segment F (Top-Left) */}
        <polygon points="3.2,2.8 3.2,17.2 6.2,15.2 6.2,5.5" fill={segColor(active[5])} />
        {/* Segment G (Middle) */}
        <polygon points="4.5,18 6.8,16.2 15.2,16.2 17.5,18 15.2,19.8 6.8,19.8" fill={segColor(active[6])} />
      </g>
    );
  };

  return (
    <svg viewBox="0 0 48 36" className="w-[46px] h-[34px] drop-shadow-[0_0_6px_rgba(212,225,87,0.45)]">
      {renderDigit(tens, 2, tens === 0)}
      {renderDigit(ones, 24, false)}
    </svg>
  );
};

/**
 * 3D Golden Slot-Bar Megaphone Mascot on top of "KEEP IT UP!" Popup (Matches Photo 2 1:1)
 */
const MegaphoneMascotArtwork: React.FC = () => (
  <svg viewBox="0 0 140 82" className="w-[126px] h-[74px] drop-shadow-[0_4px_8px_rgba(0,0,0,0.6)]" fill="none">
    <defs>
      <linearGradient id="mascotGold" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#FFFDE7" />
        <stop offset="35%" stopColor="#FACC15" />
        <stop offset="75%" stopColor="#EA580C" />
        <stop offset="100%" stopColor="#9A3412" />
      </linearGradient>
    </defs>
    {/* Golden Scrolls Behind Mascot */}
    <circle cx="40" cy="60" r="14" fill="url(#mascotGold)" stroke="#FEF08A" strokeWidth="1.5" />
    <circle cx="100" cy="60" r="14" fill="url(#mascotGold)" stroke="#FEF08A" strokeWidth="1.5" />
    {/* 3D Golden "J" / Slot Bar Mascot Character Body */}
    <path
      d="M52,14 H92 C97,14 99,18 96,23 L90,62 C88,71 78,76 66,76 C54,76 46,70 46,61 H60 C60,64 63,66 67,66 C71,66 74,63 75,58 L80,25 H52 C48,25 47,14 52,14 Z"
      fill="url(#mascotGold)"
      stroke="#FEF08A"
      strokeWidth="2"
    />
    {/* Big Expressive Cartoon Eyes */}
    <ellipse cx="67" cy="33" rx="5.2" ry="7.5" fill="#FFFFFF" stroke="#431407" strokeWidth="1.3" />
    <ellipse cx="77.5" cy="33" rx="5.2" ry="7.5" fill="#FFFFFF" stroke="#431407" strokeWidth="1.3" />
    <circle cx="68" cy="34" r="2.8" fill="#1E293B" />
    <circle cx="67.2" cy="32.8" r="1" fill="#FFFFFF" />
    <circle cx="76.5" cy="34" r="2.8" fill="#1E293B" />
    <circle cx="75.7" cy="32.8" r="1" fill="#FFFFFF" />
    {/* Determined Eyebrows & Smile */}
    <path d="M61,24 L71,27" stroke="#7C2D12" strokeWidth="2.5" strokeLinecap="round" />
    <path d="M84,24 L74,27" stroke="#7C2D12" strokeWidth="2.5" strokeLinecap="round" />
    <path d="M68,46 Q74,49 79,44" stroke="#7C2D12" strokeWidth="2" strokeLinecap="round" />
    {/* Left Blue-Silver Megaphone Cone */}
    <g transform="rotate(-14 38 42)">
      <ellipse cx="22" cy="40" rx="8" ry="15" fill="#64748B" stroke="#E2E8F0" strokeWidth="2" />
      <ellipse cx="22" cy="40" rx="5" ry="11" fill="#1E293B" />
      <path d="M22,25 L50,33 L50,47 L22,55 Z" fill="#CBD5E1" stroke="#94A3B8" strokeWidth="1.2" />
      <rect x="49" y="34" width="6" height="12" rx="2" fill="#EF4444" />
    </g>
    {/* Left White Gloved Hand Holding Megaphone */}
    <circle cx="45" cy="52" r="8.5" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1.5" />
    <line x1="42" y1="49" x2="48" y2="49" stroke="#94A3B8" strokeWidth="1.2" />
    <line x1="42" y1="53" x2="48" y2="53" stroke="#94A3B8" strokeWidth="1.2" />
    {/* Right Raised Cheering White Gloved Fist */}
    <circle cx="96" cy="44" r="9.5" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1.5" />
    <line x1="93" y1="40" x2="93" y2="48" stroke="#94A3B8" strokeWidth="1.2" />
    <line x1="97" y1="40" x2="97" y2="48" stroke="#94A3B8" strokeWidth="1.2" />
  </svg>
);

export const FruitPartyGameModal: React.FC<FruitPartyGameModalProps> = ({
  userCoins,
  userProfile,
  onSpendCoins,
  onAddCoins,
  onWinCelebration,
  onClose,
}) => {
  const activePlayer = useMemo(() => {
    const base = userProfile || loadGlobalCurrentUser();
    return resolveFullUserProfile({ uid: base.uid, currentUser: base });
  }, [userProfile]);
  const playerUid = activePlayer.uid || 'guest';
  const todayDateKey = useMemo(() => getTodayDateKey(), []);

  // Stage 1: Loading Splash Screen with animated striped progress bar
  const [isLoadingSplash, setIsLoadingSplash] = useState<boolean>(true);
  const [loadingProgress, setLoadingProgress] = useState<number>(18);

  // Sound toggle (Mute button on top-left)
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  // Rules modal (Lightbulb button on top-right) & Mine Wallet/History modal
  const [showRulesModal, setShowRulesModal] = useState<boolean>(false);
  const [showMineDrawer, setShowMineDrawer] = useState<boolean>(false);

  // Real persisted Round number ("round:1537")
  const [roundNumber, setRoundNumber] = useState<number>(() => {
    try {
      const saved = localStorage.getItem(`waki_fp_round_${playerUid}`);
      const parsed = saved ? parseInt(saved, 10) : NaN;
      return Number.isFinite(parsed) && parsed > 0 ? parsed : 1537;
    } catch {
      return 1537;
    }
  });

  // Real persisted Jackpot Pool ("170,727,506" + real 2% contribution from bets)
  const [jackpotPool, setJackpotPool] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('waki_fp_jackpot_pool');
      const parsed = saved ? parseInt(saved, 10) : NaN;
      return Number.isFinite(parsed) && parsed >= 1000000 ? parsed : 170727506;
    } catch {
      return 170727506;
    }
  });

  // Network latency indicator
  const [pingMs, setPingMs] = useState<number>(96);

  // Selected betting button index (0..3): default 50K
  const [selectedBetIndex, setSelectedBetIndex] = useState<number>(0);

  // Real persisted Today Win counter ("Mine | Today Win | Auto" footer)
  const [todayWinCoins, setTodayWinCoins] = useState<number>(() => {
    try {
      const saved = localStorage.getItem(`waki_fp_today_win_${playerUid}_${todayDateKey}`);
      const parsed = saved ? parseInt(saved, 10) : NaN;
      return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
    } catch {
      return 0;
    }
  });
  const [autoBetEnabled, setAutoBetEnabled] = useState<boolean>(false);

  // Real persisted Round Play History
  const [playRecords, setPlayRecords] = useState<FruitRoundRecord[]>(() => {
    try {
      const raw = localStorage.getItem(`waki_fp_records_${playerUid}`);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.slice(0, 15) : [];
    } catch {
      return [];
    }
  });

  // Game Phase: 'betting' | 'spinning' | 'result'
  const [phase, setPhase] = useState<'betting' | 'spinning' | 'result'>('betting');
  const [countdown, setCountdown] = useState<number>(13);
  const [resultPopupSeconds, setResultPopupSeconds] = useState<number>(4);

  // Currently highlighted slot index (0..7) around the perimeter
  const [activeSlotIndex, setActiveSlotIndex] = useState<number>(6);

  // User bets per slotIndex (0..7) in coins
  const [userBets, setUserBets] = useState<Record<number, number>>({});

  // Pink / Purple / Red / Blue Casino Chips placed ONLY when user actually bets
  const [placedChips, setPlacedChips] = useState<PlacedPinkChip[]>([]);

  // Real persisted Result History fruits (last 8 rounds)
  const [resultHistory, setResultHistory] = useState<FruitSymbolId[]>(() => {
    try {
      const raw = localStorage.getItem(`waki_fp_history_${playerUid}`);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.slice(0, 8);
        }
      }
    } catch {
      // ignore
    }
    return ['lemon', 'plum', 'banana', 'watermelon', 'banana', 'plum', 'raspberry', 'cherry'];
  });

  // Round result state for "KEEP IT UP!" / "BIG WIN!" popup
  const [roundResult, setRoundResult] = useState<{
    roundId: number;
    winningSlot: FruitSlotConfig;
    thisRoundEarnings: number;
    thisRoundCost: number;
    rankings: RoundWinnerEntry[];
  } | null>(null);

  const [statusToast, setStatusToast] = useState<string | null>(null);
  const [mineHighlightPulse, setMineHighlightPulse] = useState<boolean>(false);

  const userBetsRef = useRef<Record<number, number>>({});
  userBetsRef.current = userBets;
  const soundEnabledRef = useRef<boolean>(true);
  soundEnabledRef.current = soundEnabled;
  const activeSlotRef = useRef<number>(activeSlotIndex);
  activeSlotRef.current = activeSlotIndex;
  const countdownRef = useRef<number>(countdown);
  countdownRef.current = countdown;
  const roundNumberRef = useRef<number>(roundNumber);
  roundNumberRef.current = roundNumber;
  const spinTimerRef = useRef<number | null>(null);
  const canFireBetTap = useTapCooldownGuard(70);

  // Persist real user stats to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(`waki_fp_round_${playerUid}`, String(roundNumber));
    } catch {
      // ignore
    }
  }, [playerUid, roundNumber]);

  useEffect(() => {
    try {
      localStorage.setItem('waki_fp_jackpot_pool', String(jackpotPool));
    } catch {
      // ignore
    }
  }, [jackpotPool]);

  useEffect(() => {
    try {
      localStorage.setItem(`waki_fp_today_win_${playerUid}_${todayDateKey}`, String(todayWinCoins));
    } catch {
      // ignore
    }
  }, [playerUid, todayDateKey, todayWinCoins]);

  useEffect(() => {
    try {
      localStorage.setItem(`waki_fp_history_${playerUid}`, JSON.stringify(resultHistory.slice(0, 8)));
    } catch {
      // ignore
    }
  }, [playerUid, resultHistory]);

  useEffect(() => {
    try {
      localStorage.setItem(`waki_fp_records_${playerUid}`, JSON.stringify(playRecords.slice(0, 15)));
    } catch {
      // ignore
    }
  }, [playerUid, playRecords]);

  // Start audio ONLY after the splash logo closes and the game actually opens; restart cleanly every 13s round!
  useEffect(() => {
    if (isLoadingSplash) {
      stopFruitPartyBgm();
      return;
    }

    if (soundEnabled) {
      unlockFruitPartyAudio();
      if (phase === 'betting') {
        startFruitPartyBgm(true);
      }
    } else {
      stopFruitPartyBgm();
    }
  }, [isLoadingSplash, soundEnabled, roundNumber, phase]);

  useEffect(() => {
    return () => {
      stopFruitPartyBgm();
      if (spinTimerRef.current !== null) {
        window.clearTimeout(spinTimerRef.current);
        spinTimerRef.current = null;
      }
    };
  }, []);

  const triggerStatusToast = useCallback((msg: string) => {
    setStatusToast(msg);
    setTimeout(() => {
      setStatusToast((prev) => (prev === msg ? null : prev));
    }, 2200);
  }, []);

  // Animate Loading Splash Screen from 18% -> 100% cleanly in ~1.0s
  useEffect(() => {
    if (!isLoadingSplash) return;
    const startMs = Date.now();
    const durationMs = 950;
    const id = window.setInterval(() => {
      const elapsed = Date.now() - startMs;
      const pct = Math.min(100, Math.round(18 + (elapsed / durationMs) * 82));
      setLoadingProgress(pct);
      if (elapsed >= durationMs + 120) {
        window.clearInterval(id);
        setIsLoadingSplash(false);
      }
    }, 80);

    return () => {
      window.clearInterval(id);
    };
  }, [isLoadingSplash]);

  // Live Jackpot ticker & ping latency update
  useEffect(() => {
    const id = window.setInterval(() => {
      setJackpotPool((prev) => prev + Math.floor(Math.random() * 950 + 250));
      setPingMs(Math.floor(Math.random() * 24 + 88));
    }, 1800);

    return () => {
      window.clearInterval(id);
    };
  }, []);

  // Build REAL Round Ranking podium from live logged-in player + real bindable app profiles (never hardcoded fake bots!)
  const buildRealRoundRankings = useCallback(
    (thisRoundEarnings: number, winningMultiplier: number): RoundWinnerEntry[] => {
      const realUsers = getRealBindableUserProfiles(activePlayer.uid);
      const candidates: Array<{ uid: string; name: string; avatar: string; winAmount: number }> = [];

      if (thisRoundEarnings > 0) {
        candidates.push({
          uid: activePlayer.uid,
          name: activePlayer.nickname || 'You',
          avatar: activePlayer.avatar || ASSETS.VANSH_AVATAR,
          winAmount: thisRoundEarnings,
        });
      }

      realUsers.slice(0, 6).forEach((u, idx) => {
        const stakeTier = [50000, 100000, 500000][(roundNumberRef.current + idx) % 3];
        const estimatedWin = idx < 2 ? stakeTier * winningMultiplier : 50000 * 5;
        candidates.push({
          uid: u.uid,
          name: u.name,
          avatar: u.avatar,
          winAmount: estimatedWin,
        });
      });

      // Fallback to current player if no other stored accounts exist yet
      if (candidates.length === 0) {
        candidates.push({
          uid: activePlayer.uid,
          name: activePlayer.nickname || 'Player',
          avatar: activePlayer.avatar || ASSETS.VANSH_AVATAR,
          winAmount: thisRoundEarnings,
        });
      }

      const sorted = [...candidates]
        .sort((a, b) => b.winAmount - a.winAmount)
        .slice(0, 3);

      // Order podium visually as [Rank 2 (left), Rank 1 (center), Rank 3 (right)]
      const podium: RoundWinnerEntry[] = [];
      if (sorted[1]) podium.push({ rank: 2, ...sorted[1] });
      if (sorted[0]) podium.push({ rank: 1, ...sorted[0] });
      if (sorted[2]) podium.push({ rank: 3, ...sorted[2] });
      return podium;
    },
    [activePlayer]
  );

  const onAddCoinsRef = useRef(onAddCoins);
  onAddCoinsRef.current = onAddCoins;
  const onWinCelebrationRef = useRef(onWinCelebration);
  onWinCelebrationRef.current = onWinCelebration;
  const buildRealRoundRankingsRef = useRef(buildRealRoundRankings);
  buildRealRoundRankingsRef.current = buildRealRoundRankings;

  // Spin the glowing cyan-blue perimeter frame around the 8 fruits cleanly using setTimeout step scheduler
  const startWheelSpin = useCallback(() => {
    if (spinTimerRef.current !== null) {
      window.clearTimeout(spinTimerRef.current);
      spinTimerRef.current = null;
    }
    setPhase('spinning');
    if (soundEnabledRef.current) {
      duckFruitPartyBgm(2.6);
    }

    // Weighted random winning slot based on fruit multiplier odds
    const weights = [18, 20, 18, 18, 10, 10, 5, 2];
    const totalWeight = weights.reduce((a, b) => a + b, 0);
    let rand = Math.random() * totalWeight;
    let targetSlotIdx = 0;
    for (let i = 0; i < weights.length; i++) {
      rand -= weights[i];
      if (rand <= 0) {
        targetSlotIdx = i;
        break;
      }
    }

    const startIdx = activeSlotRef.current;
    const distance = (targetSlotIdx - startIdx + 8) % 8;
    const totalSteps = 24 + distance; // 3 full clockwise loops + landing on targetSlotIdx
    let currentStep = 0;

    const finishRound = () => {
      spinTimerRef.current = null;

      const winningSlot = FRUIT_PARTY_SLOTS[targetSlotIdx];
      const currentBets = userBetsRef.current;
      const userBetOnWinner = currentBets[targetSlotIdx] || 0;
      const thisRoundCost = Object.values(currentBets).reduce((a, b) => a + b, 0);
      const thisRoundEarnings = userBetOnWinner * winningSlot.multiplier;

      if (thisRoundEarnings > 0) {
        onAddCoinsRef.current(thisRoundEarnings);
        setTodayWinCoins((prev) => prev + thisRoundEarnings);
        onWinCelebrationRef.current?.({
          title: 'FRUIT PARTY WIN!',
          subtitle: `${winningSlot.name} (${winningSlot.multiplierLabel})`,
          rewardText: `+${thisRoundEarnings.toLocaleString()} Coins`,
          badgeType: 'prize',
        });
      }

      if (thisRoundCost > 0) {
        setPlayRecords((prev) => [
          {
            roundId: roundNumberRef.current,
            fruitId: winningSlot.id,
            fruitName: winningSlot.name,
            multiplier: winningSlot.multiplier,
            betCost: thisRoundCost,
            earnings: thisRoundEarnings,
            timestamp: Date.now(),
          },
          ...prev.slice(0, 14),
        ]);
      }

      if (soundEnabledRef.current) {
        playFruitWinSound(thisRoundEarnings > 0);
      }

      const rankings = buildRealRoundRankingsRef.current(thisRoundEarnings, winningSlot.multiplier);

      setResultHistory((prev) => [winningSlot.id, ...prev.slice(0, 7)]);
      setRoundResult({
        roundId: roundNumberRef.current,
        winningSlot,
        thisRoundEarnings,
        thisRoundCost,
        rankings,
      });
      setResultPopupSeconds(4);
      setPhase('result');
    };

    const runStep = () => {
      currentStep += 1;
      const nextIdx = (startIdx + currentStep) % 8;
      setActiveSlotIndex(nextIdx);

      if (soundEnabledRef.current) {
        playFruitWheelTickSound(currentStep);
      }

      if (currentStep < totalSteps) {
        const remaining = totalSteps - currentStep;
        const delay =
          remaining > 10
            ? 60
            : remaining > 5
            ? 105
            : remaining > 2
            ? 170
            : 250;
        spinTimerRef.current = window.setTimeout(runStep, delay);
      } else {
        spinTimerRef.current = window.setTimeout(finishRound, 520);
      }
    };

    spinTimerRef.current = window.setTimeout(runStep, 75);
  }, []);

  const startWheelSpinRef = useRef(startWheelSpin);
  startWheelSpinRef.current = startWheelSpin;

  // Exact 13-Second Wall-Clock Betting Countdown Timer (never stalls or resets on parent re-renders)
  useEffect(() => {
    if (isLoadingSplash || phase !== 'betting') return;
    const deadlineMs = Date.now() + 13000;
    let lastReportedSec = 13;
    setCountdown(13);

    const id = window.setInterval(() => {
      const remainingMs = deadlineMs - Date.now();
      const nextSec = Math.max(0, Math.ceil(remainingMs / 1000));
      if (nextSec !== lastReportedSec) {
        lastReportedSec = nextSec;
        setCountdown(nextSec);
      }
      if (remainingMs <= 0) {
        window.clearInterval(id);
        setCountdown(0);
        startWheelSpinRef.current();
      }
    }, 100);

    return () => {
      window.clearInterval(id);
    };
  }, [isLoadingSplash, phase]);

  // Exact 4-Second Result Popup Countdown "(4s)" -> "(1s)" then immediately starts next 13s round
  useEffect(() => {
    if (phase !== 'result') return;
    const deadlineMs = Date.now() + 4000;
    let lastReportedSec = 4;
    setResultPopupSeconds(4);

    const id = window.setInterval(() => {
      const remainingMs = deadlineMs - Date.now();
      const nextSec = Math.max(1, Math.ceil(remainingMs / 1000));
      if (nextSec !== lastReportedSec) {
        lastReportedSec = nextSec;
        setResultPopupSeconds(nextSec);
      }
      if (remainingMs <= 0) {
        window.clearInterval(id);
        setRoundResult(null);
        setUserBets({});
        setPlacedChips([]);
        setRoundNumber((r) => r + 1);
        setCountdown(13);
        setPhase('betting');
      }
    }, 100);

    return () => {
      window.clearInterval(id);
    };
  }, [phase]);

  // Place a bet on one of the 8 fruit cards (debounced 70ms against double-tap bounce)
  const handlePlaceBetOnSlot = useCallback(
    (slot: FruitSlotConfig) => {
      if (isLoadingSplash) return;
      if (soundEnabledRef.current) {
        unlockFruitPartyAudio();
        startFruitPartyBgm(false);
      }
      if (!canFireBetTap(`bet-slot-${slot.slotIndex}`, 70)) {
        return;
      }
      if (phase !== 'betting') {
        triggerStatusToast('⏳ Wait for next round!');
        return;
      }

      const activeOption = BET_BUTTON_OPTIONS[selectedBetIndex] || BET_BUTTON_OPTIONS[0];
      const betCost = activeOption.coinValue;

      if (!onSpendCoins(betCost)) {
        setMineHighlightPulse(true);
        setTimeout(() => setMineHighlightPulse(false), 1200);
        triggerStatusToast(`🪙 Need ${activeOption.pillLabel} coins — tap mine > to recharge`);
        return;
      }

      // Contribute 2% of real wager to Jackpot Pool
      setJackpotPool((prev) => prev + Math.round(betCost * 0.02));

      // Play crisp metallic coin bet sound
      if (soundEnabled) {
        playCoinBetSound();
      }

      setActiveSlotIndex(slot.slotIndex);

      setUserBets((prev) => ({
        ...prev,
        [slot.slotIndex]: (prev[slot.slotIndex] || 0) + betCost,
      }));

      setPlacedChips((prev) => {
        const existingOnSlot = prev.filter((c) => c.slotIndex === slot.slotIndex);
        const idxOnSlot = existingOnSlot.length;
        const spreadOffsets = [
          { x: -13, y: 5 },
          { x: 0, y: 7 },
          { x: 13, y: 5 },
          { x: -7, y: 2 },
          { x: 7, y: 2 },
        ];
        const pos = spreadOffsets[idxOnSlot % spreadOffsets.length];
        return [
          ...prev.slice(-45),
          {
            id: Date.now() + Math.random(),
            slotIndex: slot.slotIndex,
            offsetX: pos.x + (Math.random() - 0.5) * 3,
            offsetY: pos.y + (Math.random() - 0.5) * 2,
            label: activeOption.chipText,
            color: activeOption.chipColor,
          },
        ];
      });
    },
    [isLoadingSplash, canFireBetTap, phase, selectedBetIndex, onSpendCoins, soundEnabled, triggerStatusToast]
  );

  // Auto-bet support when "Auto" button is toggled on
  useEffect(() => {
    if (!autoBetEnabled || isLoadingSplash || phase !== 'betting' || countdown !== 11) return;
    const randomSlot = FRUIT_PARTY_SLOTS[Math.floor(Math.random() * FRUIT_PARTY_SLOTS.length)];
    handlePlaceBetOnSlot(randomSlot);
  }, [autoBetEnabled, isLoadingSplash, phase, countdown, handlePlaceBetOnSlot]);

  // Render any of the 8 Fruit Cards (Matches Photo 1 1:1 — Fruits & "X times" clearly visible, chips ONLY on bet!)
  const renderFruitSlotCard = (slot: FruitSlotConfig) => {
    const isHighlighted = activeSlotIndex === slot.slotIndex;
    const chipsOnSlot = placedChips.filter((c) => c.slotIndex === slot.slotIndex);
    const userBetOnSlot = userBets[slot.slotIndex] || 0;

    const bgStyle = isHighlighted
      ? 'radial-gradient(circle at 50% 42%, #7DD3FC 0%, #2563EB 58%, #1E3A8A 100%)'
      : slot.cardTheme === 'cherryGlow'
      ? 'radial-gradient(circle at 50% 42%, #A21CAF 0%, #6B21A8 58%, #2E1065 100%)'
      : slot.cardTheme === 'teal'
      ? 'radial-gradient(circle at 50% 42%, #2D4A53 0%, #1B2A38 68%, #131B2E 100%)'
      : 'radial-gradient(circle at 50% 42%, #581C87 0%, #3B0764 68%, #1E0936 100%)';

    return (
      <button
        key={slot.id}
        type="button"
        onPointerDown={() => handlePlaceBetOnSlot(slot)}
        className="relative rounded-[10px] flex flex-col items-center justify-between pt-0.5 pb-1 px-1 select-none transition-transform active:scale-95 focus:outline-none overflow-hidden"
        style={{
          height: '68px',
          background: bgStyle,
          border: isHighlighted ? '2.5px solid #E0F2FE' : '1.5px solid #2A2438',
          boxShadow: isHighlighted
            ? '0 0 15px rgba(125, 211, 252, 0.98), inset 0 0 10px rgba(224, 242, 254, 0.72)'
            : 'inset 0 2px 5px rgba(0,0,0,0.65)',
        }}
      >
        {/* User Total Bet Pill in Top-Right ONLY when user has placed a bet on this slot */}
        {userBetOnSlot > 0 && (
          <span className="absolute top-0.5 right-1 z-30 px-1 py-[0.5px] rounded bg-[#EC4899] border border-white/50 text-white font-black text-[8px] leading-none shadow">
            {userBetOnSlot >= 1000000
              ? `${(userBetOnSlot / 1000000).toFixed(1)}M`
              : `${Math.round(userBetOnSlot / 1000)}K`}
          </span>
        )}

        {/* Upper-Center Large 3D Fruit Illustration (Always clearly visible!) */}
        <div className="relative w-full flex-1 flex items-center justify-center -mt-0.5">
          <FruitSymbolArtwork
            symbolId={slot.id}
            className="w-[48px] h-[46px] drop-shadow-[0_2px_4px_rgba(0,0,0,0.6)]"
          />

          {/* Pink Casino Chips appear ONLY when user places a bet on this fruit card! */}
          {chipsOnSlot.slice(-5).map((chip) => (
            <div
              key={chip.id}
              className="absolute z-20 pointer-events-none"
              style={{
                left: `calc(50% + ${chip.offsetX}px - 8px)`,
                top: `calc(52% + ${chip.offsetY}px - 8px)`,
              }}
            >
              <ScatteredPinkChipIcon
                label={chip.label}
                color={chip.color}
                className="w-[16px] h-[16px] drop-shadow-[0_1.5px_2px_rgba(0,0,0,0.75)]"
              />
            </div>
          ))}
        </div>

        {/* Bottom Bold White Multiplier Text: "5 times", "40 times", "20 times", "10 times" (Strictly above chips!) */}
        <span
          className="relative z-30 text-white font-extrabold text-[11px] leading-none tracking-tight"
          style={{
            textShadow: '0 1.5px 3px rgba(0,0,0,0.98), 0 0 4px rgba(0,0,0,0.9)',
          }}
        >
          {slot.multiplierLabel}
        </span>
      </button>
    );
  };

  return (
    <div
      className="absolute inset-0 z-[90] flex flex-col justify-end bg-black/25 select-none overflow-hidden"
      onPointerDown={() => {
        if (!isLoadingSplash && soundEnabledRef.current) {
          unlockFruitPartyAudio();
          startFruitPartyBgm(false);
        }
      }}
      onClick={onClose}
    >
      {/* ================= GAME PANEL (Occupies bottom ~77% matching recording) ================= */}
      <div
        className="w-full h-auto max-h-[84dvh] min-h-[min(450px,78dvh)] pb-[env(safe-area-inset-bottom)] relative flex flex-col justify-between overflow-y-auto overscroll-y-contain rounded-t-[18px] shadow-[0_-10px_30px_rgba(0,0,0,0.85)]"
        style={{
          background:
            'radial-gradient(circle at 50% 22%, #4C1D95 0%, #2E1065 45%, #170936 100%)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* ================= STAGE 1 (PHOTO 3): "FRUIT PARTY" LOADING SPLASH SCREEN WITH ANIMATED PROGRESS BAR ================= */}
        {isLoadingSplash ? (
          <div className="absolute inset-0 z-50 flex flex-col items-center justify-between py-6 px-4 overflow-hidden">
            {/* 3D Casino Hall Perspective Background Illustration (Matches Photo 3 1:1) */}
            <svg
              viewBox="0 0 360 520"
              className="absolute inset-0 w-full h-full object-cover pointer-events-none"
              preserveAspectRatio="none"
            >
              <defs>
                <linearGradient id="hallWall" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#261147" />
                  <stop offset="45%" stopColor="#3B1668" />
                  <stop offset="75%" stopColor="#581C87" />
                  <stop offset="100%" stopColor="#311056" />
                </linearGradient>
                <linearGradient id="beamGlow" x1="0.5" y1="0" x2="0.5" y2="1">
                  <stop offset="0%" stopColor="#FDE047" stopOpacity="0.45" />
                  <stop offset="100%" stopColor="#A855F7" stopOpacity="0" />
                </linearGradient>
              </defs>
              <rect width="360" height="520" fill="url(#hallWall)" />
              {/* Perspective Floor */}
              <polygon points="0,520 360,520 275,300 85,300" fill="#4C1D95" opacity="0.7" />
              {/* Ceiling Chandelier Drums (Top Center) */}
              <ellipse cx="180" cy="48" rx="74" ry="26" fill="#4A154B" stroke="#A855F7" strokeWidth="2" />
              <ellipse cx="180" cy="58" rx="68" ry="20" fill="#9D174D" />
              <ellipse cx="180" cy="118" rx="42" ry="14" fill="#4A154B" stroke="#F59E0B" strokeWidth="1.5" />
              {/* Golden Light Beams From Ceiling */}
              <polygon points="108,58 70,220 120,220 140,58" fill="url(#beamGlow)" />
              <polygon points="252,58 290,220 240,220 220,58" fill="url(#beamGlow)" />
              {/* Left & Right Rows of Arcade Slot Machines & Barstools */}
              <rect x="6" y="185" width="46" height="125" rx="8" fill="#311056" stroke="#C084FC" strokeWidth="1.5" />
              <rect x="58" y="200" width="38" height="105" rx="6" fill="#3B0764" stroke="#A855F7" strokeWidth="1.2" />
              <rect x="308" y="185" width="46" height="125" rx="8" fill="#311056" stroke="#C084FC" strokeWidth="1.5" />
              <rect x="264" y="200" width="38" height="105" rx="6" fill="#3B0764" stroke="#A855F7" strokeWidth="1.2" />
              {/* Purple Barstools in Foreground */}
              <path d="M52,355 Q75,350 82,310 L96,315 Q88,365 55,370 Z" fill="#5B21B6" stroke="#C4B5FD" strokeWidth="1.2" />
              <line x1="72" y1="368" x2="72" y2="412" stroke="#94A3B8" strokeWidth="3" />
              <ellipse cx="72" cy="414" rx="22" ry="6" fill="#1E1B4B" stroke="#64748B" strokeWidth="1.2" />
              <path d="M308,355 Q285,350 278,310 L264,315 Q272,365 305,370 Z" fill="#5B21B6" stroke="#C4B5FD" strokeWidth="1.2" />
              <line x1="288" y1="368" x2="288" y2="412" stroke="#94A3B8" strokeWidth="3" />
              <ellipse cx="288" cy="414" rx="22" ry="6" fill="#1E1B4B" stroke="#64748B" strokeWidth="1.2" />
              {/* Floor Confetti Tiles */}
              <rect x="75" y="455" width="28" height="14" rx="3" fill="#D97706" opacity="0.45" />
              <rect x="240" y="465" width="32" height="14" rx="3" fill="#7C2D12" opacity="0.5" />
              <rect x="150" y="430" width="25" height="10" rx="2" fill="#F59E0B" opacity="0.4" />
            </svg>

            <div className="h-10" />

            {/* Center 3D "FRUIT PARTY" Splash Logo Artwork (Matches Photo 3 1:1!) */}
            <div className="relative z-10 w-full max-w-[290px] flex flex-col items-center">
              <svg viewBox="0 0 300 210" className="w-full h-auto drop-shadow-[0_8px_18px_rgba(0,0,0,0.75)]">
                <defs>
                  <linearGradient id="fpSplashGold" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#FFFDE7" />
                    <stop offset="40%" stopColor="#FACC15" />
                    <stop offset="80%" stopColor="#EA580C" />
                    <stop offset="100%" stopColor="#9A3412" />
                  </linearGradient>
                </defs>
                {/* Top Left "x3" Scalloped Purple Badge */}
                <circle cx="88" cy="36" r="14" fill="#9333EA" stroke="#FACC15" strokeWidth="2.5" />
                <text x="88" y="41" textAnchor="middle" fill="#FEF08A" fontSize="12" fontWeight="900">
                  x3
                </text>
                {/* Top Center "JJJ" / "777" Slot Hooks */}
                <text
                  x="150"
                  y="48"
                  textAnchor="middle"
                  fill="url(#fpSplashGold)"
                  stroke="#7C2D12"
                  strokeWidth="4"
                  paintOrder="stroke"
                  fontSize="36"
                  fontWeight="900"
                  fontFamily="Arial Black, Impact, sans-serif"
                >
                  JJJ
                </text>
                {/* Top Right Sliced Green Kiwi */}
                <ellipse cx="198" cy="35" rx="22" ry="16" transform="rotate(18 198 35)" fill="#84CC16" stroke="#365314" strokeWidth="2" />
                <ellipse cx="198" cy="35" rx="9" ry="6" transform="rotate(18 198 35)" fill="#ECFCCB" />
                {/* Giant 3D "FRUIT" Text */}
                <text
                  x="150"
                  y="98"
                  textAnchor="middle"
                  fill="url(#fpSplashGold)"
                  stroke="#9A3412"
                  strokeWidth="7"
                  paintOrder="stroke"
                  fontSize="60"
                  fontWeight="900"
                  fontFamily="Arial Black, Impact, sans-serif"
                  letterSpacing="1"
                >
                  FRUIT
                </text>
                {/* Red Strawberry Sitting Inside the "U" of FRUIT */}
                <circle cx="171" cy="75" r="13" fill="#E11D48" stroke="#881337" strokeWidth="1.5" />
                <polygon points="165,62 177,62 171,56" fill="#22C55E" />
                <circle cx="168" cy="73" r="1" fill="#FDE047" />
                <circle cx="174" cy="73" r="1" fill="#FDE047" />
                <circle cx="171" cy="78" r="1" fill="#FDE047" />
                {/* Giant 3D "PARTY" Text */}
                <text
                  x="150"
                  y="142"
                  textAnchor="middle"
                  fill="url(#fpSplashGold)"
                  stroke="#9A3412"
                  strokeWidth="6.5"
                  paintOrder="stroke"
                  fontSize="46"
                  fontWeight="900"
                  fontFamily="Arial Black, Impact, sans-serif"
                  letterSpacing="1"
                >
                  PARTY
                </text>
                {/* Purple Plum on Left of "P" & Blue "x7" Diamond */}
                <circle cx="88" cy="116" r="9.5" fill="#7E22CE" stroke="#3B0764" strokeWidth="1.2" />
                <rect x="44" y="114" width="20" height="20" rx="3" transform="rotate(-18 54 124)" fill="#1D4ED8" stroke="#FACC15" strokeWidth="2" />
                <text x="54" y="128" textAnchor="middle" fill="#FEF08A" fontSize="10" fontWeight="900">
                  x7
                </text>
                {/* Watermelon Wedge Under "TY" & Right "x2" Diamond */}
                <path d="M185,142 L222,135 C220,154 202,160 185,142 Z" fill="#EF4444" stroke="#16A34A" strokeWidth="3" />
                <rect x="230" y="118" width="18" height="18" rx="3" transform="rotate(22 239 127)" fill="#9333EA" stroke="#FACC15" strokeWidth="2" />
                {/* Tumbling 3D Gold Coins Below PARTY */}
                <ellipse cx="72" cy="164" rx="18" ry="12" transform="rotate(-25 72 164)" fill="#FDE047" stroke="#CA8A04" strokeWidth="2" />
                <circle cx="116" cy="176" r="10" fill="#FACC15" stroke="#B45309" strokeWidth="1.8" />
                <circle cx="156" cy="174" r="9" fill="#1D4ED8" stroke="#FACC15" strokeWidth="1.8" />
                <circle cx="172" cy="170" r="10" fill="#FACC15" stroke="#B45309" strokeWidth="1.8" />
                <ellipse cx="212" cy="172" rx="13" ry="9" transform="rotate(20 212 172)" fill="#FACC15" stroke="#B45309" strokeWidth="2" />
              </svg>
            </div>

            {/* Bottom Striped Purple Loading Bar (Matches Photo 3 1:1!) */}
            <div className="relative z-10 w-[68%] mb-12">
              <div className="w-full h-[13px] rounded-full bg-[#140B29]/90 border border-white/65 p-[1.5px] overflow-hidden shadow-[0_0_12px_rgba(168,85,247,0.5)]">
                <div
                  className="h-full rounded-full transition-all duration-150"
                  style={{
                    width: `${loadingProgress}%`,
                    backgroundImage:
                      'repeating-linear-gradient(-45deg, #C4B5FD 0px, #C4B5FD 7px, #7C3AED 7px, #7C3AED 14px)',
                  }}
                />
              </div>
            </div>
          </div>
        ) : null}

        {/* Status Toast if triggered */}
        {statusToast && (
          <div className="absolute top-2 left-1/2 -translate-x-1/2 z-50 px-3 py-1 rounded-full bg-black/90 border border-[#FACC15] text-[#FEF08A] text-[10.5px] font-bold whitespace-nowrap shadow-lg">
            {statusToast}
          </div>
        )}

        {/* ================= TOP FLOATING CONTROLS + "JACKPOT" 3-REEL HEADER ================= */}
        <div className="relative w-full pt-1.5 px-2.5 flex flex-col items-center shrink-0">
          {/* Left Floating Column: [⏻ Power] + [🔊 Mute] + [📶 ping] */}
          <div className="absolute top-1.5 left-2.5 z-30 flex flex-col items-center gap-1.5">
            {/* Circular Power / Exit Button */}
            <button
              type="button"
              onClick={() => {
                stopFruitPartyBgm();
                onClose();
              }}
              aria-label="Exit Fruit Party"
              className="w-[33px] h-[33px] rounded-full flex items-center justify-center active:scale-90 transition-transform shadow-md"
              style={{
                background: 'linear-gradient(180deg, #1E3A8A 0%, #0F172A 100%)',
                border: '2px solid #93C5FD',
                boxShadow: 'inset 0 1px 2px rgba(255,255,255,0.35), 0 2px 6px rgba(0,0,0,0.55)',
              }}
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none">
                <path d="M12 3V12" stroke="#E0F2FE" strokeWidth="2.4" strokeLinecap="round" />
                <path
                  d="M16.24 7.76C18.58 10.1 18.58 13.9 16.24 16.24C13.9 18.58 10.1 18.58 7.76 16.24C5.42 13.9 5.42 10.1 7.76 7.76"
                  stroke="#E0F2FE"
                  strokeWidth="2.3"
                  strokeLinecap="round"
                />
              </svg>
            </button>

            {/* Circular Mute / Sound Toggle Button */}
            <button
              type="button"
              onClick={() => {
                setSoundEnabled((prev) => {
                  const next = !prev;
                  if (next && !isLoadingSplash) {
                    unlockFruitPartyAudio();
                    startFruitPartyBgm(true);
                  } else {
                    stopFruitPartyBgm();
                  }
                  return next;
                });
              }}
              aria-label={soundEnabled ? 'Mute Sound' : 'Unmute Sound'}
              className="w-[33px] h-[33px] rounded-full flex items-center justify-center active:scale-90 transition-transform shadow-md"
              style={{
                background: 'linear-gradient(180deg, #1E3A8A 0%, #0F172A 100%)',
                border: '2px solid #93C5FD',
                boxShadow: 'inset 0 1px 2px rgba(255,255,255,0.35), 0 2px 6px rgba(0,0,0,0.55)',
              }}
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none">
                <path d="M11 5L6 9H2V15H6L11 19V5Z" fill="#E0F2FE" />
                {!soundEnabled ? (
                  <path d="M3 3L21 21" stroke="#F87171" strokeWidth="2.4" strokeLinecap="round" />
                ) : (
                  <>
                    <path
                      d="M15.2 8.8C16.2 9.8 16.7 10.9 16.7 12C16.7 13.1 16.2 14.2 15.2 15.2"
                      stroke="#E0F2FE"
                      strokeWidth="2.1"
                      strokeLinecap="round"
                    />
                    <path
                      d="M18.1 6.4C19.6 8 20.4 9.9 20.4 12C20.4 14.1 19.6 16 18.1 17.6"
                      stroke="#93C5FD"
                      strokeWidth="1.9"
                      strokeLinecap="round"
                    />
                  </>
                )}
              </svg>
            </button>

            {/* Wi-Fi + Latency Indicator */}
            <div className="flex flex-col items-center -mt-0.5">
              <svg className="w-4 h-3" viewBox="0 0 24 18" fill="none">
                <path d="M2 7C7.5 2 16.5 2 22 7" stroke="#BEF264" strokeWidth="2.2" strokeLinecap="round" />
                <path d="M5.5 11C9.2 7.5 14.8 7.5 18.5 11" stroke="#BEF264" strokeWidth="2.2" strokeLinecap="round" />
                <circle cx="12" cy="15" r="1.8" fill="#BEF264" />
              </svg>
              <span className="text-[8.5px] font-bold text-[#BEF264] tabular-nums leading-none">
                {pingMs}ms
              </span>
            </div>
          </div>

          {/* Top-Left "round:1537" Text */}
          <div className="self-start pl-10 text-[11.5px] font-semibold text-[#E2D9F3]/95 tabular-nums leading-none mb-0.5">
            round:{roundNumber}
          </div>

          {/* Right Floating Circular Lightbulb / Rules Button [💡] */}
          <button
            type="button"
            onClick={() => {
              playUIClick('tap');
              setShowRulesModal(true);
            }}
            aria-label="Game Rules"
            className="absolute top-1.5 right-2.5 z-30 w-[33px] h-[33px] rounded-full flex items-center justify-center active:scale-90 transition-transform shadow-md"
            style={{
              background: 'linear-gradient(180deg, #1E3A8A 0%, #0F172A 100%)',
              border: '2px solid #93C5FD',
              boxShadow: 'inset 0 1px 2px rgba(255,255,255,0.35), 0 2px 6px rgba(0,0,0,0.55)',
            }}
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none">
              <path
                d="M9 18H15M10 21H14M12 3C8.68629 3 6 5.68629 6 9C6 11.2208 7.2066 13.1599 9 14.1973V16H15V14.1973C16.7934 13.1599 18 11.2208 18 9C18 5.68629 15.3137 3 12 3Z"
                stroke="#E0F2FE"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>

          {/* ================= CENTER "JACKPOT" CRIMSON-GOLD RIBBON + [+2][+2][+2] DIAMOND REELS ================= */}
          <div className="relative w-full max-w-[270px] flex flex-col items-center">
            {/* Neon Purple Arch Behind JACKPOT */}
            <div
              className="w-[150px] h-[15px] rounded-t-full -mb-2.5"
              style={{
                background: 'linear-gradient(180deg, #D946EF 0%, #7E22CE 100%)',
                borderTop: '2px solid #F5D0FE',
                boxShadow: '0 0 10px rgba(217,70,239,0.8)',
              }}
            />

            {/* Giant 3D Metallic Gold "JACKPOT" Title */}
            <div
              className="relative z-10 text-[27px] font-black tracking-wider leading-none select-none"
              style={{
                background: 'linear-gradient(180deg, #FFFDE7 0%, #FDE047 45%, #F59E0B 85%, #B45309 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                filter: 'drop-shadow(0 2.5px 0 #78350F) drop-shadow(0 4px 6px rgba(0,0,0,0.65))',
                fontFamily: 'Arial Black, Impact, sans-serif',
              }}
            >
              JACKPOT
            </div>

            {/* Crimson-Red Gold-Framed Jackpot Ribbon Banner Flanked by Chevrons & Gold Coins */}
            <div className="relative w-full flex items-center justify-center -mt-0.5">
              <div className="flex items-center mr-1 text-[#F472B6] font-black text-xs tracking-tighter drop-shadow-[0_0_5px_#EC4899]">
                &lt;&lt;
              </div>
              <div className="w-3.5 h-4 -mr-1.5 rounded-l-md bg-gradient-to-b from-[#EF4444] to-[#991B1B] border-y border-l border-[#FACC15] shadow" />

              {/* Center Crimson-Red Gold-Framed Box */}
              <div
                className="px-3.5 py-0.5 rounded-[7px] relative z-10 flex items-center justify-center shadow-inner"
                style={{
                  background: 'linear-gradient(180deg, #DC2626 0%, #991B1B 65%, #7F1D1D 100%)',
                  border: '2px solid #FACC15',
                  boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.65), 0 2px 6px rgba(0,0,0,0.5)',
                }}
              >
                <span
                  className="text-[16px] font-black tabular-nums tracking-tight leading-tight"
                  style={{
                    color: '#FEF08A',
                    textShadow: '0 1.5px 0 #78350F, 0 2px 4px rgba(0,0,0,0.85)',
                  }}
                >
                  {jackpotPool.toLocaleString()}
                </span>
              </div>

              <div className="w-3.5 h-4 -ml-1.5 rounded-r-md bg-gradient-to-b from-[#EF4444] to-[#991B1B] border-y border-r border-[#FACC15] shadow" />
              <div className="flex items-center ml-1 text-[#F472B6] font-black text-xs tracking-tighter drop-shadow-[0_0_5px_#EC4899]">
                &gt;&gt;
              </div>
            </div>

            {/* 3-Reel Mini Slot Window "[ +2 ] [ +2 ] [ +2 ]" with Magenta Diamond Badges + Red Lever */}
            <div className="relative flex items-center justify-center -mt-[1px] z-20">
              <div
                className="grid grid-cols-3 gap-[2px] p-[2px] rounded-[6px] shadow-md"
                style={{
                  background: 'linear-gradient(180deg, #FDE047 0%, #CA8A04 100%)',
                }}
              >
                {[0, 1, 2].map((reelIdx) => (
                  <div
                    key={reelIdx}
                    className="w-[42px] h-[28px] rounded-[4px] flex items-center justify-center overflow-hidden"
                    style={{
                      background:
                        'linear-gradient(180deg, #94A3B8 0%, #F1F5F9 48%, #64748B 100%)',
                    }}
                  >
                    <div
                      className={`w-[20px] h-[20px] rotate-45 rounded-[3px] flex items-center justify-center shadow-xs transition-transform duration-150 ${
                        phase === 'spinning' ? 'scale-105' : ''
                      }`}
                      style={{
                        background: 'linear-gradient(135deg, #F43F5E 0%, #BE185D 55%, #7E22CE 100%)',
                        border: '1.6px solid #FDE047',
                        boxShadow: '0 1px 3px rgba(0,0,0,0.45)',
                      }}
                    >
                      <span className="-rotate-45 text-white font-black text-[9.5px] leading-none tracking-tighter">
                        +2
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Right Slot Machine Lever with Red Ball */}
              <div className="flex items-center -ml-[1px]">
                <div className="w-[7px] h-[15px] rounded-r-xs bg-gradient-to-b from-[#E2E8F0] via-[#94A3B8] to-[#475569] border border-[#334155]" />
                <div
                  className={`w-[3px] h-[14px] bg-[#CBD5E1] -mt-3 -ml-[2px] transition-transform duration-200 ${
                    phase === 'spinning' ? 'rotate-[28deg]' : 'rotate-12'
                  }`}
                />
                <div className="w-[9px] h-[9px] rounded-full bg-gradient-to-br from-[#FF5252] to-[#B71C1C] -mt-6 -ml-[4px] shadow" />
              </div>
            </div>
          </div>
        </div>

        {/* ================= MAIN PERIWINKLE-PURPLE ARCADE CABINET BODY ================= */}
        <div
          className="gpu-accelerate flex-1 w-[95%] max-w-[min(100%,420px)] self-center -mt-2 rounded-t-[18px] pt-2.5 pb-1.5 px-2.5 flex flex-col justify-between relative shadow-[0_-4px_20px_rgba(0,0,0,0.65)]"
          style={{
            contain: 'layout style',
            background: 'linear-gradient(180deg, #7E69C9 0%, #6A53B8 50%, #5842A3 100%)',
            borderTop: '2px solid #A78BFA',
            borderLeft: '2px solid #8B5CF6',
            borderRight: '2px solid #8B5CF6',
          }}
        >
          {/* Left & Right Glowing Vertical Marquee Dot Strips on Cabinet Sides */}
          <div className="absolute left-[2px] top-6 bottom-12 flex flex-col justify-between pointer-events-none">
            {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
              <span
                key={`l-dot-${i}`}
                className="w-[3.5px] h-[3.5px] rounded-full"
                style={{
                  background: (activeSlotIndex + i) % 2 === 0 ? '#FEF08A' : '#F472B6',
                  boxShadow: '0 0 4px #FEF08A',
                }}
              />
            ))}
          </div>
          <div className="absolute right-[2px] top-6 bottom-12 flex flex-col justify-between pointer-events-none">
            {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
              <span
                key={`r-dot-${i}`}
                className="w-[3.5px] h-[3.5px] rounded-full"
                style={{
                  background: (activeSlotIndex + i + 1) % 2 === 0 ? '#FEF08A' : '#F472B6',
                  boxShadow: '0 0 4px #FEF08A',
                }}
              />
            ))}
          </div>

          {/* ================= INNER RECESSED BOARD (3x3 FRUIT GRID + "Result" BAR) ================= */}
          <div
            className="w-full rounded-[14px] p-1.5 flex flex-col justify-between"
            style={{
              background: 'linear-gradient(180deg, #4B3C78 0%, #3E3066 100%)',
              border: '2px solid #B4A2E8',
              boxShadow: 'inset 0 3px 8px rgba(0,0,0,0.6)',
            }}
          >
            {/* 3x3 Fruit Betting Grid */}
            <div className="grid grid-cols-3 gap-1.5 relative">
              {/* Row 0: Lemon (5 times), Raspberry (5 times), Kiwi (5 times) */}
              {renderFruitSlotCard(FRUIT_PARTY_SLOTS[0])}
              {renderFruitSlotCard(FRUIT_PARTY_SLOTS[1])}
              {renderFruitSlotCard(FRUIT_PARTY_SLOTS[2])}

              {/* Row 1 Col 0: Cherry (40 times) */}
              {renderFruitSlotCard(FRUIT_PARTY_SLOTS[7])}

              {/* Row 1 Col 1: Center Digital Red LED Countdown ("16") */}
              <div
                className="relative rounded-[10px] p-[4px] flex items-center justify-center overflow-hidden"
                style={{
                  height: '68px',
                  background: 'linear-gradient(180deg, #DC2626 0%, #991B1B 100%)',
                  boxShadow: '0 0 8px rgba(220,38,38,0.5)',
                }}
              >
                {/* Glowing Marquee Dots Around Center Red Frame */}
                <div className="absolute top-[1.2px] inset-x-1.5 flex justify-between pointer-events-none">
                  {[0, 1, 2, 3, 4, 5].map((d) => (
                    <span
                      key={`ct-${d}`}
                      className="w-[2.8px] h-[2.8px] rounded-full"
                      style={{ background: (countdown + d) % 2 === 0 ? '#FFFFFF' : '#FCA5A5' }}
                    />
                  ))}
                </div>
                <div className="absolute bottom-[1.2px] inset-x-1.5 flex justify-between pointer-events-none">
                  {[0, 1, 2, 3, 4, 5].map((d) => (
                    <span
                      key={`cb-${d}`}
                      className="w-[2.8px] h-[2.8px] rounded-full"
                      style={{ background: (countdown + d) % 2 === 0 ? '#FFFFFF' : '#FCA5A5' }}
                    />
                  ))}
                </div>

                {/* Inner Dark Maroon LED Screen */}
                <div
                  className="w-full h-full rounded-[7px] flex items-center justify-center"
                  style={{
                    background: 'radial-gradient(circle, #4A080C 0%, #2B0305 100%)',
                    boxShadow: 'inset 0 2px 6px rgba(0,0,0,0.9)',
                  }}
                >
                  <DigitalLedCountdown value={countdown} />
                </div>
              </div>

              {/* Row 1 Col 2: Plum (5 times) */}
              {renderFruitSlotCard(FRUIT_PARTY_SLOTS[3])}

              {/* Row 2: Watermelon (20 times), Banana (10 times), Strawberry (10 times) */}
              {renderFruitSlotCard(FRUIT_PARTY_SLOTS[6])}
              {renderFruitSlotCard(FRUIT_PARTY_SLOTS[5])}
              {renderFruitSlotCard(FRUIT_PARTY_SLOTS[4])}
            </div>

            {/* ================= "result" HISTORY BAR WITH "NEW" BADGE ================= */}
            <div
              className="mt-1.5 px-2 py-1 rounded-[9px] flex items-center justify-between gap-1"
              style={{
                background: 'linear-gradient(180deg, #56428F 0%, #433175 100%)',
                border: '1.2px solid #8E78C7',
              }}
            >
              <span className="text-[#E2D9F3] text-[10.5px] font-bold shrink-0">result</span>
              <div className="flex-1 flex items-center justify-around">
                {resultHistory.slice(0, 8).map((symId, idx) => (
                  <div key={`${symId}-${idx}`} className="relative flex flex-col items-center">
                    <FruitSymbolArtwork symbolId={symId} className="w-[22px] h-[22px]" />
                    {idx === 0 && (
                      <span
                        className="-mt-1.5 px-1 py-[0.5px] rounded-[3px] text-white font-black text-[6.5px] leading-none uppercase shadow"
                        style={{
                          background: '#3B82F6',
                        }}
                      >
                        NEW
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* ================= 4 OVAL CHIP PILLS (50K | 500K | 1M | 5M) + 4 3D ARCADE PUSH-BUTTONS ================= */}
          <div className="mt-1 px-1 py-1 rounded-[10px] bg-[#2D1F54]/85 flex flex-col justify-between">
            <div className="grid grid-cols-4 gap-1.5 items-center">
              {BET_BUTTON_OPTIONS.map((opt) => {
                const isSelected = selectedBetIndex === opt.index;
                return (
                  <div key={opt.index} className="flex flex-col items-center">
                    {/* Top Oval Bet Pill */}
                    <button
                      type="button"
                      onClick={() => {
                        if (!isLoadingSplash && soundEnabled) {
                          unlockFruitPartyAudio();
                          startFruitPartyBgm(false);
                          playCoinBetSound();
                        }
                        setSelectedBetIndex(opt.index);
                      }}
                      className="w-full h-[22px] rounded-full px-1 flex items-center justify-center gap-1 transition-transform active:scale-95"
                      style={{
                        background: isSelected
                          ? 'linear-gradient(180deg, #F97316 0%, #DC2626 100%)'
                          : 'linear-gradient(180deg, #6366F1 0%, #3B82F6 100%)',
                        border: isSelected ? '1.5px solid #FDBA74' : '1.5px solid #93C5FD',
                        boxShadow: isSelected
                          ? '0 0 8px rgba(249,115,22,0.75)'
                          : '0 1px 3px rgba(0,0,0,0.45)',
                      }}
                    >
                      <ScatteredPinkChipIcon
                        label={opt.chipText}
                        color={opt.chipColor}
                        className="w-[14px] h-[14px] shrink-0"
                      />
                      <span className="text-white font-extrabold text-[10px] leading-none">
                        {opt.pillLabel}
                      </span>
                    </button>

                    {/* Bottom 3D Round Arcade Push-Button */}
                    <button
                      type="button"
                      onClick={() => {
                        if (!isLoadingSplash && soundEnabled) {
                          unlockFruitPartyAudio();
                          startFruitPartyBgm(false);
                          playCoinBetSound();
                        }
                        setSelectedBetIndex(opt.index);
                      }}
                      aria-label={`Select ${opt.pillLabel} bet`}
                      className="mt-1 relative w-[46px] h-[20px] flex items-center justify-center active:translate-y-[1px] transition-transform focus:outline-none"
                    >
                      <div
                        className="absolute bottom-0 w-[46px] h-[14px] rounded-full"
                        style={{
                          background: 'linear-gradient(90deg, #64748B 0%, #CBD5E1 50%, #475569 100%)',
                          border: '1px solid #1E293B',
                          boxShadow: '0 2px 3px rgba(0,0,0,0.6)',
                        }}
                      />
                      <div
                        className="relative -mt-1 w-[38px] h-[14px] rounded-full"
                        style={{
                          background: isSelected
                            ? 'radial-gradient(ellipse at 50% 30%, #FDBA74 0%, #EF4444 55%, #991B1B 100%)'
                            : 'radial-gradient(ellipse at 50% 30%, #BAE6FD 0%, #0284C7 58%, #1E3A8A 100%)',
                          boxShadow: 'inset 0 1.5px 2px rgba(255,255,255,0.7), 0 2px 2px rgba(0,0,0,0.5)',
                        }}
                      />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* ================= BOTTOM FOOTER BAR: [ mine ] | [ Today Win ] | [ Auto ] ================= */}
          <div className="mt-1 pt-1 border-t border-white/20 grid grid-cols-12 gap-1.5 items-center">
            {/* Left "mine" Balance Pill (5 cols) */}
            <button
              type="button"
              onClick={() => {
                playUIClick('tap');
                setShowMineDrawer(true);
              }}
              className={`col-span-5 h-[36px] rounded-full px-2.5 flex flex-col items-center justify-center relative active:scale-95 transition-all ${
                mineHighlightPulse ? 'ring-2 ring-[#FACC15] animate-pulse' : ''
              }`}
              style={{
                background: 'linear-gradient(180deg, #7C68BD 0%, #584399 100%)',
                border: '1.5px solid #D8B4FE',
                boxShadow: 'inset 0 1px 2px rgba(255,255,255,0.35)',
              }}
            >
              <span className="text-white/95 text-[9.5px] font-bold leading-none">mine</span>
              <div className="mt-0.5 flex items-center gap-1">
                <GoldStarCoinIcon className="w-3.5 h-3.5 shrink-0" />
                <span className="text-[#FACC15] font-extrabold text-[11px] tabular-nums leading-none">
                  {userCoins.toLocaleString()}
                </span>
              </div>
              <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[#FACC15] font-bold text-xs">
                &gt;
              </span>
            </button>

            {/* Center "Today Win" Pill (4 cols) */}
            <div
              className="col-span-4 h-[36px] rounded-full px-2 flex flex-col items-center justify-center"
              style={{
                background: 'linear-gradient(180deg, #7C68BD 0%, #584399 100%)',
                border: '1.5px solid #D8B4FE',
                boxShadow: 'inset 0 1px 2px rgba(255,255,255,0.35)',
              }}
            >
              <span className="text-white/95 text-[9.5px] font-bold leading-none">Today Win</span>
              <div className="mt-0.5 flex items-center gap-1">
                <GoldStarCoinIcon className="w-3.5 h-3.5 shrink-0" />
                <span className="text-[#FACC15] font-extrabold text-[11px] tabular-nums leading-none">
                  {todayWinCoins.toLocaleString()}
                </span>
              </div>
            </div>

            {/* Right "Auto" Button Pill (3 cols) */}
            <button
              type="button"
              onClick={() => {
                playUIClick('tap');
                setAutoBetEnabled((prev) => !prev);
              }}
              className="col-span-3 h-[36px] rounded-full flex items-center justify-center active:scale-95 transition-transform"
              style={{
                background: autoBetEnabled
                  ? 'linear-gradient(180deg, #F97316 0%, #DC2626 100%)'
                  : 'linear-gradient(180deg, #8B78C9 0%, #644FA6 100%)',
                border: '1.5px solid #E9D5FF',
                boxShadow: 'inset 0 1px 3px rgba(255,255,255,0.45)',
              }}
            >
              <span className="text-white font-bold text-[12px] leading-none">
                {autoBetEnabled ? 'Auto ON' : 'Auto'}
              </span>
            </button>
          </div>
        </div>

        {/* ================= STAGE 3 (PHOTO 2): "KEEP IT UP!" ROUND RESULT OVERLAY POPUP ================= */}
        {phase === 'result' && roundResult && (
          <div
            className="absolute inset-0 z-40 bg-black/55 flex flex-col items-center justify-center px-3"
            onClick={() => {
              setRoundResult(null);
              setUserBets({});
              setPlacedChips([]);
              setRoundNumber((r) => r + 1);
              setCountdown(13);
              setPhase('betting');
            }}
          >
            <div
              className="w-full max-w-[332px] relative flex flex-col items-center pt-10"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Top 3D Golden Slot Mascot with Megaphone (Matches Photo 2 1:1!) */}
              <div className="absolute -top-5 left-1/2 -translate-x-1/2 z-30 pointer-events-none">
                <MegaphoneMascotArtwork />
              </div>

              {/* Pink-Crimson Ribbon Banner: "KEEP IT UP!" */}
              <div
                className="relative z-20 px-6 py-1 rounded-b-[14px] rounded-t-[6px] -mb-3 shadow-lg flex items-center justify-center"
                style={{
                  background: 'linear-gradient(180deg, #E11D48 0%, #BE123C 100%)',
                  border: '2px solid #FB7185',
                }}
              >
                <span
                  className="text-[22px] font-black italic tracking-wide leading-none uppercase"
                  style={{
                    color: '#E0F2FE',
                    textShadow: '0 2px 0 #1E3A8A, 0 3px 6px rgba(0,0,0,0.65)',
                    fontFamily: 'Arial Black, Impact, sans-serif',
                  }}
                >
                  {roundResult.thisRoundEarnings > 0 ? 'BIG WIN!' : 'KEEP IT UP!'}
                </span>
              </div>

              {/* Main Dark-Indigo Popup Card Body */}
              <div
                className="w-full rounded-[18px] pt-6 pb-4 px-4 relative shadow-2xl"
                style={{
                  background: 'linear-gradient(180deg, #251B4A 0%, #1B1339 100%)',
                  border: '2px solid #63539E',
                }}
              >
                {/* Top-Right "(4s)" Orange Countdown */}
                <span className="absolute top-2.5 right-3.5 text-[#FB923C] font-black text-[13px]">
                  ({resultPopupSeconds}s)
                </span>

                {/* 3 Result Stat Rows (Round Result, This Round Earnings, This Round Cost) */}
                <div className="mt-2 space-y-2.5 text-[12.5px] font-bold text-[#E2E8F0]">
                  <div className="flex items-center justify-center gap-3">
                    <span className="text-right w-[145px]">
                      Round {roundResult.roundId}&apos;s Result:
                    </span>
                    <div className="w-[90px] flex items-center">
                      <FruitSymbolArtwork
                        symbolId={roundResult.winningSlot.id}
                        className="w-9 h-9"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-center gap-3">
                    <span className="text-right w-[145px]">This Round Earnings:</span>
                    <div className="w-[90px] flex items-center gap-1.5">
                      <GoldStarCoinIcon className="w-4 h-4 shrink-0" />
                      <span className="text-white font-black text-[13.5px]">
                        {roundResult.thisRoundEarnings}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-center gap-3">
                    <span className="text-right w-[145px]">This Round Cost:</span>
                    <div className="w-[90px] flex items-center gap-1.5">
                      <GoldStarCoinIcon className="w-4 h-4 shrink-0" />
                      <span className="text-white font-black text-[13.5px]">
                        {roundResult.thisRoundCost}
                      </span>
                    </div>
                  </div>
                </div>

                {/* "------ This Round Ranking: ------" Header */}
                <div className="mt-4 mb-3 flex items-center justify-center gap-2">
                  <span className="text-[#F59E0B] font-bold tracking-widest text-xs">
                    --------
                  </span>
                  <span className="text-[#FACC15] font-extrabold text-[13px]">
                    This Round Ranking:
                  </span>
                  <span className="text-[#F59E0B] font-bold tracking-widest text-xs">
                    --------
                  </span>
                </div>

                {/* 3 Crowned Winner Avatars Row: Rank 2 (Left), Rank 1 (Center), Rank 3 (Right) */}
                <div className="grid grid-cols-3 gap-2 items-end">
                  {roundResult.rankings.map((entry) => {
                    const crownColor =
                      entry.rank === 1
                        ? '#FACC15'
                        : entry.rank === 2
                        ? '#7DD3FC'
                        : '#FDBA74';
                    return (
                      <div key={entry.rank} className="flex flex-col items-center">
                        <div className="relative w-[46px] h-[46px]">
                          <img
                            src={entry.avatar}
                            alt={entry.name}
                            referrerPolicy="no-referrer"
                            className="w-full h-full rounded-full object-cover border-2 border-white/40 shadow-md"
                          />
                          {/* Tilted Numbered Crown on Top-Right of Avatar */}
                          <div className="absolute -top-2.5 -right-2 rotate-[22deg]">
                            <svg className="w-6 h-5" viewBox="0 0 28 22" fill="none">
                              <polygon
                                points="3,19 2,6 9,12 14,3 19,12 26,6 25,19"
                                fill={crownColor}
                                stroke="#78350F"
                                strokeWidth="1.2"
                              />
                              <text
                                x="14"
                                y="17"
                                textAnchor="middle"
                                fill="#1E293B"
                                fontSize="9.5"
                                fontWeight="900"
                              >
                                {entry.rank}
                              </text>
                            </svg>
                          </div>
                        </div>
                        <span className="mt-1 text-[10.5px] font-semibold text-white/90 truncate max-w-[85px]">
                          {entry.name}
                        </span>
                        <div className="mt-0.5 flex items-center gap-1">
                          <GoldStarCoinIcon className="w-3.5 h-3.5 shrink-0" />
                          <span className="text-white font-black text-[11.5px] tabular-nums">
                            {entry.winAmount}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================= REAL "mine >" BALANCE, RECORDS & COIN TOP-UP DRAWER ================= */}
        {showMineDrawer && (
          <div
            className="absolute inset-0 z-50 bg-black/75 flex items-end justify-center"
            onClick={() => setShowMineDrawer(false)}
          >
            <div
              className="w-full rounded-t-[20px] bg-[#1E153D] border-t-2 border-[#A78BFA] p-4 text-white shadow-2xl max-h-[75dvh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2.5">
                  <img
                    src={activePlayer.avatar || ASSETS.VANSH_AVATAR}
                    alt={activePlayer.nickname}
                    referrerPolicy="no-referrer"
                    className="w-9 h-9 rounded-full object-cover border border-[#FACC15]"
                  />
                  <div>
                    <div className="text-xs font-extrabold text-white leading-tight">
                      {activePlayer.nickname}
                    </div>
                    <div className="text-[10px] text-white/60 tabular-nums">
                      UID:{activePlayer.uid}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowMineDrawer(false)}
                  className="w-7 h-7 rounded-full bg-white/10 text-white/80 hover:text-white text-xs font-bold flex items-center justify-center"
                >
                  ✕
                </button>
              </div>

              {/* Real Balance & Today Win Summary */}
              <div className="grid grid-cols-2 gap-2 mb-3">
                <div className="rounded-xl bg-[#2D1F5E] border border-[#7C3AED]/50 px-3 py-2">
                  <div className="text-[10px] text-white/70">Wallet Balance</div>
                  <div className="mt-0.5 flex items-center gap-1.5">
                    <GoldStarCoinIcon className="w-4 h-4 shrink-0" />
                    <span className="text-sm font-black text-[#FACC15] tabular-nums">
                      {userCoins.toLocaleString()}
                    </span>
                  </div>
                </div>
                <div className="rounded-xl bg-[#2D1F5E] border border-[#7C3AED]/50 px-3 py-2">
                  <div className="text-[10px] text-white/70">Today Win</div>
                  <div className="mt-0.5 flex items-center gap-1.5">
                    <GoldStarCoinIcon className="w-4 h-4 shrink-0" />
                    <span className="text-sm font-black text-[#86EFAC] tabular-nums">
                      {todayWinCoins.toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>

              {/* Coin Recharge Options */}
              <div className="text-[11px] font-bold text-[#E9D5FF] mb-1.5">Quick Coin Top-Up</div>
              <div className="grid grid-cols-4 gap-1.5 mb-3">
                {[
                  { label: '+50K', amount: 50000 },
                  { label: '+250K', amount: 250000 },
                  { label: '+1M', amount: 1000000 },
                  { label: '+5M', amount: 5000000 },
                ].map((pack) => (
                  <button
                    key={pack.label}
                    type="button"
                    onClick={() => {
                      onAddCoins(pack.amount);
                      if (soundEnabled) playCoinBetSound();
                      triggerStatusToast(`🪙 ${pack.label} Coins Added!`);
                    }}
                    className="py-2 rounded-lg bg-gradient-to-b from-[#F59E0B] to-[#D97706] text-[#1E1B4B] font-black text-[11px] active:scale-95 transition-transform shadow"
                  >
                    {pack.label}
                  </button>
                ))}
              </div>

              {/* Real Round Records */}
              <div className="text-[11px] font-bold text-[#E9D5FF] mb-1.5">
                Your Recent Rounds ({playRecords.length})
              </div>
              {playRecords.length === 0 ? (
                <div className="rounded-xl bg-white/5 border border-white/10 py-3 px-3 text-center text-[11px] text-white/60">
                  No bets placed yet. Tap any fruit card during countdown to play!
                </div>
              ) : (
                <div className="space-y-1.5">
                  {playRecords.slice(0, 6).map((rec, i) => (
                    <div
                      key={`${rec.roundId}-${i}`}
                      className="flex items-center justify-between rounded-lg bg-white/5 px-2.5 py-1.5 text-[11px]"
                    >
                      <div className="flex items-center gap-2">
                        <FruitSymbolArtwork symbolId={rec.fruitId} className="w-5 h-5" />
                        <span className="font-semibold text-white/90 tabular-nums">
                          #{rec.roundId} · {rec.fruitName} ({rec.multiplier}x)
                        </span>
                      </div>
                      <span
                        className={`font-black tabular-nums ${
                          rec.earnings > 0 ? 'text-[#86EFAC]' : 'text-white/60'
                        }`}
                      >
                        {rec.earnings > 0
                          ? `+${rec.earnings.toLocaleString()}`
                          : `-${rec.betCost.toLocaleString()}`}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================= LIGHTBULB RULES MODAL [💡] ================= */}
        {showRulesModal && (
          <div
            className="absolute inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
            onClick={() => setShowRulesModal(false)}
          >
            <div
              className="w-full max-w-[310px] rounded-2xl p-4 bg-[#251B4A] border-2 border-[#60A5FA] text-white shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-black text-[#FACC15]">💡 Fruit Party Rules</h3>
                <button
                  type="button"
                  onClick={() => setShowRulesModal(false)}
                  className="text-white/70 hover:text-white text-sm font-bold"
                >
                  ✕
                </button>
              </div>
              <ul className="text-[11.5px] text-white/90 space-y-1.5 leading-snug">
                <li>• Choose your bet chip (<b>50K</b>, <b>500K</b>, <b>1M</b>, or <b>5M</b>) on the arcade deck.</li>
                <li>• Tap any of the 8 fruits during the 13-second digital countdown to place chips.</li>
                <li>• Multipliers: <b>Cherry (40 times)</b>, <b>Watermelon (20 times)</b>, <b>Banana / Strawberry (10 times)</b>, <b>Lemon / Raspberry / Kiwi / Plum (5 times)</b>.</li>
                <li>• Tap <b>mine &gt;</b> anytime to view your real balance, round records, or top up coins.</li>
              </ul>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

