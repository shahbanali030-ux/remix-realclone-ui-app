/**
 * Unified VIP 1–7 Tier Mapping & Asset Engine
 * Provides 100% 1:1 asset binding for VIP 1 through VIP 7 (Part 1 + Part 2):
 * - 3D Hero Animal Crests (vip_crest_1..7)
 * - Winged Arch Header Banners (vip_arch_wings_banner_1..7)
 * - Sculpted Side Border Rails (vip_side_rail_1..7)
 * - Noble VIP Title Plaques (vip_title_1..7)
 * - Transparent Circular Avatar Frames (vip_frame_1..7)
 * - Ornate Chat Bubbles (vip_bubble_1..7)
 * - Awesome Entrance Banners (vip_entrance_1..7)
 * - Special Gift Tassels (vip_tassel_1..7)
 * - Microphone Effects (vip_mic_1_locked, vip_mic_2..7)
 * - Profile Card Backgrounds (vip_card_bg_locked, vip_card_bg_3..7)
 * - Rare Cars / Mounts (vip_rare_car_locked, vip_rare_car_5..7)
 * - Nickname Streamer (vip_streamer_7)
 * - Special Gift Floating, Page Skin & All Server Announcement (locked + VIP 7)
 */

import { resolveAssetUrl } from './assetRegistry';

export interface VipPinterestTierAsset {
  tier: number; // 1 to 7 (8 aliased to 7 for legacy safety)
  code: string; // 'VIP 1' to 'VIP 7'
  title: string;
  mascotName: string;
  crestImg: string;
  frameImg: string;
  bubbleImg: string;
  titleBadgeImg: string;
  archBannerImg: string;
  sideRailImg: string;
  entranceImg: string;
  tasselImg: string;
  micImg: string;
  cardBgImg: string;
  rareCarImg: string;
  streamerImg: string;
  giftFloatingImg: string;
  pageSkinImg: string;
  serverAnnounceImg: string;
  mountImg: string;
  accentColor: string;
  secondaryGold: string;
  glowRgba: string;
  bgGrad: string;
  borderGold: string;
  targetCoins: number;
  priceLabelUsd: string;
  extraSigninCoins: number;
  expAccelPercent: number;
  nobleUnlockedCount: number;
}

export const VIP_PINTEREST_TIER_ASSETS: Record<number, VipPinterestTierAsset> = {
  1: {
    tier: 1,
    code: 'VIP 1',
    title: 'Silver Frost Pegasus',
    mascotName: 'Crowned Ice-Cyan Pegasus',
    crestImg: resolveAssetUrl('/src/assets/vip_system/vip_crest_1.png'),
    frameImg: resolveAssetUrl('/src/assets/vip_system/vip_frame_1.png'),
    bubbleImg: resolveAssetUrl('/src/assets/vip_system/vip_bubble_1.png'),
    titleBadgeImg: resolveAssetUrl('/src/assets/vip_system/vip_title_1.png'),
    archBannerImg: resolveAssetUrl('/src/assets/vip_system/vip_arch_wings_banner_1.png'),
    sideRailImg: resolveAssetUrl('/src/assets/vip_system/vip_side_rail_1.png'),
    entranceImg: resolveAssetUrl('/src/assets/vip_system/vip_entrance_1.png'),
    tasselImg: resolveAssetUrl('/src/assets/vip_system/vip_tassel_1.png'),
    micImg: resolveAssetUrl('/src/assets/vip_system/vip_mic_1_locked.png'),
    cardBgImg: resolveAssetUrl('/src/assets/vip_system/vip_card_bg_locked.png'),
    rareCarImg: resolveAssetUrl('/src/assets/vip_system/vip_rare_car_locked.png'),
    streamerImg: '',
    giftFloatingImg: resolveAssetUrl('/src/assets/vip_system/vip_gift_floating_locked.png'),
    pageSkinImg: resolveAssetUrl('/src/assets/vip_system/vip_page_skin_locked.png'),
    serverAnnounceImg: resolveAssetUrl('/src/assets/vip_system/vip_server_announce_locked.png'),
    mountImg: resolveAssetUrl('/src/assets/vip_system/vip_rare_car_5.png'),
    accentColor: '#38BDF8',
    secondaryGold: '#E5C384',
    glowRgba: 'rgba(56, 189, 248, 0.55)',
    bgGrad: 'linear-gradient(180deg, #0D2D3A 0%, #0A131A 52%, #0A0B0F 100%)',
    borderGold: '#7DD3FC',
    targetCoins: 150000,
    priceLabelUsd: '$15/30 days',
    extraSigninCoins: 972000,
    expAccelPercent: 0,
    nobleUnlockedCount: 5,
  },
  2: {
    tier: 2,
    code: 'VIP 2',
    title: 'Silver-Gold Crowned Wolf',
    mascotName: 'Crowned Silver-Gold Wolf',
    crestImg: resolveAssetUrl('/src/assets/vip_system/vip_crest_2.png'),
    frameImg: resolveAssetUrl('/src/assets/vip_system/vip_frame_2.png'),
    bubbleImg: resolveAssetUrl('/src/assets/vip_system/vip_bubble_2.png'),
    titleBadgeImg: resolveAssetUrl('/src/assets/vip_system/vip_title_2.png'),
    archBannerImg: resolveAssetUrl('/src/assets/vip_system/vip_arch_wings_banner_2.png'),
    sideRailImg: resolveAssetUrl('/src/assets/vip_system/vip_side_rail_2.png'),
    entranceImg: resolveAssetUrl('/src/assets/vip_system/vip_entrance_2.png'),
    tasselImg: resolveAssetUrl('/src/assets/vip_system/vip_tassel_2.png'),
    micImg: resolveAssetUrl('/src/assets/vip_system/vip_mic_2.png'),
    cardBgImg: resolveAssetUrl('/src/assets/vip_system/vip_card_bg_locked.png'),
    rareCarImg: resolveAssetUrl('/src/assets/vip_system/vip_rare_car_locked.png'),
    streamerImg: '',
    giftFloatingImg: resolveAssetUrl('/src/assets/vip_system/vip_gift_floating_locked.png'),
    pageSkinImg: resolveAssetUrl('/src/assets/vip_system/vip_page_skin_locked.png'),
    serverAnnounceImg: resolveAssetUrl('/src/assets/vip_system/vip_server_announce_locked.png'),
    mountImg: resolveAssetUrl('/src/assets/vip_system/vip_rare_car_5.png'),
    accentColor: '#F59E0B',
    secondaryGold: '#E5C384',
    glowRgba: 'rgba(245, 158, 11, 0.55)',
    bgGrad: 'linear-gradient(180deg, #2D200E 0%, #15110B 52%, #0A0B0F 100%)',
    borderGold: '#FDE047',
    targetCoins: 300000,
    priceLabelUsd: '$30/30 days',
    extraSigninCoins: 1836000,
    expAccelPercent: 5,
    nobleUnlockedCount: 6,
  },
  3: {
    tier: 3,
    code: 'VIP 3',
    title: 'Emerald-Gold Crowned Tiger',
    mascotName: 'Emerald & Gold Tiger',
    crestImg: resolveAssetUrl('/src/assets/vip_system/vip_crest_3.png'),
    frameImg: resolveAssetUrl('/src/assets/vip_system/vip_frame_3.png'),
    bubbleImg: resolveAssetUrl('/src/assets/vip_system/vip_bubble_3.png'),
    titleBadgeImg: resolveAssetUrl('/src/assets/vip_system/vip_title_3.png'),
    archBannerImg: resolveAssetUrl('/src/assets/vip_system/vip_arch_wings_banner_3.png'),
    sideRailImg: resolveAssetUrl('/src/assets/vip_system/vip_side_rail_3.png'),
    entranceImg: resolveAssetUrl('/src/assets/vip_system/vip_entrance_3.png'),
    tasselImg: resolveAssetUrl('/src/assets/vip_system/vip_tassel_3.png'),
    micImg: resolveAssetUrl('/src/assets/vip_system/vip_mic_3.png'),
    cardBgImg: resolveAssetUrl('/src/assets/vip_system/vip_card_bg_3.png'),
    rareCarImg: resolveAssetUrl('/src/assets/vip_system/vip_rare_car_locked.png'),
    streamerImg: '',
    giftFloatingImg: resolveAssetUrl('/src/assets/vip_system/vip_gift_floating_locked.png'),
    pageSkinImg: resolveAssetUrl('/src/assets/vip_system/vip_page_skin_locked.png'),
    serverAnnounceImg: resolveAssetUrl('/src/assets/vip_system/vip_server_announce_locked.png'),
    mountImg: resolveAssetUrl('/src/assets/vip_system/vip_rare_car_5.png'),
    accentColor: '#10B981',
    secondaryGold: '#E5C384',
    glowRgba: 'rgba(16, 185, 129, 0.55)',
    bgGrad: 'linear-gradient(180deg, #092C22 0%, #091613 52%, #0A0B0F 100%)',
    borderGold: '#FBBF24',
    targetCoins: 1000000,
    priceLabelUsd: '$99.99/30 days',
    extraSigninCoins: 6480000,
    expAccelPercent: 10,
    nobleUnlockedCount: 7,
  },
  4: {
    tier: 4,
    code: 'VIP 4',
    title: 'Amethyst-Gold Sovereign Beast',
    mascotName: 'Amethyst & Gold Sovereign',
    crestImg: resolveAssetUrl('/src/assets/vip_system/vip_crest_4.png'),
    frameImg: resolveAssetUrl('/src/assets/vip_system/vip_frame_4.png'),
    bubbleImg: resolveAssetUrl('/src/assets/vip_system/vip_bubble_4.png'),
    titleBadgeImg: resolveAssetUrl('/src/assets/vip_system/vip_title_4.png'),
    archBannerImg: resolveAssetUrl('/src/assets/vip_system/vip_arch_wings_banner_4.png'),
    sideRailImg: resolveAssetUrl('/src/assets/vip_system/vip_side_rail_4.png'),
    entranceImg: resolveAssetUrl('/src/assets/vip_system/vip_entrance_4.png'),
    tasselImg: resolveAssetUrl('/src/assets/vip_system/vip_tassel_4.png'),
    micImg: resolveAssetUrl('/src/assets/vip_system/vip_mic_4.png'),
    cardBgImg: resolveAssetUrl('/src/assets/vip_system/vip_card_bg_4.png'),
    rareCarImg: resolveAssetUrl('/src/assets/vip_system/vip_rare_car_locked.png'),
    streamerImg: '',
    giftFloatingImg: resolveAssetUrl('/src/assets/vip_system/vip_gift_floating_locked.png'),
    pageSkinImg: resolveAssetUrl('/src/assets/vip_system/vip_page_skin_locked.png'),
    serverAnnounceImg: resolveAssetUrl('/src/assets/vip_system/vip_server_announce_locked.png'),
    mountImg: resolveAssetUrl('/src/assets/vip_system/vip_rare_car_5.png'),
    accentColor: '#A855F7',
    secondaryGold: '#E5C384',
    glowRgba: 'rgba(168, 85, 247, 0.58)',
    bgGrad: 'linear-gradient(180deg, #27133E 0%, #130B1D 52%, #0A0B0F 100%)',
    borderGold: '#FBBF24',
    targetCoins: 3000000,
    priceLabelUsd: '$300/30 days',
    extraSigninCoins: 20250000,
    expAccelPercent: 10,
    nobleUnlockedCount: 7,
  },
  5: {
    tier: 5,
    code: 'VIP 5',
    title: 'Sapphire-Gold Imperial Griffin',
    mascotName: 'Sapphire & Gold Griffin',
    crestImg: resolveAssetUrl('/src/assets/vip_system/vip_crest_5.png'),
    frameImg: resolveAssetUrl('/src/assets/vip_system/vip_frame_5.png'),
    bubbleImg: resolveAssetUrl('/src/assets/vip_system/vip_bubble_5.png'),
    titleBadgeImg: resolveAssetUrl('/src/assets/vip_system/vip_title_5.png'),
    archBannerImg: resolveAssetUrl('/src/assets/vip_system/vip_arch_wings_banner_5.png'),
    sideRailImg: resolveAssetUrl('/src/assets/vip_system/vip_side_rail_5.png'),
    entranceImg: resolveAssetUrl('/src/assets/vip_system/vip_entrance_5.png'),
    tasselImg: resolveAssetUrl('/src/assets/vip_system/vip_tassel_5.png'),
    micImg: resolveAssetUrl('/src/assets/vip_system/vip_mic_5.png'),
    cardBgImg: resolveAssetUrl('/src/assets/vip_system/vip_card_bg_5.png'),
    rareCarImg: resolveAssetUrl('/src/assets/vip_system/vip_rare_car_5.png'),
    streamerImg: '',
    giftFloatingImg: resolveAssetUrl('/src/assets/vip_system/vip_gift_floating_locked.png'),
    pageSkinImg: resolveAssetUrl('/src/assets/vip_system/vip_page_skin_locked.png'),
    serverAnnounceImg: resolveAssetUrl('/src/assets/vip_system/vip_server_announce_locked.png'),
    mountImg: resolveAssetUrl('/src/assets/vip_system/vip_rare_car_5.png'),
    accentColor: '#3B82F6',
    secondaryGold: '#E5C384',
    glowRgba: 'rgba(59, 130, 246, 0.62)',
    bgGrad: 'linear-gradient(180deg, #0E234A 0%, #091224 52%, #0A0B0F 100%)',
    borderGold: '#60A5FA',
    targetCoins: 7000000,
    priceLabelUsd: '$700/30 days',
    extraSigninCoins: 46980000,
    expAccelPercent: 15,
    nobleUnlockedCount: 8,
  },
  6: {
    tier: 6,
    code: 'VIP 6',
    title: 'Magenta-Gold Imperial Lion',
    mascotName: 'Magenta & Gold Lion King',
    crestImg: resolveAssetUrl('/src/assets/vip_system/vip_crest_6.png'),
    frameImg: resolveAssetUrl('/src/assets/vip_system/vip_frame_6.png'),
    bubbleImg: resolveAssetUrl('/src/assets/vip_system/vip_bubble_6.png'),
    titleBadgeImg: resolveAssetUrl('/src/assets/vip_system/vip_title_6.png'),
    archBannerImg: resolveAssetUrl('/src/assets/vip_system/vip_arch_wings_banner_6.png'),
    sideRailImg: resolveAssetUrl('/src/assets/vip_system/vip_side_rail_6.png'),
    entranceImg: resolveAssetUrl('/src/assets/vip_system/vip_entrance_6.png'),
    tasselImg: resolveAssetUrl('/src/assets/vip_system/vip_tassel_6.png'),
    micImg: resolveAssetUrl('/src/assets/vip_system/vip_mic_6.png'),
    cardBgImg: resolveAssetUrl('/src/assets/vip_system/vip_card_bg_6.png'),
    rareCarImg: resolveAssetUrl('/src/assets/vip_system/vip_rare_car_6.png'),
    streamerImg: '',
    giftFloatingImg: resolveAssetUrl('/src/assets/vip_system/vip_gift_floating_locked.png'),
    pageSkinImg: resolveAssetUrl('/src/assets/vip_system/vip_page_skin_locked.png'),
    serverAnnounceImg: resolveAssetUrl('/src/assets/vip_system/vip_server_announce_locked.png'),
    mountImg: resolveAssetUrl('/src/assets/vip_system/vip_rare_car_6.png'),
    accentColor: '#EC4899',
    secondaryGold: '#E5C384',
    glowRgba: 'rgba(236, 72, 153, 0.65)',
    bgGrad: 'linear-gradient(180deg, #3A102D 0%, #190915 52%, #0A0B0F 100%)',
    borderGold: '#F472B6',
    targetCoins: 15000000,
    priceLabelUsd: '$1500/30 days',
    extraSigninCoins: 101250000,
    expAccelPercent: 15,
    nobleUnlockedCount: 9,
  },
  7: {
    tier: 7,
    code: 'VIP 7',
    title: 'Supreme Solar Flame Phoenix',
    mascotName: 'Fiery Crimson-Gold Phoenix',
    crestImg: resolveAssetUrl('/src/assets/vip_system/vip_crest_7.png'),
    frameImg: resolveAssetUrl('/src/assets/vip_system/vip_frame_7.png'),
    bubbleImg: resolveAssetUrl('/src/assets/vip_system/vip_bubble_7.png'),
    titleBadgeImg: resolveAssetUrl('/src/assets/vip_system/vip_title_7.png'),
    archBannerImg: resolveAssetUrl('/src/assets/vip_system/vip_arch_wings_banner_7.png'),
    sideRailImg: resolveAssetUrl('/src/assets/vip_system/vip_side_rail_7.png'),
    entranceImg: resolveAssetUrl('/src/assets/vip_system/vip_entrance_7.png'),
    tasselImg: resolveAssetUrl('/src/assets/vip_system/vip_tassel_7.png'),
    micImg: resolveAssetUrl('/src/assets/vip_system/vip_mic_7.png'),
    cardBgImg: resolveAssetUrl('/src/assets/vip_system/vip_card_bg_7.png'),
    rareCarImg: resolveAssetUrl('/src/assets/vip_system/vip_rare_car_7.png'),
    streamerImg: resolveAssetUrl('/src/assets/vip_system/vip_streamer_7.png'),
    giftFloatingImg: resolveAssetUrl('/src/assets/vip_system/vip_gift_floating_7.png'),
    pageSkinImg: resolveAssetUrl('/src/assets/vip_system/vip_page_skin_7.png'),
    serverAnnounceImg: resolveAssetUrl('/src/assets/vip_system/vip_server_announce_7.png'),
    mountImg: resolveAssetUrl('/src/assets/vip_system/vip_rare_car_7.png'),
    accentColor: '#EF4444',
    secondaryGold: '#FDE047',
    glowRgba: 'rgba(239, 68, 68, 0.72)',
    bgGrad: 'linear-gradient(180deg, #3D180A 0%, #1B0C08 52%, #0A0B0F 100%)',
    borderGold: '#FBBF24',
    targetCoins: 50000000,
    priceLabelUsd: '$5000/30 days',
    extraSigninCoins: 324000000,
    expAccelPercent: 20,
    nobleUnlockedCount: 14,
  },
  8: {
    tier: 7,
    code: 'VIP 7',
    title: 'Supreme Solar Flame Phoenix',
    mascotName: 'Fiery Crimson-Gold Phoenix',
    crestImg: resolveAssetUrl('/src/assets/vip_system/vip_crest_7.png'),
    frameImg: resolveAssetUrl('/src/assets/vip_system/vip_frame_7.png'),
    bubbleImg: resolveAssetUrl('/src/assets/vip_system/vip_bubble_7.png'),
    titleBadgeImg: resolveAssetUrl('/src/assets/vip_system/vip_title_7.png'),
    archBannerImg: resolveAssetUrl('/src/assets/vip_system/vip_arch_wings_banner_7.png'),
    sideRailImg: resolveAssetUrl('/src/assets/vip_system/vip_side_rail_7.png'),
    entranceImg: resolveAssetUrl('/src/assets/vip_system/vip_entrance_7.png'),
    tasselImg: resolveAssetUrl('/src/assets/vip_system/vip_tassel_7.png'),
    micImg: resolveAssetUrl('/src/assets/vip_system/vip_mic_7.png'),
    cardBgImg: resolveAssetUrl('/src/assets/vip_system/vip_card_bg_7.png'),
    rareCarImg: resolveAssetUrl('/src/assets/vip_system/vip_rare_car_7.png'),
    streamerImg: resolveAssetUrl('/src/assets/vip_system/vip_streamer_7.png'),
    giftFloatingImg: resolveAssetUrl('/src/assets/vip_system/vip_gift_floating_7.png'),
    pageSkinImg: resolveAssetUrl('/src/assets/vip_system/vip_page_skin_7.png'),
    serverAnnounceImg: resolveAssetUrl('/src/assets/vip_system/vip_server_announce_7.png'),
    mountImg: resolveAssetUrl('/src/assets/vip_system/vip_rare_car_7.png'),
    accentColor: '#EF4444',
    secondaryGold: '#FDE047',
    glowRgba: 'rgba(239, 68, 68, 0.72)',
    bgGrad: 'linear-gradient(180deg, #3D180A 0%, #1B0C08 52%, #0A0B0F 100%)',
    borderGold: '#FBBF24',
    targetCoins: 50000000,
    priceLabelUsd: '$5000/30 days',
    extraSigninCoins: 324000000,
    expAccelPercent: 20,
    nobleUnlockedCount: 14,
  },
};

/**
 * Returns the VIP 1–7 tier assets for any tier level (clamping >= 7 to 7).
 */
export function getVipTierAssets(tier: number): VipPinterestTierAsset {
  const normalizedTier = Math.min(7, Math.max(1, tier || 1));
  return VIP_PINTEREST_TIER_ASSETS[normalizedTier] || VIP_PINTEREST_TIER_ASSETS[1];
}

/**
 * Persists purchased/equipped VIP tier assets into localStorage and broadcasts
 * updates to live party rooms and profile sheets.
 */
export function syncVipTierToLocalStorage(tier: number): VipPinterestTierAsset {
  const clampedTier = Math.min(7, Math.max(1, tier || 1));
  const assets = getVipTierAssets(clampedTier);

  try {
    localStorage.setItem('user_vip_tier', String(clampedTier));
    localStorage.setItem('current_vip_tier', String(clampedTier));
    localStorage.setItem('equipped_avatar_frame', assets.frameImg);
    localStorage.setItem('user_custom_frame_url', assets.frameImg);
    localStorage.setItem('equipped_chat_bubble', assets.bubbleImg);
    localStorage.setItem('user_chat_bubble_url', assets.bubbleImg);
    localStorage.setItem('equipped_vip_title_badge', assets.titleBadgeImg);

    const rawUser =
      localStorage.getItem('currentUser') || localStorage.getItem('cheery_star_user_profile_v2');
    if (rawUser) {
      try {
        const parsed = JSON.parse(rawUser);
        parsed.vipLevel = clampedTier;
        parsed.customFrameUrl = null;
        parsed.equippedTitleTag = assets.titleBadgeImg;
        if (!parsed.equippedBackpackItems) parsed.equippedBackpackItems = {};
        parsed.equippedBackpackItems.frame = `bp-vip-frame-${clampedTier}`;
        parsed.equippedBackpackItems.bubble = assets.bubbleImg;
        if (clampedTier >= 5 && assets.rareCarImg) {
          parsed.equippedBackpackItems.car = assets.rareCarImg;
        }

        localStorage.setItem('currentUser', JSON.stringify(parsed));
        localStorage.setItem('cheery_star_user_profile_v2', JSON.stringify(parsed));
        if (typeof window !== 'undefined') {
          (window as unknown as { currentUser?: unknown }).currentUser = parsed;
        }
      } catch (err) {
        console.warn('Failed to parse and update currentUser in syncVipTierToLocalStorage', err);
      }
    }

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('vip_asset_updated', { detail: assets }));
      window.dispatchEvent(
        new CustomEvent('user_profile_updated', { detail: { vipLevel: clampedTier, assets } })
      );
      window.dispatchEvent(new CustomEvent('equipped_assets_changed', { detail: assets }));
    }
  } catch (e) {
    console.error('Error syncing VIP tier to localStorage:', e);
  }

  return assets;
}

export interface VipMarkedTierAssets {
  tier: number;
  archFrameUrl: string;
  chatBubbleUrl: string;
  announcementBannerUrl: string;
}

export const PINTEREST_PIN_SOURCE_LINK = '';
export const PINTEREST_PIN_DIRECT_IMAGE = '';

export const DEFAULT_VIP_MARKED_ASSETS: Record<number, VipMarkedTierAssets> = {
  1: { tier: 1, archFrameUrl: '', chatBubbleUrl: '', announcementBannerUrl: '' },
  2: { tier: 2, archFrameUrl: '', chatBubbleUrl: '', announcementBannerUrl: '' },
  3: { tier: 3, archFrameUrl: '', chatBubbleUrl: '', announcementBannerUrl: '' },
  4: { tier: 4, archFrameUrl: '', chatBubbleUrl: '', announcementBannerUrl: '' },
  5: { tier: 5, archFrameUrl: '', chatBubbleUrl: '', announcementBannerUrl: '' },
  6: { tier: 6, archFrameUrl: '', chatBubbleUrl: '', announcementBannerUrl: '' },
  7: { tier: 7, archFrameUrl: '', chatBubbleUrl: '', announcementBannerUrl: '' },
  8: { tier: 7, archFrameUrl: '', chatBubbleUrl: '', announcementBannerUrl: '' },
};

const VIP_MARKED_ASSETS_STORAGE_KEY = 'vip_marked_assets_permanent_v4';

export function loadAllVipMarkedAssets(): Record<number, VipMarkedTierAssets> {
  if (typeof window === 'undefined') return DEFAULT_VIP_MARKED_ASSETS;
  try {
    const raw = localStorage.getItem(VIP_MARKED_ASSETS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return { ...DEFAULT_VIP_MARKED_ASSETS, ...parsed };
    }
  } catch (err) {
    console.warn('Failed to load vip marked assets:', err);
  }
  return DEFAULT_VIP_MARKED_ASSETS;
}

export function saveAllVipMarkedAssets(assetsMap: Record<number, VipMarkedTierAssets>): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(VIP_MARKED_ASSETS_STORAGE_KEY, JSON.stringify(assetsMap));
    window.dispatchEvent(new CustomEvent('vip_marked_assets_updated', { detail: assetsMap }));
  } catch (err) {
    console.warn('Failed to save vip marked assets:', err);
  }
}

export function getVipMarkedTierAsset(tier: number): VipMarkedTierAssets {
  const normalized = Math.min(7, Math.max(1, tier || 1));
  const all = loadAllVipMarkedAssets();
  return all[normalized] || DEFAULT_VIP_MARKED_ASSETS[normalized] || DEFAULT_VIP_MARKED_ASSETS[1];
}
