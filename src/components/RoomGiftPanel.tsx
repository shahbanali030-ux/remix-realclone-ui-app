import React, { useState, useEffect, useRef, useId, forwardRef, useImperativeHandle } from 'react';
import { ASSETS } from '../data/mockData';
import { playUIClick, playComboHitSound } from '../utils/uiSound';
import { shouldRenderFrame60Fps, useTapCooldownGuard } from '../utils/mobilePerf';
import uaeRoyalYachtImg from '../assets/images/uae_royal_yacht_1795891748787.jpg';
import uaeBurjAlArabImg from '../assets/images/uae_burj_al_arab_1795891749450.jpg';
import uaeDesert6x6Img from '../assets/images/uae_desert_6x6_1795891750020.jpg';
import uaeRoyalChopperImg from '../assets/images/uae_royal_chopper_1795891751520.jpg';
import uaeBurjKhalifaImg from '../assets/images/uae_burj_khalifa_1795891751570.jpg';
import uaeRoyalJetImg from '../assets/images/uae_royal_jet_1795891751709.jpg';

export interface GiftItemData {
  id: string;
  name: string;
  price: number;
  badgeType?: 'rebate-coin' | 'vip3' | 'star-blue' | 'none';
}

export interface ActiveComboState {
  gift: GiftItemData;
  count: number;
  quantityPerHit: number;
  recipientLabel: string;
  burstKey: number;
  totalCoins?: number;
  lastStepMultiplier?: number;
  luckyWonCoins?: number;
  isDissolving?: boolean;
}

export interface SeatedMicUser {
  seatNumber: number;
  seatLabel: string;
  name: string;
  avatar: string;
  isHost?: boolean;
  isSelf?: boolean;
}

interface RoomGiftPanelProps {
  isOpen: boolean;
  onClose: () => void;
  userCoins: number;
  onAddCoins: (amount: number) => void;
  onSendGiftItem: (
    gift: GiftItemData,
    quantity: number,
    comboCount: number,
    targetSeats?: number[]
  ) => boolean;
  seatedUsers?: SeatedMicUser[];
  selectedRecipientSeats?: number[];
  onChangeSelectedRecipientSeats?: (seats: number[]) => void;
  recipientAvatar?: string;
  recipientName?: string;
  senderAvatar?: string;
  senderName?: string;
  activeCombo: ActiveComboState | null;
  onTriggerComboHit: (stepJump?: number, resetFromStart?: boolean) => void;
  onSetComboHoldActive?: (isHolding: boolean) => void;
}

export const BEHANCE_GIFT_ASSETS: Record<string, string> = {
  'uae-royal-yacht': uaeRoyalYachtImg,
  'uae-burj-al-arab': uaeBurjAlArabImg,
  'uae-desert-6x6': uaeDesert6x6Img,
  'uae-royal-chopper': uaeRoyalChopperImg,
  'uae-burj-khalifa': uaeBurjKhalifaImg,
  'uae-royal-jet': uaeRoyalJetImg,
  'golden-treasure-basin': '/assets/behance_gifts/card_1_basin.png',
  'crystal-diamond-swan': '/assets/behance_gifts/card_2_swan.png',
  'cosmic-golden-lion': '/assets/behance_gifts/card_3_lion.png',
  'golden-treasure-boat': '/assets/behance_gifts/card_4_boat.png',
  'royal-throne-feast': '/assets/behance_gifts/card_5_throne.png',
  'golden-gem-bell': '/assets/behance_gifts/card_6_bell.png',
  'golden-money-tree': '/assets/behance_gifts/card_7_money_tree.png',
  'imperial-rocket-24k': '/assets/behance_gifts/card_8_rocket.png',
};

const UAE_BLACK_KEYED_GIFT_IDS = new Set([
  'uae-royal-yacht',
  'uae-burj-al-arab',
  'uae-desert-6x6',
  'uae-royal-chopper',
  'uae-burj-khalifa',
  'uae-royal-jet',
]);

// ================= UAE NATIONAL DAY SERIES (6 GIFTS · 3 LAKH / 300,000 COINS EACH) =================
export const UAE_NATIONAL_DAY_GIFTS: GiftItemData[] = [
  { id: 'uae-royal-yacht', name: 'UAE Yacht', price: 300000, badgeType: 'rebate-coin' },
  { id: 'uae-burj-al-arab', name: 'Burj Al Arab', price: 300000, badgeType: 'rebate-coin' },
  { id: 'uae-desert-6x6', name: 'Desert 6x6', price: 300000, badgeType: 'rebate-coin' },
  { id: 'uae-royal-chopper', name: 'UAE Chopper', price: 300000, badgeType: 'rebate-coin' },
  { id: 'uae-burj-khalifa', name: 'Burj Khalifa', price: 300000, badgeType: 'rebate-coin' },
  { id: 'uae-royal-jet', name: 'UAE Royal Jet', price: 300000, badgeType: 'rebate-coin' },
];

// ================= REBATE TAB: 3 PAGES (4 GIFTS PER ROW x 2 ROWS) =================
export const REBATE_PAGES: GiftItemData[][] = [
  // Page 1: Authentic Overseas Series Livestream Small Gifts from Behance (4 items per line x 2 lines)
  [
    { id: 'golden-treasure-basin', name: 'Treasure Bath', price: 300000, badgeType: 'rebate-coin' },
    { id: 'crystal-diamond-swan', name: 'Crystal Swan', price: 500000, badgeType: 'rebate-coin' },
    { id: 'cosmic-golden-lion', name: 'Cosmic Lion', price: 1000000, badgeType: 'rebate-coin' },
    { id: 'golden-treasure-boat', name: 'Treasure Boat', price: 800000, badgeType: 'rebate-coin' },
    { id: 'royal-throne-feast', name: 'Royal Throne', price: 2000000, badgeType: 'rebate-coin' },
    { id: 'golden-gem-bell', name: 'Golden Bell', price: 150000, badgeType: 'rebate-coin' },
    { id: 'golden-money-tree', name: 'Money Tree', price: 500000, badgeType: 'rebate-coin' },
    { id: 'imperial-rocket-24k', name: '24K Rocket', price: 3000000, badgeType: 'rebate-coin' },
  ],
  // Page 2 (Dot 2 - Screenshot 2)
  [
    { id: 'pink-helicopter', name: 'Pink helicopter', price: 2000, badgeType: 'rebate-coin' },
    { id: 'colorful-crown', name: 'Colorful crown', price: 3000, badgeType: 'rebate-coin' },
    { id: 'fairy-carriage', name: 'Fairy carriage', price: 2000, badgeType: 'rebate-coin' },
    { id: 'cannon', name: 'Cannon', price: 3000, badgeType: 'rebate-coin' },
    { id: 'robot', name: 'Robot', price: 2000, badgeType: 'rebate-coin' },
    { id: 'aladdins-lamp', name: "Aladdin's lamp", price: 2000, badgeType: 'rebate-coin' },
    { id: 'premium-champagne', name: 'Premium Champa...', price: 5000, badgeType: 'rebate-coin' },
    { id: 'pet', name: 'pet', price: 5000, badgeType: 'rebate-coin' },
  ],
  // Page 3 (Dot 3 - Screenshot 3)
  [
    { id: 'prom-mask', name: 'Prom Mask', price: 10000, badgeType: 'rebate-coin' },
    { id: 'unicorn', name: 'unicorn', price: 10000, badgeType: 'rebate-coin' },
    { id: 'pumpkin-carriage', name: 'Pumpkin Carriage', price: 20000, badgeType: 'rebate-coin' },
    { id: 'fresh-flowers', name: 'fresh flowers', price: 50000, badgeType: 'rebate-coin' },
    { id: 'jewel-box', name: 'Jewel Box', price: 50000, badgeType: 'rebate-coin' },
    { id: 'manor', name: 'manor', price: 100000, badgeType: 'rebate-coin' },
    { id: 'lamborghini', name: 'Lamborghini', price: 100000, badgeType: 'rebate-coin' },
    { id: 'trojan-horse', name: 'Trojan Horse', price: 20000, badgeType: 'rebate-coin' },
  ],
];

// ================= EVENTS SUB-TABS =================
interface EventSubTabConfig {
  id: 'holy-flame' | 'sky-overlord' | 'cprank' | 'local-gift';
  label: string;
  topRightGifts: [GiftItemData, GiftItemData];
  bottomRowGifts: [GiftItemData, GiftItemData, GiftItemData, GiftItemData];
  dotsCount: number;
}

const EVENT_SUBTABS: Record<string, EventSubTabConfig> = {
  'holy-flame': {
    id: 'holy-flame',
    label: 'Holy Flame Trial',
    topRightGifts: [
      { id: 'stellar-amethyst', name: 'Stellar Amethyst G...', price: 3600 },
      { id: 'ruby-gilded-drum', name: 'Ruby Gilded Drum', price: 1200000 },
    ],
    bottomRowGifts: [
      { id: 'stellar-armada', name: 'Stellar Armada', price: 7200000 },
      { id: 'sapphire-dome', name: 'Sapphire Dome', price: 12000000 },
      { id: 'blazing-phoenix', name: 'Blazing Phoenix', price: 21000000 },
      { id: 'obsidian-dragon', name: 'Obsidian Dragon', price: 48000000 },
    ],
    dotsCount: 1,
  },
  'sky-overlord': {
    id: 'sky-overlord',
    label: 'Sky Overlord',
    topRightGifts: [
      { id: 'eaglet', name: 'Eaglet', price: 5400 },
      { id: 'sword-of-victory', name: 'Sword of victory', price: 180000 },
    ],
    bottomRowGifts: [
      { id: 'dragon-treasure', name: 'Dragon Treasure C...', price: 1800000 },
      { id: 'thundering-eagle', name: 'Thundering Eagle...', price: 7200000 },
      { id: 'eagle-throne', name: 'Eagle Throne', price: 18000000 },
      { id: 'golden-wing-overlord', name: 'Golden Wing Overl...', price: 27000000 },
    ],
    dotsCount: 1,
  },
  cprank: {
    id: 'cprank',
    label: 'CPrank',
    topRightGifts: [
      { id: 'love-balloon', name: 'LoveBalloon', price: 1800 },
      { id: 'paper-crane', name: 'PaperCrane', price: 1800 },
    ],
    bottomRowGifts: [
      { id: 'eternal-love', name: 'eternal love', price: 108000, badgeType: 'vip3' },
      { id: 'heartbeat', name: 'heartbeat', price: 108000, badgeType: 'star-blue' },
      { id: 'send-love', name: 'Send love', price: 180000, badgeType: 'star-blue' },
      { id: 'rose-fountain', name: 'Rose Fountain', price: 216000, badgeType: 'star-blue' },
    ],
    dotsCount: 3,
  },
  'local-gift': {
    id: 'local-gift',
    label: 'स्थानीय उपहार',
    topRightGifts: [
      { id: 'love-balloon', name: 'LoveBalloon', price: 1800 },
      { id: 'paper-crane', name: 'PaperCrane', price: 1800 },
    ],
    bottomRowGifts: [
      { id: 'eternal-love', name: 'eternal love', price: 108000, badgeType: 'vip3' },
      { id: 'heartbeat', name: 'heartbeat', price: 108000, badgeType: 'star-blue' },
      { id: 'send-love', name: 'Send love', price: 180000, badgeType: 'star-blue' },
      { id: 'rose-fountain', name: 'Rose Fountain', price: 216000, badgeType: 'star-blue' },
    ],
    dotsCount: 3,
  },
};

/**
 * Gold Star Coin Icon matching screenshot price rows & bottom balance pill
 */
export const GoldStarCoinIcon: React.FC<{ size?: number }> = ({ size = 12 }) => {
  const uid = useId();
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className="shrink-0 inline-block">
      <defs>
        <radialGradient id={`giftStarCoinGrad-${uid}`} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#FFF59D" />
          <stop offset="50%" stopColor="#FACC15" />
          <stop offset="100%" stopColor="#CA8A04" />
        </radialGradient>
      </defs>
      <circle
        cx="12"
        cy="12"
        r="11"
        fill={`url(#giftStarCoinGrad-${uid})`}
        stroke="#FEF08A"
        strokeWidth="1"
      />
      <circle
        cx="12"
        cy="12"
        r="8.5"
        fill="none"
        stroke="#A16207"
        strokeWidth="0.8"
        strokeOpacity="0.6"
      />
      <polygon
        points="12,5.2 14,9.5 18.7,10.1 15.2,13.3 16.1,18 12,15.6 7.9,18 8.8,13.3 5.3,10.1 10,9.5"
        fill="#FEF08A"
        stroke="#A16207"
        strokeWidth="0.7"
      />
    </svg>
  );
};

/**
 * Tight-Cropped, Zero-Background-Mismatch 3D Artwork for all 24 Rebate Gifts (and Event Gifts)
 * Matches the exact 54×54px official gift thumbnail dimensions in the reference screenshots
 */
export const GiftArtworkRenderer: React.FC<{
  giftId: string;
  size?: 'normal' | 'combo' | 'flying';
}> = ({ giftId, size = 'normal' }) => {
  const uid = useId();
  const dim =
    size === 'flying'
      ? 'w-[84px] h-[84px] block shrink-0'
      : size === 'combo'
      ? 'w-10 h-10 block shrink-0'
      : 'w-[54px] h-[54px] block shrink-0';

  if (BEHANCE_GIFT_ASSETS[giftId]) {
    const isBlackKeyedUae = UAE_BLACK_KEYED_GIFT_IDS.has(giftId);
    return (
      <img
        src={BEHANCE_GIFT_ASSETS[giftId]}
        alt={giftId}
        decoding="sync"
        loading="eager"
        referrerPolicy="no-referrer"
        className={`${dim} object-contain ${
          isBlackKeyedUae ? 'mix-blend-screen rounded-lg scale-105' : ''
        }`}
        draggable={false}
      />
    );
  }

  switch (giftId) {
    // =========================================================================
    // REBATE PAGE 1 (Screenshot 1: 11:24:02)
    // =========================================================================

    case 'fire-sports-car':
      return (
        <svg className={dim} viewBox="6 8 68 48" fill="none">
          <defs>
            <linearGradient id={`fscBody-${uid}`} x1="8" y1="22" x2="72" y2="54" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FF6B6B" />
              <stop offset="40%" stopColor="#EF4444" />
              <stop offset="75%" stopColor="#B91C1C" />
              <stop offset="100%" stopColor="#7F1D1D" />
            </linearGradient>
            <linearGradient id={`fscGold-${uid}`} x1="10" y1="12" x2="68" y2="54" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FEF08A" />
              <stop offset="50%" stopColor="#FACC15" />
              <stop offset="100%" stopColor="#B45309" />
            </linearGradient>
            <linearGradient id={`fscGlass-${uid}`} x1="24" y1="22" x2="54" y2="38" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#60A5FA" />
              <stop offset="45%" stopColor="#1E3A8A" />
              <stop offset="100%" stopColor="#090D16" />
            </linearGradient>
          </defs>
          {/* Rear Flame Wings */}
          <path
            d="M42,26 C48,14 62,10 73,14 C66,20 69,24 73,26 C66,30 61,33 54,33 Z"
            fill={`url(#fscGold-${uid})`}
          />
          <path
            d="M28,24 C32,12 45,9 56,12 C48,18 44,22 38,26 Z"
            fill="#F97316"
          />
          {/* Rear Spoiler Wing */}
          <path
            d="M54,23 L71,19 L72,23 L56,28 Z"
            fill={`url(#fscGold-${uid})`}
            stroke="#7F1D1D"
            strokeWidth="0.8"
          />
          {/* Main 3/4 Angled Supercar Body */}
          <path
            d="M7,44 L11,34 L25,29 L38,21 L59,22 L72,31 L71,44 L56,49 L24,52 L9,48 Z"
            fill={`url(#fscBody-${uid})`}
            stroke={`url(#fscGold-${uid})`}
            strokeWidth="1.2"
          />
          {/* Gold Hood Racing V-Stripes & Side Skirt */}
          <path d="M12,37 L28,31 L36,36 L18,43 Z" fill={`url(#fscGold-${uid})`} opacity="0.88" />
          <path d="M36,46 L66,40 L65,43 L36,49 Z" fill={`url(#fscGold-${uid})`} />
          {/* Cockpit Windshield & Side Window */}
          <polygon
            points="27,29 39,23 53,24 45,32"
            fill={`url(#fscGlass-${uid})`}
            stroke="#FEF08A"
            strokeWidth="0.8"
          />
          <polygon
            points="47,32 55,24 64,29 58,34"
            fill={`url(#fscGlass-${uid})`}
            stroke="#FACC15"
            strokeWidth="0.7"
          />
          <polygon points="30,28 38,24 42,24 34,29" fill="#FFFFFF" fillOpacity="0.45" />
          {/* Front Grille & Golden Bumper Splitter */}
          <polygon points="8,43 22,46 21,50 7,46" fill="#111827" stroke={`url(#fscGold-${uid})`} strokeWidth="1" />
          {/* Glowing LED Headlights */}
          <polygon points="10,36 17,35 15,39 9,39" fill="#FEF9C3" />
          <polygon points="22,39 30,37 28,42 21,42" fill="#FEF08A" />
          {/* 3D Front & Rear Alloy Wheels with Golden Rims */}
          <g>
            <ellipse cx="35" cy="48" rx="6.5" ry="7" fill="#111827" stroke="#F59E0B" strokeWidth="1.6" />
            <ellipse cx="35" cy="48" rx="3.8" ry="4.2" fill={`url(#fscGold-${uid})`} />
            <circle cx="35" cy="48" r="1.5" fill="#7F1D1D" />
          </g>
          <g>
            <ellipse cx="62" cy="42" rx="5.8" ry="6.4" fill="#111827" stroke="#F59E0B" strokeWidth="1.5" />
            <ellipse cx="62" cy="42" rx="3.2" ry="3.8" fill={`url(#fscGold-${uid})`} />
            <circle cx="62" cy="42" r="1.3" fill="#7F1D1D" />
          </g>
        </svg>
      );

    case 'crystal-bloom':
      return (
        <svg className={dim} viewBox="14 6 52 60" fill="none">
          <defs>
            <linearGradient id={`cbPetalRed-${uid}`} x1="20" y1="10" x2="55" y2="42" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FEF08A" />
              <stop offset="45%" stopColor="#FB923C" />
              <stop offset="100%" stopColor="#DC2626" />
            </linearGradient>
            <linearGradient id={`cbPetalGold-${uid}`} x1="25" y1="8" x2="48" y2="38" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="40%" stopColor="#FDE047" />
              <stop offset="100%" stopColor="#EA580C" />
            </linearGradient>
            <linearGradient id={`cbStem-${uid}`} x1="35" y1="36" x2="48" y2="66" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FEF08A" />
              <stop offset="50%" stopColor="#F59E0B" />
              <stop offset="100%" stopColor="#92400E" />
            </linearGradient>
          </defs>
          {/* Curved Golden Crystal Stem & Leaves */}
          <path
            d="M39,38 C36,48 39,57 45,64"
            stroke={`url(#cbStem-${uid})`}
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <path
            d="M38,47 C28,44 23,49 27,54 C31,56 36,52 38,49 Z"
            fill={`url(#cbPetalRed-${uid})`}
            stroke="#FEF08A"
            strokeWidth="0.9"
          />
          <path
            d="M40,52 C50,47 56,51 52,57 C48,59 43,56 40,53 Z"
            fill={`url(#cbPetalGold-${uid})`}
            stroke="#FEF08A"
            strokeWidth="0.9"
          />
          {/* Back Faceted Crystal Petals */}
          <path
            d="M40,8 L49,20 L40,35 L31,20 Z"
            fill={`url(#cbPetalGold-${uid})`}
            stroke="#FFFBEB"
            strokeWidth="1"
          />
          <path
            d="M21,14 L36,21 L37,36 L22,29 Z"
            fill={`url(#cbPetalRed-${uid})`}
            stroke="#FDE047"
            strokeWidth="1"
          />
          <path
            d="M59,14 L44,21 L43,36 L58,29 Z"
            fill={`url(#cbPetalRed-${uid})`}
            stroke="#FDE047"
            strokeWidth="1"
          />
          {/* Front Layered Crystal Rose Petals */}
          <path
            d="M16,24 C22,18 33,24 38,37 C26,39 18,33 16,24 Z"
            fill={`url(#cbPetalGold-${uid})`}
            stroke="#FEF08A"
            strokeWidth="1"
          />
          <path
            d="M64,24 C58,18 47,24 42,37 C54,39 62,33 64,24 Z"
            fill={`url(#cbPetalGold-${uid})`}
            stroke="#FEF08A"
            strokeWidth="1"
          />
          <path
            d="M28,17 C35,12 45,12 52,17 C49,30 44,38 40,39 C36,38 31,30 28,17 Z"
            fill={`url(#cbPetalRed-${uid})`}
            stroke="#FFFBEB"
            strokeWidth="1.1"
          />
          {/* Radiant Core & Floating Sparkles */}
          <circle cx="40" cy="24" r="5.5" fill="#FFFBEB" />
          <circle cx="19" cy="12" r="1.8" fill="#FEF08A" />
          <circle cx="61" cy="12" r="1.6" fill="#FEF08A" />
          <circle cx="24" cy="40" r="1.5" fill="#FDE047" />
          <circle cx="57" cy="40" r="1.7" fill="#FDE047" />
        </svg>
      );

    case 'speed-motorbike':
      return (
        <svg className={dim} viewBox="8 11 62 49" fill="none">
          <defs>
            <linearGradient id={`smbRed-${uid}`} x1="14" y1="14" x2="64" y2="50" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FF7B7B" />
              <stop offset="45%" stopColor="#EF4444" />
              <stop offset="100%" stopColor="#991B1B" />
            </linearGradient>
            <linearGradient id={`smbGold-${uid}`} x1="10" y1="12" x2="68" y2="56" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FEF08A" />
              <stop offset="50%" stopColor="#FACC15" />
              <stop offset="100%" stopColor="#D97706" />
            </linearGradient>
          </defs>
          {/* Rear Wheel (Right-Back) */}
          <g>
            <circle cx="57" cy="43" r="11" fill="#111827" stroke={`url(#smbGold-${uid})`} strokeWidth="2.4" />
            <circle cx="57" cy="43" r="6.8" fill="none" stroke="#F97316" strokeWidth="1.4" strokeDasharray="3 2" />
            <circle cx="57" cy="43" r="3.2" fill={`url(#smbGold-${uid})`} />
          </g>
          {/* Front Wheel (Left-Front) */}
          <g>
            <circle cx="22" cy="46" r="11.5" fill="#111827" stroke={`url(#smbGold-${uid})`} strokeWidth="2.5" />
            <circle cx="22" cy="46" r="7.2" fill="none" stroke="#F97316" strokeWidth="1.5" strokeDasharray="3 2" />
            <circle cx="22" cy="46" r="3.4" fill={`url(#smbGold-${uid})`} />
          </g>
          {/* Golden Front Fork & Swingarm */}
          <line x1="22" y1="46" x2="31" y2="23" stroke={`url(#smbGold-${uid})`} strokeWidth="3.2" strokeLinecap="round" />
          <line x1="42" y1="42" x2="57" y2="43" stroke={`url(#smbGold-${uid})`} strokeWidth="3" strokeLinecap="round" />
          {/* Dark Chrome Engine Block & Golden Pipes */}
          <polygon points="31,35 47,32 45,45 32,45" fill="#1F2937" stroke="#F59E0B" strokeWidth="1" />
          <path d="M35,43 L56,36 L64,33" stroke={`url(#smbGold-${uid})`} strokeWidth="2.6" strokeLinecap="round" />
          {/* Sculpted Red & Gold Superbike Fairing, Tank & Tail */}
          <path
            d="M17,31 L27,18 L40,21 L49,25 L66,17 L61,29 L46,36 L34,42 L25,35 Z"
            fill={`url(#smbRed-${uid})`}
            stroke={`url(#smbGold-${uid})`}
            strokeWidth="1.2"
          />
          {/* Aerodynamic Windshield Visor */}
          <polygon points="24,19 33,13 38,19 28,22" fill="#38BDF8" stroke="#E0F2FE" strokeWidth="0.9" />
          {/* Rider Seat */}
          <path d="M41,23 Q48,26 53,22 L49,28 L40,27 Z" fill="#111827" />
          {/* Glowing Front Headlight */}
          <ellipse cx="18" cy="29" rx="3.5" ry="2.2" transform="rotate(-20 18 29)" fill="#FEF9C3" />
        </svg>
      );

    case 'purple-rose':
      return (
        <svg className={dim} viewBox="17 4 46 62" fill="none">
          <defs>
            <radialGradient id={`prPetalOuter-${uid}`} cx="40%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#F5D0FE" />
              <stop offset="45%" stopColor="#A855F7" />
              <stop offset="100%" stopColor="#581C87" />
            </radialGradient>
            <radialGradient id={`prPetalInner-${uid}`} cx="45%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#FAE8FF" />
              <stop offset="40%" stopColor="#C084FC" />
              <stop offset="100%" stopColor="#6B21A8" />
            </radialGradient>
          </defs>
          {/* Stem & Lush Emerald-Violet Leaves */}
          <path d="M40,40 C38,50 34,58 29,64" stroke="#15803D" strokeWidth="3.2" strokeLinecap="round" />
          <path
            d="M36,48 C25,44 20,49 25,54 C29,56 34,53 36,49 Z"
            fill="#16A34A"
            stroke="#86EFAC"
            strokeWidth="0.8"
          />
          <path
            d="M38,51 C48,47 54,52 48,57 C44,59 39,55 38,52 Z"
            fill="#15803D"
            stroke="#A855F7"
            strokeWidth="0.8"
          />
          {/* Outer Velvet Purple Rose Petals */}
          <circle cx="31" cy="24" r="12" fill={`url(#prPetalOuter-${uid})`} stroke="#F5D0FE" strokeWidth="0.8" />
          <circle cx="49" cy="24" r="12" fill={`url(#prPetalOuter-${uid})`} stroke="#F5D0FE" strokeWidth="0.8" />
          <circle cx="40" cy="17" r="12.5" fill={`url(#prPetalOuter-${uid})`} stroke="#F5D0FE" strokeWidth="0.9" />
          <ellipse cx="40" cy="31" rx="16" ry="11" fill={`url(#prPetalOuter-${uid})`} stroke="#F5D0FE" strokeWidth="0.9" />
          {/* Inner Spiral Rose Bud Petals */}
          <ellipse cx="40" cy="24" rx="12" ry="9.5" fill={`url(#prPetalInner-${uid})`} stroke="#FAE8FF" strokeWidth="1" />
          <path
            d="M32,23 C35,17 45,17 48,23 C46,29 34,29 32,23 Z"
            fill="#7E22CE"
            stroke="#F5D0FE"
            strokeWidth="1"
          />
          <path
            d="M36,22 C38,19 43,19 44,22 C43,25 37,25 36,22 Z"
            fill="#FAE8FF"
          />
          {/* Ribbon Bow on Stem */}
          <path d="M36,45 L28,41 L30,49 Z" fill="#E879F9" stroke="#FEF08A" strokeWidth="0.7" />
          <path d="M36,45 L45,42 L42,50 Z" fill="#C084FC" stroke="#FEF08A" strokeWidth="0.7" />
          <circle cx="36.5" cy="45.5" r="2.2" fill="#FEF08A" />
          <circle cx="20" cy="14" r="1.6" fill="#F5D0FE" />
          <circle cx="60" cy="15" r="1.8" fill="#FEF08A" />
        </svg>
      );

    case 'lucky-clover':
      return (
        <svg className={dim} viewBox="16 8 49 58" fill="none">
          <defs>
            <radialGradient id={`lcLeaf-${uid}`} cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#86EFAC" />
              <stop offset="45%" stopColor="#22C55E" />
              <stop offset="85%" stopColor="#15803D" />
              <stop offset="100%" stopColor="#064E3B" />
            </radialGradient>
            <linearGradient id={`lcGold-${uid}`} x1="16" y1="10" x2="64" y2="62" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFBEB" />
              <stop offset="50%" stopColor="#FACC15" />
              <stop offset="100%" stopColor="#B45309" />
            </linearGradient>
          </defs>
          {/* Curved Golden Stem */}
          <path
            d="M40,35 C41,47 37,57 28,64"
            stroke={`url(#lcGold-${uid})`}
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          {/* Top-Left Heart Leaf */}
          <path
            d="M39,31 C39,31 20,29 19,19 C18,12 25,9 30,14 C34,9 40,12 39,20 Z"
            fill={`url(#lcLeaf-${uid})`}
            stroke={`url(#lcGold-${uid})`}
            strokeWidth="1.6"
          />
          {/* Top-Right Heart Leaf */}
          <path
            d="M41,31 C41,31 41,12 51,11 C58,10 61,17 56,22 C61,26 58,32 50,31 Z"
            fill={`url(#lcLeaf-${uid})`}
            stroke={`url(#lcGold-${uid})`}
            strokeWidth="1.6"
          />
          {/* Bottom-Left Heart Leaf */}
          <path
            d="M39,33 C39,33 20,34 19,44 C18,51 25,54 30,49 C34,54 40,51 39,43 Z"
            fill={`url(#lcLeaf-${uid})`}
            stroke={`url(#lcGold-${uid})`}
            strokeWidth="1.6"
          />
          {/* Bottom-Right Heart Leaf */}
          <path
            d="M41,33 C41,33 60,34 61,44 C62,51 55,54 50,49 C46,54 40,51 41,43 Z"
            fill={`url(#lcLeaf-${uid})`}
            stroke={`url(#lcGold-${uid})`}
            strokeWidth="1.6"
          />
          {/* Golden Center Gem & Dewdrop Highlights */}
          <circle cx="40" cy="32" r="4.2" fill={`url(#lcGold-${uid})`} stroke="#FFFFFF" strokeWidth="0.9" />
          <ellipse cx="27" cy="17" rx="3" ry="1.4" transform="rotate(-30 27 17)" fill="#FFFFFF" fillOpacity="0.55" />
          <ellipse cx="52" cy="17" rx="3" ry="1.4" transform="rotate(30 52 17)" fill="#FFFFFF" fillOpacity="0.55" />
        </svg>
      );

    case 'star-book':
      return (
        <svg className={dim} viewBox="7 7 66 51" fill="none">
          <defs>
            <linearGradient id={`sbCover-${uid}`} x1="12" y1="24" x2="68" y2="58" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#3B82F6" />
              <stop offset="50%" stopColor="#1D4ED8" />
              <stop offset="100%" stopColor="#1E1B4B" />
            </linearGradient>
            <linearGradient id={`sbPages-${uid}`} x1="16" y1="20" x2="64" y2="48" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="60%" stopColor="#FEF08A" />
              <stop offset="100%" stopColor="#F59E0B" />
            </linearGradient>
          </defs>
          {/* Heavy Golden & Royal Blue Book Cover Base */}
          <polygon
            points="9,38 38,24 71,36 42,56"
            fill={`url(#sbCover-${uid})`}
            stroke="#FACC15"
            strokeWidth="2"
          />
          {/* Thick Golden Page Block */}
          <polygon
            points="12,35 38,21 67,32 42,51"
            fill={`url(#sbPages-${uid})`}
            stroke="#D97706"
            strokeWidth="1.2"
          />
          {/* Left & Right Curved Open Pages */}
          <path
            d="M13,33 Q26,22 39,34 L42,48 Q27,38 13,33 Z"
            fill="#FFFBEB"
            stroke="#F59E0B"
            strokeWidth="1"
          />
          <path
            d="M39,34 Q52,20 66,30 L42,48 Z"
            fill="#FEF3C7"
            stroke="#F59E0B"
            strokeWidth="1"
          />
          {/* Glowing Blue & Gold Magic Circle & Floating 3D Star */}
          <ellipse
            cx="40"
            cy="28"
            rx="14"
            ry="6.5"
            fill="#38BDF8"
            fillOpacity="0.4"
            stroke="#7DD3FC"
            strokeWidth="1.2"
          />
          <polygon
            points="40,9 43.5,18.5 53,20 45.5,26 47.5,35 40,30 32.5,35 34.5,26 27,20 36.5,18.5"
            fill="#FEF08A"
            stroke="#F59E0B"
            strokeWidth="1.2"
          />
          <circle cx="23" cy="16" r="1.8" fill="#FEF08A" />
          <circle cx="58" cy="15" r="2" fill="#7DD3FC" />
        </svg>
      );

    case 'pink-carousel':
      return (
        <svg className={dim} viewBox="11 3 58 58" fill="none">
          <defs>
            <linearGradient id={`pcRoof-${uid}`} x1="16" y1="10" x2="64" y2="32" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#F9A8D4" />
              <stop offset="50%" stopColor="#EC4899" />
              <stop offset="100%" stopColor="#BE185D" />
            </linearGradient>
            <linearGradient id={`pcGold-${uid}`} x1="16" y1="8" x2="64" y2="62" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFBEB" />
              <stop offset="50%" stopColor="#FACC15" />
              <stop offset="100%" stopColor="#D97706" />
            </linearGradient>
          </defs>
          {/* Top Golden Finial Spire */}
          <polygon points="40,5 37,12 43,12" fill={`url(#pcGold-${uid})`} />
          <circle cx="40" cy="5" r="2" fill="#FEF08A" />
          {/* Striped Pink & White Conical Carousel Canopy */}
          <polygon
            points="40,10 13,28 67,28"
            fill={`url(#pcRoof-${uid})`}
            stroke={`url(#pcGold-${uid})`}
            strokeWidth="1.4"
          />
          <polygon points="40,10 23,28 31,28" fill="#FFF1F2" />
          <polygon points="40,10 49,28 57,28" fill="#FFF1F2" />
          {/* Scalloped Pink & Gold Canopy Valance */}
          <path
            d="M13,28 Q20,33 27,28 Q34,33 40,28 Q46,33 53,28 Q60,33 67,28"
            fill="#F472B6"
            stroke={`url(#pcGold-${uid})`}
            strokeWidth="1.4"
          />
          {/* Golden Carousel Poles */}
          <line x1="23" y1="30" x2="23" y2="52" stroke={`url(#pcGold-${uid})`} strokeWidth="2" />
          <line x1="40" y1="30" x2="40" y2="52" stroke={`url(#pcGold-${uid})`} strokeWidth="2.8" />
          <line x1="57" y1="30" x2="57" y2="52" stroke={`url(#pcGold-${uid})`} strokeWidth="2" />
          {/* 3D White Prancing Carousel Horses */}
          <g>
            <ellipse cx="24" cy="42" rx="6.5" ry="4" fill="#FFFFFF" stroke="#F9A8D4" strokeWidth="1" />
            <circle cx="20" cy="37" r="3" fill="#FFFFFF" stroke="#F9A8D4" strokeWidth="0.9" />
            <ellipse cx="24" cy="41" rx="2.5" ry="1.8" fill="#EC4899" />
          </g>
          <g>
            <ellipse cx="56" cy="42" rx="6.5" ry="4" fill="#FFFFFF" stroke="#F9A8D4" strokeWidth="1" />
            <circle cx="52" cy="37" r="3" fill="#FFFFFF" stroke="#F9A8D4" strokeWidth="0.9" />
            <ellipse cx="56" cy="41" rx="2.5" ry="1.8" fill="#EC4899" />
          </g>
          {/* Tiered Pink & Gold Royal Base Platform */}
          <rect x="14" y="51" width="52" height="8" rx="4" fill="#F472B6" stroke={`url(#pcGold-${uid})`} strokeWidth="1.5" />
          <rect x="18" y="54" width="44" height="3" rx="1.5" fill="#FFF1F2" />
        </svg>
      );

    case 'jewelry-box':
      return (
        <svg className={dim} viewBox="12 8 56 50" fill="none">
          <defs>
            <linearGradient id={`jbMint-${uid}`} x1="14" y1="12" x2="66" y2="58" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#5EEAD4" />
              <stop offset="50%" stopColor="#14B8A6" />
              <stop offset="100%" stopColor="#0F766E" />
            </linearGradient>
            <linearGradient id={`jbGold-${uid}`} x1="14" y1="10" x2="66" y2="60" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFBEB" />
              <stop offset="50%" stopColor="#FACC15" />
              <stop offset="100%" stopColor="#B45309" />
            </linearGradient>
          </defs>
          {/* Open Upper Tiffany-Mint Lid */}
          <polygon
            points="18,31 60,25 65,10 23,15"
            fill={`url(#jbMint-${uid})`}
            stroke={`url(#jbGold-${uid})`}
            strokeWidth="1.8"
          />
          <polygon points="22,28 56,23 60,13 26,17" fill="#FFF1F2" stroke="#F9A8D4" strokeWidth="0.8" />
          {/* Lower Jewelry Box Compartment */}
          <polygon
            points="14,34 62,28 65,50 18,56"
            fill={`url(#jbMint-${uid})`}
            stroke={`url(#jbGold-${uid})`}
            strokeWidth="1.8"
          />
          {/* Overflowing Pearls, Pink Gems & Diamond Ring */}
          <circle cx="26" cy="33" r="4" fill="#FFF1F2" stroke="#FDE047" strokeWidth="0.8" />
          <circle cx="34" cy="31" r="4.8" fill="#F472B6" stroke="#FEF08A" strokeWidth="1" />
          <circle cx="43" cy="30" r="4.5" fill="#38BDF8" stroke="#E0F2FE" strokeWidth="1" />
          <circle cx="51" cy="31" r="4" fill="#FACC15" stroke="#FFFBEB" strokeWidth="0.9" />
          {/* Dangling Pearl Strand */}
          <circle cx="23" cy="39" r="2.3" fill="#FFFFFF" />
          <circle cx="26" cy="43" r="2.3" fill="#FFFFFF" />
          <circle cx="30" cy="45" r="2.3" fill="#FFFFFF" />
          {/* Golden Bow Clasp on Front */}
          <polygon points="41,43 34,39 35,47" fill={`url(#jbGold-${uid})`} />
          <polygon points="41,43 48,38 47,46" fill={`url(#jbGold-${uid})`} />
          <circle cx="41" cy="43" r="2.6" fill="#FFFBEB" stroke="#B45309" strokeWidth="0.8" />
        </svg>
      );

    // =========================================================================
    // REBATE PAGE 2 (Screenshot 2: 11:24:15)
    // =========================================================================

    case 'pink-helicopter':
      return (
        <svg className={dim} viewBox="9 8 66 50" fill="none">
          <defs>
            <radialGradient id={`phBody-${uid}`} cx="38%" cy="32%" r="68%">
              <stop offset="0%" stopColor="#FBCFE8" />
              <stop offset="45%" stopColor="#F472B6" />
              <stop offset="85%" stopColor="#DB2777" />
              <stop offset="100%" stopColor="#9D174D" />
            </radialGradient>
            <radialGradient id={`phGlass-${uid}`} cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#E0F2FE" />
              <stop offset="45%" stopColor="#38BDF8" />
              <stop offset="100%" stopColor="#0284C7" />
            </radialGradient>
          </defs>
          {/* Spinning Top Rotor Blades */}
          <line x1="11" y1="14" x2="61" y2="14" stroke="#FFF1F2" strokeWidth="2.8" strokeLinecap="round" />
          <line x1="24" y1="10" x2="48" y2="18" stroke="#F9A8D4" strokeWidth="2" strokeLinecap="round" />
          <rect x="34" y="14" width="4" height="6" rx="1.5" fill="#FACC15" />
          {/* Tail Boom & Rear Rotor */}
          <path d="M50,33 L69,25 L71,32 L52,41 Z" fill={`url(#phBody-${uid})`} stroke="#FBCFE8" strokeWidth="1" />
          <circle cx="69" cy="28" r="5" fill="#FFF1F2" fillOpacity="0.35" stroke="#F472B6" strokeWidth="1.4" />
          <circle cx="69" cy="28" r="2" fill="#FACC15" />
          {/* Landing Skids */}
          <line x1="24" y1="48" x2="22" y2="55" stroke="#E2E8F0" strokeWidth="2.2" />
          <line x1="42" y1="48" x2="44" y2="55" stroke="#E2E8F0" strokeWidth="2.2" />
          <path d="M13,55 L51,55 Q55,55 56,51" stroke="#F8FAFC" strokeWidth="2.8" strokeLinecap="round" fill="none" />
          {/* Plump 3D Candy-Pink Helicopter Cabin */}
          <ellipse
            cx="35"
            cy="35"
            rx="21"
            ry="15"
            fill={`url(#phBody-${uid})`}
            stroke="#FCE7F3"
            strokeWidth="1.2"
          />
          <path d="M22,44 Q36,48 52,39" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" fill="none" />
          {/* Glossy Sky-Blue Bubble Cockpit Windshield */}
          <ellipse
            cx="27"
            cy="34"
            rx="11.5"
            ry="9.5"
            fill={`url(#phGlass-${uid})`}
            stroke="#FFFFFF"
            strokeWidth="1.2"
          />
          <ellipse cx="23" cy="30" rx="5" ry="2.5" transform="rotate(-25 23 30)" fill="#FFFFFF" fillOpacity="0.75" />
        </svg>
      );

    case 'colorful-crown':
      return (
        <svg className={dim} viewBox="7 6 66 51" fill="none">
          <defs>
            <linearGradient id={`ccGold-${uid}`} x1="12" y1="12" x2="68" y2="56" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFBEB" />
              <stop offset="45%" stopColor="#FACC15" />
              <stop offset="100%" stopColor="#B45309" />
            </linearGradient>
            <radialGradient id={`ccVelvet-${uid}`} cx="50%" cy="40%" r="60%">
              <stop offset="0%" stopColor="#F472B6" />
              <stop offset="55%" stopColor="#DB2777" />
              <stop offset="100%" stopColor="#831843" />
            </radialGradient>
          </defs>
          {/* Plush Pink-Magenta Royal Velvet Cap Inside Crown */}
          <path
            d="M15,46 C12,26 26,18 40,20 C54,18 68,26 65,46 Z"
            fill={`url(#ccVelvet-${uid})`}
          />
          {/* Ornate 3D Golden Crown Spires & Arches */}
          <path
            d="M14,47 L11,22 L26,31 L40,12 L54,31 L69,22 L66,47 Z"
            fill={`url(#ccGold-${uid})`}
            stroke="#FEF08A"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          {/* Pearl Tips on Crown Spires */}
          <circle cx="11" cy="20" r="3" fill="#FFFFFF" stroke="#FDE047" strokeWidth="1" />
          <circle cx="26" cy="29" r="2.6" fill="#FCE7F3" stroke="#FDE047" strokeWidth="0.9" />
          <circle cx="40" cy="10" r="3.6" fill="#FFFFFF" stroke="#FACC15" strokeWidth="1.2" />
          <circle cx="54" cy="29" r="2.6" fill="#FCE7F3" stroke="#FDE047" strokeWidth="0.9" />
          <circle cx="69" cy="20" r="3" fill="#FFFFFF" stroke="#FDE047" strokeWidth="1" />
          {/* Large Center Blue Sapphire Gem & Side Rubies */}
          <polygon
            points="40,22 46,31 40,40 34,31"
            fill="#2563EB"
            stroke="#BAE6FD"
            strokeWidth="1.3"
          />
          <circle cx="23" cy="37" r="4" fill="#E11D48" stroke="#FECDD3" strokeWidth="1.1" />
          <circle cx="57" cy="37" r="4" fill="#E11D48" stroke="#FECDD3" strokeWidth="1.1" />
          {/* Jeweled Golden Base Band */}
          <rect
            x="13"
            y="46"
            width="54"
            height="9"
            rx="4.5"
            fill={`url(#ccGold-${uid})`}
            stroke="#FFFBEB"
            strokeWidth="1.2"
          />
          <circle cx="22" cy="50.5" r="2.2" fill="#10B981" />
          <circle cx="31" cy="50.5" r="2.2" fill="#EC4899" />
          <circle cx="40" cy="50.5" r="2.5" fill="#38BDF8" />
          <circle cx="49" cy="50.5" r="2.2" fill="#EC4899" />
          <circle cx="58" cy="50.5" r="2.2" fill="#10B981" />
        </svg>
      );

    case 'fairy-carriage':
      return (
        <svg className={dim} viewBox="10 6 60 55" fill="none">
          <defs>
            <radialGradient id={`fcBody-${uid}`} cx="40%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#FFF1F2" />
              <stop offset="45%" stopColor="#F9A8D4" />
              <stop offset="85%" stopColor="#EC4899" />
              <stop offset="100%" stopColor="#9D174D" />
            </radialGradient>
            <linearGradient id={`fcGold-${uid}`} x1="12" y1="10" x2="68" y2="62" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFBEB" />
              <stop offset="50%" stopColor="#FACC15" />
              <stop offset="100%" stopColor="#B45309" />
            </linearGradient>
          </defs>
          {/* Golden Scroll Undercarriage */}
          <path
            d="M12,48 Q26,44 40,48 Q54,44 68,48"
            stroke={`url(#fcGold-${uid})`}
            strokeWidth="2.2"
            fill="none"
          />
          {/* Top Miniature Golden Crown */}
          <polygon points="34,13 36,8 40,11 44,8 46,13" fill={`url(#fcGold-${uid})`} />
          {/* Round Cinderella Pink & Gold Coach Body */}
          <ellipse
            cx="40"
            cy="31"
            rx="20"
            ry="17"
            fill={`url(#fcBody-${uid})`}
            stroke={`url(#fcGold-${uid})`}
            strokeWidth="1.8"
          />
          {/* Heart/Arched Window Cutout with Warm Glow & Curtains */}
          <circle cx="40" cy="30" r="9.5" fill="#FEF08A" stroke={`url(#fcGold-${uid})`} strokeWidth="1.4" />
          <path d="M31,26 Q36,30 33,37" stroke="#DB2777" strokeWidth="3" strokeLinecap="round" />
          <path d="M49,26 Q44,30 47,37" stroke="#DB2777" strokeWidth="3" strokeLinecap="round" />
          {/* Ornate Golden Spoked Carriage Wheels */}
          <g>
            <circle cx="23" cy="50" r="9" fill="none" stroke={`url(#fcGold-${uid})`} strokeWidth="2.2" />
            <circle cx="23" cy="50" r="3" fill={`url(#fcGold-${uid})`} />
            <line x1="23" y1="41" x2="23" y2="59" stroke="#FDE047" strokeWidth="1" />
            <line x1="14" y1="50" x2="32" y2="50" stroke="#FDE047" strokeWidth="1" />
          </g>
          <g>
            <circle cx="57" cy="50" r="9" fill="none" stroke={`url(#fcGold-${uid})`} strokeWidth="2.2" />
            <circle cx="57" cy="50" r="3" fill={`url(#fcGold-${uid})`} />
            <line x1="57" y1="41" x2="57" y2="59" stroke="#FDE047" strokeWidth="1" />
            <line x1="48" y1="50" x2="66" y2="50" stroke="#FDE047" strokeWidth="1" />
          </g>
        </svg>
      );

    case 'cannon':
      return (
        <svg className={dim} viewBox="11 8 60 53" fill="none">
          <defs>
            <linearGradient id={`cnBarrel-${uid}`} x1="16" y1="16" x2="58" y2="44" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#818CF8" />
              <stop offset="50%" stopColor="#4F46E5" />
              <stop offset="100%" stopColor="#1E1B4B" />
            </linearGradient>
            <linearGradient id={`cnGold-${uid}`} x1="14" y1="12" x2="66" y2="58" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFBEB" />
              <stop offset="50%" stopColor="#FACC15" />
              <stop offset="100%" stopColor="#B45309" />
            </linearGradient>
          </defs>
          {/* Back Wheel */}
          <circle cx="48" cy="46" r="10" fill="#312E81" stroke={`url(#cnGold-${uid})`} strokeWidth="2.4" />
          {/* Tilted Royal Blue-Purple & Heavy Gold Cannon Barrel */}
          <g transform="rotate(-24 38 32)">
            <rect
              x="14"
              y="20"
              width="44"
              height="22"
              rx="9"
              fill={`url(#cnBarrel-${uid})`}
              stroke={`url(#cnGold-${uid})`}
              strokeWidth="2"
            />
            <rect x="23" y="19" width="4.5" height="24" rx="2" fill={`url(#cnGold-${uid})`} />
            <rect x="42" y="19" width="4.5" height="24" rx="2" fill={`url(#cnGold-${uid})`} />
            <ellipse cx="58" cy="31" rx="4.5" ry="11" fill="#B45309" stroke="#FEF08A" strokeWidth="1.6" />
            <ellipse cx="58" cy="31" rx="2.5" ry="7" fill="#111827" />
            <polygon
              points="34,26 35.5,29.5 39,30 36.5,32.5 37,36 34,34 31,36 31.5,32.5 29,30 32.5,29.5"
              fill="#FEF08A"
            />
          </g>
          {/* Front Large Gold-Rimmed Cannon Wheel */}
          <g>
            <circle cx="31" cy="48" r="11.5" fill="#3730A3" stroke={`url(#cnGold-${uid})`} strokeWidth="2.8" />
            <circle cx="31" cy="48" r="4" fill={`url(#cnGold-${uid})`} />
            <line x1="31" y1="37" x2="31" y2="59" stroke="#FDE047" strokeWidth="1.5" />
            <line x1="20" y1="48" x2="42" y2="48" stroke="#FDE047" strokeWidth="1.5" />
          </g>
          <circle cx="64" cy="17" r="4" fill="#FEF08A" />
          <circle cx="68" cy="14" r="2" fill="#F97316" />
        </svg>
      );

    case 'robot':
      return (
        <svg className={dim} viewBox="13 8 54 57" fill="none">
          <defs>
            <radialGradient id={`rbShell-${uid}`} cx="35%" cy="25%" r="70%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="60%" stopColor="#E0E7FF" />
              <stop offset="100%" stopColor="#818CF8" />
            </radialGradient>
            <linearGradient id={`rbVisor-${uid}`} x1="24" y1="16" x2="56" y2="32" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#1E293B" />
              <stop offset="100%" stopColor="#090D16" />
            </linearGradient>
          </defs>
          {/* Hover Glow Ring at Base */}
          <ellipse cx="40" cy="60" rx="16" ry="3.5" fill="none" stroke="#38BDF8" strokeWidth="1.6" />
          {/* Cute Rounded Chibi Robot Body */}
          <path
            d="M27,37 C25,50 31,57 40,57 C49,57 55,50 53,37 Z"
            fill={`url(#rbShell-${uid})`}
            stroke="#A5B4FC"
            strokeWidth="1.3"
          />
          <circle cx="40" cy="46" r="4.5" fill="#38BDF8" stroke="#E0F2FE" strokeWidth="1" />
          {/* Floating Rounded Arms */}
          <ellipse cx="19" cy="43" rx="4.5" ry="8" transform="rotate(20 19 43)" fill={`url(#rbShell-${uid})`} stroke="#A5B4FC" strokeWidth="1.1" />
          <ellipse cx="61" cy="43" rx="4.5" ry="8" transform="rotate(-20 61 43)" fill={`url(#rbShell-${uid})`} stroke="#A5B4FC" strokeWidth="1.1" />
          {/* Ear Headphones */}
          <rect x="17" y="19" width="5" height="11" rx="2.5" fill="#6366F1" stroke="#C7D2FE" strokeWidth="1" />
          <rect x="58" y="19" width="5" height="11" rx="2.5" fill="#6366F1" stroke="#C7D2FE" strokeWidth="1" />
          {/* Large Glossy White-Lavender Robot Head */}
          <rect
            x="20"
            y="10"
            width="40"
            height="27"
            rx="13.5"
            fill={`url(#rbShell-${uid})`}
            stroke="#C7D2FE"
            strokeWidth="1.4"
          />
          {/* Dark Glossy Visor Face Screen */}
          <rect x="25" y="15" width="30" height="17" rx="8.5" fill={`url(#rbVisor-${uid})`} stroke="#38BDF8" strokeWidth="1" />
          {/* Glowing Cyan Happy Robot Eyes */}
          <ellipse cx="33.5" cy="23.5" rx="3.8" ry="3.2" fill="#38BDF8" />
          <circle cx="32.5" cy="22.5" r="1.2" fill="#FFFFFF" />
          <ellipse cx="46.5" cy="23.5" rx="3.8" ry="3.2" fill="#38BDF8" />
          <circle cx="45.5" cy="22.5" r="1.2" fill="#FFFFFF" />
          <ellipse cx="29" cy="27" rx="2" ry="1" fill="#F472B6" fillOpacity="0.8" />
          <ellipse cx="51" cy="27" rx="2" ry="1" fill="#F472B6" fillOpacity="0.8" />
        </svg>
      );

    case 'aladdins-lamp':
      return (
        <svg className={dim} viewBox="8 4 64 60" fill="none">
          <defs>
            <linearGradient id={`alGold-${uid}`} x1="12" y1="16" x2="68" y2="54" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFBEB" />
              <stop offset="45%" stopColor="#FACC15" />
              <stop offset="85%" stopColor="#D97706" />
              <stop offset="100%" stopColor="#78350F" />
            </linearGradient>
            <linearGradient id={`alCarpet-${uid}`} x1="12" y1="42" x2="68" y2="62" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#C084FC" />
              <stop offset="50%" stopColor="#9333EA" />
              <stop offset="100%" stopColor="#581C87" />
            </linearGradient>
          </defs>
          {/* Royal Purple & Gold Magic Flying Carpet Cushion Underneath */}
          <polygon
            points="12,50 40,41 68,50 40,61"
            fill={`url(#alCarpet-${uid})`}
            stroke={`url(#alGold-${uid})`}
            strokeWidth="1.6"
          />
          <circle cx="11" cy="50" r="2.2" fill="#FACC15" />
          <circle cx="69" cy="50" r="2.2" fill="#FACC15" />
          <circle cx="40" cy="62" r="2.2" fill="#FACC15" />
          {/* Golden Lamp Pedestal Foot */}
          <ellipse cx="39" cy="47" rx="9" ry="3.5" fill={`url(#alGold-${uid})`} stroke="#78350F" strokeWidth="0.9" />
          {/* Sculpted 3D Golden Magic Genie Lamp Body & Spout */}
          <path
            d="M21,34 C21,43 32,46 41,45 C49,44 55,36 65,25 C55,27 49,30 44,29 C36,27 26,28 21,34 Z"
            fill={`url(#alGold-${uid})`}
            stroke="#FFFBEB"
            strokeWidth="1.2"
          />
          {/* Ornate Loop Handle */}
          <path
            d="M23,33 C14,29 14,20 23,23 C26,24 26,29 23,33 Z"
            fill="none"
            stroke={`url(#alGold-${uid})`}
            strokeWidth="2.8"
          />
          {/* Domed Lamp Lid & Spire Finial */}
          <ellipse cx="37" cy="27" rx="8.5" ry="3.8" fill={`url(#alGold-${uid})`} stroke="#FEF08A" strokeWidth="1" />
          <polygon points="37,18 34,26 40,26" fill={`url(#alGold-${uid})`} />
          <circle cx="37" cy="18" r="2" fill="#EC4899" stroke="#FEF08A" strokeWidth="0.8" />
          {/* Swirling Magic Genie Smoke & Stars */}
          <path d="M64,23 Q68,15 60,11 Q54,8 58,5" stroke="#E879F9" strokeWidth="2" strokeLinecap="round" fill="none" />
          <circle cx="54" cy="14" r="2" fill="#FEF08A" />
          <circle cx="65" cy="11" r="1.6" fill="#F5D0FE" />
        </svg>
      );

    case 'premium-champagne':
      return (
        <svg className={dim} viewBox="11 8 58 52" fill="none">
          <defs>
            <linearGradient id={`pchGold-${uid}`} x1="26" y1="8" x2="54" y2="60" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFBEB" />
              <stop offset="40%" stopColor="#FACC15" />
              <stop offset="80%" stopColor="#D97706" />
              <stop offset="100%" stopColor="#78350F" />
            </linearGradient>
          </defs>
          {/* Left Tilted Crystal Champagne Flute */}
          <g transform="rotate(-14 21 38)">
            <polygon points="15,24 27,24 24,40 18,40" fill="#FEF9C3" fillOpacity="0.45" stroke="#FEF08A" strokeWidth="1.2" />
            <polygon points="16.5,28 25.5,28 23.5,39 18.5,39" fill="#FACC15" />
            <line x1="21" y1="40" x2="21" y2="53" stroke="#FEF08A" strokeWidth="1.8" />
            <ellipse cx="21" cy="53" rx="5.5" ry="2" fill="#FDE047" />
          </g>
          {/* Right Tilted Crystal Champagne Flute */}
          <g transform="rotate(14 59 38)">
            <polygon points="53,24 65,24 62,40 56,40" fill="#FEF9C3" fillOpacity="0.45" stroke="#FEF08A" strokeWidth="1.2" />
            <polygon points="54.5,28 63.5,28 61.5,39 56.5,39" fill="#FACC15" />
            <line x1="59" y1="40" x2="59" y2="53" stroke="#FEF08A" strokeWidth="1.8" />
            <ellipse cx="59" cy="53" rx="5.5" ry="2" fill="#FDE047" />
          </g>
          {/* Center Luxury Golden Champagne Bottle */}
          <path
            d="M36,10 L44,10 L45,23 C49,27 50,32 50,38 L50,55 C50,57 48,58 45,58 L35,58 C32,58 30,57 30,55 L30,38 C30,32 31,27 35,23 Z"
            fill={`url(#pchGold-${uid})`}
            stroke="#FEF08A"
            strokeWidth="1.3"
          />
          <rect x="35.5" y="10" width="9" height="11" rx="2" fill="#FEF08A" stroke="#B45309" strokeWidth="0.8" />
          <rect x="33" y="34" width="14" height="12" rx="2" fill="#1C1917" stroke="#FACC15" strokeWidth="1.1" />
          <circle cx="40" cy="52" r="5" fill="#F43F5E" stroke="#FECDD3" strokeWidth="1" />
          <circle cx="33" cy="54" r="3.5" fill="#FB7185" />
          <circle cx="47" cy="54" r="3.5" fill="#FB7185" />
        </svg>
      );

    case 'pet':
      return (
        <svg className={dim} viewBox="15 10 50 52" fill="none">
          <defs>
            <radialGradient id={`petFur-${uid}`} cx="45%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="70%" stopColor="#FFE4E6" />
              <stop offset="100%" stopColor="#F9A8D4" />
            </radialGradient>
            <linearGradient id={`petBed-${uid}`} x1="16" y1="38" x2="64" y2="60" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#E879F9" />
              <stop offset="50%" stopColor="#A855F7" />
              <stop offset="100%" stopColor="#6B21A8" />
            </linearGradient>
          </defs>
          {/* Plush Royal Lavender-Pink Pet Bed / Cushion */}
          <ellipse
            cx="40"
            cy="49"
            rx="23"
            ry="11"
            fill={`url(#petBed-${uid})`}
            stroke="#FDE047"
            strokeWidth="1.5"
          />
          <ellipse cx="40" cy="46" rx="19" ry="7.5" fill="#F472B6" stroke="#FBCFE8" strokeWidth="1" />
          {/* Cute Floppy White & Pink Ears */}
          <ellipse cx="26" cy="24" rx="5.5" ry="11" transform="rotate(22 26 24)" fill={`url(#petFur-${uid})`} stroke="#FDA4AF" strokeWidth="1.1" />
          <ellipse cx="26" cy="25" rx="3" ry="7" transform="rotate(22 26 25)" fill="#FB7185" />
          <ellipse cx="54" cy="24" rx="5.5" ry="11" transform="rotate(-22 54 24)" fill={`url(#petFur-${uid})`} stroke="#FDA4AF" strokeWidth="1.1" />
          <ellipse cx="54" cy="25" rx="3" ry="7" transform="rotate(-22 54 25)" fill="#FB7185" />
          {/* Fluffy White Pet Head & Body */}
          <ellipse cx="40" cy="41" rx="12" ry="9" fill={`url(#petFur-${uid})`} />
          <circle cx="40" cy="28" r="13" fill={`url(#petFur-${uid})`} stroke="#FECDD3" strokeWidth="1.1" />
          {/* Pink Ribbon Bow on Forehead */}
          <polygon points="40,16 33,12 34,19" fill="#F43F5E" stroke="#FEF08A" strokeWidth="0.7" />
          <polygon points="40,16 47,12 46,19" fill="#F43F5E" stroke="#FEF08A" strokeWidth="0.7" />
          <circle cx="40" cy="16" r="2.2" fill="#FEF08A" />
          {/* Big Glossy Dark Eyes & Cute Nose */}
          <circle cx="34.5" cy="28" r="2.8" fill="#1F2937" />
          <circle cx="33.8" cy="27" r="1" fill="#FFFFFF" />
          <circle cx="45.5" cy="28" r="2.8" fill="#1F2937" />
          <circle cx="44.8" cy="27" r="1" fill="#FFFFFF" />
          <ellipse cx="40" cy="31" rx="2" ry="1.4" fill="#F43F5E" />
          <ellipse cx="31" cy="44" rx="4.2" ry="3" fill="#FFFFFF" stroke="#FDA4AF" strokeWidth="0.9" />
          <ellipse cx="49" cy="44" rx="4.2" ry="3" fill="#FFFFFF" stroke="#FDA4AF" strokeWidth="0.9" />
        </svg>
      );

    // =========================================================================
    // REBATE PAGE 3 (Screenshot 3: 11:24:25)
    // =========================================================================

    case 'prom-mask':
      return (
        <svg className={dim} viewBox="7 5 66 44" fill="none">
          <defs>
            <linearGradient id={`pmMask-${uid}`} x1="10" y1="18" x2="70" y2="52" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#E879F9" />
              <stop offset="50%" stopColor="#9333EA" />
              <stop offset="100%" stopColor="#4C1D95" />
            </linearGradient>
            <linearGradient id={`pmGold-${uid}`} x1="10" y1="14" x2="70" y2="52" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFBEB" />
              <stop offset="50%" stopColor="#FACC15" />
              <stop offset="100%" stopColor="#B45309" />
            </linearGradient>
          </defs>
          {/* Decorative Purple & Pink Plume Feathers on Top-Right */}
          <path d="M46,24 C52,10 64,8 69,14 C64,20 56,24 48,26 Z" fill="#EC4899" stroke="#FDE047" strokeWidth="0.8" />
          <path d="M42,23 C45,9 55,6 60,11 C56,18 50,22 44,24 Z" fill="#A855F7" stroke="#F5D0FE" strokeWidth="0.8" />
          {/* Venetian Masquerade Butterfly Mask */}
          <path
            d="M9,29 C16,17 29,20 40,27 C51,20 64,17 71,29 C67,44 54,48 44,42 L40,37 L36,42 C26,48 13,44 9,29 Z"
            fill={`url(#pmMask-${uid})`}
            stroke={`url(#pmGold-${uid})`}
            strokeWidth="2.2"
          />
          {/* Cat-Eye Cutouts Rimmed in Gold */}
          <path
            d="M18,32 Q25,27 33,33 Q26,38 18,32 Z"
            fill="#0F172A"
            stroke="#FEF08A"
            strokeWidth="1.4"
          />
          <path
            d="M47,33 Q55,27 62,32 Q54,38 47,33 Z"
            fill="#0F172A"
            stroke="#FEF08A"
            strokeWidth="1.4"
          />
          <polygon points="40,21 44,27 40,33 36,27" fill="#F43F5E" stroke="#FEF08A" strokeWidth="1.1" />
          <circle cx="62" cy="25" r="5" fill="#F43F5E" stroke="#FDE047" strokeWidth="1" />
        </svg>
      );

    case 'unicorn':
      return (
        <svg className={dim} viewBox="11 6 58 56" fill="none">
          <defs>
            <linearGradient id={`uniRainbow-${uid}`} x1="12" y1="44" x2="68" y2="58" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#F472B6" />
              <stop offset="50%" stopColor="#FACC15" />
              <stop offset="100%" stopColor="#38BDF8" />
            </linearGradient>
          </defs>
          {/* Pastel Rainbow Arch & Fluffy Cloud Base */}
          <path
            d="M14,52 Q40,36 66,52"
            stroke={`url(#uniRainbow-${uid})`}
            strokeWidth="5"
            strokeLinecap="round"
            fill="none"
          />
          <ellipse cx="26" cy="54" rx="12" ry="5.5" fill="#FFF1F2" />
          <ellipse cx="42" cy="55" rx="14" ry="6" fill="#FCE7F3" />
          <ellipse cx="56" cy="54" rx="11" ry="5" fill="#FFF1F2" />
          {/* Flowing Pastel Pink & Purple Tail */}
          <path d="M52,38 C63,34 68,42 61,47 C56,49 52,44 52,38 Z" fill="#F472B6" stroke="#FBCFE8" strokeWidth="1" />
          {/* White 3D Prancing Baby Unicorn Body & Legs */}
          <ellipse cx="41" cy="39" rx="13" ry="8.5" fill="#FFFFFF" stroke="#E9D5FF" strokeWidth="1.2" />
          <line x1="31" y1="45" x2="27" y2="53" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" />
          <line x1="36" y1="46" x2="35" y2="54" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" />
          <line x1="47" y1="46" x2="49" y2="54" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" />
          <line x1="51" y1="44" x2="56" y2="52" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" />
          {/* Unicorn Head & Pastel Mane */}
          <path d="M31,19 C38,17 42,24 38,32" stroke="#C084FC" strokeWidth="4.5" strokeLinecap="round" />
          <circle cx="29" cy="25" r="8.5" fill="#FFFFFF" stroke="#FBCFE8" strokeWidth="1.2" />
          <ellipse cx="23" cy="27" rx="4.5" ry="3.5" fill="#FFE4E6" />
          {/* Golden Spiral Horn */}
          <polygon points="25,19 16,8 30,16" fill="#FACC15" stroke="#FFFBEB" strokeWidth="1" />
          <circle cx="27" cy="24" r="2" fill="#1E1B4B" />
          <path d="M40,36 C45,27 54,28 50,37 Z" fill="#FFF1F2" stroke="#F9A8D4" strokeWidth="1" />
        </svg>
      );

    case 'pumpkin-carriage':
      return (
        <svg className={dim} viewBox="8 5 64 57" fill="none">
          <defs>
            <radialGradient id={`pkcDome-${uid}`} cx="45%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#F5D0FE" />
              <stop offset="50%" stopColor="#EC4899" />
              <stop offset="100%" stopColor="#701A75" />
            </radialGradient>
            <linearGradient id={`pkcGold-${uid}`} x1="10" y1="10" x2="70" y2="62" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFBEB" />
              <stop offset="50%" stopColor="#FACC15" />
              <stop offset="100%" stopColor="#B45309" />
            </linearGradient>
          </defs>
          {/* Golden Scroll Frame & Lanterns */}
          <path d="M10,45 Q40,54 70,45" stroke={`url(#pkcGold-${uid})`} strokeWidth="2.5" fill="none" />
          <circle cx="15" cy="28" r="3" fill="#FEF08A" />
          <circle cx="65" cy="28" r="3" fill="#FEF08A" />
          {/* Royal Crown Finial */}
          <polygon points="33,13 35,7 40,10 45,7 47,13" fill={`url(#pkcGold-${uid})`} />
          {/* Ribbed Enchanted Pumpkin Carriage Dome */}
          <ellipse
            cx="40"
            cy="31"
            rx="22"
            ry="17"
            fill={`url(#pkcDome-${uid})`}
            stroke={`url(#pkcGold-${uid})`}
            strokeWidth="2"
          />
          <ellipse cx="40" cy="31" rx="13" ry="16.5" fill="none" stroke={`url(#pkcGold-${uid})`} strokeWidth="1.2" />
          {/* Glowing Arched Palace Window */}
          <rect x="33" y="22" width="14" height="15" rx="7" fill="#FEF08A" stroke={`url(#pkcGold-${uid})`} strokeWidth="1.5" />
          {/* Golden Spoked Wheels */}
          <circle cx="22" cy="51" r="9.5" fill="none" stroke={`url(#pkcGold-${uid})`} strokeWidth="2.4" />
          <circle cx="22" cy="51" r="3" fill="#FEF08A" />
          <circle cx="58" cy="51" r="9.5" fill="none" stroke={`url(#pkcGold-${uid})`} strokeWidth="2.4" />
          <circle cx="58" cy="51" r="3" fill="#FEF08A" />
        </svg>
      );

    case 'fresh-flowers':
      return (
        <svg className={dim} viewBox="15 8 50 56" fill="none">
          <defs>
            <linearGradient id={`ffWrap-${uid}`} x1="20" y1="30" x2="60" y2="64" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FDE047" />
              <stop offset="50%" stopColor="#FB923C" />
              <stop offset="100%" stopColor="#BE123C" />
            </linearGradient>
          </defs>
          {/* Satin Bouquet Wrapping Cone */}
          <polygon
            points="17,31 63,31 47,62 33,62"
            fill={`url(#ffWrap-${uid})`}
            stroke="#FEF08A"
            strokeWidth="1.3"
          />
          {/* Lush Dome of Multi-Colored 3D Roses & Blossoms */}
          <circle cx="25" cy="26" r="8" fill="#E11D48" stroke="#FDA4AF" strokeWidth="1" />
          <circle cx="55" cy="26" r="8" fill="#9333EA" stroke="#E9D5FF" strokeWidth="1" />
          <circle cx="33" cy="18" r="8.5" fill="#F43F5E" stroke="#FFE4E6" strokeWidth="1" />
          <circle cx="47" cy="18" r="8.5" fill="#EC4899" stroke="#FCE7F3" strokeWidth="1" />
          <circle cx="40" cy="25" r="9" fill="#FACC15" stroke="#FFFBEB" strokeWidth="1.2" />
          <circle cx="29" cy="29" r="6.5" fill="#FB7185" stroke="#FFF1F2" strokeWidth="0.9" />
          <circle cx="51" cy="29" r="6.5" fill="#F43F5E" stroke="#FDA4AF" strokeWidth="0.9" />
          {/* Flowing Pink & Gold Ribbon Bow */}
          <polygon points="40,46 28,41 31,51" fill="#F43F5E" stroke="#FEF08A" strokeWidth="1" />
          <polygon points="40,46 52,41 49,51" fill="#F43F5E" stroke="#FEF08A" strokeWidth="1" />
          <circle cx="40" cy="46" r="3" fill="#FEF08A" />
        </svg>
      );

    case 'jewel-box':
      return (
        <svg className={dim} viewBox="13 11 54 46" fill="none">
          <defs>
            <linearGradient id={`jwbPurple-${uid}`} x1="14" y1="16" x2="66" y2="58" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#A855F7" />
              <stop offset="50%" stopColor="#6B21A8" />
              <stop offset="100%" stopColor="#3B0764" />
            </linearGradient>
            <linearGradient id={`jwbGold-${uid}`} x1="12" y1="10" x2="68" y2="60" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFBEB" />
              <stop offset="50%" stopColor="#FACC15" />
              <stop offset="100%" stopColor="#B45309" />
            </linearGradient>
          </defs>
          {/* Arched Open Treasure Chest Lid */}
          <path
            d="M18,28 C20,13 60,13 62,28 Z"
            fill={`url(#jwbPurple-${uid})`}
            stroke={`url(#jwbGold-${uid})`}
            strokeWidth="2.2"
          />
          {/* Overflowing Gold Coins & Giant Gems */}
          <circle cx="26" cy="31" r="5" fill="#FACC15" stroke="#FFFBEB" strokeWidth="1" />
          <circle cx="34" cy="28" r="6" fill="#F43F5E" stroke="#FECDD3" strokeWidth="1.2" />
          <circle cx="45" cy="28" r="5.5" fill="#38BDF8" stroke="#E0F2FE" strokeWidth="1.1" />
          <circle cx="53" cy="31" r="5" fill="#22C55E" stroke="#BBF7D0" strokeWidth="1" />
          {/* Royal Purple & Gold Treasure Chest Base */}
          <polygon
            points="15,32 65,32 61,55 19,55"
            fill={`url(#jwbPurple-${uid})`}
            stroke={`url(#jwbGold-${uid})`}
            strokeWidth="2.2"
          />
          <rect x="26" y="32" width="4" height="23" fill={`url(#jwbGold-${uid})`} />
          <rect x="50" y="32" width="4" height="23" fill={`url(#jwbGold-${uid})`} />
          <polygon points="36,36 44,36 42,45 38,45" fill={`url(#jwbGold-${uid})`} stroke="#78350F" strokeWidth="0.9" />
        </svg>
      );

    case 'manor':
      return (
        <svg className={dim} viewBox="10 7 60 55" fill="none">
          <defs>
            <linearGradient id={`mnGrass-${uid}`} x1="12" y1="40" x2="68" y2="60" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#4ADE80" />
              <stop offset="55%" stopColor="#16A34A" />
              <stop offset="100%" stopColor="#14532D" />
            </linearGradient>
          </defs>
          {/* Floating Green Garden Island Base */}
          <ellipse
            cx="40"
            cy="49"
            rx="29"
            ry="11"
            fill={`url(#mnGrass-${uid})`}
            stroke="#FACC15"
            strokeWidth="1.5"
          />
          <path d="M36,48 L31,59 L45,59 L42,48 Z" fill="#FDE047" />
          <rect x="44" y="32" width="13" height="14" rx="2" fill="#FEF3C7" stroke="#D97706" strokeWidth="1" />
          <polygon points="42,33 50.5,24 59,33" fill="#EA580C" stroke="#FDE047" strokeWidth="0.9" />
          <circle cx="19" cy="43" r="5.5" fill="#22C55E" stroke="#86EFAC" strokeWidth="0.9" />
          <circle cx="61" cy="44" r="5" fill="#22C55E" stroke="#86EFAC" strokeWidth="0.9" />
          <polygon points="25,48 28,20 42,20 45,48" fill="#FFFBEB" stroke="#D97706" strokeWidth="1.2" />
          <polygon points="24,21 35,9 46,21" fill="#DC2626" stroke="#FEF08A" strokeWidth="1" />
          <line x1="17" y1="11" x2="53" y2="39" stroke="#FACC15" strokeWidth="3.2" strokeLinecap="round" />
          <line x1="53" y1="11" x2="17" y2="39" stroke="#FACC15" strokeWidth="3.2" strokeLinecap="round" />
          <circle cx="35" cy="25" r="3.2" fill="#FEF08A" stroke="#B45309" strokeWidth="1" />
        </svg>
      );

    case 'lamborghini':
      return (
        <svg className={dim} viewBox="6 18 68 38" fill="none">
          <defs>
            <linearGradient id={`lmbPink-${uid}`} x1="8" y1="22" x2="72" y2="54" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#F9A8D4" />
              <stop offset="45%" stopColor="#EC4899" />
              <stop offset="85%" stopColor="#9D174D" />
              <stop offset="100%" stopColor="#500724" />
            </linearGradient>
            <linearGradient id={`lmbGlass-${uid}`} x1="22" y1="22" x2="56" y2="38" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#38BDF8" />
              <stop offset="50%" stopColor="#1E1B4B" />
              <stop offset="100%" stopColor="#090D16" />
            </linearGradient>
          </defs>
          {/* Sleek 3/4 Front-Left Rose-Pink Lamborghini Body */}
          <path
            d="M7,43 L14,32 L29,26 L44,21 L65,24 L73,33 L70,43 L54,48 L22,51 L8,47 Z"
            fill={`url(#lmbPink-${uid})`}
            stroke="#FBCFE8"
            strokeWidth="1.2"
          />
          <polygon points="39,42 57,36 55,43 40,46" fill="#3B0764" stroke="#FACC15" strokeWidth="0.9" />
          <polygon
            points="26,28 41,22 54,24 44,32"
            fill={`url(#lmbGlass-${uid})`}
            stroke="#7DD3FC"
            strokeWidth="0.9"
          />
          <polygon
            points="46,32 56,24 65,29 57,34"
            fill={`url(#lmbGlass-${uid})`}
            stroke="#F9A8D4"
            strokeWidth="0.8"
          />
          <polygon points="10,36 18,34 15,39 9,39" fill="#FEF08A" />
          <polygon points="23,38 32,36 29,41 22,41" fill="#FEF08A" />
          <ellipse cx="35" cy="47" rx="6" ry="7" fill="#111827" stroke="#FACC15" strokeWidth="1.6" />
          <ellipse cx="35" cy="47" rx="3.2" ry="4" fill="#FDE047" />
          <ellipse cx="62" cy="41" rx="5.5" ry="6.5" fill="#111827" stroke="#FACC15" strokeWidth="1.5" />
          <ellipse cx="62" cy="41" rx="3" ry="3.6" fill="#FDE047" />
        </svg>
      );

    case 'trojan-horse':
      return (
        <svg className={dim} viewBox="10 6 60 56" fill="none">
          <defs>
            <linearGradient id={`thRoof-${uid}`} x1="14" y1="8" x2="66" y2="30" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FCE7F3" />
              <stop offset="50%" stopColor="#F472B6" />
              <stop offset="100%" stopColor="#DB2777" />
            </linearGradient>
            <linearGradient id={`thGold-${uid}`} x1="14" y1="8" x2="66" y2="62" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFBEB" />
              <stop offset="50%" stopColor="#FACC15" />
              <stop offset="100%" stopColor="#B45309" />
            </linearGradient>
          </defs>
          {/* Ornate Pink & Gold Floral Carousel Canopy */}
          <polygon
            points="40,8 12,26 68,26"
            fill={`url(#thRoof-${uid})`}
            stroke={`url(#thGold-${uid})`}
            strokeWidth="1.5"
          />
          <line x1="40" y1="26" x2="40" y2="54" stroke={`url(#thGold-${uid})`} strokeWidth="3" />
          {/* Large Detailed 3D White & Pink Rocking/Carousel Horse in Center */}
          <ellipse cx="41" cy="40" rx="14" ry="8.5" fill="#FFFFFF" stroke="#F9A8D4" strokeWidth="1.3" />
          <ellipse cx="41" cy="39" rx="6" ry="4.5" fill="#EC4899" stroke="#FEF08A" strokeWidth="1" />
          <circle cx="29" cy="29" r="7.5" fill="#FFFFFF" stroke="#F9A8D4" strokeWidth="1.2" />
          <path d="M31,22 C37,21 40,27 37,33" stroke="#F472B6" strokeWidth="4" strokeLinecap="round" />
          <path
            d="M16,54 Q40,62 64,54"
            stroke={`url(#thGold-${uid})`}
            strokeWidth="3.5"
            strokeLinecap="round"
            fill="none"
          />
        </svg>
      );

    // =========================================================================
    // CPRANK & EVENTS GIFTS (Tight-cropped with zero background mismatch)
    // =========================================================================
    case 'love-balloon':
      return (
        <svg className={dim} viewBox="4 8 56 44" fill="none">
          <path d="M8,28 Q2,18 13,21 Q18,24 16,32 Z" fill="#FFF1F2" stroke="#F9A8D4" strokeWidth="0.8" />
          <path d="M56,28 Q62,18 51,21 Q46,24 48,32 Z" fill="#FFF1F2" stroke="#F9A8D4" strokeWidth="0.8" />
          <path
            d="M34,42 C34,42 15,29 18,17 C20,10 28,10 34,17 C40,10 48,10 50,17 C53,29 34,42 34,42 Z"
            fill="#F43F5E"
            stroke="#FDA4AF"
            strokeWidth="1"
          />
          <path
            d="M27,49 C27,49 12,38 15,28 C17,22 23,22 27,28 C31,22 37,22 39,28 C42,38 27,49 27,49 Z"
            fill="#FB7185"
            stroke="#FFE4E6"
            strokeWidth="1"
          />
          <ellipse cx="22" cy="20" rx="4" ry="2" transform="rotate(-25 22 20)" fill="#FFFFFF" fillOpacity="0.65" />
        </svg>
      );

    case 'paper-crane':
      return (
        <svg className={dim} viewBox="10 10 44 40" fill="none">
          <path
            d="M32,46 C32,46 12,33 15,20 C17,12 26,12 32,20 C38,12 47,12 49,20 C52,33 32,46 32,46 Z"
            fill="#FB7185"
            stroke="#FECDD3"
            strokeWidth="1.2"
          />
          <circle cx="25" cy="26" r="3.2" fill="#E11D48" />
          <circle cx="39" cy="26" r="3.2" fill="#E11D48" />
          <path d="M29,31 Q32,34 35,31" stroke="#881337" strokeWidth="1.8" strokeLinecap="round" />
          <ellipse cx="22" cy="43" rx="6" ry="3.5" transform="rotate(20 22 43)" fill="#FDA4AF" stroke="#FECDD3" strokeWidth="0.8" />
          <ellipse cx="42" cy="43" rx="6" ry="3.5" transform="rotate(-20 42 43)" fill="#FDA4AF" stroke="#FECDD3" strokeWidth="0.8" />
        </svg>
      );

    case 'eternal-love':
      return (
        <svg className={dim} viewBox="10 6 44 50" fill="none">
          <ellipse cx="32" cy="50" rx="20" ry="5" fill="#F472B6" stroke="#FDE047" strokeWidth="1.2" />
          <path
            d="M16,49 L16,24 C16,13 48,13 48,24 L48,49 Z"
            fill="#FEF08A"
            fillOpacity="0.14"
            stroke="#FEF08A"
            strokeWidth="1.3"
          />
          <path d="M32,12 C24,6 18,12 26,15 C32,14 38,15 38,15 C46,12 40,6 32,12 Z" fill="#FDE047" stroke="#CA8A04" strokeWidth="0.8" />
          <circle cx="32" cy="26" r="6.5" fill="#FACC15" stroke="#FEF08A" strokeWidth="1" />
          <line x1="32" y1="32" x2="32" y2="46" stroke="#FACC15" strokeWidth="2" />
        </svg>
      );

    case 'heartbeat':
      return (
        <svg className={dim} viewBox="10 9 44 42" fill="none">
          <path
            d="M32,48 C32,48 11,34 14,20 C16,11 26,11 32,19 C38,11 48,11 50,20 C53,34 32,48 32,48 Z"
            fill="#F472B6"
            stroke="#FFFFFF"
            strokeWidth="2"
          />
          <text
            x="32"
            y="32"
            textAnchor="middle"
            fill="#FDE047"
            stroke="#BE185D"
            strokeWidth="0.8"
            fontSize="11"
            fontWeight="900"
          >
            Love
          </text>
        </svg>
      );

    case 'send-love':
      return (
        <svg className={dim} viewBox="10 10 46 40" fill="none">
          <g transform="rotate(-22 32 30)">
            <rect x="16" y="18" width="32" height="18" rx="7" fill="#F472B6" stroke="#FBCFE8" strokeWidth="1.2" />
            <ellipse cx="48" cy="27" rx="4" ry="9" fill="#DB2777" stroke="#FBCFE8" strokeWidth="1" />
          </g>
          <circle cx="24" cy="39" r="9" fill="#FBCFE8" stroke="#EC4899" strokeWidth="1.5" />
          <circle cx="40" cy="40" r="6" fill="#F9A8D4" stroke="#DB2777" strokeWidth="1.2" />
        </svg>
      );

    case 'rose-fountain':
      return (
        <svg className={dim} viewBox="8 9 48 48" fill="none">
          <ellipse cx="32" cy="49" rx="22" ry="6" fill="#38BDF8" stroke="#F472B6" strokeWidth="1.5" />
          <ellipse cx="32" cy="35" rx="16" ry="4.5" fill="#F472B6" stroke="#FDE047" strokeWidth="1.2" />
          <ellipse cx="32" cy="21" rx="10" ry="3.5" fill="#FB7185" stroke="#FEF08A" strokeWidth="1" />
          <rect x="29" y="21" width="6" height="27" fill="#FDE047" />
          <circle cx="32" cy="15" r="4" fill="#F43F5E" stroke="#FDE047" strokeWidth="1" />
        </svg>
      );

    case 'eaglet':
      return (
        <svg className={dim} viewBox="6 10 52 40" fill="none">
          <path d="M8,20 Q18,12 24,28 Q14,34 8,20 Z" fill="#92400E" stroke="#FDE68A" strokeWidth="0.8" />
          <path d="M56,20 Q46,12 40,28 Q50,34 56,20 Z" fill="#92400E" stroke="#FDE68A" strokeWidth="0.8" />
          <ellipse cx="32" cy="36" rx="10" ry="12" fill="#FEF3C7" stroke="#92400E" strokeWidth="1.2" />
          <circle cx="32" cy="22" r="10" fill="#B45309" stroke="#FDE68A" strokeWidth="1" />
          <circle cx="28.5" cy="21" r="2.8" fill="#1E293B" stroke="#FFFFFF" strokeWidth="0.8" />
          <circle cx="35.5" cy="21" r="2.8" fill="#1E293B" stroke="#FFFFFF" strokeWidth="0.8" />
          <polygon points="32,23 29,27 35,27" fill="#FACC15" />
        </svg>
      );

    case 'sword-of-victory':
      return (
        <svg className={dim} viewBox="10 8 46 46" fill="none">
          <line x1="14" y1="12" x2="46" y2="44" stroke="#38BDF8" strokeWidth="5" strokeLinecap="round" />
          <line x1="14" y1="12" x2="46" y2="44" stroke="#E0F2FE" strokeWidth="2" strokeLinecap="round" />
          <path d="M36,46 L50,32" stroke="#FACC15" strokeWidth="3.5" strokeLinecap="round" />
          <line x1="43" y1="41" x2="52" y2="50" stroke="#D97706" strokeWidth="4" strokeLinecap="round" />
        </svg>
      );

    case 'dragon-treasure':
      return (
        <svg className={dim} viewBox="8 9 48 46" fill="none">
          <ellipse cx="32" cy="48" rx="20" ry="6" fill="#FACC15" stroke="#B45309" strokeWidth="1" />
          <path d="M10,20 Q22,10 28,26 Q16,32 10,20 Z" fill="#EF4444" stroke="#FCA5A5" strokeWidth="0.8" />
          <path d="M54,20 Q42,10 36,26 Q48,32 54,20 Z" fill="#EF4444" stroke="#FCA5A5" strokeWidth="0.8" />
          <path d="M26,44 L32,16 L38,44 Z" fill="#DC2626" stroke="#FDE047" strokeWidth="1" />
          <circle cx="32" cy="15" r="4.5" fill="#EF4444" stroke="#FDE047" strokeWidth="1" />
        </svg>
      );

    case 'thundering-eagle':
      return (
        <svg className={dim} viewBox="6 8 52 40" fill="none">
          <path d="M8,16 Q24,8 30,26 Q16,32 8,16 Z" fill="#1D4ED8" stroke="#93C5FD" strokeWidth="1" />
          <path d="M56,16 Q40,8 34,26 Q48,32 56,16 Z" fill="#1E40AF" stroke="#93C5FD" strokeWidth="1" />
          <polygon points="32,14 24,38 32,46 40,38" fill="#2563EB" stroke="#FACC15" strokeWidth="1.2" />
          <circle cx="32" cy="20" r="4" fill="#FDE047" />
        </svg>
      );

    case 'eagle-throne':
      return (
        <svg className={dim} viewBox="14 8 36 44" fill="none">
          <polygon points="18,48 22,16 32,10 42,16 46,48" fill="#991B1B" stroke="#FACC15" strokeWidth="1.5" />
          <circle cx="32" cy="22" r="5" fill="#FDE68A" stroke="#B45309" strokeWidth="1" />
          <path d="M23,38 L32,27 L41,38 L38,48 L26,48 Z" fill="#1F2937" stroke="#FACC15" strokeWidth="1" />
        </svg>
      );

    case 'golden-wing-overlord':
      return (
        <svg className={dim} viewBox="4 8 56 42" fill="none">
          <path d="M6,16 Q22,6 28,26 Q14,32 6,16 Z" fill="#FACC15" stroke="#FEF08A" strokeWidth="1" />
          <path d="M58,16 Q42,6 36,26 Q50,32 58,16 Z" fill="#FACC15" stroke="#FEF08A" strokeWidth="1" />
          <polygon points="32,12 22,28 26,48 38,48 42,28" fill="#CA8A04" stroke="#FEF08A" strokeWidth="1.3" />
          <circle cx="32" cy="18" r="4.5" fill="#FEF08A" stroke="#78350F" strokeWidth="1" />
        </svg>
      );

    case 'stellar-amethyst':
      return (
        <svg className={dim} viewBox="8 11 48 40" fill="none">
          <circle cx="32" cy="27" r="14" fill="#9333EA" stroke="#E9D5FF" strokeWidth="1.2" />
          <ellipse cx="32" cy="27" rx="22" ry="7" transform="rotate(-22 32 27)" stroke="#FDE047" strokeWidth="1.5" fill="none" />
          <polygon points="24,48 40,48 36,41 28,41" fill="#D97706" stroke="#FEF08A" strokeWidth="1" />
        </svg>
      );

    case 'ruby-gilded-drum':
      return (
        <svg className={dim} viewBox="14 15 36 32" fill="none">
          <ellipse cx="32" cy="32" rx="16" ry="13" fill="#D97706" stroke="#FEF08A" strokeWidth="1.4" />
          <ellipse cx="32" cy="23" rx="15" ry="5.5" fill="#FDE68A" stroke="#B45309" strokeWidth="1.2" />
          <circle cx="26" cy="34" r="2.2" fill="#EF4444" />
          <circle cx="32" cy="35" r="2.2" fill="#EF4444" />
          <circle cx="38" cy="34" r="2.2" fill="#EF4444" />
        </svg>
      );

    case 'stellar-armada':
      return (
        <svg className={dim} viewBox="14 12 36 34" fill="none">
          <polygon points="16,36 46,20 40,38 22,42" fill="#94A3B8" stroke="#E2E8F0" strokeWidth="1" />
          <polygon points="16,22 34,14 30,24" fill="#64748B" stroke="#BAE6FD" strokeWidth="0.8" />
          <circle cx="38" cy="26" r="3" fill="#FDE047" />
        </svg>
      );

    case 'sapphire-dome':
      return (
        <svg className={dim} viewBox="14 10 36 38" fill="none">
          <ellipse cx="32" cy="18" rx="16" ry="6" fill="#FACC15" stroke="#FEF08A" strokeWidth="1" />
          <path d="M22,46 C22,36 42,36 42,46 Z" fill="#F8FAFC" stroke="#BAE6FD" strokeWidth="1" />
          <line x1="26" y1="24" x2="26" y2="36" stroke="#FEF08A" strokeWidth="1" />
          <line x1="32" y1="24" x2="32" y2="34" stroke="#FEF08A" strokeWidth="1.2" />
          <line x1="38" y1="24" x2="38" y2="36" stroke="#FEF08A" strokeWidth="1" />
        </svg>
      );

    case 'blazing-phoenix':
      return (
        <svg className={dim} viewBox="10 10 44 40" fill="none">
          <path d="M12,22 Q24,10 30,28 Q18,34 12,22 Z" fill="#F97316" stroke="#FDE047" strokeWidth="0.9" />
          <path d="M52,22 Q40,10 34,28 Q46,34 52,22 Z" fill="#F97316" stroke="#FDE047" strokeWidth="0.9" />
          <path d="M32,14 L27,32 L32,48 L37,32 Z" fill="#FACC15" />
        </svg>
      );

    case 'obsidian-dragon':
    default:
      return (
        <svg className={dim} viewBox="14 12 36 36" fill="none">
          <path
            d="M20,44 C16,32 28,26 26,16 C34,14 44,22 38,32 C44,36 44,46 32,46 Z"
            fill="#1C1917"
            stroke="#FACC15"
            strokeWidth="1.4"
          />
          <circle cx="22" cy="34" r="3.5" fill="#FEF08A" />
        </svg>
      );
  }
};

/**
 * Corner Badge on Gift Cards
 * Matches the Orange-Gold Rebate Coin Wing Tag in the top-right corner of every Rebate gift in the 3 screenshots
 */
const GiftCornerBadge: React.FC<{ badgeType?: GiftItemData['badgeType'] }> = ({ badgeType }) => {
  if (!badgeType || badgeType === 'none') return null;

  if (badgeType === 'vip3') {
    return (
      <div className="absolute top-1 right-1 z-20 px-1.5 py-[1px] rounded-bl-md rounded-tr-md bg-gradient-to-r from-[#10B981] to-[#059669] border border-[#A7F3D0]/60 text-[8.5px] font-black italic text-white leading-tight shadow">
        VIP3
      </div>
    );
  }

  if (badgeType === 'star-blue') {
    return (
      <div className="absolute top-1 right-1.5 z-20 w-[15px] h-[15px] rounded-[4px] bg-gradient-to-b from-[#818CF8] to-[#4F46E5] border border-white/40 flex items-center justify-center shadow">
        <svg className="w-[9px] h-[9px]" viewBox="0 0 24 24" fill="#FFFFFF">
          <polygon points="12,2 15,9 22,9.5 16.5,14 18.5,21 12,17 5.5,21 7.5,14 2,9.5 9,9" />
        </svg>
      </div>
    );
  }

  // Default 'rebate-coin': Golden-Orange pill tag with Coin + Rebate Wing/Arrow mark (Matches Screenshots 1, 2, 3)
  return (
    <div className="absolute top-[3px] right-[4px] z-20 h-[12px] px-[3px] rounded-tr-[5px] rounded-bl-[5px] rounded-tl-[2px] rounded-br-[2px] bg-gradient-to-r from-[#F59E0B] via-[#EA580C] to-[#D97706] border border-[#FDE047]/80 flex items-center gap-[1px]">
      <GoldStarCoinIcon size={8} />
      <svg width="6" height="6" viewBox="0 0 8 8" fill="none">
        <path
          d="M1,6 C3,6 5.5,4.5 6.5,1.5 M4,1.5 L6.5,1.5 L6.8,4"
          stroke="#FEF08A"
          strokeWidth="1.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
};

/**
 * 2-Column Wide Event Banner Card at Top-Left of Events Tab
 */
const EventLeftWideBanner: React.FC<{
  subTabId: EventSubTabConfig['id'];
  onClick: () => void;
}> = ({ subTabId, onClick }) => {
  if (subTabId === 'holy-flame') {
    return (
      <button
        type="button"
        onClick={onClick}
        className="col-span-2 h-[92px] rounded-[8px] relative overflow-hidden border border-[#F59E0B]/80 flex flex-col items-center justify-end p-1.5 text-center shadow-lg active:scale-95 transition-transform"
        style={{
          background:
            'radial-gradient(circle at 50% 30%, #7E22CE 0%, #92400E 52%, #1E1B4B 100%)',
        }}
      >
        <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 160 88" fill="none">
          <circle cx="24" cy="24" r="12" fill="#38BDF8" fillOpacity="0.65" />
          <circle cx="136" cy="26" r="12" fill="#A855F7" fillOpacity="0.65" />
          <polygon points="80,8 60,28 68,48 92,48 100,28" fill="#FACC15" stroke="#FEF08A" strokeWidth="1.2" />
          <circle cx="73" cy="26" r="2.5" fill="#FEF08A" />
          <circle cx="87" cy="26" r="2.5" fill="#FEF08A" />
          <circle cx="80" cy="44" r="4.5" fill="#A855F7" stroke="#FDE047" strokeWidth="1.2" />
        </svg>
        <div
          className="relative z-10 text-[11px] font-black italic text-[#FDE047] leading-tight"
          style={{ textShadow: '0 1.5px 0 #451A03, 0 2px 4px #000' }}
        >
          Holy Flame Trial:
        </div>
        <div
          className="relative z-10 text-[11px] font-black italic text-[#FEF08A] leading-tight"
          style={{ textShadow: '0 1.5px 0 #451A03, 0 2px 4px #000' }}
        >
          Family Awakening
        </div>
      </button>
    );
  }

  if (subTabId === 'sky-overlord') {
    return (
      <button
        type="button"
        onClick={onClick}
        className="col-span-2 h-[92px] rounded-[8px] relative overflow-hidden border border-[#F59E0B]/80 flex flex-col items-center justify-end p-2 text-center shadow-lg active:scale-95 transition-transform"
        style={{
          background:
            'radial-gradient(circle at 50% 30%, #B45309 0%, #451A03 65%, #1C0A00 100%)',
        }}
      >
        <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 160 88" fill="none">
          <path d="M8,14 Q45,4 62,38 Q28,46 8,14 Z" fill="#D97706" stroke="#FDE047" strokeWidth="1" />
          <path d="M152,14 Q115,4 98,38 Q132,46 152,14 Z" fill="#D97706" stroke="#FDE047" strokeWidth="1" />
          <circle cx="80" cy="30" r="18" fill="#FEF3C7" stroke="#F59E0B" strokeWidth="1.5" />
          <circle cx="73" cy="28" r="2.8" fill="#F97316" />
          <circle cx="87" cy="28" r="2.8" fill="#F97316" />
          <polygon points="80,30 74,40 86,40" fill="#FACC15" />
          <rect x="18" y="54" width="124" height="22" rx="6" fill="#451A03" stroke="#FDE047" strokeWidth="1.5" />
        </svg>
        <div
          className="relative z-10 text-[12.5px] font-black italic text-[#FDE047] tracking-wide mb-0.5"
          style={{ textShadow: '0 1.5px 0 #451A03, 0 2px 4px #000' }}
        >
          Sky Overlord
        </div>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className="col-span-2 h-[92px] rounded-[8px] relative overflow-hidden border border-[#F472B6]/80 flex flex-col items-center justify-end p-1.5 text-center shadow-lg active:scale-95 transition-transform"
      style={{
        background:
          'linear-gradient(135deg, #9333EA 0%, #EC4899 50%, #F472B6 100%)',
      }}
    >
      <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 160 88" fill="none">
        <path d="M6,22 Q28,8 40,34 Q20,48 6,22 Z" fill="#FFF1F2" fillOpacity="0.85" />
        <path d="M154,22 Q132,8 120,34 Q140,48 154,22 Z" fill="#FFF1F2" fillOpacity="0.85" />
        <circle cx="58" cy="34" r="18" fill="#FCE7F3" stroke="#FACC15" strokeWidth="2.5" />
        <circle cx="102" cy="34" r="18" fill="#FCE7F3" stroke="#FACC15" strokeWidth="2.5" />
        <circle cx="58" cy="32" r="9" fill="#FDBA74" />
        <circle cx="102" cy="32" r="9" fill="#FDE047" />
      </svg>
      <div className="relative z-10 text-[14px] font-black text-white tracking-tight drop-shadow-[0_2px_4px_rgba(190,24,93,0.95)]">
        PopoParty CP
      </div>
    </button>
  );
};

interface CanvasSparkleParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vRot: number;
  scale: number;
  life: number;
  maxLife: number;
  variant: 'coin' | 'sparkle' | 'glow';
}

interface GiftPanelParticleCanvasHandle {
  spawnTrail: (x: number, y: number, vx: number, vy: number, count?: number) => void;
  spawnSelectionBurst: (rapid?: boolean) => void;
}

const GiftPanelParticleCanvas = forwardRef<
  GiftPanelParticleCanvasHandle,
  {
    sheetRef: React.RefObject<HTMLDivElement | null>;
    selectedCardRef: React.RefObject<HTMLButtonElement | null>;
    isRapidComboActive: boolean;
    selectedGiftId: string;
  }
>(({ sheetRef, selectedCardRef, isRapidComboActive, selectedGiftId }, ref) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<CanvasSparkleParticle[]>([]);
  const rafIdRef = useRef<number | null>(null);
  const lastFrameMsRef = useRef<number>(0);
  const lastAmbientAtRef = useRef<number>(0);
  const rapidRef = useRef<boolean>(isRapidComboActive);
  rapidRef.current = isRapidComboActive;

  const drawCanvasParticle = (ctx: CanvasRenderingContext2D, p: CanvasSparkleParticle, alpha: number) => {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(p.x, p.y);
    if (p.variant === 'glow') {
      const r = 13 * p.scale;
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
      g.addColorStop(0, 'rgba(255, 251, 235, 0.92)');
      g.addColorStop(0.45, 'rgba(253, 224, 71, 0.55)');
      g.addColorStop(1, 'rgba(245, 158, 11, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.variant === 'coin') {
      ctx.rotate(p.rot);
      const r = 6 * p.scale;
      const g = ctx.createRadialGradient(-r * 0.25, -r * 0.25, 0.5, 0, 0, r);
      g.addColorStop(0, '#FFFBEB');
      g.addColorStop(0.5, '#FACC15');
      g.addColorStop(1, '#CA8A04');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = 0.8;
      ctx.stroke();
    } else {
      ctx.rotate(p.rot);
      const outer = 6.5 * p.scale;
      const inner = outer * 0.28;
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      for (let i = 0; i < 4; i++) {
        const a1 = (i * Math.PI) / 2;
        const a2 = a1 + Math.PI / 4;
        if (i === 0) ctx.moveTo(Math.cos(a1) * outer, Math.sin(a1) * outer);
        else ctx.lineTo(Math.cos(a1) * outer, Math.sin(a1) * outer);
        ctx.lineTo(Math.cos(a2) * inner, Math.sin(a2) * inner);
      }
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  };

  const ensureRunning = () => {
    if (rafIdRef.current !== null) return;
    let lastTime = performance.now();

    const tick = (now: number) => {
      if (!shouldRenderFrame60Fps(lastFrameMsRef.current, now)) {
        if (particlesRef.current.length > 0 || selectedCardRef.current) {
          rafIdRef.current = window.requestAnimationFrame(tick);
        } else {
          rafIdRef.current = null;
        }
        return;
      }
      lastFrameMsRef.current = now;

      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const canvas = canvasRef.current;
      const sheet = sheetRef.current;
      if (!canvas || !sheet) {
        rafIdRef.current = null;
        return;
      }

      const w = sheet.clientWidth;
      const h = sheet.clientHeight;
      if (w <= 0 || h <= 0) {
        rafIdRef.current = null;
        return;
      }

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        rafIdRef.current = null;
        return;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      // Gentle throttled ambient sparkle around selected gift card (every ~210ms)
      const ambientInterval = rapidRef.current ? 110 : 240;
      if (selectedCardRef.current && now - lastAmbientAtRef.current >= ambientInterval) {
        lastAmbientAtRef.current = now;
        const sRect = sheet.getBoundingClientRect();
        const cRect = selectedCardRef.current.getBoundingClientRect();
        if (cRect.width > 0) {
          const cx = cRect.left - sRect.left + cRect.width * 0.5;
          const cy = cRect.top - sRect.top + cRect.height * 0.44;
          const angle = Math.random() * Math.PI * 2;
          const speed = rapidRef.current ? 46 + Math.random() * 28 : 28 + Math.random() * 20;
          particlesRef.current.push({
            x: cx + (Math.random() - 0.5) * 14,
            y: cy + (Math.random() - 0.5) * 12,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 8,
            rot: Math.random() * Math.PI * 2,
            vRot: (Math.random() - 0.5) * 5.2,
            scale: rapidRef.current ? 1.05 : 0.82,
            life: 0,
            maxLife: rapidRef.current ? 0.46 : 0.68,
            variant: Math.random() < 0.35 ? 'coin' : 'sparkle',
          });
        }
      }

      const list = particlesRef.current;
      let writeIdx = 0;
      for (let i = 0; i < list.length; i++) {
        const p = list[i];
        p.life += dt;
        if (p.life >= p.maxLife) continue;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.95;
        p.vy *= 0.95;
        p.rot += p.vRot * dt;

        const progress = p.life / p.maxLife;
        const alpha = progress < 0.2 ? progress / 0.2 : Math.max(0, 1 - (progress - 0.2) / 0.8);
        const s = p.scale * (progress < 0.3 ? 0.5 + (progress / 0.3) * 0.65 : 1.15 - progress * 0.85);
        drawCanvasParticle(ctx, { ...p, scale: s }, alpha);
        list[writeIdx++] = p;
      }
      list.length = writeIdx;

      if (list.length > 0 || selectedCardRef.current) {
        rafIdRef.current = window.requestAnimationFrame(tick);
      } else {
        rafIdRef.current = null;
      }
    };

    rafIdRef.current = window.requestAnimationFrame(tick);
  };

  useImperativeHandle(ref, () => ({
    spawnTrail: (x, y, vx, vy, count = 2) => {
      const list = particlesRef.current;
      if (list.length > 72) {
        list.splice(0, list.length - 56);
      }
      list.push({
        x,
        y,
        vx: 0,
        vy: 0,
        rot: 0,
        vRot: 0,
        scale: 1,
        life: 0,
        maxLife: 0.32,
        variant: 'glow',
      });
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 28 + Math.random() * 44;
        list.push({
          x: x + (Math.random() - 0.5) * 10,
          y: y + (Math.random() - 0.5) * 10,
          vx: Math.cos(angle) * speed - vx * 0.9,
          vy: Math.sin(angle) * speed - 26 - Math.abs(vy) * 0.6,
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 7,
          scale: 0.85 + Math.random() * 0.35,
          life: 0,
          maxLife: 0.45 + Math.random() * 0.16,
          variant: i % 2 === 0 ? 'coin' : 'sparkle',
        });
      }
      ensureRunning();
    },
    spawnSelectionBurst: (rapid = false) => {
      const sheet = sheetRef.current;
      const card = selectedCardRef.current;
      if (!sheet || !card) return;
      const sRect = sheet.getBoundingClientRect();
      const cRect = card.getBoundingClientRect();
      const cx = cRect.left - sRect.left + cRect.width * 0.5;
      const cy = cRect.top - sRect.top + cRect.height * 0.44;
      const list = particlesRef.current;
      const total = rapid ? 10 : 7;
      for (let i = 0; i < total; i++) {
        const angle = (Math.PI * 2 * i) / total + Math.random() * 0.25;
        const speed = rapid ? 68 + Math.random() * 34 : 52 + Math.random() * 24;
        list.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 8,
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 8,
          scale: rapid ? 1.15 : 0.95,
          life: 0,
          maxLife: rapid ? 0.44 : 0.52,
          variant: i % 2 === 0 ? 'coin' : 'sparkle',
        });
      }
      ensureRunning();
    },
  }));

  useEffect(() => {
    ensureRunning();
    return () => {
      if (rafIdRef.current !== null) {
        window.cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
    };
  }, [selectedGiftId]);

  useEffect(() => {
    return () => {
      particlesRef.current = [];
      if (canvasRef.current) {
        canvasRef.current.width = 0;
        canvasRef.current.height = 0;
      }
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="absolute inset-0 w-full h-full pointer-events-none z-50"
      style={{
        transform: 'translate3d(0, 0, 0)',
        backfaceVisibility: 'hidden',
        willChange: 'transform',
      }}
    />
  );
});

export const SelectedGiftGoldenSparkleEmitter: React.FC<{
  burstKey: number;
  isRapidComboActive?: boolean;
}> = () => null;

export const RoomGiftPanel: React.FC<RoomGiftPanelProps> = ({
  isOpen,
  onClose,
  userCoins,
  onAddCoins,
  onSendGiftItem,
  seatedUsers,
  selectedRecipientSeats,
  onChangeSelectedRecipientSeats,
  recipientAvatar = ASSETS.CHARM_GIRL_AVATAR,
  recipientName = '👑 Z O Y A 🕊️',
  senderAvatar = ASSETS.SEAT3_BOY_AVATAR,
  senderName = '🦋 A YAN 🕊️',
  activeCombo,
  onTriggerComboHit,
  onSetComboHoldActive,
}) => {
  const [mainTab, setMainTab] = useState<'frequently' | 'gift' | 'Events' | 'rebate' | 'CP' | 'Country'>('gift');
  const [eventSubTab, setEventSubTab] = useState<'holy-flame' | 'sky-overlord' | 'cprank' | 'local-gift'>('cprank');
  const [rebatePage, setRebatePage] = useState<number>(0); // 0, 1, 2
  const [selectedGift, setSelectedGift] = useState<GiftItemData>(UAE_NATIONAL_DAY_GIFTS[0]);
  const [quantity, setQuantity] = useState<number>(1);
  const [showQtyMenu, setShowQtyMenu] = useState<boolean>(false);
  const [internalSelectedSeats, setInternalSelectedSeats] = useState<number[]>([1]);
  const canFireTap = useTapCooldownGuard(60);
  const [selectionSparkleKey, setSelectionSparkleKey] = useState<number>(1);
  const [isHoldingCombo, setIsHoldingCombo] = useState<boolean>(false);

  const touchStartXRef = useRef<number | null>(null);
  const giftSheetRef = useRef<HTMLDivElement | null>(null);
  const selectedGiftCardRef = useRef<HTMLButtonElement | null>(null);
  const particleCanvasRef = useRef<GiftPanelParticleCanvasHandle | null>(null);
  const lastTrailSpawnTimeRef = useRef<number>(0);
  const lastTouchPointRef = useRef<{ x: number; y: number } | null>(null);
  const isPointerDownRef = useRef<boolean>(false);
  const holdDelayTimerRef = useRef<number | null>(null);
  const holdRafRef = useRef<number | null>(null);
  const didEnterHoldModeRef = useRef<boolean>(false);
  const holdTickCountRef = useRef<number>(1);

  const allSeatedUsers: SeatedMicUser[] =
    seatedUsers !== undefined
      ? seatedUsers
      : [
          {
            seatNumber: 1,
            seatLabel: 'Host',
            name: recipientName,
            avatar: recipientAvatar,
            isHost: true,
            isSelf: false,
          },
          {
            seatNumber: 3,
            seatLabel: 'No.3',
            name: senderName,
            avatar: senderAvatar,
            isHost: false,
            isSelf: true,
          },
        ];

  const occupiedSeatNumbers = allSeatedUsers.map((u) => u.seatNumber);
  const occupiedSeatSet = new Set(occupiedSeatNumbers);

  const rawSelectedSeats =
    selectedRecipientSeats && selectedRecipientSeats.length > 0
      ? selectedRecipientSeats
      : internalSelectedSeats;

  const filteredSelectedSeats = rawSelectedSeats.filter((s) => occupiedSeatSet.has(s));
  const activeSelectedSeats =
    filteredSelectedSeats.length > 0
      ? filteredSelectedSeats
      : occupiedSeatNumbers.length > 0
      ? [occupiedSeatNumbers[0]]
      : [];

  const updateSelectedSeats = (nextSeats: number[]) => {
    const cleanOccupied = nextSeats.filter((s) => occupiedSeatSet.has(s));
    const validNext =
      cleanOccupied.length > 0 ? cleanOccupied : occupiedSeatNumbers;
    setInternalSelectedSeats(validNext);
    onChangeSelectedRecipientSeats?.(validNext);
  };

  const isAllSelected =
    allSeatedUsers.length > 0 &&
    allSeatedUsers.every((u) => activeSelectedSeats.includes(u.seatNumber));

  const stopComboPressHold = () => {
    if (holdDelayTimerRef.current) {
      window.clearTimeout(holdDelayTimerRef.current);
      holdDelayTimerRef.current = null;
    }
    if (holdRafRef.current !== null) {
      window.cancelAnimationFrame(holdRafRef.current);
      holdRafRef.current = null;
    }
    setIsHoldingCombo(false);
    onSetComboHoldActive?.(false);
  };

  useEffect(() => {
    return () => {
      stopComboPressHold();
    };
  }, []);

  useEffect(() => {
    if (!isOpen) {
      stopComboPressHold();
    }
  }, [isOpen]);

  useEffect(() => {
    particleCanvasRef.current?.spawnSelectionBurst(Boolean(activeCombo));
  }, [selectionSparkleKey]);

  useEffect(() => {
    if (!isHoldingCombo) return;
    const handleGlobalRelease = () => {
      stopComboPressHold();
    };
    window.addEventListener('pointerup', handleGlobalRelease);
    window.addEventListener('pointercancel', handleGlobalRelease);
    window.addEventListener('touchend', handleGlobalRelease);
    return () => {
      window.removeEventListener('pointerup', handleGlobalRelease);
      window.removeEventListener('pointercancel', handleGlobalRelease);
      window.removeEventListener('touchend', handleGlobalRelease);
    };
  }, [isHoldingCombo]);

  if (!isOpen) return null;

  const currentEventConfig = EVENT_SUBTABS[eventSubTab];
  const currentRebateItems =
    mainTab === 'gift' || mainTab === 'frequently' || mainTab === 'Country'
      ? UAE_NATIONAL_DAY_GIFTS
      : mainTab === 'CP'
      ? [
          ...EVENT_SUBTABS.cprank.topRightGifts,
          ...EVENT_SUBTABS.cprank.bottomRowGifts,
          REBATE_PAGES[0][3],
          REBATE_PAGES[0][2],
        ]
      : REBATE_PAGES[rebatePage] || REBATE_PAGES[0];

  const allVisibleGifts: GiftItemData[] =
    mainTab === 'Events'
      ? [...currentEventConfig.topRightGifts, ...currentEventConfig.bottomRowGifts]
      : currentRebateItems;

  const spawnCoinTrailAt = (localX: number, localY: number, velocityX = 0, velocityY = 0, count = 2) => {
    particleCanvasRef.current?.spawnTrail(localX, localY, velocityX, velocityY, count);
  };

  const spawnCoinBurstFromSelectedGift = () => {
    particleCanvasRef.current?.spawnSelectionBurst(Boolean(activeCombo));
  };

  const handleTouchOrPointerFollow = (clientX: number, clientY: number, forceBurst = false) => {
    const sheetEl = giftSheetRef.current;
    if (!sheetEl) return;

    const now = performance.now();
    if (!forceBurst && now - lastTrailSpawnTimeRef.current < 16) {
      return;
    }
    lastTrailSpawnTimeRef.current = now;

    const rect = sheetEl.getBoundingClientRect();
    const localX = clientX - rect.left;
    const localY = clientY - rect.top;

    if (localX < 0 || localY < 0 || localX > rect.width || localY > rect.height) {
      return;
    }

    const prevPt = lastTouchPointRef.current;
    const vx = prevPt ? localX - prevPt.x : 0;
    const vy = prevPt ? localY - prevPt.y : 0;
    lastTouchPointRef.current = { x: localX, y: localY };

    spawnCoinTrailAt(localX, localY, vx, vy, forceBurst ? 4 : 2);

    if (typeof document !== 'undefined' && document.elementFromPoint) {
      const hitEl = document.elementFromPoint(clientX, clientY);
      const giftCardBtn = hitEl?.closest?.('[data-gift-id]') as HTMLElement | null;
      const hitGiftId = giftCardBtn?.getAttribute('data-gift-id');
      if (hitGiftId && hitGiftId !== selectedGift.id) {
        const matchedGift = allVisibleGifts.find((g) => g.id === hitGiftId);
        if (matchedGift) {
          playUIClick('nav');
          setSelectedGift(matchedGift);
          setSelectionSparkleKey((prev) => prev + 1);
        }
      }
    }
  };

  const handleMainTabChange = (tab: typeof mainTab) => {
    if (!canFireTap('gift-tab', 120)) return;
    playUIClick('nav');
    setMainTab(tab);
    setSelectionSparkleKey((prev) => prev + 1);
    if (tab === 'rebate') {
      setSelectedGift((REBATE_PAGES[rebatePage] || REBATE_PAGES[0])[0]);
    } else if (tab === 'gift' || tab === 'frequently' || tab === 'Country') {
      setSelectedGift(UAE_NATIONAL_DAY_GIFTS[0]);
    } else if (tab === 'Events') {
      setSelectedGift(EVENT_SUBTABS[eventSubTab].topRightGifts[0]);
    }
  };

  const handleEventSubTabChange = (sub: typeof eventSubTab) => {
    if (!canFireTap('gift-subtab', 120)) return;
    playUIClick('nav');
    setEventSubTab(sub);
    setSelectionSparkleKey((prev) => prev + 1);
    setSelectedGift(EVENT_SUBTABS[sub].topRightGifts[0]);
  };

  const handleGridTouchStart = (e: React.TouchEvent) => {
    touchStartXRef.current = e.touches[0].clientX;
    handleTouchOrPointerFollow(e.touches[0].clientX, e.touches[0].clientY, true);
  };

  const handleGridTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length > 0) {
      handleTouchOrPointerFollow(e.touches[0].clientX, e.touches[0].clientY, false);
    }
  };

  const handleGridTouchEnd = (e: React.TouchEvent) => {
    lastTouchPointRef.current = null;
    if (touchStartXRef.current === null) return;
    const dx = e.changedTouches[0].clientX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (Math.abs(dx) > 42 && mainTab === 'rebate') {
      if (dx < 0) {
        const nextPage = (rebatePage + 1) % REBATE_PAGES.length;
        setRebatePage(nextPage);
        setSelectedGift(REBATE_PAGES[nextPage][0]);
      } else {
        const prevPage = (rebatePage - 1 + REBATE_PAGES.length) % REBATE_PAGES.length;
        setRebatePage(prevPage);
        setSelectedGift(REBATE_PAGES[prevPage][0]);
      }
      setSelectionSparkleKey((prev) => prev + 1);
    }
  };

  const startComboPressHold = (giftForHold?: GiftItemData, fireImmediately = false) => {
    stopComboPressHold();
    didEnterHoldModeRef.current = false;
    const targetGift = giftForHold || selectedGift;

    if (fireImmediately) {
      const nextCount =
        activeCombo && activeCombo.gift.id === targetGift.id ? activeCombo.count + 1 : 1;
      playComboHitSound(nextCount, targetGift.id);
      if (!activeCombo || activeCombo.gift.id !== targetGift.id) {
        setSelectedGift(targetGift);
        onSendGiftItem(targetGift, quantity, 1, activeSelectedSeats);
      } else {
        onTriggerComboHit(1, false);
      }
    }

    holdDelayTimerRef.current = window.setTimeout(() => {
      didEnterHoldModeRef.current = true;
      setIsHoldingCombo(true);
      onSetComboHoldActive?.(true);

      holdTickCountRef.current = activeCombo ? activeCombo.count + 1 : 1;
      if (!fireImmediately) {
        playComboHitSound(holdTickCountRef.current, targetGift.id);
        if (!activeCombo || activeCombo.gift.id !== targetGift.id) {
          setSelectedGift(targetGift);
          onSendGiftItem(targetGift, quantity, 1, activeSelectedSeats);
        } else {
          onTriggerComboHit(1, false);
        }
      }

      let lastHoldFrameMs = 0;
      let nextFireAt = performance.now() + 145;
      const runHoldCadence = (now: number) => {
        if (holdRafRef.current === null) return;
        if (shouldRenderFrame60Fps(lastHoldFrameMs, now)) {
          lastHoldFrameMs = now;
          if (now >= nextFireAt) {
            nextFireAt = now + 145;
            holdTickCountRef.current += 1;
            playComboHitSound(holdTickCountRef.current, targetGift.id);
            onTriggerComboHit(1, false);
          }
        }
        holdRafRef.current = window.requestAnimationFrame(runHoldCadence);
      };
      holdRafRef.current = window.requestAnimationFrame(runHoldCadence);
    }, 190);
  };

  const endComboPressHold = (onQuickTap?: () => void) => {
    const wasHolding = didEnterHoldModeRef.current;
    stopComboPressHold();
    if (!wasHolding && onQuickTap) {
      onQuickTap();
    }
  };

  const renderGiftCard = (gift: GiftItemData) => {
    const isSelected = selectedGift.id === gift.id;
    const isRapidComboActive = Boolean(activeCombo && activeCombo.gift.id === gift.id);

    return (
      <button
        key={gift.id}
        ref={isSelected ? selectedGiftCardRef : null}
        data-gift-id={gift.id}
        type="button"
        onPointerDown={(e) => {
          e.stopPropagation();
          startComboPressHold(gift);
        }}
        onPointerUp={(e) => {
          e.stopPropagation();
          endComboPressHold(() => {
            const nextCount =
              activeCombo && activeCombo.gift.id === gift.id ? activeCombo.count + 1 : 1;
            playComboHitSound(nextCount, gift.id);
            setSelectedGift(gift);
            setSelectionSparkleKey((prev) => prev + 1);
            handleTouchOrPointerFollow(e.clientX, e.clientY, true);
            onSendGiftItem(gift, quantity, 1, activeSelectedSeats);
          });
        }}
        onPointerLeave={() => {
          if (isHoldingCombo || holdDelayTimerRef.current) {
            stopComboPressHold();
          }
        }}
        onPointerCancel={() => {
          stopComboPressHold();
        }}
        className={`h-[92px] rounded-[8px] relative flex flex-col items-center justify-between pt-[5px] pb-[4px] px-[2px] transition-colors select-none focus:outline-none ${
          isSelected
            ? 'bg-[#1C1C1E] border border-[#FDD835]'
            : 'bg-transparent border border-transparent'
        }`}
      >
        <GiftCornerBadge badgeType={gift.badgeType} />

        <div className="relative z-10 w-[54px] h-[54px] flex items-center justify-center shrink-0">
          <GiftArtworkRenderer giftId={gift.id} />
        </div>
        <div className="relative z-10 w-full text-center leading-none">
          <div className="text-[11px] leading-[13px] text-white/95 font-normal truncate px-0.5">
            {gift.name}
          </div>
          <div className="flex items-center justify-center gap-[3px] mt-[2px]">
            <span className="text-[10px] leading-[12px] text-[#8E8E93] tabular-nums font-normal">
              {gift.price}
            </span>
            <GoldStarCoinIcon size={10} />
          </div>
        </div>
      </button>
    );
  };

  if (activeCombo) {
    return (
      <>
        <div
          className="absolute inset-x-0 top-[292px] bottom-0 z-[72] bg-transparent"
          onClick={onClose}
        />

        <div
          className="absolute right-2.5 bottom-[max(8px,env(safe-area-inset-bottom))] z-[77] flex flex-col items-end gap-1.5 select-none"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Instant 1-Tap Multiplier Combo Chips (x5, x10, x100, x250) */}
          <div className="flex items-center gap-1">
            {[5, 10, 100, 250].map((mult) => (
              <button
                key={mult}
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  const previewNext = activeCombo.count < mult ? mult : activeCombo.count + mult;
                  playComboHitSound(previewNext, activeCombo.gift.id);
                  onTriggerComboHit(mult, false);
                }}
                className="h-[24px] px-2 rounded-full bg-black/90 border border-[#FDD835]/85 text-[#FDD835] text-[10.5px] font-black italic tracking-tight shadow-[0_3px_10px_rgba(0,0,0,0.85)] active:scale-90 transition-transform cursor-pointer whitespace-nowrap"
              >
                x{mult}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                playUIClick('close');
                onClose();
              }}
              aria-label="Close Gift and Combo"
              title="Close Gift & Stop Combo"
              className="w-[30px] h-[30px] rounded-full bg-black/85 border border-white/25 text-white/90 hover:text-white flex items-center justify-center shadow-lg active:scale-90 transition-transform focus:outline-none cursor-pointer"
            >
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none">
                <path
                  d="M6 6L18 18M18 6L6 18"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
              </svg>
            </button>

            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                startComboPressHold(activeCombo.gift, true);
              }}
              onPointerUp={(e) => {
                e.stopPropagation();
                stopComboPressHold();
              }}
              onPointerLeave={() => {
                if (isHoldingCombo || holdDelayTimerRef.current) {
                  stopComboPressHold();
                }
              }}
              onPointerCancel={() => {
                stopComboPressHold();
              }}
              style={
                isHoldingCombo
                  ? { animation: 'comboHoldPulseGrow 0.32s ease-in-out infinite' }
                  : undefined
              }
              className="relative h-[46px] pl-1.5 pr-3.5 rounded-full bg-gradient-to-r from-[#FACC15] via-[#F97316] to-[#EC4899] text-white border-[1.5px] border-[#FEF08A] shadow-[0_6px_20px_rgba(0,0,0,0.85),0_0_18px_rgba(250,204,21,0.9)] flex items-center gap-1.5 active:scale-95 transition-transform focus:outline-none select-none overflow-hidden cursor-pointer"
            >
              <div className="relative w-[36px] h-[36px] flex items-center justify-center shrink-0">
                <svg
                  className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none"
                  viewBox="0 0 40 40"
                >
                  <circle
                    cx="20"
                    cy="20"
                    r="18"
                    fill="none"
                    stroke="rgba(0,0,0,0.35)"
                    strokeWidth="2.8"
                  />
                  <circle
                    cx="20"
                    cy="20"
                    r="18"
                    fill="none"
                    stroke="#FEF08A"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeDasharray="113.1"
                    strokeDashoffset="0"
                  />
                </svg>
                <div className="w-[28px] h-[28px] rounded-full bg-black/45 flex items-center justify-center">
                  <div className="w-6 h-6 flex items-center justify-center">
                    <GiftArtworkRenderer giftId={activeCombo.gift.id} size="combo" />
                  </div>
                </div>
              </div>

              <div className="flex flex-col items-start justify-center leading-none">
                <span className="text-[12px] font-black tracking-tight text-white drop-shadow-[0_1.5px_2px_rgba(0,0,0,0.9)] tabular-nums">
                  {isHoldingCombo ? 'HOLDING 🔥' : `COMBO x${activeCombo.count}`}
                </span>
                <span className="text-[8.5px] font-extrabold text-[#FEF08A] mt-[2px]">
                  Fast Tap / Hold
                </span>
              </div>
            </button>
          </div>
        </div>
      </>
    );
  }

  return (
    <div
      className="absolute inset-0 z-40 flex flex-col justify-end bg-black/20"
      onClick={onClose}
    >
      {/* Pure Pitch Black Bottom Sheet Matching the 3 Uploaded Screenshots 100% */}
      <div
        ref={giftSheetRef}
        className="relative w-full max-h-[82dvh] flex flex-col bg-black rounded-t-[18px] pt-2.5 pb-[max(10px,env(safe-area-inset-bottom))] px-2 sm:px-3 text-white shadow-[0_-10px_34px_rgba(0,0,0,0.95)] select-none overflow-hidden gpu-accelerate"
        onClick={(e) => e.stopPropagation()}
        onTouchStart={(e) => {
          if (e.touches.length > 0) {
            handleTouchOrPointerFollow(e.touches[0].clientX, e.touches[0].clientY, true);
          }
        }}
        onTouchMove={(e) => {
          if (e.touches.length > 0) {
            handleTouchOrPointerFollow(e.touches[0].clientX, e.touches[0].clientY, false);
          }
        }}
        onTouchEnd={() => {
          lastTouchPointRef.current = null;
        }}
        onPointerDown={(e) => {
          if (e.pointerType === 'touch') return;
          isPointerDownRef.current = true;
          handleTouchOrPointerFollow(e.clientX, e.clientY, true);
        }}
        onPointerMove={(e) => {
          if (e.pointerType === 'touch') return;
          if (isPointerDownRef.current || e.buttons > 0) {
            handleTouchOrPointerFollow(e.clientX, e.clientY, false);
          }
        }}
        onPointerUp={() => {
          isPointerDownRef.current = false;
          lastTouchPointRef.current = null;
        }}
      >
        {/* 60 FPS GPU HiDPI CANVAS 'COIN TRAIL' & SELECTED SPARKLES (ZERO DOM NODES / ZERO RE-RENDERS) */}
        <GiftPanelParticleCanvas
          ref={particleCanvasRef}
          sheetRef={giftSheetRef}
          selectedCardRef={selectedGiftCardRef}
          isRapidComboActive={Boolean(activeCombo)}
          selectedGiftId={selectedGift.id}
        />

        {/* 1. TOP RECIPIENT ROW: Clean Circular Avatar with Pink "Host" Pill at Bottom + Right Dashed "All" Circle */}
        <div className="flex items-center justify-between gap-2 px-1.5 pb-2">
          <div className="flex items-center gap-3 overflow-x-auto no-scrollbar py-0.5 flex-1 min-w-0">
            {allSeatedUsers.map((user) => {
              const isUserSelected = activeSelectedSeats.includes(user.seatNumber);
              return (
                <button
                  key={user.seatNumber}
                  type="button"
                  onClick={() => {
                    updateSelectedSeats([user.seatNumber]);
                  }}
                  className="relative w-[40px] h-[42px] flex items-center justify-center shrink-0 focus:outline-none active:scale-95 transition-transform"
                  title={`${user.name} (${user.seatLabel})`}
                >
                  <div className="relative w-[38px] h-[38px] rounded-full">
                    <img
                      src={user.avatar}
                      alt={user.name}
                      referrerPolicy="no-referrer"
                      className={`w-full h-full rounded-full object-cover border-[1.8px] transition-all ${
                        isUserSelected
                          ? 'border-[#F59E0B]'
                          : 'border-white/25 opacity-55'
                      }`}
                    />
                    <span
                      className={`absolute -bottom-1 left-1/2 -translate-x-1/2 px-2 py-[0.5px] rounded-full text-[8.5px] font-semibold leading-tight whitespace-nowrap ${
                        user.isHost
                          ? 'bg-gradient-to-r from-[#FF7597] to-[#EC4899] text-white'
                          : 'bg-gradient-to-r from-[#38BDF8] to-[#2563EB] text-white'
                      }`}
                    >
                      {user.seatLabel}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right Dashed Circle "All" Button */}
          <button
            type="button"
            onClick={() => {
              updateSelectedSeats(allSeatedUsers.map((u) => u.seatNumber));
            }}
            className={`w-[36px] h-[36px] rounded-full border-[1.5px] border-dashed flex items-center justify-center p-[3px] shrink-0 transition-transform active:scale-95 ${
              isAllSelected ? 'border-[#FDD835]' : 'border-white/85'
            }`}
          >
            <div
              className={`w-full h-full rounded-full flex items-center justify-center text-[11.5px] font-bold ${
                isAllSelected ? 'bg-[#FDD835] text-black' : 'bg-white text-black'
              }`}
            >
              All
            </div>
          </button>
        </div>

        {/* 2. MAIN CATEGORY PILLS ROW: Frequently used | gift | Events | rebate | CP | Country */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1 px-0.5">
          {(
            [
              { id: 'frequently', label: 'Frequently used' },
              { id: 'gift', label: 'gift' },
              { id: 'Events', label: 'Events' },
              { id: 'rebate', label: 'rebate' },
              { id: 'CP', label: 'CP' },
              { id: 'Country', label: 'Country' },
            ] as const
          ).map((tab) => {
            const active = mainTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={(e) => {
                  handleMainTabChange(tab.id);
                  handleTouchOrPointerFollow(e.clientX, e.clientY, true);
                }}
                className={`px-3.5 py-[5px] rounded-full text-[13px] whitespace-nowrap transition-colors shrink-0 ${
                  active
                    ? 'bg-[#FDD835] text-black font-semibold'
                    : 'bg-[#1B1B1D] text-[#8E8E93] font-normal hover:text-white/80'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* 3. SECONDARY SUB-TABS ROW (Shown when "Events" is active) */}
        {mainTab === 'Events' && (
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pt-1.5 pb-1 px-0.5">
            {(
              [
                { id: 'holy-flame', label: 'Holy Flame Trial' },
                { id: 'sky-overlord', label: 'Sky Overlord' },
                { id: 'cprank', label: 'CPrank' },
                { id: 'local-gift', label: 'स्थानीय उपहार' },
              ] as const
            ).map((sub) => {
              const active = eventSubTab === sub.id;
              return (
                <button
                  key={sub.id}
                  type="button"
                  onClick={(e) => {
                    handleEventSubTabChange(sub.id);
                    handleTouchOrPointerFollow(e.clientX, e.clientY, true);
                  }}
                  className={`px-3 py-0.5 rounded-full text-[12px] whitespace-nowrap transition-colors shrink-0 ${
                    active
                      ? 'bg-[#D4B207] text-white font-semibold'
                      : 'bg-[#1B1B1D] text-white/55 hover:text-white/80'
                  }`}
                >
                  {sub.label}
                </button>
              );
            })}
          </div>
        )}

        {/* 4. GIFT GRID AREA (4 Columns × 2 Rows on Pure Black Background, Smooth Scrollable on Short Screens) */}
        <div
          className="mt-1.5 grid grid-cols-4 gap-1.5 flex-1 min-h-[150px] max-h-[38dvh] overflow-y-auto overscroll-y-contain no-scrollbar content-start"
          onTouchStart={handleGridTouchStart}
          onTouchMove={handleGridTouchMove}
          onTouchEnd={handleGridTouchEnd}
        >
          {mainTab === 'Events' ? (
            <>
              <EventLeftWideBanner
                subTabId={currentEventConfig.id}
                onClick={() => {
                  setSelectedGift(currentEventConfig.topRightGifts[0]);
                  setSelectionSparkleKey((prev) => prev + 1);
                  spawnCoinBurstFromSelectedGift();
                }}
              />
              {currentEventConfig.topRightGifts.map((gift) => renderGiftCard(gift))}
              {currentEventConfig.bottomRowGifts.map((gift) => renderGiftCard(gift))}
            </>
          ) : (
            currentRebateItems.map((gift) => renderGiftCard(gift))
          )}
        </div>

        {/* 5. PAGINATION DOTS ROW */}
        <div className="flex items-center justify-center gap-2 my-2">
          {mainTab === 'Events' ? (
            Array.from({ length: currentEventConfig.dotsCount }).map((_, idx) => (
              <span
                key={idx}
                className={`w-[6px] h-[6px] rounded-full ${
                  idx === 0 ? 'bg-[#FDD835]' : 'bg-white'
                }`}
              />
            ))
          ) : mainTab === 'gift' || mainTab === 'frequently' || mainTab === 'Country' || mainTab === 'CP' ? (
            <span className="w-[6px] h-[6px] rounded-full bg-[#FDD835]" />
          ) : (
            REBATE_PAGES.map((_, idx) => (
              <button
                key={idx}
                type="button"
                aria-label={`Gift page ${idx + 1}`}
                onClick={() => {
                  setRebatePage(idx);
                  setSelectedGift(REBATE_PAGES[idx][0]);
                  setSelectionSparkleKey((prev) => prev + 1);
                }}
                className={`w-[6px] h-[6px] rounded-full transition-colors ${
                  rebatePage === idx ? 'bg-[#FDD835]' : 'bg-white'
                }`}
              />
            ))
          )}
        </div>

        {/* Quick Multiplier Bar (x1, x5, x10, x100, x250) on #000000 Solid Black Surface */}
        <div className="flex items-center justify-end gap-1.5 pb-1.5 px-0.5">
          <span className="text-[10.5px] text-[#8E8E93] mr-auto">Combo Multiplier</span>
          {[1, 5, 10, 100, 250].map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => {
                playUIClick('tap');
                setQuantity(q);
                setSelectionSparkleKey((prev) => prev + 1);
              }}
              className={`h-[24px] px-2.5 rounded-full text-[11px] font-bold tabular-nums transition-colors cursor-pointer ${
                quantity === q
                  ? 'bg-[#FDD835] text-black'
                  : 'bg-[#18181B] text-white/80 border border-white/12 hover:text-white'
              }`}
            >
              x{q}
            </button>
          ))}
        </div>

        {/* 6. BOTTOM ACTION BAR: Left Balance + "Recharge >" Pill | Right Quantity + "Send" Pill */}
        <div className="flex items-center justify-between gap-2 pt-0.5 relative shrink-0">
          {/* Left Coin Balance & Recharge Pill */}
          <div className="h-[38px] px-2.5 sm:px-3 rounded-full bg-[#1B1B1D] flex items-center gap-1.5 sm:gap-2 min-w-0 flex-1">
            <GoldStarCoinIcon size={20} />
            <span className="text-[12.5px] sm:text-[13px] text-[#8E8E93] font-normal tabular-nums truncate">
              {userCoins}
            </span>
            <button
              type="button"
              onClick={() => {
                playUIClick('reward');
                onAddCoins(500000);
              }}
              className="ml-auto text-[12px] sm:text-[13px] font-medium text-[#FDD835] flex items-center gap-0.5 whitespace-nowrap active:scale-95 transition-transform"
            >
              <span>Recharge</span>
              <span className="text-[13px] leading-none">›</span>
            </button>
          </div>

          {/* Right Quantity Selector ("1 ▲") + Yellow "Send" Button */}
          <div className="relative h-[38px] rounded-full bg-[#000000] border border-[#9A8416] flex items-center w-[144px] sm:w-[172px] shrink-0">
            {showQtyMenu && (
              <div className="absolute bottom-11 left-2 z-50 bg-[#0A0A0D] border border-[#FDD835]/60 rounded-xl py-1 px-1.5 shadow-2xl flex flex-col gap-0.5 min-w-[74px]">
                {[1, 5, 10, 100, 250, 520, 999].map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={(e) => {
                      setQuantity(q);
                      setShowQtyMenu(false);
                      setSelectionSparkleKey((prev) => prev + 1);
                      spawnCoinBurstFromSelectedGift();
                      handleTouchOrPointerFollow(e.clientX, e.clientY, true);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold text-center ${
                      quantity === q
                        ? 'bg-[#FDD835] text-black'
                        : 'text-white/85 hover:bg-white/10'
                    }`}
                  >
                    x{q}
                  </button>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowQtyMenu(!showQtyMenu)}
              className="flex-1 h-full flex items-center justify-center gap-2 text-white text-[13px] font-medium focus:outline-none"
            >
              <span>{quantity}</span>
              <span className="text-[8.5px] text-white/85">▲</span>
            </button>

            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                setShowQtyMenu(false);
                startComboPressHold(selectedGift, true);
              }}
              onPointerUp={(e) => {
                e.stopPropagation();
                stopComboPressHold();
              }}
              onPointerLeave={() => {
                if (isHoldingCombo || holdDelayTimerRef.current) {
                  stopComboPressHold();
                }
              }}
              onPointerCancel={() => {
                stopComboPressHold();
              }}
              className="w-[78px] sm:w-[92px] h-full rounded-full font-semibold text-[13px] flex items-center justify-center shadow transition-transform focus:outline-none select-none bg-[#FDD835] hover:bg-[#FACC15] text-black shrink-0"
            >
              <span>Send</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
