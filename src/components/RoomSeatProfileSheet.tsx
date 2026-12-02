import React, { useEffect, useMemo, useState } from 'react';
import { type RoomItem } from '../data/mockData';
import { playUIClick } from '../utils/uiSound';
import { IndiaFlagIcon } from './RoomCoverPosters';
import { GiftArtworkRenderer } from './RoomGiftPanel';
import { type UserProfileData } from './AuthLoginFlow';
import { MedalEmblemGraphic } from './MedalOfHonorModal';
import {
  resolveFullUserProfile,
  toggleFollowUserProfile,
} from '../data/userProfileStore';
import type { ProfileLookupTarget } from './UserProfileHomepageModal';

export interface SeatProfileTargetState {
  seatNumber: number;
  uid?: string;
  name?: string;
  avatar?: string;
}

interface RoomSeatProfileSheetProps {
  seatTarget: SeatProfileTargetState;
  room: RoomItem;
  currentUserProfile: UserProfileData;
  isCurrentUserOnThisSeat?: boolean;
  onClose: () => void;
  onSelectAnotherUser?: (next: SeatProfileTargetState) => void;
  onOpenUserProfileHomepage?: (target: ProfileLookupTarget) => void;
  onOpenVipCenter: () => void;
  onSendGiftToSeat: (seatNumber: number, nickname: string) => void;
  onLeaveMicrophone?: (seatNumber: number) => void;
  onMentionUser?: (nickname: string) => void;
  onToast: (msg: string) => void;
}

export const RoomSeatProfileSheet: React.FC<RoomSeatProfileSheetProps> = ({
  seatTarget,
  room,
  currentUserProfile,
  isCurrentUserOnThisSeat = false,
  onClose,
  onOpenUserProfileHomepage,
  onOpenVipCenter,
  onSendGiftToSeat,
  onLeaveMicrophone,
  onToast,
}) => {
  const [syncTick, setSyncTick] = useState(0);

  useEffect(() => {
    const refresh = () => setSyncTick((t) => t + 1);
    window.addEventListener('waki-user-profiles-updated', refresh);
    window.addEventListener('global-user-profile-synced', refresh);
    window.addEventListener('store-assets-updated', refresh);
    window.addEventListener('waki-real-backpack-updated', refresh);
    window.addEventListener('yamistar-real-shop-updated', refresh);
    window.addEventListener('waki-medals-updated', refresh);
    return () => {
      window.removeEventListener('waki-user-profiles-updated', refresh);
      window.removeEventListener('global-user-profile-synced', refresh);
      window.removeEventListener('store-assets-updated', refresh);
      window.removeEventListener('waki-real-backpack-updated', refresh);
      window.removeEventListener('yamistar-real-shop-updated', refresh);
      window.removeEventListener('waki-medals-updated', refresh);
    };
  }, []);

  // Resolve 100% real per-user data from userProfileStore (strictly NO CP elements shown on this card)
  const profile = useMemo(
    () =>
      resolveFullUserProfile({
        uid: seatTarget.uid,
        name: seatTarget.name,
        avatar: seatTarget.avatar,
        activeRoomId: room.id,
        currentUser: currentUserProfile,
      }),
    [seatTarget, room.id, currentUserProfile, syncTick]
  );

  const handleOpenHomepage = () => {
    if (!onOpenUserProfileHomepage) return;
    playUIClick('nav');
    const lookup: ProfileLookupTarget = {
      uid: profile.uid,
      name: profile.nickname,
      avatar: profile.avatar,
      activeRoomId: room.id,
    };
    onClose();
    onOpenUserProfileHomepage(lookup);
  };

  const displayIdCode = profile.sidTag ? profile.sidTag.code : profile.uid;
  const totalReceivedGiftCount = useMemo(
    () => profile.receivedGifts.reduce((sum, g) => sum + (g.count || 0), 0),
    [profile.receivedGifts]
  );
  const memberGroupCount =
    profile.memberGroups.length > 0
      ? profile.memberGroups.length
      : profile.joinedFamily
      ? 1
      : 0;
  const isSelfSeat = isCurrentUserOnThisSeat || profile.isSelf;
  const wealthLv = profile.wealthLevel || 0;

  return (
    <div
      className="absolute inset-0 z-50 flex flex-col justify-end bg-black/35 animate-[fadeIn_0.16s_ease-out]"
      onClick={onClose}
    >
      <style>{`
        @keyframes cleanSeatSheetSlideUp {
          0% { transform: translate3d(0, 100%, 0); opacity: 0.75; }
          100% { transform: translate3d(0, 0, 0); opacity: 1; }
        }
      `}</style>

      <div
        className="relative w-full bg-white rounded-t-[20px] shadow-[0_-8px_32px_rgba(0,0,0,0.35)] text-[#1F2937] select-none overflow-visible"
        style={{ animation: 'cleanSeatSheetSlideUp 0.2s cubic-bezier(0.16, 1, 0.3, 1) forwards' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Centered Circular User DP (Protruding above the white rounded sheet; strictly ZERO CP badge) */}
        <div className="flex justify-center">
          <button
            type="button"
            onClick={handleOpenHomepage}
            title={`Open ${profile.nickname}'s Profile`}
            className="-mt-[40px] w-[80px] h-[80px] rounded-full ring-[3px] ring-white shadow-[0_6px_18px_rgba(0,0,0,0.28)] overflow-hidden bg-[#1E1B2E] active:scale-95 transition-transform focus:outline-none cursor-pointer"
          >
            <img
              src={profile.avatar}
              alt={profile.nickname}
              decoding="sync"
              loading="eager"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-top"
            />
          </button>
        </div>

        {/* Body Content */}
        <div className="px-3.5 pt-2.5 pb-3">
          {/* Row 1: Real Nickname + Country Flag */}
          <div className="flex items-center justify-center flex-wrap gap-1.5">
            <button
              type="button"
              onClick={handleOpenHomepage}
              className="text-[17px] font-bold text-[#1F2937] tracking-tight active:opacity-75 cursor-pointer"
            >
              {profile.nickname}
            </button>
            {profile.country.toLowerCase().includes('india') && <IndiaFlagIcon />}
          </div>

          {/* Row 2: UID + Real Level Badge + Real Member Group Pill */}
          <div className="mt-1.5 flex items-center justify-center flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(displayIdCode).catch(() => {});
                onToast(`📋 Copied UID: ${displayIdCode}`);
              }}
              className="text-[13px] font-medium text-[#6B7280] tabular-nums active:opacity-75 cursor-pointer"
              title="Tap to copy UID"
            >
              UID:{displayIdCode}
            </button>

            <span className="inline-flex items-center gap-1 h-[19px] px-2 rounded-full bg-gradient-to-r from-[#84CC16] to-[#22C55E] text-white text-[10px] font-extrabold leading-none shadow-2xs tabular-nums">
              <span className="w-[10px] h-[10px] rounded-full bg-white/30 flex items-center justify-center text-[7px]">
                ✦
              </span>
              Lv.{profile.userLevel}
            </span>

            {memberGroupCount > 0 && (
              <span className="inline-flex items-center gap-1 h-[19px] px-2 rounded-full bg-gradient-to-r from-[#F97316] via-[#F59E0B] to-[#EA580C] text-white text-[10px] font-bold leading-none shadow-2xs">
                <span className="font-black tabular-nums">{memberGroupCount}</span>
                <span>Member Group</span>
              </span>
            )}
          </div>

          {/* Row 3: Real Unlocked Medals Row */}
          {profile.medals.length > 0 && (
            <div className="mt-2.5 pt-2.5 border-t border-gray-100 flex items-center justify-center flex-wrap gap-2">
              {profile.medals.slice(0, 8).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onToast(`🏅 ${m.name} • ${m.subtitle}`)}
                  title={`${m.name} (${m.subtitle})`}
                  className="w-[30px] h-[30px] flex items-center justify-center active:scale-90 transition-transform focus:outline-none cursor-pointer"
                >
                  <MedalEmblemGraphic
                    artVariant={m.artVariant}
                    imageUrl={m.imageUrl}
                    name={m.name}
                    size={28}
                  />
                </button>
              ))}
            </div>
          )}

          {/* Row 4: Two Charcoal Cards (VIP Status & Wealth/Noble Level) */}
          <div className="mt-3 grid grid-cols-2 gap-2.5">
            {/* VIP Card */}
            <button
              type="button"
              onClick={() => {
                playUIClick('nav');
                onClose();
                onOpenVipCenter();
              }}
              className="h-[52px] rounded-[10px] px-3 bg-gradient-to-b from-[#55575F] via-[#3A3C42] to-[#24262B] text-white flex items-center gap-2.5 shadow-sm active:scale-[0.98] transition-transform cursor-pointer text-left"
            >
              <div className="w-[34px] h-[34px] shrink-0 flex items-center justify-center">
                {profile.vipLevel >= 1 ? (
                  <svg viewBox="0 0 36 36" className="w-full h-full drop-shadow">
                    <defs>
                      <linearGradient id="vipGoldCrest" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stopColor="#FEF08A" />
                        <stop offset="50%" stopColor="#F59E0B" />
                        <stop offset="100%" stopColor="#B45309" />
                      </linearGradient>
                    </defs>
                    <path
                      d="M18 3L29 8V18C29 25 23.5 30.5 18 33C12.5 30.5 7 25 7 18V8L18 3Z"
                      fill="url(#vipGoldCrest)"
                      stroke="#FFFBEB"
                      strokeWidth="1.2"
                    />
                    <text
                      x="18"
                      y="21"
                      textAnchor="middle"
                      fontSize="10"
                      fontWeight="900"
                      fill="#451A03"
                    >
                      VIP
                    </text>
                  </svg>
                ) : (
                  <svg viewBox="0 0 36 36" className="w-full h-full opacity-85">
                    <defs>
                      <linearGradient id="nonVipSilver" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stopColor="#F3F4F6" />
                        <stop offset="50%" stopColor="#9CA3AF" />
                        <stop offset="100%" stopColor="#4B5563" />
                      </linearGradient>
                    </defs>
                    <path
                      d="M5 12C9 10 12 13 13 17C11 19 9 20 6 19C4 16 4 14 5 12ZM31 12C27 10 24 13 23 17C25 19 27 20 30 19C32 16 32 14 31 12Z"
                      fill="url(#nonVipSilver)"
                    />
                    <circle cx="18" cy="18" r="7.5" fill="url(#nonVipSilver)" stroke="#E5E7EB" strokeWidth="1" />
                    <path d="M14 14L18 11L22 14L20.5 22H15.5L14 14Z" fill="#374151" />
                  </svg>
                )}
              </div>
              <span className="text-[13.5px] font-semibold tracking-tight text-white/95 truncate">
                {profile.vipLevel >= 1 ? `VIP ${profile.vipLevel}` : 'Non-VIP'}
              </span>
            </button>

            {/* Noble / Wealth Level Card */}
            <button
              type="button"
              onClick={handleOpenHomepage}
              className="h-[52px] rounded-[10px] px-3 bg-gradient-to-b from-[#55575F] via-[#3A3C42] to-[#24262B] text-white flex items-center gap-2.5 shadow-sm active:scale-[0.98] transition-transform cursor-pointer text-left"
            >
              <div className="w-[34px] h-[34px] shrink-0 flex items-center justify-center">
                <svg viewBox="0 0 36 36" className="w-full h-full opacity-90">
                  <defs>
                    <linearGradient id="shieldIron" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor={wealthLv > 0 ? '#FDE047' : '#E5E7EB'} />
                      <stop offset="55%" stopColor={wealthLv > 0 ? '#D97706' : '#9CA3AF'} />
                      <stop offset="100%" stopColor={wealthLv > 0 ? '#78350F' : '#374151'} />
                    </linearGradient>
                  </defs>
                  <path
                    d="M18 4L28 8.5V17.5C28 24 23.2 29.5 18 32C12.8 29.5 8 24 8 17.5V8.5L18 4Z"
                    fill="url(#shieldIron)"
                    stroke="#F9FAFB"
                    strokeWidth="1"
                  />
                  <path d="M18 9V26M13 15H23" stroke="#1F2937" strokeWidth="2.2" strokeLinecap="round" />
                </svg>
              </div>
              <div className="min-w-0 leading-tight">
                <div className="text-[13px] font-semibold text-white/95 truncate">
                  {wealthLv > 0 ? 'Wealth' : 'Not enabled'}
                </div>
                <div className="text-[12.5px] font-bold text-white/90 tabular-nums mt-0.5">
                  LV.{wealthLv}
                </div>
              </div>
            </button>
          </div>

          {/* Row 5: Crimson Gift Wall Banner (100% Real Received Gift Count & Thumbnails) */}
          <button
            type="button"
            onClick={handleOpenHomepage}
            className="mt-2.5 w-full h-[46px] rounded-[10px] px-3 bg-gradient-to-r from-[#8E1212] via-[#A11616] to-[#7D0F0F] text-white flex items-center justify-between shadow-sm active:scale-[0.99] transition-transform cursor-pointer"
          >
            <div className="flex items-center gap-2">
              {/* 3D Gift Box Icon */}
              <svg viewBox="0 0 28 28" className="w-[24px] h-[24px] shrink-0">
                <rect x="4" y="11" width="20" height="13" rx="2.5" fill="#F97316" />
                <rect x="3" y="7" width="22" height="5" rx="1.5" fill="#FACC15" />
                <rect x="12.5" y="7" width="3" height="17" fill="#FEF08A" />
                <path d="M14 7C11 3 7 5 9 7.5H14M14 7C17 3 21 5 19 7.5H14" fill="#FDE047" />
              </svg>
              <span className="text-[14px] font-bold tabular-nums">
                x{totalReceivedGiftCount}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              {profile.receivedGifts.slice(0, 3).map((g) => (
                <div
                  key={g.id}
                  className="w-[28px] h-[28px] rounded-[6px] bg-black/25 border border-white/15 flex items-center justify-center overflow-hidden"
                >
                  <div className="scale-[0.5] flex items-center justify-center">
                    <GiftArtworkRenderer giftId={g.id} size="combo" />
                  </div>
                </div>
              ))}
              <span className="text-white/80 text-[16px] leading-none pl-0.5">›</span>
            </div>
          </button>

          {/* Row 6: Purple Family Banner (Rendered strictly from Real Joined Family) */}
          {profile.joinedFamily && (
            <button
              type="button"
              onClick={handleOpenHomepage}
              className="mt-2.5 w-full h-[46px] rounded-[10px] px-3 bg-gradient-to-r from-[#5B21B6] via-[#6D28D9] to-[#4C1D95] text-white flex items-center justify-between shadow-sm active:scale-[0.99] transition-transform cursor-pointer"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <img
                  src={profile.joinedFamily.crestImage}
                  alt={profile.joinedFamily.name}
                  referrerPolicy="no-referrer"
                  className="w-[30px] h-[30px] rounded-[7px] object-cover border border-white/25 shrink-0"
                />
                <span className="text-[13.5px] font-bold truncate">
                  {profile.joinedFamily.name}
                </span>
                <span className="px-1.5 py-0.5 rounded bg-white/15 text-[9.5px] font-extrabold text-[#DDD6FE] shrink-0">
                  {profile.joinedFamily.tag}
                </span>
              </div>
              <span className="text-white/80 text-[16px] leading-none">›</span>
            </button>
          )}
        </div>

        {/* Bottom Sticky 2-Action Footer (Leave the microphone / Follow  |  Send gifts) */}
        <div className="border-t border-gray-100 bg-white pt-2.5 pb-[max(12px,env(safe-area-inset-bottom))] grid grid-cols-2">
          {isSelfSeat && onLeaveMicrophone ? (
            <button
              type="button"
              onClick={() => {
                playUIClick('toggle');
                onLeaveMicrophone(seatTarget.seatNumber);
              }}
              className="flex flex-col items-center justify-center gap-1 py-1 active:scale-95 transition-transform cursor-pointer focus:outline-none"
            >
              <svg className="w-[24px] h-[24px] text-[#9CA3AF]" viewBox="0 0 24 24" fill="currentColor">
                <path d="M5 10V8a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v2a2.5 2.5 0 0 1 2 2.45V16a2 2 0 0 1-2 2h-1v1a1 1 0 1 1-2 0v-1H8v1a1 1 0 1 1-2 0v-1H5a2 2 0 0 1-2-2v-3.55A2.5 2.5 0 0 1 5 10Z" opacity="0.88" />
                <circle cx="17.5" cy="17.5" r="4" fill="#FFFFFF" />
                <path d="M17.5 15v3.5m0 0l-1.5-1.5m1.5 1.5l1.5-1.5" stroke="#6B7280" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
              </svg>
              <span className="text-[11.5px] font-normal text-[#6B7280] leading-none">
                Leave the microphone
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                playUIClick('reward');
                const nowFollowed = toggleFollowUserProfile(profile.uid);
                setSyncTick((t) => t + 1);
                onToast(
                  nowFollowed
                    ? `❤️ Followed ${profile.nickname}!`
                    : `Unfollowed ${profile.nickname}`
                );
              }}
              className="flex flex-col items-center justify-center gap-1 py-1 active:scale-95 transition-transform cursor-pointer focus:outline-none"
            >
              <svg
                className={`w-[24px] h-[24px] ${profile.isFollowedByMe ? 'text-emerald-500' : 'text-[#8B5CF6]'}`}
                viewBox="0 0 24 24"
                fill="none"
              >
                <circle cx="10" cy="8" r="4" fill="currentColor" opacity="0.88" />
                <path d="M3 19.5c0-3.3 3.1-5.5 7-5.5s7 2.2 7 5.5" fill="currentColor" opacity="0.88" />
                {profile.isFollowedByMe ? (
                  <path d="M17 11l1.8 1.8L22 9.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                ) : (
                  <path d="M19 8v6M16 11h6" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
                )}
              </svg>
              <span className="text-[11.5px] font-normal text-[#6B7280] leading-none">
                {profile.isFollowedByMe ? 'Following' : 'Follow'}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              playUIClick('reward');
              onSendGiftToSeat(seatTarget.seatNumber, profile.nickname);
            }}
            className="flex flex-col items-center justify-center gap-1 py-1 active:scale-95 transition-transform cursor-pointer focus:outline-none"
          >
            <svg className="w-[24px] h-[24px]" viewBox="0 0 28 28">
              <rect x="4" y="11" width="20" height="13" rx="2.5" fill="#F97316" />
              <rect x="3" y="7" width="22" height="5" rx="1.5" fill="#FACC15" />
              <rect x="12.5" y="7" width="3" height="17" fill="#FEF08A" />
              <path d="M14 7C11 3 7 5 9 7.5H14M14 7C17 3 21 5 19 7.5H14" fill="#FDE047" />
            </svg>
            <span className="text-[11.5px] font-normal text-[#6B7280] leading-none">
              Send gifts
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
