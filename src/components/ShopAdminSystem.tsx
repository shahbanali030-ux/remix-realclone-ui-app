import React, { useState, useEffect } from 'react';
import { ASSETS } from '../data/mockData';
import { resolveAssetUrl } from '../utils/assetRegistry';
import { playUIClick } from '../utils/uiSound';
import {
  UserProfileData,
  BackpackSlotCategory,
  BackpackActiveItemsMap,
  PIN_ANIMATED_FRAME_URLS,
  ShehzadaDragonCrownFrame,
  StarRoomWingedFrame,
} from './AuthLoginFlow';
import {
  type ExactShopCategoryId,
  type ExactShopMediaFormat,
  type RealShopCatalogItem,
  type RealUserBackpackItem,
  getRealShopCatalogSync,
  publishRealShopCatalogItem,
  deleteRealShopCatalogItem,
  subscribeToRealShopCatalog,
  acquireRealUserBackpackItem,
  toggleEquipRealUserBackpackItem,
  sendOrAssignBackpackItemToUid,
  ensureStarterPinFramesInBackpack,
  subscribeToRealUserBackpack,
  isValidExactShopCategory,
  normalizeMediaFormat,
  formatDurationLabel,
  encodeShopFrameStyleForCloud,
  isUsableRenderMediaUrl,
  resolveCustomFrameMediaUrl,
} from '../lib/firebase';

export type ShopCategoryId =
  | 'official_support'
  | 'merchant_agent'
  | 'family_honors'
  | 'vip_entry_vehicles'
  | 'svga_gifts'
  | 'banners';

export type SvgaGiftSubCategory = 'all' | 'Lucky' | 'Royal' | 'Combo' | 'Romance';

export interface ShopCatalogItem {
  id: string;
  name: string;
  category: ShopCategoryId;
  categoryLabel: string;
  svgaSubCategory?: 'Lucky' | 'Royal' | 'Combo' | 'Romance';
  priceCoins: number;
  durationLabel: string;
  frameStyle?:
    | 'none'
    | 'pin_frame_1'
    | 'pin_frame_2'
    | 'pin_frame_3'
    | 'pin_frame_4'
    | 'customer_care'
    | 'coin_seller'
    | 'crown_leader'
    | 'silver_shield'
    | 'dragon_crown'
    | 'wing_star'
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
  titleTag?: string;
  statusTag?: string;
  badgeType?: 'headset_verified' | 'trader_verified' | 'crown_leader' | 'silver_shield';
  entryMount?: 'royal_chariot' | 'dragon_entry' | 'star_wings';
  backpackSlotCategory?: BackpackSlotCategory;
  backpackItemId?: string;
  isUnequip?: boolean;
  customThumbnailUrl?: string;
  customFormat?: 'SVGA' | 'PNG' | 'GIF' | 'JPG' | 'MP4';
  svgaVisualType?:
    | 'lucky_box'
    | 'lucky_wheel'
    | 'royal_castle'
    | 'royal_pegasus'
    | 'combo_rocket'
    | 'combo_cannon'
    | 'romance_carriage'
    | 'romance_ring';
  bannerVisualType?:
    | 'lucky_draw'
    | 'coin_seller_promo'
    | 'customer_care_promo'
    | 'family_honors_promo'
    | 'vip_mounts_promo';
  autoSlideSeconds?: number;
  description: string;
  isOfficialInjected: boolean;
}

export const ONE_TAP_SHOP_POPULATOR_ITEMS: ShopCatalogItem[] = [
  // ================= 1. OFFICIAL / SUPPORT FRAMES =================
  {
    id: 'frame-customer-care',
    name: '"Customer Care" Special Frame',
    category: 'official_support',
    categoryLabel: 'Official / Support Frames',
    priceCoins: 0,
    durationLabel: 'Official Permanent',
    frameStyle: 'customer_care',
    titleTag: 'Official Helpdesk',
    statusTag: '24/7 Verified Support',
    badgeType: 'headset_verified',
    description:
      'Injected into Shop -> Official / Support Frames. Automatically applies "Official Helpdesk" title tag & verified headset badge.',
    isOfficialInjected: true,
  },
  {
    id: 'frame-senior-helpdesk',
    name: 'VIP Support Supervisor Frame',
    category: 'official_support',
    categoryLabel: 'Official / Support Frames',
    priceCoins: 50000,
    durationLabel: '30 Days',
    frameStyle: 'customer_care',
    titleTag: 'Official Helpdesk',
    statusTag: 'Senior Specialist',
    badgeType: 'headset_verified',
    description:
      'Emerald-Cyan & Gold Halo Frame with animated 3D headset crest and verified helpdesk authority tag.',
    isOfficialInjected: true,
  },

  // ================= 2. MERCHANT / AGENT STORE =================
  {
    id: 'frame-coin-seller',
    name: '"Coin Seller" Tag & Frame',
    category: 'merchant_agent',
    categoryLabel: 'Merchant / Agent Store',
    priceCoins: 0,
    durationLabel: 'Official Merchant',
    frameStyle: 'coin_seller',
    titleTag: 'Official Coin Seller',
    statusTag: 'Verified Trader',
    badgeType: 'trader_verified',
    description:
      'Injected into Shop -> Merchant / Agent Store. Adds a glowing Gold-Dollar ($) frame and "Verified Trader" status tag on user profile.',
    isOfficialInjected: true,
  },
  {
    id: 'frame-diamond-trader',
    name: 'Gold-Dollar Super Agency Frame',
    category: 'merchant_agent',
    categoryLabel: 'Merchant / Agent Store',
    priceCoins: 120000,
    durationLabel: '30 Days',
    frameStyle: 'coin_seller',
    titleTag: 'Top Coin Agency',
    statusTag: 'Verified Trader',
    badgeType: 'trader_verified',
    description:
      'Rotating 3D Gold Dollar ($100) treasury aura with official "Verified Trader" profile status pill.',
    isOfficialInjected: true,
  },

  // ================= 3. FAMILY HONORS =================
  {
    id: 'frame-crown-leader',
    name: "'Crown Leader' (Gold Wings Frame)",
    category: 'family_honors',
    categoryLabel: 'Family Honors',
    priceCoins: 88000,
    durationLabel: '30 Days',
    frameStyle: 'crown_leader',
    titleTag: 'Crown Leader',
    statusTag: 'Family Sovereign',
    badgeType: 'crown_leader',
    description:
      'Injected into Shop -> Family Honors. Sovereign 3D Gold Feathered Wings & Imperial Ruby Crown Frame for Family Leaders.',
    isOfficialInjected: true,
  },
  {
    id: 'frame-deputy-member',
    name: "'Deputy / Member' (Silver Shield Frame)",
    category: 'family_honors',
    categoryLabel: 'Family Honors',
    priceCoins: 38000,
    durationLabel: '30 Days',
    frameStyle: 'silver_shield',
    titleTag: 'Family Deputy',
    statusTag: 'Honor Member',
    badgeType: 'silver_shield',
    description:
      'Injected into Shop -> Family Honors. Sculpted 3D Platinum-Silver Heraldic Shield & Sapphire Crest Frame.',
    isOfficialInjected: true,
  },
  {
    id: 'bp-frame-1',
    name: 'Lv10 Golden Rose-Wing Frame',
    category: 'family_honors',
    categoryLabel: 'Family Honors',
    priceCoins: 98000,
    durationLabel: '30 Days',
    frameStyle: 'bp_gold_wing_heart',
    titleTag: 'Rose Sovereign',
    statusTag: 'Lv10 Noble',
    description:
      '3D 24k Gold Feathered Wings, Crimson & Gold Velvet Roses, and Crowned Ruby Heart circular DP frame.',
    isOfficialInjected: true,
  },

  // ================= 4. VIP ENTRY / VEHICLES =================
  {
    id: 'mount-royal-chariot',
    name: '3D Royal Chariot',
    category: 'vip_entry_vehicles',
    categoryLabel: 'VIP Entry / Vehicles',
    priceCoins: 150000,
    durationLabel: '30 Days SVGA Mount',
    entryMount: 'royal_chariot',
    titleTag: 'Chariot Emperor',
    description:
      'Injected into Shop -> VIP Entry / Vehicles. Full-screen 3D Golden Palace Chariot & Winged Steed room entry animation.',
    isOfficialInjected: true,
  },
  {
    id: 'mount-dragon-entry',
    name: 'Dragon Entry',
    category: 'vip_entry_vehicles',
    categoryLabel: 'VIP Entry / Vehicles',
    priceCoins: 180000,
    durationLabel: '30 Days SVGA Mount',
    entryMount: 'dragon_entry',
    titleTag: 'Dragon Lord',
    description:
      'Injected into Shop -> VIP Entry / Vehicles. Coiled 3D Crimson-Gold Fire Dragon swooping across the voice room on entry.',
    isOfficialInjected: true,
  },
  {
    id: 'mount-star-wings',
    name: 'Star Wings',
    category: 'vip_entry_vehicles',
    categoryLabel: 'VIP Entry / Vehicles',
    priceCoins: 110000,
    durationLabel: '30 Days SVGA Mount',
    entryMount: 'star_wings',
    titleTag: 'Celestial Star',
    description:
      'Injected into Shop -> VIP Entry / Vehicles. Radiant 3D Celestial Starlight Feathered Wings with cosmic stardust burst.',
    isOfficialInjected: true,
  },

  // ================= 5. SVGA DYNAMIC GIFTS (LUCKY, ROYAL, COMBO, ROMANCE) =================
  {
    id: 'svga-lucky-box',
    name: 'Golden Lucky Treasure Box SVGA',
    category: 'svga_gifts',
    categoryLabel: 'Gifts',
    svgaSubCategory: 'Lucky',
    priceCoins: 999,
    durationLabel: 'SVGA Lucky Gift (Up to 500x)',
    svgaVisualType: 'lucky_box',
    description: 'Auto-routed into Shop -> Gifts (Lucky). Triggers 500x coin rebate jackpot burst.',
    isOfficialInjected: true,
  },
  {
    id: 'svga-lucky-wheel',
    name: 'Mystic Fortune Wheel SVGA',
    category: 'svga_gifts',
    categoryLabel: 'Gifts',
    svgaSubCategory: 'Lucky',
    priceCoins: 1999,
    durationLabel: 'SVGA Lucky Gift',
    svgaVisualType: 'lucky_wheel',
    description: 'Auto-routed into Shop -> Gifts (Lucky). Spinning 3D emerald-gold fortune wheel.',
    isOfficialInjected: true,
  },
  {
    id: 'svga-royal-castle',
    name: 'Imperial Golden Palace SVGA',
    category: 'svga_gifts',
    categoryLabel: 'Gifts',
    svgaSubCategory: 'Royal',
    priceCoins: 52000,
    durationLabel: 'SVGA Full-Screen Royal',
    svgaVisualType: 'royal_castle',
    description: 'Auto-routed into Shop -> Gifts (Royal). Grand 3D Arabian Golden Palace with fireworks.',
    isOfficialInjected: true,
  },
  {
    id: 'svga-royal-pegasus',
    name: 'Sovereign Crown Pegasus SVGA',
    category: 'svga_gifts',
    categoryLabel: 'Gifts',
    svgaSubCategory: 'Royal',
    priceCoins: 29999,
    durationLabel: 'SVGA Full-Screen Royal',
    svgaVisualType: 'royal_pegasus',
    description: 'Auto-routed into Shop -> Gifts (Royal). Flying golden winged Pegasus with royal banner.',
    isOfficialInjected: true,
  },
  {
    id: 'svga-combo-rocket',
    name: 'Super Rocket Blast x100 SVGA',
    category: 'svga_gifts',
    categoryLabel: 'Gifts',
    svgaSubCategory: 'Combo',
    priceCoins: 5500,
    durationLabel: 'SVGA Combo Streamer',
    svgaVisualType: 'combo_rocket',
    description: 'Auto-routed into Shop -> Gifts (Combo). High-speed 60FPS parabolic combo rocket.',
    isOfficialInjected: true,
  },
  {
    id: 'svga-combo-cannon',
    name: 'Gold Coin Gatling Cannon SVGA',
    category: 'svga_gifts',
    categoryLabel: 'Gifts',
    svgaSubCategory: 'Combo',
    priceCoins: 3300,
    durationLabel: 'SVGA Combo Streamer',
    svgaVisualType: 'combo_cannon',
    description: 'Auto-routed into Shop -> Gifts (Combo). Fires rapid-fire gold coins across the mic seats.',
    isOfficialInjected: true,
  },
  {
    id: 'svga-romance-carriage',
    name: 'Crystal Rose Carriage SVGA',
    category: 'svga_gifts',
    categoryLabel: 'Gifts',
    svgaSubCategory: 'Romance',
    priceCoins: 13140,
    durationLabel: 'SVGA CP Romance',
    svgaVisualType: 'romance_carriage',
    description: 'Auto-routed into Shop -> Gifts (Romance). Romantic crystal carriage with falling roses.',
    isOfficialInjected: true,
  },
  {
    id: 'svga-romance-ring',
    name: 'Eternal Heart Diamond Ring SVGA',
    category: 'svga_gifts',
    categoryLabel: 'Gifts',
    svgaSubCategory: 'Romance',
    priceCoins: 9999,
    durationLabel: 'SVGA CP Romance',
    svgaVisualType: 'romance_ring',
    description: 'Auto-routed into Shop -> Gifts (Romance). Sparkling 3D pink diamond ring & CP hearts.',
    isOfficialInjected: true,
  },

  // ================= 6. HOME & PARTY AUTO-SLIDING CAROUSEL BANNERS =================
  {
    id: 'banner-lucky-draw',
    name: 'Lucky Draw $100 Slot Carousel Banner',
    category: 'banners',
    categoryLabel: 'Home & Party Banners',
    priceCoins: 0,
    durationLabel: 'Auto-Slide: 3.0s Timer',
    bannerVisualType: 'lucky_draw',
    autoSlideSeconds: 3,
    description: 'Injected into Home & Party Tab Carousel Slot #1 with 3.0s auto-sliding timer.',
    isOfficialInjected: true,
  },
  {
    id: 'banner-coin-seller',
    name: 'Official Coin Seller & Verified Trader Banner',
    category: 'banners',
    categoryLabel: 'Home & Party Banners',
    priceCoins: 0,
    durationLabel: 'Auto-Slide: 3.0s Timer',
    bannerVisualType: 'coin_seller_promo',
    autoSlideSeconds: 3,
    description: 'Injected into Home & Party Tab Carousel Slot #2. Showcases Gold-Dollar Frame & Best Discount.',
    isOfficialInjected: true,
  },
  {
    id: 'banner-customer-care',
    name: 'Official Helpdesk & Customer Care Banner',
    category: 'banners',
    categoryLabel: 'Home & Party Banners',
    priceCoins: 0,
    durationLabel: 'Auto-Slide: 3.0s Timer',
    bannerVisualType: 'customer_care_promo',
    autoSlideSeconds: 3,
    description: 'Injected into Home & Party Tab Carousel Slot #3. Links to Official Helpdesk & Support Frames.',
    isOfficialInjected: true,
  },
  {
    id: 'banner-family-honors',
    name: 'Family Honors: Crown Leader & Shield Banner',
    category: 'banners',
    categoryLabel: 'Home & Party Banners',
    priceCoins: 0,
    durationLabel: 'Auto-Slide: 3.0s Timer',
    bannerVisualType: 'family_honors_promo',
    autoSlideSeconds: 3,
    description: 'Injected into Home & Party Tab Carousel Slot #4. Highlights Gold Wings & Silver Shield Frames.',
    isOfficialInjected: true,
  },
  {
    id: 'banner-vip-mounts',
    name: 'VIP Entry Mounts: Chariot, Dragon & Star Wings',
    category: 'banners',
    categoryLabel: 'Home & Party Banners',
    priceCoins: 0,
    durationLabel: 'Auto-Slide: 3.0s Timer',
    bannerVisualType: 'vip_mounts_promo',
    autoSlideSeconds: 3,
    description: 'Injected into Home & Party Tab Carousel Slot #5. Showcases 3D Royal Chariot & Dragon Entry.',
    isOfficialInjected: true,
  },
];

// ============================================================================
// 1. 3D OFFICIAL AVATAR FRAMES (CUSTOMER CARE, COIN SELLER, CROWN LEADER, SILVER SHIELD)
// ============================================================================

/**
 * "Customer Care" Special Frame
 * Applied automatically with 'Official Helpdesk' title tag and verified headset badge
 */
export const CustomerCareSpecialFrame: React.FC<{
  avatarSrc?: string;
  alt?: string;
  size?: 'sm' | 'md' | 'lg';
}> = ({ avatarSrc = ASSETS.SHEHZADA_AVATAR, alt = 'Avatar', size = 'md' }) => {
  return (
    <div className={`avatar-frame-container size-${size} shrink-0 select-none`}>
      {/* Pulsing Cyan-Emerald Helpdesk Aura (grid-area: 1 / 1) */}
      <div
        className="w-[92%] h-[92%] rounded-full pointer-events-none animate-pulse"
        style={{
          gridArea: '1 / 1',
          background:
            'radial-gradient(circle, rgba(6,182,212,0.5) 0%, rgba(16,185,129,0.28) 62%, transparent 80%)',
        }}
      />

      {/* Base Avatar (grid-area: 1 / 1; border-radius: 50%; object-fit: cover;) */}
      <img
        src={avatarSrc}
        alt={alt}
        referrerPolicy="no-referrer"
        className="avatar-profile-img border-[2px] border-[#22D3EE] shadow-md bg-[#083344]"
      />

      {/* Rotating Support Signal Ring */}
      <svg
        className="avatar-frame-overlay animate-spin"
        style={{ animationDuration: '9s', zIndex: 2, '--avatar-frame-scale': '1.38' } as React.CSSProperties}
        viewBox="0 0 96 96"
      >
        <circle
          cx="48"
          cy="48"
          r="31"
          fill="none"
          stroke="#67E8F9"
          strokeWidth="1.4"
          strokeDasharray="8 10"
          opacity="0.85"
        />
      </svg>

      {/* 3D Headset, Gold-Cyan Support Wings & Verified Shield SVG Overlay */}
      <svg
        className="avatar-frame-overlay drop-shadow-[0_3px_6px_rgba(6,182,212,0.45)]"
        style={{ '--avatar-frame-scale': '1.38' } as React.CSSProperties}
        viewBox="0 0 96 96"
      >
        <defs>
          <linearGradient id="ccCyanGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#CFFAFE" />
            <stop offset="45%" stopColor="#06B6D4" />
            <stop offset="100%" stopColor="#0E7490" />
          </linearGradient>
          <linearGradient id="ccGoldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FEF08A" />
            <stop offset="50%" stopColor="#FACC15" />
            <stop offset="100%" stopColor="#B45309" />
          </linearGradient>
        </defs>

        {/* Outer Sculpted Cyan-Gold Ring */}
        <circle
          cx="48"
          cy="48"
          r="28.5"
          fill="none"
          stroke="url(#ccCyanGrad)"
          strokeWidth="4"
        />
        <circle
          cx="48"
          cy="48"
          r="30.5"
          fill="none"
          stroke="url(#ccGoldGrad)"
          strokeWidth="1.5"
        />

        {/* Top 3D Stereo Headset Arch */}
        <path
          d="M20,46 C20,25 32,14 48,14 C64,14 76,25 76,46"
          fill="none"
          stroke="url(#ccGoldGrad)"
          strokeWidth="4.2"
          strokeLinecap="round"
        />
        <path
          d="M34,15 Q48,10 62,15"
          fill="none"
          stroke="#22D3EE"
          strokeWidth="3.5"
          strokeLinecap="round"
        />

        {/* Left & Right 3D Glowing Ear Cups */}
        <rect
          x="13"
          y="38"
          width="9"
          height="17"
          rx="4.5"
          fill="url(#ccCyanGrad)"
          stroke="url(#ccGoldGrad)"
          strokeWidth="1.5"
        />
        <rect
          x="74"
          y="38"
          width="9"
          height="17"
          rx="4.5"
          fill="url(#ccCyanGrad)"
          stroke="url(#ccGoldGrad)"
          strokeWidth="1.5"
        />

        {/* Headset Microphone Boom curving to bottom-left */}
        <path
          d="M17,54 Q20,68 35,69"
          fill="none"
          stroke="url(#ccGoldGrad)"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <circle cx="37" cy="69" r="3.2" fill="#22D3EE" stroke="#FEF08A" strokeWidth="1" />

        {/* Top Verified Headset Shield Crest */}
        <polygon
          points="48,4 56,9 54,19 48,22 42,19 40,9"
          fill="url(#ccCyanGrad)"
          stroke="url(#ccGoldGrad)"
          strokeWidth="1.3"
        />
        <path
          d="M44.5,13.5 L47,16 L52,11"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Bottom Ribbon: "HELPDESK" */}
        <rect
          x="22"
          y="73"
          width="52"
          height="13"
          rx="6.5"
          fill="url(#ccCyanGrad)"
          stroke="url(#ccGoldGrad)"
          strokeWidth="1.2"
        />
        <text
          x="48"
          y="81.8"
          textAnchor="middle"
          fill="#FFFFFF"
          fontSize="7.2"
          fontWeight="900"
          letterSpacing="0.4"
        >
          🎧 HELPDESK ✓
        </text>
      </svg>
    </div>
  );
};

/**
 * "Coin Seller" Tag & Frame
 * Adds a glowing Gold-Dollar ($) frame and 'Verified Trader' status tag
 */
export const CoinSellerGoldDollarFrame: React.FC<{
  avatarSrc?: string;
  alt?: string;
  size?: 'sm' | 'md' | 'lg';
}> = ({ avatarSrc = ASSETS.SHEHZADA_AVATAR, alt = 'Avatar', size = 'md' }) => {
  return (
    <div className={`avatar-frame-container size-${size} shrink-0 select-none`}>
      {/* Intense Golden-Dollar Wealth Aura (grid-area: 1 / 1) */}
      <div
        className="w-[94%] h-[94%] rounded-full pointer-events-none animate-pulse"
        style={{
          gridArea: '1 / 1',
          background:
            'radial-gradient(circle, rgba(250,204,21,0.6) 0%, rgba(217,119,6,0.35) 58%, transparent 78%)',
        }}
      />

      {/* Base Avatar (grid-area: 1 / 1; border-radius: 50%; object-fit: cover;) */}
      <img
        src={avatarSrc}
        alt={alt}
        referrerPolicy="no-referrer"
        className="avatar-profile-img border-[2px] border-[#FEF08A] shadow-md bg-[#451A03]"
      />

      {/* Rotating Gold Coin Orbit Ring */}
      <svg
        className="avatar-frame-overlay animate-spin"
        style={{ animationDuration: '10s', zIndex: 2, '--avatar-frame-scale': '1.38' } as React.CSSProperties}
        viewBox="0 0 96 96"
      >
        <circle
          cx="48"
          cy="48"
          r="31.5"
          fill="none"
          stroke="#FDE047"
          strokeWidth="1.6"
          strokeDasharray="6 9"
        />
      </svg>

      {/* 3D Gold-Dollar ($) Frame Overlay */}
      <svg
        className="avatar-frame-overlay drop-shadow-[0_3px_8px_rgba(245,158,11,0.55)]"
        style={{ '--avatar-frame-scale': '1.38' } as React.CSSProperties}
        viewBox="0 0 96 96"
      >
        <defs>
          <linearGradient id="csGoldBright" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFFBEB" />
            <stop offset="32%" stopColor="#FDE047" />
            <stop offset="68%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#78350F" />
          </linearGradient>
          <linearGradient id="csEmerald" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#34D399" />
            <stop offset="50%" stopColor="#059669" />
            <stop offset="100%" stopColor="#064E3B" />
          </linearGradient>
        </defs>

        {/* Sculpted Gold Bullion Ring */}
        <circle
          cx="48"
          cy="48"
          r="28.5"
          fill="none"
          stroke="url(#csGoldBright)"
          strokeWidth="4.8"
        />

        {/* Left & Right 3D Gold Dollar ($) Coins */}
        {[
          { cx: 16, cy: 48 },
          { cx: 80, cy: 48 },
          { cx: 23, cy: 25 },
          { cx: 73, cy: 25 },
        ].map((c, idx) => (
          <g key={idx}>
            <circle
              cx={c.cx}
              cy={c.cy}
              r="7.2"
              fill="url(#csGoldBright)"
              stroke="#FEF9C3"
              strokeWidth="1"
            />
            <circle cx={c.cx} cy={c.cy} r="5.2" fill="#B45309" />
            <text
              x={c.cx}
              y={c.cy + 3}
              textAnchor="middle"
              fill="#FEF08A"
              fontSize="9"
              fontWeight="900"
            >
              $
            </text>
          </g>
        ))}

        {/* Top 3D Gold-Dollar Treasury Crown Crest */}
        <path
          d="M31,21 L27,9 L40,15 L48,4 L56,15 L69,9 L65,21 Z"
          fill="url(#csGoldBright)"
          stroke="#78350F"
          strokeWidth="1"
        />
        <circle
          cx="48"
          cy="14"
          r="6.5"
          fill="url(#csEmerald)"
          stroke="#FEF08A"
          strokeWidth="1.2"
        />
        <text
          x="48"
          y="17.2"
          textAnchor="middle"
          fill="#FEF08A"
          fontSize="9.5"
          fontWeight="900"
        >
          $
        </text>

        {/* Bottom Ribbon: "$ COIN SELLER ✓" */}
        <rect
          x="19"
          y="73"
          width="58"
          height="13.5"
          rx="6.75"
          fill="url(#csEmerald)"
          stroke="url(#csGoldBright)"
          strokeWidth="1.5"
        />
        <text
          x="48"
          y="82"
          textAnchor="middle"
          fill="#FEF08A"
          fontSize="7.2"
          fontWeight="900"
          letterSpacing="0.35"
        >
          $ COIN SELLER ✓
        </text>
      </svg>
    </div>
  );
};

/**
 * "Crown Leader" (Gold Wings Frame) - Family Honors
 */
export const CrownLeaderGoldWingsFrame: React.FC<{
  avatarSrc?: string;
  alt?: string;
  size?: 'sm' | 'md' | 'lg';
}> = ({ avatarSrc = ASSETS.SHEHZADA_AVATAR, alt = 'Avatar', size = 'md' }) => {
  return (
    <div className={`avatar-frame-container size-${size} shrink-0 select-none`}>
      <div
        className="w-[94%] h-[94%] rounded-full pointer-events-none animate-pulse"
        style={{
          gridArea: '1 / 1',
          background:
            'radial-gradient(circle, rgba(253,224,71,0.55) 0%, rgba(234,88,12,0.3) 62%, transparent 80%)',
        }}
      />
      <img
        src={avatarSrc}
        alt={alt}
        referrerPolicy="no-referrer"
        className="avatar-profile-img border-[2px] border-[#FEF08A] shadow-md bg-[#291502]"
      />

      <svg
        className="avatar-frame-overlay drop-shadow-[0_3px_7px_rgba(234,88,12,0.5)]"
        style={{ '--avatar-frame-scale': '1.42' } as React.CSSProperties}
        viewBox="0 0 104 104"
      >
        <defs>
          <linearGradient id="clGoldWing" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFFBEB" />
            <stop offset="38%" stopColor="#FDE047" />
            <stop offset="75%" stopColor="#D97706" />
            <stop offset="100%" stopColor="#78350F" />
          </linearGradient>
        </defs>

        {/* Left Multi-Feathered Sovereign Gold Wing */}
        <path
          d="M23,56 C8,48 2,34 6,18 C11,27 17,32 24,35 C12,26 10,16 16,10 C20,20 25,26 30,30 C21,22 21,14 26,10 C29,19 32,26 35,31 Z"
          fill="url(#clGoldWing)"
          stroke="#FEF9C3"
          strokeWidth="0.9"
        />
        {/* Right Multi-Feathered Sovereign Gold Wing */}
        <path
          d="M81,56 C96,48 102,34 98,18 C93,27 87,32 80,35 C92,26 94,16 88,10 C84,20 79,26 74,30 C83,22 83,14 78,10 C75,19 72,26 69,31 Z"
          fill="url(#clGoldWing)"
          stroke="#FEF9C3"
          strokeWidth="0.9"
        />

        {/* Center Ring */}
        <circle
          cx="52"
          cy="52"
          r="29"
          fill="none"
          stroke="url(#clGoldWing)"
          strokeWidth="4.2"
        />

        {/* Top Imperial Leader Crown */}
        <polygon
          points="35,24 31,10 43,17 52,5 61,17 73,10 69,24"
          fill="url(#clGoldWing)"
          stroke="#78350F"
          strokeWidth="1"
        />
        <polygon points="52,10 56,16 52,22 48,16" fill="#EF4444" stroke="#FEF08A" strokeWidth="0.8" />

        {/* Bottom Ribbon: "CROWN LEADER" */}
        <rect
          x="22"
          y="78"
          width="60"
          height="13"
          rx="6.5"
          fill="#7C2D12"
          stroke="url(#clGoldWing)"
          strokeWidth="1.4"
        />
        <text
          x="52"
          y="86.8"
          textAnchor="middle"
          fill="#FEF08A"
          fontSize="7"
          fontWeight="900"
          letterSpacing="0.4"
        >
          👑 CROWN LEADER
        </text>
      </svg>
    </div>
  );
};

/**
 * "Deputy / Member" (Silver Shield Frame) - Family Honors
 */
export const DeputySilverShieldFrame: React.FC<{
  avatarSrc?: string;
  alt?: string;
  size?: 'sm' | 'md' | 'lg';
}> = ({ avatarSrc = ASSETS.SHEHZADA_AVATAR, alt = 'Avatar', size = 'md' }) => {
  return (
    <div className={`avatar-frame-container size-${size} shrink-0 select-none`}>
      <div
        className="w-[92%] h-[92%] rounded-full pointer-events-none animate-pulse"
        style={{
          gridArea: '1 / 1',
          background:
            'radial-gradient(circle, rgba(226,232,240,0.55) 0%, rgba(59,130,246,0.28) 65%, transparent 82%)',
        }}
      />
      <img
        src={avatarSrc}
        alt={alt}
        referrerPolicy="no-referrer"
        className="avatar-profile-img border-[2px] border-[#E2E8F0] shadow-md bg-[#0F172A]"
      />

      <svg
        className="avatar-frame-overlay drop-shadow-[0_3px_6px_rgba(30,64,175,0.45)]"
        style={{ '--avatar-frame-scale': '1.38' } as React.CSSProperties}
        viewBox="0 0 96 96"
      >
        <defs>
          <linearGradient id="ssSilverGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="45%" stopColor="#CBD5E1" />
            <stop offset="80%" stopColor="#64748B" />
            <stop offset="100%" stopColor="#1E293B" />
          </linearGradient>
        </defs>

        {/* Outer Heraldic Silver Shield Contour */}
        <circle
          cx="48"
          cy="48"
          r="28.5"
          fill="none"
          stroke="url(#ssSilverGrad)"
          strokeWidth="4.5"
        />

        {/* Left & Right Silver Shield Wing Blades */}
        <path
          d="M18,36 L10,48 L18,60 L21,48 Z"
          fill="url(#ssSilverGrad)"
          stroke="#F8FAFC"
          strokeWidth="1"
        />
        <path
          d="M78,36 L86,48 L78,60 L75,48 Z"
          fill="url(#ssSilverGrad)"
          stroke="#F8FAFC"
          strokeWidth="1"
        />

        {/* Top Silver Shield & Sapphire Gem */}
        <polygon
          points="48,5 58,10 55,21 48,25 41,21 38,10"
          fill="url(#ssSilverGrad)"
          stroke="#FFFFFF"
          strokeWidth="1.2"
        />
        <polygon points="48,9 53,15 48,21 43,15" fill="#2563EB" />

        {/* Bottom Ribbon: "SILVER SHIELD" */}
        <rect
          x="21"
          y="73"
          width="54"
          height="13"
          rx="6.5"
          fill="#1E293B"
          stroke="url(#ssSilverGrad)"
          strokeWidth="1.4"
        />
        <text
          x="48"
          y="81.8"
          textAnchor="middle"
          fill="#F8FAFC"
          fontSize="6.9"
          fontWeight="900"
          letterSpacing="0.4"
        >
          🛡️ DEPUTY SHIELD
        </text>
      </svg>
    </div>
  );
};

export const GoldenRoseWingHeartFrame: React.FC<{
  avatarSrc?: string;
  alt?: string;
  size?: 'sm' | 'md' | 'lg';
}> = ({ avatarSrc = ASSETS.SHEHZADA_AVATAR, alt = 'Avatar', size = 'md' }) => {
  const outerCls =
    size === 'sm'
      ? 'w-[74px] h-[74px]'
      : size === 'lg'
      ? 'w-[126px] h-[126px]'
      : 'w-[96px] h-[96px]';
  const imgCls =
    size === 'sm'
      ? 'w-[49px] h-[49px]'
      : size === 'lg'
      ? 'w-[84px] h-[84px]'
      : 'w-[64px] h-[64px]';

  return (
    <div className={`relative ${outerCls} flex items-center justify-center shrink-0 select-none`}>
      <img
        src={resolveAssetUrl(avatarSrc)}
        alt={alt}
        decoding="sync"
        loading="eager"
        referrerPolicy="no-referrer"
        className={`${imgCls} rounded-full object-cover relative z-10 border border-[#FDE047] bg-[#150B29]`}
      />
      <svg
        viewBox="0 0 120 120"
        className="absolute inset-0 w-full h-full z-20 pointer-events-none overflow-visible"
      >
        <defs>
          <linearGradient id="grwGold" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FFFBEB" />
            <stop offset="28%" stopColor="#FEF08A" />
            <stop offset="58%" stopColor="#F59E0B" />
            <stop offset="86%" stopColor="#B45309" />
            <stop offset="100%" stopColor="#FEF08A" />
          </linearGradient>
          <radialGradient id="grwCrimson" cx="0.38" cy="0.32" r="0.68">
            <stop offset="0%" stopColor="#FDA4AF" />
            <stop offset="45%" stopColor="#E11D48" />
            <stop offset="100%" stopColor="#881337" />
          </radialGradient>
        </defs>

        {/* Left & Right 3D Sweeping Golden Wings */}
        <path
          d="M 24,62 C 6,54 -2,36 4,18 C 10,28 18,35 28,38 C 12,34 6,22 14,12 C 20,22 26,29 34,34 Z"
          fill="url(#grwGold)"
          stroke="#78350F"
          strokeWidth="0.6"
        />
        <path
          d="M 96,62 C 114,54 122,36 116,18 C 110,28 102,35 92,38 C 108,34 114,22 106,12 C 100,22 94,29 86,34 Z"
          fill="url(#grwGold)"
          stroke="#78350F"
          strokeWidth="0.6"
        />

        {/* Sculpted 24k Gold Bezel Ring */}
        <circle
          cx="60"
          cy="60"
          r="39.5"
          fill="none"
          stroke="url(#grwGold)"
          strokeWidth="4.6"
        />
        <circle
          cx="60"
          cy="60"
          r="36.8"
          fill="none"
          stroke="#FFFBEB"
          strokeWidth="0.9"
        />

        {/* Crimson & Gold Roses Around Bezel */}
        {[
          { x: 60, y: 20, r: 6.5, fill: 'url(#grwCrimson)' },
          { x: 30, y: 31, r: 5.8, fill: 'url(#grwGold)' },
          { x: 90, y: 31, r: 5.8, fill: 'url(#grwCrimson)' },
          { x: 21, y: 60, r: 6.2, fill: 'url(#grwCrimson)' },
          { x: 99, y: 60, r: 6.2, fill: 'url(#grwGold)' },
          { x: 31, y: 88, r: 5.8, fill: 'url(#grwGold)' },
          { x: 89, y: 88, r: 5.8, fill: 'url(#grwCrimson)' },
        ].map((rose, idx) => (
          <g key={idx} transform={`translate(${rose.x}, ${rose.y})`}>
            <circle r={rose.r} fill={rose.fill} stroke="#FEF08A" strokeWidth="0.8" />
            <circle r={rose.r * 0.52} fill={rose.fill} stroke="#FFFBEB" strokeWidth="0.6" />
          </g>
        ))}

        {/* Bottom Crowned Ruby Heart Emblem */}
        <g transform="translate(60, 99)">
          <path d="M -6,-8 L -3,-13 L 0,-9.5 L 3,-13 L 6,-8 Z" fill="url(#grwGold)" />
          <path
            d="M 0,9 C -2,7 -11,1 -11,-4.5 C -11,-8.5 -7,-10.5 -3.5,-10.5 C -1,-10.5 0,-9 0,-7.5 C 0,-9 1,-10.5 3.5,-10.5 C 7,-10.5 11,-8.5 11,-4.5 C 11,1 2,7 0,9 Z"
            fill="url(#grwCrimson)"
            stroke="url(#grwGold)"
            strokeWidth="1.6"
          />
        </g>
      </svg>
    </div>
  );
};

const BACKPACK_HD_FRAME_ASSET_MAP: Record<
  | 'bp_gold_wing_heart'
  | 'bp_vip1_ice_wolf'
  | 'bp_star_family_rose'
  | 'bp_star_family_crimson'
  | 'bp_emerald_halo_ring'
  | 'bp_solar_halo_ring',
  { src: string; filter?: string; topVipBadge?: string; bottomPlaque?: string }
> = {
  bp_gold_wing_heart: {
    src: resolveAssetUrl('/src/assets/images/frame_rank1_gold_3d_1791365322243.jpg'),
  },
  bp_vip1_ice_wolf: {
    src: resolveAssetUrl('/src/assets/images/frame_rank2_iceblue_3d_1791365331692.jpg'),
    topVipBadge: 'VIP1',
  },
  bp_star_family_rose: {
    src: resolveAssetUrl('/src/assets/images/shop_profile_frame_hd_3d_1791624568731.jpg'),
    filter: 'hue-rotate(325deg) saturate(1.18) brightness(1.06)',
    bottomPlaque: 'Star Family',
  },
  bp_star_family_crimson: {
    src: resolveAssetUrl('/src/assets/images/shop_profile_frame_hd_3d_1791624568731.jpg'),
    bottomPlaque: 'Star Family',
  },
  bp_emerald_halo_ring: {
    src: resolveAssetUrl('/src/assets/images/frame_rank2_iceblue_3d_1791365331692.jpg'),
    filter: 'hue-rotate(310deg) saturate(1.35) brightness(1.08)',
  },
  bp_solar_halo_ring: {
    src: resolveAssetUrl('/src/assets/images/frame_rank1_gold_3d_1791365322243.jpg'),
    filter: 'hue-rotate(-12deg) saturate(1.25) brightness(1.06)',
  },
};

export const BACKPACK_ID_TO_FRAME_STYLE_MAP: Record<
  string,
  keyof typeof BACKPACK_HD_FRAME_ASSET_MAP
> = {
  'bp-frame-1': 'bp_gold_wing_heart',
  'bp-frame-2': 'bp_vip1_ice_wolf',
  'bp-frame-3': 'bp_star_family_rose',
  'bp-frame-4': 'bp_star_family_crimson',
  'bp-frame-5': 'bp_emerald_halo_ring',
  'bp-frame-6': 'bp_solar_halo_ring',
};

export const PIN_BACKPACK_ID_TO_FRAME_STYLE_MAP: Record<
  string,
  'pin_frame_1' | 'pin_frame_2' | 'pin_frame_3' | 'pin_frame_4'
> = {
  'pin-anim-frame-1': 'pin_frame_1',
  'pin-anim-frame-2': 'pin_frame_2',
  'pin-anim-frame-3': 'pin_frame_3',
  'pin-anim-frame-4': 'pin_frame_4',
};

export interface VipTierFrameVisualConfig {
  tier: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
  code: string; // 'VIP1' .. 'VIP8'
  spaceCode: string; // 'VIP 1' .. 'VIP 8'
  frameStyle:
    | 'vip_frame_1'
    | 'vip_frame_2'
    | 'vip_frame_3'
    | 'vip_frame_4'
    | 'vip_frame_5'
    | 'vip_frame_6'
    | 'vip_frame_7'
    | 'vip_frame_8';
  backpackId: string; // 'bp-vip-frame-1' .. 'bp-vip-frame-8'
  title: string;
  crestImage: string;
  ringStop1: string;
  ringStop2: string;
  ringStop3: string;
  wingOuter: string;
  wingInner: string;
  gemLight: string;
  gemMid: string;
  gemDark: string;
  plaqueBg1: string;
  plaqueBg2: string;
  plaqueText: string;
  auraRgba: string;
}

export const VIP_TIER_FRAME_CONFIGS: Record<1 | 2 | 3 | 4 | 5 | 6 | 7 | 8, VipTierFrameVisualConfig> = {
  1: {
    tier: 1,
    code: 'VIP1',
    spaceCode: 'VIP 1',
    frameStyle: 'vip_frame_1',
    backpackId: 'bp-vip-frame-1',
    title: 'VIP 1 Silver Frost Pegasus Frame',
    crestImage: resolveAssetUrl('/src/assets/vip_system/vip_crest_1.png'),
    ringStop1: '#FFFFFF',
    ringStop2: '#38BDF8',
    ringStop3: '#0369A1',
    wingOuter: '#E0F2FE',
    wingInner: '#38BDF8',
    gemLight: '#BAE6FD',
    gemMid: '#38BDF8',
    gemDark: '#0369A1',
    plaqueBg1: '#0284C7',
    plaqueBg2: '#082F49',
    plaqueText: '#FDE047',
    auraRgba: 'rgba(56, 189, 248, 0.50)',
  },
  2: {
    tier: 2,
    code: 'VIP2',
    spaceCode: 'VIP 2',
    frameStyle: 'vip_frame_2',
    backpackId: 'bp-vip-frame-2',
    title: 'VIP 2 Silver-Gold Wolf Frame',
    crestImage: resolveAssetUrl('/src/assets/vip_system/vip_crest_2.png'),
    ringStop1: '#FFFBEB',
    ringStop2: '#F59E0B',
    ringStop3: '#B45309',
    wingOuter: '#FEF08A',
    wingInner: '#F59E0B',
    gemLight: '#FEF08A',
    gemMid: '#F59E0B',
    gemDark: '#78350F',
    plaqueBg1: '#D97706',
    plaqueBg2: '#2D1A05',
    plaqueText: '#FEF08A',
    auraRgba: 'rgba(245, 158, 11, 0.52)',
  },
  3: {
    tier: 3,
    code: 'VIP3',
    spaceCode: 'VIP 3',
    frameStyle: 'vip_frame_3',
    backpackId: 'bp-vip-frame-3',
    title: 'VIP 3 Emerald-Gold Tiger Frame',
    crestImage: resolveAssetUrl('/src/assets/vip_system/vip_crest_3.png'),
    ringStop1: '#FFFBEB',
    ringStop2: '#10B981',
    ringStop3: '#064E3B',
    wingOuter: '#FDE047',
    wingInner: '#10B981',
    gemLight: '#A7F3D0',
    gemMid: '#10B981',
    gemDark: '#064E3B',
    plaqueBg1: '#10B981',
    plaqueBg2: '#06281E',
    plaqueText: '#FFFBEB',
    auraRgba: 'rgba(16, 185, 129, 0.54)',
  },
  4: {
    tier: 4,
    code: 'VIP4',
    spaceCode: 'VIP 4',
    frameStyle: 'vip_frame_4',
    backpackId: 'bp-vip-frame-4',
    title: 'VIP 4 Amethyst Sovereign Frame',
    crestImage: resolveAssetUrl('/src/assets/vip_system/vip_crest_4.png'),
    ringStop1: '#FFFBEB',
    ringStop2: '#A855F7',
    ringStop3: '#581C87',
    wingOuter: '#FDE047',
    wingInner: '#A855F7',
    gemLight: '#E9D5FF',
    gemMid: '#A855F7',
    gemDark: '#581C87',
    plaqueBg1: '#9333EA',
    plaqueBg2: '#2E1065',
    plaqueText: '#FEF08A',
    auraRgba: 'rgba(168, 85, 247, 0.56)',
  },
  5: {
    tier: 5,
    code: 'VIP5',
    spaceCode: 'VIP 5',
    frameStyle: 'vip_frame_5',
    backpackId: 'bp-vip-frame-5',
    title: 'VIP 5 Sapphire-Gold Griffin Frame',
    crestImage: resolveAssetUrl('/src/assets/vip_system/vip_crest_5.png'),
    ringStop1: '#FFFBEB',
    ringStop2: '#3B82F6',
    ringStop3: '#1E3A8A',
    wingOuter: '#FACC15',
    wingInner: '#3B82F6',
    gemLight: '#BFDBFE',
    gemMid: '#3B82F6',
    gemDark: '#1E3A8A',
    plaqueBg1: '#2563EB',
    plaqueBg2: '#0F2352',
    plaqueText: '#FEF08A',
    auraRgba: 'rgba(59, 130, 246, 0.60)',
  },
  6: {
    tier: 6,
    code: 'VIP6',
    spaceCode: 'VIP 6',
    frameStyle: 'vip_frame_6',
    backpackId: 'bp-vip-frame-6',
    title: 'VIP 6 Magenta-Gold Lion Frame',
    crestImage: resolveAssetUrl('/src/assets/vip_system/vip_crest_6.png'),
    ringStop1: '#FFFBEB',
    ringStop2: '#EC4899',
    ringStop3: '#831843',
    wingOuter: '#FDE047',
    wingInner: '#EC4899',
    gemLight: '#FBCFE8',
    gemMid: '#EC4899',
    gemDark: '#831843',
    plaqueBg1: '#DB2777',
    plaqueBg2: '#3A102D',
    plaqueText: '#FEF08A',
    auraRgba: 'rgba(236, 72, 153, 0.62)',
  },
  7: {
    tier: 7,
    code: 'VIP7',
    spaceCode: 'VIP 7',
    frameStyle: 'vip_frame_7',
    backpackId: 'bp-vip-frame-7',
    title: 'VIP 7 Solar Flame Phoenix Frame',
    crestImage: resolveAssetUrl('/src/assets/vip_system/vip_crest_7.png'),
    ringStop1: '#FFFBEB',
    ringStop2: '#EF4444',
    ringStop3: '#7F1D1D',
    wingOuter: '#FDE047',
    wingInner: '#EF4444',
    gemLight: '#FEF08A',
    gemMid: '#EF4444',
    gemDark: '#7F1D1D',
    plaqueBg1: '#DC2626',
    plaqueBg2: '#3D180A',
    plaqueText: '#FEF08A',
    auraRgba: 'rgba(239, 68, 68, 0.68)',
  },
  8: {
    tier: 7,
    code: 'VIP7',
    spaceCode: 'VIP 7',
    frameStyle: 'vip_frame_7',
    backpackId: 'bp-vip-frame-7',
    title: 'VIP 7 Solar Flame Phoenix Frame',
    crestImage: resolveAssetUrl('/src/assets/vip_system/vip_crest_7.png'),
    ringStop1: '#FFFBEB',
    ringStop2: '#EF4444',
    ringStop3: '#7F1D1D',
    wingOuter: '#FDE047',
    wingInner: '#EF4444',
    gemLight: '#FEF08A',
    gemMid: '#EF4444',
    gemDark: '#7F1D1D',
    plaqueBg1: '#DC2626',
    plaqueBg2: '#3D180A',
    plaqueText: '#FEF08A',
    auraRgba: 'rgba(239, 68, 68, 0.68)',
  },
};

export const VIP_BACKPACK_ID_TO_STYLE_MAP: Record<
  string,
  'vip_frame_1' | 'vip_frame_2' | 'vip_frame_3' | 'vip_frame_4' | 'vip_frame_5' | 'vip_frame_6' | 'vip_frame_7' | 'vip_frame_8'
> = {
  'bp-vip-frame-1': 'vip_frame_1',
  'bp-vip-frame-2': 'vip_frame_2',
  'bp-vip-frame-3': 'vip_frame_3',
  'bp-vip-frame-4': 'vip_frame_4',
  'bp-vip-frame-5': 'vip_frame_5',
  'bp-vip-frame-6': 'vip_frame_6',
  'bp-vip-frame-7': 'vip_frame_7',
  'bp-vip-frame-8': 'vip_frame_7',
};

/**
 * 1:1 VIP 1 to VIP 7 Sculpted Winged Avatar Frame Component
 * Renders the authentic extracted transparent `vip_frame_1..7` frame cleanly centered
 * over the user's circular avatar across Profile DP, Voice Room Mic Seats, Backpack, and Rankings.
 */
export const VipTierAvatarFrame: React.FC<{
  tier: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
  avatarSrc?: string;
  alt?: string;
  size?: 'xs' | 'seat' | 'sm' | 'md' | 'lg';
  hideInnerPhoto?: boolean;
}> = ({
  tier,
  avatarSrc = ASSETS.SHEHZADA_AVATAR,
  alt = 'VIP Avatar',
  size = 'md',
  hideInnerPhoto = false,
}) => {
  const clampedTier = Math.min(7, Math.max(1, tier || 1)) as 1 | 2 | 3 | 4 | 5 | 6 | 7;
  const cfg = VIP_TIER_FRAME_CONFIGS[clampedTier] || VIP_TIER_FRAME_CONFIGS[1];

  return (
    <div className={`avatar-frame-container size-${size} shrink-0 select-none`}>
      {/* Ambient Static Glow Behind Ring */}
      <div
        className="w-[90%] h-[90%] rounded-full pointer-events-none"
        style={{
          gridArea: '1 / 1',
          background: `radial-gradient(circle, ${cfg.auraRgba} 0%, transparent 74%)`,
        }}
      />

      {/* Layer 1 (z-index: 1): User Profile Image or Empty Dark Preview Core */}
      {hideInnerPhoto ? (
        <div
          className="avatar-profile-img"
          style={{
            background: 'radial-gradient(circle at 50% 40%, #171821 0%, #0E0F14 100%)',
          }}
        />
      ) : (
        <img
          src={resolveAssetUrl(avatarSrc)}
          alt={alt}
          decoding="sync"
          loading="eager"
          referrerPolicy="no-referrer"
          className="avatar-profile-img bg-[#0B0914]"
        />
      )}

      {/* Layer 2 (z-index: 10): Pure Extracted VIP 1-7 Transparent Avatar Frame */}
      <img
        src={resolveAssetUrl(`/src/assets/vip_system/vip_frame_${clampedTier}.png`)}
        alt={`VIP ${clampedTier} Frame`}
        decoding="sync"
        loading="eager"
        className="pointer-events-none select-none !bg-transparent"
        style={{
          gridArea: '1 / 1',
          width: '142%',
          height: '142%',
          justifySelf: 'center',
          alignSelf: 'center',
          objectFit: 'contain',
          zIndex: 10,
          filter: `drop-shadow(0 2px 6px ${cfg.auraRgba})`,
          imageRendering: '-webkit-optimize-contrast',
        }}
      />
    </div>
  );
};

/**
 * Automatic Responsive CSS + JavaScript Fit Logic for Avatar Frames:
 * Ensures avatar frames fit automatically over the profile picture using:
 * - position: relative on the container
 * - z-index: 1 with object-fit: cover for the avatar image
 * - z-index: 2 for the overlay frame so it aligns perfectly without manual adjustments
 */
export function autoFitAvatarFrame(containerEl: HTMLElement | null): void {
  if (!containerEl) return;

  // 1. Ensure relative container with visible overflow for outer frame wings/crowns
  containerEl.style.position = 'relative';
  containerEl.style.overflow = 'visible';

  // 2. Lock Profile Image to 84% of container size, centered at (50%, 50%) with z-index: 1 and object-fit: cover
  const profileImg = containerEl.querySelector('.avatar-profile-img') as HTMLImageElement | null;
  if (profileImg) {
    profileImg.style.width = '84%';
    profileImg.style.height = '84%';
    profileImg.style.borderRadius = '50%';
    profileImg.style.objectFit = 'cover';
    profileImg.style.position = 'absolute';
    profileImg.style.top = '50%';
    profileImg.style.left = '50%';
    profileImg.style.transform = 'translate(-50%, -50%)';
    profileImg.style.zIndex = '1';
  }

  // 3. Lock Frame Overlay to width: 100%; height: 100%; position: absolute; top: 0; left: 0; z-index: 2; pointer-events: none;
  const frameOverlays = containerEl.querySelectorAll(
    '.avatar-frame-overlay, .avatar-frame-overlay-outset'
  );
  frameOverlays.forEach((node) => {
    const el = node as HTMLElement;
    el.style.width = '100%';
    el.style.height = '100%';
    el.style.position = 'absolute';
    el.style.top = '0';
    el.style.left = '0';
    el.style.objectFit = 'contain';
    el.style.zIndex = '2';
    el.style.pointerEvents = 'none';

    // Automatic aspect-ratio & aperture fit when frame is an image
    if (el instanceof HTMLImageElement) {
      const syncAspectFit = () => {
        if (el.classList.contains('pin-animated-frame')) {
          containerEl.style.setProperty('--avatar-frame-scale', '1.60');
          containerEl.style.setProperty('--avatar-photo-ratio', '84%');
          return;
        }
        if (el.classList.contains('halloween-animated-frame')) {
          containerEl.style.setProperty('--avatar-frame-scale', '1.50');
          containerEl.style.setProperty('--avatar-photo-ratio', '84%');
          return;
        }
        if (el.classList.contains('custom-uploaded-frame')) {
          containerEl.style.setProperty('--avatar-frame-scale', '1');
          containerEl.style.setProperty('--avatar-photo-ratio', '84%');
          return;
        }
        const nw = el.naturalWidth || 100;
        const nh = el.naturalHeight || 100;
        const ratio = nw > 0 && nh > 0 ? Math.max(nw / nh, nh / nw) : 1;
        // Scale outer 3D frame so its inner circular aperture matches the 84% profile image with zero inner gap
        const autoScale = ratio > 1.08 ? Math.min(1.38, 1.24 * ratio) : 1.24;
        containerEl.style.setProperty('--avatar-frame-scale', autoScale.toFixed(2));
        containerEl.style.setProperty('--avatar-photo-ratio', '84%');
      };
      if (el.complete && el.naturalWidth > 0) {
        syncAspectFit();
      } else {
        el.addEventListener('load', syncAspectFit, { once: true });
      }
    }
  });
}

export function autoFitAllAvatarFrames(): void {
  if (typeof document === 'undefined') return;
  document.querySelectorAll('.avatar-frame-container').forEach((el) => {
    autoFitAvatarFrame(el as HTMLElement);
  });
}

if (typeof window !== 'undefined') {
  (
    window as unknown as {
      autoFitAvatarFrame: typeof autoFitAvatarFrame;
      autoFitAllAvatarFrames: typeof autoFitAllAvatarFrames;
    }
  ).autoFitAvatarFrame = autoFitAvatarFrame;
  (
    window as unknown as {
      autoFitAvatarFrame: typeof autoFitAvatarFrame;
      autoFitAllAvatarFrames: typeof autoFitAllAvatarFrames;
    }
  ).autoFitAllAvatarFrames = autoFitAllAvatarFrames;
}

export const BackpackHd3DAvatarFrame: React.FC<{
  variant: keyof typeof BACKPACK_HD_FRAME_ASSET_MAP;
  avatarSrc?: string;
  alt?: string;
  size?: 'xs' | 'seat' | 'sm' | 'md' | 'lg';
}> = ({ variant, avatarSrc = ASSETS.SHEHZADA_AVATAR, alt = 'Avatar', size = 'md' }) => {
  const cfg = BACKPACK_HD_FRAME_ASSET_MAP[variant] || BACKPACK_HD_FRAME_ASSET_MAP.bp_star_family_rose;
  const containerRef = React.useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    autoFitAvatarFrame(el);
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(() => autoFitAvatarFrame(el));
      ro.observe(el);
      return () => ro.disconnect();
    }
  }, [variant, avatarSrc, size]);

  return (
    <div
      ref={containerRef}
      className={`avatar-frame-container size-${size} shrink-0 select-none`}
      style={{ '--avatar-frame-scale': '1.24' } as React.CSSProperties}
    >
      {/* Inner User Portrait Photo (width: 84%; height: 84%; border-radius: 50%; object-fit: cover; position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); z-index: 1;) */}
      <img
        src={resolveAssetUrl(avatarSrc)}
        alt={alt}
        decoding="sync"
        loading="eager"
        referrerPolicy="no-referrer"
        className="avatar-profile-img bg-[#150B29]"
      />

      {/* Outer HD 3D Backpack Frame Overlay (width: 100%; height: 100%; position: absolute; top: 0; left: 0; z-index: 2; pointer-events: none;) */}
      <img
        src={cfg.src}
        alt={variant}
        decoding="sync"
        loading="eager"
        referrerPolicy="no-referrer"
        onLoad={() => autoFitAvatarFrame(containerRef.current)}
        className="avatar-frame-overlay"
        style={{
          filter: cfg.filter,
          maskImage:
            'radial-gradient(circle at 50% 50%, transparent 0%, transparent 37%, #000000 41%, #000000 72%, transparent 98%)',
          WebkitMaskImage:
            'radial-gradient(circle at 50% 50%, transparent 0%, transparent 37%, #000000 41%, #000000 72%, transparent 98%)',
        }}
      />

      {cfg.topVipBadge && (
        <span
          className={`self-start justify-self-center ${
            size === 'xs' ? '-mt-0.5 text-[5.5px] px-1' : 'mt-0 text-[7px] px-1.5'
          } z-30 py-[0.5px] rounded-[3px] border border-[#A5F3FC] font-black text-[#E0F2FE] leading-tight pointer-events-none`}
          style={{
            gridArea: '1 / 1',
            background: 'linear-gradient(180deg, #0284C7 0%, #0369A1 100%)',
          }}
        >
          {cfg.topVipBadge}
        </span>
      )}

      {cfg.bottomPlaque && (
        <span
          className={`self-end justify-self-center ${
            size === 'xs'
              ? 'mb-0 text-[5px]'
              : size === 'seat'
              ? 'mb-0.5 text-[6px]'
              : 'mb-1 text-[6.5px]'
          } z-30 font-black text-[#FEF08A] tracking-tight drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] pointer-events-none`}
          style={{ gridArea: '1 / 1' }}
        >
          {cfg.bottomPlaque}
        </span>
      )}
    </div>
  );
};

/**
 * Universal Profile Avatar Frame Renderer (#active-frame-slot) that automatically renders
 * whichever Official / Shop / Backpack Frame is currently equipped on the user's profile
 * across Profile Page, Voice Room Mic Seats (No.1 to No.15), and Rank Lists!
 */
export const ProfileAvatarFrameRenderer: React.FC<{
  userProfile: UserProfileData;
  size?: 'xs' | 'seat' | 'sm' | 'md' | 'lg';
  onClick?: () => void;
}> = ({ userProfile, size = 'md', onClick }) => {
  const rootRef = React.useRef<HTMLDivElement | null>(null);
  const [, setCloudMediaTick] = useState(0);

  useEffect(() => {
    const onCloudCosmeticUpdate = () => setCloudMediaTick((t) => t + 1);
    window.addEventListener('waki-real-backpack-updated', onCloudCosmeticUpdate);
    window.addEventListener('yamistar-real-shop-updated', onCloudCosmeticUpdate);
    return () => {
      window.removeEventListener('waki-real-backpack-updated', onCloudCosmeticUpdate);
      window.removeEventListener('yamistar-real-shop-updated', onCloudCosmeticUpdate);
    };
  }, []);

  const avatarSrc = userProfile.avatar || ASSETS.SHEHZADA_AVATAR;
  const bpFrameId = userProfile.equippedBackpackItems?.frame;

  const isFrameExplicitlyRemoved =
    userProfile.equippedFrame === 'none' ||
    (!userProfile.equippedFrame && userProfile.frameStyle === 'none');

  const rawStyle = isFrameExplicitlyRemoved
    ? 'none'
    : userProfile.equippedFrame ||
      userProfile.frameStyle ||
      (bpFrameId &&
        (PIN_BACKPACK_ID_TO_FRAME_STYLE_MAP[bpFrameId] ||
          BACKPACK_ID_TO_FRAME_STYLE_MAP[bpFrameId] ||
          VIP_BACKPACK_ID_TO_STYLE_MAP[bpFrameId] ||
          encodeShopFrameStyleForCloud(bpFrameId))) ||
      'pin_frame_1';
  const style =
    rawStyle in PIN_BACKPACK_ID_TO_FRAME_STYLE_MAP
      ? PIN_BACKPACK_ID_TO_FRAME_STYLE_MAP[rawStyle]
      : rawStyle in BACKPACK_ID_TO_FRAME_STYLE_MAP
      ? BACKPACK_ID_TO_FRAME_STYLE_MAP[rawStyle]
      : rawStyle in VIP_BACKPACK_ID_TO_STYLE_MAP
      ? VIP_BACKPACK_ID_TO_STYLE_MAP[rawStyle]
      : rawStyle;
  const activeFrameSlotId = isFrameExplicitlyRemoved ? 'none' : bpFrameId || style || 'pin-anim-frame-1';

  const effectiveCustomFrameUrl = isFrameExplicitlyRemoved
    ? null
    : resolveCustomFrameMediaUrl(style, userProfile.uid, userProfile.customFrameUrl);

  const hasRingEquipped = Boolean(
    userProfile.equippedRing || userProfile.equippedBackpackItems?.ring
  );

  useEffect(() => {
    if (rootRef.current) {
      autoFitAvatarFrame(rootRef.current);
    }
  }, [style, activeFrameSlotId, effectiveCustomFrameUrl, size]);

  const renderBaseFrame = () => {
    if (isFrameExplicitlyRemoved || style === 'none') {
      return (
        <div
          ref={rootRef}
          className={`avatar-frame-container size-${size} shrink-0 select-none`}
        >
          <img
            src={resolveAssetUrl(avatarSrc)}
            alt={userProfile.nickname}
            decoding="sync"
            loading="eager"
            referrerPolicy="no-referrer"
            className="avatar-profile-img bg-[#150B29] border border-black/10"
          />
        </div>
      );
    }

    const pinAnimatedUrl =
      style in PIN_ANIMATED_FRAME_URLS
        ? PIN_ANIMATED_FRAME_URLS[style as keyof typeof PIN_ANIMATED_FRAME_URLS]
        : effectiveCustomFrameUrl && effectiveCustomFrameUrl.includes('/assets/pin_frames/')
        ? effectiveCustomFrameUrl
        : null;

    if (pinAnimatedUrl) {
      return (
        <div
          ref={rootRef}
          className={`avatar-frame-container size-${size} shrink-0 select-none`}
          style={{ '--avatar-frame-scale': '1.60' } as React.CSSProperties}
        >
          <img
            src={resolveAssetUrl(avatarSrc)}
            alt={userProfile.nickname}
            decoding="sync"
            loading="eager"
            referrerPolicy="no-referrer"
            className="avatar-profile-img bg-[#150B29]"
          />
          <img
            src={resolveAssetUrl(pinAnimatedUrl)}
            alt="Animated Avatar Frame"
            decoding="sync"
            loading="eager"
            referrerPolicy="no-referrer"
            onLoad={() => autoFitAvatarFrame(rootRef.current)}
            className="avatar-frame-overlay pin-animated-frame"
          />
        </div>
      );
    }

    if (
      effectiveCustomFrameUrl &&
      effectiveCustomFrameUrl.includes('/assets/halloween_frames/')
    ) {
      return (
        <div
          ref={rootRef}
          className={`avatar-frame-container size-${size} shrink-0 select-none`}
          style={{ '--avatar-frame-scale': '1.50' } as React.CSSProperties}
        >
          <img
            src={resolveAssetUrl(avatarSrc)}
            alt={userProfile.nickname}
            decoding="sync"
            loading="eager"
            referrerPolicy="no-referrer"
            className="avatar-profile-img bg-[#150B29]"
          />
          <img
            src={resolveAssetUrl(effectiveCustomFrameUrl)}
            alt="Animated Halloween Avatar Frame"
            decoding="sync"
            loading="eager"
            referrerPolicy="no-referrer"
            onLoad={() => autoFitAvatarFrame(rootRef.current)}
            className="avatar-frame-overlay halloween-animated-frame"
          />
        </div>
      );
    }

    if (effectiveCustomFrameUrl && isUsableRenderMediaUrl(effectiveCustomFrameUrl)) {
      return (
        <div
          ref={rootRef}
          className={`avatar-frame-container size-${size} shrink-0 select-none`}
        >
          {/* Profile Image (z-index: 1; border-radius: 50%; object-fit: cover;) */}
          <img
            src={resolveAssetUrl(avatarSrc)}
            alt={userProfile.nickname}
            decoding="sync"
            loading="eager"
            referrerPolicy="no-referrer"
            className="avatar-profile-img bg-[#150B29]"
          />
          {/* Custom Frame Overlay (z-index: 2; width: 100%; height: 100%; object-fit: contain;) */}
          <img
            src={resolveAssetUrl(effectiveCustomFrameUrl)}
            alt="Custom Equipped Frame"
            decoding="sync"
            loading="eager"
            referrerPolicy="no-referrer"
            onLoad={() => autoFitAvatarFrame(rootRef.current)}
            className="avatar-frame-overlay custom-uploaded-frame"
          />
        </div>
      );
    }

    if (typeof style === 'string' && style.startsWith('sf_')) {
      return (
        <div
          ref={rootRef}
          className={`avatar-frame-container size-${size} shrink-0 select-none`}
          style={{ '--avatar-frame-scale': '1.60' } as React.CSSProperties}
        >
          <img
            src={resolveAssetUrl(avatarSrc)}
            alt={userProfile.nickname}
            decoding="sync"
            loading="eager"
            referrerPolicy="no-referrer"
            className="avatar-profile-img bg-[#150B29]"
          />
          <img
            src={resolveAssetUrl(PIN_ANIMATED_FRAME_URLS.pin_frame_1)}
            alt="Animated Avatar Frame"
            decoding="sync"
            loading="eager"
            referrerPolicy="no-referrer"
            onLoad={() => autoFitAvatarFrame(rootRef.current)}
            className="avatar-frame-overlay pin-animated-frame"
          />
        </div>
      );
    }

    if (style in BACKPACK_HD_FRAME_ASSET_MAP && style !== 'bp_gold_wing_heart') {
      return (
        <BackpackHd3DAvatarFrame
          variant={style as keyof typeof BACKPACK_HD_FRAME_ASSET_MAP}
          avatarSrc={avatarSrc}
          alt={userProfile.nickname}
          size={size}
        />
      );
    }

    if (
      style === 'vip_frame_1' ||
      style === 'vip_frame_2' ||
      style === 'vip_frame_3' ||
      style === 'vip_frame_4' ||
      style === 'vip_frame_5' ||
      style === 'vip_frame_6' ||
      style === 'vip_frame_7' ||
      style === 'vip_frame_8'
    ) {
      const vipTierNum = Number(style.replace('vip_frame_', '')) as 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
      return (
        <VipTierAvatarFrame
          tier={vipTierNum}
          avatarSrc={avatarSrc}
          alt={userProfile.nickname}
          size={size}
        />
      );
    }

    const mappedSize: 'sm' | 'md' | 'lg' =
      size === 'xs' || size === 'seat' || size === 'sm'
        ? 'sm'
        : size === 'lg'
        ? 'lg'
        : 'md';

    const innerFrame = () => {
      switch (style) {
        case 'customer_care':
          return (
            <CustomerCareSpecialFrame
              avatarSrc={avatarSrc}
              alt={userProfile.nickname}
              size={mappedSize}
            />
          );
        case 'coin_seller':
          return (
            <CoinSellerGoldDollarFrame
              avatarSrc={avatarSrc}
              alt={userProfile.nickname}
              size={mappedSize}
            />
          );
        case 'crown_leader':
          return (
            <CrownLeaderGoldWingsFrame
              avatarSrc={avatarSrc}
              alt={userProfile.nickname}
              size={mappedSize}
            />
          );
        case 'silver_shield':
          return (
            <DeputySilverShieldFrame
              avatarSrc={avatarSrc}
              alt={userProfile.nickname}
              size={mappedSize}
            />
          );
        case 'bp_gold_wing_heart':
          return (
            <GoldenRoseWingHeartFrame
              avatarSrc={avatarSrc}
              alt={userProfile.nickname}
              size={mappedSize}
            />
          );
        case 'wing_star':
          return <StarRoomWingedFrame avatarSrc={avatarSrc} alt={userProfile.nickname} />;
        case 'dragon_crown':
        default:
          return <ShehzadaDragonCrownFrame avatarSrc={avatarSrc} alt={userProfile.nickname} />;
      }
    };

    if (size === 'xs') {
      return (
        <div className="avatar-frame-container size-xs">
          <div
            className="scale-[0.58] origin-center overflow-visible"
            style={{ gridArea: '1 / 1', display: 'inline-grid', placeItems: 'center' }}
          >
            {innerFrame()}
          </div>
        </div>
      );
    }

    if (size === 'seat') {
      return (
        <div className="avatar-frame-container size-seat">
          <div
            className={`${
              style === 'wing_star' ? 'scale-100' : 'scale-[0.82]'
            } origin-center overflow-visible`}
            style={{ gridArea: '1 / 1', display: 'inline-grid', placeItems: 'center' }}
          >
            {innerFrame()}
          </div>
        </div>
      );
    }

    return <div className={`avatar-frame-container size-${size}`}>{innerFrame()}</div>;
  };

  const wrappedContent = (
    <div className={`avatar-frame-container size-${size}`}>
      {renderBaseFrame()}
      {hasRingEquipped && size !== 'xs' && (
        <span
          title="Equipped Diamond Ring"
          className="self-end justify-self-end -mb-0.5 -mr-0.5 z-30 w-4 h-4 rounded-full bg-gradient-to-br from-[#F472B6] to-[#9333EA] border border-[#FEF08A] text-[8.5px] flex items-center justify-center shadow"
          style={{ gridArea: '1 / 1' }}
        >
          💍
        </span>
      )}
    </div>
  );

  if (onClick) {
    return (
      <button
        id={size === 'md' ? 'active-frame-slot' : undefined}
        data-active-id={activeFrameSlotId}
        type="button"
        onClick={onClick}
        className={`avatar-frame-container size-${size} shrink-0 focus:outline-none active:scale-95 transition-transform`}
      >
        {wrappedContent}
      </button>
    );
  }

  return (
    <div
      id={size === 'md' ? 'active-frame-slot' : undefined}
      data-active-id={activeFrameSlotId}
      className={`avatar-frame-container size-${size} shrink-0`}
    >
      {wrappedContent}
    </div>
  );
};

/**
 * Renders the Auto-Injected Official Title Tags, Status Tags, Verified Badges & Backpack Target Slots
 * (#active-ring-slot, #active-keepsake-slot, #active-car-slot, #active-entrance-slot) on User Profile & Room
 */
export const ProfileEquippedTagsRow: React.FC<{
  userProfile: UserProfileData;
  compact?: boolean;
}> = ({ userProfile, compact = false }) => {
  const frameStyle = userProfile.frameStyle;
  const equippedBp = userProfile.equippedBackpackItems;

  return (
    <div className={`flex items-center flex-wrap gap-1 ${compact ? 'mt-0.5' : 'mt-1.5'}`}>
      {/* Target Slots for Backpack State Management (applyToTargetSlot) */}
      <span
        id="active-ring-slot"
        data-active-id={equippedBp?.ring || ''}
        className={
          equippedBp?.ring
            ? 'inline-flex items-center gap-1 px-2 py-[1.5px] rounded-full text-[9px] font-extrabold text-[#FCE7F3] border border-[#F472B6]/60 bg-[#4A0E36]'
            : 'hidden'
        }
      >
        {equippedBp?.ring && <span>💍 Ring Equipped</span>}
      </span>

      <span
        id="active-keepsake-slot"
        data-active-id={equippedBp?.keepsake || ''}
        className={
          equippedBp?.keepsake
            ? 'inline-flex items-center gap-1 px-2 py-[1.5px] rounded-full text-[9px] font-extrabold text-[#A7F3D0] border border-[#34D399]/60 bg-[#064E3B]'
            : 'hidden'
        }
      >
        {equippedBp?.keepsake && <span>⏳ Keepsake Active</span>}
      </span>

      <span
        id="active-car-slot"
        data-active-id={equippedBp?.car || ''}
        className={
          equippedBp?.car
            ? 'inline-flex items-center gap-1 px-2 py-[1.5px] rounded-full text-[9px] font-extrabold text-[#FEF08A] border border-[#FACC15]/60 bg-[#3B1D7A]'
            : 'hidden'
        }
      >
        {equippedBp?.car && <span>🏎️ VIP Car Ready</span>}
      </span>

      <span
        id="active-entrance-slot"
        data-active-id={equippedBp?.entrance || equippedBp?.entry_effect || ''}
        className={
          equippedBp?.entrance || equippedBp?.entry_effect
            ? 'inline-flex items-center gap-1 px-2 py-[1.5px] rounded-full text-[9px] font-extrabold text-[#FDE047] border border-[#EF4444]/60 bg-[#450A0A]'
            : 'hidden'
        }
      >
        {(equippedBp?.entrance || equippedBp?.entry_effect) && <span>🦁 Entrance Show</span>}
      </span>

      <span
        id="active-entry_effect-slot"
        data-active-id={equippedBp?.entry_effect || equippedBp?.entrance || ''}
        className="hidden"
      />

      {/* 1. Customer Care: Official Helpdesk + Verified Headset Badge */}
      {(frameStyle === 'customer_care' || userProfile.equippedBadgeId === 'headset_verified') && (
        <span
          className="inline-flex items-center gap-1 px-2 py-[2px] rounded-full text-[9.5px] font-black text-white shadow-2xs border border-[#A5F3FC]"
          style={{
            background: 'linear-gradient(90deg, #0891B2 0%, #06B6D4 55%, #0D9488 100%)',
          }}
        >
          <span>🎧</span>
          <span>Official Helpdesk</span>
          <span className="w-3 h-3 rounded-full bg-white text-[#0891B2] inline-flex items-center justify-center text-[8px] font-black">
            ✓
          </span>
        </span>
      )}

      {/* 2. Coin Seller: Verified Trader Status Tag + Gold-Dollar Badge */}
      {(frameStyle === 'coin_seller' || userProfile.equippedBadgeId === 'trader_verified') && (
        <span
          className="inline-flex items-center gap-1 px-2 py-[2px] rounded-full text-[9.5px] font-black text-[#451A03] shadow-2xs border border-[#FEF08A]"
          style={{
            background: 'linear-gradient(90deg, #FDE047 0%, #FACC15 50%, #F59E0B 100%)',
          }}
        >
          <span className="w-3.5 h-3.5 rounded-full bg-[#15803D] text-[#FEF08A] inline-flex items-center justify-center text-[8.5px] font-black">
            $
          </span>
          <span>Verified Trader</span>
          <span className="text-[#15803D] font-black">✓</span>
        </span>
      )}

      {/* 3. Family Honors: Crown Leader / Deputy Shield */}
      {frameStyle === 'crown_leader' && (
        <span
          className="inline-flex items-center gap-1 px-2 py-[2px] rounded-full text-[9.5px] font-black text-[#FEF08A] shadow-2xs border border-[#FDE047]"
          style={{
            background: 'linear-gradient(90deg, #9A3412 0%, #EA580C 50%, #B45309 100%)',
          }}
        >
          <span>👑</span>
          <span>Crown Leader</span>
        </span>
      )}

      {frameStyle === 'silver_shield' && (
        <span
          className="inline-flex items-center gap-1 px-2 py-[2px] rounded-full text-[9.5px] font-black text-white shadow-2xs border border-[#CBD5E1]"
          style={{
            background: 'linear-gradient(90deg, #334155 0%, #64748B 50%, #1E293B 100%)',
          }}
        >
          <span>🛡️</span>
          <span>Deputy / Member</span>
        </span>
      )}

      {/* 4. Equipped VIP Entry / Vehicle Mount Badge */}
      {userProfile.equippedEntryMount && !compact && (
        <span
          className="inline-flex items-center gap-1 px-2 py-[2px] rounded-full text-[9px] font-extrabold text-[#FEF08A] border border-[#F59E0B]/60 bg-[#2E1065]"
        >
          <span>
            {userProfile.equippedEntryMount === 'royal_chariot'
              ? '🐎 Royal Chariot'
              : userProfile.equippedEntryMount === 'dragon_entry'
              ? '🐉 Dragon Entry'
              : '🪽 Star Wings'}
          </span>
        </span>
      )}
    </div>
  );
};

// ============================================================================
// 2. ARTWORK PREVIEW RENDERER FOR SHOP CARDS (FRAMES, MOUNTS, SVGA GIFTS, BANNERS)
// ============================================================================

export const ShopItemPreviewGraphic: React.FC<{
  item: ShopCatalogItem;
  userAvatar?: string;
}> = ({ item, userAvatar = ASSETS.SHEHZADA_AVATAR }) => {
  if (item.frameStyle) {
    switch (item.frameStyle) {
      case 'customer_care':
        return <CustomerCareSpecialFrame avatarSrc={userAvatar} size="sm" />;
      case 'coin_seller':
        return <CoinSellerGoldDollarFrame avatarSrc={userAvatar} size="sm" />;
      case 'crown_leader':
        return <CrownLeaderGoldWingsFrame avatarSrc={userAvatar} size="sm" />;
      case 'silver_shield':
        return <DeputySilverShieldFrame avatarSrc={userAvatar} size="sm" />;
      case 'bp_gold_wing_heart':
        return <GoldenRoseWingHeartFrame avatarSrc={userAvatar} size="sm" />;
      case 'wing_star':
        return <StarRoomWingedFrame avatarSrc={userAvatar} />;
      default:
        return <ShehzadaDragonCrownFrame avatarSrc={userAvatar} />;
    }
  }

  if (item.entryMount) {
    return (
      <div className="w-[68px] h-[64px] flex items-center justify-center relative">
        {item.entryMount === 'royal_chariot' && (
          <svg viewBox="0 0 80 72" className="w-full h-full drop-shadow-[0_3px_6px_rgba(245,158,11,0.5)]">
            <circle cx="40" cy="36" r="28" fill="#F59E0B" fillOpacity="0.2" />
            {/* Chariot Body */}
            <path
              d="M18,44 Q20,22 42,24 L58,24 Q64,36 56,48 L22,48 Z"
              fill="#FACC15"
              stroke="#FEF08A"
              strokeWidth="1.5"
            />
            {/* Royal Canopy Crown */}
            <polygon points="28,24 40,10 52,24" fill="#EF4444" stroke="#FDE047" strokeWidth="1.2" />
            {/* Golden Wings */}
            <path d="M16,32 Q4,20 10,12 Q22,18 28,28 Z" fill="#FEF08A" />
            <path d="M60,32 Q74,20 68,12 Q56,18 50,28 Z" fill="#FEF08A" />
            {/* Spinning Chariot Wheels */}
            <circle cx="28" cy="50" r="8" fill="#78350F" stroke="#FDE047" strokeWidth="2" />
            <circle cx="52" cy="50" r="8" fill="#78350F" stroke="#FDE047" strokeWidth="2" />
          </svg>
        )}
        {item.entryMount === 'dragon_entry' && (
          <svg viewBox="0 0 80 72" className="w-full h-full drop-shadow-[0_3px_6px_rgba(239,68,68,0.55)]">
            <circle cx="40" cy="36" r="28" fill="#EF4444" fillOpacity="0.22" />
            {/* Coiled Fire Dragon */}
            <path
              d="M16,52 C10,32 28,14 44,20 C60,26 66,14 56,8 C70,14 72,36 54,44 C38,50 48,60 64,54"
              fill="none"
              stroke="#F59E0B"
              strokeWidth="5.5"
              strokeLinecap="round"
            />
            <path
              d="M16,52 C10,32 28,14 44,20 C60,26 66,14 56,8"
              fill="none"
              stroke="#EF4444"
              strokeWidth="2.8"
              strokeDasharray="4 3"
            />
            <polygon points="40,14 50,8 48,20" fill="#FEF08A" />
            <circle cx="45" cy="14" r="2" fill="#DC2626" />
          </svg>
        )}
        {item.entryMount === 'star_wings' && (
          <svg viewBox="0 0 80 72" className="w-full h-full drop-shadow-[0_3px_6px_rgba(56,189,248,0.55)]">
            <circle cx="40" cy="36" r="28" fill="#38BDF8" fillOpacity="0.22" />
            {/* Celestial Left & Right Wings */}
            <path
              d="M36,42 C18,38 6,24 10,12 C18,22 26,26 36,30 Z"
              fill="#38BDF8"
              stroke="#E0F2FE"
              strokeWidth="1.2"
            />
            <path
              d="M44,42 C62,38 74,24 70,12 C62,22 54,26 44,30 Z"
              fill="#38BDF8"
              stroke="#E0F2FE"
              strokeWidth="1.2"
            />
            {/* Center 3D Star */}
            <polygon
              points="40,16 44,28 56,29 47,37 49,49 40,42 31,49 33,37 24,29 36,28"
              fill="#FEF08A"
              stroke="#F59E0B"
              strokeWidth="1.2"
            />
          </svg>
        )}
      </div>
    );
  }

  if (item.svgaVisualType) {
    const badgeEmoji =
      item.svgaVisualType === 'lucky_box'
        ? '🎁'
        : item.svgaVisualType === 'lucky_wheel'
        ? '🎡'
        : item.svgaVisualType === 'royal_castle'
        ? '🏰'
        : item.svgaVisualType === 'royal_pegasus'
        ? '🦄'
        : item.svgaVisualType === 'combo_rocket'
        ? '🚀'
        : item.svgaVisualType === 'combo_cannon'
        ? '🪙'
        : item.svgaVisualType === 'romance_carriage'
        ? '🌹'
        : '💍';

    return (
      <div className="w-[62px] h-[62px] rounded-2xl bg-gradient-to-br from-[#FEF9C3]/30 via-[#F59E0B]/20 to-[#7C3AED]/25 border border-[#FDE047]/60 flex flex-col items-center justify-center relative shadow-inner">
        <span className="text-[28px] leading-none animate-bounce" style={{ animationDuration: '2.2s' }}>
          {badgeEmoji}
        </span>
        <span className="mt-1 px-1.5 py-[0.5px] rounded bg-gradient-to-r from-[#EC4899] to-[#8B5CF6] text-white text-[7.5px] font-black tracking-wider">
          SVGA
        </span>
      </div>
    );
  }

  return (
    <div className="w-[68px] h-[54px] rounded-lg bg-gradient-to-r from-[#F59E0B] via-[#D97706] to-[#78350F] border border-[#FEF08A] flex flex-col items-center justify-center text-center p-1">
      <span className="text-[16px] leading-none">🖼️</span>
      <span className="text-[7.5px] font-black text-[#FEF08A] mt-1 leading-tight">
        AUTO-SLIDE BANNER
      </span>
    </div>
  );
};

// ============================================================================
// 3. FULL INTERACTIVE SHOP MODAL (WITH ALL 6 AUTO-CATEGORIZED TABS)
// ============================================================================

type MainShopSectionId =
  | 'main_grid'
  | 'backpack'
  | 'ring'
  | 'keepsake'
  | 'lucky_account'
  | 'profile_photo_frame'
  | 'car'
  | 'entrance_show'
  | 'profile_card_bg'
  | 'bubble';


const SHOP_HD_3D_IMAGE_MAP: Record<
  Exclude<MainShopSectionId, 'main_grid' | 'backpack'>,
  { src: string; delay: string }
> = {
  ring: {
    src: resolveAssetUrl('/src/assets/shop_emerald/cat_ring.png'),
    delay: '0s',
  },
  keepsake: {
    src: resolveAssetUrl('/src/assets/shop_emerald/cat_keepsake.png'),
    delay: '0.35s',
  },
  lucky_account: {
    src: resolveAssetUrl('/src/assets/shop_emerald/cat_lucky_account.png'),
    delay: '0.7s',
  },
  profile_photo_frame: {
    src: resolveAssetUrl('/src/assets/shop_emerald/cat_profile_frame.png'),
    delay: '1.05s',
  },
  car: {
    src: resolveAssetUrl('/src/assets/shop_emerald/cat_car.png'),
    delay: '0.2s',
  },
  entrance_show: {
    src: resolveAssetUrl('/src/assets/shop_emerald/cat_entrance_show.png'),
    delay: '0.55s',
  },
  profile_card_bg: {
    src: resolveAssetUrl('/src/assets/shop_emerald/cat_profile_card_bg.png'),
    delay: '0.9s',
  },
  bubble: {
    src: resolveAssetUrl('/src/assets/shop_emerald/cat_bubble.png'),
    delay: '1.25s',
  },
};

export const EMERALD_SHOP_UI_ASSETS = {
  backBtn: resolveAssetUrl('/src/assets/shop_emerald/back_btn.png'),
  mineBtn: resolveAssetUrl('/src/assets/shop_emerald/mine_btn.png'),
  shopCoin: resolveAssetUrl('/src/assets/shop_emerald/shop_coin.png'),
  footerOrnamentTop: resolveAssetUrl('/src/assets/shop_emerald/footer_ornament_top.png'),
} as const;


export interface ExactShopCategoryMeta {
  id: ExactShopCategoryId;
  fullLabel: string;
  shopSidebarLabel: string;
  backpackSidebarLabel: string;
  slotCategory: BackpackSlotCategory;
  adminHint: string;
}

export const EXACT_SIDEBAR_CATEGORIES: readonly ExactShopCategoryMeta[] = [
  {
    id: 'car',
    fullLabel: 'Car',
    shopSidebarLabel: 'Car',
    backpackSidebarLabel: 'Car',
    slotCategory: 'car',
    adminHint: 'Car / Ride Mount (.svga, .mp4, .gif, .png)',
  },
  {
    id: 'profile_photo_frame',
    fullLabel: 'Profile photo frame',
    shopSidebarLabel: 'Profile ph..',
    backpackSidebarLabel: 'Profile pho..',
    slotCategory: 'frame',
    adminHint: 'Profile Photo Frame (.png, .gif, .svga)',
  },
  {
    id: 'lucky_account',
    fullLabel: 'Lucky account',
    shopSidebarLabel: 'Lucky acc..',
    backpackSidebarLabel: 'Event Title',
    slotCategory: 'lucky_account',
    adminHint: 'Lucky Account / Event Title (.png, .gif)',
  },
  {
    id: 'ring',
    fullLabel: 'Ring',
    shopSidebarLabel: 'Ring',
    backpackSidebarLabel: 'Ring',
    slotCategory: 'ring',
    adminHint: 'Ring (.png, .gif, .svga)',
  },
  {
    id: 'keepsake',
    fullLabel: 'Keepsake',
    shopSidebarLabel: 'Keepsake',
    backpackSidebarLabel: 'Keepsake',
    slotCategory: 'keepsake',
    adminHint: 'Keepsake (.png, .gif, .svga)',
  },
  {
    id: 'profile_card_bg',
    fullLabel: 'Profile card background',
    shopSidebarLabel: 'Profile car..',
    backpackSidebarLabel: 'Profile car..',
    slotCategory: 'profile_card_bg',
    adminHint: 'Profile Card Background (.png, .jpg, .gif)',
  },
  {
    id: 'entrance_show',
    fullLabel: 'Entrance Show',
    shopSidebarLabel: 'Entrance..',
    backpackSidebarLabel: 'Entrance S..',
    slotCategory: 'entry_effect',
    adminHint: 'Entrance Show (.svga, .mp4, .gif)',
  },
  {
    id: 'bubble',
    fullLabel: 'Bubble',
    shopSidebarLabel: 'Bubble',
    backpackSidebarLabel: 'Bubble',
    slotCategory: 'bubble',
    adminHint: 'Chat Bubble (.png, .gif)',
  },
] as const;

export const SHOP_CATEGORY_3D_ICON_MAP: Record<ExactShopCategoryId, string> = {
  car: SHOP_HD_3D_IMAGE_MAP.car.src,
  profile_photo_frame: SHOP_HD_3D_IMAGE_MAP.profile_photo_frame.src,
  lucky_account: SHOP_HD_3D_IMAGE_MAP.lucky_account.src,
  ring: SHOP_HD_3D_IMAGE_MAP.ring.src,
  keepsake: SHOP_HD_3D_IMAGE_MAP.keepsake.src,
  profile_card_bg: SHOP_HD_3D_IMAGE_MAP.profile_card_bg.src,
  entrance_show: SHOP_HD_3D_IMAGE_MAP.entrance_show.src,
  bubble: SHOP_HD_3D_IMAGE_MAP.bubble.src,
};

export const BACKPACK_CATEGORY_3D_ICON_MAP: Record<ExactShopCategoryId, string> = {
  ...SHOP_CATEGORY_3D_ICON_MAP,
  lucky_account: resolveAssetUrl('/src/assets/shop_emerald/cat_event_title.png'),
};

export interface PublishedStoreAsset {
  id: string;
  name: string;
  shopCategory?: ExactShopCategoryId;
  durationDays?: number;
  durationLabel?: string;
  specialNumber?: string;
  category?: 'entry_effect' | 'avatar_frame' | 'custom_gift' | 'vip_badge' | string;
  assetType: 'Avatar Frame' | 'Entry Effect' | 'Custom Gift' | 'VIP Badge';
  format: 'SVGA' | 'PNG' | 'GIF' | 'JPG' | 'MP4';
  previewIcon: string;
  thumbnailDataUrl?: string;
  uploadedFileName?: string;
  uploadedFileSize?: string;
  svgaUrl: string;
  priceCoins: number;
  vipRequirement: string;
  publishedAt?: string;
}

export function resolveExactCategoryFromAsset(
  asset: Partial<PublishedStoreAsset>
): ExactShopCategoryId {
  if (isValidExactShopCategory(asset.shopCategory)) {
    return asset.shopCategory;
  }
  if (isValidExactShopCategory(asset.category)) {
    return asset.category;
  }
  if (asset.category === 'avatar_frame' || asset.assetType === 'Avatar Frame') {
    return 'profile_photo_frame';
  }
  if (asset.category === 'entry_effect' || asset.assetType === 'Entry Effect') {
    return 'entrance_show';
  }
  if (asset.category === 'vip_badge' || asset.assetType === 'VIP Badge') {
    return 'ring';
  }
  return 'bubble';
}

function mapCatalogItemToPublishedAsset(item: RealShopCatalogItem): PublishedStoreAsset {
  const isFrame = item.shopCategory === 'profile_photo_frame';
  const isEntry = item.shopCategory === 'car' || item.shopCategory === 'entrance_show';
  const assetType: PublishedStoreAsset['assetType'] = isFrame
    ? 'Avatar Frame'
    : isEntry
    ? 'Entry Effect'
    : item.shopCategory === 'ring' || item.shopCategory === 'keepsake'
    ? 'VIP Badge'
    : 'Custom Gift';
  const iconByCat: Record<ExactShopCategoryId, string> = {
    car: '🏎️',
    profile_photo_frame: '🖼️',
    lucky_account: '🔢',
    ring: '💍',
    keepsake: '🏆',
    profile_card_bg: '🎴',
    entrance_show: '✨',
    bubble: '💬',
  };
  return {
    id: item.itemId,
    name: item.name,
    shopCategory: item.shopCategory,
    durationDays: item.durationDays,
    durationLabel: item.durationLabel,
    specialNumber: item.specialNumber,
    category: item.shopCategory,
    assetType,
    format: item.mediaFormat,
    previewIcon: iconByCat[item.shopCategory],
    thumbnailDataUrl: item.mediaUrl,
    svgaUrl: item.mediaUrl,
    priceCoins: item.priceCoins,
    vipRequirement: item.durationLabel,
  };
}

export function getStoredPublishedAssets(): PublishedStoreAsset[] {
  if (typeof window === 'undefined') return [];
  return getRealShopCatalogSync().map(mapCatalogItemToPublishedAsset);
}

export function renderStoreItems(): PublishedStoreAsset[] {
  const storeItems = getStoredPublishedAssets();
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('store-assets-updated', { detail: storeItems }));
  }
  return storeItems;
}

export function triggerEntryEffect(effect?: Partial<PublishedStoreAsset> | null): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent('trigger-entry-effect', {
      detail: effect || null,
    })
  );
}

/**
 * Publishes an Admin-added item permanently into its exact Shop category ONLY.
 * Remains permanently in Shop until explicitly deleted from the Admin Panel.
 */
export function publishAsset(newAsset: PublishedStoreAsset): PublishedStoreAsset[] {
  const exactCategory = resolveExactCategoryFromAsset(newAsset);
  const mediaUrl =
    newAsset.thumbnailDataUrl ||
    newAsset.svgaUrl ||
    SHOP_CATEGORY_3D_ICON_MAP[exactCategory];
  const durationDays =
    typeof newAsset.durationDays === 'number' && Number.isFinite(newAsset.durationDays)
      ? Math.max(0, Math.floor(newAsset.durationDays))
      : 0;
  const durationLabel = formatDurationLabel(durationDays, newAsset.durationLabel);

  void publishRealShopCatalogItem({
    itemId: newAsset.id,
    name: newAsset.name,
    shopCategory: exactCategory,
    priceCoins: Math.max(0, Math.floor(Number(newAsset.priceCoins) || 0)),
    durationDays,
    durationLabel,
    mediaUrl,
    mediaFormat: normalizeMediaFormat(newAsset.format, mediaUrl),
    specialNumber: newAsset.specialNumber || '',
  }).then(() => {
    renderStoreItems();
  });

  if (typeof window !== 'undefined') {
    const catMeta = EXACT_SIDEBAR_CATEGORIES.find((c) => c.id === exactCategory);
    window.dispatchEvent(
      new CustomEvent('store-asset-toast', {
        detail: `Published permanently to Shop -> ${catMeta?.fullLabel || exactCategory}!`,
      })
    );
  }
  return renderStoreItems();
}

export function removePublishedStoreAsset(assetId: string): PublishedStoreAsset[] {
  void deleteRealShopCatalogItem(assetId).then(() => {
    renderStoreItems();
  });
  return getStoredPublishedAssets().filter((item) => item.id !== assetId);
}

if (typeof window !== 'undefined') {
  const winObj = window as unknown as {
    publishAsset: typeof publishAsset;
    renderStoreItems: typeof renderStoreItems;
    triggerEntryEffect: typeof triggerEntryEffect;
  };
  winObj.publishAsset = publishAsset;
  winObj.renderStoreItems = renderStoreItems;
  winObj.triggerEntryEffect = triggerEntryEffect;
}

export const mapShopSectionToSlotCategory = (
  sectionId: Exclude<MainShopSectionId, 'main_grid' | 'backpack'>
): BackpackSlotCategory => {
  switch (sectionId) {
    case 'ring':
      return 'ring';
    case 'keepsake':
      return 'keepsake';
    case 'profile_photo_frame':
      return 'frame';
    case 'car':
      return 'car';
    case 'entrance_show':
      return 'entry_effect';
    case 'lucky_account':
      return 'lucky_account';
    case 'profile_card_bg':
      return 'profile_card_bg';
    case 'bubble':
    default:
      return 'bubble';
  }
};

// ============================================================================
// BACKPACK STATE MANAGEMENT ENGINE (ZERO PRE-EQUIPPED FAKE ITEMS)
// ============================================================================
export const backpackState: {
  activeItems: BackpackActiveItemsMap;
  onSyncCallback?: (
    category: BackpackSlotCategory,
    itemId: string,
    elementCard?: HTMLElement | null
  ) => void;
  useItem: (
    category: BackpackSlotCategory,
    itemId: string,
    elementCard?: HTMLElement | null
  ) => void;
  applyToTargetSlot: (category: BackpackSlotCategory, itemId: string) => void;
} = {
  activeItems: {
    ring: null,
    keepsake: null,
    frame: null,
    car: null,
    entrance: null,
    entry_effect: null,
    lucky_account: null,
    profile_card_bg: null,
    bubble: null,
  },

  useItem(category, itemId, elementCard) {
    this.activeItems[category] = itemId;
    if (category === 'entry_effect' || category === 'entrance') {
      this.activeItems.entry_effect = itemId;
      this.activeItems.entrance = itemId;
    }
    this.applyToTargetSlot(category, itemId);
    if (this.onSyncCallback) {
      this.onSyncCallback(category, itemId, elementCard);
    }
  },

  applyToTargetSlot(category, itemId) {
    if (typeof document === 'undefined') return;
    const targetSlot = document.querySelector(
      `#active-${category}-slot`
    ) as HTMLElement | null;
    if (targetSlot) {
      targetSlot.dataset.activeId = itemId;
    }
  },
};

if (typeof window !== 'undefined') {
  (window as unknown as { backpackState: typeof backpackState }).backpackState =
    backpackState;
}

function formatCompactShopCoins(coins: number): string {
  const clean = Math.max(0, Math.floor(Number(coins) || 0));
  if (clean === 0) return '0';
  if (clean >= 1_000_000) {
    if (clean % 1_000_000 === 0) {
      return `${clean / 1_000_000}M`;
    }
    return `${(clean / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  }
  if (clean >= 10_000 && clean % 1_000 === 0) {
    return `${clean / 1_000}K`;
  }
  return clean.toLocaleString();
}

function computeRemainingValidityText(
  expiresAtMs: number,
  durationLabel: string,
  nowMs: number
): { label: string; isExpired: boolean } {
  if (!expiresAtMs || expiresAtMs <= 0) {
    return { label: 'Permanent', isExpired: false };
  }
  const diff = expiresAtMs - nowMs;
  if (diff <= 0) {
    return { label: 'Expired', isExpired: true };
  }
  const days = Math.floor(diff / 86_400_000);
  if (days >= 1) {
    return { label: `${days} day`, isExpired: false };
  }
  const hours = Math.max(1, Math.floor(diff / 3_600_000));
  return { label: `${hours}h left`, isExpired: false };
}

/**
 * 3D Gold Coin Icon used on Shop Card price strips & bottom Wallet bar (1:1 Reference)
 */
const GoldCoin3DIcon: React.FC<{ size?: number }> = ({ size = 18 }) => (
  <img
    src={EMERALD_SHOP_UI_ASSETS.shopCoin}
    alt="Coins"
    width={size}
    height={size}
    style={{ width: `${size}px`, height: `${size}px` }}
    className="shrink-0 object-contain drop-shadow-[0_1px_2px_rgba(0,0,0,0.4)] select-none"
  />
);

/**
 * Royal Emerald Mosque Arch & Golden Hanging Filigree Lanterns Header Backdrop (1:1 Reference Screenshots 1-4)
 */
const EmeraldRoyalMosqueBackdrop: React.FC = () => (
  <svg
    viewBox="0 0 390 126"
    preserveAspectRatio="none"
    className="absolute top-0 left-0 right-0 w-full h-[122px] pointer-events-none z-0"
  >
    <defs>
      <radialGradient id="emeraldDomeGlow" cx="50%" cy="38%" r="58%">
        <stop offset="0%" stopColor="#1B8F52" stopOpacity="0.58" />
        <stop offset="55%" stopColor="#09582E" stopOpacity="0.42" />
        <stop offset="100%" stopColor="#05391B" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="emeraldTopSky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#04381A" />
        <stop offset="58%" stopColor="#074B25" />
        <stop offset="100%" stopColor="#064221" stopOpacity="0" />
      </linearGradient>
      <linearGradient id="goldArchFill" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#9E8B34" stopOpacity="0.62" />
        <stop offset="25%" stopColor="#D8B955" stopOpacity="0.52" />
        <stop offset="50%" stopColor="#F3DC7A" stopOpacity="0.65" />
        <stop offset="75%" stopColor="#D8B955" stopOpacity="0.52" />
        <stop offset="100%" stopColor="#9E8B34" stopOpacity="0.62" />
      </linearGradient>
      <linearGradient id="lanternBodyGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#D6B954" stopOpacity="0.72" />
        <stop offset="50%" stopColor="#7DBE69" stopOpacity="0.55" />
        <stop offset="100%" stopColor="#1D6B39" stopOpacity="0.65" />
      </linearGradient>
      <linearGradient id="mosqueSilhouetteFill" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#239659" stopOpacity="0.38" />
        <stop offset="100%" stopColor="#063F1F" stopOpacity="0.06" />
      </linearGradient>
    </defs>

    <rect width="390" height="126" fill="url(#emeraldTopSky)" />
    <ellipse cx="195" cy="54" rx="145" ry="56" fill="url(#emeraldDomeGlow)" />

    {/* Misty Central Mosque Dome & Minarets Silhouette */}
    <path
      d="M84,112 L84,56 L88,43 L92,56 L92,112 L118,112 Q135,76 152,112 L156,112 Q195,24 234,112 L238,112 Q255,76 272,112 L298,112 L298,56 L302,43 L306,56 L306,112 Z"
      fill="url(#mosqueSilhouetteFill)"
    />

    {/* Ornate Scalloped Golden-Emerald Islamic Top Arch Canopy */}
    <path
      d="M0,0 L390,0 L390,42 Q370,34 358,18 Q336,28 316,10 Q282,22 254,6 Q220,24 195,28 Q170,24 136,6 Q108,22 74,10 Q54,28 32,18 Q20,34 0,42 Z"
      fill="#0B5C2E"
      opacity="0.72"
    />
    <path
      d="M0,38 Q22,30 34,14 Q55,25 76,7 Q108,19 138,4 Q170,21 195,26 Q220,21 252,4 Q282,19 314,7 Q335,25 356,14 Q368,30 390,38"
      fill="none"
      stroke="url(#goldArchFill)"
      strokeWidth="2.2"
    />
    <path
      d="M0,26 Q20,20 30,7 Q52,17 72,3 Q106,13 136,1 Q168,15 195,19 Q222,15 254,1 Q284,13 318,3 Q338,17 360,7 Q370,20 390,26"
      fill="none"
      stroke="#E9CE6B"
      strokeOpacity="0.38"
      strokeWidth="1"
    />

    {/* Left Outer & Inner Filigree Hanging Lanterns */}
    <g opacity="0.68">
      <line x1="22" y1="24" x2="22" y2="54" stroke="#D9BE5B" strokeWidth="0.9" />
      <path d="M16,54 L28,54 L30,66 L22,76 L14,66 Z" fill="url(#lanternBodyGrad)" stroke="#E5C865" strokeWidth="0.8" />
      <line x1="84" y1="8" x2="84" y2="22" stroke="#E5C865" strokeWidth="1" />
      <path d="M77,22 Q84,15 91,22 L94,36 L84,48 L74,36 Z" fill="url(#lanternBodyGrad)" stroke="#F0D778" strokeWidth="0.9" />
      <circle cx="84" cy="33" r="3.2" fill="#FEF08A" opacity="0.7" />
    </g>

    {/* Right Outer & Inner Filigree Hanging Lanterns */}
    <g opacity="0.68">
      <line x1="368" y1="24" x2="368" y2="54" stroke="#D9BE5B" strokeWidth="0.9" />
      <path d="M362,54 L374,54 L376,66 L368,76 L360,66 Z" fill="url(#lanternBodyGrad)" stroke="#E5C865" strokeWidth="0.8" />
      <line x1="306" y1="8" x2="306" y2="22" stroke="#E5C865" strokeWidth="1" />
      <path d="M299,22 Q306,15 313,22 L316,36 L306,48 L296,36 Z" fill="url(#lanternBodyGrad)" stroke="#F0D778" strokeWidth="0.9" />
      <circle cx="306" cy="33" r="3.2" fill="#FEF08A" opacity="0.7" />
    </g>
  </svg>
);

/**
 * Resilient Real Item Artwork Renderer for both Shop and My Backpack cards.
 * Displays exact uploaded PNG/JPG/GIF/MP4/SVGA artwork, Avatar Frame preview on user's avatar,
 * or Lucky Account golden plaque, with automatic Zero-Broken-Image fallback.
 */
const RealShopOrBackpackArtwork: React.FC<{
  name: string;
  shopCategory: ExactShopCategoryId;
  mediaUrl: string;
  mediaFormat: ExactShopMediaFormat;
  specialNumber?: string;
  userAvatar?: string;
  large?: boolean;
}> = ({
  name,
  shopCategory,
  mediaUrl,
  mediaFormat,
  specialNumber,
  userAvatar,
  large = false,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [mediaUrl]);

  const fallbackCategorySrc = SHOP_CATEGORY_3D_ICON_MAP[shopCategory];
  const isUnresolvedVaultUri = mediaUrl.startsWith('idb://');
  const isLegacyPurplePlaceholder = /shop_.*_hd_3d_/i.test(mediaUrl);
  const usableUrl =
    !imgFailed && mediaUrl && !isUnresolvedVaultUri && !isLegacyPurplePlaceholder
      ? resolveAssetUrl(mediaUrl)
      : '';
  const boxSize = large ? 'w-[120px] h-[120px]' : 'w-[86px] h-[86px]';

  // Clean cropped Fire Dragon & Dragon's Treasure cover thumbnails inside 2-column Shop/Backpack cards
  if (usableUrl && usableUrl.includes('/assets/fire_dragon_entry/fire_dragon.mp4') && !large) {
    return (
      <div className={`relative ${boxSize} flex items-center justify-center`}>
        <img
          src={resolveAssetUrl('/assets/fire_dragon_entry/fire_dragon_thumb.png')}
          alt={name}
          referrerPolicy="no-referrer"
          className="w-full h-full object-contain rounded-[10px] drop-shadow-[0_4px_12px_rgba(249,115,22,0.55)]"
        />
      </div>
    );
  }
  if (usableUrl && usableUrl.includes('/assets/dragon_treasure_entry/dragon_treasure.mp4') && !large) {
    return (
      <div className={`relative ${boxSize} flex items-center justify-center`}>
        <img
          src={resolveAssetUrl('/assets/dragon_treasure_entry/dragon_treasure_thumb.png')}
          alt={name}
          referrerPolicy="no-referrer"
          className="w-full h-full object-contain rounded-[10px] drop-shadow-[0_4px_12px_rgba(250,204,21,0.58)]"
        />
      </div>
    );
  }

  // MP4 Video Preview (Car / Entrance Show / Dynamic Item)
  if (
    usableUrl &&
    (mediaFormat === 'MP4' ||
      usableUrl.startsWith('data:video/') ||
      usableUrl.toLowerCase().endsWith('.mp4'))
  ) {
    return (
      <div className={`relative ${boxSize} flex items-center justify-center`}>
        <video
          src={usableUrl}
          autoPlay
          loop
          muted
          playsInline
          className="w-full h-full object-cover rounded-[12px] border border-[#FDE047]/45 shadow-md"
        />
      </div>
    );
  }

  // Profile Photo Frame Artwork: standalone animated ring on grid card (Screenshot 1),
  // or overlaid on User's Real Avatar when `large` preview is requested!
  if (shopCategory === 'profile_photo_frame' && usableUrl && mediaFormat !== 'SVGA') {
    const resolvedFrameImg = resolveAssetUrl(usableUrl);
    if (!large) {
      return (
        <div className={`relative ${boxSize} flex items-center justify-center select-none`}>
          <img
            src={resolvedFrameImg}
            alt={name}
            decoding="sync"
            loading="eager"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-[84px] h-[84px] object-contain drop-shadow-[0_4px_10px_rgba(0,0,0,0.48)]"
          />
        </div>
      );
    }
    const isHalloweenFrame = resolvedFrameImg.includes('/assets/halloween_frames/');
    return (
      <div className={`relative ${boxSize} flex items-center justify-center select-none`}>
        <div
          className="avatar-frame-container size-lg shrink-0 select-none"
          style={
            isHalloweenFrame
              ? ({ '--avatar-frame-scale': '1.50' } as React.CSSProperties)
              : undefined
          }
        >
          <img
            src={resolveAssetUrl(userAvatar || ASSETS.SHEHZADA_AVATAR)}
            alt={name}
            referrerPolicy="no-referrer"
            className="avatar-profile-img bg-[#063B1E]"
          />
          <img
            src={resolvedFrameImg}
            alt={name}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className={
              resolvedFrameImg.includes('/assets/pin_frames/')
                ? 'avatar-frame-overlay pin-animated-frame'
                : isHalloweenFrame
                ? 'avatar-frame-overlay halloween-animated-frame'
                : 'avatar-frame-overlay custom-uploaded-frame shop-hd-3d-img'
            }
          />
        </div>
      </div>
    );
  }

  // Lucky Account / Event Title Plaque when specialNumber is set
  if (shopCategory === 'lucky_account' && specialNumber && (!usableUrl || imgFailed)) {
    return (
      <div className={`relative ${boxSize} flex items-center justify-center`}>
        <div
          className="px-3 py-2 rounded-[12px] border-[1.5px] border-[#FEF08A] shadow-lg flex flex-col items-center justify-center"
          style={{
            background: 'linear-gradient(135deg, #F59E0B 0%, #B45309 50%, #78350F 100%)',
          }}
        >
          <span className="text-[9px] font-bold text-[#FEF9C3] tracking-wider">LUCKY ID</span>
          <span className="text-[14px] font-black text-white tracking-widest tabular-nums">
            {specialNumber}
          </span>
        </div>
      </div>
    );
  }

  // Uploaded PNG / JPG / GIF / Thumbnail or Category 3D Fallback
  const finalImgSrc =
    usableUrl && mediaFormat !== 'SVGA' ? usableUrl : fallbackCategorySrc;

  return (
    <div className={`relative ${boxSize} flex items-center justify-center`}>
      <img
        src={finalImgSrc}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => {
          if (!imgFailed) setImgFailed(true);
        }}
        className="w-full h-full object-contain rounded-[12px] drop-shadow-[0_4px_10px_rgba(0,0,0,0.45)]"
      />
      {specialNumber && shopCategory === 'lucky_account' && (
        <span className="absolute bottom-1 px-2 py-[1px] rounded bg-black/70 border border-[#FDE047]/70 text-[10px] font-black text-[#FEF08A] tabular-nums">
          {specialNumber}
        </span>
      )}
    </div>
  );
};

// ============================================================================
// 3. 1:1 ROYAL EMERALD & GOLD "SHOP" + "MY BACKPACK" MODAL (SCREENSHOTS 1–4)
// ============================================================================

export const ShopModal: React.FC<{
  isShopPopulated: boolean;
  userCoins: number;
  userProfile: UserProfileData;
  initialView?: 'shop' | 'backpack';
  initialCategory?: ExactShopCategoryId;
  onSpendCoins: (amount: number) => boolean;
  onEquipShopItem: (item: ShopCatalogItem) => void;
  onOpenAdminPanel: (category?: ExactShopCategoryId) => void;
  onClose: () => void;
}> = ({
  userCoins,
  userProfile,
  initialView = 'shop',
  initialCategory = 'car',
  onSpendCoins,
  onEquipShopItem,
  onOpenAdminPanel,
  onClose,
}) => {
  const [viewMode, setViewMode] = useState<'shop' | 'backpack'>(initialView);
  const [activeCategory, setActiveCategory] = useState<ExactShopCategoryId>(initialCategory);

  useEffect(() => {
    setViewMode(initialView);
  }, [initialView]);

  useEffect(() => {
    setActiveCategory(initialCategory);
  }, [initialCategory]);

  const [shopCatalog, setShopCatalog] = useState<RealShopCatalogItem[]>(() =>
    getRealShopCatalogSync()
  );
  const [userBackpack, setUserBackpack] = useState<RealUserBackpackItem[]>([]);
  const [selectedShopItemId, setSelectedShopItemId] = useState<string | null>(null);
  const [shopToast, setShopToast] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  // Live Preview Modal ("▶" button on any Shop or Backpack card)
  const [previewTarget, setPreviewTarget] = useState<{
    name: string;
    shopCategory: ExactShopCategoryId;
    mediaUrl: string;
    mediaFormat: ExactShopMediaFormat;
    specialNumber?: string;
    subtitle: string;
  } | null>(null);

  // Send to Friend UID Modal ("Send" button in Shop bottom bar)
  const [isSendModalOpen, setIsSendModalOpen] = useState<boolean>(false);
  const [sendRecipientUid, setSendRecipientUid] = useState<string>('');
  const [isSendingGift, setIsSendingGift] = useState<boolean>(false);
  const [isPurchasing, setIsPurchasing] = useState<boolean>(false);

  const triggerToast = (msg: string) => {
    setShopToast(msg);
    window.setTimeout(() => setShopToast(null), 2600);
  };

  // Subscribe to permanent Admin-published Shop catalog
  useEffect(() => {
    const unsub = subscribeToRealShopCatalog((items) => {
      setShopCatalog(items);
    });
    return unsub;
  }, []);

  // Subscribe to current user's permanent real My Backpack items
  useEffect(() => {
    if (!userProfile.uid) {
      setUserBackpack([]);
      return;
    }
    const activeFrame = userProfile.equippedFrame || userProfile.frameStyle || 'pin_frame_1';
    void ensureStarterPinFramesInBackpack({
      ownerAppUid: userProfile.uid,
      isNewAccount: false,
      activeFrameStyle: activeFrame,
    });
    const unsub = subscribeToRealUserBackpack(userProfile.uid, (items) => {
      setUserBackpack(items);
    });
    return unsub;
  }, [userProfile.uid, userProfile.equippedFrame, userProfile.frameStyle]);

  // Refresh countdown clock every 30s for timed backpack items
  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  // Listen for toast events from Admin Panel
  useEffect(() => {
    const handleAssetToast = (e: Event) => {
      const customEv = e as CustomEvent<string>;
      if (customEv.detail) triggerToast(customEv.detail);
    };
    window.addEventListener('store-asset-toast', handleAssetToast);
    return () => window.removeEventListener('store-asset-toast', handleAssetToast);
  }, []);

  // Strict 1-to-1 category filtering: ONLY items added to `activeCategory` appear here!
  const shopItemsInCategory = shopCatalog.filter(
    (item) => item.shopCategory === activeCategory && item.isActive
  );

  const backpackItemsInCategory = userBackpack.filter(
    (item) => item.shopCategory === activeCategory
  );

  // Keep selectedShopItemId synced with current category's items
  useEffect(() => {
    if (shopItemsInCategory.length === 0) {
      setSelectedShopItemId(null);
      return;
    }
    if (!selectedShopItemId || !shopItemsInCategory.some((i) => i.itemId === selectedShopItemId)) {
      setSelectedShopItemId(shopItemsInCategory[0].itemId);
    }
  }, [activeCategory, shopItemsInCategory, selectedShopItemId]);

  const selectedShopItem =
    shopItemsInCategory.find((i) => i.itemId === selectedShopItemId) ||
    shopItemsInCategory[0] ||
    null;

  const activeCategoryMeta =
    EXACT_SIDEBAR_CATEGORIES.find((c) => c.id === activeCategory) ||
    EXACT_SIDEBAR_CATEGORIES[0];

  const shopCatalogById = new Map<string, RealShopCatalogItem>(
    shopCatalog.map((item) => [item.itemId, item])
  );

  const handlePlayPreview = (item: {
    itemId: string;
    name: string;
    shopCategory: ExactShopCategoryId;
    mediaUrl: string;
    mediaFormat: ExactShopMediaFormat;
    specialNumber?: string;
    subtitle: string;
  }) => {
    playUIClick('toggle');
    if (item.shopCategory === 'car' || item.shopCategory === 'entrance_show') {
      triggerEntryEffect({
        id: item.itemId,
        name: item.name,
        shopCategory: item.shopCategory,
        category: 'entry_effect',
        assetType: 'Entry Effect',
        format: item.mediaFormat,
        thumbnailDataUrl: item.mediaUrl,
        svgaUrl: item.mediaUrl,
      });
      if (
        item.mediaFormat === 'MP4' ||
        item.mediaUrl.toLowerCase().endsWith('.mp4') ||
        item.mediaUrl.startsWith('data:video/')
      ) {
        return;
      }
    }
    setPreviewTarget({
      name: item.name,
      shopCategory: item.shopCategory,
      mediaUrl: item.mediaUrl,
      mediaFormat: item.mediaFormat,
      specialNumber: item.specialNumber,
      subtitle: item.subtitle,
    });
  };

  // Purchase selected item -> deducts real coins & saves permanently into buyer's My Backpack under exact same shopCategory
  const handlePurchaseSelected = async () => {
    if (!selectedShopItem) {
      triggerToast(`No item selected in ${activeCategoryMeta.fullLabel}.`);
      return;
    }
    if (!userProfile.uid) {
      triggerToast('Please sign in first to purchase items.');
      return;
    }
    if (isPurchasing) return;

    const cost = Math.max(0, Math.floor(selectedShopItem.priceCoins));
    if (cost > 0) {
      if (userCoins < cost) {
        triggerToast(`Insufficient coins! Need ${cost.toLocaleString()} coins.`);
        return;
      }
      const spentOk = onSpendCoins(cost);
      if (!spentOk) {
        triggerToast(`Insufficient coins! Need ${cost.toLocaleString()} coins.`);
        return;
      }
    }

    playUIClick('reward');
    setIsPurchasing(true);
    try {
      await acquireRealUserBackpackItem({
        ownerAppUid: userProfile.uid,
        item: {
          itemId: selectedShopItem.itemId,
          name: selectedShopItem.name,
          shopCategory: selectedShopItem.shopCategory,
          priceCoins: selectedShopItem.priceCoins,
          durationDays: selectedShopItem.durationDays,
          durationLabel: selectedShopItem.durationLabel,
          mediaUrl: selectedShopItem.mediaUrl,
          mediaFormat: selectedShopItem.mediaFormat,
          specialNumber: selectedShopItem.specialNumber,
        },
        autoEquip: false,
      });
      triggerToast(
        `Purchased "${selectedShopItem.name}"! Saved in My backpack -> ${activeCategoryMeta.backpackSidebarLabel}`
      );
    } finally {
      setIsPurchasing(false);
    }
  };

  // Send selected item to a target 8-digit User UID -> saves into recipient's My Backpack under exact same shopCategory
  const handleConfirmSendToUid = async () => {
    if (!selectedShopItem || isSendingGift) return;
    const cleanUid = sendRecipientUid.trim();
    if (!/^[1-9][0-9]{7}$/.test(cleanUid)) {
      triggerToast('Enter valid 8-digit User UID (e.g. 41062499).');
      return;
    }

    const cost = Math.max(0, Math.floor(selectedShopItem.priceCoins));
    if (cost > 0) {
      if (userCoins < cost) {
        triggerToast(`Insufficient coins! Need ${cost.toLocaleString()} coins.`);
        return;
      }
      const spentOk = onSpendCoins(cost);
      if (!spentOk) {
        triggerToast(`Insufficient coins! Need ${cost.toLocaleString()} coins.`);
        return;
      }
    }

    setIsSendingGift(true);
    try {
      const res = await sendOrAssignBackpackItemToUid({
        senderAppUid: userProfile.uid || '10000000',
        recipientAppUid: cleanUid,
        item: {
          itemId: selectedShopItem.itemId,
          name: selectedShopItem.name,
          shopCategory: selectedShopItem.shopCategory,
          priceCoins: selectedShopItem.priceCoins,
          durationDays: selectedShopItem.durationDays,
          durationLabel: selectedShopItem.durationLabel,
          mediaUrl: selectedShopItem.mediaUrl,
          mediaFormat: selectedShopItem.mediaFormat,
          specialNumber: selectedShopItem.specialNumber,
        },
      });
      if (!res.ok) {
        triggerToast(res.errorMessage || 'Could not send item.');
        return;
      }
      playUIClick('reward');
      setIsSendModalOpen(false);
      setSendRecipientUid('');
      triggerToast(`Sent "${selectedShopItem.name}" to UID:${cleanUid}!`);
    } finally {
      setIsSendingGift(false);
    }
  };

  // Toggle Use / Using inside My Backpack for exact category
  const handleToggleEquipBackpackItem = async (bpItem: RealUserBackpackItem) => {
    if (!userProfile.uid) return;
    const isFrameClearedOnProfile =
      bpItem.shopCategory === 'profile_photo_frame' &&
      (userProfile.equippedFrame === 'none' ||
        (!userProfile.equippedFrame && userProfile.frameStyle === 'none'));
    const currentlyEquipped = bpItem.isEquipped && !isFrameClearedOnProfile;
    const nextEquip = !currentlyEquipped;
    playUIClick('reward');

    const updatedRecord = await toggleEquipRealUserBackpackItem({
      ownerAppUid: userProfile.uid,
      backpackId: bpItem.backpackId,
      equip: nextEquip,
    });
    if (!updatedRecord) {
      triggerToast('Item expired — renew to equip.');
      return;
    }

    const catMeta =
      EXACT_SIDEBAR_CATEGORIES.find((c) => c.id === bpItem.shopCategory) ||
      EXACT_SIDEBAR_CATEGORIES[0];
    const slotCat = catMeta.slotCategory;

    backpackState.activeItems[slotCat] = nextEquip ? bpItem.itemId : null;

    const pinMappedFrameStyle = PIN_BACKPACK_ID_TO_FRAME_STYLE_MAP[bpItem.itemId];
    const resolvedFrameStyle: ShopCatalogItem['frameStyle'] =
      bpItem.shopCategory === 'profile_photo_frame'
        ? !nextEquip
          ? 'none'
          : ((pinMappedFrameStyle ||
              encodeShopFrameStyleForCloud(bpItem.itemId)) as ShopCatalogItem['frameStyle'])
        : undefined;

    const baseTemplate = ONE_TAP_SHOP_POPULATOR_ITEMS[0];
    const equipPayload: ShopCatalogItem = {
      ...baseTemplate,
      id: bpItem.itemId,
      name: bpItem.name,
      priceCoins: bpItem.priceCoins,
      durationLabel: bpItem.durationLabel,
      frameStyle: resolvedFrameStyle,
      entryMount:
        bpItem.shopCategory === 'car'
          ? bpItem.itemId === 'car-fire-dragon-svga'
            ? 'dragon_entry'
            : bpItem.itemId === 'car-dragon-treasure-svga'
            ? undefined
            : 'royal_chariot'
          : bpItem.shopCategory === 'entrance_show'
          ? 'dragon_entry'
          : undefined,
      titleTag:
        bpItem.shopCategory === 'lucky_account'
          ? bpItem.specialNumber || bpItem.name
          : undefined,
      backpackSlotCategory: slotCat,
      backpackItemId: bpItem.itemId,
      isUnequip: !nextEquip,
      customThumbnailUrl:
        bpItem.shopCategory === 'profile_photo_frame' && pinMappedFrameStyle
          ? undefined
          : updatedRecord.mediaUrl,
      customFormat: updatedRecord.mediaFormat,
    };

    onEquipShopItem(equipPayload);

    if (nextEquip && (bpItem.shopCategory === 'car' || bpItem.shopCategory === 'entrance_show')) {
      triggerEntryEffect({
        id: bpItem.itemId,
        name: bpItem.name,
        shopCategory: bpItem.shopCategory,
        category: 'entry_effect',
        assetType: 'Entry Effect',
        format: updatedRecord.mediaFormat,
        thumbnailDataUrl: updatedRecord.mediaUrl,
        svgaUrl: updatedRecord.mediaUrl,
      });
    }

    triggerToast(
      nextEquip
        ? `Using "${bpItem.name}" in ${catMeta.fullLabel}!`
        : `Unequipped "${bpItem.name}".`
    );
  };

  // Renew expired item inside My Backpack if still present in Admin's Shop catalog
  const handleRenewBackpackItem = async (bpItem: RealUserBackpackItem) => {
    const liveCatalogItem = shopCatalogById.get(bpItem.itemId);
    if (!liveCatalogItem) {
      triggerToast('Cannot be renewed — removed from Shop.');
      return;
    }
    const cost = Math.max(0, Math.floor(liveCatalogItem.priceCoins));
    if (cost > 0) {
      if (userCoins < cost) {
        triggerToast(`Insufficient coins! Need ${cost.toLocaleString()} coins.`);
        return;
      }
      if (!onSpendCoins(cost)) {
        triggerToast(`Insufficient coins! Need ${cost.toLocaleString()} coins.`);
        return;
      }
    }
    playUIClick('reward');
    await acquireRealUserBackpackItem({
      ownerAppUid: userProfile.uid,
      item: {
        itemId: liveCatalogItem.itemId,
        name: liveCatalogItem.name,
        shopCategory: liveCatalogItem.shopCategory,
        priceCoins: liveCatalogItem.priceCoins,
        durationDays: liveCatalogItem.durationDays,
        durationLabel: liveCatalogItem.durationLabel,
        mediaUrl: liveCatalogItem.mediaUrl,
        mediaFormat: liveCatalogItem.mediaFormat,
        specialNumber: liveCatalogItem.specialNumber,
      },
      autoEquip: false,
    });
    triggerToast(`Renewed "${liveCatalogItem.name}" (${liveCatalogItem.durationLabel})!`);
  };

  return (
    <div
      className="absolute inset-0 z-50 flex flex-col overflow-hidden select-none text-white"
      style={{
        background: 'linear-gradient(180deg, #053A1E 0%, #074C28 32%, #064223 100%)',
      }}
    >
      {/* Royal Emerald Mosque Silhouette & Hanging Lanterns Backdrop */}
      <EmeraldRoyalMosqueBackdrop />

      {/* Toast Banner */}
      {shopToast && (
        <div className="absolute top-13 left-1/2 -translate-x-1/2 z-[80] max-w-[92%] px-3.5 py-1.5 rounded-full bg-[#042F18]/95 border border-[#FDE047] text-[#FEF08A] text-xs font-bold shadow-xl truncate">
          {shopToast}
        </div>
      )}

      {/* ================= TOP HEADER BAR (SAFE-AREA PROTECTED) ================= */}
      <header className="relative z-10 min-h-[52px] h-auto pt-[max(6px,env(safe-area-inset-top))] pb-1 px-3 flex items-center justify-between shrink-0">
        {/* Left Glossy 3D Emerald-Gold Circular Back Button */}
        <button
          type="button"
          onClick={() => {
            playUIClick('close');
            if (viewMode === 'backpack' && initialView === 'shop') {
              setViewMode('shop');
            } else {
              onClose();
            }
          }}
          aria-label="Back"
          className="w-11 h-11 -ml-1.5 flex items-center justify-center active:scale-90 transition-transform focus:outline-none"
        >
          <img
            src={EMERALD_SHOP_UI_ASSETS.backBtn}
            alt="Back"
            className="w-[31px] h-[31px] object-contain drop-shadow-[0_2px_5px_rgba(0,0,0,0.45)]"
          />
        </button>

        {/* Center Title: "Shop" or "My backpack" */}
        <h1 className="text-[18px] font-bold text-white tracking-wide drop-shadow-[0_1px_2px_rgba(0,0,0,0.5)]">
          {viewMode === 'shop' ? 'Shop' : 'My backpack'}
        </h1>

        {/* Right Action: Exact Golden Emerald-Gem Bag "Mine" Pill in Shop | Spacer in My backpack */}
        {viewMode === 'shop' ? (
          <button
            type="button"
            onClick={() => {
              playUIClick('nav');
              setViewMode('backpack');
            }}
            aria-label="Mine"
            className="h-11 -mr-1 flex items-center justify-end active:scale-95 transition-transform focus:outline-none shrink-0"
          >
            <img
              src={EMERALD_SHOP_UI_ASSETS.mineBtn}
              alt="Mine"
              className="h-[30px] w-auto object-contain drop-shadow-[0_2px_6px_rgba(0,0,0,0.4)]"
            />
          </button>
        ) : (
          <div className="w-11 shrink-0" />
        )}
      </header>

      {/* ================= SPLIT BODY: LEFT 8-CATEGORY SIDEBAR + RIGHT 2-COL GRID ================= */}
      <div className="relative z-10 flex-1 flex min-h-0 overflow-hidden pt-1">
        {/* LEFT VERTICAL SIDEBAR (Exact 8 Categories Matching Reference Links 1–4) */}
        <aside
          className="w-[74px] sm:w-[82px] shrink-0 overflow-y-auto overscroll-y-contain no-scrollbar flex flex-col rounded-tr-[12px] pb-[env(safe-area-inset-bottom)]"
          style={{
            background: 'linear-gradient(90deg, #00491C 0%, #016934 55%, #018246 100%)',
          }}
        >
          {EXACT_SIDEBAR_CATEGORIES.map((cat, idx) => {
            const isSelected = activeCategory === cat.id;
            const sidebarText =
              viewMode === 'shop' ? cat.shopSidebarLabel : cat.backpackSidebarLabel;
            const categoryIconSrc =
              viewMode === 'backpack'
                ? BACKPACK_CATEGORY_3D_ICON_MAP[cat.id]
                : SHOP_CATEGORY_3D_ICON_MAP[cat.id];
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  playUIClick('nav');
                  setActiveCategory(cat.id);
                }}
                title={cat.fullLabel}
                className={`w-full min-h-[82px] px-1 py-2 flex flex-col items-center justify-center transition-all focus:outline-none active:scale-[0.98] ${
                  idx === 0 && isSelected ? 'rounded-tr-[12px]' : ''
                }`}
                style={
                  isSelected
                    ? {
                        background:
                          'linear-gradient(180deg, #DCBE5B 0%, #DFBF59 100%)',
                      }
                    : undefined
                }
              >
                {/* Exact Circular Emerald / Gold Medallion (Zero Purple, Zero Fade Mask) */}
                <div
                  className="w-[52px] h-[52px] rounded-full flex items-center justify-center overflow-hidden shrink-0"
                  style={{
                    background: '#073207',
                    border: isSelected
                      ? '2px solid #FCE46D'
                      : '2px solid #16C688',
                    boxShadow: isSelected
                      ? '0 2px 6px rgba(130, 82, 5, 0.45)'
                      : '0 2px 5px rgba(0, 0, 0, 0.28)',
                  }}
                >
                  <img
                    src={categoryIconSrc}
                    alt={cat.fullLabel}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover rounded-full"
                  />
                </div>

                {/* Single-line Truncated Label */}
                <span
                  className={`mt-1.5 text-[11.5px] leading-tight truncate w-full text-center px-0.5 whitespace-nowrap ${
                    isSelected
                      ? 'font-bold text-[#141414]'
                      : 'font-medium text-[#8BD3AA]'
                  }`}
                >
                  {sidebarText}
                </span>
              </button>
            );
          })}
        </aside>

        {/* RIGHT SCROLLABLE 2-COLUMN ITEM GRID */}
        <main className="flex-1 min-w-0 min-h-0 overflow-y-auto overscroll-y-contain px-2 sm:px-2.5 pb-[calc(1rem+env(safe-area-inset-bottom))] no-scrollbar">
          {viewMode === 'shop' ? (
            /* ================= SHOP ITEMS GRID ================= */
            shopItemsInCategory.length === 0 ? (
              <div className="h-full min-h-[300px] flex flex-col items-center justify-center text-center px-4">
                <div
                  className="w-[78px] h-[78px] rounded-full flex items-center justify-center overflow-hidden mb-3"
                  style={{
                    background: '#073207',
                    border: '2px solid #16C688',
                    boxShadow: '0 4px 14px rgba(0, 0, 0, 0.35)',
                  }}
                >
                  <img
                    src={SHOP_CATEGORY_3D_ICON_MAP[activeCategory]}
                    alt={activeCategoryMeta.fullLabel}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover rounded-full"
                  />
                </div>
                <div className="text-[14px] font-bold text-[#FEF08A]">
                  No {activeCategoryMeta.fullLabel} items yet
                </div>
                <p className="text-[11.5px] text-[#B8ECCE]/80 mt-1 max-w-[210px] leading-relaxed">
                  Admin Panel se is category me jo item add hoga, wahi permanent yahan dikhega.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    playUIClick('nav');
                    onOpenAdminPanel(activeCategory);
                  }}
                  className="mt-3.5 h-[32px] px-4 rounded-full text-[11.5px] font-extrabold text-[#1E1303] active:scale-95 transition-transform whitespace-nowrap"
                  style={{
                    background:
                      'linear-gradient(180deg, #FEF08A 0%, #ECC044 55%, #CE931B 100%)',
                    border: '1px solid #FEF9C3',
                  }}
                >
                  Add Item in Admin Panel
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2.5 content-start pt-0.5">
                {shopItemsInCategory.map((item) => {
                  const isSelected = selectedShopItem?.itemId === item.itemId;
                  return (
                    <div
                      key={item.itemId}
                      role="button"
                      tabIndex={0}
                      onClick={() => {
                        playUIClick('toggle');
                        setSelectedShopItemId(item.itemId);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedShopItemId(item.itemId);
                        }
                      }}
                      className="rounded-[12px] overflow-hidden flex flex-col justify-between cursor-pointer transition-transform active:scale-[0.98] focus:outline-none"
                      style={{
                        border: isSelected
                          ? '2px solid #FDE047'
                          : '1.5px solid #1F8E4D',
                        boxShadow: isSelected
                          ? '0 4px 14px rgba(250, 204, 21, 0.28)'
                          : '0 4px 10px rgba(0, 0, 0, 0.28)',
                      }}
                    >
                      {/* Card Upper Section: Duration + Play Button + 3D Item Artwork */}
                      <div
                        className="pt-2 pb-2 px-2 flex flex-col items-center justify-between min-h-[132px] h-auto"
                        style={{
                          background: isSelected
                            ? 'linear-gradient(180deg, #A37E1B 0%, #6E520E 100%)'
                            : 'linear-gradient(180deg, #0F6A39 0%, #0A502A 100%)',
                        }}
                      >
                        <div className="w-full flex items-center justify-between">
                          <span
                            className={`text-[11px] font-semibold leading-none truncate ${
                              isSelected ? 'text-[#FEF9C3]' : 'text-[#B8ECCE]'
                            }`}
                          >
                            {item.durationLabel}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handlePlayPreview({
                                itemId: item.itemId,
                                name: item.name,
                                shopCategory: item.shopCategory,
                                mediaUrl: item.mediaUrl,
                                mediaFormat: item.mediaFormat,
                                specialNumber: item.specialNumber,
                                subtitle: `${item.durationLabel} · ${item.priceCoins.toLocaleString()} Coins`,
                              });
                            }}
                            aria-label={`Preview ${item.name}`}
                            className="w-[22px] h-[22px] rounded-full bg-black/25 hover:bg-black/40 border border-white/25 flex items-center justify-center shrink-0 active:scale-90"
                          >
                            <svg width="9" height="9" viewBox="0 0 12 12" className="ml-0.5">
                              <polygon points="2,1.5 10.5,6 2,10.5" fill="#FFFFFF" />
                            </svg>
                          </button>
                        </div>

                        <div className="flex-1 flex items-center justify-center w-full">
                          <RealShopOrBackpackArtwork
                            name={item.name}
                            shopCategory={item.shopCategory}
                            mediaUrl={item.mediaUrl}
                            mediaFormat={item.mediaFormat}
                            specialNumber={item.specialNumber}
                            userAvatar={userProfile.avatar}
                          />
                        </div>

                        <div className="w-full text-[11px] font-bold text-white/95 truncate text-center px-1">
                          {item.name}
                        </div>
                      </div>

                      {/* Card Bottom Price Strip (Gold when Selected, Emerald Green when Unselected) */}
                      <div
                        className="h-[36px] px-2 flex items-center justify-center gap-1.5"
                        style={{
                          background: isSelected
                            ? 'linear-gradient(180deg, #FEF08A 0%, #F4C430 100%)'
                            : '#088845',
                        }}
                      >
                        <GoldCoin3DIcon size={17} />
                        <span
                          className={`text-[13.5px] font-extrabold tabular-nums leading-none truncate ${
                            isSelected ? 'text-[#111827]' : 'text-white'
                          }`}
                        >
                          {formatCompactShopCoins(item.priceCoins)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )
          ) : (
            /* ================= MY BACKPACK ITEMS GRID (SCREENSHOTS 3 & 4) ================= */
            backpackItemsInCategory.length === 0 ? (
              <div className="h-full min-h-[320px] flex flex-col items-center justify-center text-center px-4">
                <div
                  className="w-[78px] h-[78px] rounded-full flex items-center justify-center overflow-hidden mb-3"
                  style={{
                    background: '#073207',
                    border: '2px solid #16C688',
                    boxShadow: '0 4px 14px rgba(0, 0, 0, 0.35)',
                  }}
                >
                  <img
                    src={BACKPACK_CATEGORY_3D_ICON_MAP[activeCategory]}
                    alt={activeCategoryMeta.fullLabel}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover rounded-full"
                  />
                </div>
                <div className="text-[14px] font-bold text-[#FEF08A]">
                  No {activeCategoryMeta.backpackSidebarLabel} owned yet
                </div>
                <p className="text-[11.5px] text-[#B8ECCE]/80 mt-1 max-w-[210px] leading-relaxed">
                  Shop se jo {activeCategoryMeta.fullLabel} aap kharidoge, wahi permanent is file me save hoga.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    playUIClick('nav');
                    setViewMode('shop');
                  }}
                  className="mt-3.5 h-[32px] px-5 rounded-full text-[12px] font-extrabold text-[#1E1303] active:scale-95 transition-transform whitespace-nowrap"
                  style={{
                    background:
                      'linear-gradient(180deg, #FEF08A 0%, #ECC044 55%, #CE931B 100%)',
                    border: '1px solid #FEF9C3',
                  }}
                >
                  Go to Shop
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2.5 content-start pt-0.5">
                {backpackItemsInCategory.map((bpItem) => {
                  const validity = computeRemainingValidityText(
                    bpItem.expiresAtMs,
                    bpItem.durationLabel,
                    nowMs
                  );
                  const canRenew = shopCatalogById.has(bpItem.itemId);
                  const isFrameClearedOnProfile =
                    bpItem.shopCategory === 'profile_photo_frame' &&
                    (userProfile.equippedFrame === 'none' ||
                      (!userProfile.equippedFrame && userProfile.frameStyle === 'none'));
                  const effectiveEquipped = bpItem.isEquipped && !isFrameClearedOnProfile;
                  const isHighlighted = effectiveEquipped && !validity.isExpired;

                  return (
                    <div
                      key={bpItem.backpackId}
                      data-category={activeCategoryMeta.slotCategory}
                      data-item-id={bpItem.itemId}
                      className={`backpack-item ${
                        isHighlighted ? 'using' : ''
                      } rounded-[12px] overflow-hidden flex flex-col justify-between transition-all`}
                      style={{
                        border: isHighlighted
                          ? '2px solid #FDE047'
                          : '1.5px solid #1F8E4D',
                        boxShadow: isHighlighted
                          ? '0 4px 14px rgba(250, 204, 21, 0.25)'
                          : '0 4px 10px rgba(0, 0, 0, 0.28)',
                      }}
                    >
                      {/* Upper Body */}
                      <div
                        className="pt-2 pb-2 px-2 flex flex-col items-center justify-between min-h-[132px] h-auto"
                        style={{
                          background: 'linear-gradient(180deg, #0F6A39 0%, #0A502A 100%)',
                        }}
                      >
                        <div className="w-full flex items-center justify-between">
                          <span
                            className={`text-[11px] font-semibold leading-none truncate ${
                              validity.isExpired ? 'text-amber-200/80' : 'text-[#B8ECCE]'
                            }`}
                          >
                            {validity.label}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              handlePlayPreview({
                                itemId: bpItem.itemId,
                                name: bpItem.name,
                                shopCategory: bpItem.shopCategory,
                                mediaUrl: bpItem.mediaUrl,
                                mediaFormat: bpItem.mediaFormat,
                                specialNumber: bpItem.specialNumber,
                                subtitle: `Owned · ${validity.label}`,
                              })
                            }
                            aria-label={`Preview ${bpItem.name}`}
                            className="w-[22px] h-[22px] rounded-full bg-black/25 hover:bg-black/40 border border-white/25 flex items-center justify-center shrink-0 active:scale-90"
                          >
                            <svg width="9" height="9" viewBox="0 0 12 12" className="ml-0.5">
                              <polygon points="2,1.5 10.5,6 2,10.5" fill="#FFFFFF" />
                            </svg>
                          </button>
                        </div>

                        <div className="flex-1 flex items-center justify-center w-full">
                          <RealShopOrBackpackArtwork
                            name={bpItem.name}
                            shopCategory={bpItem.shopCategory}
                            mediaUrl={bpItem.mediaUrl}
                            mediaFormat={bpItem.mediaFormat}
                            specialNumber={bpItem.specialNumber}
                            userAvatar={userProfile.avatar}
                          />
                        </div>

                        <div className="w-full text-[11px] font-bold text-white/95 truncate text-center px-1">
                          {bpItem.name}
                        </div>
                      </div>

                      {/* Bottom Action Strip: Use / Using / renewal / cannot be renewed */}
                      <div
                        className="h-[40px] px-2 flex items-center justify-center"
                        style={{ background: '#088845' }}
                      >
                        {validity.isExpired ? (
                          canRenew ? (
                            <button
                              type="button"
                              onClick={() => void handleRenewBackpackItem(bpItem)}
                              className="h-[28px] px-4 rounded-full text-[12px] font-extrabold text-[#1E1303] active:scale-95 transition-transform whitespace-nowrap"
                              style={{
                                background:
                                  'linear-gradient(180deg, #FEF08A 0%, #ECC044 55%, #CE931B 100%)',
                                border: '1px solid #FEF9C3',
                              }}
                            >
                              renewal
                            </button>
                          ) : (
                            <span className="text-[11px] font-medium text-[#D1FAE5]/85 truncate">
                              cannot be renewed
                            </span>
                          )
                        ) : (
                          <button
                            type="button"
                            onClick={() => void handleToggleEquipBackpackItem(bpItem)}
                            className="use-btn h-[28px] min-w-[88px] px-4 rounded-full text-[12px] font-extrabold active:scale-95 transition-transform whitespace-nowrap"
                            style={
                              effectiveEquipped
                                ? {
                                    background:
                                      'linear-gradient(180deg, #FEF08A 0%, #ECC044 55%, #CE931B 100%)',
                                    border: '1px solid #FEF9C3',
                                    color: '#1E1303',
                                  }
                                : {
                                    background:
                                      'linear-gradient(180deg, #1EA356 0%, #0C6B35 100%)',
                                    border: '1.2px solid #FDE047',
                                    color: '#FEF08A',
                                  }
                            }
                          >
                            {effectiveEquipped ? 'Using' : 'Use'}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )
          )}
        </main>
      </div>

      {/* ================= SHOP PINNED BOTTOM BAR: COINS + SEND + PURCHASE (SCREENSHOTS 1 & 2) ================= */}
      {viewMode === 'shop' && (
        <footer
          className="relative z-20 min-h-[66px] h-auto pt-2.5 pb-[max(10px,env(safe-area-inset-bottom))] px-2.5 sm:px-3 flex items-center justify-between gap-2 shrink-0"
          style={{
            background: 'linear-gradient(180deg, #078C4F 0%, #026D3A 45%, #01592E 100%)',
            boxShadow: '0 -4px 16px rgba(0, 0, 0, 0.38)',
          }}
        >
          {/* Exact Top Ornate Golden Bar with Left & Right Emerald Gemstones */}
          <img
            src={EMERALD_SHOP_UI_ASSETS.footerOrnamentTop}
            alt=""
            aria-hidden="true"
            className="absolute top-0 left-0 right-0 w-full h-[18px] object-fill pointer-events-none select-none"
          />

          {/* Left: 3D Gold Coin Icon + Live User Coins + ">" */}
          <div className="relative z-10 flex items-center gap-1.5 min-w-0">
            <GoldCoin3DIcon size={21} />
            <span className="text-[14px] sm:text-[15.5px] font-bold text-white tabular-nums truncate">
              {Math.max(0, Math.floor(userCoins)).toLocaleString()}
            </span>
            <span className="text-[14px] font-bold text-white/95 ml-0.5">&gt;</span>
          </div>

          {/* Right: "Send" + "purchase" Buttons (1:1 Reference Colors & Typography) */}
          <div className="relative z-10 flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={!selectedShopItem}
              onClick={() => {
                if (!selectedShopItem) return;
                playUIClick('toggle');
                setIsSendModalOpen(true);
              }}
              className="h-[37px] min-w-[74px] sm:min-w-[86px] px-3 sm:px-4 rounded-full text-[13px] sm:text-[13.5px] font-bold text-white active:scale-95 transition-transform disabled:opacity-45 whitespace-nowrap shadow-[0_2px_8px_rgba(0,0,0,0.28)]"
              style={{
                background: 'linear-gradient(180deg, #1EB867 0%, #057B3C 100%)',
                border: '1.8px solid #F6DC43',
              }}
            >
              Send
            </button>

            <button
              type="button"
              disabled={!selectedShopItem || isPurchasing}
              onClick={() => void handlePurchaseSelected()}
              className="h-[37px] min-w-[84px] sm:min-w-[96px] px-3 sm:px-4 rounded-full text-[13px] sm:text-[13.5px] font-bold text-[#141414] active:scale-95 transition-transform disabled:opacity-45 whitespace-nowrap shadow-[0_2px_10px_rgba(0,0,0,0.28)]"
              style={{
                background:
                  'linear-gradient(180deg, #FCEB94 0%, #E7BB3F 55%, #D39E22 100%)',
                border: '1.8px solid #FFF29C',
              }}
            >
              {isPurchasing ? 'Buying...' : 'purchase'}
            </button>
          </div>
        </footer>
      )}

      {/* ================= LIVE ITEM PREVIEW OVERLAY ("▶" — 1:1 SCREENSHOT 2 FOR FRAMES) ================= */}
      {previewTarget && (
        <div
          className="absolute inset-0 z-[90] bg-black/80 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setPreviewTarget(null)}
        >
          {previewTarget.shopCategory === 'profile_photo_frame' ? (
            <div className="flex flex-col items-center justify-center text-center select-none pointer-events-none">
              <div className="text-[19px] font-bold text-white tracking-wide mb-4 drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)]">
                {previewTarget.name}
              </div>
              <div className="relative w-[224px] h-[224px] flex items-center justify-center">
                {/* Logged-in User's Real Circular DP inside the Live Animated Frame */}
                <img
                  src={resolveAssetUrl(userProfile.avatar || ASSETS.SHEHZADA_AVATAR)}
                  alt={userProfile.nickname}
                  decoding="sync"
                  loading="eager"
                  referrerPolicy="no-referrer"
                  className={
                    previewTarget.mediaUrl.includes('/assets/pin_frames/')
                      ? 'w-[118px] h-[118px] rounded-full object-cover z-10 shadow-lg'
                      : previewTarget.mediaUrl.includes('/assets/halloween_frames/')
                      ? 'w-[126px] h-[126px] rounded-full object-cover z-10 shadow-lg'
                      : 'w-[152px] h-[152px] rounded-full object-cover z-10 shadow-lg'
                  }
                />
                <img
                  src={resolveAssetUrl(
                    previewTarget.mediaUrl && previewTarget.mediaFormat !== 'SVGA'
                      ? previewTarget.mediaUrl
                      : SHOP_CATEGORY_3D_ICON_MAP.profile_photo_frame
                  )}
                  alt={previewTarget.name}
                  decoding="sync"
                  loading="eager"
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 w-full h-full object-contain z-20 drop-shadow-[0_8px_22px_rgba(0,0,0,0.75)]"
                />
              </div>
            </div>
          ) : (
            <div
              className="w-full max-w-[min(100%,340px)] max-h-[88dvh] overflow-y-auto rounded-[18px] p-5 relative flex flex-col items-center text-center border-[1.5px] border-[#FDE047]"
              style={{
                background: 'radial-gradient(circle at 50% 30%, #0F6D3B 0%, #063B1E 100%)',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setPreviewTarget(null)}
                className="absolute top-3 right-3 w-7 h-7 rounded-full bg-black/35 text-white text-xs font-bold flex items-center justify-center"
              >
                ✕
              </button>
              <RealShopOrBackpackArtwork
                name={previewTarget.name}
                shopCategory={previewTarget.shopCategory}
                mediaUrl={previewTarget.mediaUrl}
                mediaFormat={previewTarget.mediaFormat}
                specialNumber={previewTarget.specialNumber}
                userAvatar={userProfile.avatar}
                large
              />
              <div className="mt-3 text-[15px] font-bold text-white">{previewTarget.name}</div>
              <div className="mt-0.5 text-xs text-[#FEF08A] font-semibold">
                {previewTarget.subtitle}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ================= SEND TO FRIEND UID MODAL ("Send" BUTTON) ================= */}
      {isSendModalOpen && selectedShopItem && (
        <div
          className="absolute inset-0 z-[90] bg-black/75 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setIsSendModalOpen(false)}
        >
          <div
            className="w-full max-w-[min(100%,340px)] max-h-[88dvh] overflow-y-auto rounded-[18px] p-4 border-[1.5px] border-[#FDE047] space-y-3"
            style={{
              background: 'linear-gradient(180deg, #0B5E32 0%, #05351B 100%)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[14.5px] font-bold text-[#FEF08A]">
                Send {selectedShopItem.name}
              </h3>
              <button
                type="button"
                onClick={() => setIsSendModalOpen(false)}
                className="w-7 h-7 rounded-full bg-black/30 text-white text-xs font-bold"
              >
                ✕
              </button>
            </div>
            <p className="text-xs text-[#B8ECCE]">
              Enter friend&apos;s permanent 8-digit User UID. Item will go directly into their{' '}
              <span className="text-[#FEF08A] font-bold">
                My backpack &rarr; {activeCategoryMeta.backpackSidebarLabel}
              </span>
              .
            </p>
            <input
              type="text"
              inputMode="numeric"
              maxLength={8}
              value={sendRecipientUid}
              onChange={(e) => setSendRecipientUid(e.target.value.replace(/\D/g, '').slice(0, 8))}
              placeholder="8-digit UID (e.g. 41062499)"
              className="w-full px-3 py-2.5 rounded-xl bg-[#042814] border border-[#38B86A] text-sm font-bold text-white placeholder:text-white/40 focus:outline-none focus:border-[#FDE047]"
            />
            <div className="flex items-center justify-between text-xs text-[#FEF08A] font-bold">
              <span>Price:</span>
              <span className="tabular-nums">
                🪙 {selectedShopItem.priceCoins.toLocaleString()} Coins
              </span>
            </div>
            <button
              type="button"
              disabled={isSendingGift}
              onClick={() => void handleConfirmSendToUid()}
              className="w-full h-[38px] rounded-full text-[13px] font-extrabold text-[#1E1303] active:scale-95 transition-transform"
              style={{
                background:
                  'linear-gradient(180deg, #FEF08A 0%, #F4BE37 55%, #D69016 100%)',
                border: '1.5px solid #FEF9C3',
              }}
            >
              {isSendingGift ? 'Sending...' : 'Confirm & Send'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 4. COMPACT 8-CATEGORY REAL SHOP ADMIN PUBLISHER MODAL (AdminPanelModal)
// ============================================================================

export const AdminPanelModal: React.FC<{
  isShopPopulated: boolean;
  lastPopulatedTimestamp: string | null;
  userProfile: UserProfileData;
  onPopulateEntireShop: () => void;
  onEquipShopItem: (item: ShopCatalogItem) => void;
  onOpenShopModal: () => void;
  onClose: () => void;
}> = ({ onOpenShopModal, onClose }) => {
  const [selectedCategory, setSelectedCategory] =
    useState<ExactShopCategoryId>('profile_photo_frame');
  const [itemName, setItemName] = useState<string>('');
  const [priceCoins, setPriceCoins] = useState<string>('50000');
  const [durationDays, setDurationDays] = useState<number>(30);
  const [specialNumber, setSpecialNumber] = useState<string>('');
  const [mediaUrl, setMediaUrl] = useState<string>('');
  const [mediaFormat, setMediaFormat] = useState<ExactShopMediaFormat>('PNG');
  const [catalog, setCatalog] = useState<RealShopCatalogItem[]>(() => getRealShopCatalogSync());
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    return subscribeToRealShopCatalog(setCatalog);
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2600);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    const fmt: ExactShopMediaFormat =
      ext === 'mp4' || file.type.startsWith('video/')
        ? 'MP4'
        : ext === 'svga'
        ? 'SVGA'
        : ext === 'gif'
        ? 'GIF'
        : ext === 'jpg' || ext === 'jpeg'
        ? 'JPG'
        : 'PNG';
    setMediaFormat(fmt);
    if (!itemName.trim()) {
      setItemName(file.name.replace(/\.[^/.]+$/, '').replace(/[-_]+/g, ' '));
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setMediaUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handlePublish = async () => {
    const cleanName = itemName.trim();
    const finalUrl = mediaUrl.trim();
    if (!cleanName || !finalUrl) {
      showToast('Enter item name and upload/paste media first.');
      return;
    }
    await publishRealShopCatalogItem({
      name: cleanName,
      shopCategory: selectedCategory,
      priceCoins: Math.max(0, parseInt(priceCoins, 10) || 0),
      durationDays,
      durationLabel: formatDurationLabel(durationDays),
      mediaUrl: finalUrl,
      mediaFormat,
      specialNumber: specialNumber.trim(),
    });
    setItemName('');
    setMediaUrl('');
    setSpecialNumber('');
    const catMeta = EXACT_SIDEBAR_CATEGORIES.find((c) => c.id === selectedCategory);
    showToast(`Added permanently to Shop -> ${catMeta?.fullLabel || selectedCategory}!`);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-[3px] flex items-center justify-center p-2.5 select-none"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[min(100%,440px)] h-auto max-h-[92dvh] rounded-[20px] bg-[#063B1E] border-[1.5px] border-[#FDE047] shadow-2xl flex flex-col overflow-hidden relative text-white"
        onClick={(e) => e.stopPropagation()}
      >
        {toast && (
          <div className="absolute top-13 left-1/2 -translate-x-1/2 z-50 bg-[#042814] text-[#FEF08A] px-3 py-1.5 rounded-full text-xs font-bold border border-[#FDE047] truncate max-w-[90%]">
            {toast}
          </div>
        )}

        <div className="px-4 py-3 flex items-center justify-between border-b border-white/15 bg-[#042E17]">
          <h2 className="text-[14.5px] font-bold text-[#FEF08A]">
            Admin Shop Publisher ({catalog.length} Live)
          </h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenShopModal}
              className="px-2.5 py-1 rounded-full bg-[#FDE047] text-[#1E1303] text-xs font-extrabold"
            >
              Open Shop
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-7 h-7 rounded-full bg-white/10 text-white text-xs font-bold"
            >
              ✕
            </button>
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto p-3.5 space-y-3">
          <div className="grid grid-cols-2 gap-1.5">
            {EXACT_SIDEBAR_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-2.5 py-2 rounded-xl text-left text-xs font-bold border transition-colors truncate ${
                  selectedCategory === cat.id
                    ? 'bg-[#FDE047] text-[#1E1303] border-[#FEF9C3]'
                    : 'bg-[#08502B] text-[#B8ECCE] border-white/15'
                }`}
              >
                {cat.fullLabel}
              </button>
            ))}
          </div>

          <input
            type="file"
            accept=".png,.jpg,.jpeg,.gif,.svga,.mp4,image/*,video/*"
            onChange={handleFileUpload}
            className="block w-full text-xs text-white/85 file:mr-2.5 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-[#FDE047] file:text-[#1E1303] file:font-extrabold"
          />

          <input
            type="text"
            value={itemName}
            onChange={(e) => setItemName(e.target.value)}
            placeholder="Item Name"
            className="w-full px-3 py-2 rounded-xl bg-[#042814] border border-white/20 text-xs text-white"
          />

          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              value={priceCoins}
              onChange={(e) => setPriceCoins(e.target.value)}
              placeholder="Price in Coins"
              className="px-3 py-2 rounded-xl bg-[#042814] border border-white/20 text-xs text-[#FEF08A] font-bold"
            />
            <select
              value={durationDays}
              onChange={(e) => setDurationDays(Number(e.target.value))}
              className="px-3 py-2 rounded-xl bg-[#042814] border border-white/20 text-xs text-white font-bold"
            >
              <option value={7}>7 day</option>
              <option value={15}>15 day</option>
              <option value={30}>30 day</option>
              <option value={0}>Permanent</option>
            </select>
          </div>

          {selectedCategory === 'lucky_account' && (
            <input
              type="text"
              value={specialNumber}
              onChange={(e) => setSpecialNumber(e.target.value)}
              placeholder="Lucky ID / Event Title (e.g. 888888)"
              className="w-full px-3 py-2 rounded-xl bg-[#042814] border border-white/20 text-xs text-white"
            />
          )}

          <button
            type="button"
            onClick={() => void handlePublish()}
            className="w-full py-2.5 rounded-xl bg-[#FDE047] text-[#1E1303] text-xs font-extrabold"
          >
            Publish Permanently to {EXACT_SIDEBAR_CATEGORIES.find((c) => c.id === selectedCategory)?.fullLabel}
          </button>

          <div className="space-y-2 pt-2 border-t border-white/15">
            <div className="text-xs font-bold text-[#FEF08A]">
              Published Shop Items (Permanent until deleted here)
            </div>
            {catalog.map((item) => {
              const catLabel =
                EXACT_SIDEBAR_CATEGORIES.find((c) => c.id === item.shopCategory)?.fullLabel ||
                item.shopCategory;
              return (
                <div
                  key={item.itemId}
                  className="p-2.5 rounded-xl bg-[#042814] border border-white/15 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white truncate">{item.name}</div>
                    <div className="text-[10.5px] text-[#B8ECCE] truncate">
                      {catLabel} · {item.durationLabel} · 🪙 {item.priceCoins.toLocaleString()}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      void deleteRealShopCatalogItem(item.itemId);
                      showToast(`Deleted "${item.name}" from Shop.`);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-red-500/25 border border-red-400/40 text-red-200 text-[11px] font-bold shrink-0"
                  >
                    Delete
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

