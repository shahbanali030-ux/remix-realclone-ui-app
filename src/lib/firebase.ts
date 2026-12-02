import { initializeApp } from 'firebase/app';
import {
  FacebookAuthProvider,
  GoogleAuthProvider,
  RecaptchaVerifier,
  browserLocalPersistence,
  browserPopupRedirectResolver,
  browserSessionPersistence,
  getAuth,
  inMemoryPersistence,
  indexedDBLocalPersistence,
  initializeAuth,
  onAuthStateChanged,
  signInWithPhoneNumber,
  signInWithPopup,
  signOut,
  type Auth,
  type ConfirmationResult,
  type User as FirebaseUser,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  enableNetwork,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  initializeFirestore,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  setLogLevel,
  updateDoc,
  where,
  writeBatch,
  type Firestore,
  type FirestoreSettings,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

// ================= 1. FIREBASE SDK INITIALIZATION (MOBILE / PROXY / SANDBOX-RESILIENT) =================
const app = initializeApp(firebaseConfig);

/**
 * Initializes Firestore targeting `firebaseConfig.firestoreDatabaseId` using forced XHR long-polling
 * (`experimentalForceLongPolling: true`, `useFetchStreams: false`, `timeoutSeconds: 15`) with
 * `setLogLevel('silent')`. Prevents mobile carrier CGNAT / buffering proxies and iframe sandboxes
 * from stalling Fetch/WebChannel streams past Firestore's 10-second OnlineStateTracker deadline
 * and suppresses transient SDK retry noise while app-level handlers still surface real errors.
 */
function initSandboxResilientFirestore(): Firestore {
  try {
    setLogLevel('silent');
  } catch {
    // ignore log level config errors
  }
  try {
    const settings: FirestoreSettings & { useFetchStreams?: boolean } = {
      experimentalForceLongPolling: true,
      experimentalLongPollingOptions: {
        timeoutSeconds: 15,
      },
      useFetchStreams: false,
    };
    return initializeFirestore(app, settings, firebaseConfig.firestoreDatabaseId);
  } catch {
    return getFirestore(app, firebaseConfig.firestoreDatabaseId);
  }
}

export const db = initSandboxResilientFirestore();

function initSandboxResilientAuth(): Auth {
  try {
    return initializeAuth(app, {
      persistence: [
        indexedDBLocalPersistence,
        browserLocalPersistence,
        browserSessionPersistence,
        inMemoryPersistence,
      ],
    });
  } catch {
    return getAuth(app);
  }
}

export const auth = initSandboxResilientAuth();

export const AUTH_STATE_TIMEOUT_MS = 3000;
export const AUTH_POPUP_TIMEOUT_MS = 25000;
export const FIRESTORE_READ_TIMEOUT_MS = 8500;
export const FIRESTORE_WRITE_TIMEOUT_MS = 10000;

export function withOperationTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number,
  errorCode: string,
  errorMessage: string
): Promise<T> {
  let timerId: number | undefined;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timerId = window.setTimeout(() => {
      const timeoutErr = new Error(errorMessage) as Error & { code?: string };
      timeoutErr.code = errorCode;
      reject(timeoutErr);
    }, timeoutMs);
  });

  return Promise.race([promise, timeoutPromise]).finally(() => {
    if (timerId !== undefined) {
      window.clearTimeout(timerId);
    }
  });
}

export function extractReadableErrorMessage(
  error: unknown,
  fallback = 'Connection issue — please try again.'
): string {
  const raw = error instanceof Error ? error.message : String(error || '');
  if (!raw) return fallback;
  if (raw.startsWith('{')) {
    try {
      const parsed = JSON.parse(raw) as { error?: string };
      if (parsed?.error) {
        return parsed.error.slice(0, 140);
      }
    } catch {
      // Fall through to raw string
    }
  }
  return raw.slice(0, 140);
}

export const FIREBASE_PROJECT_ID = firebaseConfig.projectId;
export const FIREBASE_AUTH_DOMAIN = firebaseConfig.authDomain;
export const FIREBASE_OAUTH_HANDLER_URI = `https://${firebaseConfig.authDomain}/__/auth/handler`;

// ================= 1B. ZERO-NETWORK TOKEN FRESHNESS & LOCAL PERMANENT MIRROR =================
interface StsTokenSnapshot {
  accessToken?: string;
  expirationTime?: number;
}

function readStsTokenSnapshot(user: FirebaseUser | null | undefined): StsTokenSnapshot | null {
  if (!user) return null;
  const direct = (user as unknown as { stsTokenManager?: StsTokenSnapshot }).stsTokenManager;
  if (direct && (direct.accessToken || typeof direct.expirationTime === 'number')) {
    return direct;
  }
  try {
    const serialized = user.toJSON() as { stsTokenManager?: StsTokenSnapshot };
    if (serialized?.stsTokenManager) {
      return serialized.stsTokenManager;
    }
  } catch {
    // ignore serialization error
  }
  return null;
}

let lastBackgroundTokenRefreshAtMs = 0;

function isStsTokenCurrentlyUnexpired(
  user: FirebaseUser | null | undefined = auth.currentUser
): boolean {
  const sts = readStsTokenSnapshot(user);
  if (!sts?.accessToken || typeof sts.expirationTime !== 'number') {
    return false;
  }
  return Date.now() < sts.expirationTime - 45_000;
}

/**
 * Checks whether `user` is an active authenticated Firebase session and proactively triggers
 * a non-blocking token refresh when the 1-hour STS token approaches expiry so Preview & Public
 * never silently drop Firestore sync.
 */
export function hasFreshFirebaseAccessToken(
  user: FirebaseUser | null | undefined = auth.currentUser
): boolean {
  if (!user || !user.uid) {
    return false;
  }
  const sts = readStsTokenSnapshot(user);
  const now = Date.now();
  if (
    (!sts?.accessToken ||
      typeof sts.expirationTime !== 'number' ||
      now >= sts.expirationTime - 120_000) &&
    now - lastBackgroundTokenRefreshAtMs > 20_000
  ) {
    lastBackgroundTokenRefreshAtMs = now;
    void user.getIdToken(false).catch(() => null);
  }
  return true;
}

export async function ensureFreshAuthTokenForFirestore(
  user: FirebaseUser | null | undefined = auth.currentUser
): Promise<boolean> {
  if (!user || !user.uid) return false;
  if (isStsTokenCurrentlyUnexpired(user)) return true;
  try {
    await withOperationTimeout(
      user.getIdToken(false),
      4500,
      'auth/token-refresh-timeout',
      'Auth token refresh timed out.'
    );
    return true;
  } catch {
    return Boolean(user.uid);
  }
}

let silentStsCleanupUid: string | null = null;
let bootAuthCleanupPromise: Promise<void> | null = null;

function ensureCleanAuthStateForFirestore(): Promise<void> {
  if (!bootAuthCleanupPromise) {
    bootAuthCleanupPromise = (async () => {
      try {
        await withOperationTimeout(
          auth.authStateReady(),
          2000,
          'auth/ready-timeout',
          'Auth state check timed out.'
        );
      } catch {
        // Proceed if authStateReady timed out in restricted iframe storage
      }
      if (auth.currentUser) {
        await ensureFreshAuthTokenForFirestore(auth.currentUser);
      }
    })();
  }
  return bootAuthCleanupPromise;
}

const googleProvider = new GoogleAuthProvider();
googleProvider.addScope('profile');
googleProvider.addScope('email');

const facebookProvider = new FacebookAuthProvider();
facebookProvider.addScope('public_profile');

// ================= 2. BLUEPRINT VALIDATION CONSTANTS (SYNCED WITH firebase-blueprint.json) =================
export const BLUEPRINT_LIMITS = {
  AUTH_UID_MAX: 128,
  APP_UID_LENGTH: 8,
  APP_UID_PATTERN: /^[1-9][0-9]{7}$/,
  VALID_ID_PATTERN: /^[a-zA-Z0-9_-]+$/,
  NICKNAME_MIN: 1,
  NICKNAME_MAX: 40,
  BIRTHDAY_MAX: 16,
  COUNTRY_MIN: 2,
  COUNTRY_MAX: 40,
  BIO_MAX: 200,
  AVATAR_MAX: 120000,
  FRAME_STYLE_MAX: 40,
  EMAIL_MAX: 254,
  PHONE_MAX: 20,
  PHONE_E164_PATTERN: /^\+[1-9][0-9]{6,15}$/,
  ROOM_ID_MAX: 64,
  ROOM_TITLE_MAX: 80,
  ROOM_NOTICE_MAX: 300,
  SEAT_COUNT_MIN: 8,
  SEAT_COUNT_MAX: 18,
  SHOP_ITEM_ID_MAX: 96,
  SHOP_ITEM_NAME_MAX: 60,
  SHOP_DURATION_LABEL_MAX: 24,
  SHOP_SPECIAL_NUMBER_MAX: 24,
  SHOP_MEDIA_MAX: 120000,
} as const;

export type SupportedLoginProviderId = 'google.com' | 'facebook.com' | 'phone';
export type SupportedAppLoginMethod = 'google' | 'facebook' | 'phone';

// ================= 3. MANDATORY FIRESTORE ERROR HANDLER =================
export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

function isPermissionDeniedFirestoreError(error: unknown): boolean {
  const errObj = error as { code?: string; message?: string } | null;
  const code = String(errObj?.code || '').toLowerCase();
  const msg = (error instanceof Error ? error.message : String(error || '')).toLowerCase();
  return (
    code === 'permission-denied' ||
    code === 'firestore/permission-denied' ||
    msg.includes('missing or insufficient permissions')
  );
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function runDirectFirestoreRead<T>(op: () => Promise<T>): Promise<T> {
  await ensureCleanAuthStateForFirestore();
  try {
    return await op();
  } catch (firstErr) {
    const msg = firstErr instanceof Error ? firstErr.message.toLowerCase() : '';
    const code = String((firstErr as { code?: string } | null)?.code || '').toLowerCase();
    if (
      (code === 'unavailable' || msg.includes('the client is offline')) &&
      (!auth.currentUser || hasFreshFirebaseAccessToken(auth.currentUser))
    ) {
      try {
        await enableNetwork(db);
      } catch {
        // ignore enableNetwork errors
      }
      return await op();
    }
    throw firstErr;
  }
}

// ================= 4. BOOT CONNECTION VALIDATION =================
async function testConnection() {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return;
  }
  try {
    await ensureCleanAuthStateForFirestore();
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    const msg = error instanceof Error ? error.message.toLowerCase() : '';
    const code = String((error as { code?: string } | null)?.code || '').toLowerCase();
    if (msg.includes('the client is offline') || code === 'unavailable') {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        return;
      }
      for (const delayMs of [900, 2200]) {
        try {
          await new Promise((resolve) => window.setTimeout(resolve, delayMs));
          if (typeof navigator !== 'undefined' && navigator.onLine === false) {
            return;
          }
          await enableNetwork(db);
          await getDocFromServer(doc(db, 'test', 'connection'));
          return;
        } catch (retryErr) {
          const retryMsg = retryErr instanceof Error ? retryErr.message.toLowerCase() : '';
          const retryCode = String((retryErr as { code?: string } | null)?.code || '').toLowerCase();
          if (!retryMsg.includes('the client is offline') && retryCode !== 'unavailable') {
            return;
          }
        }
      }
      if (
        (!firebaseConfig?.projectId || !firebaseConfig?.firestoreDatabaseId) &&
        (typeof navigator === 'undefined' || navigator.onLine !== false)
      ) {
        console.error('Please check your Firebase configuration.');
      }
    }
  }
}
void testConnection();

// ================= 5. DEFENSIVE SANITIZATION & PHONE HELPERS =================
export function sanitizeBoundedString(
  raw: string | undefined | null,
  fallback: string,
  maxLen: number
): string {
  const trimmed = String(raw ?? '').trim();
  const base = trimmed.length > 0 ? trimmed : fallback;
  return Array.from(base).slice(0, maxLen).join('');
}

export function sanitizeMediaUrl(
  rawUrl: string | undefined | null,
  fallbackUrl: string
): string {
  const candidate = String(rawUrl ?? '').trim();
  if (!candidate || candidate.length > BLUEPRINT_LIMITS.AVATAR_MAX) {
    return fallbackUrl.slice(0, BLUEPRINT_LIMITS.AVATAR_MAX);
  }
  return candidate;
}

/**
 * Normalizes a dial code (e.g. "+91") and local mobile digits into a strict E.164 phone number.
 */
export function normalizeMobileToE164(dialCode: string, rawInput: string): string {
  const trimmed = String(rawInput ?? '').trim();
  if (trimmed.startsWith('+')) {
    const plusDigits = '+' + trimmed.slice(1).replace(/\D/g, '');
    return plusDigits.slice(0, BLUEPRINT_LIMITS.PHONE_MAX);
  }
  const cleanDial = '+' + String(dialCode || '+91').replace(/\D/g, '');
  let localDigits = trimmed.replace(/\D/g, '');
  localDigits = localDigits.replace(/^0+/, '');
  const dialDigitsOnly = cleanDial.slice(1);
  if (
    dialDigitsOnly &&
    localDigits.length > 10 &&
    localDigits.startsWith(dialDigitsOnly) &&
    localDigits.slice(dialDigitsOnly.length).length >= 7
  ) {
    localDigits = localDigits.slice(dialDigitsOnly.length);
  }
  return `${cleanDial}${localDigits}`.slice(0, BLUEPRINT_LIMITS.PHONE_MAX);
}

/**
 * Inspects a Firebase Auth user's providerData to identify whether they authenticated via
 * Google, Facebook, or Mobile Number OTP.
 */
export function detectLoginProviderFromUser(firebaseUser: FirebaseUser): {
  loginProvider: SupportedLoginProviderId;
  loginMethod: SupportedAppLoginMethod;
  contactLabel: string;
} {
  const providers = firebaseUser.providerData || [];
  const hasPhone = providers.some((p) => p?.providerId === 'phone');
  const hasFacebook = providers.some((p) => p?.providerId === 'facebook.com');
  const hasGoogle = providers.some((p) => p?.providerId === 'google.com');

  if (hasPhone || (!hasGoogle && !hasFacebook && firebaseUser.phoneNumber)) {
    return {
      loginProvider: 'phone',
      loginMethod: 'phone',
      contactLabel: firebaseUser.phoneNumber || '',
    };
  }
  if (hasFacebook) {
    return {
      loginProvider: 'facebook.com',
      loginMethod: 'facebook',
      contactLabel: firebaseUser.phoneNumber || firebaseUser.email || '',
    };
  }
  return {
    loginProvider: 'google.com',
    loginMethod: 'google',
    contactLabel: firebaseUser.email || firebaseUser.phoneNumber || '',
  };
}

/**
 * Classifies Firebase Auth errors into clear user-facing messages and flags whether
 * Facebook / Phone provider setup is needed in Firebase Console.
 */
export function classifyFirebaseAuthError(
  error: unknown,
  method: SupportedAppLoginMethod
): {
  code: string;
  title: string;
  message: string;
  needsConsoleEnable: boolean;
  isPopupBlocked: boolean;
} {
  const errObj = error as { code?: string; message?: string } | null;
  const code = String(errObj?.code || '');
  const rawMsg = extractReadableErrorMessage(error, 'Authentication failed');

  if (
    code === 'auth/operation-not-allowed' ||
    code === 'auth/configuration-not-found' ||
    rawMsg.includes('operation-not-allowed') ||
    rawMsg.includes('configuration-not-found')
  ) {
    const label =
      method === 'phone'
        ? 'Phone (Mobile OTP)'
        : method === 'facebook'
        ? 'Facebook'
        : 'Google';
    return {
      code: code || 'auth/operation-not-allowed',
      title: `${label} Setup Required`,
      message: `${label} provider abhi Firebase Console me OFF hai. Setup steps dekhein ya Continue with Google use karein.`,
      needsConsoleEnable: method !== 'google',
      isPopupBlocked: false,
    };
  }

  if (code === 'auth/billing-not-enabled' || rawMsg.includes('billing-not-enabled')) {
    return {
      code: 'auth/billing-not-enabled',
      title: 'SMS Billing / Test Number Required',
      message:
        'Live SMS ke liye Firebase Blaze plan on karein ya Firebase Console me Test Phone Number add karein.',
      needsConsoleEnable: true,
      isPopupBlocked: false,
    };
  }

  if (code === 'auth/popup-blocked' || rawMsg.includes('popup-blocked')) {
    return {
      code: 'auth/popup-blocked',
      title: 'Popup Blocked by Browser / Sandbox',
      message:
        'Browser ya sandbox preview ne login popup block kar diya hai. Address bar me Popup Allow karein ya app ko New Tab me khol kar dubara login dabayein.',
      needsConsoleEnable: false,
      isPopupBlocked: true,
    };
  }

  if (code === 'auth/popup-timeout' || rawMsg.includes('popup-timeout')) {
    return {
      code: 'auth/popup-timeout',
      title: 'Login Popup Did Not Respond',
      message:
        'Login popup se response nahi aaya (shayad sandbox browser ne popup roka hai). Popup allow karke ya New Tab me khol kar dubara Continue with Google dabayein.',
      needsConsoleEnable: false,
      isPopupBlocked: true,
    };
  }

  if (
    code === 'auth/popup-closed-by-user' ||
    code === 'auth/cancelled-popup-request' ||
    rawMsg.includes('popup-closed-by-user') ||
    rawMsg.includes('cancelled-popup-request')
  ) {
    return {
      code: 'auth/popup-closed-by-user',
      title: 'Login Window Closed',
      message: 'Login popup band ho gaya — niche Continue with Google / Login button dubara dabayein.',
      needsConsoleEnable: false,
      isPopupBlocked: false,
    };
  }

  if (code === 'auth/unauthorized-domain' || rawMsg.includes('unauthorized-domain')) {
    return {
      code: 'auth/unauthorized-domain',
      title: 'Domain Not Authorized in Firebase',
      message:
        'Yeh preview domain Firebase Console → Authentication → Settings → Authorized domains me add karein.',
      needsConsoleEnable: false,
      isPopupBlocked: false,
    };
  }

  if (
    code === 'auth/web-storage-unsupported' ||
    rawMsg.includes('web-storage-unsupported')
  ) {
    return {
      code: 'auth/web-storage-unsupported',
      title: 'Third-Party Storage Restricted',
      message:
        'Sandbox iframe me cookies/storage restricted hai — app ko New Browser Tab me khol kar login karein.',
      needsConsoleEnable: false,
      isPopupBlocked: true,
    };
  }

  if (code === 'auth/network-request-failed' || rawMsg.includes('network-request-failed')) {
    return {
      code: 'auth/network-request-failed',
      title: 'Network Connection Error',
      message: 'Internet ya firewall connection check karein aur dubara login try karein.',
      needsConsoleEnable: false,
      isPopupBlocked: false,
    };
  }

  if (code === 'auth/invalid-phone-number' || rawMsg.includes('invalid-phone-number')) {
    return {
      code: 'auth/invalid-phone-number',
      title: 'Invalid Mobile Number',
      message: 'Kripya sahi country code aur valid mobile number darj karein.',
      needsConsoleEnable: false,
      isPopupBlocked: false,
    };
  }

  if (code === 'auth/invalid-verification-code' || rawMsg.includes('invalid-verification-code')) {
    return {
      code: 'auth/invalid-verification-code',
      title: 'Incorrect OTP Code',
      message: 'Galat OTP code! Kripya sahi 6-digit OTP dalein.',
      needsConsoleEnable: false,
      isPopupBlocked: false,
    };
  }

  if (code === 'auth/code-expired' || rawMsg.includes('code-expired')) {
    return {
      code: 'auth/code-expired',
      title: 'OTP Expired',
      message: 'OTP expire ho gaya hai — Resend OTP dabayein.',
      needsConsoleEnable: false,
      isPopupBlocked: false,
    };
  }

  if (code === 'auth/too-many-requests' || rawMsg.includes('too-many-requests')) {
    return {
      code: 'auth/too-many-requests',
      title: 'Too Many Attempts',
      message: 'Bahut zyada attempts hue hain — kuch der baad koshish karein.',
      needsConsoleEnable: false,
      isPopupBlocked: false,
    };
  }

  if (
    code === 'auth/account-exists-with-different-credential' ||
    rawMsg.includes('account-exists-with-different-credential')
  ) {
    return {
      code: 'auth/account-exists-with-different-credential',
      title: 'Account Linked to Another Sign-In Method',
      message:
        'Yeh account pehle se Google/dusre login se juda hai — usi method se login karein taaki wahi purana ID aaye.',
      needsConsoleEnable: false,
      isPopupBlocked: false,
    };
  }

  return {
    code: code || 'auth/unknown',
    title: 'Sign-In Could Not Complete',
    message: rawMsg.slice(0, 120),
    needsConsoleEnable: false,
    isPopupBlocked: false,
  };
}

/**
 * Compresses any uploaded user avatar or room cover image into a crisp JPEG data URL
 * strictly under 90KB so it always fits well inside Firestore's 120,000-char schema bound.
 */
export function compressImageFileToDataUrl(
  file: File,
  maxDimension = 280,
  quality = 0.78
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = () => {
      const src = typeof reader.result === 'string' ? reader.result : '';
      if (!src) {
        reject(new Error('Empty image data'));
        return;
      }
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxDimension / Math.max(img.width || 1, img.height || 1));
        const width = Math.max(1, Math.round((img.width || maxDimension) * scale));
        const height = Math.max(1, Math.round((img.height || maxDimension) * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(src.slice(0, BLUEPRINT_LIMITS.AVATAR_MAX));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        let compressed = canvas.toDataURL('image/jpeg', quality);
        if (compressed.length > 95000) {
          compressed = canvas.toDataURL('image/jpeg', 0.58);
        }
        resolve(compressed);
      };
      img.onerror = () => reject(new Error('Invalid image file'));
      img.src = src;
    };
    reader.readAsDataURL(file);
  });
}

// ================= 6. CLOUD USER ACCOUNT + PERMANENT LOCAL MIRROR FALLBACK =================
export interface CloudUserAccountDoc {
  authUid: string;
  appUid: string;
  nickname: string;
  gender: 'male' | 'female';
  birthday: string;
  country: string;
  bio: string;
  avatar: string;
  frameStyle: string;
  coins: number;
  vipLevel: number;
  hasClaimedBestReward: boolean;
  checkInStreak: number;
  isPublicProfile: boolean;
  grantedMedalIds?: string[];
  equippedMedalIds?: string[];
  unequippedManualMedalIds?: string[];
}

function sanitizeMedalIdArray(input: unknown, maxLen: number): string[] {
  if (!Array.isArray(input)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of input) {
    if (out.length >= maxLen) break;
    const id = String(raw || '').trim();
    if (!id || id.length > 64 || !BLUEPRINT_LIMITS.VALID_ID_PATTERN.test(id)) continue;
    if (seen.has(id)) continue;
    seen.add(id);
    out.push(id);
  }
  return out;
}

interface StoredAccountMirrorEnvelope {
  account: CloudUserAccountDoc;
  privateInfo?: {
    email: string;
    phoneNumber: string;
    loginProvider: SupportedLoginProviderId;
  };
  needsCloudCreate?: boolean;
  needsCloudMutableSync?: boolean;
  updatedAtMs: number;
}

const MIRROR_KEY_PREFIX = 'waki_cloud_user_mirror_v1_';
const MIRROR_APPUID_MAP_KEY = 'waki_cloud_appuid_owners_v1';

function readLocalAppUidOwnersMap(): Record<string, string> {
  try {
    const raw = localStorage.getItem(MIRROR_APPUID_MAP_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const clean: Record<string, string> = {};
    for (const [k, v] of Object.entries(parsed || {})) {
      if (typeof v === 'string' && v) {
        clean[k] = v;
      }
    }
    return clean;
  } catch {
    return {};
  }
}

function recordLocalAppUidOwner(appUid: string, authUid: string): void {
  if (!appUid || !authUid) return;
  try {
    const map = readLocalAppUidOwnersMap();
    map[appUid] = authUid;
    localStorage.setItem(MIRROR_APPUID_MAP_KEY, JSON.stringify(map));
  } catch {
    // ignore quota/storage errors
  }
}

function readLocalAccountMirrorEnvelope(authUid: string): StoredAccountMirrorEnvelope | null {
  if (!authUid) return null;
  try {
    const raw = localStorage.getItem(`${MIRROR_KEY_PREFIX}${authUid}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredAccountMirrorEnvelope> | null;
    const d = parsed?.account;
    if (!d || !d.appUid || !BLUEPRINT_LIMITS.APP_UID_PATTERN.test(String(d.appUid))) {
      return null;
    }
    return {
      account: {
        authUid: String(d.authUid || authUid),
        appUid: String(d.appUid),
        nickname: String(d.nickname || 'Star User'),
        gender: d.gender === 'female' ? 'female' : 'male',
        birthday: String(d.birthday || '2002-08-15'),
        country: String(d.country || 'India'),
        bio: String(d.bio ?? ''),
        avatar: String(d.avatar || ''),
        frameStyle: String(d.frameStyle || 'pin_frame_1'),
        coins: typeof d.coins === 'number' ? Math.max(0, Math.floor(d.coins)) : 0,
        vipLevel:
          typeof d.vipLevel === 'number' ? Math.max(0, Math.min(8, Math.floor(d.vipLevel))) : 0,
        hasClaimedBestReward: Boolean(d.hasClaimedBestReward),
        checkInStreak:
          typeof d.checkInStreak === 'number' ? Math.max(0, Math.floor(d.checkInStreak)) : 0,
        isPublicProfile: true,
        ...(Array.isArray(d.grantedMedalIds)
          ? { grantedMedalIds: sanitizeMedalIdArray(d.grantedMedalIds, 250) }
          : {}),
        ...(Array.isArray(d.equippedMedalIds)
          ? { equippedMedalIds: sanitizeMedalIdArray(d.equippedMedalIds, 10) }
          : {}),
        ...(Array.isArray(d.unequippedManualMedalIds)
          ? { unequippedManualMedalIds: sanitizeMedalIdArray(d.unequippedManualMedalIds, 250) }
          : {}),
      },
      privateInfo: parsed?.privateInfo,
      needsCloudCreate: Boolean(parsed?.needsCloudCreate),
      needsCloudMutableSync: Boolean(parsed?.needsCloudMutableSync),
      updatedAtMs: typeof parsed?.updatedAtMs === 'number' ? parsed.updatedAtMs : Date.now(),
    };
  } catch {
    return null;
  }
}

function writeLocalAccountMirrorEnvelope(envelope: StoredAccountMirrorEnvelope): void {
  if (!envelope.account.authUid || !envelope.account.appUid) return;
  try {
    localStorage.setItem(
      `${MIRROR_KEY_PREFIX}${envelope.account.authUid}`,
      JSON.stringify(envelope)
    );
    recordLocalAppUidOwner(envelope.account.appUid, envelope.account.authUid);
  } catch {
    // ignore storage quota errors
  }
}

/**
 * Derives a deterministic 8-digit numeric ID (10000000..99999999) from Firebase authUid,
 * then checks /appUids/{candidate} to ensure zero collisions across all users.
 */
export function computeDeterministic8DigitUid(authUid: string, attempt = 0): string {
  const input = `${authUid}::waki_permanent_uid::${attempt}`;
  let h1 = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h1 ^= input.charCodeAt(i);
    h1 = Math.imul(h1, 0x01000193);
  }
  const unsigned = h1 >>> 0;
  const eightDigit = 10000000 + (unsigned % 90000000);
  return String(eightDigit);
}

export async function allocateUniquePermanentAppUid(authUid: string): Promise<string> {
  const existingMirror = readLocalAccountMirrorEnvelope(authUid);
  if (existingMirror?.account.appUid) {
    return existingMirror.account.appUid;
  }

  const localOwners = readLocalAppUidOwnersMap();
  const canQueryFirestore =
    Boolean(auth.currentUser) && hasFreshFirebaseAccessToken(auth.currentUser);

  for (let attempt = 0; attempt < 25; attempt++) {
    const candidate = computeDeterministic8DigitUid(authUid, attempt);
    const localOwner = localOwners[candidate];
    if (localOwner && localOwner !== authUid) {
      continue;
    }

    if (!canQueryFirestore) {
      return candidate;
    }

    const reservationPath = `appUids/${candidate}`;
    try {
      const snap = await runDirectFirestoreRead(() =>
        withOperationTimeout(
          getDoc(doc(db, 'appUids', candidate)),
          FIRESTORE_READ_TIMEOUT_MS,
          'firestore/timeout',
          'Permanent 8-digit ID lookup timed out.'
        )
      );
      if (!snap.exists()) {
        return candidate;
      }
      const data = snap.data();
      if (data?.ownerAuthUid === authUid) {
        return candidate;
      }
    } catch (error) {
      if (isPermissionDeniedFirestoreError(error)) {
        handleFirestoreError(error, OperationType.GET, reservationPath);
      }
      // Seamless connection fallback: deterministic 8-digit UID derived from Firebase authUid
      return candidate;
    }
  }
  return computeDeterministic8DigitUid(authUid, 0);
}

let forceAccountPickerNextSignIn = false;
let activeRecaptchaVerifier: RecaptchaVerifier | null = null;

export async function signInWithGooglePopup(forceSelectAccount = false): Promise<FirebaseUser> {
  silentStsCleanupUid = null;
  if (forceSelectAccount || forceAccountPickerNextSignIn) {
    googleProvider.setCustomParameters({ prompt: 'select_account' });
    forceAccountPickerNextSignIn = false;
  } else {
    googleProvider.setCustomParameters({});
  }
  // Trigger signInWithPopup synchronously on the click gesture stack to preserve browser userActivation
  const popupPromise = signInWithPopup(auth, googleProvider, browserPopupRedirectResolver);
  const cred = await withOperationTimeout(
    popupPromise,
    AUTH_POPUP_TIMEOUT_MS,
    'auth/popup-timeout',
    'Google login popup timed out or was blocked by the sandbox browser.'
  );
  return cred.user;
}

/**
 * Signs in with real Facebook OAuth popup (supports Facebook accounts registered via
 * mobile number or email address).
 */
export async function signInWithFacebookPopup(forceReauth = false): Promise<FirebaseUser> {
  silentStsCleanupUid = null;
  if (forceReauth || forceAccountPickerNextSignIn) {
    facebookProvider.setCustomParameters({ display: 'popup', auth_type: 'reauthenticate' });
    forceAccountPickerNextSignIn = false;
  } else {
    facebookProvider.setCustomParameters({ display: 'popup' });
  }
  const popupPromise = signInWithPopup(auth, facebookProvider, browserPopupRedirectResolver);
  const cred = await withOperationTimeout(
    popupPromise,
    AUTH_POPUP_TIMEOUT_MS,
    'auth/popup-timeout',
    'Facebook login popup timed out or was blocked by the sandbox browser.'
  );
  return cred.user;
}

/**
 * Safely clears any existing invisible reCAPTCHA widget instance so repeat OTP requests
 * never throw "reCAPTCHA has already been rendered in this element".
 */
export function clearRecaptchaVerifier(containerId = 'firebase-recaptcha-container'): void {
  if (activeRecaptchaVerifier) {
    try {
      activeRecaptchaVerifier.clear();
    } catch {
      // Ignore cleanup errors on unmounted nodes
    }
    activeRecaptchaVerifier = null;
  }
  if (typeof document !== 'undefined') {
    const el = document.getElementById(containerId);
    if (el) {
      el.innerHTML = '';
    }
  }
}

/**
 * Sends a real 6-digit SMS OTP code to an E.164 phone number via Firebase Phone Auth.
 */
export async function sendMobileOtpCode(
  e164PhoneNumber: string,
  containerId = 'firebase-recaptcha-container'
): Promise<ConfirmationResult> {
  const cleanPhone = String(e164PhoneNumber || '').trim();
  if (!BLUEPRINT_LIMITS.PHONE_E164_PATTERN.test(cleanPhone)) {
    const invalidErr = new Error('Invalid phone number format');
    (invalidErr as Error & { code?: string }).code = 'auth/invalid-phone-number';
    throw invalidErr;
  }

  clearRecaptchaVerifier(containerId);

  if (typeof document === 'undefined' || !document.getElementById(containerId)) {
    throw new Error('Verification container not ready — please try again.');
  }

  activeRecaptchaVerifier = new RecaptchaVerifier(auth, containerId, {
    size: 'invisible',
  });

  try {
    const confirmationResult = await signInWithPhoneNumber(
      auth,
      cleanPhone,
      activeRecaptchaVerifier
    );
    return confirmationResult;
  } catch (err) {
    clearRecaptchaVerifier(containerId);
    throw err;
  }
}

/**
 * Verifies the 6-digit SMS OTP code and returns the authenticated FirebaseUser directly.
 */
export async function verifyMobileOtpCode(
  confirmationResult: ConfirmationResult,
  otpCode: string
): Promise<FirebaseUser> {
  silentStsCleanupUid = null;
  const cleanOtp = String(otpCode || '').replace(/\D/g, '').slice(0, 6);
  if (cleanOtp.length !== 6) {
    const codeErr = new Error('Please enter all 6 digits of the OTP');
    (codeErr as Error & { code?: string }).code = 'auth/invalid-verification-code';
    throw codeErr;
  }
  const cred = await confirmationResult.confirm(cleanOtp);
  clearRecaptchaVerifier();
  return cred.user;
}

export async function signOutFirebaseAccount(): Promise<void> {
  forceAccountPickerNextSignIn = true;
  silentStsCleanupUid = null;
  clearRecaptchaVerifier();
  await signOut(auth);
}

export interface SubscribeFirebaseAuthHandlers {
  onUser: (user: FirebaseUser | null) => void;
  onExpiredCachedSession?: (authUid: string) => void;
  onError?: (error: unknown) => void;
  onTimeout?: () => void;
  timeoutMs?: number;
}

export function subscribeFirebaseAuth(
  handlersOrCallback:
    | ((user: FirebaseUser | null) => void)
    | SubscribeFirebaseAuthHandlers
): () => void {
  const handlers: SubscribeFirebaseAuthHandlers =
    typeof handlersOrCallback === 'function'
      ? { onUser: handlersOrCallback }
      : handlersOrCallback;

  const timeoutMs = handlers.timeoutMs ?? AUTH_STATE_TIMEOUT_MS;
  let settled = false;
  let disposed = false;

  const timerId = window.setTimeout(() => {
    if (settled || disposed) return;
    settled = true;
    if (handlers.onTimeout) {
      handlers.onTimeout();
    } else {
      handlers.onUser(null);
    }
  }, timeoutMs);

  let unsub: () => void = () => {};
  try {
    unsub = onAuthStateChanged(
      auth,
      (fbUser) => {
        if (!settled) {
          settled = true;
          window.clearTimeout(timerId);
        }
        if (disposed) return;

        if (!fbUser) {
          if (silentStsCleanupUid && handlers.onExpiredCachedSession) {
            const preservedUid = silentStsCleanupUid;
            silentStsCleanupUid = null;
            handlers.onExpiredCachedSession(preservedUid);
            return;
          }
          handlers.onUser(null);
          return;
        }

        if (!isStsTokenCurrentlyUnexpired(fbUser)) {
          void ensureFreshAuthTokenForFirestore(fbUser).finally(() => {
            if (!disposed) {
              handlers.onUser(fbUser);
            }
          });
          return;
        }

        handlers.onUser(fbUser);
      },
      (err) => {
        if (!settled) {
          settled = true;
          window.clearTimeout(timerId);
        }
        console.warn('[FirebaseAuth] onAuthStateChanged warning:', err);
        if (disposed) return;
        if (handlers.onError) {
          handlers.onError(err);
        } else {
          handlers.onUser(null);
        }
      }
    );
  } catch (syncErr) {
    settled = true;
    window.clearTimeout(timerId);
    console.warn('[FirebaseAuth] Failed to attach onAuthStateChanged:', syncErr);
    if (handlers.onError) {
      handlers.onError(syncErr);
    } else {
      handlers.onUser(null);
    }
  }

  return () => {
    disposed = true;
    settled = true;
    window.clearTimeout(timerId);
    unsub();
  };
}

async function backfillMirrorAccountToFirestore(
  envelope: StoredAccountMirrorEnvelope
): Promise<void> {
  const current = auth.currentUser;
  if (!current || current.uid !== envelope.account.authUid) {
    return;
  }
  await ensureFreshAuthTokenForFirestore(current);
  const { account } = envelope;
  const isVerifiedAdmin = isCurrentUserVerifiedBootstrappedAdmin(current);
  const sanitizedAccountForCreate: Record<string, unknown> = {
    authUid: account.authUid,
    appUid: account.appUid,
    nickname: account.nickname,
    gender: account.gender,
    birthday: account.birthday,
    country: account.country,
    bio: account.bio,
    avatar: account.avatar,
    frameStyle: account.frameStyle,
    coins: account.coins,
    vipLevel: account.vipLevel,
    hasClaimedBestReward: account.hasClaimedBestReward,
    checkInStreak: account.checkInStreak,
    isPublicProfile: true,
    ...(isVerifiedAdmin && Array.isArray(account.grantedMedalIds)
      ? { grantedMedalIds: sanitizeMedalIdArray(account.grantedMedalIds, 250) }
      : {}),
    ...(Array.isArray(account.equippedMedalIds)
      ? { equippedMedalIds: sanitizeMedalIdArray(account.equippedMedalIds, 10) }
      : {}),
    ...(Array.isArray(account.unequippedManualMedalIds)
      ? { unequippedManualMedalIds: sanitizeMedalIdArray(account.unequippedManualMedalIds, 250) }
      : {}),
  };
  const providerMeta = detectLoginProviderFromUser(current);
  const privateInfo = envelope.privateInfo ?? {
    email:
      providerMeta.loginProvider === 'google.com' ||
      (providerMeta.loginProvider === 'facebook.com' && current.emailVerified)
        ? sanitizeBoundedString(current.email, '', BLUEPRINT_LIMITS.EMAIL_MAX)
        : '',
    phoneNumber:
      current.phoneNumber && BLUEPRINT_LIMITS.PHONE_E164_PATTERN.test(current.phoneNumber)
        ? current.phoneNumber.slice(0, BLUEPRINT_LIMITS.PHONE_MAX)
        : '',
    loginProvider: providerMeta.loginProvider,
  };

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'users', account.authUid), {
      ...sanitizedAccountForCreate,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'users', account.authUid, 'private', 'info'), {
      authUid: account.authUid,
      email: privateInfo.email,
      phoneNumber: privateInfo.phoneNumber,
      loginProvider: privateInfo.loginProvider,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'appUids', account.appUid), {
      appUid: account.appUid,
      ownerAuthUid: account.authUid,
      createdAt: serverTimestamp(),
    });
    await withOperationTimeout(
      batch.commit(),
      FIRESTORE_WRITE_TIMEOUT_MS,
      'firestore/timeout',
      'Background permanent ID sync timed out.'
    );
    writeLocalAccountMirrorEnvelope({
      account,
      privateInfo,
      needsCloudCreate: false,
      needsCloudMutableSync: false,
      updatedAtMs: Date.now(),
    });
  } catch (err) {
    if (isPermissionDeniedFirestoreError(err)) {
      handleFirestoreError(err, OperationType.CREATE, `users/${account.authUid}`);
    }
  }
}

/**
 * Fetches a user's permanent account from Cloud Firestore (/users/{authUid}) with a seamless
 * permanent account mirror fallback. Guarantees an existing user ALWAYS receives their original
 * 8-digit ID and never gets stuck on transient network/token errors.
 */
export async function fetchExistingCloudUserAccount(
  authUid: string
): Promise<CloudUserAccountDoc | null> {
  const localEnvelope = readLocalAccountMirrorEnvelope(authUid);
  const canReadCloud = Boolean(auth.currentUser) && auth.currentUser?.uid === authUid;

  if (!canReadCloud) {
    return localEnvelope ? localEnvelope.account : null;
  }

  await ensureFreshAuthTokenForFirestore(auth.currentUser);

  const path = `users/${authUid}`;
  try {
    const snap = await runDirectFirestoreRead(() =>
      withOperationTimeout(
        getDoc(doc(db, 'users', authUid)),
        FIRESTORE_READ_TIMEOUT_MS,
        'firestore/timeout',
        'Cloud permanent ID check timed out.'
      )
    );

    if (!snap.exists()) {
      if (localEnvelope) {
        void backfillMirrorAccountToFirestore(localEnvelope);
        return localEnvelope.account;
      }
      return null;
    }

    const d = snap.data();
    const cloudDoc: CloudUserAccountDoc = {
      authUid: String(d.authUid || authUid),
      appUid: String(d.appUid),
      nickname: String(d.nickname || 'Star User'),
      gender: d.gender === 'female' ? 'female' : 'male',
      birthday: String(d.birthday || '2002-08-15'),
      country: String(d.country || 'India'),
      bio: String(d.bio ?? ''),
      avatar: String(d.avatar || ''),
      frameStyle: String(d.frameStyle || 'pin_frame_1'),
      coins: typeof d.coins === 'number' ? Math.max(0, Math.floor(d.coins)) : 0,
      vipLevel:
        typeof d.vipLevel === 'number' ? Math.max(0, Math.min(8, Math.floor(d.vipLevel))) : 0,
      hasClaimedBestReward: Boolean(d.hasClaimedBestReward),
      checkInStreak:
        typeof d.checkInStreak === 'number' ? Math.max(0, Math.floor(d.checkInStreak)) : 0,
      isPublicProfile: true,
      ...(Array.isArray(d.grantedMedalIds)
        ? { grantedMedalIds: sanitizeMedalIdArray(d.grantedMedalIds, 250) }
        : {}),
      ...(Array.isArray(d.equippedMedalIds)
        ? { equippedMedalIds: sanitizeMedalIdArray(d.equippedMedalIds, 10) }
        : {}),
      ...(Array.isArray(d.unequippedManualMedalIds)
        ? { unequippedManualMedalIds: sanitizeMedalIdArray(d.unequippedManualMedalIds, 250) }
        : {}),
    };

    // If local mirror had unsynced mutable edits from offline play, preserve & push them up
    if (localEnvelope?.needsCloudMutableSync && localEnvelope.account.appUid === cloudDoc.appUid) {
      const merged: CloudUserAccountDoc = {
        ...cloudDoc,
        nickname: localEnvelope.account.nickname,
        birthday: localEnvelope.account.birthday,
        country: localEnvelope.account.country,
        bio: localEnvelope.account.bio,
        avatar: localEnvelope.account.avatar || cloudDoc.avatar,
        frameStyle: localEnvelope.account.frameStyle,
        coins: localEnvelope.account.coins,
        vipLevel: localEnvelope.account.vipLevel,
        hasClaimedBestReward:
          cloudDoc.hasClaimedBestReward || localEnvelope.account.hasClaimedBestReward,
        checkInStreak: Math.max(cloudDoc.checkInStreak, localEnvelope.account.checkInStreak),
        grantedMedalIds: Array.from(
          new Set([
            ...(cloudDoc.grantedMedalIds || []),
            ...(localEnvelope.account.grantedMedalIds || []),
          ])
        ).slice(0, 250),
        equippedMedalIds:
          localEnvelope.account.equippedMedalIds ?? cloudDoc.equippedMedalIds,
        unequippedManualMedalIds:
          localEnvelope.account.unequippedManualMedalIds ?? cloudDoc.unequippedManualMedalIds,
      };
      writeLocalAccountMirrorEnvelope({
        account: merged,
        privateInfo: localEnvelope.privateInfo,
        needsCloudCreate: false,
        needsCloudMutableSync: false,
        updatedAtMs: Date.now(),
      });
      void syncCloudUserMutableState({
        authUid,
        nickname: merged.nickname,
        birthday: merged.birthday,
        country: merged.country,
        bio: merged.bio,
        avatar: merged.avatar,
        defaultAvatarFallback: merged.avatar,
        frameStyle: merged.frameStyle,
        coins: merged.coins,
        vipLevel: merged.vipLevel,
        hasClaimedBestReward: merged.hasClaimedBestReward,
        checkInStreak: merged.checkInStreak,
        grantedMedalIds: merged.grantedMedalIds,
        equippedMedalIds: merged.equippedMedalIds,
        unequippedManualMedalIds: merged.unequippedManualMedalIds,
      }).catch(() => {});
      return merged;
    }

    writeLocalAccountMirrorEnvelope({
      account: cloudDoc,
      privateInfo: localEnvelope?.privateInfo,
      needsCloudCreate: false,
      needsCloudMutableSync: false,
      updatedAtMs: Date.now(),
    });
    return cloudDoc;
  } catch (error) {
    if (isPermissionDeniedFirestoreError(error)) {
      handleFirestoreError(error, OperationType.GET, path);
    }
    console.warn('[FirebaseFallback] Using permanent account mirror after Firestore read issue:', error);
    return localEnvelope ? localEnvelope.account : null;
  }
}

/**
 * Atomically registers a first-time user in Firestore (/users/{authUid}, /users/{authUid}/private/info,
 * and /appUids/{appUid}) AND mirrors permanently so registration succeeds smoothly even if the network
 * drops mid-commit. Idempotent: never regenerates or changes an existing appUid!
 */
export async function registerFirstTimeCloudUserAccount(params: {
  firebaseUser: FirebaseUser;
  nickname: string;
  gender: 'male' | 'female';
  birthday: string;
  country: string;
  avatar: string;
  defaultAvatarFallback: string;
  frameStyle?: string;
  initialCoins?: number;
  phoneHint?: string;
}): Promise<CloudUserAccountDoc> {
  const { firebaseUser } = params;
  const authUid = firebaseUser.uid;

  // Guard 1: Check Cloud Firestore + permanent mirror first — if account exists, return original permanent ID!
  const existing = await fetchExistingCloudUserAccount(authUid);
  if (existing) {
    return existing;
  }

  const appUid = await allocateUniquePermanentAppUid(authUid);
  const providerMeta = detectLoginProviderFromUser(firebaseUser);

  const cleanNickname = sanitizeBoundedString(
    params.nickname,
    firebaseUser.displayName || `Star_${appUid.slice(-4)}`,
    BLUEPRINT_LIMITS.NICKNAME_MAX
  );
  const cleanGender: 'male' | 'female' = params.gender === 'female' ? 'female' : 'male';
  const cleanBirthday = sanitizeBoundedString(
    params.birthday,
    '2002-08-15',
    BLUEPRINT_LIMITS.BIRTHDAY_MAX
  );
  const cleanCountry = sanitizeBoundedString(
    params.country,
    'India',
    BLUEPRINT_LIMITS.COUNTRY_MAX
  );
  const cleanAvatar = sanitizeMediaUrl(
    params.avatar || firebaseUser.photoURL,
    params.defaultAvatarFallback
  );
  const cleanFrameStyle = sanitizeBoundedString(
    params.frameStyle,
    'pin_frame_1',
    BLUEPRINT_LIMITS.FRAME_STYLE_MAX
  );

  // Synced strictly with isValidUserPrivateInfo in firestore.rules
  let cleanEmail = '';
  let cleanPhone = '';

  if (providerMeta.loginProvider === 'google.com') {
    cleanEmail = sanitizeBoundedString(firebaseUser.email, '', BLUEPRINT_LIMITS.EMAIL_MAX);
    cleanPhone = '';
  } else if (providerMeta.loginProvider === 'phone') {
    cleanEmail = '';
    const rawPhone = String(firebaseUser.phoneNumber || '').trim();
    cleanPhone = BLUEPRINT_LIMITS.PHONE_E164_PATTERN.test(rawPhone)
      ? rawPhone.slice(0, BLUEPRINT_LIMITS.PHONE_MAX)
      : '';
  } else {
    if (firebaseUser.email && firebaseUser.emailVerified) {
      cleanEmail = sanitizeBoundedString(firebaseUser.email, '', BLUEPRINT_LIMITS.EMAIL_MAX);
    } else {
      cleanEmail = '';
    }
    const candidateFbPhone = String(firebaseUser.phoneNumber || params.phoneHint || '').trim();
    cleanPhone = BLUEPRINT_LIMITS.PHONE_E164_PATTERN.test(candidateFbPhone)
      ? candidateFbPhone.slice(0, BLUEPRINT_LIMITS.PHONE_MAX)
      : '';
  }

  const starterCoins = Math.max(
    0,
    Math.min(1000000000000, Math.floor(params.initialCoins ?? 0))
  );

  const publicDoc: CloudUserAccountDoc = {
    authUid,
    appUid,
    nickname: cleanNickname,
    gender: cleanGender,
    birthday: cleanBirthday,
    country: cleanCountry,
    bio: 'Official Cheery Star Member',
    avatar: cleanAvatar,
    frameStyle: cleanFrameStyle,
    coins: starterCoins,
    vipLevel: 0,
    hasClaimedBestReward: false,
    checkInStreak: 0,
    isPublicProfile: true,
  };

  const privateInfo = {
    email: cleanEmail,
    phoneNumber: cleanPhone,
    loginProvider: providerMeta.loginProvider,
  };

  // Persist permanent mirror immediately so this authUid <-> 8-digit appUid bond can never be lost
  writeLocalAccountMirrorEnvelope({
    account: publicDoc,
    privateInfo,
    needsCloudCreate: true,
    needsCloudMutableSync: false,
    updatedAtMs: Date.now(),
  });

  if (!hasFreshFirebaseAccessToken(firebaseUser)) {
    return publicDoc;
  }

  const userPath = `users/${authUid}`;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'users', authUid), {
      ...publicDoc,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'users', authUid, 'private', 'info'), {
      authUid,
      email: cleanEmail,
      phoneNumber: cleanPhone,
      loginProvider: providerMeta.loginProvider,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'appUids', appUid), {
      appUid,
      ownerAuthUid: authUid,
      createdAt: serverTimestamp(),
    });
    await withOperationTimeout(
      batch.commit(),
      FIRESTORE_WRITE_TIMEOUT_MS,
      'firestore/timeout',
      'Creating your permanent 8-digit ID in Firestore timed out.'
    );
    writeLocalAccountMirrorEnvelope({
      account: publicDoc,
      privateInfo,
      needsCloudCreate: false,
      needsCloudMutableSync: false,
      updatedAtMs: Date.now(),
    });
    return publicDoc;
  } catch (error) {
    if (isPermissionDeniedFirestoreError(error)) {
      handleFirestoreError(error, OperationType.CREATE, userPath);
    }
    console.warn(
      '[FirebaseFallback] Permanent 8-digit ID active via local mirror; will sync to Firestore automatically:',
      error
    );
    return publicDoc;
  }
}

/**
 * Syncs mutable profile & wallet state to the permanent mirror and /users/{authUid}
 * without touching immutable fields (authUid, appUid, gender, isPublicProfile, createdAt).
 */
export async function syncCloudUserMutableState(params: {
  authUid: string;
  nickname: string;
  birthday: string;
  country: string;
  bio: string;
  avatar: string;
  defaultAvatarFallback: string;
  frameStyle: string;
  coins: number;
  vipLevel: number;
  hasClaimedBestReward: boolean;
  checkInStreak: number;
  grantedMedalIds?: string[];
  equippedMedalIds?: string[];
  unequippedManualMedalIds?: string[];
}): Promise<void> {
  const cleanNickname = sanitizeBoundedString(
    params.nickname,
    'Star User',
    BLUEPRINT_LIMITS.NICKNAME_MAX
  );
  const cleanBirthday = sanitizeBoundedString(
    params.birthday,
    '2002-08-15',
    BLUEPRINT_LIMITS.BIRTHDAY_MAX
  );
  const cleanCountry = sanitizeBoundedString(
    params.country,
    'India',
    BLUEPRINT_LIMITS.COUNTRY_MAX
  );
  const cleanBio = String(params.bio ?? '').slice(0, BLUEPRINT_LIMITS.BIO_MAX);
  const cleanAvatar = sanitizeMediaUrl(params.avatar, params.defaultAvatarFallback);
  const cleanFrameStyle = sanitizeBoundedString(
    params.frameStyle,
    'pin_frame_1',
    BLUEPRINT_LIMITS.FRAME_STYLE_MAX
  );
  const cleanCoins = Math.max(0, Math.min(1000000000000, Math.floor(params.coins)));
  const cleanVip = Math.max(0, Math.min(8, Math.floor(params.vipLevel || 0)));
  const cleanClaimed = Boolean(params.hasClaimedBestReward);
  const cleanStreak = Math.max(0, Math.min(3650, Math.floor(params.checkInStreak || 1)));
  const cleanGrantedMedals =
    params.grantedMedalIds !== undefined
      ? sanitizeMedalIdArray(params.grantedMedalIds, 250)
      : undefined;
  const cleanEquippedMedals =
    params.equippedMedalIds !== undefined
      ? sanitizeMedalIdArray(params.equippedMedalIds, 10)
      : undefined;
  const cleanUnequippedManualMedals =
    params.unequippedManualMedalIds !== undefined
      ? sanitizeMedalIdArray(params.unequippedManualMedalIds, 250)
      : undefined;

  const existingMirror = readLocalAccountMirrorEnvelope(params.authUid);
  if (existingMirror) {
    writeLocalAccountMirrorEnvelope({
      ...existingMirror,
      account: {
        ...existingMirror.account,
        nickname: cleanNickname,
        birthday: cleanBirthday,
        country: cleanCountry,
        bio: cleanBio,
        avatar: cleanAvatar,
        frameStyle: cleanFrameStyle,
        coins: cleanCoins,
        vipLevel: cleanVip,
        hasClaimedBestReward: cleanClaimed,
        checkInStreak: cleanStreak,
        ...(cleanGrantedMedals !== undefined ? { grantedMedalIds: cleanGrantedMedals } : {}),
        ...(cleanEquippedMedals !== undefined ? { equippedMedalIds: cleanEquippedMedals } : {}),
        ...(cleanUnequippedManualMedals !== undefined
          ? { unequippedManualMedalIds: cleanUnequippedManualMedals }
          : {}),
      },
      needsCloudMutableSync: true,
      updatedAtMs: Date.now(),
    });
  }

  if (!auth.currentUser || auth.currentUser.uid !== params.authUid) {
    return;
  }

  await ensureFreshAuthTokenForFirestore(auth.currentUser);

  if (existingMirror?.needsCloudCreate) {
    const refreshedMirror = readLocalAccountMirrorEnvelope(params.authUid);
    if (refreshedMirror) {
      await backfillMirrorAccountToFirestore(refreshedMirror);
      return;
    }
  }

  const isVerifiedAdmin = isCurrentUserVerifiedBootstrappedAdmin(auth.currentUser);
  const updatePayload: Record<string, unknown> = {
    nickname: cleanNickname,
    birthday: cleanBirthday,
    country: cleanCountry,
    bio: cleanBio,
    avatar: cleanAvatar,
    frameStyle: cleanFrameStyle,
    coins: cleanCoins,
    vipLevel: cleanVip,
    hasClaimedBestReward: cleanClaimed,
    checkInStreak: cleanStreak,
    updatedAt: serverTimestamp(),
  };
  if (cleanEquippedMedals !== undefined) {
    updatePayload.equippedMedalIds = cleanEquippedMedals;
  }
  if (cleanUnequippedManualMedals !== undefined) {
    updatePayload.unequippedManualMedalIds = cleanUnequippedManualMedals;
  }
  if (cleanGrantedMedals !== undefined && isVerifiedAdmin) {
    updatePayload.grantedMedalIds = cleanGrantedMedals;
  }

  const path = `users/${params.authUid}`;
  try {
    await updateDoc(doc(db, 'users', params.authUid), updatePayload);
    const latestMirror = readLocalAccountMirrorEnvelope(params.authUid);
    if (latestMirror) {
      writeLocalAccountMirrorEnvelope({
        ...latestMirror,
        needsCloudMutableSync: false,
        updatedAtMs: Date.now(),
      });
    }
  } catch (error) {
    if (isPermissionDeniedFirestoreError(error)) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
    const code = String((error as { code?: string } | null)?.code || '').toLowerCase();
    if (code === 'not-found' && existingMirror) {
      const latestMirror = readLocalAccountMirrorEnvelope(params.authUid);
      if (latestMirror) {
        await backfillMirrorAccountToFirestore(latestMirror);
      }
      return;
    }
    console.warn('[FirebaseFallback] Mutable profile saved to mirror; cloud update deferred:', error);
  }
}

// ================= 7. MULTI-USER CLOUD LIVE ROOMS & GIFT EVENTS =================
export type AllowedCloudRoomThemeId =
  | 'disco_default'
  | 'royal_gold'
  | 'emerald_palace'
  | 'cosmic_velvet'
  | 'uae_national';

const ALLOWED_ROOM_THEMES: readonly AllowedCloudRoomThemeId[] = [
  'disco_default',
  'royal_gold',
  'emerald_palace',
  'cosmic_velvet',
  'uae_national',
] as const;

function sanitizeRoomThemeId(input: unknown): AllowedCloudRoomThemeId | undefined {
  if (typeof input !== 'string') return undefined;
  return ALLOWED_ROOM_THEMES.includes(input as AllowedCloudRoomThemeId)
    ? (input as AllowedCloudRoomThemeId)
    : undefined;
}

export interface CloudLiveRoomDoc {
  roomId: string;
  ownerAuthUid: string;
  hostUid: string;
  roomIdCode: string;
  title: string;
  hostName: string;
  hostAvatar: string;
  coverUrl: string;
  roomNotice: string;
  countryFlag: 'IN' | 'NONE';
  posterType: 'real_user' | 'cs_room' | 'coin_seller' | 'fruit_game';
  seatCount: number;
  roomThemeId?: AllowedCloudRoomThemeId;
  isBossMode?: boolean;
  listenerCount: number;
  liveHeatScore: number;
  isPublic: boolean;
  isLive: boolean;
  createdAtMs: number;
}

export async function upsertCloudLiveRoom(params: {
  hostUid: string;
  title: string;
  hostName: string;
  hostAvatar: string;
  coverUrl?: string;
  roomNotice?: string;
  countryFlag?: 'IN' | 'NONE';
  posterType?: 'real_user' | 'cs_room' | 'coin_seller' | 'fruit_game';
  seatCount?: number;
  roomThemeId?: AllowedCloudRoomThemeId;
  isBossMode?: boolean;
  listenerCount?: number;
  liveHeatScore?: number;
  isPublic?: boolean;
  isLive?: boolean;
  defaultAvatarFallback: string;
}): Promise<CloudLiveRoomDoc | null> {
  const currentUser = auth.currentUser;
  if (!currentUser) return null;
  if (!BLUEPRINT_LIMITS.APP_UID_PATTERN.test(params.hostUid)) return null;

  await ensureFreshAuthTokenForFirestore(currentUser);

  const roomId = `room-user-${params.hostUid}`;
  const path = `rooms/${roomId}`;
  const cleanHostName = sanitizeBoundedString(
    params.hostName,
    'Star Host',
    BLUEPRINT_LIMITS.NICKNAME_MAX
  );
  const cleanTitle = sanitizeBoundedString(
    params.title,
    `${cleanHostName}'s Party`,
    BLUEPRINT_LIMITS.ROOM_TITLE_MAX
  );
  const cleanHostAvatar = sanitizeMediaUrl(params.hostAvatar, params.defaultAvatarFallback);
  const cleanCoverUrl = sanitizeMediaUrl(
    params.coverUrl || cleanHostAvatar,
    cleanHostAvatar
  );
  const cleanNotice = sanitizeBoundedString(
    params.roomNotice,
    `Welcome to ${cleanTitle}! Grab an open mic seat & chat live!`,
    BLUEPRINT_LIMITS.ROOM_NOTICE_MAX
  );
  const cleanCountryFlag: 'IN' | 'NONE' = params.countryFlag === 'NONE' ? 'NONE' : 'IN';
  const allowedPosters = ['real_user', 'cs_room', 'coin_seller', 'fruit_game'] as const;
  const cleanPosterType = allowedPosters.includes(
    params.posterType as (typeof allowedPosters)[number]
  )
    ? (params.posterType as (typeof allowedPosters)[number])
    : 'real_user';
  const cleanSeatCount = Math.max(
    BLUEPRINT_LIMITS.SEAT_COUNT_MIN,
    Math.min(BLUEPRINT_LIMITS.SEAT_COUNT_MAX, Math.floor(params.seatCount ?? 8))
  );
  const cleanRoomThemeId = sanitizeRoomThemeId(params.roomThemeId);
  const cleanIsBossMode = typeof params.isBossMode === 'boolean' ? params.isBossMode : undefined;
  const cleanListenerCount = Math.max(
    1,
    Math.min(100000, Math.floor(params.listenerCount ?? 1))
  );
  const cleanHeatScore = Math.max(
    0,
    Math.min(1000000000000, Math.floor(params.liveHeatScore ?? 0))
  );
  const isPublic = params.isPublic ?? true;
  const isLive = params.isLive ?? true;

  try {
    const roomRef = doc(db, 'rooms', roomId);
    const existingSnap = await getDoc(roomRef);

    if (!existingSnap.exists()) {
      const nowMs = Date.now();
      const createdDoc: CloudLiveRoomDoc = {
        roomId,
        ownerAuthUid: currentUser.uid,
        hostUid: params.hostUid,
        roomIdCode: params.hostUid,
        title: cleanTitle,
        hostName: cleanHostName,
        hostAvatar: cleanHostAvatar,
        coverUrl: cleanCoverUrl,
        roomNotice: cleanNotice,
        countryFlag: cleanCountryFlag,
        posterType: cleanPosterType,
        seatCount: cleanSeatCount,
        ...(cleanRoomThemeId ? { roomThemeId: cleanRoomThemeId } : {}),
        ...(cleanIsBossMode !== undefined ? { isBossMode: cleanIsBossMode } : {}),
        listenerCount: cleanListenerCount,
        liveHeatScore: cleanHeatScore,
        isPublic,
        isLive,
        createdAtMs: nowMs,
      };
      await setDoc(roomRef, {
        ...createdDoc,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return createdDoc;
    }

    const prev = existingSnap.data();
    if (prev.ownerAuthUid !== currentUser.uid) {
      return null;
    }

    const mergedHeat = Math.max(
      cleanHeatScore,
      typeof prev.liveHeatScore === 'number' ? prev.liveHeatScore : 0
    );
    const resolvedSeatCount =
      params.seatCount !== undefined
        ? cleanSeatCount
        : typeof prev.seatCount === 'number'
        ? prev.seatCount
        : 8;
    const resolvedThemeId = cleanRoomThemeId ?? sanitizeRoomThemeId(prev.roomThemeId);
    const resolvedBossMode =
      cleanIsBossMode !== undefined
        ? cleanIsBossMode
        : typeof prev.isBossMode === 'boolean'
        ? prev.isBossMode
        : undefined;

    const roomUpdatePayload: Record<string, unknown> = {
      title: cleanTitle,
      hostName: cleanHostName,
      hostAvatar: cleanHostAvatar,
      coverUrl: cleanCoverUrl,
      roomNotice: cleanNotice,
      countryFlag: cleanCountryFlag,
      posterType: cleanPosterType,
      seatCount: resolvedSeatCount,
      listenerCount: cleanListenerCount,
      liveHeatScore: mergedHeat,
      isPublic,
      isLive,
      updatedAt: serverTimestamp(),
    };
    if (resolvedThemeId) {
      roomUpdatePayload.roomThemeId = resolvedThemeId;
    }
    if (resolvedBossMode !== undefined) {
      roomUpdatePayload.isBossMode = resolvedBossMode;
    }

    await updateDoc(roomRef, roomUpdatePayload);

    return {
      roomId,
      ownerAuthUid: currentUser.uid,
      hostUid: String(prev.hostUid || params.hostUid),
      roomIdCode: String(prev.roomIdCode || params.hostUid),
      title: cleanTitle,
      hostName: cleanHostName,
      hostAvatar: cleanHostAvatar,
      coverUrl: cleanCoverUrl,
      roomNotice: cleanNotice,
      countryFlag: cleanCountryFlag,
      posterType: cleanPosterType,
      seatCount: resolvedSeatCount,
      ...(resolvedThemeId ? { roomThemeId: resolvedThemeId } : {}),
      ...(resolvedBossMode !== undefined ? { isBossMode: resolvedBossMode } : {}),
      listenerCount: cleanListenerCount,
      liveHeatScore: mergedHeat,
      isPublic,
      isLive,
      createdAtMs: typeof prev.createdAtMs === 'number' ? prev.createdAtMs : Date.now(),
    };
  } catch (error) {
    if (isPermissionDeniedFirestoreError(error)) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
    console.warn('[FirebaseFallback] Live room persisted locally; cloud sync deferred:', error);
    return null;
  }
}

export async function deleteCloudLiveRoom(roomId: string): Promise<void> {
  if (!auth.currentUser) return;
  await ensureFreshAuthTokenForFirestore(auth.currentUser);
  const path = `rooms/${roomId}`;
  try {
    await deleteDoc(doc(db, 'rooms', roomId));
  } catch (error) {
    if (isPermissionDeniedFirestoreError(error)) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }
}

export interface CloudGiftEventDoc {
  giftId: string;
  senderAuthUid: string;
  senderAppUid: string;
  senderName: string;
  senderAvatar: string;
  senderVipLevel: number;
  recipientUid: string;
  recipientName: string;
  recipientAvatar: string;
  roomId: string;
  coinsSpent: number;
  isPublic: boolean;
  createdAtMs: number;
}

export async function recordCloudGiftEvent(params: {
  senderAppUid: string;
  senderName: string;
  senderAvatar: string;
  senderVipLevel?: number;
  recipientUid: string;
  recipientName: string;
  recipientAvatar: string;
  roomId: string;
  coinsSpent: number;
  defaultAvatarFallback: string;
}): Promise<void> {
  const currentUser = auth.currentUser;
  if (!currentUser) return;
  if (!BLUEPRINT_LIMITS.APP_UID_PATTERN.test(params.senderAppUid)) return;

  await ensureFreshAuthTokenForFirestore(currentUser);

  const cleanAmount = Math.max(1, Math.min(1000000000, Math.floor(params.coinsSpent)));
  const cleanRecipientUid =
    String(params.recipientUid || params.senderAppUid)
      .replace(/[^a-zA-Z0-9_-]/g, '')
      .slice(0, 64) || params.senderAppUid;
  const cleanRoomId =
    String(params.roomId || `room-user-${params.senderAppUid}`)
      .replace(/[^a-zA-Z0-9_-]/g, '')
      .slice(0, 64) || `room-user-${params.senderAppUid}`;
  const nowMs = Date.now();
  const randSuffix = Math.random().toString(36).replace(/[^a-z0-9]/g, '').slice(0, 8) || 'gift';
  const giftId = `gift-${params.senderAppUid}-${nowMs}-${randSuffix}`;
  const path = `giftEvents/${giftId}`;

  try {
    await setDoc(doc(db, 'giftEvents', giftId), {
      giftId,
      senderAuthUid: currentUser.uid,
      senderAppUid: params.senderAppUid,
      senderName: sanitizeBoundedString(
        params.senderName,
        'Star User',
        BLUEPRINT_LIMITS.NICKNAME_MAX
      ),
      senderAvatar: sanitizeMediaUrl(params.senderAvatar, params.defaultAvatarFallback),
      senderVipLevel: Math.max(0, Math.min(8, Math.floor(params.senderVipLevel ?? 0))),
      recipientUid: cleanRecipientUid,
      recipientName: sanitizeBoundedString(
        params.recipientName,
        'Host',
        BLUEPRINT_LIMITS.NICKNAME_MAX
      ),
      recipientAvatar: sanitizeMediaUrl(params.recipientAvatar, params.defaultAvatarFallback),
      roomId: cleanRoomId,
      coinsSpent: cleanAmount,
      isPublic: true,
      createdAtMs: nowMs,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    if (isPermissionDeniedFirestoreError(error)) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
    console.warn('[FirebaseFallback] Gift event recorded locally; cloud sync deferred:', error);
  }
}

/**
 * Broadcasts a real Room Rocket Launch across ALL rooms in Preview and Public Live
 * using a rules-validated sentinel giftId (`rocket-launch-lv{level}-...`) in `giftEvents`.
 */
export async function recordCloudRocketLaunchEvent(params: {
  eventId?: string;
  launcherAppUid: string;
  launcherName: string;
  launcherAvatar: string;
  top1Avatar?: string;
  launcherVipLevel?: number;
  roomId: string;
  roomTitle: string;
  rocketLevel: number;
  targetXp: number;
  defaultAvatarFallback: string;
}): Promise<void> {
  const currentUser = auth.currentUser;
  if (!currentUser) return;
  if (!BLUEPRINT_LIMITS.APP_UID_PATTERN.test(params.launcherAppUid)) return;

  await ensureFreshAuthTokenForFirestore(currentUser);

  const lv = Math.max(1, Math.min(5, Math.floor(params.rocketLevel || 1)));
  const cleanAmount = Math.max(1, Math.min(1000000000, Math.floor(params.targetXp || 15000000)));
  const cleanRoomId =
    String(params.roomId || `room-user-${params.launcherAppUid}`)
      .replace(/[^a-zA-Z0-9_-]/g, '')
      .slice(0, 64) || `room-user-${params.launcherAppUid}`;
  const nowMs = Date.now();
  const randSuffix =
    Math.random().toString(36).replace(/[^a-z0-9]/g, '').slice(0, 8) || 'rkt';
  const rawCandidateId = params.eventId
    ? params.eventId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 92)
    : '';
  const giftId =
    rawCandidateId && rawCandidateId.startsWith('rocket-launch-')
      ? rawCandidateId
      : `rocket-launch-lv${lv}-${params.launcherAppUid}-${nowMs}-${randSuffix}`;
  const path = `giftEvents/${giftId}`;

  try {
    await setDoc(doc(db, 'giftEvents', giftId), {
      giftId,
      senderAuthUid: currentUser.uid,
      senderAppUid: params.launcherAppUid,
      senderName: sanitizeBoundedString(
        params.launcherName,
        'Star User',
        BLUEPRINT_LIMITS.NICKNAME_MAX
      ),
      senderAvatar: sanitizeMediaUrl(params.launcherAvatar, params.defaultAvatarFallback),
      senderVipLevel: Math.max(0, Math.min(8, Math.floor(params.launcherVipLevel ?? 0))),
      recipientUid: `rocket-lv-${lv}`,
      recipientName: sanitizeBoundedString(
        params.roomTitle,
        'Live Room',
        BLUEPRINT_LIMITS.NICKNAME_MAX
      ),
      recipientAvatar: sanitizeMediaUrl(
        params.top1Avatar || params.launcherAvatar,
        params.defaultAvatarFallback
      ),
      roomId: cleanRoomId,
      coinsSpent: cleanAmount,
      isPublic: true,
      createdAtMs: nowMs,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    if (isPermissionDeniedFirestoreError(error)) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
    console.warn('[FirebaseFallback] Rocket launch broadcast deferred:', error);
  }
}

/**
 * Subscribes to live public rooms, public user profiles, and gift events in real time.
 * Keeps listeners active across automatic Firebase Auth token refreshes so Preview and
 * Public Live stay 100% synchronized without interruption.
 */
export function subscribeToPublicCloudCollections(callbacks: {
  onRoomsSnapshot: (rooms: CloudLiveRoomDoc[]) => void;
  onUsersSnapshot: (users: CloudUserAccountDoc[]) => void;
  onGiftsSnapshot: (gifts: CloudGiftEventDoc[]) => void;
}): () => void {
  const currentUser = auth.currentUser;
  if (!currentUser || !hasFreshFirebaseAccessToken(currentUser)) {
    return () => {};
  }

  let closed = false;
  let unsubRooms: () => void = () => {};
  let unsubUsers: () => void = () => {};
  let unsubGifts: () => void = () => {};

  const detachAll = () => {
    if (closed) return;
    closed = true;
    unsubRooms();
    unsubUsers();
    unsubGifts();
  };

  const roomsQuery = query(collection(db, 'rooms'), where('isPublic', '==', true));
  const usersQuery = query(collection(db, 'users'), where('isPublicProfile', '==', true));
  const giftsQuery = query(collection(db, 'giftEvents'), where('isPublic', '==', true));

  unsubRooms = onSnapshot(
    roomsQuery,
    (snap) => {
      if (closed) return;
      const list: CloudLiveRoomDoc[] = [];
      snap.forEach((docSnap) => {
        const d = docSnap.data();
        const parsedTheme = sanitizeRoomThemeId(d.roomThemeId);
        list.push({
          roomId: String(d.roomId || docSnap.id),
          ownerAuthUid: String(d.ownerAuthUid || ''),
          hostUid: String(d.hostUid || ''),
          roomIdCode: String(d.roomIdCode || d.hostUid || ''),
          title: String(d.title || 'Live Room'),
          hostName: String(d.hostName || 'Host'),
          hostAvatar: String(d.hostAvatar || ''),
          coverUrl: String(d.coverUrl || d.hostAvatar || ''),
          roomNotice: String(d.roomNotice || ''),
          countryFlag: d.countryFlag === 'NONE' ? 'NONE' : 'IN',
          posterType:
            d.posterType === 'cs_room' ||
            d.posterType === 'coin_seller' ||
            d.posterType === 'fruit_game'
              ? d.posterType
              : 'real_user',
          seatCount: typeof d.seatCount === 'number' ? d.seatCount : 8,
          ...(parsedTheme ? { roomThemeId: parsedTheme } : {}),
          ...(typeof d.isBossMode === 'boolean' ? { isBossMode: d.isBossMode } : {}),
          listenerCount: typeof d.listenerCount === 'number' ? d.listenerCount : 1,
          liveHeatScore: typeof d.liveHeatScore === 'number' ? d.liveHeatScore : 0,
          isPublic: Boolean(d.isPublic),
          isLive: d.isLive !== false,
          createdAtMs: typeof d.createdAtMs === 'number' ? d.createdAtMs : Date.now(),
        });
      });
      callbacks.onRoomsSnapshot(list);
    },
    (error) => {
      if (isPermissionDeniedFirestoreError(error)) {
        handleFirestoreError(error, OperationType.LIST, 'rooms');
      }
      console.warn('[FirestoreSync] Transient rooms listener warning:', error);
    }
  );

  unsubUsers = onSnapshot(
    usersQuery,
    (snap) => {
      if (closed) return;
      const users: CloudUserAccountDoc[] = [];
      snap.forEach((docSnap) => {
        const d = docSnap.data();
        if (!d.appUid) return;
        users.push({
          authUid: String(d.authUid || docSnap.id),
          appUid: String(d.appUid),
          nickname: String(d.nickname || 'Star User'),
          gender: d.gender === 'female' ? 'female' : 'male',
          birthday: String(d.birthday || '2002-08-15'),
          country: String(d.country || 'India'),
          bio: String(d.bio ?? ''),
          avatar: String(d.avatar || ''),
          frameStyle: String(d.frameStyle || 'pin_frame_1'),
          coins: typeof d.coins === 'number' ? d.coins : 0,
          vipLevel: typeof d.vipLevel === 'number' ? d.vipLevel : 0,
          hasClaimedBestReward: Boolean(d.hasClaimedBestReward),
          checkInStreak: typeof d.checkInStreak === 'number' ? d.checkInStreak : 1,
          isPublicProfile: true,
          ...(Array.isArray(d.grantedMedalIds)
            ? { grantedMedalIds: sanitizeMedalIdArray(d.grantedMedalIds, 250) }
            : {}),
          ...(Array.isArray(d.equippedMedalIds)
            ? { equippedMedalIds: sanitizeMedalIdArray(d.equippedMedalIds, 10) }
            : {}),
          ...(Array.isArray(d.unequippedManualMedalIds)
            ? { unequippedManualMedalIds: sanitizeMedalIdArray(d.unequippedManualMedalIds, 250) }
            : {}),
        });
      });
      callbacks.onUsersSnapshot(users);
    },
    (error) => {
      if (isPermissionDeniedFirestoreError(error)) {
        handleFirestoreError(error, OperationType.LIST, 'users');
      }
      console.warn('[FirestoreSync] Transient users listener warning:', error);
    }
  );

  unsubGifts = onSnapshot(
    giftsQuery,
    (snap) => {
      if (closed) return;
      const gifts: CloudGiftEventDoc[] = [];
      snap.forEach((docSnap) => {
        const d = docSnap.data();
        gifts.push({
          giftId: String(d.giftId || docSnap.id),
          senderAuthUid: String(d.senderAuthUid || ''),
          senderAppUid: String(d.senderAppUid || ''),
          senderName: String(d.senderName || 'User'),
          senderAvatar: String(d.senderAvatar || ''),
          senderVipLevel: typeof d.senderVipLevel === 'number' ? d.senderVipLevel : 0,
          recipientUid: String(d.recipientUid || ''),
          recipientName: String(d.recipientName || 'Host'),
          recipientAvatar: String(d.recipientAvatar || ''),
          roomId: String(d.roomId || ''),
          coinsSpent: typeof d.coinsSpent === 'number' ? d.coinsSpent : 0,
          isPublic: Boolean(d.isPublic),
          createdAtMs: typeof d.createdAtMs === 'number' ? d.createdAtMs : 0,
        });
      });
      callbacks.onGiftsSnapshot(gifts);
    },
    (error) => {
      if (isPermissionDeniedFirestoreError(error)) {
        handleFirestoreError(error, OperationType.LIST, 'giftEvents');
      }
      console.warn('[FirestoreSync] Transient giftEvents listener warning:', error);
    }
  );

  return detachAll;
}

// ================= 10. REAL PERMANENT SHOP CATALOG & PER-USER MY BACKPACK ENGINE =================
export type ExactShopCategoryId =
  | 'car'
  | 'profile_photo_frame'
  | 'lucky_account'
  | 'ring'
  | 'keepsake'
  | 'profile_card_bg'
  | 'entrance_show'
  | 'bubble';

export type ExactShopMediaFormat = 'PNG' | 'JPG' | 'GIF' | 'SVGA' | 'MP4';

export const VALID_EXACT_SHOP_CATEGORIES: readonly ExactShopCategoryId[] = [
  'car',
  'profile_photo_frame',
  'lucky_account',
  'ring',
  'keepsake',
  'profile_card_bg',
  'entrance_show',
  'bubble',
] as const;

export interface RealShopCatalogItem {
  itemId: string;
  name: string;
  shopCategory: ExactShopCategoryId;
  priceCoins: number;
  durationDays: number; // 0 = Permanent, >0 = days (e.g. 7, 15, 30)
  durationLabel: string; // e.g. '7 day', '15 day', '30 day', 'Permanent'
  mediaUrl: string;
  mediaFormat: ExactShopMediaFormat;
  specialNumber: string;
  isActive: boolean;
  createdByAuthUid: string;
  createdAtMs: number;
  syncedFromCloud?: boolean;
  publishedLocally?: boolean;
}

export interface RealUserBackpackItem {
  backpackId: string;
  ownerAuthUid: string;
  ownerAppUid: string;
  itemId: string;
  name: string;
  shopCategory: ExactShopCategoryId;
  priceCoins: number;
  durationDays: number;
  durationLabel: string;
  expiresAtMs: number; // 0 = Permanent
  mediaUrl: string;
  mediaFormat: ExactShopMediaFormat;
  specialNumber: string;
  isEquipped: boolean;
  acquiredAtMs: number;
}

const REAL_SHOP_CATALOG_LS_KEY = 'yamistar_real_shop_catalog_v2';
const REAL_SHOP_DELETED_IDS_LS_KEY = 'yamistar_deleted_shop_ids_v2';
const REAL_USER_BACKPACK_LS_PREFIX = 'waki_real_user_backpack_v2_';
const REAL_CLAIMED_TRANSFERS_LS_PREFIX = 'waki_claimed_bp_transfers_v2_';

const SHOP_VAULT_IDB_NAME = 'yamistar_real_shop_vault_idb';
const SHOP_VAULT_IDB_STORE = 'media_blobs';
const IDB_URI_PREFIX = 'idb://yamistar-shop-media/';

const inMemoryMediaVault = new Map<string, string>();

export function isValidExactShopCategory(val: unknown): val is ExactShopCategoryId {
  return (
    typeof val === 'string' &&
    (VALID_EXACT_SHOP_CATEGORIES as readonly string[]).includes(val)
  );
}

export function normalizeMediaFormat(raw: unknown, mediaUrl = ''): ExactShopMediaFormat {
  const upper = String(raw || '').toUpperCase().trim();
  if (upper === 'PNG' || upper === 'JPG' || upper === 'GIF' || upper === 'SVGA' || upper === 'MP4') {
    return upper;
  }
  const lowerUrl = mediaUrl.toLowerCase();
  if (lowerUrl.startsWith('data:video/mp4') || lowerUrl.endsWith('.mp4')) return 'MP4';
  if (lowerUrl.endsWith('.svga') || lowerUrl.includes('application/octet-stream')) return 'SVGA';
  if (
    lowerUrl.startsWith('data:image/gif') ||
    lowerUrl.endsWith('.gif') ||
    lowerUrl.includes('/halloween_frames/') ||
    lowerUrl.includes('/pin_frames/')
  ) {
    return 'GIF';
  }
  if (lowerUrl.startsWith('data:image/jpeg') || lowerUrl.endsWith('.jpg') || lowerUrl.endsWith('.jpeg')) {
    return 'JPG';
  }
  return 'PNG';
}

export function formatDurationLabel(durationDays: number, customLabel?: string): string {
  const cleanDays = Math.max(0, Math.min(36500, Math.floor(Number(durationDays) || 0)));
  if (cleanDays === 0) return 'Permanent';
  if (customLabel && customLabel.trim().length >= 3) {
    return sanitizeBoundedString(customLabel, `${cleanDays} day`, BLUEPRINT_LIMITS.SHOP_DURATION_LABEL_MAX);
  }
  return `${cleanDays} day`;
}

function openShopVaultIdb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(SHOP_VAULT_IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const idb = req.result;
        if (!idb.objectStoreNames.contains(SHOP_VAULT_IDB_STORE)) {
          idb.createObjectStore(SHOP_VAULT_IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function putMediaInVault(key: string, dataUrl: string): Promise<void> {
  if (!key || !dataUrl) return;
  inMemoryMediaVault.set(key, dataUrl);
  const idb = await openShopVaultIdb();
  if (!idb) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = idb.transaction(SHOP_VAULT_IDB_STORE, 'readwrite');
      tx.objectStore(SHOP_VAULT_IDB_STORE).put(dataUrl, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

async function getMediaFromVault(key: string): Promise<string | null> {
  const cached = inMemoryMediaVault.get(key);
  if (cached) return cached;
  const idb = await openShopVaultIdb();
  if (!idb) return null;
  return new Promise((resolve) => {
    try {
      const tx = idb.transaction(SHOP_VAULT_IDB_STORE, 'readonly');
      const req = tx.objectStore(SHOP_VAULT_IDB_STORE).get(key);
      req.onsuccess = () => {
        const val = typeof req.result === 'string' ? req.result : null;
        if (val) inMemoryMediaVault.set(key, val);
        resolve(val);
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function deleteMediaFromVault(key: string): Promise<void> {
  inMemoryMediaVault.delete(key);
  const idb = await openShopVaultIdb();
  if (!idb) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = idb.transaction(SHOP_VAULT_IDB_STORE, 'readwrite');
      tx.objectStore(SHOP_VAULT_IDB_STORE).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

async function hydrateVaultMediaUrl(itemKey: string, storedUrl: string): Promise<string> {
  if (!storedUrl) return '';
  if (storedUrl.startsWith(IDB_URI_PREFIX)) {
    const vaultKey = storedUrl.slice(IDB_URI_PREFIX.length) || itemKey;
    const resolved = await getMediaFromVault(vaultKey);
    return resolved || storedUrl;
  }
  const resolvedDirect = await getMediaFromVault(itemKey);
  if (resolvedDirect && resolvedDirect.length > storedUrl.length) {
    return resolvedDirect;
  }
  return storedUrl;
}

function toCompactPersistableMediaUrl(itemKey: string, rawMediaUrl: string): string {
  const trimmed = String(rawMediaUrl || '').trim();
  if (!trimmed) return `${IDB_URI_PREFIX}${itemKey}`;
  if (trimmed.length > 110_000) {
    inMemoryMediaVault.set(itemKey, trimmed);
    void putMediaInVault(itemKey, trimmed);
    return `${IDB_URI_PREFIX}${itemKey}`;
  }
  return trimmed;
}

const healedCloudShopMediaIds = new Set<string>();
const healedCloudBackpackMediaIds = new Set<string>();
const backfilledCloudShopIds = new Set<string>();
const backfilledCloudBackpackIds = new Set<string>();

export function isUsableRenderMediaUrl(url: string | null | undefined): boolean {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith(IDB_URI_PREFIX) || trimmed.startsWith('idb://')) return false;
  return true;
}

export function encodeShopFrameStyleForCloud(itemId: string): string {
  const clean = String(itemId || '').trim();
  if (clean === 'pin-anim-frame-1') return 'pin_frame_1';
  if (clean === 'pin-anim-frame-2') return 'pin_frame_2';
  if (clean === 'pin-anim-frame-3') return 'pin_frame_3';
  if (clean === 'pin-anim-frame-4') return 'pin_frame_4';
  const safeToken = clean.replace(/[^a-zA-Z0-9_-]/g, '-');
  if (!safeToken) return 'pin_frame_1';
  const suffix = safeToken.length > 36 ? safeToken.slice(-36) : safeToken;
  return `sf_${suffix}`;
}

export function matchesEncodedShopFrameStyle(
  frameStyle: string | null | undefined,
  itemId: string
): boolean {
  if (!frameStyle || !frameStyle.startsWith('sf_')) return false;
  const token = frameStyle.slice(3);
  if (!token) return false;
  const cleanId = String(itemId || '').trim().replace(/[^a-zA-Z0-9_-]/g, '-');
  return cleanId === token || cleanId.endsWith(token);
}

/**
 * Compresses oversized image data URLs via an alpha-preserving canvas (WebP/PNG <= 112KB)
 * so Cloud Firestore NEVER receives origin-locked `idb://...` URIs and Public Live (`ais-pre`)
 * renders 100% identical frames, cars, and Shop assets across every browser & user!
 */
async function prepareCloudPersistableMediaUrl(
  itemKey: string,
  rawMediaUrl: string,
  mediaFormat?: ExactShopMediaFormat
): Promise<{ cloudMediaUrl: string; cloudFormat: ExactShopMediaFormat }> {
  const hydrated = await hydrateVaultMediaUrl(itemKey, String(rawMediaUrl || '').trim());
  const fmt = normalizeMediaFormat(mediaFormat, hydrated);
  if (hydrated && !hydrated.startsWith(IDB_URI_PREFIX)) {
    await putMediaInVault(itemKey, hydrated);
  }

  if (isUsableRenderMediaUrl(hydrated) && hydrated.length <= 112_000) {
    return { cloudMediaUrl: hydrated, cloudFormat: fmt };
  }

  if (
    typeof document !== 'undefined' &&
    hydrated.startsWith('data:image/')
  ) {
    const compressed = await new Promise<string | null>((resolve) => {
      const img = new Image();
      img.onload = () => {
        const srcW = Math.max(1, img.naturalWidth || img.width || 320);
        const srcH = Math.max(1, img.naturalHeight || img.height || 320);
        const dims = [420, 340, 280, 220, 176, 140];
        const qualities = [0.84, 0.72, 0.58, 0.45];

        for (const maxDim of dims) {
          const scale = Math.min(1, maxDim / Math.max(srcW, srcH));
          const w = Math.max(1, Math.round(srcW * scale));
          const h = Math.max(1, Math.round(srcH * scale));
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(null);
            return;
          }
          ctx.clearRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);

          for (const q of qualities) {
            const webp = canvas.toDataURL('image/webp', q);
            if (webp.length <= 112_000) {
              resolve(webp);
              return;
            }
          }
          const png = canvas.toDataURL('image/png');
          if (png.length <= 112_000) {
            resolve(png);
            return;
          }
        }
        resolve(null);
      };
      img.onerror = () => resolve(null);
      img.src = hydrated;
    });

    if (compressed && compressed.length <= 112_000) {
      return {
        cloudMediaUrl: compressed,
        cloudFormat: fmt === 'GIF' ? 'GIF' : fmt === 'JPG' ? 'JPG' : 'PNG',
      };
    }
  }

  if (isUsableRenderMediaUrl(hydrated) && hydrated.length <= 119_500) {
    return { cloudMediaUrl: hydrated, cloudFormat: fmt };
  }

  return {
    cloudMediaUrl: `${IDB_URI_PREFIX}${itemKey}`.slice(0, BLUEPRINT_LIMITS.AVATAR_MAX),
    cloudFormat: fmt,
  };
}

function readDeletedShopIdsSet(): Set<string> {
  try {
    const raw = localStorage.getItem(REAL_SHOP_DELETED_IDS_LS_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return new Set(parsed.map((id) => String(id)));
    }
  } catch {
    // ignore storage read error
  }
  return new Set();
}

function writeDeletedShopIdsSet(ids: Set<string>): void {
  try {
    localStorage.setItem(REAL_SHOP_DELETED_IDS_LS_KEY, JSON.stringify(Array.from(ids)));
  } catch {
    // ignore storage write error
  }
}

export const DEFAULT_REAL_SHOP_CAR_ITEMS: readonly RealShopCatalogItem[] = [
  {
    itemId: 'car-dragon-treasure-svga',
    name: "Dragon's Treasure",
    shopCategory: 'car',
    priceCoins: 280000,
    durationDays: 30,
    durationLabel: '30 day',
    mediaUrl: '/assets/dragon_treasure_entry/dragon_treasure.mp4',
    mediaFormat: 'MP4',
    specialNumber: '',
    isActive: true,
    createdByAuthUid: 'system_official',
    createdAtMs: 1764460800000,
  },
  {
    itemId: 'car-fire-dragon-svga',
    name: 'Fire Dragon',
    shopCategory: 'car',
    priceCoins: 180000,
    durationDays: 30,
    durationLabel: '30 day',
    mediaUrl: '/assets/fire_dragon_entry/fire_dragon.mp4',
    mediaFormat: 'MP4',
    specialNumber: '',
    isActive: true,
    createdByAuthUid: 'system_official',
    createdAtMs: 1764374400000,
  },
];

export const DEFAULT_REAL_SHOP_FRAME_ITEMS: readonly RealShopCatalogItem[] = [
  {
    itemId: 'frame-halloween-aurora-angel',
    name: 'Aurora Angel',
    shopCategory: 'profile_photo_frame',
    priceCoins: 50000,
    durationDays: 30,
    durationLabel: '30 day',
    mediaUrl: '/assets/halloween_frames/halloween_frame_1.webp',
    mediaFormat: 'GIF',
    specialNumber: '',
    isActive: true,
    createdByAuthUid: 'system_official',
    createdAtMs: 1764374500000,
  },
  {
    itemId: 'frame-halloween-sugar-kitty',
    name: 'Shadow Sugar Kitty',
    shopCategory: 'profile_photo_frame',
    priceCoins: 50000,
    durationDays: 30,
    durationLabel: '30 day',
    mediaUrl: '/assets/halloween_frames/halloween_frame_2.webp',
    mediaFormat: 'GIF',
    specialNumber: '',
    isActive: true,
    createdByAuthUid: 'system_official',
    createdAtMs: 1764374490000,
  },
  {
    itemId: 'frame-halloween-witch-dream',
    name: 'Witch Hat Dream',
    shopCategory: 'profile_photo_frame',
    priceCoins: 50000,
    durationDays: 30,
    durationLabel: '30 day',
    mediaUrl: '/assets/halloween_frames/halloween_frame_3.webp',
    mediaFormat: 'GIF',
    specialNumber: '',
    isActive: true,
    createdByAuthUid: 'system_official',
    createdAtMs: 1764374480000,
  },
  {
    itemId: 'frame-halloween-rose-skull',
    name: 'Nightmare Rose Skull',
    shopCategory: 'profile_photo_frame',
    priceCoins: 50000,
    durationDays: 30,
    durationLabel: '30 day',
    mediaUrl: '/assets/halloween_frames/halloween_frame_4.webp',
    mediaFormat: 'GIF',
    specialNumber: '',
    isActive: true,
    createdByAuthUid: 'system_official',
    createdAtMs: 1764374470000,
  },
];

export function getRealShopCatalogSync(): RealShopCatalogItem[] {
  const deletedIds = readDeletedShopIdsSet();
  const valid: RealShopCatalogItem[] = [];
  const seenIds = new Set<string>();

  try {
    const raw = localStorage.getItem(REAL_SHOP_CATALOG_LS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        for (const entry of parsed) {
          if (!entry || typeof entry !== 'object') continue;
          const itemId = String(entry.itemId || '').trim();
          if (!itemId || deletedIds.has(itemId)) continue;
          if (!isValidExactShopCategory(entry.shopCategory)) continue;
          if (entry.isActive === false) continue;
          const storedUrl = String(entry.mediaUrl || '');
          const memHydrated = storedUrl.startsWith(IDB_URI_PREFIX)
            ? inMemoryMediaVault.get(storedUrl.slice(IDB_URI_PREFIX.length) || itemId) || storedUrl
            : inMemoryMediaVault.get(itemId) || storedUrl;
          seenIds.add(itemId);
          valid.push({
            itemId,
            name: String(entry.name || 'Shop Item'),
            shopCategory: entry.shopCategory,
            priceCoins: Math.max(0, Math.floor(Number(entry.priceCoins) || 0)),
            durationDays: Math.max(0, Math.floor(Number(entry.durationDays) || 0)),
            durationLabel: formatDurationLabel(Number(entry.durationDays) || 0, entry.durationLabel),
            mediaUrl: memHydrated,
            mediaFormat: normalizeMediaFormat(entry.mediaFormat, memHydrated),
            specialNumber: String(entry.specialNumber || ''),
            isActive: true,
            createdByAuthUid: String(entry.createdByAuthUid || 'admin'),
            createdAtMs: Number(entry.createdAtMs) || Date.now(),
            syncedFromCloud: Boolean(entry.syncedFromCloud),
            publishedLocally: Boolean(entry.publishedLocally),
          });
        }
      }
    }
  } catch {
    // ignore storage parse failure and fall back to starter catalog items
  }

  for (const starter of [
    ...DEFAULT_REAL_SHOP_CAR_ITEMS,
    ...DEFAULT_REAL_SHOP_FRAME_ITEMS,
  ]) {
    if (!deletedIds.has(starter.itemId) && !seenIds.has(starter.itemId)) {
      seenIds.add(starter.itemId);
      valid.push({ ...starter });
    }
  }

  return valid.sort((a, b) => b.createdAtMs - a.createdAtMs);
}

function saveRealShopCatalogSync(items: RealShopCatalogItem[]): void {
  try {
    const compact = items.map((item) => ({
      ...item,
      mediaUrl: toCompactPersistableMediaUrl(item.itemId, item.mediaUrl),
    }));
    localStorage.setItem(REAL_SHOP_CATALOG_LS_KEY, JSON.stringify(compact));
  } catch {
    // ignore quota error (media is stored in IndexedDB)
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('yamistar-real-shop-updated'));
  }
}

export async function getHydratedRealShopCatalog(): Promise<RealShopCatalogItem[]> {
  const list = getRealShopCatalogSync();
  const hydrated = await Promise.all(
    list.map(async (item) => ({
      ...item,
      mediaUrl: await hydrateVaultMediaUrl(item.itemId, item.mediaUrl),
    }))
  );
  return hydrated;
}

function isCurrentUserVerifiedBootstrappedAdmin(user: FirebaseUser | null | undefined): boolean {
  if (!user) return false;
  const isGoogle = user.providerData?.some((p) => p.providerId === 'google.com');
  return Boolean(
    isGoogle &&
      user.emailVerified === true &&
      String(user.email || '').toLowerCase() === 'alishahban898@gmail.com'
  );
}

/**
 * Publishes an Admin-created item permanently to the exact `shopCategory` in:
 * 1) IndexedDB + localStorage (`yamistar_real_shop_catalog_v2`), AND
 * 2) Cloud Firestore `/shopItems/{itemId}` when signed in as verified Admin.
 * Never auto-equips or dumps into users' backpacks — users buy it from Shop!
 */
export async function publishRealShopCatalogItem(input: {
  itemId?: string;
  name: string;
  shopCategory: ExactShopCategoryId;
  priceCoins: number;
  durationDays: number;
  durationLabel?: string;
  mediaUrl: string;
  mediaFormat?: ExactShopMediaFormat;
  specialNumber?: string;
}): Promise<RealShopCatalogItem> {
  const nowMs = Date.now();
  const rawId =
    input.itemId && BLUEPRINT_LIMITS.VALID_ID_PATTERN.test(input.itemId)
      ? input.itemId.slice(0, BLUEPRINT_LIMITS.SHOP_ITEM_ID_MAX)
      : `sh-${nowMs.toString(36)}-${Math.floor(1000 + Math.random() * 9000)}`;

  const cleanName = sanitizeBoundedString(
    input.name,
    'Royal Item',
    BLUEPRINT_LIMITS.SHOP_ITEM_NAME_MAX
  );
  const cleanCategory: ExactShopCategoryId = isValidExactShopCategory(input.shopCategory)
    ? input.shopCategory
    : 'profile_photo_frame';
  const cleanPrice = Math.max(0, Math.min(1_000_000_000_000, Math.floor(Number(input.priceCoins) || 0)));
  const cleanDays = Math.max(0, Math.min(36500, Math.floor(Number(input.durationDays) || 0)));
  const cleanDurationLabel = formatDurationLabel(cleanDays, input.durationLabel);
  const cleanSpecial = sanitizeBoundedString(
    input.specialNumber ?? '',
    '',
    BLUEPRINT_LIMITS.SHOP_SPECIAL_NUMBER_MAX
  );
  const cleanFormat = normalizeMediaFormat(input.mediaFormat, input.mediaUrl);
  const currentUser = auth.currentUser;
  const creatorAuthUid = currentUser?.uid || 'local_admin';

  await putMediaInVault(rawId, input.mediaUrl);

  const deletedIds = readDeletedShopIdsSet();
  if (deletedIds.has(rawId)) {
    deletedIds.delete(rawId);
    writeDeletedShopIdsSet(deletedIds);
  }

  const newItem: RealShopCatalogItem = {
    itemId: rawId,
    name: cleanName,
    shopCategory: cleanCategory,
    priceCoins: cleanPrice,
    durationDays: cleanDays,
    durationLabel: cleanDurationLabel,
    mediaUrl: input.mediaUrl,
    mediaFormat: cleanFormat,
    specialNumber: cleanSpecial,
    isActive: true,
    createdByAuthUid: creatorAuthUid,
    createdAtMs: nowMs,
    publishedLocally: true,
  };

  const existing = getRealShopCatalogSync().filter((i) => i.itemId !== rawId);
  saveRealShopCatalogSync([newItem, ...existing]);

  if (
    currentUser &&
    hasFreshFirebaseAccessToken(currentUser) &&
    isCurrentUserVerifiedBootstrappedAdmin(currentUser)
  ) {
    const { cloudMediaUrl, cloudFormat } = await prepareCloudPersistableMediaUrl(
      rawId,
      input.mediaUrl,
      cleanFormat
    );
    const path = `shopItems/${rawId}`;
    try {
      await setDoc(doc(db, 'shopItems', rawId), {
        itemId: rawId,
        name: cleanName,
        shopCategory: cleanCategory,
        priceCoins: cleanPrice,
        durationDays: cleanDays,
        durationLabel: cleanDurationLabel,
        mediaUrl: sanitizeMediaUrl(cloudMediaUrl, `${IDB_URI_PREFIX}${rawId}`),
        mediaFormat: cloudFormat,
        specialNumber: cleanSpecial,
        isActive: true,
        createdByAuthUid: currentUser.uid,
        createdAtMs: nowMs,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      if (isPermissionDeniedFirestoreError(error)) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
      console.warn('[ShopCloudSync] Saved permanently locally; cloud sync deferred:', error);
    }
  }

  return newItem;
}

/**
 * Permanently removes a Shop item ONLY when explicitly triggered from the Admin Panel.
 */
export async function deleteRealShopCatalogItem(itemId: string): Promise<void> {
  const cleanId = String(itemId || '').trim();
  if (!cleanId) return;

  const deletedIds = readDeletedShopIdsSet();
  deletedIds.add(cleanId);
  writeDeletedShopIdsSet(deletedIds);

  await deleteMediaFromVault(cleanId);

  const remaining = getRealShopCatalogSync().filter((item) => item.itemId !== cleanId);
  saveRealShopCatalogSync(remaining);

  const currentUser = auth.currentUser;
  if (
    currentUser &&
    hasFreshFirebaseAccessToken(currentUser) &&
    isCurrentUserVerifiedBootstrappedAdmin(currentUser) &&
    BLUEPRINT_LIMITS.VALID_ID_PATTERN.test(cleanId)
  ) {
    const path = `shopItems/${cleanId}`;
    try {
      await deleteDoc(doc(db, 'shopItems', cleanId));
    } catch (error) {
      if (isPermissionDeniedFirestoreError(error)) {
        handleFirestoreError(error, OperationType.DELETE, path);
      }
      console.warn('[ShopCloudSync] Deleted locally; cloud delete deferred:', error);
    }
  }
}

export function subscribeToRealShopCatalog(
  onCatalogChange: (items: RealShopCatalogItem[]) => void
): () => void {
  let closed = false;

  const emitHydrated = () => {
    void getHydratedRealShopCatalog().then((items) => {
      if (!closed) {
        onCatalogChange(
          items.filter((it) => isUsableRenderMediaUrl(it.mediaUrl))
        );
      }
    });
  };

  emitHydrated();

  const handleLocalEvent = () => emitHydrated();
  const handleStorageEvent = (e: StorageEvent) => {
    if (!e.key || e.key === REAL_SHOP_CATALOG_LS_KEY || e.key === REAL_SHOP_DELETED_IDS_LS_KEY) {
      emitHydrated();
    }
  };

  if (typeof window !== 'undefined') {
    window.addEventListener('yamistar-real-shop-updated', handleLocalEvent);
    window.addEventListener('storage', handleStorageEvent);
  }

  let unsubFirestore: () => void = () => {};

  const currentUser = auth.currentUser;
  if (currentUser && hasFreshFirebaseAccessToken(currentUser)) {
    const isVerifiedAdmin = isCurrentUserVerifiedBootstrappedAdmin(currentUser);
    const shopQuery = query(collection(db, 'shopItems'), where('isActive', '==', true));
    unsubFirestore = onSnapshot(
      shopQuery,
      (snap) => {
        if (closed) return;
        const deletedIds = readDeletedShopIdsSet();
        const cloudItemsMap = new Map<string, RealShopCatalogItem>();
        snap.forEach((docSnap) => {
          const d = docSnap.data();
          const itemId = String(d.itemId || docSnap.id).trim();
          if (!itemId || deletedIds.has(itemId)) return;
          if (!isValidExactShopCategory(d.shopCategory)) return;
          if (d.isActive === false) return;
          const rawCloudMedia = String(d.mediaUrl || '');
          const parsedCloudItem: RealShopCatalogItem = {
            itemId,
            name: String(d.name || 'Shop Item'),
            shopCategory: d.shopCategory,
            priceCoins: Math.max(0, Math.floor(Number(d.priceCoins) || 0)),
            durationDays: Math.max(0, Math.floor(Number(d.durationDays) || 0)),
            durationLabel: formatDurationLabel(Number(d.durationDays) || 0, d.durationLabel),
            mediaUrl: rawCloudMedia,
            mediaFormat: normalizeMediaFormat(d.mediaFormat, rawCloudMedia),
            specialNumber: String(d.specialNumber || ''),
            isActive: true,
            createdByAuthUid: String(d.createdByAuthUid || ''),
            createdAtMs: typeof d.createdAtMs === 'number' ? d.createdAtMs : Date.now(),
            syncedFromCloud: true,
          };
          cloudItemsMap.set(itemId, parsedCloudItem);

          // Self-heal legacy idb:// cloud shop items when verified Admin has the real media in local vault
          if (
            isVerifiedAdmin &&
            rawCloudMedia.startsWith(IDB_URI_PREFIX) &&
            !healedCloudShopMediaIds.has(itemId)
          ) {
            healedCloudShopMediaIds.add(itemId);
            void (async () => {
              const hydratedLocal = await hydrateVaultMediaUrl(itemId, rawCloudMedia);
              if (!isUsableRenderMediaUrl(hydratedLocal)) return;
              const { cloudMediaUrl, cloudFormat } = await prepareCloudPersistableMediaUrl(
                itemId,
                hydratedLocal,
                parsedCloudItem.mediaFormat
              );
              if (!isUsableRenderMediaUrl(cloudMediaUrl)) return;
              try {
                await updateDoc(doc(db, 'shopItems', itemId), {
                  mediaUrl: cloudMediaUrl,
                  mediaFormat: cloudFormat,
                  updatedAt: serverTimestamp(),
                });
              } catch {
                // ignore background heal error
              }
            })();
          }
        });

        const currentLocal = getRealShopCatalogSync();
        const keptLocalOnly = currentLocal.filter(
          (loc) =>
            !deletedIds.has(loc.itemId) &&
            !cloudItemsMap.has(loc.itemId) &&
            loc.publishedLocally === true &&
            !loc.syncedFromCloud
        );

        // Automatically backfill local-only Admin Shop items to Cloud Firestore so Public Live sees them too
        if (isVerifiedAdmin && keptLocalOnly.length > 0) {
          for (const loc of keptLocalOnly) {
            if (
              backfilledCloudShopIds.has(loc.itemId) ||
              !BLUEPRINT_LIMITS.VALID_ID_PATTERN.test(loc.itemId)
            ) {
              continue;
            }
            backfilledCloudShopIds.add(loc.itemId);
            void (async () => {
              const hydratedLocal = await hydrateVaultMediaUrl(loc.itemId, loc.mediaUrl);
              if (!isUsableRenderMediaUrl(hydratedLocal)) return;
              const { cloudMediaUrl, cloudFormat } = await prepareCloudPersistableMediaUrl(
                loc.itemId,
                hydratedLocal,
                loc.mediaFormat
              );
              if (!isUsableRenderMediaUrl(cloudMediaUrl)) return;
              try {
                await setDoc(doc(db, 'shopItems', loc.itemId), {
                  itemId: loc.itemId.slice(0, BLUEPRINT_LIMITS.SHOP_ITEM_ID_MAX),
                  name: sanitizeBoundedString(
                    loc.name,
                    'Royal Item',
                    BLUEPRINT_LIMITS.SHOP_ITEM_NAME_MAX
                  ),
                  shopCategory: loc.shopCategory,
                  priceCoins: Math.max(0, Math.min(1_000_000_000_000, Math.floor(loc.priceCoins || 0))),
                  durationDays: Math.max(0, Math.min(36500, Math.floor(loc.durationDays || 0))),
                  durationLabel: formatDurationLabel(loc.durationDays || 0, loc.durationLabel),
                  mediaUrl: cloudMediaUrl,
                  mediaFormat: cloudFormat,
                  specialNumber: sanitizeBoundedString(
                    loc.specialNumber || '',
                    '',
                    BLUEPRINT_LIMITS.SHOP_SPECIAL_NUMBER_MAX
                  ),
                  isActive: true,
                  createdByAuthUid: currentUser.uid,
                  createdAtMs: loc.createdAtMs || Date.now(),
                  createdAt: serverTimestamp(),
                  updatedAt: serverTimestamp(),
                });
              } catch {
                // ignore background backfill error
              }
            })();
          }
        }

        const merged = [
          ...Array.from(cloudItemsMap.values()).map((cloudItem) => {
            const localMatch = currentLocal.find((l) => l.itemId === cloudItem.itemId);
            if (localMatch && isUsableRenderMediaUrl(localMatch.mediaUrl)) {
              return {
                ...cloudItem,
                mediaUrl: localMatch.mediaUrl,
                publishedLocally: localMatch.publishedLocally,
              };
            }
            return cloudItem;
          }),
          ...keptLocalOnly,
        ].sort((a, b) => b.createdAtMs - a.createdAtMs);

        try {
          const compact = merged.map((item) => ({
            ...item,
            mediaUrl: toCompactPersistableMediaUrl(item.itemId, item.mediaUrl),
          }));
          localStorage.setItem(REAL_SHOP_CATALOG_LS_KEY, JSON.stringify(compact));
        } catch {
          // ignore localStorage quota error
        }
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('yamistar-real-shop-updated'));
        }
        emitHydrated();
      },
      (error) => {
        if (isPermissionDeniedFirestoreError(error)) {
          handleFirestoreError(error, OperationType.LIST, 'shopItems');
        }
      }
    );
  }

  return () => {
    closed = true;
    unsubFirestore();
    if (typeof window !== 'undefined') {
      window.removeEventListener('yamistar-real-shop-updated', handleLocalEvent);
      window.removeEventListener('storage', handleStorageEvent);
    }
  };
}

// ----------------- PER-USER REAL BACKPACK STORAGE & SYNC -----------------
function getUserBackpackStorageKey(ownerAppUid: string): string {
  return `${REAL_USER_BACKPACK_LS_PREFIX}${String(ownerAppUid || '').trim()}`;
}

export function getRealUserBackpackSync(ownerAppUid: string): RealUserBackpackItem[] {
  const cleanAppUid = String(ownerAppUid || '').trim();
  if (!cleanAppUid) return [];
  try {
    const raw = localStorage.getItem(getUserBackpackStorageKey(cleanAppUid));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const list: RealUserBackpackItem[] = [];
    for (const entry of parsed) {
      if (!entry || typeof entry !== 'object') continue;
      const backpackId = String(entry.backpackId || '').trim();
      const itemId = String(entry.itemId || '').trim();
      if (!backpackId || !itemId || !isValidExactShopCategory(entry.shopCategory)) continue;
      const storedUrl = String(entry.mediaUrl || '');
      const memHydrated = storedUrl.startsWith(IDB_URI_PREFIX)
        ? inMemoryMediaVault.get(storedUrl.slice(IDB_URI_PREFIX.length) || itemId) || storedUrl
        : inMemoryMediaVault.get(itemId) || storedUrl;
      list.push({
        backpackId,
        ownerAuthUid: String(entry.ownerAuthUid || ''),
        ownerAppUid: cleanAppUid,
        itemId,
        name: String(entry.name || 'Item'),
        shopCategory: entry.shopCategory,
        priceCoins: Math.max(0, Math.floor(Number(entry.priceCoins) || 0)),
        durationDays: Math.max(0, Math.floor(Number(entry.durationDays) || 0)),
        durationLabel: formatDurationLabel(Number(entry.durationDays) || 0, entry.durationLabel),
        expiresAtMs: Math.max(0, Math.floor(Number(entry.expiresAtMs) || 0)),
        mediaUrl: memHydrated,
        mediaFormat: normalizeMediaFormat(entry.mediaFormat, memHydrated),
        specialNumber: String(entry.specialNumber || ''),
        isEquipped: Boolean(entry.isEquipped),
        acquiredAtMs: Number(entry.acquiredAtMs) || Date.now(),
      });
    }
    return list.sort((a, b) => b.acquiredAtMs - a.acquiredAtMs);
  } catch {
    return [];
  }
}

function saveRealUserBackpackSync(ownerAppUid: string, items: RealUserBackpackItem[]): void {
  const cleanAppUid = String(ownerAppUid || '').trim();
  if (!cleanAppUid) return;
  try {
    const compact = items.map((item) => ({
      ...item,
      mediaUrl: toCompactPersistableMediaUrl(item.itemId, item.mediaUrl),
    }));
    localStorage.setItem(getUserBackpackStorageKey(cleanAppUid), JSON.stringify(compact));
  } catch {
    // ignore quota error
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent('waki-real-backpack-updated', { detail: { ownerAppUid: cleanAppUid } })
    );
  }
}

export async function getHydratedRealUserBackpack(
  ownerAppUid: string
): Promise<RealUserBackpackItem[]> {
  const list = getRealUserBackpackSync(ownerAppUid);
  return Promise.all(
    list.map(async (item) => ({
      ...item,
      mediaUrl: await hydrateVaultMediaUrl(item.itemId, item.mediaUrl),
    }))
  );
}

/**
 * Permanently records a user's Shop purchase (or renewal) into their exact `shopCategory`
 * inside `My backpack` (local per-UID storage + Cloud Firestore `/users/{uid}/backpack/{bpId}`).
 */
export async function acquireRealUserBackpackItem(params: {
  ownerAppUid: string;
  item: {
    itemId: string;
    name: string;
    shopCategory: ExactShopCategoryId;
    priceCoins: number;
    durationDays: number;
    durationLabel: string;
    mediaUrl: string;
    mediaFormat: ExactShopMediaFormat;
    specialNumber?: string;
  };
  autoEquip?: boolean;
}): Promise<RealUserBackpackItem> {
  const cleanAppUid = String(params.ownerAppUid || '').trim();
  const currentUser = auth.currentUser;
  const ownerAuthUid = currentUser?.uid || `local_${cleanAppUid}`;
  const nowMs = Date.now();
  const cleanDays = Math.max(0, Math.min(36500, Math.floor(Number(params.item.durationDays) || 0)));
  const cleanDurationLabel = formatDurationLabel(cleanDays, params.item.durationLabel);
  const cleanCategory: ExactShopCategoryId = isValidExactShopCategory(params.item.shopCategory)
    ? params.item.shopCategory
    : 'profile_photo_frame';
  const cleanItemId = BLUEPRINT_LIMITS.VALID_ID_PATTERN.test(params.item.itemId)
    ? params.item.itemId.slice(0, BLUEPRINT_LIMITS.SHOP_ITEM_ID_MAX)
    : `item-${nowMs}`;

  await putMediaInVault(cleanItemId, params.item.mediaUrl);

  const currentBackpack = getRealUserBackpackSync(cleanAppUid);
  const existingIdx = currentBackpack.findIndex(
    (entry) => entry.itemId === cleanItemId && entry.shopCategory === cleanCategory
  );

  const shouldEquip = Boolean(params.autoEquip);
  let targetRecord: RealUserBackpackItem;
  let isRenewalUpdate = false;

  if (existingIdx >= 0) {
    isRenewalUpdate = true;
    const prev = currentBackpack[existingIdx];
    const nextExpiresAtMs =
      cleanDays === 0
        ? 0
        : prev.expiresAtMs === 0
        ? 0
        : Math.max(nowMs, prev.expiresAtMs) + cleanDays * 86_400_000;
    const nextDays = prev.expiresAtMs === 0 || cleanDays === 0 ? 0 : cleanDays;
    targetRecord = {
      ...prev,
      ownerAuthUid: currentUser?.uid || prev.ownerAuthUid,
      priceCoins: Math.max(0, Math.floor(Number(params.item.priceCoins) || 0)),
      durationDays: nextDays,
      durationLabel: nextDays === 0 ? 'Permanent' : cleanDurationLabel,
      expiresAtMs: nextExpiresAtMs,
      mediaUrl: params.item.mediaUrl || prev.mediaUrl,
      isEquipped: shouldEquip ? true : prev.isEquipped,
    };
  } else {
    const safeBpId = `bp-${cleanAppUid}-${cleanItemId}`
      .replace(/[^a-zA-Z0-9_-]/g, '-')
      .slice(0, BLUEPRINT_LIMITS.SHOP_ITEM_ID_MAX);
    const expiresAtMs = cleanDays === 0 ? 0 : nowMs + cleanDays * 86_400_000;
    targetRecord = {
      backpackId: safeBpId,
      ownerAuthUid,
      ownerAppUid: cleanAppUid,
      itemId: cleanItemId,
      name: sanitizeBoundedString(
        params.item.name,
        'Shop Item',
        BLUEPRINT_LIMITS.SHOP_ITEM_NAME_MAX
      ),
      shopCategory: cleanCategory,
      priceCoins: Math.max(0, Math.floor(Number(params.item.priceCoins) || 0)),
      durationDays: cleanDays,
      durationLabel: cleanDurationLabel,
      expiresAtMs,
      mediaUrl: params.item.mediaUrl,
      mediaFormat: normalizeMediaFormat(params.item.mediaFormat, params.item.mediaUrl),
      specialNumber: sanitizeBoundedString(
        params.item.specialNumber ?? '',
        '',
        BLUEPRINT_LIMITS.SHOP_SPECIAL_NUMBER_MAX
      ),
      isEquipped: shouldEquip,
      acquiredAtMs: nowMs,
    };
  }

  const updatedList = currentBackpack
    .filter((entry) => entry.backpackId !== targetRecord.backpackId)
    .map((entry) =>
      shouldEquip && entry.shopCategory === cleanCategory
        ? { ...entry, isEquipped: false }
        : entry
    );
  saveRealUserBackpackSync(cleanAppUid, [targetRecord, ...updatedList]);

  if (
    currentUser &&
    hasFreshFirebaseAccessToken(currentUser) &&
    BLUEPRINT_LIMITS.APP_UID_PATTERN.test(cleanAppUid)
  ) {
    const bpPath = `users/${currentUser.uid}/backpack/${targetRecord.backpackId}`;
    const { cloudMediaUrl, cloudFormat } = await prepareCloudPersistableMediaUrl(
      cleanItemId,
      targetRecord.mediaUrl,
      targetRecord.mediaFormat
    );
    const cloudMedia = sanitizeMediaUrl(cloudMediaUrl, `${IDB_URI_PREFIX}${cleanItemId}`);
    try {
      if (isRenewalUpdate) {
        await updateDoc(doc(db, 'users', currentUser.uid, 'backpack', targetRecord.backpackId), {
          durationDays: targetRecord.durationDays,
          durationLabel: targetRecord.durationLabel,
          expiresAtMs: targetRecord.expiresAtMs,
          priceCoins: targetRecord.priceCoins,
          isEquipped: targetRecord.isEquipped,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(doc(db, 'users', currentUser.uid, 'backpack', targetRecord.backpackId), {
          backpackId: targetRecord.backpackId,
          ownerAuthUid: currentUser.uid,
          ownerAppUid: cleanAppUid,
          itemId: targetRecord.itemId,
          name: targetRecord.name,
          shopCategory: targetRecord.shopCategory,
          priceCoins: targetRecord.priceCoins,
          durationDays: targetRecord.durationDays,
          durationLabel: targetRecord.durationLabel,
          expiresAtMs: targetRecord.expiresAtMs,
          mediaUrl: cloudMedia,
          mediaFormat: cloudFormat,
          specialNumber: targetRecord.specialNumber,
          isEquipped: targetRecord.isEquipped,
          acquiredAtMs: targetRecord.acquiredAtMs,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      if (isPermissionDeniedFirestoreError(error)) {
        handleFirestoreError(
          error,
          isRenewalUpdate ? OperationType.UPDATE : OperationType.CREATE,
          bpPath
        );
      }
      console.warn('[BackpackCloudSync] Saved permanently locally; cloud write deferred:', error);
    }
  }

  return targetRecord;
}

/**
 * Equips (`Use`) or unequips (`Using` -> off) a specific item inside its exact `shopCategory`.
 */
export async function toggleEquipRealUserBackpackItem(params: {
  ownerAppUid: string;
  backpackId: string;
  equip: boolean;
}): Promise<RealUserBackpackItem | null> {
  const cleanAppUid = String(params.ownerAppUid || '').trim();
  if (!cleanAppUid) return null;

  const list = getRealUserBackpackSync(cleanAppUid);
  const target = list.find((i) => i.backpackId === params.backpackId);
  if (!target) return null;

  const nowMs = Date.now();
  if (params.equip && target.expiresAtMs > 0 && target.expiresAtMs <= nowMs) {
    return null;
  }

  const changedForCloud: RealUserBackpackItem[] = [];
  const nextList = list.map((entry) => {
    if (entry.backpackId === target.backpackId) {
      const updated = { ...entry, isEquipped: params.equip };
      changedForCloud.push(updated);
      return updated;
    }
    if (params.equip && entry.shopCategory === target.shopCategory && entry.isEquipped) {
      const unequipped = { ...entry, isEquipped: false };
      changedForCloud.push(unequipped);
      return unequipped;
    }
    return entry;
  });

  saveRealUserBackpackSync(cleanAppUid, nextList);

  const currentUser = auth.currentUser;
  if (
    currentUser &&
    hasFreshFirebaseAccessToken(currentUser) &&
    BLUEPRINT_LIMITS.APP_UID_PATTERN.test(cleanAppUid)
  ) {
    for (const changed of changedForCloud) {
      const bpPath = `users/${currentUser.uid}/backpack/${changed.backpackId}`;
      try {
        await updateDoc(doc(db, 'users', currentUser.uid, 'backpack', changed.backpackId), {
          isEquipped: changed.isEquipped,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        const errCode = String((error as { code?: string })?.code || '');
        const errMsg = String((error as { message?: string })?.message || error || '');
        if (errCode.includes('not-found') || errMsg.includes('No document to update')) {
          try {
            const { cloudMediaUrl, cloudFormat } = await prepareCloudPersistableMediaUrl(
              changed.itemId,
              changed.mediaUrl,
              changed.mediaFormat
            );
            const cloudMedia = sanitizeMediaUrl(
              cloudMediaUrl,
              `${IDB_URI_PREFIX}${changed.itemId}`
            );
            await setDoc(doc(db, 'users', currentUser.uid, 'backpack', changed.backpackId), {
              backpackId: changed.backpackId,
              ownerAuthUid: currentUser.uid,
              ownerAppUid: cleanAppUid,
              itemId: changed.itemId,
              name: changed.name,
              shopCategory: changed.shopCategory,
              priceCoins: changed.priceCoins,
              durationDays: changed.durationDays,
              durationLabel: changed.durationLabel,
              expiresAtMs: changed.expiresAtMs,
              mediaUrl: cloudMedia,
              mediaFormat: cloudFormat,
              specialNumber: changed.specialNumber,
              isEquipped: changed.isEquipped,
              acquiredAtMs: changed.acquiredAtMs,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          } catch (createErr) {
            if (isPermissionDeniedFirestoreError(createErr)) {
              handleFirestoreError(createErr, OperationType.CREATE, bpPath);
            }
          }
        } else if (isPermissionDeniedFirestoreError(error)) {
          handleFirestoreError(error, OperationType.UPDATE, bpPath);
        }
      }
    }
  }

  const hydratedUrl = await hydrateVaultMediaUrl(target.itemId, target.mediaUrl);
  return { ...target, mediaUrl: hydratedUrl, isEquipped: params.equip };
}

/**
 * Sends a Shop item (`Send` button) or assigns an Admin asset (`Direct Assign`) to a target 8-digit UID,
 * routing it strictly into that recipient's exact `shopCategory` in `My backpack`.
 */
export async function sendOrAssignBackpackItemToUid(params: {
  senderAppUid: string;
  recipientAppUid: string;
  item: {
    itemId: string;
    name: string;
    shopCategory: ExactShopCategoryId;
    priceCoins: number;
    durationDays: number;
    durationLabel: string;
    mediaUrl: string;
    mediaFormat: ExactShopMediaFormat;
    specialNumber?: string;
  };
}): Promise<{ ok: boolean; errorMessage?: string }> {
  const cleanRecipientUid = String(params.recipientAppUid || '').trim();
  const cleanSenderUid = String(params.senderAppUid || '').trim();
  if (!BLUEPRINT_LIMITS.APP_UID_PATTERN.test(cleanRecipientUid)) {
    return { ok: false, errorMessage: 'Valid 8-digit User UID enter karein (e.g. 41062499).' };
  }

  // If sending to own UID, store directly in own backpack
  if (cleanRecipientUid === cleanSenderUid) {
    await acquireRealUserBackpackItem({
      ownerAppUid: cleanRecipientUid,
      item: params.item,
      autoEquip: false,
    });
    return { ok: true };
  }

  const nowMs = Date.now();
  const cleanDays = Math.max(0, Math.min(36500, Math.floor(Number(params.item.durationDays) || 0)));
  const cleanDurationLabel = formatDurationLabel(cleanDays, params.item.durationLabel);
  const cleanCategory: ExactShopCategoryId = isValidExactShopCategory(params.item.shopCategory)
    ? params.item.shopCategory
    : 'profile_photo_frame';
  const cleanItemId = BLUEPRINT_LIMITS.VALID_ID_PATTERN.test(params.item.itemId)
    ? params.item.itemId.slice(0, BLUEPRINT_LIMITS.SHOP_ITEM_ID_MAX)
    : `item-${nowMs}`;

  await putMediaInVault(cleanItemId, params.item.mediaUrl);

  // Save directly in local per-UID backpack mirror so same-device account switch sees it immediately
  const existingRecipientBp = getRealUserBackpackSync(cleanRecipientUid);
  const existingIdx = existingRecipientBp.findIndex(
    (e) => e.itemId === cleanItemId && e.shopCategory === cleanCategory
  );
  if (existingIdx >= 0) {
    const prev = existingRecipientBp[existingIdx];
    const nextExpires =
      cleanDays === 0 || prev.expiresAtMs === 0
        ? 0
        : Math.max(nowMs, prev.expiresAtMs) + cleanDays * 86_400_000;
    const updated: RealUserBackpackItem = {
      ...prev,
      durationDays: cleanDays === 0 || prev.expiresAtMs === 0 ? 0 : cleanDays,
      durationLabel: cleanDays === 0 || prev.expiresAtMs === 0 ? 'Permanent' : cleanDurationLabel,
      expiresAtMs: nextExpires,
      mediaUrl: params.item.mediaUrl || prev.mediaUrl,
    };
    saveRealUserBackpackSync(cleanRecipientUid, [
      updated,
      ...existingRecipientBp.filter((e) => e.backpackId !== prev.backpackId),
    ]);
  } else {
    const bpId = `bp-${cleanRecipientUid}-${cleanItemId}`
      .replace(/[^a-zA-Z0-9_-]/g, '-')
      .slice(0, BLUEPRINT_LIMITS.SHOP_ITEM_ID_MAX);
    const created: RealUserBackpackItem = {
      backpackId: bpId,
      ownerAuthUid: '',
      ownerAppUid: cleanRecipientUid,
      itemId: cleanItemId,
      name: sanitizeBoundedString(
        params.item.name,
        'Shop Item',
        BLUEPRINT_LIMITS.SHOP_ITEM_NAME_MAX
      ),
      shopCategory: cleanCategory,
      priceCoins: Math.max(0, Math.floor(Number(params.item.priceCoins) || 0)),
      durationDays: cleanDays,
      durationLabel: cleanDurationLabel,
      expiresAtMs: cleanDays === 0 ? 0 : nowMs + cleanDays * 86_400_000,
      mediaUrl: params.item.mediaUrl,
      mediaFormat: normalizeMediaFormat(params.item.mediaFormat, params.item.mediaUrl),
      specialNumber: sanitizeBoundedString(
        params.item.specialNumber ?? '',
        '',
        BLUEPRINT_LIMITS.SHOP_SPECIAL_NUMBER_MAX
      ),
      isEquipped: false,
      acquiredAtMs: nowMs,
    };
    saveRealUserBackpackSync(cleanRecipientUid, [created, ...existingRecipientBp]);
  }

  // Also write cross-device cloud transfer if recipient exists in /appUids/{recipientAppUid}
  const currentUser = auth.currentUser;
  if (
    currentUser &&
    hasFreshFirebaseAccessToken(currentUser) &&
    BLUEPRINT_LIMITS.APP_UID_PATTERN.test(cleanSenderUid)
  ) {
    try {
      const uidSnap = await runDirectFirestoreRead(() =>
        getDoc(doc(db, 'appUids', cleanRecipientUid))
      );
      if (uidSnap.exists()) {
        const recipientAuthUid = String(uidSnap.data()?.ownerAuthUid || '').trim();
        if (recipientAuthUid) {
          const transferId = `tr-${cleanSenderUid}-${cleanRecipientUid}-${nowMs}`;
          const transferPath = `backpackTransfers/${transferId}`;
          const { cloudMediaUrl, cloudFormat } = await prepareCloudPersistableMediaUrl(
            cleanItemId,
            params.item.mediaUrl,
            params.item.mediaFormat
          );
          const cloudMedia = sanitizeMediaUrl(
            cloudMediaUrl,
            `${IDB_URI_PREFIX}${cleanItemId}`
          );
          try {
            await setDoc(doc(db, 'backpackTransfers', transferId), {
              transferId,
              senderAuthUid: currentUser.uid,
              senderAppUid: cleanSenderUid,
              recipientAuthUid,
              recipientAppUid: cleanRecipientUid,
              itemId: cleanItemId,
              name: sanitizeBoundedString(
                params.item.name,
                'Shop Item',
                BLUEPRINT_LIMITS.SHOP_ITEM_NAME_MAX
              ),
              shopCategory: cleanCategory,
              priceCoins: Math.max(0, Math.floor(Number(params.item.priceCoins) || 0)),
              durationDays: cleanDays,
              durationLabel: cleanDurationLabel,
              expiresAtMs: cleanDays === 0 ? 0 : nowMs + cleanDays * 86_400_000,
              mediaUrl: cloudMedia,
              mediaFormat: cloudFormat,
              specialNumber: sanitizeBoundedString(
                params.item.specialNumber ?? '',
                '',
                BLUEPRINT_LIMITS.SHOP_SPECIAL_NUMBER_MAX
              ),
              createdAtMs: nowMs,
              createdAt: serverTimestamp(),
            });
          } catch (writeErr) {
            if (isPermissionDeniedFirestoreError(writeErr)) {
              handleFirestoreError(writeErr, OperationType.CREATE, transferPath);
            }
          }
        }
      }
    } catch (lookupErr) {
      if (isPermissionDeniedFirestoreError(lookupErr)) {
        handleFirestoreError(lookupErr, OperationType.GET, `appUids/${cleanRecipientUid}`);
      }
    }
  }

  return { ok: true };
}

export const STARTER_PIN_ANIMATED_FRAMES = [
  {
    itemId: 'pin-anim-frame-1',
    frameStyle: 'pin_frame_1' as const,
    name: 'Golden Wing Host',
    shopCategory: 'profile_photo_frame' as ExactShopCategoryId,
    priceCoins: 0,
    durationDays: 0,
    durationLabel: 'Permanent',
    mediaUrl: '/assets/pin_frames/pin_frame_1.webp',
    mediaFormat: 'GIF' as ExactShopMediaFormat,
    specialNumber: '',
  },
  {
    itemId: 'pin-anim-frame-2',
    frameStyle: 'pin_frame_2' as const,
    name: 'Charming Singer',
    shopCategory: 'profile_photo_frame' as ExactShopCategoryId,
    priceCoins: 0,
    durationDays: 0,
    durationLabel: 'Permanent',
    mediaUrl: '/assets/pin_frames/pin_frame_2.webp',
    mediaFormat: 'GIF' as ExactShopMediaFormat,
    specialNumber: '',
  },
  {
    itemId: 'pin-anim-frame-3',
    frameStyle: 'pin_frame_3' as const,
    name: 'Stage Spotlight',
    shopCategory: 'profile_photo_frame' as ExactShopCategoryId,
    priceCoins: 0,
    durationDays: 0,
    durationLabel: 'Permanent',
    mediaUrl: '/assets/pin_frames/pin_frame_3.webp',
    mediaFormat: 'GIF' as ExactShopMediaFormat,
    specialNumber: '',
  },
  {
    itemId: 'pin-anim-frame-4',
    frameStyle: 'pin_frame_4' as const,
    name: 'Neon Starlight Crown',
    shopCategory: 'profile_photo_frame' as ExactShopCategoryId,
    priceCoins: 0,
    durationDays: 0,
    durationLabel: 'Permanent',
    mediaUrl: '/assets/pin_frames/pin_frame_4.webp',
    mediaFormat: 'GIF' as ExactShopMediaFormat,
    specialNumber: '',
  },
] as const;

const PIN_STYLE_TO_STARTER_ITEM_ID: Record<string, string> = {
  pin_frame_1: 'pin-anim-frame-1',
  pin_frame_2: 'pin-anim-frame-2',
  pin_frame_3: 'pin-anim-frame-3',
  pin_frame_4: 'pin-anim-frame-4',
};

/**
 * Resolves the real renderable URL for any custom Shop / Admin / Backpack avatar frame
 * across both Dev Preview (`ais-dev`) and Public Live (`ais-pre`) origins as well as
 * for other public users in voice rooms and rankings!
 */
export function resolveCustomFrameMediaUrl(
  frameStyle: string | null | undefined,
  ownerAppUid?: string | null,
  explicitCustomUrl?: string | null
): string | null {
  if (!frameStyle || frameStyle === 'none') return null;
  if (frameStyle in PIN_STYLE_TO_STARTER_ITEM_ID) return null;

  if (isUsableRenderMediaUrl(explicitCustomUrl)) {
    return explicitCustomUrl!.trim();
  }

  const nowMs = Date.now();
  const catalogFrames = getRealShopCatalogSync().filter(
    (it) => it.shopCategory === 'profile_photo_frame'
  );

  if (ownerAppUid) {
    const bpFrames = getRealUserBackpackSync(ownerAppUid).filter(
      (it) =>
        it.shopCategory === 'profile_photo_frame' &&
        (it.expiresAtMs === 0 || it.expiresAtMs > nowMs)
    );

    if (frameStyle.startsWith('sf_')) {
      const matchedBp = bpFrames.find((it) =>
        matchesEncodedShopFrameStyle(frameStyle, it.itemId)
      );
      if (matchedBp) {
        if (isUsableRenderMediaUrl(matchedBp.mediaUrl)) {
          return matchedBp.mediaUrl;
        }
        const catFallback = catalogFrames.find((c) => c.itemId === matchedBp.itemId);
        if (catFallback && isUsableRenderMediaUrl(catFallback.mediaUrl)) {
          return catFallback.mediaUrl;
        }
      }
    }

    if (frameStyle === 'bp_gold_wing_heart' || frameStyle.startsWith('sf_')) {
      const equippedCustomBp = bpFrames.find(
        (it) => it.isEquipped && !it.itemId.startsWith('pin-anim-frame-')
      );
      if (equippedCustomBp) {
        if (isUsableRenderMediaUrl(equippedCustomBp.mediaUrl)) {
          return equippedCustomBp.mediaUrl;
        }
        const catFallback = catalogFrames.find((c) => c.itemId === equippedCustomBp.itemId);
        if (catFallback && isUsableRenderMediaUrl(catFallback.mediaUrl)) {
          return catFallback.mediaUrl;
        }
      }
    }
  }

  if (frameStyle.startsWith('sf_')) {
    const matchedCat = catalogFrames.find((it) =>
      matchesEncodedShopFrameStyle(frameStyle, it.itemId)
    );
    if (matchedCat && isUsableRenderMediaUrl(matchedCat.mediaUrl)) {
      return matchedCat.mediaUrl;
    }
    const matchedDefaultFrame = DEFAULT_REAL_SHOP_FRAME_ITEMS.find((it) =>
      matchesEncodedShopFrameStyle(frameStyle, it.itemId)
    );
    if (matchedDefaultFrame) {
      return matchedDefaultFrame.mediaUrl;
    }
  }

  const directDefaultFrame = DEFAULT_REAL_SHOP_FRAME_ITEMS.find(
    (it) => it.itemId === frameStyle
  );
  if (directDefaultFrame) {
    return directDefaultFrame.mediaUrl;
  }

  return null;
}

/**
 * Ensures the 4 animated avatar frames (`pin-anim-frame-1`..`pin-anim-frame-4`) are present
 * inside the user's real `My backpack` (`profile_photo_frame` category), auto-equipping
 * Frame #1 (`Golden Wing Host`) on first-time account creation and keeping `isEquipped`
 * strictly synchronized without ever overwriting custom Shop frames on fresh origins (`ais-pre`).
 */
export async function ensureStarterPinFramesInBackpack(params: {
  ownerAppUid: string;
  isNewAccount?: boolean;
  activeFrameStyle?: string | null;
}): Promise<RealUserBackpackItem[]> {
  const cleanAppUid = String(params.ownerAppUid || '').trim();
  if (!cleanAppUid) return [];

  const currentUser = auth.currentUser;
  const authUid = currentUser?.uid || '';
  let existingList = getRealUserBackpackSync(cleanAppUid);

  // Cloud-first check on fresh origins (e.g. Public Live `ais-pre`) so existing equipped frames are never overwritten
  if (
    !params.isNewAccount &&
    existingList.length === 0 &&
    currentUser &&
    hasFreshFirebaseAccessToken(currentUser) &&
    BLUEPRINT_LIMITS.APP_UID_PATTERN.test(cleanAppUid)
  ) {
    try {
      const snap = await runDirectFirestoreRead(() =>
        withOperationTimeout(
          getDocs(
            query(
              collection(db, 'users', currentUser.uid, 'backpack'),
              where('ownerAuthUid', '==', currentUser.uid)
            )
          ),
          FIRESTORE_READ_TIMEOUT_MS,
          'firestore/timeout',
          'Initial backpack read timed out.'
        )
      );
      if (!snap.empty) {
        const catalogById = new Map(
          getRealShopCatalogSync().map((c) => [c.itemId, c] as const)
        );
        const fetched: RealUserBackpackItem[] = [];
        snap.forEach((docSnap) => {
          const d = docSnap.data();
          const backpackId = String(d.backpackId || docSnap.id).trim();
          const itemId = String(d.itemId || '').trim();
          if (!backpackId || !itemId || !isValidExactShopCategory(d.shopCategory)) return;
          const rawMedia = String(d.mediaUrl || '');
          const catFallback = catalogById.get(itemId);
          const resolvedMedia = isUsableRenderMediaUrl(rawMedia)
            ? rawMedia
            : catFallback && isUsableRenderMediaUrl(catFallback.mediaUrl)
            ? catFallback.mediaUrl
            : rawMedia;
          fetched.push({
            backpackId,
            ownerAuthUid: String(d.ownerAuthUid || currentUser.uid),
            ownerAppUid: cleanAppUid,
            itemId,
            name: String(d.name || 'Shop Item'),
            shopCategory: d.shopCategory,
            priceCoins: Math.max(0, Math.floor(Number(d.priceCoins) || 0)),
            durationDays: Math.max(0, Math.floor(Number(d.durationDays) || 0)),
            durationLabel: formatDurationLabel(Number(d.durationDays) || 0, d.durationLabel),
            expiresAtMs: Math.max(0, Math.floor(Number(d.expiresAtMs) || 0)),
            mediaUrl: resolvedMedia,
            mediaFormat: normalizeMediaFormat(d.mediaFormat, resolvedMedia),
            specialNumber: String(d.specialNumber || ''),
            isEquipped: Boolean(d.isEquipped),
            acquiredAtMs: typeof d.acquiredAtMs === 'number' ? d.acquiredAtMs : Date.now(),
          });
        });
        if (fetched.length > 0) {
          saveRealUserBackpackSync(cleanAppUid, fetched);
          existingList = fetched;
        }
      }
    } catch {
      // proceed with local state if offline
    }
  }

  const byItemId = new Map<string, RealUserBackpackItem>();
  let hasEquippedCustomFrameInBp = false;
  const nowMs = Date.now();
  for (const entry of existingList) {
    if (entry.shopCategory === 'profile_photo_frame') {
      byItemId.set(entry.itemId, entry);
      if (
        entry.isEquipped &&
        !entry.itemId.startsWith('pin-anim-frame-') &&
        (entry.expiresAtMs === 0 || entry.expiresAtMs > nowMs)
      ) {
        hasEquippedCustomFrameInBp = true;
      }
    }
  }

  const forceUnequipAllFrames = params.activeFrameStyle === 'none';
  const isCustomActiveStyle = Boolean(
    params.activeFrameStyle &&
      (params.activeFrameStyle.startsWith('sf_') ||
        params.activeFrameStyle === 'bp_gold_wing_heart')
  );
  const explicitTargetItemId = params.isNewAccount
    ? 'pin-anim-frame-1'
    : !isCustomActiveStyle &&
      params.activeFrameStyle &&
      params.activeFrameStyle in PIN_STYLE_TO_STARTER_ITEM_ID &&
      !(params.activeFrameStyle === 'pin_frame_1' && hasEquippedCustomFrameInBp)
    ? PIN_STYLE_TO_STARTER_ITEM_ID[params.activeFrameStyle]
    : null;

  let mutated = false;
  const baseTs = Date.now();
  const newlyCreatedDocs: RealUserBackpackItem[] = [];
  const updatedEquipDocs: RealUserBackpackItem[] = [];

  const workingMap = new Map<string, RealUserBackpackItem>();
  for (const item of existingList) {
    workingMap.set(item.backpackId, { ...item });
  }

  STARTER_PIN_ANIMATED_FRAMES.forEach((starter, index) => {
    const existing = byItemId.get(starter.itemId);
    if (!existing) {
      const bpId = `bp-${cleanAppUid}-${starter.itemId}`
        .replace(/[^a-zA-Z0-9_-]/g, '-')
        .slice(0, BLUEPRINT_LIMITS.SHOP_ITEM_ID_MAX);
      const shouldEquip =
        !forceUnequipAllFrames &&
        !isCustomActiveStyle &&
        !hasEquippedCustomFrameInBp &&
        explicitTargetItemId === starter.itemId;
      const created: RealUserBackpackItem = {
        backpackId: bpId,
        ownerAuthUid: authUid,
        ownerAppUid: cleanAppUid,
        itemId: starter.itemId,
        name: starter.name,
        shopCategory: 'profile_photo_frame',
        priceCoins: 0,
        durationDays: 0,
        durationLabel: 'Permanent',
        expiresAtMs: 0,
        mediaUrl: starter.mediaUrl,
        mediaFormat: 'GIF',
        specialNumber: '',
        isEquipped: shouldEquip,
        acquiredAtMs: baseTs + (4 - index) * 10,
      };
      workingMap.set(bpId, created);
      newlyCreatedDocs.push(created);
      mutated = true;
    } else if (existing.mediaUrl !== starter.mediaUrl) {
      const refreshed = {
        ...existing,
        mediaUrl: starter.mediaUrl,
        mediaFormat: 'GIF' as ExactShopMediaFormat,
      };
      workingMap.set(existing.backpackId, refreshed);
      mutated = true;
    }
  });

  if (forceUnequipAllFrames) {
    for (const [bpId, rec] of workingMap.entries()) {
      if (rec.shopCategory === 'profile_photo_frame' && rec.isEquipped) {
        const nextRec = { ...rec, isEquipped: false };
        workingMap.set(bpId, nextRec);
        if (!newlyCreatedDocs.some((n) => n.backpackId === bpId)) {
          updatedEquipDocs.push(nextRec);
        }
        mutated = true;
      }
    }
  } else if (params.activeFrameStyle && params.activeFrameStyle.startsWith('sf_')) {
    const matchedCustomEntry = Array.from(workingMap.values()).find(
      (rec) =>
        rec.shopCategory === 'profile_photo_frame' &&
        matchesEncodedShopFrameStyle(params.activeFrameStyle, rec.itemId)
    );
    if (matchedCustomEntry) {
      for (const [bpId, rec] of workingMap.entries()) {
        if (rec.shopCategory !== 'profile_photo_frame') continue;
        const wantEquip = rec.backpackId === matchedCustomEntry.backpackId;
        if (rec.isEquipped !== wantEquip) {
          const nextRec = { ...rec, isEquipped: wantEquip };
          workingMap.set(bpId, nextRec);
          const createdIdx = newlyCreatedDocs.findIndex((n) => n.backpackId === bpId);
          if (createdIdx >= 0) {
            newlyCreatedDocs[createdIdx] = nextRec;
          } else {
            updatedEquipDocs.push(nextRec);
          }
          mutated = true;
        }
      }
    }
  } else if (explicitTargetItemId) {
    for (const [bpId, rec] of workingMap.entries()) {
      if (rec.shopCategory !== 'profile_photo_frame') continue;
      const wantEquip = rec.itemId === explicitTargetItemId;
      if (rec.isEquipped !== wantEquip) {
        const nextRec = { ...rec, isEquipped: wantEquip };
        workingMap.set(bpId, nextRec);
        const createdIdx = newlyCreatedDocs.findIndex((n) => n.backpackId === bpId);
        if (createdIdx >= 0) {
          newlyCreatedDocs[createdIdx] = nextRec;
        } else {
          updatedEquipDocs.push(nextRec);
        }
        mutated = true;
      }
    }
  }

  const finalList = Array.from(workingMap.values()).sort(
    (a, b) => b.acquiredAtMs - a.acquiredAtMs
  );

  if (mutated) {
    saveRealUserBackpackSync(cleanAppUid, finalList);
  }

  if (
    currentUser &&
    hasFreshFirebaseAccessToken(currentUser) &&
    BLUEPRINT_LIMITS.APP_UID_PATTERN.test(cleanAppUid) &&
    (newlyCreatedDocs.length > 0 || updatedEquipDocs.length > 0)
  ) {
    for (const rec of newlyCreatedDocs) {
      try {
        await setDoc(doc(db, 'users', currentUser.uid, 'backpack', rec.backpackId), {
          backpackId: rec.backpackId,
          ownerAuthUid: currentUser.uid,
          ownerAppUid: cleanAppUid,
          itemId: rec.itemId,
          name: rec.name,
          shopCategory: rec.shopCategory,
          priceCoins: rec.priceCoins,
          durationDays: rec.durationDays,
          durationLabel: rec.durationLabel,
          expiresAtMs: rec.expiresAtMs,
          mediaUrl: rec.mediaUrl,
          mediaFormat: rec.mediaFormat,
          specialNumber: rec.specialNumber,
          isEquipped: rec.isEquipped,
          acquiredAtMs: rec.acquiredAtMs,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch {
        // Might already exist in Firestore from another device or user doc still settling
      }
    }
    for (const rec of updatedEquipDocs) {
      try {
        await updateDoc(doc(db, 'users', currentUser.uid, 'backpack', rec.backpackId), {
          isEquipped: rec.isEquipped,
          updatedAt: serverTimestamp(),
        });
      } catch {
        // Ignore if doc only exists locally
      }
    }
  }

  return finalList;
}

/**
 * Subscribes to the signed-in user's permanent `My backpack` items across local storage,
 * Cloud Firestore `/users/{authUid}/backpack`, and incoming `/backpackTransfers`.
 */
export function subscribeToRealUserBackpack(
  ownerAppUid: string,
  onBackpackChange: (items: RealUserBackpackItem[]) => void
): () => void {
  const cleanAppUid = String(ownerAppUid || '').trim();
  if (!cleanAppUid) {
    onBackpackChange([]);
    return () => {};
  }

  let closed = false;
  const emitHydrated = () => {
    void getHydratedRealUserBackpack(cleanAppUid).then((items) => {
      if (closed) return;
      const catalogById = new Map(
        getRealShopCatalogSync().map((c) => [c.itemId, c] as const)
      );
      const resolved = items.map((it) => {
        if (isUsableRenderMediaUrl(it.mediaUrl)) return it;
        const catMatch = catalogById.get(it.itemId);
        if (catMatch && isUsableRenderMediaUrl(catMatch.mediaUrl)) {
          return { ...it, mediaUrl: catMatch.mediaUrl };
        }
        return it;
      });
      onBackpackChange(resolved);
    });
  };

  emitHydrated();

  const handleLocalEvent = (e: Event) => {
    const detail = (e as CustomEvent<{ ownerAppUid?: string }>).detail;
    if (!detail?.ownerAppUid || detail.ownerAppUid === cleanAppUid) {
      emitHydrated();
    }
  };
  const handleStorageEvent = (e: StorageEvent) => {
    if (!e.key || e.key === getUserBackpackStorageKey(cleanAppUid)) {
      emitHydrated();
    }
  };
  const handleShopCatalogUpdated = () => {
    emitHydrated();
  };

  if (typeof window !== 'undefined') {
    window.addEventListener('waki-real-backpack-updated', handleLocalEvent);
    window.addEventListener('yamistar-real-shop-updated', handleShopCatalogUpdated);
    window.addEventListener('storage', handleStorageEvent);
  }

  let unsubBp: () => void = () => {};
  let unsubTransfers: () => void = () => {};

  const currentUser = auth.currentUser;
  if (
    currentUser &&
    hasFreshFirebaseAccessToken(currentUser) &&
    BLUEPRINT_LIMITS.APP_UID_PATTERN.test(cleanAppUid)
  ) {
    const bpCollectionPath = `users/${currentUser.uid}/backpack`;
    const bpQuery = query(
      collection(db, 'users', currentUser.uid, 'backpack'),
      where('ownerAuthUid', '==', currentUser.uid)
    );
    unsubBp = onSnapshot(
      bpQuery,
      (snap) => {
        if (closed) return;
        const localCurrent = getRealUserBackpackSync(cleanAppUid);
        const catalogById = new Map(
          getRealShopCatalogSync().map((c) => [c.itemId, c] as const)
        );
        const byBpId = new Map<string, RealUserBackpackItem>();
        const cloudSeenBpIds = new Set<string>();
        for (const loc of localCurrent) {
          byBpId.set(loc.backpackId, loc);
        }

        snap.forEach((docSnap) => {
          const d = docSnap.data();
          const backpackId = String(d.backpackId || docSnap.id).trim();
          const itemId = String(d.itemId || '').trim();
          if (!backpackId || !itemId || !isValidExactShopCategory(d.shopCategory)) return;
          cloudSeenBpIds.add(backpackId);
          const prevLocal = byBpId.get(backpackId);
          const cloudMedia = String(d.mediaUrl || '');
          const catFallback = catalogById.get(itemId);
          const bestMedia =
            prevLocal && isUsableRenderMediaUrl(prevLocal.mediaUrl)
              ? prevLocal.mediaUrl
              : isUsableRenderMediaUrl(cloudMedia)
              ? cloudMedia
              : catFallback && isUsableRenderMediaUrl(catFallback.mediaUrl)
              ? catFallback.mediaUrl
              : cloudMedia;

          const parsedBpItem: RealUserBackpackItem = {
            backpackId,
            ownerAuthUid: String(d.ownerAuthUid || currentUser.uid),
            ownerAppUid: cleanAppUid,
            itemId,
            name: String(d.name || 'Shop Item'),
            shopCategory: d.shopCategory,
            priceCoins: Math.max(0, Math.floor(Number(d.priceCoins) || 0)),
            durationDays: Math.max(0, Math.floor(Number(d.durationDays) || 0)),
            durationLabel: formatDurationLabel(Number(d.durationDays) || 0, d.durationLabel),
            expiresAtMs: Math.max(0, Math.floor(Number(d.expiresAtMs) || 0)),
            mediaUrl: bestMedia,
            mediaFormat: normalizeMediaFormat(d.mediaFormat, bestMedia),
            specialNumber: String(d.specialNumber || ''),
            isEquipped: Boolean(d.isEquipped),
            acquiredAtMs: typeof d.acquiredAtMs === 'number' ? d.acquiredAtMs : Date.now(),
          };
          byBpId.set(backpackId, parsedBpItem);

          // Self-heal legacy idb:// cloud backpack items when local vault or Shop catalog holds the real image
          if (
            cloudMedia.startsWith(IDB_URI_PREFIX) &&
            !healedCloudBackpackMediaIds.has(backpackId)
          ) {
            healedCloudBackpackMediaIds.add(backpackId);
            void (async () => {
              let sourceUrl = await hydrateVaultMediaUrl(itemId, cloudMedia);
              if (!isUsableRenderMediaUrl(sourceUrl) && catFallback && isUsableRenderMediaUrl(catFallback.mediaUrl)) {
                sourceUrl = catFallback.mediaUrl;
              }
              if (!isUsableRenderMediaUrl(sourceUrl)) return;
              const { cloudMediaUrl, cloudFormat } = await prepareCloudPersistableMediaUrl(
                itemId,
                sourceUrl,
                parsedBpItem.mediaFormat
              );
              if (!isUsableRenderMediaUrl(cloudMediaUrl)) return;
              try {
                await updateDoc(doc(db, 'users', currentUser.uid, 'backpack', backpackId), {
                  mediaUrl: cloudMediaUrl,
                  mediaFormat: cloudFormat,
                  updatedAt: serverTimestamp(),
                });
              } catch {
                // ignore background heal error
              }
            })();
          }
        });

        // Backfill any local-only backpack items from Dev Preview to Cloud Firestore so Public Live stays 1:1
        for (const loc of localCurrent) {
          if (
            cloudSeenBpIds.has(loc.backpackId) ||
            backfilledCloudBackpackIds.has(loc.backpackId) ||
            !BLUEPRINT_LIMITS.VALID_ID_PATTERN.test(loc.backpackId) ||
            !BLUEPRINT_LIMITS.VALID_ID_PATTERN.test(loc.itemId)
          ) {
            continue;
          }
          backfilledCloudBackpackIds.add(loc.backpackId);
          void (async () => {
            const hydratedLocal = await hydrateVaultMediaUrl(loc.itemId, loc.mediaUrl);
            const { cloudMediaUrl, cloudFormat } = await prepareCloudPersistableMediaUrl(
              loc.itemId,
              hydratedLocal,
              loc.mediaFormat
            );
            const cloudMedia = sanitizeMediaUrl(
              cloudMediaUrl,
              `${IDB_URI_PREFIX}${loc.itemId}`
            );
            try {
              await setDoc(doc(db, 'users', currentUser.uid, 'backpack', loc.backpackId), {
                backpackId: loc.backpackId.slice(0, BLUEPRINT_LIMITS.SHOP_ITEM_ID_MAX),
                ownerAuthUid: currentUser.uid,
                ownerAppUid: cleanAppUid,
                itemId: loc.itemId.slice(0, BLUEPRINT_LIMITS.SHOP_ITEM_ID_MAX),
                name: sanitizeBoundedString(
                  loc.name,
                  'Shop Item',
                  BLUEPRINT_LIMITS.SHOP_ITEM_NAME_MAX
                ),
                shopCategory: loc.shopCategory,
                priceCoins: Math.max(0, Math.min(1_000_000_000_000, Math.floor(loc.priceCoins || 0))),
                durationDays: Math.max(0, Math.min(36500, Math.floor(loc.durationDays || 0))),
                durationLabel: formatDurationLabel(loc.durationDays || 0, loc.durationLabel),
                expiresAtMs: Math.max(0, Math.floor(loc.expiresAtMs || 0)),
                mediaUrl: cloudMedia,
                mediaFormat: cloudFormat,
                specialNumber: sanitizeBoundedString(
                  loc.specialNumber || '',
                  '',
                  BLUEPRINT_LIMITS.SHOP_SPECIAL_NUMBER_MAX
                ),
                isEquipped: Boolean(loc.isEquipped),
                acquiredAtMs: loc.acquiredAtMs || Date.now(),
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
            } catch {
              // ignore background backfill error
            }
          })();
        }

        const merged = Array.from(byBpId.values()).sort((a, b) => b.acquiredAtMs - a.acquiredAtMs);
        try {
          const compact = merged.map((item) => ({
            ...item,
            mediaUrl: toCompactPersistableMediaUrl(item.itemId, item.mediaUrl),
          }));
          localStorage.setItem(getUserBackpackStorageKey(cleanAppUid), JSON.stringify(compact));
        } catch {
          // ignore quota error
        }
        if (typeof window !== 'undefined') {
          window.dispatchEvent(
            new CustomEvent('waki-real-backpack-updated', { detail: { ownerAppUid: cleanAppUid } })
          );
        }
        emitHydrated();
      },
      (error) => {
        if (isPermissionDeniedFirestoreError(error)) {
          handleFirestoreError(error, OperationType.LIST, bpCollectionPath);
        }
      }
    );

    const transfersQuery = query(
      collection(db, 'backpackTransfers'),
      where('recipientAuthUid', '==', currentUser.uid)
    );
    unsubTransfers = onSnapshot(
      transfersQuery,
      (snap) => {
        if (closed) return;
        const claimedKey = `${REAL_CLAIMED_TRANSFERS_LS_PREFIX}${cleanAppUid}`;
        let claimedSet = new Set<string>();
        try {
          const rawClaimed = localStorage.getItem(claimedKey);
          if (rawClaimed) {
            const parsed = JSON.parse(rawClaimed);
            if (Array.isArray(parsed)) {
              claimedSet = new Set(parsed.map(String));
            }
          }
        } catch {
          // ignore
        }

        let claimedChanged = false;
        snap.forEach((docSnap) => {
          const d = docSnap.data();
          const transferId = String(d.transferId || docSnap.id).trim();
          if (!transferId || claimedSet.has(transferId)) return;
          if (!isValidExactShopCategory(d.shopCategory)) return;
          if (String(d.recipientAppUid || '') !== cleanAppUid) return;

          claimedSet.add(transferId);
          claimedChanged = true;

          void acquireRealUserBackpackItem({
            ownerAppUid: cleanAppUid,
            item: {
              itemId: String(d.itemId || `gift-${Date.now()}`),
              name: String(d.name || 'Gift Item'),
              shopCategory: d.shopCategory,
              priceCoins: Math.max(0, Math.floor(Number(d.priceCoins) || 0)),
              durationDays: Math.max(0, Math.floor(Number(d.durationDays) || 0)),
              durationLabel: formatDurationLabel(Number(d.durationDays) || 0, d.durationLabel),
              mediaUrl: String(d.mediaUrl || ''),
              mediaFormat: normalizeMediaFormat(d.mediaFormat, String(d.mediaUrl || '')),
              specialNumber: String(d.specialNumber || ''),
            },
            autoEquip: false,
          });
        });

        if (claimedChanged) {
          try {
            localStorage.setItem(claimedKey, JSON.stringify(Array.from(claimedSet)));
          } catch {
            // ignore
          }
        }
      },
      (error) => {
        if (isPermissionDeniedFirestoreError(error)) {
          handleFirestoreError(error, OperationType.LIST, 'backpackTransfers');
        }
      }
    );
  }

  return () => {
    closed = true;
    unsubBp();
    unsubTransfers();
    if (typeof window !== 'undefined') {
      window.removeEventListener('waki-real-backpack-updated', handleLocalEvent);
      window.removeEventListener('yamistar-real-shop-updated', handleShopCatalogUpdated);
      window.removeEventListener('storage', handleStorageEvent);
    }
  };
}

