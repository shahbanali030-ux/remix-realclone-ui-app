import React from 'react';
import { UserProfileData } from './AuthLoginFlow';
import { resolveAssetUrl } from '../utils/assetRegistry';
import { VipMobilePreviewScreen } from './VipMobilePreviewScreen';

export type SvipTierNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

export interface SvipTierConfig {
  tier: SvipTierNumber;
  code: string;
  spaceCode: string;
  shortUpgradeCode: string;
  upgradeTargetLabel: string;
  upgradeTargetCoins: number;
  mascotTitle: string;
  crestImage: string;
  bannerBgGrad: string;
  bannerBorderGold: string;
  ribbonColor: string;
  leftNeighborRibbonColor: string;
  rightNeighborRibbonColor: string;
  gemColorLight: string;
  gemColorMid: string;
  gemColorDark: string;
  accentGlowRgba: string;
  sectionBgGrad: string;
  seniorRights: {
    icon: string;
    title: string;
    desc: string;
  }[];
}

export const SVIP_TIERS_DATA: Record<SvipTierNumber, SvipTierConfig> = {
  1: {
    tier: 1,
    code: 'VIP1',
    spaceCode: 'VIP 1',
    shortUpgradeCode: 'V1',
    upgradeTargetLabel: '$15',
    upgradeTargetCoins: 150000,
    mascotTitle: 'Silver Frost Pegasus',
    crestImage: resolveAssetUrl('/src/assets/vip_system/vip_crest_1.png'),
    bannerBgGrad: 'linear-gradient(180deg, #0D2D3A 0%, #0A131A 52%, #0A0B0F 100%)',
    bannerBorderGold: '#38BDF8',
    ribbonColor: '#0D2D3A',
    leftNeighborRibbonColor: '#1E293B',
    rightNeighborRibbonColor: '#2D200E',
    gemColorLight: '#BAE6FD',
    gemColorMid: '#38BDF8',
    gemColorDark: '#0369A1',
    accentGlowRgba: 'rgba(56, 189, 248, 0.55)',
    sectionBgGrad: 'linear-gradient(180deg, #0D222D 0%, #0E0F14 38%, #0A0B0F 100%)',
    seniorRights: [
      { icon: '🦄', title: 'VIP 1 Pegasus Frame', desc: 'Unlock & equip the crowned ice-cyan Pegasus avatar frame' },
      { icon: '🛡️', title: 'Anti-Kick Protection', desc: 'Immune to room kick from lower-level users' },
      { icon: '💬', title: 'VIP 1 Chat Bubble', desc: 'Exclusive teal-cyan VIP1 chat bubble in voice rooms' },
      { icon: '🪙', title: '30-Day Extra Coins', desc: 'Get a total of extra 972,000 coins by signing in for 30 days' },
    ],
  },
  2: {
    tier: 2,
    code: 'VIP2',
    spaceCode: 'VIP 2',
    shortUpgradeCode: 'V2',
    upgradeTargetLabel: '$30',
    upgradeTargetCoins: 300000,
    mascotTitle: 'Silver-Gold Crowned Wolf',
    crestImage: resolveAssetUrl('/src/assets/vip_system/vip_crest_2.png'),
    bannerBgGrad: 'linear-gradient(180deg, #2D200E 0%, #15110B 52%, #0A0B0F 100%)',
    bannerBorderGold: '#F59E0B',
    ribbonColor: '#2D200E',
    leftNeighborRibbonColor: '#0D2D3A',
    rightNeighborRibbonColor: '#092C22',
    gemColorLight: '#FEF08A',
    gemColorMid: '#F59E0B',
    gemColorDark: '#78350F',
    accentGlowRgba: 'rgba(245, 158, 11, 0.55)',
    sectionBgGrad: 'linear-gradient(180deg, #21170A 0%, #0E0F14 38%, #0A0B0F 100%)',
    seniorRights: [
      { icon: '🐺', title: 'VIP 2 Wolf Frame', desc: 'Unlock & equip the silver-gold crowned Wolf avatar frame' },
      { icon: '🎙️', title: 'Microphone Effect', desc: 'Animated glowing mic aura on live voice room seats' },
      { icon: '⚡', title: '5% EXP Acceleration', desc: 'Enjoy 5% Exp user experience acceleration every day' },
      { icon: '🪙', title: '30-Day Extra Coins', desc: 'Get a total of extra 1,836,000 coins by signing in for 30 days' },
    ],
  },
  3: {
    tier: 3,
    code: 'VIP3',
    spaceCode: 'VIP 3',
    shortUpgradeCode: 'V3',
    upgradeTargetLabel: '$99.99',
    upgradeTargetCoins: 1000000,
    mascotTitle: 'Emerald-Gold Crowned Tiger',
    crestImage: resolveAssetUrl('/src/assets/vip_system/vip_crest_3.png'),
    bannerBgGrad: 'linear-gradient(180deg, #092C22 0%, #091613 52%, #0A0B0F 100%)',
    bannerBorderGold: '#10B981',
    ribbonColor: '#092C22',
    leftNeighborRibbonColor: '#2D200E',
    rightNeighborRibbonColor: '#27133E',
    gemColorLight: '#A7F3D0',
    gemColorMid: '#10B981',
    gemColorDark: '#064E3B',
    accentGlowRgba: 'rgba(16, 185, 129, 0.58)',
    sectionBgGrad: 'linear-gradient(180deg, #072019 0%, #0E0F14 38%, #0A0B0F 100%)',
    seniorRights: [
      { icon: '🐯', title: 'VIP 3 Emerald Tiger Frame', desc: 'Unlock & equip the emerald & 24k gold Tiger avatar frame' },
      { icon: '👑', title: 'Profile Card Background', desc: 'Exclusive VIP 3 emerald-gold profile skin & chat bubble' },
      { icon: '⚡', title: '10% EXP Acceleration', desc: 'Enjoy 10% Exp user experience acceleration every day' },
      { icon: '🪙', title: '30-Day Extra Coins', desc: 'Get a total of extra 6,480,000 coins by signing in for 30 days' },
    ],
  },
  4: {
    tier: 4,
    code: 'VIP4',
    spaceCode: 'VIP 4',
    shortUpgradeCode: 'V4',
    upgradeTargetLabel: '$300',
    upgradeTargetCoins: 3000000,
    mascotTitle: 'Amethyst-Gold Sovereign Beast',
    crestImage: resolveAssetUrl('/src/assets/vip_system/vip_crest_4.png'),
    bannerBgGrad: 'linear-gradient(180deg, #27133E 0%, #130B1D 52%, #0A0B0F 100%)',
    bannerBorderGold: '#A855F7',
    ribbonColor: '#27133E',
    leftNeighborRibbonColor: '#092C22',
    rightNeighborRibbonColor: '#0E234A',
    gemColorLight: '#E9D5FF',
    gemColorMid: '#A855F7',
    gemColorDark: '#581C87',
    accentGlowRgba: 'rgba(168, 85, 247, 0.60)',
    sectionBgGrad: 'linear-gradient(180deg, #1E0E30 0%, #0E0F14 38%, #0A0B0F 100%)',
    seniorRights: [
      { icon: '🦁', title: 'VIP 4 Amethyst Frame', desc: 'Unlock & equip the royal amethyst & gold Sovereign avatar frame' },
      { icon: '📢', title: 'Room Broadcast', desc: 'Exclusive royal amethyst VIP4 title plaque and chat bubble' },
      { icon: '⚡', title: '10% EXP Acceleration', desc: 'Enjoy 10% Exp user experience acceleration every day' },
      { icon: '🪙', title: '30-Day Extra Coins', desc: 'Get a total of extra 20,250,000 coins by signing in for 30 days' },
    ],
  },
  5: {
    tier: 5,
    code: 'VIP5',
    spaceCode: 'VIP 5',
    shortUpgradeCode: 'V5',
    upgradeTargetLabel: '$700',
    upgradeTargetCoins: 7000000,
    mascotTitle: 'Sapphire-Gold Imperial Griffin',
    crestImage: resolveAssetUrl('/src/assets/vip_system/vip_crest_5.png'),
    bannerBgGrad: 'linear-gradient(180deg, #0E234A 0%, #091224 52%, #0A0B0F 100%)',
    bannerBorderGold: '#3B82F6',
    ribbonColor: '#0E234A',
    leftNeighborRibbonColor: '#27133E',
    rightNeighborRibbonColor: '#3A102D',
    gemColorLight: '#BFDBFE',
    gemColorMid: '#3B82F6',
    gemColorDark: '#1E3A8A',
    accentGlowRgba: 'rgba(59, 130, 246, 0.65)',
    sectionBgGrad: 'linear-gradient(180deg, #0B1B38 0%, #0E0F14 38%, #0A0B0F 100%)',
    seniorRights: [
      { icon: '🦅', title: 'VIP 5 Sapphire Griffin Frame', desc: 'Unlock & equip the electric sapphire & gold Griffin frame' },
      { icon: '🏎️', title: 'Rare Luxury Mounts', desc: '8/14 Noble identifications unlocked with VIP5 sapphire bubble' },
      { icon: '⚡', title: '15% EXP Acceleration', desc: 'Enjoy 15% Exp user experience acceleration every day' },
      { icon: '🪙', title: '30-Day Extra Coins', desc: 'Get a total of extra 46,980,000 coins by signing in for 30 days' },
    ],
  },
  6: {
    tier: 6,
    code: 'VIP6',
    spaceCode: 'VIP 6',
    shortUpgradeCode: 'V6',
    upgradeTargetLabel: '$1500',
    upgradeTargetCoins: 15000000,
    mascotTitle: 'Magenta-Gold Imperial Lion',
    crestImage: resolveAssetUrl('/src/assets/vip_system/vip_crest_6.png'),
    bannerBgGrad: 'linear-gradient(180deg, #3A102D 0%, #190915 52%, #0A0B0F 100%)',
    bannerBorderGold: '#EC4899',
    ribbonColor: '#3A102D',
    leftNeighborRibbonColor: '#0E234A',
    rightNeighborRibbonColor: '#3D180A',
    gemColorLight: '#FBCFE8',
    gemColorMid: '#EC4899',
    gemColorDark: '#831843',
    accentGlowRgba: 'rgba(236, 72, 153, 0.68)',
    sectionBgGrad: 'linear-gradient(180deg, #2B0C21 0%, #0E0F14 38%, #0A0B0F 100%)',
    seniorRights: [
      { icon: '🦁', title: 'VIP 6 Imperial Lion Frame', desc: 'Unlock & equip the magenta-ruby & 24k gold Lion King frame' },
      { icon: '🌌', title: 'Nickname Streamer', desc: '9/14 Noble identifications unlocked with VIP6 crimson bubble' },
      { icon: '⚡', title: '15% EXP Acceleration', desc: 'Enjoy 15% Exp user experience acceleration every day' },
      { icon: '🪙', title: '30-Day Extra Coins', desc: 'Get a total of extra 101,250,000 coins by signing in for 30 days' },
    ],
  },
  7: {
    tier: 7,
    code: 'VIP7',
    spaceCode: 'VIP 7',
    shortUpgradeCode: 'V7',
    upgradeTargetLabel: '$5000',
    upgradeTargetCoins: 50000000,
    mascotTitle: 'Supreme Solar Flame Phoenix',
    crestImage: resolveAssetUrl('/src/assets/vip_system/vip_crest_7.png'),
    bannerBgGrad: 'linear-gradient(180deg, #3D180A 0%, #1B0C08 52%, #0A0B0F 100%)',
    bannerBorderGold: '#EF4444',
    ribbonColor: '#3D180A',
    leftNeighborRibbonColor: '#3A102D',
    rightNeighborRibbonColor: '#0D2D3A',
    gemColorLight: '#FEF08A',
    gemColorMid: '#EF4444',
    gemColorDark: '#7F1D1D',
    accentGlowRgba: 'rgba(239, 68, 68, 0.75)',
    sectionBgGrad: 'linear-gradient(180deg, #2D1107 0%, #0E0F14 38%, #0A0B0F 100%)',
    seniorRights: [
      { icon: '🔥', title: 'VIP 7 Solar Phoenix Frame', desc: 'Unlock & equip the supreme fiery crimson-gold Phoenix frame' },
      { icon: '👑', title: 'All 14/14 Noble Perks', desc: 'Full server announcement, room cover frame, page skin & rare mounts' },
      { icon: '⚡', title: '20% EXP Acceleration', desc: 'Enjoy 20% Exp user experience acceleration every day' },
      { icon: '🪙', title: '30-Day Extra Coins', desc: 'Get a total of extra 324,000,000 coins by signing in for 30 days' },
    ],
  },
  8: {
    tier: 7,
    code: 'VIP7',
    spaceCode: 'VIP 7',
    shortUpgradeCode: 'V7',
    upgradeTargetLabel: '$5000',
    upgradeTargetCoins: 50000000,
    mascotTitle: 'Supreme Solar Flame Phoenix',
    crestImage: resolveAssetUrl('/src/assets/vip_system/vip_crest_7.png'),
    bannerBgGrad: 'linear-gradient(180deg, #3D180A 0%, #1B0C08 52%, #0A0B0F 100%)',
    bannerBorderGold: '#EF4444',
    ribbonColor: '#3D180A',
    leftNeighborRibbonColor: '#3A102D',
    rightNeighborRibbonColor: '#0D2D3A',
    gemColorLight: '#FEF08A',
    gemColorMid: '#EF4444',
    gemColorDark: '#7F1D1D',
    accentGlowRgba: 'rgba(239, 68, 68, 0.75)',
    sectionBgGrad: 'linear-gradient(180deg, #2D1107 0%, #0E0F14 38%, #0A0B0F 100%)',
    seniorRights: [
      { icon: '🔥', title: 'VIP 7 Solar Phoenix Frame', desc: 'Unlock & equip the supreme fiery crimson-gold Phoenix frame' },
      { icon: '👑', title: 'All 14/14 Noble Perks', desc: 'Full server announcement, room cover frame, page skin & rare mounts' },
      { icon: '⚡', title: '20% EXP Acceleration', desc: 'Enjoy 20% Exp user experience acceleration every day' },
      { icon: '🪙', title: '30-Day Extra Coins', desc: 'Get a total of extra 324,000,000 coins by signing in for 30 days' },
    ],
  },
};

export interface VipPrivilegeCardData {
  id: string;
  icon: string;
  title: string;
  minTier: SvipTierNumber;
  tag: string;
  desc: string;
}

export const EXCLUSIVE_14_PRIVILEGES: VipPrivilegeCardData[] = [
  {
    id: 'awesome_entrance',
    icon: '🚀',
    title: 'Awesome entrance',
    minTier: 1,
    tag: 'Entry Show',
    desc: 'Cinematic animated entrance arrival in voice party rooms',
  },
  {
    id: 'gift_tassel',
    icon: '🪢',
    title: 'Special Gift Tassel',
    minTier: 1,
    tag: 'Gift FX',
    desc: 'Royal golden tassel badge attached to sent room gifts',
  },
  {
    id: 'mic_effect',
    icon: '🎙️',
    title: 'Microphone effect',
    minTier: 2,
    tag: 'Voice Halo',
    desc: 'Glowing animated sound wave rings and mic ripple aura',
  },
  {
    id: 'profile_bg',
    icon: '🖼️',
    title: 'Profile card background',
    minTier: 3,
    tag: 'Card Skin',
    desc: 'Custom luxury wallpaper theme displayed on your profile card',
  },
  {
    id: 'rare_cars',
    icon: '🏎️',
    title: 'Rare cars',
    minTier: 5,
    tag: 'Mounts',
    desc: 'Rare supercar mount with embedded arrival sound effect',
  },
  {
    id: 'page_skin',
    icon: '🎨',
    title: 'Page skin',
    minTier: 7,
    tag: 'UI Theme',
    desc: 'Noble gold and jewel room wallpaper and interface skin',
  },
  {
    id: 'all_server_announcement',
    icon: '📢',
    title: 'All server announcement',
    minTier: 7,
    tag: 'Broadcast',
    desc: 'Cross-room scrolling marquee announcement upon entry',
  },
  {
    id: 'regional_floating',
    icon: '🌊',
    title: 'Regional floating',
    minTier: 7,
    tag: 'Floating FX',
    desc: 'Floating fireworks and regional banner across active channels',
  },
  {
    id: 'room_cover_frame',
    icon: '👑',
    title: 'Room cover frame',
    minTier: 7,
    tag: 'Room Badge',
    desc: 'Gold filigree ornate border around your hosted room posters',
  },
  {
    id: 'stealth_invisibility',
    icon: '🕶️',
    title: 'Stealth Invisibility',
    minTier: 2,
    tag: 'Stealth',
    desc: 'Enter voice rooms silently without footprint notifications',
  },
  {
    id: 'anti_kick',
    icon: '🛡️',
    title: 'Anti-Kick Immunity',
    minTier: 1,
    tag: 'Security',
    desc: 'Immune to room kicks and bans from lower-tier users',
  },
  {
    id: 'mute_protection',
    icon: '🚫',
    title: 'Mute Protection',
    minTier: 3,
    tag: 'Mic Safe',
    desc: 'Protected from mic silencing by non-host room moderators',
  },
  {
    id: 'free_family',
    icon: '🏰',
    title: 'Free Family Guild',
    minTier: 2,
    tag: 'Guild',
    desc: 'Create an official voice party family guild with 0 coin fee',
  },
  {
    id: 'vip_butler',
    icon: '🛎️',
    title: 'Dedicated VIP Butler',
    minTier: 5,
    tag: 'Concierge',
    desc: '24/7 priority customer service hotline for instant care',
  },
];

interface SvipCenterModalProps {
  userCoins: number;
  onAddCoins: (amount: number) => void;
  userProfile?: UserProfileData;
  onOpenShopModal?: () => void;
  onClose: () => void;
}

export const SvipCenterModal: React.FC<SvipCenterModalProps> = ({
  userCoins,
  onAddCoins,
  onOpenShopModal,
  onClose,
}) => {
  return (
    <div
      className="fixed inset-0 z-[80] bg-black/80 backdrop-blur-[2px] flex items-center justify-center p-0 select-none animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="app-viewport-shell bg-[#0A0B0F] border border-white/10 shadow-[0_24px_64px_rgba(0,0,0,0.95)] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <VipMobilePreviewScreen
          userCoins={userCoins}
          onSpendCoins={(spent) => onAddCoins(-Math.abs(spent))}
          onClose={onClose}
          onOpenShopModal={onOpenShopModal}
          isEmbeddedInAdmin={true}
        />
      </div>
    </div>
  );
};
