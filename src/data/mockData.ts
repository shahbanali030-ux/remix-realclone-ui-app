import roomDiscoStage4K from '../assets/images/disco_stage_header_4k_1792778695144.jpg';
import royalRedThrone4K from '../assets/images/throne_host_exact_4k_1792778539423.jpg';
import rocket3DExact4K from '../assets/images/rocket_widget_exact_4k_1792778540807.jpg';
import goldenMoneyTree4K from '../assets/images/money_tree_exact_4k_1792778544440.jpg';
import roomChandelier4K from '../assets/images/room_chandelier_exact_4k.jpg';
import luckyDrawStage4K from '../assets/images/lucky_draw_exact_4k_1792778544785.jpg';
import seat2RajaExact4K from '../assets/images/seat2_raja_exact_4k.jpg';
import { resolveAssetUrl } from '../utils/assetRegistry';

export const ASSETS = {
  ALONE_PORTRAIT: resolveAssetUrl('/src/assets/images/alone_cap_portrait_1791287453077.jpg'),
  VANSH_AVATAR: resolveAssetUrl('/src/assets/images/avatar_vansh_profile_1791287471262.jpg'),
  WASEEM_AVATAR: resolveAssetUrl('/src/assets/images/avatar_waseem_seller_1791287484332.jpg'),
  CHARM_GIRL_AVATAR: resolveAssetUrl('/src/assets/images/charm_girl_avatar_1791287497564.jpg'),
  SEAT3_BOY_AVATAR: resolveAssetUrl('/src/assets/images/seat3_sunglasses_boy_1791290419263.jpg'),
  CHERRY_ROOM_ICON: resolveAssetUrl('/src/assets/images/cherry_blossom_room_1791290436318.jpg'),
  STAGE_ROOM_RANKING: resolveAssetUrl('/src/assets/images/stage_room_ranking_3d_1791365259215.jpg'),
  STAGE_CP_RANKING: resolveAssetUrl('/src/assets/images/stage_cp_ranking_3d_1791365285537.jpg'),
  STAGE_FAMILY_RANKING: resolveAssetUrl('/src/assets/images/stage_family_ranking_3d_1791365310337.jpg'),
  FRAME_RANK1_GOLD: resolveAssetUrl('/src/assets/images/frame_rank1_gold_3d_1791365322243.jpg'),
  FRAME_RANK2_ICEBLUE: resolveAssetUrl('/src/assets/images/frame_rank2_iceblue_3d_1791365331692.jpg'),
  SHEHZADA_AVATAR: resolveAssetUrl('/src/assets/images/shehzada_avatar_1791367210867.jpg'),
  WALLET_TREASURE_CHEST: resolveAssetUrl('/src/assets/images/wallet_treasure_chest_1791367224498.jpg'),
  BOY_CHIN_AVATAR: seat2RajaExact4K,
  CHEERY_STAR_KING_LOGIN: resolveAssetUrl('/src/assets/images/cheery_star_king_login_1791393172520.jpg'),
  ROOM_DISCO_STAGE_4K: roomDiscoStage4K,
  ROYAL_RED_THRONE_4K: royalRedThrone4K,
  ROCKET_3D_EXACT_4K: rocket3DExact4K,
  GOLDEN_MONEY_TREE_4K: goldenMoneyTree4K,
  ROOM_CHANDELIER_4K: roomChandelier4K,
  LUCKY_DRAW_STAGE_4K: luckyDrawStage4K,
  SEAT2_RAJA_AVATAR_4K: seat2RajaExact4K,
};

export interface RoomItem {
  id: string;
  hostUid?: string;
  coverUrl?: string;
  roomIdCode?: string;
  title: string;
  hostName: string;
  hostAvatar: string;
  listenerCount: number;
  createdAt: number;
  createdAgoLabel?: string;
  countryFlag: 'IN' | 'NONE';
  flagPosition?: 'left' | 'right';
  category: 'popular' | 'new' | 'mine';
  posterType: 'real_user' | 'cs_room' | 'coin_seller' | 'alone_girl' | 'fruit_game';
  bottomTagText?: string;
  levelBadge?: string;
  isNew?: boolean;
  isRecommend?: boolean;
  roomNotice: string;
  seatCount?: 8 | 10 | 12 | 15 | 18;
  roomThemeId?: 'disco_default' | 'royal_gold' | 'emerald_palace' | 'cosmic_velvet' | 'uae_national';
  isBossMode?: boolean;
  seats: {
    id: number;
    uid?: string;
    name: string;
    avatar: string;
    isSpeaking: boolean;
    isLocked?: boolean;
    charm: number;
  }[];
}

// Strictly empty: all live rooms come dynamically from real logged-in user accounts
export const INITIAL_ROOMS: RoomItem[] = [];

export const COIN_RATES = [
  { inr: '₹100', coins: '3,010,000', numericCoins: 3010000, numericInr: 100 },
  { inr: '₹200', coins: '6,020,000', numericCoins: 6020000, numericInr: 200 },
  { inr: '₹300', coins: '9,030,000', numericCoins: 9030000, numericInr: 300 },
  { inr: '₹400', coins: '12,040,000', numericCoins: 12040000, numericInr: 400 },
  { inr: '₹500', coins: '15,050,000', numericCoins: 15050000, numericInr: 500 },
  { inr: '₹1,000', coins: '30,100,000', numericCoins: 30100000, numericInr: 1000 },
  { inr: '₹2,000', coins: '60,200,000', numericCoins: 60200000, numericInr: 2000 },
];

export const LUCKY_DRAW_PRIZES = [
  { id: 0, name: '$100 Cash Stack', label: '$100', rewardCoins: 1000000, icon: '💵', color: 'from-emerald-500 to-green-700' },
  { id: 1, name: 'Ferris Wheel', label: 'Ferris wheel', rewardCoins: 50000, icon: '🎡', color: 'from-amber-500 to-orange-700' },
  { id: 2, name: 'SuperCar Gold', label: 'SuperCar', rewardCoins: 250000, icon: '🏎️', color: 'from-yellow-400 to-amber-600' },
  { id: 3, name: 'Luxury Wristwatch', label: 'Wristwatch', rewardCoins: 10000, icon: '⌚', color: 'from-amber-600 to-yellow-800' },
  { id: 4, name: '$10 Cash Bundle', label: '$10', rewardCoins: 100000, icon: '💸', color: 'from-lime-500 to-emerald-700' },
  { id: 5, name: '$50 Mega Stack', label: '$50', rewardCoins: 500000, icon: '💰', color: 'from-emerald-400 to-teal-700' },
  { id: 6, name: 'Golden Butterfly', label: '$5', rewardCoins: 5000, icon: '🦋', color: 'from-yellow-500 to-amber-700' },
  { id: 7, name: 'Gold Treasure', label: '$20', rewardCoins: 200000, icon: '👑', color: 'from-amber-400 to-orange-600' },
];

export const CHARM_RANKING_LIST: {
  rank: number;
  name: string;
  id: string;
  score: string;
  avatar: string;
  badge: string;
}[] = [];

export const CP_RANKING_LIST: {
  rank: number;
  userA: string;
  userB: string;
  avatarA: string;
  avatarB: string;
  points: string;
  level: string;
}[] = [];

export const FAMILY_RANKING_LIST: {
  rank: number;
  name: string;
  tag: string;
  members: number;
  power: string;
  color: string;
}[] = [];
