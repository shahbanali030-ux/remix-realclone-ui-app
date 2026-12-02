import React, { useState, useEffect } from 'react';
import { ASSETS, type RoomItem } from '../data/mockData';
import { UserProfileData } from './AuthLoginFlow';
import {
  formatRankingScore,
  getLiveLeaderboardSnapshot,
  getRealRoomContributionSnapshot,
  type RankingPeriod,
} from '../data/rankingStore';
import { playUIClick } from '../utils/uiSound';

export interface RoomContributionSheetProps {
  isOpen: boolean;
  onClose: () => void;
  room: RoomItem;
  roomDisplayTitle?: string;
  userProfile: UserProfileData;
  onOpenGiftPanel?: () => void;
}

export const RoomContributionSheet: React.FC<RoomContributionSheetProps> = ({
  isOpen,
  onClose,
  room,
  roomDisplayTitle,
  userProfile,
  onOpenGiftPanel,
}) => {
  const [primaryTab, setPrimaryTab] = useState<'contribution' | 'leaderboard'>('contribution');
  const [period, setPeriod] = useState<RankingPeriod>('daily');
  const [syncVersion, setSyncVersion] = useState(0);

  useEffect(() => {
    if (!isOpen) return;
    const handleSync = () => setSyncVersion((v) => v + 1);
    window.addEventListener('waki-ranking-updated', handleSync);
    window.addEventListener('global-user-profile-synced', handleSync);
    return () => {
      window.removeEventListener('waki-ranking-updated', handleSync);
      window.removeEventListener('global-user-profile-synced', handleSync);
    };
  }, [isOpen]);

  const contribSnapshot = React.useMemo(
    () => getRealRoomContributionSnapshot(room.id, period, userProfile),
    [room.id, period, userProfile, syncVersion]
  );

  const roomLeaderboardEntries = React.useMemo(
    () =>
      primaryTab === 'leaderboard'
        ? getLiveLeaderboardSnapshot({
            category: 'room',
            period,
            region: 'Local',
            userProfile,
          }).entries
        : [],
    [primaryTab, period, userProfile, syncVersion]
  );

  if (!isOpen) return null;

  const userAvatar = userProfile.avatar || ASSETS.SHEHZADA_AVATAR;
  const userName = userProfile.nickname || '🖤SHEHZADA ↠';

  const currentRoomBoardIndex = roomLeaderboardEntries.findIndex(
    (entry) => entry.linkedRoomId === room.id || entry.id.includes(room.id)
  );
  const currentRoomBoardEntry =
    currentRoomBoardIndex >= 0 ? roomLeaderboardEntries[currentRoomBoardIndex] : null;

  const renderRankBadge = (rank: number) => {
    if (rank === 1) {
      return (
        <span className="w-6 h-6 rounded-full bg-gradient-to-b from-[#FDE047] to-[#D97706] text-[#2A1400] text-[11px] font-black flex items-center justify-center shadow-sm shrink-0">
          1
        </span>
      );
    }
    if (rank === 2) {
      return (
        <span className="w-6 h-6 rounded-full bg-gradient-to-b from-[#F1F5F9] to-[#94A3B8] text-[#1E293B] text-[11px] font-black flex items-center justify-center shadow-sm shrink-0">
          2
        </span>
      );
    }
    if (rank === 3) {
      return (
        <span className="w-6 h-6 rounded-full bg-gradient-to-b from-[#FDBA74] to-[#B45309] text-[#2A1205] text-[11px] font-black flex items-center justify-center shadow-sm shrink-0">
          3
        </span>
      );
    }
    return (
      <span className="w-6 text-center text-[12.5px] font-semibold text-[#9D98B2] tabular-nums shrink-0">
        {rank}
      </span>
    );
  };

  return (
    <div
      className="absolute inset-0 z-40 flex flex-col justify-end bg-black/25"
      onClick={onClose}
    >
      {/* 1:1 Deep Royal-Indigo Bottom Sheet (#201742) */}
      <div
        className="w-full h-auto max-h-[78dvh] min-h-[320px] pb-[env(safe-area-inset-bottom)] bg-[#201742]/96 backdrop-blur-[4px] rounded-t-[20px] flex flex-col justify-between overflow-hidden select-none shadow-[0_-10px_32px_rgba(0,0,0,0.65)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* ================= TOP HEADER: PRIMARY TABS + PERIOD TABS + TIMEZONE NOTE ================= */}
        <div className="pt-4 px-4 shrink-0">
          {/* Row 1: "Contribution list of this room" | "Room leaderboard" */}
          <div className="flex items-start gap-5 overflow-x-auto no-scrollbar">
            <button
              type="button"
              onClick={() => {
                playUIClick('toggle');
                setPrimaryTab('contribution');
              }}
              className="flex flex-col items-center shrink-0 focus:outline-none"
            >
              <span
                className={`leading-snug whitespace-nowrap transition-colors ${
                  primaryTab === 'contribution'
                    ? 'text-[16px] font-bold text-white tracking-[-0.01em]'
                    : 'text-[15px] font-normal text-[#8E8A9E]'
                }`}
              >
                Contribution list of this room
              </span>
              <span
                className={`mt-1 w-[11px] h-[3px] rounded-full transition-opacity ${
                  primaryTab === 'contribution' ? 'bg-[#D9B630] opacity-100' : 'opacity-0'
                }`}
              />
            </button>

            <button
              type="button"
              onClick={() => {
                playUIClick('toggle');
                setPrimaryTab('leaderboard');
              }}
              className="flex flex-col items-center shrink-0 focus:outline-none"
            >
              <span
                className={`leading-snug whitespace-nowrap transition-colors ${
                  primaryTab === 'leaderboard'
                    ? 'text-[16px] font-bold text-white tracking-[-0.01em]'
                    : 'text-[15px] font-normal text-[#8E8A9E]'
                }`}
              >
                Room leaderboard
              </span>
              <span
                className={`mt-1 w-[11px] h-[3px] rounded-full transition-opacity ${
                  primaryTab === 'leaderboard' ? 'bg-[#D9B630] opacity-100' : 'opacity-0'
                }`}
              />
            </button>
          </div>

          {/* Row 2: "Daily" | "Weekly" | "Monthly" */}
          <div className="mt-2.5 flex items-start gap-6">
            {(
              [
                { id: 'daily', label: 'Daily' },
                { id: 'weekly', label: 'Weekly' },
                { id: 'monthly', label: 'Monthly' },
              ] as const
            ).map((p) => {
              const active = period === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    playUIClick('tap');
                    setPeriod(p.id);
                  }}
                  className="flex flex-col items-center focus:outline-none"
                >
                  <span
                    className={`text-[13.5px] leading-snug transition-colors ${
                      active ? 'font-bold text-white' : 'font-normal text-[#8E8A9E]'
                    }`}
                  >
                    {p.label}
                  </span>
                  <span
                    className={`mt-1 w-[10px] h-[2.5px] rounded-full transition-opacity ${
                      active ? 'bg-white opacity-100' : 'opacity-0'
                    }`}
                  />
                </button>
              );
            })}
          </div>

          {/* Row 3: Timezone Note */}
          <div className="mt-2 text-[12px] font-normal text-[#868198] leading-snug">
            Note: The time zone is local time
          </div>
        </div>

        {/* ================= MIDDLE BODY: EMPTY CROWN STATE OR LIVE LIST ================= */}
        <div className="flex-1 min-h-0 overflow-y-auto px-4 py-2 flex flex-col">
          {primaryTab === 'contribution' ? (
            contribSnapshot.list.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center -mt-2">
                <button
                  type="button"
                  onClick={() => {
                    if (onOpenGiftPanel) {
                      playUIClick('nav');
                      onClose();
                      onOpenGiftPanel();
                    }
                  }}
                  className="flex flex-col items-center focus:outline-none active:scale-95 transition-transform"
                >
                  <img
                    src="/assets/room_contribution/crown_empty_medallion.webp"
                    alt="Room Guard Crown"
                    className="w-[84px] h-[84px] object-contain select-none"
                  />
                  <p className="mt-3.5 text-[13px] leading-[1.38] text-[#9D98B2] text-center max-w-[270px]">
                    No one has guarded this room yet, hurry up and send a small gift to the owner! !
                  </p>
                </button>
              </div>
            ) : (
              <div className="space-y-2.5 pt-1 pb-2">
                {contribSnapshot.list.map((u) => (
                  <div
                    key={u.uid}
                    className="flex items-center justify-between py-1.5 px-1 rounded-xl"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {renderRankBadge(u.rank)}
                      <img
                        src={u.avatar}
                        alt={u.name}
                        referrerPolicy="no-referrer"
                        className="w-[42px] h-[42px] rounded-full object-cover shrink-0 border border-white/15"
                      />
                      <div className="min-w-0">
                        <div className="text-[13.5px] font-bold text-white truncate leading-tight">
                          {u.name}
                        </div>
                        <div className="mt-1 flex items-center">
                          <img
                            src="/assets/room_contribution/vip2_crest_badge.webp"
                            alt={`VIP${u.vipLevel}`}
                            className="h-[16px] w-auto object-contain"
                          />
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0 pl-2">
                      <img
                        src="/assets/room_contribution/gold_star_coin.webp"
                        alt="Points"
                        className="w-[18px] h-[18px] object-contain"
                      />
                      <span className="text-[13.5px] font-medium text-white tabular-nums">
                        {formatRankingScore(u.score)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : (
            <div className="space-y-2.5 pt-1 pb-2">
              {roomLeaderboardEntries.slice(0, 20).map((entry, idx) => (
                <div
                  key={entry.id}
                  className="flex items-center justify-between py-1.5 px-1 rounded-xl"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {renderRankBadge(idx + 1)}
                    <img
                      src={entry.avatar}
                      alt={entry.name}
                      referrerPolicy="no-referrer"
                      className="w-[42px] h-[42px] rounded-xl object-cover shrink-0 border border-white/15"
                    />
                    <div className="min-w-0">
                      <div className="text-[13.5px] font-bold text-white truncate leading-tight">
                        {entry.name}
                      </div>
                      {entry.subtitle && (
                        <div className="mt-0.5 text-[11px] text-[#9D98B2] truncate">
                          {entry.subtitle}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0 pl-2">
                    <img
                      src="/assets/room_contribution/gold_star_coin.webp"
                      alt="Points"
                      className="w-[18px] h-[18px] object-contain"
                    />
                    <span className="text-[13.5px] font-medium text-white tabular-nums">
                      {formatRankingScore(entry.score)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ================= BOTTOM PINNED USER BAR (#6254C6) ================= */}
        <div className="bg-[#6254C6] px-4 py-2.5 pb-[max(10px,env(safe-area-inset-bottom))] flex items-center justify-between shrink-0">
          {primaryTab === 'contribution' ? (
            <>
              <div className="flex items-center min-w-0">
                <span className="w-7 text-left text-[13.5px] font-medium text-white/95 tabular-nums shrink-0">
                  {contribSnapshot.myRank ? contribSnapshot.myRank : '--'}
                </span>
                <img
                  src={userAvatar}
                  alt={userName}
                  referrerPolicy="no-referrer"
                  className="w-[46px] h-[46px] rounded-full object-cover shrink-0 border border-white/20"
                />
                <div className="ml-3 min-w-0">
                  <div className="text-[14px] font-bold text-white truncate leading-tight">
                    {userName}
                  </div>
                  <div className="mt-1 flex items-center">
                    <img
                      src="/assets/room_contribution/vip2_crest_badge.webp"
                      alt="VIP"
                      className="h-[17px] w-auto object-contain"
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0 pl-2">
                <img
                  src="/assets/room_contribution/gold_star_coin.webp"
                  alt="Score"
                  className="w-[19px] h-[19px] object-contain"
                />
                <span className="text-[14px] font-medium text-white tabular-nums">
                  {contribSnapshot.myScore === 0 ? '0' : formatRankingScore(contribSnapshot.myScore)}
                </span>
              </div>
            </>
          ) : (
            <>
              <div className="flex items-center min-w-0">
                <span className="w-7 text-left text-[13.5px] font-medium text-white/95 tabular-nums shrink-0">
                  {currentRoomBoardIndex >= 0 ? currentRoomBoardIndex + 1 : '--'}
                </span>
                <img
                  src={room.hostAvatar || ASSETS.ROOM_CHANDELIER_4K}
                  alt={roomDisplayTitle || room.title}
                  referrerPolicy="no-referrer"
                  className="w-[46px] h-[46px] rounded-xl object-cover shrink-0 border border-white/20"
                />
                <div className="ml-3 min-w-0">
                  <div className="text-[14px] font-bold text-white truncate leading-tight">
                    {roomDisplayTitle || room.title}
                  </div>
                  <div className="mt-0.5 text-[11.5px] text-white/80 truncate">
                    Current Room
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0 pl-2">
                <img
                  src="/assets/room_contribution/gold_star_coin.webp"
                  alt="Score"
                  className="w-[19px] h-[19px] object-contain"
                />
                <span className="text-[14px] font-medium text-white tabular-nums">
                  {currentRoomBoardEntry
                    ? formatRankingScore(currentRoomBoardEntry.score)
                    : contribSnapshot.myScore === 0
                    ? '0'
                    : formatRankingScore(contribSnapshot.myScore)}
                </span>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
