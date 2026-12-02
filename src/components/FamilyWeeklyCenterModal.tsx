import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ASSETS } from '../data/mockData';
import { playUIClick } from '../utils/uiSound';
import { IndiaFlagIcon } from './RoomCoverPosters';
import { loadGlobalCurrentUser, type UserProfileData } from './AuthLoginFlow';
import {
  boostRealFamilyPower,
  formatRankingScore,
  getLiveFamilyCountdownParts,
  getLiveFamilyRankings,
  getMyRealFamilyRankingStatus,
  type RealRankedFamilyEntry,
} from '../data/rankingStore';
import {
  approveRealFamilyApplication,
  createAndJoinCustomFamily,
  getRealFamiliesDirectory,
  getRealFamilyApplications,
  getRealFamilyMembers,
  getRealFamilyNumericId,
  getRealFamilyTrends,
  inviteRealMemberToFamily,
  joinFamilyForCurrentUser,
  leaveFamilyForCurrentUser,
  rejectRealFamilyApplication,
  removeRealFamilyMember,
  submitRealFamilyApplication,
  updateRealFamilyDetails,
  updateRealFamilyMemberRole,
  type RealFamilyMemberRecord,
  type RealFamilyMemberRoleLabel,
} from '../data/userProfileStore';
import type { ProfileLookupTarget } from './UserProfileHomepageModal';

export type FamilyWeeklyScreenMode = 'home' | 'management' | 'weekly_reward';

export interface FamilyWeeklyCenterModalProps {
  initialScreen?: FamilyWeeklyScreenMode;
  initialFamilyId?: string | null;
  userProfile?: UserProfileData;
  userCoins: number;
  onAddCoins: (amount: number) => void;
  onSpendCoins: (amount: number) => boolean;
  onOpenFamilyRanking?: () => void;
  onOpenLiveRoom?: () => void;
  onOpenUserProfileHomepage?: (target: ProfileLookupTarget) => void;
  onClose: () => void;
}

interface WeeklyRewardItemTile {
  id: string;
  label: string;
  image: string;
  durationBadge?: string;
}

interface WeeklyMilestoneTier {
  id: string;
  targetCoins: number;
  targetLabel: string;
  leaderCoinBonus: number;
  memberCoinBonus: number;
  leaderRewards: WeeklyRewardItemTile[];
  memberRewards: WeeklyRewardItemTile[];
}

const WEEKLY_GIFTING_MILESTONES: WeeklyMilestoneTier[] = [
  {
    id: 'wk_90m',
    targetCoins: 90_000_000,
    targetLabel: '90,000,000',
    leaderCoinBonus: 468_000,
    memberCoinBonus: 156_000,
    leaderRewards: [
      {
        id: 'wk90_l_coin',
        label: '468,000Coins',
        image: '/assets/family_weekly/rew_weekly_coin.webp',
      },
      {
        id: 'wk90_l_medal',
        label: 'Senior Leader Medal',
        image: '/assets/family_weekly/rew_senior_leader_medal.webp',
        durationBadge: 'x7d',
      },
      {
        id: 'wk90_l_car',
        label: 'CAR-FAMILY3',
        image: '/assets/family_weekly/rew_car_family3.webp',
        durationBadge: 'x7d',
      },
    ],
    memberRewards: [
      {
        id: 'wk90_m_coin',
        label: '156,000Coins',
        image: '/assets/family_weekly/rew_weekly_coin.webp',
        durationBadge: 'x7d',
      },
      {
        id: 'wk90_m_frame',
        label: 'Family Starlight Frame',
        image: '/assets/family_ranking/rew_top4_frame.webp',
        durationBadge: 'x7d',
      },
      {
        id: 'wk90_m_title',
        label: 'Rising Family Title',
        image: '/assets/family_ranking/rew_top4_title.webp',
        durationBadge: 'x7d',
      },
    ],
  },
  {
    id: 'wk_195m',
    targetCoins: 195_000_000,
    targetLabel: '195,000,000',
    leaderCoinBonus: 1_080_000,
    memberCoinBonus: 360_000,
    leaderRewards: [
      {
        id: 'wk195_l_coin',
        label: '1,080,000Coins',
        image: '/assets/family_weekly/rew_weekly_coin.webp',
      },
      {
        id: 'wk195_l_medal',
        label: 'Senior Leader Medal',
        image: '/assets/family_weekly/rew_senior_leader_medal.webp',
        durationBadge: 'x7d',
      },
      {
        id: 'wk195_l_car',
        label: 'Golden Phantom Car',
        image: '/assets/family_ranking/rew_top2_car.webp',
        durationBadge: 'x7d',
      },
    ],
    memberRewards: [
      {
        id: 'wk195_m_coin',
        label: '360,000Coins',
        image: '/assets/family_weekly/rew_weekly_coin.webp',
        durationBadge: 'x7d',
      },
      {
        id: 'wk195_m_frame',
        label: 'Family Glory Frame',
        image: '/assets/family_ranking/rew_top2_frame.webp',
        durationBadge: 'x7d',
      },
      {
        id: 'wk195_m_medal',
        label: 'Elite Family Medal',
        image: '/assets/family_ranking/rew_top2_medal.webp',
        durationBadge: 'x7d',
      },
    ],
  },
  {
    id: 'wk_480m',
    targetCoins: 480_000_000,
    targetLabel: '480,000,000',
    leaderCoinBonus: 2_880_000,
    memberCoinBonus: 960_000,
    leaderRewards: [
      {
        id: 'wk480_l_coin',
        label: '2,880,000Coins',
        image: '/assets/family_weekly/rew_weekly_coin.webp',
      },
      {
        id: 'wk480_l_medal',
        label: 'Imperial Chief Medal',
        image: '/assets/family_ranking/rew_top1_medal.webp',
        durationBadge: 'x7d',
      },
      {
        id: 'wk480_l_car',
        label: 'Shadow Chariot',
        image: '/assets/family_ranking/rew_top1_car.webp',
        durationBadge: 'x7d',
      },
    ],
    memberRewards: [
      {
        id: 'wk480_m_coin',
        label: '960,000Coins',
        image: '/assets/family_weekly/rew_weekly_coin.webp',
        durationBadge: 'x7d',
      },
      {
        id: 'wk480_m_frame',
        label: 'Family Dominance Frame',
        image: '/assets/family_ranking/rew_top1_frame.webp',
        durationBadge: 'x7d',
      },
      {
        id: 'wk480_m_title',
        label: 'Elite Family Title',
        image: '/assets/family_ranking/rew_top2_title.webp',
        durationBadge: 'x7d',
      },
    ],
  },
  {
    id: 'wk_900m',
    targetCoins: 900_000_000,
    targetLabel: '900,000,000',
    leaderCoinBonus: 5_850_000,
    memberCoinBonus: 1_950_000,
    leaderRewards: [
      {
        id: 'wk900_l_coin',
        label: '5,850,000Coins',
        image: '/assets/family_weekly/rew_weekly_coin.webp',
      },
      {
        id: 'wk900_l_medal',
        label: 'Senior Leader Medal',
        image: '/assets/family_weekly/rew_senior_leader_medal.webp',
        durationBadge: 'x14d',
      },
      {
        id: 'wk900_l_car',
        label: 'CAR-FAMILY3',
        image: '/assets/family_weekly/rew_car_family3.webp',
        durationBadge: 'x14d',
      },
    ],
    memberRewards: [
      {
        id: 'wk900_m_coin',
        label: '1,950,000Coins',
        image: '/assets/family_weekly/rew_weekly_coin.webp',
        durationBadge: 'x14d',
      },
      {
        id: 'wk900_m_frame',
        label: 'Family Dominance Frame',
        image: '/assets/family_ranking/rew_top1_frame.webp',
        durationBadge: 'x14d',
      },
      {
        id: 'wk900_m_title',
        label: 'Top Family Title',
        image: '/assets/family_ranking/rew_top1_title.webp',
        durationBadge: 'x14d',
      },
    ],
  },
  {
    id: 'wk_1282m',
    targetCoins: 1_282_500_000,
    targetLabel: '1,282,500,000',
    leaderCoinBonus: 9_600_000,
    memberCoinBonus: 3_200_000,
    leaderRewards: [
      {
        id: 'wk1282_l_coin',
        label: '9,600,000Coins',
        image: '/assets/family_weekly/rew_weekly_coin.webp',
      },
      {
        id: 'wk1282_l_medal',
        label: 'Dragon Emperor Medal',
        image: '/assets/family_ranking/rew_top1_medal.webp',
        durationBadge: 'x30d',
      },
      {
        id: 'wk1282_l_car',
        label: 'Shadow Chariot Chief',
        image: '/assets/family_ranking/rew_top1_car.webp',
        durationBadge: 'x30d',
      },
    ],
    memberRewards: [
      {
        id: 'wk1282_m_coin',
        label: '3,200,000Coins',
        image: '/assets/family_weekly/rew_weekly_coin.webp',
        durationBadge: 'x30d',
      },
      {
        id: 'wk1282_m_frame',
        label: 'Family Dominance Frame',
        image: '/assets/family_ranking/rew_top1_frame.webp',
        durationBadge: 'x30d',
      },
      {
        id: 'wk1282_m_title',
        label: 'Top Family Title',
        image: '/assets/family_ranking/rew_top1_title.webp',
        durationBadge: 'x30d',
      },
    ],
  },
];

const CLAIMED_WEEKLY_MILESTONES_KEY = 'waki_claimed_family_weekly_milestones_v1';
const CLAIMED_FAMILY_TASKS_KEY = 'waki_claimed_family_daily_tasks_v1';

function loadBoolRecord(key: string): Record<string, boolean> {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function saveBoolRecord(key: string, map: Record<string, boolean>) {
  try {
    localStorage.setItem(key, JSON.stringify(map));
  } catch {
    // ignore
  }
}

async function compressGalleryPhoto(file: File, maxDim = 420): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image'));
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        try {
          const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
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
          resolve(canvas.toDataURL('image/webp', 0.86));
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

/**
 * Orange Hexagonal "EXP" Badge matching Screenshot 2
 */
const OrangeExpHexIcon: React.FC<{ size?: number }> = ({ size = 18 }) => (
  <svg
    style={{ width: `${size}px`, height: `${size}px` }}
    className="shrink-0"
    viewBox="0 0 24 24"
    fill="none"
  >
    <defs>
      <linearGradient id="wkExpHexGrad" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#FDE047" />
        <stop offset="50%" stopColor="#F59E0B" />
        <stop offset="100%" stopColor="#EA580C" />
      </linearGradient>
    </defs>
    <polygon
      points="12,1.8 21,6.9 21,17.1 12,22.2 3,17.1 3,6.9"
      fill="url(#wkExpHexGrad)"
      stroke="#FEF08A"
      strokeWidth="1.2"
    />
    <text
      x="12"
      y="14.6"
      textAnchor="middle"
      fontSize="7.2"
      fontWeight="900"
      fill="#451A03"
      letterSpacing="-0.2"
    >
      EXP
    </text>
  </svg>
);

/**
 * 3D Winged Crown Star Avatar Frame for "Charm Star" (Pink), "Wealth Star" (Gold), "Active Star" (Ice Blue)
 * Matches Screenshot 1 1:1 while rendering the REAL member's circular avatar cleanly inside!
 */
const StarMemberWingedCrest: React.FC<{
  variant: 'charm' | 'wealth' | 'active';
  avatar?: string;
}> = ({ variant, avatar }) => {
  const colors =
    variant === 'charm'
      ? {
          uid: 'charmPink',
          cLight: '#FBCFE8',
          cMid: '#F472B6',
          cDeep: '#BE185D',
          gem: '#E11D48',
        }
      : variant === 'wealth'
      ? {
          uid: 'wealthGold',
          cLight: '#FEF9C3',
          cMid: '#FACC15',
          cDeep: '#B45309',
          gem: '#DC2626',
        }
      : {
          uid: 'activeBlue',
          cLight: '#E0F2FE',
          cMid: '#60A5FA',
          cDeep: '#1D4ED8',
          gem: '#2563EB',
        };

  return (
    <div className="relative w-[96px] h-[88px] flex items-center justify-center select-none">
      <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 120 110">
        <defs>
          <linearGradient id={`${colors.uid}-grad`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={colors.cLight} />
            <stop offset="48%" stopColor={colors.cMid} />
            <stop offset="100%" stopColor={colors.cDeep} />
          </linearGradient>
        </defs>

        {/* Left 3-Tier Feathered Crystal Wing */}
        <path
          d="M36 52 L4 35 L14 53 L6 54 L20 67 L13 70 L32 80 L40 72 Z"
          fill={`url(#${colors.uid}-grad)`}
          stroke={colors.cLight}
          strokeWidth="1.2"
        />
        {/* Right 3-Tier Feathered Crystal Wing */}
        <path
          d="M84 52 L116 35 L106 53 L114 54 L100 67 L107 70 L88 80 L80 72 Z"
          fill={`url(#${colors.uid}-grad)`}
          stroke={colors.cLight}
          strokeWidth="1.2"
        />

        {/* Top Royal "1" Crown */}
        <path
          d="M44 31 L41 16 L52 23 L60 11 L68 23 L79 16 L76 31 Z"
          fill={`url(#${colors.uid}-grad)`}
          stroke={colors.cLight}
          strokeWidth="1.3"
        />
        <text
          x="60"
          y="28"
          textAnchor="middle"
          fontSize="10.5"
          fontWeight="900"
          fill="#FFFFFF"
        >
          1
        </text>

        {/* Outer Faceted Ring + Bottom Star Points */}
        <polygon
          points="60,27 89,44 89,78 60,95 31,78 31,44"
          fill={`url(#${colors.uid}-grad)`}
          opacity="0.35"
        />
        <circle
          cx="60"
          cy="61"
          r="27.5"
          fill="#1B1306"
          stroke={`url(#${colors.uid}-grad)`}
          strokeWidth="4.5"
        />
        {/* Bottom Gem */}
        <polygon
          points="60,86 64,91 60,96 56,91"
          fill={colors.gem}
          stroke={colors.cLight}
          strokeWidth="1"
        />
      </svg>

      {avatar ? (
        <img
          src={avatar}
          alt=""
          referrerPolicy="no-referrer"
          className="relative z-10 w-[43px] h-[43px] rounded-full object-cover translate-y-[5px]"
        />
      ) : (
        <div className="relative z-10 w-[43px] h-[43px] rounded-full bg-black/50 flex items-center justify-center text-white/45 text-xs font-bold translate-y-[5px]">
          +
        </div>
      )}
    </div>
  );
};

/**
 * Purple Crystal Winged "Power Star" Badge next to "Member list" (with REAL family level!)
 */
const PowerStarLevelRibbon: React.FC<{ level: number }> = ({ level }) => (
  <div className="inline-flex items-center select-none">
    {/* Left Winged Crystal Shield with Real Lv.X */}
    <div className="relative z-10 w-[28px] h-[26px] flex items-center justify-center">
      <svg className="w-full h-full" viewBox="0 0 36 34" fill="none">
        <path d="M9 9L1 4L4 14L1 17L8 23Z" fill="#C4B5FD" />
        <path d="M27 9L35 4L32 14L35 17L28 23Z" fill="#C4B5FD" />
        <polygon
          points="18,3 29,9 26,25 18,31 10,25 7,9"
          fill="#6D28D9"
          stroke="#DDD6FE"
          strokeWidth="1.6"
        />
        <rect x="7" y="21" width="22" height="9" rx="3" fill="#4C1D95" stroke="#DDD6FE" strokeWidth="1" />
        <text x="18" y="27.5" textAnchor="middle" fontSize="6.5" fontWeight="900" fill="#F5F3FF">
          Lv.{level}
        </text>
      </svg>
    </div>
    {/* Purple Ribbon */}
    <div
      className="-ml-2 pl-3 pr-2.5 py-[2.5px] rounded-r-full border border-[#E9D5FF]/80 text-[10.5px] font-bold text-white leading-none shadow-2xs"
      style={{
        background: 'linear-gradient(90deg, #6B21A8 0%, #9333EA 55%, #7E22CE 100%)',
      }}
    >
      Power Star
    </div>
  </div>
);

/**
 * Ornate Crimson-Gold Section Header Plaque ("Reward-Family Leader" / "Reward-members") matching Screenshot 3 1:1
 */
const CrimsonGoldSectionPlaque: React.FC<{ title: string }> = ({ title }) => (
  <div className="relative mx-auto -mt-7 mb-3.5 w-fit px-6 py-1.5 rounded-lg bg-gradient-to-b from-[#9E1C14] via-[#7F140E] to-[#5E0D08] border-[1.5px] border-[#EAB308] shadow-[0_4px_12px_rgba(0,0,0,0.65)] flex items-center justify-center">
    {/* Top Golden Wing Crest */}
    <svg
      className="absolute -top-2.5 left-1/2 -translate-x-1/2 w-10 h-3 pointer-events-none"
      viewBox="0 0 48 14"
      fill="none"
    >
      <path d="M24 2L8 8L16 11L24 7L32 11L40 8L24 2Z" fill="#FACC15" />
      <polygon points="24,1 27,6 24,10 21,6" fill="#EF4444" stroke="#FEF08A" strokeWidth="0.8" />
    </svg>
    {/* Left & Right Ruby Studs */}
    <span className="absolute -left-1.5 top-1/2 -translate-y-1/2 w-2.5 h-2.5 rotate-45 bg-[#EF4444] border border-[#FDE047]" />
    <span className="absolute -right-1.5 top-1/2 -translate-y-1/2 w-2.5 h-2.5 rotate-45 bg-[#EF4444] border border-[#FDE047]" />
    <span className="text-[14.5px] font-bold text-[#FDE8C8] tracking-wide whitespace-nowrap">
      {title}
    </span>
  </div>
);

export const FamilyWeeklyCenterModal: React.FC<FamilyWeeklyCenterModalProps> = ({
  initialScreen = 'home',
  initialFamilyId = null,
  userProfile,
  userCoins,
  onAddCoins,
  onSpendCoins,
  onOpenFamilyRanking,
  onOpenLiveRoom,
  onOpenUserProfileHomepage,
  onClose,
}) => {
  const activeProfile = userProfile || loadGlobalCurrentUser();
  const [screen, setScreen] = useState<FamilyWeeklyScreenMode>(initialScreen);
  const [homeSubTab, setHomeSubTab] = useState<'home' | 'task' | 'trends'>('home');
  const [mgmtTab, setMgmtTab] = useState<'members' | 'apply' | 'manage'>('members');
  const [memberSortDesc, setMemberSortDesc] = useState<boolean>(true);
  const [weeklySubTab, setWeeklySubTab] = useState<'reward' | 'rankings'>('reward');
  const [selectedMilestoneId, setSelectedMilestoneId] = useState<string>('wk_90m');

  const [refreshTick, setRefreshTick] = useState(0);
  const [countdown, setCountdown] = useState(() => getLiveFamilyCountdownParts('week'));
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [showRulesModal, setShowRulesModal] = useState(false);
  const [showHistoryLogs, setShowHistoryLogs] = useState(false);
  const [showAnnouncementViewer, setShowAnnouncementViewer] = useState(false);
  const [isEditingAnnouncement, setIsEditingAnnouncement] = useState(false);
  const [draftAnnouncement, setDraftAnnouncement] = useState('');
  const [isEditingMotto, setIsEditingMotto] = useState(false);
  const [draftMotto, setDraftMotto] = useState('');

  // Create / Edit Family Sheet
  const [familyFormMode, setFamilyFormMode] = useState<null | 'create' | 'edit'>(null);
  const [formName, setFormName] = useState('');
  const [formTag, setFormTag] = useState('');
  const [formNotice, setFormNotice] = useState('');
  const [formCrestUrl, setFormCrestUrl] = useState('');
  const crestFileRef = useRef<HTMLInputElement | null>(null);

  // Add / Apply Real Member Sheet
  const [showInviteSheet, setShowInviteSheet] = useState(false);
  const [inviteName, setInviteName] = useState('');
  const [inviteUid, setInviteUid] = useState('');
  const [inviteRole, setInviteRole] = useState<RealFamilyMemberRoleLabel>('Member');

  // Quick Weekly Gifting Boost Sheet
  const [showBoostSheet, setShowBoostSheet] = useState(false);
  const [previewRewardItem, setPreviewRewardItem] = useState<WeeklyRewardItemTile | null>(null);

  const [claimedMilestones, setClaimedMilestones] = useState<Record<string, boolean>>(() =>
    loadBoolRecord(CLAIMED_WEEKLY_MILESTONES_KEY)
  );
  const [claimedTasks, setClaimedTasks] = useState<Record<string, boolean>>(() =>
    loadBoolRecord(CLAIMED_FAMILY_TASKS_KEY)
  );

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 2500);
  };

  useEffect(() => {
    const onSync = () => setRefreshTick((t) => t + 1);
    window.addEventListener('waki-ranking-updated', onSync);
    window.addEventListener('waki-user-profiles-updated', onSync);
    return () => {
      window.removeEventListener('waki-ranking-updated', onSync);
      window.removeEventListener('waki-user-profiles-updated', onSync);
    };
  }, []);

  useEffect(() => {
    setCountdown(getLiveFamilyCountdownParts('week'));
    const timer = window.setInterval(() => {
      setCountdown(getLiveFamilyCountdownParts('week'));
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Resolve real weekly ranked families & user's real family
  const weeklyTop20Families = useMemo(() => {
    void refreshTick;
    return getLiveFamilyRankings(activeProfile, 'week', 'Local');
  }, [activeProfile, refreshTick]);

  const myWeeklyStatus = useMemo(() => {
    void refreshTick;
    return getMyRealFamilyRankingStatus(activeProfile, 'week', 'Local');
  }, [activeProfile, refreshTick]);

  const activeFamily: RealRankedFamilyEntry | null = useMemo(() => {
    if (initialFamilyId) {
      const found = weeklyTop20Families.find((f) => f.id === initialFamilyId);
      if (found) return found;
    }
    return myWeeklyStatus.myFamily;
  }, [initialFamilyId, weeklyTop20Families, myWeeklyStatus.myFamily]);

  const realMembers: RealFamilyMemberRecord[] = useMemo(() => {
    void refreshTick;
    if (!activeFamily) return [];
    return getRealFamilyMembers(activeFamily.id, activeProfile);
  }, [activeFamily, activeProfile, refreshTick]);

  const sortedMembers = useMemo(() => {
    const copy = [...realMembers];
    copy.sort((a, b) => (memberSortDesc ? b.exp - a.exp : a.exp - b.exp));
    return copy;
  }, [realMembers, memberSortDesc]);

  const realApplications = useMemo(() => {
    void refreshTick;
    if (!activeFamily) return [];
    return getRealFamilyApplications(activeFamily.id);
  }, [activeFamily, refreshTick]);

  const realTrends = useMemo(() => {
    void refreshTick;
    if (!activeFamily) return [];
    return getRealFamilyTrends(activeFamily.id);
  }, [activeFamily, refreshTick]);

  // Compute Top 3 Stars strictly from REAL family members (zero fake faces!)
  const charmStarMember = useMemo(() => {
    if (realMembers.length === 0) return null;
    return [...realMembers].sort((a, b) => b.charmScore - a.charmScore || b.exp - a.exp)[0];
  }, [realMembers]);

  const wealthStarMember = useMemo(() => {
    if (realMembers.length === 0) return null;
    return [...realMembers].sort((a, b) => b.weeklyGiftCoins - a.weeklyGiftCoins || b.exp - a.exp)[0];
  }, [realMembers]);

  const activeStarMember = useMemo(() => {
    if (realMembers.length === 0) return null;
    return [...realMembers].sort((a, b) => b.activePoints - a.activePoints || b.exp - a.exp)[0];
  }, [realMembers]);

  // Exact REAL weekly gifting for Current family gifting:<number>
  const realCurrentFamilyWeeklyGifting = activeFamily ? activeFamily.weeklyExp : 0;

  // Real Monthly Family Ranking & Real Family EXP Card metrics (100% user ke hisab se!)
  const monthlyTop20Families = useMemo(() => {
    void refreshTick;
    return getLiveFamilyRankings(activeProfile, 'month', 'Local');
  }, [activeProfile, refreshTick]);

  const myMonthlyStatus = useMemo(() => {
    void refreshTick;
    return getMyRealFamilyRankingStatus(activeProfile, 'month', 'Local');
  }, [activeProfile, refreshTick]);

  const realMonthlyFamily = useMemo(() => {
    if (initialFamilyId) {
      return monthlyTop20Families.find((f) => f.id === initialFamilyId) || activeFamily;
    }
    return myMonthlyStatus.myFamily || activeFamily;
  }, [initialFamilyId, monthlyTop20Families, myMonthlyStatus.myFamily, activeFamily]);

  const realFamilyNumericId = useMemo(() => {
    if (!activeFamily) return activeProfile.uid || '10001';
    return getRealFamilyNumericId(activeFamily);
  }, [activeFamily, activeProfile.uid]);

  const realFamilyLevel = activeFamily ? activeFamily.familyLevel : 1;
  const realNextFamilyLevel = Math.min(99, realFamilyLevel + 1);
  const realTotalExp = activeFamily ? activeFamily.totalExp : 0;
  const nextLevelTargetExp = Math.max(25_000, realFamilyLevel * realFamilyLevel * 25_000);
  const realExpProgressPct = Math.min(
    100,
    Math.max(realTotalExp > 0 ? 14 : 0, (realTotalExp / nextLevelTargetExp) * 100)
  );

  const myRealMemberRecord = useMemo(
    () => realMembers.find((m) => m.uid === activeProfile.uid) || null,
    [realMembers, activeProfile.uid]
  );
  const realMyContributedExp = myRealMemberRecord ? myRealMemberRecord.exp : 0;
  const realMonthlyRankLabel = realMonthlyFamily ? String(realMonthlyFamily.rank) : '-';
  const realFamilyMottoText = activeFamily
    ? activeFamily.motto ||
      activeFamily.announcement ||
      `Welcome to ${activeFamily.name}!`
    : 'Create or join a real family to unlock Family EXP & monthly rank';

  const activeMilestone =
    WEEKLY_GIFTING_MILESTONES.find((m) => m.id === selectedMilestoneId) ||
    WEEKLY_GIFTING_MILESTONES[0];

  const isLeaderOrManager = useMemo(() => {
    if (!activeFamily) return false;
    const me = realMembers.find((m) => m.uid === activeProfile.uid);
    return (
      activeFamily.leaderUid === activeProfile.uid ||
      me?.role === 'Family Leader' ||
      me?.role === 'Manager'
    );
  }, [activeFamily, realMembers, activeProfile.uid]);

  const openCreateOrEditModal = (mode: 'create' | 'edit') => {
    playUIClick('nav');
    if (mode === 'edit' && activeFamily) {
      setFormName(activeFamily.name);
      setFormTag(activeFamily.tag);
      setFormNotice(activeFamily.announcement || '');
      setFormCrestUrl(activeFamily.crestImage);
    } else {
      setFormName('');
      setFormTag('');
      setFormNotice('');
      setFormCrestUrl(activeProfile.avatar || ASSETS.SHEHZADA_AVATAR);
    }
    setFamilyFormMode(mode);
  };

  const handleSaveFamilyForm = (e: React.FormEvent) => {
    e.preventDefault();
    playUIClick('reward');
    if (familyFormMode === 'edit' && activeFamily) {
      updateRealFamilyDetails({
        familyId: activeFamily.id,
        name: formName,
        tag: formTag,
        crestImage: formCrestUrl,
        announcement: formNotice,
      });
      showToast('Family details updated');
    } else {
      const created = createAndJoinCustomFamily(
        formName || `${activeProfile.nickname || 'My'} Family`,
        formTag || 'STAR',
        formCrestUrl || activeProfile.avatar,
        formNotice
      );
      showToast(`Created real family "${created.name}"`);
    }
    setFamilyFormMode(null);
    setRefreshTick((t) => t + 1);
  };

  const handleSaveAnnouncementInline = () => {
    if (!activeFamily) return;
    playUIClick('reward');
    updateRealFamilyDetails({
      familyId: activeFamily.id,
      announcement: draftAnnouncement,
    });
    setIsEditingAnnouncement(false);
    setRefreshTick((t) => t + 1);
    showToast('Family announcement saved');
  };

  const handleSaveMottoInline = () => {
    if (!activeFamily) return;
    playUIClick('reward');
    updateRealFamilyDetails({
      familyId: activeFamily.id,
      motto: draftMotto,
    });
    setIsEditingMotto(false);
    setRefreshTick((t) => t + 1);
    showToast('Family bio updated');
  };

  const handleBoostWeeklyGifting = (coinsAmount: number) => {
    if (!activeFamily) {
      openCreateOrEditModal('create');
      return;
    }
    if (userCoins < coinsAmount) {
      showToast('Insufficient coins in wallet');
      return;
    }
    const spent = onSpendCoins(coinsAmount);
    if (!spent) return;
    playUIClick('reward');
    boostRealFamilyPower(
      activeFamily.id,
      coinsAmount,
      'week',
      `Sent +${coinsAmount.toLocaleString()} Weekly Family Gifting`
    );
    setRefreshTick((t) => t + 1);
    showToast(`+${coinsAmount.toLocaleString()} added to Current family gifting!`);
  };

  const handleClaimMilestoneReward = (milestone: WeeklyMilestoneTier) => {
    if (!activeFamily) {
      showToast('Create or join a real family first');
      return;
    }
    const claimKey = `${activeFamily.id}_${milestone.id}`;
    if (claimedMilestones[claimKey]) return;
    if (realCurrentFamilyWeeklyGifting < milestone.targetCoins) {
      showToast(
        `Need ${(milestone.targetCoins - realCurrentFamilyWeeklyGifting).toLocaleString()} more weekly gifting`
      );
      return;
    }
    playUIClick('reward');
    const bonus = isLeaderOrManager ? milestone.leaderCoinBonus : milestone.memberCoinBonus;
    onAddCoins(bonus);
    const next = { ...claimedMilestones, [claimKey]: true };
    setClaimedMilestones(next);
    saveBoolRecord(CLAIMED_WEEKLY_MILESTONES_KEY, next);
    showToast(`Claimed +${bonus.toLocaleString()} Weekly Family Reward Coins!`);
  };

  const handleClaimFamilyTask = (taskId: string, rewardCoins: number, expReward: number, label: string) => {
    if (!activeFamily) {
      openCreateOrEditModal('create');
      return;
    }
    const key = `${activeFamily.id}_${taskId}`;
    if (claimedTasks[key]) return;
    playUIClick('reward');
    onAddCoins(rewardCoins);
    boostRealFamilyPower(activeFamily.id, expReward, 'week', `Completed task: ${label}`);
    const next = { ...claimedTasks, [key]: true };
    setClaimedTasks(next);
    saveBoolRecord(CLAIMED_FAMILY_TASKS_KEY, next);
    setRefreshTick((t) => t + 1);
    showToast(`+${rewardCoins.toLocaleString()} Coins & +${expReward.toLocaleString()} Family EXP!`);
  };

  const handleBackNavigation = () => {
    playUIClick('nav');
    if (screen !== initialScreen && initialScreen === 'home') {
      setScreen('home');
      return;
    }
    onClose();
  };

  const allExistingRealFamilies = useMemo(() => {
    void refreshTick;
    return getRealFamiliesDirectory();
  }, [refreshTick]);

  return (
    <div className="fixed inset-0 z-[72] flex items-center justify-center bg-black/80 select-none">
      <div className="relative app-viewport-shell bg-[#191409] text-white flex flex-col overflow-hidden shadow-2xl">
        {/* Toast */}
        {toastMsg && (
          <div className="absolute top-14 left-1/2 -translate-x-1/2 z-[95] px-3.5 py-1.5 rounded-full bg-black/90 border border-[#F5C451]/70 text-[#FEF08A] text-xs font-extrabold shadow-xl whitespace-nowrap pointer-events-none">
            {toastMsg}
          </div>
        )}

        {/* ===================================================================== */}
        {/* SCREEN 1: FAMILY HOME / TASK / TRENDS (MATCHES SCREENSHOT 1 — ref1.jpg) */}
        {/* ===================================================================== */}
        {screen === 'home' && (
          <>
            {/* ⋮ Dropdown Menu */}
            {showMoreMenu && (
              <div
                className="absolute inset-0 z-50 bg-black/35"
                onClick={() => setShowMoreMenu(false)}
              >
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="absolute top-12 right-3 w-[205px] rounded-2xl bg-[#272013] border border-[#C9A050]/45 py-1.5 shadow-2xl text-white text-xs font-semibold"
                >
                  {activeFamily ? (
                    <button
                      type="button"
                      onClick={() => {
                        setShowMoreMenu(false);
                        openCreateOrEditModal('edit');
                      }}
                      className="w-full px-3.5 py-2.5 text-left hover:bg-white/10"
                    >
                      Edit Family Photo / Name
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setShowMoreMenu(false);
                        openCreateOrEditModal('create');
                      }}
                      className="w-full px-3.5 py-2.5 text-left hover:bg-white/10 text-[#FDE047]"
                    >
                      + Create Real Family
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setShowMoreMenu(false);
                      setScreen('weekly_reward');
                    }}
                    className="w-full px-3.5 py-2.5 text-left hover:bg-white/10"
                  >
                    Family Weekly Rewards
                  </button>
                  {onOpenFamilyRanking && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowMoreMenu(false);
                        onClose();
                        onOpenFamilyRanking();
                      }}
                      className="w-full px-3.5 py-2.5 text-left hover:bg-white/10"
                    >
                      Family Monthly / Top 20 Ranking
                    </button>
                  )}
                  {activeFamily && activeFamily.isJoinedByMe && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowMoreMenu(false);
                        leaveFamilyForCurrentUser();
                        setRefreshTick((t) => t + 1);
                        showToast('Left family');
                      }}
                      className="w-full px-3.5 py-2.5 text-left text-rose-300 hover:bg-white/10"
                    >
                      Leave Family
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Unified Scrollable Family Home (Top Winged Crest Hero + Family EXP Card + Home/Task/Trends) */}
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-y-contain bg-[#191409] pb-[max(24px,env(safe-area-inset-bottom))]">
              {/* =================================================================== */}
              {/* 1. TOP ROYAL SILVER-WINGED FAMILY CREST HERO STAGE (1:1 top_ref.jpg) */}
              {/* =================================================================== */}
              <div className="relative w-full aspect-[1080/682] bg-[#191409] overflow-hidden">
                {/* Floating Top Action Bar: < | ? ⋮ over Royal Sapphire Sky */}
                <div className="absolute top-[max(6px,env(safe-area-inset-top))] inset-x-0 z-30 h-[44px] px-3 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Back"
                    className="w-9 h-9 rounded-full flex items-center justify-center text-white drop-shadow active:scale-90"
                  >
                    <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none">
                      <path
                        d="M15 19L8 12L15 5"
                        stroke="currentColor"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </button>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        playUIClick('tap');
                        setShowRulesModal(true);
                      }}
                      aria-label="Help"
                      className="w-8 h-8 rounded-full flex items-center justify-center text-white/95 drop-shadow active:scale-90"
                    >
                      <svg className="w-[21px] h-[21px]" viewBox="0 0 24 24" fill="none">
                        <circle cx="12" cy="12" r="9.5" stroke="currentColor" strokeWidth="2" />
                        <path
                          d="M9.6 9.4C9.6 8.1 10.65 7.2 12.05 7.2C13.4 7.2 14.4 8.05 14.4 9.3C14.4 10.25 13.85 10.8 12.95 11.35C12.25 11.75 12 12.2 12 13V13.4"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                        />
                        <circle cx="12" cy="16.6" r="1.1" fill="currentColor" />
                      </svg>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        playUIClick('tap');
                        setShowMoreMenu((p) => !p);
                      }}
                      aria-label="More"
                      className="w-8 h-8 rounded-full flex items-center justify-center text-white/95 drop-shadow active:scale-90"
                    >
                      <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                        <circle cx="12" cy="5.5" r="1.95" />
                        <circle cx="12" cy="12" r="1.95" />
                        <circle cx="12" cy="18.5" r="1.95" />
                      </svg>
                    </button>
                  </div>
                </div>

                {/* REAL User / Family Photo inside the Transparent Rounded-Square Slot */}
                <div
                  className="absolute z-10 overflow-hidden rounded-[6px] bg-[#161B33]"
                  style={{
                    left: '38.05%',
                    top: '25.95%',
                    width: '23.9%',
                    height: '37.85%',
                  }}
                >
                  <img
                    src={
                      activeFamily
                        ? activeFamily.crestImage
                        : activeProfile.avatar || ASSETS.SHEHZADA_AVATAR
                    }
                    alt={activeFamily ? activeFamily.name : activeProfile.nickname}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover block"
                  />
                </div>

                {/* 3D Silver-Crystal Winged Frame & Royal Navy-Gold Chevron Stage (Overlaps Crest!) */}
                <img
                  src="/assets/family_weekly/family_hero_winged_stage.webp"
                  alt=""
                  className="relative z-20 w-full h-full object-cover block pointer-events-none select-none"
                />

                {/* Clickable Hit Target over Winged Crest to Edit / Upload Real Family Photo */}
                <button
                  type="button"
                  onClick={() => openCreateOrEditModal(activeFamily ? 'edit' : 'create')}
                  title={activeFamily ? 'Edit Family Photo & Name' : 'Create My Real Family'}
                  style={{
                    left: '33%',
                    top: '20%',
                    width: '34%',
                    height: '49%',
                  }}
                  className="absolute z-25 rounded-2xl focus:outline-none active:scale-95 transition-transform"
                />

                {/* REAL Family Name & REAL Family ID below Silver Winged Crest */}
                <div className="absolute inset-x-0 bottom-[1.8%] z-25 flex flex-col items-center text-center px-6">
                  <button
                    type="button"
                    onClick={() => openCreateOrEditModal(activeFamily ? 'edit' : 'create')}
                    className="text-[18.5px] font-bold text-white leading-tight tracking-tight drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)] truncate max-w-[270px] active:opacity-80"
                  >
                    {activeFamily ? activeFamily.name : `${activeProfile.nickname || 'My'} Family`}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playUIClick('tap');
                      if (activeFamily) {
                        navigator.clipboard?.writeText(realFamilyNumericId).catch(() => {});
                        showToast(`Copied ID:${realFamilyNumericId}`);
                      } else {
                        openCreateOrEditModal('create');
                      }
                    }}
                    className="mt-0.5 text-[12px] font-medium text-[#E8E4DC] tabular-nums drop-shadow active:opacity-75"
                  >
                    {activeFamily ? `ID:${realFamilyNumericId}` : '+ Tap to Create Real Family'}
                  </button>
                </div>
              </div>

              {/* =================================================================== */}
              {/* 2. ROYAL SILVER-PURPLE "Family EXP" CARD (1:1 top_ref.jpg + Real Data) */}
              {/* =================================================================== */}
              <div className="relative mx-3 mt-1 select-none">
                <img
                  src="/assets/family_weekly/family_exp_card_frame.webp"
                  alt="Family EXP"
                  className="w-full h-auto block pointer-events-none select-none"
                />

                {/* Real Dynamic Lv.X Text on the Silver Ribbon of the 3D Winged Trophy Shield */}
                <div
                  className="absolute z-10 -translate-x-1/2 -translate-y-1/2 pointer-events-none flex items-center justify-center"
                  style={{ left: '15.65%', top: '46.8%' }}
                >
                  <span className="text-[12.5px] font-black italic tracking-tight text-[#19157A] drop-shadow-[0_1px_0_rgba(255,255,255,0.75)] whitespace-nowrap">
                    Lv.{realFamilyLevel}
                  </span>
                </div>

                {/* Interactive Right-Side & Bottom Content Overlay */}
                <div className="absolute inset-0 z-10">
                  {/* Top Row: Family EXP | Ranking of the Month > */}
                  <div
                    className="absolute flex items-center justify-between"
                    style={{ left: '28.6%', right: '4.4%', top: '10.5%' }}
                  >
                    <span className="text-[14.5px] font-extrabold text-white tracking-tight">
                      Family EXP
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        playUIClick('nav');
                        if (onOpenFamilyRanking) {
                          onClose();
                          onOpenFamilyRanking();
                        } else {
                          setScreen('weekly_reward');
                          setWeeklySubTab('rankings');
                        }
                      }}
                      className="flex items-center gap-0.5 text-[12px] font-medium text-[#D5D8F6] hover:text-white active:opacity-80"
                    >
                      <span>Ranking of the Month</span>
                      <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none">
                        <path
                          d="M9 6L15 12L9 18"
                          stroke="currentColor"
                          strokeWidth="2.3"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </button>
                  </div>

                  {/* Level Labels + Orange Hexagonal EXP Progress Bar + My Contributed EXP */}
                  <div
                    className="absolute"
                    style={{ left: '28.4%', right: '20.5%', top: '26%' }}
                  >
                    {/* Lv.X .... Lv.X+1 */}
                    <div className="flex items-center justify-between pl-6 pr-1 text-[10.5px] font-medium text-[#D7DCF8] leading-none mb-0.5 tabular-nums">
                      <span>Lv.{realFamilyLevel}</span>
                      <span>Lv.{realNextFamilyLevel}</span>
                    </div>

                    {/* Orange Hexagonal EXP Badge + Red-Orange Progress Pill */}
                    <button
                      type="button"
                      onClick={() => setShowBoostSheet(true)}
                      className="w-full relative flex items-center h-[22px] text-left active:opacity-90"
                    >
                      <div className="relative z-20 shrink-0 -mr-2.5 drop-shadow">
                        <OrangeExpHexIcon size={24} />
                      </div>
                      <div className="flex-1 h-[15.5px] rounded-full bg-[#26286E] border border-white/10 overflow-hidden relative flex items-center justify-center pl-2.5 pr-1.5">
                        <div
                          className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-[#EA4C1F] via-[#F26622] to-[#F78628]"
                          style={{ width: `${realExpProgressPct}%` }}
                        />
                        <span className="relative z-10 text-[10px] font-semibold text-white tabular-nums leading-none truncate drop-shadow-[0_1px_1px_rgba(0,0,0,0.5)]">
                          {realTotalExp}/{nextLevelTargetExp}
                        </span>
                      </div>
                    </button>

                    {/* Experience I contributed: <realMyContributedExp> + White Clipboard Button */}
                    <div className="mt-1 flex items-end justify-between gap-1 pl-4">
                      <div className="text-[11px] leading-[1.22] text-[#D7DCF8] min-w-0">
                        <div className="truncate">Experience I contributed:</div>
                        <div className="font-semibold text-white tabular-nums truncate">
                          {realMyContributedExp}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          playUIClick('nav');
                          setHomeSubTab('task');
                        }}
                        title="Family Tasks & Contribution"
                        className="w-[20px] h-[20px] rounded-full bg-[#DCE1F8] text-[#333686] flex items-center justify-center shrink-0 shadow-xs active:scale-90"
                      >
                        <svg className="w-[12px] h-[12px]" viewBox="0 0 24 24" fill="none">
                          <rect
                            x="6"
                            y="4"
                            width="12"
                            height="16"
                            rx="2"
                            stroke="currentColor"
                            strokeWidth="2.3"
                          />
                          <path
                            d="M9 4.5H15M9 10H15M9 14H13"
                            stroke="currentColor"
                            strokeWidth="2.1"
                            strokeLinecap="round"
                          />
                        </svg>
                      </button>
                    </div>
                  </div>

                  {/* Right Hanging Orange Swallowtail Monthly Rank Ribbon */}
                  <button
                    type="button"
                    onClick={() => {
                      playUIClick('nav');
                      if (onOpenFamilyRanking) {
                        onClose();
                        onOpenFamilyRanking();
                      }
                    }}
                    className="absolute flex flex-col items-center active:scale-95 transition-transform"
                    style={{ right: '6.2%', top: '28.5%' }}
                  >
                    <div className="w-[34px] h-[4px] rounded-full bg-[#6166B2]/80" />
                    <div
                      className="-mt-[2px] w-[29px] pt-1.5 pb-2.5 flex flex-col items-center justify-center shadow-md"
                      style={{
                        background:
                          'linear-gradient(180deg, #EE4D1D 0%, #F37021 55%, #F7941E 100%)',
                        clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 86%, 0 100%)',
                      }}
                    >
                      <svg className="w-[13px] h-[13px]" viewBox="0 0 24 24" fill="none">
                        <path
                          d="M7 4H17V9C17 11.8 14.8 14 12 14C9.2 14 7 11.8 7 9V4Z"
                          stroke="#38BDF8"
                          strokeWidth="2"
                        />
                        <path
                          d="M7 6H4.5C4.5 8.5 5.5 10 7 10M17 6H19.5C19.5 8.5 18.5 10 17 10M12 14V18M8.5 18H15.5"
                          stroke="#38BDF8"
                          strokeWidth="1.9"
                          strokeLinecap="round"
                        />
                        <circle cx="12" cy="8.5" r="1.4" fill="#38BDF8" />
                      </svg>
                      <span className="mt-0.5 text-[12.5px] font-extrabold text-white leading-tight tabular-nums">
                        {realMonthlyRankLabel}
                      </span>
                    </div>
                  </button>

                  {/* Bottom Editable Real Family Bio / Motto Row + [✎] Button */}
                  <div
                    className="absolute flex items-center justify-between gap-2.5"
                    style={{ left: '4.6%', right: '4.6%', bottom: '8.8%' }}
                  >
                    <p className="text-[11.5px] leading-[1.26] text-[#E6E8FA] line-clamp-2 min-w-0">
                      {realFamilyMottoText}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        if (!activeFamily) {
                          openCreateOrEditModal('create');
                          return;
                        }
                        playUIClick('tap');
                        setDraftMotto(activeFamily.motto || activeFamily.announcement || '');
                        setIsEditingMotto(true);
                      }}
                      aria-label="Edit Family Bio"
                      className="w-6 h-6 shrink-0 flex items-center justify-center text-[#B9BEE8] hover:text-white active:scale-90"
                    >
                      <svg className="w-[16px] h-[16px]" viewBox="0 0 24 24" fill="none">
                        <path
                          d="M11 4H5C3.9 4 3 4.9 3 6V19C3 20.1 3.9 21 5 21H18C19.1 21 20 20.1 20 19V13"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                        />
                        <path
                          d="M18.5 2.5C19.3 1.7 20.7 1.7 21.5 2.5C22.3 3.3 22.3 4.7 21.5 5.5L12 15L8 16L9 12L18.5 2.5Z"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </button>
                  </div>
                </div>
              </div>

              {/* =================================================================== */}
              {/* 3. SUB-TABS ROW: Home | Task | Trends (1:1 top_ref.jpg)             */}
              {/* =================================================================== */}
              <div className="px-4 pt-3.5 pb-2.5 flex items-baseline gap-7">
                {(
                  [
                    { id: 'home', label: 'Home' },
                    { id: 'task', label: 'Task' },
                    { id: 'trends', label: 'Trends' },
                  ] as const
                ).map((tab) => {
                  const active = homeSubTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        playUIClick('nav');
                        setHomeSubTab(tab.id);
                      }}
                      className={`transition-all focus:outline-none ${
                        active
                          ? 'text-[21px] font-extrabold text-white'
                          : 'text-[16.5px] font-medium text-[#8C8476] hover:text-white/85'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {/* =================================================================== */}
              {/* 4. TAB BODY BELOW Home | Task | Trends                              */}
              {/* =================================================================== */}
              <div className="px-3.5 space-y-5">
                {homeSubTab === 'home' && (
                  <>
                    {/* Golden Dragon-Winged "Family Weekly Rewards" Banner (1:1 top_ref.jpg) */}
                    <button
                      type="button"
                      onClick={() => {
                        playUIClick('reward');
                        setScreen('weekly_reward');
                      }}
                      className="w-full rounded-xl overflow-hidden border border-[#E5B85B]/40 shadow-[0_6px_18px_rgba(0,0,0,0.55)] active:scale-[0.99] transition-transform block"
                    >
                      <img
                        src="/assets/family_weekly/weekly_home_banner.webp"
                        alt="Family Weekly Rewards"
                        className="w-full h-auto object-cover block"
                      />
                    </button>

                    {/* Create-or-Join Card ONLY if user has not created/joined a family yet */}
                    {!activeFamily && (
                      <div className="rounded-2xl bg-[#2B2417] border border-[#D4AF5A]/45 p-4 space-y-3">
                        <div className="flex items-center gap-3">
                          <img
                            src={activeProfile.avatar || ASSETS.SHEHZADA_AVATAR}
                            alt={activeProfile.nickname}
                            referrerPolicy="no-referrer"
                            className="w-12 h-12 rounded-xl object-cover border border-[#F5C451]/60"
                          />
                          <div className="min-w-0">
                            <div className="text-sm font-extrabold text-[#FEF08A] truncate">
                              {activeProfile.nickname} — No Family Joined Yet
                            </div>
                            <div className="text-[11.5px] text-white/65">
                              Create your real family or join an existing family to unlock real member
                              management &amp; weekly rewards!
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openCreateOrEditModal('create')}
                            className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-[#FDE68A] via-[#F5C451] to-[#D97706] text-[#3B1803] text-xs font-black shadow active:scale-95"
                          >
                            + Create My Real Family
                          </button>
                          {onOpenFamilyRanking && (
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                onOpenFamilyRanking();
                              }}
                              className="px-3.5 py-2.5 rounded-xl bg-white/10 border border-white/15 text-xs font-bold text-white active:scale-95"
                            >
                              Top 20 Ranking
                            </button>
                          )}
                        </div>

                        {allExistingRealFamilies.length > 0 && (
                          <div className="pt-2 border-t border-white/10 space-y-2">
                            <div className="text-[11px] font-bold text-[#E7CFA1]">
                              Existing Real Families ({allExistingRealFamilies.length}):
                            </div>
                            {allExistingRealFamilies.slice(0, 5).map((fam) => (
                              <div
                                key={fam.id}
                                className="flex items-center justify-between rounded-xl bg-black/30 px-3 py-2"
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <img
                                    src={fam.crestImage}
                                    alt={fam.name}
                                    className="w-9 h-9 rounded-lg object-cover border border-[#F5C451]/40"
                                  />
                                  <div className="min-w-0">
                                    <div className="text-xs font-bold text-white truncate">
                                      {fam.name}
                                    </div>
                                    <div className="text-[10px] text-white/55">
                                      [{fam.tag}] · {fam.members} member{fam.members === 1 ? '' : 's'}
                                    </div>
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => {
                                    playUIClick('reward');
                                    joinFamilyForCurrentUser(fam.id, 'Member');
                                    setRefreshTick((t) => t + 1);
                                    showToast(`Joined ${fam.name}!`);
                                  }}
                                  className="px-3 py-1.5 rounded-lg bg-[#F5C451] text-[#3B1803] text-[11px] font-black"
                                >
                                  Join
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                  {/* 2. Family announcement (1:1 ref1.jpg) */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <h3 className="text-[16px] font-bold text-white">Family announcement</h3>
                      <button
                        type="button"
                        onClick={() => {
                          if (!activeFamily) {
                            openCreateOrEditModal('create');
                            return;
                          }
                          playUIClick('tap');
                          setDraftAnnouncement(activeFamily.announcement || '');
                          setIsEditingAnnouncement(true);
                        }}
                        aria-label="Edit announcement"
                        className="w-7 h-7 flex items-center justify-center text-[#9E9689] hover:text-white active:scale-90"
                      >
                        <svg className="w-[18px] h-[18px]" viewBox="0 0 24 24" fill="none">
                          <path
                            d="M11 4H5C3.9 4 3 4.9 3 6V19C3 20.1 3.9 21 5 21H18C19.1 21 20 20.1 20 19V13"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                          />
                          <path
                            d="M18.5 2.5C19.3 1.7 20.7 1.7 21.5 2.5C22.3 3.3 22.3 4.7 21.5 5.5L12 15L8 16L9 12L18.5 2.5Z"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </button>
                    </div>

                    <div className="rounded-xl bg-[#312B20] px-3.5 py-3 flex items-end justify-between gap-3">
                      <div className="text-[13px] leading-relaxed text-[#EBE5DA] min-w-0">
                        {activeFamily ? (
                          <>
                            <div className="font-semibold truncate">{activeFamily.name}</div>
                            <div className="text-[#D2C9B8] line-clamp-2">
                              {activeFamily.announcement ||
                                `Welcome to ${activeFamily.name}! Send gifts in live rooms to win Family Weekly Rewards!`}
                            </div>
                          </>
                        ) : (
                          <div className="text-[#B8AFA0]">
                            No family announcement yet — create or join your real family to post an
                            announcement.
                          </div>
                        )}
                      </div>
                      {activeFamily && (
                        <button
                          type="button"
                          onClick={() => {
                            playUIClick('tap');
                            setShowAnnouncementViewer(true);
                          }}
                          className="text-[13px] font-semibold text-[#D6B168] shrink-0 active:opacity-75"
                        >
                          View
                        </button>
                      )}
                    </div>
                  </div>

                  {/* 3. Top members of the family (Charm Star | Wealth Star | Active Star — 100% Real Data!) */}
                  <div className="space-y-2.5">
                    <h3 className="text-[16px] font-bold text-white">Top members of the family</h3>
                    <div className="grid grid-cols-3 gap-2.5">
                      {(
                        [
                          {
                            key: 'charm',
                            title: 'Charm Star',
                            member: charmStarMember,
                          },
                          {
                            key: 'wealth',
                            title: 'Wealth Star',
                            member: wealthStarMember,
                          },
                          {
                            key: 'active',
                            title: 'Active Star',
                            member: activeStarMember,
                          },
                        ] as const
                      ).map((card) => (
                        <button
                          key={card.key}
                          type="button"
                          onClick={() => {
                            playUIClick('tap');
                            if (card.member && onOpenUserProfileHomepage) {
                              onOpenUserProfileHomepage({
                                uid: card.member.uid,
                                name: card.member.name,
                                avatar: card.member.avatar,
                              });
                            } else if (!activeFamily) {
                              openCreateOrEditModal('create');
                            }
                          }}
                          className="rounded-xl border border-[#DFC076]/75 py-2.5 px-1.5 flex flex-col items-center justify-between active:scale-95 transition-transform"
                          style={{
                            background:
                              'linear-gradient(180deg, #563D11 0%, #442F0B 60%, #382607 100%)',
                          }}
                        >
                          <span className="text-[13px] font-medium text-[#F5ECD9]">
                            {card.title}
                          </span>
                          <StarMemberWingedCrest
                            variant={card.key}
                            avatar={card.member?.avatar}
                          />
                          <span className="mt-0.5 text-[10.5px] font-semibold text-[#FDE68A] truncate max-w-[92px]">
                            {card.member ? card.member.name : 'Empty'}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* 4. Member list + Power Star + > (Opens Screenshot 2 Management!) */}
                  <div className="space-y-3 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        if (!activeFamily) {
                          openCreateOrEditModal('create');
                          return;
                        }
                        playUIClick('nav');
                        setScreen('management');
                      }}
                      className="w-full flex items-center justify-between text-left"
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="text-[16px] font-bold text-white">Member list</span>
                        <PowerStarLevelRibbon level={activeFamily?.familyLevel || 1} />
                      </div>
                      <svg
                        className="w-5 h-5 text-[#9E9689]"
                        viewBox="0 0 24 24"
                        fill="none"
                      >
                        <path
                          d="M9 6L15 12L9 18"
                          stroke="currentColor"
                          strokeWidth="2.2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </button>

                    {/* Horizontal Real Member Avatars Strip */}
                    <div className="flex items-center gap-3 overflow-x-auto pb-1">
                      {realMembers.map((member) => (
                        <button
                          key={member.uid}
                          type="button"
                          onClick={() => {
                            playUIClick('tap');
                            setScreen('management');
                          }}
                          className="shrink-0 flex flex-col items-center gap-1 active:scale-95"
                        >
                          <img
                            src={member.avatar}
                            alt={member.name}
                            referrerPolicy="no-referrer"
                            className="w-[54px] h-[54px] rounded-full object-cover border-[1.5px] border-white/65"
                          />
                          <span className="text-[10px] text-white/75 truncate max-w-[56px]">
                            {member.name}
                          </span>
                        </button>
                      ))}

                      {activeFamily && (
                        <button
                          type="button"
                          onClick={() => {
                            playUIClick('tap');
                            setShowInviteSheet(true);
                          }}
                          className="shrink-0 flex flex-col items-center gap-1 active:scale-95"
                        >
                          <div className="w-[54px] h-[54px] rounded-full bg-[#2C2518] border border-dashed border-[#D6B168]/60 flex items-center justify-center text-[#D6B168] text-xl font-bold">
                            +
                          </div>
                          <span className="text-[10px] text-[#D6B168]">Add</span>
                        </button>
                      )}
                    </div>
                  </div>
                </>
              )}

              {/* TASK SUB-TAB (Real Interactive Family Tasks) */}
              {homeSubTab === 'task' && (
                <div className="space-y-3 pt-1">
                  <div className="rounded-xl bg-[#2B2315] border border-[#D4AF5A]/35 p-3.5 flex items-center justify-between">
                    <div>
                      <div className="text-xs text-[#C7B99E]">Your Real Weekly Family Gifting</div>
                      <div className="text-lg font-black text-[#FDE047] tabular-nums">
                        {realCurrentFamilyWeeklyGifting.toLocaleString()} EXP
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setScreen('weekly_reward')}
                      className="px-3 py-1.5 rounded-lg bg-[#F5C451] text-[#3B1803] text-xs font-black"
                    >
                      Weekly Rewards
                    </button>
                  </div>

                  {[
                    {
                      id: 'daily_signin',
                      title: 'Daily Family Check-In',
                      desc: 'Check in to support your real family activity',
                      coins: 5_000,
                      exp: 25_000,
                    },
                    {
                      id: 'room_voice',
                      title: 'Active in Live Voice Room',
                      desc: 'Join any live room with your family tag',
                      coins: 10_000,
                      exp: 50_000,
                    },
                    {
                      id: 'weekly_gift_support',
                      title: 'Weekly Family Gift Support',
                      desc: 'Boost your family weekly gifting milestone',
                      coins: 20_000,
                      exp: 120_000,
                    },
                  ].map((task) => {
                    const key = `${activeFamily?.id || 'none'}_${task.id}`;
                    const done = Boolean(claimedTasks[key]);
                    return (
                      <div
                        key={task.id}
                        className="rounded-xl bg-[#2A2316] border border-white/10 p-3.5 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-white">{task.title}</div>
                          <div className="text-[11px] text-white/60">{task.desc}</div>
                          <div className="mt-1 text-[11px] font-bold text-[#F5C451]">
                            +{task.coins.toLocaleString()} Coins · +{task.exp.toLocaleString()} EXP
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={done}
                          onClick={() =>
                            handleClaimFamilyTask(task.id, task.coins, task.exp, task.title)
                          }
                          className={`px-3.5 py-1.5 rounded-full text-xs font-black shrink-0 ${
                            done
                              ? 'bg-white/10 text-white/45'
                              : 'bg-gradient-to-r from-[#FDE68A] to-[#E5A93B] text-[#3B1803] active:scale-95'
                          }`}
                        >
                          {done ? 'Claimed' : 'Claim'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* TRENDS SUB-TAB (Real Chronological Family Feed) */}
              {homeSubTab === 'trends' && (
                <div className="space-y-2.5 pt-1">
                  {realTrends.length === 0 ? (
                    <div className="rounded-xl bg-[#2A2316] p-6 text-center text-xs text-white/60">
                      No family activity trends yet. Create or join a family and send gifts in live
                      rooms to see real-time family trends!
                    </div>
                  ) : (
                    realTrends.map((log) => (
                      <div
                        key={log.id}
                        className="rounded-xl bg-[#2A2316] border border-white/8 px-3.5 py-2.5 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img
                            src={log.actorAvatar}
                            alt={log.actorName}
                            referrerPolicy="no-referrer"
                            className="w-10 h-10 rounded-full object-cover border border-[#F5C451]/45 shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-white truncate">
                              {log.actorName}
                            </div>
                            <div className="text-[11.5px] text-[#DFD5C2] line-clamp-2">
                              {log.message}
                            </div>
                          </div>
                        </div>
                        <span className="text-[11px] text-[#7D7567] shrink-0">{log.timeLabel}</span>
                      </div>
                    ))
                  )}
                </div>
              )}
              </div>
            </div>
          </>
        )}

        {/* ===================================================================== */}
        {/* SCREEN 2: MANAGEMENT (MATCHES SCREENSHOT 2 — ref2.jpg, 100% REAL MEMBERS) */}
        {/* ===================================================================== */}
        {screen === 'management' && (
          <>
            {/* Top Bar: < | Management | History Clock */}
            <div className="h-[50px] px-3 flex items-center justify-between shrink-0 bg-[#191409]">
              <button
                type="button"
                onClick={handleBackNavigation}
                aria-label="Back"
                className="w-9 h-9 rounded-full flex items-center justify-center text-white active:scale-90"
              >
                <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M15 19L8 12L15 5"
                    stroke="currentColor"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>

              <h2 className="text-[18px] font-bold text-white">Management</h2>

              <button
                type="button"
                onClick={() => {
                  playUIClick('tap');
                  setShowHistoryLogs(true);
                }}
                aria-label="Management History"
                className="w-9 h-9 rounded-full flex items-center justify-center text-white/90 active:scale-90"
              >
                <svg className="w-[22px] h-[22px]" viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" />
                  <path
                    d="M12 7.5V12.2L15.2 14"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </svg>
              </button>
            </div>

            {/* 3-Tab Segmented Capsule: members ≡↓ | apply for | member management */}
            <div className="px-4 pt-2 pb-3 shrink-0">
              <div className="h-[42px] rounded-full bg-[#2E281B] p-1 grid grid-cols-3 items-center">
                <button
                  type="button"
                  onClick={() => {
                    playUIClick('nav');
                    if (mgmtTab === 'members') {
                      setMemberSortDesc((p) => !p);
                    } else {
                      setMgmtTab('members');
                    }
                  }}
                  className={`h-full rounded-full flex items-center justify-center gap-1 text-[13.5px] font-semibold transition-all ${
                    mgmtTab === 'members'
                      ? 'bg-gradient-to-r from-[#F6DF96] to-[#DCBA6A] text-[#352005] shadow'
                      : 'text-[#D3CCBE]'
                  }`}
                >
                  <span>members</span>
                  <span className="text-[11px] font-bold leading-none">
                    {memberSortDesc ? '≡↓' : '≡↑'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    playUIClick('nav');
                    setMgmtTab('apply');
                  }}
                  className={`relative h-full rounded-full flex items-center justify-center text-[13.5px] font-medium transition-all ${
                    mgmtTab === 'apply'
                      ? 'bg-gradient-to-r from-[#F6DF96] to-[#DCBA6A] text-[#352005] font-semibold shadow'
                      : 'text-[#D3CCBE]'
                  }`}
                >
                  <span>apply for</span>
                  {realApplications.length > 0 && (
                    <span className="ml-1 px-1.5 py-[0.5px] rounded-full bg-rose-600 text-white text-[9.5px] font-black">
                      {realApplications.length}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    playUIClick('nav');
                    setMgmtTab('manage');
                  }}
                  className={`h-full rounded-full flex items-center justify-center text-center leading-[1.05] text-[12px] px-1 transition-all ${
                    mgmtTab === 'manage'
                      ? 'bg-gradient-to-r from-[#F6DF96] to-[#DCBA6A] text-[#352005] font-semibold shadow'
                      : 'text-[#D3CCBE]'
                  }`}
                >
                  member management
                </button>
              </div>
            </div>

            {/* Real Members / Applications / Role Management Content */}
            <div className="flex-1 overflow-y-auto px-4 pb-6">
              {mgmtTab === 'members' && (
                <div className="space-y-4 pt-1">
                  {sortedMembers.map((member) => (
                    <button
                      key={member.uid}
                      type="button"
                      onClick={() => {
                        playUIClick('tap');
                        if (onOpenUserProfileHomepage) {
                          onOpenUserProfileHomepage({
                            uid: member.uid,
                            name: member.name,
                            avatar: member.avatar,
                          });
                        }
                      }}
                      className="w-full flex items-center justify-between text-left active:opacity-85"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        {/* Circular Avatar + Ornate Navy-Gold Role Plaque at Bottom (1:1 ref2.jpg) */}
                        <div className="relative w-[56px] h-[58px] shrink-0 flex items-center justify-center">
                          <img
                            src={member.avatar}
                            alt={member.name}
                            referrerPolicy="no-referrer"
                            className="w-[54px] h-[54px] rounded-full object-cover border border-white/25"
                          />
                          <div className="absolute -bottom-0.5 inset-x-0 mx-auto w-[54px] py-[1.5px] rounded-[5px] bg-[#162133] border border-[#D4AF5A] text-[9px] font-semibold text-[#F4E7C5] text-center truncate px-1 shadow">
                            {member.role === 'Family Leader' ? 'Family L...' : member.role}
                          </div>
                        </div>

                        <div className="min-w-0">
                          <div className="text-[15.5px] font-semibold text-white truncate max-w-[190px]">
                            {member.name}
                          </div>
                          <div className="mt-1 flex items-center gap-1.5">
                            <OrangeExpHexIcon />
                            <span className="text-[15px] font-medium text-[#E8E2D5] tabular-nums">
                              {formatRankingScore(member.exp)}
                            </span>
                          </div>
                        </div>
                      </div>

                      <span className="text-[12px] text-[#3F392C] font-medium shrink-0">
                        {member.lastLoginLabel}
                      </span>
                    </button>
                  ))}

                  <div className="pt-3 flex justify-center">
                    <button
                      type="button"
                      onClick={() => setShowInviteSheet(true)}
                      className="px-4 py-2 rounded-full bg-[#2B2417] border border-[#D4AF5A]/50 text-xs font-bold text-[#FDE68A] active:scale-95"
                    >
                      + Invite / Add Real Member
                    </button>
                  </div>
                </div>
              )}

              {mgmtTab === 'apply' && (
                <div className="space-y-3 pt-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-white/65">
                      Real Pending Join Requests ({realApplications.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowInviteSheet(true)}
                      className="text-xs font-bold text-[#F5C451]"
                    >
                      + Add / Simulate Request
                    </button>
                  </div>

                  {realApplications.length === 0 ? (
                    <div className="rounded-2xl bg-[#262014] p-6 text-center text-xs text-white/55">
                      No pending join applications right now.
                    </div>
                  ) : (
                    realApplications.map((app) => (
                      <div
                        key={app.id}
                        className="rounded-xl bg-[#272013] border border-white/10 p-3 flex items-center justify-between gap-2.5"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img
                            src={app.avatar}
                            alt={app.name}
                            className="w-11 h-11 rounded-full object-cover border border-[#F5C451]/45 shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="text-sm font-bold text-white truncate">{app.name}</div>
                            <div className="text-[11px] text-white/60 truncate">
                              ID: {app.uid} · {app.note}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              if (!activeFamily) return;
                              playUIClick('reward');
                              approveRealFamilyApplication(activeFamily.id, app.id, 'Member');
                              setRefreshTick((t) => t + 1);
                              showToast(`Approved ${app.name}`);
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-[#F5C451] text-[#3B1803] text-xs font-black"
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (!activeFamily) return;
                              playUIClick('tap');
                              rejectRealFamilyApplication(activeFamily.id, app.id);
                              setRefreshTick((t) => t + 1);
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-white/10 text-white/75 text-xs font-bold"
                          >
                            Reject
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {mgmtTab === 'manage' && (
                <div className="space-y-3 pt-2">
                  {sortedMembers.map((member) => (
                    <div
                      key={member.uid}
                      className="rounded-xl bg-[#272013] border border-white/10 p-3 flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <img
                          src={member.avatar}
                          alt={member.name}
                          className="w-11 h-11 rounded-full object-cover border border-[#F5C451]/45 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-white truncate">{member.name}</div>
                          <div className="text-[11px] text-[#E5C98B]">
                            {member.role} · EXP {formatRankingScore(member.exp)}
                          </div>
                        </div>
                      </div>

                      {isLeaderOrManager && member.role !== 'Family Leader' ? (
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              if (!activeFamily) return;
                              playUIClick('tap');
                              const nextRole: RealFamilyMemberRoleLabel =
                                member.role === 'Manager' ? 'Member' : 'Manager';
                              updateRealFamilyMemberRole(activeFamily.id, member.uid, nextRole);
                              setRefreshTick((t) => t + 1);
                              showToast(`${member.name} is now ${nextRole}`);
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-[#3C2D14] border border-[#D4AF5A]/50 text-[#FDE68A] text-[11px] font-bold"
                          >
                            {member.role === 'Manager' ? 'Set Member' : 'Set Manager'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (!activeFamily) return;
                              playUIClick('tap');
                              removeRealFamilyMember(activeFamily.id, member.uid);
                              setRefreshTick((t) => t + 1);
                              showToast(`Removed ${member.name}`);
                            }}
                            className="px-2 py-1.5 rounded-lg bg-rose-950/70 border border-rose-500/40 text-rose-200 text-[11px] font-bold"
                          >
                            Remove
                          </button>
                        </div>
                      ) : (
                        <span className="px-2.5 py-1 rounded-md bg-[#162133] border border-[#D4AF5A]/60 text-[10.5px] font-bold text-[#FDE68A]">
                          {member.role}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}

        {/* ===================================================================== */}
        {/* SCREEN 3: FAMILY WEEKLY REWARD (MATCHES SCREENSHOT 3 — ref3.jpg 1:1)   */}
        {/* ===================================================================== */}
        {screen === 'weekly_reward' && (
          <>
            {/* Top Bar over Royal Red-Gold Palace */}
            <div className="h-[48px] px-3 flex items-center justify-between shrink-0 bg-[#2A1109] border-b border-[#5B2714]/50">
              <button
                type="button"
                onClick={handleBackNavigation}
                aria-label="Back"
                className="w-9 h-9 rounded-full flex items-center justify-center text-white active:scale-90"
              >
                <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M15 19L8 12L15 5"
                    stroke="currentColor"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>

              <h2 className="text-[17.5px] font-bold text-white tracking-tight">
                Family Weekly Reward
              </h2>

              <button
                type="button"
                onClick={() => {
                  playUIClick('tap');
                  setShowRulesModal(true);
                }}
                aria-label="Weekly Reward Rules"
                className="w-9 h-9 rounded-full flex items-center justify-center text-white/90 active:scale-90"
              >
                <svg className="w-[21px] h-[21px]" viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="12" r="9.5" stroke="currentColor" strokeWidth="1.9" />
                  <path
                    d="M9.6 9.4C9.6 8.1 10.65 7.2 12.05 7.2C13.4 7.2 14.4 8.05 14.4 9.3C14.4 10.25 13.85 10.8 12.95 11.35C12.25 11.75 12 12.2 12 13V13.4"
                    stroke="currentColor"
                    strokeWidth="1.9"
                    strokeLinecap="round"
                  />
                  <circle cx="12" cy="16.6" r="1.05" fill="currentColor" />
                </svg>
              </button>
            </div>

            {/* Scrollable Weekly Reward & Rankings Body */}
            <div className="flex-1 overflow-y-auto pb-[72px] bg-[#1E1307]">
              {/* Hero Palace Staircase + 3D Trophy "Family Weekly Rewards / Send gifts and win rewards!" */}
              <div className="relative w-full bg-[#241108]">
                <img
                  src="/assets/family_weekly/weekly_header_hero.webp"
                  alt="Family Weekly Rewards"
                  className="w-full h-auto object-cover block"
                />
                <div
                  className="absolute inset-x-0 bottom-0 h-8 pointer-events-none"
                  style={{
                    background: 'linear-gradient(180deg, rgba(30,19,7,0) 0%, #1E1307 100%)',
                  }}
                />
              </div>

              {/* Live Weekly Countdown Row: Countdown [03] Day [08] Hour [51] Minute [50] Second */}
              <div className="px-2 pt-1 pb-3.5 flex items-center justify-center gap-1.5 text-[12.5px] text-[#EDE3D2] flex-wrap">
                <span>Countdown</span>
                <span className="min-w-[29px] h-[30px] px-1 rounded-[5px] bg-[#160D05] border border-[#D4A149] flex items-center justify-center font-bold text-white tabular-nums">
                  {countdown.days}
                </span>
                <span>Day</span>
                <span className="min-w-[29px] h-[30px] px-1 rounded-[5px] bg-[#160D05] border border-[#D4A149] flex items-center justify-center font-bold text-white tabular-nums">
                  {countdown.hours}
                </span>
                <span>Hour</span>
                <span className="min-w-[29px] h-[30px] px-1 rounded-[5px] bg-[#160D05] border border-[#D4A149] flex items-center justify-center font-bold text-white tabular-nums">
                  {countdown.mins}
                </span>
                <span>Minute</span>
                <span className="min-w-[29px] h-[30px] px-1 rounded-[5px] bg-[#160D05] border border-[#D4A149] flex items-center justify-center font-bold text-white tabular-nums">
                  {countdown.secs}
                </span>
                <span>Second</span>
              </div>

              {/* 2-Tab Segmented Switch: Reward | Rankings */}
              <div className="px-10 pb-3">
                <div className="h-[42px] rounded-full bg-[#281508] border border-[#C6923E] p-1 grid grid-cols-2 items-center">
                  <button
                    type="button"
                    onClick={() => {
                      playUIClick('nav');
                      setWeeklySubTab('reward');
                    }}
                    className={`h-full rounded-full text-[15px] font-semibold transition-all ${
                      weeklySubTab === 'reward'
                        ? 'bg-gradient-to-b from-[#FFE875] to-[#E5A938] text-[#3B1E04] shadow'
                        : 'text-[#A68E74]'
                    }`}
                  >
                    Reward
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playUIClick('nav');
                      setWeeklySubTab('rankings');
                    }}
                    className={`h-full rounded-full text-[15px] font-semibold transition-all ${
                      weeklySubTab === 'rankings'
                        ? 'bg-gradient-to-b from-[#FFE875] to-[#E5A938] text-[#3B1E04] shadow'
                        : 'text-[#A68E74]'
                    }`}
                  >
                    Rankings
                  </button>
                </div>
              </div>

              {weeklySubTab === 'reward' ? (
                <div className="px-3.5 space-y-5">
                  {/* Description Text */}
                  <p className="text-center text-[12.5px] leading-snug text-[#8F7D63] px-3">
                    Family members can get rich rewards if they reach different levels of gift
                    giving every week
                  </p>

                  {/* Horizontal Scrollable Milestone Target Pills: 90,000,000 | 195,000,000 | 480,000,000 | 900,000,000 ... */}
                  <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
                    {WEEKLY_GIFTING_MILESTONES.map((m) => {
                      const isSelected = m.id === activeMilestone.id;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => {
                            playUIClick('nav');
                            setSelectedMilestoneId(m.id);
                          }}
                          className={`shrink-0 h-[37px] px-4 rounded-full text-[15px] font-bold tabular-nums transition-all ${
                            isSelected
                              ? 'bg-gradient-to-b from-[#FFE875] to-[#E5A938] text-[#331B04] shadow'
                              : 'bg-[#211408] border border-[#AC813E] text-[#A88E6B]'
                          }`}
                        >
                          {m.targetLabel}
                        </button>
                      );
                    })}
                  </div>

                  {/* Card 1: Reward-Family Leader (1:1 ref3.jpg) */}
                  <div className="mt-4 pt-3 pb-4 px-3 rounded-xl bg-[#3D2816] border border-[#BA8B43]">
                    <CrimsonGoldSectionPlaque title="Reward-Family Leader" />
                    <div className="grid grid-cols-3 gap-2.5">
                      {activeMilestone.leaderRewards.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            playUIClick('tap');
                            setPreviewRewardItem(item);
                          }}
                          className="flex flex-col items-center text-center active:scale-95 transition-transform"
                        >
                          <div className="relative w-full aspect-square rounded-xl bg-[#5D3C20] p-2 flex items-center justify-center overflow-hidden">
                            {item.durationBadge && (
                              <span className="absolute top-0 right-0 px-2 py-[2px] rounded-bl-lg bg-[#9F6920] text-[#FDE8C8] text-[10.5px] font-semibold leading-none">
                                {item.durationBadge}
                              </span>
                            )}
                            <img
                              src={item.image}
                              alt={item.label}
                              className="w-[82%] h-[82%] object-contain rounded-lg"
                            />
                          </div>
                          <span className="mt-2 text-[12px] font-medium text-[#EFE3CE] leading-tight">
                            {item.label}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Card 2: Reward-members (1:1 ref3.jpg) */}
                  <div className="mt-6 pt-3 pb-4 px-3 rounded-xl bg-[#3D2816] border border-[#BA8B43]">
                    <CrimsonGoldSectionPlaque title="Reward-members" />
                    <div className="grid grid-cols-3 gap-2.5">
                      {activeMilestone.memberRewards.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            playUIClick('tap');
                            setPreviewRewardItem(item);
                          }}
                          className="flex flex-col items-center text-center active:scale-95 transition-transform"
                        >
                          <div className="relative w-full aspect-square rounded-xl bg-[#5D3C20] p-2 flex items-center justify-center overflow-hidden">
                            {item.durationBadge && (
                              <span className="absolute top-0 right-0 px-2 py-[2px] rounded-bl-lg bg-[#9F6920] text-[#FDE8C8] text-[10.5px] font-semibold leading-none">
                                {item.durationBadge}
                              </span>
                            )}
                            <img
                              src={item.image}
                              alt={item.label}
                              className="w-[82%] h-[82%] object-contain rounded-lg"
                            />
                          </div>
                          <span className="mt-2 text-[12px] font-medium text-[#EFE3CE] leading-tight">
                            {item.label}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Real User Weekly Milestone Progress & Claim Button */}
                  <div className="rounded-xl bg-[#2B1B0D] border border-[#BA8B43]/55 p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#D9C6A5]">
                        Target: <strong className="text-[#FDE68A]">{activeMilestone.targetLabel}</strong>
                      </span>
                      <span className="text-[#FDE047] font-bold tabular-nums">
                        {Math.min(
                          100,
                          Math.floor(
                            (realCurrentFamilyWeeklyGifting / activeMilestone.targetCoins) * 100
                          )
                        )}
                        %
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-black/45 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#FDE68A] via-[#F59E0B] to-[#EA580C]"
                        style={{
                          width: `${Math.min(
                            100,
                            (realCurrentFamilyWeeklyGifting / activeMilestone.targetCoins) * 100
                          )}%`,
                        }}
                      />
                    </div>
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handleClaimMilestoneReward(activeMilestone)}
                        disabled={
                          Boolean(
                            activeFamily &&
                              claimedMilestones[`${activeFamily.id}_${activeMilestone.id}`]
                          ) || realCurrentFamilyWeeklyGifting < activeMilestone.targetCoins
                        }
                        className={`flex-1 py-2 rounded-xl text-xs font-black transition-all ${
                          activeFamily &&
                          claimedMilestones[`${activeFamily.id}_${activeMilestone.id}`]
                            ? 'bg-white/10 text-white/45'
                            : realCurrentFamilyWeeklyGifting >= activeMilestone.targetCoins
                            ? 'bg-gradient-to-r from-[#FFE875] to-[#E5A938] text-[#331B04] shadow active:scale-95'
                            : 'bg-white/8 text-white/50'
                        }`}
                      >
                        {activeFamily &&
                        claimedMilestones[`${activeFamily.id}_${activeMilestone.id}`]
                          ? 'Weekly Milestone Claimed'
                          : realCurrentFamilyWeeklyGifting >= activeMilestone.targetCoins
                          ? 'Claim Weekly Milestone Coins!'
                          : 'Reach Milestone by Gifting'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowBoostSheet(true)}
                        className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#FDE68A] to-[#D97706] text-[#331B04] text-xs font-black active:scale-95"
                      >
                        + Send Gift
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                /* WEEKLY RANKINGS TAB (100% REAL FAMILIES & REAL USER MEMBER CONTRIBUTIONS) */
                <div className="px-3.5 space-y-4">
                  {/* Real Weekly Top 20 Families */}
                  <div className="rounded-xl bg-[#2B1B0D] border border-[#BA8B43]/55 overflow-hidden">
                    <div className="px-3.5 py-2.5 border-b border-white/10 flex items-center justify-between">
                      <span className="text-xs font-extrabold text-[#FDE68A]">
                        Real Weekly Family Gifting Ranking (Top 20)
                      </span>
                      {!activeFamily && (
                        <button
                          type="button"
                          onClick={() => openCreateOrEditModal('create')}
                          className="text-[11px] font-bold text-[#FFE875] underline"
                        >
                          + Create Family
                        </button>
                      )}
                    </div>

                    {weeklyTop20Families.length === 0 ? (
                      <div className="p-6 text-center space-y-2.5">
                        <div className="text-xs text-white/65">
                          No real families have gifted this week yet. Create your family and send
                          gifts in live rooms to claim Rank #1!
                        </div>
                        <button
                          type="button"
                          onClick={() => openCreateOrEditModal('create')}
                          className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#FFE875] to-[#E5A938] text-[#331B04] text-xs font-black"
                        >
                          + Create My Real Family
                        </button>
                      </div>
                    ) : (
                      <div className="divide-y divide-white/8">
                        {weeklyTop20Families.map((fam) => (
                          <div
                            key={fam.id}
                            className="px-3.5 py-2.5 flex items-center justify-between gap-2"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span
                                className={`w-6 text-center text-sm font-black tabular-nums ${
                                  fam.rank === 1
                                    ? 'text-[#FDE047]'
                                    : fam.rank === 2
                                    ? 'text-slate-200'
                                    : fam.rank === 3
                                    ? 'text-amber-500'
                                    : 'text-white/55'
                                }`}
                              >
                                {fam.rank}
                              </span>
                              <img
                                src={fam.crestImage}
                                alt={fam.name}
                                referrerPolicy="no-referrer"
                                className="w-11 h-11 rounded-xl object-cover border border-[#F5C451]/45 shrink-0"
                              />
                              <div className="min-w-0">
                                <div className="flex items-center gap-1">
                                  <span className="text-xs font-bold text-white truncate">
                                    {fam.name}
                                  </span>
                                  <IndiaFlagIcon />
                                </div>
                                <div className="text-[10.5px] text-[#D8C29D]">
                                  [{fam.tag}] · {fam.members} member{fam.members === 1 ? '' : 's'}
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <OrangeExpHexIcon />
                              <span className="text-xs font-black text-[#FDE68A] tabular-nums">
                                {fam.weeklyExp.toLocaleString()}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Current User's Real Family Member Weekly Gifting Breakdown */}
                  {activeFamily && (
                    <div className="rounded-xl bg-[#2B1B0D] border border-[#BA8B43]/45 overflow-hidden">
                      <div className="px-3.5 py-2.5 border-b border-white/10 text-xs font-extrabold text-[#EFE3CE]">
                        {activeFamily.name} — Real Member Weekly Gifting
                      </div>
                      <div className="divide-y divide-white/8">
                        {sortedMembers.map((m, idx) => (
                          <div
                            key={m.uid}
                            className="px-3.5 py-2.5 flex items-center justify-between"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span className="w-5 text-xs font-bold text-white/60 tabular-nums">
                                {idx + 1}
                              </span>
                              <img
                                src={m.avatar}
                                alt={m.name}
                                referrerPolicy="no-referrer"
                                className="w-9 h-9 rounded-full object-cover border border-white/25"
                              />
                              <div className="min-w-0">
                                <div className="text-xs font-bold text-white truncate">{m.name}</div>
                                <div className="text-[10px] text-[#C8B28E]">{m.role}</div>
                              </div>
                            </div>
                            <span className="text-xs font-extrabold text-[#FDE047] tabular-nums">
                              {m.weeklyGiftCoins.toLocaleString()}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Sticky Bottom Bar (1:1 ref3.jpg): "Current family gifting:<REAL_USER_WEEKLY_GIFTING>" */}
            <button
              type="button"
              onClick={() => setShowBoostSheet(true)}
              className="absolute bottom-0 inset-x-0 z-40 min-h-[58px] h-auto py-2.5 pb-[max(10px,env(safe-area-inset-bottom))] bg-[#4A2C0A] border-t border-[#8B5D27]/60 px-4 flex items-center justify-center shadow-[0_-6px_18px_rgba(0,0,0,0.65)] active:bg-[#57340C]"
            >
              <span className="text-[16.5px] font-medium text-[#F2DFBE] tabular-nums tracking-tight">
                Current family gifting:{realCurrentFamilyWeeklyGifting}
              </span>
            </button>
          </>
        )}

        {/* ================= CREATE / EDIT REAL FAMILY MODAL ================= */}
        {familyFormMode && (
          <div
            className="absolute inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
            onClick={() => setFamilyFormMode(null)}
          >
            <form
              onSubmit={handleSaveFamilyForm}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[356px] rounded-2xl bg-[#22190B] border border-[#F5C451]/60 p-4 space-y-3.5 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-[#FEF08A]">
                  {familyFormMode === 'edit' ? 'Edit Real Family' : 'Create My Real Family'}
                </h3>
                <button
                  type="button"
                  onClick={() => setFamilyFormMode(null)}
                  className="w-7 h-7 rounded-full bg-white/10 text-white text-xs font-bold"
                >
                  ✕
                </button>
              </div>

              <div className="flex items-center gap-3">
                <img
                  src={formCrestUrl || activeProfile.avatar || ASSETS.SHEHZADA_AVATAR}
                  alt="Family Crest"
                  className="w-16 h-16 rounded-xl object-cover border-2 border-[#F5C451]"
                />
                <div className="space-y-1.5">
                  <input
                    ref={crestFileRef}
                    type="file"
                    accept="image/*"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const url = await compressGalleryPhoto(file);
                      setFormCrestUrl(url);
                      e.target.value = '';
                    }}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => crestFileRef.current?.click()}
                    className="px-3 py-1.5 rounded-lg bg-[#F5C451] text-[#3B1803] text-xs font-black"
                  >
                    Upload Family Photo
                  </button>
                  <div className="text-[10px] text-white/55">100% real photo from your device</div>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#E7CFA1] mb-1">
                  Family Name
                </label>
                <input
                  type="text"
                  maxLength={24}
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder={`${activeProfile.nickname || 'My'} Family`}
                  className="w-full h-9 rounded-xl bg-black/45 border border-white/20 px-3 text-xs text-white focus:outline-none focus:border-[#F5C451]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#E7CFA1] mb-1">
                  Family Tag (2–6 chars)
                </label>
                <input
                  type="text"
                  maxLength={6}
                  value={formTag}
                  onChange={(e) => setFormTag(e.target.value.toUpperCase())}
                  placeholder="STAR"
                  className="w-full h-9 rounded-xl bg-black/45 border border-white/20 px-3 text-xs text-white uppercase focus:outline-none focus:border-[#F5C451]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#E7CFA1] mb-1">
                  Family Announcement
                </label>
                <textarea
                  rows={2}
                  maxLength={140}
                  value={formNotice}
                  onChange={(e) => setFormNotice(e.target.value)}
                  placeholder="Join us and win Family Weekly Rewards together!"
                  className="w-full rounded-xl bg-black/45 border border-white/20 p-2.5 text-xs text-white focus:outline-none focus:border-[#F5C451] resize-none"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#FFF3B0] via-[#F5C451] to-[#D97706] text-[#3B1803] text-xs font-black shadow-lg"
              >
                {familyFormMode === 'edit' ? 'Save Family Changes' : 'Create & Join Family'}
              </button>
            </form>
          </div>
        )}

        {/* ================= EDIT / VIEW FAMILY ANNOUNCEMENT MODAL ================= */}
        {(showAnnouncementViewer || isEditingAnnouncement) && activeFamily && (
          <div
            className="absolute inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
            onClick={() => {
              setShowAnnouncementViewer(false);
              setIsEditingAnnouncement(false);
            }}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[340px] rounded-2xl bg-[#272013] border border-[#D4AF5A]/60 p-4 space-y-3"
            >
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-[#FEF08A]">Family announcement</h4>
                <button
                  type="button"
                  onClick={() => {
                    setShowAnnouncementViewer(false);
                    setIsEditingAnnouncement(false);
                  }}
                  className="w-6 h-6 rounded-full bg-white/10 text-xs font-bold"
                >
                  ✕
                </button>
              </div>

              {isEditingAnnouncement ? (
                <>
                  <textarea
                    rows={4}
                    maxLength={180}
                    value={draftAnnouncement}
                    onChange={(e) => setDraftAnnouncement(e.target.value)}
                    className="w-full rounded-xl bg-black/45 border border-white/20 p-3 text-xs text-white focus:outline-none focus:border-[#F5C451] resize-none"
                  />
                  <button
                    type="button"
                    onClick={handleSaveAnnouncementInline}
                    className="w-full py-2 rounded-xl bg-[#F5C451] text-[#3B1803] text-xs font-black"
                  >
                    Save Announcement
                  </button>
                </>
              ) : (
                <>
                  <p className="text-xs leading-relaxed text-[#EDE5D6]">
                    {activeFamily.announcement ||
                      `Welcome to ${activeFamily.name}! Send gifts in live rooms to win Family Weekly Rewards!`}
                  </p>
                  {isLeaderOrManager && (
                    <button
                      type="button"
                      onClick={() => {
                        setDraftAnnouncement(activeFamily.announcement || '');
                        setShowAnnouncementViewer(false);
                        setIsEditingAnnouncement(true);
                      }}
                      className="w-full py-2 rounded-xl bg-white/10 text-xs font-bold text-[#FDE68A]"
                    >
                      Edit Announcement
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        )}

        {/* ================= EDIT FAMILY BIO / MOTTO MODAL (Inside Family EXP Card) ================= */}
        {isEditingMotto && activeFamily && (
          <div
            className="absolute inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
            onClick={() => setIsEditingMotto(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[340px] rounded-2xl bg-[#252459] border border-[#B9C2FF]/60 p-4 space-y-3 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-white">Edit Family Bio</h4>
                <button
                  type="button"
                  onClick={() => setIsEditingMotto(false)}
                  className="w-6 h-6 rounded-full bg-white/10 text-xs font-bold text-white"
                >
                  ✕
                </button>
              </div>
              <textarea
                rows={3}
                maxLength={140}
                value={draftMotto}
                onChange={(e) => setDraftMotto(e.target.value)}
                placeholder={`Welcome to ${activeFamily.name}!`}
                className="w-full rounded-xl bg-black/40 border border-white/25 p-3 text-xs text-white focus:outline-none focus:border-[#A5B4FC] resize-none"
              />
              <button
                type="button"
                onClick={handleSaveMottoInline}
                className="w-full py-2 rounded-xl bg-gradient-to-r from-[#FDE68A] to-[#F59E0B] text-[#3B1803] text-xs font-black shadow"
              >
                Save Family Bio
              </button>
            </div>
          </div>
        )}

        {/* ================= INVITE / ADD REAL MEMBER OR APPLICATION SHEET ================= */}
        {showInviteSheet && activeFamily && (
          <div
            className="absolute inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
            onClick={() => setShowInviteSheet(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[350px] rounded-2xl bg-[#241C0E] border border-[#D4AF5A]/60 p-4 space-y-3"
            >
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-black text-[#FEF08A]">Add Real Member to Family</h4>
                <button
                  type="button"
                  onClick={() => setShowInviteSheet(false)}
                  className="w-6 h-6 rounded-full bg-white/10 text-xs font-bold"
                >
                  ✕
                </button>
              </div>

              <div className="space-y-2">
                <input
                  type="text"
                  value={inviteName}
                  onChange={(e) => setInviteName(e.target.value)}
                  placeholder="Enter real member nickname..."
                  className="w-full h-9 rounded-xl bg-black/45 border border-white/20 px-3 text-xs text-white focus:outline-none focus:border-[#F5C451]"
                />
                <input
                  type="text"
                  value={inviteUid}
                  onChange={(e) => setInviteUid(e.target.value)}
                  placeholder="Member UID (optional)"
                  className="w-full h-9 rounded-xl bg-black/45 border border-white/20 px-3 text-xs text-white focus:outline-none focus:border-[#F5C451]"
                />
                <div className="flex items-center gap-2">
                  {(['Member', 'Manager'] as const).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setInviteRole(r)}
                      className={`flex-1 py-1.5 rounded-lg text-xs font-bold border ${
                        inviteRole === r
                          ? 'bg-[#F5C451] text-[#3B1803] border-[#F5C451]'
                          : 'bg-black/30 text-white/70 border-white/15'
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (!inviteName.trim()) {
                      showToast('Enter member name');
                      return;
                    }
                    playUIClick('reward');
                    const uid = inviteUid.trim() || String(Math.floor(1000000 + Math.random() * 8999999));
                    inviteRealMemberToFamily(activeFamily.id, {
                      uid,
                      name: inviteName.trim(),
                      avatar: activeProfile.avatar || ASSETS.VANSH_AVATAR,
                      role: inviteRole,
                    });
                    setInviteName('');
                    setInviteUid('');
                    setShowInviteSheet(false);
                    setRefreshTick((t) => t + 1);
                    showToast('Real member added to family!');
                  }}
                  className="flex-1 py-2 rounded-xl bg-[#F5C451] text-[#3B1803] text-xs font-black"
                >
                  Add Directly
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!inviteName.trim()) {
                      showToast('Enter applicant name');
                      return;
                    }
                    playUIClick('tap');
                    const uid = inviteUid.trim() || String(Math.floor(1000000 + Math.random() * 8999999));
                    submitRealFamilyApplication(activeFamily.id, {
                      uid,
                      name: inviteName.trim(),
                      avatar: ASSETS.ALONE_PORTRAIT,
                      note: 'Applied to join your family',
                    });
                    setInviteName('');
                    setInviteUid('');
                    setShowInviteSheet(false);
                    setMgmtTab('apply');
                    setRefreshTick((t) => t + 1);
                    showToast('Added to apply for queue');
                  }}
                  className="px-3 py-2 rounded-xl bg-white/10 text-white text-xs font-bold"
                >
                  Add to Apply Queue
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ================= WEEKLY GIFTING BOOST / SEND GIFTS SHEET ================= */}
        {showBoostSheet && (
          <div
            className="absolute inset-0 z-50 bg-black/75 flex flex-col justify-end"
            onClick={() => setShowBoostSheet(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full rounded-t-3xl bg-[#27190B] border-t border-[#D4AF5A]/65 p-4 pb-6 space-y-3.5"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-black text-[#FEF08A]">
                    Increase Current Family Gifting
                  </h4>
                  <p className="text-[11px] text-white/65">
                    Wallet: <strong className="text-[#FDE047]">{userCoins.toLocaleString()}</strong>{' '}
                    Coins · Current gifting:{' '}
                    <strong className="text-white">{realCurrentFamilyWeeklyGifting}</strong>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowBoostSheet(false)}
                  className="w-7 h-7 rounded-full bg-white/10 text-xs font-bold"
                >
                  ✕
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {[50_000, 250_000, 1_000_000].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => handleBoostWeeklyGifting(amt)}
                    className="py-2.5 rounded-xl bg-[#3D2816] border border-[#D4AF5A]/50 flex flex-col items-center gap-0.5 active:scale-95"
                  >
                    <span className="text-xs font-black text-[#FEF08A]">
                      +{formatRankingScore(amt)}
                    </span>
                    <span className="text-[10px] text-white/70 tabular-nums">
                      🪙 {amt.toLocaleString()}
                    </span>
                  </button>
                ))}
              </div>

              {onOpenLiveRoom && (
                <button
                  type="button"
                  onClick={() => {
                    setShowBoostSheet(false);
                    onClose();
                    onOpenLiveRoom();
                  }}
                  className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#FFE875] to-[#E5A938] text-[#331B04] text-xs font-black shadow"
                >
                  Enter Live Voice Room &amp; Send Gifts
                </button>
              )}
            </div>
          </div>
        )}

        {/* ================= MANAGEMENT HISTORY LOGS MODAL ================= */}
        {showHistoryLogs && (
          <div
            className="absolute inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
            onClick={() => setShowHistoryLogs(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[350px] max-h-[70%] rounded-2xl bg-[#241C0E] border border-[#D4AF5A]/60 p-4 flex flex-col gap-3"
            >
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-black text-[#FEF08A]">Management History</h4>
                <button
                  type="button"
                  onClick={() => setShowHistoryLogs(false)}
                  className="w-6 h-6 rounded-full bg-white/10 text-xs font-bold"
                >
                  ✕
                </button>
              </div>
              <div className="flex-1 overflow-y-auto space-y-2">
                {realTrends.length === 0 ? (
                  <div className="text-center text-xs text-white/55 py-6">No logs yet</div>
                ) : (
                  realTrends.map((t) => (
                    <div
                      key={t.id}
                      className="rounded-xl bg-black/30 px-3 py-2 flex items-center justify-between gap-2 text-xs"
                    >
                      <span className="text-[#EDE3D2]">{t.message}</span>
                      <span className="text-[10.5px] text-white/45 shrink-0">{t.timeLabel}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* ================= REWARD TILE PREVIEW MODAL ================= */}
        {previewRewardItem && (
          <div
            className="absolute inset-0 z-50 bg-black/80 flex items-center justify-center p-5"
            onClick={() => setPreviewRewardItem(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[290px] rounded-2xl bg-[#3D2816] border border-[#E5B85B] p-5 flex flex-col items-center text-center space-y-3"
            >
              {previewRewardItem.durationBadge && (
                <span className="px-2.5 py-0.5 rounded-full bg-[#9F6920] text-[#FDE8C8] text-xs font-bold">
                  Validity {previewRewardItem.durationBadge}
                </span>
              )}
              <img
                src={previewRewardItem.image}
                alt={previewRewardItem.label}
                className="w-28 h-28 object-contain"
              />
              <div className="text-sm font-extrabold text-[#FEF08A]">{previewRewardItem.label}</div>
              <p className="text-[11px] text-[#E6D6BA]">
                Issued automatically when your real weekly family gifting reaches{' '}
                {activeMilestone.targetLabel}.
              </p>
              <button
                type="button"
                onClick={() => setPreviewRewardItem(null)}
                className="w-full py-2 rounded-xl bg-gradient-to-b from-[#FFE875] to-[#E5A938] text-[#331B04] text-xs font-black"
              >
                OK
              </button>
            </div>
          </div>
        )}

        {/* ================= RULES MODAL (?) ================= */}
        {showRulesModal && (
          <div
            className="absolute inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
            onClick={() => setShowRulesModal(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[340px] rounded-2xl bg-[#271B0C] border border-[#D4AF5A]/65 p-4 space-y-2.5 text-xs text-[#E7CFA1]"
            >
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-black text-[#FEF08A]">Family Weekly Reward Rules</h4>
                <button
                  type="button"
                  onClick={() => setShowRulesModal(false)}
                  className="w-6 h-6 rounded-full bg-white/10 text-white text-xs font-bold"
                >
                  ✕
                </button>
              </div>
              <p>
                1. Every gift sent in live voice rooms or contributed by real members of your family
                counts 1:1 toward your weekly Current family gifting total.
              </p>
              <p>
                2. Reach weekly milestones (90,000,000 up to 1,282,500,000) before Monday 00:00
                (UTC+5:30) to unlock Family Leader &amp; Member Coin pools, Senior Leader Medal, and
                CAR-FAMILY3 mounts.
              </p>
              <p>
                3. All family members, stars (Charm, Wealth, Active), and EXP totals strictly
                reflect real user accounts and real activity.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
