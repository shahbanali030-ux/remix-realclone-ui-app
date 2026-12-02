import React, { useState } from 'react';
import { WinCelebrationEvent } from './InteractiveModals';

export type GameCategoryTab = 'All' | 'Greedy' | 'Slots' | 'Teen';

export interface GameCenterItem {
  id: string;
  title: string;
  iconUrl: string;
  category: GameCategoryTab[];
  betCoins: number;
  maxGemReward: number;
  maxCoinReward: number;
  badge?: 'HOT' | 'NEW';
}

export const GAME_CENTER_ITEMS: GameCenterItem[] = [
  // Row 1 (Marked Line 1: FruitParty, MagicCard, GreedyLion, Lucky77)
  {
    id: 'fruitparty',
    title: 'FruitParty',
    iconUrl: '/assets/games/fruitparty.webp',
    category: ['All', 'Slots'],
    betCoins: 500,
    maxGemReward: 2500,
    maxCoinReward: 5000,
    badge: 'HOT',
  },
  {
    id: 'magiccard',
    title: 'MagicCard',
    iconUrl: '/assets/games/magiccard.webp',
    category: ['All', 'Teen'],
    betCoins: 500,
    maxGemReward: 3200,
    maxCoinReward: 6500,
    badge: 'NEW',
  },
  {
    id: 'greedylion',
    title: 'GreedyLion',
    iconUrl: '/assets/games/greedylion.webp',
    category: ['All', 'Greedy'],
    betCoins: 500,
    maxGemReward: 4500,
    maxCoinReward: 9000,
    badge: 'HOT',
  },
  {
    id: 'lucky77',
    title: 'Lucky77',
    iconUrl: '/assets/games/lucky77.webp',
    category: ['All', 'Slots'],
    betCoins: 1000,
    maxGemReward: 7700,
    maxCoinReward: 15000,
    badge: 'HOT',
  },
  // Row 2 (Marked Line 2: Lavalink, GreedyBox, Tarot, BountyRacing)
  {
    id: 'lavalink',
    title: 'Lavalink',
    iconUrl: '/assets/games/lavalink.webp',
    category: ['All', 'Slots'],
    betCoins: 800,
    maxGemReward: 6000,
    maxCoinReward: 12000,
    badge: 'HOT',
  },
  {
    id: 'greedybox',
    title: 'GreedyBox',
    iconUrl: '/assets/games/greedybox.webp',
    category: ['All', 'Greedy'],
    betCoins: 500,
    maxGemReward: 4000,
    maxCoinReward: 8000,
    badge: 'NEW',
  },
  {
    id: 'tarot',
    title: 'Tarot',
    iconUrl: '/assets/games/tarot.webp',
    category: ['All', 'Teen'],
    betCoins: 600,
    maxGemReward: 4800,
    maxCoinReward: 9600,
    badge: 'NEW',
  },
  {
    id: 'bountyracing',
    title: 'BountyRacing',
    iconUrl: '/assets/games/bountyracing.webp',
    category: ['All', 'Greedy'],
    betCoins: 800,
    maxGemReward: 5000,
    maxCoinReward: 10000,
    badge: 'NEW',
  },
];

/**
 * 3D Faceted Red Ruby Gem Icon (Exact match to screenshot red octagonal gem)
 */
export const RedGemIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 28 28" className={className} fill="none">
    <defs>
      <radialGradient id="rubyGemSphere" cx="0.38" cy="0.32" r="0.65">
        <stop offset="0%" stopColor="#FF9E9E" />
        <stop offset="28%" stopColor="#FF2A4B" />
        <stop offset="68%" stopColor="#C8001D" />
        <stop offset="100%" stopColor="#68000B" />
      </radialGradient>
      <linearGradient id="rubyFacetLight" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.75" />
        <stop offset="100%" stopColor="#FF1744" stopOpacity="0.1" />
      </linearGradient>
    </defs>
    {/* Octagonal 3D Ruby Body */}
    <polygon
      points="9,2 19,2 26,9 26,19 19,26 9,26 2,19 2,9"
      fill="url(#rubyGemSphere)"
      stroke="#FF8A80"
      strokeWidth="0.8"
    />
    {/* Upper Left Bright Facet */}
    <polygon points="9,2 19,2 16,8 8,9 2,9" fill="url(#rubyFacetLight)" />
    {/* Center Table Facet */}
    <polygon
      points="8,8 20,8 21,19 14,22 7,18"
      fill="#E11D48"
      fillOpacity="0.55"
      stroke="#FDA4AF"
      strokeWidth="0.6"
    />
    {/* Facet Cut Lines */}
    <line x1="9" y1="2" x2="8" y2="8" stroke="#FFE4E6" strokeWidth="0.7" opacity="0.8" />
    <line x1="19" y1="2" x2="20" y2="8" stroke="#FFE4E6" strokeWidth="0.7" opacity="0.7" />
    <line x1="2" y1="9" x2="8" y2="8" stroke="#FFE4E6" strokeWidth="0.7" opacity="0.7" />
    <line x1="26" y1="9" x2="20" y2="8" stroke="#FECDD3" strokeWidth="0.6" opacity="0.5" />
    <line x1="7" y1="18" x2="2" y2="19" stroke="#FECDD3" strokeWidth="0.6" opacity="0.5" />
    <line x1="21" y1="19" x2="26" y2="19" stroke="#FECDD3" strokeWidth="0.6" opacity="0.5" />
    <line x1="14" y1="22" x2="19" y2="26" stroke="#FECDD3" strokeWidth="0.6" opacity="0.5" />
    {/* Specular White Glint */}
    <circle cx="9.5" cy="7.5" r="1.8" fill="#FFFFFF" opacity="0.95" />
    <circle cx="17.5" cy="18.5" r="1.1" fill="#FFCDD2" opacity="0.75" />
  </svg>
);

/**
 * 3D Golden Trophy with Star & Pedestal Base (Exact match to Top 1 card left icon)
 */
const GoldTrophyCupSVG: React.FC<{ className?: string }> = ({ className = 'w-[36px] h-[40px]' }) => (
  <svg viewBox="0 0 44 48" className={className} fill="none">
    <defs>
      <linearGradient id="cupGold" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#FFF9C4" />
        <stop offset="30%" stopColor="#FACC15" />
        <stop offset="70%" stopColor="#CA8A04" />
        <stop offset="100%" stopColor="#78350F" />
      </linearGradient>
      <linearGradient id="baseGold" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#A16207" />
        <stop offset="50%" stopColor="#FDE047" />
        <stop offset="100%" stopColor="#854D0E" />
      </linearGradient>
    </defs>
    {/* Left & Right Ear Handles */}
    <path
      d="M12,10 H7 C4.8,10 3.5,12 4,14.8 C4.6,18.5 8,21.5 13,22"
      stroke="url(#cupGold)"
      strokeWidth="2.8"
      strokeLinecap="round"
    />
    <path
      d="M32,10 H37 C39.2,10 40.5,12 40,14.8 C39.4,18.5 36,21.5 31,22"
      stroke="url(#cupGold)"
      strokeWidth="2.8"
      strokeLinecap="round"
    />
    {/* Trophy Rim & Bowl */}
    <ellipse cx="22" cy="8" rx="11" ry="2.5" fill="#FEF08A" stroke="#CA8A04" strokeWidth="0.8" />
    <path
      d="M11,8 H33 L30.5,21 C29.5,26.5 26,29.5 22,29.5 C18,29.5 14.5,26.5 13.5,21 Z"
      fill="url(#cupGold)"
    />
    {/* Embossed 5-Point Star on Cup */}
    <polygon
      points="22,12.5 23.6,16 27.4,16.4 24.5,18.9 25.3,22.6 22,20.6 18.7,22.6 19.5,18.9 16.6,16.4 20.4,16"
      fill="#FFFBEB"
      stroke="#B45309"
      strokeWidth="0.5"
    />
    {/* Stem */}
    <path d="M19.5,29 H24.5 L25.5,36 H18.5 Z" fill="url(#cupGold)" />
    {/* Stepped Round Pedestal Base */}
    <rect x="13" y="36" width="18" height="3.5" rx="1.7" fill="url(#baseGold)" />
    <rect x="10.5" y="39.5" width="23" height="4.5" rx="2.2" fill="url(#baseGold)" stroke="#78350F" strokeWidth="0.6" />
  </svg>
);

/**
 * Golden Crown + Laurel Wreath Mystery Mask Emblem (Exact match to Top 1 right emblem in screenshot)
 */
const MysteryMaskWreathEmblemSVG: React.FC<{ className?: string }> = ({
  className = 'w-[46px] h-[42px]',
}) => (
  <svg viewBox="0 0 56 50" className={className} fill="none">
    <defs>
      <linearGradient id="wreathGold" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#FFF9C4" />
        <stop offset="40%" stopColor="#FACC15" />
        <stop offset="80%" stopColor="#CA8A04" />
        <stop offset="100%" stopColor="#78350F" />
      </linearGradient>
    </defs>
    {/* Left Golden Wing / Laurel Branch */}
    <path
      d="M20,40 C10,37 5,28 7,17 C9,22 12,24 14,23 C10,18 11,11 15,8 C15,13 17,16 19,16"
      fill="url(#wreathGold)"
    />
    {/* Right Golden Wing / Laurel Branch */}
    <path
      d="M36,40 C46,37 51,28 49,17 C47,22 44,24 42,23 C46,18 45,11 41,8 C41,13 39,16 37,16"
      fill="url(#wreathGold)"
    />
    {/* Dark Circular Inner Shield */}
    <circle cx="28" cy="25" r="14.5" fill="#1E242B" stroke="url(#wreathGold)" strokeWidth="2.4" />
    {/* Top Golden Crown */}
    <polygon
      points="20,12 22,5 25.5,9.5 28,4 30.5,9.5 34,5 36,12"
      fill="url(#wreathGold)"
      stroke="#78350F"
      strokeWidth="0.5"
    />
    {/* White Masquerade Domino Mask Inside Circle */}
    <path
      d="M17.5,22 C19.5,19 24,19.5 28,21.5 C32,19.5 36.5,19 38.5,22 C39.5,25.5 36.5,30 32.5,29.5 C30,29.2 29,27.2 28,27.2 C27,27.2 26,29.2 23.5,29.5 C19.5,30 16.5,25.5 17.5,22 Z"
      fill="#F8FAFC"
    />
    {/* Mask Eye Cutouts */}
    <ellipse cx="23" cy="24.5" rx="2.8" ry="1.7" fill="#1E242B" />
    <ellipse cx="33" cy="24.5" rx="2.8" ry="1.7" fill="#1E242B" />
    {/* Bottom Golden Ribbon & Purple Amethyst Gem */}
    <path d="M21,38 L28,44 L35,38 L31,36 H25 Z" fill="url(#wreathGold)" />
    <polygon points="28,37 31,40.5 28,44 25,40.5" fill="#A855F7" stroke="#FDE047" strokeWidth="0.7" />
  </svg>
);

/**
 * HD 3D Game Artwork Icon for the 8 Game Center Cards & Floating Bottom Bar
 */
export const GameArtworkIcon: React.FC<{ gameId: string; className?: string }> = ({
  gameId,
  className = 'w-full h-full',
}) => {
  const matchedGame = GAME_CENTER_ITEMS.find((g) => g.id === gameId);
  if (matchedGame) {
    return (
      <img
        src={matchedGame.iconUrl}
        alt={matchedGame.title}
        decoding="sync"
        loading="eager"
        className={`${className} object-cover rounded-[18px] select-none pointer-events-none`}
      />
    );
  }

  switch (gameId) {
    case 'fruit_party_2':
    case 'fruit_party_1': {
      const showRomanII = gameId === 'fruit_party_2';
      return (
        <svg viewBox="0 0 96 96" className={className} fill="none">
          <defs>
            <linearGradient id="fpBoardGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#4C1D95" />
              <stop offset="50%" stopColor="#5B21B6" />
              <stop offset="100%" stopColor="#2E1065" />
            </linearGradient>
            <radialGradient id="kiwiGreen" cx="0.5" cy="0.5" r="0.5">
              <stop offset="0%" stopColor="#ECFCCB" />
              <stop offset="35%" stopColor="#A3E635" />
              <stop offset="80%" stopColor="#4D7C0F" />
              <stop offset="100%" stopColor="#365314" />
            </radialGradient>
            <radialGradient id="strawberryRed" cx="0.35" cy="0.35" r="0.65">
              <stop offset="0%" stopColor="#FDA4AF" />
              <stop offset="40%" stopColor="#F43F5E" />
              <stop offset="85%" stopColor="#BE123C" />
              <stop offset="100%" stopColor="#881337" />
            </radialGradient>
          </defs>
          {/* Base Rounded Tile */}
          <rect width="96" height="96" rx="22" fill="url(#fpBoardGrad)" />
          {/* Tilted 3D Purple Slot Grid Board on Lower Half */}
          <path
            d="M4,52 L92,46 L96,96 L0,96 Z"
            fill="#3B0764"
            stroke="#A855F7"
            strokeWidth="1.2"
          />
          {/* Grid Cells */}
          <rect
            x="8"
            y="53"
            width="24"
            height="17"
            rx="4"
            fill="#581C87"
            stroke="#C084FC"
            strokeWidth="1.2"
          />
          <text x="20" y="65" textAnchor="middle" fill="#FACC15" fontSize="11" fontWeight="900">
            77
          </text>
          <rect
            x="36"
            y="53"
            width="24"
            height="17"
            rx="4"
            fill="#3B0764"
            stroke="#F472B6"
            strokeWidth="1.2"
          />
          <text x="48" y="65" textAnchor="middle" fill="#FDE047" fontSize="10.5" fontWeight="900">
            06
          </text>
          <rect
            x="64"
            y="53"
            width="24"
            height="17"
            rx="4"
            fill="#581C87"
            stroke="#C084FC"
            strokeWidth="1.2"
          />
          <rect
            x="10"
            y="74"
            width="24"
            height="17"
            rx="4"
            fill="#4C1D95"
            stroke="#C084FC"
            strokeWidth="1.2"
          />
          <path d="M16,85 Q22,76 28,85 Z" fill="#EF4444" stroke="#22C55E" strokeWidth="1.5" />
          <rect
            x="38"
            y="74"
            width="24"
            height="17"
            rx="4"
            fill="#4C1D95"
            stroke="#C084FC"
            strokeWidth="1.2"
          />
          <circle cx="50" cy="82" r="5" fill="#A855F7" />
          {/* Top Purple Plums/Grapes */}
          <circle cx="52" cy="11" r="9" fill="#6D28D9" />
          <circle cx="64" cy="14" r="8" fill="#7C3AED" />
          {/* Left Giant Juicy Green Kiwi Half */}
          <ellipse
            cx="26"
            cy="31"
            rx="22"
            ry="18"
            transform="rotate(-18 26 31)"
            fill="#78350F"
          />
          <ellipse
            cx="27"
            cy="29"
            rx="20"
            ry="15.5"
            transform="rotate(-18 27 29)"
            fill="url(#kiwiGreen)"
          />
          {/* Kiwi Seeds */}
          <circle cx="22" cy="24" r="1" fill="#1E293B" />
          <circle cx="28" cy="22" r="1" fill="#1E293B" />
          <circle cx="33" cy="25" r="1" fill="#1E293B" />
          <circle cx="32" cy="31" r="1" fill="#1E293B" />
          <circle cx="25" cy="34" r="1" fill="#1E293B" />
          <circle cx="19" cy="30" r="1" fill="#1E293B" />
          {/* Center Glossy Red Cherry */}
          <path d="M44,36 Q47,16 58,10" stroke="#4D7C0F" strokeWidth="2.2" fill="none" />
          <circle cx="44" cy="41" r="10.5" fill="#DC2626" />
          <circle cx="41" cy="38" r="3" fill="#FCA5A5" opacity="0.8" />
          {/* Right Giant Red Strawberry */}
          <path
            d="M66,18 C80,18 88,30 82,46 C77,56 67,58 60,48 C54,38 56,18 66,18 Z"
            fill="url(#strawberryRed)"
          />
          {/* Strawberry Green Leaves */}
          <path d="M60,18 L68,12 L72,19 L80,14 L77,22 L85,22 L73,25 Z" fill="#22C55E" />
          {/* Strawberry Seeds */}
          <circle cx="66" cy="30" r="0.9" fill="#FEF08A" />
          <circle cx="73" cy="29" r="0.9" fill="#FEF08A" />
          <circle cx="78" cy="35" r="0.9" fill="#FEF08A" />
          <circle cx="70" cy="37" r="0.9" fill="#FEF08A" />
          <circle cx="64" cy="41" r="0.9" fill="#FEF08A" />
          <circle cx="74" cy="44" r="0.9" fill="#FEF08A" />
          {/* Optional Bottom-Right Pink-Red "II" Badge (Fruit Party II) */}
          {showRomanII && (
            <g>
              <rect
                x="62"
                y="62"
                width="30"
                height="30"
                rx="7"
                fill="#F43F5E"
                stroke="#FDA4AF"
                strokeWidth="1.2"
              />
              <text
                x="77"
                y="84"
                textAnchor="middle"
                fill="#FFFFFF"
                fontSize="21"
                fontWeight="900"
                fontFamily="Georgia, serif"
              >
                II
              </text>
            </g>
          )}
        </svg>
      );
    }

    case 'delicious':
      return (
        <svg viewBox="0 0 96 96" className={className} fill="none">
          <defs>
            <linearGradient id="delRedBg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#EF4444" />
              <stop offset="55%" stopColor="#DC2626" />
              <stop offset="100%" stopColor="#991B1B" />
            </linearGradient>
          </defs>
          {/* Bright Red Rounded Square Background */}
          <rect width="96" height="96" rx="22" fill="url(#delRedBg)" />
          {/* White Plate Rim */}
          <circle cx="48" cy="47" r="37" fill="#F8FAFC" stroke="#E2E8F0" strokeWidth="2" />
          {/* Golden Crust & Melted Cheese Pizza */}
          <circle cx="48" cy="47" r="32" fill="#F59E0B" />
          <circle cx="48" cy="47" r="27.5" fill="#FDE047" />
          {/* Pizza Slice Cut Lines */}
          <line x1="48" y1="19" x2="48" y2="75" stroke="#D97706" strokeWidth="1" opacity="0.6" />
          <line x1="20" y1="47" x2="76" y2="47" stroke="#D97706" strokeWidth="1" opacity="0.6" />
          {/* Pepperoni, Olives, Bell Peppers & Herbs on Pizza */}
          <circle cx="38" cy="34" r="4.2" fill="#DC2626" />
          <circle cx="58" cy="33" r="4.2" fill="#DC2626" />
          <circle cx="34" cy="52" r="4.2" fill="#DC2626" />
          <circle cx="61" cy="51" r="4.2" fill="#DC2626" />
          <circle cx="48" cy="43" r="4.2" fill="#DC2626" />
          <circle cx="45" cy="28" r="2" fill="#15803D" />
          <circle cx="54" cy="44" r="2" fill="#15803D" />
          <circle cx="39" cy="43" r="2" fill="#15803D" />
          <circle cx="48" cy="58" r="3.5" fill="#EA580C" />
          {/* Left Silver Knife */}
          <g transform="rotate(-14 16 48)">
            <path d="M12,14 C17,14 19,24 19,44 L13,44 Z" fill="#E2E8F0" stroke="#64748B" strokeWidth="1" />
            <rect x="13" y="44" width="5" height="22" rx="2.5" fill="#94A3B8" stroke="#475569" strokeWidth="1" />
          </g>
          {/* Right Silver Fork */}
          <g transform="rotate(14 80 48)">
            <rect x="75" y="16" width="8" height="16" rx="2" fill="#E2E8F0" stroke="#64748B" strokeWidth="1" />
            <line x1="77.5" y1="16" x2="77.5" y2="26" stroke="#475569" strokeWidth="1" />
            <line x1="80.5" y1="16" x2="80.5" y2="26" stroke="#475569" strokeWidth="1" />
            <rect x="76.5" y="32" width="5" height="32" rx="2.5" fill="#94A3B8" stroke="#475569" strokeWidth="1" />
          </g>
          {/* Bottom Bold White Text "DELICIOUS" with Thick Dark-Blue Outline */}
          <text
            x="48"
            y="81"
            textAnchor="middle"
            fill="#FFFFFF"
            stroke="#1E3A8A"
            strokeWidth="4.5"
            paintOrder="stroke"
            fontSize="15.5"
            fontWeight="900"
            fontFamily="Arial Black, Arial, sans-serif"
            letterSpacing="-0.5"
          >
            DELICIOUS
          </text>
        </svg>
      );

    case 'luck77':
      return (
        <svg viewBox="0 0 96 96" className={className} fill="none">
          <defs>
            <radialGradient id="l77Drum" cx="0.5" cy="0.48" r="0.52">
              <stop offset="0%" stopColor="#FEF08A" />
              <stop offset="28%" stopColor="#38BDF8" />
              <stop offset="65%" stopColor="#1D4ED8" />
              <stop offset="100%" stopColor="#1E1B4B" />
            </radialGradient>
            <linearGradient id="l77Num" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FEF08A" />
              <stop offset="35%" stopColor="#EF4444" />
              <stop offset="100%" stopColor="#991B1B" />
            </linearGradient>
          </defs>
          <rect width="96" height="96" rx="22" fill="#1E1B4B" />
          {/* Bottom Purple-Blue Striped Arcade Stage */}
          <rect x="0" y="68" width="96" height="28" fill="#312E81" />
          {/* Glowing Golden & Neon Blue Wheel Drum */}
          <circle
            cx="48"
            cy="48"
            r="39"
            fill="url(#l77Drum)"
            stroke="#FACC15"
            strokeWidth="3.5"
          />
          <circle
            cx="48"
            cy="48"
            r="33"
            fill="none"
            stroke="#38BDF8"
            strokeWidth="1.5"
            strokeDasharray="4 3"
          />
          {/* Sunburst Rays from Center */}
          <circle cx="48" cy="48" r="9" fill="#FEF08A" />
          {/* Red Apple at Top of Wheel */}
          <circle cx="54" cy="14" r="8.5" fill="#DC2626" stroke="#FEF08A" strokeWidth="1" />
          <path d="M54,5 Q58,2 60,6" stroke="#22C55E" strokeWidth="2" strokeLinecap="round" />
          {/* Floating Green & Red Lottery Balls Inside Drum */}
          <circle cx="29" cy="28" r="5" fill="#EF4444" />
          <circle cx="22" cy="44" r="5.5" fill="#22C55E" />
          <circle cx="20" cy="60" r="7" fill="#22C55E" stroke="#86EFAC" strokeWidth="1" />
          <circle cx="69" cy="36" r="5.5" fill="#22C55E" />
          <circle cx="40" cy="36" r="4.5" fill="#3B82F6" />
          {/* Giant 3D Red-Gold "77" on Bottom Right */}
          <text
            x="60"
            y="84"
            textAnchor="middle"
            fill="url(#l77Num)"
            stroke="#FDE047"
            strokeWidth="3"
            paintOrder="stroke"
            fontSize="36"
            fontWeight="900"
            fontStyle="italic"
            fontFamily="Arial Black, sans-serif"
          >
            77
          </text>
        </svg>
      );

    case 'greedy_lion_2':
    case 'greedy_lion_1': {
      const showRomanII = gameId === 'greedy_lion_2';
      return (
        <svg viewBox="0 0 96 96" className={className} fill="none">
          <defs>
            <linearGradient id="glSky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2563EB" />
              <stop offset="55%" stopColor="#60A5FA" />
              <stop offset="100%" stopColor="#FEF3C7" />
            </linearGradient>
          </defs>
          <rect width="96" height="96" rx="22" fill="url(#glSky)" />
          {/* Golden Palace Columns in Background */}
          <rect x="8" y="14" width="10" height="65" rx="3" fill="#FDE68A" opacity="0.55" />
          <rect x="78" y="14" width="10" height="65" rx="3" fill="#FDE68A" opacity="0.55" />
          {/* Cute 3D Lion Body & White Robe */}
          <ellipse cx="48" cy="70" rx="18" ry="15" fill="#F59E0B" />
          <path d="M35,62 Q48,70 61,62 L64,84 H32 Z" fill="#FFFBEB" />
          {/* Raised Cheering Lion Paws */}
          <circle cx="27" cy="48" r="6.5" fill="#FBBF24" stroke="#B45309" strokeWidth="1" />
          <circle cx="69" cy="48" r="6.5" fill="#FBBF24" stroke="#B45309" strokeWidth="1" />
          {/* White Arabic Keffiyeh Headscarf & Black Agal Ring */}
          <path
            d="M26,46 C24,24 34,15 48,15 C62,15 72,24 70,46 C68,54 64,58 60,58 H36 C32,58 28,54 26,46 Z"
            fill="#FFFFFF"
            stroke="#E2E8F0"
            strokeWidth="1.2"
          />
          <ellipse cx="48" cy="22" rx="16" ry="4" fill="#1E293B" />
          {/* Cute Lion Face */}
          <circle cx="48" cy="40" r="15" fill="#FBBF24" stroke="#B45309" strokeWidth="1.2" />
          <ellipse cx="48" cy="45" rx="9" ry="6.5" fill="#FEF3C7" />
          {/* Big Happy Eyes & Smile */}
          <circle cx="42" cy="37" r="2.6" fill="#1E293B" />
          <circle cx="41.2" cy="36.2" r="0.9" fill="#FFFFFF" />
          <circle cx="54" cy="37" r="2.6" fill="#1E293B" />
          <circle cx="53.2" cy="36.2" r="0.9" fill="#FFFFFF" />
          <polygon points="48,41 45,44 51,44" fill="#92400E" />
          <path d="M43,46 Q48,51 53,46" fill="#DC2626" stroke="#78350F" strokeWidth="1.2" />
          {/* 4 Floating Food Pedestals Around Lion (Corn, Steak, Strawberry, Grapes) */}
          {/* Top-Left Corn */}
          <circle cx="19" cy="24" r="6" fill="#FACC15" stroke="#16A34A" strokeWidth="1.5" />
          {/* Top-Right Red Meat Steak */}
          <ellipse cx="77" cy="28" rx="8" ry="6" fill="#EF4444" stroke="#FECDD3" strokeWidth="1.5" />
          <circle cx="75" cy="27" r="1.8" fill="#FFFFFF" />
          {/* Bottom-Left Strawberry on Golden Pedestal */}
          <ellipse cx="19" cy="77" rx="10" ry="4.5" fill="#FDE047" stroke="#CA8A04" strokeWidth="1" />
          <circle cx="19" cy="69" r="6.5" fill="#F43F5E" />
          <path d="M15,64 H23 L19,61 Z" fill="#22C55E" />
          {/* Bottom-Right Purple Grapes on Golden Pedestal */}
          <ellipse cx="76" cy="77" rx="10" ry="4.5" fill="#FDE047" stroke="#CA8A04" strokeWidth="1" />
          <circle cx="74" cy="68" r="3.5" fill="#9333EA" />
          <circle cx="79" cy="68" r="3.5" fill="#7E22CE" />
          <circle cx="76.5" cy="72" r="3.5" fill="#A855F7" />
          {/* Optional Bottom-Right Pink-Red "II" Badge (Greedy Lion II) */}
          {showRomanII && (
            <g>
              <rect
                x="62"
                y="62"
                width="30"
                height="30"
                rx="7"
                fill="#F43F5E"
                stroke="#FDA4AF"
                strokeWidth="1.2"
              />
              <text
                x="77"
                y="84"
                textAnchor="middle"
                fill="#FFFFFF"
                fontSize="21"
                fontWeight="900"
                fontFamily="Georgia, serif"
              >
                II
              </text>
            </g>
          )}
        </svg>
      );
    }

    case 'olympus':
      return (
        <svg viewBox="0 0 96 96" className={className} fill="none">
          <defs>
            <linearGradient id="zeusSky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0284C7" />
              <stop offset="55%" stopColor="#38BDF8" />
              <stop offset="100%" stopColor="#E0F2FE" />
            </linearGradient>
            <linearGradient id="zeusArmor" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FEF08A" />
              <stop offset="50%" stopColor="#F59E0B" />
              <stop offset="100%" stopColor="#92400E" />
            </linearGradient>
          </defs>
          <rect width="96" height="96" rx="22" fill="url(#zeusSky)" />
          {/* Bright Sky Lightning Streaks */}
          <path d="M18,8 L10,28 L19,29 L12,48" stroke="#E0F2FE" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M78,10 L86,28 L77,30 L84,48" stroke="#FEF08A" strokeWidth="2.2" strokeLinecap="round" />
          {/* Muscular Torso & Golden Shoulder Armor */}
          <path
            d="M14,96 C14,68 28,56 48,56 C68,56 82,68 82,96 Z"
            fill="#FDBA74"
            stroke="#C2410C"
            strokeWidth="1"
          />
          {/* Golden Diagonal Chest Strap & Pauldron */}
          <path d="M12,68 C22,56 36,56 44,66 L26,96 H12 Z" fill="url(#zeusArmor)" />
          <path d="M28,96 L64,58 L74,64 L40,96 Z" fill="url(#zeusArmor)" />
          {/* Flowing Silver-White Hair & Beard */}
          <circle cx="48" cy="36" r="19" fill="#F1F5F9" />
          {/* Zeus Face */}
          <circle cx="48" cy="36" r="13" fill="#FDBA74" />
          {/* Golden Crown Headband */}
          <path d="M35,27 L42,21 L48,25 L54,21 L61,27 L59,31 H37 Z" fill="url(#zeusArmor)" />
          {/* Glowing Cyan-White Eyes */}
          <circle cx="43.5" cy="34" r="2.2" fill="#E0F2FE" />
          <circle cx="52.5" cy="34" r="2.2" fill="#E0F2FE" />
          {/* Full Majestic White Beard & Mustache */}
          <path
            d="M33,39 C31,56 39,67 48,68 C57,67 65,56 63,39 C58,43 53,44 48,44 C43,44 38,43 33,39 Z"
            fill="#FFFFFF"
            stroke="#CBD5E1"
            strokeWidth="1.2"
          />
        </svg>
      );

    case 'bounty_racing':
      return (
        <svg viewBox="0 0 96 96" className={className} fill="none">
          <defs>
            <linearGradient id="raceNight" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#090D16" />
              <stop offset="55%" stopColor="#1E1B4B" />
              <stop offset="100%" stopColor="#431407" />
            </linearGradient>
            <linearGradient id="neonCarBody" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#38BDF8" />
              <stop offset="35%" stopColor="#EC4899" />
              <stop offset="75%" stopColor="#E11D48" />
              <stop offset="100%" stopColor="#F97316" />
            </linearGradient>
          </defs>
          <rect width="96" height="96" rx="22" fill="url(#raceNight)" />
          {/* Fiery Orange Speed Track Lines at Bottom */}
          <path d="M0,78 L96,62 L96,96 L0,96 Z" fill="#7C2D12" />
          <line x1="6" y1="86" x2="92" y2="70" stroke="#F97316" strokeWidth="3" />
          <line x1="20" y1="92" x2="96" y2="78" stroke="#FACC15" strokeWidth="2" />
          {/* Top-Left Stacked White Impact Text: "BOUNTY RACING" */}
          <text
            x="8"
            y="21"
            fill="#FFFFFF"
            fontSize="11.5"
            fontWeight="900"
            fontFamily="Arial Black, Impact, sans-serif"
            letterSpacing="-0.3"
          >
            BOUNTY
          </text>
          <text
            x="8"
            y="38"
            fill="#F8FAFC"
            fontSize="16.5"
            fontWeight="900"
            fontFamily="Arial Black, Impact, sans-serif"
            letterSpacing="-0.6"
          >
            RACING
          </text>
          {/* Neon Pink/Magenta & Cyan Sports Car Speeding Left */}
          <path
            d="M10,66 L22,53 L46,45 L74,45 L88,54 L86,67 L14,71 Z"
            fill="url(#neonCarBody)"
            stroke="#F472B6"
            strokeWidth="1"
          />
          {/* Dark Tinted Cockpit Canopy */}
          <polygon points="28,53 48,47 68,48 56,55" fill="#0F172A" stroke="#38BDF8" strokeWidth="1" />
          {/* Glowing Headlight & Wheels */}
          <ellipse cx="18" cy="63" rx="4" ry="2" fill="#FEF08A" />
          <circle cx="34" cy="67" r="7.5" fill="#0F172A" stroke="#F97316" strokeWidth="2.2" />
          <circle cx="72" cy="64" r="7.5" fill="#0F172A" stroke="#F97316" strokeWidth="2.2" />
        </svg>
      );

    case 'ocean_star':
      return (
        <svg viewBox="0 0 96 96" className={className} fill="none">
          <rect width="96" height="96" rx="22" fill="#0284C7" />
          <circle cx="30" cy="34" r="14" fill="#38BDF8" opacity="0.6" />
          <circle cx="66" cy="30" r="16" fill="#FACC15" opacity="0.7" />
          <text
            x="48"
            y="64"
            textAnchor="middle"
            fill="#FACC15"
            stroke="#78350F"
            strokeWidth="3"
            paintOrder="stroke"
            fontSize="22"
            fontWeight="900"
          >
            Star
          </text>
        </svg>
      );

    case 'space_rocket':
      return (
        <svg viewBox="0 0 96 96" className={className} fill="none">
          <rect width="96" height="96" rx="22" fill="#0F172A" />
          <path d="M12,72 L58,24" stroke="#F97316" strokeWidth="10" strokeLinecap="round" />
          <path d="M12,72 L54,28" stroke="#FEF08A" strokeWidth="5" strokeLinecap="round" />
          <polygon points="66,16 48,24 58,34" fill="#A855F7" />
          <circle cx="72" cy="58" r="13" fill="#B45309" />
        </svg>
      );

    case 'fruit_slice':
      return (
        <svg viewBox="0 0 96 96" className={className} fill="none">
          <rect width="96" height="96" rx="22" fill="#14532D" />
          <circle cx="28" cy="52" r="20" fill="#FACC15" />
          <path d="M42,68 A26,26 0 0,1 88,42 Z" fill="#EF4444" stroke="#22C55E" strokeWidth="4" />
        </svg>
      );

    case 'royal_wheel':
      return (
        <svg viewBox="0 0 96 96" className={className} fill="none">
          <rect width="96" height="96" rx="22" fill="#3B0764" />
          <ellipse cx="48" cy="56" rx="34" ry="20" fill="#A855F7" stroke="#FACC15" strokeWidth="3" />
        </svg>
      );

    case 'turntable_shortcut':
      return (
        <svg viewBox="0 0 96 96" className={className} fill="none">
          <defs>
            <radialGradient id="ttBg" cx="0.5" cy="0.5" r="0.5">
              <stop offset="0%" stopColor="#991B1B" />
              <stop offset="70%" stopColor="#450A0A" />
              <stop offset="100%" stopColor="#1C0404" />
            </radialGradient>
          </defs>
          <rect width="96" height="96" rx="20" fill="url(#ttBg)" stroke="#D97706" strokeWidth="2" />
          {/* Glowing Golden Wheel Ring */}
          <circle cx="48" cy="48" r="32" fill="#7F1D1D" stroke="#FACC15" strokeWidth="4.5" />
          <path d="M48,48 L48,18 A30,30 0 0,1 75,34 Z" fill="#22C55E" />
          <path d="M48,48 L75,34 A30,30 0 0,1 75,62 Z" fill="#EAB308" />
          <path d="M48,48 L75,62 A30,30 0 0,1 48,78 Z" fill="#EC4899" />
          <path d="M48,48 L48,78 A30,30 0 0,1 21,62 Z" fill="#3B82F6" />
          <path d="M48,48 L21,62 A30,30 0 0,1 21,34 Z" fill="#F97316" />
          <circle cx="48" cy="48" r="14" fill="#991B1B" stroke="#FDE047" strokeWidth="2" />
          <text x="48" y="51" textAnchor="middle" fill="#FEF08A" fontSize="8" fontWeight="900">
            SPIN
          </text>
          {/* Bottom Gold Coins */}
          <circle cx="22" cy="82" r="6" fill="#FACC15" />
          <circle cx="74" cy="82" r="6" fill="#FACC15" />
        </svg>
      );

    case 'lucky_bag':
    default:
      return (
        <svg viewBox="0 0 96 96" className={className} fill="none">
          <defs>
            <linearGradient id="lbFestiveBg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#B91C1C" />
              <stop offset="50%" stopColor="#DC2626" />
              <stop offset="100%" stopColor="#7F1D1D" />
            </linearGradient>
            <linearGradient id="lbGoldGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FFFBEB" />
              <stop offset="45%" stopColor="#FACC15" />
              <stop offset="100%" stopColor="#B45309" />
            </linearGradient>
          </defs>
          <rect width="96" height="96" rx="20" fill="url(#lbFestiveBg)" stroke="#FACC15" strokeWidth="2" />
          {/* Top Yellow Title "Lucky Bag" Inside Icon (Matches Screenshot) */}
          <text
            x="48"
            y="22"
            textAnchor="middle"
            fill="#FDE047"
            stroke="#7F1D1D"
            strokeWidth="2.5"
            paintOrder="stroke"
            fontSize="13.5"
            fontWeight="900"
            fontFamily="Arial Black, sans-serif"
          >
            Lucky Bag
          </text>
          {/* Overflowing Pile of Gold Coins */}
          <circle cx="35" cy="42" r="9" fill="url(#lbGoldGrad)" stroke="#92400E" strokeWidth="1" />
          <circle cx="61" cy="42" r="9" fill="url(#lbGoldGrad)" stroke="#92400E" strokeWidth="1" />
          <circle cx="48" cy="37" r="11" fill="url(#lbGoldGrad)" stroke="#92400E" strokeWidth="1" />
          {/* Red & Gold Fortune Bag Body at Bottom */}
          <path
            d="M22,50 C16,64 20,86 35,90 H61 C76,86 80,64 74,50 Q48,58 22,50 Z"
            fill="#E11D48"
            stroke="url(#lbGoldGrad)"
            strokeWidth="2.5"
          />
          <circle cx="48" cy="72" r="9" fill="url(#lbGoldGrad)" />
        </svg>
      );
  }
};

interface RoomGameCenterModalProps {
  userCoins: number;
  onAddCoins: (amount: number) => void;
  onSpendCoins: (amount: number) => boolean;
  onOpenFruitGame?: () => void;
  onOpenLuckyDraw?: () => void;
  onWinCelebration?: (event: Omit<WinCelebrationEvent, 'id'>) => void;
  onClose: () => void;
}

export const RoomGameCenterModal: React.FC<RoomGameCenterModalProps> = ({
  userCoins,
  onAddCoins,
  onSpendCoins,
  onOpenFruitGame,
  onOpenLuckyDraw,
  onWinCelebration,
  onClose,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<GameCategoryTab>('All');
  // Exact initial gem count from user's screenshot: 2302400
  const [userGems, setUserGems] = useState<number>(2302400);
  const [topRankerGems, setTopRankerGems] = useState<number>(662390000);
  const [showExchangeDrawer, setShowExchangeDrawer] = useState<boolean>(false);
  const [showGemRankList, setShowGemRankList] = useState<boolean>(false);
  const [activeQuickGame, setActiveQuickGame] = useState<GameCenterItem | null>(null);
  const [isQuickSpinning, setIsQuickSpinning] = useState<boolean>(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const categories: GameCategoryTab[] = ['All', 'Greedy', 'Slots', 'Teen'];

  const filteredGames = GAME_CENTER_ITEMS.filter((item) =>
    item.category.includes(selectedCategory)
  );

  const showNotice = (msg: string) => {
    setStatusNotice(msg);
    window.setTimeout(() => {
      setStatusNotice((prev) => (prev === msg ? null : prev));
    }, 2400);
  };

  const handleSelectGameCard = (game: GameCenterItem) => {
    if (game.id === 'fruitparty' && onOpenFruitGame) {
      onClose();
      onOpenFruitGame();
      return;
    }
    if (game.id === 'lucky77' && onOpenLuckyDraw) {
      onClose();
      onOpenLuckyDraw();
      return;
    }
    setActiveQuickGame(game);
  };

  const handlePlayQuickGameRound = (game: GameCenterItem) => {
    if (isQuickSpinning) return;
    if (!onSpendCoins(game.betCoins)) {
      showNotice(`Requires ${game.betCoins.toLocaleString()} Coins to play!`);
      return;
    }
    setIsQuickSpinning(true);
    window.setTimeout(() => {
      setIsQuickSpinning(false);
      const wonGems = Math.floor(Math.random() * game.maxGemReward) + 1200;
      const wonCoins = Math.round((game.betCoins * (1.8 + Math.random() * 2.2)) / 50) * 50;
      setUserGems((prev) => prev + wonGems);
      setTopRankerGems((prev) => prev + wonGems);
      onAddCoins(wonCoins);
      showNotice(`🎉 Won +${wonGems.toLocaleString()} Gems & +${wonCoins.toLocaleString()} Coins!`);
      onWinCelebration?.({
        title: `${game.title.replace('/', '').trim().toUpperCase()} WIN!`,
        subtitle: `Won +${wonGems.toLocaleString()} Red Gems`,
        rewardText: `+${wonCoins.toLocaleString()} Coins`,
        badgeType: 'prize',
      });
    }, 800);
  };

  const handlePlayShortcutGame = (shortcutName: string) => {
    if (isQuickSpinning) return;
    const cost = 300;
    if (!onSpendCoins(cost)) {
      showNotice(`Requires ${cost} Coins to play ${shortcutName}!`);
      return;
    }
    setIsQuickSpinning(true);
    window.setTimeout(() => {
      setIsQuickSpinning(false);
      const wonGems = 5400;
      const wonCoins = 3200;
      setUserGems((prev) => prev + wonGems);
      onAddCoins(wonCoins);
      showNotice(`🧧 ${shortcutName} Jackpot! +${wonGems} Gems & +${wonCoins} Coins!`);
      onWinCelebration?.({
        title: `${shortcutName.toUpperCase()} WIN!`,
        subtitle: `Bonus +${wonGems.toLocaleString()} Gems`,
        rewardText: `+${wonCoins.toLocaleString()} Coins`,
        badgeType: 'prize',
      });
    }, 620);
  };

  const handleExchangeGemsForCoins = () => {
    const redeemChunk = Math.min(userGems, 100000);
    if (redeemChunk <= 0) {
      setUserGems(2302400);
      showNotice('💎 Gems Refilled to 2,302,400!');
      return;
    }
    const coinsEarned = 10000;
    setUserGems((prev) => Math.max(0, prev - redeemChunk));
    onAddCoins(coinsEarned);
    setShowExchangeDrawer(false);
    showNotice(`💎 Exchanged ${redeemChunk.toLocaleString()} Gems for +${coinsEarned.toLocaleString()} Coins!`);
    onWinCelebration?.({
      title: 'GEM EXCHANGE SUCCESS!',
      subtitle: `Exchanged ${redeemChunk.toLocaleString()} Red Gems`,
      rewardText: `+${coinsEarned.toLocaleString()} Coins`,
      badgeType: 'prize',
    });
  };

  return (
    <div
      className="absolute inset-0 z-40 flex flex-col justify-end bg-black/20"
      onClick={onClose}
    >
      {/* Main Dark Navy-Black Game Center Sheet (Starts just below Row 2 / top of Row 3 seats, exact height of screenshot) */}
      <div
        className="relative w-full h-auto max-h-[78dvh] min-h-[360px] pb-[env(safe-area-inset-bottom)] rounded-t-[18px] flex flex-col justify-between overflow-hidden select-none game-center-sheet-enter shadow-[0_-12px_36px_rgba(0,0,0,0.85)]"
        style={{
          background: '#0B0E17',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Status Toast Notice Inside Sheet */}
        {statusNotice && (
          <div className="absolute top-2.5 left-1/2 -translate-x-1/2 z-50 px-3.5 py-1 rounded-full bg-black/95 border border-[#F5D020] text-[#F5D020] text-[11px] font-extrabold shadow-lg whitespace-nowrap">
            {statusNotice}
          </div>
        )}

        {/* ================= 1. TOP BANNER CARD (Exact Maroon/Dark Mystical Card with Gold Border) ================= */}
        <div className="px-2.5 pt-3 shrink-0">
          <div
            className="relative rounded-[11px] border border-[#C99E3B] px-3 py-2.5 flex items-center justify-between gap-2 overflow-hidden"
            style={{
              background:
                'linear-gradient(135deg, #1B0D14 0%, #2F1219 42%, #48171D 72%, #291016 100%)',
            }}
          >
            {/* Subtle Mystical Geometric Magic Circle Watermark in Center-Bottom of Banner */}
            <svg
              className="absolute left-[43%] -bottom-6 w-24 h-24 opacity-20 pointer-events-none"
              viewBox="0 0 100 100"
              fill="none"
            >
              <circle cx="50" cy="50" r="42" stroke="#F59E0B" strokeWidth="1.2" />
              <circle cx="50" cy="50" r="34" stroke="#F59E0B" strokeWidth="0.8" />
              <polygon
                points="50,10 85,72 15,72"
                stroke="#F59E0B"
                strokeWidth="1"
              />
              <polygon
                points="50,90 85,28 15,28"
                stroke="#F59E0B"
                strokeWidth="1"
              />
            </svg>

            {/* LEFT COLUMN: "Play Games to Win...", [Red Gem] 2302400, 3D Gold-Brown "Exchange" Button */}
            <div className="relative z-10 flex flex-col items-center justify-between flex-1 min-w-0">
              <div className="w-full text-left text-[#F5D020] text-[14px] font-bold tracking-tight leading-tight">
                Play Games to Win...
              </div>

              {/* Large Red Gem + 2302400 */}
              <div className="my-1.5 flex items-center justify-center gap-2">
                <RedGemIcon className="w-[21px] h-[21px] shrink-0 drop-shadow-[0_0_6px_rgba(255,42,75,0.65)]" />
                <span className="text-[#F5D020] text-[22px] font-bold tracking-tight tabular-nums leading-none">
                  {userGems}
                </span>
              </div>

              {/* 3D Beveled Golden-Brown "Exchange" Pill Button */}
              <button
                type="button"
                onClick={() => setShowExchangeDrawer((prev) => !prev)}
                className="w-[134px] h-[29px] rounded-full p-[2px] shadow-[0_3px_8px_rgba(0,0,0,0.6)] active:scale-95 transition-transform focus:outline-none"
                style={{
                  background:
                    'linear-gradient(180deg, #FDE047 0%, #CA8A04 45%, #854D0E 75%, #FACC15 100%)',
                }}
              >
                <div
                  className="w-full h-full rounded-full flex items-center justify-center border border-[#FEF08A]/40"
                  style={{
                    background:
                      'linear-gradient(180deg, #9A6B08 0%, #6B4803 55%, #845905 100%)',
                  }}
                >
                  <span className="text-[#FDE047] text-[13px] font-bold leading-none">
                    Exchange
                  </span>
                </div>
              </button>
            </div>

            {/* RIGHT COLUMN: "Gem List" Title + Maroon Ranker Card with "Top 1", Trophy, Crown Mask Emblem & 662390000 */}
            <div className="relative z-10 w-[158px] shrink-0 flex flex-col items-center">
              <div className="text-[#F5D020] text-[14px] font-bold tracking-tight leading-tight mb-1">
                Gem List
              </div>

              {/* Inner Maroon Box */}
              <button
                type="button"
                onClick={() => setShowGemRankList((prev) => !prev)}
                className="relative w-full h-[68px] rounded-[9px] px-2.5 pt-2 pb-1.5 flex items-center justify-between overflow-hidden active:scale-95 transition-transform focus:outline-none"
                style={{
                  background:
                    'linear-gradient(180deg, #641E17 0%, #4D1611 100%)',
                }}
              >
                {/* Top-Left Corner Tag "Top 1" */}
                <span
                  className="absolute top-0 left-0 px-2 py-[1px] rounded-tl-[9px] rounded-br-[8px] text-white text-[9.5px] font-bold leading-tight"
                  style={{
                    background:
                      'linear-gradient(90deg, #F2A68D 0%, #DF7D60 100%)',
                  }}
                >
                  Top 1
                </span>

                {/* Left: 3D Gold Trophy Cup with Star */}
                <div className="mt-2.5 ml-1 shrink-0">
                  <GoldTrophyCupSVG className="w-[34px] h-[38px]" />
                </div>

                {/* Right: Golden Laurel Wreath Mystery Mask + Red Gem 662390000 */}
                <div className="flex flex-col items-center justify-end min-w-0 flex-1 pl-1">
                  <MysteryMaskWreathEmblemSVG className="w-[44px] h-[39px] -mt-1" />
                  <div className="flex items-center gap-1 mt-0.5">
                    <RedGemIcon className="w-[12px] h-[12px] shrink-0" />
                    <span className="text-[#F5D020] text-[10.5px] font-semibold tabular-nums leading-none">
                      {topRankerGems}
                    </span>
                  </div>
                </div>
              </button>
            </div>
          </div>

          {/* Interactive Exchange Drawer when "Exchange" is tapped */}
          {showExchangeDrawer && (
            <div className="mt-2 rounded-[10px] bg-[#181C28] border border-[#C99E3B] p-2.5 flex items-center justify-between gap-2 shadow-xl">
              <div className="min-w-0">
                <div className="text-[11.5px] font-extrabold text-[#F5D020] flex items-center gap-1.5">
                  <RedGemIcon className="w-4 h-4" />
                  <span>Exchange Red Gems for Gold Coins</span>
                </div>
                <div className="text-[10px] text-white/75 mt-0.5">
                  100,000 Red Gems = <span className="text-[#F5D020] font-bold">+10,000 Coins</span>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={handleExchangeGemsForCoins}
                  className="px-3 py-1 rounded-full bg-gradient-to-b from-[#FDE047] to-[#CA8A04] text-[#111827] text-[10.5px] font-extrabold active:scale-95 transition-transform"
                >
                  Exchange Now
                </button>
                <button
                  type="button"
                  onClick={() => setShowExchangeDrawer(false)}
                  className="w-6 h-6 rounded-full bg-white/10 text-white/70 text-xs flex items-center justify-center"
                >
                  ✕
                </button>
              </div>
            </div>
          )}

          {/* Interactive Gem List Drawer when "Gem List / Top 1" is tapped */}
          {showGemRankList && (
            <div className="mt-2 rounded-[10px] bg-[#181C28] border border-[#C99E3B] p-2.5 flex items-center justify-between gap-2 shadow-xl">
              <div className="flex items-center gap-2">
                <MysteryMaskWreathEmblemSVG className="w-8 h-8" />
                <div>
                  <div className="text-[11px] font-extrabold text-[#F5D020]">
                    Top 1 Mystery Champion
                  </div>
                  <div className="text-[10px] text-white/80 flex items-center gap-1">
                    <RedGemIcon className="w-3 h-3" />
                    <span>{topRankerGems.toLocaleString()} Total Gems Won</span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGemRankList(false)}
                className="px-2.5 py-1 rounded-full bg-white/10 text-white/80 text-[10px] font-bold"
              >
                Close
              </button>
            </div>
          )}
        </div>

        {/* ================= 2. CATEGORY FILTER TABS ROW (History Clock Circle + All, Greedy, Slots, Teen) ================= */}
        <div className="px-2.5 mt-3 flex items-center gap-2 overflow-x-auto no-scrollbar shrink-0">
          {/* Left Circular Gold Clock / Recent History Button (Exact match to screenshot) */}
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('All');
              showNotice('🕒 Recent Games History');
            }}
            aria-label="Recent Games History"
            className="w-[33px] h-[33px] rounded-full flex items-center justify-center shrink-0 active:scale-95 transition-transform focus:outline-none"
            style={{
              background: 'linear-gradient(180deg, #D4A72C 0%, #AA8016 100%)',
            }}
          >
            <svg className="w-[19px] h-[19px]" viewBox="0 0 24 24" fill="none">
              <path
                d="M4 12a8 8 0 1 0 2.3-5.6L4 8.5M4 4v4.5h4.5"
                stroke="#3A2807"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M12 8v4.2l2.8 1.8"
                stroke="#3A2807"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>

          {/* 4 Category Pill Buttons: All, Greedy, Slots, Teen */}
          {categories.map((cat) => {
            const isSelected = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`min-w-[74px] h-[33px] px-4 rounded-full text-[13.5px] shrink-0 flex items-center justify-center transition-all active:scale-95 focus:outline-none ${
                  isSelected
                    ? 'text-[#111827] font-bold shadow-[0_2px_8px_rgba(245,208,32,0.35)] border border-[#FFF59D]'
                    : 'text-[#D6B85A] font-medium border border-[#856B28]'
                }`}
                style={{
                  background: isSelected
                    ? 'linear-gradient(180deg, #FFF59D 0%, #F5C418 32%, #D99B07 100%)'
                    : 'rgba(58, 49, 24, 0.78)',
                }}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* ================= 3. 4-COLUMN HD GAME GRID (8 Games: FruitParty, MagicCard, GreedyLion, Lucky77, Lavalink, GreedyBox, Tarot, BountyRacing) ================= */}
        <div className="relative flex-1 min-h-0 mt-3 px-2.5 overflow-y-auto no-scrollbar pb-28">
          <div className="grid grid-cols-4 gap-x-2.5 gap-y-3.5 justify-items-center pt-1">
            {filteredGames.map((game, index) => (
              <button
                key={game.id}
                type="button"
                onClick={() => handleSelectGameCard(game)}
                className="group flex flex-col items-center w-full focus:outline-none"
              >
                <div className="relative w-[74px] h-[74px]">
                  {/* 'HOT' or 'NEW' Badge Overlay on Top-Left Corner of Game Icon */}
                  {game.badge && (
                    <span
                      className="
                        absolute -top-1 -left-1 z-20 px-1.5 py-[1px]
                        rounded-tl-[9px] rounded-br-[9px] rounded-tr-[4px] rounded-bl-[4px]
                        flex items-center gap-0.5 pointer-events-none
                        border game-badge-overlay-pill
                      "
                      style={
                        game.badge === 'HOT'
                          ? {
                              background:
                                'linear-gradient(135deg, #FF1744 0%, #FF6D00 60%, #FACC15 100%)',
                              borderColor: 'rgba(254, 240, 138, 0.9)',
                              boxShadow: '0 2px 6px rgba(255, 23, 68, 0.65)',
                              animationDelay: `${index * 0.25}s`,
                            }
                          : {
                              background:
                                'linear-gradient(135deg, #10B981 0%, #06B6D4 55%, #3B82F6 100%)',
                              borderColor: 'rgba(167, 243, 208, 0.9)',
                              boxShadow: '0 2px 6px rgba(6, 182, 212, 0.65)',
                              animationDelay: `${index * 0.25}s`,
                            }
                      }
                    >
                      {game.badge === 'HOT' ? (
                        <svg className="w-[8px] h-[8px] shrink-0" viewBox="0 0 16 16" fill="none">
                          <path
                            d="M8.5 1C8.5 1 13 4.5 12.5 9.2C12.1 12.4 9.8 14.5 7.5 14.5C4.8 14.5 3 12.2 3 9.5C3 7.2 4.8 5.2 4.8 5.2C4.8 5.2 4.6 7.2 6 7.5C5.5 5 6.8 2.4 8.5 1Z"
                            fill="#FEF08A"
                          />
                        </svg>
                      ) : (
                        <svg className="w-[8px] h-[8px] shrink-0" viewBox="0 0 16 16" fill="none">
                          <polygon
                            points="8,1 9.8,6.2 15,8 9.8,9.8 8,15 6.2,9.8 1,8 6.2,6.2"
                            fill="#FFFFFF"
                          />
                        </svg>
                      )}
                      <span
                        className="text-[8px] font-black italic tracking-wider text-white leading-none"
                        style={{ textShadow: '0 1px 1px rgba(0, 0, 0, 0.8)' }}
                      >
                        {game.badge}
                      </span>
                    </span>
                  )}

                  <div
                    className="w-full h-full rounded-[18px] overflow-hidden game-center-icon-card shadow-[0_4px_12px_rgba(0,0,0,0.45)]"
                    style={{
                      animationDelay: `${index * 0.3}s`,
                    }}
                  >
                    <GameArtworkIcon gameId={game.id} className="w-full h-full" />
                    <div
                      className="game-center-icon-shine"
                      style={{ animationDelay: `${index * 0.45}s` }}
                    />
                  </div>
                </div>
                <span className="mt-1.5 w-full text-[11px] text-[#C4C8D4] group-hover:text-[#F5D020] font-normal tracking-tight leading-tight text-center truncate">
                  {game.title}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Optional Quick Play Overlay Modal when tapping a game in the grid */}
        {activeQuickGame && (
          <div
            className="absolute inset-0 z-40 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => setActiveQuickGame(null)}
          >
            <div
              className="w-full max-w-[295px] rounded-2xl border border-[#C99E3B] bg-[#131722] p-4 flex flex-col items-center text-center shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="w-[74px] h-[74px] rounded-[18px] overflow-hidden shadow-lg border border-[#F5D020]/50">
                <GameArtworkIcon gameId={activeQuickGame.id} className="w-full h-full" />
              </div>
              <h4 className="mt-2 text-[15px] font-black text-[#F5D020]">
                {activeQuickGame.title.replace('/', '').trim()}
              </h4>
              <p className="text-[11px] text-white/75 mt-0.5">
                Win up to{' '}
                <span className="text-[#F5D020] font-bold">
                  +{activeQuickGame.maxGemReward.toLocaleString()} Red Gems
                </span>{' '}
                &amp;{' '}
                <span className="text-[#F5D020] font-bold">
                  +{activeQuickGame.maxCoinReward.toLocaleString()} Coins
                </span>
                !
              </p>

              <div className="mt-3 w-full flex items-center justify-between px-3 py-1.5 rounded-xl bg-black/45 border border-white/10 text-[11px]">
                <span className="text-white/75">Your Coins:</span>
                <span className="text-[#F5D020] font-black tabular-nums">
                  🪙 {userCoins.toLocaleString()}
                </span>
              </div>

              <div className="mt-3 w-full flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveQuickGame(null)}
                  className="flex-1 h-9 rounded-full bg-white/10 text-white/85 text-xs font-bold"
                >
                  Back
                </button>
                <button
                  type="button"
                  disabled={isQuickSpinning}
                  onClick={() => handlePlayQuickGameRound(activeQuickGame)}
                  className="flex-2 h-9 px-4 rounded-full bg-gradient-to-b from-[#FFF59D] via-[#F5C418] to-[#D99B07] text-[#111827] text-xs font-extrabold shadow-md active:scale-95 transition-transform"
                >
                  {isQuickSpinning
                    ? 'Spinning...'
                    : `Play (${activeQuickGame.betCoins} Coins)`}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ================= 4. FLOATING BOTTOM CAPSULE TRAY (Teal-Cyan to Dark Navy Pill Hovering Over Row 3) ================= */}
        <div
          className="absolute left-2.5 right-2.5 bottom-3 z-30 h-[76px] rounded-full px-7 flex items-center justify-start gap-4 shadow-[0_8px_24px_rgba(0,0,0,0.75)]"
          style={{
            background:
              'linear-gradient(168deg, rgba(28, 124, 142, 0.94) 0%, rgba(19, 86, 108, 0.92) 38%, rgba(16, 43, 68, 0.94) 75%, rgba(15, 32, 54, 0.96) 100%)',
            backdropFilter: 'blur(10px)',
          }}
        >
          {/* Shortcut Icon 1: Red/Gold Turntable Wheel ("able   cc") */}
          <button
            type="button"
            onClick={() => handlePlayShortcutGame('Turntable')}
            className="flex flex-col items-center focus:outline-none group"
          >
            <div className="w-[46px] h-[46px] rounded-[10px] lucky-bag-animated-thumb overflow-hidden shadow-md">
              <GameArtworkIcon gameId="turntable_shortcut" className="w-full h-full" />
            </div>
            <span className="mt-1 text-[10.5px] text-[#D1D5DB] group-hover:text-[#F5D020] leading-none tracking-tight">
              able &nbsp;&nbsp; cc
            </span>
          </button>

          {/* Shortcut Icon 2: Lucky Bag ("Lucky Ba") */}
          <button
            type="button"
            onClick={() => handlePlayShortcutGame('Lucky Bag')}
            className="flex flex-col items-center focus:outline-none group"
          >
            <div
              className="w-[46px] h-[46px] rounded-[10px] lucky-bag-animated-thumb overflow-hidden shadow-md"
              style={{ animationDelay: '0.4s' }}
            >
              <GameArtworkIcon gameId="lucky_bag" className="w-full h-full" />
            </div>
            <span className="mt-1 text-[10.5px] text-[#D1D5DB] group-hover:text-[#F5D020] leading-none tracking-tight">
              Lucky Ba
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
