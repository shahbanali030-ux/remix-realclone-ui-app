import React, { useEffect, useState } from 'react';
import { ASSETS } from '../data/mockData';
import { resolveAssetUrl } from '../utils/assetRegistry';
import { type RealRocketLaunchBroadcastEvent } from '../data/roomRocketStore';
import { playUIClick, playLevelRocketSound } from '../utils/uiSound';
import { loadGlobalCurrentUser } from './AuthLoginFlow';

export interface RoomRocketStageDrawModalProps {
  isOpen: boolean;
  onClose: () => void;
  event: RealRocketLaunchBroadcastEvent;
  onClaimReward: (coins: number, rewardTitle: string) => void;
  userCoins: number;
}

interface DrawPrizeSpec {
  coins: number;
  badge: string;
  itemName: string;
  icon: string;
}

const STAGE_PRIZES: Record<number, DrawPrizeSpec> = {
  1: { coins: 50_000, badge: 'Emerald Jet', itemName: '50K Lucky Coins + EXP Card', icon: '💎' },
  2: { coins: 100_000, badge: 'Sapphire Cruiser', itemName: '100K Lucky Coins + Star Medal', icon: '⭐' },
  3: { coins: 200_000, badge: 'Amethyst Destroyer', itemName: '200K Lucky Coins + Honor Crest', icon: '👑' },
  4: { coins: 350_000, badge: 'Crimson Dreadnought', itemName: '350K Lucky Coins + Supercar Ride', icon: '🏎️' },
  5: { coins: 500_000, badge: 'Imperial 24K Fleet', itemName: '500K Lucky Coins + 24K Rocket Frame', icon: '🚀' },
};

export const RoomRocketStageDrawModal: React.FC<RoomRocketStageDrawModalProps> = ({
  isOpen,
  onClose,
  event,
  onClaimReward,
}) => {
  const [secondsLeft, setSecondsLeft] = useState<number>(60);
  const [hasDrawn, setHasDrawn] = useState<boolean>(false);
  const [wonPrize, setWonPrize] = useState<DrawPrizeSpec | null>(null);

  const lv = Math.max(1, Math.min(5, event.rocketLevel || 5));
  const prize = STAGE_PRIZES[lv] || STAGE_PRIZES[5];

  const activeUser = typeof window !== 'undefined' ? loadGlobalCurrentUser() : null;
  const heroAvatarRaw =
    event.top1Avatar ||
    event.launcherAvatar ||
    activeUser?.avatar;
  const heroName =
    event.top1Name ||
    event.launcherName ||
    activeUser?.nickname ||
    'Star User';
  const resolvedHeroAvatar =
    (heroAvatarRaw && heroAvatarRaw !== ASSETS.BOY_CHIN_AVATAR
      ? resolveAssetUrl(heroAvatarRaw)
      : (activeUser?.avatar && activeUser.avatar !== ASSETS.BOY_CHIN_AVATAR
          ? resolveAssetUrl(activeUser.avatar)
          : ASSETS.SEAT2_RAJA_AVATAR_4K)) || ASSETS.SEAT2_RAJA_AVATAR_4K;

  // 60-second countdown matching Screenshot 2 ("Draw now (56 s)")
  useEffect(() => {
    if (!isOpen) return;
    setHasDrawn(false);
    setWonPrize(null);
    setSecondsLeft(60);

    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [isOpen, event.eventId]);

  if (!isOpen) return null;

  const handleDrawNow = () => {
    if (hasDrawn || secondsLeft <= 0) return;
    playUIClick('reward');
    playLevelRocketSound(lv);
    setHasDrawn(true);
    setWonPrize(prize);
    onClaimReward(prize.coins, prize.itemName);
  };

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-3 select-none">
      {/* 4K Cosmic Space Backdrop matching Screenshot 2 */}
      <div
        className="absolute inset-0 bg-black/88 backdrop-blur-md transition-opacity"
        onClick={onClose}
      />

      {/* Main Stage Reached Modal Card matching Screenshot 2 exactly */}
      <div
        className="relative z-10 w-full max-w-[400px] flex flex-col items-center text-center animate-in fade-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top-Right Round Close Button matching Screenshot 2 (X) */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute -top-3 right-1 z-30 w-9 h-9 rounded-full bg-black/60 border border-white/30 text-white hover:text-amber-300 flex items-center justify-center active:scale-95 transition-all shadow-lg"
        >
          <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>

        {/* 1:1 Rocket Throne Vessel matching Screenshot 2 */}
        <div className="relative w-[300px] max-w-[85vw] aspect-[820/1140] pointer-events-none drop-shadow-[0_12px_36px_rgba(250,204,21,0.35)]">
          {/* Real Launcher Circular DP centered inside the Rocket Porthole (cx: 50%, cy: 27.5%, diam: 18%) */}
          <div
            className="absolute z-30 rounded-full overflow-hidden bg-[#0A1A2F] pointer-events-auto shadow-2xl"
            style={{
              left: '50%',
              top: '27.5%',
              width: '18%',
              aspectRatio: '1/1',
              transform: 'translate(-50%, -50%)',
              boxShadow: '0 0 0 2.5px #EF4444, 0 0 0 4.5px #FACC15, 0 0 18px rgba(250,204,21,0.95)',
            }}
          >
            <img
              src={resolvedHeroAvatar}
              alt={heroName}
              decoding="sync"
              loading="eager"
              referrerPolicy="no-referrer"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = ASSETS.SEAT2_RAJA_AVATAR_4K;
              }}
              className="w-full h-full object-cover select-none"
            />
          </div>

          {/* Golden Rocket Throne Artwork */}
          <img
            src="/assets/room_rocket/rocket_stage_draw_vessel.webp"
            alt={`Stage ${lv} Rocket Vessel`}
            className="relative z-20 w-full h-full object-contain pointer-events-none select-none"
          />
        </div>

        {/* Interactive "Draw now" Button matching Screenshot 2 */}
        <div className="mt-3 w-full flex flex-col items-center">
          {!hasDrawn ? (
            <button
              type="button"
              onClick={handleDrawNow}
              disabled={secondsLeft <= 0}
              className="relative cursor-pointer group active:scale-95 transition-transform focus:outline-none"
            >
              {/* Royal Blue Jewel Pill with Golden Winged Filigree Border */}
              <div
                className="relative px-12 py-3 rounded-full flex flex-col items-center justify-center border-2 border-[#FACC15] shadow-[0_0_24px_rgba(59,130,246,0.85)]"
                style={{
                  background: 'linear-gradient(180deg, #1D4ED8 0%, #1E40AF 50%, #172554 100%)',
                }}
              >
                {/* Golden Winged Filigree Accents on Left & Right */}
                <div className="absolute -left-2 top-1/2 -translate-y-1/2 w-4 h-4 rotate-45 border-l-2 border-b-2 border-[#FACC15] bg-[#1D4ED8]" />
                <div className="absolute -right-2 top-1/2 -translate-y-1/2 w-4 h-4 rotate-45 border-r-2 border-t-2 border-[#FACC15] bg-[#1D4ED8]" />

                <span className="text-white text-lg font-black italic tracking-wide drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)] leading-tight">
                  Draw now
                </span>
                <span className="text-white/90 text-sm font-bold tabular-nums leading-none mt-0.5">
                  ({secondsLeft} s)
                </span>
              </div>
            </button>
          ) : (
            /* Claimed State with Prize Reveal Card */
            <div className="w-full max-w-[320px] p-3 rounded-2xl bg-gradient-to-b from-[#1E293B]/95 to-[#0F172A]/95 border-2 border-[#FACC15] shadow-[0_0_30px_rgba(250,204,21,0.45)] text-center animate-in zoom-in-95 duration-200">
              <div className="text-2xl mb-1">{wonPrize?.icon || '🎉'}</div>
              <div className="text-sm font-black text-[#FACC15] tracking-wide">
                🎉 Reward Claimed Successfully!
              </div>
              <div className="text-xs font-bold text-white mt-1">
                Won <span className="text-amber-300 font-extrabold">+{wonPrize?.coins.toLocaleString()} Coins</span>
              </div>
              <div className="text-[11px] text-white/70 mt-0.5">
                {wonPrize?.itemName}
              </div>
              <button
                type="button"
                onClick={onClose}
                className="mt-2.5 px-6 py-1.5 rounded-full bg-gradient-to-r from-[#FACC15] to-[#F59E0B] text-black font-black text-xs shadow-md active:scale-95 transition-transform"
              >
                Great!
              </button>
            </div>
          )}

          {/* Yellow Announcement Text matching Screenshot 2 */}
          <div className="mt-4 space-y-1 text-center">
            <div className="text-base font-extrabold text-[#FACC15] drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]">
              Stage {lv} of APP Rocket has been reached!
            </div>
            <div className="text-sm font-bold text-[#FDE68A] drop-shadow-[0_1.5px_4px_rgba(0,0,0,0.95)]">
              Come and draw rewards.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
