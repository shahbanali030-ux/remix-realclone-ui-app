import React, { useState, useRef } from 'react';
import { ASSETS, type RoomItem } from '../data/mockData';
import { UserProfileData } from './AuthLoginFlow';
import { ROOM_STAGE_THEMES, type RoomStageThemeId } from './RoomBasicToolsSheet';
import { formatRankingScore, getRealRoomContributionSnapshot } from '../data/rankingStore';
import { playUIClick } from '../utils/uiSound';

export interface RoomMemberEntry {
  uid: string;
  name: string;
  avatar: string;
  role: 'Owner' | 'Admin' | 'Member';
  online: boolean;
}

export interface KickedMemberRecord {
  uid: string;
  name: string;
  avatar: string;
  kickedAt: string;
  reason: string;
}

export interface PersistedRoomMeta {
  coverUrl: string;
  roomIdCode: string;
  roomName: string;
  countryName: string;
  countryCode: 'IN' | 'AE' | 'SA' | 'ID' | 'US' | 'PK' | 'BD';
  topic: string;
  membershipTagText: string;
  membershipTagColor: string;
  membershipTagEnabled: boolean;
  basePopulation: number;
  members: RoomMemberEntry[];
  kickedRecords: KickedMemberRecord[];
}

const COUNTRY_OPTIONS: {
  code: PersistedRoomMeta['countryCode'];
  name: string;
}[] = [
  { code: 'IN', name: 'India' },
  { code: 'AE', name: 'UAE' },
  { code: 'SA', name: 'Saudi Arabia' },
  { code: 'ID', name: 'Indonesia' },
  { code: 'US', name: 'United States' },
  { code: 'PK', name: 'Pakistan' },
  { code: 'BD', name: 'Bangladesh' },
];

export const CountryFlagBadge: React.FC<{ code: PersistedRoomMeta['countryCode'] }> = ({ code }) => {
  if (code === 'IN') {
    return (
      <svg className="w-[22px] h-[15px] rounded-[1.5px] shrink-0 shadow-[0_0_1px_rgba(0,0,0,0.25)]" viewBox="0 0 24 16">
        <rect width="24" height="5.33" y="0" fill="#FF9933" />
        <rect width="24" height="5.34" y="5.33" fill="#FFFFFF" />
        <rect width="24" height="5.33" y="10.67" fill="#138808" />
        <circle cx="12" cy="8" r="2.05" fill="none" stroke="#000080" strokeWidth="0.65" />
        <circle cx="12" cy="8" r="0.55" fill="#000080" />
      </svg>
    );
  }
  const flagEmojiMap: Record<PersistedRoomMeta['countryCode'], string> = {
    IN: '🇮🇳',
    AE: '🇦🇪',
    SA: '🇸🇦',
    ID: '🇮🇩',
    US: '🇺🇸',
    PK: '🇵🇰',
    BD: '🇧🇩',
  };
  return <span className="text-[16px] leading-none">{flagEmojiMap[code]}</span>;
};

const LEGACY_FAKE_ROOM_MEMBER_UIDS = new Set([
  '10284910',
  '10299124',
  '10311842',
  '10345821',
  '10388109',
  '10402918',
  '10451209',
]);

export function loadPersistedRoomMeta(
  room: RoomItem,
  currentTitle: string,
  currentUser: UserProfileData
): PersistedRoomMeta {
  const storageKey = `waki_room_info_meta_${room.id}`;
  const ownerUid = room.hostUid || currentUser.uid || '10176759';
  const ownerName = room.hostName || currentUser.nickname || 'Host';
  const ownerAvatar = room.hostAvatar || currentUser.avatar || ASSETS.SHEHZADA_AVATAR;
  const realCover = room.coverUrl || ownerAvatar;
  const derivedRoomCode =
    room.roomIdCode ||
    ownerUid.replace(/[^0-9]/g, '').padEnd(8, '0').slice(0, 8) ||
    '10176759';

  const defaultMembers: RoomMemberEntry[] = [
    {
      uid: ownerUid,
      name: ownerName,
      avatar: ownerAvatar,
      role: 'Owner',
      online: true,
    },
  ];

  // Include any genuinely occupied real speaker seats
  for (const s of room.seats || []) {
    if (s && s.avatar && s.name && s.name !== ownerName) {
      defaultMembers.push({
        uid: s.uid || `seat-${s.id}`,
        name: s.name,
        avatar: s.avatar,
        role: 'Member',
        online: true,
      });
    }
  }

  const fallback: PersistedRoomMeta = {
    coverUrl: realCover,
    roomIdCode: derivedRoomCode,
    roomName: currentTitle || room.title || `${ownerName}'s Party`,
    countryName: 'India',
    countryCode: 'IN',
    topic: currentTitle || room.title || 'Live Voice Chat',
    membershipTagText: 'STAR',
    membershipTagColor: '#7C5CFA',
    membershipTagEnabled: false,
    basePopulation: defaultMembers.length,
    members: defaultMembers,
    kickedRecords: [],
  };

  try {
    const raw = localStorage.getItem(storageKey);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        const cleanedMembers = Array.isArray(parsed.members)
          ? (parsed.members as RoomMemberEntry[])
              .filter((m) => m && !LEGACY_FAKE_ROOM_MEMBER_UIDS.has(m.uid))
              .map((m) =>
                m.role === 'Owner'
                  ? { ...m, uid: ownerUid, name: ownerName, avatar: ownerAvatar }
                  : m
              )
          : fallback.members;

        const cleanedCover =
          parsed.coverUrl && parsed.coverUrl !== '/assets/room_info/default_room_cover.webp'
            ? parsed.coverUrl
            : realCover;

        return {
          ...fallback,
          ...parsed,
          coverUrl: cleanedCover,
          roomIdCode:
            parsed.roomIdCode && parsed.roomIdCode !== '10207182'
              ? parsed.roomIdCode
              : derivedRoomCode,
          roomName: parsed.roomName || fallback.roomName,
          basePopulation:
            parsed.basePopulation === 98
              ? Math.max(1, cleanedMembers.length)
              : Math.max(1, Number(parsed.basePopulation || cleanedMembers.length)),
          members: cleanedMembers.length > 0 ? cleanedMembers : fallback.members,
          kickedRecords: Array.isArray(parsed.kickedRecords) ? parsed.kickedRecords : [],
        };
      }
    }
  } catch {
    // ignore storage read errors
  }
  return fallback;
}

export function savePersistedRoomMeta(roomId: string, meta: PersistedRoomMeta): void {
  try {
    localStorage.setItem(`waki_room_info_meta_${roomId}`, JSON.stringify(meta));
  } catch {
    // ignore storage write errors
  }
}

type InfoSubPage =
  | null
  | 'cover'
  | 'name'
  | 'level'
  | 'country'
  | 'announcement'
  | 'mode'
  | 'topic'
  | 'decoration'
  | 'members'
  | 'tag'
  | 'kickout';

export interface RoomInformationModalProps {
  isOpen: boolean;
  onClose: () => void;
  room: RoomItem;
  userProfile: UserProfileData;
  roomMeta: PersistedRoomMeta;
  onUpdateRoomMeta: (next: PersistedRoomMeta) => void;
  roomAnnouncement: string;
  onChangeRoomAnnouncement: (next: string) => void;
  roomMode: 'party8' | 'boss9' | 'lounge';
  onChangeRoomMode: (mode: 'party8' | 'boss9' | 'lounge') => void;
  roomThemeId: RoomStageThemeId;
  onChangeRoomTheme: (themeId: RoomStageThemeId) => void;
  isPrivateRoom: boolean;
  roomPassword: string;
  onUpdatePrivateRoom: (enabled: boolean, password: string) => void;
  onToast: (msg: string) => void;
}

const RightChevron: React.FC = () => (
  <svg className="w-[16px] h-[16px] text-[#C7C7CC] shrink-0" viewBox="0 0 24 24" fill="none">
    <path
      d="M9 5.5L15.5 12L9 18.5"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const RoomInformationModal: React.FC<RoomInformationModalProps> = ({
  isOpen,
  onClose,
  room,
  userProfile,
  roomMeta,
  onUpdateRoomMeta,
  roomAnnouncement,
  onChangeRoomAnnouncement,
  roomMode,
  onChangeRoomMode,
  roomThemeId,
  onChangeRoomTheme,
  isPrivateRoom,
  roomPassword,
  onUpdatePrivateRoom,
  onToast,
}) => {
  const [subPage, setSubPage] = useState<InfoSubPage>(null);
  const [draftName, setDraftName] = useState(roomMeta.roomName);
  const [draftTopic, setDraftTopic] = useState(roomMeta.topic);
  const [draftNotice, setDraftNotice] = useState(roomAnnouncement);
  const [draftTagText, setDraftTagText] = useState(roomMeta.membershipTagText);
  const [draftTagColor, setDraftTagColor] = useState(roomMeta.membershipTagColor);
  const [draftTagEnabled, setDraftTagEnabled] = useState(roomMeta.membershipTagEnabled);
  const [memberSearch, setMemberSearch] = useState('');
  const [localToast, setLocalToast] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!isOpen) return null;

  const showNotice = (msg: string) => {
    setLocalToast(msg);
    onToast(msg);
    window.setTimeout(() => {
      setLocalToast((prev) => (prev === msg ? null : prev));
    }, 2200);
  };

  // Compute dynamic Room Level (Baseline Lv19 matching screenshot + bonus from real room gifts)
  const contribMonthly = getRealRoomContributionSnapshot(room.id, 'monthly', userProfile);
  const totalRoomExp = contribMonthly.list.reduce((sum, u) => sum + u.score, 0);
  const bonusLevels = Math.min(41, Math.floor(totalRoomExp / 500_000));
  const computedRoomLevel = 19 + bonusLevels;
  const currentLevelProgressPct = Math.min(
    96,
    Math.max(38, Math.round(((totalRoomExp % 500_000) / 500_000) * 100) || 64)
  );

  const totalPeopleCount = roomMeta.basePopulation + roomMeta.members.length;

  const commitMeta = (patch: Partial<PersistedRoomMeta>) => {
    const updated: PersistedRoomMeta = { ...roomMeta, ...patch };
    savePersistedRoomMeta(room.id, updated);
    onUpdateRoomMeta(updated);
  };

  const handleCoverFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        commitMeta({ coverUrl: reader.result });
        showNotice('🖼️ Room cover photo updated!');
        setSubPage(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleCopyRoomId = () => {
    playUIClick('tap');
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(roomMeta.roomIdCode).catch(() => {});
    }
    showNotice(`📋 Room ID ${roomMeta.roomIdCode} copied`);
  };

  const handleKickMember = (member: RoomMemberEntry) => {
    if (member.role === 'Owner') return;
    playUIClick('tap');
    const nextMembers = roomMeta.members.filter((m) => m.uid !== member.uid);
    const record: KickedMemberRecord = {
      uid: member.uid,
      name: member.name,
      avatar: member.avatar,
      kickedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      reason: 'Removed by Room Owner',
    };
    commitMeta({
      members: nextMembers,
      kickedRecords: [record, ...roomMeta.kickedRecords],
    });
    showNotice(`🚫 Removed ${member.name} from room`);
  };

  const handleUnbanMember = (rec: KickedMemberRecord) => {
    playUIClick('toggle');
    const restored: RoomMemberEntry = {
      uid: rec.uid,
      name: rec.name,
      avatar: rec.avatar,
      role: 'Member',
      online: true,
    };
    commitMeta({
      members: [...roomMeta.members, restored],
      kickedRecords: roomMeta.kickedRecords.filter((r) => r.uid !== rec.uid),
    });
    showNotice(`✅ Restored ${rec.name} to Member List`);
  };

  const handleToggleAdmin = (uid: string) => {
    playUIClick('toggle');
    const nextMembers = roomMeta.members.map((m) => {
      if (m.uid !== uid || m.role === 'Owner') return m;
      const nextRole: RoomMemberEntry['role'] = m.role === 'Admin' ? 'Member' : 'Admin';
      return { ...m, role: nextRole };
    });
    commitMeta({ members: nextMembers });
    showNotice('🛡️ Member role updated');
  };

  const renderTopHeader = (title: string, onBack: () => void, rightAction?: React.ReactNode) => (
    <div className="min-h-[52px] h-auto pt-[max(8px,env(safe-area-inset-top))] pb-2 px-3.5 bg-white flex items-center justify-between shrink-0 relative">
      <button
        type="button"
        onClick={() => {
          playUIClick('close');
          onBack();
        }}
        aria-label="Back"
        className="w-9 h-9 -ml-1 flex items-center justify-center text-[#2C2C2E] active:scale-90 transition-transform"
      >
        <svg className="w-[22px] h-[22px]" viewBox="0 0 24 24" fill="none">
          <path
            d="M15 5L8 12L15 19"
            stroke="#333333"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      <h2 className="text-[18px] font-bold text-[#222222] tracking-[-0.01em] absolute left-1/2 -translate-x-1/2 whitespace-nowrap">
        {title}
      </h2>

      <div className="min-w-[36px] flex items-center justify-end">{rightAction}</div>
    </div>
  );

  return (
    <div
      className="absolute inset-0 z-50 bg-white text-[#222222] flex flex-col overflow-hidden select-none"
      onClick={(e) => e.stopPropagation()}
    >
      {/* Hidden File Input for Custom Room Cover Upload */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleCoverFileSelected}
      />

      {/* Crisp Toast Feedback */}
      {localToast && (
        <div className="absolute top-14 left-1/2 -translate-x-1/2 z-50 px-4 py-1.5 rounded-full bg-[#222222]/90 text-white text-xs font-medium shadow-md whitespace-nowrap">
          {localToast}
        </div>
      )}

      {/* ================= MAIN 1:1 "Room information" SCREEN ================= */}
      {subPage === null && (
        <>
          {renderTopHeader('Room information', onClose)}

          <div className="flex-1 overflow-y-auto bg-white pb-[max(24px,env(safe-area-inset-bottom))]">
            {/* SECTION 1: Cover, ID, Name, Level, Country */}
            <div className="bg-white">
              {/* 1. Room cover */}
              <button
                type="button"
                onClick={() => {
                  playUIClick('tap');
                  setSubPage('cover');
                }}
                className="w-full px-4 py-3 flex items-center justify-between active:bg-[#F8F8FA] transition-colors text-left"
              >
                <span className="text-[15.5px] font-normal text-[#222222]">Room cover</span>
                <div className="flex items-center gap-2.5">
                  <img
                    src={roomMeta.coverUrl}
                    alt="Room cover"
                    referrerPolicy="no-referrer"
                    className="w-[52px] h-[52px] rounded-[6px] object-cover border border-black/5"
                  />
                  <RightChevron />
                </div>
              </button>

              {/* 2. Room ID */}
              <button
                type="button"
                onClick={handleCopyRoomId}
                className="w-full px-4 py-[15px] flex items-center justify-between active:bg-[#F8F8FA] transition-colors text-left"
              >
                <span className="text-[15.5px] font-normal text-[#222222]">Room ID</span>
                <span className="text-[14.5px] text-[#8E8E93] tabular-nums pr-5">
                  {roomMeta.roomIdCode}
                </span>
              </button>

              {/* 3. Room name */}
              <button
                type="button"
                onClick={() => {
                  playUIClick('tap');
                  setDraftName(roomMeta.roomName);
                  setSubPage('name');
                }}
                className="w-full px-4 py-[15px] flex items-center justify-between active:bg-[#F8F8FA] transition-colors text-left"
              >
                <span className="text-[15.5px] font-normal text-[#222222] shrink-0">Room name</span>
                <div className="flex items-center gap-2 min-w-0 pl-4">
                  <span className="text-[14.5px] text-[#8E8E93] truncate max-w-[190px]">
                    {roomMeta.roomName}
                  </span>
                  <RightChevron />
                </div>
              </button>

              {/* 4. Room level */}
              <button
                type="button"
                onClick={() => {
                  playUIClick('tap');
                  setSubPage('level');
                }}
                className="w-full px-4 py-[15px] flex items-center justify-between active:bg-[#F8F8FA] transition-colors text-left"
              >
                <span className="text-[15.5px] font-normal text-[#222222]">Room level</span>
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1">
                    <img
                      src="/assets/room_info/room_level_shield.webp"
                      alt="Room Level Shield"
                      className="w-[22px] h-[20px] object-contain"
                    />
                    <span className="text-[14.5px] text-[#8E8E93] tabular-nums">
                      Lv{computedRoomLevel}
                    </span>
                  </div>
                  <RightChevron />
                </div>
              </button>

              {/* 5. Room country */}
              <button
                type="button"
                onClick={() => {
                  playUIClick('tap');
                  setSubPage('country');
                }}
                className="w-full px-4 py-[15px] flex items-center justify-between active:bg-[#F8F8FA] transition-colors text-left"
              >
                <span className="text-[15.5px] font-normal text-[#222222]">Room country</span>
                <div className="flex items-center gap-2 pr-0.5">
                  <span className="text-[14.5px] text-[#8E8E93]">{roomMeta.countryName}</span>
                  <CountryFlagBadge code={roomMeta.countryCode} />
                </div>
              </button>
            </div>

            {/* Exact #F0F0F0 Section Divider */}
            <div className="h-[8px] w-full bg-[#F0F0F0]" />

            {/* SECTION 2: Announcement, Mode, Topic, Decoration, Private Room */}
            <div className="bg-white">
              {/* 6. Room announcement */}
              <button
                type="button"
                onClick={() => {
                  playUIClick('tap');
                  setDraftNotice(roomAnnouncement);
                  setSubPage('announcement');
                }}
                className="w-full px-4 py-[15px] flex items-center justify-between active:bg-[#F8F8FA] transition-colors text-left"
              >
                <span className="text-[15.5px] font-normal text-[#222222]">Room announcement</span>
                <RightChevron />
              </button>

              {/* 7. Room mode */}
              <button
                type="button"
                onClick={() => {
                  playUIClick('tap');
                  setSubPage('mode');
                }}
                className="w-full px-4 py-[15px] flex items-center justify-between active:bg-[#F8F8FA] transition-colors text-left"
              >
                <span className="text-[15.5px] font-normal text-[#222222]">Room mode</span>
                <span className="text-[13.5px] text-[#8E8E93] pr-5">
                  {roomMode === 'boss9' ? '' : roomMode === 'party8' ? 'Party (8 Mics)' : 'Lounge'}
                </span>
              </button>

              {/* 8. Room topic */}
              <button
                type="button"
                onClick={() => {
                  playUIClick('tap');
                  setDraftTopic(roomMeta.topic);
                  setSubPage('topic');
                }}
                className="w-full px-4 py-[15px] flex items-center justify-between active:bg-[#F8F8FA] transition-colors text-left"
              >
                <span className="text-[15.5px] font-normal text-[#222222]">Room topic</span>
                <div className="flex items-center gap-2 min-w-0 pl-4">
                  <span className="text-[14.5px] text-[#8E8E93] truncate max-w-[180px]">
                    {roomMeta.topic}
                  </span>
                  <RightChevron />
                </div>
              </button>

              {/* 9. Room decoration */}
              <button
                type="button"
                onClick={() => {
                  playUIClick('tap');
                  setSubPage('decoration');
                }}
                className="w-full px-4 py-[15px] flex items-center justify-between active:bg-[#F8F8FA] transition-colors text-left"
              >
                <span className="text-[15.5px] font-normal text-[#222222]">Room decoration</span>
                <RightChevron />
              </button>

              {/* 10. Private room (will not be recommended by the system) */}
              <div className="w-full px-4 py-3.5 flex items-center justify-between gap-4">
                <span className="text-[15.5px] leading-[1.32] font-normal text-[#222222]">
                  Private room (will not be recommended by the system)
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={isPrivateRoom}
                  onClick={() => {
                    playUIClick('toggle');
                    const next = !isPrivateRoom;
                    onUpdatePrivateRoom(next, roomPassword || '9501');
                    showNotice(
                      next
                        ? `🔒 Private room enabled (PIN: ${roomPassword || '9501'})`
                        : '🔓 Private room disabled'
                    );
                  }}
                  className={`w-[48px] h-[27px] rounded-full p-[2px] transition-colors duration-200 flex items-center shrink-0 ${
                    isPrivateRoom ? 'bg-[#7C5CFA] justify-end' : 'bg-[#C7C6D0] justify-start'
                  }`}
                >
                  <span className="w-[23px] h-[23px] rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,0.22)] block" />
                </button>
              </div>
            </div>

            {/* Exact #F0F0F0 Section Divider */}
            <div className="h-[8px] w-full bg-[#F0F0F0]" />

            {/* SECTION 3: Member List, Membership tag, Kick-out Records */}
            <div className="bg-white">
              {/* 11. Member List */}
              <button
                type="button"
                onClick={() => {
                  playUIClick('tap');
                  setSubPage('members');
                }}
                className="w-full px-4 py-[15px] flex items-center justify-between active:bg-[#F8F8FA] transition-colors text-left"
              >
                <span className="text-[15.5px] font-normal text-[#222222]">Member List</span>
                <div className="flex items-center gap-2">
                  <span className="text-[14.5px] text-[#8E8E93] tabular-nums">
                    {totalPeopleCount} people
                  </span>
                  <RightChevron />
                </div>
              </button>

              {/* 12. Membership tag */}
              <button
                type="button"
                onClick={() => {
                  playUIClick('tap');
                  setDraftTagText(roomMeta.membershipTagText);
                  setDraftTagColor(roomMeta.membershipTagColor);
                  setDraftTagEnabled(roomMeta.membershipTagEnabled);
                  setSubPage('tag');
                }}
                className="w-full px-4 py-[15px] flex items-center justify-between active:bg-[#F8F8FA] transition-colors text-left"
              >
                <span className="text-[15.5px] font-normal text-[#222222]">Membership tag</span>
                <div className="flex items-center gap-2">
                  {roomMeta.membershipTagEnabled && (
                    <span
                      className="px-2 py-0.5 rounded text-[11px] font-bold text-white"
                      style={{ backgroundColor: roomMeta.membershipTagColor }}
                    >
                      {roomMeta.membershipTagText}
                    </span>
                  )}
                  <RightChevron />
                </div>
              </button>

              {/* 13. Kick-out Records */}
              <button
                type="button"
                onClick={() => {
                  playUIClick('tap');
                  setSubPage('kickout');
                }}
                className="w-full px-4 py-[15px] flex items-center justify-between active:bg-[#F8F8FA] transition-colors text-left"
              >
                <span className="text-[15.5px] font-normal text-[#222222]">Kick-out Records</span>
                <div className="flex items-center gap-2">
                  {roomMeta.kickedRecords.length > 0 && (
                    <span className="text-[13.5px] text-[#8E8E93] tabular-nums">
                      {roomMeta.kickedRecords.length}
                    </span>
                  )}
                  <RightChevron />
                </div>
              </button>
            </div>
          </div>
        </>
      )}

      {/* ================= SUB-PAGE 1: ROOM COVER ================= */}
      {subPage === 'cover' && (
        <>
          {renderTopHeader('Room cover', () => setSubPage(null))}
          <div className="flex-1 overflow-y-auto px-4 pt-3 pb-6 bg-[#F7F8FA]">
            <div className="bg-white rounded-2xl p-4 flex flex-col items-center mb-4">
              <img
                src={roomMeta.coverUrl}
                alt="Current Room Cover"
                referrerPolicy="no-referrer"
                className="w-36 h-36 rounded-xl object-cover border border-black/10"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="mt-4 w-full h-11 rounded-xl bg-[#7C5CFA] text-white text-sm font-semibold active:scale-98 transition-transform"
              >
                Upload Photo from Gallery
              </button>
            </div>

            <div className="text-xs font-semibold text-[#66666C] mb-2.5 px-1">
              Recommended Official Covers
            </div>
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: 'Luxury Dining Hall', url: '/assets/room_info/default_room_cover.webp' },
                { label: 'Crystal Chandelier', url: ASSETS.ROOM_CHANDELIER_4K },
                { label: 'Neon Disco Stage', url: ASSETS.ROOM_DISCO_STAGE_4K },
                { label: 'Host Portrait Cover', url: room.hostAvatar || userProfile.avatar || ASSETS.ALONE_PORTRAIT },
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => {
                    playUIClick('tap');
                    commitMeta({ coverUrl: preset.url });
                    showNotice(`🖼️ Cover set to ${preset.label}`);
                    setSubPage(null);
                  }}
                  className="bg-white rounded-xl p-2 border border-black/8 text-left active:scale-95 transition-transform"
                >
                  <img
                    src={preset.url}
                    alt={preset.label}
                    referrerPolicy="no-referrer"
                    className="w-full h-24 rounded-lg object-cover mb-1.5"
                  />
                  <div className="text-xs font-medium text-[#222222] truncate">{preset.label}</div>
                </button>
              ))}
            </div>
          </div>
        </>
      )}

      {/* ================= SUB-PAGE 2: ROOM NAME ================= */}
      {subPage === 'name' && (
        <>
          {renderTopHeader(
            'Room name',
            () => setSubPage(null),
            <button
              type="button"
              onClick={() => {
                const trimmed = draftName.trim();
                if (!trimmed) return;
                commitMeta({ roomName: trimmed });
                showNotice('✅ Room name updated');
                setSubPage(null);
              }}
              className="text-sm font-bold text-[#7C5CFA]"
            >
              Save
            </button>
          )}
          <div className="flex-1 bg-[#F7F8FA] p-4">
            <div className="bg-white rounded-xl px-3.5 py-2.5 flex items-center gap-2 border border-black/8">
              <input
                type="text"
                autoFocus
                maxLength={28}
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                placeholder="Enter room name"
                className="flex-1 text-[15px] text-[#222222] focus:outline-none"
              />
              {draftName && (
                <button
                  type="button"
                  onClick={() => setDraftName('')}
                  className="w-5 h-5 rounded-full bg-[#E5E5EA] text-[#666] text-xs flex items-center justify-center"
                >
                  ✕
                </button>
              )}
            </div>
            <div className="mt-2 text-right text-xs text-[#8E8E93] tabular-nums">
              {draftName.length}/28
            </div>
          </div>
        </>
      )}

      {/* ================= SUB-PAGE 3: ROOM LEVEL ================= */}
      {subPage === 'level' && (
        <>
          {renderTopHeader('Room level', () => setSubPage(null))}
          <div className="flex-1 overflow-y-auto bg-[#F7F8FA] p-4 space-y-3.5">
            <div className="bg-white rounded-2xl p-5 flex flex-col items-center text-center border border-black/5">
              <img
                src="/assets/room_info/room_level_shield.webp"
                alt="Room Level"
                className="w-14 h-14 object-contain mb-2"
              />
              <div className="text-xl font-bold text-[#222222]">Lv{computedRoomLevel}</div>
              <div className="text-xs text-[#8E8E93] mt-0.5">
                Total Room Contribution EXP: {formatRankingScore(totalRoomExp)}
              </div>
              <div className="w-full h-2.5 rounded-full bg-[#EFEFF4] mt-4 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#10B981] to-[#F59E0B]"
                  style={{ width: `${currentLevelProgressPct}%` }}
                />
              </div>
              <div className="w-full flex items-center justify-between text-[11px] text-[#8E8E93] mt-1.5 tabular-nums">
                <span>Lv{computedRoomLevel}</span>
                <span>{currentLevelProgressPct}% to Lv{computedRoomLevel + 1}</span>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-4 border border-black/5 space-y-3">
              <div className="text-sm font-bold text-[#222222]">Unlocked Room Privileges</div>
              {[
                { title: 'VIP Dual BOSS Throne Stage', desc: 'Host + BOSS dual royal seats unlocked' },
                { title: '150+ Online Member Capacity', desc: 'Expanded live voice room listener capacity' },
                { title: '4K Stage Themes & Custom Cover', desc: 'Switch room wallpapers & upload HD covers' },
                { title: 'Exclusive Room Membership Tag', desc: 'Custom fan badge displayed in room chat' },
              ].map((perk) => (
                <div key={perk.title} className="flex items-start justify-between gap-3 py-1">
                  <div>
                    <div className="text-[13.5px] font-semibold text-[#222222]">{perk.title}</div>
                    <div className="text-xs text-[#8E8E93]">{perk.desc}</div>
                  </div>
                  <span className="text-xs font-semibold text-[#10B981] shrink-0">Active</span>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {/* ================= SUB-PAGE 4: ROOM COUNTRY ================= */}
      {subPage === 'country' && (
        <>
          {renderTopHeader('Room country', () => setSubPage(null))}
          <div className="flex-1 overflow-y-auto bg-[#F7F8FA] py-2">
            <div className="bg-white">
              {COUNTRY_OPTIONS.map((c) => {
                const selected = roomMeta.countryCode === c.code;
                return (
                  <button
                    key={c.code}
                    type="button"
                    onClick={() => {
                      playUIClick('toggle');
                      commitMeta({ countryCode: c.code, countryName: c.name });
                      showNotice(`🌍 Room country set to ${c.name}`);
                      setSubPage(null);
                    }}
                    className="w-full px-4 py-3.5 flex items-center justify-between border-b border-[#F2F2F7] last:border-b-0 text-left"
                  >
                    <div className="flex items-center gap-3">
                      <CountryFlagBadge code={c.code} />
                      <span className="text-[15px] text-[#222222]">{c.name}</span>
                    </div>
                    {selected && <span className="text-sm font-bold text-[#7C5CFA]">✓</span>}
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}

      {/* ================= SUB-PAGE 5: ROOM ANNOUNCEMENT ================= */}
      {subPage === 'announcement' && (
        <>
          {renderTopHeader(
            'Room announcement',
            () => setSubPage(null),
            <button
              type="button"
              onClick={() => {
                if (draftNotice.trim()) {
                  onChangeRoomAnnouncement(draftNotice.trim());
                  showNotice('📢 Room announcement updated');
                }
                setSubPage(null);
              }}
              className="text-sm font-bold text-[#7C5CFA]"
            >
              Save
            </button>
          )}
          <div className="flex-1 bg-[#F7F8FA] p-4">
            <div className="bg-white rounded-xl p-3.5 border border-black/8">
              <textarea
                rows={5}
                autoFocus
                maxLength={240}
                value={draftNotice}
                onChange={(e) => setDraftNotice(e.target.value)}
                placeholder="Write a welcome announcement for everyone entering the room..."
                className="w-full text-[14.5px] leading-relaxed text-[#222222] focus:outline-none resize-none"
              />
              <div className="text-right text-xs text-[#8E8E93] tabular-nums mt-1">
                {draftNotice.length}/240
              </div>
            </div>
          </div>
        </>
      )}

      {/* ================= SUB-PAGE 6: ROOM MODE ================= */}
      {subPage === 'mode' && (
        <>
          {renderTopHeader('Room mode', () => setSubPage(null))}
          <div className="flex-1 bg-[#F7F8FA] p-4 space-y-2.5">
            {[
              {
                id: 'boss9' as const,
                title: 'Host + BOSS Throne (9 Mics)',
                desc: 'Dual top royal thrones with 8 party speaker seats',
              },
              {
                id: 'party8' as const,
                title: 'Classic Party Mode (8 Mics)',
                desc: 'Centered single Host throne with 8 open mic seats',
              },
              {
                id: 'lounge' as const,
                title: 'Chill Chat Lounge',
                desc: 'Relaxed social voice hangout mode',
              },
            ].map((m) => {
              const active = roomMode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    playUIClick('toggle');
                    onChangeRoomMode(m.id);
                    showNotice(`🎙️ Room mode: ${m.title}`);
                    setSubPage(null);
                  }}
                  className={`w-full p-4 rounded-xl bg-white border flex items-center justify-between text-left ${
                    active ? 'border-[#7C5CFA]' : 'border-black/6'
                  }`}
                >
                  <div>
                    <div className="text-[15px] font-semibold text-[#222222]">{m.title}</div>
                    <div className="text-xs text-[#8E8E93] mt-0.5">{m.desc}</div>
                  </div>
                  <span
                    className={`w-5 h-5 rounded-full border flex items-center justify-center ${
                      active ? 'border-[#7C5CFA] bg-[#7C5CFA] text-white' : 'border-[#C7C7CC]'
                    }`}
                  >
                    {active && <span className="w-2 h-2 rounded-full bg-white" />}
                  </span>
                </button>
              );
            })}
          </div>
        </>
      )}

      {/* ================= SUB-PAGE 7: ROOM TOPIC ================= */}
      {subPage === 'topic' && (
        <>
          {renderTopHeader(
            'Room topic',
            () => setSubPage(null),
            <button
              type="button"
              onClick={() => {
                const clean = draftTopic.trim() || '💞🍒💞👉';
                commitMeta({ topic: clean });
                showNotice('🏷️ Room topic saved');
                setSubPage(null);
              }}
              className="text-sm font-bold text-[#7C5CFA]"
            >
              Save
            </button>
          )}
          <div className="flex-1 bg-[#F7F8FA] p-4 space-y-4">
            <div className="bg-white rounded-xl px-3.5 py-2.5 border border-black/8 flex items-center">
              <input
                type="text"
                autoFocus
                maxLength={24}
                value={draftTopic}
                onChange={(e) => setDraftTopic(e.target.value)}
                placeholder="Enter room topic..."
                className="flex-1 text-[15px] text-[#222222] focus:outline-none"
              />
            </div>

            <div>
              <div className="text-xs font-semibold text-[#66666C] mb-2">Popular Topics</div>
              <div className="flex flex-wrap gap-2">
                {[
                  '💞🍒💞👉',
                  '🎤 Singing & Music',
                  '💬 Late Night Chat',
                  '🎮 Gaming Party',
                  '💖 Make Friends',
                  '🔥 Mic PK Battle',
                ].map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setDraftTopic(tag)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${
                      draftTopic === tag
                        ? 'bg-[#7C5CFA] text-white border-[#7C5CFA]'
                        : 'bg-white text-[#333] border-black/10'
                    }`}
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </>
      )}

      {/* ================= SUB-PAGE 8: ROOM DECORATION ================= */}
      {subPage === 'decoration' && (
        <>
          {renderTopHeader('Room decoration', () => setSubPage(null))}
          <div className="flex-1 overflow-y-auto bg-[#F7F8FA] p-4">
            <div className="text-xs font-semibold text-[#66666C] mb-2.5">
              Stage Background Wallpaper
            </div>
            <div className="grid grid-cols-2 gap-3">
              {ROOM_STAGE_THEMES.map((theme) => {
                const active = roomThemeId === theme.id;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() => {
                      playUIClick('toggle');
                      onChangeRoomTheme(theme.id);
                      showNotice(`🎨 Decoration applied: ${theme.name}`);
                      setSubPage(null);
                    }}
                    className={`bg-white p-2.5 rounded-xl border text-left transition-all ${
                      active ? 'border-[#7C5CFA] ring-1 ring-[#7C5CFA]' : 'border-black/8'
                    }`}
                  >
                    <div
                      className="h-20 rounded-lg mb-2"
                      style={{
                        background: `linear-gradient(135deg, ${theme.previewSwatches[0]} 0%, ${theme.previewSwatches[1]} 100%)`,
                      }}
                    />
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#222222] truncate">
                        {theme.name}
                      </span>
                      {active && (
                        <span className="text-[11px] font-bold text-[#7C5CFA]">In Use</span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}

      {/* ================= SUB-PAGE 9: MEMBER LIST ================= */}
      {subPage === 'members' && (
        <>
          {renderTopHeader(`Member List (${totalPeopleCount})`, () => setSubPage(null))}
          <div className="flex-1 overflow-y-auto bg-[#F7F8FA] flex flex-col">
            <div className="p-3 bg-white border-b border-[#EFEFF4]">
              <input
                type="text"
                value={memberSearch}
                onChange={(e) => setMemberSearch(e.target.value)}
                placeholder="Search member name or ID..."
                className="w-full h-9 rounded-lg bg-[#F2F2F7] px-3 text-xs text-[#222222] placeholder:text-[#8E8E93] focus:outline-none"
              />
            </div>

            <div className="bg-white divide-y divide-[#F2F2F7]">
              {roomMeta.members
                .filter(
                  (m) =>
                    !memberSearch.trim() ||
                    m.name.toLowerCase().includes(memberSearch.toLowerCase()) ||
                    m.uid.includes(memberSearch.trim())
                )
                .map((m) => (
                  <div key={m.uid} className="px-4 py-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="relative shrink-0">
                        <img
                          src={m.avatar}
                          alt={m.name}
                          referrerPolicy="no-referrer"
                          className="w-11 h-11 rounded-full object-cover border border-black/8"
                        />
                        {m.online && (
                          <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-[#10B981] ring-2 ring-white" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[14.5px] font-semibold text-[#222222] truncate">
                            {m.name}
                          </span>
                          {m.role !== 'Member' && (
                            <span
                              className={`text-[10.5px] font-semibold ${
                                m.role === 'Owner' ? 'text-[#D97706]' : 'text-[#7C5CFA]'
                              }`}
                            >
                              · {m.role}
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-[#8E8E93] tabular-nums">ID: {m.uid}</div>
                      </div>
                    </div>

                    {m.role !== 'Owner' && (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleToggleAdmin(m.uid)}
                          className="px-2.5 py-1 rounded-lg bg-[#F2F2F7] text-[#333] text-xs font-medium active:scale-95"
                        >
                          {m.role === 'Admin' ? 'Demote' : 'Admin'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleKickMember(m)}
                          className="px-2.5 py-1 rounded-lg bg-[#FEE2E2] text-[#DC2626] text-xs font-semibold active:scale-95"
                        >
                          Kick
                        </button>
                      </div>
                    )}
                  </div>
                ))}
            </div>
          </div>
        </>
      )}

      {/* ================= SUB-PAGE 10: MEMBERSHIP TAG ================= */}
      {subPage === 'tag' && (
        <>
          {renderTopHeader(
            'Membership tag',
            () => setSubPage(null),
            <button
              type="button"
              onClick={() => {
                commitMeta({
                  membershipTagText: draftTagText.trim().toUpperCase() || 'STAR',
                  membershipTagColor: draftTagColor,
                  membershipTagEnabled: draftTagEnabled,
                });
                showNotice('🏷️ Membership tag saved');
                setSubPage(null);
              }}
              className="text-sm font-bold text-[#7C5CFA]"
            >
              Save
            </button>
          )}
          <div className="flex-1 bg-[#F7F8FA] p-4 space-y-4">
            <div className="bg-white rounded-2xl p-5 flex flex-col items-center border border-black/5">
              <div className="text-xs text-[#8E8E93] mb-2">Live Chat Tag Preview</div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1F2458] text-white text-xs">
                <span
                  className="px-1.5 py-0.5 rounded text-[10px] font-bold text-white"
                  style={{ backgroundColor: draftTagColor }}
                >
                  {draftTagText || 'STAR'}
                </span>
                <span className="text-[#38BDF8] font-semibold">
                  {userProfile.nickname || 'Member'}:
                </span>
                <span>Hello everyone!</span>
              </div>
            </div>

            <div className="bg-white rounded-xl p-4 border border-black/5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-[#222222]">Enable Membership Tag</span>
                <button
                  type="button"
                  onClick={() => setDraftTagEnabled((v) => !v)}
                  className={`w-11 h-6 rounded-full p-0.5 transition-colors flex items-center ${
                    draftTagEnabled ? 'bg-[#7C5CFA] justify-end' : 'bg-[#C7C6D0] justify-start'
                  }`}
                >
                  <span className="w-5 h-5 rounded-full bg-white shadow block" />
                </button>
              </div>

              <div>
                <label className="block text-xs text-[#8E8E93] mb-1">Tag Text (Max 6 chars)</label>
                <input
                  type="text"
                  maxLength={6}
                  value={draftTagText}
                  onChange={(e) => setDraftTagText(e.target.value.toUpperCase())}
                  className="w-full h-9 rounded-lg border border-black/15 px-3 text-sm text-[#222222] uppercase focus:outline-none focus:border-[#7C5CFA]"
                />
              </div>

              <div>
                <label className="block text-xs text-[#8E8E93] mb-1.5">Tag Color</label>
                <div className="flex items-center gap-3">
                  {['#7C5CFA', '#EC4899', '#F59E0B', '#10B981', '#0EA5E9'].map((col) => (
                    <button
                      key={col}
                      type="button"
                      onClick={() => setDraftTagColor(col)}
                      style={{ backgroundColor: col }}
                      className={`w-8 h-8 rounded-full ${
                        draftTagColor === col ? 'ring-2 ring-offset-2 ring-[#222222]' : ''
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* ================= SUB-PAGE 11: KICK-OUT RECORDS ================= */}
      {subPage === 'kickout' && (
        <>
          {renderTopHeader('Kick-out Records', () => setSubPage(null))}
          <div className="flex-1 overflow-y-auto bg-[#F7F8FA]">
            {roomMeta.kickedRecords.length === 0 ? (
              <div className="h-64 flex flex-col items-center justify-center text-center px-6">
                <div className="text-sm font-medium text-[#8E8E93]">No kick-out records yet</div>
                <div className="text-xs text-[#AEAEB2] mt-1">
                  Members removed from the room will appear here and can be restored anytime.
                </div>
              </div>
            ) : (
              <div className="bg-white divide-y divide-[#F2F2F7]">
                {roomMeta.kickedRecords.map((rec) => (
                  <div key={rec.uid} className="px-4 py-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={rec.avatar}
                        alt={rec.name}
                        referrerPolicy="no-referrer"
                        className="w-10 h-10 rounded-full object-cover"
                      />
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[#222222] truncate">
                          {rec.name}
                        </div>
                        <div className="text-xs text-[#8E8E93]">
                          {rec.reason} · {rec.kickedAt}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleUnbanMember(rec)}
                      className="px-3 py-1.5 rounded-lg bg-[#7C5CFA] text-white text-xs font-semibold shrink-0 active:scale-95"
                    >
                      Restore
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};
