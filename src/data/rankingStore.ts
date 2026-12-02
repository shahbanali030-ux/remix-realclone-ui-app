import { ASSETS, type RoomItem } from './mockData';
import { loadGlobalCurrentUser, type UserProfileData } from '../components/AuthLoginFlow';
import {
  getRealFamiliesDirectory,
  getRealFamilyMembers,
  reconcileCloudUserActivityToProfileStore,
  recordRealFamilyMemberGifting,
  recordRealUserExp,
  resolveFullUserProfile,
  syncRealCpPartnerToProfileStore,
  type RealFamilyInfo,
} from './userProfileStore';
import {
  getRoomRocketState,
  ingestCloudRocketLaunchBroadcast,
  markInitialCloudRocketSeedComplete,
  reconcileCloudGiftsToRoomRockets,
} from './roomRocketStore';
import {
  recordCloudGiftEvent,
  upsertCloudLiveRoom,
  type CloudGiftEventDoc,
  type CloudLiveRoomDoc,
} from '../lib/firebase';

function safeStorageGet(key: string): string | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage.getItem(key) : null;
  } catch {
    return null;
  }
}

export type RankingCategory = 'room' | 'gift' | 'charm';
export type RankingPeriod = 'daily' | 'weekly' | 'monthly';
export type RankingRegion = 'Local' | 'Global';

export type LevelPillTheme = 'ice' | 'ruby' | 'emerald' | 'jade' | 'purpleGold' | 'amber' | 'royalBlue' | 'silver';

export interface LevelPillSpec {
  level: number;
  theme: LevelPillTheme;
}

export interface RankingEntry {
  id: string;
  name: string;
  nameHighlight?: 'gold' | 'fire' | 'orange' | 'cyan' | 'white';
  subtitle?: string;
  avatar: string;
  isMysteriousMan?: boolean;
  isLiveSpeaking?: boolean;
  flag: 'IN' | 'GLOBAL';
  roomCrest?: 'goldHome' | 'greenHome' | 'lotus' | 'shield';
  sidTag?: { type: 'SID' | 'SSID'; code: string };
  hasHonorBadge?: boolean;
  vipLevel?: 2 | 4 | 6 | 7 | 8;
  levelPills?: LevelPillSpec[];
  medalColors?: ('gold' | 'blue' | 'purple' | 'green' | 'red')[];
  score: number;
  linkedRoomId?: string;
  isCurrentUser?: boolean;
}

export interface RealCpRankingEntry {
  id: string;
  uidA: string;
  nameA: string;
  avatarA: string;
  countryA?: 'IN' | 'GLOBAL';
  uidB: string;
  nameB: string;
  avatarB: string;
  countryB?: 'IN' | 'GLOBAL';
  cpPoints: number;
  lastWeekPoints?: number;
  totalPoints?: number;
  cpLevel: number;
  sweetDeclaration: string;
  linkedRoomId?: string;
  isCurrentUserCouple?: boolean;
  boundAt?: number;
  updatedAt?: number;
}

export interface RealRankedFamilyEntry extends RealFamilyInfo {
  rank: number;
  numericPower: number;
  monthlyExp: number;
  weeklyExp: number;
  totalExp: number;
  familyLevel: number;
  leaderName: string;
  leaderAvatar: string;
  activeRoomsCount: number;
  isJoinedByMe: boolean;
}

export interface LiveRoomWithRank extends RoomItem {
  liveHeatScore: number;
  liveRank: number; // 1-based rank across all live rooms
  hasRocketLive?: boolean;
  isUserHosted?: boolean;
}

export interface RealUserRankingScoreRecord {
  uid: string;
  name: string;
  avatar: string;
  vipLevel: number;
  daily: number;
  weekly: number;
  monthly: number;
  linkedRoomId?: string;
  updatedAt?: number;
}

interface StoredRankingActivity {
  giftScores: Record<RankingPeriod, number>;
  charmScores: Record<RankingPeriod, number>;
  userGiftMap?: Record<string, RealUserRankingScoreRecord>;
  userCharmMap?: Record<string, RealUserRankingScoreRecord>;
  roomScores: Record<
    string,
    {
      roomId: string;
      title: string;
      hostUid?: string;
      hostName: string;
      avatar: string;
      coverUrl?: string;
      daily: number;
      weekly: number;
      monthly: number;
    }
  >;
}

const RANKING_STORAGE_KEY = 'yami_star_real_ranking_v3';
const CP_RANKING_STORAGE_KEY = 'yami_star_real_cp_ranking_v2';
const FAMILY_POWER_STORAGE_KEY = 'yami_star_real_family_power_v3';
const LIVE_ROOMS_STORAGE_KEY = 'yami_star_real_live_rooms_v2';
const ROOM_CONTRIBUTORS_STORAGE_KEY = 'yami_star_room_contributors_v3';

export interface RoomContributorItem {
  uid: string;
  name: string;
  avatar: string;
  vipLevel: number;
  daily: number;
  weekly: number;
  monthly: number;
  updatedAt: number;
}

type StoredRoomContributorsMap = Record<string, Record<string, RoomContributorItem>>;

function loadRoomContributorsMap(): StoredRoomContributorsMap {
  try {
    const raw = localStorage.getItem(ROOM_CONTRIBUTORS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        return parsed as StoredRoomContributorsMap;
      }
    }
  } catch {
    // ignore storage errors
  }
  return {};
}

function saveRoomContributorsMap(map: StoredRoomContributorsMap) {
  try {
    localStorage.setItem(ROOM_CONTRIBUTORS_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

function loadActivity(): StoredRankingActivity {
  try {
    const raw = localStorage.getItem(RANKING_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.giftScores && parsed.charmScores && parsed.roomScores) {
        return {
          giftScores: parsed.giftScores,
          charmScores: parsed.charmScores,
          userGiftMap: parsed.userGiftMap && typeof parsed.userGiftMap === 'object' ? parsed.userGiftMap : {},
          userCharmMap: parsed.userCharmMap && typeof parsed.userCharmMap === 'object' ? parsed.userCharmMap : {},
          roomScores: parsed.roomScores,
        };
      }
    }
  } catch {
    // ignore storage errors
  }
  return {
    giftScores: { daily: 0, weekly: 0, monthly: 0 },
    charmScores: { daily: 0, weekly: 0, monthly: 0 },
    userGiftMap: {},
    userCharmMap: {},
    roomScores: {},
  };
}

let rankingUpdateMicrotaskQueued = false;
function emitRankingUpdated() {
  if (typeof window === 'undefined' || rankingUpdateMicrotaskQueued) return;
  rankingUpdateMicrotaskQueued = true;
  queueMicrotask(() => {
    rankingUpdateMicrotaskQueued = false;
    window.dispatchEvent(new CustomEvent('waki-ranking-updated'));
  });
}

function saveActivity(data: StoredRankingActivity) {
  try {
    localStorage.setItem(RANKING_STORAGE_KEY, JSON.stringify(data));
    emitRankingUpdated();
  } catch {
    // ignore storage errors
  }
}

/**
 * Returns live room trophy status label ("No ranking yet" until gifts are sent in the room,
 * then updates live with formatted room points!).
 */
export function getLiveRoomStatusLabel(roomId: string): string {
  const activity = loadActivity();
  const roomDaily = activity.roomScores[roomId]?.daily || 0;
  if (roomDaily > 0) {
    return `Hot ${formatRankingScore(roomDaily)}`;
  }
  const contribMap = loadRoomContributorsMap();
  const roomMap = contribMap[roomId];
  if (roomMap) {
    const totalDaily = Object.values(roomMap).reduce((sum, item) => sum + (item.daily || 0), 0);
    if (totalDaily > 0) {
      return `Hot ${formatRankingScore(totalDaily)}`;
    }
  }
  return 'No ranking yet';
}

// In-memory live caches synced from Firestore onSnapshot
let cloudLiveRoomsCache: CloudLiveRoomDoc[] = [];

function getIstPeriodStartTimestamps(): {
  dayStartMs: number;
  weekStartMs: number;
  monthStartMs: number;
} {
  const istOffsetMs = (5 * 60 + 30) * 60 * 1000;
  const nowIst = new Date(Date.now() + istOffsetMs);
  const year = nowIst.getUTCFullYear();
  const month = nowIst.getUTCMonth();
  const date = nowIst.getUTCDate();
  const dayOfWeek = nowIst.getUTCDay();
  const daysSinceMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;

  const dayStartMs = Date.UTC(year, month, date, 0, 0, 0) - istOffsetMs;
  const weekStartMs = Date.UTC(year, month, date - daysSinceMonday, 0, 0, 0) - istOffsetMs;
  const monthStartMs = Date.UTC(year, month, 1, 0, 0, 0) - istOffsetMs;
  return { dayStartMs, weekStartMs, monthStartMs };
}

let hasCompletedInitialCloudGiftSync = false;

/**
 * Ingests real multi-user gift events from Cloud Firestore (/giftEvents) into local leaderboards,
 * room contributor lists, and active 2:00 AM Room Rockets using idempotent Math.max reconciliation.
 */
export function ingestCloudGiftEvents(cloudGifts: CloudGiftEventDoc[]) {
  if (!Array.isArray(cloudGifts)) return;
  const isInitialSync = !hasCompletedInitialCloudGiftSync;
  if (cloudGifts.length === 0) {
    if (isInitialSync) {
      hasCompletedInitialCloudGiftSync = true;
      markInitialCloudRocketSeedComplete();
    }
    return;
  }

  const { dayStartMs, weekStartMs, monthStartMs } = getIstPeriodStartTimestamps();
  const current = loadGlobalCurrentUser();
  const selfUid = current.uid || '';

  const cloudSenderMap: Record<string, RealUserRankingScoreRecord> = {};
  const cloudRecipientMap: Record<string, RealUserRankingScoreRecord> = {};
  const cloudRoomMap: Record<
    string,
    {
      roomId: string;
      title: string;
      hostUid?: string;
      hostName: string;
      avatar: string;
      coverUrl?: string;
      daily: number;
      weekly: number;
      monthly: number;
    }
  > = {};
  const cloudContribMap: StoredRoomContributorsMap = {};

  for (const g of cloudGifts) {
    if (!g || !g.senderAppUid || g.coinsSpent <= 0) continue;
    if (g.giftId && g.giftId.startsWith('rocket-launch-')) {
      ingestCloudRocketLaunchBroadcast(g);
      continue;
    }
    const ts = g.createdAtMs || 0;
    const isDaily = ts >= dayStartMs;
    const isWeekly = ts >= weekStartMs;
    const isMonthly = ts >= monthStartMs;
    if (!isDaily && !isWeekly && !isMonthly) continue;

    const amt = Math.max(1, Math.floor(g.coinsSpent));

    // 1. Sender Gift Leaderboard
    const prevS = cloudSenderMap[g.senderAppUid];
    cloudSenderMap[g.senderAppUid] = {
      uid: g.senderAppUid,
      name: g.senderName || prevS?.name || 'Star User',
      avatar: g.senderAvatar || prevS?.avatar || ASSETS.BOY_CHIN_AVATAR,
      vipLevel: Math.max(prevS?.vipLevel || 0, g.senderVipLevel || 0),
      daily: (prevS?.daily || 0) + (isDaily ? amt : 0),
      weekly: (prevS?.weekly || 0) + (isWeekly ? amt : 0),
      monthly: (prevS?.monthly || 0) + (isMonthly ? amt : 0),
      linkedRoomId: g.roomId || prevS?.linkedRoomId || `room-user-${g.senderAppUid}`,
      updatedAt: Math.max(prevS?.updatedAt || 0, ts),
    };

    // 2. Recipient Charm Leaderboard
    if (g.recipientUid) {
      const prevR = cloudRecipientMap[g.recipientUid];
      cloudRecipientMap[g.recipientUid] = {
        uid: g.recipientUid,
        name: g.recipientName || prevR?.name || 'Host',
        avatar: g.recipientAvatar || prevR?.avatar || ASSETS.BOY_CHIN_AVATAR,
        vipLevel: prevR?.vipLevel || 0,
        daily: (prevR?.daily || 0) + (isDaily ? amt : 0),
        weekly: (prevR?.weekly || 0) + (isWeekly ? amt : 0),
        monthly: (prevR?.monthly || 0) + (isMonthly ? amt : 0),
        linkedRoomId: g.roomId || prevR?.linkedRoomId || `room-user-${g.recipientUid}`,
        updatedAt: Math.max(prevR?.updatedAt || 0, ts),
      };
    }

    // 3. Room Heat & Per-Room Contributors
    if (g.roomId) {
      const cloudRoomMeta = cloudLiveRoomsCache.find((cr) => cr.roomId === g.roomId);
      const prevRm = cloudRoomMap[g.roomId];
      cloudRoomMap[g.roomId] = {
        roomId: g.roomId,
        title: cloudRoomMeta?.title || prevRm?.title || `${g.recipientName || 'Live'}'s Room`,
        hostUid: cloudRoomMeta?.hostUid || prevRm?.hostUid || g.recipientUid,
        hostName: cloudRoomMeta?.hostName || prevRm?.hostName || g.recipientName || 'Host',
        avatar:
          cloudRoomMeta?.coverUrl ||
          cloudRoomMeta?.hostAvatar ||
          prevRm?.avatar ||
          g.recipientAvatar ||
          ASSETS.BOY_CHIN_AVATAR,
        coverUrl:
          cloudRoomMeta?.coverUrl ||
          prevRm?.coverUrl ||
          g.recipientAvatar ||
          ASSETS.BOY_CHIN_AVATAR,
        daily: (prevRm?.daily || 0) + (isDaily ? amt : 0),
        weekly: (prevRm?.weekly || 0) + (isWeekly ? amt : 0),
        monthly: (prevRm?.monthly || 0) + (isMonthly ? amt : 0),
      };

      const roomBucket = cloudContribMap[g.roomId] || {};
      const prevC = roomBucket[g.senderAppUid];
      roomBucket[g.senderAppUid] = {
        uid: g.senderAppUid,
        name: g.senderName || prevC?.name || 'Star User',
        avatar: g.senderAvatar || prevC?.avatar || ASSETS.BOY_CHIN_AVATAR,
        vipLevel: Math.max(prevC?.vipLevel || 0, g.senderVipLevel || 0),
        daily: (prevC?.daily || 0) + (isDaily ? amt : 0),
        weekly: (prevC?.weekly || 0) + (isWeekly ? amt : 0),
        monthly: (prevC?.monthly || 0) + (isMonthly ? amt : 0),
        updatedAt: Math.max(prevC?.updatedAt || 0, ts),
      };
      cloudContribMap[g.roomId] = roomBucket;
    }
  }

  const data = loadActivity();
  if (!data.userGiftMap) data.userGiftMap = {};
  if (!data.userCharmMap) data.userCharmMap = {};

  for (const [uid, rec] of Object.entries(cloudSenderMap)) {
    const localRec = data.userGiftMap[uid];
    data.userGiftMap[uid] = {
      uid,
      name: rec.name || localRec?.name || 'Star User',
      avatar: rec.avatar || localRec?.avatar || ASSETS.BOY_CHIN_AVATAR,
      vipLevel: Math.max(localRec?.vipLevel || 0, rec.vipLevel || 0),
      daily: Math.max(localRec?.daily || 0, rec.daily),
      weekly: Math.max(localRec?.weekly || 0, rec.weekly),
      monthly: Math.max(localRec?.monthly || 0, rec.monthly),
      linkedRoomId: rec.linkedRoomId || localRec?.linkedRoomId,
      updatedAt: Math.max(localRec?.updatedAt || 0, rec.updatedAt || 0),
    };
    if (selfUid && uid === selfUid) {
      data.giftScores.daily = Math.max(data.giftScores.daily, rec.daily);
      data.giftScores.weekly = Math.max(data.giftScores.weekly, rec.weekly);
      data.giftScores.monthly = Math.max(data.giftScores.monthly, rec.monthly);
    }
  }

  for (const [uid, rec] of Object.entries(cloudRecipientMap)) {
    const localRec = data.userCharmMap[uid];
    data.userCharmMap[uid] = {
      uid,
      name: rec.name || localRec?.name || 'Host',
      avatar: rec.avatar || localRec?.avatar || ASSETS.BOY_CHIN_AVATAR,
      vipLevel: Math.max(localRec?.vipLevel || 0, rec.vipLevel || 0),
      daily: Math.max(localRec?.daily || 0, rec.daily),
      weekly: Math.max(localRec?.weekly || 0, rec.weekly),
      monthly: Math.max(localRec?.monthly || 0, rec.monthly),
      linkedRoomId: rec.linkedRoomId || localRec?.linkedRoomId,
      updatedAt: Math.max(localRec?.updatedAt || 0, rec.updatedAt || 0),
    };
    if (selfUid && uid === selfUid) {
      data.charmScores.daily = Math.max(data.charmScores.daily, rec.daily);
      data.charmScores.weekly = Math.max(data.charmScores.weekly, rec.weekly);
      data.charmScores.monthly = Math.max(data.charmScores.monthly, rec.monthly);
    }
  }

  for (const [rId, rm] of Object.entries(cloudRoomMap)) {
    const localRm = data.roomScores[rId];
    data.roomScores[rId] = {
      roomId: rId,
      title: localRm?.title || rm.title,
      hostUid: localRm?.hostUid || rm.hostUid,
      hostName: localRm?.hostName || rm.hostName,
      avatar: localRm?.avatar || rm.avatar,
      coverUrl: localRm?.coverUrl || rm.coverUrl,
      daily: Math.max(localRm?.daily || 0, rm.daily),
      weekly: Math.max(localRm?.weekly || 0, rm.weekly),
      monthly: Math.max(localRm?.monthly || 0, rm.monthly),
    };
  }

  const contribMap = loadRoomContributorsMap();
  for (const [rId, bucket] of Object.entries(cloudContribMap)) {
    const localBucket = contribMap[rId] || {};
    for (const [uId, item] of Object.entries(bucket)) {
      const prev = localBucket[uId];
      localBucket[uId] = {
        uid: uId,
        name: item.name || prev?.name || 'Star User',
        avatar: item.avatar || prev?.avatar || ASSETS.BOY_CHIN_AVATAR,
        vipLevel: Math.max(prev?.vipLevel || 0, item.vipLevel || 0),
        daily: Math.max(prev?.daily || 0, item.daily),
        weekly: Math.max(prev?.weekly || 0, item.weekly),
        monthly: Math.max(prev?.monthly || 0, item.monthly),
        updatedAt: Math.max(prev?.updatedAt || 0, item.updatedAt),
      };
    }
    contribMap[rId] = localBucket;
  }
  saveRoomContributorsMap(contribMap);
  saveActivity(data);

  const senderExpByUid: Record<string, number> = {};
  for (const [uid, rec] of Object.entries(data.userGiftMap)) {
    if (rec.monthly > 0) {
      senderExpByUid[uid] = rec.monthly;
    }
  }
  const recipientCharmByUid: Record<string, number> = {};
  for (const [uid, rec] of Object.entries(data.userCharmMap)) {
    if (rec.monthly > 0) {
      recipientCharmByUid[uid] = rec.monthly;
    }
  }
  reconcileCloudUserActivityToProfileStore({
    senderExpByUid,
    recipientCharmByUid,
  });

  reconcileCloudGiftsToRoomRockets(cloudGifts, cloudLiveRoomsCache, isInitialSync);
  if (isInitialSync) {
    hasCompletedInitialCloudGiftSync = true;
    markInitialCloudRocketSeedComplete();
  }
}

/**
 * Called whenever a user sends real gifts in ActiveRoomModal or boosts inside GiftRankingModal.
 * Updates Room, Gift, Charm, CP Couple, and Family Power rankings in real time (100% real coin values)!
 */
export function recordRealRankingGift(params: {
  coinsSpent: number;
  room?: Pick<RoomItem, 'id' | 'title' | 'hostUid' | 'hostName' | 'hostAvatar' | 'coverUrl'> | null;
  recipients?: { uid?: string; name: string; avatar: string; vipLevel?: number }[];
  targetCategory?: RankingCategory;
  targetEntryId?: string;
}) {
  const amount = Math.max(1, Math.round(params.coinsSpent));
  const data = loadActivity();
  const currentUser = loadGlobalCurrentUser();
  const selfUid = currentUser.uid || '00000000';
  const selfName = currentUser.nickname || 'Star User';
  const selfAvatar = currentUser.avatar || ASSETS.BOY_CHIN_AVATAR;
  const selfVip = Number(currentUser.vipLevel || 0) || 0;
  const selfRoomId = `room-user-${selfUid.replace(/[^0-9A-Za-z]/g, '') || '00000000'}`;

  data.giftScores.daily += amount;
  data.giftScores.weekly += amount;
  data.giftScores.monthly += amount;

  if (selfUid && selfUid !== '00000000') {
    recordRealUserExp(selfUid, amount);
  }

  if (!data.userGiftMap) data.userGiftMap = {};
  if (!data.userCharmMap) data.userCharmMap = {};

  const prevSender = data.userGiftMap[selfUid];
  data.userGiftMap[selfUid] = {
    uid: selfUid,
    name: selfName,
    avatar: selfAvatar,
    vipLevel: selfVip,
    daily: (prevSender?.daily || 0) + amount,
    weekly: (prevSender?.weekly || 0) + amount,
    monthly: (prevSender?.monthly || 0) + amount,
    linkedRoomId: params.room?.id || selfRoomId,
    updatedAt: Date.now(),
  };

  const targetRecipients =
    params.recipients && params.recipients.length > 0
      ? params.recipients
      : params.room
      ? [
          {
            uid: params.room.hostUid || selfUid,
            name: params.room.hostName || selfName,
            avatar: params.room.hostAvatar || selfAvatar,
            vipLevel: params.room.hostUid === selfUid ? selfVip : 0,
          },
        ]
      : [
          {
            uid: selfUid,
            name: selfName,
            avatar: selfAvatar,
            vipLevel: selfVip,
          },
        ];

  const perRecipientShare = Math.max(1, Math.round(amount / targetRecipients.length));
  for (const rec of targetRecipients) {
    const recKey =
      rec.uid && rec.uid.trim().length > 0
        ? rec.uid.trim()
        : `user-${rec.name.trim().toLowerCase().replace(/[^a-z0-9]/g, '') || 'host'}`;
    const isRecSelf = recKey === selfUid || rec.name === selfName;
    if (isRecSelf) {
      data.charmScores.daily += perRecipientShare;
      data.charmScores.weekly += perRecipientShare;
      data.charmScores.monthly += perRecipientShare;
    }
    const prevRec = data.userCharmMap[recKey];
    data.userCharmMap[recKey] = {
      uid: isRecSelf ? selfUid : recKey,
      name: isRecSelf ? selfName : rec.name || prevRec?.name || 'Host',
      avatar: isRecSelf ? selfAvatar : rec.avatar || prevRec?.avatar || selfAvatar,
      vipLevel: isRecSelf ? selfVip : rec.vipLevel ?? prevRec?.vipLevel ?? 0,
      daily: (prevRec?.daily || 0) + perRecipientShare,
      weekly: (prevRec?.weekly || 0) + perRecipientShare,
      monthly: (prevRec?.monthly || 0) + perRecipientShare,
      linkedRoomId: params.room?.id || prevRec?.linkedRoomId || selfRoomId,
      updatedAt: Date.now(),
    };
  }

  if (params.room) {
    const rId = params.room.id;
    const existing = data.roomScores[rId] || {
      roomId: rId,
      title: params.room.title,
      hostUid: params.room.hostUid,
      hostName: params.room.hostName,
      avatar: params.room.coverUrl || params.room.hostAvatar || selfAvatar,
      coverUrl: params.room.coverUrl || params.room.hostAvatar || selfAvatar,
      daily: 0,
      weekly: 0,
      monthly: 0,
    };
    existing.title = params.room.title || existing.title;
    existing.hostUid = params.room.hostUid || existing.hostUid;
    existing.hostName = params.room.hostName || existing.hostName;
    existing.avatar = params.room.coverUrl || params.room.hostAvatar || existing.avatar;
    existing.coverUrl = params.room.coverUrl || existing.coverUrl || existing.avatar;
    existing.daily += amount;
    existing.weekly += amount;
    existing.monthly += amount;
    data.roomScores[rId] = existing;
  }

  // Also sync current user's per-room contribution, joined Family power & bound CP Couple love score!
  try {
    const selfResolved = resolveFullUserProfile({ uid: selfUid, currentUser });
    if (params.room?.id) {
      const contribMap = loadRoomContributorsMap();
      const rId = params.room.id;
      const roomUsers = contribMap[rId] || {};
      const prevEntry = roomUsers[selfUid];
      const resolvedVip = Number(currentUser.vipLevel || selfResolved.vipLevel || 0) || 0;
      roomUsers[selfUid] = {
        uid: selfUid,
        name: selfName,
        avatar: selfAvatar,
        vipLevel: resolvedVip,
        daily: (prevEntry?.daily || 0) + amount,
        weekly: (prevEntry?.weekly || 0) + amount,
        monthly: (prevEntry?.monthly || 0) + amount,
        updatedAt: Date.now(),
      };
      contribMap[rId] = roomUsers;
      saveRoomContributorsMap(contribMap);
    }
    if (selfResolved.joinedFamily?.id) {
      addFamilyPowerInternal(selfResolved.joinedFamily.id, amount);
    }
    addCurrentUserCpPointsInternal(selfUid, amount);
  } catch {
    // ignore sync edge cases
  }

  saveActivity(data);

  // Persist real gift event to Cloud Firestore (/giftEvents) so all users see live rankings!
  if (selfUid !== '00000000') {
    const primaryRec = targetRecipients[0];
    const recUid =
      primaryRec?.uid && primaryRec.uid.trim().length > 0
        ? primaryRec.uid.trim()
        : params.room?.hostUid || selfUid;
    void recordCloudGiftEvent({
      senderAppUid: selfUid,
      senderName: selfName,
      senderAvatar: selfAvatar,
      senderVipLevel: selfVip,
      recipientUid: recUid,
      recipientName: primaryRec?.name || params.room?.hostName || selfName,
      recipientAvatar: primaryRec?.avatar || params.room?.hostAvatar || selfAvatar,
      roomId: params.room?.id || selfRoomId,
      coinsSpent: amount,
      defaultAvatarFallback: ASSETS.BOY_CHIN_AVATAR,
    }).catch((err) => {
      console.warn('Deferred cloud gift sync:', err);
    });

    if (params.room && params.room.hostUid === selfUid) {
      const updatedRoomDaily = data.roomScores[params.room.id]?.daily || amount;
      void upsertCloudLiveRoom({
        hostUid: selfUid,
        title: params.room.title || `${selfName}'s Party`,
        hostName: selfName,
        hostAvatar: selfAvatar,
        coverUrl: params.room.coverUrl || selfAvatar,
        liveHeatScore: updatedRoomDaily,
        defaultAvatarFallback: ASSETS.BOY_CHIN_AVATAR,
      }).catch((err) => {
        console.warn('Deferred cloud room heat sync:', err);
      });
    }
  }
}

/**
 * Formats large scores identically to the reference screenshots:
 * 1759600000 -> "1759.6M", 1156000000 -> "1156M", 612000000 -> "612M", 141700 -> "141.7K"
 */
export function formatRankingScore(score: number): string {
  if (score >= 1_000_000) {
    const m = score / 1_000_000;
    const rounded = Math.round(m * 10) / 10;
    return Number.isInteger(rounded) ? `${rounded.toFixed(0)}M` : `${rounded.toFixed(1)}M`;
  }
  if (score >= 1_000) {
    const k = score / 1_000;
    const rounded = Math.round(k * 10) / 10;
    return Number.isInteger(rounded) ? `${rounded.toFixed(0)}K` : `${rounded.toFixed(1)}K`;
  }
  return `${Math.max(0, Math.floor(score))}`;
}

/**
 * Live ticking UTC+5:30 (IST) countdown matching exact screenshot strings:
 * - daily:   "countdown(UTC+5:30):00:52:01"
 * - weekly:  "countdown(UTC+5:30):6d00:50:32"
 * - monthly: "countdown(UTC+5:30):18d00:50:10"
 */
export function getLiveIstCountdownText(period: RankingPeriod): string {
  const istOffsetMs = (5 * 60 + 30) * 60 * 1000;
  const nowIst = new Date(Date.now() + istOffsetMs);

  const year = nowIst.getUTCFullYear();
  const month = nowIst.getUTCMonth();
  const date = nowIst.getUTCDate();
  const dayOfWeek = nowIst.getUTCDay(); // 0 = Sun, 1 = Mon ...

  let targetUtcMs: number;
  if (period === 'daily') {
    targetUtcMs = Date.UTC(year, month, date + 1, 0, 0, 0);
  } else if (period === 'weekly') {
    // End of Sunday 24:00 IST (Monday 00:00 IST)
    const daysUntilMonday = dayOfWeek === 0 ? 1 : 8 - dayOfWeek;
    targetUtcMs = Date.UTC(year, month, date + daysUntilMonday, 0, 0, 0);
  } else {
    // End of current calendar month in IST
    targetUtcMs = Date.UTC(year, month + 1, 1, 0, 0, 0);
  }

  const diffSec = Math.max(0, Math.floor((targetUtcMs - nowIst.getTime()) / 1000));
  const days = Math.floor(diffSec / 86400);
  const hours = Math.floor((diffSec % 86400) / 3600);
  const mins = Math.floor((diffSec % 3600) / 60);
  const secs = diffSec % 60;

  const pad = (n: number) => String(n).padStart(2, '0');

  if (period === 'daily') {
    const totalHours = days * 24 + hours;
    return `countdown(UTC+5:30):${pad(totalHours)}:${pad(mins)}:${pad(secs)}`;
  }
  return `countdown(UTC+5:30):${days}d${pad(hours)}:${pad(mins)}:${pad(secs)}`;
}

// ================= 100% REAL LEADERBOARD ENGINE (ZERO FAKE ENTRIES) =================

function mapUserVipBadge(vipLevel?: number): 2 | 4 | 6 | 7 | 8 | undefined {
  if (!vipLevel || vipLevel <= 0) return undefined;
  if (vipLevel <= 2) return 2;
  if (vipLevel <= 4) return 4;
  if (vipLevel <= 6) return 6;
  if (vipLevel === 7) return 7;
  return 8;
}

function computeDynamicWealthLevel(score: number): number {
  if (score <= 0) return 0;
  return Math.min(99, Math.max(1, 1 + Math.floor(Math.log10(Math.max(10, score / 1000)) * 8)));
}

function computeDynamicCharmLevel(score: number): number {
  if (score <= 0) return 0;
  return Math.min(180, Math.max(1, 1 + Math.floor(Math.log10(Math.max(10, score / 1000)) * 12)));
}

/**
 * Computes the complete live-sorted leaderboard + pinned bottom current-user summary
 * strictly from real live rooms and real user gift/charm scores (zero fake entries!).
 */
export function getLiveLeaderboardSnapshot(params: {
  category: RankingCategory;
  period: RankingPeriod;
  region: RankingRegion;
  userProfile?: UserProfileData;
}): {
  entries: RankingEntry[];
  currentUserBar: {
    rankLabel: string;
    entry: RankingEntry;
  };
} {
  const { category, period, region, userProfile } = params;
  const current = userProfile || loadGlobalCurrentUser();
  const activity = loadActivity();

  const cleanUserName = current.nickname || 'Star User';
  const cleanUserAvatar = current.avatar || ASSETS.BOY_CHIN_AVATAR;
  const cleanUserId =
    (current.uid || '00000000').replace(/[^0-9A-Za-z]/gi, '').slice(0, 8) || '00000000';
  const selfUid = current.uid || '00000000';
  const selfRoomId = `room-user-${cleanUserId}`;
  const mappedVip = mapUserVipBadge(current.vipLevel);

  if (category === 'room') {
    const persistedRooms = loadPersistedLiveRooms(current);
    const roomEntriesMap = new Map<string, RankingEntry>();

    for (const room of persistedRooms) {
      if (region === 'Local' && room.countryFlag === 'NONE') continue;
      const storedRoom = activity.roomScores[room.id];
      const realScore = storedRoom ? storedRoom[period] || 0 : 0;
      const isMyRoom = room.id === selfRoomId || room.hostUid === selfUid;
      roomEntriesMap.set(room.id, {
        id: room.id,
        name: room.title,
        subtitle: isMyRoom ? cleanUserName : room.hostName,
        avatar: room.coverUrl || room.hostAvatar || cleanUserAvatar,
        flag: room.countryFlag === 'IN' ? 'IN' : 'GLOBAL',
        roomCrest: 'goldHome',
        vipLevel: isMyRoom ? mappedVip : undefined,
        score: realScore,
        linkedRoomId: room.id,
        isCurrentUser: isMyRoom,
      });
    }

    for (const r of Object.values(activity.roomScores)) {
      if (!r || !r.roomId || roomEntriesMap.has(r.roomId)) continue;
      const rScore = r[period] || 0;
      if (rScore <= 0) continue;
      const isMyRoom = r.roomId === selfRoomId || r.hostUid === selfUid;
      roomEntriesMap.set(r.roomId, {
        id: r.roomId,
        name: r.title,
        subtitle: isMyRoom ? cleanUserName : r.hostName,
        avatar: r.coverUrl || r.avatar || cleanUserAvatar,
        flag: 'IN',
        roomCrest: 'goldHome',
        vipLevel: isMyRoom ? mappedVip : undefined,
        score: rScore,
        linkedRoomId: r.roomId,
        isCurrentUser: isMyRoom,
      });
    }

    const sortedRooms = Array.from(roomEntriesMap.values()).sort((a, b) => b.score - a.score);
    const myIndex = sortedRooms.findIndex((e) => e.isCurrentUser);
    const myEntry: RankingEntry =
      myIndex >= 0
        ? sortedRooms[myIndex]
        : {
            id: selfRoomId,
            name: `${cleanUserName}'s Party`,
            subtitle: cleanUserName,
            avatar: cleanUserAvatar,
            flag: 'IN',
            roomCrest: 'goldHome',
            vipLevel: mappedVip,
            score: activity.roomScores[selfRoomId]?.[period] || 0,
            linkedRoomId: selfRoomId,
            isCurrentUser: true,
          };

    return {
      entries: sortedRooms.slice(0, 20),
      currentUserBar: {
        rankLabel: myIndex >= 0 && myIndex < 20 ? `${myIndex + 1}` : '--',
        entry: myEntry,
      },
    };
  }

  const sourceMap =
    category === 'gift' ? activity.userGiftMap || {} : activity.userCharmMap || {};

  const realUserEntries: RankingEntry[] = Object.values(sourceMap)
    .filter((rec) => rec && (rec[period] || 0) > 0)
    .map((rec) => {
      const isMe = rec.uid === selfUid;
      const score = rec[period] || 0;
      const effectiveName = isMe ? cleanUserName : rec.name;
      const effectiveAvatar = isMe ? cleanUserAvatar : rec.avatar || cleanUserAvatar;
      const effectiveVip = isMe ? mappedVip : mapUserVipBadge(rec.vipLevel);
      const cleanSid =
        (rec.uid || cleanUserId).replace(/[^0-9A-Za-z]/gi, '').slice(0, 8) || cleanUserId;
      return {
        id: `${category}-${rec.uid}`,
        name: effectiveName,
        nameHighlight: isMe ? 'cyan' : 'gold',
        avatar: effectiveAvatar,
        flag: 'IN',
        sidTag: { type: 'SID', code: cleanSid },
        vipLevel: effectiveVip,
        levelPills: [
          { level: computeDynamicWealthLevel(score), theme: 'ice' },
          { level: computeDynamicCharmLevel(score), theme: 'jade' },
        ],
        score,
        linkedRoomId: rec.linkedRoomId || selfRoomId,
        isCurrentUser: isMe,
      };
    });

  // Fallback check if legacy activity had self scores before userGiftMap/userCharmMap
  const selfMapEntry = realUserEntries.find((e) => e.isCurrentUser);
  const selfFallbackScore =
    category === 'gift' ? activity.giftScores[period] || 0 : activity.charmScores[period] || 0;
  if (!selfMapEntry && selfFallbackScore > 0) {
    realUserEntries.push({
      id: `${category}-${selfUid}`,
      name: cleanUserName,
      nameHighlight: 'cyan',
      avatar: cleanUserAvatar,
      flag: 'IN',
      sidTag: { type: 'SID', code: cleanUserId },
      vipLevel: mappedVip,
      levelPills: [
        { level: computeDynamicWealthLevel(selfFallbackScore), theme: 'ice' },
        { level: computeDynamicCharmLevel(selfFallbackScore), theme: 'jade' },
      ],
      score: selfFallbackScore,
      linkedRoomId: selfRoomId,
      isCurrentUser: true,
    });
  }

  realUserEntries.sort((a, b) => b.score - a.score);

  const myBoardIndex = realUserEntries.findIndex((e) => e.isCurrentUser);
  const myLiveScore =
    myBoardIndex >= 0 ? realUserEntries[myBoardIndex].score : selfFallbackScore;

  const userBarEntry: RankingEntry =
    myBoardIndex >= 0
      ? realUserEntries[myBoardIndex]
      : {
          id: `${category}-${selfUid}`,
          name: cleanUserName,
          nameHighlight: 'cyan',
          avatar: cleanUserAvatar,
          flag: 'IN',
          sidTag: { type: 'SID', code: cleanUserId },
          vipLevel: mappedVip,
          levelPills: [
            { level: computeDynamicWealthLevel(myLiveScore), theme: 'silver' },
            { level: computeDynamicCharmLevel(myLiveScore), theme: 'jade' },
          ],
          score: myLiveScore,
          linkedRoomId: selfRoomId,
          isCurrentUser: true,
        };

  return {
    entries: realUserEntries.slice(0, 20),
    currentUserBar: {
      rankLabel: myBoardIndex >= 0 && myBoardIndex < 20 ? `${myBoardIndex + 1}` : '--',
      entry: userBarEntry,
    },
  };
}

// ================= REAL LIVE CP & BESTFRIEND RANKING ENGINE (100% REAL DATA ONLY) =================

const BESTFRIEND_RANKING_STORAGE_KEY = 'yami_star_real_bestfriend_ranking_v2';
const CP_WEEK_ARCHIVE_STORAGE_KEY = 'yami_star_real_cp_week_archive_v2';

interface StoredCpWeeklyArchive {
  weekKey: string;
  cpLastWeek: RealCpRankingEntry[];
  bfLastWeek: RealCpRankingEntry[];
}

function getCurrentIstMondayWeekKey(): string {
  const istOffsetMs = (5 * 60 + 30) * 60 * 1000;
  const nowIst = new Date(Date.now() + istOffsetMs);
  const year = nowIst.getUTCFullYear();
  const month = nowIst.getUTCMonth();
  const date = nowIst.getUTCDate();
  const dayOfWeek = nowIst.getUTCDay(); // 0 = Sun, 1 = Mon ...
  const daysSinceMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
  const mondayUtc = new Date(Date.UTC(year, month, date - daysSinceMonday, 0, 0, 0));
  const y = mondayUtc.getUTCFullYear();
  const m = String(mondayUtc.getUTCMonth() + 1).padStart(2, '0');
  const d = String(mondayUtc.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getLiveCpWeeklyCountdownParts(): {
  days: string;
  hours: string;
  mins: string;
  secs: string;
} {
  return getLiveFamilyCountdownParts('week');
}

function computeCpLevel(points: number): number {
  if (points <= 0) return 1;
  return Math.min(50, Math.max(1, Math.floor(Math.log10(Math.max(100, points)) * 4)));
}

function loadRawRelationEntries(storageKey: string): RealCpRankingEntry[] {
  try {
    const raw = localStorage.getItem(storageKey);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.filter(
          (item): item is RealCpRankingEntry =>
            Boolean(item && typeof item === 'object' && item.id && item.uidA && item.uidB)
        );
      }
    }
  } catch {
    // ignore storage errors
  }
  return [];
}

function saveRawRelationEntries(storageKey: string, list: RealCpRankingEntry[]) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(list));
    emitRankingUpdated();
  } catch {
    // ignore storage errors
  }
}

function loadAndSyncCpWeeklyArchive(): StoredCpWeeklyArchive {
  const currentWeekKey = getCurrentIstMondayWeekKey();
  let archive: StoredCpWeeklyArchive = {
    weekKey: currentWeekKey,
    cpLastWeek: [],
    bfLastWeek: [],
  };

  try {
    const raw = localStorage.getItem(CP_WEEK_ARCHIVE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoredCpWeeklyArchive>;
      if (parsed && typeof parsed === 'object') {
        archive = {
          weekKey: parsed.weekKey || currentWeekKey,
          cpLastWeek: Array.isArray(parsed.cpLastWeek) ? parsed.cpLastWeek : [],
          bfLastWeek: Array.isArray(parsed.bfLastWeek) ? parsed.bfLastWeek : [],
        };
      }
    }
  } catch {
    // ignore
  }

  // Automatic Monday 00:00 IST weekly settlement rollover!
  if (archive.weekKey !== currentWeekKey) {
    const prevCp = loadRawRelationEntries(CP_RANKING_STORAGE_KEY);
    const prevBf = loadRawRelationEntries(BESTFRIEND_RANKING_STORAGE_KEY);

    const settledCp = [...prevCp]
      .filter((c) => c.cpPoints > 0)
      .sort((a, b) => b.cpPoints - a.cpPoints)
      .slice(0, 3);
    const settledBf = [...prevBf]
      .filter((c) => c.cpPoints > 0)
      .sort((a, b) => b.cpPoints - a.cpPoints)
      .slice(0, 3);

    archive = {
      weekKey: currentWeekKey,
      cpLastWeek: settledCp,
      bfLastWeek: settledBf,
    };

    const resetCp = prevCp.map((c) => ({
      ...c,
      lastWeekPoints: c.cpPoints,
      totalPoints: (c.totalPoints ?? c.cpPoints),
      cpPoints: 0,
    }));
    const resetBf = prevBf.map((c) => ({
      ...c,
      lastWeekPoints: c.cpPoints,
      totalPoints: (c.totalPoints ?? c.cpPoints),
      cpPoints: 0,
    }));

    try {
      localStorage.setItem(CP_WEEK_ARCHIVE_STORAGE_KEY, JSON.stringify(archive));
      localStorage.setItem(CP_RANKING_STORAGE_KEY, JSON.stringify(resetCp));
      localStorage.setItem(BESTFRIEND_RANKING_STORAGE_KEY, JSON.stringify(resetBf));
    } catch {
      // ignore
    }
  } else {
    try {
      if (!localStorage.getItem(CP_WEEK_ARCHIVE_STORAGE_KEY)) {
        localStorage.setItem(CP_WEEK_ARCHIVE_STORAGE_KEY, JSON.stringify(archive));
      }
    } catch {
      // ignore
    }
  }

  return archive;
}

function hydrateRelationListWithLiveProfiles(
  rawList: RealCpRankingEntry[],
  userProfile?: UserProfileData
): RealCpRankingEntry[] {
  const current = userProfile || loadGlobalCurrentUser();
  const selfUid = current.uid || '00000000';

  return rawList
    .map((c) => {
      const isMeA = c.uidA === selfUid || (c.isCurrentUserCouple && c.uidB !== selfUid);
      const isMeB = c.uidB === selfUid;

      const resolvedPartnerAUid = isMeA ? selfUid : c.uidA;
      const resolvedPartnerBUid = isMeB ? selfUid : c.uidB;

      const profA = isMeA
        ? null
        : resolveFullUserProfile({
            uid: resolvedPartnerAUid,
            name: c.nameA,
            avatar: c.avatarA,
            currentUser: current,
          });
      const profB = isMeB
        ? null
        : resolveFullUserProfile({
            uid: resolvedPartnerBUid,
            name: c.nameB,
            avatar: c.avatarB,
            currentUser: current,
          });

      const effectiveTotal = Math.max(c.totalPoints || 0, c.cpPoints || 0);

      return {
        ...c,
        uidA: resolvedPartnerAUid,
        nameA: isMeA ? current.nickname || c.nameA : profA?.nickname || c.nameA,
        avatarA: isMeA ? current.avatar || c.avatarA : profA?.avatar || c.avatarA,
        countryA: c.countryA || 'IN',
        uidB: resolvedPartnerBUid,
        nameB: isMeB ? current.nickname || c.nameB : profB?.nickname || c.nameB,
        avatarB: isMeB ? current.avatar || c.avatarB : profB?.avatar || c.avatarB,
        countryB: c.countryB || 'IN',
        isCurrentUserCouple: isMeA || isMeB || Boolean(c.isCurrentUserCouple),
        cpLevel: computeCpLevel(effectiveTotal),
        linkedRoomId:
          c.linkedRoomId ||
          profB?.activeRoomId ||
          profA?.activeRoomId ||
          `room-user-${selfUid}`,
      };
    })
    .sort((a, b) => {
      if (b.cpPoints !== a.cpPoints) return b.cpPoints - a.cpPoints;
      return (b.updatedAt || b.boundAt || 0) - (a.updatedAt || a.boundAt || 0);
    });
}

function addCurrentUserCpPointsInternal(selfUid?: string, amount = 0) {
  if (!selfUid || amount <= 0) return;
  loadAndSyncCpWeeklyArchive();

  const cpList = loadRawRelationEntries(CP_RANKING_STORAGE_KEY);
  const cpIdx = cpList.findIndex(
    (c) => c.isCurrentUserCouple || c.uidA === selfUid || c.uidB === selfUid
  );
  if (cpIdx >= 0) {
    const nextWeekly = cpList[cpIdx].cpPoints + amount;
    const nextTotal = (cpList[cpIdx].totalPoints ?? cpList[cpIdx].cpPoints) + amount;
    const nextLv = computeCpLevel(nextTotal);
    cpList[cpIdx] = {
      ...cpList[cpIdx],
      cpPoints: nextWeekly,
      totalPoints: nextTotal,
      cpLevel: nextLv,
      updatedAt: Date.now(),
    };
    saveRawRelationEntries(CP_RANKING_STORAGE_KEY, cpList);

    const item = cpList[cpIdx];
    const partnerUid = item.uidA === selfUid ? item.uidB : item.uidA;
    const partnerName = item.uidA === selfUid ? item.nameB : item.nameA;
    const partnerAvatar = item.uidA === selfUid ? item.avatarB : item.avatarA;
    syncRealCpPartnerToProfileStore({
      selfUid,
      partnerUid,
      partnerName,
      partnerAvatar,
      cpLevel: nextLv,
      cpPoints: nextTotal,
    });
  }

  const bfList = loadRawRelationEntries(BESTFRIEND_RANKING_STORAGE_KEY);
  const bfIdx = bfList.findIndex(
    (c) => c.isCurrentUserCouple || c.uidA === selfUid || c.uidB === selfUid
  );
  if (bfIdx >= 0) {
    const nextWeekly = bfList[bfIdx].cpPoints + amount;
    const nextTotal = (bfList[bfIdx].totalPoints ?? bfList[bfIdx].cpPoints) + amount;
    bfList[bfIdx] = {
      ...bfList[bfIdx],
      cpPoints: nextWeekly,
      totalPoints: nextTotal,
      cpLevel: computeCpLevel(nextTotal),
      updatedAt: Date.now(),
    };
    saveRawRelationEntries(BESTFRIEND_RANKING_STORAGE_KEY, bfList);
  }
}

export function getLiveCpRankings(userProfile?: UserProfileData): RealCpRankingEntry[] {
  loadAndSyncCpWeeklyArchive();
  const raw = loadRawRelationEntries(CP_RANKING_STORAGE_KEY);
  return hydrateRelationListWithLiveProfiles(raw, userProfile).slice(0, 20);
}

export function getLiveBestFriendRankings(userProfile?: UserProfileData): RealCpRankingEntry[] {
  loadAndSyncCpWeeklyArchive();
  const raw = loadRawRelationEntries(BESTFRIEND_RANKING_STORAGE_KEY);
  return hydrateRelationListWithLiveProfiles(raw, userProfile).slice(0, 20);
}

/**
 * Returns real Last Week TOP 1–3 couples/pairs.
 * Uses settled Monday 00:00 IST archive when available; if no weekly rollover has settled yet,
 * reflects real bound pairs with real points (strictly zero fake users!).
 */
export function getLiveLastWeekCpTop3(
  mode: 'cp' | 'bestfriend' = 'cp',
  userProfile?: UserProfileData
): RealCpRankingEntry[] {
  const archive = loadAndSyncCpWeeklyArchive();
  const archivedSource = mode === 'bestfriend' ? archive.bfLastWeek : archive.cpLastWeek;
  if (archivedSource.length > 0) {
    return hydrateRelationListWithLiveProfiles(archivedSource, userProfile).slice(0, 3);
  }

  // Before first weekly settlement, surface real user-bound pairs that have earned real intimacy points
  const live =
    mode === 'bestfriend'
      ? getLiveBestFriendRankings(userProfile)
      : getLiveCpRankings(userProfile);
  return live
    .filter((entry) => (entry.lastWeekPoints ?? entry.cpPoints) > 0)
    .map((entry) => ({
      ...entry,
      cpPoints: entry.lastWeekPoints && entry.lastWeekPoints > 0 ? entry.lastWeekPoints : entry.cpPoints,
    }))
    .slice(0, 3);
}

export function bindRealCpPartnerForUser(
  userProfile: UserProfileData,
  partner: { uid: string; name: string; avatar: string; activeRoomId?: string | null },
  initialBoostCoins = 0,
  mode: 'cp' | 'bestfriend' = 'cp',
  customDeclaration?: string
): RealCpRankingEntry {
  loadAndSyncCpWeeklyArchive();
  const selfUid = userProfile.uid || '00000000';
  const storageKey =
    mode === 'bestfriend' ? BESTFRIEND_RANKING_STORAGE_KEY : CP_RANKING_STORAGE_KEY;
  const list = loadRawRelationEntries(storageKey);

  const existingIdx = list.findIndex(
    (c) => c.isCurrentUserCouple || c.uidA === selfUid || c.uidB === selfUid
  );
  const realAddedPoints = Math.max(0, Math.round(initialBoostCoins));
  const samePartnerPrev =
    existingIdx >= 0 &&
    (list[existingIdx].uidB === partner.uid || list[existingIdx].uidA === partner.uid)
      ? list[existingIdx]
      : null;

  const nextWeeklyPoints = (samePartnerPrev?.cpPoints || 0) + realAddedPoints;
  const nextTotalPoints = (samePartnerPrev?.totalPoints || 0) + realAddedPoints;
  const nextLevel = computeCpLevel(nextTotalPoints);
  const now = Date.now();

  const entry: RealCpRankingEntry = {
    id: `${mode}-user-${selfUid}-${partner.uid}`,
    uidA: selfUid,
    nameA: userProfile.nickname || 'Star User',
    avatarA: userProfile.avatar || ASSETS.BOY_CHIN_AVATAR,
    countryA: 'IN',
    uidB: partner.uid,
    nameB: partner.name,
    avatarB: partner.avatar,
    countryB: 'IN',
    cpPoints: nextWeeklyPoints,
    lastWeekPoints: samePartnerPrev?.lastWeekPoints || 0,
    totalPoints: nextTotalPoints,
    cpLevel: nextLevel,
    sweetDeclaration:
      customDeclaration?.trim() ||
      (mode === 'bestfriend'
        ? 'Bound as Royal BestFriends Forever 🌟'
        : 'Bound by Golden CP Ring • Real Live Couple 💍'),
    linkedRoomId: partner.activeRoomId || `room-user-${selfUid}`,
    isCurrentUserCouple: true,
    boundAt: samePartnerPrev?.boundAt || now,
    updatedAt: now,
  };

  if (existingIdx >= 0) {
    list[existingIdx] = entry;
  } else {
    list.push(entry);
  }
  saveRawRelationEntries(storageKey, list);

  if (mode === 'cp') {
    syncRealCpPartnerToProfileStore({
      selfUid,
      partnerUid: partner.uid,
      partnerName: partner.name,
      partnerAvatar: partner.avatar,
      cpLevel: nextLevel,
      cpPoints: nextTotalPoints,
    });
  }

  return entry;
}

export function unbindRealCpPartnerForUser(
  userProfile?: UserProfileData,
  mode: 'cp' | 'bestfriend' = 'cp'
) {
  const current = userProfile || loadGlobalCurrentUser();
  const selfUid = current.uid || '00000000';
  const storageKey =
    mode === 'bestfriend' ? BESTFRIEND_RANKING_STORAGE_KEY : CP_RANKING_STORAGE_KEY;
  const list = loadRawRelationEntries(storageKey).filter(
    (c) => !(c.isCurrentUserCouple || c.uidA === selfUid || c.uidB === selfUid)
  );
  saveRawRelationEntries(storageKey, list);
  if (mode === 'cp') {
    syncRealCpPartnerToProfileStore(null, selfUid);
  }
}

export function boostRealCpEntry(
  cpId: string,
  coinsSpent: number,
  mode: 'cp' | 'bestfriend' = 'cp'
): RealCpRankingEntry[] {
  loadAndSyncCpWeeklyArchive();
  const amount = Math.max(1, Math.round(coinsSpent));
  const storageKey =
    mode === 'bestfriend' ? BESTFRIEND_RANKING_STORAGE_KEY : CP_RANKING_STORAGE_KEY;
  const source = loadRawRelationEntries(storageKey);
  const current = loadGlobalCurrentUser();
  const selfUid = current.uid || '00000000';

  const updated = source.map((c) => {
    if (c.id !== cpId) return c;
    const nextPts = c.cpPoints + amount;
    const nextTotal = (c.totalPoints ?? c.cpPoints) + amount;
    const nextLv = computeCpLevel(nextTotal);

    if (mode === 'cp' && (c.isCurrentUserCouple || c.uidA === selfUid || c.uidB === selfUid)) {
      const partnerUid = c.uidA === selfUid ? c.uidB : c.uidA;
      const partnerName = c.uidA === selfUid ? c.nameB : c.nameA;
      const partnerAvatar = c.uidA === selfUid ? c.avatarB : c.avatarA;
      syncRealCpPartnerToProfileStore({
        selfUid,
        partnerUid,
        partnerName,
        partnerAvatar,
        cpLevel: nextLv,
        cpPoints: nextTotal,
      });
    }

    return {
      ...c,
      cpPoints: nextPts,
      totalPoints: nextTotal,
      cpLevel: nextLv,
      updatedAt: Date.now(),
    };
  });

  saveRawRelationEntries(storageKey, updated);
  return mode === 'bestfriend'
    ? getLiveBestFriendRankings(current)
    : getLiveCpRankings(current);
}

// ================= REAL LIVE FAMILY RANKING ENGINE (TOP 20 REAL FAMILIES ONLY) =================

interface StoredFamilyExpRecord {
  monthlyExp: number;
  weeklyExp: number;
  totalExp: number;
}

function parsePowerString(power: string): number {
  const digits = Number(String(power || '0').replace(/[^0-9]/g, ''));
  return Number.isFinite(digits) && digits >= 0 ? digits : 0;
}

function computeFamilyLevelFromExp(totalExp: number): number {
  if (totalExp <= 0) return 1;
  return Math.min(99, Math.max(1, Math.floor(Math.sqrt(totalExp / 25_000)) + 1));
}

function loadFamilyPowerBoosts(): Record<string, StoredFamilyExpRecord> {
  try {
    const raw = localStorage.getItem(FAMILY_POWER_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        const normalized: Record<string, StoredFamilyExpRecord> = {};
        for (const [k, val] of Object.entries(parsed)) {
          if (typeof val === 'number') {
            normalized[k] = { monthlyExp: val, weeklyExp: val, totalExp: val };
          } else if (val && typeof val === 'object') {
            const rec = val as Partial<StoredFamilyExpRecord>;
            normalized[k] = {
              monthlyExp: Number(rec.monthlyExp || 0),
              weeklyExp: Number(rec.weeklyExp || 0),
              totalExp: Number(rec.totalExp || rec.monthlyExp || 0),
            };
          }
        }
        return normalized;
      }
    }
  } catch {
    // ignore
  }
  return {};
}

function saveFamilyPowerBoosts(map: Record<string, StoredFamilyExpRecord>) {
  try {
    localStorage.setItem(FAMILY_POWER_STORAGE_KEY, JSON.stringify(map));
    emitRankingUpdated();
  } catch {
    // ignore
  }
}

function addFamilyPowerInternal(familyId: string, amount: number, actionLabel?: string) {
  if (!familyId || amount <= 0) return;
  const boosts = loadFamilyPowerBoosts();
  const prev = boosts[familyId] || { monthlyExp: 0, weeklyExp: 0, totalExp: 0 };
  boosts[familyId] = {
    monthlyExp: prev.monthlyExp + amount,
    weeklyExp: prev.weeklyExp + amount,
    totalExp: prev.totalExp + amount,
  };
  saveFamilyPowerBoosts(boosts);
  recordRealFamilyMemberGifting({
    familyId,
    coinsSpent: amount,
    actionLabel,
  });
}

export function boostRealFamilyPower(
  familyId: string,
  coinsSpent: number,
  period: 'month' | 'week' | 'level' = 'month',
  actionLabel?: string
): RealRankedFamilyEntry[] {
  const amount = Math.max(100, Math.round(coinsSpent));
  addFamilyPowerInternal(familyId, amount, actionLabel);
  return getLiveFamilyRankings(undefined, period);
}

export function getLiveFamilyCountdownParts(period: 'month' | 'week' = 'month'): {
  days: string;
  hours: string;
  mins: string;
  secs: string;
} {
  const istOffsetMs = (5 * 60 + 30) * 60 * 1000;
  const nowIst = new Date(Date.now() + istOffsetMs);
  const year = nowIst.getUTCFullYear();
  const month = nowIst.getUTCMonth();
  const date = nowIst.getUTCDate();
  const dayOfWeek = nowIst.getUTCDay();

  const targetUtcMs =
    period === 'week'
      ? Date.UTC(year, month, date + (dayOfWeek === 0 ? 1 : 8 - dayOfWeek), 0, 0, 0)
      : Date.UTC(year, month + 1, 1, 0, 0, 0);

  const diffSec = Math.max(0, Math.floor((targetUtcMs - nowIst.getTime()) / 1000));
  const d = Math.floor(diffSec / 86400);
  const h = Math.floor((diffSec % 86400) / 3600);
  const m = Math.floor((diffSec % 3600) / 60);
  const s = diffSec % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return {
    days: pad(d),
    hours: pad(h),
    mins: pad(m),
    secs: pad(s),
  };
}

function buildAllRealFamilyRankedEntries(
  userProfile?: UserProfileData,
  period: 'month' | 'week' | 'level' = 'month',
  region: RankingRegion = 'Local'
): RealRankedFamilyEntry[] {
  const current = userProfile || loadGlobalCurrentUser();
  const selfResolved = resolveFullUserProfile({ uid: current.uid, currentUser: current });
  const joinedId = selfResolved.joinedFamily?.id || null;

  const realFamilies = getRealFamiliesDirectory().filter((fam) => {
    if (region === 'Local') {
      return (fam.countryFlag || 'IN') === 'IN';
    }
    return true;
  });

  const boosts = loadFamilyPowerBoosts();

  const withScores: RealRankedFamilyEntry[] = realFamilies.map((fam) => {
    const baseNum = parsePowerString(fam.power);
    const boostRec = boosts[fam.id] || { monthlyExp: 0, weeklyExp: 0, totalExp: 0 };
    const monthlyExp = baseNum + boostRec.monthlyExp;
    const weeklyExp = baseNum + boostRec.weeklyExp;
    const totalExp = baseNum + boostRec.totalExp;
    const familyLevel = computeFamilyLevelFromExp(totalExp);
    const activeScore =
      period === 'week' ? weeklyExp : period === 'level' ? totalExp : monthlyExp;

    const isLeaderCurrent = fam.leaderUid && fam.leaderUid === current.uid;
    const resolvedLeaderName = isLeaderCurrent
      ? current.nickname || fam.leaderName || 'Chief'
      : fam.leaderName || current.nickname || 'Chief';
    const resolvedLeaderAvatar = isLeaderCurrent
      ? current.avatar || fam.leaderAvatar || fam.crestImage
      : fam.leaderAvatar || fam.crestImage || current.avatar || ASSETS.SHEHZADA_AVATAR;

    const realMemberList = getRealFamilyMembers(fam.id, current);
    const exactMembersCount = Math.max(1, realMemberList.length);

    return {
      ...fam,
      members: exactMembersCount,
      countryFlag: fam.countryFlag || 'IN',
      crestImage: fam.crestImage || resolvedLeaderAvatar,
      numericPower: activeScore,
      monthlyExp,
      weeklyExp,
      totalExp,
      familyLevel,
      power: activeScore.toLocaleString('en-US'),
      leaderName: resolvedLeaderName,
      leaderAvatar: resolvedLeaderAvatar,
      activeRoomsCount: Math.max(1, Math.min(20, exactMembersCount)),
      isJoinedByMe: joinedId === fam.id,
      rank: 1,
    };
  });

  withScores.sort((a, b) => {
    if (b.numericPower !== a.numericPower) return b.numericPower - a.numericPower;
    return (b.createdAt || 0) - (a.createdAt || 0);
  });

  return withScores.map((item, idx) => ({
    ...item,
    rank: idx + 1,
  }));
}

/**
 * Returns strictly REAL app/user families ranked 1..20 (Top 20 limit, zero fake dummy families).
 */
export function getLiveFamilyRankings(
  userProfile?: UserProfileData,
  period: 'month' | 'week' | 'level' = 'month',
  region: RankingRegion = 'Local'
): RealRankedFamilyEntry[] {
  return buildAllRealFamilyRankedEntries(userProfile, period, region).slice(0, 20);
}

/**
 * Resolves the current user's own real joined/created family status for the bottom dock bar.
 */
export function getMyRealFamilyRankingStatus(
  userProfile?: UserProfileData,
  period: 'month' | 'week' | 'level' = 'month',
  region: RankingRegion = 'Local'
): {
  myFamily: RealRankedFamilyEntry | null;
  top20Rank: number | null;
} {
  const all = buildAllRealFamilyRankedEntries(userProfile, period, region);
  const mine = all.find((f) => f.isJoinedByMe) || null;
  if (!mine) {
    return { myFamily: null, top20Rank: null };
  }
  const top20Rank = mine.rank <= 20 && mine.numericPower > 0 ? mine.rank : mine.rank <= 20 ? mine.rank : null;
  return { myFamily: mine, top20Rank };
}

// ================= REAL LIVE ROOMS ENGINE (100% REAL USER ROOMS ONLY) =================

const LEGACY_SEEDED_FAKE_ROOM_IDS = new Set([
  'room-cs',
  'room-seller',
  'room-alone',
  'room-dj-live',
  'room-fruit',
]);

const LEGACY_SEEDED_FAKE_SEAT_NAMES = new Set([
  'queen aisha 👑',
  'in assistant',
  'riya official',
  'support #2',
  '👑 saifi 🪙',
  'noah vip',
  'alone ✨',
  '💛 ⟱m r ōm g...',
  'ananya 🦋',
  'kabir_07',
  'sneha',
  '─͢͢𝘢namika♡',
  'icon💥',
  '❅hari king❅',
]);

export function getDefaultRoomBaseHeat(_roomId: string): number {
  return 0;
}

function computeRealRoomLevel(score: number): number {
  if (score <= 0) return 1;
  return Math.min(50, Math.max(1, 1 + Math.floor(Math.log10(Math.max(10, score / 1000)) * 3)));
}

function readCustomRoomMetaSnapshot(roomId: string): {
  coverUrl?: string;
  roomName?: string;
  countryCode?: string;
} | null {
  try {
    const raw = localStorage.getItem(`waki_room_info_meta_${roomId}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        return {
          coverUrl:
            parsed.coverUrl && parsed.coverUrl !== '/assets/room_info/default_room_cover.webp'
              ? String(parsed.coverUrl)
              : undefined,
          roomName:
            parsed.roomName && parsed.roomName !== '💞🍒💞👉'
              ? String(parsed.roomName)
              : undefined,
          countryCode: parsed.countryCode ? String(parsed.countryCode) : undefined,
        };
      }
    }
  } catch {
    // ignore
  }
  return null;
}

function createEmptySpeakerSeats(
  hostUid: string,
  hostName: string,
  hostAvatar: string,
  seatCount = 8
): RoomItem['seats'] {
  const count = Math.max(8, Math.min(18, Math.floor(seatCount || 8)));
  return Array.from({ length: count }, (_, idx) => {
    if (idx === 0) {
      return {
        id: 1,
        uid: hostUid,
        name: hostName,
        avatar: hostAvatar,
        isSpeaking: true,
        charm: 0,
      };
    }
    return {
      id: idx + 1,
      name: `Seat ${idx + 1}`,
      avatar: '',
      isSpeaking: false,
      charm: 0,
    };
  });
}

export function buildCurrentUserRealRoom(userProfile?: UserProfileData, seatCount = 8): RoomItem {
  const current = userProfile || loadGlobalCurrentUser();
  const rawUid = current.uid || '00000000';
  const cleanUid = rawUid.replace(/[^0-9A-Za-z]/g, '') || '00000000';
  const roomId = `room-user-${cleanUid}`;
  const hostName = current.nickname || 'Star Host';
  const hostAvatar = current.avatar || ASSETS.BOY_CHIN_AVATAR;
  const savedMeta = readCustomRoomMetaSnapshot(roomId);
  const title = savedMeta?.roomName || `${hostName}'s Party`;
  const coverUrl = savedMeta?.coverUrl || hostAvatar;

  return {
    id: roomId,
    hostUid: rawUid,
    coverUrl,
    roomIdCode: cleanUid.replace(/[^0-9]/g, '').padEnd(8, '0').slice(0, 8),
    title,
    hostName,
    hostAvatar,
    listenerCount: 1,
    createdAt: Date.now(),
    createdAgoLabel: 'Live now',
    countryFlag: savedMeta?.countryCode && savedMeta.countryCode !== 'IN' ? 'NONE' : 'IN',
    flagPosition: 'left',
    category: 'mine',
    posterType: 'real_user',
    isNew: true,
    levelBadge: 'Lv.1',
    roomNotice: `Welcome to ${title}! Live voice seats open — join the chat & send gifts!`,
    seats: createEmptySpeakerSeats(rawUid, hostName, hostAvatar, seatCount),
  };
}

function normalizeRoomSeatCount(val: unknown): 8 | 10 | 12 | 15 | 18 {
  const n = Number(val);
  if (n === 10 || n === 12 || n === 15 || n === 18) return n;
  return 8;
}

function normalizeRoomTheme(
  val: unknown
): 'disco_default' | 'royal_gold' | 'emerald_palace' | 'cosmic_velvet' | 'uae_national' | undefined {
  if (
    val === 'disco_default' ||
    val === 'royal_gold' ||
    val === 'emerald_palace' ||
    val === 'cosmic_velvet' ||
    val === 'uae_national'
  ) {
    return val;
  }
  return undefined;
}

/**
 * Ingests live rooms created by any authenticated user across Cloud Firestore (/rooms).
 * Each user's room (room-user-{appUid}) is kept separate and synced in real time!
 */
export function ingestCloudLiveRooms(cloudRooms: CloudLiveRoomDoc[]) {
  if (!Array.isArray(cloudRooms)) return;
  cloudLiveRoomsCache = cloudRooms.filter((cr) => cr && cr.roomId && cr.isLive !== false);

  const activity = loadActivity();
  let activityMutated = false;

  for (const cr of cloudLiveRoomsCache) {
    if (cr.seatCount >= 8 && cr.seatCount <= 18) {
      try {
        localStorage.setItem(
          `waki_room_seat_count_${cr.roomId}`,
          String(normalizeRoomSeatCount(cr.seatCount))
        );
      } catch {
        // ignore
      }
    }
    if (cr.roomThemeId) {
      try {
        localStorage.setItem(`waki_room_theme_${cr.roomId}`, cr.roomThemeId);
      } catch {
        // ignore
      }
    }
    if (typeof cr.isBossMode === 'boolean') {
      try {
        localStorage.setItem(`waki_room_boss_${cr.roomId}`, cr.isBossMode ? '1' : '0');
      } catch {
        // ignore
      }
    }
    if (cr.liveHeatScore > 0) {
      const prev = activity.roomScores[cr.roomId];
      if (!prev || cr.liveHeatScore > prev.daily) {
        activity.roomScores[cr.roomId] = {
          roomId: cr.roomId,
          title: cr.title,
          hostUid: cr.hostUid,
          hostName: cr.hostName,
          avatar: cr.coverUrl || cr.hostAvatar,
          coverUrl: cr.coverUrl || cr.hostAvatar,
          daily: Math.max(prev?.daily || 0, cr.liveHeatScore),
          weekly: Math.max(prev?.weekly || 0, cr.liveHeatScore),
          monthly: Math.max(prev?.monthly || 0, cr.liveHeatScore),
        };
        activityMutated = true;
      }
    }
  }

  if (activityMutated) {
    saveActivity(activity);
  } else {
    emitRankingUpdated();
  }
}

export function loadPersistedLiveRooms(userProfile?: UserProfileData): RoomItem[] {
  const current = userProfile || loadGlobalCurrentUser();
  const rawUid = current.uid || '';
  const cleanUid = rawUid.replace(/[^0-9A-Za-z]/g, '');
  const selfRoomId = cleanUid ? `room-user-${cleanUid}` : '';
  const hostName = current.nickname || 'Star Host';
  const hostAvatar = current.avatar || ASSETS.BOY_CHIN_AVATAR;

  let localRooms: RoomItem[] = [];
  let needsResave = false;

  try {
    const raw = localStorage.getItem(LIVE_ROOMS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as RoomItem[];
      if (Array.isArray(parsed)) {
        localRooms = parsed
          .filter((r) => {
            if (!r || !r.id || LEGACY_SEEDED_FAKE_ROOM_IDS.has(r.id)) return false;
            // Remove legacy pre-auth demo room unless the user actually owns UID 10176759
            if (r.id === 'room-user-10176759' && rawUid !== '10176759') {
              needsResave = true;
              return false;
            }
            if (r.id === 'room-user-00000000') {
              needsResave = true;
              return false;
            }
            return true;
          })
          .map((r) => {
            const roomMeta = readCustomRoomMetaSnapshot(r.id);
            const isSelf = Boolean(selfRoomId && (r.id === selfRoomId || r.hostUid === rawUid));
            const resolvedHostName = isSelf ? hostName : r.hostName;
            const resolvedHostAvatar = isSelf ? hostAvatar : r.hostAvatar;
            const localSavedSeats = normalizeRoomSeatCount(
              r.seatCount ??
                localStorage.getItem(`waki_room_seat_count_${r.id}`) ??
                r.seats?.length ??
                8
            );
            const localSavedTheme =
              normalizeRoomTheme(r.roomThemeId) ??
              normalizeRoomTheme(localStorage.getItem(`waki_room_theme_${r.id}`));
            const rawLocalBoss = localStorage.getItem(`waki_room_boss_${r.id}`);
            const localSavedBoss =
              typeof r.isBossMode === 'boolean'
                ? r.isBossMode
                : rawLocalBoss === '0'
                ? false
                : true;
            const cleanedSeats = (r.seats || []).map((s, idx) => {
              const lowerSeatName = String(s?.name || '').trim().toLowerCase();
              if (idx === 0 && isSelf) {
                return {
                  ...s,
                  id: 1,
                  uid: rawUid,
                  name: resolvedHostName,
                  avatar: resolvedHostAvatar,
                  charm: 0,
                };
              }
              if (LEGACY_SEEDED_FAKE_SEAT_NAMES.has(lowerSeatName)) {
                needsResave = true;
                return {
                  id: idx + 1,
                  name: `Seat ${idx + 1}`,
                  avatar: '',
                  isSpeaking: false,
                  charm: 0,
                };
              }
              return { ...s, charm: 0 };
            });

            return {
              ...r,
              hostUid: isSelf ? rawUid : r.hostUid,
              hostName: resolvedHostName,
              hostAvatar: resolvedHostAvatar,
              coverUrl:
                roomMeta?.coverUrl ||
                (isSelf ? r.coverUrl || resolvedHostAvatar : r.coverUrl || r.hostAvatar),
              title: roomMeta?.roomName || r.title,
              posterType: r.posterType === 'alone_girl' ? 'real_user' : r.posterType || 'real_user',
              seatCount: localSavedSeats,
              ...(localSavedTheme ? { roomThemeId: localSavedTheme } : {}),
              isBossMode: localSavedBoss,
              seats:
                cleanedSeats.length === localSavedSeats
                  ? cleanedSeats
                  : createEmptySpeakerSeats(
                      isSelf ? rawUid : r.hostUid || r.id,
                      resolvedHostName,
                      resolvedHostAvatar,
                      localSavedSeats
                    ),
            };
          });
      }
    }
  } catch {
    // ignore
  }

  if (needsResave) {
    try {
      localStorage.setItem(LIVE_ROOMS_STORAGE_KEY, JSON.stringify(localRooms));
    } catch {
      // ignore
    }
  }

  // Merge Cloud Firestore rooms (/rooms) with locally persisted user rooms by room.id
  const mergedById = new Map<string, RoomItem>();

  for (const cr of cloudLiveRoomsCache) {
    const isSelf = Boolean(selfRoomId && (cr.roomId === selfRoomId || cr.hostUid === rawUid));
    const localMatch = localRooms.find((lr) => lr.id === cr.roomId);
    const roomMeta = readCustomRoomMetaSnapshot(cr.roomId);
    const effectiveHostName = isSelf ? hostName : cr.hostName;
    const effectiveHostAvatar = isSelf ? hostAvatar : cr.hostAvatar || ASSETS.BOY_CHIN_AVATAR;
    const effectiveCover =
      (isSelf && roomMeta?.coverUrl) || cr.coverUrl || effectiveHostAvatar;
    const effectiveTitle = (isSelf && roomMeta?.roomName) || cr.title;
    const effectiveSeatCount = normalizeRoomSeatCount(cr.seatCount || 8);
    const effectiveTheme =
      normalizeRoomTheme(cr.roomThemeId) ||
      normalizeRoomTheme(localMatch?.roomThemeId) ||
      normalizeRoomTheme(safeStorageGet(`waki_room_theme_${cr.roomId}`));
    const effectiveBossMode =
      typeof cr.isBossMode === 'boolean'
        ? cr.isBossMode
        : typeof localMatch?.isBossMode === 'boolean'
        ? localMatch.isBossMode
        : safeStorageGet(`waki_room_boss_${cr.roomId}`) === '0'
        ? false
        : true;

    mergedById.set(cr.roomId, {
      id: cr.roomId,
      hostUid: cr.hostUid,
      roomIdCode: cr.roomIdCode || cr.hostUid,
      title: effectiveTitle,
      hostName: effectiveHostName,
      hostAvatar: effectiveHostAvatar,
      coverUrl: effectiveCover,
      listenerCount: Math.max(1, cr.listenerCount || 1),
      createdAt: cr.createdAtMs || Date.now(),
      createdAgoLabel: 'Live now',
      countryFlag: cr.countryFlag || 'IN',
      flagPosition: 'left',
      category: isSelf ? 'mine' : 'popular',
      posterType: cr.posterType || 'real_user',
      isNew: Date.now() - (cr.createdAtMs || 0) < 24 * 3600 * 1000,
      levelBadge: 'Lv.1',
      roomNotice:
        cr.roomNotice ||
        `Welcome to ${effectiveTitle}! Grab an open mic seat & chat live!`,
      seatCount: effectiveSeatCount,
      ...(effectiveTheme ? { roomThemeId: effectiveTheme } : {}),
      isBossMode: effectiveBossMode,
      seats:
        localMatch && localMatch.seats && localMatch.seats.length === effectiveSeatCount
          ? localMatch.seats
          : createEmptySpeakerSeats(
              cr.hostUid,
              effectiveHostName,
              effectiveHostAvatar,
              effectiveSeatCount
            ),
    });
  }

  for (const lr of localRooms) {
    if (!mergedById.has(lr.id)) {
      // Only include locally cached rooms that belong to the signed-in user (until synced) or valid 8-digit user rooms
      if (lr.hostUid === rawUid || /^room-user-[1-9][0-9]{7}$/.test(lr.id)) {
        mergedById.set(lr.id, lr);
      }
    }
  }

  return Array.from(mergedById.values()).sort((a, b) => b.createdAt - a.createdAt);
}

export function hasCurrentUserCreatedLiveRoom(userProfile?: UserProfileData): boolean {
  const current = userProfile || loadGlobalCurrentUser();
  if (!current.uid) return false;
  const selfRoomId = `room-user-${current.uid}`;
  const rooms = loadPersistedLiveRooms(current);
  return rooms.some((r) => r.id === selfRoomId || r.hostUid === current.uid);
}

export function savePersistedLiveRooms(rooms: RoomItem[]) {
  try {
    const clean = rooms.filter(
      (r) =>
        r &&
        r.id &&
        r.id !== 'room-user-00000000' &&
        !LEGACY_SEEDED_FAKE_ROOM_IDS.has(r.id)
    );
    localStorage.setItem(LIVE_ROOMS_STORAGE_KEY, JSON.stringify(clean));
    emitRankingUpdated();
  } catch {
    // ignore
  }
}

export function syncRealLiveRoomMeta(
  roomId: string,
  patch: {
    title?: string;
    coverUrl?: string;
    roomNotice?: string;
    countryFlag?: 'IN' | 'NONE';
    seatCount?: number;
    roomThemeId?: 'disco_default' | 'royal_gold' | 'emerald_palace' | 'cosmic_velvet' | 'uae_national';
    isBossMode?: boolean;
  },
  userProfile?: UserProfileData
) {
  const current = userProfile || loadGlobalCurrentUser();
  if (patch.seatCount !== undefined) {
    try {
      localStorage.setItem(
        `waki_room_seat_count_${roomId}`,
        String(normalizeRoomSeatCount(patch.seatCount))
      );
    } catch {
      // ignore
    }
  }
  if (patch.roomThemeId !== undefined) {
    try {
      localStorage.setItem(`waki_room_theme_${roomId}`, patch.roomThemeId);
    } catch {
      // ignore
    }
  }
  if (patch.isBossMode !== undefined) {
    try {
      localStorage.setItem(`waki_room_boss_${roomId}`, patch.isBossMode ? '1' : '0');
    } catch {
      // ignore
    }
  }

  const rooms = loadPersistedLiveRooms(current);
  let idx = rooms.findIndex((r) => r.id === roomId);
  const savedSeats = normalizeRoomSeatCount(
    patch.seatCount ?? safeStorageGet(`waki_room_seat_count_${roomId}`) ?? 8
  );
  const savedTheme =
    normalizeRoomTheme(patch.roomThemeId) ??
    normalizeRoomTheme(safeStorageGet(`waki_room_theme_${roomId}`));
  const rawBoss = safeStorageGet(`waki_room_boss_${roomId}`);
  const savedBoss =
    patch.isBossMode !== undefined ? patch.isBossMode : rawBoss === '0' ? false : true;

  if (idx < 0) {
    if (current.uid && roomId === `room-user-${current.uid}`) {
      const bootstrapped = buildCurrentUserRealRoom(current, savedSeats);
      rooms.unshift(bootstrapped);
      idx = 0;
    } else {
      return;
    }
  }

  const baseRoom = rooms[idx];
  const updatedRoom: RoomItem = {
    ...baseRoom,
    ...(patch.title !== undefined && patch.title.trim() ? { title: patch.title.trim() } : {}),
    ...(patch.coverUrl !== undefined && patch.coverUrl.trim() ? { coverUrl: patch.coverUrl.trim() } : {}),
    ...(patch.roomNotice !== undefined ? { roomNotice: patch.roomNotice } : {}),
    ...(patch.countryFlag !== undefined ? { countryFlag: patch.countryFlag } : {}),
    seatCount: savedSeats,
    ...(savedTheme ? { roomThemeId: savedTheme } : {}),
    isBossMode: savedBoss,
    seats:
      baseRoom.seats && baseRoom.seats.length === savedSeats
        ? baseRoom.seats
        : createEmptySpeakerSeats(
            baseRoom.hostUid || current.uid || roomId,
            current.nickname || baseRoom.hostName,
            current.avatar || baseRoom.hostAvatar,
            savedSeats
          ),
  };
  rooms[idx] = updatedRoom;
  savePersistedLiveRooms(rooms);

  const activity = loadActivity();
  if (activity.roomScores[roomId]) {
    if (patch.title?.trim()) activity.roomScores[roomId].title = patch.title.trim();
    if (patch.coverUrl?.trim()) {
      activity.roomScores[roomId].coverUrl = patch.coverUrl.trim();
      activity.roomScores[roomId].avatar = patch.coverUrl.trim();
    }
    saveActivity(activity);
  }

  // If the current authenticated user owns this room, sync edits to Cloud Firestore (/rooms/{roomId})
  if (current.uid && (updatedRoom.hostUid === current.uid || roomId === `room-user-${current.uid}`)) {
    void upsertCloudLiveRoom({
      hostUid: current.uid,
      title: updatedRoom.title,
      hostName: current.nickname || updatedRoom.hostName,
      hostAvatar: current.avatar || updatedRoom.hostAvatar,
      coverUrl: updatedRoom.coverUrl || current.avatar,
      roomNotice: updatedRoom.roomNotice,
      countryFlag: updatedRoom.countryFlag,
      seatCount: savedSeats,
      roomThemeId: savedTheme,
      isBossMode: savedBoss,
      liveHeatScore: activity.roomScores[roomId]?.daily || 0,
      defaultAvatarFallback: ASSETS.BOY_CHIN_AVATAR,
    });
  }
}

export function upsertCurrentUserLiveRoom(
  params: {
    title: string;
    roomNotice?: string;
    coverUrl?: string;
    posterType?: RoomItem['posterType'];
    seatCount?: number;
    roomThemeId?: 'disco_default' | 'royal_gold' | 'emerald_palace' | 'cosmic_velvet' | 'uae_national';
    isBossMode?: boolean;
  },
  userProfile?: UserProfileData
): RoomItem {
  const current = userProfile || loadGlobalCurrentUser();
  const rawUid = current.uid || '00000000';
  const cleanUid = rawUid.replace(/[^0-9A-Za-z]/g, '') || '00000000';
  const roomId = `room-user-${cleanUid}`;
  const hostName = current.nickname || 'Star Host';
  const hostAvatar = current.avatar || ASSETS.BOY_CHIN_AVATAR;
  const cleanTitle = params.title.trim() || `${hostName}'s Party`;
  const cleanNotice =
    params.roomNotice?.trim() ||
    `Welcome to ${cleanTitle}! Live mic seats open — join the party & send gifts!`;
  const targetSeats = normalizeRoomSeatCount(params.seatCount || 8);
  const targetTheme =
    normalizeRoomTheme(params.roomThemeId) ??
    normalizeRoomTheme(safeStorageGet(`waki_room_theme_${roomId}`));
  const rawBoss = safeStorageGet(`waki_room_boss_${roomId}`);
  const targetBoss =
    params.isBossMode !== undefined ? params.isBossMode : rawBoss === '0' ? false : true;

  try {
    localStorage.setItem(`waki_room_seat_count_${roomId}`, String(targetSeats));
    if (targetTheme) {
      localStorage.setItem(`waki_room_theme_${roomId}`, targetTheme);
    }
    localStorage.setItem(`waki_room_boss_${roomId}`, targetBoss ? '1' : '0');
  } catch {
    // ignore
  }

  const rooms = loadPersistedLiveRooms(current);
  const existingIdx = rooms.findIndex((r) => r.id === roomId);
  const savedMeta = readCustomRoomMetaSnapshot(roomId);
  const resolvedCover =
    params.coverUrl?.trim() ||
    savedMeta?.coverUrl ||
    (existingIdx >= 0 ? rooms[existingIdx].coverUrl : undefined) ||
    hostAvatar;

  const nextRoom: RoomItem =
    existingIdx >= 0
      ? {
          ...rooms[existingIdx],
          hostUid: rawUid,
          coverUrl: resolvedCover,
          title: cleanTitle,
          hostName,
          hostAvatar,
          posterType: 'real_user',
          roomNotice: cleanNotice,
          seatCount: targetSeats,
          ...(targetTheme ? { roomThemeId: targetTheme } : {}),
          isBossMode: targetBoss,
          seats: createEmptySpeakerSeats(rawUid, hostName, hostAvatar, targetSeats),
          createdAt: Date.now(),
          createdAgoLabel: 'Live now',
          isNew: true,
        }
      : {
          ...buildCurrentUserRealRoom(current, targetSeats),
          coverUrl: resolvedCover,
          title: cleanTitle,
          roomNotice: cleanNotice,
          seatCount: targetSeats,
          ...(targetTheme ? { roomThemeId: targetTheme } : {}),
          isBossMode: targetBoss,
          createdAt: Date.now(),
          createdAgoLabel: 'Live now',
        };

  if (existingIdx >= 0) {
    rooms[existingIdx] = nextRoom;
  } else {
    rooms.unshift(nextRoom);
  }
  savePersistedLiveRooms(rooms);

  const activity = loadActivity();
  const currentDailyHeat = activity.roomScores[roomId]?.daily || 0;
  if (!activity.roomScores[roomId]) {
    activity.roomScores[roomId] = {
      roomId,
      title: nextRoom.title,
      hostUid: rawUid,
      hostName: nextRoom.hostName,
      avatar: resolvedCover,
      coverUrl: resolvedCover,
      daily: 0,
      weekly: 0,
      monthly: 0,
    };
    saveActivity(activity);
  } else {
    activity.roomScores[roomId].title = nextRoom.title;
    activity.roomScores[roomId].hostName = nextRoom.hostName;
    activity.roomScores[roomId].avatar = resolvedCover;
    activity.roomScores[roomId].coverUrl = resolvedCover;
    saveActivity(activity);
  }

  // Persist user's room to Cloud Firestore (/rooms/room-user-{uid}) so every user sees it live!
  if (rawUid !== '00000000') {
    void upsertCloudLiveRoom({
      hostUid: rawUid,
      title: nextRoom.title,
      hostName: nextRoom.hostName,
      hostAvatar: nextRoom.hostAvatar,
      coverUrl: resolvedCover,
      roomNotice: nextRoom.roomNotice,
      countryFlag: nextRoom.countryFlag,
      posterType: 'real_user',
      seatCount: targetSeats,
      roomThemeId: targetTheme,
      isBossMode: targetBoss,
      listenerCount: 1,
      liveHeatScore: currentDailyHeat,
      isPublic: true,
      isLive: true,
      defaultAvatarFallback: ASSETS.BOY_CHIN_AVATAR,
    }).catch((err) => {
      console.warn('Deferred cloud live room sync:', err);
    });
  }

  return nextRoom;
}

export function getRealLiveRoomsWithRanks(
  roomsInput?: RoomItem[],
  userProfile?: UserProfileData
): LiveRoomWithRank[] {
  const current = userProfile || loadGlobalCurrentUser();
  const rooms =
    roomsInput !== undefined
      ? roomsInput.filter(
          (r) => r && r.id !== 'room-user-00000000' && !LEGACY_SEEDED_FAKE_ROOM_IDS.has(r.id)
        )
      : loadPersistedLiveRooms(current);
  const activity = loadActivity();
  const selfRoomId = current.uid
    ? `room-user-${current.uid.replace(/[^0-9A-Za-z]/g, '')}`
    : '';

  const enriched = rooms.map((room) => {
    const cloudDoc = cloudLiveRoomsCache.find((cr) => cr.roomId === room.id);
    const storedScore = activity.roomScores[room.id]?.daily || 0;
    const liveHeatScore = Math.max(0, storedScore, cloudDoc?.liveHeatScore || 0);
    const levelNum = computeRealRoomLevel(liveHeatScore);

    const occupiedSeats = (room.seats || []).filter(
      (s) => Boolean(s.avatar && String(s.avatar).trim().length > 0)
    ).length;
    const realLiveCount = Math.max(1, occupiedSeats, cloudDoc?.listenerCount || 1);

    const rocketState = getRoomRocketState(room.id).state;
    const hasRocketLive =
      rocketState.totalCycleXp > 0 ||
      rocketState.activeLevel > 1 ||
      (Array.isArray(rocketState.launchedLevels) && rocketState.launchedLevels.length > 0);

    const isSelfHosted = Boolean(
      current.uid && (room.id === selfRoomId || room.hostUid === current.uid)
    );
    const savedMeta = readCustomRoomMetaSnapshot(room.id);

    return {
      ...room,
      hostName: isSelfHosted ? current.nickname || room.hostName : room.hostName,
      hostAvatar: isSelfHosted ? current.avatar || room.hostAvatar : room.hostAvatar,
      coverUrl:
        (isSelfHosted && savedMeta?.coverUrl) ||
        room.coverUrl ||
        (isSelfHosted ? current.avatar || room.hostAvatar : room.hostAvatar),
      title: (isSelfHosted && savedMeta?.roomName) || room.title,
      levelBadge: `Lv.${levelNum}`,
      listenerCount: realLiveCount,
      liveHeatScore,
      liveRank: 99,
      hasRocketLive,
      isUserHosted: isSelfHosted,
    };
  });

  // Assign liveRank strictly by real liveHeatScore descending
  const sortedByHeat = [...enriched].sort((a, b) => {
    if (b.liveHeatScore !== a.liveHeatScore) return b.liveHeatScore - a.liveHeatScore;
    return b.createdAt - a.createdAt;
  });
  const rankMap = new Map<string, number>();
  sortedByHeat.forEach((r, idx) => {
    rankMap.set(r.id, idx + 1);
  });

  return enriched.map((r) => ({
    ...r,
    liveRank: rankMap.get(r.id) || 99,
  }));
}

export interface RoomContributionRankedUser {
  rank: number;
  uid: string;
  name: string;
  avatar: string;
  vipLevel: number;
  score: number;
  isCurrentUser: boolean;
}

export function getRealRoomContributionSnapshot(
  roomId: string,
  period: RankingPeriod,
  currentUserOverride?: UserProfileData
): {
  list: RoomContributionRankedUser[];
  myRank: number | null;
  myScore: number;
} {
  const current = currentUserOverride || loadGlobalCurrentUser();
  const myUid = current.uid || '00000000';
  const contribMap = loadRoomContributorsMap();
  const roomUsers = contribMap[roomId] ? Object.values(contribMap[roomId]) : [];

  const sorted = roomUsers
    .map((item) => {
      const isMe = myUid !== '00000000' && item.uid === myUid;
      return {
        uid: item.uid,
        name: isMe ? current.nickname || item.name : item.name,
        avatar: isMe ? current.avatar || item.avatar : item.avatar,
        vipLevel: item.vipLevel || 2,
        score: item[period] || 0,
        isCurrentUser: isMe,
      };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score);

  const list: RoomContributionRankedUser[] = sorted.map((item, idx) => ({
    ...item,
    rank: idx + 1,
  }));

  const mine = list.find((u) => u.isCurrentUser);
  return {
    list,
    myRank: mine ? mine.rank : null,
    myScore: mine ? mine.score : 0,
  };
}


