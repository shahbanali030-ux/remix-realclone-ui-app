import React, { useRef, useState } from 'react';
import { playUIClick } from '../utils/uiSound';

export type RoomStageThemeId = 'disco_default' | 'royal_gold' | 'emerald_palace' | 'cosmic_velvet' | 'uae_national';
export type RoomSeatCountOption = 8 | 10 | 12 | 15 | 18;

export interface CustomBgmTrack {
  id: string;
  title: string;
  url: string;
  sizeLabel?: string;
}

export interface RoomStageThemeConfig {
  id: RoomStageThemeId;
  name: string;
  baseBg: string;
  overlayGradient: string;
  stageBackgroundGradient?: string;
  hideStagePhoto?: boolean;
  imageFilter: string;
  previewSwatches: [string, string];
}

export const ROOM_STAGE_THEMES: RoomStageThemeConfig[] = [
  {
    id: 'disco_default',
    name: 'Deep Blue & Purple',
    baseBg: '#0A0B2E',
    overlayGradient:
      'linear-gradient(180deg, #0A1148 0%, #141759 22%, #21165E 48%, #161046 76%, #0A0B2E 100%)',
    stageBackgroundGradient:
      'linear-gradient(180deg, #0A1148 0%, #141759 22%, #21165E 48%, #161046 76%, #0A0B2E 100%)',
    hideStagePhoto: true,
    imageFilter: 'none',
    previewSwatches: ['#101862', '#21165E'],
  },
  {
    id: 'royal_gold',
    name: 'Royal Amber Palace',
    baseBg: '#1F1307',
    overlayGradient:
      'linear-gradient(180deg, rgba(45,26,6,0.32) 0%, rgba(180,83,9,0.12) 32%, rgba(45,26,6,0.58) 76%, #1F1307 100%)',
    imageFilter: 'sepia(0.45) saturate(1.45) hue-rotate(-14deg)',
    previewSwatches: ['#D97706', '#1F1307'],
  },
  {
    id: 'emerald_palace',
    name: 'Emerald Starlight',
    baseBg: '#06241E',
    overlayGradient:
      'linear-gradient(180deg, rgba(6,36,30,0.30) 0%, rgba(16,185,129,0.10) 34%, rgba(6,36,30,0.62) 78%, #06241E 100%)',
    imageFilter: 'hue-rotate(115deg) saturate(1.25)',
    previewSwatches: ['#10B981', '#06241E'],
  },
  {
    id: 'cosmic_velvet',
    name: 'Crimson Velvet Lounge',
    baseBg: '#23081A',
    overlayGradient:
      'linear-gradient(180deg, rgba(35,8,26,0.30) 0%, rgba(219,39,119,0.12) 34%, rgba(35,8,26,0.64) 78%, #23081A 100%)',
    imageFilter: 'hue-rotate(62deg) saturate(1.35)',
    previewSwatches: ['#DB2777', '#23081A'],
  },
  {
    id: 'uae_national',
    name: 'UAE National Day',
    baseBg: '#061A14',
    overlayGradient:
      'linear-gradient(180deg, rgba(185,28,28,0.22) 0%, rgba(16,185,129,0.16) 28%, rgba(217,119,6,0.16) 55%, rgba(6,26,20,0.72) 82%, #061A14 100%)',
    imageFilter: 'hue-rotate(110deg) saturate(1.4) contrast(1.06)',
    previewSwatches: ['#059669', '#DC2626'],
  },
];

export const BGM_TRACKS = [
  { id: 'chill_lounge', title: 'Midnight Chill Lounge', bpm: 84, notes: [261.63, 329.63, 392.0, 493.88] },
  { id: 'golden_party', title: 'Golden Party Groove', bpm: 108, notes: [293.66, 369.99, 440.0, 587.33] },
  { id: 'dreamy_harp', title: 'Starlight Acoustic Vibes', bpm: 72, notes: [220.0, 261.63, 329.63, 392.0] },
];

type SubPanelType =
  | null
  | 'bgm'
  | 'room_mode'
  | 'room_theme'
  | 'seat'
  | 'private_room'
  | 'counter_settings'
  | 'setting'
  | 'report'
  | 'launch_event'
  | 'lucky_settings';

export interface RoomBasicToolsSheetProps {
  isOpen: boolean;
  onClose: () => void;
  roomTitle: string;
  onChangeRoomTitle: (nextTitle: string) => void;
  roomAnnouncement: string;
  onChangeRoomAnnouncement: (nextText: string) => void;
  isRoomSoundOn: boolean;
  onToggleRoomSound: () => void;
  isBgmPlaying: boolean;
  bgmTrackIndex: number;
  activeCustomTrackId: string | null;
  customBgmTracks: CustomBgmTrack[];
  onAddCustomBgmTracks: (tracks: CustomBgmTrack[]) => void;
  onSelectCustomBgmTrack: (trackId: string, playing: boolean) => void;
  onRemoveCustomBgmTrack: (trackId: string) => void;
  bgmVolume: number;
  onToggleBgm: (playing: boolean, trackIdx?: number) => void;
  onChangeBgmVolume: (vol: number) => void;
  roomMode: 'party8' | 'boss9' | 'lounge';
  onChangeRoomMode: (mode: 'party8' | 'boss9' | 'lounge') => void;
  roomSeatCount: RoomSeatCountOption;
  onChangeRoomSeatCount: (count: RoomSeatCountOption) => void;
  isEffectsBlocked: boolean;
  onToggleBlockEffects: () => void;
  roomThemeId: RoomStageThemeId;
  onChangeRoomTheme: (themeId: RoomStageThemeId) => void;
  customRoomBgUrl: string | null;
  onChangeCustomRoomBg: (dataUrl: string | null) => void;
  occupiedSeat: number;
  lockedSeats: number[];
  onSelectUserSeat: (seatNum: number) => void;
  onToggleLockSeat: (seatNum: number) => void;
  onSetAllSeatsLocked?: (locked: boolean) => void;
  isLocalFullRoomCheck?: boolean;
  onToggleLocalFullRoomCheck?: () => void;
  isPrivateRoom: boolean;
  roomPassword: string;
  onUpdatePrivateRoom: (enabled: boolean, password: string) => void;
  counterScope: 'All' | 'Host' | 'Mics';
  onChangeCounterScope: (scope: 'All' | 'Host' | 'Mics') => void;
  isCounterEnabled: boolean;
  onToggleCounterEnabled: () => void;
  onResetSeatCounter: () => void;
  isPublicScreenOn: boolean;
  onTogglePublicScreen: () => void;
  onClearPublicScreen: () => void;
  onBroadcastRoomMessage: (sender: string, text: string) => void;
  onRewardLuckyCoins: (amount: number) => void;
  onToast: (msg: string) => void;
  currentUserName: string;
}

const TealSettingsCogIcon: React.FC = () => (
  <svg className="w-[11px] h-[11px] shrink-0" viewBox="0 0 20 20" fill="none">
    <path
      d="M10 1.8L12.1 3.1L14.6 2.9L15.7 5.1L17.9 6.4L17.5 8.9L18.6 11.1L16.9 13L16.5 15.5L14 16L12.1 17.8L9.8 16.9L7.4 17.8L5.6 16L3.1 15.5L2.7 13L1.1 11.1L2.2 8.9L1.8 6.4L4 5.1L5.1 2.9L7.6 3.1L10 1.8Z"
      fill="#2CE5D8"
    />
    <circle cx="9.9" cy="9.9" r="2.8" fill="#000000" />
  </svg>
);

async function compressRoomWallpaperPhoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image'));
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        try {
          const maxW = 900;
          const maxH = 1600;
          const scale = Math.min(1, maxW / (img.width || 1), maxH / (img.height || 1));
          const w = Math.max(1, Math.round(img.width * scale));
          const h = Math.max(1, Math.round(img.height * scale));
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(String(reader.result));
            return;
          }
          ctx.drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL('image/webp', 0.84));
        } catch {
          resolve(String(reader.result));
        }
      };
      img.onerror = () => resolve(String(reader.result));
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export const RoomBasicToolsSheet: React.FC<RoomBasicToolsSheetProps> = ({
  isOpen,
  onClose,
  roomTitle,
  onChangeRoomTitle,
  roomAnnouncement,
  onChangeRoomAnnouncement,
  isRoomSoundOn,
  onToggleRoomSound,
  isBgmPlaying,
  bgmTrackIndex,
  activeCustomTrackId,
  customBgmTracks,
  onAddCustomBgmTracks,
  onSelectCustomBgmTrack,
  onRemoveCustomBgmTrack,
  bgmVolume,
  onToggleBgm,
  onChangeBgmVolume,
  roomMode,
  onChangeRoomMode,
  roomSeatCount,
  onChangeRoomSeatCount,
  isEffectsBlocked,
  onToggleBlockEffects,
  roomThemeId,
  onChangeRoomTheme,
  customRoomBgUrl,
  onChangeCustomRoomBg,
  occupiedSeat,
  lockedSeats,
  onSelectUserSeat,
  onToggleLockSeat,
  onSetAllSeatsLocked,
  isLocalFullRoomCheck = false,
  onToggleLocalFullRoomCheck,
  isPrivateRoom,
  roomPassword,
  onUpdatePrivateRoom,
  counterScope,
  onChangeCounterScope,
  isCounterEnabled,
  onToggleCounterEnabled,
  onResetSeatCounter,
  isPublicScreenOn,
  onTogglePublicScreen,
  onClearPublicScreen,
  onBroadcastRoomMessage,
  onRewardLuckyCoins,
  onToast,
  currentUserName,
}) => {
  const [subPanel, setSubPanel] = useState<SubPanelType>(null);
  const [draftPassword, setDraftPassword] = useState<string>(roomPassword || '9501');
  const [draftTitle, setDraftTitle] = useState<string>(roomTitle);
  const [draftNotice, setDraftNotice] = useState<string>(roomAnnouncement);
  const [luckyTargetDigit, setLuckyTargetDigit] = useState<number>(7);
  const [lastRolledLucky, setLastRolledLucky] = useState<string | null>(null);
  const bgmFileInputRef = useRef<HTMLInputElement | null>(null);
  const themePhotoInputRef = useRef<HTMLInputElement | null>(null);

  const handleUploadBgmSongs = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    const added: CustomBgmTrack[] = files.map((file) => {
      const cleanTitle = file.name.replace(/\.[^/.]+$/, '').trim() || 'Custom Song';
      const mb = (file.size / (1024 * 1024)).toFixed(1);
      return {
        id: `bgm-user-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        title: cleanTitle,
        url: URL.createObjectURL(file),
        sizeLabel: `${mb} MB`,
      };
    });
    onAddCustomBgmTracks(added);
    e.target.value = '';
  };

  const handleUploadThemePhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressRoomWallpaperPhoto(file);
      onChangeCustomRoomBg(compressed);
      onToast('🖼️ Custom Room Theme Photo Applied!');
      setSubPanel(null);
    } catch {
      onToast('⚠️ Failed to load theme photo');
    }
    e.target.value = '';
  };

  if (!isOpen) return null;

  const handleCloseAll = () => {
    setSubPanel(null);
    onClose();
  };

  const handleRollLuckyNumber = (forceTripleSeven = false) => {
    playUIClick('reward');
    const digits = forceTripleSeven
      ? `${luckyTargetDigit}${luckyTargetDigit}${luckyTargetDigit}`
      : String(Math.floor(Math.random() * 1000)).padStart(3, '0');
    setLastRolledLucky(digits);

    const targetChar = String(luckyTargetDigit);
    const matchCount = digits.split('').filter((d) => d === targetChar).length;

    if (matchCount === 3) {
      onRewardLuckyCoins(777);
      onBroadcastRoomMessage(
        currentUserName,
        `🎰 Lucky Number Rolled: [${digits}] — JACKPOT! Won +777 Free Coins!`
      );
      onToast(`🎰 Lucky Number ${digits}! +777 Free Coins!`);
    } else if (matchCount >= 1) {
      const prize = matchCount * 88;
      onRewardLuckyCoins(prize);
      onBroadcastRoomMessage(
        currentUserName,
        `🎰 Lucky Number Rolled: [${digits}] — Matched "${targetChar}" (+${prize} Free Coins)`
      );
      onToast(`🎰 Rolled ${digits} • Won +${prize} Free Coins!`);
    } else {
      onBroadcastRoomMessage(currentUserName, `🎰 Lucky Number Rolled: [${digits}]`);
      onToast(`🎰 Lucky Number: ${digits}`);
    }
  };

  const renderBackHeader = (title: string) => (
    <div className="flex items-center justify-between px-2 pb-3.5 border-b border-white/10 mb-3.5">
      <button
        type="button"
        onClick={() => {
          playUIClick('tap');
          setSubPanel(null);
        }}
        className="flex items-center gap-1.5 text-white/90 hover:text-white text-[13px] font-semibold active:scale-95 transition-transform"
      >
        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none">
          <path
            d="M15 18L9 12L15 6"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <span>{title}</span>
      </button>
      <button
        type="button"
        onClick={handleCloseAll}
        className="w-6 h-6 rounded-full bg-white/10 text-white/75 text-xs flex items-center justify-center active:scale-90"
      >
        ✕
      </button>
    </div>
  );

  return (
    <div
      className="absolute inset-0 z-40 flex flex-col justify-end bg-black/35"
      onClick={handleCloseAll}
    >
      {/* Pure Black 1:1 Bottom Sheet */}
      <div
        className="w-full max-h-[88dvh] overflow-y-auto overscroll-y-contain bg-[#000000] rounded-t-[20px] px-2.5 pt-4 pb-[max(20px,env(safe-area-inset-bottom))] shadow-[0_-10px_34px_rgba(0,0,0,0.9)] text-white select-none"
        onClick={(e) => e.stopPropagation()}
      >
        {subPanel === null && (
          <>
            {/* Exact Header: "Basic tools" */}
            <div className="px-2 pb-4 flex items-center justify-between">
              <h3 className="text-[17.5px] font-bold text-white tracking-[-0.01em] leading-none">
                Basic tools
              </h3>
            </div>

            {/* Exact 5-Column x 3-Row Basic Tools Grid (13 Tools Only) */}
            <div className="grid grid-cols-5 gap-y-4 sm:gap-y-5 gap-x-0.5 items-start">
              {/* 1. Sound */}
              <button
                type="button"
                onClick={() => {
                  playUIClick('toggle');
                  onToggleRoomSound();
                }}
                className="flex flex-col items-center justify-start group focus:outline-none"
              >
                <div className="relative w-[54px] h-[54px] flex items-center justify-center active:scale-90 transition-transform">
                  <img
                    src="/assets/room_basic_tools/tool_sound.webp"
                    alt="Sound"
                    className={`w-[54px] h-[54px] object-contain ${
                      isRoomSoundOn ? '' : 'opacity-65'
                    }`}
                  />
                  {!isRoomSoundOn && (
                    <span className="absolute inset-0 flex items-center justify-center pointer-events-none">
                      <span className="w-[34px] h-[2.5px] bg-[#FF5252] rotate-45 rounded-full shadow" />
                    </span>
                  )}
                </div>
                <span className="mt-1 text-[11.5px] leading-tight text-[#9E9EA4] whitespace-nowrap">
                  {isRoomSoundOn ? 'Sound' : 'Muted'}
                </span>
              </button>

              {/* 2. BGM */}
              <button
                type="button"
                onClick={() => {
                  playUIClick('tap');
                  setSubPanel('bgm');
                }}
                className="flex flex-col items-center justify-start group focus:outline-none"
              >
                <div className="relative w-[54px] h-[54px] flex items-center justify-center active:scale-90 transition-transform">
                  <img
                    src="/assets/room_basic_tools/tool_bgm.webp"
                    alt="BGM"
                    className="w-[54px] h-[54px] object-contain"
                  />
                  {isBgmPlaying && (
                    <span className="absolute top-1 right-1 w-2.5 h-2.5 rounded-full bg-[#2CE5D8] ring-2 ring-black animate-pulse" />
                  )}
                </div>
                <span className="mt-1 text-[11.5px] leading-tight text-[#9E9EA4] whitespace-nowrap">
                  BGM
                </span>
              </button>

              {/* 3. Room mode */}
              <button
                type="button"
                onClick={() => {
                  playUIClick('tap');
                  setSubPanel('room_mode');
                }}
                className="flex flex-col items-center justify-start group focus:outline-none"
              >
                <div className="relative w-[54px] h-[54px] flex items-center justify-center active:scale-90 transition-transform">
                  <img
                    src="/assets/room_basic_tools/tool_room_mode.webp"
                    alt="Room mode"
                    className="w-[54px] h-[54px] object-contain"
                  />
                </div>
                <span className="mt-1 text-[11.5px] leading-tight text-[#9E9EA4] whitespace-nowrap">
                  Room mode
                </span>
              </button>

              {/* 4. Block effects */}
              <button
                type="button"
                onClick={() => {
                  playUIClick('toggle');
                  onToggleBlockEffects();
                }}
                className="flex flex-col items-center justify-start group focus:outline-none"
              >
                <div className="relative w-[54px] h-[54px] flex items-center justify-center active:scale-90 transition-transform">
                  <img
                    src="/assets/room_basic_tools/tool_block_effects.webp"
                    alt="Block effects"
                    className="w-[54px] h-[54px] object-contain"
                  />
                  {isEffectsBlocked && (
                    <span className="absolute top-1 right-1 w-2.5 h-2.5 rounded-full bg-[#F5C451] ring-2 ring-black" />
                  )}
                </div>
                <span
                  className={`mt-1 text-[11.5px] leading-tight whitespace-nowrap ${
                    isEffectsBlocked ? 'text-[#F5C451] font-medium' : 'text-[#9E9EA4]'
                  }`}
                >
                  Block effects
                </span>
              </button>

              {/* 5. Room theme */}
              <button
                type="button"
                onClick={() => {
                  playUIClick('tap');
                  setSubPanel('room_theme');
                }}
                className="flex flex-col items-center justify-start group focus:outline-none"
              >
                <div className="relative w-[54px] h-[54px] flex items-center justify-center active:scale-90 transition-transform">
                  <img
                    src="/assets/room_basic_tools/tool_room_theme.webp"
                    alt="Room theme"
                    className="w-[54px] h-[54px] object-contain"
                  />
                </div>
                <span className="mt-1 text-[11.5px] leading-tight text-[#9E9EA4] whitespace-nowrap">
                  Room theme
                </span>
              </button>

              {/* 6. Seat */}
              <button
                type="button"
                onClick={() => {
                  playUIClick('tap');
                  setSubPanel('seat');
                }}
                className="flex flex-col items-center justify-start group focus:outline-none"
              >
                <div className="relative w-[54px] h-[54px] flex items-center justify-center active:scale-90 transition-transform">
                  <img
                    src="/assets/room_basic_tools/tool_seat.webp"
                    alt="Seat"
                    className="w-[54px] h-[54px] object-contain"
                  />
                </div>
                <span className="mt-1 text-[11.5px] leading-tight text-[#9E9EA4] whitespace-nowrap">
                  Seat
                </span>
              </button>

              {/* 7. Private room + "Password 9501" sublabel */}
              <button
                type="button"
                onClick={() => {
                  playUIClick('tap');
                  setDraftPassword(roomPassword || '9501');
                  setSubPanel('private_room');
                }}
                className="flex flex-col items-center justify-start group focus:outline-none"
              >
                <div className="relative w-[54px] h-[54px] flex items-center justify-center active:scale-90 transition-transform">
                  <img
                    src="/assets/room_basic_tools/tool_private_room.webp"
                    alt="Private room"
                    className="w-[54px] h-[54px] object-contain"
                  />
                </div>
                <span className="mt-1 text-[11.5px] leading-tight text-[#9E9EA4] whitespace-nowrap">
                  Private room
                </span>
                <span className="mt-0.5 text-[9.5px] leading-tight text-[#66666C] whitespace-nowrap tabular-nums">
                  {isPrivateRoom ? `Password ${roomPassword}` : 'Off'}
                </span>
              </button>

              {/* 8. Counter ("All" badge) + Teal "Click Settings" */}
              <div className="flex flex-col items-center justify-start">
                <button
                  type="button"
                  onClick={() => {
                    playUIClick('toggle');
                    onToggleCounterEnabled();
                  }}
                  className="flex flex-col items-center justify-start focus:outline-none"
                >
                  <div className="relative w-[54px] h-[54px] flex items-center justify-center active:scale-90 transition-transform">
                    <img
                      src="/assets/room_basic_tools/tool_counter.webp"
                      alt="Counter"
                      className={`w-[54px] h-[54px] object-contain ${
                        isCounterEnabled ? '' : 'opacity-60'
                      }`}
                    />
                    {counterScope !== 'All' && (
                      <span className="absolute top-[2px] left-[2px] px-1.5 py-[1px] rounded-tl-full rounded-bl-full rounded-tr-full bg-[#ECC053] text-[#1A1200] text-[8.5px] font-bold leading-tight">
                        {counterScope}
                      </span>
                    )}
                  </div>
                  <span className="mt-1 text-[11.5px] leading-tight text-[#9E9EA4] whitespace-nowrap">
                    Counter
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playUIClick('tap');
                    setSubPanel('counter_settings');
                  }}
                  className="mt-0.5 inline-flex items-center justify-center gap-0.5 text-[10px] leading-tight text-[#2CE5D8] whitespace-nowrap active:opacity-75"
                >
                  <TealSettingsCogIcon />
                  <span>Click Settings</span>
                </button>
              </div>

              {/* 9. Public Screen */}
              <button
                type="button"
                onClick={() => {
                  playUIClick('toggle');
                  onTogglePublicScreen();
                }}
                className="flex flex-col items-center justify-start group focus:outline-none"
              >
                <div className="relative w-[54px] h-[54px] flex items-center justify-center active:scale-90 transition-transform">
                  <img
                    src="/assets/room_basic_tools/tool_public_screen.webp"
                    alt="Public Screen"
                    className={`w-[54px] h-[54px] object-contain ${
                      isPublicScreenOn ? '' : 'opacity-60'
                    }`}
                  />
                  {!isPublicScreenOn && (
                    <span className="absolute inset-0 flex items-center justify-center pointer-events-none">
                      <span className="w-[34px] h-[2.5px] bg-[#FF5252] rotate-45 rounded-full shadow" />
                    </span>
                  )}
                </div>
                <span className="mt-1 text-[11.5px] leading-tight text-[#9E9EA4] whitespace-nowrap">
                  Public Screen
                </span>
              </button>

              {/* 10. Setting */}
              <button
                type="button"
                onClick={() => {
                  playUIClick('tap');
                  setDraftTitle(roomTitle);
                  setDraftNotice(roomAnnouncement);
                  setSubPanel('setting');
                }}
                className="flex flex-col items-center justify-start group focus:outline-none"
              >
                <div className="relative w-[54px] h-[54px] flex items-center justify-center active:scale-90 transition-transform">
                  <img
                    src="/assets/room_basic_tools/tool_setting.webp"
                    alt="Setting"
                    className="w-[54px] h-[54px] object-contain"
                  />
                </div>
                <span className="mt-1 text-[11.5px] leading-tight text-[#9E9EA4] whitespace-nowrap">
                  Setting
                </span>
              </button>

              {/* 11. Report */}
              <button
                type="button"
                onClick={() => {
                  playUIClick('tap');
                  setSubPanel('report');
                }}
                className="flex flex-col items-center justify-start group focus:outline-none"
              >
                <div className="relative w-[54px] h-[54px] flex items-center justify-center active:scale-90 transition-transform">
                  <img
                    src="/assets/room_basic_tools/tool_report.webp"
                    alt="Report"
                    className="w-[54px] h-[54px] object-contain"
                  />
                </div>
                <span className="mt-1 text-[11.5px] leading-tight text-[#9E9EA4] whitespace-nowrap">
                  Report
                </span>
              </button>

              {/* 12. Launch event */}
              <button
                type="button"
                onClick={() => {
                  playUIClick('tap');
                  setSubPanel('launch_event');
                }}
                className="flex flex-col items-center justify-start group focus:outline-none"
              >
                <div className="relative w-[54px] h-[54px] flex items-center justify-center active:scale-90 transition-transform">
                  <img
                    src="/assets/room_basic_tools/tool_launch_event.webp"
                    alt="Launch event"
                    className="w-[54px] h-[54px] object-contain"
                  />
                </div>
                <span className="mt-1 text-[11.5px] leading-tight text-[#9E9EA4] whitespace-nowrap">
                  Launch event
                </span>
              </button>

              {/* 13. Lucky number ("Free" badge + 777) + Teal "Click Settings" */}
              <div className="flex flex-col items-center justify-start">
                <button
                  type="button"
                  onClick={() => handleRollLuckyNumber(false)}
                  className="flex flex-col items-center justify-start focus:outline-none"
                >
                  <div className="relative w-[54px] h-[54px] flex items-center justify-center active:scale-90 transition-transform">
                    <img
                      src="/assets/room_basic_tools/tool_lucky_number.webp"
                      alt="Lucky number"
                      className="w-[54px] h-[54px] object-contain"
                    />
                  </div>
                  <span className="mt-1 text-[11.5px] leading-tight text-[#9E9EA4] whitespace-nowrap">
                    Lucky number
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playUIClick('tap');
                    setSubPanel('lucky_settings');
                  }}
                  className="mt-0.5 inline-flex items-center justify-center gap-0.5 text-[10px] leading-tight text-[#2CE5D8] whitespace-nowrap active:opacity-75"
                >
                  <TealSettingsCogIcon />
                  <span>Click Settings</span>
                </button>
              </div>
            </div>
          </>
        )}

        {/* ================= SUB-PANEL: BGM PLAYER + LOCAL SONG UPLOADER ================= */}
        {subPanel === 'bgm' && (
          <div className="px-2 pb-1">
            {renderBackHeader('Room BGM & My Songs')}

            {/* Upload Local Song / MP3 Button */}
            <input
              ref={bgmFileInputRef}
              type="file"
              accept="audio/*,.mp3,.wav,.m4a,.aac,.ogg"
              multiple
              onChange={handleUploadBgmSongs}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => {
                playUIClick('tap');
                bgmFileInputRef.current?.click();
              }}
              className="w-full mb-2.5 py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#2CE5D8] to-[#0EA5E9] text-black font-extrabold text-xs flex items-center justify-center gap-2 shadow active:scale-98 transition-transform"
            >
              <span>🎵</span>
              <span>+ Add Song / MP3 from Device</span>
            </button>

            <div className="max-h-[215px] overflow-y-auto space-y-2 mb-3 pr-0.5">
              {/* User Uploaded Songs */}
              {customBgmTracks.map((song) => {
                const active = isBgmPlaying && activeCustomTrackId === song.id;
                return (
                  <div
                    key={song.id}
                    className={`w-full px-3 py-2 rounded-xl flex items-center justify-between gap-2 transition-colors ${
                      active
                        ? 'bg-[#1D2829] border border-[#2CE5D8]/70'
                        : 'bg-[#151517] border border-white/10'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        playUIClick('tap');
                        onSelectCustomBgmTrack(song.id, !active);
                      }}
                      className="flex-1 min-w-0 text-left"
                    >
                      <div className="text-xs font-semibold text-white truncate">
                        🎵 {song.title}
                      </div>
                      <div className="text-[10px] text-[#2CE5D8]/85">
                        My Uploaded Song {song.sizeLabel ? `· ${song.sizeLabel}` : ''}
                      </div>
                    </button>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          playUIClick('tap');
                          onSelectCustomBgmTrack(song.id, !active);
                        }}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold ${
                          active ? 'bg-[#2CE5D8] text-black' : 'bg-white/10 text-white/85'
                        }`}
                      >
                        {active ? 'Pause' : 'Play'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          playUIClick('tap');
                          onRemoveCustomBgmTrack(song.id);
                        }}
                        aria-label="Remove song"
                        className="w-7 h-7 rounded-lg bg-white/8 text-white/60 hover:text-[#FCA5A5] text-xs flex items-center justify-center"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                );
              })}

              {/* Built-In Ambient Tracks */}
              {BGM_TRACKS.map((track, idx) => {
                const active =
                  isBgmPlaying && activeCustomTrackId === null && bgmTrackIndex === idx;
                return (
                  <button
                    key={track.id}
                    type="button"
                    onClick={() => {
                      playUIClick('tap');
                      onToggleBgm(!active, idx);
                    }}
                    className={`w-full px-3 py-2.5 rounded-xl flex items-center justify-between text-left transition-colors ${
                      active
                        ? 'bg-[#1D2829] border border-[#2CE5D8]/60'
                        : 'bg-[#151517] border border-white/8'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-semibold text-white">{track.title}</div>
                      <div className="text-[10px] text-white/50">{track.bpm} BPM · Built-in Loop</div>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold ${
                        active ? 'bg-[#2CE5D8] text-black' : 'bg-white/10 text-white/85'
                      }`}
                    >
                      {active ? 'Pause' : 'Play'}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="px-1 flex items-center gap-3">
              <span className="text-[11px] text-white/65 shrink-0">Volume</span>
              <input
                type="range"
                min={5}
                max={100}
                value={Math.round(bgmVolume * 100)}
                onChange={(e) => onChangeBgmVolume(Number(e.target.value) / 100)}
                className="flex-1 accent-[#2CE5D8] h-1.5"
              />
              <span className="text-[11px] text-white/80 tabular-nums w-9 text-right">
                {Math.round(bgmVolume * 100)}%
              </span>
            </div>
          </div>
        )}

        {/* ================= SUB-PANEL: ROOM MODE + SEAT EXPANSION UP TO 18 SEATS ================= */}
        {subPanel === 'room_mode' && (
          <div className="px-2 pb-1">
            {renderBackHeader('Room Mode & Seat Capacity')}

            {/* Seat Count Expansion Selector (8 / 10 / 12 / 15 / 18 Seats) */}
            <div className="mb-3">
              <div className="text-[11px] font-semibold text-white/75 mb-1.5">
                Room Mic Seats (Expand up to 18 Seats):
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                {([8, 10, 12, 15, 18] as const).map((cnt) => {
                  const activeCnt = roomSeatCount === cnt;
                  return (
                    <button
                      key={cnt}
                      type="button"
                      onClick={() => {
                        playUIClick('toggle');
                        onChangeRoomSeatCount(cnt);
                      }}
                      className={`py-2 rounded-xl text-xs font-extrabold border transition-all ${
                        activeCnt
                          ? 'bg-[#F5C451] border-[#FEF08A] text-black shadow'
                          : 'bg-[#151517] border-white/12 text-white/80'
                      }`}
                    >
                      {cnt} Seats
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              {[
                {
                  id: 'boss9' as const,
                  label: `Host + BOSS Throne (${roomSeatCount} Mics)`,
                  desc: `Top Host & VIP Boss throne with ${roomSeatCount} speaker seats`,
                },
                {
                  id: 'party8' as const,
                  label: `Party Mode (${roomSeatCount} Mics)`,
                  desc: `Standard host mic + ${roomSeatCount} open party seats (BOSS hidden)`,
                },
                {
                  id: 'lounge' as const,
                  label: `Mega Chat Lounge (${roomSeatCount} Mics)`,
                  desc: 'Relaxed voice chat layout with open mic seating',
                },
              ].map((m) => {
                const selected = roomMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      playUIClick('toggle');
                      onChangeRoomMode(m.id);
                      setSubPanel(null);
                    }}
                    className={`w-full px-3 py-2.5 rounded-xl flex items-center justify-between text-left ${
                      selected
                        ? 'bg-[#242014] border border-[#F5C451]/70'
                        : 'bg-[#151517] border border-white/8'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-semibold text-white">{m.label}</div>
                      <div className="text-[10.5px] text-white/55 mt-0.5">{m.desc}</div>
                    </div>
                    <span
                      className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                        selected ? 'border-[#F5C451] bg-[#F5C451]' : 'border-white/30'
                      }`}
                    >
                      {selected && <span className="w-1.5 h-1.5 rounded-full bg-black" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* ================= SUB-PANEL: ROOM THEME + CUSTOM GALLERY PHOTO WALLPAPER ================= */}
        {subPanel === 'room_theme' && (
          <div className="px-2 pb-1">
            {renderBackHeader('Room Theme & Custom Photo')}

            {/* Custom Gallery Photo Wallpaper Picker */}
            <input
              ref={themePhotoInputRef}
              type="file"
              accept="image/*"
              onChange={handleUploadThemePhoto}
              className="hidden"
            />
            <div className="mb-3 p-2.5 rounded-xl bg-[#16181D] border border-[#F5C451]/45 flex items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                {customRoomBgUrl ? (
                  <img
                    src={customRoomBgUrl}
                    alt="Custom Room Wallpaper"
                    className="w-11 h-11 rounded-lg object-cover border border-[#F5C451] shrink-0"
                  />
                ) : (
                  <div className="w-11 h-11 rounded-lg bg-white/8 border border-dashed border-white/25 flex items-center justify-center text-base shrink-0">
                    🖼️
                  </div>
                )}
                <div className="min-w-0">
                  <div className="text-xs font-bold text-white truncate">
                    {customRoomBgUrl ? 'Custom Room Photo Active' : 'Custom Photo Wallpaper'}
                  </div>
                  <div className="text-[10px] text-white/55">
                    Pick any photo from your gallery for room background
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {customRoomBgUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      playUIClick('tap');
                      onChangeCustomRoomBg(null);
                      onToast('🎨 Restored Preset Stage Theme');
                    }}
                    className="px-2 py-1.5 rounded-lg bg-white/10 text-white/80 text-[10.5px] font-semibold"
                  >
                    Reset
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    playUIClick('tap');
                    themePhotoInputRef.current?.click();
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#F5C451] text-black text-[11px] font-extrabold active:scale-95"
                >
                  {customRoomBgUrl ? 'Change Photo' : 'Choose Photo'}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {ROOM_STAGE_THEMES.map((theme) => {
                const active = !customRoomBgUrl && roomThemeId === theme.id;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() => {
                      playUIClick('toggle');
                      onChangeCustomRoomBg(null);
                      onChangeRoomTheme(theme.id);
                      onToast(`🎨 Theme applied: ${theme.name}`);
                      setSubPanel(null);
                    }}
                    className={`p-2.5 rounded-xl text-left border transition-all ${
                      active
                        ? 'border-[#F5C451] bg-[#1E1B12]'
                        : 'border-white/10 bg-[#151517]'
                    }`}
                  >
                    <div
                      className="h-11 rounded-lg mb-2 border border-white/10"
                      style={{
                        background: `linear-gradient(135deg, ${theme.previewSwatches[0]} 0%, ${theme.previewSwatches[1]} 100%)`,
                      }}
                    />
                    <div className="flex items-center justify-between">
                      <span className="text-[11.5px] font-semibold text-white truncate">
                        {theme.name}
                      </span>
                      {active && (
                        <span className="text-[10px] font-bold text-[#F5C451] shrink-0">Active</span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* ================= SUB-PANEL: SEAT MANAGEMENT (UP TO 18 SEATS) ================= */}
        {subPanel === 'seat' && (
          <div className="px-2 pb-1">
            {renderBackHeader(`Seat Management (${roomSeatCount} Seats)`)}

            {/* Quick Seat Count Bar (8 .. 18 Seats) */}
            <div className="mb-2.5 flex items-center justify-between gap-1.5">
              {([8, 10, 12, 15, 18] as const).map((cnt) => {
                const activeCnt = roomSeatCount === cnt;
                return (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => {
                      playUIClick('toggle');
                      onChangeRoomSeatCount(cnt);
                    }}
                    className={`flex-1 py-1.5 rounded-lg text-[11px] font-bold border ${
                      activeCnt
                        ? 'bg-[#2CE5D8] border-[#2CE5D8] text-black'
                        : 'bg-[#151517] border-white/10 text-white/75'
                    }`}
                  >
                    {cnt} Seats
                  </button>
                );
              })}
            </div>

            {(onSetAllSeatsLocked || onToggleLocalFullRoomCheck) && (
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                {onToggleLocalFullRoomCheck && (
                  <button
                    type="button"
                    onClick={() => {
                      playUIClick('toggle');
                      onToggleLocalFullRoomCheck();
                    }}
                    className={`w-full py-1.5 rounded-lg border text-[11px] font-bold transition-colors ${
                      isLocalFullRoomCheck
                        ? 'bg-[#2CE5D8]/20 border-[#2CE5D8] text-[#2CE5D8]'
                        : 'bg-white/10 border-white/15 text-white'
                    }`}
                  >
                    {isLocalFullRoomCheck
                      ? `✅ Local Room Full (${roomSeatCount} Seats Occupied) — Tap to Clear`
                      : `👥 Fill All ${roomSeatCount} Seats Locally`}
                  </button>
                )}
                {onSetAllSeatsLocked && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        playUIClick('toggle');
                        onSetAllSeatsLocked(true);
                      }}
                      className="flex-1 py-1.5 rounded-lg bg-white/8 border border-white/10 text-[10.5px] font-semibold text-white/85"
                    >
                      🔒 Lock All Seats
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        playUIClick('toggle');
                        onSetAllSeatsLocked(false);
                      }}
                      className="flex-1 py-1.5 rounded-lg bg-white/8 border border-white/10 text-[10.5px] font-semibold text-white/85"
                    >
                      🔓 Unlock All Seats
                    </button>
                  </>
                )}
              </div>
            )}

            <div className="max-h-[215px] overflow-y-auto grid grid-cols-4 gap-2 mb-2 pr-0.5">
              {Array.from({ length: roomSeatCount }, (_, idx) => idx + 1).map((seatNum) => {
                const isLocked = lockedSeats.includes(seatNum);
                const isMine = occupiedSeat === seatNum;
                return (
                  <div
                    key={seatNum}
                    className="p-2 rounded-xl bg-[#151517] border border-white/8 flex flex-col items-center gap-1.5"
                  >
                    <span className="text-[11px] font-semibold text-white">No.{seatNum}</span>
                    <div className="flex items-center gap-1 w-full">
                      <button
                        type="button"
                        onClick={() => {
                          playUIClick('tap');
                          onSelectUserSeat(isMine ? 99 : seatNum);
                        }}
                        className={`flex-1 py-1 rounded text-[10px] font-semibold ${
                          isMine
                            ? 'bg-[#2CE5D8] text-black'
                            : 'bg-white/10 text-white/85'
                        }`}
                      >
                        {isMine ? 'Seated' : 'Sit'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          playUIClick('toggle');
                          onToggleLockSeat(seatNum);
                        }}
                        className={`px-1.5 py-1 rounded text-[10px] font-semibold ${
                          isLocked
                            ? 'bg-[#EF4444]/25 text-[#FCA5A5]'
                            : 'bg-white/8 text-white/65'
                        }`}
                      >
                        {isLocked ? '🔒' : '🔓'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ================= SUB-PANEL: PRIVATE ROOM PASSWORD ================= */}
        {subPanel === 'private_room' && (
          <div className="px-2 pb-1">
            {renderBackHeader('Private Room Password')}
            <div className="flex items-center justify-between bg-[#151517] border border-white/10 rounded-xl px-3 py-2.5 mb-3">
              <div>
                <div className="text-xs font-semibold text-white">Enable Room Password</div>
                <div className="text-[10.5px] text-white/55">
                  Require 4-digit PIN to enter this voice room
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  const next = !isPrivateRoom;
                  const cleanPin = draftPassword.replace(/\D/g, '').slice(0, 4) || '9501';
                  onUpdatePrivateRoom(next, cleanPin);
                  onToast(next ? `🔒 Private Room Locked (PIN: ${cleanPin})` : '🔓 Private Room Unlocked');
                }}
                className={`w-11 h-6 rounded-full p-0.5 transition-colors ${
                  isPrivateRoom ? 'bg-[#2CE5D8]' : 'bg-white/20'
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full bg-white transition-transform ${
                    isPrivateRoom ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                inputMode="numeric"
                maxLength={4}
                value={draftPassword}
                onChange={(e) => setDraftPassword(e.target.value.replace(/\D/g, '').slice(0, 4))}
                placeholder="4-digit PIN (e.g. 9501)"
                className="flex-1 h-9 rounded-xl bg-[#151517] border border-white/15 px-3 text-xs text-white tabular-nums tracking-widest focus:outline-none focus:border-[#2CE5D8]"
              />
              <button
                type="button"
                onClick={() => {
                  const pin = draftPassword.padEnd(4, '0').slice(0, 4);
                  onUpdatePrivateRoom(true, pin);
                  onToast(`🔒 Password saved: ${pin}`);
                  setSubPanel(null);
                }}
                className="h-9 px-4 rounded-xl bg-[#F5C451] text-black text-xs font-bold active:scale-95 transition-transform"
              >
                Save PIN
              </button>
            </div>
          </div>
        )}

        {/* ================= SUB-PANEL: COUNTER SETTINGS ================= */}
        {subPanel === 'counter_settings' && (
          <div className="px-2 pb-1">
            {renderBackHeader('Counter Settings')}
            <div className="text-[11px] text-white/60 mb-2">Counting Scope:</div>
            <div className="grid grid-cols-3 gap-2 mb-3">
              {(['All', 'Host', 'Mics'] as const).map((sc) => (
                <button
                  key={sc}
                  type="button"
                  onClick={() => {
                    playUIClick('toggle');
                    onChangeCounterScope(sc);
                  }}
                  className={`py-2 rounded-xl text-xs font-semibold border ${
                    counterScope === sc
                      ? 'bg-[#242014] border-[#F5C451] text-[#F5C451]'
                      : 'bg-[#151517] border-white/10 text-white/75'
                  }`}
                >
                  {sc === 'All' ? 'All Seats' : sc === 'Host' ? 'Host Only' : `Mic 1–${roomSeatCount}`}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  playUIClick('tap');
                  onResetSeatCounter();
                  setSubPanel(null);
                }}
                className="flex-1 h-9 rounded-xl bg-[#1F2937] border border-white/10 text-white text-xs font-semibold active:scale-95"
              >
                Reset All Counters to 0
              </button>
              <button
                type="button"
                onClick={() => {
                  playUIClick('toggle');
                  onToggleCounterEnabled();
                  setSubPanel(null);
                }}
                className="h-9 px-4 rounded-xl bg-[#2CE5D8] text-black text-xs font-bold active:scale-95"
              >
                {isCounterEnabled ? 'Disable' : 'Enable'}
              </button>
            </div>
          </div>
        )}

        {/* ================= SUB-PANEL: ROOM SETTING ================= */}
        {subPanel === 'setting' && (
          <div className="px-2 pb-1">
            {renderBackHeader('Room Settings')}
            <div className="space-y-2.5">
              <div>
                <label className="block text-[11px] text-white/60 mb-1">Room Name</label>
                <input
                  type="text"
                  maxLength={28}
                  value={draftTitle}
                  onChange={(e) => setDraftTitle(e.target.value)}
                  className="w-full h-9 rounded-xl bg-[#151517] border border-white/15 px-3 text-xs text-white focus:outline-none focus:border-[#F5C451]"
                />
              </div>
              <div>
                <label className="block text-[11px] text-white/60 mb-1">Room Announcement</label>
                <textarea
                  rows={2}
                  maxLength={180}
                  value={draftNotice}
                  onChange={(e) => setDraftNotice(e.target.value)}
                  className="w-full rounded-xl bg-[#151517] border border-white/15 p-2.5 text-xs text-white focus:outline-none focus:border-[#F5C451] resize-none"
                />
              </div>
              <div className="flex items-center justify-between pt-1 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onClearPublicScreen();
                    setSubPanel(null);
                  }}
                  className="h-9 px-3 rounded-xl bg-white/10 text-white/85 text-xs font-medium active:scale-95"
                >
                  Clear Chat History
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (draftTitle.trim()) onChangeRoomTitle(draftTitle.trim());
                    if (draftNotice.trim()) onChangeRoomAnnouncement(draftNotice.trim());
                    onToast('✅ Room settings updated!');
                    setSubPanel(null);
                  }}
                  className="h-9 px-5 rounded-xl bg-[#F5C451] text-black text-xs font-bold active:scale-95"
                >
                  Save Changes
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ================= SUB-PANEL: REPORT ================= */}
        {subPanel === 'report' && (
          <div className="px-2 pb-1">
            {renderBackHeader('Report Room')}
            <div className="grid grid-cols-2 gap-2">
              {[
                'Vulgar or Abusive Chat',
                'Fraud / Scam Links',
                'Noise / Mic Spamming',
                'Impersonation / Fake Info',
              ].map((reason) => (
                <button
                  key={reason}
                  type="button"
                  onClick={() => {
                    playUIClick('tap');
                    onToast(`🛡️ Report submitted: ${reason}`);
                    handleCloseAll();
                  }}
                  className="px-3 py-2.5 rounded-xl bg-[#151517] border border-white/10 text-left text-xs text-white/90 hover:border-white/30 active:scale-95 transition-transform"
                >
                  {reason}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ================= SUB-PANEL: LAUNCH EVENT ================= */}
        {subPanel === 'launch_event' && (
          <div className="px-2 pb-1">
            {renderBackHeader('Launch Room Event')}
            <div className="grid grid-cols-2 gap-2">
              {[
                { icon: '🎤', title: 'Singing Contest', msg: '🎤 Live Singing Contest just started! Grab a mic!' },
                { icon: '⚔️', title: 'Mic PK Challenge', msg: '⚔️ Room Mic PK Challenge is LIVE! Support your favorite!' },
                { icon: '🎁', title: 'Gift Party Hour', msg: '🎁 Lucky Gift Party Hour started! Double hype on stage!' },
                { icon: '💬', title: 'Make Friends Chat', msg: '💬 Welcome! Say hi in chat & make new friends!' },
              ].map((ev) => (
                <button
                  key={ev.title}
                  type="button"
                  onClick={() => {
                    playUIClick('reward');
                    onBroadcastRoomMessage(currentUserName, ev.msg);
                    onToast(`🚩 Event Launched: ${ev.title}`);
                    handleCloseAll();
                  }}
                  className="p-2.5 rounded-xl bg-[#151517] border border-white/10 text-left active:scale-95 transition-transform"
                >
                  <div className="text-base mb-0.5">{ev.icon}</div>
                  <div className="text-xs font-semibold text-white">{ev.title}</div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ================= SUB-PANEL: LUCKY NUMBER SETTINGS ================= */}
        {subPanel === 'lucky_settings' && (
          <div className="px-2 pb-1">
            {renderBackHeader('Lucky Number Settings (Free)')}
            <div className="text-[11px] text-white/60 mb-2">
              Choose your Lucky Bonus Digit (matching digits win Free Coins):
            </div>
            <div className="flex items-center gap-2 mb-3">
              {[7, 8, 9, 6, 5].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => {
                    playUIClick('toggle');
                    setLuckyTargetDigit(d);
                  }}
                  className={`flex-1 py-2 rounded-xl text-xs font-bold border tabular-nums ${
                    luckyTargetDigit === d
                      ? 'bg-[#172B2A] border-[#2CE5D8] text-[#2CE5D8]'
                      : 'bg-[#151517] border-white/10 text-white/75'
                  }`}
                >
                  {d}
                  {d}
                  {d}
                </button>
              ))}
            </div>
            <div className="flex items-center justify-between gap-2">
              <div className="text-[11px] text-white/70 tabular-nums">
                {lastRolledLucky ? `Last Draw: ${lastRolledLucky}` : 'Ready for Free 777 Draw'}
              </div>
              <button
                type="button"
                onClick={() => {
                  handleRollLuckyNumber(false);
                  handleCloseAll();
                }}
                className="h-9 px-4 rounded-xl bg-gradient-to-r from-[#F6D365] to-[#DDA83F] text-black text-xs font-bold active:scale-95 transition-transform"
              >
                Draw Free Lucky Number
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
