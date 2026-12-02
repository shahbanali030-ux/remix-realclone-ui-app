import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  UserProfileData,
  loadGlobalCurrentUser,
  syncGlobalCurrentUser,
} from './AuthLoginFlow';
import { backpackState } from './ShopAdminSystem';
import {
  VipMobilePreviewScreen,
  VipBorderConfig,
  DEFAULT_VIP_BORDER_CONFIG,
  GrandNobleArchFrame,
} from './VipMobilePreviewScreen';

import {
  executeMasterComboPipeline,
  autoChromaKeyAndCrop,
  extractVipThemePalette,
  loadImage,
} from '../utils/vipAssetEngine';
import { resolveAssetUrl } from '../utils/assetRegistry';
import {
  loadAllVipMarkedAssets,
  saveAllVipMarkedAssets,
  VipMarkedTierAssets,
  PINTEREST_PIN_SOURCE_LINK,
  PINTEREST_PIN_DIRECT_IMAGE,
  DEFAULT_VIP_MARKED_ASSETS,
} from '../utils/vipPinterestAssets';

export type VipTierLevel = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

export type VipAssetType =
  | 'svga_frame'
  | 'chat_bubble'
  | 'rare_car'
  | 'profile_bg'
  | 'entrance_effect';

export type VipAssetFormat = 'SVGA' | 'MP4' | 'GIF' | 'PNG' | 'JPG' | 'WEBP';

export interface VipTierConfig {
  tier: VipTierLevel;
  code: string;
  name: string;
  badgeEmoji: string;
  crestImage: string;
  comboThemeImage?: string;
  themeAccentColor?: string;
  themeGlowRgba?: string;
  themeBgGrad?: string;
  themeBorderColor?: string;
  wingsGradStart?: string;
  wingsGradEnd?: string;
  wingsCoreGem?: string;
  borderConfig?: VipBorderConfig;
  priceCoins: number;
  priceUsd: number;
  dailyCoinReward: number;
  expRequired: number;
  renewalDiscountPercent: number;
  isActive: boolean;
}

export interface VipAssetItem {
  id: string;
  tier: VipTierLevel;
  type: VipAssetType;
  typeLabel: string;
  format: VipAssetFormat;
  name: string;
  url: string;
  hasAudio?: boolean;
}

export interface VipPrivilegeItem {
  key: string;
  icon: string;
  title: string;
  description: string;
  enabledByTier: Record<VipTierLevel, boolean>;
}

export interface ManagedUser {
  uid: string;
  nickname: string;
  avatar: string;
  coins: number;
  vipTier: VipTierLevel | null;
  expiresAt: string | null;
  isLifetime: boolean;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  admin: string;
  action: string;
  details: string;
}

// Initial 7 VIP Tiers Production Defaults with Adaptive Color Themes
const INITIAL_TIERS: Record<VipTierLevel, VipTierConfig> = {
  1: {
    tier: 1,
    code: 'VIP 1',
    name: 'Silver Frost Pegasus',
    badgeEmoji: '🦄',
    crestImage: resolveAssetUrl('/src/assets/vip_system/vip_crest_1.png'),
    themeAccentColor: '#38BDF8',
    themeGlowRgba: 'rgba(56, 189, 248, 0.55)',
    themeBorderColor: '#38BDF8',
    themeBgGrad: 'linear-gradient(180deg, #0D2D3A 0%, #0A131A 52%, #0A0B0F 100%)',
    borderConfig: DEFAULT_VIP_BORDER_CONFIG[1],
    priceCoins: 150000,
    priceUsd: 15,
    dailyCoinReward: 32400,
    expRequired: 150000,
    renewalDiscountPercent: 10,
    isActive: true,
  },
  2: {
    tier: 2,
    code: 'VIP 2',
    name: 'Silver-Gold Crowned Wolf',
    badgeEmoji: '🐺',
    crestImage: resolveAssetUrl('/src/assets/vip_system/vip_crest_2.png'),
    themeAccentColor: '#F59E0B',
    themeGlowRgba: 'rgba(245, 158, 11, 0.55)',
    themeBorderColor: '#F59E0B',
    themeBgGrad: 'linear-gradient(180deg, #2D200E 0%, #15110B 52%, #0A0B0F 100%)',
    borderConfig: DEFAULT_VIP_BORDER_CONFIG[2],
    priceCoins: 300000,
    priceUsd: 30,
    dailyCoinReward: 61200,
    expRequired: 300000,
    renewalDiscountPercent: 10,
    isActive: true,
  },
  3: {
    tier: 3,
    code: 'VIP 3',
    name: 'Emerald-Gold Crowned Tiger',
    badgeEmoji: '🐯',
    crestImage: resolveAssetUrl('/src/assets/vip_system/vip_crest_3.png'),
    themeAccentColor: '#10B981',
    themeGlowRgba: 'rgba(16, 185, 129, 0.58)',
    themeBorderColor: '#10B981',
    themeBgGrad: 'linear-gradient(180deg, #092C22 0%, #091613 52%, #0A0B0F 100%)',
    borderConfig: DEFAULT_VIP_BORDER_CONFIG[3],
    priceCoins: 1000000,
    priceUsd: 99.99,
    dailyCoinReward: 216000,
    expRequired: 1000000,
    renewalDiscountPercent: 12,
    isActive: true,
  },
  4: {
    tier: 4,
    code: 'VIP 4',
    name: 'Amethyst-Gold Sovereign Beast',
    badgeEmoji: '🦁',
    crestImage: resolveAssetUrl('/src/assets/vip_system/vip_crest_4.png'),
    themeAccentColor: '#A855F7',
    themeGlowRgba: 'rgba(168, 85, 247, 0.60)',
    themeBorderColor: '#A855F7',
    themeBgGrad: 'linear-gradient(180deg, #27133E 0%, #130B1D 52%, #0A0B0F 100%)',
    borderConfig: DEFAULT_VIP_BORDER_CONFIG[4],
    priceCoins: 3000000,
    priceUsd: 300,
    dailyCoinReward: 675000,
    expRequired: 3000000,
    renewalDiscountPercent: 15,
    isActive: true,
  },
  5: {
    tier: 5,
    code: 'VIP 5',
    name: 'Sapphire-Gold Imperial Griffin',
    badgeEmoji: '🦅',
    crestImage: resolveAssetUrl('/src/assets/vip_system/vip_crest_5.png'),
    themeAccentColor: '#3B82F6',
    themeGlowRgba: 'rgba(59, 130, 246, 0.65)',
    themeBorderColor: '#3B82F6',
    themeBgGrad: 'linear-gradient(180deg, #0E234A 0%, #091224 52%, #0A0B0F 100%)',
    borderConfig: DEFAULT_VIP_BORDER_CONFIG[5],
    priceCoins: 7000000,
    priceUsd: 700,
    dailyCoinReward: 1566000,
    expRequired: 7000000,
    renewalDiscountPercent: 18,
    isActive: true,
  },
  6: {
    tier: 6,
    code: 'VIP 6',
    name: 'Magenta-Gold Imperial Lion',
    badgeEmoji: '🦁',
    crestImage: resolveAssetUrl('/src/assets/vip_system/vip_crest_6.png'),
    themeAccentColor: '#EC4899',
    themeGlowRgba: 'rgba(236, 72, 153, 0.68)',
    themeBorderColor: '#EC4899',
    themeBgGrad: 'linear-gradient(180deg, #3A102D 0%, #190915 52%, #0A0B0F 100%)',
    borderConfig: DEFAULT_VIP_BORDER_CONFIG[6],
    priceCoins: 15000000,
    priceUsd: 1500,
    dailyCoinReward: 3375000,
    expRequired: 15000000,
    renewalDiscountPercent: 20,
    isActive: true,
  },
  7: {
    tier: 7,
    code: 'VIP 7',
    name: 'Supreme Solar Flame Phoenix',
    badgeEmoji: '🔥',
    crestImage: resolveAssetUrl('/src/assets/vip_system/vip_crest_7.png'),
    themeAccentColor: '#EF4444',
    themeGlowRgba: 'rgba(239, 68, 68, 0.75)',
    themeBorderColor: '#EF4444',
    themeBgGrad: 'linear-gradient(180deg, #3D180A 0%, #1B0C08 52%, #0A0B0F 100%)',
    borderConfig: DEFAULT_VIP_BORDER_CONFIG[7],
    priceCoins: 50000000,
    priceUsd: 5000,
    dailyCoinReward: 10800000,
    expRequired: 50000000,
    renewalDiscountPercent: 25,
    isActive: true,
  },
  8: {
    tier: 7 as VipTierLevel,
    code: 'VIP 7',
    name: 'Supreme Solar Flame Phoenix',
    badgeEmoji: '🔥',
    crestImage: resolveAssetUrl('/src/assets/vip_system/vip_crest_7.png'),
    themeAccentColor: '#EF4444',
    themeGlowRgba: 'rgba(239, 68, 68, 0.75)',
    themeBorderColor: '#EF4444',
    themeBgGrad: 'linear-gradient(180deg, #3D180A 0%, #1B0C08 52%, #0A0B0F 100%)',
    borderConfig: DEFAULT_VIP_BORDER_CONFIG[7],
    priceCoins: 50000000,
    priceUsd: 5000,
    dailyCoinReward: 10800000,
    expRequired: 50000000,
    renewalDiscountPercent: 25,
    isActive: true,
  },
};

const INITIAL_PRIVILEGES: VipPrivilegeItem[] = [
  {
    key: 'invisibility',
    icon: '🕶️',
    title: 'Stealth / Invisible Room Entry',
    description: 'Enter any voice room invisibly without entrance animation or viewer footprint.',
    enabledByTier: { 1: false, 2: true, 3: true, 4: true, 5: true, 6: true, 7: true, 8: true },
  },
  {
    key: 'anti_blocking',
    icon: '🛡️',
    title: 'Anti-Kick & Anti-Ban Immunity',
    description: 'Immune to room kick or ban actions initiated by lower-tier room moderators.',
    enabledByTier: { 1: true, 2: true, 3: true, 4: true, 5: true, 6: true, 7: true, 8: true },
  },
  {
    key: 'free_family_creation',
    icon: '🏰',
    title: 'Free Family Guild Creation',
    description: 'Create an official voice room family guild with 0 coins creation fee.',
    enabledByTier: { 1: false, 2: false, 3: false, 4: true, 5: true, 6: true, 7: true, 8: true },
  },
  {
    key: 'microphone_effects',
    icon: '🎙️',
    title: 'Microphone Sound Wave Halo',
    description: 'Animated glowing sound waves and pulsing aura on voice room mic seats.',
    enabledByTier: { 1: false, 2: false, 3: true, 4: true, 5: true, 6: true, 7: true, 8: true },
  },
  {
    key: 'regional_announcements',
    icon: '📢',
    title: 'Server-Wide Banner Announcements',
    description: 'Luxury banner announcement broadcast across all active voice rooms upon room entry.',
    enabledByTier: { 1: false, 2: false, 3: false, 4: true, 5: true, 6: true, 7: true, 8: true },
  },
  {
    key: 'room_mute_immunity',
    icon: '🚫',
    title: 'Microphone Mute Immunity',
    description: 'Cannot be silenced or unseated by room admins (only room host has authority).',
    enabledByTier: { 1: false, 2: true, 3: true, 4: true, 5: true, 6: true, 7: true, 8: true },
  },
  {
    key: 'bypass_room_capacity',
    icon: '🚪',
    title: 'Bypass Room Audience Limit',
    description: 'Enter full voice party rooms even when standard audience limit is reached.',
    enabledByTier: { 1: false, 2: false, 3: true, 4: true, 5: true, 6: true, 7: true, 8: true },
  },
  {
    key: 'exclusive_chat_bubble',
    icon: '💬',
    title: 'Royal Animated Chat Bubble',
    description: 'Exclusive 3D embossed metallic chat bubble in room public conversations.',
    enabledByTier: { 1: true, 2: true, 3: true, 4: true, 5: true, 6: true, 7: true, 8: true },
  },
  {
    key: 'golden_uid_highlight',
    icon: '✨',
    title: 'Imperial Golden UID Plaque',
    description: 'Special golden gradient UID font and noble border on user profile card.',
    enabledByTier: { 1: false, 2: false, 3: false, 4: false, 5: true, 6: true, 7: true, 8: true },
  },
  {
    key: 'dedicated_vip_butler',
    icon: '🛎️',
    title: '24/7 Dedicated VIP Butler',
    description: 'Direct priority VIP customer service channel for instant assistance.',
    enabledByTier: { 1: false, 2: false, 3: false, 4: false, 5: true, 6: true, 7: true, 8: true },
  },
];

const INITIAL_ASSETS: VipAssetItem[] = [
  {
    id: 'asset-1-frame',
    tier: 1,
    type: 'svga_frame',
    typeLabel: 'Avatar Frame',
    format: 'SVGA',
    name: 'Silver-Cyan Winged Pegasus Frame',
    url: resolveAssetUrl('/src/assets/vip_system/vip_frame_1.png'),
  },
  {
    id: 'asset-1-bubble',
    tier: 1,
    type: 'chat_bubble',
    typeLabel: 'Chat Bubble',
    format: 'PNG',
    name: 'Pegasus Icy Cyan Speech Bubble',
    url: resolveAssetUrl('/src/assets/vip_system/vip_bubble_1.png'),
  },
  {
    id: 'asset-1-car',
    tier: 1,
    type: 'rare_car',
    typeLabel: 'Rare Car / Mount',
    format: 'PNG',
    name: 'Locked Rare Mount Preview',
    url: resolveAssetUrl('/src/assets/vip_system/vip_rare_car_locked.png'),
    hasAudio: true,
  },
  {
    id: 'asset-1-bg',
    tier: 1,
    type: 'profile_bg',
    typeLabel: 'Profile Background',
    format: 'PNG',
    name: 'Locked Profile Card Background',
    url: resolveAssetUrl('/src/assets/vip_system/vip_card_bg_locked.png'),
  },
  {
    id: 'asset-1-entry',
    tier: 1,
    type: 'entrance_effect',
    typeLabel: 'Entrance Effect',
    format: 'PNG',
    name: 'VIP 1 Pegasus Frost Entrance Banner',
    url: resolveAssetUrl('/src/assets/vip_system/vip_entrance_1.png'),
    hasAudio: true,
  },
];

// Helper to generate default visual assets for tiers 2..7
for (let t = 2; t <= 7; t++) {
  const tierNum = t as VipTierLevel;
  const cfg = INITIAL_TIERS[tierNum];
  INITIAL_ASSETS.push(
    {
      id: `asset-${t}-frame`,
      tier: tierNum,
      type: 'svga_frame',
      typeLabel: 'Avatar Frame',
      format: 'PNG',
      name: `${cfg.name} Frame`,
      url: resolveAssetUrl(`/src/assets/vip_system/vip_frame_${t}.png`),
    },
    {
      id: `asset-${t}-bubble`,
      tier: tierNum,
      type: 'chat_bubble',
      typeLabel: 'Chat Bubble',
      format: 'PNG',
      name: `${cfg.name} Bubble`,
      url: resolveAssetUrl(`/src/assets/vip_system/vip_bubble_${t}.png`),
    },
    {
      id: `asset-${t}-car`,
      tier: tierNum,
      type: 'rare_car',
      typeLabel: 'Rare Car / Mount',
      format: 'PNG',
      name: `${cfg.name} Rare Mount`,
      url: resolveAssetUrl(
        t >= 5
          ? `/src/assets/vip_system/vip_rare_car_${t}.png`
          : '/src/assets/vip_system/vip_rare_car_locked.png'
      ),
      hasAudio: true,
    },
    {
      id: `asset-${t}-bg`,
      tier: tierNum,
      type: 'profile_bg',
      typeLabel: 'Profile Background',
      format: 'PNG',
      name: `${cfg.name} Profile Card Background`,
      url: resolveAssetUrl(
        t >= 3
          ? `/src/assets/vip_system/vip_card_bg_${t}.png`
          : '/src/assets/vip_system/vip_card_bg_locked.png'
      ),
    },
    {
      id: `asset-${t}-entry`,
      tier: tierNum,
      type: 'entrance_effect',
      typeLabel: 'Entrance Effect',
      format: 'PNG',
      name: `${cfg.name} Awesome Entrance`,
      url: resolveAssetUrl(`/src/assets/vip_system/vip_entrance_${t}.png`),
      hasAudio: true,
    }
  );
}

const INITIAL_USERS: ManagedUser[] = [
  {
    uid: '10176759',
    nickname: '🖤SHEHZADA ↠',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
    coins: 45193,
    vipTier: 7,
    expiresAt: '2099-12-31',
    isLifetime: true,
  },
  {
    uid: '81920456',
    nickname: 'Princess Zara 👑',
    avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150',
    coins: 28400000,
    vipTier: 4,
    expiresAt: '2026-11-20',
    isLifetime: false,
  },
  {
    uid: '55432190',
    nickname: 'Shadow Dragon 🐉',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
    coins: 8500000,
    vipTier: 2,
    expiresAt: '2026-05-01',
    isLifetime: false,
  },
  {
    uid: '99201488',
    nickname: 'Anya Star Singer 🎤',
    avatar: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=150',
    coins: 1200000,
    vipTier: null,
    expiresAt: null,
    isLifetime: false,
  },
];

// Utility: Extracts dominant saturated color palette from an uploaded image for automated theme combos
export function extractImageColorTheme(imageUrl: string): Promise<{
  accentColor: string;
  glowRgba: string;
  bgGrad: string;
  borderColor: string;
}> {
  return new Promise(async (resolve) => {
    const fallback = {
      accentColor: '#F59E0B',
      glowRgba: 'rgba(245, 158, 11, 0.65)',
      bgGrad: 'linear-gradient(180deg, #1E293B 0%, #0F172A 50%, #07090E 100%)',
      borderColor: '#F59E0B',
    };

    try {
      const img = await loadImage(imageUrl);
      const canvas = document.createElement('canvas');
      canvas.width = 40;
      canvas.height = 40;
      const ctx = canvas.getContext('2d');
      if (!ctx) return resolve(fallback);

      ctx.drawImage(img, 0, 0, 40, 40);
      let data: Uint8ClampedArray;
      try {
        data = ctx.getImageData(0, 0, 40, 40).data;
      } catch {
        return resolve(fallback);
      }

      let maxScore = -1;
      let bestR = 245,
        bestG = 158,
        bestB = 11;

      for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const a = data[i + 3];

        if (a < 120) continue;
        const max = Math.max(r, g, b);
        const min = Math.min(r, g, b);
        const brightness = (r + g + b) / 3;

        // Avoid too dark or near white
        if (brightness < 35 || brightness > 235) continue;

        // Saturation
        const delta = max - min;
        const sat = max === 0 ? 0 : delta / max;

        // Score vibrant saturated color
        const score = sat * 1.8 + brightness / 255;
        if (score > maxScore) {
          maxScore = score;
          bestR = r;
          bestG = g;
          bestB = b;
        }
      }

      const hex = `#${((1 << 24) + (bestR << 16) + (bestG << 8) + bestB).toString(16).slice(1)}`;
      const glowRgba = `rgba(${bestR}, ${bestG}, ${bestB}, 0.68)`;
      const borderColor = `rgba(${bestR}, ${bestG}, ${bestB}, 0.85)`;
      const bgGrad = `linear-gradient(180deg, rgba(${Math.round(bestR * 0.35)}, ${Math.round(bestG * 0.35)}, ${Math.round(bestB * 0.35)}, 0.95) 0%, rgba(${Math.round(bestR * 0.12)}, ${Math.round(bestG * 0.12)}, ${Math.round(bestB * 0.12)}, 0.98) 52%, #07090E 100%)`;

      resolve({
        accentColor: hex,
        glowRgba,
        bgGrad,
        borderColor,
      });
    } catch {
      resolve(fallback);
    }
  });
}

interface VipNobleAdminPanelProps {
  onClose?: () => void;
  currentUserProfile?: UserProfileData;
  onRefreshProfile?: () => void;
}

export const VipNobleAdminPanel: React.FC<VipNobleAdminPanelProps> = ({
  onClose,
  currentUserProfile,
  onRefreshProfile,
}) => {
  // Navigation: Main Tab
  const [mainTab, setMainTab] = useState<'tiers' | 'users' | 'schema' | 'audit'>('tiers');

  // Active VIP Tier tab (VIP 1 to VIP 7)
  const [activeTier, setActiveTier] = useState<VipTierLevel>(1);

  // Reactive State with LocalStorage
  const [tiers, setTiers] = useState<Record<VipTierLevel, VipTierConfig>>(() => {
    try {
      const saved = localStorage.getItem('vip_admin_tiers_clean_v3');
      if (saved) return JSON.parse(saved);
    } catch {}
    return INITIAL_TIERS;
  });

  // Marked Asset Links State
  const [markedAssets, setMarkedAssets] = useState<Record<number, VipMarkedTierAssets>>(() => {
    return loadAllVipMarkedAssets();
  });

  const [currentArchFrameUrl, setCurrentArchFrameUrl] = useState<string>('');
  const [currentChatBubbleUrl, setCurrentChatBubbleUrl] = useState<string>('');
  const [currentAnnounceBannerUrl, setCurrentAnnounceBannerUrl] = useState<string>('');

  useEffect(() => {
    const item = markedAssets[activeTier] || DEFAULT_VIP_MARKED_ASSETS[activeTier] || DEFAULT_VIP_MARKED_ASSETS[1];
    setCurrentArchFrameUrl(item.archFrameUrl || '');
    setCurrentChatBubbleUrl(item.chatBubbleUrl || '');
    setCurrentAnnounceBannerUrl(item.announcementBannerUrl || '');
  }, [activeTier, markedAssets]);

  const [privileges, setPrivileges] = useState<VipPrivilegeItem[]>(() => {
    try {
      const saved = localStorage.getItem('vip_admin_privileges_clean_v3');
      if (saved) return JSON.parse(saved);
    } catch {}
    return INITIAL_PRIVILEGES;
  });

  const [assets, setAssets] = useState<VipAssetItem[]>(() => {
    try {
      const saved = localStorage.getItem('vip_admin_assets_clean_v4');
      if (saved) return JSON.parse(saved);
    } catch {}
    return INITIAL_ASSETS;
  });

  const [users, setUsers] = useState<ManagedUser[]>(() => {
    try {
      const saved = localStorage.getItem('vip_admin_users_clean_v2');
      if (saved) return JSON.parse(saved);
    } catch {}
    return INITIAL_USERS;
  });

  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(() => {
    try {
      const saved = localStorage.getItem('vip_admin_audit_clean_v2');
      if (saved) return JSON.parse(saved);
    } catch {}
    return [
      {
        id: 'log-1',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        admin: 'Super Admin',
        action: 'System Boot',
        details: 'VIP Noble Master Administration Dashboard loaded successfully.',
      },
    ];
  });

  // Toast message
  const [toast, setToast] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  // Sync current profile into users list if logged in
  useEffect(() => {
    const current = currentUserProfile || loadGlobalCurrentUser();
    if (current && current.uid) {
      setUsers((prev) => {
        const found = prev.find((u) => u.uid === current.uid);
        if (found) return prev;
        return [
          {
            uid: current.uid,
            nickname: current.nickname,
            avatar: current.avatar,
            coins: 500000,
            vipTier: (current.vipLevel as VipTierLevel) || null,
            expiresAt: '2099-12-31',
            isLifetime: true,
          },
          ...prev,
        ];
      });
    }
  }, [currentUserProfile]);

  // Persist state
  const saveState = (
    nextTiers?: Record<VipTierLevel, VipTierConfig>,
    nextPrivs?: VipPrivilegeItem[],
    nextAssets?: VipAssetItem[],
    nextUsers?: ManagedUser[],
    nextAudit?: AuditLogEntry[]
  ) => {
    try {
      if (nextTiers) localStorage.setItem('vip_admin_tiers_clean_v3', JSON.stringify(nextTiers));
      if (nextPrivs) localStorage.setItem('vip_admin_privileges_clean_v3', JSON.stringify(nextPrivs));
      if (nextAssets) localStorage.setItem('vip_admin_assets_clean_v4', JSON.stringify(nextAssets));
      if (nextUsers) localStorage.setItem('vip_admin_users_clean_v3', JSON.stringify(nextUsers));
      if (nextAudit) localStorage.setItem('vip_admin_audit_clean_v3', JSON.stringify(nextAudit));
    } catch {}
  };

  const currentTierConfig = tiers[activeTier];

  // Form state for current tier
  const [tierPriceCoins, setTierPriceCoins] = useState<number>(currentTierConfig.priceCoins);
  const [tierPriceUsd, setTierPriceUsd] = useState<number>(currentTierConfig.priceUsd);
  const [tierDailyReward, setTierDailyReward] = useState<number>(currentTierConfig.dailyCoinReward);
  const [tierExpRequired, setTierExpRequired] = useState<number>(currentTierConfig.expRequired);
  const [tierRenewalDiscount, setTierRenewalDiscount] = useState<number>(currentTierConfig.renewalDiscountPercent);

  useEffect(() => {
    setTierPriceCoins(currentTierConfig.priceCoins);
    setTierPriceUsd(currentTierConfig.priceUsd);
    setTierDailyReward(currentTierConfig.dailyCoinReward);
    setTierExpRequired(currentTierConfig.expRequired);
    setTierRenewalDiscount(currentTierConfig.renewalDiscountPercent);
  }, [activeTier, currentTierConfig]);

  // Save current tier changes
  const handleSaveTierEconomics = () => {
    const updatedTier: VipTierConfig = {
      ...currentTierConfig,
      priceCoins: Number(tierPriceCoins),
      priceUsd: Number(tierPriceUsd),
      dailyCoinReward: Number(tierDailyReward),
      expRequired: Number(tierExpRequired),
      renewalDiscountPercent: Number(tierRenewalDiscount),
    };

    const nextTiers = { ...tiers, [activeTier]: updatedTier };
    setTiers(nextTiers);

    const log: AuditLogEntry = {
      id: `log-${Date.now()}`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      admin: 'Super Admin',
      action: `Update ${updatedTier.code}`,
      details: `Saved: ${updatedTier.priceCoins.toLocaleString()} Coins ($${updatedTier.priceUsd}), +${updatedTier.dailyCoinReward.toLocaleString()} Daily Coins`,
    };
    const nextLogs = [log, ...auditLogs];
    setAuditLogs(nextLogs);
    saveState(nextTiers, undefined, undefined, undefined, nextLogs);

    showToast(`✅ ${updatedTier.code} pricing & daily rewards saved!`);
  };

  // Toggle privilege for current tier
  const handleTogglePrivilege = (privKey: string) => {
    const nextPrivs = privileges.map((p) => {
      if (p.key === privKey) {
        const currentVal = p.enabledByTier[activeTier];
        return {
          ...p,
          enabledByTier: {
            ...p.enabledByTier,
            [activeTier]: !currentVal,
          },
        };
      }
      return p;
    });

    setPrivileges(nextPrivs);
    saveState(undefined, nextPrivs);
    const targetPriv = nextPrivs.find((p) => p.key === privKey);
    const nowEnabled = targetPriv?.enabledByTier[activeTier];
    showToast(`${nowEnabled ? '⚡ Activated' : '⏸️ Deactivated'} ${targetPriv?.title} on VIP ${activeTier}`);
  };

  // Mobile Preview Testing Mode (Full Color vs Greyscale Locked)
  const [previewUnlockedMode, setPreviewUnlockedMode] = useState<boolean>(true);

  // Upload or replace asset for current tier
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadingAssetType, setUploadingAssetType] = useState<VipAssetType | null>(null);

  const handleTriggerUpload = (type: VipAssetType) => {
    setUploadingAssetType(type);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
      fileInputRef.current.click();
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !uploadingAssetType) return;

    // 1. Create immediate object URL for zero-latency synchronous display in mobile preview below
    const objectUrl = URL.createObjectURL(file);

    const applyAssetUpdate = (resolvedUrl: string) => {
      setAssets((prevAssets) => {
        const nextAssets = prevAssets.map((a) => {
          if (a.tier === activeTier && a.type === uploadingAssetType) {
            return {
              ...a,
              url: resolvedUrl,
              name: `${file.name.replace(/\.[^/.]+$/, '')} (${currentTierConfig.code})`,
            };
          }
          return a;
        });

        saveState(undefined, undefined, nextAssets);

        // Synchronously dispatch to all mobile preview components
        window.dispatchEvent(
          new CustomEvent('vip_admin_assets_updated', { detail: nextAssets })
        );

        return nextAssets;
      });
    };

    // Apply immediate object URL first so it replaces the placeholder box in the mobile preview without delay
    applyAssetUpdate(objectUrl);
    showToast(`📁 Uploaded & replaced ${uploadingAssetType === 'svga_frame' ? 'Avatar Frame' : uploadingAssetType === 'chat_bubble' ? 'Chat Bubble' : 'asset'} for VIP ${activeTier}!`);

    // 2. Also read as base64 so it persists permanently in localStorage across page reloads
    const reader = new FileReader();
    reader.onload = () => {
      const base64Url = reader.result as string;
      applyAssetUpdate(base64Url);
    };
    reader.readAsDataURL(file);
  };

  // Tier Emblem / Main Animal Badge Image Upload
  const crestFileInputRef = useRef<HTMLInputElement>(null);

  const handleTriggerCrestUpload = () => {
    if (crestFileInputRef.current) {
      crestFileInputRef.current.value = '';
      crestFileInputRef.current.click();
    }
  };

  const handleCrestFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // 1. Instant object URL for zero-latency synchronous display in mobile preview
    const objectUrl = URL.createObjectURL(file);

    // Dynamic chroma-key: automatically strip black pixels to make 100% transparent PNG
    const transparentUrl = await autoChromaKeyAndCrop(objectUrl);

    const applyCrestUpdate = (resolvedUrl: string) => {
      setTiers((prevTiers) => {
        const updatedTier: VipTierConfig = {
          ...prevTiers[activeTier],
          crestImage: resolvedUrl,
        };
        const nextTiers = { ...prevTiers, [activeTier]: updatedTier };
        saveState(nextTiers);

        // Broadcast to mobile preview screen
        window.dispatchEvent(
          new CustomEvent('vip_admin_tiers_updated', { detail: nextTiers })
        );

        return nextTiers;
      });
    };

    // Apply transparent URL immediately
    applyCrestUpdate(transparentUrl);
    showToast(`🦁 Uploaded & Chroma-Keyed Tier Emblem for VIP ${activeTier} (${file.name})!`);

    // 2. Also read as base64 to store permanently in localStorage
    const reader = new FileReader();
    reader.onload = async () => {
      const base64Raw = reader.result as string;
      const base64Transparent = await autoChromaKeyAndCrop(base64Raw);
      applyCrestUpdate(base64Transparent);
    };
    reader.readAsDataURL(file);
  };

  const handleResetCrestDefault = () => {
    const defaultCrest = INITIAL_TIERS[activeTier].crestImage;
    setTiers((prevTiers) => {
      const updatedTier: VipTierConfig = {
        ...prevTiers[activeTier],
        crestImage: defaultCrest,
      };
      const nextTiers = { ...prevTiers, [activeTier]: updatedTier };
      saveState(nextTiers);
      window.dispatchEvent(
        new CustomEvent('vip_admin_tiers_updated', { detail: nextTiers })
      );
      return nextTiers;
    });
    showToast(`🔄 Reset VIP ${activeTier} animal emblem to default crest`);
  };

  // ================= SINGLE-CLICK THEME COMBO AUTO-SET =================
  const comboFileInputRef = useRef<HTMLInputElement>(null);

  const handleTriggerComboUpload = () => {
    if (comboFileInputRef.current) {
      comboFileInputRef.current.value = '';
      comboFileInputRef.current.click();
    }
  };

  const handleComboFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // 1. Instant object URL for zero-latency synchronous rendering
    const objectUrl = URL.createObjectURL(file);

    // 2. Master Auto-Asset & Structural Theme Engine Pipeline
    // - Dynamic Chroma-Key & Auto-crop (zero black background)
    // - Extract adaptive VIP color palette
    // - Auto-generate circular Badge for VIP Title card
    // - Auto-generate Avatar Frame accent for Exclusive Frame card
    // - Auto-generate Chat Bubble graphic with matching glow
    const comboResult = await executeMasterComboPipeline(objectUrl, activeTier);

    const applyComboUpdate = (result: typeof comboResult) => {
      let nextTiersState: Record<VipTierLevel, VipTierConfig> = {} as any;
      setTiers((prevTiers) => {
        const updatedTier: VipTierConfig = {
          ...prevTiers[activeTier],
          crestImage: result.heroCrestUrl,
          comboThemeImage: result.heroCrestUrl,
          themeAccentColor: result.palette.accentColor,
          themeGlowRgba: result.palette.glowRgba,
          themeBgGrad: result.palette.bgGrad,
          themeBorderColor: result.palette.borderColor,
          wingsGradStart: result.palette.wingsGradStart,
          wingsGradEnd: result.palette.wingsGradEnd,
          wingsCoreGem: result.palette.wingsCoreGem,
        };
        const nextTiers = { ...prevTiers, [activeTier]: updatedTier };
        nextTiersState = nextTiers;

        // Broadcast to mobile preview screen
        window.dispatchEvent(
          new CustomEvent('vip_admin_tiers_updated', { detail: nextTiers })
        );

        return nextTiers;
      });

      // 2. Automatically map & apply across VIP components: Frame, Chat Bubble, Profile BG
      setAssets((prevAssets) => {
        const nextAssets = prevAssets.map((a) => {
          if (a.tier === activeTier) {
            if (a.type === 'svga_frame') {
              return {
                ...a,
                url: result.avatarFrameUrl,
                name: `${file.name.replace(/\.[^/.]+$/, '')} Frame (${currentTierConfig.code})`,
              };
            }
            if (a.type === 'chat_bubble') {
              return {
                ...a,
                url: result.chatBubbleUrl,
                name: `${file.name.replace(/\.[^/.]+$/, '')} Bubble (${currentTierConfig.code})`,
              };
            }
            if (a.type === 'profile_bg') {
              return {
                ...a,
                url: result.heroCrestUrl,
                name: `${file.name.replace(/\.[^/.]+$/, '')} BG (${currentTierConfig.code})`,
              };
            }
          }
          return a;
        });

        saveState(nextTiersState, undefined, nextAssets);

        window.dispatchEvent(
          new CustomEvent('vip_admin_assets_updated', { detail: nextAssets })
        );

        return nextAssets;
      });
    };

    applyComboUpdate(comboResult);
    showToast(
      `🌟 Master Auto-Asset Combo mapped to VIP ${activeTier}! Auto-cropped hero emblem, circular badge, frame, bubble & royal arch theme!`
    );

    // Permanent base64 persistence in localStorage
    const reader = new FileReader();
    reader.onload = async () => {
      const base64Url = reader.result as string;
      const base64Combo = await executeMasterComboPipeline(base64Url, activeTier);
      applyComboUpdate(base64Combo);
    };
    reader.readAsDataURL(file);
  };

  const handleResetComboDefault = () => {
    const defaultTier = INITIAL_TIERS[activeTier];
    let nextTiersState: Record<VipTierLevel, VipTierConfig> = {} as any;
    setTiers((prevTiers) => {
      const updatedTier: VipTierConfig = {
        ...prevTiers[activeTier],
        crestImage: defaultTier.crestImage,
        comboThemeImage: undefined,
        themeAccentColor: defaultTier.themeAccentColor,
        themeGlowRgba: defaultTier.themeGlowRgba,
        themeBgGrad: defaultTier.themeBgGrad,
        themeBorderColor: defaultTier.themeBorderColor,
        borderConfig: DEFAULT_VIP_BORDER_CONFIG[activeTier],
      };
      const nextTiers = { ...prevTiers, [activeTier]: updatedTier };
      nextTiersState = nextTiers;
      window.dispatchEvent(
        new CustomEvent('vip_admin_tiers_updated', { detail: nextTiers })
      );
      return nextTiers;
    });

    // Reset default initial assets for this tier
    setAssets((prevAssets) => {
      const nextAssets = prevAssets.map((a) => {
        if (a.tier === activeTier) {
          const initialMatch = INITIAL_ASSETS.find(
            (ia) => ia.tier === activeTier && ia.type === a.type
          );
          if (initialMatch) {
            return { ...a, url: initialMatch.url, name: initialMatch.name };
          }
        }
        return a;
      });

      saveState(nextTiersState, undefined, nextAssets);
      window.dispatchEvent(
        new CustomEvent('vip_admin_assets_updated', { detail: nextAssets })
      );
      return nextAssets;
    });

    showToast(`🔄 Reset VIP ${activeTier} to default theme combo & assets`);
  };

  // =========================================================================
  // VIP ROYAL ARCH & BORDER CUSTOMIZER STATE (Photo-Accurate Alignment Engine)
  // "kitne Chhota bda kaha kay sab ad kro admin me ... gol wala logo ko nhi chhedna h border se edit karna h"
  // =========================================================================
  const activeBorderConfig = useMemo(() => {
    return (
      currentTierConfig.borderConfig ||
      DEFAULT_VIP_BORDER_CONFIG[activeTier] ||
      DEFAULT_VIP_BORDER_CONFIG[1]
    );
  }, [currentTierConfig, activeTier]);

  const [borderStyleType, setBorderStyleType] = useState<VipBorderConfig['styleType']>(activeBorderConfig.styleType);
  const [borderScale, setBorderScale] = useState<number>(activeBorderConfig.scale);
  const [borderWidthPercent, setBorderWidthPercent] = useState<number>(activeBorderConfig.widthPercent);
  const [borderWingSpanHeight, setBorderWingSpanHeight] = useState<number>(activeBorderConfig.wingSpanHeight);
  const [borderYOffset, setBorderYOffset] = useState<number>(activeBorderConfig.yOffset);
  const [borderXOffset, setBorderXOffset] = useState<number>(activeBorderConfig.xOffset);
  const [borderApertureRadius, setBorderApertureRadius] = useState<number>(activeBorderConfig.apertureRadius);
  const [borderPrimaryColor, setBorderPrimaryColor] = useState<string>(activeBorderConfig.borderPrimaryColor || currentTierConfig.themeAccentColor || '#F59E0B');
  const [borderSecondaryColor, setBorderSecondaryColor] = useState<string>(activeBorderConfig.borderSecondaryColor || '#FDE047');
  const [borderGlowIntensity, setBorderGlowIntensity] = useState<number>(activeBorderConfig.glowIntensity);
  const [borderOpacity, setBorderOpacity] = useState<number>(activeBorderConfig.opacity);
  const [borderLayerZIndex, setBorderLayerZIndex] = useState<'behind' | 'overlay'>(activeBorderConfig.layerZIndex);
  const [customBorderUrl, setCustomBorderUrl] = useState<string>(activeBorderConfig.customBorderUrl || '');

  useEffect(() => {
    const cfg =
      tiers[activeTier]?.borderConfig ||
      DEFAULT_VIP_BORDER_CONFIG[activeTier] ||
      DEFAULT_VIP_BORDER_CONFIG[1];
    setBorderStyleType(cfg.styleType);
    setBorderScale(cfg.scale);
    setBorderWidthPercent(cfg.widthPercent);
    setBorderWingSpanHeight(cfg.wingSpanHeight);
    setBorderYOffset(cfg.yOffset);
    setBorderXOffset(cfg.xOffset);
    setBorderApertureRadius(cfg.apertureRadius);
    setBorderPrimaryColor(cfg.borderPrimaryColor || tiers[activeTier]?.themeAccentColor || '#F59E0B');
    setBorderSecondaryColor(cfg.borderSecondaryColor || '#FDE047');
    setBorderGlowIntensity(cfg.glowIntensity);
    setBorderOpacity(cfg.opacity);
    setBorderLayerZIndex(cfg.layerZIndex);
    setCustomBorderUrl(cfg.customBorderUrl || '');
  }, [activeTier, tiers]);

  const fileInputBorderRef = useRef<HTMLInputElement>(null);

  const handleTriggerBorderImageUpload = () => {
    if (fileInputBorderRef.current) {
      fileInputBorderRef.current.value = '';
      fileInputBorderRef.current.click();
    }
  };

  const handleCustomBorderFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const objectUrl = URL.createObjectURL(file);
    setCustomBorderUrl(objectUrl);
    setBorderStyleType('custom_image');

    const reader = new FileReader();
    reader.onload = () => {
      const base64 = reader.result as string;
      setCustomBorderUrl(base64);

      const updatedCfg: VipBorderConfig = {
        styleType: 'custom_image',
        customBorderUrl: base64,
        scale: borderScale,
        widthPercent: borderWidthPercent,
        wingSpanHeight: borderWingSpanHeight,
        yOffset: borderYOffset,
        xOffset: borderXOffset,
        apertureRadius: borderApertureRadius,
        borderPrimaryColor,
        borderSecondaryColor,
        glowColor: `rgba(245, 158, 11, ${borderGlowIntensity / 100})`,
        glowIntensity: borderGlowIntensity,
        opacity: borderOpacity,
        layerZIndex: borderLayerZIndex,
      };

      const updatedTier: VipTierConfig = {
        ...currentTierConfig,
        borderConfig: updatedCfg,
      };
      const nextTiers = { ...tiers, [activeTier]: updatedTier };
      setTiers(nextTiers);
      saveState(nextTiers);
      window.dispatchEvent(
        new CustomEvent('vip_admin_tiers_updated', { detail: nextTiers })
      );
    };
    reader.readAsDataURL(file);

    showToast(`👑 Custom Border Image uploaded for VIP ${activeTier}!`);
  };

  // Dedicated File Input Refs for Marked Pinterest Assets (https://pin.it/1Rg2lBlrX)
  const archFrameFileInputRef = useRef<HTMLInputElement>(null);
  const chatBubbleFileInputRef = useRef<HTMLInputElement>(null);
  const announceBannerFileInputRef = useRef<HTMLInputElement>(null);

  const handleArchFrameFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const url = reader.result as string;
      setCurrentArchFrameUrl(url);
      showToast(`📸 Loaded Royal Winged Arch & Frame image (${file.name})! Click Save to permanently store.`);
    };
    reader.readAsDataURL(file);
  };

  const handleChatBubbleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const url = reader.result as string;
      setCurrentChatBubbleUrl(url);
      showToast(`💬 Loaded Chat Bubble image (${file.name})! Click Save to permanently store.`);
    };
    reader.readAsDataURL(file);
  };

  const handleAnnounceBannerFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const url = reader.result as string;
      setCurrentAnnounceBannerUrl(url);
      showToast(`📢 Loaded Announcement Banner image (${file.name})! Click Save to permanently store.`);
    };
    reader.readAsDataURL(file);
  };

  const handleSaveMarkedAssets = (applyToAll: boolean = false) => {
    const currentTierData: VipMarkedTierAssets = {
      tier: activeTier,
      archFrameUrl: currentArchFrameUrl,
      chatBubbleUrl: currentChatBubbleUrl,
      announcementBannerUrl: currentAnnounceBannerUrl,
    };

    let nextAll: Record<number, VipMarkedTierAssets>;
    if (applyToAll) {
      nextAll = { ...markedAssets };
      for (let t = 1; t <= 8; t++) {
        nextAll[t] = {
          tier: t,
          archFrameUrl: currentArchFrameUrl,
          chatBubbleUrl: currentChatBubbleUrl,
          announcementBannerUrl: currentAnnounceBannerUrl,
        };
      }
      showToast(`💾 Applied & Permanently Saved Marked Assets to ALL 8 VIP Tiers!`);
    } else {
      nextAll = { ...markedAssets, [activeTier]: currentTierData };
      showToast(`💾 Saved Marked Assets Permanently for VIP ${activeTier}!`);
    }

    setMarkedAssets(nextAll);
    saveAllVipMarkedAssets(nextAll);

    // Also update chat bubble in assets array
    setAssets((prev) => {
      const updated = prev.map((a) => {
        if ((applyToAll || a.tier === activeTier) && a.type === 'chat_bubble') {
          return { ...a, url: currentChatBubbleUrl };
        }
        return a;
      });
      localStorage.setItem('vip_admin_assets_clean_v4', JSON.stringify(updated));
      window.dispatchEvent(new CustomEvent('vip_admin_assets_updated', { detail: updated }));
      return updated;
    });

    window.dispatchEvent(new CustomEvent('vip_marked_assets_updated', { detail: nextAll }));
  };

  const handleResetMarkedAssetsDefault = () => {
    const def = DEFAULT_VIP_MARKED_ASSETS[activeTier] || DEFAULT_VIP_MARKED_ASSETS[1];
    setCurrentArchFrameUrl(def.archFrameUrl);
    setCurrentChatBubbleUrl(def.chatBubbleUrl);
    setCurrentAnnounceBannerUrl(def.announcementBannerUrl);

    const nextAll = { ...markedAssets, [activeTier]: { ...def, tier: activeTier } };
    setMarkedAssets(nextAll);
    saveAllVipMarkedAssets(nextAll);
    showToast(`🔄 Reset VIP ${activeTier} Marked Assets to Pinterest defaults!`);
  };

  const handleSaveBorderConfig = (applyToAll: boolean = false) => {
    const newBorderCfg: VipBorderConfig = {
      styleType: borderStyleType,
      customBorderUrl: (borderStyleType === 'custom_image' || borderStyleType === 'rose_wing_frame') ? customBorderUrl : undefined,
      scale: Number(borderScale),
      widthPercent: Number(borderWidthPercent),
      wingSpanHeight: Number(borderWingSpanHeight),
      yOffset: Number(borderYOffset),
      xOffset: Number(borderXOffset),
      apertureRadius: Number(borderApertureRadius),
      borderPrimaryColor,
      borderSecondaryColor,
      glowColor: `rgba(245, 158, 11, ${borderGlowIntensity / 100})`,
      glowIntensity: Number(borderGlowIntensity),
      opacity: Number(borderOpacity),
      layerZIndex: borderLayerZIndex,
    };

    let nextTiers = { ...tiers };

    if (applyToAll) {
      for (let t = 1; t <= 7; t++) {
        const tierNum = t as VipTierLevel;
        nextTiers[tierNum] = {
          ...nextTiers[tierNum],
          borderConfig: {
            ...newBorderCfg,
            borderPrimaryColor: nextTiers[tierNum].themeAccentColor || borderPrimaryColor,
          },
        };
      }
    } else {
      nextTiers[activeTier] = {
        ...nextTiers[activeTier],
        borderConfig: newBorderCfg,
      };
    }

    setTiers(nextTiers);
    saveState(nextTiers);
    window.dispatchEvent(
      new CustomEvent('vip_admin_tiers_updated', { detail: nextTiers })
    );

    showToast(
      applyToAll
        ? `✨ Border styling & size applied to ALL 7 VIP Tiers!`
        : `✅ Saved Border & Wings settings for VIP ${activeTier}!`
    );
  };

  const handleResetBorderDefault = () => {
    const def = DEFAULT_VIP_BORDER_CONFIG[activeTier] || DEFAULT_VIP_BORDER_CONFIG[1];
    setBorderStyleType(def.styleType);
    setBorderScale(def.scale);
    setBorderWidthPercent(def.widthPercent);
    setBorderWingSpanHeight(def.wingSpanHeight);
    setBorderYOffset(def.yOffset);
    setBorderXOffset(def.xOffset);
    setBorderApertureRadius(def.apertureRadius);
    setBorderPrimaryColor(def.borderPrimaryColor || tiers[activeTier]?.themeAccentColor || '#F59E0B');
    setBorderSecondaryColor(def.borderSecondaryColor || '#FDE047');
    setBorderGlowIntensity(def.glowIntensity);
    setBorderOpacity(def.opacity);
    setBorderLayerZIndex(def.layerZIndex);
    setCustomBorderUrl(def.customBorderUrl || '');

    const nextTiers = {
      ...tiers,
      [activeTier]: {
        ...tiers[activeTier],
        borderConfig: def,
      },
    };
    setTiers(nextTiers);
    saveState(nextTiers);
    window.dispatchEvent(
      new CustomEvent('vip_admin_tiers_updated', { detail: nextTiers })
    );
    showToast(`🔄 Reset VIP ${activeTier} Border to default photo styling!`);
  };

  // User Search & Upgrade state
  const [userQuery, setUserQuery] = useState<string>('');
  const [selectedUser, setSelectedUser] = useState<ManagedUser | null>(() => users[0] || null);
  const [upgradeTierChoice, setUpgradeTierChoice] = useState<VipTierLevel | 0>(7);
  const [durationMode, setDurationMode] = useState<'7d' | '30d' | '90d' | '1y' | 'lifetime' | 'custom'>('30d');
  const [customDate, setCustomDate] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() + 30);
    return d.toISOString().split('T')[0];
  });
  const [adminNote, setAdminNote] = useState<string>('Official Admin Noble Upgrade');

  const filteredUsers = useMemo(() => {
    const q = userQuery.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.uid.toLowerCase().includes(q) ||
        u.nickname.toLowerCase().includes(q) ||
        (u.vipTier && `vip ${u.vipTier}`.includes(q))
    );
  }, [users, userQuery]);

  const handleExecuteUpgrade = () => {
    if (!selectedUser) {
      showToast('⚠️ Please select a user first');
      return;
    }

    let calculatedExpiry: string | null = null;
    let isLifetime = false;

    if (upgradeTierChoice !== 0) {
      if (durationMode === 'lifetime') {
        calculatedExpiry = '2099-12-31';
        isLifetime = true;
      } else if (durationMode === '7d') {
        const d = new Date();
        d.setDate(d.getDate() + 7);
        calculatedExpiry = d.toISOString().split('T')[0];
      } else if (durationMode === '30d') {
        const d = new Date();
        d.setDate(d.getDate() + 30);
        calculatedExpiry = d.toISOString().split('T')[0];
      } else if (durationMode === '90d') {
        const d = new Date();
        d.setDate(d.getDate() + 90);
        calculatedExpiry = d.toISOString().split('T')[0];
      } else if (durationMode === '1y') {
        const d = new Date();
        d.setDate(d.getDate() + 365);
        calculatedExpiry = d.toISOString().split('T')[0];
      } else {
        calculatedExpiry = customDate;
      }
    }

    const nextTier = upgradeTierChoice === 0 ? null : (upgradeTierChoice as VipTierLevel);

    const updatedUser: ManagedUser = {
      ...selectedUser,
      vipTier: nextTier,
      expiresAt: calculatedExpiry,
      isLifetime,
    };

    const nextUsers = users.map((u) => (u.uid === selectedUser.uid ? updatedUser : u));
    setUsers(nextUsers);
    setSelectedUser(updatedUser);

    // Sync live UserProfile and backpack if target is current logged-in user
    const current = loadGlobalCurrentUser();
    if (current && current.uid === selectedUser.uid) {
      current.vipLevel = nextTier ? nextTier : undefined;
      if (nextTier) {
        current.frameStyle = `vip_frame_${nextTier}` as any;
        current.equippedFrame = `vip_frame_${nextTier}` as any;
        if (!current.equippedBackpackItems) {
          current.equippedBackpackItems = {
            ring: null,
            keepsake: null,
            frame: `bp-vip-frame-${nextTier}`,
            car: null,
            entrance: null,
            entry_effect: null,
            lucky_account: null,
            profile_card_bg: null,
            bubble: null,
          };
        } else {
          current.equippedBackpackItems.frame = `bp-vip-frame-${nextTier}`;
        }
        backpackState.useItem('frame', `bp-vip-frame-${nextTier}`);
      }
      syncGlobalCurrentUser(current, true);
      if (onRefreshProfile) onRefreshProfile();
    }

    const log: AuditLogEntry = {
      id: `log-${Date.now()}`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      admin: 'Super Admin',
      action: nextTier ? `Upgrade to VIP ${nextTier}` : 'Revoke VIP',
      details: `${selectedUser.nickname} (UID: ${selectedUser.uid}) -> ${
        nextTier ? `VIP ${nextTier} (${isLifetime ? 'Lifetime' : calculatedExpiry})` : 'Revoked'
      }. Note: ${adminNote}`,
    };
    const nextLogs = [log, ...auditLogs];
    setAuditLogs(nextLogs);
    saveState(undefined, undefined, undefined, nextUsers, nextLogs);

    showToast(
      nextTier
        ? `👑 Upgraded ${selectedUser.nickname} to VIP ${nextTier}!`
        : `VIP status revoked for ${selectedUser.nickname}`
    );
  };

  const sqlSchemaCode = `-- ============================================================================
-- PRODUCTION POSTGRESQL / CLOUD SQL SCHEMA FOR VIP NOBLE SYSTEM
-- ============================================================================

CREATE TABLE IF NOT EXISTS vip_tiers (
    tier_level INT PRIMARY KEY CHECK (tier_level BETWEEN 1 AND 7),
    code VARCHAR(16) NOT NULL UNIQUE,
    name VARCHAR(64) NOT NULL,
    badge_emoji VARCHAR(16) NOT NULL,
    price_coins BIGINT NOT NULL DEFAULT 200000,
    price_usd NUMERIC(10,2) NOT NULL DEFAULT 19.99,
    daily_coin_reward INT NOT NULL DEFAULT 25000,
    exp_required BIGINT NOT NULL DEFAULT 0,
    renewal_discount_percent INT NOT NULL DEFAULT 10,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS vip_tier_assets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tier_level INT NOT NULL REFERENCES vip_tiers(tier_level) ON DELETE CASCADE,
    asset_type VARCHAR(32) NOT NULL, -- 'svga_frame','chat_bubble','rare_car','profile_bg','entrance_effect'
    file_format VARCHAR(16) NOT NULL, -- 'SVGA', 'MP4', 'GIF', 'PNG', 'JPG', 'WEBP'
    name VARCHAR(128) NOT NULL,
    file_url TEXT NOT NULL,
    has_audio BOOLEAN NOT NULL DEFAULT FALSE,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS vip_tier_privileges (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tier_level INT NOT NULL REFERENCES vip_tiers(tier_level) ON DELETE CASCADE,
    privilege_key VARCHAR(64) NOT NULL,
    is_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_tier_priv UNIQUE (tier_level, privilege_key)
);

CREATE TABLE IF NOT EXISTS user_vip_subscriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_uid VARCHAR(32) NOT NULL,
    tier_level INT NOT NULL REFERENCES vip_tiers(tier_level),
    status VARCHAR(16) NOT NULL DEFAULT 'active',
    started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMPTZ NOT NULL,
    is_lifetime BOOLEAN NOT NULL DEFAULT FALSE,
    admin_grant_reason TEXT,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);`;

  return (
    <div className="fixed inset-0 z-[9999] bg-[#0A0E17] text-slate-100 flex flex-col font-sans select-none overflow-hidden animate-fadeIn">
      {/* Hidden File Input for Clean Asset Uploads */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".svga,.mp4,.png,.jpg,.jpeg,.gif,.webp"
        className="hidden"
        onChange={handleFileChange}
      />

      {/* Hidden File Input for Tier Emblem / Animal Badge Image */}
      <input
        ref={crestFileInputRef}
        type="file"
        accept="image/*,.svga,.png,.jpg,.jpeg,.webp,.gif"
        className="hidden"
        onChange={handleCrestFileChange}
      />

      {/* Hidden File Input for Single-Click Master Theme Combo Asset */}
      <input
        ref={comboFileInputRef}
        type="file"
        accept="image/*,.svga,.png,.jpg,.jpeg,.webp,.gif"
        className="hidden"
        onChange={handleComboFileChange}
      />

      {/* Hidden File Input for Custom Border Frame Asset */}
      <input
        ref={fileInputBorderRef}
        type="file"
        accept="image/*,.png,.jpg,.jpeg,.webp,.svg"
        className="hidden"
        onChange={handleCustomBorderFileChange}
      />

      {/* Hidden File Inputs for Marked Pinterest Assets (https://pin.it/1Rg2lBlrX) */}
      <input
        ref={archFrameFileInputRef}
        type="file"
        accept="image/*,.png,.jpg,.jpeg,.webp,.svg"
        className="hidden"
        onChange={handleArchFrameFileSelect}
      />
      <input
        ref={chatBubbleFileInputRef}
        type="file"
        accept="image/*,.png,.jpg,.jpeg,.webp,.svg"
        className="hidden"
        onChange={handleChatBubbleFileSelect}
      />
      <input
        ref={announceBannerFileInputRef}
        type="file"
        accept="image/*,.png,.jpg,.jpeg,.webp,.svg"
        className="hidden"
        onChange={handleAnnounceBannerFileSelect}
      />

      {/* Toast Notification */}
      {toast && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-[10000] px-5 py-2.5 rounded-full bg-slate-900 border border-amber-400 text-amber-300 font-bold text-xs shadow-2xl animate-bounce">
          {toast}
        </div>
      )}

      {/* TOP CLEAN HEADER BAR */}
      <header className="h-16 px-6 sm:px-8 bg-[#0F1420] border-b border-slate-800 flex items-center justify-between shrink-0 shadow-md">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-amber-700 flex items-center justify-center text-xl shadow-lg shadow-amber-500/20">
            👑
          </div>
          <div>
            <h1 className="text-sm sm:text-base font-black tracking-wide text-white flex items-center gap-2">
              VIP NOBLE MASTER ADMIN
              <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase bg-amber-500/10 text-amber-400 border border-amber-500/30">
                Full-Stack Dashboard
              </span>
            </h1>
            <p className="text-[11px] text-slate-400">
              Clean, spacious governance for VIP 1–7 tiers, dynamic visual assets & user grants
            </p>
          </div>
        </div>

        {/* Header Action Nav */}
        <div className="flex items-center gap-2 sm:gap-3">
          <button
            onClick={() => setMainTab('tiers')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              mainTab === 'tiers'
                ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700'
            }`}
          >
            👑 VIP Tiers (1–7)
          </button>

          <button
            onClick={() => setMainTab('users')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              mainTab === 'users'
                ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700'
            }`}
          >
            👥 User Search & Grants
          </button>

          <button
            onClick={() => setMainTab('schema')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              mainTab === 'schema'
                ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
                : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700'
            }`}
          >
            🗄️ SQL Schema
          </button>

          <button
            onClick={() => setMainTab('audit')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              mainTab === 'audit'
                ? 'bg-sky-500 text-slate-950 shadow-md shadow-sky-500/20'
                : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700'
            }`}
          >
            📜 Audit Logs
          </button>

          {onClose && (
            <button
              onClick={onClose}
              className="ml-2 w-8 h-8 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/30 flex items-center justify-center text-sm font-bold transition-all cursor-pointer"
              title="Close Admin Panel"
            >
              ✕
            </button>
          )}
        </div>
      </header>

      {/* HORIZONTAL TIER SELECTOR TABS AT THE TOP (WHEN IN TIERS VIEW) */}
      {mainTab === 'tiers' && (
        <div className="bg-[#0C101A] border-b border-slate-800 px-6 sm:px-8 py-3.5 flex items-center gap-3 overflow-x-auto shrink-0 shadow-inner">
          <span className="text-xs font-extrabold uppercase tracking-wider text-slate-400 mr-2 shrink-0">
            Select Tier:
          </span>

          {[1, 2, 3, 4, 5, 6, 7].map((num) => {
            const tierNum = num as VipTierLevel;
            const tCfg = tiers[tierNum] || INITIAL_TIERS[tierNum];
            const isActive = activeTier === tierNum;

            return (
              <button
                key={tierNum}
                onClick={() => setActiveTier(tierNum)}
                className={`px-4 sm:px-5 py-2.5 rounded-xl text-xs font-extrabold flex items-center gap-2.5 transition-all shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-gradient-to-r from-amber-400 via-amber-500 to-yellow-500 text-slate-950 shadow-lg shadow-amber-500/25 scale-102 border border-amber-300'
                    : 'bg-[#131A29] text-slate-300 border border-slate-800 hover:border-slate-700 hover:bg-[#182236]'
                }`}
              >
                <img
                  src={tCfg?.crestImage}
                  alt={tCfg?.code}
                  className="w-4 h-4 object-contain rounded-full shadow-sm shrink-0"
                />
                <span>{tCfg?.code}</span>
                <span className={`text-[10.5px] font-semibold ${isActive ? 'text-slate-900' : 'text-slate-400'}`}>
                  ({tCfg?.name?.split(' ')[0] || ''})
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* MAIN SPACIOUS CONTENT AREA */}
      <main className="flex-1 overflow-y-auto p-6 sm:p-8 bg-[#090D15]">
        <div className="max-w-7xl mx-auto space-y-8">
          {/* ================================================================= */}
          {/* TAB 1: VIP TIERS (1 TO 7) EDITING & PRIVILEGES */}
          {/* ================================================================= */}
          {mainTab === 'tiers' && (
            <>
              {/* ================= UNIFIED ASSET UPLINK: SINGLE-CLICK THEME COMBO AUTO-SET ================= */}
              <section className="bg-gradient-to-r from-[#141B2D] via-[#161F33] to-[#121826] border-2 border-amber-400/50 rounded-2xl p-6 sm:p-7 shadow-2xl relative overflow-hidden">
                {/* Ambient dynamic background glow reflecting the active tier accent color */}
                <div
                  className="absolute -right-16 -top-16 w-64 h-64 rounded-full blur-3xl opacity-20 pointer-events-none transition-colors duration-500"
                  style={{
                    backgroundColor: currentTierConfig.themeAccentColor || '#F59E0B',
                  }}
                />

                <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 relative z-10">
                  {/* Left: Master combo preview box & automated mapping badges */}
                  <div className="flex items-center gap-5">
                    <div
                      onClick={handleTriggerComboUpload}
                      className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-black/40 border-2 border-amber-400/70 p-2 flex items-center justify-center shrink-0 shadow-[0_0_24px_rgba(245,158,11,0.25)] overflow-hidden cursor-pointer group"
                      title="Click to Upload Master Theme Image / Combo Asset"
                      style={{ background: 'transparent' }}
                    >
                      <img
                        src={currentTierConfig.comboThemeImage || currentTierConfig.crestImage}
                        alt="Master Combo Asset"
                        className="max-h-full max-w-full object-contain filter drop-shadow-[0_4px_12px_rgba(0,0,0,0.85)] transition-transform group-hover:scale-105"
                        style={{
                          objectFit: 'contain',
                          background: 'transparent',
                        }}
                      />
                      <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                        <span className="text-[10px] text-amber-300 font-black">Change</span>
                      </div>
                      <div className="absolute bottom-1 right-1 px-1.5 py-0.2 rounded text-[8.5px] font-black bg-amber-400 text-slate-950 uppercase">
                        Combo
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 shadow-sm flex items-center gap-1.5">
                          <span>⚡</span> Single-Click Theme Combo Auto-Set
                        </span>
                        <span className="text-xs font-black text-slate-300">
                          {currentTierConfig.code} ({currentTierConfig.name})
                        </span>
                      </div>

                      <h3 className="text-sm sm:text-base font-black text-white mt-1.5 flex items-center gap-2">
                        Unified Asset Uplink & Automated Adaptive Styling
                      </h3>

                      <p className="text-xs text-slate-300 mt-1 max-w-2xl leading-relaxed">
                        Upload a single high-quality image here to automatically map and apply it across <strong>Hero Badge, VIP Title Box, Privilege Cards, Avatar Frame preview & Chat Bubble</strong> with zero-latency preview updates and adaptive color palettes.
                      </p>

                      {/* Automated Mapping Components & Extracted Palette Status */}
                      <div className="flex items-center gap-2 flex-wrap mt-3 text-[10.5px]">
                        <span className="px-2 py-0.5 rounded-md bg-amber-500/15 border border-amber-500/30 text-amber-300 font-bold">
                          ✓ Hero Badge
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-sky-500/15 border border-sky-500/30 text-sky-300 font-bold">
                          ✓ VIP Title Box (Cropped)
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-purple-500/15 border border-purple-500/30 text-purple-300 font-bold">
                          ✓ Avatar Frame Preview
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-bold">
                          ✓ Chat Bubble Preview
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-rose-500/15 border border-rose-500/30 text-rose-300 font-bold">
                          ✓ Privilege Cards Accent
                        </span>
                        {currentTierConfig.themeAccentColor && (
                          <span
                            className="px-2.5 py-0.5 rounded-md border text-white font-bold flex items-center gap-1.5"
                            style={{
                              backgroundColor: `${currentTierConfig.themeAccentColor}25`,
                              borderColor: currentTierConfig.themeAccentColor,
                            }}
                          >
                            <span
                              className="w-2.5 h-2.5 rounded-full inline-block shadow-sm"
                              style={{ backgroundColor: currentTierConfig.themeAccentColor }}
                            />
                            Adaptive Palette ({currentTierConfig.themeAccentColor})
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Right: Master Uplink Action Button */}
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full lg:w-auto shrink-0">
                    <button
                      type="button"
                      onClick={handleTriggerComboUpload}
                      className="px-5 py-3 rounded-xl bg-gradient-to-r from-amber-400 via-amber-300 to-amber-500 hover:opacity-95 text-slate-950 font-black text-xs shadow-xl shadow-amber-500/25 active:scale-95 transition-all cursor-pointer flex items-center justify-center gap-2"
                    >
                      <span className="text-base">🚀</span>
                      <span>Upload Master Theme Image / Combo Asset</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleResetComboDefault}
                      className="px-3.5 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs border border-slate-700 transition-all cursor-pointer flex items-center justify-center gap-1.5"
                      title="Reset this tier back to factory default animal crest and visual items"
                    >
                      <span>🔄</span>
                      <span>Reset Theme</span>
                    </button>
                  </div>
                </div>
              </section>

              {/* ================================================================= */}
              {/* PINTEREST MARKED ASSETS MAPPING (VIP 1 TO VIP 8)                 */}
              {/* Asset Link Source: https://pin.it/1Rg2lBlrX                       */}
              {/* 1. Royal Winged Arch & Full Frame URL                             */}
              {/* 2. Chat Bubble URL                                                */}
              {/* 3. Announcement / Entrance Banner URL                             */}
              {/* ================================================================= */}
              <section className="bg-gradient-to-br from-[#101726] via-[#121B2F] to-[#0D1322] border-2 border-amber-400/80 rounded-2xl p-6 sm:p-7 shadow-2xl relative overflow-hidden">
                {/* Decorative Accent Glow */}
                <div
                  className="absolute -right-20 -top-20 w-72 h-72 rounded-full blur-3xl opacity-25 pointer-events-none"
                  style={{ backgroundColor: currentTierConfig.themeAccentColor || '#F59E0B' }}
                />

                {/* Section Header */}
                <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 pb-5 border-b border-slate-800 relative z-10">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-black uppercase tracking-wider px-3 py-1 rounded-full bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 shadow-md flex items-center gap-1.5">
                        <span>📌</span> Marked Assets Mapping (VIP 1 to VIP 8)
                      </span>
                      <a
                        href={PINTEREST_PIN_SOURCE_LINK}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs font-bold text-sky-400 hover:text-sky-300 underline flex items-center gap-1 bg-sky-950/40 px-2.5 py-1 rounded-full border border-sky-700/50"
                        title="Open original Pinterest asset pin in new tab"
                      >
                        <span>🔗</span> Source: {PINTEREST_PIN_SOURCE_LINK}
                      </a>
                    </div>

                    <h2 className="text-base sm:text-lg font-black text-white mt-2 flex items-center gap-2">
                      Royal Winged Arch & Full Frame • Chat Bubble • Announcement Banner
                    </h2>
                    <p className="text-xs text-slate-300 mt-1 max-w-3xl leading-relaxed">
                      Configure and permanently save direct image links for the 3 marked items from the Pinterest reference.
                      <strong className="text-amber-300"> All 3D animal medals, VIP titles, avatar frames, and the 14-privilege grid remain 100% untouched and safe.</strong>
                    </p>

                    {/* Safety Guarantee Badges */}
                    <div className="flex items-center gap-2 flex-wrap mt-2.5 text-[10.5px]">
                      <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-bold">
                        🛡️ 3D Animal Medals Untouched
                      </span>
                      <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-bold">
                        🛡️ VIP Titles Safe
                      </span>
                      <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-bold">
                        🛡️ Avatar Frames Safe
                      </span>
                      <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-bold">
                        🛡️ 14-Privilege Grid Safe
                      </span>
                      <span className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 text-amber-300 font-bold">
                        💾 Permanent LocalStorage Save
                      </span>
                    </div>
                  </div>

                  {/* Master Action Buttons */}
                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleSaveMarkedAssets(false)}
                      className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:opacity-95 text-slate-950 font-black text-xs shadow-lg shadow-amber-500/25 active:scale-95 transition-all cursor-pointer flex items-center gap-1.5"
                    >
                      <span>💾</span> Save for VIP {activeTier}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSaveMarkedAssets(true)}
                      className="px-4 py-2.5 rounded-xl bg-[#1E293B] hover:bg-[#2B394E] text-amber-300 font-black text-xs border border-amber-500/30 active:scale-95 transition-all cursor-pointer flex items-center gap-1.5"
                      title="Apply these exact 3 marked asset URLs to ALL 8 VIP Tiers permanently"
                    >
                      <span>🌐</span> Apply To ALL 8 Tiers
                    </button>
                    <button
                      type="button"
                      onClick={handleResetMarkedAssetsDefault}
                      className="px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs border border-slate-700 active:scale-95 transition-all cursor-pointer"
                      title="Reset back to sliced Pinterest reference asset defaults"
                    >
                      🔄 Reset Default
                    </button>
                  </div>
                </div>

                {/* Sub-Tier Quick Switcher directly inside this section */}
                <div className="flex items-center gap-2 py-3 overflow-x-auto no-scrollbar border-b border-slate-800/80">
                  <span className="text-[11px] font-black uppercase text-slate-400 shrink-0">
                    Active Tier:
                  </span>
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((num) => {
                    const tNum = num as VipTierLevel;
                    const isCur = activeTier === tNum;
                    return (
                      <button
                        key={tNum}
                        type="button"
                        onClick={() => setActiveTier(tNum)}
                        className={`px-3 py-1 rounded-lg text-xs font-black transition-all cursor-pointer shrink-0 ${
                          isCur
                            ? 'bg-amber-400 text-slate-950 shadow-md font-black'
                            : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700'
                        }`}
                      >
                        VIP {tNum}
                      </button>
                    );
                  })}
                </div>

                {/* 3 Input Cards Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 pt-5">
                  {/* ================= 1. ROYAL WINGED ARCH & FULL FRAME ================= */}
                  <div className="bg-[#0C111C] border border-slate-800 rounded-xl p-4.5 flex flex-col justify-between shadow-lg">
                    <div>
                      <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-800/80">
                        <span className="text-xs font-black text-amber-300 flex items-center gap-1.5">
                          <span>🦅</span> 1. Royal Winged Arch & Full Frame URL
                        </span>
                        <span className="text-[10px] px-2 py-0.5 rounded font-extrabold bg-amber-500/20 text-amber-300">
                          VIP {activeTier}
                        </span>
                      </div>

                      <p className="text-[11px] text-slate-400 mb-3 leading-relaxed">
                        Top wing arch banner and full outer side/bottom border frame (from Pinterest link: https://pin.it/1Rg2lBlrX).
                      </p>

                      {/* URL Input */}
                      <label className="block text-[10.5px] font-bold text-slate-300 uppercase tracking-wide mb-1">
                        Permanent Image URL
                      </label>
                      <input
                        type="text"
                        value={currentArchFrameUrl}
                        onChange={(e) => setCurrentArchFrameUrl(e.target.value)}
                        placeholder="https://... or /pinterest_arch_frame_gold.png"
                        className="w-full px-3 py-2 rounded-lg bg-[#141B2B] border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400 font-mono transition-colors"
                      />

                      {/* File Upload & Presets */}
                      <div className="flex items-center gap-2 flex-wrap mt-2.5">
                        <button
                          type="button"
                          onClick={() => archFrameFileInputRef.current?.click()}
                          className="px-2.5 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-[11px] font-bold cursor-pointer transition-all flex items-center gap-1"
                        >
                          <span>📁</span> Upload File
                        </button>
                        <button
                          type="button"
                          onClick={() => setCurrentArchFrameUrl('/pinterest_arch_frame_gold.png')}
                          className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[10px] font-bold text-amber-200 border border-slate-700 cursor-pointer"
                        >
                          Gold Arch
                        </button>
                        <button
                          type="button"
                          onClick={() => setCurrentArchFrameUrl('/pinterest_arch_frame_red.png')}
                          className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[10px] font-bold text-rose-300 border border-slate-700 cursor-pointer"
                        >
                          Red Arch
                        </button>
                        <button
                          type="button"
                          onClick={() => setCurrentArchFrameUrl('/pinterest_arch_frame_green.png')}
                          className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[10px] font-bold text-emerald-300 border border-slate-700 cursor-pointer"
                        >
                          Green Arch
                        </button>
                        {currentArchFrameUrl && (
                          <button
                            type="button"
                            onClick={() => setCurrentArchFrameUrl('')}
                            className="px-2 py-1 rounded bg-rose-500/20 hover:bg-rose-500/30 text-[10px] font-bold text-rose-300 cursor-pointer"
                          >
                            ✕ Clear
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Live Preview Box */}
                    <div className="mt-4 pt-3 border-t border-slate-800/80">
                      <div className="text-[10px] font-bold text-slate-400 mb-1.5 flex items-center justify-between">
                        <span>Live Preview (Frame & Arch):</span>
                        <span className="font-mono text-[9px] text-slate-500 truncate max-w-[150px]">
                          {currentArchFrameUrl ? 'Asset Attached' : 'No URL'}
                        </span>
                      </div>
                      <div className="w-full h-32 rounded-lg bg-gradient-to-b from-[#0B0F19] to-[#06080F] border border-slate-800 flex items-center justify-center p-2 relative overflow-hidden">
                        {currentArchFrameUrl ? (
                          <img
                            src={currentArchFrameUrl}
                            alt="Arch Frame Preview"
                            className="max-h-full max-w-full object-contain filter drop-shadow-[0_4px_12px_rgba(245,158,11,0.35)]"
                          />
                        ) : (
                          <div className="text-center text-slate-500 text-xs">
                            <span>🦅</span>
                            <div className="text-[10.5px] mt-1">No Frame URL set</div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* ================= 2. CHAT BUBBLE ================= */}
                  <div className="bg-[#0C111C] border border-slate-800 rounded-xl p-4.5 flex flex-col justify-between shadow-lg">
                    <div>
                      <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-800/80">
                        <span className="text-xs font-black text-amber-300 flex items-center gap-1.5">
                          <span>💬</span> 2. Chat Bubble URL
                        </span>
                        <span className="text-[10px] px-2 py-0.5 rounded font-extrabold bg-amber-500/20 text-amber-300">
                          VIP {activeTier}
                        </span>
                      </div>

                      <p className="text-[11px] text-slate-400 mb-3 leading-relaxed">
                        Custom luxury VIP chat bubble asset for room dialogue and private chats (from https://pin.it/1Rg2lBlrX).
                      </p>

                      {/* URL Input */}
                      <label className="block text-[10.5px] font-bold text-slate-300 uppercase tracking-wide mb-1">
                        Permanent Image URL
                      </label>
                      <input
                        type="text"
                        value={currentChatBubbleUrl}
                        onChange={(e) => setCurrentChatBubbleUrl(e.target.value)}
                        placeholder={resolveAssetUrl(`/src/assets/vip_system/vip_bubble_${activeTier}.png`)}
                        className="w-full px-3 py-2 rounded-lg bg-[#141B2B] border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400 font-mono transition-colors"
                      />

                      {/* File Upload & Presets */}
                      <div className="flex items-center gap-2 flex-wrap mt-2.5">
                        <button
                          type="button"
                          onClick={() => chatBubbleFileInputRef.current?.click()}
                          className="px-2.5 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-[11px] font-bold cursor-pointer transition-all flex items-center gap-1"
                        >
                          <span>📁</span> Upload File
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setCurrentChatBubbleUrl(
                              resolveAssetUrl(`/src/assets/vip_system/vip_bubble_${activeTier}.png`)
                            )
                          }
                          className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[10px] font-bold text-amber-200 border border-slate-700 cursor-pointer"
                        >
                          VIP {activeTier} Default Bubble
                        </button>
                        {currentChatBubbleUrl && (
                          <button
                            type="button"
                            onClick={() => setCurrentChatBubbleUrl('')}
                            className="px-2 py-1 rounded bg-rose-500/20 hover:bg-rose-500/30 text-[10px] font-bold text-rose-300 cursor-pointer"
                          >
                            ✕ Clear
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Live Preview Box */}
                    <div className="mt-4 pt-3 border-t border-slate-800/80">
                      <div className="text-[10px] font-bold text-slate-400 mb-1.5 flex items-center justify-between">
                        <span>Live Preview (Chat Dialogue):</span>
                        <span className="font-mono text-[9px] text-slate-500 truncate max-w-[150px]">
                          {currentChatBubbleUrl ? 'Asset Attached' : 'No URL'}
                        </span>
                      </div>
                      <div className="w-full h-32 rounded-lg bg-gradient-to-b from-[#0B0F19] to-[#06080F] border border-slate-800 flex items-center justify-center p-2 relative overflow-hidden">
                        {currentChatBubbleUrl ? (
                          <div className="relative max-w-full flex items-center justify-center">
                            <img
                              src={currentChatBubbleUrl}
                              alt="Chat Bubble Preview"
                              className="max-h-20 max-w-full object-contain filter drop-shadow-md"
                            />
                            <div className="absolute inset-0 flex items-center justify-center px-4 pointer-events-none">
                              <span className="text-[11px] font-bold text-white drop-shadow">
                                VIP {activeTier}: Hello! 👑
                              </span>
                            </div>
                          </div>
                        ) : (
                          <div className="text-center text-slate-500 text-xs">
                            <span>💬</span>
                            <div className="text-[10.5px] mt-1">No Chat Bubble URL set</div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* ================= 3. ANNOUNCEMENT / ENTRANCE BANNER ================= */}
                  <div className="bg-[#0C111C] border border-slate-800 rounded-xl p-4.5 flex flex-col justify-between shadow-lg">
                    <div>
                      <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-800/80">
                        <span className="text-xs font-black text-amber-300 flex items-center gap-1.5">
                          <span>📢</span> 3. Announcement / Entrance Banner URL
                        </span>
                        <span className="text-[10px] px-2 py-0.5 rounded font-extrabold bg-amber-500/20 text-amber-300">
                          VIP {activeTier}
                        </span>
                      </div>

                      <p className="text-[11px] text-slate-400 mb-3 leading-relaxed">
                        Bottom room announcement banner ("Jack entered the room") from Pinterest link: https://pin.it/1Rg2lBlrX.
                      </p>

                      {/* URL Input */}
                      <label className="block text-[10.5px] font-bold text-slate-300 uppercase tracking-wide mb-1">
                        Permanent Image URL
                      </label>
                      <input
                        type="text"
                        value={currentAnnounceBannerUrl}
                        onChange={(e) => setCurrentAnnounceBannerUrl(e.target.value)}
                        placeholder="https://... or /pinterest_announce_banner_gold.png"
                        className="w-full px-3 py-2 rounded-lg bg-[#141B2B] border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400 font-mono transition-colors"
                      />

                      {/* File Upload & Presets */}
                      <div className="flex items-center gap-2 flex-wrap mt-2.5">
                        <button
                          type="button"
                          onClick={() => announceBannerFileInputRef.current?.click()}
                          className="px-2.5 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-[11px] font-bold cursor-pointer transition-all flex items-center gap-1"
                        >
                          <span>📁</span> Upload File
                        </button>
                        <button
                          type="button"
                          onClick={() => setCurrentAnnounceBannerUrl('/pinterest_announce_banner_gold.png')}
                          className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[10px] font-bold text-amber-200 border border-slate-700 cursor-pointer"
                        >
                          Gold Banner
                        </button>
                        <button
                          type="button"
                          onClick={() => setCurrentAnnounceBannerUrl('/pinterest_announce_banner_red.png')}
                          className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[10px] font-bold text-rose-300 border border-slate-700 cursor-pointer"
                        >
                          Red Banner
                        </button>
                        <button
                          type="button"
                          onClick={() => setCurrentAnnounceBannerUrl('/pinterest_announce_banner_green.png')}
                          className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[10px] font-bold text-emerald-300 border border-slate-700 cursor-pointer"
                        >
                          Green Banner
                        </button>
                        {currentAnnounceBannerUrl && (
                          <button
                            type="button"
                            onClick={() => setCurrentAnnounceBannerUrl('')}
                            className="px-2 py-1 rounded bg-rose-500/20 hover:bg-rose-500/30 text-[10px] font-bold text-rose-300 cursor-pointer"
                          >
                            ✕ Clear
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Live Preview Box */}
                    <div className="mt-4 pt-3 border-t border-slate-800/80">
                      <div className="text-[10px] font-bold text-slate-400 mb-1.5 flex items-center justify-between">
                        <span>Live Preview (Room Entrance):</span>
                        <span className="font-mono text-[9px] text-slate-500 truncate max-w-[150px]">
                          {currentAnnounceBannerUrl ? 'Asset Attached' : 'No URL'}
                        </span>
                      </div>
                      <div className="w-full h-32 rounded-lg bg-gradient-to-b from-[#0B0F19] to-[#06080F] border border-slate-800 flex items-center justify-center p-2 relative overflow-hidden">
                        {currentAnnounceBannerUrl ? (
                          <div className="relative w-full max-w-xs flex items-center justify-center">
                            <img
                              src={currentAnnounceBannerUrl}
                              alt="Announcement Banner Preview"
                              className="max-h-20 w-auto object-contain filter drop-shadow-md"
                            />
                            <div className="absolute inset-0 flex items-center justify-center px-4 pointer-events-none">
                              <span className="text-[10.5px] font-black text-amber-200 tracking-wide drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">
                                👑 VIP {activeTier} Lord entered the room
                              </span>
                            </div>
                          </div>
                        ) : (
                          <div className="text-center text-slate-500 text-xs">
                            <span>📢</span>
                            <div className="text-[10.5px] mt-1">No Banner URL set</div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Bottom Quick Save Footer */}
                <div className="mt-6 pt-4 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs text-slate-400 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    <span>
                      Live Mobile Preview is listening for changes. Click <strong>Save</strong> to commit permanently.
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleSaveMarkedAssets(false)}
                      className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 font-black text-xs shadow-md active:scale-95 transition-all cursor-pointer"
                    >
                      💾 Save VIP {activeTier} Assets
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSaveMarkedAssets(true)}
                      className="px-4 py-2 rounded-xl bg-[#1E293B] hover:bg-[#2B394E] text-amber-300 font-extrabold text-xs border border-amber-500/30 active:scale-95 transition-all cursor-pointer"
                    >
                      🌐 Save to ALL 8 Tiers
                    </button>
                  </div>
                </div>
              </section>

              {/* CARD 1: TIER HEADER & ECONOMIC PRICING */}
              <section className="bg-[#111726] border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-xl">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800/80 pb-6 mb-6">
                  <div className="flex items-center gap-4">
                    {/* Interactive Animal Crest preview with click-to-upload */}
                    <div
                      onClick={handleTriggerCrestUpload}
                      className="relative w-16 h-16 rounded-2xl p-1 bg-transparent border-2 border-amber-500/40 shadow-lg cursor-pointer group shrink-0 overflow-hidden"
                      title="Click to upload custom animal badge image"
                      style={{ background: 'transparent' }}
                    >
                      <img
                        src={currentTierConfig.crestImage}
                        alt={currentTierConfig.name}
                        className="w-full h-full object-contain filter drop-shadow transition-transform group-hover:scale-105"
                        style={{
                          objectFit: 'contain',
                          background: 'transparent',
                          mixBlendMode: 'screen',
                        }}
                      />
                      <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                        <span className="text-[10px] text-amber-300 font-bold">Upload</span>
                      </div>
                    </div>
                    <div>
                      <div className="flex items-center gap-2.5">
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-amber-400 text-slate-950">
                          {currentTierConfig.code}
                        </span>
                        <h2 className="text-lg font-black text-white">
                          {currentTierConfig.name}
                        </h2>
                      </div>
                      <p className="text-xs text-slate-400 mt-1">
                        Configure custom animal badge image, pricing in voice coins & USD, daily coin reward amount, and EXP thresholds.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={handleTriggerCrestUpload}
                      className="px-4 py-2.5 rounded-xl text-xs font-bold bg-[#1A2338] hover:bg-[#202C47] text-amber-300 border border-amber-500/30 shadow-md cursor-pointer flex items-center gap-2"
                    >
                      <span>🦁</span> Upload Badge Image
                    </button>
                    <button
                      onClick={handleSaveTierEconomics}
                      className="px-6 py-2.5 rounded-xl text-xs font-black bg-gradient-to-r from-amber-400 to-amber-500 hover:opacity-90 text-slate-950 shadow-lg shadow-amber-500/20 cursor-pointer"
                    >
                      Save Tier Settings
                    </button>
                  </div>
                </div>

                {/* DEDICATED UPLOAD FIELD FOR: Tier Emblem / Main Animal Badge Image */}
                <div className="bg-[#151E31] p-5 rounded-2xl border border-amber-500/30 mb-6 flex flex-col md:flex-row items-center justify-between gap-5 shadow-inner">
                  <div className="flex items-center gap-4 w-full md:w-auto">
                    <div className="relative w-16 h-16 rounded-2xl bg-black/60 border-2 border-amber-400/50 p-1.5 flex items-center justify-center shrink-0 shadow-md">
                      <img
                        src={currentTierConfig.crestImage}
                        alt="Current Emblem"
                        className="max-h-full max-w-full object-contain filter drop-shadow"
                      />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <label className="text-xs sm:text-sm font-black text-white flex items-center gap-1.5">
                          <span>🦁</span> Tier Emblem / Main Animal Badge Image
                        </label>
                        <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-amber-400 text-slate-950">
                          {currentTierConfig.code}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 mt-1">
                        Upload custom 3D golden/silver animal emblem. Immediately updates both the top tier icon and the main hero emblem in the Mobile App Preview screen.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 w-full md:w-auto justify-end shrink-0">
                    <button
                      type="button"
                      onClick={handleTriggerCrestUpload}
                      className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:opacity-95 text-slate-950 font-black text-xs shadow-md shadow-amber-500/20 active:scale-95 transition-all cursor-pointer flex items-center gap-2"
                    >
                      <span>📁</span> Upload Badge Image
                    </button>
                    <button
                      type="button"
                      onClick={handleResetCrestDefault}
                      className="px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs border border-slate-700 transition-all cursor-pointer"
                      title="Reset to default animal badge image"
                    >
                      Reset Default
                    </button>
                  </div>
                </div>

                {/* 4 Clean Input Cards with Generous Spacing */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  <div className="bg-[#161F33] p-4 rounded-xl border border-slate-800">
                    <label className="block text-xs font-bold text-slate-300 mb-1.5">
                      Unlock Price (Coins 🪙)
                    </label>
                    <input
                      type="number"
                      value={tierPriceCoins}
                      onChange={(e) => setTierPriceCoins(Number(e.target.value))}
                      className="w-full px-3.5 py-2 rounded-lg bg-[#0C111C] border border-slate-700 text-amber-300 font-extrabold text-sm focus:outline-none focus:border-amber-400"
                    />
                    <div className="text-[11px] text-slate-400 mt-1.5">
                      Formatted: {tierPriceCoins.toLocaleString()} Coins
                    </div>
                  </div>

                  <div className="bg-[#161F33] p-4 rounded-xl border border-slate-800">
                    <label className="block text-xs font-bold text-slate-300 mb-1.5">
                      Direct USD Price ($)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={tierPriceUsd}
                      onChange={(e) => setTierPriceUsd(Number(e.target.value))}
                      className="w-full px-3.5 py-2 rounded-lg bg-[#0C111C] border border-slate-700 text-white font-extrabold text-sm focus:outline-none focus:border-amber-400"
                    />
                    <div className="text-[11px] text-slate-400 mt-1.5">
                      Standard IAP Value: ${tierPriceUsd.toFixed(2)} USD
                    </div>
                  </div>

                  <div className="bg-[#161F33] p-4 rounded-xl border border-slate-800">
                    <label className="block text-xs font-bold text-slate-300 mb-1.5">
                      Daily Coin Reward 🎁
                    </label>
                    <input
                      type="number"
                      value={tierDailyReward}
                      onChange={(e) => setTierDailyReward(Number(e.target.value))}
                      className="w-full px-3.5 py-2 rounded-lg bg-[#0C111C] border border-slate-700 text-emerald-300 font-extrabold text-sm focus:outline-none focus:border-emerald-400"
                    />
                    <div className="text-[11px] text-emerald-400 font-semibold mt-1.5">
                      +{tierDailyReward.toLocaleString()} Coins / 24 hrs
                    </div>
                  </div>

                  <div className="bg-[#161F33] p-4 rounded-xl border border-slate-800">
                    <label className="block text-xs font-bold text-slate-300 mb-1.5">
                      Gifting EXP Target
                    </label>
                    <input
                      type="number"
                      value={tierExpRequired}
                      onChange={(e) => setTierExpRequired(Number(e.target.value))}
                      className="w-full px-3.5 py-2 rounded-lg bg-[#0C111C] border border-slate-700 text-sky-300 font-extrabold text-sm focus:outline-none focus:border-sky-400"
                    />
                    <div className="text-[11px] text-slate-400 mt-1.5">
                      Automatic level milestone threshold
                    </div>
                  </div>
                </div>
              </section>

              {/* CARD 2: DYNAMIC VISUAL ASSETS FOR THIS TIER */}
              <section className="bg-[#111726] border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-xl space-y-6">
                <div>
                  <h3 className="text-base font-black text-white flex items-center gap-2">
                    <span>🎨</span> Dynamic Visual Assets Assigned to {currentTierConfig.code}
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">
                    Upload & manage custom SVGA frames, chat bubbles, rare cars, profile backgrounds, and full-screen entrance effects.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
                  {(
                    [
                      { type: 'svga_frame', label: 'Avatar Frame', format: 'SVGA' },
                      { type: 'chat_bubble', label: 'Chat Bubble', format: 'PNG' },
                      { type: 'rare_car', label: 'Rare Car / Mount', format: 'SVGA' },
                      { type: 'profile_bg', label: 'Profile Background', format: 'JPG' },
                      { type: 'entrance_effect', label: 'Entrance Effect', format: 'MP4' },
                    ] as const
                  ).map((slot) => {
                    const assigned = assets.find(
                      (a) => a.tier === activeTier && a.type === slot.type
                    );

                    return (
                      <div
                        key={slot.type}
                        className="bg-[#161F33] p-5 rounded-2xl border border-slate-800 flex flex-col justify-between hover:border-slate-700 transition-all"
                      >
                        <div>
                          <div className="flex items-center justify-between mb-3">
                            <span className="text-xs font-black text-slate-200">
                              {slot.label}
                            </span>
                            <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-slate-800 text-amber-300">
                              {slot.format}
                            </span>
                          </div>

                          {/* Preview box */}
                          <div
                            className="h-32 rounded-xl bg-transparent border border-slate-800/80 flex items-center justify-center p-3 relative overflow-hidden"
                            style={{ background: 'transparent' }}
                          >
                            {assigned?.url ? (
                              <img
                                src={assigned.url}
                                alt={assigned.name}
                                className="max-h-full max-w-full object-contain filter drop-shadow-md"
                                style={{
                                  objectFit: 'contain',
                                  background: 'transparent',
                                  mixBlendMode: 'screen',
                                }}
                              />
                            ) : (
                              <span className="text-3xl text-slate-600">🎨</span>
                            )}
                          </div>

                          <div className="mt-3">
                            <div className="text-xs font-bold text-white truncate" title={assigned?.name}>
                              {assigned?.name || `${currentTierConfig.code} Asset`}
                            </div>
                            <div className="text-[10.5px] text-slate-400 mt-0.5">
                              Ready for production rooms
                            </div>
                          </div>
                        </div>

                        {/* Upload Button */}
                        <div className="mt-4 pt-3 border-t border-slate-800/60">
                          <button
                            type="button"
                            onClick={() => handleTriggerUpload(slot.type)}
                            className="w-full py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-amber-300 border border-slate-700 transition-all cursor-pointer flex items-center justify-center gap-1.5"
                          >
                            <span>📁</span> Upload Asset
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* CARD 3: EXCLUSIVE PRIVILEGES GRID WITH TOGGLE SWITCHES */}
              <section className="bg-[#111726] border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-xl space-y-6">
                <div>
                  <h3 className="text-base font-black text-white flex items-center gap-2">
                    <span>🛡️</span> Exclusive Privileges for {currentTierConfig.code}
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">
                    Toggle individual rights on or off for this tier. Changes update immediately.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {privileges.map((priv) => {
                    const isEnabled = priv.enabledByTier[activeTier];

                    return (
                      <div
                        key={priv.key}
                        className={`p-5 rounded-2xl border transition-all flex items-center justify-between gap-4 ${
                          isEnabled
                            ? 'bg-[#152033] border-amber-500/40 shadow-inner'
                            : 'bg-[#131926] border-slate-800/80'
                        }`}
                      >
                        <div className="flex items-start gap-3.5 pr-2">
                          <span className="text-2xl mt-0.5">{priv.icon}</span>
                          <div>
                            <div className="text-sm font-bold text-white">
                              {priv.title}
                            </div>
                            <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                              {priv.description}
                            </p>
                          </div>
                        </div>

                        {/* Clean iOS-Style Toggle Switch */}
                        <button
                          type="button"
                          onClick={() => handleTogglePrivilege(priv.key)}
                          className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                            isEnabled ? 'bg-amber-500' : 'bg-slate-700'
                          }`}
                          aria-label={`Toggle ${priv.title}`}
                        >
                          <span
                            className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                              isEnabled ? 'translate-x-5' : 'translate-x-0'
                            }`}
                          />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* CARD 4: END-USER MOBILE PREVIEW SCREEN (REAL-TIME LIVE SYNCED) */}
              <section className="bg-[#111726] border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-xl space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800/80 pb-5">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <span className="text-xl">📱</span>
                      <h3 className="text-base font-black text-white">
                        End-User Mobile VIP Screen Live Preview
                      </h3>
                      <span className="px-2.5 py-0.5 rounded-full text-[10.5px] font-extrabold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                        Live Synced with Admin Uploads
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-1">
                      Interactive mobile screen matching end-user experience for {currentTierConfig.code} ({currentTierConfig.name}). Uploading an Avatar Frame or Chat Bubble above immediately replaces the placeholder box below with the uploaded image URL.
                    </p>
                  </div>

                  {/* Testing View Toggle */}
                  <div className="flex items-center gap-3 bg-[#0C111C] p-1.5 rounded-xl border border-slate-800">
                    <span className="text-[11px] font-bold text-slate-400 px-2">
                      Test Privilege Mode:
                    </span>
                    <button
                      type="button"
                      onClick={() => setPreviewUnlockedMode(true)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        previewUnlockedMode
                          ? 'bg-amber-400 text-slate-950 shadow-md font-black'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      🌟 Unlocked (Full Color)
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewUnlockedMode(false)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        !previewUnlockedMode
                          ? 'bg-slate-700 text-slate-200 shadow-md font-black'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      🔒 Locked (Greyscale)
                    </button>
                  </div>
                </div>

                {/* Upload Status Bar for current tier */}
                <div className="flex flex-wrap items-center gap-3 text-xs bg-[#151D2E] p-3 rounded-xl border border-slate-800/80">
                  <span className="text-slate-400 font-bold">Uploaded Status for {currentTierConfig.code}:</span>
                  {(() => {
                    const frame = assets.find((a) => a.tier === activeTier && a.type === 'svga_frame');
                    const bubble = assets.find((a) => a.tier === activeTier && a.type === 'chat_bubble');
                    const car = assets.find((a) => a.tier === activeTier && a.type === 'rare_car');
                    return (
                      <>
                        <span className={`px-2.5 py-1 rounded-lg font-bold flex items-center gap-1.5 ${frame?.url ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' : 'bg-slate-800 text-slate-400'}`}>
                          <span>🖼️ Avatar Frame:</span>
                          <span className="font-mono text-[11px] truncate max-w-[140px]">{frame?.name || 'Default 3D Frame'}</span>
                        </span>
                        <span className={`px-2.5 py-1 rounded-lg font-bold flex items-center gap-1.5 ${bubble?.url ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' : 'bg-slate-800 text-slate-400'}`}>
                          <span>💬 Chat Bubble:</span>
                          <span className="font-mono text-[11px] truncate max-w-[140px]">{bubble?.name || 'Default 💬 Icon'}</span>
                        </span>
                        <span className={`px-2.5 py-1 rounded-lg font-bold flex items-center gap-1.5 ${car?.url ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40' : 'bg-slate-800 text-slate-400'}`}>
                          <span>🏎️ Rare Car:</span>
                          <span className="font-mono text-[11px] truncate max-w-[140px]">{car?.name || 'Default Mount'}</span>
                        </span>
                      </>
                    );
                  })()}
                </div>

                {/* Smartphone Device Shell Container (Exact 368px width matching real outer mobile app) */}
                <div className="flex justify-center py-4">
                  <div className="w-full max-w-[368px] h-[720px] rounded-[36px] bg-[#07090E] border-[6px] border-slate-800 shadow-[0_25px_60px_-15px_rgba(0,0,0,0.9)] overflow-hidden relative ring-1 ring-white/10 flex flex-col">
                    {/* Device Top Speaker Notch / Dynamic Island */}
                    <div className="h-6 bg-[#0B0F17] flex items-center justify-center relative border-b border-slate-800/60 shrink-0">
                      <div className="w-20 h-3.5 bg-black rounded-full flex items-center justify-center gap-1.5 px-2">
                        <div className="w-2 h-2 rounded-full bg-slate-900 border border-slate-700" />
                        <div className="w-2 h-1 rounded-full bg-slate-800" />
                      </div>
                    </div>

                    {/* Mobile Preview Screen Component */}
                    <div className="flex-1 overflow-hidden relative flex flex-col">
                      <VipMobilePreviewScreen
                        currentTier={activeTier}
                        onSelectTier={(t) => setActiveTier(t as VipTierLevel)}
                        tiersConfig={tiers as any}
                        assets={assets as any}
                        privileges={privileges as any}
                        customPricing={{
                          [activeTier]: {
                            priceCoins: tierPriceCoins,
                            dailyCoinReward: tierDailyReward,
                          },
                        } as any}
                        forceUnlockedState={previewUnlockedMode}
                        isEmbeddedInAdmin={true}
                      />
                    </div>

                    {/* Device Bottom Home Bar */}
                    <div className="h-4 bg-[#0E131F] flex items-center justify-center shrink-0">
                      <div className="w-28 h-1 bg-slate-600/80 rounded-full" />
                    </div>
                  </div>
                </div>
              </section>
            </>
          )}

          {/* ================================================================= */}
          {/* TAB 2: USER SEARCH & MANUAL VIP GRANTS */}
          {/* ================================================================= */}
          {mainTab === 'users' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* User Search & Selection Panel */}
              <div className="bg-[#111726] border border-slate-800 rounded-2xl p-6 sm:p-7 shadow-xl space-y-5">
                <div>
                  <h3 className="text-sm font-black text-white flex items-center gap-2">
                    <span>🔍</span> Search Users
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Search by UID, nickname, or existing VIP status
                  </p>
                </div>

                <input
                  type="text"
                  placeholder="Enter UID or Nickname..."
                  value={userQuery}
                  onChange={(e) => setUserQuery(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-[#0C111C] border border-slate-700 text-white text-xs font-semibold focus:outline-none focus:border-amber-400"
                />

                <div className="space-y-2.5 max-h-[500px] overflow-y-auto pr-1">
                  {filteredUsers.map((u) => {
                    const isSelected = selectedUser?.uid === u.uid;
                    return (
                      <div
                        key={u.uid}
                        onClick={() => setSelectedUser(u)}
                        className={`p-3.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between ${
                          isSelected
                            ? 'bg-amber-500/10 border-amber-500/60 shadow-inner'
                            : 'bg-[#161F33] border-slate-800 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <img
                            src={u.avatar}
                            alt={u.nickname}
                            className="w-10 h-10 rounded-full object-cover border border-slate-700"
                          />
                          <div>
                            <div className="text-xs font-bold text-white truncate max-w-[140px]">
                              {u.nickname}
                            </div>
                            <div className="text-[11px] text-slate-400 font-mono">
                              UID: {u.uid}
                            </div>
                          </div>
                        </div>

                        <div>
                          {u.vipTier ? (
                            <span className="px-2 py-0.5 rounded text-[10px] font-black bg-amber-400 text-slate-950">
                              VIP {u.vipTier}
                            </span>
                          ) : (
                            <span className="text-[11px] text-slate-500">Regular</span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Upgrade Action Form */}
              <div className="lg:col-span-2 bg-[#111726] border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-xl space-y-6">
                {selectedUser ? (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800/80 pb-6">
                      <div className="flex items-center gap-3.5">
                        <img
                          src={selectedUser.avatar}
                          alt={selectedUser.nickname}
                          className="w-14 h-14 rounded-full object-cover border-2 border-amber-400 shadow-md"
                        />
                        <div>
                          <div className="text-base font-black text-white flex items-center gap-2">
                            {selectedUser.nickname}
                            {selectedUser.vipTier && (
                              <span className="px-2 py-0.5 rounded text-[10px] font-black bg-amber-400 text-slate-950">
                                VIP {selectedUser.vipTier}
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-slate-400 font-mono mt-0.5">
                            UID: {selectedUser.uid} • Wallet: {selectedUser.coins.toLocaleString()} Coins
                          </div>
                        </div>
                      </div>

                      <div className="text-right">
                        <div className="text-[10px] text-slate-400 font-bold uppercase">
                          Current Subscription
                        </div>
                        <div className="text-xs font-bold text-amber-300 mt-0.5">
                          {selectedUser.isLifetime
                            ? '👑 Lifetime Permanent'
                            : selectedUser.expiresAt
                            ? `Valid until ${selectedUser.expiresAt}`
                            : 'No Active VIP'}
                        </div>
                      </div>
                    </div>

                    {/* Choose Tier to Grant */}
                    <div className="space-y-3">
                      <label className="block text-xs font-bold text-slate-300">
                        Select Target VIP Level:
                      </label>
                      <div className="grid grid-cols-4 sm:grid-cols-8 gap-2.5">
                        <button
                          type="button"
                          onClick={() => setUpgradeTierChoice(0)}
                          className={`py-2.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                            upgradeTierChoice === 0
                              ? 'bg-rose-500/20 text-rose-300 border-rose-500'
                              : 'bg-[#161F33] text-slate-400 border-slate-800 hover:text-white'
                          }`}
                        >
                          Revoke
                        </button>
                        {[1, 2, 3, 4, 5, 6, 7].map((num) => (
                          <button
                            key={num}
                            type="button"
                            onClick={() => setUpgradeTierChoice(num as VipTierLevel)}
                            className={`py-2.5 rounded-xl text-xs font-black border transition-all cursor-pointer ${
                              upgradeTierChoice === num
                                ? 'bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 border-amber-300 shadow-md shadow-amber-500/20'
                                : 'bg-[#161F33] text-slate-300 border-slate-800 hover:border-slate-700'
                            }`}
                          >
                            VIP {num}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Expiry Duration Selection */}
                    {upgradeTierChoice !== 0 && (
                      <div className="space-y-3">
                        <label className="block text-xs font-bold text-slate-300">
                          Subscription Duration:
                        </label>
                        <div className="grid grid-cols-2 sm:grid-cols-6 gap-2.5">
                          {[
                            { id: '7d', label: '7 Days' },
                            { id: '30d', label: '30 Days' },
                            { id: '90d', label: '90 Days' },
                            { id: '1y', label: '1 Year' },
                            { id: 'lifetime', label: '👑 Lifetime' },
                            { id: 'custom', label: 'Custom Date' },
                          ].map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => setDurationMode(opt.id as any)}
                              className={`py-2.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                                durationMode === opt.id
                                  ? 'bg-amber-500/20 text-amber-300 border-amber-500'
                                  : 'bg-[#161F33] text-slate-400 border-slate-800 hover:text-white'
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>

                        {durationMode === 'custom' && (
                          <div className="mt-2">
                            <input
                              type="date"
                              value={customDate}
                              onChange={(e) => setCustomDate(e.target.value)}
                              className="px-4 py-2 rounded-xl bg-[#0C111C] border border-slate-700 text-white text-xs font-mono"
                            />
                          </div>
                        )}
                      </div>
                    )}

                    {/* Admin Note */}
                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-slate-300">
                        Admin Note / Reason:
                      </label>
                      <input
                        type="text"
                        value={adminNote}
                        onChange={(e) => setAdminNote(e.target.value)}
                        placeholder="e.g. Agency Reward, Tournament Gifter, Official Grant"
                        className="w-full px-4 py-2.5 rounded-xl bg-[#0C111C] border border-slate-700 text-white text-xs font-medium focus:outline-none focus:border-amber-400"
                      />
                    </div>

                    {/* Action Button */}
                    <div className="pt-4 border-t border-slate-800 flex justify-end">
                      <button
                        type="button"
                        onClick={handleExecuteUpgrade}
                        className={`px-8 py-3 rounded-xl text-xs font-black shadow-xl transition-all cursor-pointer ${
                          upgradeTierChoice === 0
                            ? 'bg-rose-500 hover:bg-rose-600 text-white'
                            : 'bg-gradient-to-r from-amber-400 to-amber-500 hover:opacity-90 text-slate-950 shadow-amber-500/20'
                        }`}
                      >
                        {upgradeTierChoice === 0
                          ? `Revoke VIP Status`
                          : `Grant VIP ${upgradeTierChoice} to ${selectedUser.nickname}`}
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="text-center py-12 text-slate-500 text-xs">
                    Please select a user from the left list.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ================================================================= */}
          {/* TAB 3: DATABASE SCHEMA & ARCHITECTURE */}
          {/* ================================================================= */}
          {mainTab === 'schema' && (
            <div className="bg-[#111726] border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-xl space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="text-base font-black text-white flex items-center gap-2">
                    <span>🗄️</span> PostgreSQL / Cloud SQL Database Schema
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">
                    Production SQL Data Definition Language (DDL) for VIP tiers, visual assets, privileges, and user subscriptions.
                  </p>
                </div>

                <button
                  onClick={() => {
                    navigator.clipboard.writeText(sqlSchemaCode);
                    showToast('📋 SQL Schema copied to clipboard!');
                  }}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 transition-all cursor-pointer flex items-center gap-1.5"
                >
                  <span>📋</span> Copy SQL Code
                </button>
              </div>

              <div className="bg-[#090D15] p-5 rounded-xl border border-slate-800/80 font-mono text-xs text-emerald-400 overflow-x-auto max-h-[500px]">
                <pre>{sqlSchemaCode}</pre>
              </div>
            </div>
          )}

          {/* ================================================================= */}
          {/* TAB 4: AUDIT LOGS */}
          {/* ================================================================= */}
          {mainTab === 'audit' && (
            <div className="bg-[#111726] border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-xl space-y-6">
              <div>
                <h3 className="text-base font-black text-white flex items-center gap-2">
                  <span>📜</span> Administrative Audit Governance History
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  Chronological record of all VIP tier modifications, asset uploads, and user upgrades.
                </p>
              </div>

              <div className="overflow-x-auto rounded-xl border border-slate-800">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#161F33] border-b border-slate-800 text-slate-400 uppercase text-[10px] tracking-wider font-extrabold">
                      <th className="py-3 px-4">Timestamp</th>
                      <th className="py-3 px-4">Operator</th>
                      <th className="py-3 px-4">Action</th>
                      <th className="py-3 px-4">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 font-medium">
                    {auditLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-[#161F33]/40 transition-colors">
                        <td className="py-3 px-4 text-slate-500 font-mono whitespace-nowrap">
                          {log.timestamp}
                        </td>
                        <td className="py-3 px-4 font-bold text-amber-300">
                          {log.admin}
                        </td>
                        <td className="py-3 px-4 text-white font-semibold">
                          {log.action}
                        </td>
                        <td className="py-3 px-4 text-slate-300">
                          {log.details}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};
