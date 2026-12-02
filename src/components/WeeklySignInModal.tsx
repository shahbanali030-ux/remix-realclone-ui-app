import React, { useState, useEffect, useRef } from 'react';
import { playUIClick } from '../utils/uiSound';

export interface WeeklySignInState {
  weekMondayKey: string;
  signedDays: number; // 1 (Mon) to 7 (Sun)
  lastClaimedDateStr: string;
}

const STORAGE_KEY_PREFIX = 'cheery_star_weekly_signin_v2_';

/**
 * Returns the YYYY-MM-DD string for Monday of the current week.
 * Ensures that every Monday automatically starts a fresh 7-day reward cycle (Mon = 1 ... Sun = 7).
 */
export function getMondayOfCurrentWeek(now = new Date()): string {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const day = d.getDay(); // 0 = Sun, 1 = Mon, ..., 6 = Sat
  const diffToMonday = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diffToMonday);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

/**
 * Returns 1 for Monday, 2 for Tuesday, 3 for Wednesday, 4 for Thursday,
 * 5 for Friday, 6 for Saturday, 7 for Sunday (Sunday is always the last day = 7).
 */
export function getWeekdayNumberMonToSun(now = new Date()): number {
  const day = now.getDay(); // 0 = Sun, 1 = Mon ... 6 = Sat
  return ((day + 6) % 7) + 1;
}

export function getTodayDateStr(now = new Date()): string {
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export const WEEKDAY_NAMES: Record<number, string> = {
  1: 'Monday',
  2: 'Tuesday',
  3: 'Wednesday',
  4: 'Thursday',
  5: 'Friday',
  6: 'Saturday',
  7: 'Sunday',
};

export const WEEKLY_REWARDS_CONFIG = [
  {
    day: 1,
    weekday: 'Monday',
    coins: 50000,
    label: 'x 50000',
    primaryType: 'coins' as const,
  },
  {
    day: 2,
    weekday: 'Tuesday',
    coins: 58000,
    label: 'x 58000',
    primaryType: 'coins' as const,
  },
  {
    day: 3,
    weekday: 'Wednesday',
    coins: 62000,
    label: 'x 1d',
    primaryType: 'wing_frame' as const,
  },
  {
    day: 4,
    weekday: 'Thursday',
    coins: 66000,
    label: 'x 66000',
    primaryType: 'coins' as const,
  },
  {
    day: 5,
    weekday: 'Friday',
    coins: 72000,
    label: 'x 72000',
    secondaryLabel: 'x 1d',
    primaryType: 'coins_and_car' as const,
  },
  {
    day: 6,
    weekday: 'Saturday',
    coins: 81000,
    label: 'x 81000',
    secondaryLabel: 'x 3d',
    primaryType: 'coins_and_monster' as const,
  },
  {
    day: 7,
    weekday: 'Sunday',
    coins: 120000,
    label: 'x 120000',
    frameLabel: 'x 3d',
    carLabel: 'x 3d',
    primaryType: 'sunday_big_reward' as const,
  },
];

/**
 * 3D Stacked Gold Coins Illustration (Matches Screenshot's 3-stack gold star coins 100%)
 * Includes subtle continuous animated golden sheen & floating sparkle
 */
const StackedGoldCoins3D: React.FC<{ size?: 'sm' | 'md'; animated?: boolean }> = ({
  size = 'md',
  animated = true,
}) => {
  const dim = size === 'sm' ? 'w-[44px] h-[42px]' : 'w-[48px] h-[46px]';
  return (
    <div
      className={`relative ${dim} flex items-center justify-center select-none ${
        animated ? 'weekly-reward-item-float' : ''
      }`}
    >
      <svg className="w-full h-full overflow-visible" viewBox="0 0 64 60" fill="none">
        <defs>
          <linearGradient id="coinStackRim" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFF6B3" />
            <stop offset="35%" stopColor="#FFD426" />
            <stop offset="70%" stopColor="#E5980B" />
            <stop offset="100%" stopColor="#9E5800" />
          </linearGradient>
          <radialGradient id="coinFaceGold" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#FFFDE0" />
            <stop offset="40%" stopColor="#FFE033" />
            <stop offset="80%" stopColor="#F2A30F" />
            <stop offset="100%" stopColor="#B86500" />
          </radialGradient>
          <linearGradient id="coinCylinderSide" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#C47100" />
            <stop offset="30%" stopColor="#FFD224" />
            <stop offset="55%" stopColor="#FFF3A1" />
            <stop offset="80%" stopColor="#E09000" />
            <stop offset="100%" stopColor="#9A5200" />
          </linearGradient>
        </defs>

        {/* Soft Contact Shadow */}
        <ellipse cx="32" cy="54" rx="26" ry="5" fill="rgba(160, 105, 10, 0.22)" />

        {/* BACK-CENTER HIGH STACK OF COINS */}
        {[36, 31, 26, 21, 16, 11].map((y, idx) => (
          <g key={`back-${idx}`}>
            <path
              d={`M20,${y} L20,${y + 4.5} A11.5,4.2 0 0,0 43,${y + 4.5} L43,${y} Z`}
              fill="url(#coinCylinderSide)"
              stroke="#9C5500"
              strokeWidth="0.45"
            />
            <ellipse
              cx="31.5"
              cy={y}
              rx="11.5"
              ry="4.2"
              fill="url(#coinFaceGold)"
              stroke="#FFF099"
              strokeWidth="0.6"
            />
          </g>
        ))}

        {/* LEFT STACK OF COINS */}
        {[44, 39.5, 35, 30.5, 26].map((y, idx) => (
          <g key={`left-${idx}`}>
            <path
              d={`M7,${y} L7,${y + 4.2} A10.5,3.8 0 0,0 28,${y + 4.2} L28,${y} Z`}
              fill="url(#coinCylinderSide)"
              stroke="#9C5500"
              strokeWidth="0.45"
            />
            <ellipse
              cx="17.5"
              cy={y}
              rx="10.5"
              ry="3.8"
              fill="url(#coinFaceGold)"
              stroke="#FFF099"
              strokeWidth="0.55"
            />
          </g>
        ))}

        {/* RIGHT STACK OF COINS */}
        {[43, 38.5, 34, 29.5].map((y, idx) => (
          <g key={`right-${idx}`}>
            <path
              d={`M37,${y} L37,${y + 4.2} A10.5,3.8 0 0,0 58,${y + 4.2} L58,${y} Z`}
              fill="url(#coinCylinderSide)"
              stroke="#9C5500"
              strokeWidth="0.45"
            />
            <ellipse
              cx="47.5"
              cy={y}
              rx="10.5"
              ry="3.8"
              fill="url(#coinFaceGold)"
              stroke="#FFF099"
              strokeWidth="0.55"
            />
          </g>
        ))}

        {/* FRONT-LEFT STANDING STAR COIN */}
        <g transform="translate(21, 43) rotate(-14)">
          <circle cx="0" cy="1.5" r="9.5" fill="#9E5500" />
          <circle cx="0" cy="0" r="9.5" fill="url(#coinFaceGold)" stroke="#FFF5A8" strokeWidth="1" />
          <circle cx="0" cy="0" r="7" fill="none" stroke="#C87600" strokeWidth="0.8" />
          <path
            d="M0,-5 L1.4,-1.5 L5.1,-1.2 L2.2,1.2 L3.1,4.8 L0,2.8 L-3.1,4.8 L-2.2,1.2 L-5.1,-1.2 L-1.4,-1.5 Z"
            fill="#FFE866"
            stroke="#B36200"
            strokeWidth="0.5"
          />
        </g>

        {/* FRONT-RIGHT STANDING STAR COIN */}
        <g transform="translate(41, 44) rotate(12)">
          <circle cx="0" cy="1.5" r="10.2" fill="#9E5500" />
          <circle cx="0" cy="0" r="10.2" fill="url(#coinFaceGold)" stroke="#FFF5A8" strokeWidth="1" />
          <circle cx="0" cy="0" r="7.5" fill="none" stroke="#C87600" strokeWidth="0.8" />
          <path
            d="M0,-5.3 L1.5,-1.6 L5.4,-1.2 L2.4,1.3 L3.3,5.1 L0,3 L-3.3,5.1 L-2.4,1.3 L-5.4,-1.2 L-1.5,-1.6 Z"
            fill="#FFE866"
            stroke="#B36200"
            strokeWidth="0.5"
          />
        </g>

        {/* Twinkling Specular Sparkles */}
        <g className="login-gif-sparkle-star" style={{ '--star-dur': '1.5s', '--star-delay': '0.1s' } as React.CSSProperties}>
          <path d="M14,15 L15.3,19 L19.3,20.3 L15.3,21.6 L14,25.6 L12.7,21.6 L8.7,20.3 L12.7,19 Z" fill="#FFFFFF" />
        </g>
        <g className="login-gif-sparkle-star" style={{ '--star-dur': '1.8s', '--star-delay': '0.7s' } as React.CSSProperties}>
          <path d="M51,16 L52.1,19.2 L55.3,20.3 L52.1,21.4 L51,24.6 L49.9,21.4 L46.7,20.3 L49.9,19.2 Z" fill="#FFFBEB" />
        </g>
      </svg>
    </div>
  );
};

/**
 * Day 3 Reward: 3D Golden Winged Heart / Crown Avatar Frame with Crimson Rubies
 * Animated with flapping golden wings, pulsing ruby glow & star sparkles!
 */
const GoldenWingedHeartFrame3D: React.FC = () => {
  return (
    <div className="relative w-[48px] h-[46px] flex items-center justify-center select-none weekly-reward-item-float">
      <svg className="w-full h-full overflow-visible" viewBox="0 0 64 60" fill="none">
        <defs>
          <linearGradient id="wingGoldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFF9C4" />
            <stop offset="40%" stopColor="#FFD54F" />
            <stop offset="75%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#92400E" />
          </linearGradient>
        </defs>

        {/* Soft Golden Glow */}
        <circle cx="32" cy="30" r="21" fill="rgba(251, 191, 36, 0.16)" />

        {/* Left Animated Golden Wing */}
        <g className="avatar-frame-wing-left">
          <path
            d="M15,32 C5,27 3,17 9,12 C11,17 15,20 19,22 C11,22 6,27 8,33 C11,31 15,30 18,31 C11,34 9,40 13,44 C16,41 19,39 22,39 Z"
            fill="url(#wingGoldGrad)"
            stroke="#B45309"
            strokeWidth="0.6"
          />
        </g>

        {/* Right Animated Golden Wing */}
        <g className="avatar-frame-wing-right">
          <path
            d="M49,32 C59,27 61,17 55,12 C53,17 49,20 45,22 C53,22 58,27 56,33 C53,31 49,30 46,31 C53,34 55,40 51,44 C48,41 45,39 42,39 Z"
            fill="url(#wingGoldGrad)"
            stroke="#B45309"
            strokeWidth="0.6"
          />
        </g>

        {/* Inner Metallic Gold Heart-Crest Ring */}
        <path
          d="M32,12 C37,8 49,13 49,27 C49,39 38,46 32,50 C26,46 15,39 15,27 C15,13 27,8 32,12 Z"
          fill="none"
          stroke="url(#wingGoldGrad)"
          strokeWidth="4.2"
        />
        <circle cx="32" cy="29" r="14.5" fill="none" stroke="#FFFBEB" strokeWidth="0.9" opacity="0.85" />

        {/* Top Crown Dip Accent */}
        <path
          d="M25,11 L29,15 L32,10 L35,15 L39,11"
          fill="none"
          stroke="url(#wingGoldGrad)"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Bottom Center Crimson Ruby Gemstone + Side Rubies */}
        <polygon
          points="32,44 36.5,48.5 32,53 27.5,48.5"
          fill="#E11D48"
          stroke="#FFE4E6"
          strokeWidth="0.9"
        />
        <circle cx="22" cy="44" r="2.2" fill="#EF4444" stroke="#FDE047" strokeWidth="0.7" />
        <circle cx="42" cy="44" r="2.2" fill="#EF4444" stroke="#FDE047" strokeWidth="0.7" />

        {/* Twinkling Sparkles */}
        <g className="login-gif-sparkle-star" style={{ '--star-dur': '1.4s', '--star-delay': '0.2s' } as React.CSSProperties}>
          <path d="M32,4 L33.2,8 L37.2,9.2 L33.2,10.4 L32,14.4 L30.8,10.4 L26.8,9.2 L30.8,8 Z" fill="#FFFBEB" />
        </g>
        <g className="login-gif-sparkle-star" style={{ '--star-dur': '1.6s', '--star-delay': '0.8s' } as React.CSSProperties}>
          <path d="M32,45 L33,48 L36,49 L33,50 L32,53 L31,50 L28,49 L31,48 Z" fill="#FFE4E6" />
        </g>
      </svg>
    </div>
  );
};

/**
 * Day 5 Second Reward: 3D Yellow Convertible Sports Car on Tropical Palm Island (`x 1d`)
 */
const YellowIslandSportsCar3D: React.FC = () => {
  return (
    <div className="relative w-[52px] h-[44px] flex items-center justify-center select-none weekly-reward-item-float">
      <svg className="w-full h-full overflow-visible" viewBox="0 0 68 56" fill="none">
        {/* Turquoise Water Lagoon Island Base */}
        <ellipse cx="34" cy="41" rx="29" ry="10" fill="#38BDF8" opacity="0.35" />
        <ellipse cx="34" cy="39" rx="24" ry="7.5" fill="#06B6D4" opacity="0.45" />
        <ellipse cx="34" cy="36" rx="19" ry="5.5" fill="#4ADE80" opacity="0.55" />

        {/* Tropical Palm Tree Behind Car */}
        <path d="M33,24 Q35,16 32,10" stroke="#78350F" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M32,10 Q24,8 20,13" stroke="#15803D" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M32,10 Q27,4 22,6" stroke="#16A34A" strokeWidth="2" strokeLinecap="round" />
        <path d="M32,10 Q38,4 43,8" stroke="#15803D" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M32,10 Q40,9 44,14" stroke="#22C55E" strokeWidth="2" strokeLinecap="round" />

        {/* 3D Yellow Luxury Convertible Sports Car */}
        <g transform="translate(4, 4)">
          {/* Car Shadow */}
          <ellipse cx="30" cy="34" rx="22" ry="4.5" fill="rgba(15, 23, 42, 0.35)" />
          {/* Car Body Lower */}
          <path
            d="M8,28 C9,23 15,21 23,20 L38,19 C46,19 52,22 53,27 L54,31 C54,33 51,34 47,34 L12,34 C9,34 7,32 8,28 Z"
            fill="#FACC15"
            stroke="#CA8A04"
            strokeWidth="1"
          />
          {/* Windshield & Cabin */}
          <path
            d="M21,21 L28,15 L39,15 L43,21 Z"
            fill="#38BDF8"
            stroke="#FEF08A"
            strokeWidth="1"
          />
          {/* Front Grille & Headlights */}
          <rect x="10" y="26" width="8" height="4" rx="1.5" fill="#1E293B" />
          <circle cx="8.5" cy="26.5" r="2" fill="#FEF9C3" />
          <circle cx="20.5" cy="26.5" r="2" fill="#FEF9C3" />
          {/* Glossy Hood Highlight */}
          <path d="M12,23 L34,22" stroke="#FEF9C3" strokeWidth="1.5" strokeLinecap="round" />
          {/* 3D Wheels */}
          <circle cx="26" cy="33" r="4.8" fill="#1E293B" stroke="#94A3B8" strokeWidth="1.2" />
          <circle cx="26" cy="33" r="2" fill="#E2E8F0" />
          <circle cx="46" cy="32" r="4.5" fill="#1E293B" stroke="#94A3B8" strokeWidth="1.2" />
          <circle cx="46" cy="32" r="1.8" fill="#E2E8F0" />
        </g>
      </svg>
    </div>
  );
};

/**
 * Day 6 Second Reward: 3D Fiery Lava Bull / Demon King Card (`x 3d`)
 */
const FieryLavaBullCard3D: React.FC = () => {
  return (
    <div className="relative w-[38px] h-[45px] rounded-[4px] overflow-hidden shadow-xs border border-[#F97316]/60 select-none weekly-reward-item-float">
      <svg className="w-full h-full" viewBox="0 0 44 52" fill="none">
        <defs>
          <linearGradient id="lavaBg" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#1C0D0A" />
            <stop offset="55%" stopColor="#451A03" />
            <stop offset="100%" stopColor="#9A3412" />
          </linearGradient>
        </defs>
        <rect width="44" height="52" fill="url(#lavaBg)" />
        {/* Volcano Glow */}
        <circle cx="22" cy="26" r="17" fill="#EA580C" opacity="0.45" />
        <circle cx="22" cy="24" r="11" fill="#FACC15" opacity="0.35" />

        {/* Bull Horns */}
        <path
          d="M14,16 C8,12 6,5 11,3 C10,8 13,11 17,13 Z"
          fill="#FDE047"
          stroke="#B45309"
          strokeWidth="0.8"
        />
        <path
          d="M30,16 C36,12 38,5 33,3 C34,8 31,11 27,13 Z"
          fill="#FDE047"
          stroke="#B45309"
          strokeWidth="0.8"
        />

        {/* Muscular Fiery Beast Torso & Head */}
        <path
          d="M11,36 C10,25 14,18 22,18 C30,18 34,25 33,36 Z"
          fill="#7C2D12"
          stroke="#F97316"
          strokeWidth="1"
        />
        {/* Magma Cracks on Chest */}
        <path d="M17,25 L22,29 L27,25 M22,29 L22,35" stroke="#FDE047" strokeWidth="1.3" strokeLinecap="round" />

        {/* Fierce Glowing Eyes */}
        <polygon points="16,18 20,20 17,21" fill="#FEF08A" />
        <polygon points="28,18 24,20 27,21" fill="#FEF08A" />

        {/* Foreground Lava Waves */}
        <path d="M0,44 Q11,39 22,44 T44,43 L44,52 L0,52 Z" fill="#EA580C" />
        <path d="M0,48 Q14,44 28,48 T44,47 L44,52 L0,52 Z" fill="#FACC15" opacity="0.85" />
      </svg>
    </div>
  );
};

/**
 * Day 7 Second Reward: 3D Golden Phoenix / Feather Wreath Avatar Frame (`x 3d`)
 */
const GoldenPhoenixWreathFrame3D: React.FC = () => {
  return (
    <div className="relative w-[46px] h-[46px] flex items-center justify-center select-none weekly-reward-item-float">
      <svg className="w-full h-full overflow-visible" viewBox="0 0 60 60" fill="none">
        <defs>
          <linearGradient id="phoenixGold" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFFBEB" />
            <stop offset="35%" stopColor="#FDE047" />
            <stop offset="70%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#B45309" />
          </linearGradient>
        </defs>

        {/* Outer Flame & Feather Wreath Ring */}
        <circle
          cx="30"
          cy="30"
          r="19"
          fill="none"
          stroke="url(#phoenixGold)"
          strokeWidth="4.2"
          strokeDasharray="6 2"
        />
        <circle
          cx="30"
          cy="30"
          r="16.5"
          fill="none"
          stroke="#EF4444"
          strokeWidth="1.5"
          strokeDasharray="4 4"
        />
        <circle cx="30" cy="30" r="15" fill="none" stroke="#FEF08A" strokeWidth="1.2" />

        {/* Bottom Ornate Golden Plume & Ruby */}
        <path
          d="M16,42 Q30,54 44,42 Q37,49 30,49 Q23,49 16,42 Z"
          fill="url(#phoenixGold)"
          stroke="#B45309"
          strokeWidth="0.7"
        />
        <circle cx="30" cy="47" r="2.5" fill="#E11D48" stroke="#FFFBEB" strokeWidth="0.7" />

        {/* Sparkle */}
        <g className="login-gif-sparkle-star" style={{ '--star-dur': '1.4s', '--star-delay': '0.3s' } as React.CSSProperties}>
          <path d="M46,14 L47.2,18 L51.2,19.2 L47.2,20.4 L46,24.4 L44.8,20.4 L40.8,19.2 L44.8,18 Z" fill="#FFFBEB" />
        </g>
      </svg>
    </div>
  );
};

/**
 * Day 7 Third Reward: 3D Orange/Gold Supercar Racing on Neon Highway (`x 3d`)
 */
const RacingSupercarCard3D: React.FC = () => {
  return (
    <div className="relative w-[46px] h-[46px] rounded-[10px] overflow-hidden shadow-xs border border-white/80 select-none weekly-reward-item-float">
      <svg className="w-full h-full" viewBox="0 0 54 54" fill="none">
        <defs>
          <linearGradient id="trackSky" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#E2E8F0" />
            <stop offset="45%" stopColor="#475569" />
            <stop offset="100%" stopColor="#0F172A" />
          </linearGradient>
        </defs>
        <rect width="54" height="54" fill="url(#trackSky)" />

        {/* Speed Light Streaks */}
        <line x1="4" y1="14" x2="32" y2="22" stroke="#FDE047" strokeWidth="1.5" opacity="0.7" />
        <line x1="28" y1="8" x2="50" y2="18" stroke="#38BDF8" strokeWidth="1.5" opacity="0.6" />
        <line x1="2" y1="38" x2="52" y2="44" stroke="#F59E0B" strokeWidth="1.5" opacity="0.65" />

        {/* 3D Orange-Gold Lamborghini Style Supercar */}
        <g transform="translate(5, 16)">
          <ellipse cx="22" cy="19" rx="19" ry="4" fill="rgba(0,0,0,0.45)" />
          <path
            d="M4,14 L13,7 L28,6 L39,11 L42,16 L39,19 L6,19 Z"
            fill="#F59E0B"
            stroke="#FEF08A"
            strokeWidth="0.9"
          />
          <path d="M15,8 L26,7.5 L33,11.5 L18,12 Z" fill="#1E293B" />
          {/* Glowing Headlights */}
          <polygon points="34,13 40,14 36,16" fill="#FEF08A" />
          <polygon points="24,14 30,15 26,17" fill="#FEF08A" />
          {/* Wheels */}
          <circle cx="12" cy="17" r="3.8" fill="#0F172A" stroke="#CBD5E1" strokeWidth="1" />
          <circle cx="31" cy="17" r="3.8" fill="#0F172A" stroke="#CBD5E1" strokeWidth="1" />
        </g>
      </svg>
    </div>
  );
};

/**
 * Day 7 Rightmost Watermark: 3D Spiked Golden Treasure Chest with Laurel Wreath
 */
const SundayBigRewardChestWatermark: React.FC = () => {
  return (
    <div className="relative w-[64px] h-[64px] flex items-center justify-center opacity-55 select-none weekly-reward-item-float">
      <svg className="w-full h-full overflow-visible" viewBox="0 0 72 72" fill="none">
        <defs>
          <linearGradient id="chestPastelGold" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFFBEB" />
            <stop offset="50%" stopColor="#FDE68A" />
            <stop offset="100%" stopColor="#D97706" />
          </linearGradient>
        </defs>
        {/* Top Spikes */}
        <polygon points="22,16 26,6 30,15" fill="url(#chestPastelGold)" />
        <polygon points="33,14 38,4 42,14" fill="url(#chestPastelGold)" />
        <polygon points="44,16 50,7 52,17" fill="url(#chestPastelGold)" />

        {/* Chest Dome Lid */}
        <path
          d="M12,28 C12,16 24,12 37,12 C50,12 60,16 60,28 L60,34 L12,34 Z"
          fill="#F5D0FE"
          stroke="url(#chestPastelGold)"
          strokeWidth="3"
        />
        {/* Chest Lower Box */}
        <rect
          x="14"
          y="33"
          width="44"
          height="26"
          rx="4"
          fill="#FAE8FF"
          stroke="url(#chestPastelGold)"
          strokeWidth="3"
        />
        {/* Center Shield Lock & Golden Laurel Wreath */}
        <circle cx="33" cy="35" r="8" fill="url(#chestPastelGold)" stroke="#B45309" strokeWidth="1" />
        <rect x="31.5" y="33" width="3" height="5" rx="1.5" fill="#92400E" />
        <path
          d="M19,36 C21,45 27,48 33,48 C39,48 45,45 47,36"
          stroke="#F59E0B"
          strokeWidth="2.5"
          strokeDasharray="3 1.5"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
};

export const WeeklySignInModal: React.FC<{
  userUid?: string;
  onAddCoins: (amount: number) => void;
  onSyncStreak?: (days: number) => void;
  onWinCelebration?: (event: {
    title: string;
    subtitle: string;
    rewardText: string;
    badgeType?: 'mission' | 'prize';
  }) => void;
  onClose: () => void;
}> = ({ userUid, onAddCoins, onSyncStreak, onWinCelebration, onClose }) => {
  const currentMondayKey = getMondayOfCurrentWeek();
  const todayDateStr = getTodayDateStr();
  const storageKey = `${STORAGE_KEY_PREFIX}${userUid || 'guest'}`;

  const [signInState, setSignInState] = useState<WeeklySignInState>(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as WeeklySignInState;
        // Automatic Monday Reset: if the saved weekMondayKey is from last week,
        // Monday starts a brand new weekly cycle!
        if (parsed.weekMondayKey === currentMondayKey) {
          return parsed;
        }
      }
    } catch {
      // Ignore storage errors
    }
    return {
      weekMondayKey: currentMondayKey,
      signedDays: 0,
      lastClaimedDateStr: '',
    };
  });

  const [justClaimedDay, setJustClaimedDay] = useState<number | null>(null);
  const [bannerNotice, setBannerNotice] = useState<string | null>(null);

  const onAddCoinsRef = useRef(onAddCoins);
  onAddCoinsRef.current = onAddCoins;
  const onSyncStreakRef = useRef(onSyncStreak);
  onSyncStreakRef.current = onSyncStreak;
  const onWinCelebrationRef = useRef(onWinCelebration);
  onWinCelebrationRef.current = onWinCelebration;

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(signInState));
    } catch {
      // Ignore storage errors
    }
    onSyncStreakRef.current?.(signInState.signedDays);
  }, [storageKey, signInState.signedDays, signInState.weekMondayKey, signInState.lastClaimedDateStr]);

  // Automatic Check-in Animation when opening if today hasn't been signed in yet!
  useEffect(() => {
    if (signInState.lastClaimedDateStr !== todayDateStr) {
      const timer = window.setTimeout(() => {
        playUIClick('reward');
        const nextDay = signInState.signedDays >= 7 ? 1 : signInState.signedDays + 1;
        const rewardConfig =
          WEEKLY_REWARDS_CONFIG.find((r) => r.day === nextDay) || WEEKLY_REWARDS_CONFIG[0];
        onAddCoinsRef.current(rewardConfig.coins);
        setJustClaimedDay(nextDay);
        onWinCelebrationRef.current?.({
          title: `DAY ${nextDay} SIGN-IN REWARD!`,
          subtitle: `${WEEKDAY_NAMES[nextDay]} Check-in Mission`,
          rewardText: `+${rewardConfig.coins.toLocaleString()} Coins`,
          badgeType: 'mission',
        });
        setSignInState({
          weekMondayKey: currentMondayKey,
          signedDays: nextDay,
          lastClaimedDateStr: todayDateStr,
        });
      }, 420);
      return () => window.clearTimeout(timer);
    }
  }, [currentMondayKey, todayDateStr, signInState.lastClaimedDateStr, signInState.signedDays]);

  /**
   * Allows claiming the next day in the Monday -> Sunday sequence
   * (or resetting to Day 1 Monday after Day 7 Sunday Big Reward is completed!)
   */
  const handleTriggerSignInDay = (targetDay?: number) => {
    playUIClick('reward');
    // If all 7 days (up to Sunday) are signed in, start fresh from Monday (Day 1)!
    if (signInState.signedDays >= 7) {
      const mondayReward = WEEKLY_REWARDS_CONFIG[0];
      onAddCoinsRef.current(mondayReward.coins);
      setJustClaimedDay(1);
      onWinCelebrationRef.current?.({
        title: 'DAY 1 SIGN-IN REWARD!',
        subtitle: 'Monday New Week Mission',
        rewardText: `+${mondayReward.coins.toLocaleString()} Coins`,
        badgeType: 'mission',
      });
      setBannerNotice('🔄 Monday New Week Started! Day 1 Reward Claimed!');
      window.setTimeout(() => setBannerNotice(null), 2600);
      setSignInState({
        weekMondayKey: currentMondayKey,
        signedDays: 1,
        lastClaimedDateStr: todayDateStr,
      });
      return;
    }

    const nextDay =
      targetDay && targetDay > signInState.signedDays ? targetDay : signInState.signedDays + 1;
    const clampedDay = Math.min(7, nextDay);
    const rewardConfig =
      WEEKLY_REWARDS_CONFIG.find((r) => r.day === clampedDay) || WEEKLY_REWARDS_CONFIG[0];
    onAddCoinsRef.current(rewardConfig.coins);
    setJustClaimedDay(clampedDay);
    onWinCelebrationRef.current?.({
      title: clampedDay === 7 ? 'SUNDAY BIG REWARD WON!' : `DAY ${clampedDay} REWARD CLAIMED!`,
      subtitle: `${WEEKDAY_NAMES[clampedDay]} Sign-In Mission`,
      rewardText: `+${rewardConfig.coins.toLocaleString()} Coins`,
      badgeType: clampedDay === 7 ? 'prize' : 'mission',
    });
    setBannerNotice(
      clampedDay === 7
        ? '🎉 Sunday Big Reward (Day 7) Claimed! Next sign-in starts fresh on Monday!'
        : `✨ Day ${clampedDay} (${WEEKDAY_NAMES[clampedDay]}) Signed In! +${rewardConfig.coins.toLocaleString()} Coins!`
    );
    window.setTimeout(() => setBannerNotice(null), 2600);
    setSignInState({
      weekMondayKey: currentMondayKey,
      signedDays: clampedDay,
      lastClaimedDateStr: todayDateStr,
    });
  };

  const signedDays = signInState.signedDays;
  const isTodaySignedIn = signInState.lastClaimedDateStr === todayDateStr && signedDays >= 3;

  return (
    <div className="absolute inset-0 z-50 bg-black/55 flex flex-col items-center justify-center px-4 pt-[max(16px,env(safe-area-inset-top))] pb-[max(20px,env(safe-area-inset-bottom))] overflow-y-auto overscroll-y-contain select-none animate-fadeIn">
      {/* Optional Top Floating Toast for Weekly Progression */}
      {bannerNotice && (
        <div className="absolute top-[calc(16px+env(safe-area-inset-top))] left-1/2 -translate-x-1/2 z-50 bg-[#1F1F1F] text-[#FFE119] px-3.5 py-1.5 rounded-full text-[11px] font-bold shadow-lg whitespace-nowrap border border-[#FFE119]/40">
          {bannerNotice}
        </div>
      )}

      {/* ================= MAIN MODAL CARD CONTAINER ================= */}
      <div className="relative w-full max-w-[min(100%,350px)] mt-10 shrink-0 weekly-modal-pop-in">
        {/* ================= TOP FLOATING 3D GREEN CALENDAR + PEN + CRESCENT MOON + FLYING COINS ================= */}
        <div className="absolute -top-[58px] left-1/2 -translate-x-1/2 w-[240px] h-[92px] pointer-events-none z-20 flex items-center justify-center">
          <svg className="w-full h-full overflow-visible" viewBox="0 0 240 92" fill="none">
            <defs>
              <linearGradient id="calGreen" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#A3E635" />
                <stop offset="55%" stopColor="#4ADE80" />
                <stop offset="100%" stopColor="#16A34A" />
              </linearGradient>
              <linearGradient id="penGold" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FEF08A" />
                <stop offset="50%" stopColor="#FACC15" />
                <stop offset="100%" stopColor="#CA8A04" />
              </linearGradient>
              <linearGradient id="moonGold" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FFFBEB" />
                <stop offset="45%" stopColor="#FDE047" />
                <stop offset="100%" stopColor="#D97706" />
              </linearGradient>
            </defs>

            {/* Left Flying Blurred 3D Gold Coin (Protruding onto Yellow Header) */}
            <g className="weekly-coin-fly-left">
              <ellipse
                cx="48"
                cy="72"
                rx="13"
                ry="7.5"
                transform="rotate(28 48 72)"
                fill="url(#moonGold)"
                opacity="0.92"
              />
              <ellipse
                cx="48"
                cy="70"
                rx="10"
                ry="5.5"
                transform="rotate(28 48 70)"
                fill="#FEF9C3"
                opacity="0.85"
              />
            </g>

            {/* Right Flying Blurred 3D Gold Coin (Protruding onto Top-Right of Yellow Header) */}
            <g className="weekly-coin-fly-right">
              <ellipse
                cx="188"
                cy="60"
                rx="14"
                ry="8"
                transform="rotate(-32 188 60)"
                fill="url(#moonGold)"
                opacity="0.95"
              />
              <ellipse
                cx="188"
                cy="58"
                rx="11"
                ry="6"
                transform="rotate(-32 188 58)"
                fill="#FFFBEB"
                opacity="0.9"
              />
            </g>

            {/* Small Floating White Confetti / Sparkle Drops */}
            <ellipse cx="64" cy="48" rx="4.5" ry="2.2" transform="rotate(-25 64 48)" fill="#FFFBEB" opacity="0.85" />
            <ellipse cx="195" cy="36" rx="4" ry="2" transform="rotate(30 195 36)" fill="#FFFBEB" opacity="0.85" />

            {/* Center 3D Tilted Green & White Calendar with Animated Pen & Golden Crescent Moon */}
            <g className="weekly-calendar-float" transform="translate(74, 8)">
              {/* Green 3D Calendar Backboard */}
              <rect
                x="10"
                y="10"
                width="68"
                height="52"
                rx="10"
                transform="rotate(-8 44 36)"
                fill="url(#calGreen)"
              />
              {/* Calendar Top Rings */}
              <path
                d="M26,6 L26,15 M44,4 L44,13 M60,2 L60,11"
                stroke="#BEF264"
                strokeWidth="4.5"
                strokeLinecap="round"
              />
              {/* White Calendar Page */}
              <rect
                x="12"
                y="20"
                width="62"
                height="42"
                rx="8"
                transform="rotate(-6 43 41)"
                fill="#FFFFFF"
              />
              {/* Green Checkmark on Calendar Page */}
              <path
                d="M32,40 L40,47 L55,33"
                stroke="#4ADE80"
                strokeWidth="4.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* 3D Golden Pen Writing on Left */}
              <g className="weekly-pen-write">
                <rect
                  x="0"
                  y="2"
                  width="14"
                  height="38"
                  rx="6"
                  transform="rotate(-32 7 21)"
                  fill="url(#penGold)"
                />
                <rect
                  x="7"
                  y="25"
                  width="12"
                  height="8"
                  rx="2"
                  transform="rotate(-32 13 29)"
                  fill="#22C55E"
                />
                <polygon points="18,36 25,41 22,32" fill="#FEF08A" />
              </g>

              {/* 3D Golden Crescent Moon & Star on Right of Calendar */}
              <g transform="translate(56, 8)">
                <path
                  d="M18,2 C9,4 4,13 6,23 C8,32 18,37 27,34 C19,33 14,26 14,18 C14,10 19,4 26,3 C23,2 20,1.5 18,2 Z"
                  fill="url(#moonGold)"
                />
                <path
                  d="M25,11 L26.8,15 L31,15.5 L27.8,18.2 L28.8,22.4 L25,20 L21.2,22.4 L22.2,18.2 L19,15.5 L23.2,15 Z"
                  fill="url(#moonGold)"
                />
              </g>
            </g>
          </svg>
        </div>

        {/* ================= 1. BRIGHT YELLOW HEADER ("Sign in this week" / "Signed in 3 Days") ================= */}
        <div
          className="relative z-10 rounded-t-[20px] pt-3.5 pb-2.5 px-4 text-center overflow-hidden"
          style={{
            background: 'linear-gradient(180deg, #FFF056 0%, #FFE01B 100%)',
          }}
        >
          <h2 className="text-[18.5px] font-bold text-[#1E1E1E] leading-tight tracking-[-0.01em]">
            Sign in this week
          </h2>
          <p className="text-[12.5px] font-medium text-[#5C5016] mt-0.5">
            Signed in{' '}
            <span className="font-bold text-[#C87A00] text-[13.5px]">{signedDays}</span> Days
          </p>
        </div>

        {/* ================= 2. WHITE REWARD GRID BODY ================= */}
        <div className="relative z-10 bg-white rounded-b-[20px] px-2.5 pt-2.5 pb-4 shadow-[0_16px_40px_rgba(0,0,0,0.35)]">
          {/* -------- ROW 1: DAYS 1, 2, 3, 4 (Monday - Thursday) -------- */}
          <div className="grid grid-cols-4 gap-1.5">
            {[1, 2, 3, 4].map((day) => {
              const isSigned = day <= signedDays;
              const isJustClaimed = justClaimedDay === day;
              const cfg = WEEKLY_REWARDS_CONFIG[day - 1];
              return (
                <div
                  key={day}
                  onClick={() => {
                    if (!isSigned) handleTriggerSignInDay(day);
                  }}
                  title={`${cfg.weekday} (Day ${day})`}
                  className={`relative h-[90px] rounded-[10px] bg-[#F5F7FA] pt-4 pb-1.5 px-1 flex flex-col items-center justify-between transition-transform ${
                    !isSigned ? 'cursor-pointer active:scale-95 hover:bg-[#EEF2F8]' : ''
                  } ${isJustClaimed ? 'ring-2 ring-[#FFE119]' : ''}`}
                >
                  {/* Top-Left Corner Day Number Badge */}
                  <div
                    className={`absolute top-0 left-0 w-[23px] h-[19px] rounded-tl-[10px] rounded-br-[9px] flex items-center justify-center text-[11.5px] font-bold leading-none ${
                      isSigned
                        ? 'bg-[#D5D5E0] text-white'
                        : 'bg-[#FFE119] text-[#1E1E1E]'
                    }`}
                  >
                    {day}
                  </div>

                  {/* Center 3D Reward Artwork */}
                  <div className="my-auto flex items-center justify-center">
                    {day === 3 ? <GoldenWingedHeartFrame3D /> : <StackedGoldCoins3D />}
                  </div>

                  {/* Bottom Checkmark Pill (if signed in) OR Quantity Label (if unsigned) */}
                  {isSigned ? (
                    <div
                      className={`w-[34px] h-[15px] rounded-full bg-[#D5D5E0] flex items-center justify-center ${
                        isJustClaimed ? 'mission-check-pop' : ''
                      }`}
                    >
                      <svg className="w-3 h-3 text-white" viewBox="0 0 16 16" fill="none">
                        <path
                          d="M3.5 8.2L6.6 11.3L12.8 4.8"
                          stroke="currentColor"
                          strokeWidth="2.2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </div>
                  ) : (
                    <span className="text-[11px] font-bold text-[#6E737B] leading-none">
                      {cfg.label}
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          {/* -------- ROW 2: DAYS 5 & 6 (Friday & Saturday Double-Reward Cards) -------- */}
          <div className="grid grid-cols-2 gap-1.5 mt-1.5">
            {/* DAY 5 (Friday): Coins x 72000 + Yellow Island Convertible Car x 1d */}
            {(() => {
              const isSigned5 = signedDays >= 5;
              const isJustClaimed5 = justClaimedDay === 5;
              return (
                <div
                  onClick={() => {
                    if (!isSigned5) handleTriggerSignInDay(5);
                  }}
                  title="Friday (Day 5)"
                  className={`relative h-[92px] rounded-[10px] bg-[#ECFAFF] pt-4 pb-1.5 px-1.5 flex flex-col justify-between transition-transform ${
                    !isSigned5 ? 'cursor-pointer active:scale-95' : ''
                  } ${isJustClaimed5 ? 'ring-2 ring-[#FFE119]' : ''}`}
                >
                  {/* Top-Left Badge 5 */}
                  <div
                    className={`absolute top-0 left-0 w-[23px] h-[19px] rounded-tl-[10px] rounded-br-[9px] flex items-center justify-center text-[11.5px] font-bold leading-none ${
                      isSigned5
                        ? 'bg-[#D5D5E0] text-white'
                        : 'bg-[#FFE119] text-[#1E1E1E]'
                    }`}
                  >
                    5
                  </div>

                  <div className="grid grid-cols-2 gap-0.5 w-full h-full items-center">
                    {/* Left Item: Stacked Gold Coins */}
                    <div className="flex flex-col items-center justify-between h-full">
                      <div className="my-auto">
                        <StackedGoldCoins3D size="sm" />
                      </div>
                      {isSigned5 ? (
                        <div className="w-[34px] h-[15px] rounded-full bg-[#D5D5E0] flex items-center justify-center">
                          <svg className="w-3 h-3 text-white" viewBox="0 0 16 16" fill="none">
                            <path
                              d="M3.5 8.2L6.6 11.3L12.8 4.8"
                              stroke="currentColor"
                              strokeWidth="2.2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        </div>
                      ) : (
                        <span className="text-[11px] font-bold text-[#6E737B] leading-none">
                          x 72000
                        </span>
                      )}
                    </div>

                    {/* Right Item: Yellow Sports Car on Island */}
                    <div className="flex flex-col items-center justify-between h-full">
                      <div className="my-auto">
                        <YellowIslandSportsCar3D />
                      </div>
                      <span className="text-[11px] font-bold text-[#6E737B] leading-none">
                        x 1d
                      </span>
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* DAY 6 (Saturday): Coins x 81000 + Fiery Lava Bull Monster x 3d */}
            {(() => {
              const isSigned6 = signedDays >= 6;
              const isJustClaimed6 = justClaimedDay === 6;
              return (
                <div
                  onClick={() => {
                    if (!isSigned6) handleTriggerSignInDay(6);
                  }}
                  title="Saturday (Day 6)"
                  className={`relative h-[92px] rounded-[10px] bg-[#ECFAFF] pt-4 pb-1.5 px-1.5 flex flex-col justify-between transition-transform ${
                    !isSigned6 ? 'cursor-pointer active:scale-95' : ''
                  } ${isJustClaimed6 ? 'ring-2 ring-[#FFE119]' : ''}`}
                >
                  {/* Top-Left Badge 6 */}
                  <div
                    className={`absolute top-0 left-0 w-[23px] h-[19px] rounded-tl-[10px] rounded-br-[9px] flex items-center justify-center text-[11.5px] font-bold leading-none ${
                      isSigned6
                        ? 'bg-[#D5D5E0] text-white'
                        : 'bg-[#FFE119] text-[#1E1E1E]'
                    }`}
                  >
                    6
                  </div>

                  <div className="grid grid-cols-2 gap-0.5 w-full h-full items-center">
                    {/* Left Item: Stacked Gold Coins */}
                    <div className="flex flex-col items-center justify-between h-full">
                      <div className="my-auto">
                        <StackedGoldCoins3D size="sm" />
                      </div>
                      {isSigned6 ? (
                        <div className="w-[34px] h-[15px] rounded-full bg-[#D5D5E0] flex items-center justify-center">
                          <svg className="w-3 h-3 text-white" viewBox="0 0 16 16" fill="none">
                            <path
                              d="M3.5 8.2L6.6 11.3L12.8 4.8"
                              stroke="currentColor"
                              strokeWidth="2.2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        </div>
                      ) : (
                        <span className="text-[11px] font-bold text-[#6E737B] leading-none">
                          x 81000
                        </span>
                      )}
                    </div>

                    {/* Right Item: Fiery Lava Bull Monster */}
                    <div className="flex flex-col items-center justify-between h-full">
                      <div className="my-auto">
                        <FieryLavaBullCard3D />
                      </div>
                      <span className="text-[11px] font-bold text-[#6E737B] leading-none">
                        x 3d
                      </span>
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>

          {/* -------- ROW 3: DAY 7 (SUNDAY — LAST DAY OF THE WEEK "Big Reward") -------- */}
          {(() => {
            const isSigned7 = signedDays >= 7;
            const isJustClaimed7 = justClaimedDay === 7;
            return (
              <div
                onClick={() => {
                  if (!isSigned7) handleTriggerSignInDay(7);
                }}
                title="Sunday (Day 7 - Last Day of the Week Big Reward)"
                className={`relative h-[96px] rounded-[10px] mt-1.5 pt-5 pb-1.5 px-2 flex items-center justify-between overflow-hidden transition-transform ${
                  !isSigned7 ? 'cursor-pointer active:scale-[0.99]' : ''
                } ${isJustClaimed7 ? 'ring-2 ring-[#FFE119]' : ''}`}
                style={{
                  background:
                    'linear-gradient(90deg, #FFFDF2 0%, #FFF9DE 55%, #FFF3C4 100%)',
                }}
              >
                {/* Top-Left Dual Tag: Black "7" + Yellow "Big Reward" Ribbon */}
                <div className="absolute top-0 left-0 flex items-center z-20">
                  <div className="w-[23px] h-[19px] bg-[#1B1B1B] text-[#FFE119] rounded-tl-[10px] flex items-center justify-center text-[11.5px] font-bold leading-none">
                    7
                  </div>
                  <div
                    className="h-[19px] bg-[#FFE119] text-[#5C4300] pl-2 pr-3 flex items-center text-[10px] font-bold leading-none"
                    style={{
                      clipPath: 'polygon(0 0, 100% 0, 88% 100%, 0 100%)',
                    }}
                  >
                    Big Reward
                  </div>
                </div>

                {/* 4-Column Inner Layout: Coins (x 120000) | Frame (x 3d) | Supercar (x 3d) | Chest Watermark */}
                <div className="grid grid-cols-4 gap-1 w-full h-full items-center relative z-10">
                  {/* Col 1: Coins x 120000 */}
                  <div className="flex flex-col items-center justify-between h-full">
                    <div className="my-auto">
                      <StackedGoldCoins3D size="sm" />
                    </div>
                    {isSigned7 ? (
                      <div className="w-[34px] h-[15px] rounded-full bg-[#D5D5E0] flex items-center justify-center">
                        <svg className="w-3 h-3 text-white" viewBox="0 0 16 16" fill="none">
                          <path
                            d="M3.5 8.2L6.6 11.3L12.8 4.8"
                            stroke="currentColor"
                            strokeWidth="2.2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </div>
                    ) : (
                      <span className="text-[11px] font-bold text-[#6E737B] leading-none">
                        x 120000
                      </span>
                    )}
                  </div>

                  {/* Col 2: Golden Wreath Frame x 3d */}
                  <div className="flex flex-col items-center justify-between h-full">
                    <div className="my-auto">
                      <GoldenPhoenixWreathFrame3D />
                    </div>
                    <span className="text-[11px] font-bold text-[#6E737B] leading-none">
                      x 3d
                    </span>
                  </div>

                  {/* Col 3: Racing Supercar x 3d */}
                  <div className="flex flex-col items-center justify-between h-full">
                    <div className="my-auto">
                      <RacingSupercarCard3D />
                    </div>
                    <span className="text-[11px] font-bold text-[#6E737B] leading-none">
                      x 3d
                    </span>
                  </div>

                  {/* Col 4: Rightmost Big Treasure Chest Watermark */}
                  <div className="flex items-center justify-center h-full">
                    <SundayBigRewardChestWatermark />
                  </div>
                </div>
              </div>
            );
          })()}

          {/* -------- VIP2 BONUS LINE -------- */}
          <div className="mt-3 flex items-center justify-center gap-1.5">
            <span
              className="px-1.5 py-[1.5px] rounded-[4px] bg-[#1F1F1F] text-[#FFD700] text-[10px] font-black italic tracking-wider leading-none"
              style={{ fontFamily: '"Arial Black", sans-serif' }}
            >
              VIP
            </span>
            <span className="text-[11.5px] text-[#7A7E87] font-medium">
              VIP2 sign-in can get extra{' '}
              <strong className="text-[15.5px] font-extrabold text-[#1E1E1E]">
                108000
              </strong>{' '}
              coins
            </span>
          </div>

          {/* -------- BOTTOM ACTION BUTTON ("already signed in") -------- */}
          <div className="mt-2.5 flex justify-center">
            <button
              type="button"
              onClick={() => handleTriggerSignInDay()}
              className={`w-[86%] h-[42px] rounded-full font-bold text-[15.5px] transition-all active:scale-95 focus:outline-none ${
                isTodaySignedIn
                  ? 'bg-[#D5D5DE] text-[#55555B]'
                  : 'bg-gradient-to-b from-[#FFEE55] to-[#FFD000] text-[#1E1E1E] shadow-md'
              }`}
            >
              {isTodaySignedIn ? 'already signed in' : 'Sign in now'}
            </button>
          </div>
        </div>
      </div>

      {/* ================= BOTTOM TRANSLUCENT CIRCLE "X" CLOSE BUTTON ================= */}
      <button
        type="button"
        onClick={() => {
          playUIClick('close');
          onClose();
        }}
        aria-label="Close Weekly Sign-in"
        className="mt-5 w-8 h-8 rounded-full bg-white/25 border border-white/45 flex items-center justify-center text-white/90 active:scale-90 transition-transform focus:outline-none"
      >
        <svg className="w-4 h-4" viewBox="0 0 20 20" fill="none">
          <path
            d="M5 5L15 15M15 5L5 15"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>
      </button>
    </div>
  );
};
