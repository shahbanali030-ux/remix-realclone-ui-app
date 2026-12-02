import { ASSETS, type RoomItem } from './mockData';
import type { UserProfileData } from '../components/AuthLoginFlow';
import { recordCloudRocketLaunchEvent, type CloudGiftEventDoc } from '../lib/firebase';

export type RocketLevelNumber = 1 | 2 | 3 | 4 | 5;

export type RocketRewardRoleTab = 'top1' | 'top2' | 'top3' | 'owner' | 'launcher';

export interface RocketRewardCardItem {
  id: string;
  kind: 'coins' | 'frame' | 'car' | 'exp' | 'medal';
  imageUrl: string;
  line1: string;
  line2: string;
  durationBadge?: string;
  hasPreviewPlay?: boolean;
  coinAmount?: number;
  expMillions?: number;
}

export interface RocketLevelConfig {
  level: RocketLevelNumber;
  name: string;
  fromLabel: string;
  toLabel: string;
  targetXp: number;
  targetXpShort: string;
  thumbnailUrl: string;
  sizeScale: number;
  durationLabel: string;
  rewardsByRole: Record<RocketRewardRoleTab, RocketRewardCardItem[]>;
}

export interface RoomRocketContributor {
  uid: string;
  name: string;
  avatar: string;
  vipLevel: number;
  xpContributed: number;
  updatedAt: number;
}

export interface RocketWinnerRecord {
  role: RocketRewardRoleTab;
  roleLabel: string;
  uid: string | null;
  name: string | null;
  avatar: string | null;
  rewardTitle: string;
  rewardIconUrl: string;
  launchedAt: number;
}

export interface RoomRocketCycleState {
  roomId: string;
  cycleId: string;
  activeLevel: RocketLevelNumber;
  currentLevelXp: number;
  totalCycleXp: number;
  dailyExpRewardProgress: number; // Out of 1,500,000,000 (1500M)
  launchedLevels: RocketLevelNumber[];
  contributors: Record<string, RoomRocketContributor>;
  winnersByLevel: Partial<Record<RocketLevelNumber, RocketWinnerRecord[]>>;
  updatedAt: number;
}

export interface Rocket2AmCycleInfo {
  cycleId: string;
  cycleStartMs: number;
  cycleEndMs: number;
  remainingMs: number;
  days: string;
  hours: string;
  minutes: string;
  seconds: string;
}

const ROOM_ROCKET_STORAGE_KEY = 'waki_real_room_rocket_2am_v1';
export const DAILY_ROOM_EXP_CAP = 1_500_000_000; // 1500M

const pad2 = (n: number): string => String(Math.max(0, Math.floor(n))).padStart(2, '0');

/**
 * Computes the current 2:00 AM -> 2:00 AM daily Rocket cycle.
 * Every night at 02:00:00 local time, `cycleId` rolls over automatically so every room's
 * Rocket restarts from Rocket 1 (0 XP) regardless of its previous level or XP.
 */
export function getRocket2AmCycleInfo(now: Date = new Date()): Rocket2AmCycleInfo {
  const today2Am = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    2,
    0,
    0,
    0
  );

  let cycleStart: Date;
  let cycleEnd: Date;

  if (now.getTime() < today2Am.getTime()) {
    // Between 00:00:00 and 01:59:59.999 -> belongs to previous night's 02:00 AM cycle, resets at today's 02:00 AM
    cycleStart = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() - 1,
      2,
      0,
      0,
      0
    );
    cycleEnd = today2Am;
  } else {
    // At or after 02:00:00 AM -> new cycle started at today's 02:00 AM, resets tomorrow at 02:00 AM
    cycleStart = today2Am;
    cycleEnd = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + 1,
      2,
      0,
      0,
      0
    );
  }

  const cycleId = `${cycleStart.getFullYear()}-${pad2(cycleStart.getMonth() + 1)}-${pad2(
    cycleStart.getDate()
  )}_02AM`;

  const remainingMs = Math.max(0, cycleEnd.getTime() - now.getTime());
  const totalSec = Math.floor(remainingMs / 1000);
  const daysNum = Math.floor(totalSec / 86400);
  const hoursNum = Math.floor((totalSec % 86400) / 3600);
  const minutesNum = Math.floor((totalSec % 3600) / 60);
  const secondsNum = totalSec % 60;

  return {
    cycleId,
    cycleStartMs: cycleStart.getTime(),
    cycleEndMs: cycleEnd.getTime(),
    remainingMs,
    days: pad2(daysNum),
    hours: pad2(hoursNum),
    minutes: pad2(minutesNum),
    seconds: pad2(secondsNum),
  };
}

function buildRoleRewardsForLevel(
  level: RocketLevelNumber,
  durationBadge: string,
  topCoinsLabel: string,
  topCoinsAmount: number,
  ownerCoinsLabel: string,
  ownerCoinsAmount: number,
  launcherCoinsLabel: string,
  launcherCoinsAmount: number,
  expTop1M: number,
  expTop2M: number,
  expTop3M: number,
  expOwnerM: number
): Record<RocketRewardRoleTab, RocketRewardCardItem[]> {
  const fmtExp = (m: number) => (Number.isInteger(m) ? `x${m}M` : `x${m.toFixed(1)}M`);

  return {
    top1: [
      {
        id: `lv${level}-top1-coins`,
        kind: 'coins',
        imageUrl: '/assets/room_rocket/rew_coin_star.webp',
        line1: 'coins',
        line2: topCoinsLabel,
        coinAmount: topCoinsAmount,
      },
      {
        id: `lv${level}-top1-frame`,
        kind: 'frame',
        imageUrl: '/assets/room_rocket/rew_rocket_frame.webp',
        line1: 'Profile photo frame',
        line2: `Rocket Lv.${level}`,
        durationBadge,
        hasPreviewPlay: true,
      },
      {
        id: `lv${level}-top1-car`,
        kind: 'car',
        imageUrl: '/assets/room_rocket/rew_gran_torino.webp',
        line1: 'car',
        line2: 'Gran Torino',
        durationBadge,
        hasPreviewPlay: true,
      },
      {
        id: `lv${level}-top1-exp`,
        kind: 'exp',
        imageUrl: '/assets/room_rocket/rew_exp_card.webp',
        line1: 'EXP',
        line2: fmtExp(expTop1M),
        expMillions: expTop1M,
      },
      {
        id: `lv${level}-top1-medal`,
        kind: 'medal',
        imageUrl: '/assets/room_rocket/rew_honor_medal.webp',
        line1: 'Medal of Honor',
        line2: `Rocket Lv.${level}`,
        durationBadge,
        hasPreviewPlay: true,
      },
    ],
    top2: [
      {
        id: `lv${level}-top2-coins`,
        kind: 'coins',
        imageUrl: '/assets/room_rocket/rew_coin_star.webp',
        line1: 'coins',
        line2: topCoinsLabel,
        coinAmount: topCoinsAmount,
      },
      {
        id: `lv${level}-top2-exp`,
        kind: 'exp',
        imageUrl: '/assets/room_rocket/rew_exp_card.webp',
        line1: 'EXP',
        line2: fmtExp(expTop2M),
        expMillions: expTop2M,
      },
      {
        id: `lv${level}-top2-frame`,
        kind: 'frame',
        imageUrl: '/assets/room_rocket/rew_rocket_frame.webp',
        line1: 'photo frame',
        line2: `Rocket Lv.${level}`,
        durationBadge,
        hasPreviewPlay: true,
      },
      {
        id: `lv${level}-top2-car`,
        kind: 'car',
        imageUrl: '/assets/room_rocket/rew_gran_torino.webp',
        line1: 'car',
        line2: 'Gran Torino',
        durationBadge,
        hasPreviewPlay: true,
      },
      {
        id: `lv${level}-top2-medal`,
        kind: 'medal',
        imageUrl: '/assets/room_rocket/rew_honor_medal.webp',
        line1: 'Honor Medal',
        line2: `Rocket Lv.${level}`,
        durationBadge,
        hasPreviewPlay: true,
      },
    ],
    top3: [
      {
        id: `lv${level}-top3-coins`,
        kind: 'coins',
        imageUrl: '/assets/room_rocket/rew_coin_star.webp',
        line1: 'coins',
        line2: topCoinsLabel,
        coinAmount: topCoinsAmount,
      },
      {
        id: `lv${level}-top3-exp`,
        kind: 'exp',
        imageUrl: '/assets/room_rocket/rew_exp_card.webp',
        line1: 'EXP',
        line2: fmtExp(expTop3M),
        expMillions: expTop3M,
      },
      {
        id: `lv${level}-top3-frame`,
        kind: 'frame',
        imageUrl: '/assets/room_rocket/rew_rocket_frame.webp',
        line1: 'Profile photo frame',
        line2: `Rocket Lv.${level}`,
        durationBadge,
        hasPreviewPlay: true,
      },
      {
        id: `lv${level}-top3-car`,
        kind: 'car',
        imageUrl: '/assets/room_rocket/rew_gran_torino.webp',
        line1: 'car',
        line2: 'Gran Torino',
        durationBadge,
        hasPreviewPlay: true,
      },
      {
        id: `lv${level}-top3-medal`,
        kind: 'medal',
        imageUrl: '/assets/room_rocket/rew_honor_medal.webp',
        line1: 'Medal of Honor',
        line2: `Rocket Lv.${level}`,
        durationBadge,
        hasPreviewPlay: true,
      },
    ],
    owner: [
      {
        id: `lv${level}-owner-coins`,
        kind: 'coins',
        imageUrl: '/assets/room_rocket/rew_coin_star.webp',
        line1: 'coins',
        line2: ownerCoinsLabel,
        coinAmount: ownerCoinsAmount,
      },
      {
        id: `lv${level}-owner-exp`,
        kind: 'exp',
        imageUrl: '/assets/room_rocket/rew_exp_card.webp',
        line1: 'EXP',
        line2: fmtExp(expOwnerM),
        expMillions: expOwnerM,
      },
      {
        id: `lv${level}-owner-frame`,
        kind: 'frame',
        imageUrl: '/assets/room_rocket/rew_rocket_frame.webp',
        line1: 'Profile photo frame',
        line2: `Rocket Lv.${level}`,
        durationBadge,
        hasPreviewPlay: true,
      },
      {
        id: `lv${level}-owner-medal`,
        kind: 'medal',
        imageUrl: '/assets/room_rocket/rew_honor_medal.webp',
        line1: 'Medal of Honor',
        line2: `Rocket Lv.${level}`,
        durationBadge,
        hasPreviewPlay: true,
      },
    ],
    launcher: [
      {
        id: `lv${level}-launcher-coins`,
        kind: 'coins',
        imageUrl: '/assets/room_rocket/rew_coin_star.webp',
        line1: 'coins',
        line2: launcherCoinsLabel,
        coinAmount: launcherCoinsAmount,
      },
      {
        id: `lv${level}-launcher-exp`,
        kind: 'exp',
        imageUrl: '/assets/room_rocket/rew_exp_card.webp',
        line1: 'EXP',
        line2: fmtExp(expTop2M),
        expMillions: expTop2M,
      },
      {
        id: `lv${level}-launcher-car`,
        kind: 'car',
        imageUrl: '/assets/room_rocket/rew_gran_torino.webp',
        line1: 'car',
        line2: 'Gran Torino',
        durationBadge,
        hasPreviewPlay: true,
      },
      {
        id: `lv${level}-launcher-medal`,
        kind: 'medal',
        imageUrl: '/assets/room_rocket/rew_honor_medal.webp',
        line1: 'Medal of Honor',
        line2: `Rocket Lv.${level}`,
        durationBadge,
        hasPreviewPlay: true,
      },
    ],
  };
}

export const ROCKET_LEVEL_CONFIGS: RocketLevelConfig[] = [
  {
    level: 1,
    name: 'Rocket Lv.1',
    fromLabel: 'Lv0',
    toLabel: 'Lv1',
    targetXp: 15_000_000,
    targetXpShort: '15M',
    thumbnailUrl: '/assets/room_rocket/thumb_rocket_1.webp',
    sizeScale: 0.78,
    durationLabel: '1d',
    rewardsByRole: buildRoleRewardsForLevel(
      1,
      '1d',
      'x75K',
      75_000,
      'x45K',
      45_000,
      'x60K',
      60_000,
      18.7,
      11.2,
      7.5,
      15
    ),
  },
  {
    level: 2,
    name: 'Rocket Lv.2',
    fromLabel: 'Lv1',
    toLabel: 'Lv2',
    targetXp: 45_000_000,
    targetXpShort: '45M',
    thumbnailUrl: '/assets/room_rocket/thumb_rocket_2.webp',
    sizeScale: 0.89,
    durationLabel: '2d',
    rewardsByRole: buildRoleRewardsForLevel(
      2,
      '2d',
      'x225K',
      225_000,
      'x135K',
      135_000,
      'x180K',
      180_000,
      56.2,
      33.7,
      22.5,
      45
    ),
  },
  {
    level: 3,
    name: 'Rocket Lv.3',
    fromLabel: 'Lv2',
    toLabel: 'Lv3',
    targetXp: 120_000_000,
    targetXpShort: '120M',
    thumbnailUrl: '/assets/room_rocket/thumb_rocket_3.webp',
    sizeScale: 1.0,
    durationLabel: '3d',
    rewardsByRole: buildRoleRewardsForLevel(
      3,
      '3d',
      'x600K',
      600_000,
      'x360K',
      360_000,
      'x480K',
      480_000,
      150,
      90,
      60,
      120
    ),
  },
  {
    level: 4,
    name: 'Rocket Lv.4',
    fromLabel: 'Lv3',
    toLabel: 'Lv4',
    targetXp: 300_000_000,
    targetXpShort: '300M',
    thumbnailUrl: '/assets/room_rocket/thumb_rocket_4.webp',
    sizeScale: 1.12,
    durationLabel: '5d',
    rewardsByRole: buildRoleRewardsForLevel(
      4,
      '5d',
      'x1.5M',
      1_500_000,
      'x900K',
      900_000,
      'x1.2M',
      1_200_000,
      375,
      225,
      150,
      300
    ),
  },
  {
    level: 5,
    name: 'Rocket Lv.5',
    fromLabel: 'Lv4',
    toLabel: 'Lv5',
    targetXp: 600_000_000,
    targetXpShort: '600M',
    thumbnailUrl: '/assets/room_rocket/thumb_rocket_5.webp',
    sizeScale: 1.25,
    durationLabel: '7d',
    rewardsByRole: buildRoleRewardsForLevel(
      5,
      '7d',
      'x3M',
      3_000_000,
      'x1.8M',
      1_800_000,
      'x2.4M',
      2_400_000,
      750,
      450,
      300,
      600
    ),
  },
];

export function getRocketConfigByLevel(level: RocketLevelNumber): RocketLevelConfig {
  return ROCKET_LEVEL_CONFIGS.find((c) => c.level === level) || ROCKET_LEVEL_CONFIGS[0];
}

export function formatRocketXpValue(xp: number): string {
  const safe = Math.max(0, Math.floor(xp));
  if (safe === 0) return '0';
  if (safe >= 1_000_000) {
    const millions = safe / 1_000_000;
    return Number.isInteger(millions)
      ? `${millions}M`
      : `${millions.toFixed(millions >= 10 ? 1 : 2).replace(/\.?0+$/, '')}M`;
  }
  if (safe >= 1_000) {
    const thousands = safe / 1_000;
    return Number.isInteger(thousands)
      ? `${thousands}K`
      : `${thousands.toFixed(1).replace(/\.0$/, '')}K`;
  }
  return safe.toLocaleString();
}

export function formatDailyRoomExpProgress(expRaw: number): string {
  const safe = Math.max(0, Math.min(DAILY_ROOM_EXP_CAP, Math.floor(expRaw)));
  if (safe === 0) return '0';
  const m = safe / 1_000_000;
  if (m >= 1) {
    return `${m.toFixed(m >= 10 ? 1 : 2).replace(/\.?0+$/, '')}M`;
  }
  if (safe >= 1_000) {
    return `${(safe / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  }
  return String(safe);
}

type StoredRocketMap = Record<string, RoomRocketCycleState>;

function createFreshRoomRocketState(roomId: string, cycleId: string): RoomRocketCycleState {
  return {
    roomId,
    cycleId,
    activeLevel: 1,
    currentLevelXp: 0,
    totalCycleXp: 0,
    dailyExpRewardProgress: 0,
    launchedLevels: [],
    contributors: {},
    winnersByLevel: {},
    updatedAt: Date.now(),
  };
}

let memoryRocketStates: StoredRocketMap | null = null;

function compactAvatarForStorage(url: string | null | undefined): string {
  if (!url) return '';
  return url.startsWith('data:') && url.length > 2048 ? ASSETS.BOY_CHIN_AVATAR : url;
}

function buildCompactRocketStorageCopy(map: StoredRocketMap): StoredRocketMap {
  const compact: StoredRocketMap = {};
  for (const [roomId, st] of Object.entries(map)) {
    const compactContribs: Record<string, RoomRocketContributor> = {};
    for (const [uid, c] of Object.entries(st.contributors || {})) {
      compactContribs[uid] = {
        ...c,
        avatar: compactAvatarForStorage(c.avatar) || ASSETS.BOY_CHIN_AVATAR,
      };
    }
    const compactWinners: Partial<Record<RocketLevelNumber, RocketWinnerRecord[]>> = {};
    for (const [lvKey, list] of Object.entries(st.winnersByLevel || {})) {
      const lv = Number(lvKey) as RocketLevelNumber;
      if (Array.isArray(list)) {
        compactWinners[lv] = list.map((w) => ({
          ...w,
          avatar: w.avatar ? compactAvatarForStorage(w.avatar) : null,
        }));
      }
    }
    compact[roomId] = {
      ...st,
      contributors: compactContribs,
      winnersByLevel: compactWinners,
    };
  }
  return compact;
}

function loadAllRocketStates(): StoredRocketMap {
  if (memoryRocketStates) {
    return memoryRocketStates;
  }
  try {
    const raw = localStorage.getItem(ROOM_ROCKET_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        memoryRocketStates = parsed as StoredRocketMap;
        return memoryRocketStates;
      }
    }
  } catch {
    // ignore storage errors
  }
  memoryRocketStates = {};
  return memoryRocketStates;
}

let rocketEventQueued = false;
function emitRoomRocketUpdated() {
  if (typeof window === 'undefined' || rocketEventQueued) return;
  rocketEventQueued = true;
  queueMicrotask(() => {
    rocketEventQueued = false;
    window.dispatchEvent(new CustomEvent('waki-room-rocket-updated'));
  });
}

function saveAllRocketStates(map: StoredRocketMap, emit = true) {
  memoryRocketStates = map;
  try {
    localStorage.setItem(ROOM_ROCKET_STORAGE_KEY, JSON.stringify(map));
  } catch {
    try {
      localStorage.setItem(
        ROOM_ROCKET_STORAGE_KEY,
        JSON.stringify(buildCompactRocketStorageCopy(map))
      );
    } catch {
      // In-memory state remains 100% authoritative even if browser storage is full
    }
  }
  if (emit) {
    emitRoomRocketUpdated();
  }
}

/**
 * Loads the real Rocket state for `roomId`, automatically resetting to Rocket 1 & 0 XP
 * if the clock has crossed 2:00 AM into a new daily cycle.
 */
export function getRoomRocketState(
  roomId: string,
  now: Date = new Date()
): { state: RoomRocketCycleState; didResetFor2Am: boolean } {
  const cycleInfo = getRocket2AmCycleInfo(now);
  const all = loadAllRocketStates();
  const existing = all[roomId];

  if (!existing || existing.cycleId !== cycleInfo.cycleId) {
    const hadPreviousProgress = Boolean(
      existing && (existing.totalCycleXp > 0 || existing.activeLevel > 1)
    );
    const fresh = createFreshRoomRocketState(roomId, cycleInfo.cycleId);
    all[roomId] = fresh;
    saveAllRocketStates(all, hadPreviousProgress);
    return { state: fresh, didResetFor2Am: hadPreviousProgress };
  }

  return { state: existing, didResetFor2Am: false };
}

export function getRoomRocketActivePercent(state: RoomRocketCycleState): number {
  const cfg = getRocketConfigByLevel(state.activeLevel);
  if (cfg.targetXp <= 0) return 0;
  const pct = Math.floor((state.currentLevelXp / cfg.targetXp) * 100);
  return Math.max(0, Math.min(99, state.currentLevelXp > 0 && pct === 0 ? 1 : pct));
}

export function getRoomRocketLevelProgress(
  state: RoomRocketCycleState,
  viewLevel: RocketLevelNumber
): {
  currentXp: number;
  targetXp: number;
  percent: number;
  isLaunched: boolean;
  isCurrentActive: boolean;
} {
  const cfg = getRocketConfigByLevel(viewLevel);
  const isLaunched = state.launchedLevels.includes(viewLevel);
  if (viewLevel < state.activeLevel) {
    return {
      currentXp: cfg.targetXp,
      targetXp: cfg.targetXp,
      percent: 100,
      isLaunched: true,
      isCurrentActive: false,
    };
  }
  if (viewLevel === state.activeLevel) {
    const clamped = Math.min(cfg.targetXp, state.currentLevelXp);
    const pct = cfg.targetXp > 0 ? Math.min(100, (clamped / cfg.targetXp) * 100) : 0;
    return {
      currentXp: clamped,
      targetXp: cfg.targetXp,
      percent: pct,
      isLaunched,
      isCurrentActive: true,
    };
  }
  return {
    currentXp: 0,
    targetXp: cfg.targetXp,
    percent: 0,
    isLaunched: false,
    isCurrentActive: false,
  };
}

export function getSortedRoomRocketContributors(
  state: RoomRocketCycleState
): RoomRocketContributor[] {
  return Object.values(state.contributors)
    .filter((c) => c.xpContributed > 0)
    .sort((a, b) => b.xpContributed - a.xpContributed || b.updatedAt - a.updatedAt);
}

/**
 * Records real room gifting toward the room's Rocket in the active 2:00 AM cycle.
 * Returns any newly launched Rocket levels and real coin rewards earned by the current user!
 */
export function recordRealRoomRocketGift(params: {
  room: Pick<RoomItem, 'id' | 'title' | 'hostName' | 'hostAvatar'>;
  senderProfile: UserProfileData;
  coinsSpent: number;
  now?: Date;
}): {
  state: RoomRocketCycleState;
  launchedLevels: RocketLevelNumber[];
  userRewardCoinsEarned: number;
} {
  const xpAdded = Math.max(0, Math.round(params.coinsSpent));
  const now = params.now || new Date();
  const { state: baseState } = getRoomRocketState(params.room.id, now);
  if (xpAdded <= 0) {
    return { state: baseState, launchedLevels: [], userRewardCoinsEarned: 0 };
  }

  const all = loadAllRocketStates();
  const state: RoomRocketCycleState = {
    ...baseState,
    launchedLevels: [...baseState.launchedLevels],
    contributors: { ...baseState.contributors },
    winnersByLevel: { ...baseState.winnersByLevel },
  };

  const senderUid = params.senderProfile.uid || '10176759';
  const senderName = params.senderProfile.nickname || 'User';
  const senderAvatar = params.senderProfile.avatar || ASSETS.SHEHZADA_AVATAR;
  const senderVip = Number(params.senderProfile.vipLevel || 1) || 1;

  const existingContrib = state.contributors[senderUid];
  state.contributors[senderUid] = {
    uid: senderUid,
    name: senderName,
    avatar: senderAvatar,
    vipLevel: senderVip,
    xpContributed: (existingContrib?.xpContributed || 0) + xpAdded,
    updatedAt: now.getTime(),
  };

  state.totalCycleXp += xpAdded;
  state.currentLevelXp += xpAdded;
  // Real gift EXP progress in this room today (1.25x EXP ratio, capped at 1500M)
  state.dailyExpRewardProgress = Math.min(
    DAILY_ROOM_EXP_CAP,
    state.dailyExpRewardProgress + Math.round(xpAdded * 1.25)
  );

  const launchedLevels: RocketLevelNumber[] = [];
  let userRewardCoinsEarned = 0;

  while (true) {
    const activeCfg = getRocketConfigByLevel(state.activeLevel);
    if (state.currentLevelXp < activeCfg.targetXp) {
      break;
    }

    const launchedLv = state.activeLevel;
    state.currentLevelXp -= activeCfg.targetXp;
    if (!state.launchedLevels.includes(launchedLv)) {
      state.launchedLevels.push(launchedLv);
    }
    launchedLevels.push(launchedLv);

    const sortedContribs = getSortedRoomRocketContributors(state);
    const top1User = sortedContribs[0] || null;
    const top2User = sortedContribs[1] || null;
    const top3User = sortedContribs[2] || null;

    const ownerName = params.room.hostName || senderName;
    const ownerAvatar = params.room.hostAvatar || senderAvatar;
    const isSelfOwner = ownerName === senderName;

    const levelWinners: RocketWinnerRecord[] = [
      {
        role: 'top1',
        roleLabel: 'TOP 1',
        uid: top1User?.uid || null,
        name: top1User?.name || null,
        avatar: top1User?.avatar || null,
        rewardTitle: `coins ${activeCfg.rewardsByRole.top1[0].line2} + Rocket Lv.${launchedLv}`,
        rewardIconUrl: '/assets/room_rocket/rew_honor_medal.webp',
        launchedAt: now.getTime(),
      },
      {
        role: 'top2',
        roleLabel: 'TOP 2',
        uid: top2User?.uid || null,
        name: top2User?.name || null,
        avatar: top2User?.avatar || null,
        rewardTitle: `coins ${activeCfg.rewardsByRole.top2[0].line2} + EXP ${activeCfg.rewardsByRole.top2[1].line2}`,
        rewardIconUrl: '/assets/room_rocket/rew_rocket_frame.webp',
        launchedAt: now.getTime(),
      },
      {
        role: 'top3',
        roleLabel: 'TOP 3',
        uid: top3User?.uid || null,
        name: top3User?.name || null,
        avatar: top3User?.avatar || null,
        rewardTitle: `coins ${activeCfg.rewardsByRole.top3[0].line2} + EXP ${activeCfg.rewardsByRole.top3[1].line2}`,
        rewardIconUrl: '/assets/room_rocket/rew_gran_torino.webp',
        launchedAt: now.getTime(),
      },
      {
        role: 'owner',
        roleLabel: 'Room owner',
        uid: isSelfOwner ? senderUid : `owner_${params.room.id}`,
        name: ownerName,
        avatar: ownerAvatar,
        rewardTitle: `coins ${activeCfg.rewardsByRole.owner[0].line2} + EXP ${activeCfg.rewardsByRole.owner[1].line2}`,
        rewardIconUrl: '/assets/room_rocket/rew_coin_star.webp',
        launchedAt: now.getTime(),
      },
      {
        role: 'launcher',
        roleLabel: 'Launcher',
        uid: senderUid,
        name: senderName,
        avatar: senderAvatar,
        rewardTitle: `coins ${activeCfg.rewardsByRole.launcher[0].line2} + Gran Torino`,
        rewardIconUrl: '/assets/room_rocket/rew_gran_torino.webp',
        launchedAt: now.getTime(),
      },
    ];

    state.winnersByLevel[launchedLv] = levelWinners;

    // Credit real coins earned by the current user from launching / ranking on this Rocket!
    if (top1User?.uid === senderUid) {
      userRewardCoinsEarned += activeCfg.rewardsByRole.top1[0].coinAmount || 0;
    } else if (top2User?.uid === senderUid) {
      userRewardCoinsEarned += activeCfg.rewardsByRole.top2[0].coinAmount || 0;
    } else if (top3User?.uid === senderUid) {
      userRewardCoinsEarned += activeCfg.rewardsByRole.top3[0].coinAmount || 0;
    }
    // Launcher bonus
    userRewardCoinsEarned += activeCfg.rewardsByRole.launcher[0].coinAmount || 0;
    if (isSelfOwner) {
      userRewardCoinsEarned += activeCfg.rewardsByRole.owner[0].coinAmount || 0;
    }

    const bonusExpRaw = Math.round(
      (activeCfg.rewardsByRole.top1[3]?.expMillions || 18.7) * 1_000_000
    );
    state.dailyExpRewardProgress = Math.min(
      DAILY_ROOM_EXP_CAP,
      state.dailyExpRewardProgress + bonusExpRaw
    );

    if (state.activeLevel < 5) {
      state.activeLevel = (state.activeLevel + 1) as RocketLevelNumber;
    } else {
      // At Lv.5 flagship, allow repeated Lv.5 launches within the 2:00 AM cycle cleanly via modulo
      state.activeLevel = 5;
      if (activeCfg.targetXp > 0 && state.currentLevelXp >= activeCfg.targetXp) {
        state.currentLevelXp = state.currentLevelXp % activeCfg.targetXp;
      }
      break;
    }
  }

  state.updatedAt = now.getTime();
  all[params.room.id] = state;
  saveAllRocketStates(all, true);

  return {
    state,
    launchedLevels,
    userRewardCoinsEarned,
  };
}

/**
 * Reconciles real Cloud Firestore `giftEvents` within the active 2:00 AM cycle into
 * per-room Rocket states using idempotent `Math.max` per contributor (zero double-counting).
 * Ensures Preview, Public Live, page refreshes, and multi-device viewers all reflect the
 * exact same real Rocket level, real XP progress, real contributors, and real Winners!
 */
export function reconcileCloudGiftsToRoomRockets(
  cloudGifts: CloudGiftEventDoc[],
  cloudRooms: { roomId: string; title?: string; hostName?: string; hostAvatar?: string }[] = [],
  isInitialBootSync = false
): void {
  if (!Array.isArray(cloudGifts) || cloudGifts.length === 0) return;

  const now = new Date();
  const cycleInfo = getRocket2AmCycleInfo(now);

  interface CloudRoomRocketAgg {
    roomId: string;
    roomTitle: string;
    hostName: string;
    hostAvatar: string;
    contributors: Record<string, RoomRocketContributor>;
    latestSender: RoomRocketContributor | null;
  }

  const roomAggMap: Record<string, CloudRoomRocketAgg> = {};

  for (const g of cloudGifts) {
    if (!g || !g.roomId || !g.senderAppUid || g.coinsSpent <= 0) continue;
    if (g.giftId && g.giftId.startsWith('rocket-launch-')) continue;

    const ts = Number(g.createdAtMs || 0);
    if (ts < cycleInfo.cycleStartMs || ts > cycleInfo.cycleEndMs + 60_000) continue;

    const xpAmt = Math.max(1, Math.round(g.coinsSpent));
    const roomMeta = cloudRooms.find((cr) => cr.roomId === g.roomId);

    let agg = roomAggMap[g.roomId];
    if (!agg) {
      agg = {
        roomId: g.roomId,
        roomTitle: roomMeta?.title || `${g.recipientName || 'Live'}'s Room`,
        hostName: roomMeta?.hostName || g.recipientName || 'Host',
        hostAvatar: roomMeta?.hostAvatar || g.recipientAvatar || ASSETS.BOY_CHIN_AVATAR,
        contributors: {},
        latestSender: null,
      };
      roomAggMap[g.roomId] = agg;
    }

    const prevC = agg.contributors[g.senderAppUid];
    const nextContrib: RoomRocketContributor = {
      uid: g.senderAppUid,
      name: g.senderName || prevC?.name || 'Star User',
      avatar: g.senderAvatar || prevC?.avatar || ASSETS.BOY_CHIN_AVATAR,
      vipLevel: Math.max(prevC?.vipLevel || 1, Number(g.senderVipLevel || 1)),
      xpContributed: (prevC?.xpContributed || 0) + xpAmt,
      updatedAt: Math.max(prevC?.updatedAt || 0, ts),
    };
    agg.contributors[g.senderAppUid] = nextContrib;

    if (!agg.latestSender || ts >= agg.latestSender.updatedAt) {
      agg.latestSender = nextContrib;
    }
  }

  const roomIds = Object.keys(roomAggMap);
  if (roomIds.length === 0) return;

  const all = loadAllRocketStates();
  let didMutateAny = false;

  for (const roomId of roomIds) {
    const agg = roomAggMap[roomId];
    const { state: baseState } = getRoomRocketState(roomId, now);
    const mergedContribs: Record<string, RoomRocketContributor> = {
      ...baseState.contributors,
    };

    let contribMetaChanged = false;
    for (const [uid, cloudC] of Object.entries(agg.contributors)) {
      const localC = mergedContribs[uid];
      const nextXp = Math.max(localC?.xpContributed || 0, cloudC.xpContributed);
      const nextName =
        localC?.name && localC.updatedAt >= cloudC.updatedAt ? localC.name : cloudC.name;
      const nextAvatar =
        localC?.avatar &&
        (localC.avatar.startsWith('data:') || localC.updatedAt >= cloudC.updatedAt)
          ? localC.avatar
          : cloudC.avatar;
      const nextVip = Math.max(localC?.vipLevel || 1, cloudC.vipLevel || 1);
      const nextUpdated = Math.max(localC?.updatedAt || 0, cloudC.updatedAt);

      if (
        !localC ||
        localC.xpContributed !== nextXp ||
        localC.name !== nextName ||
        localC.avatar !== nextAvatar ||
        localC.vipLevel !== nextVip
      ) {
        contribMetaChanged = true;
      }

      mergedContribs[uid] = {
        uid,
        name: nextName,
        avatar: nextAvatar,
        vipLevel: nextVip,
        xpContributed: nextXp,
        updatedAt: nextUpdated,
      };
    }

    const reconciledTotalXp = Object.values(mergedContribs).reduce(
      (sum, item) => sum + (item.xpContributed || 0),
      0
    );

    if (reconciledTotalXp <= baseState.totalCycleXp) {
      if (contribMetaChanged) {
        all[roomId] = {
          ...baseState,
          contributors: mergedContribs,
          updatedAt: now.getTime(),
        };
        didMutateAny = true;
      }
      continue;
    }

    const deltaXp = reconciledTotalXp - baseState.totalCycleXp;
    const state: RoomRocketCycleState = {
      ...baseState,
      launchedLevels: [...baseState.launchedLevels],
      contributors: mergedContribs,
      winnersByLevel: { ...baseState.winnersByLevel },
      totalCycleXp: reconciledTotalXp,
      currentLevelXp: baseState.currentLevelXp + deltaXp,
      dailyExpRewardProgress: Math.min(
        DAILY_ROOM_EXP_CAP,
        baseState.dailyExpRewardProgress + Math.round(deltaXp * 1.25)
      ),
    };

    const sortedContribs = getSortedRoomRocketContributors(state);
    const launcherUser = agg.latestSender || sortedContribs[0] || null;
    const launcherUid = launcherUser?.uid || '10176759';
    const launcherName = launcherUser?.name || 'Star User';
    const launcherAvatar = launcherUser?.avatar || ASSETS.BOY_CHIN_AVATAR;
    const launcherVip = launcherUser?.vipLevel || 1;
    const newlyLaunchedLevels: RocketLevelNumber[] = [];

    while (true) {
      const activeCfg = getRocketConfigByLevel(state.activeLevel);
      if (state.currentLevelXp < activeCfg.targetXp) {
        break;
      }

      const launchedLv = state.activeLevel;
      state.currentLevelXp -= activeCfg.targetXp;
      if (!state.launchedLevels.includes(launchedLv)) {
        state.launchedLevels.push(launchedLv);
      }
      newlyLaunchedLevels.push(launchedLv);

      const top1User = sortedContribs[0] || null;
      const top2User = sortedContribs[1] || null;
      const top3User = sortedContribs[2] || null;
      const ownerName = agg.hostName || launcherName;
      const ownerAvatar = agg.hostAvatar || launcherAvatar;
      const isSelfOwner = ownerName === launcherName;
      const launchTs = agg.latestSender?.updatedAt || now.getTime();

      if (!state.winnersByLevel[launchedLv] || !isInitialBootSync) {
        state.winnersByLevel[launchedLv] = [
          {
            role: 'top1',
            roleLabel: 'TOP 1',
            uid: top1User?.uid || null,
            name: top1User?.name || null,
            avatar: top1User?.avatar || null,
            rewardTitle: `coins ${activeCfg.rewardsByRole.top1[0].line2} + Rocket Lv.${launchedLv}`,
            rewardIconUrl: '/assets/room_rocket/rew_honor_medal.webp',
            launchedAt: launchTs,
          },
          {
            role: 'top2',
            roleLabel: 'TOP 2',
            uid: top2User?.uid || null,
            name: top2User?.name || null,
            avatar: top2User?.avatar || null,
            rewardTitle: `coins ${activeCfg.rewardsByRole.top2[0].line2} + EXP ${activeCfg.rewardsByRole.top2[1].line2}`,
            rewardIconUrl: '/assets/room_rocket/rew_rocket_frame.webp',
            launchedAt: launchTs,
          },
          {
            role: 'top3',
            roleLabel: 'TOP 3',
            uid: top3User?.uid || null,
            name: top3User?.name || null,
            avatar: top3User?.avatar || null,
            rewardTitle: `coins ${activeCfg.rewardsByRole.top3[0].line2} + EXP ${activeCfg.rewardsByRole.top3[1].line2}`,
            rewardIconUrl: '/assets/room_rocket/rew_gran_torino.webp',
            launchedAt: launchTs,
          },
          {
            role: 'owner',
            roleLabel: 'Room owner',
            uid: isSelfOwner ? launcherUid : `owner_${roomId}`,
            name: ownerName,
            avatar: ownerAvatar,
            rewardTitle: `coins ${activeCfg.rewardsByRole.owner[0].line2} + EXP ${activeCfg.rewardsByRole.owner[1].line2}`,
            rewardIconUrl: '/assets/room_rocket/rew_coin_star.webp',
            launchedAt: launchTs,
          },
          {
            role: 'launcher',
            roleLabel: 'Launcher',
            uid: launcherUid,
            name: launcherName,
            avatar: launcherAvatar,
            rewardTitle: `coins ${activeCfg.rewardsByRole.launcher[0].line2} + Gran Torino`,
            rewardIconUrl: '/assets/room_rocket/rew_gran_torino.webp',
            launchedAt: launchTs,
          },
        ];
      }

      const bonusExpRaw = Math.round(
        (activeCfg.rewardsByRole.top1[3]?.expMillions || 18.7) * 1_000_000
      );
      state.dailyExpRewardProgress = Math.min(
        DAILY_ROOM_EXP_CAP,
        state.dailyExpRewardProgress + bonusExpRaw
      );

      if (state.activeLevel < 5) {
        state.activeLevel = (state.activeLevel + 1) as RocketLevelNumber;
      } else {
        state.activeLevel = 5;
        if (activeCfg.targetXp > 0 && state.currentLevelXp >= activeCfg.targetXp) {
          state.currentLevelXp = state.currentLevelXp % activeCfg.targetXp;
        }
        break;
      }
    }

    state.updatedAt = now.getTime();
    all[roomId] = state;
    didMutateAny = true;

    // If a live post-boot remote gift crossed 100% Rocket XP, trigger immediate launch show!
    if (!isInitialBootSync && newlyLaunchedLevels.length > 0) {
      const highestLv = newlyLaunchedLevels[newlyLaunchedLevels.length - 1];
      const top1Win =
        state.winnersByLevel[highestLv]?.find((w) => w.role === 'top1') || sortedContribs[0] || null;
      const top1Uid = top1Win?.uid || launcherUid;
      const top1Name = top1Win?.name || launcherName;
      const top1Avatar = top1Win?.avatar || launcherAvatar;
      const nowMs = Date.now();
      const sig = `${roomId}:${launcherUid}:${highestLv}`;
      const prevSigTs = recentLaunchSignatureMap.get(sig) || 0;
      if (Math.abs(nowMs - prevSigTs) >= 12000) {
        const autoEventId = `rocket-cloud-xp-lv${highestLv}-${launcherUid.slice(0, 16)}-${nowMs}`;
        seenRocketBroadcastIds.add(autoEventId);
        recentLaunchSignatureMap.set(sig, nowMs);
        dispatchLocalRocketBroadcast({
          eventId: autoEventId,
          roomId,
          roomTitle: agg.roomTitle,
          launcherUid,
          launcherName,
          launcherAvatar,
          launcherVipLevel: launcherVip,
          top1Uid,
          top1Name,
          top1Avatar,
          rocketLevel: highestLv,
          launchedAtMs: nowMs,
        });
      }
    }
  }

  if (didMutateAny) {
    saveAllRocketStates(all, true);
  }
}

/* ================= REAL-TIME CROSS-ROOM ROCKET LAUNCH & ALL-ROOMS BANNER BUS ================= */

export const ROCKET_LAUNCH_SHOW_DURATION_MS = 5650;
export const ALL_ROOMS_BANNER_DURATION_MS = 6150;

export interface RealRocketLaunchBroadcastEvent {
  eventId: string;
  roomId: string;
  roomTitle: string;
  launcherUid: string;
  launcherName: string;
  launcherAvatar: string;
  launcherVipLevel: number;
  top1Uid: string;
  top1Name: string;
  top1Avatar: string;
  rocketLevel: RocketLevelNumber;
  launchedAtMs: number;
}

const seenRocketBroadcastIds = new Set<string>();
const recentLaunchSignatureMap = new Map<string, number>();
const claimedRocketBannerEventIds = new Set<string>();
let latestActiveRocketBroadcast: RealRocketLaunchBroadcastEvent | null = null;
let rocketBroadcastChannel: BroadcastChannel | null = null;

function dispatchLocalRocketBroadcast(event: RealRocketLaunchBroadcastEvent): void {
  latestActiveRocketBroadcast = event;
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent<RealRocketLaunchBroadcastEvent>('waki-rocket-launch-broadcast', {
        detail: event,
      })
    );
  }
}

if (typeof window !== 'undefined' && typeof BroadcastChannel !== 'undefined') {
  try {
    rocketBroadcastChannel = new BroadcastChannel('waki_rocket_launch_bus_v1');
    rocketBroadcastChannel.onmessage = (msg) => {
      const data = msg?.data as RealRocketLaunchBroadcastEvent | undefined;
      if (!data || !data.eventId || seenRocketBroadcastIds.has(data.eventId)) return;
      const ageMs = Date.now() - (data.launchedAtMs || 0);
      if (ageMs > ROCKET_LAUNCH_SHOW_DURATION_MS + ALL_ROOMS_BANNER_DURATION_MS) {
        seenRocketBroadcastIds.add(data.eventId);
        return;
      }
      const sig = `${data.roomId}:${data.launcherUid}:${data.rocketLevel}`;
      const prevTs = recentLaunchSignatureMap.get(sig) || 0;
      if (Math.abs((data.launchedAtMs || 0) - prevTs) < 12000) {
        seenRocketBroadcastIds.add(data.eventId);
        return;
      }
      seenRocketBroadcastIds.add(data.eventId);
      recentLaunchSignatureMap.set(sig, data.launchedAtMs || Date.now());
      dispatchLocalRocketBroadcast({
        ...data,
        top1Uid: data.top1Uid || data.launcherUid,
        top1Name: data.top1Name || data.launcherName,
        top1Avatar: data.top1Avatar || data.launcherAvatar,
      });
    };
  } catch {
    rocketBroadcastChannel = null;
  }
}

/**
 * Emits a real Rocket Launch event immediately to the current window, across local tabs
 * via BroadcastChannel, and across all live connected users/rooms via Cloud Firestore.
 */
export function emitLocalAndCloudRocketLaunch(params: {
  room: Pick<RoomItem, 'id' | 'title'>;
  launcherProfile: UserProfileData;
  rocketLevel: RocketLevelNumber;
  top1Profile?: { uid?: string | null; name?: string | null; avatar?: string | null } | null;
}): RealRocketLaunchBroadcastEvent {
  const nowMs = Date.now();
  const launcherUid = String(params.launcherProfile.uid || '10176759').trim();
  const launcherName = String(params.launcherProfile.nickname || 'Star User').trim() || 'Star User';
  const launcherAvatar =
    String(params.launcherProfile.avatar || '').trim() || ASSETS.BOY_CHIN_AVATAR;
  const launcherVipLevel = Math.max(0, Math.min(8, Number(params.launcherProfile.vipLevel || 0)));

  // Resolve real TOP 1 contributor for this room's launched Rocket level (falling back to real launcher)
  const roomRocketState = getRoomRocketState(params.room.id, new Date(nowMs)).state;
  const recordedTop1 = roomRocketState.winnersByLevel[params.rocketLevel]?.find(
    (w) => w.role === 'top1' && w.uid
  );
  const liveTop1Contrib = getSortedRoomRocketContributors(roomRocketState)[0] || null;

  const top1Uid =
    String(
      params.top1Profile?.uid || recordedTop1?.uid || liveTop1Contrib?.uid || launcherUid
    ).trim() || launcherUid;
  const top1Name =
    String(
      params.top1Profile?.name || recordedTop1?.name || liveTop1Contrib?.name || launcherName
    ).trim() || launcherName;
  const top1Avatar =
    String(
      params.top1Profile?.avatar ||
        recordedTop1?.avatar ||
        liveTop1Contrib?.avatar ||
        launcherAvatar
    ).trim() || launcherAvatar;

  const randSuffix = Math.random().toString(36).replace(/[^a-z0-9]/g, '').slice(0, 8) || 'rkt';
  const cleanUidForId = launcherUid.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24) || 'user';
  const eventId = `rocket-launch-lv${params.rocketLevel}-${cleanUidForId}-${nowMs}-${randSuffix}`;

  const event: RealRocketLaunchBroadcastEvent = {
    eventId,
    roomId: params.room.id,
    roomTitle: params.room.title || 'Live Room',
    launcherUid,
    launcherName,
    launcherAvatar,
    launcherVipLevel,
    top1Uid,
    top1Name,
    top1Avatar,
    rocketLevel: params.rocketLevel,
    launchedAtMs: nowMs,
  };

  seenRocketBroadcastIds.add(eventId);
  recentLaunchSignatureMap.set(
    `${event.roomId}:${event.launcherUid}:${event.rocketLevel}`,
    nowMs
  );

  dispatchLocalRocketBroadcast(event);

  if (rocketBroadcastChannel) {
    try {
      rocketBroadcastChannel.postMessage(event);
    } catch {
      // Ignore BroadcastChannel closed state
    }
  }

  const cfg = getRocketConfigByLevel(params.rocketLevel);
  void recordCloudRocketLaunchEvent({
    eventId,
    launcherAppUid: launcherUid,
    launcherName,
    launcherAvatar,
    top1Avatar,
    launcherVipLevel,
    roomId: event.roomId,
    roomTitle: event.roomTitle,
    rocketLevel: params.rocketLevel,
    targetXp: cfg.targetXp,
    defaultAvatarFallback: ASSETS.BOY_CHIN_AVATAR,
  });

  return event;
}

let initialCloudRocketSeedDone = false;

export function markInitialCloudRocketSeedComplete(): void {
  initialCloudRocketSeedDone = true;
}

/**
 * Ingests a `rocket-launch-*` sentinel document from Cloud Firestore `giftEvents`
 * so every user in every room on Public Live sees the Rocket Launch / All-Rooms Banner
 * with 100% real TOP 1 / Launcher DP & nickname and zero duplicate playback.
 */
export function ingestCloudRocketLaunchBroadcast(docItem: CloudGiftEventDoc): void {
  if (!docItem || !docItem.giftId || !docItem.giftId.startsWith('rocket-launch-')) return;
  if (seenRocketBroadcastIds.has(docItem.giftId)) return;

  const rawLaunchedAtMs = Number(docItem.createdAtMs || 0);
  const nowMs = Date.now();
  const maxAllowedAgeMs = initialCloudRocketSeedDone ? 120_000 : 14_000;
  if (
    !rawLaunchedAtMs ||
    nowMs - rawLaunchedAtMs > maxAllowedAgeMs ||
    rawLaunchedAtMs - nowMs > 120_000
  ) {
    seenRocketBroadcastIds.add(docItem.giftId);
    return;
  }

  // Normalize live post-boot cloud launches to local `nowMs` so device clock skew never clips the 5s banner
  const effectiveLaunchedAtMs = initialCloudRocketSeedDone ? nowMs : rawLaunchedAtMs;

  const lvMatch =
    docItem.giftId.match(/^rocket-launch-lv([1-5])-/) ||
    String(docItem.recipientUid || '').match(/^rocket-lv-([1-5])$/);
  const parsedLv = lvMatch ? (Number(lvMatch[1]) as RocketLevelNumber) : 1;
  const rocketLevel: RocketLevelNumber =
    parsedLv >= 1 && parsedLv <= 5 ? parsedLv : 1;

  const launcherUid = String(docItem.senderAppUid || '').trim();
  const roomId = String(docItem.roomId || '').trim();
  if (!launcherUid || !roomId) {
    seenRocketBroadcastIds.add(docItem.giftId);
    return;
  }

  const sig = `${roomId}:${launcherUid}:${rocketLevel}`;
  const prevSigTs = recentLaunchSignatureMap.get(sig) || 0;
  if (Math.abs(effectiveLaunchedAtMs - prevSigTs) < 12000) {
    seenRocketBroadcastIds.add(docItem.giftId);
    return;
  }

  seenRocketBroadcastIds.add(docItem.giftId);
  recentLaunchSignatureMap.set(sig, effectiveLaunchedAtMs);

  const launcherName = String(docItem.senderName || 'Star User');
  const launcherAvatar = String(docItem.senderAvatar || ASSETS.BOY_CHIN_AVATAR);

  // Resolve real TOP 1 contributor from room state if known, falling back to cloud recipientAvatar / senderAvatar
  const localRoomRocket = getRoomRocketState(roomId, new Date(nowMs)).state;
  const localTop1Win = localRoomRocket.winnersByLevel[rocketLevel]?.find(
    (w) => w.role === 'top1' && w.uid
  );
  const localTop1Contrib = getSortedRoomRocketContributors(localRoomRocket)[0] || null;

  const top1Uid = localTop1Win?.uid || localTop1Contrib?.uid || launcherUid;
  const top1Name = localTop1Win?.name || localTop1Contrib?.name || launcherName;
  const top1Avatar =
    localTop1Win?.avatar ||
    localTop1Contrib?.avatar ||
    String(docItem.recipientAvatar || '') ||
    launcherAvatar;

  const event: RealRocketLaunchBroadcastEvent = {
    eventId: docItem.giftId,
    roomId,
    roomTitle: String(docItem.recipientName || 'Live Room'),
    launcherUid,
    launcherName,
    launcherAvatar,
    launcherVipLevel: Math.max(0, Math.min(8, Number(docItem.senderVipLevel || 0))),
    top1Uid,
    top1Name,
    top1Avatar,
    rocketLevel,
    launchedAtMs: effectiveLaunchedAtMs,
  };

  dispatchLocalRocketBroadcast(event);
}

/**
 * Returns any currently in-flight Rocket Launch / All-Rooms Banner event so newly opened
 * or switched rooms immediately display the active broadcast in sync.
 */
export function getActiveRocketBroadcastEvent(
  nowMs: number = Date.now()
): RealRocketLaunchBroadcastEvent | null {
  if (!latestActiveRocketBroadcast) return null;
  const elapsed = nowMs - latestActiveRocketBroadcast.launchedAtMs;
  if (elapsed < 0 || elapsed >= ROCKET_LAUNCH_SHOW_DURATION_MS + ALL_ROOMS_BANNER_DURATION_MS) {
    return null;
  }
  return latestActiveRocketBroadcast;
}

/**
 * Idempotent 100%-win Lucky Rocket Banner bonus claim when a viewer taps "GO" on the
 * 5-second All-Rooms Rocket Banner.
 */
export function claimRocketBannerLuckyBonus(
  eventId: string,
  rocketLevel: RocketLevelNumber
): number {
  if (!eventId || claimedRocketBannerEventIds.has(eventId)) {
    return 0;
  }
  claimedRocketBannerEventIds.add(eventId);
  const bonusByLevel: Record<RocketLevelNumber, number> = {
    1: 1888,
    2: 2888,
    3: 4888,
    4: 6888,
    5: 8888,
  };
  return bonusByLevel[rocketLevel] || 1888;
}

