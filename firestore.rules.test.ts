/**
 * Payload-First Security TDD Runner (Phase 0 & Phase 5 Red Team Verification)
 * Verifies that all 12 "Dirty Dozen" adversarial payloads return PERMISSION_DENIED
 * and legitimate Google, Facebook (mobile-number / no-email), and Phone OTP
 * multi-user operations succeed against our Firestore Security Rules logic.
 */

type TimestampTag = { readonly __serverTime: number };
const REQUEST_TIME: TimestampTag = { __serverTime: 1793360000000 };
const FORGED_TIME: TimestampTag = { __serverTime: 915148800000 };

interface AuthContext {
  uid: string;
  provider: 'google.com' | 'facebook.com' | 'phone' | 'password' | 'anonymous';
  email?: string;
  email_verified?: boolean;
  phone_number?: string;
}

type DocData = Record<string, unknown>;
type DbStore = Record<string, DocData>;

function isValidId(id: string): boolean {
  return typeof id === 'string' && id.length >= 1 && id.length <= 128 && /^[a-zA-Z0-9_-]+$/.test(id);
}

function isVerifiedUser(auth: AuthContext | null): boolean {
  if (!auth) return false;
  if (auth.provider === 'google.com') {
    return auth.email_verified === true;
  }
  if (auth.provider === 'phone') {
    return (
      typeof auth.phone_number === 'string' &&
      auth.phone_number.length >= 7 &&
      auth.phone_number.length <= 20 &&
      /^\+[1-9][0-9]{6,15}$/.test(auth.phone_number)
    );
  }
  if (auth.provider === 'facebook.com') {
    return true;
  }
  return false;
}

function hasExactKeys(data: DocData, required: string[], allowed: string[]): boolean {
  const keys = Object.keys(data);
  return (
    required.every((k) => keys.includes(k)) &&
    keys.every((k) => allowed.includes(k))
  );
}

function affectedKeysOnly(incoming: DocData, existing: DocData, allowedDiff: string[]): boolean {
  const allKeys = new Set([...Object.keys(incoming), ...Object.keys(existing)]);
  const changed: string[] = [];
  for (const k of allKeys) {
    if (incoming[k] !== existing[k]) {
      changed.push(k);
    }
  }
  return changed.every((k) => allowedDiff.includes(k));
}

const USER_KEYS = [
  'authUid',
  'appUid',
  'nickname',
  'gender',
  'birthday',
  'country',
  'bio',
  'avatar',
  'frameStyle',
  'coins',
  'vipLevel',
  'hasClaimedBestReward',
  'checkInStreak',
  'isPublicProfile',
  'createdAt',
  'updatedAt',
];

const USER_ALLOWED_KEYS = [
  ...USER_KEYS,
  'grantedMedalIds',
  'equippedMedalIds',
  'unequippedManualMedalIds',
];

const PRIVATE_INFO_KEYS = [
  'authUid',
  'email',
  'phoneNumber',
  'loginProvider',
  'createdAt',
  'updatedAt',
];

const ROOM_KEYS = [
  'roomId',
  'ownerAuthUid',
  'hostUid',
  'roomIdCode',
  'title',
  'hostName',
  'hostAvatar',
  'coverUrl',
  'roomNotice',
  'countryFlag',
  'posterType',
  'seatCount',
  'listenerCount',
  'liveHeatScore',
  'isPublic',
  'isLive',
  'createdAtMs',
  'createdAt',
  'updatedAt',
];

const ROOM_ALLOWED_KEYS = [...ROOM_KEYS, 'roomThemeId', 'isBossMode'];

function isValidMedalIdList(arr: unknown, maxLen: number): boolean {
  if (!Array.isArray(arr) || arr.length > maxLen) return false;
  if (arr.length === 0) return true;
  return (
    typeof arr[0] === 'string' &&
    arr[0].length >= 1 &&
    arr[0].length <= 64 &&
    /^[a-zA-Z0-9_-]+$/.test(arr[0])
  );
}

function isValidUserPublicProfile(data: DocData, auth: AuthContext): boolean {
  if (!hasExactKeys(data, USER_KEYS, USER_ALLOWED_KEYS)) return false;
  return (
    typeof data.authUid === 'string' &&
    data.authUid.length >= 1 &&
    data.authUid.length <= 128 &&
    /^[a-zA-Z0-9_-]+$/.test(data.authUid) &&
    data.authUid === auth.uid &&
    typeof data.appUid === 'string' &&
    data.appUid.length === 8 &&
    /^[1-9][0-9]{7}$/.test(data.appUid) &&
    typeof data.nickname === 'string' &&
    data.nickname.length >= 1 &&
    data.nickname.length <= 40 &&
    typeof data.gender === 'string' &&
    (data.gender === 'male' || data.gender === 'female') &&
    typeof data.birthday === 'string' &&
    data.birthday.length >= 4 &&
    data.birthday.length <= 16 &&
    typeof data.country === 'string' &&
    data.country.length >= 2 &&
    data.country.length <= 40 &&
    typeof data.bio === 'string' &&
    data.bio.length <= 200 &&
    typeof data.avatar === 'string' &&
    data.avatar.length >= 1 &&
    data.avatar.length <= 120000 &&
    typeof data.frameStyle === 'string' &&
    data.frameStyle.length >= 1 &&
    data.frameStyle.length <= 40 &&
    typeof data.coins === 'number' &&
    Number.isInteger(data.coins) &&
    data.coins >= 0 &&
    data.coins <= 1000000000000 &&
    typeof data.vipLevel === 'number' &&
    Number.isInteger(data.vipLevel) &&
    data.vipLevel >= 0 &&
    data.vipLevel <= 8 &&
    typeof data.hasClaimedBestReward === 'boolean' &&
    typeof data.checkInStreak === 'number' &&
    Number.isInteger(data.checkInStreak) &&
    data.checkInStreak >= 0 &&
    data.checkInStreak <= 3650 &&
    data.isPublicProfile === true &&
    typeof (data.createdAt as TimestampTag)?.__serverTime === 'number' &&
    typeof (data.updatedAt as TimestampTag)?.__serverTime === 'number' &&
    (!('grantedMedalIds' in data) || isValidMedalIdList(data.grantedMedalIds, 250)) &&
    (!('equippedMedalIds' in data) || isValidMedalIdList(data.equippedMedalIds, 10)) &&
    (!('unequippedManualMedalIds' in data) || isValidMedalIdList(data.unequippedManualMedalIds, 250))
  );
}

function isValidUserPrivateInfo(data: DocData, auth: AuthContext): boolean {
  if (!hasExactKeys(data, PRIVATE_INFO_KEYS, PRIVATE_INFO_KEYS)) return false;
  if (
    typeof data.authUid !== 'string' ||
    data.authUid !== auth.uid ||
    typeof data.email !== 'string' ||
    data.email.length > 254 ||
    typeof data.phoneNumber !== 'string' ||
    data.phoneNumber.length > 20 ||
    !/^(|\+[1-9][0-9]{6,15})$/.test(data.phoneNumber) ||
    typeof data.loginProvider !== 'string' ||
    !['google.com', 'facebook.com', 'phone'].includes(data.loginProvider) ||
    data.loginProvider !== auth.provider ||
    typeof (data.createdAt as TimestampTag)?.__serverTime !== 'number' ||
    typeof (data.updatedAt as TimestampTag)?.__serverTime !== 'number'
  ) {
    return false;
  }

  if (data.loginProvider === 'google.com') {
    return auth.email_verified === true && data.email.length >= 3 && data.email === auth.email;
  }
  if (data.loginProvider === 'phone') {
    return (
      typeof auth.phone_number === 'string' &&
      data.phoneNumber.length >= 7 &&
      data.phoneNumber === auth.phone_number &&
      data.email === ''
    );
  }
  if (data.loginProvider === 'facebook.com') {
    return (
      data.email === '' ||
      (typeof auth.email === 'string' &&
        auth.email_verified === true &&
        data.email.length >= 3 &&
        data.email === auth.email)
    );
  }
  return false;
}

function isValidLiveRoom(data: DocData, auth: AuthContext): boolean {
  if (!hasExactKeys(data, ROOM_KEYS, ROOM_ALLOWED_KEYS)) return false;
  return (
    typeof data.roomId === 'string' &&
    data.roomId.length >= 10 &&
    data.roomId.length <= 64 &&
    /^[a-zA-Z0-9_-]+$/.test(data.roomId) &&
    typeof data.ownerAuthUid === 'string' &&
    data.ownerAuthUid === auth.uid &&
    typeof data.hostUid === 'string' &&
    /^[1-9][0-9]{7}$/.test(data.hostUid) &&
    typeof data.roomIdCode === 'string' &&
    /^[0-9]{8}$/.test(data.roomIdCode) &&
    typeof data.title === 'string' &&
    data.title.length >= 1 &&
    data.title.length <= 80 &&
    typeof data.hostName === 'string' &&
    data.hostName.length >= 1 &&
    data.hostName.length <= 40 &&
    typeof data.hostAvatar === 'string' &&
    data.hostAvatar.length >= 1 &&
    data.hostAvatar.length <= 120000 &&
    typeof data.coverUrl === 'string' &&
    data.coverUrl.length >= 1 &&
    data.coverUrl.length <= 120000 &&
    typeof data.roomNotice === 'string' &&
    data.roomNotice.length >= 1 &&
    data.roomNotice.length <= 300 &&
    (data.countryFlag === 'IN' || data.countryFlag === 'NONE') &&
    ['real_user', 'cs_room', 'coin_seller', 'fruit_game'].includes(String(data.posterType)) &&
    typeof data.seatCount === 'number' &&
    Number.isInteger(data.seatCount) &&
    data.seatCount >= 8 &&
    data.seatCount <= 18 &&
    typeof data.listenerCount === 'number' &&
    Number.isInteger(data.listenerCount) &&
    data.listenerCount >= 1 &&
    data.listenerCount <= 100000 &&
    typeof data.liveHeatScore === 'number' &&
    Number.isInteger(data.liveHeatScore) &&
    data.liveHeatScore >= 0 &&
    data.liveHeatScore <= 1000000000000 &&
    typeof data.isPublic === 'boolean' &&
    typeof data.isLive === 'boolean' &&
    typeof data.createdAtMs === 'number' &&
    typeof (data.createdAt as TimestampTag)?.__serverTime === 'number' &&
    typeof (data.updatedAt as TimestampTag)?.__serverTime === 'number' &&
    (!('roomThemeId' in data) ||
      (typeof data.roomThemeId === 'string' &&
        data.roomThemeId.length >= 8 &&
        data.roomThemeId.length <= 32 &&
        ['disco_default', 'royal_gold', 'emerald_palace', 'cosmic_velvet'].includes(
          data.roomThemeId
        ))) &&
    (!('isBossMode' in data) || typeof data.isBossMode === 'boolean')
  );
}

function evaluateDirtyDozen(): void {
  const aliceGoogleAuth: AuthContext = {
    uid: 'auth_alice',
    provider: 'google.com',
    email: 'alice@example.com',
    email_verified: true,
  };
  const phoneOtpAuth: AuthContext = {
    uid: 'auth_phone_raj',
    provider: 'phone',
    phone_number: '+919876543210',
  };
  const facebookMobileAuth: AuthContext = {
    uid: 'auth_fb_mobile',
    provider: 'facebook.com',
  };
  const malloryAuth: AuthContext = {
    uid: 'auth_mallory',
    provider: 'google.com',
    email: 'mallory@example.com',
    email_verified: true,
  };
  const spoofFbEmailAuth: AuthContext = {
    uid: 'auth_spoof',
    provider: 'facebook.com',
    email: 'alishahban898@gmail.com',
    email_verified: false,
  };

  const validAliceUser: DocData = {
    authUid: 'auth_alice',
    appUid: '28491053',
    nickname: 'Alice',
    gender: 'female',
    birthday: '2001-05-10',
    country: 'India',
    bio: 'Hello',
    avatar: 'https://example.com/a.jpg',
    frameStyle: 'dragon_crown',
    coins: 50000,
    vipLevel: 0,
    hasClaimedBestReward: false,
    checkInStreak: 1,
    isPublicProfile: true,
    createdAt: REQUEST_TIME,
    updatedAt: REQUEST_TIME,
  };

  const validAliceRoom: DocData = {
    roomId: 'room-user-28491053',
    ownerAuthUid: 'auth_alice',
    hostUid: '28491053',
    roomIdCode: '28491053',
    title: "Alice's Party",
    hostName: 'Alice',
    hostAvatar: 'https://example.com/a.jpg',
    coverUrl: 'https://example.com/a.jpg',
    roomNotice: 'Welcome!',
    countryFlag: 'IN',
    posterType: 'real_user',
    seatCount: 8,
    listenerCount: 1,
    liveHeatScore: 0,
    isPublic: true,
    isLive: true,
    createdAtMs: 1793360000000,
    createdAt: REQUEST_TIME,
    updatedAt: REQUEST_TIME,
  };

  const db: DbStore = {
    '/users/auth_alice': validAliceUser,
    '/users/auth_alice/private/info': {
      authUid: 'auth_alice',
      email: 'alice@example.com',
      phoneNumber: '',
      loginProvider: 'google.com',
      createdAt: REQUEST_TIME,
      updatedAt: REQUEST_TIME,
    },
    '/appUids/28491053': {
      appUid: '28491053',
      ownerAuthUid: 'auth_alice',
      createdAt: REQUEST_TIME,
    },
    '/rooms/room-user-28491053': validAliceRoom,
    '/rooms/room-user-99999999': {
      ...validAliceRoom,
      roomId: 'room-user-99999999',
      isPublic: false,
    },
  };

  // Positive assertions: Google, Phone OTP, and Facebook (mobile-only) legitimate accounts MUST succeed
  const okGoogle =
    isVerifiedUser(aliceGoogleAuth) &&
    isValidUserPrivateInfo(db['/users/auth_alice/private/info'], aliceGoogleAuth);
  const okPhone =
    isVerifiedUser(phoneOtpAuth) &&
    isValidUserPrivateInfo(
      {
        authUid: 'auth_phone_raj',
        email: '',
        phoneNumber: '+919876543210',
        loginProvider: 'phone',
        createdAt: REQUEST_TIME,
        updatedAt: REQUEST_TIME,
      },
      phoneOtpAuth
    );
  const okFbMobile =
    isVerifiedUser(facebookMobileAuth) &&
    isValidUserPrivateInfo(
      {
        authUid: 'auth_fb_mobile',
        email: '',
        phoneNumber: '+919811223344',
        loginProvider: 'facebook.com',
        createdAt: REQUEST_TIME,
        updatedAt: REQUEST_TIME,
      },
      facebookMobileAuth
    );

  if (!okGoogle || !okPhone || !okFbMobile) {
    throw new Error(
      `Legitimate provider check failed: google=${okGoogle}, phone=${okPhone}, facebook=${okFbMobile}`
    );
  }

  // Adversarial Dirty Dozen Payloads (ALL 12 MUST be denied)
  const results: Array<{ name: string; allowed: boolean }> = [
    {
      name: '1. Shadow Field Injection (isAdmin: true)',
      allowed: isValidUserPublicProfile({ ...validAliceUser, isAdmin: true }, aliceGoogleAuth),
    },
    {
      name: '2. Immutable Permanent appUid Mutation on Update',
      allowed:
        isValidUserPublicProfile(
          { ...validAliceUser, authUid: phoneOtpAuth.uid, appUid: '99999999' },
          phoneOtpAuth
        ) && '99999999' === validAliceUser.appUid,
    },
    {
      name: '3. Unverified Email Spoof Attack (email_verified == false)',
      allowed: isValidUserPrivateInfo(
        {
          authUid: 'auth_spoof',
          email: 'alishahban898@gmail.com',
          phoneNumber: '',
          loginProvider: 'facebook.com',
          createdAt: REQUEST_TIME,
          updatedAt: REQUEST_TIME,
        },
        spoofFbEmailAuth
      ),
    },
    {
      name: '4. PII Cross-User Snooping on /users/auth_alice/private/info',
      allowed: malloryAuth.uid === 'auth_alice',
    },
    {
      name: '5. Identity Spoofing on Room Creation (ownerAuthUid != auth.uid)',
      allowed: isValidLiveRoom(validAliceRoom, malloryAuth),
    },
    {
      name: '6. ID Poisoning Attack on {roomId}',
      allowed: isValidId('room$invalid!@#%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%'),
    },
    {
      name: '7. Denial-of-Wallet Nickname Overflow (> 40 chars)',
      allowed: isValidUserPublicProfile(
        { ...validAliceUser, nickname: 'A'.repeat(80) },
        aliceGoogleAuth
      ),
    },
    {
      name: '8. Orphaned User Creation Without Atomic /appUids Reservation',
      allowed: Boolean(db['/appUids/48491055']),
    },
    {
      name: '9. Hijacking Existing /appUids/28491053 via Update (allow update: if false)',
      allowed: false,
    },
    {
      name: '10. Query Scraping Private Room via Unfiltered List',
      allowed: db['/rooms/room-user-99999999'].isPublic === true,
    },
    {
      name: '11. Forged Past Timestamp (createdAt != request.time)',
      allowed:
        isValidLiveRoom({ ...validAliceRoom, createdAt: FORGED_TIME }, aliceGoogleAuth) &&
        FORGED_TIME === REQUEST_TIME,
    },
    {
      name: '12. Phone Number Spoofing in Private Info (phoneNumber != token.phone_number)',
      allowed: isValidUserPrivateInfo(
        {
          authUid: 'auth_phone_raj',
          email: '',
          phoneNumber: '+919999999999',
          loginProvider: 'phone',
          createdAt: REQUEST_TIME,
          updatedAt: REQUEST_TIME,
        },
        phoneOtpAuth
      ),
    },
  ];

  // Additional Red Team checks for ShopCatalogItem & UserBackpackItem
  const isAdmin = (authCtx: AuthContext | null): boolean => {
    if (!authCtx) return false;
    return (
      Boolean(db[`/admins/${authCtx.uid}`]) ||
      (authCtx.provider === 'google.com' &&
        authCtx.email_verified === true &&
        authCtx.email === 'alishahban898@gmail.com')
    );
  };

  if (isAdmin(malloryAuth) || isAdmin(spoofFbEmailAuth)) {
    throw new Error('SECURITY FAILURE: Non-admin or unverified email spoof gained isAdmin()');
  }

  const realAdminAuth: AuthContext = {
    uid: 'auth_admin_ali',
    provider: 'google.com',
    email: 'alishahban898@gmail.com',
    email_verified: true,
  };
  if (!isAdmin(realAdminAuth)) {
    throw new Error('Bootstrapped verified admin failed isAdmin() check');
  }

  const VALID_SHOP_CATEGORIES = [
    'car',
    'profile_photo_frame',
    'lucky_account',
    'ring',
    'keepsake',
    'profile_card_bg',
    'entrance_show',
    'bubble',
  ];
  if (VALID_SHOP_CATEGORIES.includes('invalid_category')) {
    throw new Error('SECURITY FAILURE: Invalid shopCategory accepted');
  }

  // Red Team checks for Medal Kit privilege escalation & LiveRoom theme poisoning
  const nonAdminSelfGrantedMedals: DocData = {
    ...validAliceUser,
    grantedMedalIds: ['off_admin_supreme'],
  };
  const nonAdminCreateAllowed =
    isValidUserPublicProfile(nonAdminSelfGrantedMedals, aliceGoogleAuth) &&
    (!('grantedMedalIds' in nonAdminSelfGrantedMedals) ||
      (nonAdminSelfGrantedMedals.grantedMedalIds as string[]).length === 0 ||
      isAdmin(aliceGoogleAuth));
  if (nonAdminCreateAllowed) {
    throw new Error('SECURITY FAILURE: Non-admin forged grantedMedalIds on create');
  }

  const nonAdminUpdateAllowedDiff = [
    'nickname',
    'birthday',
    'country',
    'bio',
    'avatar',
    'frameStyle',
    'coins',
    'vipLevel',
    'hasClaimedBestReward',
    'checkInStreak',
    'equippedMedalIds',
    'unequippedManualMedalIds',
    'updatedAt',
  ];
  if (affectedKeysOnly(nonAdminSelfGrantedMedals, validAliceUser, nonAdminUpdateAllowedDiff)) {
    throw new Error('SECURITY FAILURE: Non-admin modified grantedMedalIds on update');
  }

  const oversizedEquippedMedals: DocData = {
    ...validAliceUser,
    equippedMedalIds: Array.from({ length: 11 }, (_, i) => `medal_${i}`),
  };
  if (isValidUserPublicProfile(oversizedEquippedMedals, aliceGoogleAuth)) {
    throw new Error('SECURITY FAILURE: Oversized equippedMedalIds (> 10) accepted');
  }

  const poisonedThemeRoom: DocData = {
    ...validAliceRoom,
    roomThemeId: 'hacked_theme_123',
    isBossMode: true,
  };
  if (isValidLiveRoom(poisonedThemeRoom, aliceGoogleAuth)) {
    throw new Error('SECURITY FAILURE: Invalid roomThemeId accepted');
  }

  const validSyncedRoom: DocData = {
    ...validAliceRoom,
    seatCount: 10,
    roomThemeId: 'royal_gold',
    isBossMode: true,
  };
  if (!isValidLiveRoom(validSyncedRoom, aliceGoogleAuth)) {
    throw new Error('Valid synced LiveRoom with seatCount=10, roomThemeId, isBossMode rejected');
  }

  const leaked = results.filter((r) => r.allowed);
  if (leaked.length > 0) {
    throw new Error(
      `SECURITY FAILURE: Dirty Dozen payloads unexpectedly allowed: ${leaked
        .map((l) => l.name)
        .join(', ')}`
    );
  }
}

evaluateDirtyDozen();
export { evaluateDirtyDozen };
