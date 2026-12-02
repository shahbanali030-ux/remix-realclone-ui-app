import React, { useState, useEffect, useRef, useCallback } from 'react';
import { ASSETS, RoomItem } from './data/mockData';
import { HeroLuckyDrawBanner } from './components/HeroLuckyDrawBanner';
import { RankingCardsRow } from './components/RankingCardsRow';
import { WalletProfileView } from './components/WalletProfileView';
import {
  CSRoomPoster,
  CoinSellerPoster,
  AloneRoomPoster,
  FruitGamePoster,
  IndiaFlagIcon,
} from './components/RoomCoverPosters';
import {
  ActiveRoomModal,
  LuckyDrawModal,
  FruitGameModal,
  RankingModal,
  type MinimizedRoomSnapshot,
} from './components/InteractiveModals';
import { AllRoomsRocketBanner } from './components/RoomRocketLaunchEffects';
import { RoomRocketStageDrawModal } from './components/RoomRocketStageDrawModal';
import {
  ALL_ROOMS_BANNER_DURATION_MS,
  ROCKET_LAUNCH_SHOW_DURATION_MS,
  claimRocketBannerLuckyBonus,
  type RealRocketLaunchBroadcastEvent,
} from './data/roomRocketStore';
import { loadPersistedRoomMeta } from './components/RoomInformationModal';
import { GiftRankingModal } from './components/GiftRankingModal';
import type { User as FirebaseUser } from 'firebase/auth';
import {
  AuthLoginFlow,
  BestRewardModal,
  RoomEntryZoomOverlay,
  DEFAULT_USER_PROFILE,
  FrameAnimationStyle,
  UserProfileData,
  buildProfileFromCloudAccount,
  loadGlobalCurrentUser,
  syncGlobalCurrentUser,
} from './components/AuthLoginFlow';
import { WeeklySignInModal } from './components/WeeklySignInModal';
import {
  ShopModal,
  ShopCatalogItem,
  ProfileAvatarFrameRenderer,
  PublishedStoreAsset,
} from './components/ShopAdminSystem';
import { YamiStarSuperAdminModal } from './components/YamiStarSuperAdminModal';
import { VipNobleAdminPanel } from './components/VipNobleAdminPanel';
import { classifyButtonSound, playUIClick } from './utils/uiSound';
import { InstantAssetWarmVault, resolveAssetUrl } from './utils/assetRegistry';
import { shouldRenderFrame60Fps, useDebouncedValue, useTapCooldownGuard } from './utils/mobilePerf';
import {
  UserProfileHomepageModal,
  type ProfileLookupTarget,
} from './components/UserProfileHomepageModal';
import {
  ingestCloudPublicUsers,
  recordShopItemUnlockedForCurrentUser,
  resolveFullUserProfile,
} from './data/userProfileStore';
import { SvipCenterModal } from './components/SvipCenterModal';
import { EventsCenterView } from './components/EventsCenterView';
import { CpRankingModal } from './components/CpRankingModal';
import { FamilyRankingModal } from './components/FamilyRankingModal';
import {
  FamilyWeeklyCenterModal,
  type FamilyWeeklyScreenMode,
} from './components/FamilyWeeklyCenterModal';
import { MedalOfHonorModal } from './components/MedalOfHonorModal';
import {
  getLocalUserMedalSyncPayload,
  ingestCloudUserMedals,
} from './data/medalKitStore';
import {
  buildCurrentUserRealRoom,
  formatRankingScore,
  getRealLiveRoomsWithRanks,
  hasCurrentUserCreatedLiveRoom,
  ingestCloudGiftEvents,
  ingestCloudLiveRooms,
  loadPersistedLiveRooms,
  syncRealLiveRoomMeta,
  upsertCurrentUserLiveRoom,
} from './data/rankingStore';
import {
  AUTH_STATE_TIMEOUT_MS,
  BLUEPRINT_LIMITS,
  auth,
  compressImageFileToDataUrl,
  detectLoginProviderFromUser,
  encodeShopFrameStyleForCloud,
  ensureStarterPinFramesInBackpack,
  fetchExistingCloudUserAccount,
  hasFreshFirebaseAccessToken,
  isUsableRenderMediaUrl,
  resolveCustomFrameMediaUrl,
  signOutFirebaseAccount,
  subscribeFirebaseAuth,
  subscribeToPublicCloudCollections,
  subscribeToRealShopCatalog,
  subscribeToRealUserBackpack,
  syncCloudUserMutableState,
  type CloudUserAccountDoc,
  type ExactShopCategoryId,
  type RealUserBackpackItem,
} from './lib/firebase';

const CHECKIN_CONFETTI_PARTICLES = [
  { tx: '-26px', tyPeak: '-16px', tyEnd: '12px', rot: '-210deg', scale: '1.05', delay: '0s', dur: '0.68s' },
  { tx: '-18px', tyPeak: '-22px', tyEnd: '6px', rot: '-150deg', scale: '0.9', delay: '0.02s', dur: '0.72s' },
  { tx: '-9px', tyPeak: '-24px', tyEnd: '14px', rot: '-95deg', scale: '1.1', delay: '0.01s', dur: '0.75s' },
  { tx: '8px', tyPeak: '-24px', tyEnd: '13px', rot: '110deg', scale: '1', delay: '0.03s', dur: '0.7s' },
  { tx: '19px', tyPeak: '-21px', tyEnd: '8px', rot: '165deg', scale: '0.95', delay: '0.01s', dur: '0.74s' },
  { tx: '27px', tyPeak: '-14px', tyEnd: '14px', rot: '220deg', scale: '1.08', delay: '0.04s', dur: '0.69s' },
  { tx: '-29px', tyPeak: '-5px', tyEnd: '22px', rot: '-245deg', scale: '0.85', delay: '0.03s', dur: '0.66s' },
  { tx: '-14px', tyPeak: '-8px', tyEnd: '25px', rot: '-180deg', scale: '1', delay: '0.05s', dur: '0.76s' },
  { tx: '0px', tyPeak: '-18px', tyEnd: '26px', rot: '140deg', scale: '0.88', delay: '0.02s', dur: '0.78s' },
  { tx: '15px', tyPeak: '-9px', tyEnd: '24px', rot: '195deg', scale: '1.02', delay: '0.04s', dur: '0.73s' },
  { tx: '29px', tyPeak: '-4px', tyEnd: '21px', rot: '255deg', scale: '0.86', delay: '0.02s', dur: '0.67s' },
  { tx: '-21px', tyPeak: '-12px', tyEnd: '19px', rot: '-165deg', scale: '0.92', delay: '0.06s', dur: '0.71s' },
];

function safeStorageGet(key: string): string | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage.getItem(key) : null;
  } catch {
    return null;
  }
}

function safeStorageSet(key: string, value: string): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(key, value);
    }
  } catch {
    // ignore storage errors
  }
}

function safeStorageRemove(key: string): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(key);
    }
  } catch {
    // ignore storage errors
  }
}

export default function App() {
  const [userProfile, setUserProfile] = useState<UserProfileData>(() =>
    loadGlobalCurrentUser()
  );

  // Immediately show preview screen (0ms delay); cloud session refreshes silently in background.
  const [isAuthReady, setIsAuthReady] = useState<boolean>(true);
  const [hasLiveFirebaseSession, setHasLiveFirebaseSession] = useState<boolean>(() =>
    hasFreshFirebaseAccessToken(auth.currentUser)
  );
  const [pendingFirebaseUser, setPendingFirebaseUser] = useState<FirebaseUser | null>(null);
  const explicitLogoutInProgressRef = useRef<boolean>(false);
  const lastLocalMutationMsRef = useRef<number>(0);
  const pushedInitialRoomSyncUidRef = useRef<string>('');
  const [medalSyncTick, setMedalSyncTick] = useState<number>(0);

  const sanitizeUntouchedStarterState = useCallback(
    (uid: string, rawCoins: number, rawStreak: number): { coins: number; streak: number } => {
      if (!uid) {
        return { coins: 0, streak: 0 };
      }
      const migrationKey = `waki_starter_reset_v3_${uid}`;
      try {
        if (localStorage.getItem(migrationKey) === '1') {
          return {
            coins: Math.max(0, Math.floor(rawCoins)),
            streak: Math.max(0, Math.floor(rawStreak)),
          };
        }
        const resolved = resolveFullUserProfile({ uid });
        const isLegacyStarterBalance =
          rawCoins === 3015000 || rawCoins === 3165000 || rawCoins === 3065000;
        localStorage.setItem(migrationKey, '1');
        if (resolved.expPoints === 0 && isLegacyStarterBalance) {
          localStorage.setItem(`waki_user_coins_${uid}`, '0');
          localStorage.setItem(`waki_checkin_streak_${uid}`, '0');
          return { coins: 0, streak: 0 };
        }
      } catch {
        // ignore storage errors
      }
      return {
        coins: Math.max(0, Math.floor(rawCoins)),
        streak: Math.max(0, Math.floor(rawStreak)),
      };
    },
    []
  );

  const [userCoins, setUserCoins] = useState<number>(() => {
    const initialUser = loadGlobalCurrentUser();
    if (initialUser.uid) {
      const scoped = safeStorageGet(`waki_user_coins_${initialUser.uid}`);
      if (scoped) {
        const parsed = parseInt(scoped, 10);
        if (Number.isFinite(parsed)) {
          const resolved = resolveFullUserProfile({ uid: initialUser.uid });
          const migKey = `waki_starter_reset_v3_${initialUser.uid}`;
          if (
            safeStorageGet(migKey) !== '1' &&
            resolved.expPoints === 0 &&
            (parsed === 3015000 || parsed === 3165000 || parsed === 3065000)
          ) {
            return 0;
          }
          return Math.max(0, parsed);
        }
      }
    }
    return 0;
  });

  useEffect(() => {
    if (userProfile.uid) {
      try {
        localStorage.setItem(`waki_user_coins_${userProfile.uid}`, String(userCoins));
      } catch {
        // ignore
      }
    }
  }, [userCoins, userProfile.uid]);

  useEffect(() => {
    syncGlobalCurrentUser(userProfile);
  }, [userProfile]);

  // Real Firebase Auth Listener with Timeout & Seamless Permanent Session Continuity:
  // Never blocks unauthenticated users; restores permanent 8-digit UID from Cloud Firestore / permanent mirror.
  useEffect(() => {
    let active = true;

    const resetToSignedOutState = () => {
      if (!active) return;
      setHasLiveFirebaseSession(false);
      setPendingFirebaseUser(null);
      const direct = loadGlobalCurrentUser();
      setUserProfile(direct);
      setIsAuthReady(true);
    };

    const preserveOrResetWhenNoLiveToken = (_expectedAuthUid?: string) => {
      if (!active) return;
      setHasLiveFirebaseSession(false);
      setPendingFirebaseUser(null);
      const saved = loadGlobalCurrentUser();
      setUserProfile(saved);
      setIsAuthReady(true);
    };

    const unsubAuth = subscribeFirebaseAuth({
      timeoutMs: AUTH_STATE_TIMEOUT_MS,
      onTimeout: () => {
        if (!active) return;
        if (!auth.currentUser) {
          preserveOrResetWhenNoLiveToken();
        } else {
          setHasLiveFirebaseSession(hasFreshFirebaseAccessToken(auth.currentUser));
          setIsAuthReady(true);
        }
      },
      onExpiredCachedSession: (expiredAuthUid) => {
        preserveOrResetWhenNoLiveToken(expiredAuthUid);
      },
      onError: () => {
        preserveOrResetWhenNoLiveToken();
      },
      onUser: async (fbUser) => {
        if (!active) return;
        if (!fbUser) {
          preserveOrResetWhenNoLiveToken();
          return;
        }

        explicitLogoutInProgressRef.current = false;
        setHasLiveFirebaseSession(hasFreshFirebaseAccessToken(fbUser));
        try {
          const existingCloud = await fetchExistingCloudUserAccount(fbUser.uid);
          if (!active) return;
          if (existingCloud) {
            ingestCloudUserMedals(existingCloud.appUid, existingCloud);
            const providerMeta = detectLoginProviderFromUser(fbUser);
            const restored = syncGlobalCurrentUser(
              buildProfileFromCloudAccount(
                existingCloud,
                providerMeta.contactLabel,
                providerMeta.loginMethod
              )
            );
            const sanitized = sanitizeUntouchedStarterState(
              existingCloud.appUid,
              existingCloud.coins,
              existingCloud.checkInStreak
            );
            void ensureStarterPinFramesInBackpack({
              ownerAppUid: existingCloud.appUid,
              isNewAccount: false,
              activeFrameStyle: restored.equippedFrame || restored.frameStyle,
            });
            setPendingFirebaseUser(null);
            setUserProfile(restored);
            setUserCoins(sanitized.coins);
            setCheckInStreak(sanitized.streak);
            setIsAuthReady(true);
          } else {
            // First-time Google / Facebook / Mobile OTP account awaiting one-time permanent ID setup
            setPendingFirebaseUser((prev) => (prev?.uid === fbUser.uid ? prev : fbUser));
            setUserProfile((prev) =>
              prev.isLoggedIn ? prev : { ...loadGlobalCurrentUser(), isLoggedIn: true }
            );
            setIsAuthReady(true);
          }
        } catch (err) {
          console.warn('Cloud account session restore deferred:', err);
          if (!active) return;
          preserveOrResetWhenNoLiveToken(fbUser.uid);
        }
      },
    });

    return () => {
      active = false;
      unsubAuth();
    };
  }, [sanitizeUntouchedStarterState]);

  // Real-Time Cloud Firestore Subscriptions (Strictly Gated on Live Authenticated Firebase Session)
  useEffect(() => {
    if (
      !isAuthReady ||
      !hasLiveFirebaseSession ||
      !userProfile.isLoggedIn ||
      !userProfile.authUid
    ) {
      return;
    }
    const unsubCloud = subscribeToPublicCloudCollections({
      onRoomsSnapshot: (cloudRooms) => {
        ingestCloudLiveRooms(cloudRooms);
      },
      onUsersSnapshot: (cloudUsers) => {
        ingestCloudPublicUsers(cloudUsers);
        for (const cu of cloudUsers) {
          if (cu.appUid) {
            ingestCloudUserMedals(cu.appUid, cu);
          }
        }
        const selfCloud = cloudUsers.find(
          (cu) => cu.authUid === userProfile.authUid && cu.appUid === userProfile.uid
        );
        if (selfCloud && Date.now() - lastLocalMutationMsRef.current > 2500) {
          setUserCoins((prev) => (prev === selfCloud.coins ? prev : selfCloud.coins));
          setCheckInStreak((prev) =>
            prev === selfCloud.checkInStreak ? prev : selfCloud.checkInStreak
          );
          setUserProfile((prev) => {
            if (!prev.isLoggedIn || prev.uid !== selfCloud.appUid) return prev;
            const safeLoginMethod =
              prev.loginMethod === 'facebook' || prev.loginMethod === 'phone'
                ? prev.loginMethod
                : 'google';
            const rebuilt = buildProfileFromCloudAccount(
              selfCloud,
              prev.phoneOrEmail,
              safeLoginMethod
            );
            const nextFrame = rebuilt.equippedFrame || rebuilt.frameStyle;
            const curFrame = prev.equippedFrame || prev.frameStyle;
            const changed =
              prev.nickname !== rebuilt.nickname ||
              prev.birthday !== rebuilt.birthday ||
              prev.country !== rebuilt.country ||
              prev.bio !== rebuilt.bio ||
              prev.avatar !== rebuilt.avatar ||
              curFrame !== nextFrame ||
              (prev.vipLevel || 0) !== (rebuilt.vipLevel || 0) ||
              Boolean(prev.hasClaimedBestReward) !== Boolean(rebuilt.hasClaimedBestReward);
            if (!changed) return prev;
            return syncGlobalCurrentUser({
              ...prev,
              nickname: rebuilt.nickname,
              birthday: rebuilt.birthday,
              country: rebuilt.country,
              bio: rebuilt.bio,
              avatar: rebuilt.avatar,
              frameStyle: rebuilt.frameStyle,
              equippedFrame: rebuilt.equippedFrame,
              customFrameUrl: rebuilt.customFrameUrl ?? prev.customFrameUrl,
              vipLevel: rebuilt.vipLevel,
              hasClaimedBestReward: rebuilt.hasClaimedBestReward,
            });
          });
        }
      },
      onGiftsSnapshot: (cloudGifts) => {
        ingestCloudGiftEvents(cloudGifts);
      },
    });
    return () => {
      unsubCloud();
    };
  }, [
    isAuthReady,
    hasLiveFirebaseSession,
    userProfile.isLoggedIn,
    userProfile.authUid,
    userProfile.uid,
  ]);

  // Root-Level Cloud Sync for Real Shop Catalog & Signed-In User's My Backpack
  // Ensures Public Live (`ais-pre`) immediately hydrates all equipped Frames, Cars & Entry Effects without opening Shop!
  useEffect(() => {
    if (!isAuthReady || !userProfile.isLoggedIn || !userProfile.uid) {
      return;
    }

    const reconcileEquippedBackpackToProfile = (bpItems: RealUserBackpackItem[]) => {
      if (!Array.isArray(bpItems) || bpItems.length === 0) return;
      const nowMs = Date.now();
      const activeItems = bpItems.filter((it) => it.expiresAtMs === 0 || it.expiresAtMs > nowMs);
      const eqFrame = activeItems.find(
        (it) => it.shopCategory === 'profile_photo_frame' && it.isEquipped
      );
      const eqCar = activeItems.find((it) => it.shopCategory === 'car' && it.isEquipped);
      const eqEntrance = activeItems.find(
        (it) => it.shopCategory === 'entrance_show' && it.isEquipped
      );
      const eqRing = activeItems.find((it) => it.shopCategory === 'ring' && it.isEquipped);
      const eqKeepsake = activeItems.find(
        (it) => it.shopCategory === 'keepsake' && it.isEquipped
      );
      const eqLucky = activeItems.find(
        (it) => it.shopCategory === 'lucky_account' && it.isEquipped
      );
      const eqCardBg = activeItems.find(
        (it) => it.shopCategory === 'profile_card_bg' && it.isEquipped
      );
      const eqBubble = activeItems.find((it) => it.shopCategory === 'bubble' && it.isEquipped);

      setUserProfile((prev) => {
        if (!prev.isLoggedIn || prev.uid !== userProfile.uid) return prev;
        const wasExplicitlyNone =
          prev.equippedFrame === 'none' || (!prev.equippedFrame && prev.frameStyle === 'none');

        let nextFrameStyle: FrameAnimationStyle = (prev.equippedFrame ||
          prev.frameStyle ||
          'pin_frame_1') as FrameAnimationStyle;
        if (!wasExplicitlyNone && eqFrame) {
          nextFrameStyle = encodeShopFrameStyleForCloud(eqFrame.itemId) as FrameAnimationStyle;
        }

        const isPinStarter =
          nextFrameStyle === 'pin_frame_1' ||
          nextFrameStyle === 'pin_frame_2' ||
          nextFrameStyle === 'pin_frame_3' ||
          nextFrameStyle === 'pin_frame_4';

        const nextCustomFrameUrl =
          nextFrameStyle === 'none' || isPinStarter
            ? null
            : resolveCustomFrameMediaUrl(
                nextFrameStyle,
                prev.uid,
                (eqFrame && isUsableRenderMediaUrl(eqFrame.mediaUrl)
                  ? eqFrame.mediaUrl
                  : null) || prev.customFrameUrl
              );

        const prevBp =
          prev.equippedBackpackItems || DEFAULT_USER_PROFILE.equippedBackpackItems!;
        const nextBp = {
          ...prevBp,
          frame:
            nextFrameStyle === 'none'
              ? null
              : isPinStarter
              ? `pin-anim-frame-${nextFrameStyle.slice(-1)}`
              : eqFrame?.itemId ?? prevBp.frame ?? null,
          car: eqCar ? eqCar.itemId : prevBp.car ?? null,
          entrance: eqEntrance ? eqEntrance.itemId : prevBp.entrance ?? null,
          entry_effect: eqEntrance ? eqEntrance.itemId : prevBp.entry_effect ?? null,
          ring: eqRing ? eqRing.itemId : prevBp.ring ?? null,
          keepsake: eqKeepsake ? eqKeepsake.itemId : prevBp.keepsake ?? null,
          lucky_account: eqLucky ? eqLucky.itemId : prevBp.lucky_account ?? null,
          profile_card_bg: eqCardBg ? eqCardBg.itemId : prevBp.profile_card_bg ?? null,
          bubble: eqBubble ? eqBubble.itemId : prevBp.bubble ?? null,
        };

        const playableEntry = eqEntrance || eqCar;
        const nextCustomCarUrl =
          eqCar && isUsableRenderMediaUrl(eqCar.mediaUrl)
            ? eqCar.mediaUrl
            : prev.customCarUrl ?? null;
        const nextEntryEffectUrl =
          playableEntry && isUsableRenderMediaUrl(playableEntry.mediaUrl)
            ? playableEntry.mediaUrl
            : prev.equippedEntryEffectUrl ?? null;
        const nextEntryEffectFormat =
          playableEntry?.mediaFormat ?? prev.equippedEntryEffectFormat ?? null;
        const nextEntryEffectName =
          playableEntry?.name ?? prev.equippedEntryEffectName ?? null;
        const nextTitleTag = eqLucky
          ? eqLucky.specialNumber || eqLucky.name
          : prev.equippedTitleTag;

        const nextEquippedCar = eqCar ? eqCar.itemId : prev.equippedCar ?? null;
        const nextEquippedEntrance = eqEntrance
          ? eqEntrance.itemId
          : prev.equippedEntrance ?? null;
        const nextEquippedRing = eqRing ? eqRing.itemId : prev.equippedRing ?? null;
        const nextEquippedBadge = eqKeepsake
          ? eqKeepsake.itemId
          : prev.equippedBadge ?? null;

        if (
          prev.frameStyle === nextFrameStyle &&
          prev.equippedFrame === nextFrameStyle &&
          (prev.customFrameUrl ?? null) === (nextCustomFrameUrl ?? null) &&
          (prev.equippedCar ?? null) === (nextEquippedCar ?? null) &&
          (prev.customCarUrl ?? null) === (nextCustomCarUrl ?? null) &&
          (prev.equippedEntrance ?? null) === (nextEquippedEntrance ?? null) &&
          (prev.equippedEntryEffectUrl ?? null) === (nextEntryEffectUrl ?? null) &&
          prevBp.frame === nextBp.frame &&
          prevBp.car === nextBp.car &&
          prevBp.entrance === nextBp.entrance &&
          prevBp.ring === nextBp.ring &&
          prevBp.keepsake === nextBp.keepsake
        ) {
          return prev;
        }

        return syncGlobalCurrentUser(
          {
            ...prev,
            frameStyle: nextFrameStyle,
            equippedFrame: nextFrameStyle,
            customFrameUrl: nextCustomFrameUrl,
            equippedCar: nextEquippedCar,
            customCarUrl: nextCustomCarUrl,
            equippedEntrance: nextEquippedEntrance,
            equippedEntryEffectUrl: nextEntryEffectUrl,
            equippedEntryEffectFormat: nextEntryEffectFormat,
            equippedEntryEffectName: nextEntryEffectName,
            equippedRing: nextEquippedRing,
            equippedBadge: nextEquippedBadge,
            equippedTitleTag: nextTitleTag,
            equippedBackpackItems: nextBp,
          },
          false
        );
      });
    };

    const unsubShop = subscribeToRealShopCatalog(() => {
      setLiveRankingTick((t) => t + 1);
    });
    const unsubBackpack = subscribeToRealUserBackpack(userProfile.uid, (items) => {
      reconcileEquippedBackpackToProfile(items);
      setLiveRankingTick((t) => t + 1);
    });

    return () => {
      unsubShop();
      unsubBackpack();
    };
  }, [isAuthReady, hasLiveFirebaseSession, userProfile.isLoggedIn, userProfile.uid]);

  // Ensure the 4 animated avatar frames exist in My backpack for any signed-in user
  useEffect(() => {
    if (!userProfile.isLoggedIn || !userProfile.uid) return;
    void ensureStarterPinFramesInBackpack({
      ownerAppUid: userProfile.uid,
      isNewAccount: false,
      activeFrameStyle: userProfile.equippedFrame || userProfile.frameStyle,
    });
  }, [
    hasLiveFirebaseSession,
    userProfile.isLoggedIn,
    userProfile.uid,
    userProfile.equippedFrame,
    userProfile.frameStyle,
  ]);

  useEffect(() => {
    const handleGlobalProfileSynced = (e: Event) => {
      const customEv = e as CustomEvent<UserProfileData | undefined>;
      const synced = customEv.detail;
      if (!synced) return;
      setUserProfile((prev) => {
        if (
          prev.uid === synced.uid &&
          prev.nickname === synced.nickname &&
          prev.avatar === synced.avatar &&
          prev.bio === synced.bio &&
          prev.frameStyle === synced.frameStyle &&
          prev.equippedFrame === synced.equippedFrame &&
          prev.vipLevel === synced.vipLevel &&
          prev.customFrameUrl === synced.customFrameUrl &&
          prev.equippedCar === synced.equippedCar &&
          prev.equippedBackpackItems?.frame === synced.equippedBackpackItems?.frame
        ) {
          return prev;
        }
        return synced;
      });
    };
    window.addEventListener('global-user-profile-synced', handleGlobalProfileSynced);
    return () => {
      window.removeEventListener('global-user-profile-synced', handleGlobalProfileSynced);
    };
  }, []);

  const [isBestRewardOpen, setIsBestRewardOpen] = useState<boolean>(false);
  const [isWeeklySignInOpen, setIsWeeklySignInOpen] = useState<boolean>(false);
  const [isShopModalOpen, setIsShopModalOpen] = useState<boolean>(false);
  const [shopModalInitialView, setShopModalInitialView] = useState<'shop' | 'backpack'>('shop');
  const [shopModalInitialCategory, setShopModalInitialCategory] =
    useState<ExactShopCategoryId>('car');
  const [isAdminPanelOpen, setIsAdminPanelOpen] = useState<boolean>(false);
  const [adminInitialTab, setAdminInitialTab] = useState<
    'dashboard' | 'vip_noble' | 'gifts' | 'admins' | 'resellers' | 'rooms' | 'store' | 'settings' | 'code'
  >('store');
  const [adminInitialShopCategory, setAdminInitialShopCategory] =
    useState<ExactShopCategoryId>('profile_photo_frame');
  const [isVipNobleAdminOpen, setIsVipNobleAdminOpen] = useState<boolean>(false);
  const [isGlobalVipCenterOpen, setIsGlobalVipCenterOpen] = useState<boolean>(false);
  const [profileHomepageTarget, setProfileHomepageTarget] =
    useState<ProfileLookupTarget | null>(null);
  const [medalOfHonorTarget, setMedalOfHonorTarget] = useState<{
    uid?: string;
    name?: string;
    openAdmin?: boolean;
  } | null>(null);
  const [isShopPopulated, setIsShopPopulated] = useState<boolean>(() => {
    const saved = safeStorageGet('waki_shop_populated_v1');
    return saved !== 'false';
  });
  const [lastPopulatedTimestamp, setLastPopulatedTimestamp] = useState<string | null>(() => {
    return safeStorageGet('waki_shop_populated_time_v1') || 'Auto-Synced';
  });

  const handlePopulateEntireShop = () => {
    const nowStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setIsShopPopulated(true);
    setLastPopulatedTimestamp(nowStr);
    safeStorageSet('waki_shop_populated_v1', 'true');
    safeStorageSet('waki_shop_populated_time_v1', nowStr);
    setCheckInToast(
      '⚡ 1-Tap Shop Populator Complete! All Official Frames, Tags, Mounts, SVGA Gifts & Banners Published!'
    );
    window.setTimeout(() => setCheckInToast(null), 3500);
  };

  const [activeEntryEffectEvent, setActiveEntryEffectEvent] = useState<{
    key: number;
    url?: string;
    format?: string;
    name?: string;
  } | null>(null);

  useEffect(() => {
    const handleTriggerEntryEffect = (e: Event) => {
      const customEv = e as CustomEvent<Partial<PublishedStoreAsset> | null>;
      const detail = customEv.detail;
      setActiveEntryEffectEvent({
        key: Date.now() + Math.random(),
        url: detail?.thumbnailDataUrl || detail?.svgaUrl,
        format: detail?.format,
        name: detail?.name,
      });
    };
    window.addEventListener('trigger-entry-effect', handleTriggerEntryEffect);
    return () => {
      window.removeEventListener('trigger-entry-effect', handleTriggerEntryEffect);
    };
  }, []);

  const handleEquipShopItem = (item: ShopCatalogItem) => {
    const slot = item.backpackSlotCategory;
    const prevBp =
      userProfile.equippedBackpackItems || DEFAULT_USER_PROFILE.equippedBackpackItems!;

    // Handle clean Unequip ("Using" -> "Use" inside My backpack)
    if (item.isUnequip && slot) {
      const clearedBp = {
        ...prevBp,
        [slot]: null,
        ...(slot === 'entry_effect' || slot === 'entrance'
          ? { entry_effect: null, entrance: null }
          : {}),
      };
      const stillHasAnyEntryOrCar = Boolean(
        clearedBp.car || clearedBp.entry_effect || clearedBp.entrance
      );

      const unequippedProfile: UserProfileData = {
        ...userProfile,
        frameStyle: slot === 'frame' ? 'none' : userProfile.frameStyle,
        equippedFrame: slot === 'frame' ? 'none' : userProfile.equippedFrame,
        customFrameUrl: slot === 'frame' ? null : userProfile.customFrameUrl ?? null,
        equippedCar: slot === 'car' ? null : userProfile.equippedCar ?? null,
        customCarUrl: slot === 'car' ? null : userProfile.customCarUrl ?? null,
        equippedEntrance:
          slot === 'entry_effect' || slot === 'entrance'
            ? null
            : userProfile.equippedEntrance ?? null,
        equippedEntryEffectUrl: stillHasAnyEntryOrCar
          ? userProfile.equippedEntryEffectUrl ?? null
          : null,
        equippedEntryEffectFormat: stillHasAnyEntryOrCar
          ? userProfile.equippedEntryEffectFormat ?? null
          : null,
        equippedEntryEffectName: stillHasAnyEntryOrCar
          ? userProfile.equippedEntryEffectName ?? null
          : null,
        equippedEntryMount: stillHasAnyEntryOrCar ? userProfile.equippedEntryMount : undefined,
        equippedRing: slot === 'ring' ? null : userProfile.equippedRing ?? null,
        equippedBadge: slot === 'keepsake' ? null : userProfile.equippedBadge ?? null,
        equippedTitleTag:
          slot === 'lucky_account' ? undefined : userProfile.equippedTitleTag,
        equippedBackpackItems: clearedBp,
      };

      const syncedOut = syncGlobalCurrentUser(unequippedProfile);
      setUserProfile(syncedOut);
      return;
    }

    const isCarSlot = slot === 'car';
    const isEntranceSlot = slot === 'entry_effect' || slot === 'entrance';
    const isAnyEntryPlayable = isCarSlot || isEntranceSlot || Boolean(item.entryMount);

    const nextFrameStyle =
      item.frameStyle || userProfile.equippedFrame || userProfile.frameStyle;

    // Strict 1-to-1 slot assignment: Car NEVER overwrites Entrance Show and vice versa!
    const nextBp =
      slot && item.backpackItemId
        ? {
            ...prevBp,
            [slot]: item.backpackItemId,
            ...(isEntranceSlot
              ? {
                  entry_effect: item.backpackItemId,
                  entrance: item.backpackItemId,
                }
              : {}),
          }
        : prevBp;

    const updated: UserProfileData = {
      ...userProfile,
      frameStyle: nextFrameStyle,
      equippedFrame: nextFrameStyle,
      customFrameUrl:
        slot === 'frame'
          ? item.customThumbnailUrl ?? null
          : userProfile.customFrameUrl ?? null,
      equippedCar: isCarSlot
        ? item.backpackItemId || 'car_equipped'
        : userProfile.equippedCar || nextBp.car || null,
      customCarUrl: isCarSlot
        ? item.customThumbnailUrl ?? userProfile.customCarUrl ?? null
        : userProfile.customCarUrl ?? null,
      equippedEntryEffectUrl: isAnyEntryPlayable
        ? item.customThumbnailUrl ?? userProfile.equippedEntryEffectUrl ?? null
        : userProfile.equippedEntryEffectUrl ?? null,
      equippedEntryEffectFormat: isAnyEntryPlayable
        ? item.customFormat ?? userProfile.equippedEntryEffectFormat ?? null
        : userProfile.equippedEntryEffectFormat ?? null,
      equippedEntryEffectName: isAnyEntryPlayable
        ? item.name || userProfile.equippedEntryEffectName || 'VIP Entry Effect'
        : userProfile.equippedEntryEffectName ?? null,
      equippedRing:
        slot === 'ring'
          ? item.backpackItemId || 'ring_equipped'
          : userProfile.equippedRing || nextBp.ring || null,
      equippedBadge:
        slot === 'keepsake'
          ? item.backpackItemId || 'keepsake_equipped'
          : item.badgeType || userProfile.equippedBadge || nextBp.keepsake || null,
      equippedEntrance: isEntranceSlot
        ? item.backpackItemId || 'entrance_equipped'
        : userProfile.equippedEntrance || nextBp.entrance || nextBp.entry_effect || null,
      equippedTitleTag: item.titleTag || userProfile.equippedTitleTag,
      equippedStatusTag: item.statusTag || userProfile.equippedStatusTag,
      equippedBadgeId: item.badgeType || userProfile.equippedBadgeId,
      equippedEntryMount: item.entryMount || userProfile.equippedEntryMount,
      equippedBackpackItems: nextBp,
    };

    lastLocalMutationMsRef.current = Date.now();
    const syncedOut = syncGlobalCurrentUser(updated);
    recordShopItemUnlockedForCurrentUser(item);
    setUserProfile(syncedOut);
  };

  const handleUpdateProfile = (partial: Partial<UserProfileData>) => {
    lastLocalMutationMsRef.current = Date.now();
    setUserProfile((prev) => ({ ...prev, ...partial }));
  };

  const handleCompleteLoginDetails = useCallback(
    (
      completedProfile: UserProfileData,
      meta?: { isNewAccount: boolean; cloudAccount?: CloudUserAccountDoc }
    ) => {
      explicitLogoutInProgressRef.current = false;
      setHasLiveFirebaseSession(hasFreshFirebaseAccessToken(auth.currentUser));
      setPendingFirebaseUser(null);

      const finalProfile: UserProfileData = meta?.isNewAccount
        ? syncGlobalCurrentUser({
            ...completedProfile,
            frameStyle: 'pin_frame_1',
            equippedFrame: 'pin_frame_1',
            customFrameUrl: null,
            equippedBackpackItems: {
              ...(completedProfile.equippedBackpackItems ||
                DEFAULT_USER_PROFILE.equippedBackpackItems!),
              frame: 'pin-anim-frame-1',
            },
          })
        : syncGlobalCurrentUser(completedProfile);

      setUserProfile(finalProfile);

      if (finalProfile.uid) {
        void ensureStarterPinFramesInBackpack({
          ownerAppUid: finalProfile.uid,
          isNewAccount: Boolean(meta?.isNewAccount),
          activeFrameStyle: finalProfile.equippedFrame || finalProfile.frameStyle,
        });
        try {
          localStorage.setItem(`waki_starter_reset_v3_${finalProfile.uid}`, '1');
        } catch {
          // ignore
        }
      }
      if (meta?.cloudAccount) {
        setUserCoins(meta.cloudAccount.coins);
        setCheckInStreak(meta.cloudAccount.checkInStreak);
      }
      if (meta?.isNewAccount) {
        setCheckInToast(
          `🎉 Permanent ID ${finalProfile.uid} Activated! Golden Wing Frame Equipped!`
        );
        window.setTimeout(() => setCheckInToast(null), 3500);
      } else {
        setCheckInToast(
          `🔐 Welcome back ${finalProfile.nickname}! Permanent UID: ${finalProfile.uid}`
        );
        window.setTimeout(() => setCheckInToast(null), 3200);
      }
    },
    []
  );

  const handleSwitchOrLogoutAccount = async () => {
    playUIClick('nav');
    explicitLogoutInProgressRef.current = true;
    setOpenRoomModal(null);
    setMinimizedRoom(null);
    miniOffsetRef.current = { tx: 0, ty: 0 };
    setProfileHomepageTarget(null);
    setMedalOfHonorTarget(null);
    setIsGoLiveModalOpen(false);
    setBottomTab('party');
    setTopTab('party');
    setHasLiveFirebaseSession(false);
    setPendingFirebaseUser(null);
    safeStorageRemove('currentUser');
    safeStorageRemove('cheery_star_user_profile_v2');
    setUserProfile({ ...DEFAULT_USER_PROFILE, isLoggedIn: false, uid: '', authUid: '' });
    try {
      await signOutFirebaseAccount();
    } catch {
      // ignore sign-out errors
    }
  };

  const handleClaimBestReward = (enterRoomImmediately = false) => {
    if (!userProfile.hasClaimedBestReward) {
      handleAddCoins(50000);
      setUserProfile((prev) => ({ ...prev, hasClaimedBestReward: true }));
      setCheckInToast('🎁 Best Reward Claimed! +50,000 Coins, Animated Frame & Room Entry Zoom!');
      window.setTimeout(() => setCheckInToast(null), 3200);
    } else {
      setCheckInToast('✨ Best Reward Frame & Room Entry Zoom Equipped!');
      window.setTimeout(() => setCheckInToast(null), 2600);
    }
    setIsBestRewardOpen(false);
    if (enterRoomImmediately) {
      const targetMyRoom = rooms[0] || buildCurrentUserRealRoom(userProfile);
      setCurrentRoomInDock(targetMyRoom);
      setOpenRoomModal(targetMyRoom);
    }
  };

  const [topTab, setTopTab] = useState<'mine' | 'party' | 'events'>('party');
  const [roomFilter, setRoomFilter] = useState<'popular' | 'new'>('popular');
  const [sortDirection, setSortDirection] = useState<'desc' | 'asc'>('desc');
  const [appliedRoomFilter, setAppliedRoomFilter] = useState<'popular' | 'new'>('popular');
  const [appliedSortDirection, setAppliedSortDirection] = useState<'desc' | 'asc'>('desc');
  const [isRoomGridSorting, setIsRoomGridSorting] = useState<boolean>(false);
  const [sortRenderKey, setSortRenderKey] = useState<number>(0);
  const sortDebounceTimerRef = useRef<number | null>(null);

  const handleTriggerRoomSort = (
    nextFilter: 'popular' | 'new',
    nextDirection: 'desc' | 'asc'
  ) => {
    if (sortDebounceTimerRef.current) {
      window.clearTimeout(sortDebounceTimerRef.current);
      sortDebounceTimerRef.current = null;
    }
    setRoomFilter(nextFilter);
    setSortDirection(nextDirection);
    setTopTab('party');
    setAppliedRoomFilter(nextFilter);
    setAppliedSortDirection(nextDirection);
    setIsRoomGridSorting(false);
    setSortRenderKey((prev) => prev + 1);
  };

  useEffect(() => {
    return () => {
      if (sortDebounceTimerRef.current) {
        window.clearTimeout(sortDebounceTimerRef.current);
      }
    };
  }, []);

  const [rooms, setRooms] = useState<RoomItem[]>(() =>
    loadPersistedLiveRooms(loadGlobalCurrentUser())
  );
  const [liveRankingTick, setLiveRankingTick] = useState<number>(0);

  useEffect(() => {
    setRooms(loadPersistedLiveRooms(userProfile));
  }, [userProfile.uid, userProfile.nickname, userProfile.avatar]);

  useEffect(() => {
    const onRankingSync = () => {
      setLiveRankingTick((t) => t + 1);
      setRooms(loadPersistedLiveRooms(loadGlobalCurrentUser()));
    };
    const onMedalMutated = () => {
      lastLocalMutationMsRef.current = Date.now();
      setMedalSyncTick((t) => t + 1);
      setLiveRankingTick((t) => t + 1);
    };
    window.addEventListener('waki-ranking-updated', onRankingSync);
    window.addEventListener('waki-user-profiles-updated', onRankingSync);
    window.addEventListener('waki-room-rocket-updated', onRankingSync);
    window.addEventListener('waki-real-backpack-updated', onRankingSync);
    window.addEventListener('yamistar-real-shop-updated', onRankingSync);
    window.addEventListener('waki-medal-kit-mutated', onMedalMutated);
    return () => {
      window.removeEventListener('waki-ranking-updated', onRankingSync);
      window.removeEventListener('waki-user-profiles-updated', onRankingSync);
      window.removeEventListener('waki-room-rocket-updated', onRankingSync);
      window.removeEventListener('waki-real-backpack-updated', onRankingSync);
      window.removeEventListener('yamistar-real-shop-updated', onRankingSync);
      window.removeEventListener('waki-medal-kit-mutated', onMedalMutated);
    };
  }, []);

  const [isGoLiveModalOpen, setIsGoLiveModalOpen] = useState<boolean>(false);
  const [goLiveTitle, setGoLiveTitle] = useState<string>('');
  const [goLiveNotice, setGoLiveNotice] = useState<string>('');
  const [goLiveCoverUrl, setGoLiveCoverUrl] = useState<string>('');
  const [goLiveSeatCount, setGoLiveSeatCount] = useState<8 | 10 | 12 | 15 | 18>(8);
  const goLiveCoverInputRef = useRef<HTMLInputElement | null>(null);

  const openGoLiveRoomCreator = () => {
    playUIClick('nav');
    const existingMyRoom = rooms.find(
      (r) => r.hostUid === userProfile.uid || r.id === `room-user-${userProfile.uid}`
    );
    setGoLiveTitle(
      existingMyRoom?.title || `${userProfile.nickname || 'Star'}'s Royal Party`
    );
    setGoLiveNotice(
      existingMyRoom?.roomNotice ||
        '🎤 Real Live Voice Party! Grab an open mic seat & send gifts to climb #1!'
    );
    setGoLiveCoverUrl(existingMyRoom?.coverUrl || userProfile.avatar || ASSETS.BOY_CHIN_AVATAR);
    if (existingMyRoom?.id) {
      const savedSeats = Number(safeStorageGet(`waki_room_seat_count_${existingMyRoom.id}`));
      if (savedSeats === 8 || savedSeats === 10 || savedSeats === 12 || savedSeats === 15 || savedSeats === 18) {
        setGoLiveSeatCount(savedSeats);
      } else {
        setGoLiveSeatCount(8);
      }
    } else {
      setGoLiveSeatCount(8);
    }
    setIsGoLiveModalOpen(true);
  };

  const handleGoLiveCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFileToDataUrl(file, 360, 0.8);
      setGoLiveCoverUrl(compressed);
      setCheckInToast('🖼️ Room Cover Photo Updated!');
      window.setTimeout(() => setCheckInToast(null), 2200);
    } catch {
      setCheckInToast('⚠️ Could not process cover photo');
      window.setTimeout(() => setCheckInToast(null), 2200);
    }
  };

  // Floating bottom-right Golden Treasure Chest countdown ("20:29:45" ticking live)
  const [chestRemainingSec, setChestRemainingSec] = useState<number>(20 * 3600 + 29 * 60 + 45);
  const [chestClaimedCount, setChestClaimedCount] = useState<number>(() => {
    const saved = safeStorageGet('waki_chest_claimed_v1');
    const parsed = saved ? parseInt(saved, 10) : 0;
    return Number.isFinite(parsed) ? parsed : 0;
  });

  useEffect(() => {
    let rafId = 0;
    let lastFrameMs = 0;
    let lastChestSecMs = performance.now();

    const tick = (now: number) => {
      if (shouldRenderFrame60Fps(lastFrameMs, now)) {
        lastFrameMs = now;
        if (now - lastChestSecMs >= 1000) {
          const steps = Math.min(5, Math.floor((now - lastChestSecMs) / 1000));
          lastChestSecMs += steps * 1000;
          setChestRemainingSec((prev) =>
            prev <= steps ? 24 * 3600 - 1 : prev - steps
          );
        }
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, []);

  const formattedChestTimer = (() => {
    const hrs = Math.floor(chestRemainingSec / 3600);
    const mins = Math.floor((chestRemainingSec % 3600) / 60);
    const secs = chestRemainingSec % 60;
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
  })();
  const [favoriteRoomIds, setFavoriteRoomIds] = useState<string[]>([]);

  useEffect(() => {
    if (!userProfile.uid) {
      setFavoriteRoomIds([]);
      return;
    }
    try {
      const saved = localStorage.getItem(`waki_favorite_rooms_${userProfile.uid}`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          setFavoriteRoomIds(parsed.filter((id): id is string => typeof id === 'string'));
          return;
        }
      }
    } catch {
      // Ignore parse errors
    }
    setFavoriteRoomIds([]);
  }, [userProfile.uid]);

  useEffect(() => {
    if (!userProfile.uid) return;
    try {
      localStorage.setItem(
        `waki_favorite_rooms_${userProfile.uid}`,
        JSON.stringify(favoriteRoomIds)
      );
    } catch {
      // Ignore storage errors
    }
  }, [favoriteRoomIds, userProfile.uid]);

  const handleToggleFavoriteRoom = (
    roomId: string,
    e?: React.MouseEvent<HTMLElement>
  ) => {
    if (e) {
      e.stopPropagation();
    }
    playUIClick('reward');
    const targetRoom = rooms.find((r) => r.id === roomId);
    const isAlreadyFav = favoriteRoomIds.includes(roomId);

    setFavoriteRoomIds((prev) =>
      prev.includes(roomId) ? prev.filter((id) => id !== roomId) : [...prev, roomId]
    );

    if (targetRoom) {
      setCheckInToast(
        isAlreadyFav
          ? `💔 Removed "${targetRoom.title}" from Saved Rooms`
          : `❤️ Saved "${targetRoom.title}" to Profile → Saved!`
      );
      window.setTimeout(() => setCheckInToast(null), 2400);
    }
  };

  const savedRooms = rooms.filter((r) => favoriteRoomIds.includes(r.id));

  const [bottomTab, setBottomTab] = useState<'party' | 'moments' | 'coins' | 'messages' | 'profile'>('party');
  const [navRipple, setNavRipple] = useState<{
    tab: 'party' | 'moments' | 'coins' | 'messages' | 'profile';
    key: number;
  } | null>(null);

  const handleSelectBottomTab = (tab: 'party' | 'moments' | 'coins' | 'messages' | 'profile') => {
    playUIClick('nav');
    setNavRipple({ tab, key: Date.now() });
    setBottomTab(tab);
  };

  const [currentRoomInDock, setCurrentRoomInDock] = useState<RoomItem>(() => {
    const u = loadGlobalCurrentUser();
    return loadPersistedLiveRooms(u)[0] || buildCurrentUserRealRoom(u);
  });
  const [openRoomModal, setOpenRoomModal] = useState<RoomItem | null>(null);
  const [activeGlobalRocketBanner, setActiveGlobalRocketBanner] =
    useState<RealRocketLaunchBroadcastEvent | null>(null);
  const [globalStageDrawEvent, setGlobalStageDrawEvent] =
    useState<RealRocketLaunchBroadcastEvent | null>(null);
  const [minimizedRoom, setMinimizedRoom] = useState<MinimizedRoomSnapshot | null>(null);
  const miniWidgetRef = useRef<HTMLDivElement | null>(null);
  const miniOffsetRef = useRef<{ tx: number; ty: number }>({ tx: 0, ty: 0 });
  const miniDragStateRef = useRef<{
    pointerId: number | null;
    startClientX: number;
    startClientY: number;
    baseTx: number;
    baseTy: number;
    moved: boolean;
  }>({
    pointerId: null,
    startClientX: 0,
    startClientY: 0,
    baseTx: 0,
    baseTy: 0,
    moved: false,
  });
  const [roomModalOrigin, setRoomModalOrigin] = useState<{ x: string; y: string }>({
    x: '50%',
    y: '58%',
  });
  const [launchingRoomId, setLaunchingRoomId] = useState<string | null>(null);
  const mobileFrameRef = useRef<HTMLDivElement | null>(null);
  const [isLuckyDrawOpen, setIsLuckyDrawOpen] = useState(false);
  const [isFruitGameOpen, setIsFruitGameOpen] = useState(false);
  const [rankingModalType, setRankingModalType] = useState<'room' | 'charm' | 'cp' | 'family' | null>(null);
  const [familyWeeklyCenterState, setFamilyWeeklyCenterState] = useState<{
    screen: FamilyWeeklyScreenMode;
    familyId?: string | null;
  } | null>(null);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const debouncedSearchQuery = useDebouncedValue(searchQuery, 150);
  const canFireAppTap = useTapCooldownGuard(260);
  const [checkInToast, setCheckInToast] = useState<string | null>(null);
  const [checkInFloats, setCheckInFloats] = useState<number[]>([]);
  const [checkInStreak, setCheckInStreak] = useState<number>(() => {
    const u = loadGlobalCurrentUser();
    const savedStreak = u.uid ? safeStorageGet(`waki_checkin_streak_${u.uid}`) : null;
    const parsed = savedStreak ? parseInt(savedStreak, 10) : 0;
    return Number.isFinite(parsed) ? Math.max(0, parsed) : 0;
  });
  const [streakPopKey, setStreakPopKey] = useState<number>(0);

  const selfResolvedProfile = React.useMemo(
    () => resolveFullUserProfile({ currentUser: userProfile }),
    [userProfile, liveRankingTick]
  );
  const unreadDirectCount = selfResolvedProfile.directMessages.length;

  useEffect(() => {
    if (userProfile.uid) {
      safeStorageSet(`waki_checkin_streak_${userProfile.uid}`, String(checkInStreak));
    }
  }, [checkInStreak, userProfile.uid]);

  // Synchronize All-Rooms Rocket Launch Broadcast across global screens outside of rooms
  useEffect(() => {
    let timer: number | null = null;
    const handleBroadcast = (e: Event) => {
      const customEv = e as CustomEvent<RealRocketLaunchBroadcastEvent>;
      const ev = customEv.detail;
      if (!ev || !ev.eventId) return;
      const elapsed = Math.max(0, Date.now() - ev.launchedAtMs);
      if (elapsed > ROCKET_LAUNCH_SHOW_DURATION_MS + ALL_ROOMS_BANNER_DURATION_MS) return;

      const waitForLiftoffMs = Math.max(0, ROCKET_LAUNCH_SHOW_DURATION_MS - elapsed);
      if (waitForLiftoffMs <= 40) {
        setActiveGlobalRocketBanner(ev);
      } else {
        if (timer) window.clearTimeout(timer);
        timer = window.setTimeout(() => {
          timer = null;
          setActiveGlobalRocketBanner(ev);
        }, waitForLiftoffMs);
      }
    };

    window.addEventListener('waki-rocket-launch-broadcast', handleBroadcast as EventListener);
    return () => {
      if (timer) window.clearTimeout(timer);
      window.removeEventListener('waki-rocket-launch-broadcast', handleBroadcast as EventListener);
    };
  }, []);

  // Debounced sync of mutable profile + coins + VIP + streak + Medal Kit to permanent mirror & Cloud Firestore (/users/{authUid})
  useEffect(() => {
    if (
      !isAuthReady ||
      !userProfile.isLoggedIn ||
      !userProfile.authUid ||
      !userProfile.uid
    ) {
      return;
    }
    const timer = window.setTimeout(() => {
      const medalPayload = getLocalUserMedalSyncPayload(userProfile.uid);
      void syncCloudUserMutableState({
        authUid: userProfile.authUid!,
        nickname: userProfile.nickname,
        birthday: userProfile.birthday,
        country: userProfile.country,
        bio: userProfile.bio,
        avatar: userProfile.avatar,
        defaultAvatarFallback: ASSETS.BOY_CHIN_AVATAR,
        frameStyle: userProfile.equippedFrame || userProfile.frameStyle || 'pin_frame_1',
        coins: userCoins,
        vipLevel: userProfile.vipLevel || 0,
        hasClaimedBestReward: Boolean(userProfile.hasClaimedBestReward),
        checkInStreak,
        ...medalPayload,
      }).catch((err) => {
        console.warn('Deferred cloud profile sync:', err);
      });
    }, 450);

    return () => window.clearTimeout(timer);
  }, [
    isAuthReady,
    hasLiveFirebaseSession,
    userProfile.isLoggedIn,
    userProfile.authUid,
    userProfile.uid,
    userProfile.nickname,
    userProfile.birthday,
    userProfile.country,
    userProfile.bio,
    userProfile.avatar,
    userProfile.equippedFrame,
    userProfile.frameStyle,
    userProfile.vipLevel,
    userProfile.hasClaimedBestReward,
    userCoins,
    checkInStreak,
    medalSyncTick,
  ]);

  // Ensure any locally customized Live Room settings (e.g. 10 seats, theme, BOSS mode) push to Cloud Firestore on session ready
  useEffect(() => {
    if (
      !isAuthReady ||
      !hasLiveFirebaseSession ||
      !userProfile.isLoggedIn ||
      !userProfile.uid ||
      pushedInitialRoomSyncUidRef.current === userProfile.uid
    ) {
      return;
    }
    const myRoomId = `room-user-${userProfile.uid}`;
    const rawSavedSeats = safeStorageGet(`waki_room_seat_count_${myRoomId}`);
    const rawSavedTheme = safeStorageGet(`waki_room_theme_${myRoomId}`);
    const rawSavedBoss = safeStorageGet(`waki_room_boss_${myRoomId}`);
    if (rawSavedSeats || rawSavedTheme || rawSavedBoss) {
      pushedInitialRoomSyncUidRef.current = userProfile.uid;
      const parsedSeats = Number(rawSavedSeats);
      const timer = window.setTimeout(() => {
        syncRealLiveRoomMeta(
          myRoomId,
          {
            ...(parsedSeats >= 8 && parsedSeats <= 18 ? { seatCount: parsedSeats } : {}),
            ...(rawSavedTheme === 'disco_default' ||
            rawSavedTheme === 'royal_gold' ||
            rawSavedTheme === 'emerald_palace' ||
            rawSavedTheme === 'cosmic_velvet' ||
            rawSavedTheme === 'uae_national'
              ? { roomThemeId: rawSavedTheme }
              : {}),
            ...(rawSavedBoss === '0' || rawSavedBoss === '1'
              ? { isBossMode: rawSavedBoss === '1' }
              : {}),
          },
          userProfile
        );
      }, 900);
      return () => window.clearTimeout(timer);
    }
  }, [isAuthReady, hasLiveFirebaseSession, userProfile]);
  const [longPressedRoomId, setLongPressedRoomId] = useState<string | null>(null);
  const longPressTimerRef = useRef<number | null>(null);

  const [dailyMissions, setDailyMissions] = useState<
    {
      id: 'send_gift' | 'join_rooms';
      title: string;
      icon: string;
      current: number;
      target: number;
      rewardCoins: number;
      completed: boolean;
      rewarded: boolean;
    }[]
  >([
    {
      id: 'send_gift',
      title: 'Send 1 gift',
      icon: '🎁',
      current: 0,
      target: 1,
      rewardCoins: 2500,
      completed: false,
      rewarded: false,
    },
    {
      id: 'join_rooms',
      title: 'Join 2 rooms',
      icon: '🎤',
      current: 0,
      target: 2,
      rewardCoins: 3500,
      completed: false,
      rewarded: false,
    },
  ]);

  const handleProgressMission = (missionId: 'send_gift' | 'join_rooms') => {
    const targetMission = dailyMissions.find((m) => m.id === missionId);
    if (!targetMission) return;

    const nextCurrent = Math.min(targetMission.target, targetMission.current + 1);
    const nowCompleted = nextCurrent >= targetMission.target;
    const shouldReward = nowCompleted && !targetMission.rewarded;

    setDailyMissions((prev) =>
      prev.map((m) => {
        if (m.id !== missionId) return m;
        return {
          ...m,
          current: Math.min(m.target, m.current + 1),
          completed: Math.min(m.target, m.current + 1) >= m.target,
          rewarded: m.rewarded || Math.min(m.target, m.current + 1) >= m.target,
        };
      })
    );

    if (shouldReward) {
      handleAddCoins(targetMission.rewardCoins);
      setCheckInToast(
        `✅ Mission "${targetMission.title}" Complete! +${targetMission.rewardCoins.toLocaleString()} Bonus Coins!`
      );
      setTimeout(() => setCheckInToast(null), 2800);
    }
  };

  const handleToggleMission = (missionId: 'send_gift' | 'join_rooms') => {
    playUIClick('reward');
    const targetMission = dailyMissions.find((m) => m.id === missionId);
    if (!targetMission) return;

    const nextCompleted = !targetMission.completed;
    const nextCurrent = nextCompleted ? targetMission.target : 0;
    const shouldReward = nextCompleted && !targetMission.rewarded;

    setDailyMissions((prev) =>
      prev.map((m) => {
        if (m.id !== missionId) return m;
        return {
          ...m,
          current: nextCurrent,
          completed: nextCompleted,
          rewarded: m.rewarded || nextCompleted,
        };
      })
    );

    if (shouldReward) {
      handleAddCoins(targetMission.rewardCoins);
      setCheckInToast(
        `✅ Mission "${targetMission.title}" Complete! +${targetMission.rewardCoins.toLocaleString()} Bonus Coins!`
      );
      setTimeout(() => setCheckInToast(null), 2800);
    }
  };

  const handleRoomPressStart = (roomId: string) => {
    if (longPressTimerRef.current) {
      window.clearTimeout(longPressTimerRef.current);
    }
    longPressTimerRef.current = window.setTimeout(() => {
      setLongPressedRoomId(roomId);
    }, 150);
  };

  const handleRoomPressEnd = () => {
    if (longPressTimerRef.current) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    setLongPressedRoomId(null);
  };

  const [fruitTimer, setFruitTimer] = useState<number>(2);
  useEffect(() => {
    let rafId = 0;
    let lastFrameMs = 0;
    let lastFruitTickMs = performance.now();

    const tick = (now: number) => {
      if (shouldRenderFrame60Fps(lastFrameMs, now)) {
        lastFrameMs = now;
        if (now - lastFruitTickMs >= 2500) {
          lastFruitTickMs = now;
          setFruitTimer((prev) => (prev <= 0 ? 9 : prev - 1));
        }
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, []);

  const handleAddCoins = (amount: number) => {
    lastLocalMutationMsRef.current = Date.now();
    setUserCoins((prev) => prev + amount);
  };

  const handleSpendCoins = (amount: number): boolean => {
    if (userCoins < amount) return false;
    lastLocalMutationMsRef.current = Date.now();
    setUserCoins((prev) => prev - amount);
    return true;
  };

  const handleDailyCheckIn = () => {
    if (!canFireAppTap('daily-checkin', 280)) return;
    playUIClick('reward');
    setIsWeeklySignInOpen(true);
    setStreakPopKey(Date.now());
    const floatId = Date.now() + Math.random();
    setCheckInFloats((prev) => [...prev.slice(-1), floatId]);
    setTimeout(() => {
      setCheckInFloats((prev) => prev.filter((id) => id !== floatId));
    }, 1200);
  };

  const handleRoomCardClick = (
    room: RoomItem,
    e?: React.MouseEvent<HTMLElement>
  ) => {
    if (!canFireAppTap(`room-card-${room.id}`, 280)) return;
    playUIClick('card');
    handleProgressMission('join_rooms');
    if (room.posterType === 'fruit_game') {
      setIsFruitGameOpen(true);
      return;
    }

    if (e?.currentTarget && mobileFrameRef.current) {
      const cardRect = e.currentTarget.getBoundingClientRect();
      const frameRect = mobileFrameRef.current.getBoundingClientRect();
      const centerX = cardRect.left + cardRect.width / 2 - frameRect.left;
      const centerY = cardRect.top + cardRect.height / 2 - frameRect.top;
      const pctX = Math.max(15, Math.min(85, Math.round((centerX / frameRect.width) * 100)));
      const pctY = Math.max(15, Math.min(88, Math.round((centerY / frameRect.height) * 100)));
      setRoomModalOrigin({ x: `${pctX}%`, y: `${pctY}%` });
    } else {
      setRoomModalOrigin({ x: '50%', y: '58%' });
    }

    setLaunchingRoomId(room.id);
    window.setTimeout(() => {
      setLaunchingRoomId((prev) => (prev === room.id ? null : prev));
    }, 360);

    setCurrentRoomInDock(room);
    setOpenRoomModal(room);
  };

  const handleClaimFloatingChest = () => {
    if (!canFireAppTap('floating-chest', 280)) return;
    playUIClick('reward');
    const bonus = 15000;
    handleAddCoins(bonus);
    const nextCount = chestClaimedCount + 1;
    setChestClaimedCount(nextCount);
    safeStorageSet('waki_chest_claimed_v1', String(nextCount));
    setCheckInToast(`🎁 Royal Chest Received! +${bonus.toLocaleString()} Real Coins Added!`);
    window.setTimeout(() => setCheckInToast(null), 2800);
  };

  const handleCreateOrEnterMyLiveRoom = () => {
    playUIClick('reward');
    const liveRoom = upsertCurrentUserLiveRoom(
      {
        title: (
          goLiveTitle.trim() || `${userProfile.nickname || 'Star'}'s Live Room`
        ).slice(0, BLUEPRINT_LIMITS.ROOM_TITLE_MAX),
        roomNotice: (
          goLiveNotice.trim() ||
          '🎤 Real Live Voice Party! Grab an open mic seat & send gifts to climb #1!'
        ).slice(0, BLUEPRINT_LIMITS.ROOM_NOTICE_MAX),
        coverUrl: goLiveCoverUrl || userProfile.avatar || ASSETS.BOY_CHIN_AVATAR,
        posterType: 'real_user',
        seatCount: goLiveSeatCount,
      },
      userProfile
    );
    setRooms(loadPersistedLiveRooms(userProfile));
    setIsGoLiveModalOpen(false);
    setCurrentRoomInDock(liveRoom);
    setOpenRoomModal(liveRoom);
    setCheckInToast(
      `🏠 Your Live Room "${liveRoom.title}" (${goLiveSeatCount} Seats) is LIVE for all users!`
    );
    window.setTimeout(() => setCheckInToast(null), 2800);
  };

  const liveRoomsWithRanks = React.useMemo(
    () => getRealLiveRoomsWithRanks(rooms, userProfile),
    [rooms, userProfile, liveRankingTick]
  );

  const liveMinimizedRoomData = React.useMemo(() => {
    if (!minimizedRoom) return null;
    const liveRoom =
      liveRoomsWithRanks.find((r) => r.id === minimizedRoom.room.id) ||
      rooms.find((r) => r.id === minimizedRoom.room.id) ||
      minimizedRoom.room;
    const persistedMeta = loadPersistedRoomMeta(
      liveRoom,
      liveRoom.title || minimizedRoom.title,
      userProfile
    );
    const rawDp =
      (minimizedRoom.dpUrl && minimizedRoom.dpUrl !== ASSETS.ROOM_CHANDELIER_4K
        ? minimizedRoom.dpUrl
        : '') ||
      (persistedMeta.coverUrl && persistedMeta.coverUrl !== ASSETS.ROOM_CHANDELIER_4K
        ? persistedMeta.coverUrl
        : '') ||
      liveRoom.coverUrl ||
      liveRoom.hostAvatar ||
      persistedMeta.coverUrl ||
      userProfile.avatar ||
      ASSETS.SHEHZADA_AVATAR;
    return {
      room: liveRoom,
      dpUrl: resolveAssetUrl(rawDp),
      fallbackDpUrl: resolveAssetUrl(
        liveRoom.hostAvatar || userProfile.avatar || ASSETS.SHEHZADA_AVATAR
      ),
      title: persistedMeta.roomName || liveRoom.title || minimizedRoom.title,
      roomIdCode: persistedMeta.roomIdCode || liveRoom.roomIdCode || minimizedRoom.roomIdCode,
    };
  }, [minimizedRoom, liveRoomsWithRanks, rooms, userProfile]);

  const hasMyOwnLiveRoom = React.useMemo(
    () => hasCurrentUserCreatedLiveRoom(userProfile),
    [userProfile, rooms, liveRankingTick]
  );

  const displayedRooms = [...liveRoomsWithRanks]
    .filter((r) => {
      if (debouncedSearchQuery.trim()) {
        const q = debouncedSearchQuery.toLowerCase();
        return (
          r.title.toLowerCase().includes(q) ||
          r.hostName.toLowerCase().includes(q) ||
          (r.roomIdCode && r.roomIdCode.includes(q))
        );
      }
      if (topTab === 'mine') {
        return (
          Boolean(r.isUserHosted) ||
          r.hostUid === userProfile.uid ||
          favoriteRoomIds.includes(r.id)
        );
      }
      return true;
    })
    .sort((a, b) => {
      if (appliedRoomFilter === 'popular') {
        const heatDiff = b.liveHeatScore - a.liveHeatScore;
        if (heatDiff !== 0) {
          return appliedSortDirection === 'desc' ? heatDiff : -heatDiff;
        }
        return b.listenerCount - a.listenerCount;
      }
      // Sort by 'New' (creation time timestamp)
      const createdDiff = b.createdAt - a.createdAt;
      if (createdDiff !== 0) {
        return appliedSortDirection === 'desc' ? createdDiff : -createdDiff;
      }
      return b.liveHeatScore - a.liveHeatScore;
    });

  const [portraitLockDismissed, setPortraitLockDismissed] = useState(false);

  useEffect(() => {
    const attemptPortraitLock = () => {
      try {
        const orientationApi = window.screen?.orientation as
          | { lock?: (mode: string) => Promise<void> }
          | undefined;
        if (orientationApi && typeof orientationApi.lock === 'function') {
          orientationApi.lock('portrait').catch(() => {});
        }
      } catch {
        // Ignore on browsers that restrict orientation.lock outside fullscreen/PWA
      }
    };

    attemptPortraitLock();
    window.addEventListener('pointerdown', attemptPortraitLock, { once: true, passive: true });
    window.addEventListener('orientationchange', attemptPortraitLock);
    return () => {
      window.removeEventListener('pointerdown', attemptPortraitLock);
      window.removeEventListener('orientationchange', attemptPortraitLock);
    };
  }, []);

  const handleClearEntryEffect = useCallback(() => {
    setActiveEntryEffectEvent(null);
  }, []);

  const isWalletOrProfileView = bottomTab === 'coins' || bottomTab === 'profile';

  return (
    <div className="h-[100dvh] w-full bg-[#07030F] md:bg-[#F1F5F9] flex items-center justify-center overflow-hidden">
      {/* Responsive Full-Width Android Viewport Shell (Portrait Locked) */}
      <div
        ref={mobileFrameRef}
        className="gpu-accelerate app-viewport-shell bg-white text-[#111827] relative flex flex-col justify-between shadow-2xl overflow-hidden select-none"
        style={{ contain: 'layout style' }}
      >
        {!portraitLockDismissed && (
          <div className="portrait-lock-overlay fixed inset-0 z-[200] bg-[#07030F]/96 backdrop-blur-md text-white flex-col items-center justify-center p-6 text-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-white/10 border border-[#FACC15]/60 flex items-center justify-center text-2xl">
              📱
            </div>
            <h2 className="text-base font-black text-[#FEF08A]">Portrait Mode Recommended</h2>
            <p className="text-xs text-white/75 max-w-[260px] leading-relaxed">
              Rotate your Android device upright to Portrait for the full voice room &amp; chat experience.
            </p>
            <button
              type="button"
              onClick={() => setPortraitLockDismissed(true)}
              className="mt-1 px-4 py-2 rounded-full bg-white/12 border border-white/25 text-xs font-bold text-white active:scale-95"
            >
              Continue anyway
            </button>
          </div>
        )}
        {!isAuthReady ? (
          <div className="w-full h-full bg-[#07030F] text-white flex flex-col items-center justify-center gap-3 px-6">
            <div className="w-11 h-11 rounded-full border-3 border-[#60A5FA] border-t-transparent animate-spin" />
            <p className="text-xs font-extrabold text-[#BAE6FD] tracking-wide">
              Verifying Permanent Cloud Account...
            </p>
          </div>
        ) : !userProfile.isLoggedIn ? (
          <AuthLoginFlow
            initialProfile={userProfile}
            pendingFirebaseUser={pendingFirebaseUser}
            onCompleteLoginDetails={handleCompleteLoginDetails}
          />
        ) : isWalletOrProfileView ? (
          <WalletProfileView
            userCoins={userCoins}
            onAddCoins={handleAddCoins}
            onOpenFamilyRanking={() => setFamilyWeeklyCenterState({ screen: 'home' })}
            onNavigateTab={(tab) => handleSelectBottomTab(tab)}
            navRipple={navRipple}
            userProfile={userProfile}
            onOpenBestReward={() => setIsBestRewardOpen(true)}
            onSwitchAccount={() => {
              void handleSwitchOrLogoutAccount();
            }}
            onOpenShopModal={() => {
              setShopModalInitialView('shop');
              setShopModalInitialCategory('car');
              setIsShopModalOpen(true);
            }}
            onOpenBackpackModal={() => {
              setShopModalInitialView('backpack');
              setShopModalInitialCategory('profile_photo_frame');
              setIsShopModalOpen(true);
            }}
            onOpenAdminPanel={() => {
              setAdminInitialTab('store');
              setIsAdminPanelOpen(true);
            }}
            onOpenVipNobleAdmin={() => setIsVipNobleAdminOpen(true)}
            savedRooms={savedRooms}
            onOpenRoom={(room) => handleRoomCardClick(room)}
            onToggleFavoriteRoom={(roomId) => handleToggleFavoriteRoom(roomId)}
            onOpenUserProfileHomepage={(target) =>
              setProfileHomepageTarget(
                target || {
                  uid: userProfile.uid,
                  name: userProfile.nickname,
                  avatar: userProfile.avatar,
                }
              )
            }
            onOpenMedalOfHonor={(target) =>
              setMedalOfHonorTarget(
                target || {
                  uid: userProfile.uid,
                  name: userProfile.nickname,
                }
              )
            }
          />
        ) : (
          <>
            {/* Toast Notification */}
            {checkInToast && (
              <div className="absolute top-12 left-1/2 -translate-x-1/2 z-50 bg-[#111827] border border-[#FACC15]/70 text-[#FEF08A] px-3.5 py-1.5 rounded-full text-[11px] font-extrabold shadow-lg whitespace-nowrap">
                {checkInToast}
              </div>
            )}

            {/* ================= TOP PURE WHITE HEADER NAVIGATION BAR ================= */}
            <header className="relative z-20 pt-[max(10px,env(safe-area-inset-top))] px-2.5 sm:px-3.5 pb-1.5 flex items-center justify-between gap-2 shrink-0 bg-white border-b border-slate-100">
              {/* Left Zone: Mine | Party | Events */}
              <nav aria-label="Primary Tabs" className="flex items-end gap-2.5 sm:gap-4 min-w-0">
                <button
                  type="button"
                  onClick={() => {
                    setTopTab('mine');
                    setBottomTab('party');
                  }}
                  className={`min-h-[40px] flex flex-col items-center justify-center leading-none transition-all focus:outline-none whitespace-nowrap ${
                    topTab === 'mine'
                      ? 'text-[18px] min-[375px]:text-[20px] font-black text-[#111827]'
                      : 'text-[14.5px] min-[375px]:text-[16.5px] font-semibold text-[#64748B] hover:text-[#111827]'
                  }`}
                >
                  <span>Mine</span>
                  <span
                    className={`block h-[3.5px] rounded-full mt-1 transition-all ${
                      topTab === 'mine'
                        ? 'w-5 bg-gradient-to-r from-[#F59E0B] to-[#FACC15]'
                        : 'w-0 bg-transparent'
                    }`}
                  />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setTopTab('party');
                    setBottomTab('party');
                  }}
                  className={`min-h-[40px] flex flex-col items-center justify-center leading-none transition-all focus:outline-none whitespace-nowrap ${
                    topTab === 'party'
                      ? 'text-[19px] min-[375px]:text-[21.5px] font-black text-[#111827]'
                      : 'text-[14.5px] min-[375px]:text-[16.5px] font-semibold text-[#64748B] hover:text-[#111827]'
                  }`}
                >
                  <span>Party</span>
                  <span
                    className={`block h-[3.5px] rounded-full mt-1 transition-all ${
                      topTab === 'party'
                        ? 'w-5 bg-gradient-to-r from-[#F59E0B] to-[#FACC15]'
                        : 'w-0 bg-transparent'
                    }`}
                  />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setTopTab('events');
                    setBottomTab('party');
                  }}
                  className={`relative min-h-[40px] flex flex-col items-center justify-center leading-none transition-all focus:outline-none whitespace-nowrap ${
                    topTab === 'events'
                      ? 'text-[19px] min-[375px]:text-[21.5px] font-black text-[#111827]'
                      : 'text-[14.5px] min-[375px]:text-[16.5px] font-semibold text-[#64748B] hover:text-[#111827]'
                  }`}
                >
                  <span className="relative">
                    Events
                    {dailyMissions.some((m) => !m.completed) && (
                      <span className="absolute -top-0.5 -right-2 w-[6px] h-[6px] rounded-full bg-[#EF4444]" />
                    )}
                  </span>
                  <span
                    className={`block h-[3.5px] rounded-full mt-1 transition-all ${
                      topTab === 'events'
                        ? 'w-5 bg-gradient-to-r from-[#F59E0B] to-[#FACC15]'
                        : 'w-0 bg-transparent'
                    }`}
                  />
                </button>
              </nav>

              {/* Right Zone: 3 Genuine 3D Icons on Pure White Bar */}
              <div className="flex items-center gap-0.5">
                {/* 1. Silver-Blue Treasure Chest (Weekly Sign-In & Streak) */}
                <button
                  type="button"
                  onClick={handleDailyCheckIn}
                  aria-label={`Daily Check-in (${checkInStreak} day streak)`}
                  title="Daily Check-In & Rewards"
                  className="relative min-w-[40px] min-h-[40px] flex items-center justify-center active:scale-90 transition-transform focus:outline-none overflow-visible"
                >
                  {checkInFloats.map((floatId) => (
                    <React.Fragment key={floatId}>
                      {CHECKIN_CONFETTI_PARTICLES.map((p, idx) => (
                        <span
                          key={`${floatId}-confetti-${idx}`}
                          className="checkin-coin-confetti"
                          style={
                            {
                              '--tx': p.tx,
                              '--ty-peak': p.tyPeak,
                              '--ty-end': p.tyEnd,
                              '--rot': p.rot,
                              '--scale': p.scale,
                              '--delay': p.delay,
                              '--dur': p.dur,
                            } as React.CSSProperties
                          }
                        />
                      ))}
                      <span className="checkin-coin-float">
                        <span>+5000</span>
                      </span>
                    </React.Fragment>
                  ))}
                  <img
                    src="/assets/home_royal_black/icon_header_chest.webp"
                    alt="Rewards"
                    decoding="sync"
                    loading="eager"
                    className="w-[29px] h-[29px] object-contain drop-shadow-[0_2px_4px_rgba(15,23,42,0.18)]"
                  />
                </button>

                {/* 2. Golden Magnifying Glass Search */}
                <button
                  type="button"
                  onClick={() => setIsSearchOpen(!isSearchOpen)}
                  aria-label="Search Live Rooms"
                  title="Search Live Rooms & Hosts"
                  className="min-w-[40px] min-h-[40px] flex items-center justify-center active:scale-90 transition-transform focus:outline-none"
                >
                  <img
                    src="/assets/home_royal_black/icon_header_search.webp"
                    alt="Search"
                    decoding="sync"
                    loading="eager"
                    className="w-[28px] h-[28px] object-contain drop-shadow-[0_2px_4px_rgba(15,23,42,0.18)]"
                  />
                </button>

                {/* 3. Golden House with Up-Arrow (My Real Live Room / Go Live) */}
                <button
                  type="button"
                  onClick={openGoLiveRoomCreator}
                  aria-label="Go Live / My Room"
                  title="Create or Enter Your Live Room"
                  className="min-w-[40px] min-h-[40px] flex items-center justify-center active:scale-90 transition-transform focus:outline-none"
                >
                  <img
                    src="/assets/home_royal_black/icon_header_house.webp"
                    alt="My Live Room"
                    decoding="sync"
                    loading="eager"
                    className="w-[30px] h-[30px] object-contain drop-shadow-[0_2px_4px_rgba(15,23,42,0.18)]"
                  />
                </button>
              </div>
            </header>

            {/* Collapsible Pure White Search Input Bar */}
            {isSearchOpen && (
              <div className="relative z-20 px-2.5 py-1.5 shrink-0 bg-white border-b border-slate-100">
                <div className="flex items-center bg-[#F8FAFC] rounded-xl border border-slate-200 px-3 py-1.5 shadow-2xs">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search live room name or host..."
                    className="flex-1 bg-transparent text-xs text-[#111827] placeholder:text-slate-400 focus:outline-none"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="text-xs text-[#D97706] font-bold px-1.5"
                    >
                      ✕
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* ================= 1:1 FULL EVENTS CENTER VIEW (ALL 12 EVENTS + 4 CATEGORIES) ================= */}
            {bottomTab === 'party' && topTab === 'events' && (
              <EventsCenterView
                userCoins={userCoins}
                onAddCoins={handleAddCoins}
                onOpenLuckyDraw={() => setIsLuckyDrawOpen(true)}
                onOpenShop={() => setIsShopModalOpen(true)}
                onOpenVipCenter={() => setIsGlobalVipCenterOpen(true)}
                onOpenInviteReward={() => setIsBestRewardOpen(true)}
                onOpenRoomRanking={() => setRankingModalType('room')}
                onOpenCpRanking={() => setRankingModalType('cp')}
                onOpenFamilyRanking={() => setRankingModalType('family')}
                onOpenFamilyWeeklyReward={() =>
                  setFamilyWeeklyCenterState({ screen: 'weekly_reward' })
                }
                onEnterLiveRoom={() => {
                  const targetRoom =
                    liveRoomsWithRanks.find((r) => r.posterType !== 'fruit_game') ||
                    rooms[0] ||
                    buildCurrentUserRealRoom(userProfile);
                  if (targetRoom) {
                    handleRoomCardClick(targetRoom);
                  }
                }}
              />
            )}

            {/* ================= MAIN PURE WHITE BODY CONTENT ================= */}
            {bottomTab === 'party' && topTab !== 'events' && (
              <main
                className="gpu-accelerate relative z-10 flex-1 min-h-0 overflow-y-auto overscroll-y-contain bg-white pb-[calc(4.75rem+env(safe-area-inset-bottom))]"
                style={{ contain: 'layout style' }}
              >
                {/* 1. Hero Promo Banner ("Inviting friends can get $100 at most" + Lucky Draw + Shop) */}
                <HeroLuckyDrawBanner
                  onOpenLuckyDraw={() => setIsLuckyDrawOpen(true)}
                  onOpenShop={() => setIsShopModalOpen(true)}
                  onOpenInviteReward={() => setIsBestRewardOpen(true)}
                  onOpenAdminPanel={() => setIsAdminPanelOpen(true)}
                />

                {/* 2. Three Ornate 3D Golden Palace Podium Stage Cards (Real Room / CP / Family Data) */}
                <RankingCardsRow
                  userProfile={userProfile}
                  onSelectRanking={(type) => setRankingModalType(type)}
                />

                {/* 3. Ornate Royal Gem-Studded Filter Plaques: Popular | New */}
                <div className="px-2.5 mt-2 mb-1.5 flex items-center justify-between shrink-0 bg-white">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleTriggerRoomSort('popular', 'desc')}
                      aria-pressed={roomFilter === 'popular'}
                      aria-label="Popular Live Rooms"
                      className={`min-h-[36px] flex items-center transition-all active:scale-95 focus:outline-none ${
                        roomFilter === 'popular'
                          ? 'opacity-100 scale-[1.02] drop-shadow-[0_2px_6px_rgba(245,158,11,0.3)]'
                          : 'opacity-70 hover:opacity-95'
                      }`}
                    >
                      <img
                        src="/assets/home_royal_black/plaque_popular.webp"
                        alt="Popular"
                        decoding="sync"
                        loading="eager"
                        className="h-[31px] w-auto object-contain pointer-events-none"
                      />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleTriggerRoomSort('new', 'desc')}
                      aria-pressed={roomFilter === 'new'}
                      aria-label="New Live Rooms"
                      className={`min-h-[36px] flex items-center transition-all active:scale-95 focus:outline-none ${
                        roomFilter === 'new'
                          ? 'opacity-100 scale-[1.02] drop-shadow-[0_2px_6px_rgba(245,158,11,0.3)]'
                          : 'opacity-70 hover:opacity-95'
                      }`}
                    >
                      <img
                        src="/assets/home_royal_black/plaque_new.webp"
                        alt="New"
                        decoding="sync"
                        loading="eager"
                        className="h-[31px] w-auto object-contain pointer-events-none"
                      />
                    </button>
                  </div>

                  {topTab === 'mine' ? (
                    <button
                      type="button"
                      onClick={openGoLiveRoomCreator}
                      className="text-[11px] font-extrabold text-[#D97706] hover:underline"
                    >
                      {hasMyOwnLiveRoom ? '⚙️ Manage My Room' : '+ Create My Room'}
                    </button>
                  ) : (
                    <div className="flex items-center gap-2">
                      {!hasMyOwnLiveRoom && (
                        <button
                          type="button"
                          onClick={openGoLiveRoomCreator}
                          className="px-2.5 py-1 rounded-full bg-gradient-to-r from-[#FACC15] to-[#F59E0B] text-[#78350F] text-[10.5px] font-black shadow-2xs active:scale-95 transition-transform"
                        >
                          + Create Room
                        </button>
                      )}
                      <span className="text-[11px] text-slate-500 font-semibold tabular-nums">
                        {displayedRooms.length} Live · Real-Time
                      </span>
                    </div>
                  )}
                </div>

                {/* New User Quick CTA Banner to Create Their Own Separate Voice Room */}
                {!hasMyOwnLiveRoom && (
                  <div className="px-2.5 pb-2">
                    <div className="p-3 rounded-2xl bg-gradient-to-r from-[#0F172A] via-[#1E1B4B] to-[#0F172A] border border-[#FACC15]/55 flex items-center justify-between gap-2.5 shadow-sm">
                      <div className="min-w-0">
                        <div className="text-[12px] font-black text-[#FEF08A] truncate">
                          🎙️ Create Your Own Live Voice Room
                        </div>
                        <div className="text-[10.5px] text-white/75 truncate tabular-nums">
                          Room ID: {userProfile.uid} • Separate Room &amp; Up to 18 Seats
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={openGoLiveRoomCreator}
                        className="shrink-0 px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#FACC15] via-[#F59E0B] to-[#D97706] text-black text-[11px] font-black active:scale-95 transition-transform shadow"
                      >
                        Go Live ›
                      </button>
                    </div>
                  </div>
                )}

                {/* 4. 2-Column Real Live Rooms Grid on Crisp Pure White (#FFFFFF) */}
                <div
                  aria-busy={isRoomGridSorting}
                  className="px-2.5 pt-0.5 pb-4 bg-white"
                >
                  <div className="grid grid-cols-2 gap-x-2.5 gap-y-3 items-start">
                    {displayedRooms.map((room) => {
                      const isFavorite = favoriteRoomIds.includes(room.id);
                      const isRank1 =
                        room.liveRank === 1 &&
                        room.liveHeatScore > 0 &&
                        appliedRoomFilter === 'popular';
                      const isRank2 =
                        room.liveRank === 2 &&
                        room.liveHeatScore > 0 &&
                        appliedRoomFilter === 'popular';
                      const hasRoyalWingFrame = isRank1 || isRank2;

                      return (
                        <div
                          key={`${room.id}-${sortRenderKey}`}
                          className="flex flex-col min-w-0 relative bg-white"
                        >
                          <div className="w-full relative">
                            {/* Subtle Favorite Heart Button */}
                            <button
                              type="button"
                              onClick={(e) => handleToggleFavoriteRoom(room.id, e)}
                              onPointerDown={(e) => e.stopPropagation()}
                              aria-label={
                                isFavorite
                                  ? `Remove ${room.title} from Saved`
                                  : `Save ${room.title}`
                              }
                              aria-pressed={isFavorite}
                              className={`absolute ${
                                hasRoyalWingFrame ? 'top-[13%] right-[10%]' : 'top-2 right-2'
                              } z-30 w-[24px] h-[24px] rounded-full flex items-center justify-center transition-all active:scale-75 focus:outline-none ${
                                isFavorite
                                  ? 'bg-[#E11D48] text-white border border-rose-200 shadow-md'
                                  : 'bg-black/45 hover:bg-black/70 text-white/85 border border-white/25'
                              }`}
                            >
                              <svg
                                className="w-3 h-3"
                                viewBox="0 0 24 24"
                                fill={isFavorite ? 'currentColor' : 'none'}
                                stroke="currentColor"
                                strokeWidth={isFavorite ? '1.5' : '2.2'}
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
                                />
                              </svg>
                            </button>

                            {hasRoyalWingFrame ? (
                              /* #1 Gold Dragon/Phoenix Winged Frame or #2 Ice-Sapphire Crystal Winged Frame */
                              <button
                                type="button"
                                onClick={(e) => handleRoomCardClick(room, e)}
                                onPointerDown={() => handleRoomPressStart(room.id)}
                                onPointerUp={handleRoomPressEnd}
                                onPointerLeave={handleRoomPressEnd}
                                onPointerCancel={handleRoomPressEnd}
                                onContextMenu={(e) => e.preventDefault()}
                                className={`w-full aspect-[524/548] relative block text-left focus:outline-none active:scale-[0.98] transition-transform ${
                                  launchingRoomId === room.id ? 'scale-95' : ''
                                }`}
                              >
                                {/* Inner Live Cover Window */}
                                <div className="absolute left-[7.4%] right-[7.4%] top-[10.4%] bottom-[6.2%] rounded-[12px] overflow-hidden z-10 bg-[#0A0D14]">
                                  {room.posterType === 'cs_room' && (
                                    <CSRoomPoster
                                      hostAvatar={room.hostAvatar}
                                      hostName={room.hostName}
                                      count={room.listenerCount}
                                    />
                                  )}
                                  {room.posterType === 'coin_seller' && (
                                    <CoinSellerPoster
                                      hostAvatar={room.hostAvatar}
                                      hostName={room.hostName}
                                      count={room.listenerCount}
                                    />
                                  )}
                                  {(room.posterType === 'real_user' ||
                                    room.posterType === 'alone_girl') && (
                                    <AloneRoomPoster
                                      coverUrl={room.coverUrl}
                                      hostAvatar={room.hostAvatar}
                                      hostName={room.hostName}
                                      count={room.listenerCount}
                                      levelBadge={room.levelBadge}
                                      isNew={room.isNew}
                                    />
                                  )}
                                  {room.posterType === 'fruit_game' && (
                                    <FruitGamePoster timerSeconds={fruitTimer} />
                                  )}
                                </div>

                                {/* Genuine 3D Winged Crown Frame Overlay (#1 Gold / #2 Ice-Sapphire) */}
                                <img
                                  src={
                                    isRank1
                                      ? '/assets/home_royal_black/room_frame_rank1_gold.webp'
                                      : '/assets/home_royal_black/room_frame_rank2_blue.webp'
                                  }
                                  alt={isRank1 ? 'No.1 Ranked Live Room' : 'No.2 Ranked Live Room'}
                                  decoding="sync"
                                  loading="eager"
                                  className="absolute inset-0 w-full h-full object-contain z-20 pointer-events-none select-none"
                                />
                              </button>
                            ) : (
                              /* Standard Real User Live Room Cover Card (with ROCKET live badge when active) */
                              <button
                                type="button"
                                onClick={(e) => handleRoomCardClick(room, e)}
                                onPointerDown={() => handleRoomPressStart(room.id)}
                                onPointerUp={handleRoomPressEnd}
                                onPointerLeave={handleRoomPressEnd}
                                onPointerCancel={handleRoomPressEnd}
                                onContextMenu={(e) => e.preventDefault()}
                                className={`w-full aspect-square rounded-[14px] overflow-hidden relative block text-left border border-slate-200/90 bg-[#0A0D14] shadow-[0_4px_14px_rgba(15,23,42,0.1)] focus:outline-none active:scale-[0.98] transition-transform ${
                                  launchingRoomId === room.id ? 'scale-95' : ''
                                }`}
                              >
                                {/* Top-Left ROCKET Live Event Badge */}
                                {room.hasRocketLive && (
                                  <div className="absolute top-1.5 left-1.5 z-30 h-[20px] px-2 rounded-full flex items-center gap-1 border border-[#FDE68A]/75 shadow-md pointer-events-none bg-gradient-to-r from-[#7E22CE] to-[#DB2777]">
                                    <span className="text-[11px] leading-none">🚀</span>
                                    <span className="text-[9.5px] font-black text-[#FEF08A] tracking-wider leading-none">
                                      ROCKET
                                    </span>
                                  </div>
                                )}

                                <div className="w-full h-full">
                                  {room.posterType === 'cs_room' && (
                                    <CSRoomPoster
                                      hostAvatar={room.hostAvatar}
                                      hostName={room.hostName}
                                      count={room.listenerCount}
                                    />
                                  )}
                                  {room.posterType === 'coin_seller' && (
                                    <CoinSellerPoster
                                      hostAvatar={room.hostAvatar}
                                      hostName={room.hostName}
                                      count={room.listenerCount}
                                    />
                                  )}
                                  {(room.posterType === 'real_user' ||
                                    room.posterType === 'alone_girl') && (
                                    <AloneRoomPoster
                                      coverUrl={room.coverUrl}
                                      hostAvatar={room.hostAvatar}
                                      hostName={room.hostName}
                                      count={room.listenerCount}
                                      levelBadge={room.levelBadge}
                                      isNew={room.isNew}
                                      hideTopLeftBadges={Boolean(room.hasRocketLive)}
                                    />
                                  )}
                                  {room.posterType === 'fruit_game' && (
                                    <FruitGamePoster timerSeconds={fruitTimer} />
                                  )}
                                </div>
                              </button>
                            )}
                          </div>

                          {/* Crisp Dark Room Title + Country Flag on Pure White (#FFFFFF) */}
                          <div className="mt-1 px-1 flex items-center justify-between gap-1.5 min-w-0">
                            <div className="flex items-center gap-1.5 min-w-0 flex-1">
                              {room.countryFlag === 'IN' && <IndiaFlagIcon />}
                              <span className="font-extrabold text-[12.5px] text-[#1E293B] truncate leading-tight">
                                {room.title}
                              </span>
                            </div>
                            {appliedRoomFilter === 'new' && (
                              <span className="text-[10px] text-[#D97706] font-bold shrink-0 tabular-nums">
                                {room.createdAgoLabel || 'Live'}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  {displayedRooms.length === 0 && (
                    <div className="mt-3 p-5 rounded-2xl bg-[#F8FAFC] border border-dashed border-slate-300 text-center space-y-2.5">
                      <p className="text-xs font-extrabold text-slate-700">
                        {debouncedSearchQuery.trim()
                          ? 'No matching live rooms found'
                          : topTab === 'mine'
                          ? 'You have not created or saved a live room yet'
                          : 'No live rooms broadcasting right now — be #1!'}
                      </p>
                      <button
                        type="button"
                        onClick={openGoLiveRoomCreator}
                        className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#FACC15] to-[#F59E0B] text-[#78350F] text-xs font-black shadow-2xs active:scale-95 transition-transform"
                      >
                        🎙️ Create My Live Voice Room
                      </button>
                    </div>
                  )}
                </div>
              </main>
            )}

            {/* ================= DISCOVER TAB VIEW (PURE WHITE #FFFFFF) ================= */}
            {bottomTab === 'moments' && (
              <div className="relative z-10 p-3.5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] space-y-3 flex-1 min-h-0 overflow-y-auto overscroll-y-contain bg-white">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-black text-[#111827]">
                    🥁 Discover Live Moments &amp; Hot Rooms
                  </h2>
                  <span className="text-[11px] text-slate-500 font-semibold tabular-nums">
                    {liveRoomsWithRanks.length} Rooms Live
                  </span>
                </div>

                {liveRoomsWithRanks.map((r) => (
                  <div
                    key={r.id}
                    className="p-3 rounded-2xl bg-[#F8FAFC] border border-slate-200/90 space-y-2.5 shadow-2xs"
                  >
                    <div className="flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() =>
                          setProfileHomepageTarget({
                            uid: r.hostUid,
                            name: r.hostName,
                            avatar: r.hostAvatar,
                            activeRoomId: r.id,
                          })
                        }
                        className="flex items-center gap-2.5 text-left"
                      >
                        <img
                          src={r.hostAvatar}
                          alt={r.hostName}
                          decoding="sync"
                          loading="eager"
                          referrerPolicy="no-referrer"
                          className="w-10 h-10 rounded-full object-cover border border-amber-400"
                        />
                        <div>
                          <div className="text-xs font-extrabold text-[#111827]">{r.hostName}</div>
                          <div className="text-[10px] text-slate-500 tabular-nums">
                            {r.createdAgoLabel} · 🇮🇳 India · Heat {formatRankingScore(r.liveHeatScore)}
                          </div>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setBottomTab('party');
                          handleRoomCardClick(r);
                        }}
                        className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#FACC15] to-[#F59E0B] text-[#78350F] text-[11px] font-black active:scale-95 transition-transform shadow-2xs"
                      >
                        🎤 Join Live
                      </button>
                    </div>
                    <p className="text-xs text-slate-700 leading-relaxed">{r.roomNotice}</p>
                  </div>
                ))}
              </div>
            )}

            {/* ================= MESSAGES TAB VIEW (PURE WHITE #FFFFFF) ================= */}
            {bottomTab === 'messages' && (
              <div className="relative z-10 p-3.5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] space-y-2.5 flex-1 min-h-0 overflow-y-auto overscroll-y-contain bg-white">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-black text-[#111827]">
                    🔔 Messages{unreadDirectCount > 0 ? ` (${unreadDirectCount})` : ''}
                  </h2>
                  <button
                    type="button"
                    onClick={() => setBottomTab('party')}
                    className="text-xs font-bold text-[#D97706]"
                  >
                    Back to Party ›
                  </button>
                </div>
                {selfResolvedProfile.directMessages.map((msg) => {
                  const senderAvatar =
                    resolveFullUserProfile({ uid: msg.senderUid, name: msg.senderName }).avatar ||
                    ASSETS.BOY_CHIN_AVATAR;
                  return (
                    <button
                      key={msg.id}
                      type="button"
                      onClick={() =>
                        setProfileHomepageTarget({
                          uid: msg.senderUid,
                          name: msg.senderName,
                          avatar: senderAvatar,
                        })
                      }
                      className="w-full flex items-center justify-between p-2.5 rounded-2xl bg-amber-50/70 border border-amber-200/80 text-left shadow-2xs"
                    >
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <img
                          src={senderAvatar}
                          alt={msg.senderName}
                          referrerPolicy="no-referrer"
                          className="w-10 h-10 rounded-full object-cover border border-amber-400 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="text-xs font-extrabold text-[#111827] truncate">
                            {msg.senderName}
                          </div>
                          <div className="text-[11px] text-slate-600 truncate">{msg.text}</div>
                        </div>
                      </div>
                      <span className="ml-2 text-[10px] font-bold text-amber-700 shrink-0">
                        {msg.timestamp}
                      </span>
                    </button>
                  );
                })}
                {liveRoomsWithRanks.map((r) => (
                  <div
                    key={r.id}
                    className="w-full flex items-center justify-between p-2.5 rounded-2xl bg-[#F8FAFC] border border-slate-200/90 text-left shadow-2xs"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setProfileHomepageTarget({
                          uid: r.hostUid,
                          name: r.hostName,
                          avatar: r.hostAvatar,
                          activeRoomId: r.id,
                        })
                      }
                      className="flex items-center gap-2.5 min-w-0 text-left flex-1"
                    >
                      <img
                        src={r.hostAvatar}
                        alt={r.hostName}
                        decoding="sync"
                        loading="eager"
                        referrerPolicy="no-referrer"
                        className="w-10 h-10 rounded-full object-cover border border-amber-400 shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold text-[#111827] truncate">
                          {r.hostName}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">{r.roomNotice}</div>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRoomCardClick(r)}
                      className="ml-2 px-3 py-1 rounded-lg bg-[#E11D48] text-white text-[10px] font-extrabold shrink-0 active:scale-95"
                    >
                      Live ›
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* ================= FLOATING BOTTOM-RIGHT GOLDEN TREASURE CHEST + TIMER + "receive" ================= */}
            {bottomTab === 'party' && topTab !== 'events' && (
              <button
                type="button"
                onClick={handleClaimFloatingChest}
                aria-label={`Receive Treasure Chest Bonus (${formattedChestTimer})`}
                className="absolute right-2.5 bottom-[calc(68px+env(safe-area-inset-bottom))] z-30 flex flex-col items-center active:scale-95 transition-transform focus:outline-none select-none"
              >
                <div className="relative w-[48px] h-[44px] flex items-center justify-center">
                  <img
                    src={ASSETS.WALLET_TREASURE_CHEST}
                    alt="Treasure Chest"
                    decoding="sync"
                    loading="eager"
                    className="w-[46px] h-[42px] rounded-xl object-cover border border-[#F59E0B] shadow-[0_4px_12px_rgba(245,158,11,0.35)]"
                  />
                </div>
                <span className="-mt-1.5 px-1.5 py-[1px] rounded-md bg-[#1E293B] border border-amber-300/70 text-[9.5px] font-extrabold text-white tabular-nums leading-tight shadow-2xs">
                  {formattedChestTimer}
                </span>
                <span
                  className="-mt-0.5 px-2.5 py-[2px] rounded-full border border-[#F59E0B] text-[10px] font-black text-[#78350F] leading-tight shadow-[0_2px_8px_rgba(245,158,11,0.35)]"
                  style={{
                    background: 'linear-gradient(180deg, #FEF08A 0%, #FACC15 55%, #F59E0B 100%)',
                  }}
                >
                  receive
                </span>
              </button>
            )}

            {/* ================= PURE WHITE 5-BUTTON BOTTOM NAVIGATION BAR ================= */}
            <nav
              aria-label="Bottom Navigation"
              className="w-full min-h-[58px] h-auto pt-1 pb-[max(4px,env(safe-area-inset-bottom))] relative z-40 shrink-0 grid grid-cols-5 items-center px-1 bg-white border-t border-slate-200/90 shadow-[0_-4px_16px_rgba(15,23,42,0.06)]"
            >
              {/* 1. Party (3D Golden Palace Dome) */}
              <button
                type="button"
                onClick={() => handleSelectBottomTab('party')}
                aria-label="Party"
                className="h-full flex flex-col items-center justify-center focus:outline-none active:scale-95 transition-transform"
              >
                <img
                  src="/assets/home_royal_black/nav_icon_party.webp"
                  alt=""
                  decoding="sync"
                  loading="eager"
                  className={`w-[30px] h-[25px] object-contain transition-transform ${
                    bottomTab === 'party'
                      ? 'scale-105 drop-shadow-[0_2px_4px_rgba(245,158,11,0.35)]'
                      : 'opacity-85'
                  }`}
                />
                <span
                  className={`text-[10.5px] leading-none mt-1 ${
                    bottomTab === 'party'
                      ? 'font-black text-[#111827]'
                      : 'font-semibold text-[#64748B]'
                  }`}
                >
                  Party
                </span>
              </button>

              {/* 2. Discover (3D Golden Royal Drum) */}
              <button
                type="button"
                onClick={() => handleSelectBottomTab('moments')}
                aria-label="Discover"
                className="h-full flex flex-col items-center justify-center focus:outline-none active:scale-95 transition-transform"
              >
                <img
                  src="/assets/home_royal_black/nav_icon_discover.webp"
                  alt=""
                  decoding="sync"
                  loading="eager"
                  className={`w-[30px] h-[25px] object-contain transition-transform ${
                    bottomTab === 'moments'
                      ? 'scale-105 drop-shadow-[0_2px_4px_rgba(245,158,11,0.35)]'
                      : 'opacity-85'
                  }`}
                />
                <span
                  className={`text-[10.5px] leading-none mt-1 ${
                    bottomTab === 'moments'
                      ? 'font-black text-[#111827]'
                      : 'font-semibold text-[#64748B]'
                  }`}
                >
                  Discover
                </span>
              </button>

              {/* 3. Family (3D Golden Family Trio -> Opens Real Live Family Center: Home / Management / Weekly Rewards) */}
              <button
                type="button"
                onClick={() => {
                  playUIClick('nav');
                  setFamilyWeeklyCenterState({ screen: 'home' });
                }}
                aria-label="Family"
                className="h-full flex flex-col items-center justify-center focus:outline-none active:scale-95 transition-transform"
              >
                <img
                  src="/assets/home_royal_black/nav_icon_family.webp"
                  alt=""
                  decoding="sync"
                  loading="eager"
                  className="w-[30px] h-[25px] object-contain opacity-90 hover:opacity-100"
                />
                <span className="text-[10.5px] leading-none mt-1 font-semibold text-[#64748B]">
                  Family
                </span>
              </button>

              {/* 4. Message (3D Golden Bell + Real Unread Message Count Badge) */}
              <button
                type="button"
                onClick={() => handleSelectBottomTab('messages')}
                aria-label="Message"
                className="relative h-full flex flex-col items-center justify-center focus:outline-none active:scale-95 transition-transform"
              >
                <div className="relative">
                  <img
                    src="/assets/home_royal_black/nav_icon_message.webp"
                    alt=""
                    decoding="sync"
                    loading="eager"
                    className={`w-[30px] h-[25px] object-contain transition-transform ${
                      bottomTab === 'messages'
                        ? 'scale-105 drop-shadow-[0_2px_4px_rgba(245,158,11,0.35)]'
                        : 'opacity-85'
                    }`}
                  />
                  {unreadDirectCount > 0 && (
                    <span className="absolute -top-1 -right-3 px-1.5 py-[0.5px] rounded-full bg-[#EF4444] text-white text-[8.5px] font-black leading-tight border border-white tabular-nums shadow-2xs">
                      {unreadDirectCount > 99 ? '99+' : unreadDirectCount}
                    </span>
                  )}
                </div>
                <span
                  className={`text-[10.5px] leading-none mt-1 ${
                    bottomTab === 'messages'
                      ? 'font-black text-[#111827]'
                      : 'font-semibold text-[#64748B]'
                  }`}
                >
                  Message
                </span>
              </button>

              {/* 5. Me (3D Golden Crescent & Lantern -> Opens Wallet/Profile) */}
              <button
                type="button"
                onClick={() => handleSelectBottomTab('profile')}
                aria-label="Me"
                className="relative h-full flex flex-col items-center justify-center focus:outline-none active:scale-95 transition-transform"
              >
                <div className="relative">
                  <img
                    src="/assets/home_royal_black/nav_icon_me.webp"
                    alt=""
                    decoding="sync"
                    loading="eager"
                    className="w-[30px] h-[25px] object-contain opacity-90 hover:opacity-100"
                  />
                  {savedRooms.length > 0 && (
                    <span className="absolute -top-0.5 -right-2 min-w-[14px] h-[14px] px-1 rounded-full bg-[#E11D48] text-white text-[8px] font-extrabold flex items-center justify-center leading-none border border-white tabular-nums">
                      {savedRooms.length}
                    </span>
                  )}
                </div>
                <span className="text-[10.5px] leading-none mt-1 font-semibold text-[#64748B]">
                  Me
                </span>
              </button>
            </nav>
          </>
        )}

        {/* ================= REAL "GO LIVE / CREATE MY SEPARATE LIVE ROOM" MODAL ================= */}
        {isGoLiveModalOpen && (
          <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
            <div className="w-full max-w-[min(100%,380px)] max-h-[90dvh] overflow-y-auto overscroll-y-contain rounded-3xl bg-[#080B10] border border-[#FACC15]/45 p-4 text-white shadow-[0_0_40px_rgba(0,0,0,0.95)] space-y-3.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <img
                    src="/assets/home_royal_black/icon_header_house.webp"
                    alt=""
                    className="w-8 h-8 object-contain"
                  />
                  <div>
                    <h3 className="text-sm font-black text-[#FEF08A]">
                      {hasMyOwnLiveRoom ? 'Manage My Live Voice Room' : 'Create My Live Voice Room'}
                    </h3>
                    <p className="text-[10.5px] text-white/60 tabular-nums">
                      Permanent Room ID: {userProfile.uid} • Visible to All Users
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsGoLiveModalOpen(false)}
                  className="w-7 h-7 rounded-full bg-white/10 text-white text-xs font-bold flex items-center justify-center"
                >
                  ✕
                </button>
              </div>

              {/* Room Cover Photo Uploader + Preview */}
              <div className="flex items-center gap-3 p-2.5 rounded-2xl bg-white/5 border border-white/10">
                <button
                  type="button"
                  onClick={() => goLiveCoverInputRef.current?.click()}
                  className="relative w-16 h-16 rounded-xl overflow-hidden border border-[#FACC15]/70 shrink-0 active:scale-95 transition-transform"
                >
                  <img
                    src={goLiveCoverUrl || userProfile.avatar || ASSETS.BOY_CHIN_AVATAR}
                    alt="Room Cover"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute bottom-0 inset-x-0 bg-black/75 text-[9px] font-extrabold text-[#FEF08A] py-0.5 text-center">
                    📷 Cover
                  </span>
                </button>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="text-xs font-extrabold text-white truncate">
                    Host: {userProfile.nickname}
                  </div>
                  <div className="text-[10.5px] text-white/60">
                    Tap photo to upload custom room poster cover
                  </div>
                </div>
                <input
                  ref={goLiveCoverInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleGoLiveCoverUpload}
                  className="hidden"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-[11px] font-bold text-white/80">
                  Live Room Title
                </label>
                <input
                  type="text"
                  maxLength={BLUEPRINT_LIMITS.ROOM_TITLE_MAX}
                  value={goLiveTitle}
                  onChange={(e) =>
                    setGoLiveTitle(e.target.value.slice(0, BLUEPRINT_LIMITS.ROOM_TITLE_MAX))
                  }
                  placeholder={`${userProfile.nickname || 'Star'}'s Royal Party`}
                  className="w-full px-3 py-2 rounded-xl bg-black border border-white/20 text-xs text-white focus:outline-none focus:border-[#FACC15]"
                />
              </div>

              {/* Microphone Seat Capacity Selector (8 to 18 Seats) */}
              <div className="space-y-1.5">
                <label className="block text-[11px] font-bold text-white/80">
                  Microphone Seats Capacity
                </label>
                <div className="grid grid-cols-5 gap-1.5">
                  {([8, 10, 12, 15, 18] as const).map((cnt) => (
                    <button
                      key={cnt}
                      type="button"
                      onClick={() => {
                        playUIClick('toggle');
                        setGoLiveSeatCount(cnt);
                      }}
                      className={`py-1.5 rounded-lg text-[11px] font-extrabold border transition-all ${
                        goLiveSeatCount === cnt
                          ? 'bg-[#FACC15] text-black border-[#FEF08A]'
                          : 'bg-black/70 text-white/70 border-white/15'
                      }`}
                    >
                      {cnt}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-[11px] font-bold text-white/80">
                  Room Welcome Announcement
                </label>
                <textarea
                  rows={2}
                  maxLength={BLUEPRINT_LIMITS.ROOM_NOTICE_MAX}
                  value={goLiveNotice}
                  onChange={(e) =>
                    setGoLiveNotice(e.target.value.slice(0, BLUEPRINT_LIMITS.ROOM_NOTICE_MAX))
                  }
                  placeholder="🎤 Grab a mic seat, chat & send gifts to reach #1!"
                  className="w-full px-3 py-2 rounded-xl bg-black border border-white/20 text-xs text-white focus:outline-none focus:border-[#FACC15] resize-none"
                />
              </div>

              <button
                type="button"
                onClick={handleCreateOrEnterMyLiveRoom}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#FACC15] via-[#F59E0B] to-[#D97706] text-black font-black text-xs shadow-lg active:scale-[0.99] transition-transform"
              >
                🎙️ {hasMyOwnLiveRoom ? 'Save & Enter My Live Room' : 'Create & Enter My Live Room Now'}
              </button>
            </div>
          </div>
        )}



        {/* ================= FLOATING OUTSIDE SPINNING CIRCULAR ("GOL GOL") REAL-DATA MINIMIZED ROOM DP ================= */}
        {liveMinimizedRoomData && !openRoomModal && userProfile.isLoggedIn && (
          <div
            ref={(el) => {
              miniWidgetRef.current = el;
              if (el) {
                const { tx, ty } = miniOffsetRef.current;
                el.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;
              }
            }}
            onPointerDown={(e) => {
              if ((e.target as HTMLElement).closest('[data-close-mini-room="true"]')) {
                return;
              }
              miniDragStateRef.current = {
                pointerId: e.pointerId,
                startClientX: e.clientX,
                startClientY: e.clientY,
                baseTx: miniOffsetRef.current.tx,
                baseTy: miniOffsetRef.current.ty,
                moved: false,
              };
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              const drag = miniDragStateRef.current;
              if (drag.pointerId !== e.pointerId) return;
              const dx = e.clientX - drag.startClientX;
              const dy = e.clientY - drag.startClientY;
              if (!drag.moved && Math.hypot(dx, dy) > 6) {
                drag.moved = true;
              }
              if (!drag.moved) return;
              const frameRect = mobileFrameRef.current?.getBoundingClientRect();
              const minTx = frameRect ? -(frameRect.width - 84) : -320;
              const maxTx = 4;
              const minTy = frameRect ? -(frameRect.height - 236) : -540;
              const maxTy = 84;
              const nextTx = Math.max(minTx, Math.min(maxTx, drag.baseTx + dx));
              const nextTy = Math.max(minTy, Math.min(maxTy, drag.baseTy + dy));
              miniOffsetRef.current = { tx: nextTx, ty: nextTy };
              if (miniWidgetRef.current) {
                miniWidgetRef.current.style.transform = `translate3d(${nextTx}px, ${nextTy}px, 0)`;
              }
            }}
            onPointerUp={(e) => {
              const drag = miniDragStateRef.current;
              if (drag.pointerId !== e.pointerId) return;
              const wasDragged = drag.moved;
              miniDragStateRef.current.pointerId = null;
              miniDragStateRef.current.moved = false;
              if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                e.currentTarget.releasePointerCapture(e.pointerId);
              }
              if (!wasDragged) {
                playUIClick('card');
                const frameEl = mobileFrameRef.current;
                if (frameEl) {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const fRect = frameEl.getBoundingClientRect();
                  const pctX = Math.max(
                    15,
                    Math.min(88, Math.round(((rect.left + rect.width / 2 - fRect.left) / fRect.width) * 100))
                  );
                  const pctY = Math.max(
                    15,
                    Math.min(88, Math.round(((rect.top + rect.height / 2 - fRect.top) / fRect.height) * 100))
                  );
                  setRoomModalOrigin({ x: `${pctX}%`, y: `${pctY}%` });
                }
                setCurrentRoomInDock(liveMinimizedRoomData.room);
                setOpenRoomModal(liveMinimizedRoomData.room);
              }
            }}
            onPointerCancel={(e) => {
              miniDragStateRef.current.pointerId = null;
              miniDragStateRef.current.moved = false;
              if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                e.currentTarget.releasePointerCapture(e.pointerId);
              }
            }}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                playUIClick('card');
                setCurrentRoomInDock(liveMinimizedRoomData.room);
                setOpenRoomModal(liveMinimizedRoomData.room);
              }
            }}
            aria-label={`Return to minimized live room ${liveMinimizedRoomData.title}`}
            className="absolute right-2.5 bottom-[calc(148px+env(safe-area-inset-bottom))] z-[46] flex flex-col items-center touch-none cursor-pointer select-none focus:outline-none"
          >
            <div className="relative w-[62px] h-[62px] flex items-center justify-center">
              {/* Outer Circular Live Gradient Ring Matching Minimize Accent */}
              <div className="w-full h-full rounded-full bg-gradient-to-b from-[#FF1405] via-[#FF5200] to-[#FF8B00] p-[2.5px] shadow-[0_8px_22px_rgba(0,0,0,0.42)] active:scale-95 transition-transform">
                <div className="w-full h-full rounded-full overflow-hidden bg-[#0B0E1A] p-[1.5px]">
                  <img
                    src={liveMinimizedRoomData.dpUrl}
                    alt={liveMinimizedRoomData.title}
                    referrerPolicy="no-referrer"
                    draggable={false}
                    onError={(ev) => {
                      const img = ev.currentTarget;
                      if (img.src !== liveMinimizedRoomData.fallbackDpUrl) {
                        img.src = liveMinimizedRoomData.fallbackDpUrl;
                      }
                    }}
                    className="w-full h-full rounded-full object-cover minimized-room-dp-spin pointer-events-none select-none"
                  />
                </div>
              </div>

              {/* Stationary Top-Right Close ("✕") Button to Exit Minimized Room */}
              <button
                type="button"
                data-close-mini-room="true"
                onClick={(e) => {
                  e.stopPropagation();
                  playUIClick('tap');
                  setMinimizedRoom(null);
                }}
                aria-label="Close minimized room"
                className="absolute -top-1 -right-1 z-20 w-[20px] h-[20px] rounded-full bg-[#111827]/90 border border-white/45 text-white flex items-center justify-center shadow-md active:scale-90 transition-transform cursor-pointer"
              >
                <svg className="w-[10px] h-[10px]" viewBox="0 0 14 14" fill="none">
                  <path
                    d="M3.5 3.5L10.5 10.5M10.5 3.5L3.5 10.5"
                    stroke="#FFFFFF"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </svg>
              </button>
            </div>

            {/* Real Room Name Label Below Spinning Circular DP */}
            <span className="-mt-1.5 relative z-10 max-w-[76px] px-2 py-[2px] rounded-full bg-[#0F172A]/90 border border-white/20 text-[9.5px] font-bold text-white leading-tight truncate shadow-sm pointer-events-none">
              {liveMinimizedRoomData.title}
            </span>
          </div>
        )}

        {/* ================= INTERACTIVE MODALS ================= */}
        {activeEntryEffectEvent && (
          <RoomEntryZoomOverlay
            key={activeEntryEffectEvent.key}
            userProfile={userProfile}
            avatarFrameNode={
              <ProfileAvatarFrameRenderer userProfile={userProfile} size="lg" />
            }
            overrideEffectUrl={activeEntryEffectEvent.url}
            overrideEffectFormat={activeEntryEffectEvent.format}
            overrideEffectName={activeEntryEffectEvent.name}
            onComplete={handleClearEntryEffect}
          />
        )}

        {openRoomModal && (
          <ActiveRoomModal
            room={
              liveRoomsWithRanks.find((r) => r.id === openRoomModal.id) ||
              rooms.find((r) => r.id === openRoomModal.id) ||
              openRoomModal
            }
            userCoins={userCoins}
            onAddCoins={handleAddCoins}
            onSpendCoins={handleSpendCoins}
            onMinimize={(snapshot) => {
              if (snapshot) {
                setMinimizedRoom(snapshot);
                setCurrentRoomInDock(snapshot.room);
              }
              setOpenRoomModal(null);
            }}
            onClose={() => {
              setMinimizedRoom(null);
              setOpenRoomModal(null);
            }}
            onOpenLuckyDraw={() => setIsLuckyDrawOpen(true)}
            onOpenFruitGame={() => setIsFruitGameOpen(true)}
            onOpenGiftRanking={() => setRankingModalType('room')}
            onGiftSent={() => handleProgressMission('send_gift')}
            modalOrigin={roomModalOrigin}
            userProfile={userProfile}
            onOpenUserProfileHomepage={(target) => setProfileHomepageTarget(target)}
            onSwitchRoomById={(targetRoomId) => {
              const found =
                liveRoomsWithRanks.find((r) => r.id === targetRoomId) ||
                rooms.find((r) => r.id === targetRoomId);
              if (found) {
                setCurrentRoomInDock(found);
                setOpenRoomModal(found);
              }
            }}
          />
        )}

        {isWeeklySignInOpen && (
          <WeeklySignInModal
            userUid={userProfile.uid}
            onAddCoins={handleAddCoins}
            onSyncStreak={(days) => {
              if (checkInStreak !== days) {
                setStreakPopKey(Date.now());
              }
              setCheckInStreak(days);
            }}
            onClose={() => setIsWeeklySignInOpen(false)}
          />
        )}

        {isBestRewardOpen && (
          <BestRewardModal
            userProfile={userProfile}
            onUpdateProfile={handleUpdateProfile}
            onClaimReward={handleClaimBestReward}
            onClose={() => setIsBestRewardOpen(false)}
          />
        )}

        {isLuckyDrawOpen && (
          <LuckyDrawModal
            userCoins={userCoins}
            onSpendCoins={handleSpendCoins}
            onAddCoins={handleAddCoins}
            onClose={() => setIsLuckyDrawOpen(false)}
          />
        )}

        {isFruitGameOpen && (
          <FruitGameModal
            userCoins={userCoins}
            userProfile={userProfile}
            timerSeconds={fruitTimer}
            onSpendCoins={handleSpendCoins}
            onAddCoins={handleAddCoins}
            onClose={() => setIsFruitGameOpen(false)}
          />
        )}

        {rankingModalType === 'room' && (
          <GiftRankingModal
            initialCategory="room"
            userProfile={userProfile}
            userCoins={userCoins}
            onSpendCoins={handleSpendCoins}
            onEnterRoom={(selectedRoom) => setOpenRoomModal(selectedRoom)}
            onOpenUserProfileHomepage={(target) => setProfileHomepageTarget(target)}
            onClose={() => setRankingModalType(null)}
          />
        )}

        {rankingModalType === 'cp' && (
          <CpRankingModal
            userProfile={userProfile}
            userCoins={userCoins}
            onSpendCoins={handleSpendCoins}
            onOpenRoomById={(targetRoomId) => {
              const found =
                rooms.find((r) => r.id === targetRoomId) ||
                rooms[0] ||
                buildCurrentUserRealRoom(userProfile);
              if (found) {
                setCurrentRoomInDock(found);
                setOpenRoomModal(found);
              }
            }}
            onOpenUserProfileHomepage={(target) => setProfileHomepageTarget(target)}
            onClose={() => setRankingModalType(null)}
          />
        )}

        {rankingModalType === 'family' && (
          <FamilyRankingModal
            userProfile={userProfile}
            userCoins={userCoins}
            onSpendCoins={handleSpendCoins}
            onOpenRoomById={(targetRoomId) => {
              const found =
                rooms.find((r) => r.id === targetRoomId) ||
                rooms[0] ||
                buildCurrentUserRealRoom(userProfile);
              if (found) {
                setCurrentRoomInDock(found);
                setOpenRoomModal(found);
              }
            }}
            onOpenUserProfileHomepage={(target) => setProfileHomepageTarget(target)}
            onOpenFamilyCenter={(screen, familyId) => {
              setRankingModalType(null);
              setFamilyWeeklyCenterState({ screen, familyId });
            }}
            onClose={() => setRankingModalType(null)}
          />
        )}

        {familyWeeklyCenterState && (
          <FamilyWeeklyCenterModal
            initialScreen={familyWeeklyCenterState.screen}
            initialFamilyId={familyWeeklyCenterState.familyId}
            userProfile={userProfile}
            userCoins={userCoins}
            onAddCoins={handleAddCoins}
            onSpendCoins={handleSpendCoins}
            onOpenFamilyRanking={() => {
              setFamilyWeeklyCenterState(null);
              setRankingModalType('family');
            }}
            onOpenLiveRoom={() => {
              const targetRoom =
                liveRoomsWithRanks.find((r) => r.posterType !== 'fruit_game') ||
                rooms[0] ||
                buildCurrentUserRealRoom(userProfile);
              if (targetRoom) {
                handleRoomCardClick(targetRoom);
              }
            }}
            onOpenUserProfileHomepage={(target) => setProfileHomepageTarget(target)}
            onClose={() => setFamilyWeeklyCenterState(null)}
          />
        )}

        {rankingModalType &&
          rankingModalType !== 'room' &&
          rankingModalType !== 'cp' &&
          rankingModalType !== 'family' && (
            <RankingModal
              initialTab={rankingModalType}
              userProfile={userProfile}
              onSpendCoins={handleSpendCoins}
              onOpenRoomById={(targetRoomId) => {
                const found =
                  rooms.find((r) => r.id === targetRoomId) ||
                  rooms[0] ||
                  buildCurrentUserRealRoom(userProfile);
                if (found) {
                  setCurrentRoomInDock(found);
                  setOpenRoomModal(found);
                }
              }}
              onOpenUserProfileHomepage={(target) => setProfileHomepageTarget(target)}
              onClose={() => setRankingModalType(null)}
            />
          )}

        {profileHomepageTarget && (
          <UserProfileHomepageModal
            target={profileHomepageTarget}
            currentUserProfile={userProfile}
            userCoins={userCoins}
            onSpendCoins={handleSpendCoins}
            onClose={() => setProfileHomepageTarget(null)}
            onEnterRoom={(selectedRoom) => setOpenRoomModal(selectedRoom)}
            onOpenShopModal={() => {
              setShopModalInitialView('shop');
              setIsShopModalOpen(true);
            }}
            onOpenVipCenter={() => setIsGlobalVipCenterOpen(true)}
            onOpenFamilyHome={(famId) =>
              setFamilyWeeklyCenterState({ screen: 'home', familyId: famId })
            }
            onSelectOtherUser={(nextTarget) => setProfileHomepageTarget(nextTarget)}
            onOpenMedalOfHonor={(target) =>
              setMedalOfHonorTarget(
                target || {
                  uid: profileHomepageTarget.uid || userProfile.uid,
                  name: profileHomepageTarget.name || userProfile.nickname,
                }
              )
            }
          />
        )}

        {medalOfHonorTarget && (
          <MedalOfHonorModal
            targetUid={medalOfHonorTarget.uid}
            targetName={medalOfHonorTarget.name}
            initialAdminOpen={Boolean(medalOfHonorTarget.openAdmin)}
            currentUserProfile={userProfile}
            onClose={() => setMedalOfHonorTarget(null)}
          />
        )}

        {isGlobalVipCenterOpen && (
          <SvipCenterModal
            userCoins={userCoins}
            onAddCoins={handleAddCoins}
            userProfile={userProfile}
            onOpenShopModal={() => {
              setIsGlobalVipCenterOpen(false);
              setShopModalInitialView('shop');
              setIsShopModalOpen(true);
            }}
            onClose={() => setIsGlobalVipCenterOpen(false)}
          />
        )}

        {isShopModalOpen && (
          <ShopModal
            isShopPopulated={isShopPopulated}
            userCoins={userCoins}
            userProfile={userProfile}
            initialView={shopModalInitialView}
            initialCategory={shopModalInitialCategory}
            onSpendCoins={handleSpendCoins}
            onEquipShopItem={handleEquipShopItem}
            onOpenAdminPanel={(targetCat) => {
              if (targetCat) {
                setAdminInitialShopCategory(targetCat);
              }
              setAdminInitialTab('store');
              setIsShopModalOpen(false);
              setIsAdminPanelOpen(true);
            }}
            onClose={() => setIsShopModalOpen(false)}
          />
        )}

        {isAdminPanelOpen && (
          <YamiStarSuperAdminModal
            userCoins={userCoins}
            userProfile={userProfile}
            isShopPopulated={isShopPopulated}
            lastPopulatedTimestamp={lastPopulatedTimestamp}
            initialTab={adminInitialTab}
            initialShopCategory={adminInitialShopCategory}
            onAddCoins={handleAddCoins}
            onUpdateProfile={handleUpdateProfile}
            onPopulateEntireShop={handlePopulateEntireShop}
            onEquipShopItem={handleEquipShopItem}
            onOpenShopModal={() => {
              setIsAdminPanelOpen(false);
              setShopModalInitialView('shop');
              setShopModalInitialCategory(adminInitialShopCategory);
              setIsShopModalOpen(true);
            }}
            onClose={() => setIsAdminPanelOpen(false)}
          />
        )}

        {isVipNobleAdminOpen && (
          <VipNobleAdminPanel
            currentUserProfile={userProfile}
            onClose={() => setIsVipNobleAdminOpen(false)}
            onRefreshProfile={() => setUserProfile(loadGlobalCurrentUser())}
          />
        )}

        {/* ================= ALL-ROOMS 5-SECOND FLYING ROCKET BANNER (100% GLOBAL VISIBILITY: OUTSIDE & INSIDE ROOMS & MODALS) ================= */}
        {activeGlobalRocketBanner && (
          <AllRoomsRocketBanner
            key={activeGlobalRocketBanner.eventId}
            event={activeGlobalRocketBanner}
            onPressGo={(bannerEv) => {
              const luckyBonus = claimRocketBannerLuckyBonus(
                bannerEv.eventId,
                bannerEv.rocketLevel
              );
              if (luckyBonus > 0) {
                handleAddCoins(luckyBonus);
              }
              const targetRoom =
                liveRoomsWithRanks.find((r) => r.id === bannerEv.roomId) ||
                rooms.find((r) => r.id === bannerEv.roomId);
              if (targetRoom) {
                setCurrentRoomInDock(targetRoom);
                setOpenRoomModal(targetRoom);
              }
              setGlobalStageDrawEvent(bannerEv);
              setActiveGlobalRocketBanner(null);
            }}
            onComplete={() => setActiveGlobalRocketBanner(null)}
          />
        )}

        {/* Global Stage Reached Draw Modal ("Draw now") - Displays over Active Room and all views */}
        {globalStageDrawEvent && (
          <RoomRocketStageDrawModal
            isOpen={!!globalStageDrawEvent}
            event={globalStageDrawEvent}
            userCoins={userCoins}
            onClose={() => setGlobalStageDrawEvent(null)}
            onClaimReward={(claimedCoins, title) => {
              handleAddCoins(claimedCoins);
              setCheckInToast(`🎉 Won +${claimedCoins.toLocaleString()} Lucky Coins (${title})!`);
              window.setTimeout(() => setCheckInToast(null), 3000);
            }}
          />
        )}

        {/* Permanent GPU Texture Warm Layer so all screens & UI Dressing open in 0ms */}
        <InstantAssetWarmVault />
      </div>
    </div>
  );
}
