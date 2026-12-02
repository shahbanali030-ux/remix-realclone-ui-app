import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import {
  DEFAULT_USER_PROFILE,
  loadGlobalCurrentUser,
  syncGlobalCurrentUser,
} from './AuthLoginFlow';
import {
  VIP_TIER_FRAME_CONFIGS,
  backpackState,
} from './ShopAdminSystem';
import { playUIClick } from '../utils/uiSound';
import { VipParticleEmissionEffect } from './VipParticleEmissionEffect';
import { autoChromaKeyAndCrop } from '../utils/vipAssetEngine';
import { resolveAssetUrl, isPreTransparentAsset } from '../utils/assetRegistry';
import {
  getVipTierAssets,
  syncVipTierToLocalStorage,
  VipPinterestTierAsset,
  loadAllVipMarkedAssets,
  DEFAULT_VIP_MARKED_ASSETS,
  VipMarkedTierAssets,
} from '../utils/vipPinterestAssets';

export type SvipTierNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

export interface VipMobileAssetItem {
  id: string;
  tier: SvipTierNumber;
  type: 'svga_frame' | 'chat_bubble' | 'rare_car' | 'profile_bg' | 'entrance_effect';
  typeLabel?: string;
  format?: string;
  name: string;
  url: string;
  hasAudio?: boolean;
}

export interface VipMobilePrivilegeItem {
  key: string;
  icon: string;
  title: string;
  description: string;
  enabledByTier?: Record<SvipTierNumber, boolean>;
}

export interface VipMobileTierConfig {
  tier: SvipTierNumber;
  code: string;
  spaceCode: string;
  mascotTitle: string;
  crestImage: string;
  bannerBgGrad: string;
  bannerBorderGold: string;
  upgradeTargetCoins: number;
  upgradeTargetLabel: string;
  accentGlowRgba: string;
}

export interface VipLayoutConfig {
  archScale: number;
  archYOffset: number;
  sideBordersEnabled: boolean;
  sideBorderWidth: number;
  heroEmblemScale: number;
  nobleCountUnlocked: number;
  nobleCountTotal: number;
  exclusiveCountUnlocked: number;
  exclusiveCountTotal: number;
}

export const DEFAULT_VIP_LAYOUT_CONFIG: VipLayoutConfig = {
  archScale: 1.0,
  archYOffset: 0,
  sideBordersEnabled: true,
  sideBorderWidth: 16,
  heroEmblemScale: 240,
  nobleCountUnlocked: 5,
  nobleCountTotal: 14,
  exclusiveCountUnlocked: 5,
  exclusiveCountTotal: 13,
};

export function loadVipLayoutConfig(): VipLayoutConfig {
  if (typeof window === 'undefined') return DEFAULT_VIP_LAYOUT_CONFIG;
  try {
    const raw = localStorage.getItem('vip_admin_layout_config_v3');
    if (raw) return { ...DEFAULT_VIP_LAYOUT_CONFIG, ...JSON.parse(raw) };
  } catch {}
  return DEFAULT_VIP_LAYOUT_CONFIG;
}

export interface VipNoblePrivilegeItem {
  id: string;
  title: string;
  twoLineTitle?: [string, string];
  minTier: SvipTierNumber;
  tag: string;
  desc: string;
}

export const NOBLE_14_IDENTIFICATION_ITEMS: VipNoblePrivilegeItem[] = [
  { id: 'title', title: 'VIP title', minTier: 1, tag: 'Title', desc: 'Exclusive noble VIP title plaque displayed next to your nickname across chat, party rooms, and rankings.' },
  { id: 'frame', title: 'Exclusive avatar frame', twoLineTitle: ['Exclusive', 'avatar frame'], minTier: 1, tag: 'Avatar Frame', desc: 'Sculpted winged VIP avatar frame equipped on your profile photo and all live voice seats.' },
  { id: 'bubble', title: 'Chat bubble', minTier: 1, tag: 'Dialogue', desc: 'Ornate tier-crested luxury chat dialogue bubble when messaging in voice party rooms.' },
  { id: 'awesome_entrance', title: 'Awesome entrance...', twoLineTitle: ['Awesome', 'entrance...'], minTier: 1, tag: 'Entry Show', desc: 'Cinematic animated arrival banner with tier crest and wings when entering party rooms.' },
  { id: 'gift_tassel', title: 'Special Gift Tassel', twoLineTitle: ['Special Gift', 'Tassel'], minTier: 1, tag: 'Gift FX', desc: 'Royal VIP-framed portrait and sparkling tassel ribbon banner attached when sending room gifts.' },
  { id: 'mic_effect', title: 'Microphone effect', twoLineTitle: ['Microphone', 'effect'], minTier: 2, tag: 'Voice Halo', desc: 'Glowing circular plasma & cosmos sound-wave halo ring around your avatar on room seats.' },
  { id: 'profile_bg', title: 'Profile card background', twoLineTitle: ['Profile card', 'background'], minTier: 3, tag: 'Card Skin', desc: 'Exclusive crest-crowned noble wallpaper displayed on your profile card.' },
  { id: 'rare_cars', title: 'Rare cars', minTier: 5, tag: 'Mounts', desc: 'Mythic royal mount (Sapphire Sky Eagle, Lightning White Tiger, or Blazing Solar Phoenix) upon room entry.' },
  { id: 'nickname_streamer', title: 'nickname streamer', twoLineTitle: ['nickname', 'streamer'], minTier: 6, tag: 'Nameplate', desc: 'Illuminated noble nickname streamer effect displayed across live rooms and profile headers.' },
  { id: 'gift_floating', title: 'Special gift floating...', twoLineTitle: ['Special gift', 'floating...'], minTier: 7, tag: 'Floating FX', desc: 'Supreme crimson-gold phoenix winged gift banner floating across active room channels.' },
  { id: 'page_skin', title: 'Page skin', minTier: 7, tag: 'UI Theme', desc: 'Sunlit golden palace & phoenix-crowned royal page skin.' },
  { id: 'server_announce', title: 'All server announcement', twoLineTitle: ['All server', 'announcement'], minTier: 7, tag: 'Broadcast', desc: 'Global all-server phoenix broadcast banner across all live party rooms simultaneously.' },
  { id: 'regional_floating', title: 'Regional floating...', twoLineTitle: ['Regional', 'floating...'], minTier: 7, tag: 'Regional FX', desc: 'Regional floating phoenix celebration streamer across active party channels.' },
  { id: 'room_cover_frame', title: 'Room cover frame', twoLineTitle: ['Room cover', 'frame'], minTier: 7, tag: 'Room Badge', desc: 'Blazing crimson-gold phoenix border framing your hosted room cover.' },
];

export interface VipExclusivePrivilegeItem {
  id: string;
  key?: string;
  tag?: string;
  icon: string;
  title: string;
  minTier: SvipTierNumber;
  desc: string;
}

export const EXCLUSIVE_13_PRIVILEGE_ITEMS: VipExclusivePrivilegeItem[] = [
  { id: 'daily_signin', icon: '📅', title: 'Daily sign-in coins', minTier: 1, tag: 'Coins', desc: 'Claim massive extra bonus gold coins every day for 30 days upon signing in.' },
  { id: 'privileged_gifts', icon: '🎁', title: 'Privileged gifts', minTier: 1, tag: 'Gifts', desc: 'Access exclusive VIP-locked luxury gifts in the room gift box.' },
  { id: 'extra_task_bonus', icon: '🔄', title: 'Extra task bonus', minTier: 1, tag: 'Bonus', desc: 'Receive extra bonus coin rewards on daily tasks and room activities.' },
  { id: 'exp_accelerate', icon: '⚡', title: 'Exp accelerate', minTier: 2, tag: 'EXP', desc: 'Enjoy 5% to 20% daily user experience acceleration across rooms and gifting.' },
  { id: 'exclusive_emoji', icon: '😊', title: 'Exclusive emoji', minTier: 1, tag: 'Chat', desc: 'Unlock animated royal VIP emojis and stickers in party room chats.' },
  { id: 'anti_blocking', icon: '🛡️', title: 'Anti-blocking', minTier: 1, tag: 'Safety', desc: 'Immune to room bans and mic silencing from lower-tier room admins.' },
  { id: 'free_family', icon: '🏰', title: 'Create Family for Free', minTier: 2, tag: 'Family', desc: 'Create an official voice party family guild with 0 coin fee.' },
  { id: 'mall_discount', icon: '🏷️', title: 'Mall discount', minTier: 2, tag: 'Shop', desc: 'Enjoy special noble discounts across shop catalog items.' },
  { id: 'birthday_gift', icon: '🎂', title: 'VIP birthday gift', minTier: 3, tag: 'Gift', desc: 'Special annual VIP celebration gift pack with coins and exclusive frame.' },
  { id: 'unrestricted_private', icon: '💬', title: 'Unrestricted private...', minTier: 3, tag: 'Direct', desc: 'Send direct messages without daily quota limits or cooldowns.' },
  { id: 'mysterious_invisibility', icon: '🎭', title: 'Mysterious invisibility', minTier: 5, tag: 'Stealth', desc: 'Enter party rooms silently without triggering entrance alerts.' },
  { id: 'gif_avatar', icon: '🖼️', title: 'GIF avatar', minTier: 5, tag: 'Profile', desc: 'Upload dynamic animated avatars on your user profile.' },
  { id: 'kicking_defense', icon: '🔒', title: 'Kicking defense', minTier: 7, tag: 'Defense', desc: 'Supreme protection against being kicked from voice seats in live channels.' },
];

export const EXCLUSIVE_14_PRIVILEGES = EXCLUSIVE_13_PRIVILEGE_ITEMS;

export const MOBILE_TIERS_DATA: Record<SvipTierNumber, VipMobileTierConfig> = {
  1: {
    tier: 1,
    code: 'VIP1',
    spaceCode: 'VIP 1',
    mascotTitle: 'Silver Frost Pegasus',
    crestImage: resolveAssetUrl('/src/assets/vip_system/vip_crest_1.png'),
    bannerBgGrad: 'linear-gradient(180deg, #0D2D3A 0%, #0A131A 52%, #0A0B0F 100%)',
    bannerBorderGold: '#38BDF8',
    upgradeTargetCoins: 150000,
    upgradeTargetLabel: '$15/30 days',
    accentGlowRgba: 'rgba(56, 189, 248, 0.55)',
  },
  2: {
    tier: 2,
    code: 'VIP2',
    spaceCode: 'VIP 2',
    mascotTitle: 'Silver-Gold Crowned Wolf',
    crestImage: resolveAssetUrl('/src/assets/vip_system/vip_crest_2.png'),
    bannerBgGrad: 'linear-gradient(180deg, #2D200E 0%, #15110B 52%, #0A0B0F 100%)',
    bannerBorderGold: '#F59E0B',
    upgradeTargetCoins: 300000,
    upgradeTargetLabel: '$30/30 days',
    accentGlowRgba: 'rgba(245, 158, 11, 0.55)',
  },
  3: {
    tier: 3,
    code: 'VIP3',
    spaceCode: 'VIP 3',
    mascotTitle: 'Emerald-Gold Crowned Tiger',
    crestImage: resolveAssetUrl('/src/assets/vip_system/vip_crest_3.png'),
    bannerBgGrad: 'linear-gradient(180deg, #092C22 0%, #091613 52%, #0A0B0F 100%)',
    bannerBorderGold: '#10B981',
    upgradeTargetCoins: 1000000,
    upgradeTargetLabel: '$99.99/30 days',
    accentGlowRgba: 'rgba(16, 185, 129, 0.58)',
  },
  4: {
    tier: 4,
    code: 'VIP4',
    spaceCode: 'VIP 4',
    mascotTitle: 'Amethyst-Gold Sovereign Beast',
    crestImage: resolveAssetUrl('/src/assets/vip_system/vip_crest_4.png'),
    bannerBgGrad: 'linear-gradient(180deg, #27133E 0%, #130B1D 52%, #0A0B0F 100%)',
    bannerBorderGold: '#A855F7',
    upgradeTargetCoins: 3000000,
    upgradeTargetLabel: '$300/30 days',
    accentGlowRgba: 'rgba(168, 85, 247, 0.60)',
  },
  5: {
    tier: 5,
    code: 'VIP5',
    spaceCode: 'VIP 5',
    mascotTitle: 'Sapphire-Gold Imperial Griffin',
    crestImage: resolveAssetUrl('/src/assets/vip_system/vip_crest_5.png'),
    bannerBgGrad: 'linear-gradient(180deg, #0E234A 0%, #091224 52%, #0A0B0F 100%)',
    bannerBorderGold: '#3B82F6',
    upgradeTargetCoins: 7000000,
    upgradeTargetLabel: '$700/30 days',
    accentGlowRgba: 'rgba(59, 130, 246, 0.65)',
  },
  6: {
    tier: 6,
    code: 'VIP6',
    spaceCode: 'VIP 6',
    mascotTitle: 'Magenta-Gold Imperial Lion',
    crestImage: resolveAssetUrl('/src/assets/vip_system/vip_crest_6.png'),
    bannerBgGrad: 'linear-gradient(180deg, #3A102D 0%, #190915 52%, #0A0B0F 100%)',
    bannerBorderGold: '#EC4899',
    upgradeTargetCoins: 15000000,
    upgradeTargetLabel: '$1500/30 days',
    accentGlowRgba: 'rgba(236, 72, 153, 0.68)',
  },
  7: {
    tier: 7,
    code: 'VIP7',
    spaceCode: 'VIP 7',
    mascotTitle: 'Supreme Solar Flame Phoenix',
    crestImage: resolveAssetUrl('/src/assets/vip_system/vip_crest_7.png'),
    bannerBgGrad: 'linear-gradient(180deg, #3D180A 0%, #1B0C08 52%, #0A0B0F 100%)',
    bannerBorderGold: '#EF4444',
    upgradeTargetCoins: 50000000,
    upgradeTargetLabel: '$5000/30 days',
    accentGlowRgba: 'rgba(239, 68, 68, 0.75)',
  },
  8: {
    tier: 7,
    code: 'VIP7',
    spaceCode: 'VIP 7',
    mascotTitle: 'Supreme Solar Flame Phoenix',
    crestImage: resolveAssetUrl('/src/assets/vip_system/vip_crest_7.png'),
    bannerBgGrad: 'linear-gradient(180deg, #3D180A 0%, #1B0C08 52%, #0A0B0F 100%)',
    bannerBorderGold: '#EF4444',
    upgradeTargetCoins: 50000000,
    upgradeTargetLabel: '$5000/30 days',
    accentGlowRgba: 'rgba(239, 68, 68, 0.75)',
  },
};

export const transparentImageCache = new Map<string, string>();

export function processTransparentImage(imgUrl: string): Promise<string> {
  if (!imgUrl) return Promise.resolve('');
  const resolved = resolveAssetUrl(imgUrl);

  if (transparentImageCache.has(resolved)) {
    return Promise.resolve(transparentImageCache.get(resolved)!);
  }

  if (isPreTransparentAsset(resolved) || isPreTransparentAsset(imgUrl)) {
    transparentImageCache.set(resolved, resolved);
    return Promise.resolve(resolved);
  }

  return autoChromaKeyAndCrop(resolved)
    .then((res) => {
      transparentImageCache.set(resolved, res);
      return res;
    })
    .catch(() => resolved);
}

export function useTransparentProcessedImage(imgUrl: string | undefined): string {
  const resolvedInput = imgUrl ? resolveAssetUrl(imgUrl) : '';
  const isInstant = Boolean(
    resolvedInput && (isPreTransparentAsset(resolvedInput) || isPreTransparentAsset(imgUrl))
  );

  const [dataUrl, setDataUrl] = useState<string>(() => {
    if (!resolvedInput) return '';
    if (isInstant) return resolvedInput;
    return transparentImageCache.get(resolvedInput) || resolvedInput;
  });

  useEffect(() => {
    if (!resolvedInput) {
      setDataUrl('');
      return;
    }
    if (isInstant) {
      setDataUrl(resolvedInput);
      return;
    }
    if (transparentImageCache.has(resolvedInput)) {
      setDataUrl(transparentImageCache.get(resolvedInput)!);
      return;
    }
    let isMounted = true;
    processTransparentImage(resolvedInput).then((res) => {
      if (isMounted) setDataUrl(res);
    });
    return () => {
      isMounted = false;
    };
  }, [resolvedInput, isInstant]);

  if (isInstant) return resolvedInput;
  return dataUrl || resolvedInput || '';
}

export interface VipNobleTierTheme {
  primary: string;
  secondary: string;
  borderGold: string;
  glowRgba: string;
  spotTopRgba: string;
  beamCoreHex: string;
  beamOuterRgba: string;
  wingsGradStart: string;
  wingsGradEnd: string;
  wingsCoreGem: string;
  frameCornerColor: string;
  badgeLabel: string;
}

export const VIP_NOBLE_TIER_THEMES: Record<SvipTierNumber, VipNobleTierTheme> = {
  1: {
    primary: '#38BDF8',
    secondary: '#E5C384',
    borderGold: '#7DD3FC',
    glowRgba: 'rgba(56, 189, 248, 0.55)',
    spotTopRgba: 'rgba(45, 212, 191, 0.34)',
    beamCoreHex: '#5EEAD4',
    beamOuterRgba: 'rgba(56, 189, 248, 0.24)',
    wingsGradStart: '#67E8F9',
    wingsGradEnd: '#0284C7',
    wingsCoreGem: '#E0F2FE',
    frameCornerColor: '#67E8F9',
    badgeLabel: 'Silver Frost Pegasus',
  },
  2: {
    primary: '#F59E0B',
    secondary: '#E5C384',
    borderGold: '#FDE047',
    glowRgba: 'rgba(245, 158, 11, 0.55)',
    spotTopRgba: 'rgba(245, 158, 11, 0.35)',
    beamCoreHex: '#FDE68A',
    beamOuterRgba: 'rgba(217, 119, 6, 0.25)',
    wingsGradStart: '#FDE047',
    wingsGradEnd: '#D97706',
    wingsCoreGem: '#FEF08A',
    frameCornerColor: '#FDE047',
    badgeLabel: 'Silver-Gold Wolf',
  },
  3: {
    primary: '#10B981',
    secondary: '#E5C384',
    borderGold: '#FBBF24',
    glowRgba: 'rgba(16, 185, 129, 0.58)',
    spotTopRgba: 'rgba(16, 185, 129, 0.38)',
    beamCoreHex: '#6EE7B7',
    beamOuterRgba: 'rgba(16, 185, 129, 0.26)',
    wingsGradStart: '#34D399',
    wingsGradEnd: '#059669',
    wingsCoreGem: '#A7F3D0',
    frameCornerColor: '#FBBF24',
    badgeLabel: 'Emerald-Gold Tiger',
  },
  4: {
    primary: '#A855F7',
    secondary: '#E5C384',
    borderGold: '#FBBF24',
    glowRgba: 'rgba(168, 85, 247, 0.60)',
    spotTopRgba: 'rgba(168, 85, 247, 0.40)',
    beamCoreHex: '#E9D5FF',
    beamOuterRgba: 'rgba(168, 85, 247, 0.28)',
    wingsGradStart: '#E879F9',
    wingsGradEnd: '#9333EA',
    wingsCoreGem: '#F3E8FF',
    frameCornerColor: '#C084FC',
    badgeLabel: 'Amethyst Sovereign',
  },
  5: {
    primary: '#3B82F6',
    secondary: '#E5C384',
    borderGold: '#60A5FA',
    glowRgba: 'rgba(59, 130, 246, 0.65)',
    spotTopRgba: 'rgba(59, 130, 246, 0.44)',
    beamCoreHex: '#93C5FD',
    beamOuterRgba: 'rgba(37, 99, 235, 0.30)',
    wingsGradStart: '#60A5FA',
    wingsGradEnd: '#1D4ED8',
    wingsCoreGem: '#DBEAFE',
    frameCornerColor: '#60A5FA',
    badgeLabel: 'Sapphire-Gold Griffin',
  },
  6: {
    primary: '#EC4899',
    secondary: '#E5C384',
    borderGold: '#F472B6',
    glowRgba: 'rgba(236, 72, 153, 0.68)',
    spotTopRgba: 'rgba(236, 72, 153, 0.46)',
    beamCoreHex: '#F9A8D4',
    beamOuterRgba: 'rgba(219, 39, 119, 0.32)',
    wingsGradStart: '#F472B6',
    wingsGradEnd: '#BE185D',
    wingsCoreGem: '#FCE7F3',
    frameCornerColor: '#F472B6',
    badgeLabel: 'Magenta-Gold Lion',
  },
  7: {
    primary: '#EF4444',
    secondary: '#FDE047',
    borderGold: '#FBBF24',
    glowRgba: 'rgba(239, 68, 68, 0.75)',
    spotTopRgba: 'rgba(245, 158, 11, 0.48)',
    beamCoreHex: '#FEF08A',
    beamOuterRgba: 'rgba(239, 68, 68, 0.34)',
    wingsGradStart: '#FEF08A',
    wingsGradEnd: '#DC2626',
    wingsCoreGem: '#FFED4A',
    frameCornerColor: '#FEF08A',
    badgeLabel: 'Solar Flame Phoenix',
  },
  8: {
    primary: '#EF4444',
    secondary: '#FDE047',
    borderGold: '#FBBF24',
    glowRgba: 'rgba(239, 68, 68, 0.75)',
    spotTopRgba: 'rgba(245, 158, 11, 0.48)',
    beamCoreHex: '#FEF08A',
    beamOuterRgba: 'rgba(239, 68, 68, 0.34)',
    wingsGradStart: '#FEF08A',
    wingsGradEnd: '#DC2626',
    wingsCoreGem: '#FFED4A',
    frameCornerColor: '#FEF08A',
    badgeLabel: 'Solar Flame Phoenix',
  },
};

export interface VipBorderConfig {
  styleType:
    | 'none'
    | 'arch_wings_banner'
    | 'royal_arch'
    | 'rose_wing_frame'
    | 'imperial_dragon'
    | 'sovereign_crown'
    | 'custom_image';
  customBorderUrl?: string;
  scale: number;
  widthPercent: number;
  wingSpanHeight: number;
  yOffset: number;
  xOffset: number;
  apertureRadius: number;
  borderPrimaryColor?: string;
  borderSecondaryColor?: string;
  glowColor?: string;
  glowIntensity: number;
  opacity: number;
  layerZIndex: 'behind' | 'overlay';
}

export const DEFAULT_VIP_BORDER_CONFIG: Record<SvipTierNumber, VipBorderConfig> = {
  1: { styleType: 'arch_wings_banner', scale: 1.0, widthPercent: 100, wingSpanHeight: 120, yOffset: 0, xOffset: 0, apertureRadius: 85, glowIntensity: 0, opacity: 100, layerZIndex: 'behind' },
  2: { styleType: 'arch_wings_banner', scale: 1.0, widthPercent: 100, wingSpanHeight: 120, yOffset: 0, xOffset: 0, apertureRadius: 85, glowIntensity: 0, opacity: 100, layerZIndex: 'behind' },
  3: { styleType: 'arch_wings_banner', scale: 1.0, widthPercent: 100, wingSpanHeight: 120, yOffset: 0, xOffset: 0, apertureRadius: 85, glowIntensity: 0, opacity: 100, layerZIndex: 'behind' },
  4: { styleType: 'arch_wings_banner', scale: 1.0, widthPercent: 100, wingSpanHeight: 120, yOffset: 0, xOffset: 0, apertureRadius: 85, glowIntensity: 0, opacity: 100, layerZIndex: 'behind' },
  5: { styleType: 'arch_wings_banner', scale: 1.0, widthPercent: 100, wingSpanHeight: 120, yOffset: 0, xOffset: 0, apertureRadius: 85, glowIntensity: 0, opacity: 100, layerZIndex: 'behind' },
  6: { styleType: 'arch_wings_banner', scale: 1.0, widthPercent: 100, wingSpanHeight: 120, yOffset: 0, xOffset: 0, apertureRadius: 85, glowIntensity: 0, opacity: 100, layerZIndex: 'behind' },
  7: { styleType: 'arch_wings_banner', scale: 1.0, widthPercent: 100, wingSpanHeight: 120, yOffset: 0, xOffset: 0, apertureRadius: 85, glowIntensity: 0, opacity: 100, layerZIndex: 'behind' },
  8: { styleType: 'arch_wings_banner', scale: 1.0, widthPercent: 100, wingSpanHeight: 120, yOffset: 0, xOffset: 0, apertureRadius: 85, glowIntensity: 0, opacity: 100, layerZIndex: 'behind' },
};

export const BaroqueCornerFlourish: React.FC<{
  position: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
  color?: string;
  accentColor?: string;
}> = () => null;

export const VipScreenSideBorders: React.FC<{
  tier: SvipTierNumber;
  tierTheme: VipNobleTierTheme;
  borderWidth?: number;
}> = () => null;

export const GrandNobleArchFrame: React.FC<{
  tier?: SvipTierNumber;
  accentColor?: string;
  glowRgba?: string;
  tierTheme?: VipNobleTierTheme;
  isTierUnlocked?: boolean;
  crestImage?: string;
  scale?: number;
  yOffset?: number;
  borderConfig?: VipBorderConfig;
}> = () => null;

export const GrandNobleArchAndWingsBorder = GrandNobleArchFrame;
export const NobleTopArchBanner = GrandNobleArchFrame;
export const NobleWingsHeaderFrame = GrandNobleArchFrame;
export const VipHeroSunburstAura: React.FC<{ tier?: SvipTierNumber; tierTheme?: VipNobleTierTheme }> = () => null;

export const VipTitleRibbonBadge: React.FC<{
  tier: SvipTierNumber;
  tierTheme?: VipNobleTierTheme;
  isUnlocked?: boolean;
}> = ({ tier }) => {
  const clamped = Math.min(7, Math.max(1, tier || 1));
  const assets = getVipTierAssets(clamped);
  return (
    <img
      src={assets.titleBadgeImg}
      alt={`VIP ${clamped} Title`}
      decoding="sync"
      loading="eager"
      className="h-9 w-auto object-contain select-none pointer-events-none"
    />
  );
};

export const VipChatBubblePreview: React.FC<{
  tier: SvipTierNumber;
  tierTheme?: VipNobleTierTheme;
}> = ({ tier }) => {
  const clamped = Math.min(7, Math.max(1, tier || 1));
  const assets = getVipTierAssets(clamped);
  return (
    <img
      src={assets.bubbleImg}
      alt={`VIP ${clamped} Chat Bubble`}
      decoding="sync"
      loading="eager"
      className="h-12 w-auto object-contain select-none pointer-events-none"
    />
  );
};

/**
 * Authentic Champagne-Gold Ornamental Section Header ("Noble identification" + "5/14")
 * Matches the exact filigree scroll lines & stacked count from ref_1.jpg - ref_7.jpg!
 */
export const NobleIdentificationWingBanner: React.FC<{
  tier?: SvipTierNumber;
  tierTheme?: VipNobleTierTheme;
  crestImage?: string;
  archBannerImg?: string;
  title?: string;
  countText?: string;
  borderConfig?: VipBorderConfig;
}> = ({ title = 'Noble identification', countText = '5/14' }) => {
  return (
    <div className="w-full flex flex-col items-center justify-center select-none pt-1 pb-2">
      <div className="flex items-center justify-center gap-2.5">
        {/* Left delicate gold scroll line */}
        <svg className="w-11 h-3 shrink-0" viewBox="0 0 48 12" fill="none">
          <path d="M2 6H37" stroke="url(#nobleLineL)" strokeWidth="1.1" strokeLinecap="round" />
          <path
            d="M36 6C39 2.5 43 2.5 45 6C43 9.5 39 9.5 36 6Z"
            stroke="#E5C384"
            strokeWidth="1.1"
            fill="rgba(229,195,132,0.18)"
          />
          <circle cx="40.5" cy="6" r="1.2" fill="#FDE68A" />
          <defs>
            <linearGradient id="nobleLineL" x1="2" y1="6" x2="37" y2="6" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#E5C384" stopOpacity="0" />
              <stop offset="100%" stopColor="#E5C384" stopOpacity="0.9" />
            </linearGradient>
          </defs>
        </svg>

        <h3
          className="text-[14.5px] font-bold tracking-[0.015em] whitespace-nowrap"
          style={{
            background: 'linear-gradient(180deg, #FFF3D1 0%, #E5C384 58%, #C49A52 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
          }}
        >
          {title}
        </h3>

        {/* Right delicate gold scroll line (mirrored) */}
        <svg className="w-11 h-3 shrink-0 scale-x-[-1]" viewBox="0 0 48 12" fill="none">
          <path d="M2 6H37" stroke="url(#nobleLineR)" strokeWidth="1.1" strokeLinecap="round" />
          <path
            d="M36 6C39 2.5 43 2.5 45 6C43 9.5 39 9.5 36 6Z"
            stroke="#E5C384"
            strokeWidth="1.1"
            fill="rgba(229,195,132,0.18)"
          />
          <circle cx="40.5" cy="6" r="1.2" fill="#FDE68A" />
          <defs>
            <linearGradient id="nobleLineR" x1="2" y1="6" x2="37" y2="6" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#E5C384" stopOpacity="0" />
              <stop offset="100%" stopColor="#E5C384" stopOpacity="0.9" />
            </linearGradient>
          </defs>
        </svg>
      </div>

      {countText && (
        <span className="text-[11px] font-medium text-[#B89B67] mt-0.5 tabular-nums tracking-wide">
          {countText}
        </span>
      )}
    </div>
  );
};

// Authentic 1:1 visual graphic renderers for Noble Cards 4..14 matching Part 2 screenshots (VIP 1 - VIP 7)
const NoblePrivilegeExtraGraphic: React.FC<{
  itemId: string;
  tier: number;
  tierAssets: VipPinterestTierAsset;
  isUnlockedInTier: boolean;
}> = ({ itemId, tier, tierAssets, isUnlockedInTier }) => {
  switch (itemId) {
    case 'awesome_entrance':
      return (
        <img
          src={tierAssets.entranceImg}
          alt={`VIP ${tier} Awesome Entrance`}
          decoding="sync"
          loading="eager"
          className="w-[88%] max-h-[46px] object-contain select-none pointer-events-none"
        />
      );

    case 'gift_tassel':
      return (
        <img
          src={tierAssets.tasselImg}
          alt={`VIP ${tier} Special Gift Tassel`}
          decoding="sync"
          loading="eager"
          className="w-[88%] max-h-[52px] object-contain select-none pointer-events-none"
        />
      );

    case 'mic_effect':
      return (
        <img
          src={tierAssets.micImg}
          alt={`VIP ${tier} Microphone Effect`}
          decoding="sync"
          loading="eager"
          className="w-[68px] h-[68px] object-contain select-none pointer-events-none"
        />
      );

    case 'profile_bg':
      return (
        <img
          src={tierAssets.cardBgImg}
          alt={`VIP ${tier} Profile Card Background`}
          decoding="sync"
          loading="eager"
          className="w-[64px] h-[72px] object-contain select-none pointer-events-none"
        />
      );

    case 'rare_cars':
      return (
        <img
          src={tierAssets.rareCarImg}
          alt={`VIP ${tier} Rare Cars`}
          decoding="sync"
          loading="eager"
          className="w-[70px] h-[70px] object-contain rounded-[12px] select-none pointer-events-none"
        />
      );

    case 'nickname_streamer':
      if (tier >= 7 && tierAssets.streamerImg) {
        return (
          <img
            src={tierAssets.streamerImg}
            alt="VIP 7 Nickname Streamer"
            decoding="sync"
            loading="eager"
            className="w-[88%] max-h-[46px] object-contain select-none pointer-events-none"
          />
        );
      }
      if (tier === 6) {
        return (
          <span
            className="text-[18.5px] font-medium tracking-tight select-none pointer-events-none"
            style={{
              background: 'linear-gradient(90deg, #EA580C 0%, #FB923C 52%, #EA580C 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              filter: 'drop-shadow(0 0 8px rgba(249, 115, 22, 0.35))',
            }}
          >
            KimKim
          </span>
        );
      }
      return (
        <span className="text-[18.5px] font-medium text-[#868890] tracking-tight select-none pointer-events-none">
          KimKim
        </span>
      );

    case 'gift_floating':
      return (
        <img
          src={tierAssets.giftFloatingImg}
          alt={`VIP ${tier} Special Gift Floating`}
          decoding="sync"
          loading="eager"
          className="w-[88%] max-h-[54px] object-contain select-none pointer-events-none"
        />
      );

    case 'page_skin':
      return (
        <img
          src={tierAssets.pageSkinImg}
          alt={`VIP ${tier} Page Skin`}
          decoding="sync"
          loading="eager"
          className="w-[66px] h-[70px] object-contain rounded-[4px] select-none pointer-events-none"
        />
      );

    case 'server_announce':
      return (
        <img
          src={tierAssets.serverAnnounceImg}
          alt={`VIP ${tier} All Server Announcement`}
          decoding="sync"
          loading="eager"
          className="w-[88%] max-h-[54px] object-contain mt-2 select-none pointer-events-none"
        />
      );

    case 'regional_floating': {
      const vip7Assets = getVipTierAssets(7);
      return (
        <img
          src={vip7Assets.entranceImg}
          alt="Regional Floating Banner"
          decoding="sync"
          loading="eager"
          className={`w-[88%] max-h-[46px] object-contain select-none pointer-events-none ${
            isUnlockedInTier ? '' : 'grayscale opacity-75'
          }`}
        />
      );
    }

    case 'room_cover_frame':
    default: {
      const vip7Assets = getVipTierAssets(7);
      return (
        <div
          className={`relative w-[62px] h-[64px] rounded-[8px] border border-[#E5C384]/45 bg-[#12131A] flex items-center justify-center overflow-hidden select-none pointer-events-none ${
            isUnlockedInTier ? '' : 'grayscale opacity-70'
          }`}
        >
          <img
            src={vip7Assets.cardBgImg}
            alt="Room Cover Frame"
            decoding="sync"
            loading="eager"
            className="w-full h-full object-cover"
          />
        </div>
      );
    }
  }
};

export interface VipMobilePreviewScreenProps {
  currentTier?: SvipTierNumber;
  onSelectTier?: (tier: SvipTierNumber) => void;
  tiersConfig?: Record<
    SvipTierNumber,
    {
      crestImage: string;
      comboThemeImage?: string;
      themeAccentColor?: string;
      themeGlowRgba?: string;
      themeBgGrad?: string;
      themeBorderColor?: string;
      name?: string;
      code?: string;
      badgeEmoji?: string;
    }
  >;
  customCrests?: Record<SvipTierNumber, string>;
  assets?: VipMobileAssetItem[];
  privileges?: VipMobilePrivilegeItem[];
  customPricing?: Record<SvipTierNumber, { priceCoins: number; dailyCoinReward: number }>;
  userCoins?: number;
  onSpendCoins?: (coinsSpent: number) => void;
  obtainedTier?: number;
  forceUnlockedState?: boolean;
  onClose?: () => void;
  onOpenShopModal?: () => void;
  isEmbeddedInAdmin?: boolean;
}

const VISIBLE_VIP_TABS: readonly (1 | 2 | 3 | 4 | 5 | 6 | 7)[] = [1, 2, 3, 4, 5, 6, 7];

export const VipMobilePreviewScreen: React.FC<VipMobilePreviewScreenProps> = ({
  currentTier: controlledTier,
  onSelectTier,
  tiersConfig,
  customCrests,
  assets: propAssets,
  privileges: propPrivileges,
  customPricing,
  userCoins: propUserCoins,
  onSpendCoins,
  obtainedTier: propObtainedTier,
  forceUnlockedState,
  onClose,
  onOpenShopModal,
  isEmbeddedInAdmin = false,
}) => {
  const clampTo7 = (t?: number): 1 | 2 | 3 | 4 | 5 | 6 | 7 =>
    Math.min(7, Math.max(1, t || 1)) as 1 | 2 | 3 | 4 | 5 | 6 | 7;

  const [internalTier, setInternalTier] = useState<1 | 2 | 3 | 4 | 5 | 6 | 7>(() => {
    if (controlledTier) return clampTo7(controlledTier);
    const u = loadGlobalCurrentUser();
    if (u?.vipLevel && u.vipLevel >= 1) return clampTo7(u.vipLevel);
    return 1;
  });

  const [emissionTriggerKey, setEmissionTriggerKey] = useState<number>(1);
  const prevTierRef = useRef<number>(internalTier);

  const selectedTier: 1 | 2 | 3 | 4 | 5 | 6 | 7 = controlledTier
    ? clampTo7(controlledTier)
    : internalTier;

  const triggerParticleBurst = useCallback(() => {
    playUIClick('reward');
    setEmissionTriggerKey((k) => k + 1);
  }, []);

  useEffect(() => {
    if (controlledTier && clampTo7(controlledTier) !== internalTier) {
      setInternalTier(clampTo7(controlledTier));
    }
  }, [controlledTier, internalTier]);

  useEffect(() => {
    if (selectedTier !== prevTierRef.current) {
      if (selectedTier >= 5) {
        triggerParticleBurst();
      }
      prevTierRef.current = selectedTier;
    }
  }, [selectedTier, triggerParticleBurst]);

  const handleSelectTier = (t: 1 | 2 | 3 | 4 | 5 | 6 | 7) => {
    if (t === selectedTier && t >= 5) {
      triggerParticleBurst();
    }
    setInternalTier(t);
    if (onSelectTier) onSelectTier(t);
  };

  // Clean v3 storage keys so stale previous VIP assets never override the 1-7 reference designs
  const [reactiveTiers, setReactiveTiers] = useState<Record<number, any>>(() => {
    if (tiersConfig) return tiersConfig;
    try {
      const saved = localStorage.getItem('vip_admin_tiers_clean_v3');
      if (saved) return JSON.parse(saved);
    } catch {}
    return {};
  });

  useEffect(() => {
    if (tiersConfig) {
      setReactiveTiers(tiersConfig);
    }
  }, [tiersConfig]);

  useEffect(() => {
    const handleTiersEvent = (e: any) => {
      if (e?.detail) setReactiveTiers(e.detail);
    };
    window.addEventListener('vip_admin_tiers_updated', handleTiersEvent);
    return () => window.removeEventListener('vip_admin_tiers_updated', handleTiersEvent);
  }, []);

  const [localAssets, setLocalAssets] = useState<VipMobileAssetItem[]>(() => {
    if (propAssets && propAssets.length > 0) return propAssets;
    try {
      const saved = localStorage.getItem('vip_admin_assets_clean_v4');
      if (saved) return JSON.parse(saved);
    } catch {}
    return [];
  });

  useEffect(() => {
    if (propAssets && propAssets.length > 0) setLocalAssets(propAssets);
  }, [propAssets]);

  useEffect(() => {
    const handleAssetsEvent = (e: any) => {
      if (e?.detail) {
        setLocalAssets(e.detail);
      } else {
        try {
          const saved = localStorage.getItem('vip_admin_assets_clean_v4');
          if (saved) setLocalAssets(JSON.parse(saved));
        } catch {}
      }
    };
    window.addEventListener('vip_admin_assets_updated', handleAssetsEvent);
    return () => window.removeEventListener('vip_admin_assets_updated', handleAssetsEvent);
  }, []);

  const activeAssets = propAssets && propAssets.length > 0 ? propAssets : localAssets;

  const tierFrameAsset = useMemo(
    () => activeAssets.find((a) => a.tier === selectedTier && a.type === 'svga_frame'),
    [activeAssets, selectedTier]
  );
  const tierBubbleAsset = useMemo(
    () => activeAssets.find((a) => a.tier === selectedTier && a.type === 'chat_bubble'),
    [activeAssets, selectedTier]
  );
  const tierCarAsset = useMemo(
    () => activeAssets.find((a) => a.tier === selectedTier && a.type === 'rare_car'),
    [activeAssets, selectedTier]
  );

  const pinterestTierAssets: VipPinterestTierAsset = useMemo(
    () => getVipTierAssets(selectedTier),
    [selectedTier]
  );

  const rawHeroCrest = useMemo(() => {
    const cfg = reactiveTiers?.[selectedTier] || tiersConfig?.[selectedTier];
    if (cfg?.comboThemeImage) return cfg.comboThemeImage;
    if (customCrests?.[selectedTier]) return customCrests[selectedTier];
    return pinterestTierAssets.crestImg;
  }, [reactiveTiers, tiersConfig, customCrests, selectedTier, pinterestTierAssets]);

  const processedHeroCrest = useTransparentProcessedImage(rawHeroCrest);

  const [markedAssets, setMarkedAssets] = useState<Record<number, VipMarkedTierAssets>>(() =>
    loadAllVipMarkedAssets()
  );

  useEffect(() => {
    const handleMarkedAssetsUpdate = (e: any) => {
      setMarkedAssets(e?.detail || loadAllVipMarkedAssets());
    };
    window.addEventListener('vip_marked_assets_updated', handleMarkedAssetsUpdate);
    return () => window.removeEventListener('vip_marked_assets_updated', handleMarkedAssetsUpdate);
  }, []);

  const currentMarkedAssets: VipMarkedTierAssets = useMemo(
    () =>
      markedAssets[selectedTier] ||
      DEFAULT_VIP_MARKED_ASSETS[selectedTier] ||
      DEFAULT_VIP_MARKED_ASSETS[1],
    [markedAssets, selectedTier]
  );

  const [profileTick, setProfileTick] = useState(0);
  useEffect(() => {
    const refresh = () => setProfileTick((t) => t + 1);
    window.addEventListener('user_profile_updated', refresh);
    window.addEventListener('global_user_synced', refresh);
    return () => {
      window.removeEventListener('user_profile_updated', refresh);
      window.removeEventListener('global_user_synced', refresh);
    };
  }, []);

  const currentUser = useMemo(() => {
    void profileTick;
    return loadGlobalCurrentUser() || DEFAULT_USER_PROFILE;
  }, [profileTick]);

  const userCoins = typeof propUserCoins === 'number' ? propUserCoins : 0;

  const obtainedTier =
    forceUnlockedState !== undefined
      ? forceUnlockedState
        ? selectedTier
        : 0
      : typeof propObtainedTier === 'number'
      ? propObtainedTier
      : typeof currentUser.vipLevel === 'number'
      ? Math.min(7, currentUser.vipLevel)
      : 0;

  const isTierUnlocked = forceUnlockedState ?? obtainedTier >= selectedTier;
  const isCurrentTierFrameEquipped =
    isTierUnlocked &&
    (currentUser.equippedFrame === `vip_frame_${selectedTier}` ||
      currentUser.frameStyle === `vip_frame_${selectedTier}`);

  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const triggerToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2800);
  };

  const [showRulesModal, setShowRulesModal] = useState<boolean>(false);
  const [selectedDetailModal, setSelectedDetailModal] = useState<{
    title: string;
    desc: string;
    badge: string;
  } | null>(null);

  const tierTheme = VIP_NOBLE_TIER_THEMES[selectedTier] || VIP_NOBLE_TIER_THEMES[1];
  const targetCoins = customPricing?.[selectedTier]?.priceCoins || pinterestTierAssets.targetCoins;

  const exclusiveUnlockedCount = useMemo(() => {
    return EXCLUSIVE_13_PRIVILEGE_ITEMS.filter((it) => {
      if (propPrivileges && propPrivileges.length > 0) {
        const found = propPrivileges.find((p) => p.key === it.id || p.key === it.key);
        if (found?.enabledByTier?.[selectedTier] !== undefined) {
          return found.enabledByTier[selectedTier];
        }
      }
      return selectedTier >= it.minTier;
    }).length;
  }, [propPrivileges, selectedTier]);

  const handleBuyOrEquip = () => {
    playUIClick('reward');
    const frameCfg = VIP_TIER_FRAME_CONFIGS[selectedTier];
    const existing = loadGlobalCurrentUser() || currentUser;

    if (isTierUnlocked) {
      const nextBp = {
        ...(existing.equippedBackpackItems || DEFAULT_USER_PROFILE.equippedBackpackItems!),
        frame: frameCfg.backpackId,
        bubble: pinterestTierAssets.bubbleImg,
      };

      syncGlobalCurrentUser(
        {
          ...existing,
          vipLevel: Math.max(obtainedTier, selectedTier),
          frameStyle: frameCfg.frameStyle,
          equippedFrame: frameCfg.frameStyle,
          customFrameUrl: null,
          equippedBackpackItems: nextBp,
        },
        true
      );

      syncVipTierToLocalStorage(selectedTier);
      backpackState.useItem('frame', frameCfg.backpackId);
      setProfileTick((t) => t + 1);
      triggerToast(`Equipped VIP ${selectedTier} Frame, Title & Chat Bubble`);
      return;
    }

    if (userCoins < targetCoins) {
      if (onOpenShopModal) {
        triggerToast(
          `Need ${(targetCoins - userCoins).toLocaleString()} more coins for VIP ${selectedTier}`
        );
      } else {
        triggerToast(
          `Insufficient coins (${userCoins.toLocaleString()} / ${targetCoins.toLocaleString()})`
        );
      }
      return;
    }

    onSpendCoins?.(targetCoins);

    const nextBp = {
      ...(existing.equippedBackpackItems || DEFAULT_USER_PROFILE.equippedBackpackItems!),
      frame: frameCfg.backpackId,
      bubble: pinterestTierAssets.bubbleImg,
    };

    syncGlobalCurrentUser(
      {
        ...existing,
        vipLevel: Math.max(obtainedTier, selectedTier),
        frameStyle: frameCfg.frameStyle,
        equippedFrame: frameCfg.frameStyle,
        customFrameUrl: null,
        equippedBackpackItems: nextBp,
      },
      true
    );

    syncVipTierToLocalStorage(selectedTier);
    backpackState.useItem('frame', frameCfg.backpackId);
    setProfileTick((t) => t + 1);
    triggerToast(`Unlocked & Equipped VIP ${selectedTier}!`);
  };

  // Resolve exact display graphics for the first 3 Noble Identification cards
  const resolvedTitleImg = pinterestTierAssets.titleBadgeImg;
  const resolvedFrameImg =
    tierFrameAsset?.url && !tierFrameAsset.url.includes('vip_crest_')
      ? resolveAssetUrl(tierFrameAsset.url)
      : pinterestTierAssets.frameImg;
  const resolvedBubbleImg =
    currentMarkedAssets.chatBubbleUrl ||
    (tierBubbleAsset?.url && !tierBubbleAsset.url.includes('vip_crest_')
      ? resolveAssetUrl(tierBubbleAsset.url)
      : pinterestTierAssets.bubbleImg);

  const mobileScreenContent = (
    <div
      className={`bg-[#0A0B0F] text-white flex flex-col font-sans select-none overflow-hidden relative ${
        isEmbeddedInAdmin
          ? 'w-full h-full'
          : 'app-viewport-shell shadow-2xl border border-white/10'
      }`}
      onClick={(e) => e.stopPropagation()}
    >
      {/* Toast Notification */}
      {toastMsg && (
        <div className="absolute top-14 left-1/2 -translate-x-1/2 z-[110] px-4 py-1.5 rounded-full bg-[#181922]/95 border border-[#E5C384]/60 text-[#FDE68A] text-xs font-bold shadow-2xl whitespace-nowrap">
          {toastMsg}
        </div>
      )}

      {/* Rules Modal (? icon in top-right) */}
      {showRulesModal && (
        <div
          className="absolute inset-0 z-[120] bg-black/80 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn"
          onClick={() => setShowRulesModal(false)}
        >
          <div
            className="w-full max-w-xs bg-[#14151C] border border-[#E5C384]/45 rounded-2xl p-4 shadow-2xl text-left"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-2.5 mb-3">
              <h3 className="text-sm font-bold text-[#FDE68A]">VIP Noble Rules</h3>
              <button
                type="button"
                onClick={() => setShowRulesModal(false)}
                className="w-6 h-6 flex items-center justify-center text-slate-400 hover:text-white cursor-pointer"
              >
                ✕
              </button>
            </div>
            <div className="space-y-2.5 text-[11.5px] text-slate-300 leading-relaxed">
              <p>
                <strong className="text-[#E5C384]">1. VIP Levels (VIP 1 – VIP 7):</strong> Each VIP
                level is valid for 30 days and immediately unlocks its exclusive VIP Title, Winged
                Avatar Frame, and Noble Chat Bubble.
              </p>
              <p>
                <strong className="text-[#E5C384]">2. 30-Day Sign-in Coins:</strong> Signing in daily
                grants up to {pinterestTierAssets.extraSigninCoins.toLocaleString()} extra coins on{' '}
                {pinterestTierAssets.code}.
              </p>
              <p>
                <strong className="text-[#E5C384]">3. Experience Acceleration:</strong> Higher VIP
                levels accelerate daily user EXP from 5% up to 20%.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowRulesModal(false)}
              className="mt-4 w-full py-2 rounded-full font-bold text-xs text-[#2B1803] cursor-pointer"
              style={{
                background: 'linear-gradient(180deg, #FDE6A8 0%, #DFA94E 100%)',
              }}
            >
              OK
            </button>
          </div>
        </div>
      )}

      {/* Privilege Detail Quick Sheet */}
      {selectedDetailModal && (
        <div
          className="absolute inset-0 z-[120] bg-black/75 backdrop-blur-xs flex items-center justify-center p-5 animate-fadeIn"
          onClick={() => setSelectedDetailModal(null)}
        >
          <div
            className="w-full max-w-[290px] bg-[#15161E] border border-[#E5C384]/45 rounded-2xl p-4 text-center shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="text-xs font-semibold text-[#E5C384] tracking-wide">
              {selectedDetailModal.badge}
            </div>
            <h4 className="text-sm font-bold text-white mt-1">{selectedDetailModal.title}</h4>
            <p className="text-xs text-slate-300 mt-2 leading-relaxed">
              {selectedDetailModal.desc}
            </p>
            <button
              type="button"
              onClick={() => setSelectedDetailModal(null)}
              className="mt-3.5 px-6 py-1.5 rounded-full text-xs font-bold text-[#2B1803] cursor-pointer"
              style={{
                background: 'linear-gradient(180deg, #FDE6A8 0%, #DFA94E 100%)',
              }}
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Subtle Ambient Particle Aura for VIP 5 - VIP 7 */}
      {selectedTier >= 5 && (
        <VipParticleEmissionEffect
          tier={selectedTier}
          triggerKey={emissionTriggerKey}
          onReplay={triggerParticleBurst}
        />
      )}

      {/* ================= 1. TOP BAR (`<` | `VIP` | `?`) + `VIP 1`..`VIP 7` TAB BAR ================= */}
      <header className="relative z-30 shrink-0 bg-transparent pt-[max(6px,env(safe-area-inset-top))]">
        <div className="h-10 px-3.5 flex items-center justify-between">
          {onClose ? (
            <button
              type="button"
              onClick={() => {
                playUIClick('nav');
                onClose();
              }}
              aria-label="Back"
              className="w-8 h-8 -ml-1 flex items-center justify-center text-white active:scale-90 transition-transform cursor-pointer"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none">
                <path
                  d="M15 5L8 12L15 19"
                  stroke="#FFFFFF"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          ) : (
            <div className="w-8" />
          )}

          <h1 className="text-[16.5px] font-bold text-white tracking-wide">VIP</h1>

          <button
            type="button"
            onClick={() => {
              playUIClick('nav');
              setShowRulesModal(true);
            }}
            aria-label="VIP Rules"
            className="w-8 h-8 -mr-1 flex items-center justify-center active:scale-90 transition-transform cursor-pointer"
          >
            <span className="w-[19px] h-[19px] rounded-full border-[1.6px] border-white/90 flex items-center justify-center text-[11.5px] font-bold text-white leading-none">
              ?
            </span>
          </button>
        </div>

        {/* Horizontal VIP 1 to VIP 7 Tabs (Exact clean text + gold active underline from ref_1..7) */}
        <div className="grid grid-cols-7 items-center px-2 pt-0.5 pb-1">
          {VISIBLE_VIP_TABS.map((t) => {
            const isSelected = selectedTier === t;
            const tabLabel = isSelected ? `VIP ${t}` : `VIP${t}`;

            return (
              <button
                key={t}
                type="button"
                onClick={() => {
                  playUIClick('nav');
                  handleSelectTier(t);
                }}
                className="relative py-1.5 flex flex-col items-center justify-center cursor-pointer focus:outline-none transition-transform active:scale-95"
              >
                <span
                  className={
                    isSelected
                      ? 'text-[13px] font-extrabold tracking-tight leading-none'
                      : 'text-[12px] font-medium text-[#9CA3AF] hover:text-white/85 leading-none'
                  }
                  style={
                    isSelected
                      ? {
                          background:
                            'linear-gradient(180deg, #FFF7D6 0%, #F3C677 55%, #D49A3A 100%)',
                          WebkitBackgroundClip: 'text',
                          WebkitTextFillColor: 'transparent',
                        }
                      : undefined
                  }
                >
                  {tabLabel}
                </span>

                {/* Active Gold Underline Indicator */}
                <span
                  className={`mt-1.5 h-[2.5px] rounded-full transition-all duration-200 ${
                    isSelected ? 'w-5 opacity-100' : 'w-0 opacity-0'
                  }`}
                  style={{
                    background: 'linear-gradient(90deg, #FDE68A 0%, #F59E0B 50%, #FDE68A 100%)',
                    boxShadow: '0 0 8px rgba(245, 158, 11, 0.85)',
                  }}
                />
              </button>
            );
          })}
        </div>
      </header>

      {/* ================= SCROLLABLE BODY: STAGE + CREST + WINGED ARCH NOBLE CONTAINER ================= */}
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-y-contain overflow-x-hidden pb-[calc(104px+env(safe-area-inset-bottom))] relative z-10 no-scrollbar">
        <style>{`
          @keyframes vipCrestGentleFloat {
            0%, 100% { transform: translateY(0px); }
            50% { transform: translateY(-4px); }
          }
          .animate-vip-crest-float {
            animation: vipCrestGentleFloat 3.6s ease-in-out infinite;
          }
          @media (prefers-reduced-motion: reduce) {
            .animate-vip-crest-float { animation: none; }
          }
        `}</style>

        {/* ================= 2. THEATRICAL V-BEAM STAGE SPOTLIGHT & HERO ANIMAL CREST ================= */}
        <section className="relative w-full pt-2 pb-1 flex flex-col items-center justify-center overflow-hidden">
          {/* Top Conical Stage Spotlight Glow (shifts subtly toward active tab + centers behind crest) */}
          <div
            className="absolute inset-x-0 -top-6 h-[270px] pointer-events-none transition-all duration-300"
            style={{
              background: `radial-gradient(ellipse 58% 68% at 50% 6%, ${tierTheme.spotTopRgba} 0%, rgba(10,11,15,0) 76%)`,
            }}
          />

          {/* Authentic Metallic Diagonal V-Stage Beams (`\` and `/`) + Stardust Motes matching ref_1..7 */}
          <svg
            viewBox="0 0 390 250"
            className="absolute inset-x-0 top-0 w-full h-[245px] pointer-events-none select-none"
            preserveAspectRatio="none"
          >
            <defs>
              <linearGradient id={`vBeamLeft-${selectedTier}`} x1="0%" y1="0%" x2="85%" y2="100%">
                <stop offset="0%" stopColor={tierTheme.beamCoreHex} stopOpacity="0.58" />
                <stop offset="55%" stopColor={tierTheme.primary} stopOpacity="0.22" />
                <stop offset="100%" stopColor={tierTheme.primary} stopOpacity="0" />
              </linearGradient>
              <linearGradient id={`vBeamRight-${selectedTier}`} x1="100%" y1="0%" x2="15%" y2="100%">
                <stop offset="0%" stopColor={tierTheme.beamCoreHex} stopOpacity="0.58" />
                <stop offset="55%" stopColor={tierTheme.primary} stopOpacity="0.22" />
                <stop offset="100%" stopColor={tierTheme.primary} stopOpacity="0" />
              </linearGradient>
              <linearGradient id={`vLineLeft-${selectedTier}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.65" />
                <stop offset="45%" stopColor={tierTheme.beamCoreHex} stopOpacity="0.45" />
                <stop offset="100%" stopColor={tierTheme.primary} stopOpacity="0" />
              </linearGradient>
              <linearGradient id={`vLineRight-${selectedTier}`} x1="100%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.65" />
                <stop offset="45%" stopColor={tierTheme.beamCoreHex} stopOpacity="0.45" />
                <stop offset="100%" stopColor={tierTheme.primary} stopOpacity="0" />
              </linearGradient>
            </defs>

            {/* Left Soft Volumetric Light Wedge */}
            <polygon
              points="-18,32 8,16 172,195 142,208"
              fill={`url(#vBeamLeft-${selectedTier})`}
            />
            {/* Right Soft Volumetric Light Wedge */}
            <polygon
              points="408,32 382,16 218,195 248,208"
              fill={`url(#vBeamRight-${selectedTier})`}
            />

            {/* Crisp Diagonal Stage Light Filaments */}
            <line
              x1="-8"
              y1="30"
              x2="156"
              y2="196"
              stroke={`url(#vLineLeft-${selectedTier})`}
              strokeWidth="1.5"
            />
            <line
              x1="4"
              y1="62"
              x2="138"
              y2="198"
              stroke={`url(#vLineLeft-${selectedTier})`}
              strokeWidth="0.9"
              opacity="0.7"
            />
            <line
              x1="398"
              y1="30"
              x2="234"
              y2="196"
              stroke={`url(#vLineRight-${selectedTier})`}
              strokeWidth="1.5"
            />
            <line
              x1="386"
              y1="62"
              x2="252"
              y2="198"
              stroke={`url(#vLineRight-${selectedTier})`}
              strokeWidth="0.9"
              opacity="0.7"
            />

            {/* Subtle Ambient Stage Stardust Dots */}
            <circle cx="54" cy="48" r="1.2" fill="#FFFFFF" opacity="0.45" />
            <circle cx="88" cy="30" r="1" fill={tierTheme.beamCoreHex} opacity="0.55" />
            <circle cx="334" cy="52" r="1.2" fill="#FFFFFF" opacity="0.45" />
            <circle cx="298" cy="28" r="1" fill={tierTheme.beamCoreHex} opacity="0.55" />
            <circle cx="38" cy="118" r="1.1" fill={tierTheme.beamCoreHex} opacity="0.4" />
            <circle cx="352" cy="116" r="1.1" fill={tierTheme.beamCoreHex} opacity="0.4" />
          </svg>

          {/* Centered Floating 3D Hero Animal Crest (vip_crest_1..7) */}
          <div className="relative z-20 w-[216px] h-[212px] flex items-center justify-center animate-vip-crest-float">
            <img
              src={processedHeroCrest || pinterestTierAssets.crestImg}
              alt={pinterestTierAssets.mascotName}
              decoding="sync"
              loading="eager"
              onClick={() => {
                if (selectedTier >= 5) triggerParticleBurst();
              }}
              className={`w-full h-full object-contain select-none ${
                selectedTier >= 5 ? 'cursor-pointer active:scale-95 transition-transform' : ''
              }`}
              style={{
                filter: `drop-shadow(0 8px 20px ${tierTheme.glowRgba})`,
              }}
            />
          </div>
        </section>

        {/* ================= 3. WINGED ARCH & SIDE-BORDERED NOBLE IDENTIFICATION CONTAINER ================= */}
        <section className="relative w-full -mt-3 pt-1">
          {/* Top Full-Width Sculpted Winged Arch Header (Extracted 1:1 per tier from ref_1..7) */}
          <div className="relative w-full pointer-events-none select-none z-20">
            <img
              src={
                currentMarkedAssets.archFrameUrl ||
                pinterestTierAssets.archBannerImg
              }
              alt={`VIP ${selectedTier} Winged Arch`}
              decoding="sync"
              loading="eager"
              className="w-full h-auto block object-contain"
            />
          </div>

          {/* Main Dark Noble Body Framed by Left & Right Sculpted Side Rails */}
          <div className="relative w-full bg-[#0E0F14] -mt-[46px] pt-[18px] pb-6 px-3.5 z-10">
            {/* Left Sculpted Vertical Side Border Rail */}
            <img
              src={pinterestTierAssets.sideRailImg}
              alt=""
              aria-hidden="true"
              decoding="sync"
              loading="eager"
              className="absolute left-0 top-[26px] bottom-0 w-[14px] h-[calc(100%-26px)] object-fill pointer-events-none select-none z-20 opacity-95"
            />
            {/* Right Sculpted Vertical Side Border Rail (Mirrored) */}
            <img
              src={pinterestTierAssets.sideRailImg}
              alt=""
              aria-hidden="true"
              decoding="sync"
              loading="eager"
              className="absolute right-0 top-[26px] bottom-0 w-[14px] h-[calc(100%-26px)] object-fill scale-x-[-1] pointer-events-none select-none z-20 opacity-95"
            />

            {/* "Noble identification" + Exact Tier Count (5/14, 6/14, 7/14, 7/14, 8/14, 9/14, 14/14) */}
            <div className="relative z-30">
              <NobleIdentificationWingBanner
                tier={selectedTier}
                tierTheme={tierTheme}
                title="Noble identification"
                countText={`${pinterestTierAssets.nobleUnlockedCount}/14`}
              />
            </div>

            {/* 3-Column Noble Identification Cards Grid (14 Items; Matches Part 1 + Part 2 1:1!) */}
            <div className="relative z-30 grid grid-cols-3 gap-2.5 px-1 mt-1">
              {NOBLE_14_IDENTIFICATION_ITEMS.map((item, idx) => {
                const isAvailableInTier = idx < pinterestTierAssets.nobleUnlockedCount;

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      playUIClick('nav');
                      setSelectedDetailModal({
                        title: item.title.replace('...', ''),
                        desc: item.desc,
                        badge: isAvailableInTier
                          ? `Included in VIP ${selectedTier}`
                          : `Unlocks at VIP ${item.minTier}`,
                      });
                    }}
                    className="relative rounded-[12px] border border-white/[0.055] px-1.5 pt-3 pb-2.5 min-h-[138px] flex flex-col items-center justify-between text-center transition-transform active:scale-95 cursor-pointer focus:outline-none"
                    style={{
                      background: 'linear-gradient(155deg, #1E1F26 0%, #14151B 100%)',
                    }}
                  >
                    {/* Top-Right Upward-Arrow Badge on Card 12 ("All server announcement") matching Part 2 screenshots */}
                    {item.id === 'server_announce' && (
                      <span
                        className="absolute top-2 right-2 w-[17px] h-[17px] rounded-full flex items-center justify-center border pointer-events-none"
                        style={
                          isAvailableInTier
                            ? {
                                background: 'linear-gradient(180deg, #DC2626 0%, #991B1B 100%)',
                                borderColor: '#FBBF24',
                              }
                            : {
                                background: '#585A62',
                                borderColor: '#8B8D96',
                              }
                        }
                      >
                        <svg className="w-2.5 h-2.5" viewBox="0 0 12 12" fill="none">
                          <path
                            d="M6 2L10 6.2H7.5V10H4.5V6.2H2L6 2Z"
                            fill={isAvailableInTier ? '#FDE68A' : '#D4D6DC'}
                          />
                        </svg>
                      </span>
                    )}

                    {/* Card Artwork Well */}
                    <div className="w-full h-[76px] flex items-center justify-center overflow-visible">
                      {item.id === 'title' ? (
                        <img
                          src={resolvedTitleImg}
                          alt={`VIP ${selectedTier} Title`}
                          decoding="sync"
                          loading="eager"
                          className="max-h-[42px] max-w-[92%] object-contain select-none pointer-events-none"
                        />
                      ) : item.id === 'frame' ? (
                        <img
                          src={resolvedFrameImg}
                          alt={`VIP ${selectedTier} Exclusive Avatar Frame`}
                          decoding="sync"
                          loading="eager"
                          className="w-[72px] h-[72px] object-contain select-none pointer-events-none"
                        />
                      ) : item.id === 'bubble' ? (
                        <img
                          src={resolvedBubbleImg}
                          alt={`VIP ${selectedTier} Chat Bubble`}
                          decoding="sync"
                          loading="eager"
                          className="w-[70px] h-[58px] object-contain select-none pointer-events-none"
                        />
                      ) : (
                        <NoblePrivilegeExtraGraphic
                          itemId={item.id}
                          tier={selectedTier}
                          tierAssets={pinterestTierAssets}
                          isUnlockedInTier={isAvailableInTier}
                        />
                      )}
                    </div>

                    {/* Privilege Label: Warm Champagne-Gold when unlocked, Muted Slate-Gray when locked */}
                    {item.twoLineTitle ? (
                      <div
                        className={`text-[11px] font-medium leading-[1.22] mt-1 ${
                          isAvailableInTier ? 'text-[#DFC088]' : 'text-[#6C6E76]'
                        }`}
                      >
                        <div>{item.twoLineTitle[0]}</div>
                        <div>{item.twoLineTitle[1]}</div>
                      </div>
                    ) : (
                      <div
                        className={`text-[11px] font-medium leading-[1.25] mt-1 line-clamp-2 ${
                          isAvailableInTier ? 'text-[#DFC088]' : 'text-[#6C6E76]'
                        }`}
                      >
                        {item.title}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            {/* ================= 4. EXCLUSIVE PRIVILEGES SECTION (13 ITEMS ON SCROLL) ================= */}
            <div className="relative z-30 mt-6">
              <NobleIdentificationWingBanner
                tier={selectedTier}
                tierTheme={tierTheme}
                title="Exclusive privileges"
                countText={`${exclusiveUnlockedCount}/13`}
              />

              <div className="grid grid-cols-3 gap-2.5 px-1.5 mt-1">
                {EXCLUSIVE_13_PRIVILEGE_ITEMS.map((priv) => {
                  const isAvailable = selectedTier >= priv.minTier;
                  return (
                    <button
                      key={priv.id}
                      type="button"
                      onClick={() => {
                        playUIClick('nav');
                        setSelectedDetailModal({
                          title: priv.title.replace('...', ''),
                          desc: priv.desc,
                          badge: isAvailable
                            ? `Included in VIP ${selectedTier}`
                            : `Unlocks at VIP ${priv.minTier}`,
                        });
                      }}
                      className="rounded-[12px] border border-white/[0.055] px-2 pt-3 pb-2.5 min-h-[112px] flex flex-col items-center justify-between text-center transition-transform active:scale-95 cursor-pointer focus:outline-none"
                      style={{
                        background: 'linear-gradient(155deg, #1E1F26 0%, #14151B 100%)',
                      }}
                    >
                      <div
                        className={`w-11 h-11 rounded-full flex items-center justify-center text-xl border ${
                          isAvailable ? '' : 'grayscale opacity-55'
                        }`}
                        style={{
                          background:
                            'radial-gradient(circle at 50% 35%, rgba(229,195,132,0.22) 0%, rgba(22,23,30,0.95) 100%)',
                          borderColor: 'rgba(229, 195, 132, 0.38)',
                        }}
                      >
                        <span>{priv.icon}</span>
                      </div>
                      <div
                        className={`text-[11px] font-medium leading-[1.25] mt-1.5 line-clamp-2 ${
                          isAvailable ? 'text-[#DFC088]' : 'text-[#6C6E76]'
                        }`}
                      >
                        {priv.title}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* ================= 5. STICKY GOLD EXTRA-COINS BANNER + BOTTOM PURCHASE/EQUIP BAR ================= */}
      <footer className="absolute bottom-0 left-0 right-0 z-40 flex flex-col shadow-[0_-8px_24px_rgba(0,0,0,0.75)]">
        {/* Top Translucent Frosted Gold Extra Sign-in Coins Banner (Matches Part 2 1:1) */}
        {!isTierUnlocked && (
          <div
            className="w-full px-3.5 py-1.5 text-[11px] leading-[1.35] text-[#F3D899] font-medium text-center backdrop-blur-[6px]"
            style={{
              background:
                'linear-gradient(90deg, rgba(64, 52, 32, 0.78) 0%, rgba(132, 106, 60, 0.88) 50%, rgba(64, 52, 32, 0.78) 100%)',
            }}
          >
            <span>
              VIP {selectedTier} can get a total of extra {pinterestTierAssets.extraSigninCoins} coins
              by signing in for 30 days
            </span>
            {pinterestTierAssets.expAccelPercent > 0 && (
              <span>
                {' '}
                , Enjoy {pinterestTierAssets.expAccelPercent}%Exp user experience acceleration every
                day.
              </span>
            )}
          </div>
        )}

        {/* Bottom Dark Purchase / Status Bar (`#14151B`) */}
        <div className="w-full bg-[#14151B] border-t border-white/[0.06] px-4 py-2.5 pb-[max(10px,env(safe-area-inset-bottom))] flex items-center justify-between gap-3">
          {isTierUnlocked ? (
            <>
              {/* Unlocked Status (Exact 4-line layout matching part2_2.jpg!) */}
              <div className="min-w-0 flex-1 leading-[1.32]">
                <div className="text-[#E8C67A] text-[12px] font-medium truncate">
                  Accumulatively obtained:
                </div>
                <div className="text-[#E8C67A] text-[12px] font-medium truncate">
                  {pinterestTierAssets.extraSigninCoins} coins
                </div>
                <div className="text-[#D4D6DC] text-[10.5px] mt-0.5 truncate">
                  Exp.Experience {pinterestTierAssets.expAccelPercent || 5}% is accelerating
                </div>
                <div className="text-[#2DD4BF] text-[10.5px] truncate">
                  12/03/2026 13:28 expires
                </div>
              </div>

              <button
                type="button"
                onClick={handleBuyOrEquip}
                className="px-4 py-2 rounded-full text-[12.5px] font-bold shrink-0 active:scale-95 transition-transform cursor-pointer"
                style={{
                  background: isCurrentTierFrameEquipped
                    ? 'linear-gradient(180deg, #34D399 0%, #059669 100%)'
                    : 'linear-gradient(180deg, #FDE6A8 0%, #DFA94E 100%)',
                  color: isCurrentTierFrameEquipped ? '#FFFFFF' : '#2B1803',
                }}
              >
                {isCurrentTierFrameEquipped ? 'Equipped ✓' : `Equip VIP ${selectedTier}`}
              </button>
            </>
          ) : (
            <>
              {/* Locked Price Label (`$15/30 days` .. `$5000/30 days`) */}
              <div className="min-w-0 flex flex-col">
                <span className="text-[15.5px] font-bold text-white tracking-tight leading-tight">
                  {pinterestTierAssets.priceLabelUsd}
                </span>
              </div>

              {/* Right Button: Gold `Buy Now` if affordable, else authentic `#808287` `Can't buy` pill */}
              {userCoins >= targetCoins ? (
                <button
                  type="button"
                  onClick={handleBuyOrEquip}
                  className="px-6 py-2 rounded-full text-[13.5px] font-bold text-[#2B1803] shrink-0 active:scale-95 transition-transform cursor-pointer shadow-md"
                  style={{
                    background: 'linear-gradient(180deg, #FDE6A8 0%, #DFA94E 100%)',
                  }}
                >
                  Buy Now
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleBuyOrEquip}
                  className="px-5 py-2 rounded-full bg-[#808287] text-[#E5E7EB] text-[13.5px] font-semibold shrink-0 active:scale-95 transition-transform cursor-pointer"
                >
                  Can&apos;t buy
                </button>
              )}
            </>
          )}
        </div>
      </footer>
    </div>
  );

  if (isEmbeddedInAdmin) {
    return mobileScreenContent;
  }

  return (
    <div
      className="fixed inset-0 z-[80] bg-black/80 backdrop-blur-[2px] flex items-center justify-center p-0 select-none animate-fadeIn"
      onClick={onClose}
    >
      {mobileScreenContent}
    </div>
  );
};
