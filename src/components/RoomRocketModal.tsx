import React, { useEffect, useMemo, useState } from 'react';
import { ASSETS, type RoomItem } from '../data/mockData';
import type { UserProfileData } from './AuthLoginFlow';
import { Spinning3DRocket } from './Spinning3DRocket';
import {
  ROCKET_LEVEL_CONFIGS,
  formatDailyRoomExpProgress,
  formatRocketXpValue,
  getRocket2AmCycleInfo,
  getRocketConfigByLevel,
  getRoomRocketLevelProgress,
  getRoomRocketState,
  getSortedRoomRocketContributors,
  type RocketLevelNumber,
  type RocketRewardCardItem,
  type RocketRewardRoleTab,
} from '../data/roomRocketStore';
import { playUIClick } from '../utils/uiSound';

export interface RoomRocketModalProps {
  isOpen: boolean;
  onClose: () => void;
  room: RoomItem;
  userProfile: UserProfileData;
  userCoins: number;
  onOpenGiftPanel: () => void;
  onQuickSendRocketGift?: (coinsAmount: number, label: string) => void;
  onDirectLaunchRocketLevel?: (level: RocketLevelNumber) => void;
  on2AmAutoResetNotice?: () => void;
}

const ROLE_TABS: { id: RocketRewardRoleTab; label: string }[] = [
  { id: 'top1', label: 'TOP 1' },
  { id: 'top2', label: 'TOP 2' },
  { id: 'top3', label: 'TOP 3' },
  { id: 'owner', label: 'Room owner' },
  { id: 'launcher', label: 'Launcher' },
];

const QUICK_BOOST_PACKS = [
  { id: 'boost-50k', label: 'Rocket Fuel x1', coins: 50_000, xpText: '+50K XP' },
  { id: 'boost-500k', label: 'Super Fuel x10', coins: 500_000, xpText: '+500K XP' },
  { id: 'boost-2m', label: 'Mega Booster', coins: 2_000_000, xpText: '+2M XP' },
  { id: 'boost-15m', label: 'Full Launch Core', coins: 15_000_000, xpText: '+15M XP' },
];

const HexagonHeaderButton: React.FC<{
  onClick: () => void;
  ariaLabel: string;
  variant?: 'blue' | 'close';
  children: React.ReactNode;
}> = ({ onClick, ariaLabel, variant = 'blue', children }) => {
  const isClose = variant === 'close';
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      className="min-w-[40px] min-h-[42px] flex items-center justify-center active:scale-90 transition-transform focus:outline-none cursor-pointer"
    >
      <div className="relative w-[34px] h-[37px] flex items-center justify-center">
        <svg viewBox="0 0 40 44" className="absolute inset-0 w-full h-full drop-shadow-[0_2px_6px_rgba(0,0,0,0.6)]">
          <defs>
            <linearGradient id={isClose ? 'hexCloseFill' : 'hexBlueFill'} x1="0" y1="0" x2="0" y2="1">
              {isClose ? (
                <>
                  <stop offset="0%" stopColor="#172B56" />
                  <stop offset="100%" stopColor="#09142E" />
                </>
              ) : (
                <>
                  <stop offset="0%" stopColor="#3B82F6" />
                  <stop offset="55%" stopColor="#2563EB" />
                  <stop offset="100%" stopColor="#1D4ED8" />
                </>
              )}
            </linearGradient>
            <linearGradient id={isClose ? 'hexCloseStroke' : 'hexBlueStroke'} x1="0" y1="0" x2="0" y2="1">
              {isClose ? (
                <>
                  <stop offset="0%" stopColor="#38BDF8" />
                  <stop offset="100%" stopColor="#1E3A8A" />
                </>
              ) : (
                <>
                  <stop offset="0%" stopColor="#BAE6FD" />
                  <stop offset="50%" stopColor="#38BDF8" />
                  <stop offset="100%" stopColor="#60A5FA" />
                </>
              )}
            </linearGradient>
          </defs>
          <polygon
            points="20,2 37,11.5 37,32.5 20,42 3,32.5 3,11.5"
            fill={`url(#${isClose ? 'hexCloseFill' : 'hexBlueFill'})`}
            stroke={`url(#${isClose ? 'hexCloseStroke' : 'hexBlueStroke'})`}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <polygon
            points="20,5.5 33.8,13.4 33.8,30.6 20,38.5 6.2,30.6 6.2,13.4"
            fill="none"
            stroke="rgba(255,255,255,0.22)"
            strokeWidth="0.9"
          />
        </svg>
        <div className="relative z-10 flex items-center justify-center">{children}</div>
      </div>
    </button>
  );
};

const CyberSectionFrame: React.FC<{
  title: string;
  children: React.ReactNode;
}> = ({ title, children }) => (
  <div className="relative mx-2.5 mt-3 pt-4">
    {/* Outer Cyber-Blue Neon Beveled Frame */}
    <div
      className="relative rounded-[16px] pt-6 pb-4 px-2.5 overflow-hidden"
      style={{
        background:
          'linear-gradient(180deg, rgba(10, 42, 94, 0.94) 0%, rgba(7, 29, 72, 0.96) 55%, rgba(6, 22, 58, 0.98) 100%)',
        border: '1.6px solid #38BDF8',
        boxShadow:
          '0 0 16px rgba(56, 189, 248, 0.35), inset 0 0 18px rgba(56, 189, 248, 0.22)',
      }}
    >
      {/* Corner Sci-Fi Neon Accents */}
      <span className="pointer-events-none absolute top-0 left-3 w-8 h-[2.5px] bg-[#7DD3FC] shadow-[0_0_8px_#38BDF8]" />
      <span className="pointer-events-none absolute top-0 right-3 w-8 h-[2.5px] bg-[#7DD3FC] shadow-[0_0_8px_#38BDF8]" />
      <span className="pointer-events-none absolute bottom-0 left-6 w-12 h-[2px] bg-[#38BDF8]/80" />
      <span className="pointer-events-none absolute bottom-0 right-6 w-12 h-[2px] bg-[#38BDF8]/80" />

      {children}
    </div>

    {/* Top Center Hexagonal Chrome-Cyan Title Plaque ("Reward" / "Winners") */}
    <div className="absolute top-0 left-1/2 -translate-x-1/2 z-10 w-[184px] h-[36px] flex items-center justify-center select-none">
      <svg viewBox="0 0 220 44" className="absolute inset-0 w-full h-full drop-shadow-[0_3px_8px_rgba(0,0,0,0.65)]">
        <defs>
          <linearGradient id="cyberPlaqueBg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#07285B" />
            <stop offset="55%" stopColor="#0D4A8F" />
            <stop offset="100%" stopColor="#0EA5E9" />
          </linearGradient>
          <linearGradient id="cyberPlaqueRim" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#E0F2FE" />
            <stop offset="50%" stopColor="#38BDF8" />
            <stop offset="100%" stopColor="#93C5FD" />
          </linearGradient>
        </defs>
        <polygon
          points="22,3 198,3 215,22 198,41 22,41 5,22"
          fill="url(#cyberPlaqueBg)"
          stroke="url(#cyberPlaqueRim)"
          strokeWidth="2.4"
        />
        <polygon
          points="26,7 194,7 208,22 194,37 26,37 12,22"
          fill="none"
          stroke="rgba(186,230,253,0.45)"
          strokeWidth="1"
        />
      </svg>
      <span
        className="relative z-10 text-[15.5px] font-extrabold text-white tracking-wide leading-none"
        style={{ textShadow: '0 1.5px 4px rgba(0,0,0,0.85)' }}
      >
        {title}
      </span>
    </div>
  </div>
);

export const RoomRocketModal: React.FC<RoomRocketModalProps> = ({
  isOpen,
  onClose,
  room,
  userProfile,
  userCoins,
  onOpenGiftPanel,
  onQuickSendRocketGift,
  onDirectLaunchRocketLevel,
  on2AmAutoResetNotice,
}) => {
  const [nowDate, setNowDate] = useState<Date>(() => new Date());
  const [syncTick, setSyncTick] = useState(0);
  const [selectedLevel, setSelectedLevel] = useState<RocketLevelNumber>(1);
  const [roleTab, setRoleTab] = useState<RocketRewardRoleTab>('top1');
  const [subOverlay, setSubOverlay] = useState<'none' | 'ranking' | 'rules' | 'boost'>('none');
  const [previewReward, setPreviewReward] = useState<{
    item: RocketRewardCardItem;
    rocketLevel: RocketLevelNumber;
  } | null>(null);

  // Sync initial selected level to room's active Rocket when modal opens
  useEffect(() => {
    if (!isOpen) return;
    const { state } = getRoomRocketState(room.id, new Date());
    setSelectedLevel(state.activeLevel);
    setSubOverlay('none');
    setPreviewReward(null);
  }, [isOpen, room.id]);

  // Live 1000ms countdown & automatic 2:00 AM nightly reset watcher
  useEffect(() => {
    if (!isOpen) return;
    const tick = () => {
      const currentNow = new Date();
      setNowDate(currentNow);
      const { didResetFor2Am } = getRoomRocketState(room.id, currentNow);
      if (didResetFor2Am) {
        setSelectedLevel(1);
        setSyncTick((t) => t + 1);
        on2AmAutoResetNotice?.();
      }
    };
    const timer = window.setInterval(tick, 1000);
    const onRocketSync = () => setSyncTick((t) => t + 1);
    window.addEventListener('waki-room-rocket-updated', onRocketSync);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('waki-room-rocket-updated', onRocketSync);
    };
  }, [isOpen, room.id, on2AmAutoResetNotice]);

  const cycleInfo = useMemo(() => getRocket2AmCycleInfo(nowDate), [nowDate]);

  const rocketState = useMemo(
    () => getRoomRocketState(room.id, nowDate).state,
    [room.id, cycleInfo.cycleId, syncTick]
  );

  // Automatically follow the room's active Rocket level whenever a level completes & advances
  useEffect(() => {
    if (!isOpen) return;
    setSelectedLevel(rocketState.activeLevel);
  }, [rocketState.activeLevel, isOpen]);

  const selectedConfig = useMemo(
    () => getRocketConfigByLevel(selectedLevel),
    [selectedLevel]
  );

  const levelProgress = useMemo(
    () => getRoomRocketLevelProgress(rocketState, selectedLevel),
    [rocketState, selectedLevel]
  );

  const contributors = useMemo(
    () => getSortedRoomRocketContributors(rocketState),
    [rocketState]
  );

  if (!isOpen) return null;

  const rewardCards = selectedConfig.rewardsByRole[roleTab] || [];
  const row1Cards = rewardCards.slice(0, 3);
  const row2Cards = rewardCards.slice(3);

  const levelWinners = rocketState.winnersByLevel[selectedLevel] || null;
  const winnerSlots: {
    key: string;
    roleLabel: string;
    name: string | null;
    avatar: string | null;
    rewardTitle: string | null;
    rewardIconUrl: string | null;
  }[] = ROLE_TABS.map((rt) => {
    const matched = levelWinners?.find((w) => w.role === rt.id);
    return {
      key: rt.id,
      roleLabel: rt.label,
      name: matched?.name || null,
      avatar: matched?.avatar || null,
      rewardTitle: matched?.rewardTitle || null,
      rewardIconUrl: matched?.rewardIconUrl || null,
    };
  });

  const renderRewardCard = (card: RocketRewardCardItem) => (
    <div
      key={card.id}
      onClick={() => {
        if (card.hasPreviewPlay) {
          playUIClick('toggle');
          setPreviewReward({ item: card, rocketLevel: selectedLevel });
        }
      }}
      className={`relative rounded-[10px] overflow-hidden flex flex-col justify-between select-none ${
        card.hasPreviewPlay ? 'cursor-pointer active:scale-[0.98] transition-transform' : ''
      }`}
      style={{
        background: 'linear-gradient(180deg, #023B73 0%, #032B59 68%, #021E42 100%)',
        border: '1.3px solid #22D3EE',
        boxShadow: 'inset 0 0 10px rgba(34, 211, 238, 0.22)',
      }}
    >
      {/* Top-Right Gold Duration Ribbon ("1d" / "2d" / "3d" / "5d" / "7d") */}
      {card.durationBadge && (
        <div
          className="absolute top-0 right-0 z-20 min-w-[40px] h-[18px] px-2 rounded-bl-[9px] flex items-center justify-center shadow-xs"
          style={{
            background: 'linear-gradient(90deg, #FDE047 0%, #FACC15 55%, #EAB308 100%)',
          }}
        >
          <span className="text-[10.5px] font-extrabold text-[#1E1B18] leading-none tabular-nums">
            {card.durationBadge}
          </span>
        </div>
      )}

      {/* Hologram Artwork Area */}
      <div className="relative w-full aspect-[1.06/1] flex items-center justify-center overflow-hidden">
        <img
          src={card.imageUrl}
          alt={`${card.line1} ${card.line2}`}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover select-none pointer-events-none"
        />

        {/* Interactive Play Preview Button */}
        {card.hasPreviewPlay && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              playUIClick('toggle');
              setPreviewReward({ item: card, rocketLevel: selectedLevel });
            }}
            aria-label={`Preview ${card.line2}`}
            className="absolute bottom-1.5 right-1.5 z-20 w-[22px] h-[22px] rounded-full bg-white/25 backdrop-blur-[2px] border border-white/35 flex items-center justify-center active:scale-90 transition-transform"
          >
            <svg viewBox="0 0 16 16" className="w-2.5 h-2.5 translate-x-[0.5px]" fill="#FFFFFF">
              <polygon points="4,2.5 13,8 4,13.5" />
            </svg>
          </button>
        )}
      </div>

      {/* Bottom Beveled Cyan-Blue Title Plate */}
      <div
        className="px-1 py-1.5 text-center border-t border-[#38BDF8]/55 flex flex-col items-center justify-center min-h-[38px]"
        style={{
          background: 'linear-gradient(180deg, #065A9E 0%, #03356B 100%)',
        }}
      >
        <span className="text-[10.5px] font-medium text-white/95 leading-tight max-w-full truncate">
          {card.line1}
        </span>
        <span className="text-[11px] font-bold text-white leading-tight max-w-full truncate tabular-nums">
          {card.line2}
        </span>
      </div>
    </div>
  );

  return (
    <div
      className="absolute inset-0 z-40 flex flex-col justify-end bg-black/40"
      onClick={onClose}
    >
      {/* ================= 1:1 COSMIC ROCKET BOTTOM SHEET ================= */}
      <div
        className="relative w-full h-[80.5%] min-h-[520px] rounded-t-[24px] flex flex-col overflow-hidden select-none text-white shadow-[0_-12px_38px_rgba(0,0,0,0.82)] border-t border-[#60A5FA]/35"
        onClick={(e) => e.stopPropagation()}
        style={{
          background:
            'radial-gradient(ellipse at 50% 24%, #252468 0%, #131B4B 44%, #091132 82%, #050A21 100%)',
        }}
      >
        {/* Cosmic Starry Nebula + Ringed Saturn Planets Ambient Layer */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden z-0">
          {/* Nebula Glows */}
          <div
            className="absolute top-[14%] left-[8%] w-48 h-48 rounded-full opacity-35 blur-2xl"
            style={{ background: 'radial-gradient(circle, #38BDF8 0%, transparent 70%)' }}
          />
          <div
            className="absolute top-[20%] right-[4%] w-52 h-52 rounded-full opacity-30 blur-2xl"
            style={{ background: 'radial-gradient(circle, #A855F7 0%, transparent 72%)' }}
          />
          {/* Left Ringed Planet */}
          <svg
            viewBox="0 0 140 110"
            className="absolute top-[13%] -left-7 w-[112px] h-[88px] opacity-65"
          >
            <defs>
              <radialGradient id="planetLeftGrad" cx="0.65" cy="0.32" r="0.7">
                <stop offset="0%" stopColor="#64748B" />
                <stop offset="48%" stopColor="#1E293B" />
                <stop offset="100%" stopColor="#090D1E" />
              </radialGradient>
            </defs>
            <circle cx="62" cy="54" r="32" fill="url(#planetLeftGrad)" />
            <ellipse
              cx="62"
              cy="56"
              rx="58"
              ry="13"
              transform="rotate(20 62 56)"
              fill="none"
              stroke="rgba(186,230,253,0.36)"
              strokeWidth="4.5"
            />
            <ellipse
              cx="62"
              cy="56"
              rx="49"
              ry="10"
              transform="rotate(20 62 56)"
              fill="none"
              stroke="rgba(255,255,255,0.18)"
              strokeWidth="1.5"
            />
          </svg>
          {/* Top-Right Ringed Planet */}
          <svg
            viewBox="0 0 110 84"
            className="absolute top-[9%] -right-3 w-[82px] h-[62px] opacity-65"
          >
            <circle cx="56" cy="40" r="19" fill="#1E293B" />
            <ellipse
              cx="56"
              cy="41"
              rx="38"
              ry="8.5"
              transform="rotate(-16 56 41)"
              fill="none"
              stroke="rgba(147,197,253,0.38)"
              strokeWidth="3"
            />
          </svg>
        </div>

        {/* ================= STICKY TOP HEADER: 4 HEXAGON BUTTONS + 3D "Rocket" LOGO ================= */}
        <div className="relative z-20 px-2.5 pt-[max(8px,env(safe-area-inset-top))] pb-1 flex items-center justify-between shrink-0">
          {/* Left Pair: Trophy Ranking + Gift Booster */}
          <div className="flex items-center gap-1.5">
            <HexagonHeaderButton
              ariaLabel="Rocket Contribution Ranking"
              onClick={() => {
                playUIClick('nav');
                setSubOverlay((prev) => (prev === 'ranking' ? 'none' : 'ranking'));
              }}
            >
              <svg viewBox="0 0 24 24" className="w-[17px] h-[17px]" fill="none">
                <path
                  d="M7 4H17V9.2C17 11.96 14.76 14.2 12 14.2C9.24 14.2 7 11.96 7 9.2V4Z"
                  fill="#FDE047"
                />
                <path
                  d="M7 6H4.6C4.6 8.6 5.6 10 7 10.4M17 6H19.4C19.4 8.6 18.4 10 17 10.4M12 14.2V18.2M8.5 18.8H15.5"
                  stroke="#FACC15"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            </HexagonHeaderButton>

            <HexagonHeaderButton
              ariaLabel="Charge Rocket with Gifts"
              onClick={() => {
                playUIClick('nav');
                setSubOverlay((prev) => (prev === 'boost' ? 'none' : 'boost'));
              }}
            >
              <svg viewBox="0 0 24 24" className="w-[16px] h-[16px]" fill="none">
                <rect x="4.5" y="9" width="15" height="3.4" rx="1" fill="#FDE047" />
                <rect x="6" y="13.2" width="12" height="6.8" rx="1.4" fill="#FACC15" />
                <rect x="11" y="9" width="2" height="11" fill="#92400E" />
                <path
                  d="M12 9C9.8 5.8 6.8 6.8 8.2 9M12 9C14.2 5.8 17.2 6.8 15.8 9"
                  stroke="#FEF08A"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              </svg>
            </HexagonHeaderButton>
          </div>

          {/* Center 3D "Rocket" Cursive Gold-Cyan Logo */}
          <div className="h-[46px] flex items-center justify-center pointer-events-none">
            <img
              src="/assets/room_rocket/rocket_logo.webp"
              alt="Rocket"
              referrerPolicy="no-referrer"
              className="h-[46px] w-auto object-contain drop-shadow-[0_2px_10px_rgba(56,189,248,0.45)]"
            />
          </div>

          {/* Right Pair: Rules "?" + Close "X" */}
          <div className="flex items-center gap-1.5">
            <HexagonHeaderButton
              ariaLabel="Rocket Rules"
              onClick={() => {
                playUIClick('nav');
                setSubOverlay((prev) => (prev === 'rules' ? 'none' : 'rules'));
              }}
            >
              <span className="text-[16px] font-black text-[#FDE047] leading-none">?</span>
            </HexagonHeaderButton>

            <HexagonHeaderButton
              ariaLabel="Close Rocket Modal"
              variant="close"
              onClick={() => {
                playUIClick('tap');
                onClose();
              }}
            >
              <svg viewBox="0 0 20 20" className="w-[14px] h-[14px]" fill="none">
                <path
                  d="M5 5L15 15M15 5L5 15"
                  stroke="#FDE68A"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
              </svg>
            </HexagonHeaderButton>
          </div>
        </div>

        {/* ================= LIVE 2:00 AM NIGHTLY RESET COUNTDOWN BAR ================= */}
        <div
          className="relative z-20 h-[28px] flex items-center justify-center shrink-0"
          style={{
            background:
              'linear-gradient(90deg, rgba(14,35,82,0.15) 0%, rgba(28,74,148,0.58) 50%, rgba(14,35,82,0.15) 100%)',
            borderTop: '1px solid rgba(125, 211, 252, 0.35)',
            borderBottom: '1px solid rgba(125, 211, 252, 0.35)',
          }}
        >
          <div className="flex items-center gap-2 text-[13.5px] leading-none">
            <span className="text-[#BAE6FD]/90 font-normal tracking-wide">countdown</span>
            <span className="text-white font-semibold tabular-nums tracking-wider">
              {cycleInfo.days} : {cycleInfo.hours} : {cycleInfo.minutes} : {cycleInfo.seconds}
            </span>
          </div>
        </div>

        {/* ================= SCROLLABLE COSMIC LAUNCHPAD + 5 ROCKETS + REWARD + WINNERS ================= */}
        <div className="relative z-10 flex-1 min-h-0 overflow-y-auto overscroll-y-contain pb-[max(24px,env(safe-area-inset-bottom))]">
          {/* Subtle Center Pull Bar */}
          <div className="w-10 h-1 rounded-full bg-white/20 mx-auto mt-2" />

          {/* 1. 3D COSMIC LAUNCHPAD STAGE WITH 1:1 BEHANCE 5-ROCKET MODELS (Lv.1 Small -> Lv.5 Giant Flagship) */}
          <div className="relative h-[252px] flex flex-col items-center justify-end overflow-visible pt-1">
            {/* Vertical Cyan Energy Beam from Launchpad into Rocket */}
            <div
              className="pointer-events-none absolute bottom-[52px] left-1/2 -translate-x-1/2 w-[56px] h-[132px] z-10"
              style={{
                background:
                  'linear-gradient(180deg, rgba(56,189,248,0) 0%, rgba(56,189,248,0.18) 55%, rgba(125,211,252,0.52) 100%)',
                filter: 'blur(6px)',
              }}
            />

            {/* 1:1 Behance 3D Rocket Model (Changes Design & Scale from Lv.1 Small -> Lv.5 Flagship!) */}
            <div className="relative z-20 -mb-[44px]">
              <Spinning3DRocket level={selectedLevel} variant="stage" />
            </div>

            {/* Exact 3D Sci-Fi Glowing Cyan Circular Launchpad Pedestal */}
            <div className="relative z-10 w-[264px] h-[98px] flex items-center justify-center pointer-events-none">
              <img
                src="/assets/room_rocket/launchpad_pedestal.webp"
                alt="Cosmic Launchpad"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain select-none"
              />
              {/* Subtle Rotating Holographic Cyan Energy Ring on Pad Top */}
              <div className="absolute top-[16px] w-[144px] h-[38px] rounded-full border border-[#7DD3FC]/55 shadow-[0_0_12px_rgba(56,189,248,0.55)] animate-pulse" />
            </div>
          </div>

          {/* 2. STICKY 5 ROCKET SELECTOR ROW (1 .. 5 — Small to Big) */}
          <div
            className="sticky top-0 z-30 py-2 px-3 flex items-center justify-center gap-2"
            style={{
              background:
                'linear-gradient(180deg, rgba(11,20,56,0.92) 0%, rgba(11,20,56,0.78) 85%, rgba(11,20,56,0) 100%)',
              backdropFilter: 'blur(4px)',
            }}
          >
            {ROCKET_LEVEL_CONFIGS.map((cfg) => {
              const isSelected = selectedLevel === cfg.level;
              const isLaunched = rocketState.launchedLevels.includes(cfg.level);
              return (
                <button
                  key={cfg.level}
                  type="button"
                  onClick={() => {
                    playUIClick('toggle');
                    setSelectedLevel(cfg.level);
                  }}
                  aria-label={`Select Rocket ${cfg.level}`}
                  className={`relative rounded-[11px] overflow-hidden shrink-0 transition-transform duration-150 focus:outline-none cursor-pointer ${
                    isSelected
                      ? 'w-[68px] h-[72px] border-[2px] border-[#FACC15] shadow-[0_0_14px_rgba(250,204,21,0.65)] scale-105'
                      : 'w-[56px] h-[58px] border-[1.4px] border-[#60A5FA]/80 opacity-95 hover:opacity-100'
                  }`}
                  style={{
                    background: 'linear-gradient(180deg, #1E3A78 0%, #142654 100%)',
                  }}
                >
                  <img
                    src={cfg.thumbnailUrl}
                    alt={cfg.name}
                    decoding="sync"
                    loading="eager"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover select-none pointer-events-none"
                  />

                  {/* Launched Checkmark Indicator if Completed in Current 2:00 AM Cycle */}
                  {isLaunched && (
                    <span className="absolute top-1 left-1 z-20 px-1 py-[0.5px] rounded bg-emerald-500/90 text-[8px] font-black text-white leading-none">
                      ✓
                    </span>
                  )}

                  {/* Corner Number Badge (Gold when selected, Cyan-Blue when inactive — matches r1.jpg 1:1) */}
                  <span
                    className={`absolute bottom-0 right-0 z-20 flex items-center justify-center font-extrabold leading-none tabular-nums ${
                      isSelected
                        ? 'w-[22px] h-[22px] rounded-tl-[9px] bg-gradient-to-br from-[#FEF08A] via-[#FACC15] to-[#EAB308] text-[#111827] text-[13px]'
                        : 'w-[17px] h-[17px] rounded-tl-[7px] bg-gradient-to-br from-[#38BDF8] to-[#2563EB] text-white text-[10.5px]'
                    }`}
                  >
                    {cfg.level}
                  </span>
                </button>
              );
            })}
          </div>

          {/* 3. SCI-FI CYAN BEVELED XP PROGRESS BAR ("Lv0 | 0 / 15M | Lv1") — Tap to Fuel/Launch */}
          <div className="px-3 mt-1">
            <button
              type="button"
              onClick={() => {
                playUIClick('nav');
                setSubOverlay('boost');
              }}
              aria-label="Fuel Room Rocket"
              className="w-full relative h-[32px] rounded-full px-3 flex items-center justify-between gap-2 overflow-hidden cursor-pointer active:scale-[0.99] transition-transform focus:outline-none"
              style={{
                background: 'linear-gradient(180deg, #1E6BB8 0%, #0E3A75 50%, #155399 100%)',
                border: '1.5px solid #67E8F9',
                boxShadow:
                  '0 0 10px rgba(56,189,248,0.4), inset 0 1px 2px rgba(255,255,255,0.45)',
              }}
            >
              <span className="text-[11.5px] font-bold text-white leading-none shrink-0 tabular-nums">
                {selectedConfig.fromLabel}
              </span>

              {/* Recessed Dark-Blue XP Bar Track */}
              <div className="relative flex-1 h-[18px] rounded-full bg-[#072146] border border-[#38BDF8]/45 overflow-hidden flex items-center justify-center">
                {levelProgress.percent > 0 && (
                  <div
                    className="absolute inset-y-0 left-0 rounded-full transition-transform duration-300 origin-left"
                    style={{
                      width: '100%',
                      transform: `scaleX(${Math.min(1, levelProgress.percent / 100)})`,
                      background:
                        'linear-gradient(90deg, #0284C7 0%, #38BDF8 55%, #FACC15 100%)',
                    }}
                  />
                )}
                <span
                  className="relative z-10 text-[11.5px] font-extrabold text-[#FACC15] leading-none tabular-nums"
                  style={{ textShadow: '0 1px 3px rgba(0,0,0,0.95)' }}
                >
                  {formatRocketXpValue(levelProgress.currentXp)} / {selectedConfig.targetXpShort}
                </span>
              </div>

              <span className="text-[11.5px] font-bold text-white leading-none shrink-0 tabular-nums">
                {selectedConfig.toLabel}
              </span>
            </button>
          </div>

          {/* 4. CYBER-BLUE SCI-FI FRAME 1: "Reward" (TOP 1 | TOP 2 | TOP 3 | Room owner | Launcher) */}
          <CyberSectionFrame title="Reward">
            {/* Role Sub-Tabs Row */}
            <div className="flex items-center justify-between overflow-x-auto no-scrollbar pb-2.5 mb-1 px-0.5 gap-1">
              {ROLE_TABS.map((tab, idx) => {
                const isActive = roleTab === tab.id;
                return (
                  <React.Fragment key={tab.id}>
                    <button
                      type="button"
                      onClick={() => {
                        playUIClick('tap');
                        setRoleTab(tab.id);
                      }}
                      className="relative py-1 px-1.5 flex flex-col items-center shrink-0 focus:outline-none cursor-pointer"
                    >
                      <span
                        className={`text-[13px] whitespace-nowrap leading-none transition-colors ${
                          isActive ? 'font-extrabold text-[#FACC15]' : 'font-medium text-white/92'
                        }`}
                      >
                        {tab.label}
                      </span>

                      {/* Active Gold Line + Diamond Underline Indicator (Matches r2/r4/r5 1:1) */}
                      <div
                        className={`mt-1.5 flex items-center justify-center transition-opacity ${
                          isActive ? 'opacity-100' : 'opacity-0'
                        }`}
                      >
                        <span className="w-3.5 h-[1.5px] bg-[#FACC15]" />
                        <span className="w-1.5 h-1.5 bg-[#FACC15] rotate-45 mx-0.5" />
                        <span className="w-3.5 h-[1.5px] bg-[#FACC15]" />
                      </div>
                    </button>

                    {idx < ROLE_TABS.length - 1 && (
                      <span className="h-3.5 w-[1px] bg-[#38BDF8]/35 shrink-0 -mt-1.5" />
                    )}
                  </React.Fragment>
                );
              })}
            </div>

            {/* Row 1: 3 Reward Cards */}
            <div className="grid grid-cols-3 gap-2">{row1Cards.map(renderRewardCard)}</div>

            {/* Row 2: Centered 1-2 Reward Cards (Matches r2/r4/r5 1:1) */}
            {row2Cards.length > 0 && (
              <div className="mt-2.5 flex justify-center gap-2.5">
                {row2Cards.map((card) => (
                  <div key={card.id} className="w-[calc(33.333%-4px)]">
                    {renderRewardCard(card)}
                  </div>
                ))}
              </div>
            )}

            {/* Real Daily Room Experience Limit Progress Footer */}
            <div className="mt-3.5 px-1 text-[11.5px] leading-[1.45] text-white/90">
              *The daily experience reward for each room has an upper limit. Your progress in this
              room today is :{' '}
              <span className="font-bold text-[#FBBF24] tabular-nums">
                {formatDailyRoomExpProgress(rocketState.dailyExpRewardProgress)}/1500M
              </span>
            </div>
          </CyberSectionFrame>

          {/* 5. CYBER-BLUE SCI-FI FRAME 2: "Winners" (Matches r3.jpg 1:1 — 100% Real Data!) */}
          <CyberSectionFrame title="Winners">
            <div className="space-y-2.5 mt-1">
              {winnerSlots.map((slot) => {
                const hasWinner = Boolean(slot.name && slot.avatar);
                return (
                  <div
                    key={slot.key}
                    className="rounded-[10px] px-3.5 py-2.5 flex items-center justify-between"
                    style={{
                      background:
                        'linear-gradient(90deg, rgba(11, 37, 89, 0.95) 0%, rgba(10, 56, 118, 0.92) 100%)',
                      border: '1.2px solid rgba(56, 189, 248, 0.55)',
                    }}
                  >
                    {/* Left: Real Winner Avatar + Name (or "Waiting" before launch) */}
                    <div className="flex items-center gap-3 min-w-0">
                      {hasWinner ? (
                        <img
                          src={slot.avatar!}
                          alt={slot.name!}
                          referrerPolicy="no-referrer"
                          className="w-[46px] h-[46px] rounded-full object-cover border-[1.5px] border-[#FACC15] shrink-0"
                        />
                      ) : (
                        <div className="w-[46px] h-[46px] rounded-full bg-[#13255C] border-[1.4px] border-[#60A5FA]/65 shrink-0" />
                      )}
                      <div className="min-w-0">
                        <div className="text-[13.5px] font-semibold text-[#93C5FD] truncate">
                          {hasWinner ? slot.name : 'Waiting'}
                        </div>
                        {hasWinner && (
                          <div className="text-[10.5px] text-[#FDE047] font-medium">
                            {slot.roleLabel} • Rocket Lv.{selectedLevel}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Right: Won Reward Box (or "Waiting" before launch) */}
                    <div className="flex flex-col items-center shrink-0 min-w-[68px]">
                      {hasWinner && slot.rewardIconUrl ? (
                        <img
                          src={slot.rewardIconUrl}
                          alt={slot.rewardTitle || 'Reward'}
                          referrerPolicy="no-referrer"
                          className="w-[40px] h-[40px] rounded-[8px] object-cover border border-[#38BDF8]"
                        />
                      ) : (
                        <div className="w-[40px] h-[40px] rounded-[8px] bg-[#13255C] border-[1.4px] border-[#60A5FA]/65" />
                      )}
                      <span className="mt-1 text-[11px] text-[#93C5FD] font-medium max-w-[92px] truncate">
                        {hasWinner ? slot.rewardTitle : 'Waiting'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </CyberSectionFrame>
        </div>

        {/* ================= OVERLAY 1: REAL ROOM ROCKET RANKING (TROPHY HEXAGON) ================= */}
        {subOverlay === 'ranking' && (
          <div
            className="absolute inset-0 z-40 bg-[#071130]/96 backdrop-blur-md flex flex-col p-4"
            onClick={() => setSubOverlay('none')}
          >
            <div
              className="flex-1 flex flex-col overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between pb-3 border-b border-[#38BDF8]/25">
                <div>
                  <h3 className="text-[15px] font-extrabold text-white">
                    Rocket Contribution Ranking
                  </h3>
                  <p className="text-[11px] text-[#93C5FD]">
                    Current 2:00 AM Cycle • Auto-resets nightly at 02:00 AM
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSubOverlay('none')}
                  className="w-8 h-8 rounded-full bg-white/10 text-white text-xs font-bold flex items-center justify-center"
                >
                  ✕
                </button>
              </div>

              <div className="flex-1 overflow-y-auto py-3 space-y-2">
                {contributors.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center px-4">
                    <div className="text-[13px] font-semibold text-white/85">
                      No gifts contributed in this cycle yet
                    </div>
                    <p className="mt-1 text-[11.5px] text-[#93C5FD]/80">
                      Send real gifts in this room to charge Rocket Lv.{rocketState.activeLevel} and
                      claim TOP 1 rewards!
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSubOverlay('none');
                        onClose();
                        onOpenGiftPanel();
                      }}
                      className="mt-4 px-5 py-2 rounded-xl bg-gradient-to-r from-[#38BDF8] to-[#2563EB] text-white text-xs font-extrabold active:scale-95 transition-transform"
                    >
                      Send Gift in Room
                    </button>
                  </div>
                ) : (
                  contributors.map((c, idx) => (
                    <div
                      key={c.uid}
                      className="rounded-xl bg-[#0D2254] border border-[#38BDF8]/35 px-3 py-2.5 flex items-center justify-between"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-6 h-6 rounded-full text-xs font-black flex items-center justify-center shrink-0 tabular-nums ${
                            idx === 0
                              ? 'bg-[#FACC15] text-black'
                              : idx === 1
                              ? 'bg-[#E2E8F0] text-slate-900'
                              : idx === 2
                              ? 'bg-[#FDBA74] text-amber-950'
                              : 'bg-white/10 text-white'
                          }`}
                        >
                          {idx + 1}
                        </span>
                        <img
                          src={c.avatar || ASSETS.SHEHZADA_AVATAR}
                          alt={c.name}
                          referrerPolicy="no-referrer"
                          className="w-9 h-9 rounded-full object-cover border border-[#38BDF8]"
                        />
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-white truncate">{c.name}</div>
                          <div className="text-[10px] text-[#93C5FD]">VIP {c.vipLevel}</div>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-xs font-extrabold text-[#FACC15] tabular-nums">
                          {formatRocketXpValue(c.xpContributed)} XP
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* ================= OVERLAY 2: CHARGE ROCKET / SEND REAL GIFTS (GIFT HEXAGON) ================= */}
        {subOverlay === 'boost' && (
          <div
            className="absolute inset-0 z-40 bg-[#071130]/96 backdrop-blur-md flex flex-col p-4"
            onClick={() => setSubOverlay('none')}
          >
            <div
              className="flex-1 flex flex-col justify-between overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div>
                <div className="flex items-center justify-between pb-3 border-b border-[#38BDF8]/25">
                  <div>
                    <h3 className="text-[15px] font-extrabold text-white">
                      Charge Room Rocket (Lv.{rocketState.activeLevel})
                    </h3>
                    <p className="text-[11px] text-[#93C5FD] tabular-nums">
                      My Real Balance: {userCoins.toLocaleString()} Coins • 1 Coin = 1 Rocket XP
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSubOverlay('none')}
                    className="w-8 h-8 rounded-full bg-white/10 text-white text-xs font-bold flex items-center justify-center"
                  >
                    ✕
                  </button>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2.5">
                  {QUICK_BOOST_PACKS.map((pack) => (
                    <button
                      key={pack.id}
                      type="button"
                      onClick={() => {
                        if (!onQuickSendRocketGift) return;
                        playUIClick('reward');
                        onQuickSendRocketGift(pack.coins, pack.label);
                        setSubOverlay('none');
                      }}
                      className="rounded-xl p-3 text-left border transition-transform active:scale-95 cursor-pointer bg-[#0E2963] border-[#38BDF8] hover:border-[#FACC15]"
                    >
                      <div className="text-xs font-extrabold text-white">{pack.label}</div>
                      <div className="mt-1 text-[13px] font-black text-[#FACC15] tabular-nums">
                        {pack.xpText}
                      </div>
                      <div className="mt-1 text-[10.5px] text-[#93C5FD] tabular-nums">
                        +{formatRocketXpValue(pack.coins)} Rocket Task
                      </div>
                    </button>
                  ))}
                </div>

                {(() => {
                  const activeTargetCfg = getRocketConfigByLevel(rocketState.activeLevel);
                  const remainingToLaunch = Math.max(
                    1,
                    activeTargetCfg.targetXp - rocketState.currentLevelXp
                  );
                  return (
                    <div className="mt-2.5 space-y-2">
                      <button
                        type="button"
                        onClick={() => {
                          if (onDirectLaunchRocketLevel) {
                            playUIClick('reward');
                            onDirectLaunchRocketLevel(rocketState.activeLevel);
                            setSubOverlay('none');
                            onClose();
                          } else if (onQuickSendRocketGift) {
                            playUIClick('reward');
                            onQuickSendRocketGift(
                              remainingToLaunch,
                              `Rocket Lv.${rocketState.activeLevel} Full Launch`
                            );
                            setSubOverlay('none');
                          }
                        }}
                        className="w-full rounded-xl px-3.5 py-2.5 flex items-center justify-between border transition-transform active:scale-[0.99] cursor-pointer bg-gradient-to-r from-[#7C2D12]/90 via-[#9A3412]/90 to-[#B45309]/90 border-[#FACC15]"
                      >
                        <div className="text-left">
                          <div className="text-xs font-extrabold text-[#FEF08A]">
                            🚀 Launch Active Rocket Lv.{rocketState.activeLevel} (100% Task Done)
                          </div>
                          <div className="text-[10.5px] text-white/85 tabular-nums">
                            Full Screen Liftoff + 5s All-Rooms Flight Banner
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <span className="text-xs font-black text-[#FACC15] tabular-nums">
                            +{formatRocketXpValue(remainingToLaunch)} XP
                          </span>
                        </div>
                      </button>

                      {/* Direct Test-Launch for Selected Rocket Level (Lv.1 to Lv.5) */}
                      {onDirectLaunchRocketLevel && (
                        <button
                          type="button"
                          onClick={() => {
                            playUIClick('reward');
                            onDirectLaunchRocketLevel(selectedLevel);
                            setSubOverlay('none');
                            onClose();
                          }}
                          className="w-full rounded-xl px-3 py-2 flex items-center justify-between border transition-transform active:scale-[0.99] cursor-pointer bg-gradient-to-r from-[#1E3A78] to-[#142654] border-[#38BDF8]"
                        >
                          <div className="text-left">
                            <span className="text-xs font-extrabold text-[#93C5FD]">
                              ✨ Launch Selected Rocket Lv.{selectedLevel} ({selectedConfig.name})
                            </span>
                            <div className="text-[10px] text-white/70">
                              Direct 100% Launch with Distinct 3D Model & Colors
                            </div>
                          </div>
                          <span className="text-[11px] font-black text-[#38BDF8] shrink-0">
                            Launch Lv.{selectedLevel} ➔
                          </span>
                        </button>
                      )}
                    </div>
                  );
                })()}
              </div>

              <button
                type="button"
                onClick={() => {
                  setSubOverlay('none');
                  onClose();
                  onOpenGiftPanel();
                }}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-[#38BDF8] via-[#2563EB] to-[#1D4ED8] text-white text-xs font-extrabold shadow-lg active:scale-[0.99] transition-transform cursor-pointer"
              >
                Open Room Gift Panel to Send Gifts
              </button>
            </div>
          </div>
        )}

        {/* ================= OVERLAY 3: ROCKET RULES ("?" HEXAGON) ================= */}
        {subOverlay === 'rules' && (
          <div
            className="absolute inset-0 z-40 bg-[#071130]/96 backdrop-blur-md flex flex-col p-4"
            onClick={() => setSubOverlay('none')}
          >
            <div
              className="flex-1 flex flex-col overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between pb-3 border-b border-[#38BDF8]/25">
                <h3 className="text-[15px] font-extrabold text-white">Rocket Event Rules</h3>
                <button
                  type="button"
                  onClick={() => setSubOverlay('none')}
                  className="w-8 h-8 rounded-full bg-white/10 text-white text-xs font-bold flex items-center justify-center"
                >
                  ✕
                </button>
              </div>

              <div className="flex-1 overflow-y-auto py-3 space-y-2.5 text-[12px] leading-relaxed text-[#E0F2FE]/90">
                <p>
                  1. Every room has 5 Rocket levels from small to mega flagship: Rocket 1 (15M XP),
                  Rocket 2 (45M XP), Rocket 3 (120M XP), Rocket 4 (300M XP), and Rocket 5 (600M XP).
                </p>
                <p>
                  2. Sending any real gift inside the room adds Rocket XP immediately (1 Coin = 1
                  XP). When a Rocket reaches 100% XP, it launches across the room and unlocks the
                  next bigger Rocket!
                </p>
                <p>
                  3. Upon launch, real rewards (Coins, Profile Photo Frame, Gran Torino Car, EXP,
                  and Medal of Honor) are distributed to TOP 1, TOP 2, TOP 3 contributors, Room
                  owner, and Launcher.
                </p>
                <p className="text-[#FACC15] font-semibold">
                  4. Nightly 2:00 AM Auto-Reset: Every night at 02:00 AM sharp, regardless of which
                  Rocket level or XP the room has reached, the Rocket automatically resets and
                  restarts from Rocket 1 (0 XP) for the new cycle.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* ================= REWARD LIVE PREVIEW MODAL ("▶" PLAY BUTTON) ================= */}
        {previewReward && (
          <div
            className="absolute inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => setPreviewReward(null)}
          >
            <div
              className="w-full max-w-[290px] rounded-2xl bg-[#081C42] border border-[#38BDF8] p-4 text-center shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="text-xs font-extrabold text-[#7DD3FC]">
                Rocket Lv.{previewReward.rocketLevel} Reward Preview
              </div>
              <div className="my-3 relative w-32 h-32 mx-auto rounded-2xl overflow-hidden border border-[#22D3EE]/50 flex items-center justify-center bg-[#032B59]">
                <img
                  src={previewReward.item.imageUrl}
                  alt={previewReward.item.line2}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                {previewReward.item.kind === 'frame' && (
                  <img
                    src={userProfile.avatar || ASSETS.SHEHZADA_AVATAR}
                    alt={userProfile.nickname}
                    referrerPolicy="no-referrer"
                    className="absolute w-14 h-14 rounded-full object-cover"
                  />
                )}
              </div>
              <div className="text-sm font-extrabold text-white">
                {previewReward.item.line1} • {previewReward.item.line2}
              </div>
              {previewReward.item.durationBadge && (
                <div className="mt-0.5 text-xs text-[#FACC15] font-bold">
                  Duration: {previewReward.item.durationBadge}
                </div>
              )}
              <button
                type="button"
                onClick={() => setPreviewReward(null)}
                className="mt-3 w-full py-2 rounded-xl bg-[#2563EB] text-white text-xs font-bold active:scale-95 transition-transform"
              >
                Close Preview
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
