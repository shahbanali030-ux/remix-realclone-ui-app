import { ASSETS, type RoomItem } from './mockData';
import {
  DEFAULT_USER_PROFILE,
  loadGlobalCurrentUser,
  syncGlobalCurrentUser,
  type FrameAnimationStyle,
  type UserProfileData,
} from '../components/AuthLoginFlow';
import {
  getStoredPublishedAssets,
  type ShopCatalogItem,
} from '../components/ShopAdminSystem';
import type { RankingEntry } from './rankingStore';
import { resolveAssetUrl } from '../utils/assetRegistry';
import {
  BLUEPRINT_LIMITS,
  STARTER_PIN_ANIMATED_FRAMES,
  encodeShopFrameStyleForCloud,
  getRealShopCatalogSync,
  getRealUserBackpackSync,
  isUsableRenderMediaUrl,
  matchesEncodedShopFrameStyle,
  resolveCustomFrameMediaUrl,
  type CloudUserAccountDoc,
} from '../lib/firebase';
import {
  readRealUserCheckInStreak,
  resolveUserMedalKit,
  type MedalArtVariant,
  type MedalRankTier,
} from './medalKitStore';

export interface RealFamilyInfo {
  id: string;
  name: string;
  tag: string;
  role: 'Patriarch' | 'Leader' | 'Deputy' | 'Elder' | 'Member';
  members: number;
  maxMembers: number;
  power: string;
  crestImage: string;
  accentFrom: string;
  accentTo: string;
  leaderUid?: string;
  leaderName?: string;
  leaderAvatar?: string;
  announcement?: string;
  motto?: string;
  numericId?: string;
  countryFlag?: 'IN' | 'GLOBAL';
  createdAt?: number;
}

export type ProfileCardHeaderTheme =
  | 'classic_yellow'
  | 'shop_card_bg'
  | 'rose_wing'
  | 'royal_gold'
  | 'emerald_palace'
  | 'sapphire_palace';

export interface RealProfileFrameItem {
  id: string;
  backpackId?: string;
  name: string;
  frameStyle: FrameAnimationStyle;
  customFrameUrl?: string;
  mediaFormat?: string;
  isEquipped?: boolean;
  source: 'Shop' | 'Backpack' | 'VIP' | 'Official';
}

export interface RealProfileCarItem {
  id: string;
  backpackId?: string;
  name: string;
  previewImage?: string;
  entryMount?: 'royal_chariot' | 'dragon_entry' | 'star_wings';
  effectUrl?: string;
  effectFormat?: string;
  isEquipped?: boolean;
  source: 'Shop' | 'Backpack' | 'VIP';
}

export interface RealProfileMedalItem {
  id: string;
  name: string;
  subtitle: string;
  imageUrl?: string;
  artVariant?: MedalArtVariant;
  rankTier?: MedalRankTier;
  isEquipped?: boolean;
  badgeKind: 'vip' | 'family' | 'official' | 'keepsake' | 'charm' | 'honor';
  tier?: number;
}

export interface RealGiftMeta {
  id: string;
  name: string;
  price: number;
  stars: 1 | 2 | 3;
}

export interface RealReceivedGiftEntry extends RealGiftMeta {
  count: number;
  lastSenderName?: string;
}

export interface RealProfileMomentPost {
  id: string;
  text: string;
  imageUrl?: string;
  likes: number;
  likedByMe?: boolean;
  timeAgo: string;
}

export interface RealProfileDirectMessage {
  id: string;
  senderUid: string;
  senderName: string;
  text: string;
  giftId?: string;
  giftName?: string;
  giftQty?: number;
  timestamp: string;
}

export interface RealMemberGroupPill {
  id: string;
  label: string;
  roomId: string;
  theme: 'rose_gold' | 'violet_wing' | 'cyan_crown';
}

export interface ResolvedUserProfileRecord {
  uid: string;
  isSelf: boolean;
  nickname: string;
  avatar: string;
  coverPhotoUrl: string;
  cardTheme: ProfileCardHeaderTheme;
  gender: 'male' | 'female';
  birthday: string;
  age: number;
  country: string;
  bio: string;
  userLevel: number;
  expPoints: number;
  wealthLevel?: number;
  vipLevel: number; // 0 when user has NO VIP
  sidTag?: { type: 'SID' | 'SSID'; code: string } | null;
  fansCount: number;
  followingCount: number;
  charmScore: number;
  diamondBalance: number;
  isFollowedByMe: boolean;
  joinedFamily: RealFamilyInfo | null; // Strictly null unless user joined a family!
  activeRoomId: string | null;
  memberGroups: RealMemberGroupPill[];
  userProfileForFrame: UserProfileData;
  ownedFrames: RealProfileFrameItem[];
  ownedCars: RealProfileCarItem[];
  medals: RealProfileMedalItem[];
  receivedGifts: RealReceivedGiftEntry[];
  moments: RealProfileMomentPost[];
  directMessages: RealProfileDirectMessage[];
  cpPartner?: {
    uid: string;
    name: string;
    avatar: string;
    cpLevel: string;
    points: string;
  } | null;
}

interface StoredPerUserState {
  uid: string;
  nickname: string;
  avatar: string;
  coverPhotoUrl: string;
  cardTheme: ProfileCardHeaderTheme;
  gender: 'male' | 'female';
  birthday: string;
  country: string;
  bio: string;
  userLevel: number;
  expPoints?: number;
  wealthLevel?: number;
  vipLevel: number;
  sidTag?: { type: 'SID' | 'SSID'; code: string } | null;
  fansCount: number;
  followingCount: number;
  followingUids?: string[];
  followerUids?: string[];
  charmScore: number;
  diamondBalance?: number;
  cloudCreditedCharm?: number;
  isFollowedByMe: boolean;
  joinedFamily: RealFamilyInfo | null;
  activeRoomId: string | null;
  memberGroups: RealMemberGroupPill[];
  equippedFrame: FrameAnimationStyle;
  customFrameUrl?: string | null;
  equippedCarId?: string | null;
  equippedBadgeId?: UserProfileData['equippedBadgeId'];
  equippedTitleTag?: string;
  equippedStatusTag?: string;
  ownedFrameIds: string[];
  ownedCarIds: string[];
  extraMedalIds: string[];
  receivedGiftCounts: Record<string, { count: number; lastSenderName?: string }>;
  moments: RealProfileMomentPost[];
  directMessages: RealProfileDirectMessage[];
  cpPartner?: {
    uid: string;
    name: string;
    avatar: string;
    cpLevel: string;
    points: string;
  } | null;
}

export const USER_LEVEL_STEP_EXP = 50_000;

export function computeRealUserLevelFromExp(expPoints?: number | null): number {
  const cleanExp = typeof expPoints === 'number' && Number.isFinite(expPoints) ? Math.max(0, Math.floor(expPoints)) : 0;
  if (cleanExp <= 0) return 0;
  return Math.min(200, Math.floor(cleanExp / USER_LEVEL_STEP_EXP));
}

const PROFILE_STORE_KEY = 'waki_real_per_user_profiles_v3';
const FAMILY_DIRECTORY_KEY = 'waki_real_families_directory_v3';
const LEGACY_FAKE_FAMILY_IDS = new Set([
  'fam-top1',
  'fam-bff',
  'fam-ind',
  'fam-star-empire',
  'fam-crown-dynasty',
]);
const LEGACY_FAKE_USER_UIDS = new Set([
  '10176759',
  '1000001',
  '9557544',
  '1189204',
  '1002938',
  '1044821',
  '133311',
  '10284910',
  '10299124',
  '10311842',
  '10345821',
  '10388109',
  '10402918',
  '10451209',
  '1044812',
  '1099412',
  '1088321',
]);
const LEGACY_FAKE_USER_NAMES = new Set([
  '🖤shehzada ↠',
  'shehzada',
  'in assistant',
  '👑 saifi 🪙',
  'waseem 🪙',
  'waseem 🪙...',
  'alone ✨',
  'queen aisha 👑',
  'riya official',
  'icon💥',
  '🌎d:j🌎',
  '💛 mr om',
  'ananya 🦋',
  'kabir_07',
  'sneha ✨',
  'sneha',
  'aarav vip',
  'zoya 🌙',
  'rohan_99',
  '─͢͢𝘢namika♡',
  '❅hari king❅',
  'alcoholic 🌚',
]);
const LEGACY_FAKE_ROOM_IDS = new Set([
  'room-cs',
  'room-seller',
  'room-alone',
  'room-dj-live',
  'room-fruit',
]);

// ================= 1. REAL APP GIFTS CATALOG (MATCHES RoomGiftPanel.tsx) =================
export const APP_REAL_GIFTS_CATALOG: Record<string, RealGiftMeta> = {
  // UAE National Day Series (Behance 258333763 - 300,000 Coins each)
  'uae-royal-yacht': { id: 'uae-royal-yacht', name: 'UAE Yacht', price: 300_000, stars: 3 },
  'uae-burj-al-arab': { id: 'uae-burj-al-arab', name: 'Burj Al Arab', price: 300_000, stars: 3 },
  'uae-desert-6x6': { id: 'uae-desert-6x6', name: 'Desert 6x6', price: 300_000, stars: 3 },
  'uae-royal-chopper': { id: 'uae-royal-chopper', name: 'UAE Chopper', price: 300_000, stars: 3 },
  'uae-burj-khalifa': { id: 'uae-burj-khalifa', name: 'Burj Khalifa', price: 300_000, stars: 3 },
  'uae-royal-jet': { id: 'uae-royal-jet', name: 'UAE Royal Jet', price: 300_000, stars: 3 },

  // Behance Overseas Series Livestream Small Gifts
  'imperial-rocket-24k': { id: 'imperial-rocket-24k', name: '24K Rocket', price: 3_000_000, stars: 3 },
  'royal-throne-feast': { id: 'royal-throne-feast', name: 'Royal Throne', price: 2_000_000, stars: 3 },
  'cosmic-golden-lion': { id: 'cosmic-golden-lion', name: 'Cosmic Lion', price: 1_000_000, stars: 3 },
  'golden-treasure-boat': { id: 'golden-treasure-boat', name: 'Treasure Boat', price: 800_000, stars: 3 },
  'crystal-diamond-swan': { id: 'crystal-diamond-swan', name: 'Crystal Swan', price: 500_000, stars: 3 },
  'golden-money-tree': { id: 'golden-money-tree', name: 'Money Tree', price: 500_000, stars: 3 },
  'golden-treasure-basin': { id: 'golden-treasure-basin', name: 'Treasure Bath', price: 300_000, stars: 3 },
  'golden-gem-bell': { id: 'golden-gem-bell', name: 'Golden Bell', price: 150_000, stars: 3 },

  // 3-Star Legendary Gifts (>= 100,000 Coins)
  'obsidian-dragon': { id: 'obsidian-dragon', name: 'Obsidian Dragon', price: 48_000_000, stars: 3 },
  'golden-wing-overlord': { id: 'golden-wing-overlord', name: 'Golden Wing Overlord', price: 27_000_000, stars: 3 },
  'blazing-phoenix': { id: 'blazing-phoenix', name: 'Blazing Phoenix', price: 21_000_000, stars: 3 },
  'eagle-throne': { id: 'eagle-throne', name: 'Eagle Throne', price: 18_000_000, stars: 3 },
  'sapphire-dome': { id: 'sapphire-dome', name: 'Sapphire Dome', price: 12_000_000, stars: 3 },
  'stellar-armada': { id: 'stellar-armada', name: 'Stellar Armada', price: 7_200_000, stars: 3 },
  'thundering-eagle': { id: 'thundering-eagle', name: 'Thundering Eagle', price: 7_200_000, stars: 3 },
  'dragon-treasure': { id: 'dragon-treasure', name: 'Dragon Treasure', price: 1_800_000, stars: 3 },
  'ruby-gilded-drum': { id: 'ruby-gilded-drum', name: 'Ruby Gilded Drum', price: 1_200_000, stars: 3 },
  'fire-sports-car': { id: 'fire-sports-car', name: 'Fire Sports Car', price: 300_000, stars: 3 },
  'crystal-bloom': { id: 'crystal-bloom', name: 'Crystal Bloom', price: 300_000, stars: 3 },
  'speed-motorbike': { id: 'speed-motorbike', name: 'Speed Motorbike', price: 300_000, stars: 3 },
  'rose-fountain': { id: 'rose-fountain', name: 'Rose Fountain', price: 216_000, stars: 3 },
  'purple-rose': { id: 'purple-rose', name: 'Purple Rose', price: 200_000, stars: 3 },
  'lucky-clover': { id: 'lucky-clover', name: 'Lucky Clover', price: 200_000, stars: 3 },
  'star-book': { id: 'star-book', name: 'Star Book', price: 200_000, stars: 3 },
  'sword-of-victory': { id: 'sword-of-victory', name: 'Sword of Victory', price: 180_000, stars: 3 },
  'send-love': { id: 'send-love', name: 'Send Love', price: 180_000, stars: 3 },
  'eternal-love': { id: 'eternal-love', name: 'Eternal Love', price: 108_000, stars: 3 },
  heartbeat: { id: 'heartbeat', name: 'Heartbeat', price: 108_000, stars: 3 },
  manor: { id: 'manor', name: 'Royal Manor', price: 100_000, stars: 3 },
  lamborghini: { id: 'lamborghini', name: 'Lamborghini', price: 100_000, stars: 3 },

  // 2-Star Epic Gifts (10,000 - 99,999 Coins)
  'fresh-flowers': { id: 'fresh-flowers', name: 'Fresh Flowers', price: 50_000, stars: 2 },
  'jewel-box': { id: 'jewel-box', name: 'Jewel Box', price: 50_000, stars: 2 },
  'pumpkin-carriage': { id: 'pumpkin-carriage', name: 'Pumpkin Carriage', price: 20_000, stars: 2 },
  'trojan-horse': { id: 'trojan-horse', name: 'Trojan Horse', price: 20_000, stars: 2 },
  'prom-mask': { id: 'prom-mask', name: 'Prom Mask', price: 10_000, stars: 2 },
  unicorn: { id: 'unicorn', name: 'Unicorn', price: 10_000, stars: 2 },

  // 1-Star Classic Gifts (< 10,000 Coins)
  eaglet: { id: 'eaglet', name: 'Eaglet', price: 5_400, stars: 1 },
  'premium-champagne': { id: 'premium-champagne', name: 'Premium Champagne', price: 5_000, stars: 1 },
  pet: { id: 'pet', name: 'Cute Pet', price: 5_000, stars: 1 },
  'stellar-amethyst': { id: 'stellar-amethyst', name: 'Stellar Amethyst', price: 3_600, stars: 1 },
  'jewelry-box': { id: 'jewelry-box', name: 'Jewelry Box', price: 3_000, stars: 1 },
  'colorful-crown': { id: 'colorful-crown', name: 'Colorful Crown', price: 3_000, stars: 1 },
  cannon: { id: 'cannon', name: 'Golden Cannon', price: 3_000, stars: 1 },
  'pink-carousel': { id: 'pink-carousel', name: 'Pink Carousel', price: 2_000, stars: 1 },
  'pink-helicopter': { id: 'pink-helicopter', name: 'Pink Helicopter', price: 2_000, stars: 1 },
  'fairy-carriage': { id: 'fairy-carriage', name: 'Fairy Carriage', price: 2_000, stars: 1 },
  robot: { id: 'robot', name: 'Star Robot', price: 2_000, stars: 1 },
  'aladdins-lamp': { id: 'aladdins-lamp', name: "Aladdin's Lamp", price: 2_000, stars: 1 },
  'love-balloon': { id: 'love-balloon', name: 'Love Balloon', price: 1_800, stars: 1 },
  'paper-crane': { id: 'paper-crane', name: 'Paper Crane', price: 1_800, stars: 1 },
};

// ================= 2. REAL APP FRAMES & CARS CATALOG =================
export const APP_FRAMES_REGISTRY: Record<string, RealProfileFrameItem> = {
  dragon_crown: {
    id: 'dragon_crown',
    name: 'Dragon Crown',
    frameStyle: 'dragon_crown',
    source: 'Official',
  },
  wing_star: {
    id: 'wing_star',
    name: 'Celestial Wings',
    frameStyle: 'wing_star',
    source: 'Shop',
  },
  'bp-frame-1': {
    id: 'bp-frame-1',
    name: 'Golden Rose Wing',
    frameStyle: 'bp_gold_wing_heart',
    source: 'Backpack',
  },
  'bp-frame-2': {
    id: 'bp-frame-2',
    name: 'Ice Wolf Halo',
    frameStyle: 'bp_vip1_ice_wolf',
    source: 'Backpack',
  },
  'bp-frame-3': {
    id: 'bp-frame-3',
    name: 'Star Family Rose',
    frameStyle: 'bp_star_family_rose',
    source: 'Backpack',
  },
  'bp-frame-4': {
    id: 'bp-frame-4',
    name: 'Star Family Ruby',
    frameStyle: 'bp_star_family_crimson',
    source: 'Backpack',
  },
  'bp-frame-5': {
    id: 'bp-frame-5',
    name: 'Emerald Halo',
    frameStyle: 'bp_emerald_halo_ring',
    source: 'Backpack',
  },
  'bp-frame-6': {
    id: 'bp-frame-6',
    name: 'Solar Halo',
    frameStyle: 'bp_solar_halo_ring',
    source: 'Backpack',
  },
  customer_care: {
    id: 'customer_care',
    name: 'Customer Care',
    frameStyle: 'customer_care',
    source: 'Official',
  },
  coin_seller: {
    id: 'coin_seller',
    name: 'Coin Seller $',
    frameStyle: 'coin_seller',
    source: 'Official',
  },
  crown_leader: {
    id: 'crown_leader',
    name: 'Crown Leader',
    frameStyle: 'crown_leader',
    source: 'Shop',
  },
  silver_shield: {
    id: 'silver_shield',
    name: 'Silver Shield',
    frameStyle: 'silver_shield',
    source: 'Shop',
  },
  vip_frame_1: { id: 'vip_frame_1', name: 'VIP 1 Pegasus', frameStyle: 'vip_frame_1', source: 'VIP' },
  vip_frame_2: { id: 'vip_frame_2', name: 'VIP 2 Silver Wolf', frameStyle: 'vip_frame_2', source: 'VIP' },
  vip_frame_3: { id: 'vip_frame_3', name: 'VIP 3 Emerald Tiger', frameStyle: 'vip_frame_3', source: 'VIP' },
  vip_frame_4: { id: 'vip_frame_4', name: 'VIP 4 Amethyst Sovereign', frameStyle: 'vip_frame_4', source: 'VIP' },
  vip_frame_5: { id: 'vip_frame_5', name: 'VIP 5 Sapphire Griffin', frameStyle: 'vip_frame_5', source: 'VIP' },
  vip_frame_6: { id: 'vip_frame_6', name: 'VIP 6 Magenta Lion', frameStyle: 'vip_frame_6', source: 'VIP' },
  vip_frame_7: { id: 'vip_frame_7', name: 'VIP 7 Solar Phoenix', frameStyle: 'vip_frame_7', source: 'VIP' },
  vip_frame_8: { id: 'vip_frame_8', name: 'VIP 7 Solar Phoenix', frameStyle: 'vip_frame_7', source: 'VIP' },
  'pin-anim-frame-1': {
    id: 'pin-anim-frame-1',
    name: 'Golden Wing Host',
    frameStyle: 'pin_frame_1',
    customFrameUrl: '/assets/pin_frames/pin_frame_1.webp',
    source: 'Backpack',
  },
  'pin-anim-frame-2': {
    id: 'pin-anim-frame-2',
    name: 'Charming Singer',
    frameStyle: 'pin_frame_2',
    customFrameUrl: '/assets/pin_frames/pin_frame_2.webp',
    source: 'Backpack',
  },
  'pin-anim-frame-3': {
    id: 'pin-anim-frame-3',
    name: 'Stage Spotlight',
    frameStyle: 'pin_frame_3',
    customFrameUrl: '/assets/pin_frames/pin_frame_3.webp',
    source: 'Backpack',
  },
  'pin-anim-frame-4': {
    id: 'pin-anim-frame-4',
    name: 'Neon Starlight Crown',
    frameStyle: 'pin_frame_4',
    customFrameUrl: '/assets/pin_frames/pin_frame_4.webp',
    source: 'Backpack',
  },
};

export const APP_CARS_REGISTRY: Record<string, RealProfileCarItem> = {
  'mount-royal-chariot': {
    id: 'mount-royal-chariot',
    name: '3D Royal Chariot',
    entryMount: 'royal_chariot',
    source: 'Shop',
  },
  'mount-dragon-entry': {
    id: 'mount-dragon-entry',
    name: 'Dragon Entry',
    entryMount: 'dragon_entry',
    source: 'Shop',
  },
  'mount-star-wings': {
    id: 'mount-star-wings',
    name: 'Star Wings',
    entryMount: 'star_wings',
    source: 'Shop',
  },
  'bp-car-hd-1': {
    id: 'bp-car-hd-1',
    name: 'Golden Supercar',
    previewImage: resolveAssetUrl('/src/assets/images/shop_car_hd_3d_1791624579592.jpg'),
    effectUrl: resolveAssetUrl('/src/assets/images/shop_car_hd_3d_1791624579592.jpg'),
    effectFormat: 'JPG',
    source: 'Shop',
  },
  'bp-entrance-hd-1': {
    id: 'bp-entrance-hd-1',
    name: 'Imperial Lion Show',
    previewImage: resolveAssetUrl('/src/assets/images/shop_entrance_show_hd_3d_1791624589284.jpg'),
    effectUrl: resolveAssetUrl('/src/assets/images/shop_entrance_show_hd_3d_1791624589284.jpg'),
    effectFormat: 'JPG',
    source: 'Shop',
  },
  'rocket-entry-4k': {
    id: 'rocket-entry-4k',
    name: '4K Star Rocket',
    previewImage: ASSETS.ROCKET_3D_EXACT_4K,
    effectUrl: ASSETS.ROCKET_3D_EXACT_4K,
    effectFormat: 'JPG',
    source: 'VIP',
  },
};

export const COVER_BACKGROUND_PRESETS: {
  id: string;
  label: string;
  coverUrl: string;
  cardTheme: ProfileCardHeaderTheme;
}[] = [
  {
    id: 'preset-avatar',
    label: 'My Profile DP Cover',
    coverUrl: 'SELF_AVATAR',
    cardTheme: 'classic_yellow',
  },
  {
    id: 'preset-shop-card-bg',
    label: 'Shop 3D Royal Card BG',
    coverUrl: resolveAssetUrl('/src/assets/images/shop_profile_card_bg_hd_3d_1791624601367.jpg'),
    cardTheme: 'shop_card_bg',
  },
  {
    id: 'preset-rose-wing',
    label: 'Golden Rose Wing Palace',
    coverUrl: resolveAssetUrl('/src/assets/images/vip_lv10_rose_wing_banner_1791766056702.jpg'),
    cardTheme: 'rose_wing',
  },
  {
    id: 'preset-disco-stage',
    label: '4K Star Disco Stage',
    coverUrl: ASSETS.ROOM_DISCO_STAGE_4K,
    cardTheme: 'sapphire_palace',
  },
  {
    id: 'preset-family-throne',
    label: 'Imperial Gold Palace',
    coverUrl: ASSETS.STAGE_FAMILY_RANKING,
    cardTheme: 'royal_gold',
  },
  {
    id: 'preset-cherry-blossom',
    label: 'Cherry Blossom Night',
    coverUrl: ASSETS.CHERRY_ROOM_ICON,
    cardTheme: 'emerald_palace',
  },
];

// ================= 3. REAL FAMILIES DIRECTORY (100% REAL USER/APP FAMILIES ONLY) =================
const DEFAULT_FAMILIES_DIRECTORY: RealFamilyInfo[] = [];

export function getRealFamiliesDirectory(): RealFamilyInfo[] {
  try {
    const raw = localStorage.getItem(FAMILY_DIRECTORY_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as RealFamilyInfo[];
      if (Array.isArray(parsed)) {
        return parsed.filter((f) => f && f.id && !LEGACY_FAKE_FAMILY_IDS.has(f.id));
      }
    }
  } catch {
    // ignore
  }
  return DEFAULT_FAMILIES_DIRECTORY;
}

function saveRealFamiliesDirectory(list: RealFamilyInfo[]) {
  try {
    localStorage.setItem(FAMILY_DIRECTORY_KEY, JSON.stringify(list));
  } catch {
    // ignore
  }
}

let profilesUpdateMicrotaskQueued = false;
function emitProfilesUpdated() {
  if (typeof window === 'undefined' || profilesUpdateMicrotaskQueued) return;
  profilesUpdateMicrotaskQueued = true;
  queueMicrotask(() => {
    profilesUpdateMicrotaskQueued = false;
    window.dispatchEvent(new CustomEvent('waki-user-profiles-updated'));
  });
}

export function calculateAgeFromBirthday(birthday?: string): number {
  if (!birthday) return 22;
  const parts = birthday.split('-').map((n) => parseInt(n, 10));
  if (parts.length < 1 || Number.isNaN(parts[0])) return 22;
  const currentYear = 2026;
  return Math.max(18, Math.min(60, currentYear - parts[0]));
}

function normalizeStyleToFrameId(style?: string | null): string | null {
  if (!style || style === 'none') return null;
  if (style in APP_FRAMES_REGISTRY) return style;
  const entry = Object.values(APP_FRAMES_REGISTRY).find((f) => f.frameStyle === style);
  return entry ? entry.id : null;
}

function normalizeCarValueToId(carVal?: string | null): string | null {
  if (!carVal) return null;
  if (carVal in APP_CARS_REGISTRY) return carVal;
  if (carVal === 'royal_chariot') return 'mount-royal-chariot';
  if (carVal === 'dragon_entry') return 'mount-dragon-entry';
  if (carVal === 'star_wings') return 'mount-star-wings';
  if (carVal.includes('car')) return 'bp-car-hd-1';
  if (carVal.includes('entrance')) return 'bp-entrance-hd-1';
  return null;
}

function resolveSafeSelfUid(uid?: string | null): string {
  const trimmed = String(uid ?? '').trim();
  return trimmed.length > 0 ? trimmed : '00000000';
}

// ================= 4. SEED DISTINCT REAL PER-USER PROFILES =================
function createInitialProfilesMap(): Record<string, StoredPerUserState> {
  const current = loadGlobalCurrentUser();
  if (!current.uid) {
    return {};
  }
  const selfUid = resolveSafeSelfUid(current.uid);

  const selfInitialFrames: string[] = [
    'pin-anim-frame-1',
    'pin-anim-frame-2',
    'pin-anim-frame-3',
    'pin-anim-frame-4',
  ];

  const selfInitialCars: string[] = [];
  const c1: string | null = null;

  const cleanSelfRoomId = `room-user-${selfUid.replace(/[^0-9A-Za-z]/g, '') || '00000000'}`;
  const isRemovedFrame =
    current.equippedFrame === 'none' ||
    (!current.equippedFrame && current.frameStyle === 'none');
  const resolvedEquippedFrame = (
    isRemovedFrame ? 'none' : current.equippedFrame || current.frameStyle || 'pin_frame_1'
  ) as FrameAnimationStyle;

  return {
    // Strictly ONLY the real logged-in user (zero fake seeded profiles!)
    [selfUid]: {
      uid: selfUid,
      nickname: current.nickname || DEFAULT_USER_PROFILE.nickname,
      avatar: current.avatar || ASSETS.BOY_CHIN_AVATAR,
      coverPhotoUrl: current.equippedBackpackItems?.profile_card_bg
        ? resolveAssetUrl('/src/assets/images/shop_profile_card_bg_hd_3d_1791624601367.jpg')
        : current.avatar || ASSETS.BOY_CHIN_AVATAR,
      cardTheme: current.equippedBackpackItems?.profile_card_bg
        ? 'shop_card_bg'
        : 'classic_yellow',
      gender: current.gender || 'male',
      birthday: current.birthday || '2002-08-15',
      country: current.country || 'India',
      bio: current.bio || 'Official Cheery Star Member',
      userLevel: 0,
      expPoints: 0,
      wealthLevel: 0,
      vipLevel: current.vipLevel || 0,
      sidTag: current.equippedBackpackItems?.lucky_account
        ? { type: 'SID', code: selfUid }
        : null,
      fansCount: 0,
      followingCount: 0,
      followingUids: [],
      followerUids: [],
      charmScore: 0,
      diamondBalance: 0,
      cloudCreditedCharm: 0,
      isFollowedByMe: false,
      joinedFamily: null,
      activeRoomId: cleanSelfRoomId,
      memberGroups: [],
      equippedFrame: resolvedEquippedFrame,
      customFrameUrl: isRemovedFrame ? null : current.customFrameUrl || null,
      equippedCarId: c1,
      equippedBadgeId: current.equippedBadgeId,
      equippedTitleTag: current.equippedTitleTag,
      equippedStatusTag: current.equippedStatusTag,
      ownedFrameIds: selfInitialFrames,
      ownedCarIds: selfInitialCars,
      extraMedalIds: [],
      receivedGiftCounts: {},
      moments: [],
      directMessages: [],
      cpPartner: null,
    },
  };
}

function loadProfilesMap(): Record<string, StoredPerUserState> {
  const current = loadGlobalCurrentUser();
  const selfUid = resolveSafeSelfUid(current.uid);
  const cleanSelfRoomId = `room-user-${selfUid.replace(/[^0-9A-Za-z]/g, '') || '00000000'}`;
  const defaults = createInitialProfilesMap();
  try {
    const raw = localStorage.getItem(PROFILE_STORE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Record<string, StoredPerUserState>;
      if (parsed && typeof parsed === 'object') {
        const merged: Record<string, StoredPerUserState> = { ...defaults };
        for (const [key, item] of Object.entries(parsed)) {
          if (!key || key === '00000000' || !item || typeof item !== 'object') continue;
          const lowerName = String(item.nickname || '').trim().toLowerCase();
          if (key !== selfUid && (LEGACY_FAKE_USER_UIDS.has(key) || LEGACY_FAKE_USER_NAMES.has(lowerName))) {
            continue;
          }
          const cleanedItem: StoredPerUserState = { ...item };
          if (cleanedItem.joinedFamily && LEGACY_FAKE_FAMILY_IDS.has(cleanedItem.joinedFamily.id)) {
            cleanedItem.joinedFamily = null;
          }
          if (
            cleanedItem.cpPartner &&
            (LEGACY_FAKE_USER_UIDS.has(cleanedItem.cpPartner.uid) ||
              cleanedItem.cpPartner.points === '9,840,000' ||
              cleanedItem.cpPartner.points === '14,520,000')
          ) {
            cleanedItem.cpPartner = null;
          }
          if (cleanedItem.charmScore === 110_900_000 || cleanedItem.charmScore === 3_600_000) {
            cleanedItem.charmScore = 0;
          }
          if (cleanedItem.fansCount === 9500 && (!cleanedItem.followerUids || cleanedItem.followerUids.length === 0)) {
            cleanedItem.fansCount = 0;
          }
          if (cleanedItem.followingCount === 72 && (!cleanedItem.followingUids || cleanedItem.followingUids.length === 0)) {
            cleanedItem.followingCount = 0;
          }
          const cleanExp = Math.max(0, Math.floor(cleanedItem.expPoints || 0));
          cleanedItem.expPoints = cleanExp;
          cleanedItem.userLevel = computeRealUserLevelFromExp(cleanExp);
          if (Array.isArray(cleanedItem.followingUids)) {
            cleanedItem.followingCount = cleanedItem.followingUids.length;
          }
          if (Array.isArray(cleanedItem.followerUids)) {
            cleanedItem.fansCount = cleanedItem.followerUids.length;
          }
          if (cleanedItem.activeRoomId && LEGACY_FAKE_ROOM_IDS.has(cleanedItem.activeRoomId)) {
            cleanedItem.activeRoomId = key === selfUid ? cleanSelfRoomId : `room-user-${key}`;
          }
          if (Array.isArray(cleanedItem.memberGroups)) {
            cleanedItem.memberGroups = cleanedItem.memberGroups.filter(
              (mg) => mg && !LEGACY_FAKE_ROOM_IDS.has(mg.roomId)
            );
          }
          if (cleanedItem.receivedGiftCounts && typeof cleanedItem.receivedGiftCounts === 'object') {
            const cleanGifts: Record<string, { count: number; lastSenderName?: string }> = {};
            for (const [gKey, gVal] of Object.entries(cleanedItem.receivedGiftCounts)) {
              const senderLower = String(gVal?.lastSenderName || '').trim().toLowerCase();
              if (gVal && gVal.count > 0 && !LEGACY_FAKE_USER_NAMES.has(senderLower)) {
                cleanGifts[gKey] = gVal;
              }
            }
            cleanedItem.receivedGiftCounts = cleanGifts;
          }
          if (Array.isArray(cleanedItem.moments)) {
            cleanedItem.moments = cleanedItem.moments.filter((m) => m && m.id !== 'm-self-1');
          }
          merged[key] = cleanedItem;
        }
        return merged;
      }
    }
  } catch {
    // ignore
  }
  return defaults;
}

function saveProfilesMap(map: Record<string, StoredPerUserState>) {
  try {
    localStorage.setItem(PROFILE_STORE_KEY, JSON.stringify(map));
  } catch {
    // ignore quota issues
  }
  emitProfilesUpdated();
}

// Deterministic hash for consistent distinct profiles of secondary ranked/room users
function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/**
 * Ingests real registered user profiles from Cloud Firestore (/users) into the local profile cache
 * so every real user's permanent 8-digit appUid, nickname, avatar, frame, and VIP level resolve globally.
 */
export function ingestCloudPublicUsers(cloudUsers: CloudUserAccountDoc[]) {
  if (!Array.isArray(cloudUsers)) return;
  const map = loadProfilesMap();
  let changed = false;

  for (const u of cloudUsers) {
    if (!u || !u.appUid || !BLUEPRINT_LIMITS.APP_UID_PATTERN.test(u.appUid)) continue;
    const prev = map[u.appUid];
    const resolvedAvatar = resolveAssetUrl(u.avatar || prev?.avatar || ASSETS.BOY_CHIN_AVATAR);
    const frameStyle = (u.frameStyle || prev?.equippedFrame || 'pin_frame_1') as FrameAnimationStyle;
    const frameId = normalizeStyleToFrameId(frameStyle);
    const nextFrames = prev?.ownedFrameIds
      ? prev.ownedFrameIds.filter((fid) => fid.startsWith('pin-anim-frame-'))
      : [];
    if (frameId && frameId.startsWith('pin-anim-frame-') && !nextFrames.includes(frameId)) {
      nextFrames.push(frameId);
    }
    const cleanVip = Math.max(0, Math.min(8, Math.floor(u.vipLevel || 0)));

    const cleanExp = Math.max(0, Math.floor(prev?.expPoints || 0));
    const nextRecord: StoredPerUserState = {
      uid: u.appUid,
      nickname: u.nickname || prev?.nickname || `Star_${u.appUid.slice(-4)}`,
      avatar: resolvedAvatar,
      coverPhotoUrl: prev?.coverPhotoUrl || resolvedAvatar,
      cardTheme: prev?.cardTheme || 'classic_yellow',
      gender: u.gender === 'female' ? 'female' : 'male',
      birthday: u.birthday || prev?.birthday || '2002-08-15',
      country: u.country || prev?.country || 'India',
      bio: u.bio ?? prev?.bio ?? 'Official Cheery Star Member',
      userLevel: computeRealUserLevelFromExp(cleanExp),
      expPoints: cleanExp,
      wealthLevel: prev?.wealthLevel ?? 0,
      vipLevel: cleanVip,
      sidTag: prev?.sidTag || null,
      fansCount: Array.isArray(prev?.followerUids) ? prev!.followerUids!.length : prev?.fansCount || 0,
      followingCount: Array.isArray(prev?.followingUids) ? prev!.followingUids!.length : prev?.followingCount || 0,
      followingUids: prev?.followingUids || [],
      followerUids: prev?.followerUids || [],
      charmScore: prev?.charmScore || 0,
      diamondBalance: prev?.diamondBalance || 0,
      cloudCreditedCharm: prev?.cloudCreditedCharm || 0,
      isFollowedByMe: Boolean(prev?.isFollowedByMe),
      joinedFamily: prev?.joinedFamily || null,
      activeRoomId: prev?.activeRoomId || `room-user-${u.appUid}`,
      memberGroups: prev?.memberGroups || [],
      equippedFrame: frameStyle,
      customFrameUrl:
        frameStyle === 'none'
          ? null
          : resolveCustomFrameMediaUrl(frameStyle, u.appUid, prev?.customFrameUrl),
      equippedCarId: prev?.equippedCarId || null,
      equippedBadgeId: prev?.equippedBadgeId,
      equippedTitleTag: prev?.equippedTitleTag,
      equippedStatusTag: prev?.equippedStatusTag,
      ownedFrameIds: nextFrames,
      ownedCarIds: prev?.ownedCarIds || [],
      extraMedalIds: prev?.extraMedalIds || [],
      receivedGiftCounts: prev?.receivedGiftCounts || {},
      moments: prev?.moments || [],
      directMessages: prev?.directMessages || [],
      cpPartner: prev?.cpPartner || null,
    };

    if (
      !prev ||
      prev.nickname !== nextRecord.nickname ||
      prev.avatar !== nextRecord.avatar ||
      prev.bio !== nextRecord.bio ||
      prev.vipLevel !== nextRecord.vipLevel ||
      prev.equippedFrame !== nextRecord.equippedFrame ||
      prev.customFrameUrl !== nextRecord.customFrameUrl ||
      prev.userLevel !== nextRecord.userLevel
    ) {
      map[u.appUid] = nextRecord;
      changed = true;
    }
  }

  if (changed) {
    saveProfilesMap(map);
  }
}

/**
 * Synchronizes currentUser's live AuthLoginFlow / Shop / Backpack / VIP state into the Profile Store
 */
export function syncCurrentUserToProfileStore(overrideProfile?: UserProfileData): StoredPerUserState {
  const current = overrideProfile || loadGlobalCurrentUser();
  const uid = resolveSafeSelfUid(current.uid);
  const map = loadProfilesMap();
  const isRemovedFrame =
    current.equippedFrame === 'none' ||
    (!current.equippedFrame && current.frameStyle === 'none');
  const resolvedEquippedFrame = (
    isRemovedFrame ? 'none' : current.equippedFrame || current.frameStyle || 'pin_frame_1'
  ) as FrameAnimationStyle;

  const fallbackBase: StoredPerUserState = {
    uid,
    nickname: current.nickname || DEFAULT_USER_PROFILE.nickname,
    avatar: resolveAssetUrl(current.avatar || ASSETS.BOY_CHIN_AVATAR),
    coverPhotoUrl: resolveAssetUrl(current.avatar || ASSETS.BOY_CHIN_AVATAR),
    cardTheme: 'classic_yellow',
    gender: current.gender || 'male',
    birthday: current.birthday || '2002-08-15',
    country: current.country || 'India',
    bio: current.bio || 'Official Cheery Star Member',
    userLevel: 0,
    expPoints: 0,
    wealthLevel: 0,
    vipLevel: current.vipLevel || 0,
    sidTag: null,
    fansCount: 0,
    followingCount: 0,
    followingUids: [],
    followerUids: [],
    charmScore: 0,
    diamondBalance: 0,
    cloudCreditedCharm: 0,
    isFollowedByMe: false,
    joinedFamily: null,
    activeRoomId: `room-user-${uid}`,
    memberGroups: [],
    equippedFrame: resolvedEquippedFrame,
    customFrameUrl: isRemovedFrame ? null : current.customFrameUrl || null,
    equippedCarId: null,
    ownedFrameIds: [],
    ownedCarIds: [],
    extraMedalIds: [],
    receivedGiftCounts: {},
    moments: [],
    directMessages: [],
    cpPartner: null,
  };
  const existing = map[uid] || createInitialProfilesMap()[uid] || fallbackBase;

  const nowSyncMs = Date.now();
  const realBpForSync = getRealUserBackpackSync(uid);
  const bpFrameIds = realBpForSync
    .filter(
      (it) =>
        it.shopCategory === 'profile_photo_frame' &&
        (it.expiresAtMs === 0 || it.expiresAtMs > nowSyncMs)
    )
    .map((it) => it.itemId);
  const nextFrames =
    bpFrameIds.length > 0
      ? bpFrameIds
      : ['pin-anim-frame-1', 'pin-anim-frame-2', 'pin-anim-frame-3', 'pin-anim-frame-4'];

  const realVip = current.vipLevel && current.vipLevel >= 1 ? Math.min(8, current.vipLevel) : 0;

  const nextCars = realBpForSync
    .filter(
      (it) =>
        (it.shopCategory === 'car' || it.shopCategory === 'entrance_show') &&
        (it.expiresAtMs === 0 || it.expiresAtMs > nowSyncMs)
    )
    .map((it) => it.itemId);
  const activeCarId =
    realBpForSync.find(
      (it) =>
        (it.shopCategory === 'car' || it.shopCategory === 'entrance_show') &&
        (it.expiresAtMs === 0 || it.expiresAtMs > nowSyncMs) &&
        it.isEquipped
    )?.itemId || null;

  const hasShopProfileCardBg = Boolean(current.equippedBackpackItems?.profile_card_bg);
  const cleanExp = Math.max(0, Math.floor(existing.expPoints || 0));

  const synced: StoredPerUserState = {
    ...existing,
    uid,
    nickname: current.nickname || existing.nickname || DEFAULT_USER_PROFILE.nickname,
    avatar: resolveAssetUrl(current.avatar || existing.avatar || ASSETS.BOY_CHIN_AVATAR),
    coverPhotoUrl:
      hasShopProfileCardBg && existing.cardTheme === 'classic_yellow'
        ? resolveAssetUrl('/src/assets/images/shop_profile_card_bg_hd_3d_1791624601367.jpg')
        : existing.coverPhotoUrl || resolveAssetUrl(current.avatar || ASSETS.BOY_CHIN_AVATAR),
    cardTheme:
      hasShopProfileCardBg && existing.cardTheme === 'classic_yellow'
        ? 'shop_card_bg'
        : existing.cardTheme || 'classic_yellow',
    gender: current.gender || existing.gender || 'male',
    birthday: current.birthday || existing.birthday || '2002-08-15',
    country: current.country || existing.country || 'India',
    bio: current.bio ?? existing.bio ?? '',
    expPoints: cleanExp,
    userLevel: computeRealUserLevelFromExp(cleanExp),
    vipLevel: realVip,
    sidTag: current.equippedBackpackItems?.lucky_account
      ? { type: 'SID', code: uid }
      : existing.sidTag || null,
    equippedFrame: resolvedEquippedFrame,
    customFrameUrl: isRemovedFrame
      ? null
      : resolveCustomFrameMediaUrl(resolvedEquippedFrame, uid, current.customFrameUrl),
    equippedCarId: activeCarId,
    equippedBadgeId: current.equippedBadgeId,
    equippedTitleTag: current.equippedTitleTag,
    equippedStatusTag: current.equippedStatusTag,
    ownedFrameIds: nextFrames,
    ownedCarIds: nextCars,
  };

  if (uid !== '00000000') {
    map[uid] = synced;
    try {
      localStorage.setItem(PROFILE_STORE_KEY, JSON.stringify(map));
    } catch {
      // ignore
    }
  }
  return synced;
}

/**
 * Credits real activity EXP to a user (from sending gifts, boosts, or rewards) and updates userLevel live!
 */
export function recordRealUserExp(uid: string, expAmount: number) {
  const safeUid = resolveSafeSelfUid(uid);
  const delta = Math.max(0, Math.floor(expAmount));
  if (safeUid === '00000000' || delta <= 0) return;

  const map = loadProfilesMap();
  const current = loadGlobalCurrentUser();
  const existing =
    map[safeUid] ||
    (safeUid === resolveSafeSelfUid(current.uid)
      ? syncCurrentUserToProfileStore(current)
      : findOrCreateStoredProfile(map, { uid: safeUid }));

  const nextExp = Math.max(0, Math.floor(existing.expPoints || 0)) + delta;
  existing.expPoints = nextExp;
  existing.userLevel = computeRealUserLevelFromExp(nextExp);
  if (nextExp > 0) {
    existing.wealthLevel = Math.min(99, Math.max(1, Math.floor(Math.log10(Math.max(10, nextExp / 1000)) * 8)));
  }
  map[safeUid] = existing;
  saveProfilesMap(map);
}

/**
 * Deducts real earned Diamonds when exchanging Diamonds for Coins in Wallet
 */
export function exchangeRealUserDiamondsForCoins(uid: string, diamondCost: number): boolean {
  const safeUid = resolveSafeSelfUid(uid);
  const cost = Math.max(1, Math.floor(diamondCost));
  if (safeUid === '00000000') return false;

  const map = loadProfilesMap();
  const current = loadGlobalCurrentUser();
  const existing =
    map[safeUid] ||
    (safeUid === resolveSafeSelfUid(current.uid) ? syncCurrentUserToProfileStore(current) : null);
  if (!existing) return false;

  const avail = Math.max(0, Math.floor(existing.diamondBalance || 0));
  if (avail < cost) return false;

  existing.diamondBalance = avail - cost;
  map[safeUid] = existing;
  saveProfilesMap(map);
  return true;
}

/**
 * Reconciles real Cloud Firestore /giftEvents totals into per-user EXP, Level, Charm & Diamonds idempotently
 */
export function reconcileCloudUserActivityToProfileStore(params: {
  senderExpByUid: Record<string, number>;
  recipientCharmByUid: Record<string, number>;
}) {
  const map = loadProfilesMap();
  let changed = false;

  for (const [uid, cloudExp] of Object.entries(params.senderExpByUid)) {
    if (!uid || uid === '00000000' || cloudExp <= 0) continue;
    const rec = map[uid];
    if (!rec) continue;
    const prevExp = Math.max(0, Math.floor(rec.expPoints || 0));
    if (cloudExp > prevExp) {
      rec.expPoints = cloudExp;
      rec.userLevel = computeRealUserLevelFromExp(cloudExp);
      rec.wealthLevel = Math.min(99, Math.max(1, Math.floor(Math.log10(Math.max(10, cloudExp / 1000)) * 8)));
      map[uid] = rec;
      changed = true;
    }
  }

  for (const [uid, cloudCharm] of Object.entries(params.recipientCharmByUid)) {
    if (!uid || uid === '00000000' || cloudCharm <= 0) continue;
    const rec = map[uid];
    if (!rec) continue;
    const prevCharm = Math.max(0, Math.floor(rec.charmScore || 0));
    const prevCloudCredited = Math.max(0, Math.floor(rec.cloudCreditedCharm || 0));
    if (cloudCharm > prevCharm) {
      const uncreditedDelta = Math.max(0, cloudCharm - Math.max(prevCharm, prevCloudCredited));
      rec.charmScore = cloudCharm;
      rec.diamondBalance = Math.max(0, Math.floor(rec.diamondBalance || 0)) + uncreditedDelta;
      rec.cloudCreditedCharm = Math.max(prevCloudCredited, cloudCharm);
      map[uid] = rec;
      changed = true;
    }
  }

  if (changed) {
    saveProfilesMap(map);
  }
}

/**
 * Records a Shop / Backpack item unlock onto currentUser's profile collection immediately
 */
export function recordShopItemUnlockedForCurrentUser(item: ShopCatalogItem) {
  const current = loadGlobalCurrentUser();
  const uid = resolveSafeSelfUid(current.uid);
  if (uid === '00000000') return;
  const map = loadProfilesMap();
  const existing = map[uid] || syncCurrentUserToProfileStore(current);

  const fId = normalizeStyleToFrameId(item.frameStyle || item.backpackItemId);
  if (fId && !existing.ownedFrameIds.includes(fId)) {
    existing.ownedFrameIds = [...existing.ownedFrameIds, fId];
  }

  const cId = normalizeCarValueToId(
    item.entryMount ||
      (item.backpackSlotCategory === 'car' ||
      item.backpackSlotCategory === 'entrance' ||
      item.backpackSlotCategory === 'entry_effect'
        ? item.backpackItemId || item.id
        : null)
  );
  if (cId && !existing.ownedCarIds.includes(cId)) {
    existing.ownedCarIds = [...existing.ownedCarIds, cId];
  }

  if (item.backpackSlotCategory === 'profile_card_bg') {
    existing.cardTheme = 'shop_card_bg';
    existing.coverPhotoUrl =
      item.customThumbnailUrl ||
      resolveAssetUrl('/src/assets/images/shop_profile_card_bg_hd_3d_1791624601367.jpg');
  }

  if (item.backpackSlotCategory === 'lucky_account') {
    existing.sidTag = { type: 'SID', code: uid };
  }

  if (item.badgeType && !existing.extraMedalIds.includes(item.badgeType)) {
    existing.extraMedalIds = [...existing.extraMedalIds, item.badgeType];
  }

  map[uid] = existing;
  saveProfilesMap(map);
}

/**
 * Updates currentUser's Cover Photo & Header Card Theme ("kay bagraund lagaya")
 */
export function updateCurrentUserCoverAndTheme(params: {
  coverPhotoUrl?: string;
  cardTheme?: ProfileCardHeaderTheme;
  bio?: string;
  nickname?: string;
  avatar?: string;
}) {
  const current = loadGlobalCurrentUser();
  const uid = resolveSafeSelfUid(current.uid);
  if (uid === '00000000') return;
  const map = loadProfilesMap();
  const existing = map[uid] || syncCurrentUserToProfileStore(current);

  const boundedBio =
    params.bio !== undefined ? params.bio.slice(0, BLUEPRINT_LIMITS.BIO_MAX) : undefined;
  const boundedNickname =
    params.nickname !== undefined && params.nickname.trim()
      ? params.nickname.trim().slice(0, BLUEPRINT_LIMITS.NICKNAME_MAX)
      : undefined;

  if (params.coverPhotoUrl !== undefined) {
    existing.coverPhotoUrl = params.coverPhotoUrl;
  }
  if (params.cardTheme !== undefined) {
    existing.cardTheme = params.cardTheme;
  }
  if (boundedBio !== undefined) {
    existing.bio = boundedBio;
  }
  if (boundedNickname !== undefined) {
    existing.nickname = boundedNickname;
  }
  if (params.avatar !== undefined && params.avatar) {
    existing.avatar = params.avatar;
  }

  map[uid] = existing;
  saveProfilesMap(map);

  // Also sync nickname / bio / avatar back to global currentUser
  if (boundedBio !== undefined || boundedNickname !== undefined || params.avatar !== undefined) {
    syncGlobalCurrentUser({
      ...current,
      bio: boundedBio !== undefined ? boundedBio : current.bio,
      nickname: boundedNickname !== undefined ? boundedNickname : current.nickname,
      avatar: params.avatar || current.avatar,
    });
  }
}

export type RealFamilyMemberRoleLabel = 'Family Leader' | 'Manager' | 'Member';

export interface RealFamilyMemberRecord {
  uid: string;
  name: string;
  avatar: string;
  role: RealFamilyMemberRoleLabel;
  exp: number;
  weeklyGiftCoins: number;
  charmScore: number;
  activePoints: number;
  lastLoginLabel: string;
  joinedAt: number;
}

export interface RealFamilyApplicationRecord {
  id: string;
  uid: string;
  name: string;
  avatar: string;
  note: string;
  appliedAtLabel: string;
  timestamp: number;
}

export interface RealFamilyTrendLog {
  id: string;
  actorUid: string;
  actorName: string;
  actorAvatar: string;
  message: string;
  expDelta?: number;
  timeLabel: string;
  timestamp: number;
}

interface StoredFamilyRosterBucket {
  members: RealFamilyMemberRecord[];
  applications: RealFamilyApplicationRecord[];
  trends: RealFamilyTrendLog[];
}

const FAMILY_ROSTERS_STORAGE_KEY = 'waki_real_family_rosters_v1';

function loadFamilyRostersMap(): Record<string, StoredFamilyRosterBucket> {
  try {
    const raw = localStorage.getItem(FAMILY_ROSTERS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        return parsed as Record<string, StoredFamilyRosterBucket>;
      }
    }
  } catch {
    // ignore
  }
  return {};
}

function saveFamilyRostersMap(map: Record<string, StoredFamilyRosterBucket>) {
  try {
    localStorage.setItem(FAMILY_ROSTERS_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore
  }
  emitProfilesUpdated();
}

function formatNowShortLabel(): string {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function syncFamilyMemberCountInDirectory(familyId: string, exactCount: number) {
  const families = getRealFamiliesDirectory();
  const next = families.map((f) =>
    f.id === familyId ? { ...f, members: Math.max(1, exactCount) } : f
  );
  saveRealFamiliesDirectory(next);
}

function ensureRealFamilyBucket(
  map: Record<string, StoredFamilyRosterBucket>,
  familyId: string,
  currentOverride?: UserProfileData
): StoredFamilyRosterBucket {
  const existing = map[familyId];
  const current = currentOverride || loadGlobalCurrentUser();
  const selfUid = current.uid || DEFAULT_USER_PROFILE.uid;
  const families = getRealFamiliesDirectory();
  const famMeta = families.find((f) => f.id === familyId);

  if (existing && Array.isArray(existing.members) && existing.members.length > 0) {
    // Keep current user's live nickname & avatar synced if they are a member of this family
    let mutated = false;
    const syncedMembers = existing.members.map((m) => {
      if (m.uid === selfUid) {
        const nextName = current.nickname || m.name;
        const nextAvatar = resolveAssetUrl(current.avatar || m.avatar);
        if (nextName !== m.name || nextAvatar !== m.avatar) {
          mutated = true;
          return { ...m, name: nextName, avatar: nextAvatar, lastLoginLabel: 'Today' };
        }
      }
      return m;
    });
    if (mutated) {
      existing.members = syncedMembers;
      map[familyId] = existing;
      try {
        localStorage.setItem(FAMILY_ROSTERS_STORAGE_KEY, JSON.stringify(map));
      } catch {
        // ignore
      }
    }
    return existing;
  }

  // Strictly initialize ONLY with the real creator/leader of this family (zero fake people!)
  const leaderUid = famMeta?.leaderUid || selfUid;
  const isSelfLeader = leaderUid === selfUid;
  const leaderName = isSelfLeader
    ? current.nickname || famMeta?.leaderName || DEFAULT_USER_PROFILE.nickname
    : famMeta?.leaderName || current.nickname || 'Leader';
  const leaderAvatar = resolveAssetUrl(
    isSelfLeader
      ? current.avatar || famMeta?.leaderAvatar || famMeta?.crestImage || ASSETS.SHEHZADA_AVATAR
      : famMeta?.leaderAvatar || famMeta?.crestImage || current.avatar || ASSETS.SHEHZADA_AVATAR
  );

  const initialBucket: StoredFamilyRosterBucket = {
    members: [
      {
        uid: leaderUid,
        name: leaderName,
        avatar: leaderAvatar,
        role: 'Family Leader',
        exp: 0,
        weeklyGiftCoins: 0,
        charmScore: 0,
        activePoints: 100,
        lastLoginLabel: 'Today',
        joinedAt: famMeta?.createdAt || Date.now(),
      },
    ],
    applications: [],
    trends: [
      {
        id: `tr-init-${familyId}`,
        actorUid: leaderUid,
        actorName: leaderName,
        actorAvatar: leaderAvatar,
        message: `Created family "${famMeta?.name || 'Family'}"`,
        timeLabel: 'Today',
        timestamp: famMeta?.createdAt || Date.now(),
      },
    ],
  };

  map[familyId] = initialBucket;
  return initialBucket;
}

export function getRealFamilyMembers(
  familyId: string,
  currentOverride?: UserProfileData
): RealFamilyMemberRecord[] {
  if (!familyId) return [];
  const map = loadFamilyRostersMap();
  const bucket = ensureRealFamilyBucket(map, familyId, currentOverride);
  return [...bucket.members];
}

export function getRealFamilyApplications(familyId: string): RealFamilyApplicationRecord[] {
  if (!familyId) return [];
  const map = loadFamilyRostersMap();
  const bucket = ensureRealFamilyBucket(map, familyId);
  return [...(bucket.applications || [])];
}

export function getRealFamilyTrends(familyId: string): RealFamilyTrendLog[] {
  if (!familyId) return [];
  const map = loadFamilyRostersMap();
  const bucket = ensureRealFamilyBucket(map, familyId);
  return [...(bucket.trends || [])].sort((a, b) => b.timestamp - a.timestamp);
}

export function addRealFamilyTrendLog(
  familyId: string,
  params: {
    actorUid: string;
    actorName: string;
    actorAvatar: string;
    message: string;
    expDelta?: number;
  }
) {
  if (!familyId) return;
  const map = loadFamilyRostersMap();
  const bucket = ensureRealFamilyBucket(map, familyId);
  const entry: RealFamilyTrendLog = {
    id: `tr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    actorUid: params.actorUid,
    actorName: params.actorName,
    actorAvatar: resolveAssetUrl(params.actorAvatar),
    message: params.message,
    expDelta: params.expDelta,
    timeLabel: formatNowShortLabel(),
    timestamp: Date.now(),
  };
  bucket.trends = [entry, ...(bucket.trends || [])].slice(0, 60);
  map[familyId] = bucket;
  saveFamilyRostersMap(map);
}

export function recordRealFamilyMemberGifting(params: {
  familyId: string;
  memberUid?: string;
  memberName?: string;
  memberAvatar?: string;
  coinsSpent: number;
  actionLabel?: string;
}) {
  if (!params.familyId || params.coinsSpent <= 0) return;
  const current = loadGlobalCurrentUser();
  const uid = params.memberUid || current.uid || DEFAULT_USER_PROFILE.uid;
  const name = params.memberName || current.nickname || DEFAULT_USER_PROFILE.nickname;
  const avatar = resolveAssetUrl(
    params.memberAvatar || current.avatar || ASSETS.SHEHZADA_AVATAR
  );
  const amount = Math.max(1, Math.round(params.coinsSpent));

  const map = loadFamilyRostersMap();
  const bucket = ensureRealFamilyBucket(map, params.familyId, current);
  const idx = bucket.members.findIndex((m) => m.uid === uid);

  if (idx >= 0) {
    const prev = bucket.members[idx];
    bucket.members[idx] = {
      ...prev,
      name,
      avatar,
      exp: (prev.exp || 0) + amount,
      weeklyGiftCoins: (prev.weeklyGiftCoins || 0) + amount,
      charmScore: (prev.charmScore || 0) + amount,
      activePoints: (prev.activePoints || 0) + Math.max(10, Math.round(amount / 1000)),
      lastLoginLabel: 'Today',
    };
  } else {
    bucket.members.push({
      uid,
      name,
      avatar,
      role: 'Member',
      exp: amount,
      weeklyGiftCoins: amount,
      charmScore: amount,
      activePoints: 100 + Math.max(10, Math.round(amount / 1000)),
      lastLoginLabel: 'Today',
      joinedAt: Date.now(),
    });
  }

  bucket.trends = [
    {
      id: `tr-gift-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      actorUid: uid,
      actorName: name,
      actorAvatar: avatar,
      message: params.actionLabel || `Contributed +${amount.toLocaleString()} Weekly Family Gifting EXP`,
      expDelta: amount,
      timeLabel: formatNowShortLabel(),
      timestamp: Date.now(),
    },
    ...(bucket.trends || []),
  ].slice(0, 60);

  map[params.familyId] = bucket;
  syncFamilyMemberCountInDirectory(params.familyId, bucket.members.length);
  saveFamilyRostersMap(map);
}

export function submitRealFamilyApplication(
  familyId: string,
  applicant: { uid: string; name: string; avatar: string; note?: string }
): boolean {
  if (!familyId || !applicant.uid) return false;
  const map = loadFamilyRostersMap();
  const bucket = ensureRealFamilyBucket(map, familyId);
  if (bucket.members.some((m) => m.uid === applicant.uid)) return false;
  if ((bucket.applications || []).some((a) => a.uid === applicant.uid)) return false;

  bucket.applications = [
    {
      id: `app-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      uid: applicant.uid,
      name: applicant.name.trim() || 'User',
      avatar: resolveAssetUrl(applicant.avatar || ASSETS.SHEHZADA_AVATAR),
      note: applicant.note?.trim() || 'Wants to join your family',
      appliedAtLabel: 'Today',
      timestamp: Date.now(),
    },
    ...(bucket.applications || []),
  ];
  map[familyId] = bucket;
  saveFamilyRostersMap(map);
  return true;
}

export function approveRealFamilyApplication(
  familyId: string,
  applicationId: string,
  assignedRole: RealFamilyMemberRoleLabel = 'Member'
): RealFamilyMemberRecord | null {
  const map = loadFamilyRostersMap();
  const bucket = ensureRealFamilyBucket(map, familyId);
  const app = (bucket.applications || []).find((a) => a.id === applicationId);
  if (!app) return null;

  bucket.applications = (bucket.applications || []).filter((a) => a.id !== applicationId);
  let memberRec = bucket.members.find((m) => m.uid === app.uid);
  if (!memberRec) {
    memberRec = {
      uid: app.uid,
      name: app.name,
      avatar: app.avatar,
      role: assignedRole,
      exp: 0,
      weeklyGiftCoins: 0,
      charmScore: 0,
      activePoints: 50,
      lastLoginLabel: 'Today',
      joinedAt: Date.now(),
    };
    bucket.members.push(memberRec);
  }

  bucket.trends = [
    {
      id: `tr-join-${Date.now()}`,
      actorUid: app.uid,
      actorName: app.name,
      actorAvatar: app.avatar,
      message: `${app.name} joined the family`,
      timeLabel: formatNowShortLabel(),
      timestamp: Date.now(),
    },
    ...(bucket.trends || []),
  ].slice(0, 60);

  map[familyId] = bucket;
  syncFamilyMemberCountInDirectory(familyId, bucket.members.length);

  // Sync target profile's joinedFamily in profile store if present
  const famObj = getRealFamiliesDirectory().find((f) => f.id === familyId);
  if (famObj) {
    const profMap = loadProfilesMap();
    if (profMap[app.uid]) {
      profMap[app.uid] = {
        ...profMap[app.uid],
        joinedFamily: {
          ...famObj,
          members: bucket.members.length,
          role: assignedRole === 'Manager' ? 'Deputy' : 'Member',
        },
      };
      saveProfilesMap(profMap);
    }
  }

  saveFamilyRostersMap(map);
  return memberRec;
}

export function rejectRealFamilyApplication(familyId: string, applicationId: string) {
  const map = loadFamilyRostersMap();
  const bucket = ensureRealFamilyBucket(map, familyId);
  bucket.applications = (bucket.applications || []).filter((a) => a.id !== applicationId);
  map[familyId] = bucket;
  saveFamilyRostersMap(map);
}

export function inviteRealMemberToFamily(
  familyId: string,
  member: { uid: string; name: string; avatar: string; role?: RealFamilyMemberRoleLabel }
): RealFamilyMemberRecord | null {
  if (!familyId || !member.name.trim()) return null;
  const map = loadFamilyRostersMap();
  const bucket = ensureRealFamilyBucket(map, familyId);
  if (bucket.members.some((m) => m.uid === member.uid)) return null;

  const assignedRole: RealFamilyMemberRoleLabel = member.role || 'Member';
  const rec: RealFamilyMemberRecord = {
    uid: member.uid,
    name: member.name.trim(),
    avatar: resolveAssetUrl(member.avatar || ASSETS.VANSH_AVATAR),
    role: assignedRole,
    exp: 0,
    weeklyGiftCoins: 0,
    charmScore: 0,
    activePoints: 60,
    lastLoginLabel: 'Today',
    joinedAt: Date.now(),
  };
  bucket.members.push(rec);
  bucket.trends = [
    {
      id: `tr-inv-${Date.now()}`,
      actorUid: rec.uid,
      actorName: rec.name,
      actorAvatar: rec.avatar,
      message: `${rec.name} added to family (${assignedRole})`,
      timeLabel: formatNowShortLabel(),
      timestamp: Date.now(),
    },
    ...(bucket.trends || []),
  ].slice(0, 60);

  map[familyId] = bucket;
  syncFamilyMemberCountInDirectory(familyId, bucket.members.length);

  const famObj = getRealFamiliesDirectory().find((f) => f.id === familyId);
  if (famObj) {
    const profMap = loadProfilesMap();
    if (profMap[rec.uid]) {
      profMap[rec.uid] = {
        ...profMap[rec.uid],
        joinedFamily: {
          ...famObj,
          members: bucket.members.length,
          role: assignedRole === 'Manager' ? 'Deputy' : 'Member',
        },
      };
      saveProfilesMap(profMap);
    }
  }

  saveFamilyRostersMap(map);
  return rec;
}

export function updateRealFamilyMemberRole(
  familyId: string,
  memberUid: string,
  newRole: RealFamilyMemberRoleLabel
) {
  const map = loadFamilyRostersMap();
  const bucket = ensureRealFamilyBucket(map, familyId);
  const target = bucket.members.find((m) => m.uid === memberUid);
  if (!target) return;

  bucket.members = bucket.members.map((m) => {
    if (newRole === 'Family Leader') {
      if (m.uid === memberUid) return { ...m, role: 'Family Leader' };
      if (m.role === 'Family Leader') return { ...m, role: 'Manager' };
      return m;
    }
    if (m.uid === memberUid) return { ...m, role: newRole };
    return m;
  });

  bucket.trends = [
    {
      id: `tr-role-${Date.now()}`,
      actorUid: target.uid,
      actorName: target.name,
      actorAvatar: target.avatar,
      message: `${target.name} role updated to ${newRole}`,
      timeLabel: formatNowShortLabel(),
      timestamp: Date.now(),
    },
    ...(bucket.trends || []),
  ].slice(0, 60);

  map[familyId] = bucket;
  saveFamilyRostersMap(map);
}

export function removeRealFamilyMember(familyId: string, memberUid: string): boolean {
  const map = loadFamilyRostersMap();
  const bucket = ensureRealFamilyBucket(map, familyId);
  const target = bucket.members.find((m) => m.uid === memberUid);
  if (!target || target.role === 'Family Leader') return false;

  bucket.members = bucket.members.filter((m) => m.uid !== memberUid);
  bucket.trends = [
    {
      id: `tr-rm-${Date.now()}`,
      actorUid: target.uid,
      actorName: target.name,
      actorAvatar: target.avatar,
      message: `${target.name} was removed from the family`,
      timeLabel: formatNowShortLabel(),
      timestamp: Date.now(),
    },
    ...(bucket.trends || []),
  ].slice(0, 60);

  map[familyId] = bucket;
  syncFamilyMemberCountInDirectory(familyId, bucket.members.length);

  const profMap = loadProfilesMap();
  if (profMap[memberUid]?.joinedFamily?.id === familyId) {
    profMap[memberUid] = { ...profMap[memberUid], joinedFamily: null };
    saveProfilesMap(profMap);
  }

  saveFamilyRostersMap(map);
  return true;
}

/**
 * Joins a Family for currentUser -> Immediately enables "My family" banner on Profile Homepage!
 */
export function joinFamilyForCurrentUser(
  familyId: string,
  role: RealFamilyInfo['role'] = 'Member'
): RealFamilyInfo | null {
  const families = getRealFamiliesDirectory();
  const target = families.find((f) => f.id === familyId);
  if (!target) return null;

  const current = loadGlobalCurrentUser();
  const uid = current.uid || DEFAULT_USER_PROFILE.uid;
  const map = loadProfilesMap();
  const existing = map[uid] || syncCurrentUserToProfileStore(current);
  const prevFamilyId = existing.joinedFamily?.id;

  const rosterMap = loadFamilyRostersMap();
  if (prevFamilyId && prevFamilyId !== familyId && rosterMap[prevFamilyId]) {
    rosterMap[prevFamilyId].members = rosterMap[prevFamilyId].members.filter(
      (m) => m.uid !== uid
    );
  }

  const bucket = ensureRealFamilyBucket(rosterMap, familyId, current);
  const mappedLabel: RealFamilyMemberRoleLabel =
    role === 'Patriarch' || role === 'Leader'
      ? 'Family Leader'
      : role === 'Deputy'
      ? 'Manager'
      : 'Member';

  const existingMemberIdx = bucket.members.findIndex((m) => m.uid === uid);
  if (existingMemberIdx >= 0) {
    bucket.members[existingMemberIdx] = {
      ...bucket.members[existingMemberIdx],
      name: current.nickname || bucket.members[existingMemberIdx].name,
      avatar: resolveAssetUrl(current.avatar || bucket.members[existingMemberIdx].avatar),
      role: mappedLabel,
      lastLoginLabel: 'Today',
    };
  } else {
    bucket.members.push({
      uid,
      name: current.nickname || DEFAULT_USER_PROFILE.nickname,
      avatar: resolveAssetUrl(current.avatar || ASSETS.SHEHZADA_AVATAR),
      role: mappedLabel,
      exp: 0,
      weeklyGiftCoins: 0,
      charmScore: 0,
      activePoints: 100,
      lastLoginLabel: 'Today',
      joinedAt: Date.now(),
    });
  }
  rosterMap[familyId] = bucket;
  saveFamilyRostersMap(rosterMap);

  const exactMemberCount = Math.max(1, bucket.members.length);
  const updatedFamilies = families.map((f) => {
    if (f.id === familyId) {
      return { ...f, members: Math.min(f.maxMembers, exactMemberCount) };
    }
    if (prevFamilyId && f.id === prevFamilyId && prevFamilyId !== familyId) {
      const prevCount = rosterMap[prevFamilyId]?.members?.length ?? Math.max(1, f.members - 1);
      return { ...f, members: Math.max(1, prevCount) };
    }
    return f;
  });

  saveRealFamiliesDirectory(updatedFamilies);
  const updatedTarget = updatedFamilies.find((f) => f.id === familyId) || target;
  const joinedRecord: RealFamilyInfo = {
    ...updatedTarget,
    role,
  };

  existing.joinedFamily = joinedRecord;
  map[uid] = existing;
  saveProfilesMap(map);
  return joinedRecord;
}

/**
 * Creates a brand-new Real Family and joins as Patriarch (supports custom uploaded photo & announcement)
 */
export function createAndJoinCustomFamily(
  name: string,
  tag: string,
  customCrestImage?: string,
  announcement?: string
): RealFamilyInfo {
  const cleanName = name.trim() || 'My Star Family';
  const cleanTag = (tag.trim() || cleanName.slice(0, 4)).toUpperCase().slice(0, 6);
  const current = loadGlobalCurrentUser();
  const selfUid = current.uid || DEFAULT_USER_PROFILE.uid;
  const selfName = current.nickname || DEFAULT_USER_PROFILE.nickname;
  const selfAvatar = resolveAssetUrl(current.avatar || ASSETS.SHEHZADA_AVATAR);

  const generatedNumericId = String(10000 + Math.floor(Math.random() * 89999));

  const newFam: RealFamilyInfo = {
    id: `fam-real-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    numericId: generatedNumericId,
    name: cleanName,
    tag: cleanTag,
    role: 'Patriarch',
    members: 1,
    maxMembers: 500,
    power: '0',
    crestImage: customCrestImage || selfAvatar,
    accentFrom: '#4B2E0D',
    accentTo: '#171103',
    leaderUid: selfUid,
    leaderName: selfName,
    leaderAvatar: selfAvatar,
    announcement:
      announcement?.trim() ||
      `Welcome to ${cleanName}! Send gifts in live rooms to win Family Weekly Rewards!`,
    motto:
      announcement?.trim() ||
      `Welcome to ${cleanName} — grow together with real members and rewards!`,
    countryFlag: 'IN',
    createdAt: Date.now(),
  };

  const families = [newFam, ...getRealFamiliesDirectory()];
  saveRealFamiliesDirectory(families);

  // Initialize roster strictly with the real creator only (zero fake members!)
  const rosterMap = loadFamilyRostersMap();
  rosterMap[newFam.id] = {
    members: [
      {
        uid: selfUid,
        name: selfName,
        avatar: selfAvatar,
        role: 'Family Leader',
        exp: 0,
        weeklyGiftCoins: 0,
        charmScore: 0,
        activePoints: 100,
        lastLoginLabel: 'Today',
        joinedAt: Date.now(),
      },
    ],
    applications: [],
    trends: [
      {
        id: `tr-create-${Date.now()}`,
        actorUid: selfUid,
        actorName: selfName,
        actorAvatar: selfAvatar,
        message: `${selfName} created family "${cleanName}"`,
        timeLabel: 'Today',
        timestamp: Date.now(),
      },
    ],
  };
  saveFamilyRostersMap(rosterMap);

  joinFamilyForCurrentUser(newFam.id, 'Patriarch');
  return newFam;
}

/**
 * Resolves a consistent 5-digit numeric ID (e.g. "15959" format) for any real family
 */
export function getRealFamilyNumericId(family: { id: string; numericId?: string }): string {
  if (family.numericId && /^\d{4,8}$/.test(family.numericId)) {
    return family.numericId;
  }
  const h = hashString(family.id || 'family');
  return String(10000 + (h % 89999));
}

/**
 * Updates an existing Real Family's Name, Tag, Crest Photo, Announcement, or Motto
 */
export function updateRealFamilyDetails(params: {
  familyId: string;
  name?: string;
  tag?: string;
  crestImage?: string;
  announcement?: string;
  motto?: string;
}): RealFamilyInfo | null {
  const families = getRealFamiliesDirectory();
  const idx = families.findIndex((f) => f.id === params.familyId);
  if (idx < 0) return null;

  const updated: RealFamilyInfo = {
    ...families[idx],
    numericId: families[idx].numericId || getRealFamilyNumericId(families[idx]),
    name: params.name?.trim() ? params.name.trim() : families[idx].name,
    tag: params.tag?.trim()
      ? params.tag.trim().toUpperCase().slice(0, 6)
      : families[idx].tag,
    crestImage: params.crestImage || families[idx].crestImage,
    announcement:
      params.announcement !== undefined ? params.announcement.trim() : families[idx].announcement,
    motto: params.motto !== undefined ? params.motto.trim() : families[idx].motto,
  };
  const nextList = [...families];
  nextList[idx] = updated;
  saveRealFamiliesDirectory(nextList);

  if (params.announcement !== undefined || params.motto !== undefined) {
    const current = loadGlobalCurrentUser();
    addRealFamilyTrendLog(params.familyId, {
      actorUid: current.uid || DEFAULT_USER_PROFILE.uid,
      actorName: current.nickname || DEFAULT_USER_PROFILE.nickname,
      actorAvatar: current.avatar || ASSETS.SHEHZADA_AVATAR,
      message:
        params.motto !== undefined ? `Updated family slogan` : `Updated family announcement`,
    });
  }

  // Sync joinedFamily on any stored user profile belonging to this family
  const map = loadProfilesMap();
  let changed = false;
  for (const uid of Object.keys(map)) {
    if (map[uid]?.joinedFamily?.id === params.familyId) {
      map[uid] = {
        ...map[uid],
        joinedFamily: {
          ...updated,
          role: map[uid].joinedFamily!.role,
        },
      };
      changed = true;
    }
  }
  if (changed) {
    saveProfilesMap(map);
  } else {
    emitProfilesUpdated();
  }
  return updated;
}

/**
 * Leaves current Family -> Immediately hides "My family" section from Profile Homepage!
 */
export function leaveFamilyForCurrentUser() {
  const current = loadGlobalCurrentUser();
  const uid = current.uid || DEFAULT_USER_PROFILE.uid;
  const map = loadProfilesMap();
  const existing = map[uid];
  if (!existing || !existing.joinedFamily) return;

  const oldId = existing.joinedFamily.id;
  const rosterMap = loadFamilyRostersMap();
  if (rosterMap[oldId]) {
    rosterMap[oldId].members = rosterMap[oldId].members.filter((m) => m.uid !== uid);
    saveFamilyRostersMap(rosterMap);
  }

  const remainingCount = rosterMap[oldId]?.members?.length ?? 0;
  if (remainingCount <= 0) {
    // If creator left an empty 1-person family, remove the empty shell cleanly
    const filtered = getRealFamiliesDirectory().filter((f) => f.id !== oldId);
    saveRealFamiliesDirectory(filtered);
  } else {
    const families = getRealFamiliesDirectory().map((f) =>
      f.id === oldId ? { ...f, members: Math.max(1, remainingCount) } : f
    );
    saveRealFamiliesDirectory(families);
  }

  existing.joinedFamily = null;
  map[uid] = existing;
  saveProfilesMap(map);
}

/**
 * Records a REAL gift received by a specific user (from Voice Room, Ranking Boost, or Profile Quick-Gift).
 * Immediately updates their Gift Guide (N) & Charm score!
 */
export function recordRealGiftReceived(params: {
  recipientUid?: string;
  recipientName?: string;
  recipientAvatar?: string;
  giftId: string;
  giftName?: string;
  giftPrice?: number;
  quantity: number;
  senderName?: string;
}) {
  const map = loadProfilesMap();
  const resolved = findOrCreateStoredProfile(map, {
    uid: params.recipientUid,
    name: params.recipientName,
    avatar: params.recipientAvatar,
  });

  const knownGift = APP_REAL_GIFTS_CATALOG[params.giftId];
  const price = params.giftPrice || knownGift?.price || 2000;
  const qty = Math.max(1, params.quantity);

  const prevGift = resolved.receivedGiftCounts[params.giftId] || { count: 0 };
  const totalGiftValue = price * qty;
  resolved.receivedGiftCounts = {
    ...resolved.receivedGiftCounts,
    [params.giftId]: {
      count: prevGift.count + qty,
      lastSenderName: params.senderName || 'Supporter',
    },
  };
  resolved.charmScore = (resolved.charmScore || 0) + totalGiftValue;
  resolved.diamondBalance = (resolved.diamondBalance || 0) + totalGiftValue;
  resolved.cloudCreditedCharm = Math.max(resolved.cloudCreditedCharm || 0, resolved.charmScore);

  map[resolved.uid] = resolved;
  saveProfilesMap(map);
}

/**
 * Toggles Follow / Unfollow on a target user and updates real Fans & Following counts!
 */
export function toggleFollowUserProfile(targetUid: string): boolean {
  const current = loadGlobalCurrentUser();
  const selfUid = resolveSafeSelfUid(current.uid);
  if (selfUid === '00000000' || !targetUid || targetUid === selfUid) return false;

  const map = loadProfilesMap();
  const target = map[targetUid];
  if (!target) return false;

  const selfRecord = map[selfUid] || syncCurrentUserToProfileStore(current);
  const prevFollowingSet = new Set(selfRecord.followingUids || []);
  const prevTargetFollowers = new Set(target.followerUids || []);

  const nextFollow = !prevFollowingSet.has(targetUid) && !target.isFollowedByMe;
  if (nextFollow) {
    prevFollowingSet.add(targetUid);
    prevTargetFollowers.add(selfUid);
  } else {
    prevFollowingSet.delete(targetUid);
    prevTargetFollowers.delete(selfUid);
  }

  target.isFollowedByMe = nextFollow;
  target.followerUids = Array.from(prevTargetFollowers);
  target.fansCount = target.followerUids.length;
  map[targetUid] = target;

  selfRecord.followingUids = Array.from(prevFollowingSet);
  selfRecord.followingCount = selfRecord.followingUids.length;
  map[selfUid] = selfRecord;

  saveProfilesMap(map);
  return nextFollow;
}

/**
 * Sends a real Direct Message (or Gift Message) on a user's profile chat drawer
 */
export function sendDirectMessageToProfile(params: {
  targetUid: string;
  text: string;
  giftId?: string;
  giftName?: string;
  giftQty?: number;
}) {
  const current = loadGlobalCurrentUser();
  const selfUid = current.uid || DEFAULT_USER_PROFILE.uid;
  const map = loadProfilesMap();
  const target = map[params.targetUid];
  if (!target) return;

  const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const msg: RealProfileDirectMessage = {
    id: `dm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    senderUid: selfUid,
    senderName: current.nickname || 'Me',
    text: params.text,
    giftId: params.giftId,
    giftName: params.giftName,
    giftQty: params.giftQty,
    timestamp: nowTime,
  };

  target.directMessages = [...(target.directMessages || []), msg];
  map[params.targetUid] = target;
  saveProfilesMap(map);
}

/**
 * Posts a new Moment on currentUser's Trends tab or toggles Like on any Moment
 */
export function addMomentPostForCurrentUser(text: string, imageUrl?: string) {
  const current = loadGlobalCurrentUser();
  const selfUid = current.uid || DEFAULT_USER_PROFILE.uid;
  const map = loadProfilesMap();
  const selfRecord = map[selfUid] || syncCurrentUserToProfileStore(current);

  const post: RealProfileMomentPost = {
    id: `m-${Date.now()}`,
    text: text.trim(),
    imageUrl,
    likes: 1,
    likedByMe: true,
    timeAgo: 'Just now',
  };
  selfRecord.moments = [post, ...(selfRecord.moments || [])];
  map[selfUid] = selfRecord;
  saveProfilesMap(map);
}

export function toggleLikeOnProfileMoment(targetUid: string, momentId: string) {
  const map = loadProfilesMap();
  const target = map[targetUid];
  if (!target) return;
  target.moments = (target.moments || []).map((m) => {
    if (m.id !== momentId) return m;
    const nextLiked = !m.likedByMe;
    return {
      ...m,
      likedByMe: nextLiked,
      likes: Math.max(0, m.likes + (nextLiked ? 1 : -1)),
    };
  });
  map[targetUid] = target;
  saveProfilesMap(map);
}

// Lookup or deterministically synthesize a real persistent profile for any room/ranking user
function findOrCreateStoredProfile(
  map: Record<string, StoredPerUserState>,
  query: {
    uid?: string;
    name?: string;
    avatar?: string;
    rankingEntry?: RankingEntry;
    activeRoomId?: string | null;
  }
): StoredPerUserState {
  const current = loadGlobalCurrentUser();
  const selfUid = current.uid || DEFAULT_USER_PROFILE.uid;

  if (
    query.uid === selfUid ||
    query.rankingEntry?.isCurrentUser ||
    (query.name &&
      query.name.trim().toLowerCase() === (current.nickname || '').trim().toLowerCase())
  ) {
    return syncCurrentUserToProfileStore(current);
  }

  if (query.uid && map[query.uid]) {
    return map[query.uid];
  }

  if (query.rankingEntry?.sidTag?.code && map[query.rankingEntry.sidTag.code]) {
    return map[query.rankingEntry.sidTag.code];
  }

  const cleanQueryName = (query.name || query.rankingEntry?.name || '').trim();
  if (cleanQueryName) {
    const byName = Object.values(map).find(
      (u) => u.nickname.trim().toLowerCase() === cleanQueryName.toLowerCase()
    );
    if (byName) return byName;
  }

  // Create a clean real profile record for a real user account (zero fake gifts or fake charm!)
  const seed = hashString(cleanQueryName || query.uid || 'user');
  const generatedUid =
    query.rankingEntry?.sidTag?.code ||
    (query.uid && /^\d+$/.test(query.uid) ? query.uid : String(1020000 + (seed % 8900000)));

  if (map[generatedUid]) return map[generatedUid];

  const rankVip = Math.min(7, query.rankingEntry?.vipLevel ?? 0);
  const baseFrameId = rankVip >= 1 ? `vip_frame_${rankVip}` : 'pin-anim-frame-1';
  const ownedFrameIds = [baseFrameId];

  const avatarResolved = resolveAssetUrl(
    query.avatar || query.rankingEntry?.avatar || current.avatar || ASSETS.SHEHZADA_AVATAR
  );

  const linkedRoom =
    query.activeRoomId ||
    query.rankingEntry?.linkedRoomId ||
    `room-user-${generatedUid.replace(/[^0-9A-Za-z]/g, '')}`;

  const created: StoredPerUserState = {
    uid: generatedUid,
    nickname: cleanQueryName || `User_${generatedUid.slice(-4)}`,
    avatar: avatarResolved,
    coverPhotoUrl: avatarResolved,
    cardTheme: 'classic_yellow',
    gender: 'male',
    birthday: '2002-08-15',
    country: 'India',
    bio: '',
    userLevel: query.rankingEntry?.levelPills?.[0]?.level ?? 0,
    expPoints: 0,
    wealthLevel: query.rankingEntry?.levelPills?.[1]?.level ?? 0,
    vipLevel: rankVip,
    sidTag: query.rankingEntry?.sidTag || null,
    fansCount: 0,
    followingCount: 0,
    followingUids: [],
    followerUids: [],
    charmScore: query.rankingEntry?.score || 0,
    diamondBalance: 0,
    cloudCreditedCharm: 0,
    isFollowedByMe: false,
    joinedFamily: null,
    activeRoomId: linkedRoom,
    memberGroups: [],
    equippedFrame: (rankVip >= 1 ? `vip_frame_${rankVip}` : 'pin_frame_1') as FrameAnimationStyle,
    equippedCarId: null,
    ownedFrameIds,
    ownedCarIds: [],
    extraMedalIds: [],
    receivedGiftCounts: {},
    moments: [],
    directMessages: [],
    cpPartner: null,
  };

  map[generatedUid] = created;
  try {
    localStorage.setItem(PROFILE_STORE_KEY, JSON.stringify(map));
  } catch {
    // ignore
  }
  return created;
}

/**
 * Resolves a complete, UI-ready Personal Homepage Record with real Frames, Cars, Medals, Family & Received Gifts!
 */
export function resolveFullUserProfile(query: {
  uid?: string;
  name?: string;
  avatar?: string;
  rankingEntry?: RankingEntry;
  activeRoomId?: string | null;
  currentUser?: UserProfileData;
}): ResolvedUserProfileRecord {
  const liveCurrent = query.currentUser || loadGlobalCurrentUser();
  const selfUid = resolveSafeSelfUid(liveCurrent.uid);

  // Always sync currentUser first so latest Shop/Backpack/VIP state is reflected
  syncCurrentUserToProfileStore(liveCurrent);

  const map = loadProfilesMap();
  const stored = findOrCreateStoredProfile(map, query);
  const isSelf = selfUid !== '00000000' && stored.uid === selfUid;

  // Live Family sync from directory so member counts stay 100% accurate
  const familiesDir = getRealFamiliesDirectory();
  const syncedFamily = stored.joinedFamily
    ? {
        ...(familiesDir.find((f) => f.id === stored.joinedFamily!.id) || stored.joinedFamily),
        role: stored.joinedFamily.role,
      }
    : null;

  const PIN_ITEM_ID_TO_STYLE: Record<string, FrameAnimationStyle> = {
    'pin-anim-frame-1': 'pin_frame_1',
    'pin-anim-frame-2': 'pin_frame_2',
    'pin-anim-frame-3': 'pin_frame_3',
    'pin-anim-frame-4': 'pin_frame_4',
  };

  const nowMs = Date.now();
  const realBpItems = getRealUserBackpackSync(stored.uid);
  const activeBpFrames = realBpItems.filter(
    (it) =>
      it.shopCategory === 'profile_photo_frame' &&
      (it.expiresAtMs === 0 || it.expiresAtMs > nowMs)
  );
  const activeBpCars = realBpItems.filter(
    (it) =>
      (it.shopCategory === 'car' || it.shopCategory === 'entrance_show') &&
      (it.expiresAtMs === 0 || it.expiresAtMs > nowMs)
  );

  // 1. Owned Frames — Strictly 1:1 with Real `My backpack` (`profile_photo_frame` category)
  const shopCatalog = getRealShopCatalogSync();
  const ownedFrames: RealProfileFrameItem[] = [];
  if (activeBpFrames.length > 0) {
    activeBpFrames.forEach((it) => {
      const mappedPinStyle = PIN_ITEM_ID_TO_STYLE[it.itemId];
      const fallbackPinUrl = mappedPinStyle
        ? `/assets/pin_frames/${mappedPinStyle}.webp`
        : '/assets/pin_frames/pin_frame_1.webp';
      const catalogFrameMatch = shopCatalog.find((c) => c.itemId === it.itemId);
      const effectiveUrl = isUsableRenderMediaUrl(it.mediaUrl)
        ? it.mediaUrl
        : catalogFrameMatch && isUsableRenderMediaUrl(catalogFrameMatch.mediaUrl)
        ? catalogFrameMatch.mediaUrl
        : fallbackPinUrl;
      ownedFrames.push({
        id: it.itemId,
        backpackId: it.backpackId,
        name: it.name,
        frameStyle: (mappedPinStyle ||
          encodeShopFrameStyleForCloud(it.itemId)) as FrameAnimationStyle,
        customFrameUrl: resolveAssetUrl(effectiveUrl),
        mediaFormat: it.mediaFormat,
        isEquipped: Boolean(it.isEquipped),
        source: 'Backpack',
      });
    });
  } else if (isSelf) {
    const isSelfFrameRemoved =
      liveCurrent.equippedFrame === 'none' ||
      (!liveCurrent.equippedFrame && liveCurrent.frameStyle === 'none');
    const activeStyle = isSelfFrameRemoved
      ? 'none'
      : liveCurrent.equippedFrame || liveCurrent.frameStyle || 'pin_frame_1';
    STARTER_PIN_ANIMATED_FRAMES.forEach((starter) => {
      ownedFrames.push({
        id: starter.itemId,
        name: starter.name,
        frameStyle: starter.frameStyle,
        customFrameUrl: resolveAssetUrl(starter.mediaUrl),
        mediaFormat: starter.mediaFormat,
        isEquipped: !isSelfFrameRemoved && activeStyle === starter.frameStyle,
        source: 'Backpack',
      });
    });
  } else if (stored.equippedFrame && stored.equippedFrame !== 'none') {
    const matchedStarter = STARTER_PIN_ANIMATED_FRAMES.find(
      (s) => s.frameStyle === stored.equippedFrame
    );
    const matchedCatalogFrame = stored.equippedFrame.startsWith('sf_')
      ? shopCatalog.find(
          (c) =>
            c.shopCategory === 'profile_photo_frame' &&
            matchesEncodedShopFrameStyle(stored.equippedFrame, c.itemId)
        )
      : undefined;
    const remoteResolvedUrl = resolveCustomFrameMediaUrl(
      stored.equippedFrame,
      stored.uid,
      stored.customFrameUrl
    );
    if (matchedStarter) {
      ownedFrames.push({
        id: matchedStarter.itemId,
        name: matchedStarter.name,
        frameStyle: matchedStarter.frameStyle,
        customFrameUrl: resolveAssetUrl(matchedStarter.mediaUrl),
        mediaFormat: matchedStarter.mediaFormat,
        isEquipped: true,
        source: 'Backpack',
      });
    } else if (remoteResolvedUrl) {
      ownedFrames.push({
        id: matchedCatalogFrame?.itemId || 'remote-equipped-frame',
        name: matchedCatalogFrame?.name || 'Avatar Frame',
        frameStyle: stored.equippedFrame,
        customFrameUrl: resolveAssetUrl(remoteResolvedUrl),
        mediaFormat: matchedCatalogFrame?.mediaFormat,
        isEquipped: true,
        source: 'Backpack',
      });
    }
  }

  // 2. Owned Cars / Entry Vehicles — Strictly 1:1 with Real `My backpack` (`car` / `entrance_show`)
  const ownedCars: RealProfileCarItem[] = activeBpCars
    .map((it) => {
      const catCar = shopCatalog.find((c) => c.itemId === it.itemId);
      const effectiveCarUrl = isUsableRenderMediaUrl(it.mediaUrl)
        ? it.mediaUrl
        : catCar && isUsableRenderMediaUrl(catCar.mediaUrl)
        ? catCar.mediaUrl
        : '';
      return {
        id: it.itemId,
        backpackId: it.backpackId,
        name: it.name,
        previewImage: effectiveCarUrl ? resolveAssetUrl(effectiveCarUrl) : '',
        effectUrl: effectiveCarUrl ? resolveAssetUrl(effectiveCarUrl) : '',
        effectFormat: it.mediaFormat,
        isEquipped: Boolean(it.isEquipped),
        source: 'Backpack' as const,
      };
    })
    .filter((car) => Boolean(car.previewImage));

  // 3. Real Unlocked Medals — Strictly 1:1 Synced with `Medal of Honor` (`My medal` Showcase & Real Unlocks)
  const resolvedExp = Math.max(0, Math.floor(stored.expPoints || 0));
  const resolvedLevel = computeRealUserLevelFromExp(resolvedExp);
  const resolvedFansCount = Array.isArray(stored.followerUids)
    ? stored.followerUids.length
    : stored.fansCount || 0;
  const resolvedMedalKit = resolveUserMedalKit({
    uid: stored.uid,
    userLevel: resolvedLevel,
    expPoints: resolvedExp,
    vipLevel: stored.vipLevel || 0,
    charmScore: stored.charmScore || 0,
    fansCount: resolvedFansCount,
    hasFamily: Boolean(syncedFamily),
    hasCpPartner: Boolean(stored.cpPartner),
    checkInStreak: readRealUserCheckInStreak(stored.uid),
  });
  const displayKitMedals =
    resolvedMedalKit.showcaseMedals.length > 0
      ? resolvedMedalKit.showcaseMedals
      : resolvedMedalKit.unlockedMedals;
  const medals: RealProfileMedalItem[] = displayKitMedals.map((m) => ({
    id: m.id,
    name: m.name,
    subtitle: `Rank ${m.rank} • ${m.requirementLabel}`,
    imageUrl: m.imageUrl,
    artVariant: m.artVariant,
    rankTier: m.rank,
    isEquipped: m.isEquipped,
    badgeKind: 'honor',
  }));

  // 4. Real Received Gifts (Sorted 3★ -> 2★ -> 1★, then by price desc, matching Screenshot 4!)
  const receivedGifts: RealReceivedGiftEntry[] = Object.entries(stored.receivedGiftCounts || {})
    .filter(([, val]) => val && val.count > 0)
    .map(([giftId, val]) => {
      const meta = APP_REAL_GIFTS_CATALOG[giftId] || {
        id: giftId,
        name: giftId.replace(/-/g, ' '),
        price: 2000,
        stars: 1 as const,
      };
      return {
        ...meta,
        count: val.count,
        lastSenderName: val.lastSenderName,
      };
    })
    .sort((a, b) => {
      if (b.stars !== a.stars) return b.stars - a.stars;
      return b.price - a.price;
    });

  // Construct UserProfileData compatible with ProfileAvatarFrameRenderer
  const userProfileForFrame: UserProfileData = isSelf
    ? ownedCars.length > 0
      ? liveCurrent
      : {
          ...liveCurrent,
          equippedCar: undefined,
          equippedEntryMount: undefined,
          equippedEntryEffectUrl: null,
        }
    : {
        ...DEFAULT_USER_PROFILE,
        nickname: stored.nickname,
        uid: stored.uid,
        gender: stored.gender,
        birthday: stored.birthday,
        country: stored.country,
        bio: stored.bio,
        avatar: stored.avatar,
        frameStyle: stored.equippedFrame,
        equippedFrame: stored.equippedFrame,
        customFrameUrl: resolveCustomFrameMediaUrl(
          stored.equippedFrame,
          stored.uid,
          stored.customFrameUrl
        ),
        vipLevel: stored.vipLevel || undefined,
        equippedBadgeId: stored.equippedBadgeId,
        equippedTitleTag: stored.equippedTitleTag,
        equippedStatusTag: stored.equippedStatusTag,
        equippedBackpackItems: {
          ...DEFAULT_USER_PROFILE.equippedBackpackItems!,
          frame: null,
        },
      };

  const resolvedCover =
    stored.coverPhotoUrl === 'SELF_AVATAR' || !stored.coverPhotoUrl
      ? userProfileForFrame.avatar
      : resolveAssetUrl(stored.coverPhotoUrl);

  return {
    uid: stored.uid,
    isSelf,
    nickname: isSelf ? liveCurrent.nickname || stored.nickname : stored.nickname,
    avatar: userProfileForFrame.avatar,
    coverPhotoUrl: resolvedCover,
    cardTheme: stored.cardTheme || 'classic_yellow',
    gender: stored.gender,
    birthday: stored.birthday,
    age: calculateAgeFromBirthday(stored.birthday),
    country: stored.country || 'India',
    bio: isSelf ? liveCurrent.bio ?? stored.bio : stored.bio,
    userLevel: resolvedLevel,
    expPoints: resolvedExp,
    wealthLevel: stored.wealthLevel ?? 0,
    vipLevel: stored.vipLevel || 0,
    sidTag: stored.sidTag || null,
    fansCount: resolvedFansCount,
    followingCount: Array.isArray(stored.followingUids) ? stored.followingUids.length : stored.followingCount || 0,
    charmScore: stored.charmScore || 0,
    diamondBalance: Math.max(0, Math.floor(stored.diamondBalance || 0)),
    isFollowedByMe: Boolean(stored.isFollowedByMe),
    joinedFamily: syncedFamily,
    activeRoomId: query.activeRoomId !== undefined ? query.activeRoomId : stored.activeRoomId,
    memberGroups: stored.memberGroups || [],
    userProfileForFrame,
    ownedFrames,
    ownedCars,
    medals,
    receivedGifts,
    moments: stored.moments || [],
    directMessages: stored.directMessages || [],
    cpPartner: stored.cpPartner || null,
  };
}

export function resolveRoomById(roomId?: string | null): RoomItem | null {
  try {
    const raw = localStorage.getItem('yami_star_real_live_rooms_v2');
    if (raw) {
      const parsed = JSON.parse(raw) as RoomItem[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        if (roomId) {
          const found = parsed.find((r) => r.id === roomId);
          if (found) return found;
        }
        return parsed[0] || null;
      }
    }
  } catch {
    // ignore
  }
  return null;
}

export interface RealBindableProfileOption {
  uid: string;
  name: string;
  avatar: string;
  country: string;
  vipLevel: number;
  activeRoomId: string | null;
  roleTag: string;
}

/**
 * Returns real stored user profiles (excluding the current user) so CP / BestFriend binding
 * strictly binds real app profiles rather than hardcoded dummy arrays.
 */
export function getRealBindableUserProfiles(excludeUid?: string): RealBindableProfileOption[] {
  const current = loadGlobalCurrentUser();
  const selfUid = excludeUid || resolveSafeSelfUid(current.uid);
  syncCurrentUserToProfileStore(current);
  const map = loadProfilesMap();

  return Object.values(map)
    .filter((u) => u && u.uid && u.uid !== '00000000' && u.uid !== selfUid && u.nickname)
    .map((u) => ({
      uid: u.uid,
      name: u.nickname,
      avatar: resolveAssetUrl(u.avatar || ASSETS.VANSH_AVATAR),
      country: u.country || 'India',
      vipLevel: u.vipLevel || 0,
      activeRoomId: u.activeRoomId || null,
      roleTag:
        u.equippedTitleTag ||
        (u.joinedFamily
          ? u.joinedFamily.name
          : u.vipLevel > 0
          ? `VIP ${u.vipLevel}`
          : `Lv.${computeRealUserLevelFromExp(u.expPoints)}`),
    }));
}

/**
 * Syncs a user's bound CP partner (or null when unbound) into their real Profile Store record
 * so UserProfileHomepageModal also reflects live CP partner & points!
 */
export function syncRealCpPartnerToProfileStore(
  params: {
    selfUid: string;
    partnerUid: string;
    partnerName: string;
    partnerAvatar: string;
    cpLevel: number;
    cpPoints: number;
  } | null,
  fallbackSelfUid?: string
) {
  const current = loadGlobalCurrentUser();
  const selfUid = params?.selfUid || fallbackSelfUid || current.uid || DEFAULT_USER_PROFILE.uid;
  const map = loadProfilesMap();
  const selfRec = map[selfUid] || syncCurrentUserToProfileStore(current);

  if (!params) {
    const prevPartnerUid = selfRec.cpPartner?.uid;
    selfRec.cpPartner = null;
    map[selfUid] = selfRec;
    if (prevPartnerUid && map[prevPartnerUid]?.cpPartner?.uid === selfUid) {
      map[prevPartnerUid] = { ...map[prevPartnerUid], cpPartner: null };
    }
    saveProfilesMap(map);
    return;
  }

  selfRec.cpPartner = {
    uid: params.partnerUid,
    name: params.partnerName,
    avatar: resolveAssetUrl(params.partnerAvatar),
    cpLevel: `Lv.${params.cpLevel}`,
    points: params.cpPoints.toLocaleString('en-US'),
  };
  map[selfUid] = selfRec;

  if (map[params.partnerUid]) {
    map[params.partnerUid] = {
      ...map[params.partnerUid],
      cpPartner: {
        uid: selfUid,
        name: selfRec.nickname || current.nickname || 'User',
        avatar: resolveAssetUrl(selfRec.avatar || current.avatar || ASSETS.SHEHZADA_AVATAR),
        cpLevel: `Lv.${params.cpLevel}`,
        points: params.cpPoints.toLocaleString('en-US'),
      },
    };
  }

  saveProfilesMap(map);
}

