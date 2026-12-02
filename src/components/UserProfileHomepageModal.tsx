import React, { useState, useEffect, useRef } from 'react';
import { ASSETS, type RoomItem } from '../data/mockData';
import { IndiaFlagIcon } from './RoomCoverPosters';
import {
  loadGlobalCurrentUser,
  syncGlobalCurrentUser,
  type FrameAnimationStyle,
  type UserProfileData,
} from './AuthLoginFlow';
import {
  ProfileAvatarFrameRenderer,
  ProfileEquippedTagsRow,
  ShopItemPreviewGraphic,
  ONE_TAP_SHOP_POPULATOR_ITEMS,
  triggerEntryEffect,
} from './ShopAdminSystem';
import { GiftArtworkRenderer, GoldStarCoinIcon } from './RoomGiftPanel';
import { formatRankingScore, recordRealRankingGift, type RankingEntry } from '../data/rankingStore';
import {
  APP_REAL_GIFTS_CATALOG,
  COVER_BACKGROUND_PRESETS,
  addMomentPostForCurrentUser,
  createAndJoinCustomFamily,
  getRealFamiliesDirectory,
  joinFamilyForCurrentUser,
  leaveFamilyForCurrentUser,
  recordRealGiftReceived,
  resolveFullUserProfile,
  resolveRoomById,
  sendDirectMessageToProfile,
  toggleFollowUserProfile,
  toggleLikeOnProfileMoment,
  updateCurrentUserCoverAndTheme,
  type ProfileCardHeaderTheme,
  type RealProfileCarItem,
  type RealProfileFrameItem,
  type RealReceivedGiftEntry,
  type ResolvedUserProfileRecord,
} from '../data/userProfileStore';
import { resolveAssetUrl } from '../utils/assetRegistry';
import { playUIClick } from '../utils/uiSound';
import {
  encodeShopFrameStyleForCloud,
  getHydratedRealUserBackpack,
  toggleEquipRealUserBackpackItem,
} from '../lib/firebase';
import { MedalEmblemGraphic } from './MedalOfHonorModal';

export interface ProfileLookupTarget {
  uid?: string;
  name?: string;
  avatar?: string;
  rankingEntry?: RankingEntry;
  activeRoomId?: string | null;
}

interface UserProfileHomepageModalProps {
  target: ProfileLookupTarget;
  currentUserProfile?: UserProfileData;
  userCoins: number;
  onSpendCoins: (amount: number) => void;
  onClose: () => void;
  onEnterRoom?: (room: RoomItem) => void;
  onOpenShopModal?: () => void;
  onOpenVipCenter?: () => void;
  onOpenFamilyHome?: (familyId: string) => void;
  onSelectOtherUser?: (nextTarget: ProfileLookupTarget) => void;
  onOpenMedalOfHonor?: (target?: { uid?: string; name?: string }) => void;
}

const QUICK_PROFILE_GIFT_IDS = [
  'pink-carousel',
  'jewelry-box',
  'colorful-crown',
  'pumpkin-carriage',
  'fresh-flowers',
  'purple-rose',
  'crystal-bloom',
  'fire-sports-car',
  'obsidian-dragon',
];

export const UserProfileHomepageModal: React.FC<UserProfileHomepageModalProps> = ({
  target,
  currentUserProfile,
  userCoins,
  onSpendCoins,
  onClose,
  onEnterRoom,
  onOpenShopModal,
  onOpenVipCenter,
  onOpenFamilyHome,
  onSelectOtherUser,
  onOpenMedalOfHonor,
}) => {
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const coverUploadInputRef = useRef<HTMLInputElement | null>(null);

  const [scrolledHeader, setScrolledHeader] = useState(false);
  const [activeSubTab, setActiveSubTab] = useState<'about' | 'trends' | 'relations'>('about');
  const [refreshTick, setRefreshTick] = useState(0);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Interactive Sub-Sheets inside Profile Homepage
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [showCoverEditor, setShowCoverEditor] = useState(false);
  const [showChatGiftSheet, setShowChatGiftSheet] = useState(false);
  const [showFamilySheet, setShowFamilySheet] = useState(false);
  const [selectedGiftCard, setSelectedGiftCard] = useState<RealReceivedGiftEntry | null>(null);
  const [selectedCarPreview, setSelectedCarPreview] = useState<RealProfileCarItem | null>(null);

  // Form states
  const [editNickname, setEditNickname] = useState('');
  const [editBio, setEditBio] = useState('');
  const [chatText, setChatText] = useState('');
  const [momentDraft, setMomentDraft] = useState('');
  const [newFamilyName, setNewFamilyName] = useState('');
  const [newFamilyTag, setNewFamilyTag] = useState('');

  useEffect(() => {
    const bump = () => setRefreshTick((t) => t + 1);
    window.addEventListener('waki-user-profiles-updated', bump);
    window.addEventListener('waki-medal-kit-updated', bump);
    window.addEventListener('global-user-profile-synced', bump);
    window.addEventListener('store-assets-updated', bump);
    window.addEventListener('waki-real-backpack-updated', bump);
    return () => {
      window.removeEventListener('waki-user-profiles-updated', bump);
      window.removeEventListener('waki-medal-kit-updated', bump);
      window.removeEventListener('global-user-profile-synced', bump);
      window.removeEventListener('store-assets-updated', bump);
      window.removeEventListener('waki-real-backpack-updated', bump);
    };
  }, []);

  const profile: ResolvedUserProfileRecord = React.useMemo(
    () =>
      resolveFullUserProfile({
        uid: target.uid,
        name: target.name,
        avatar: target.avatar,
        rankingEntry: target.rankingEntry,
        activeRoomId: target.activeRoomId,
        currentUser: currentUserProfile,
      }),
    [target, currentUserProfile, refreshTick]
  );

  useEffect(() => {
    setEditNickname(profile.nickname);
    setEditBio(profile.bio);
  }, [profile.uid, profile.nickname, profile.bio]);

  useEffect(() => {
    if (!profile.uid || profile.uid === '00000000') return;
    let active = true;
    void getHydratedRealUserBackpack(profile.uid).then(() => {
      if (active) {
        setRefreshTick((t) => t + 1);
      }
    });
    return () => {
      active = false;
    };
  }, [profile.uid]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 2300);
  };

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const top = e.currentTarget.scrollTop;
    const nextScrolled = top >= 250;
    if (nextScrolled !== scrolledHeader) {
      setScrolledHeader(nextScrolled);
    }
  };

  const handleCopyId = () => {
    playUIClick('toggle');
    const code = profile.sidTag ? profile.sidTag.code : profile.uid;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(code).catch(() => {});
    }
    showToast(`✅ ID ${code} Copied!`);
  };

  const handleToggleFollow = () => {
    playUIClick('reward');
    if (profile.isSelf) {
      showToast('✨ This is your own official profile');
      return;
    }
    const nowFollowed = toggleFollowUserProfile(profile.uid);
    showToast(nowFollowed ? `💛 Followed ${profile.nickname}!` : `Unfollowed ${profile.nickname}`);
  };

  const handleEnterUserLiveRoom = (roomId?: string | null) => {
    const found = resolveRoomById(roomId || profile.activeRoomId);
    if (!found) {
      showToast('No active room right now');
      return;
    }
    playUIClick('nav');
    onClose();
    onEnterRoom?.(found);
  };

  const handleEquipFrameOnSelf = async (frameItem: RealProfileFrameItem) => {
    playUIClick('reward');
    if (!profile.isSelf) {
      showToast(`🖼️ ${frameItem.name}`);
      return;
    }
    const current = loadGlobalCurrentUser();
    const isFrameRemoved =
      current.equippedFrame === 'none' ||
      (!current.equippedFrame && current.frameStyle === 'none');
    const isCurrentlyEquipped =
      !isFrameRemoved &&
      (Boolean(frameItem.isEquipped) ||
        (frameItem.id.startsWith('pin-anim-frame-') &&
          (current.equippedFrame === frameItem.frameStyle ||
            current.frameStyle === frameItem.frameStyle)) ||
        current.equippedBackpackItems?.frame === frameItem.id);
    const nextEquip = !isCurrentlyEquipped;

    if (frameItem.backpackId) {
      await toggleEquipRealUserBackpackItem({
        ownerAppUid: profile.uid,
        backpackId: frameItem.backpackId,
        equip: nextEquip,
      });
    }

    if (!nextEquip) {
      syncGlobalCurrentUser({
        ...current,
        frameStyle: 'none',
        equippedFrame: 'none',
        customFrameUrl: null,
        equippedBackpackItems: {
          ...current.equippedBackpackItems!,
          frame: null,
        },
      });
      setRefreshTick((t) => t + 1);
      showToast('Frame removed from DP');
      return;
    }

    const isPinStarter = frameItem.id.startsWith('pin-anim-frame-');
    const encodedStyle = (
      isPinStarter ? frameItem.frameStyle : encodeShopFrameStyleForCloud(frameItem.id)
    ) as FrameAnimationStyle;
    syncGlobalCurrentUser({
      ...current,
      frameStyle: encodedStyle,
      equippedFrame: encodedStyle,
      customFrameUrl: isPinStarter ? null : frameItem.customFrameUrl || null,
      equippedBackpackItems: {
        ...current.equippedBackpackItems!,
        frame: frameItem.id,
      },
    });
    setRefreshTick((t) => t + 1);
    showToast(`✨ Equipped Frame: ${frameItem.name}`);
  };

  const handlePreviewOrEquipCar = async (carItem: RealProfileCarItem) => {
    playUIClick('reward');
    setSelectedCarPreview(carItem);

    // Trigger real full-screen entry overlay if custom URL or Shop image exists
    if (carItem.effectUrl) {
      triggerEntryEffect({
        id: carItem.id,
        name: carItem.name,
        thumbnailDataUrl: carItem.effectUrl,
        svgaUrl: carItem.effectUrl,
        format: (carItem.effectFormat as 'JPG' | 'PNG' | 'SVGA' | 'MP4') || 'JPG',
      });
    }

    if (profile.isSelf) {
      const current = loadGlobalCurrentUser();
      const nextEquip = !carItem.isEquipped;
      if (carItem.backpackId) {
        await toggleEquipRealUserBackpackItem({
          ownerAppUid: profile.uid,
          backpackId: carItem.backpackId,
          equip: nextEquip,
        });
      }
      if (!nextEquip) {
        syncGlobalCurrentUser({
          ...current,
          equippedCar: undefined,
          equippedEntryMount: undefined,
          equippedEntryEffectUrl: null,
          equippedEntryEffectName: undefined,
          equippedBackpackItems: {
            ...current.equippedBackpackItems!,
            car: null,
            entrance: null,
          },
        });
        setRefreshTick((t) => t + 1);
        showToast(`Entry unequipped: ${carItem.name}`);
        return;
      }
      syncGlobalCurrentUser({
        ...current,
        equippedCar: carItem.id,
        equippedEntryMount: carItem.entryMount || current.equippedEntryMount,
        equippedEntryEffectUrl: carItem.effectUrl || null,
        equippedEntryEffectName: carItem.name,
        equippedEntryEffectFormat: carItem.effectFormat || 'PNG',
        equippedBackpackItems: {
          ...current.equippedBackpackItems!,
          car: carItem.id,
        },
      });
      setRefreshTick((t) => t + 1);
      showToast(`🏎️ Equipped Entry: ${carItem.name}`);
    } else {
      showToast(`🏎️ Previewing ${profile.nickname}'s ${carItem.name}`);
    }
  };

  const handleSendRealGiftToProfile = (giftId: string, qty = 1) => {
    const meta = APP_REAL_GIFTS_CATALOG[giftId];
    if (!meta) return;
    const totalCost = meta.price * qty;
    if (userCoins < totalCost) {
      showToast(`⚠️ Need ${totalCost.toLocaleString()} coins to send ${meta.name}`);
      return;
    }

    playUIClick('reward');
    onSpendCoins(totalCost);
    const current = loadGlobalCurrentUser();

    recordRealGiftReceived({
      recipientUid: profile.uid,
      recipientName: profile.nickname,
      recipientAvatar: profile.avatar,
      giftId: meta.id,
      giftName: meta.name,
      giftPrice: meta.price,
      quantity: qty,
      senderName: current.nickname || 'Supporter',
    });

    const targetRoom = resolveRoomById(profile.activeRoomId);
    recordRealRankingGift({
      coinsSpent: totalCost,
      room: targetRoom,
    });

    sendDirectMessageToProfile({
      targetUid: profile.uid,
      text: `Sent ${meta.name} x${qty} 🎁`,
      giftId: meta.id,
      giftName: meta.name,
      giftQty: qty,
    });

    setSelectedGiftCard(null);
    setRefreshTick((t) => t + 1);
    showToast(`🎁 Sent ${meta.name} x${qty} to ${profile.nickname}!`);
  };

  const handleSendChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatText.trim()) return;
    playUIClick('nav');
    sendDirectMessageToProfile({
      targetUid: profile.uid,
      text: chatText.trim(),
    });
    setChatText('');
    setRefreshTick((t) => t + 1);
  };

  const handleCoverUploadFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateCurrentUserCoverAndTheme({ coverPhotoUrl: reader.result });
        setRefreshTick((t) => t + 1);
        showToast('🖼️ Cover Background Updated!');
      }
    };
    reader.readAsDataURL(file);
  };

  // Header top gradient band matching Screenshot 1's #FEE31A -> #FFF799 -> #FFFFFF (or user's equipped theme!)
  const getHeaderCardTopGradient = (theme: ProfileCardHeaderTheme) => {
    switch (theme) {
      case 'shop_card_bg':
        return 'linear-gradient(180deg, #C084FC 0%, #E9D5FF 58%, #FFFFFF 100%)';
      case 'rose_wing':
        return 'linear-gradient(180deg, #F9A8D4 0%, #FCE7F3 58%, #FFFFFF 100%)';
      case 'royal_gold':
        return 'linear-gradient(180deg, #F59E0B 0%, #FEF08A 58%, #FFFFFF 100%)';
      case 'emerald_palace':
        return 'linear-gradient(180deg, #2DD4BF 0%, #CCFBF1 58%, #FFFFFF 100%)';
      case 'sapphire_palace':
        return 'linear-gradient(180deg, #38BDF8 0%, #E0F2FE 58%, #FFFFFF 100%)';
      case 'classic_yellow':
      default:
        return 'linear-gradient(180deg, #FEE31A 0%, #FFF799 56%, #FFFFFF 100%)';
    }
  };

  // Renders 3-Star / 2-Star / 1-Star Gift Card matching Screenshot 4 1:1
  const renderTieredGiftCard = (gift: RealReceivedGiftEntry) => {
    const tierStyles =
      gift.stars === 3
        ? {
            outerBg: 'linear-gradient(180deg, #F59E45 0%, #DF6A20 100%)',
            outerBorder: '#C8520B',
            innerBg: 'linear-gradient(180deg, #FFF7ED 0%, #FDE3C8 100%)',
            innerBorder: '#FDBA74',
            starFill: '#FACC15',
            starStroke: '#9A3412',
            ribbonBg: 'rgba(154, 52, 18, 0.88)',
            nameColor: '#7C2D12',
          }
        : gift.stars === 2
        ? {
            outerBg: 'linear-gradient(180deg, #7DD3E8 0%, #489FB5 100%)',
            outerBorder: '#2C7A90',
            innerBg: 'linear-gradient(180deg, #F0FDFF 0%, #D5F3FA 100%)',
            innerBorder: '#A5F3FC',
            starFill: '#FDE047',
            starStroke: '#155E75',
            ribbonBg: 'rgba(21, 94, 117, 0.88)',
            nameColor: '#164E63',
          }
        : {
            outerBg: 'linear-gradient(180deg, #CC8B82 0%, #A35E56 100%)',
            outerBorder: '#7F423B',
            innerBg: 'linear-gradient(180deg, #FFF5F4 0%, #F6DFDC 100%)',
            innerBorder: '#FECACA',
            starFill: '#FDE047',
            starStroke: '#7F1D1D',
            ribbonBg: 'rgba(127, 66, 59, 0.88)',
            nameColor: '#69302A',
          };

    return (
      <button
        key={gift.id}
        type="button"
        onClick={() => {
          playUIClick('toggle');
          setSelectedGiftCard(gift);
        }}
        className="relative rounded-[13px] p-[4px] flex flex-col items-center shadow-[0_3px_8px_rgba(0,0,0,0.1)] active:scale-95 transition-transform focus:outline-none"
        style={{
          background: tierStyles.outerBg,
          border: `1.5px solid ${tierStyles.outerBorder}`,
        }}
      >
        {/* Top Ornate Star Crest Pill (★★★ / ★★ / ★) */}
        <div className="flex items-center justify-center gap-0.5 py-[1.5px]">
          {Array.from({ length: gift.stars }).map((_, sIdx) => (
            <svg key={sIdx} className="w-[11px] h-[11px] drop-shadow-2xs" viewBox="0 0 20 20">
              <polygon
                points="10,1.5 12.6,6.8 18.5,7.6 14.2,11.7 15.2,17.5 10,14.7 4.8,17.5 5.8,11.7 1.5,7.6 7.4,6.8"
                fill={tierStyles.starFill}
                stroke={tierStyles.starStroke}
                strokeWidth="1.3"
              />
            </svg>
          ))}
        </div>

        {/* Inner Double-Rimmed Artwork Well */}
        <div
          className="w-full rounded-[9px] pt-2 pb-1.5 px-1.5 flex flex-col items-center relative overflow-hidden"
          style={{
            background: tierStyles.innerBg,
            border: `1px solid ${tierStyles.innerBorder}`,
          }}
        >
          {/* Count Pill Top-Right */}
          <span
            className="absolute top-1 right-1 px-1.5 py-[0.5px] rounded-full text-[9px] font-black text-white leading-tight tabular-nums shadow-2xs"
            style={{ background: tierStyles.ribbonBg }}
          >
            x{gift.count}
          </span>

          {/* Crisp 3D App Gift Artwork */}
          <div className="w-[54px] h-[54px] flex items-center justify-center my-0.5">
            <GiftArtworkRenderer giftId={gift.id} size="normal" />
          </div>

          {/* Gift Name */}
          <span
            className="w-full text-[10px] font-extrabold truncate text-center leading-tight mt-0.5"
            style={{ color: tierStyles.nameColor }}
          >
            {gift.name}
          </span>
        </div>
      </button>
    );
  };

  // Renders Car / Entry Mount Tile inside `car (N)`
  const renderCarTileGraphic = (car: RealProfileCarItem) => {
    if (car.entryMount) {
      const matchedCatalog = ONE_TAP_SHOP_POPULATOR_ITEMS.find(
        (it) => it.entryMount === car.entryMount
      );
      if (matchedCatalog) {
        return <ShopItemPreviewGraphic item={matchedCatalog} userAvatar={profile.avatar} />;
      }
    }
    if (car.previewImage) {
      if (car.effectFormat === 'MP4') {
        return (
          <video
            src={resolveAssetUrl(car.previewImage)}
            autoPlay
            loop
            muted
            playsInline
            className="w-[54px] h-[54px] rounded-[10px] object-contain"
          />
        );
      }
      return (
        <img
          src={resolveAssetUrl(car.previewImage)}
          alt={car.name}
          decoding="sync"
          loading="eager"
          referrerPolicy="no-referrer"
          className="w-[54px] h-[54px] rounded-[10px] object-contain"
        />
      );
    }
    return <span className="text-2xl">🏎️</span>;
  };

  const familiesList = getRealFamiliesDirectory();

  return (
    <div className="fixed inset-0 z-[75] flex items-center justify-center bg-black/75">
      <div className="app-viewport-shell bg-white flex flex-col overflow-hidden shadow-2xl select-none">
        {/* Hidden File Input for Cover Photo Upload on Own Profile */}
        <input
          ref={coverUploadInputRef}
          type="file"
          accept="image/*"
          onChange={handleCoverUploadFile}
          className="hidden"
        />

        {/* Instant Toast */}
        {toastMsg && (
          <div className="absolute top-14 left-1/2 -translate-x-1/2 z-[95] px-3.5 py-1.5 rounded-full bg-black/85 text-[#FDE047] text-[11.5px] font-bold shadow-lg border border-[#FACC15]/50 whitespace-nowrap pointer-events-none">
            {toastMsg}
          </div>
        )}

        {/* ================= 1. FIXED / STICKY TOP NAVIGATION BAR ================= */}
        <div
          className={`absolute top-0 left-0 right-0 min-h-[46px] px-3 pt-[max(6px,env(safe-area-inset-top))] pb-1.5 flex items-center justify-between z-40 transition-colors duration-150 ${
            scrolledHeader
              ? 'bg-white border-b border-gray-100 text-[#1E1E1E] shadow-[0_1px_4px_rgba(0,0,0,0.04)]'
              : 'bg-transparent text-white'
          }`}
        >
          <button
            type="button"
            onClick={() => {
              playUIClick('nav');
              onClose();
            }}
            aria-label="Back"
            className={`w-8 h-8 rounded-full flex items-center justify-center active:scale-90 transition-transform ${
              scrolledHeader ? 'text-[#1E1E1E]' : 'bg-black/25 text-white'
            }`}
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none">
              <path
                d="M15 19L8 12L15 5"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>

          {/* Center Nickname appears smoothly when scrolled (matches Screenshots 2, 3, 4) */}
          <div
            className={`text-[15.5px] font-extrabold truncate max-w-[210px] transition-opacity duration-150 ${
              scrolledHeader ? 'opacity-100 text-[#1E1E1E]' : 'opacity-0 pointer-events-none'
            }`}
          >
            {profile.nickname}
          </div>

          <button
            type="button"
            onClick={() => {
              playUIClick('toggle');
              setShowMoreMenu((prev) => !prev);
            }}
            aria-label="More Options"
            className={`w-8 h-8 rounded-full flex items-center justify-center active:scale-90 transition-transform ${
              scrolledHeader ? 'text-[#1E1E1E]' : 'bg-black/25 text-white'
            }`}
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
              <circle cx="12" cy="5.5" r="1.8" />
              <circle cx="12" cy="12" r="1.8" />
              <circle cx="12" cy="18.5" r="1.8" />
            </svg>
          </button>
        </div>

        {/* Top-Right Dropdown Menu (⋮) */}
        {showMoreMenu && (
          <div
            className="absolute inset-0 z-50 bg-black/20"
            onClick={() => setShowMoreMenu(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute top-[calc(48px+env(safe-area-inset-top))] right-3 w-[188px] rounded-2xl bg-white shadow-xl border border-gray-100 py-1.5 overflow-hidden text-[#1E1E1E]"
            >
              <button
                type="button"
                onClick={() => {
                  setShowMoreMenu(false);
                  handleCopyId();
                }}
                className="w-full px-3.5 py-2.5 text-left text-[12.5px] font-semibold hover:bg-gray-50 flex items-center gap-2"
              >
                <span>❐</span>
                <span>Copy User ID ({profile.uid})</span>
              </button>
              {profile.isSelf && (
                <button
                  type="button"
                  onClick={() => {
                    setShowMoreMenu(false);
                    setShowCoverEditor(true);
                  }}
                  className="w-full px-3.5 py-2.5 text-left text-[12.5px] font-semibold hover:bg-gray-50 flex items-center gap-2"
                >
                  <span>🖼️</span>
                  <span>Change Cover &amp; Edit</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setShowMoreMenu(false);
                  setShowFamilySheet(true);
                }}
                className="w-full px-3.5 py-2.5 text-left text-[12.5px] font-semibold hover:bg-gray-50 flex items-center gap-2"
              >
                <span>🛡️</span>
                <span>
                  {profile.joinedFamily
                    ? `Family: ${profile.joinedFamily.name}`
                    : profile.isSelf
                    ? 'Join a Family'
                    : 'No Family Joined'}
                </span>
              </button>
              {profile.isSelf && onOpenVipCenter && (
                <button
                  type="button"
                  onClick={() => {
                    setShowMoreMenu(false);
                    onClose();
                    onOpenVipCenter();
                  }}
                  className="w-full px-3.5 py-2.5 text-left text-[12.5px] font-semibold hover:bg-gray-50 flex items-center gap-2"
                >
                  <span>👑</span>
                  <span>VIP Noble Center</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* ================= 2. MAIN SCROLLABLE TOP-TO-BOTTOM BODY ================= */}
        <div
          ref={scrollContainerRef}
          onScroll={handleScroll}
          className="flex-1 min-h-0 overflow-y-auto overscroll-y-contain overflow-x-hidden pb-[calc(78px+env(safe-area-inset-bottom))] bg-white relative"
        >
          {/* A. TOP FULL-BLEED COVER PHOTO ("kay bagraund lagaya") */}
          <div className="relative w-full h-[374px] bg-[#141824] overflow-hidden">
            <img
              src={profile.coverPhotoUrl}
              alt={`${profile.nickname} Cover`}
              decoding="sync"
              loading="eager"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-[50%_20%]"
            />
            <div
              className="absolute inset-x-0 top-0 h-[72px] pointer-events-none"
              style={{
                background: 'linear-gradient(180deg, rgba(0,0,0,0.45) 0%, rgba(0,0,0,0) 100%)',
              }}
            />

            {/* Own Profile Quick Cover Change Pill */}
            {profile.isSelf && (
              <button
                type="button"
                onClick={() => {
                  playUIClick('toggle');
                  setShowCoverEditor(true);
                }}
                className="absolute right-3 bottom-10 z-20 px-2.5 py-1 rounded-full bg-black/55 text-white text-[10.5px] font-bold border border-white/25 flex items-center gap-1 active:scale-95 transition-transform"
              >
                <span>📷</span>
                <span>Cover / BG</span>
              </button>
            )}
          </div>

          {/* B. CURVED PROFILE HEADER CARD (Matches Screenshot 1) */}
          <div
            className="relative z-10 -mt-[28px] rounded-t-[26px] pt-3 pb-2 px-4"
            style={{
              background: getHeaderCardTopGradient(profile.cardTheme),
            }}
          >
            {/* Top Row: Left Framed DP + Right REAL VIP Crest (ONLY if vipLevel >= 1!) */}
            <div className="flex items-start justify-between">
              <div className="-mt-[38px] ml-2.5 relative z-20">
                <ProfileAvatarFrameRenderer
                  userProfile={profile.userProfileForFrame}
                  size="lg"
                  onClick={() => {
                    if (profile.isSelf) {
                      setShowCoverEditor(true);
                    } else {
                      showToast(`👤 ${profile.nickname} • ID:${profile.uid}`);
                    }
                  }}
                />
              </div>

              {/* Right Side: Strictly REAL VIP Crest (Hidden if user has vipLevel === 0!) */}
              <div className="pt-0.5 flex items-center gap-2">
                {profile.vipLevel >= 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      playUIClick('reward');
                      if (onOpenVipCenter && profile.isSelf) {
                        onClose();
                        onOpenVipCenter();
                      } else {
                        showToast(`👑 Real VIP ${Math.min(7, profile.vipLevel)} Noble Member`);
                      }
                    }}
                    className="relative flex items-center gap-1.5 px-2 py-0.5 rounded-full active:scale-95 transition-transform"
                  >
                    <img
                      src={resolveAssetUrl(
                        `/src/assets/vip_system/vip_crest_${Math.min(7, profile.vipLevel)}.webp`
                      )}
                      alt={`VIP ${Math.min(7, profile.vipLevel)}`}
                      decoding="sync"
                      loading="eager"
                      referrerPolicy="no-referrer"
                      className="w-[56px] h-[56px] object-contain drop-shadow-[0_3px_8px_rgba(180,83,9,0.38)]"
                    />
                  </button>
                )}
              </div>
            </div>

            {/* Identity Row 1: Real Nickname + Gender/Age + Crystal Lv Pill + Country Flag */}
            <div className="mt-2 flex items-center flex-wrap gap-1.5">
              <h1 className="text-[18.5px] font-extrabold text-[#1E1E1E] leading-tight tracking-tight">
                {profile.nickname}
              </h1>

              {/* Gender + Age Pill */}
              <span
                className="inline-flex items-center gap-0.5 px-2 py-[1.5px] rounded-full text-white text-[10.5px] font-extrabold leading-none shadow-2xs tabular-nums"
                style={{
                  background:
                    profile.gender === 'female'
                      ? 'linear-gradient(90deg, #FF75A0 0%, #FB568A 100%)'
                      : 'linear-gradient(90deg, #38BDF8 0%, #0284C7 100%)',
                }}
              >
                <span>{profile.gender === 'female' ? '♀' : '♂'}</span>
                <span>{profile.age}</span>
              </span>

              {/* Crystal User Level Pill */}
              <span
                className="inline-flex items-center gap-1 pl-1 pr-2 py-[1.5px] rounded-full text-white text-[10.5px] font-extrabold leading-none shadow-2xs tabular-nums"
                style={{
                  background: 'linear-gradient(90deg, #38BDF8 0%, #2563EB 100%)',
                }}
              >
                <span className="w-3 h-3 rounded-full bg-white/25 flex items-center justify-center text-[8px]">
                  💎
                </span>
                <span>Lv.{profile.userLevel}</span>
              </span>

              {/* Country Flag */}
              {profile.country.toLowerCase().includes('india') && <IndiaFlagIcon />}
            </div>

            {/* Identity Row 2: Real SID / UID + Copy Button */}
            <div className="mt-2 flex items-center gap-1.5">
              {profile.sidTag ? (
                <div className="inline-flex items-center rounded-full overflow-hidden border border-[#F59E0B]/70 bg-[#27201C] shadow-2xs">
                  <span
                    className="px-1.5 py-[2px] text-[9.5px] font-black text-[#3B1704] tracking-wider"
                    style={{
                      background: 'linear-gradient(90deg, #FDE047 0%, #F59E0B 100%)',
                    }}
                  >
                    {profile.sidTag.type}
                  </span>
                  <span className="px-2 py-[2px] text-[11px] font-extrabold text-[#FEF08A] tabular-nums">
                    {profile.sidTag.code}
                  </span>
                </div>
              ) : (
                <span className="text-[12.5px] font-semibold text-[#6E737D] tabular-nums">
                  ID:{profile.uid}
                </span>
              )}

              <button
                type="button"
                onClick={handleCopyId}
                aria-label="Copy ID"
                className="w-5 h-5 rounded flex items-center justify-center text-[#8B909A] hover:text-[#1E1E1E] active:scale-90"
              >
                <svg viewBox="0 0 20 20" fill="none" className="w-3.5 h-3.5">
                  <rect
                    x="6"
                    y="6"
                    width="10"
                    height="10"
                    rx="2"
                    stroke="currentColor"
                    strokeWidth="1.8"
                  />
                  <path
                    d="M4 13V5C4 3.9 4.9 3 6 3H13"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  />
                </svg>
              </button>
            </div>

            {/* Identity Row 3: Horizontal Mini Strip of Real Unlocked Medals */}
            {profile.medals.length > 0 && (
              <div className="mt-2 flex items-center gap-1.5 flex-wrap">
                {profile.medals.slice(0, 6).map((m) => (
                  <div
                    key={m.id}
                    title={m.name}
                    className="w-[22px] h-[22px] rounded-full bg-[#FFFBEB] border border-[#FCD34D] flex items-center justify-center overflow-hidden shadow-2xs"
                  >
                    {m.imageUrl ? (
                      <img
                        src={m.imageUrl}
                        alt={m.name}
                        decoding="sync"
                        loading="eager"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-[11px]">
                        {m.badgeKind === 'official' ? '🛡️' : '🏅'}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Identity Row 4 & 5: Real VIP Title Plaque, Wealth Tag, Conditional Honor Family Tag & Shop Tags */}
            <div className="mt-2 flex items-center flex-wrap gap-1.5">
              {profile.vipLevel >= 1 && (
                <img
                  src={resolveAssetUrl(
                    `/src/assets/vip_system/vip_title_${Math.min(7, profile.vipLevel)}.webp`
                  )}
                  alt={`VIP ${Math.min(7, profile.vipLevel)} Title`}
                  decoding="sync"
                  loading="eager"
                  referrerPolicy="no-referrer"
                  className="h-[21px] w-auto object-contain"
                />
              )}

              {profile.wealthLevel && profile.wealthLevel > 0 && (
                <span
                  className="inline-flex items-center gap-1 px-2 py-[2px] rounded-full text-[10px] font-black text-white border border-[#FDBA74] shadow-2xs tabular-nums"
                  style={{
                    background: 'linear-gradient(90deg, #EA580C 0%, #DC2626 100%)',
                  }}
                >
                  <span>🔥</span>
                  <span>Lv.{profile.wealthLevel}</span>
                </span>
              )}

              {/* Honor Family Tag ONLY when user has joined a family! */}
              {profile.joinedFamily && (
                <button
                  type="button"
                  onClick={() => setShowFamilySheet(true)}
                  className="inline-flex items-center gap-1 px-2.5 py-[2px] rounded-full text-[10px] font-black text-[#FEF08A] border border-[#FACC15] shadow-2xs active:scale-95"
                  style={{
                    background: 'linear-gradient(90deg, #0F766E 0%, #115E59 50%, #0D9488 100%)',
                  }}
                >
                  <span>🛡️</span>
                  <span>Honor Family</span>
                </button>
              )}
            </div>

            <ProfileEquippedTagsRow userProfile={profile.userProfileForFrame} compact />

            {/* Identity Row 6: Real Joined Voice Room Member Group Pills */}
            {profile.memberGroups.length > 0 && (
              <div className="mt-2.5 flex items-center flex-wrap gap-1.5">
                {profile.memberGroups.map((grp) => (
                  <button
                    key={grp.id}
                    type="button"
                    onClick={() => handleEnterUserLiveRoom(grp.roomId)}
                    className="h-[24px] pl-1.5 pr-2 rounded-full flex items-center gap-1 text-white text-[10.5px] font-bold shadow-2xs active:scale-95 transition-transform"
                    style={{
                      background:
                        grp.theme === 'rose_gold'
                          ? 'linear-gradient(90deg, #F43F5E 0%, #FB923C 100%)'
                          : grp.theme === 'violet_wing'
                          ? 'linear-gradient(90deg, #8B5CF6 0%, #EC4899 100%)'
                          : 'linear-gradient(90deg, #06B6D4 0%, #3B82F6 100%)',
                    }}
                  >
                    <span className="text-[11px]">👑</span>
                    <span className="max-w-[125px] truncate">{grp.label}</span>
                    <span className="opacity-90 font-black">›</span>
                  </button>
                ))}
              </div>
            )}

            {/* C. CENTERED TWO-COLUMN STATS (Fans | Charm) + BIO */}
            <div className="relative mt-4 pt-1 pb-2">
              <div className="grid grid-cols-2 items-center text-center max-w-[260px] mx-auto">
                <div className="flex flex-col items-center">
                  <span className="text-[18px] font-extrabold text-[#1E1E1E] tabular-nums leading-tight">
                    {formatRankingScore(profile.fansCount)}
                  </span>
                  <span className="text-[11.5px] text-[#8E929B] mt-0.5">Fans</span>
                </div>

                <div className="relative flex flex-col items-center">
                  <span className="absolute left-0 top-1/2 -translate-y-1/2 w-[1px] h-[20px] bg-gray-200" />
                  <span className="text-[18px] font-extrabold text-[#1E1E1E] tabular-nums leading-tight">
                    {formatRankingScore(profile.charmScore)}
                  </span>
                  <span className="text-[11.5px] text-[#8E929B] mt-0.5">Charm</span>
                </div>
              </div>

              {/* Bio Line */}
              <div className="mt-3 flex items-center justify-between gap-3">
                <p className="text-[12.5px] text-[#7A7F89] leading-snug break-words">
                  {profile.bio && profile.bio.trim().length > 0
                    ? profile.bio
                    : 'This guy is so lazy. Nothing is written'}
                </p>
                {profile.isSelf && (
                  <button
                    type="button"
                    onClick={() => setShowCoverEditor(true)}
                    className="text-[11px] font-bold text-[#D97706] shrink-0 underline"
                  >
                    Edit
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* ================= 3. STICKY SUB-TABS: About me | Trends | Relations ================= */}
          <div className="sticky top-[46px] z-30 bg-white border-b border-gray-100 px-4 pt-1">
            <div className="flex items-center gap-7">
              {(
                [
                  { id: 'about', label: 'About me' },
                  { id: 'trends', label: 'Trends' },
                  { id: 'relations', label: 'Relations' },
                ] as const
              ).map((t) => {
                const active = activeSubTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      playUIClick('toggle');
                      setActiveSubTab(t.id);
                    }}
                    className="relative py-2.5 flex flex-col items-center focus:outline-none"
                  >
                    <span
                      className={`text-[15px] transition-colors ${
                        active
                          ? 'font-extrabold text-[#1E1E1E]'
                          : 'font-medium text-[#8E929B]'
                      }`}
                    >
                      {t.label}
                    </span>
                    {active && (
                      <span className="absolute bottom-[2px] w-[18px] h-[3.5px] rounded-full bg-[#FFE000]" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* ================= 4. TAB CONTENT ================= */}
          {activeSubTab === 'about' && (
            <div className="px-4 py-4 space-y-6">
              {/* SECTION 1: My family — STRICTLY SHOWN ONLY WHEN USER JOINED A FAMILY! */}
              {profile.joinedFamily && (
                <section>
                  <div className="flex items-center justify-between mb-2.5">
                    <h2 className="text-[15px] font-extrabold text-[#1E1E1E]">My family</h2>
                  </div>

                  {/* Ornate Dark-Teal & Silver-Winged Family Plaque matching Screenshot 2 */}
                  <button
                    type="button"
                    onClick={() => {
                      playUIClick('toggle');
                      if (onOpenFamilyHome && profile.joinedFamily) {
                        const famId = profile.joinedFamily.id;
                        onClose();
                        onOpenFamilyHome(famId);
                        return;
                      }
                      setShowFamilySheet(true);
                    }}
                    className="w-full h-[78px] rounded-[16px] relative overflow-hidden px-3.5 flex items-center justify-between text-left shadow-[0_4px_14px_rgba(8,29,43,0.22)] active:scale-[0.99] transition-transform"
                    style={{
                      background: `linear-gradient(95deg, ${profile.joinedFamily.accentFrom} 0%, #154B66 48%, ${profile.joinedFamily.accentTo} 100%)`,
                      border: '1.5px solid #94A3B8',
                    }}
                  >
                    {/* Ornate Silver-Cyan Winged Filigree SVG Backdrop */}
                    <svg
                      className="absolute inset-0 w-full h-full pointer-events-none opacity-45"
                      viewBox="0 0 360 78"
                      preserveAspectRatio="none"
                    >
                      <path
                        d="M0,14 Q36,2 76,16 M360,14 Q324,2 284,16 M0,64 Q36,76 76,62 M360,64 Q324,76 284,62"
                        stroke="#E2E8F0"
                        strokeWidth="1.5"
                        fill="none"
                      />
                      <polygon points="348,8 356,16 348,24 340,16" fill="#BAE6FD" opacity="0.55" />
                    </svg>

                    <div className="relative z-10 flex items-center gap-3 min-w-0">
                      {/* Winged Family Crest */}
                      <div className="relative w-[52px] h-[52px] rounded-[13px] p-[2px] bg-gradient-to-b from-[#F8FAFC] via-[#94A3B8] to-[#475569] shrink-0 shadow-md">
                        <img
                          src={resolveAssetUrl(profile.joinedFamily.crestImage)}
                          alt={profile.joinedFamily.name}
                          decoding="sync"
                          loading="eager"
                          referrerPolicy="no-referrer"
                          className="w-full h-full rounded-[11px] object-cover"
                        />
                        <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 px-1.5 py-[0.5px] rounded-full bg-[#0F172A] border border-[#BAE6FD] text-[8px] font-black text-[#FEF08A]">
                          {profile.joinedFamily.tag}
                        </span>
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[14.5px] font-extrabold text-white truncate">
                            {profile.joinedFamily.name}
                          </span>
                          <span className="px-1.5 py-[1px] rounded bg-white/15 text-[#BAE6FD] text-[9.5px] font-bold shrink-0">
                            {profile.joinedFamily.role}
                          </span>
                        </div>
                        <div className="text-[11.5px] font-medium text-[#CBD5E1] mt-1 tabular-nums">
                          Member: {profile.joinedFamily.members}/{profile.joinedFamily.maxMembers}
                        </div>
                      </div>
                    </div>

                    <span className="relative z-10 text-white/80 text-[20px] font-light pl-2">
                      ›
                    </span>
                  </button>
                </section>
              )}

              {/* SECTION 2: Medal (N) — 1:1 Synced with Real Medal of Honor Kit */}
              <section>
                <div className="flex items-center justify-between mb-2.5">
                  <h2 className="text-[15px] font-extrabold text-[#1E1E1E]">
                    Medal ({profile.medals.length})
                  </h2>
                  {onOpenMedalOfHonor ? (
                    <button
                      type="button"
                      onClick={() => {
                        playUIClick('nav');
                        onOpenMedalOfHonor({
                          uid: profile.uid,
                          name: profile.nickname,
                        });
                      }}
                      className="text-[11.5px] font-bold text-[#0F766E] hover:text-[#115E59]"
                    >
                      Medal of Honor ›
                    </button>
                  ) : (
                    profile.isSelf &&
                    onOpenVipCenter && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenVipCenter();
                        }}
                        className="text-[11.5px] font-bold text-[#8E929B] hover:text-[#1E1E1E]"
                      >
                        VIP Medals ›
                      </button>
                    )
                  )}
                </div>

                {profile.medals.length > 0 ? (
                  <div className="grid grid-cols-4 gap-2.5">
                    {profile.medals.map((medal) => (
                      <button
                        key={medal.id}
                        type="button"
                        onClick={() => {
                          if (onOpenMedalOfHonor) {
                            onOpenMedalOfHonor({
                              uid: profile.uid,
                              name: profile.nickname,
                            });
                          } else {
                            showToast(`🏅 ${medal.name} • ${medal.subtitle}`);
                          }
                        }}
                        className="aspect-square rounded-[13px] bg-[#FAF8EC] border border-[#F3EED6] p-1.5 flex flex-col items-center justify-center gap-1 active:scale-95 transition-transform"
                      >
                        <MedalEmblemGraphic
                          artVariant={medal.artVariant}
                          imageUrl={medal.imageUrl}
                          name={medal.name}
                          size={48}
                        />
                        <span className="text-[9.5px] font-bold text-[#5C5538] truncate w-full text-center leading-tight">
                          {medal.name}
                        </span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      if (onOpenMedalOfHonor) {
                        onOpenMedalOfHonor({
                          uid: profile.uid,
                          name: profile.nickname,
                        });
                      }
                    }}
                    className="w-full rounded-[13px] bg-[#FAF8EC] py-5 px-3 text-center text-[12px] text-[#9A947C] hover:bg-[#F5F1DC] transition-colors"
                  >
                    No medals unlocked yet • Tap to view Medal of Honor
                  </button>
                )}
              </section>

              {/* SECTION 3: car (N) — Real Shop / Backpack / VIP Entry Vehicles ("konsa intary") */}
              <section>
                <div className="flex items-center justify-between mb-2.5">
                  <h2 className="text-[15px] font-extrabold text-[#1E1E1E]">
                    car ({profile.ownedCars.length})
                  </h2>
                  {profile.isSelf && onOpenShopModal && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenShopModal();
                      }}
                      className="text-[11.5px] font-bold text-[#D97706]"
                    >
                      + Shop Entry ›
                    </button>
                  )}
                </div>

                {profile.ownedCars.length > 0 ? (
                  <div className="grid grid-cols-4 gap-2.5">
                    {profile.ownedCars.map((car) => {
                      const isEquipped =
                        Boolean(car.isEquipped) ||
                        (profile.isSelf && profile.userProfileForFrame.equippedCar === car.id);
                      return (
                        <button
                          key={car.backpackId || car.id}
                          type="button"
                          onClick={() => void handlePreviewOrEquipCar(car)}
                          className={`relative aspect-square rounded-[13px] bg-[#FAF8EC] border p-1.5 flex flex-col items-center justify-center gap-0.5 active:scale-95 transition-transform ${
                            isEquipped ? 'border-[#F59E0B] ring-1 ring-[#FDE047]' : 'border-[#F3EED6]'
                          }`}
                        >
                          {isEquipped && (
                            <span className="absolute top-1 right-1 px-1 rounded bg-[#F59E0B] text-white text-[7.5px] font-black">
                              ON
                            </span>
                          )}
                          <div className="w-[52px] h-[48px] flex items-center justify-center overflow-hidden">
                            {renderCarTileGraphic(car)}
                          </div>
                          <span className="text-[9.5px] font-bold text-[#5C5538] truncate w-full text-center leading-tight">
                            {car.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="rounded-[13px] bg-[#FAF8EC] py-5 px-3 text-center text-[12px] text-[#9A947C]">
                    No entry vehicle equipped yet
                  </div>
                )}
              </section>

              {/* SECTION 4: Avatar frame (N) — Strictly Real `My backpack` Frames (Standalone Frame Only, Zero DP!) */}
              <section>
                <div className="flex items-center justify-between mb-2.5">
                  <h2 className="text-[15px] font-extrabold text-[#1E1E1E]">
                    Avatar frame ({profile.ownedFrames.length})
                  </h2>
                  {profile.isSelf && onOpenShopModal && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenShopModal();
                      }}
                      className="text-[11.5px] font-bold text-[#D97706]"
                    >
                      + Shop Frame ›
                    </button>
                  )}
                </div>

                {profile.ownedFrames.length > 0 ? (
                  <div className="grid grid-cols-4 gap-2.5">
                    {profile.ownedFrames.map((fr) => {
                      const isFrameRemoved =
                        profile.userProfileForFrame.equippedFrame === 'none' ||
                        (!profile.userProfileForFrame.equippedFrame &&
                          profile.userProfileForFrame.frameStyle === 'none');
                      const isEquipped =
                        !isFrameRemoved &&
                        (Boolean(fr.isEquipped) ||
                          (fr.id.startsWith('pin-anim-frame-') &&
                            (profile.userProfileForFrame.equippedFrame === fr.frameStyle ||
                              profile.userProfileForFrame.frameStyle === fr.frameStyle)) ||
                          profile.userProfileForFrame.equippedBackpackItems?.frame === fr.id);
                      const standaloneFrameSrc = resolveAssetUrl(
                        fr.customFrameUrl || '/assets/pin_frames/pin_frame_1.webp'
                      );
                      return (
                        <button
                          key={fr.backpackId || fr.id}
                          type="button"
                          onClick={() => void handleEquipFrameOnSelf(fr)}
                          className={`relative aspect-square rounded-[13px] bg-[#FAF8EC] border p-1.5 flex flex-col items-center justify-center gap-1 active:scale-95 transition-transform ${
                            isEquipped ? 'border-[#F59E0B] ring-1 ring-[#FDE047]' : 'border-[#F3EED6]'
                          }`}
                        >
                          {isEquipped && (
                            <span className="absolute top-1 right-1 z-30 px-1 rounded bg-[#10B981] text-white text-[7.5px] font-black">
                              ON
                            </span>
                          )}
                          <div className="w-[54px] h-[54px] flex items-center justify-center overflow-visible">
                            {fr.mediaFormat === 'MP4' ? (
                              <video
                                src={standaloneFrameSrc}
                                autoPlay
                                loop
                                muted
                                playsInline
                                className="w-[54px] h-[54px] object-contain drop-shadow-[0_2px_6px_rgba(0,0,0,0.16)]"
                              />
                            ) : (
                              <img
                                src={standaloneFrameSrc}
                                alt={fr.name}
                                decoding="sync"
                                loading="eager"
                                referrerPolicy="no-referrer"
                                onError={(e) => {
                                  const fallback = resolveAssetUrl('/assets/pin_frames/pin_frame_1.webp');
                                  if (e.currentTarget.src !== fallback) {
                                    e.currentTarget.src = fallback;
                                  }
                                }}
                                className="w-[54px] h-[54px] object-contain drop-shadow-[0_2px_6px_rgba(0,0,0,0.16)]"
                              />
                            )}
                          </div>
                          <span className="text-[9.5px] font-bold text-[#5C5538] truncate w-full text-center leading-tight">
                            {fr.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="rounded-[13px] bg-[#FAF8EC] py-5 px-3 text-center text-[12px] text-[#9A947C]">
                    No avatar frames unlocked yet
                  </div>
                )}
              </section>

              {/* SECTION 5: Gift Guide (N) — 1:1 Tiered 3★ / 2★ / 1★ Received Gifts ("konsa gift Mila h usko") */}
              <section className="pb-2">
                <div className="flex items-center justify-between mb-2.5">
                  <h2 className="text-[15px] font-extrabold text-[#1E1E1E]">
                    Gift Guide ({profile.receivedGifts.length})
                  </h2>
                  {!profile.isSelf && (
                    <button
                      type="button"
                      onClick={() => setShowChatGiftSheet(true)}
                      className="text-[11.5px] font-bold text-[#EA580C]"
                    >
                      Send Gift 🎁
                    </button>
                  )}
                </div>

                {profile.receivedGifts.length > 0 ? (
                  <div className="grid grid-cols-3 gap-2.5">
                    {profile.receivedGifts.map((gift) => renderTieredGiftCard(gift))}
                  </div>
                ) : (
                  <div className="rounded-[13px] bg-[#FAF8EC] py-6 px-3 text-center text-[12px] text-[#9A947C]">
                    No gifts received yet. Send a gift in Voice Room to light up Gift Guide!
                  </div>
                )}
              </section>
            </div>
          )}

          {/* TRENDS TAB (Real Moments Posts) */}
          {activeSubTab === 'trends' && (
            <div className="p-4 space-y-3">
              {profile.isSelf && (
                <div className="rounded-2xl bg-[#FAF8EC] border border-[#F3EED6] p-3 space-y-2">
                  <textarea
                    value={momentDraft}
                    onChange={(e) => setMomentDraft(e.target.value)}
                    rows={2}
                    placeholder="Share a voice room update or moment..."
                    className="w-full bg-white rounded-xl p-2.5 text-[12.5px] text-[#1E1E1E] border border-gray-200 focus:outline-none"
                  />
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        if (!momentDraft.trim()) return;
                        playUIClick('reward');
                        addMomentPostForCurrentUser(momentDraft, profile.coverPhotoUrl);
                        setMomentDraft('');
                        setRefreshTick((t) => t + 1);
                        showToast('🪐 Posted to your Trends!');
                      }}
                      className="px-4 py-1.5 rounded-full bg-[#FFE000] text-[#1E1E1E] text-[12px] font-extrabold active:scale-95"
                    >
                      Post Moment
                    </button>
                  </div>
                </div>
              )}

              {profile.moments.length > 0 ? (
                profile.moments.map((m) => (
                  <div
                    key={m.id}
                    className="rounded-2xl bg-[#F9FAFB] border border-gray-100 p-3.5 space-y-2.5"
                  >
                    <div className="flex items-center gap-2.5">
                      <img
                        src={profile.avatar}
                        alt={profile.nickname}
                        decoding="sync"
                        loading="eager"
                        referrerPolicy="no-referrer"
                        className="w-9 h-9 rounded-full object-cover"
                      />
                      <div>
                        <div className="text-[13px] font-extrabold text-[#1E1E1E]">
                          {profile.nickname}
                        </div>
                        <div className="text-[10.5px] text-gray-400">{m.timeAgo}</div>
                      </div>
                    </div>
                    <p className="text-[12.5px] text-[#374151] leading-relaxed">{m.text}</p>
                    {m.imageUrl && (
                      <img
                        src={resolveAssetUrl(m.imageUrl)}
                        alt="Moment"
                        decoding="sync"
                        loading="eager"
                        referrerPolicy="no-referrer"
                        className="w-full h-[156px] rounded-xl object-cover"
                      />
                    )}
                    <div className="flex items-center justify-between pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          playUIClick('toggle');
                          toggleLikeOnProfileMoment(profile.uid, m.id);
                          setRefreshTick((t) => t + 1);
                        }}
                        className={`text-[12px] font-bold flex items-center gap-1 ${
                          m.likedByMe ? 'text-rose-500' : 'text-gray-500'
                        }`}
                      >
                        <span>{m.likedByMe ? '❤️' : '🤍'}</span>
                        <span>{m.likes}</span>
                      </button>
                      {profile.activeRoomId && (
                        <button
                          type="button"
                          onClick={() => handleEnterUserLiveRoom(profile.activeRoomId)}
                          className="px-3 py-1 rounded-full bg-[#FFE000] text-[#1E1E1E] text-[11px] font-extrabold"
                        >
                          🎤 Join Live Room
                        </button>
                      )}
                    </div>
                  </div>
                ))
              ) : (
                <div className="py-12 text-center text-[13px] text-[#8E929B]">
                  No moments posted yet
                </div>
              )}
            </div>
          )}

          {/* RELATIONS TAB (Real CP Partner & Top Gift Supporters) */}
          {activeSubTab === 'relations' && (
            <div className="p-4 space-y-4">
              {profile.cpPartner ? (
                <div
                  className="rounded-2xl p-4 border border-pink-200 flex items-center justify-between"
                  style={{
                    background: 'linear-gradient(135deg, #FFF1F2 0%, #FCE7F3 100%)',
                  }}
                >
                  <div className="flex items-center gap-3">
                    <div className="flex items-center -space-x-2">
                      <img
                        src={profile.avatar}
                        alt={profile.nickname}
                        decoding="sync"
                        loading="eager"
                        referrerPolicy="no-referrer"
                        className="w-11 h-11 rounded-full object-cover border-2 border-white"
                      />
                      <img
                        src={resolveAssetUrl(profile.cpPartner.avatar)}
                        alt={profile.cpPartner.name}
                        decoding="sync"
                        loading="eager"
                        referrerPolicy="no-referrer"
                        className="w-11 h-11 rounded-full object-cover border-2 border-white"
                      />
                    </div>
                    <div>
                      <div className="text-[13px] font-extrabold text-pink-700">
                        💞 {profile.cpPartner.cpLevel}
                      </div>
                      <div className="text-[12px] font-bold text-[#1E1E1E]">
                        {profile.nickname} &amp; {profile.cpPartner.name}
                      </div>
                      <div className="text-[10.5px] text-pink-500 font-semibold">
                        Intimacy: {profile.cpPartner.points}
                      </div>
                    </div>
                  </div>
                  {onSelectOtherUser && (
                    <button
                      type="button"
                      onClick={() =>
                        onSelectOtherUser({
                          uid: profile.cpPartner!.uid,
                          name: profile.cpPartner!.name,
                          avatar: profile.cpPartner!.avatar,
                        })
                      }
                      className="px-2.5 py-1 rounded-full bg-pink-500 text-white text-[11px] font-bold"
                    >
                      View ›
                    </button>
                  )}
                </div>
              ) : (
                <div className="rounded-2xl bg-[#FAF8EC] p-4 text-center text-[12.5px] text-[#8E886F]">
                  💞 No CP Nest partner bound yet
                </div>
              )}

              <div>
                <h3 className="text-[14px] font-extrabold text-[#1E1E1E] mb-2">
                  Top Gift Guardians
                </h3>
                {profile.receivedGifts.length > 0 ? (
                  <div className="space-y-2">
                    {profile.receivedGifts.slice(0, 4).map((g, idx) => (
                      <div
                        key={g.id}
                        className="flex items-center justify-between p-2.5 rounded-xl bg-[#F9FAFB] border border-gray-100"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="w-5 text-center text-[12px] font-black text-amber-600">
                            #{idx + 1}
                          </span>
                          <div className="w-9 h-9 flex items-center justify-center">
                            <GiftArtworkRenderer giftId={g.id} size="combo" />
                          </div>
                          <div>
                            <div className="text-[12.5px] font-bold text-[#1E1E1E]">
                              {g.lastSenderName || 'Star Guardian'}
                            </div>
                            <div className="text-[10.5px] text-gray-500">
                              Sent {g.name} x{g.count}
                            </div>
                          </div>
                        </div>
                        <span className="text-[11.5px] font-extrabold text-amber-600 tabular-nums">
                          +{formatRankingScore(g.price * g.count)}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-[12px] text-gray-400">No gift guardians yet</div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* ================= 5. PINNED BOTTOM FOLLOW + CHAT BAR (Matches Screenshots 1-4) ================= */}
        <div className="absolute bottom-0 left-0 right-0 z-40 bg-white/95 border-t border-gray-100 px-4 py-2.5 pb-[max(10px,env(safe-area-inset-bottom))] grid grid-cols-2 gap-3">
          {profile.isSelf ? (
            <>
              <button
                type="button"
                onClick={() => {
                  playUIClick('toggle');
                  setShowCoverEditor(true);
                }}
                className="h-[44px] rounded-full bg-[#FFE000] text-[#1E1E1E] font-extrabold text-[14px] flex items-center justify-center gap-1.5 shadow-[0_3px_10px_rgba(255,224,0,0.4)] active:scale-95 transition-transform"
              >
                <span>✏️</span>
                <span>Edit &amp; Cover</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  playUIClick('nav');
                  if (onOpenShopModal) {
                    onClose();
                    onOpenShopModal();
                  } else {
                    setShowFamilySheet(true);
                  }
                }}
                className="h-[44px] rounded-full bg-[#06F0FF] text-[#062C33] font-extrabold text-[14px] flex items-center justify-center gap-1.5 shadow-[0_3px_10px_rgba(6,240,255,0.38)] active:scale-95 transition-transform"
              >
                <span>🛍️</span>
                <span>Shop / Dress</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={handleToggleFollow}
                className={`h-[44px] rounded-full font-extrabold text-[14.5px] flex items-center justify-center gap-1.5 shadow-[0_3px_10px_rgba(255,224,0,0.4)] active:scale-95 transition-transform ${
                  profile.isFollowedByMe
                    ? 'bg-gray-100 text-[#4B5563] border border-gray-200 shadow-none'
                    : 'bg-[#FFE000] text-[#1E1E1E]'
                }`}
              >
                <span className="text-[16px] leading-none">
                  {profile.isFollowedByMe ? '✓' : '⊕'}
                </span>
                <span>{profile.isFollowedByMe ? 'Following' : 'Follow'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  playUIClick('nav');
                  setShowChatGiftSheet(true);
                }}
                className="h-[44px] rounded-full bg-[#06F0FF] text-[#062C33] font-extrabold text-[14.5px] flex items-center justify-center gap-1.5 shadow-[0_3px_10px_rgba(6,240,255,0.38)] active:scale-95 transition-transform"
              >
                <svg className="w-[18px] h-[18px]" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M12 3.5C7.03 3.5 3 7.14 3 11.63C3 13.68 3.84 15.55 5.23 16.98L4.15 20.35C4.04 20.68 4.36 20.99 4.69 20.87L8.24 19.62C9.4 20.03 10.67 20.25 12 20.25C16.97 20.25 21 16.61 21 12.12C21 7.64 16.97 3.5 12 3.5Z"
                    stroke="currentColor"
                    strokeWidth="2.1"
                  />
                  <circle cx="9" cy="12" r="1.2" fill="currentColor" />
                  <circle cx="12" cy="12" r="1.2" fill="currentColor" />
                  <circle cx="15" cy="12" r="1.2" fill="currentColor" />
                </svg>
                <span>Chat</span>
              </button>
            </>
          )}
        </div>

        {/* ================= SUB-MODAL A: GIFT CARD QUICK SEND / DETAIL ================= */}
        {selectedGiftCard && (
          <div
            onClick={() => setSelectedGiftCard(null)}
            className="absolute inset-0 z-50 bg-black/60 flex items-end justify-center"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-h-[85dvh] overflow-y-auto overscroll-y-contain rounded-t-3xl bg-white p-4 pb-[max(16px,env(safe-area-inset-bottom))] space-y-3 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-14 h-14 rounded-2xl bg-[#FAF8EC] flex items-center justify-center">
                    <GiftArtworkRenderer giftId={selectedGiftCard.id} size="normal" />
                  </div>
                  <div>
                    <div className="text-[15px] font-extrabold text-[#1E1E1E]">
                      {selectedGiftCard.name}
                    </div>
                    <div className="text-[12px] text-[#6E737D] flex items-center gap-1 mt-0.5">
                      <span>Received:</span>
                      <span className="font-extrabold text-[#EA580C]">
                        x{selectedGiftCard.count}
                      </span>
                      <span>•</span>
                      <GoldStarCoinIcon size={12} />
                      <span className="font-bold">{selectedGiftCard.price.toLocaleString()}</span>
                    </div>
                    {selectedGiftCard.lastSenderName && (
                      <div className="text-[11px] text-gray-400 mt-0.5">
                        Last sent by {selectedGiftCard.lastSenderName}
                      </div>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedGiftCard(null)}
                  className="w-7 h-7 rounded-full bg-gray-100 text-gray-600 font-bold text-xs"
                >
                  ✕
                </button>
              </div>

              {!profile.isSelf && (
                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => handleSendRealGiftToProfile(selectedGiftCard.id, 1)}
                    className="h-[40px] rounded-full bg-[#FFE000] text-[#1E1E1E] text-[12.5px] font-extrabold active:scale-95"
                  >
                    Send x1 ({formatRankingScore(selectedGiftCard.price)})
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSendRealGiftToProfile(selectedGiftCard.id, 10)}
                    className="h-[40px] rounded-full bg-gradient-to-r from-[#F97316] to-[#EA580C] text-white text-[12.5px] font-extrabold active:scale-95"
                  >
                    Send x10 ({formatRankingScore(selectedGiftCard.price * 10)})
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================= SUB-MODAL B: CAR MOUNT PREVIEW OVERLAY ================= */}
        {selectedCarPreview && selectedCarPreview.entryMount && (
          <div
            onClick={() => setSelectedCarPreview(null)}
            className="absolute inset-0 z-50 bg-black/75 flex items-center justify-center p-5"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[300px] rounded-3xl bg-gradient-to-b from-[#1E1B4B] to-[#0F172A] border border-[#FACC15]/60 p-5 flex flex-col items-center text-center gap-3 shadow-2xl"
            >
              <span className="px-2.5 py-0.5 rounded-full bg-amber-400/20 text-[#FDE047] text-[10px] font-black uppercase">
                Real VIP Entry Mount
              </span>
              <div className="scale-150 my-4">
                {renderCarTileGraphic(selectedCarPreview)}
              </div>
              <div className="text-[16px] font-black text-white">{selectedCarPreview.name}</div>
              <p className="text-[11.5px] text-gray-300">
                Plays full-screen stage entrance animation whenever {profile.nickname} enters a Party Room!
              </p>
              <button
                type="button"
                onClick={() => setSelectedCarPreview(null)}
                className="w-full py-2.5 rounded-full bg-[#FFE000] text-[#1E1E1E] text-[13px] font-extrabold mt-1"
              >
                Awesome
              </button>
            </div>
          </div>
        )}

        {/* ================= SUB-MODAL C: FAMILY JOIN / LEAVE / DETAILS SHEET ================= */}
        {showFamilySheet && (
          <div
            onClick={() => setShowFamilySheet(false)}
            className="absolute inset-0 z-50 bg-black/65 flex items-end justify-center"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-h-[84dvh] rounded-t-3xl bg-white p-4 pb-[max(16px,env(safe-area-inset-bottom))] flex flex-col gap-3 overflow-y-auto overscroll-y-contain shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-[16px] font-extrabold text-[#1E1E1E]">
                  🛡️ Official Family Center
                </h3>
                <button
                  type="button"
                  onClick={() => setShowFamilySheet(false)}
                  className="w-7 h-7 rounded-full bg-gray-100 text-gray-600 font-bold text-xs"
                >
                  ✕
                </button>
              </div>

              {profile.joinedFamily ? (
                <div className="rounded-2xl p-3.5 bg-[#0F3D56] text-white flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <img
                      src={resolveAssetUrl(profile.joinedFamily.crestImage)}
                      alt={profile.joinedFamily.name}
                      decoding="sync"
                      loading="eager"
                      referrerPolicy="no-referrer"
                      className="w-12 h-12 rounded-xl object-cover border border-[#BAE6FD]"
                    />
                    <div>
                      <div className="text-[14px] font-extrabold">{profile.joinedFamily.name}</div>
                      <div className="text-[11px] text-cyan-200">
                        Role: {profile.joinedFamily.role} • {profile.joinedFamily.members}/
                        {profile.joinedFamily.maxMembers} Members
                      </div>
                    </div>
                  </div>
                  {profile.isSelf && (
                    <button
                      type="button"
                      onClick={() => {
                        playUIClick('toggle');
                        leaveFamilyForCurrentUser();
                        setRefreshTick((t) => t + 1);
                        showToast('Left Family • "My family" hidden from profile');
                      }}
                      className="px-3 py-1.5 rounded-full bg-rose-500 text-white text-[11px] font-extrabold active:scale-95"
                    >
                      Leave
                    </button>
                  )}
                </div>
              ) : (
                <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-[12px] text-amber-900 font-medium">
                  {profile.isSelf
                    ? 'You have not joined a family yet ("My family" is hidden on your profile until you join one below!).'
                    : `${profile.nickname} has not joined any family yet.`}
                </div>
              )}

              {/* Join Any Official Family (Updates currentUser's profile immediately!) */}
              <div className="space-y-2">
                <div className="text-[12px] font-extrabold text-[#4B5563]">
                  Join an Official Family
                </div>
                {familiesList.map((fam) => {
                  const isMyCurrent =
                    loadGlobalCurrentUser().uid &&
                    resolveFullUserProfile({ currentUser: currentUserProfile }).joinedFamily?.id ===
                      fam.id;
                  return (
                    <div
                      key={fam.id}
                      className="flex items-center justify-between p-2.5 rounded-2xl bg-[#F8FAFC] border border-gray-100"
                    >
                      <div className="flex items-center gap-2.5">
                        <img
                          src={resolveAssetUrl(fam.crestImage)}
                          alt={fam.name}
                          decoding="sync"
                          loading="eager"
                          referrerPolicy="no-referrer"
                          className="w-11 h-11 rounded-xl object-cover"
                        />
                        <div>
                          <div className="text-[13px] font-extrabold text-[#1E1E1E]">
                            {fam.name}{' '}
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-cyan-100 text-cyan-800">
                              {fam.tag}
                            </span>
                          </div>
                          <div className="text-[11px] text-gray-500">
                            Member: {fam.members}/{fam.maxMembers} • Power {fam.power}
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          playUIClick('reward');
                          if (isMyCurrent) {
                            leaveFamilyForCurrentUser();
                            showToast(`Left ${fam.name}`);
                          } else {
                            joinFamilyForCurrentUser(fam.id);
                            showToast(`🛡️ Joined ${fam.name}! Now visible on your Profile!`);
                          }
                          setRefreshTick((t) => t + 1);
                        }}
                        className={`px-3.5 py-1.5 rounded-full text-[11.5px] font-extrabold active:scale-95 ${
                          isMyCurrent
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                            : 'bg-[#FFE000] text-[#1E1E1E]'
                        }`}
                      >
                        {isMyCurrent ? 'Joined ✓' : 'Join'}
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Create Custom Family for Self */}
              {profile.isSelf && (
                <div className="pt-2 border-t border-gray-100 space-y-2">
                  <div className="text-[12px] font-extrabold text-[#4B5563]">
                    Or Create Your Own Family
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newFamilyName}
                      onChange={(e) => setNewFamilyName(e.target.value)}
                      placeholder="Family Name (e.g. KING EMPIRE)"
                      className="flex-1 h-[38px] px-3 rounded-xl border border-gray-200 text-[12px] text-[#1E1E1E]"
                    />
                    <input
                      type="text"
                      value={newFamilyTag}
                      onChange={(e) => setNewFamilyTag(e.target.value)}
                      placeholder="TAG"
                      maxLength={4}
                      className="w-[68px] h-[38px] px-2 rounded-xl border border-gray-200 text-[12px] text-[#1E1E1E] uppercase text-center"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!newFamilyName.trim()) return;
                        playUIClick('reward');
                        const created = createAndJoinCustomFamily(newFamilyName, newFamilyTag);
                        setNewFamilyName('');
                        setNewFamilyTag('');
                        setRefreshTick((t) => t + 1);
                        showToast(`👑 Created & Joined ${created.name}!`);
                      }}
                      className="px-3.5 h-[38px] rounded-xl bg-[#0F3D56] text-white text-[12px] font-extrabold shrink-0"
                    >
                      Create
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================= SUB-MODAL D: OWN PROFILE COVER PHOTO & BIO EDITOR ================= */}
        {showCoverEditor && profile.isSelf && (
          <div
            onClick={() => setShowCoverEditor(false)}
            className="absolute inset-0 z-50 bg-black/65 flex items-end justify-center"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-h-[84dvh] rounded-t-3xl bg-white p-4 pb-[max(16px,env(safe-area-inset-bottom))] space-y-3.5 overflow-y-auto overscroll-y-contain shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-[15.5px] font-extrabold text-[#1E1E1E]">
                  🖼️ Customize Profile Background &amp; Info
                </h3>
                <button
                  type="button"
                  onClick={() => setShowCoverEditor(false)}
                  className="w-7 h-7 rounded-full bg-gray-100 text-gray-600 font-bold text-xs"
                >
                  ✕
                </button>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[12px] font-extrabold text-[#4B5563]">
                    Choose Cover Background
                  </span>
                  <button
                    type="button"
                    onClick={() => coverUploadInputRef.current?.click()}
                    className="px-2.5 py-1 rounded-full bg-[#FFE000] text-[#1E1E1E] text-[11px] font-extrabold"
                  >
                    📤 Upload Photo
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {COVER_BACKGROUND_PRESETS.map((preset) => {
                    const previewSrc =
                      preset.coverUrl === 'SELF_AVATAR' ? profile.avatar : preset.coverUrl;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          playUIClick('reward');
                          updateCurrentUserCoverAndTheme({
                            coverPhotoUrl: preset.coverUrl,
                            cardTheme: preset.cardTheme,
                          });
                          setRefreshTick((t) => t + 1);
                          showToast(`✨ Applied ${preset.label}`);
                        }}
                        className="rounded-xl overflow-hidden border border-gray-200 text-left active:scale-95 transition-transform"
                      >
                        <img
                          src={previewSrc}
                          alt={preset.label}
                          decoding="sync"
                          loading="eager"
                          referrerPolicy="no-referrer"
                          className="w-full h-[54px] object-cover"
                        />
                        <div className="p-1 text-[9.5px] font-bold text-[#1E1E1E] truncate">
                          {preset.label}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <label className="block text-[11.5px] font-extrabold text-[#4B5563]">
                  Nickname
                </label>
                <input
                  type="text"
                  value={editNickname}
                  onChange={(e) => setEditNickname(e.target.value)}
                  className="w-full h-[38px] px-3 rounded-xl border border-gray-200 text-[13px] text-[#1E1E1E]"
                />
                <label className="block text-[11.5px] font-extrabold text-[#4B5563]">
                  Bio Signature
                </label>
                <input
                  type="text"
                  value={editBio}
                  onChange={(e) => setEditBio(e.target.value)}
                  placeholder="Write your bio..."
                  className="w-full h-[38px] px-3 rounded-xl border border-gray-200 text-[13px] text-[#1E1E1E]"
                />
                <button
                  type="button"
                  onClick={() => {
                    playUIClick('reward');
                    updateCurrentUserCoverAndTheme({
                      nickname: editNickname,
                      bio: editBio,
                    });
                    setShowCoverEditor(false);
                    setRefreshTick((t) => t + 1);
                    showToast('✅ Profile Saved!');
                  }}
                  className="w-full h-[42px] rounded-full bg-[#FFE000] text-[#1E1E1E] font-extrabold text-[13.5px] mt-1"
                >
                  Save Profile
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ================= SUB-MODAL E: DIRECT CHAT + REAL GIFT DRAWER ================= */}
        {showChatGiftSheet && (
          <div
            onClick={() => setShowChatGiftSheet(false)}
            className="absolute inset-0 z-50 bg-black/65 flex items-end justify-center"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-h-[84dvh] overflow-y-auto overscroll-y-contain rounded-t-3xl bg-white p-4 pb-[max(16px,env(safe-area-inset-bottom))] flex flex-col gap-3 shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-gray-100 pb-2.5">
                <div className="flex items-center gap-2.5">
                  <img
                    src={profile.avatar}
                    alt={profile.nickname}
                    decoding="sync"
                    loading="eager"
                    referrerPolicy="no-referrer"
                    className="w-9 h-9 rounded-full object-cover"
                  />
                  <div>
                    <div className="text-[14px] font-extrabold text-[#1E1E1E]">
                      {profile.nickname}
                    </div>
                    <div className="text-[10.5px] text-emerald-600 font-semibold flex items-center gap-1">
                      <span>● Online</span>
                      <span>•</span>
                      <span>My Coins: {userCoins.toLocaleString()}</span>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowChatGiftSheet(false)}
                  className="w-7 h-7 rounded-full bg-gray-100 text-gray-600 font-bold text-xs"
                >
                  ✕
                </button>
              </div>

              {/* Message History */}
              <div className="max-h-[170px] overflow-y-auto space-y-2 py-1">
                {profile.directMessages.length > 0 ? (
                  profile.directMessages.map((dm) => {
                    const fromMe = dm.senderUid !== profile.uid;
                    return (
                      <div
                        key={dm.id}
                        className={`flex ${fromMe ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-[78%] rounded-2xl px-3 py-2 text-[12px] ${
                            fromMe
                              ? 'bg-[#FFE000] text-[#1E1E1E] font-semibold'
                              : 'bg-gray-100 text-[#1E1E1E]'
                          }`}
                        >
                          {dm.giftId && (
                            <div className="flex items-center gap-1.5 mb-1">
                              <GiftArtworkRenderer giftId={dm.giftId} size="combo" />
                              <span className="font-extrabold text-[#B45309]">
                                {dm.giftName} x{dm.giftQty || 1}
                              </span>
                            </div>
                          )}
                          <div>{dm.text}</div>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="text-center text-[11.5px] text-gray-400 py-4">
                    Say hello or send a gift to light up {profile.nickname}&apos;s Gift Guide!
                  </div>
                )}
              </div>

              {/* Quick Send Real Gift Strip */}
              <div>
                <div className="text-[11px] font-extrabold text-[#6E737D] mb-1.5">
                  🎁 Quick Send Real Gift (Updates Gift Guide &amp; Charm Live):
                </div>
                <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
                  {QUICK_PROFILE_GIFT_IDS.map((gid) => {
                    const gMeta = APP_REAL_GIFTS_CATALOG[gid];
                    if (!gMeta) return null;
                    return (
                      <button
                        key={gid}
                        type="button"
                        onClick={() => handleSendRealGiftToProfile(gid, 1)}
                        className="shrink-0 w-[76px] rounded-xl bg-[#FAF8EC] border border-[#F3EED6] p-1.5 flex flex-col items-center gap-0.5 active:scale-95"
                      >
                        <div className="scale-75 -my-1">
                          <GiftArtworkRenderer giftId={gid} size="normal" />
                        </div>
                        <span className="text-[9.5px] font-bold text-[#1E1E1E] truncate w-full text-center">
                          {gMeta.name}
                        </span>
                        <span className="text-[9px] font-extrabold text-[#D97706] flex items-center gap-0.5">
                          <GoldStarCoinIcon size={9} />
                          {formatRankingScore(gMeta.price)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Chat Input */}
              <form onSubmit={handleSendChatSubmit} className="flex items-center gap-2 pt-1">
                <input
                  type="text"
                  value={chatText}
                  onChange={(e) => setChatText(e.target.value)}
                  placeholder={`Message ${profile.nickname}...`}
                  className="flex-1 h-[40px] px-3.5 rounded-full bg-gray-100 text-[12.5px] text-[#1E1E1E] focus:outline-none"
                />
                <button
                  type="submit"
                  className="h-[40px] px-4 rounded-full bg-[#06F0FF] text-[#062C33] text-[12.5px] font-extrabold shrink-0 active:scale-95"
                >
                  Send
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
