import React, { useEffect, useState } from 'react';
import { UserProfileData, loadGlobalCurrentUser } from './AuthLoginFlow';
import {
  getLiveCpRankings,
  getLiveFamilyRankings,
  getLiveLeaderboardSnapshot,
} from '../data/rankingStore';

interface RankingCardsRowProps {
  onSelectRanking: (type: 'room' | 'charm' | 'cp' | 'family') => void;
  userProfile?: UserProfileData;
}

/**
 * 1:1 Royal Golden Palace Podium Stage Cards on Solid Pitch-Black (#000000):
 * 1. Room Ranking  (Top 3 Real Live Rooms from rankingStore — Zero Fake Faces)
 * 2. CP Ranking    (Top #1 Real Live CP Couple Partner A & Partner B — Zero Fake Faces)
 * 3. Family        (Top 3 Real Live Ranked Families from userProfileStore + rankingStore)
 */
export const RankingCardsRow: React.FC<RankingCardsRowProps> = ({
  onSelectRanking,
  userProfile,
}) => {
  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    const bump = () => setRefreshTick((t) => t + 1);
    window.addEventListener('waki-ranking-updated', bump);
    window.addEventListener('waki-user-profiles-updated', bump);
    return () => {
      window.removeEventListener('waki-ranking-updated', bump);
      window.removeEventListener('waki-user-profiles-updated', bump);
    };
  }, []);

  // Consume refreshTick so live updates re-evaluate immediately
  void refreshTick;

  const activeProfile = userProfile || loadGlobalCurrentUser();

  // 1. Real Top 3 Live Ranked Rooms (Strictly Real Rooms Only — Zero Fake Faces)
  const roomSnapshot = getLiveLeaderboardSnapshot({
    category: 'room',
    period: 'daily',
    region: 'Local',
    userProfile: activeProfile,
  });
  const topRoom1 = roomSnapshot.entries[0]?.avatar || null;
  const topRoom2 = roomSnapshot.entries[1]?.avatar || null;
  const topRoom3 = roomSnapshot.entries[2]?.avatar || null;

  // 2. Real Top #1 Live CP Couple (Strictly Real Bound Couples Only — Zero Fake Faces)
  const cpCouples = getLiveCpRankings(activeProfile);
  const topCp = cpCouples[0];
  const cpAvatarA = topCp?.avatarA || null;
  const cpAvatarB = topCp?.avatarB || null;

  // 3. Real Top 3 Live Ranked Families (Strictly Real Families Only — No Fake Faces)
  const rankedFamilies = getLiveFamilyRankings(activeProfile, 'month', 'Local');
  const fam1 = rankedFamilies[0]?.crestImage || null;
  const fam2 = rankedFamilies[1]?.crestImage || null;
  const fam3 = rankedFamilies[2]?.crestImage || null;

  return (
    <div className="px-2 mt-2 grid grid-cols-3 gap-1.5 shrink-0 bg-white">
      {/* ================= 1. ROOM RANKING 3D PALACE STAGE ================= */}
      <button
        type="button"
        onClick={() => onSelectRanking('room')}
        aria-label="Room Ranking"
        className="relative w-full aspect-[332/327] block bg-white active:scale-95 transition-transform focus:outline-none select-none"
      >
        <img
          src="/assets/home_royal_black/stage_room_ranking.webp"
          alt="Room Ranking"
          decoding="sync"
          loading="eager"
          className="w-full h-full object-contain pointer-events-none"
        />

        {/* Real Live #1 Room Avatar */}
        <div className="absolute left-[50%] top-[52%] w-[17.5%] aspect-square -translate-x-1/2 -translate-y-1/2 rounded-full overflow-hidden border border-[#FDE68A]/85 bg-[#2A1905] flex items-center justify-center shadow-[0_0_6px_rgba(250,204,21,0.55)] pointer-events-none">
          {topRoom1 ? (
            <img
              src={topRoom1}
              alt="Top 1 Room"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          ) : (
            <span className="text-[8px] font-black text-[#FDE68A] leading-none">🏠</span>
          )}
        </div>

        {/* Real Live #2 Room Avatar */}
        <div className="absolute left-[22.5%] top-[68%] w-[13.5%] aspect-square -translate-x-1/2 -translate-y-1/2 rounded-full overflow-hidden border border-[#E0F2FE]/80 bg-[#132238] flex items-center justify-center pointer-events-none">
          {topRoom2 ? (
            <img
              src={topRoom2}
              alt="Top 2 Room"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          ) : (
            <span className="text-[7px] font-black text-[#BAE6FD] leading-none">+</span>
          )}
        </div>

        {/* Real Live #3 Room Avatar */}
        <div className="absolute left-[77.5%] top-[68%] w-[13.5%] aspect-square -translate-x-1/2 -translate-y-1/2 rounded-full overflow-hidden border border-[#FED7AA]/80 bg-[#2E1618] flex items-center justify-center pointer-events-none">
          {topRoom3 ? (
            <img
              src={topRoom3}
              alt="Top 3 Room"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          ) : (
            <span className="text-[7px] font-black text-[#FED7AA] leading-none">+</span>
          )}
        </div>
      </button>

      {/* ================= 2. CP RANKING 3D PALACE STAGE ================= */}
      <button
        type="button"
        onClick={() => onSelectRanking('cp')}
        aria-label="CP Ranking"
        className="relative w-full aspect-[332/327] block bg-white active:scale-95 transition-transform focus:outline-none select-none"
      >
        <img
          src="/assets/home_royal_black/stage_cp_ranking.webp"
          alt="CP Ranking"
          decoding="sync"
          loading="eager"
          className="w-full h-full object-contain pointer-events-none"
        />

        {/* Real Live #1 CP Partner A */}
        <div
          className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full overflow-hidden border border-[#FBCFE8]/85 bg-[#3A1424] flex items-center justify-center shadow-[0_0_5px_rgba(244,114,182,0.5)] pointer-events-none"
          style={{ left: '32.5%', top: '56.5%', width: '16%', aspectRatio: '1 / 1' }}
        >
          {cpAvatarA ? (
            <img
              src={cpAvatarA}
              alt="Top CP Partner A"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          ) : (
            <span className="text-[8px] font-black text-[#FBCFE8] leading-none">💖</span>
          )}
        </div>

        {/* Real Live #1 CP Partner B */}
        <div
          className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full overflow-hidden border border-[#BAE6FD]/85 bg-[#19223B] flex items-center justify-center shadow-[0_0_5px_rgba(56,189,248,0.5)] pointer-events-none"
          style={{ left: '67.5%', top: '56.5%', width: '16%', aspectRatio: '1 / 1' }}
        >
          {cpAvatarB ? (
            <img
              src={cpAvatarB}
              alt="Top CP Partner B"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          ) : (
            <span className="text-[8px] font-black text-[#BAE6FD] leading-none">+</span>
          )}
        </div>
      </button>

      {/* ================= 3. FAMILY RANKING 3D PALACE STAGE ================= */}
      <button
        type="button"
        onClick={() => onSelectRanking('family')}
        aria-label="Family Ranking"
        className="relative w-full aspect-[334/327] block bg-white active:scale-95 transition-transform focus:outline-none select-none"
      >
        <img
          src="/assets/home_royal_black/stage_family_ranking.webp"
          alt="Family Ranking"
          decoding="sync"
          loading="eager"
          className="w-full h-full object-contain pointer-events-none"
        />

        {/* Real Live #1 Family Crest */}
        <div
          className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full overflow-hidden border border-[#FDE68A]/85 bg-[#2A1905] flex items-center justify-center shadow-[0_0_6px_rgba(250,204,21,0.55)] pointer-events-none"
          style={{ left: '50%', top: '51.5%', width: '14.8%', aspectRatio: '1 / 1' }}
        >
          {fam1 ? (
            <img
              src={fam1}
              alt="Top 1 Family"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          ) : (
            <span className="text-[8px] font-black text-[#FDE68A] leading-none">👑</span>
          )}
        </div>

        {/* Real Live #2 Family Crest */}
        <div
          className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full overflow-hidden border border-[#E0F2FE]/80 bg-[#132238] flex items-center justify-center pointer-events-none"
          style={{ left: '23.5%', top: '70%', width: '12.5%', aspectRatio: '1 / 1' }}
        >
          {fam2 ? (
            <img
              src={fam2}
              alt="Top 2 Family"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          ) : (
            <span className="text-[7px] font-black text-[#BAE6FD] leading-none">+</span>
          )}
        </div>

        {/* Real Live #3 Family Crest */}
        <div
          className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full overflow-hidden border border-[#FED7AA]/80 bg-[#2E1618] flex items-center justify-center pointer-events-none"
          style={{ left: '76.5%', top: '70%', width: '12.5%', aspectRatio: '1 / 1' }}
        >
          {fam3 ? (
            <img
              src={fam3}
              alt="Top 3 Family"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          ) : (
            <span className="text-[7px] font-black text-[#FBCFE8] leading-none">+</span>
          )}
        </div>
      </button>
    </div>
  );
};
