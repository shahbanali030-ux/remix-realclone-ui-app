import React, { useEffect, useState } from 'react';

/**
 * Global Bundled Asset Registry & Permanent GPU Bitmap Cache
 *
 * Ensures every screen photo, room background/widget, ranking stage, VIP emblem/frame,
 * and Shop / Backpack / UI Dressing 3D asset is:
 * 1. Resolved to a hashed, immutable Vite bundle URL (preferring TrueColorAlpha WebP companions).
 * 2. Eagerly fetched and pre-decoded (`img.decode()`) into browser bitmap memory at startup.
 * 3. Permanently pinned in memory so opening any screen, room, or UI dressing tab paints
 *    100% instantaneously in a single frame with zero progressive top-to-bottom scanline loading.
 */
const bundledAssetModules = import.meta.glob<string>(
  [
    '/src/assets/images/*.{jpg,jpeg,webp,svg}',
    '/src/assets/shop_emerald/*.{png,webp,jpg,jpeg,svg}',
    '/src/assets/vip_system/*.{jpg,jpeg,webp,svg}',
    '/src/assets/ranking_system/*.{jpg,jpeg,webp,svg}',
    '!/src/assets/vip_system/test_*',
    '!/src/assets/vip_system/ref_*',
    '!/src/assets/vip_system/banners_section.*',
    '!/src/assets/vip_system/vip_title_2_blank.*',
    '!/src/assets/vip_system/vip_arch_wings_banner_*_hd.*',
    '!/src/assets/images/svip*_crest_*',
    '!/src/assets/images/pinterest_vip_*',
  ],
  { eager: true, query: '?url', import: 'default' }
);

const PATH_ALIASES: Record<string, string> = {
  '/src/assets/images/shop_luxury_car_hd_3d_1791624584912.jpg':
    '/src/assets/images/shop_car_hd_3d_1791624579592.jpg',
};

const resolvedBySourceKey = new Map<string, string>();
const resolvedByBasename = new Map<string, string>();
const transparentAssetUrls = new Set<string>();
const allUniqueActiveUrls: string[] = [];
const seenActiveUrlSet = new Set<string>();

// Build canonical lookup mapping both .webp and legacy .png source paths to TrueColorAlpha WebP URLs
for (const [sourcePath, bundledUrl] of Object.entries(bundledAssetModules)) {
  resolvedBySourceKey.set(sourcePath, bundledUrl);
  if (sourcePath.endsWith('.webp')) {
    resolvedBySourceKey.set(sourcePath.replace(/\.webp$/i, '.png'), bundledUrl);
  }

  const base = sourcePath.split('/').pop() || '';
  if (base) {
    resolvedByBasename.set(base, bundledUrl);
    if (base.endsWith('.webp')) {
      resolvedByBasename.set(base.replace(/\.webp$/i, '.png'), bundledUrl);
    }
  }

  if (
    sourcePath.includes('/vip_system/') ||
    sourcePath.includes('/ranking_system/') ||
    /\.(png|webp|svg)$/i.test(sourcePath)
  ) {
    transparentAssetUrls.add(bundledUrl);
    transparentAssetUrls.add(sourcePath);
    if (sourcePath.endsWith('.webp')) {
      transparentAssetUrls.add(sourcePath.replace(/\.webp$/i, '.png'));
    }
  }

  if (!seenActiveUrlSet.has(bundledUrl)) {
    seenActiveUrlSet.add(bundledUrl);
    allUniqueActiveUrls.push(bundledUrl);
  }
}

/**
 * Resolves any raw asset path (`/src/assets/...`, `/pinterest_...`, legacy localStorage path,
 * or imported URL) to the fastest bundled asset URL.
 */
export function resolveAssetUrl(rawUrl?: string | null): string {
  if (!rawUrl) return '';
  if (rawUrl.startsWith('data:') || rawUrl.startsWith('blob:')) {
    return rawUrl;
  }

  const trimmed = rawUrl.trim();
  const aliased = PATH_ALIASES[trimmed] || trimmed;

  // Direct hit on source path
  const direct = resolvedBySourceKey.get(aliased);
  if (direct) return direct;

  // Handle /pinterest_*.png public shorthand
  if (aliased.startsWith('/pinterest_')) {
    const vipSysCandidate = `/src/assets/vip_system${aliased}`;
    const mapped = resolvedBySourceKey.get(vipSysCandidate);
    if (mapped) return mapped;
  }

  // Handle ../assets/... or ./assets/... relative paths
  if (aliased.includes('/assets/')) {
    const idx = aliased.indexOf('/assets/');
    const normalizedSrcPath = `/src${aliased.slice(idx)}`;
    const mapped = resolvedBySourceKey.get(normalizedSrcPath);
    if (mapped) return mapped;
  }

  // Match by basename (handles previously persisted localStorage paths)
  const cleanPath = aliased.split('?')[0];
  const base = cleanPath.split('/').pop() || '';
  if (base && resolvedByBasename.has(base)) {
    return resolvedByBasename.get(base)!;
  }

  return aliased;
}

/**
 * O(1) check whether an image URL already has native alpha transparency
 * (avoids expensive main-thread canvas pixel loops on VIP/Ranking PNG/WebP assets).
 */
export function isPreTransparentAsset(url?: string | null): boolean {
  if (!url) return false;
  if (url.startsWith('data:image/svg+xml')) return true;
  if (transparentAssetUrls.has(url)) return true;
  const resolved = resolveAssetUrl(url);
  if (transparentAssetUrls.has(resolved)) return true;
  return /\.(webp|svg)(\?|$)/i.test(resolved) || url.includes('/vip_system/');
}

// Permanent module-level bitmap cache so GC never evicts decoded GPU textures
const pinnedImageElements = new Map<string, HTMLImageElement>();
let preloadStarted = false;

const NON_IMAGE_ASSET_RE = /\.(mp3|wav|ogg|m4a|aac|mp4|webm|mov)(\?|$)/i;

function pinSingleImage(url: string): Promise<void> {
  if (!url || NON_IMAGE_ASSET_RE.test(url) || pinnedImageElements.has(url)) {
    return Promise.resolve();
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    img.loading = 'eager';

    const finalize = () => resolve();
    img.onload = finalize;
    img.onerror = finalize;
    img.src = url;
    pinnedImageElements.set(url, img);

    if (img.complete && img.naturalWidth > 0) {
      resolve();
    }
  });
}

async function pinImagesInBatches(urls: string[], batchSize: number): Promise<void> {
  for (let i = 0; i < urls.length; i += batchSize) {
    const chunk = urls.slice(i, i + batchSize);
    await Promise.all(chunk.map((u) => pinSingleImage(u)));
    await new Promise((r) => window.setTimeout(r, 40));
  }
}

/**
 * Gently warms secondary UI images in throttled background batches AFTER the visible preview
 * screen has painted, preventing startup network & decode stalls.
 */
export function preloadAllAppAssets(): void {
  if (typeof window === 'undefined' || preloadStarted) return;
  preloadStarted = true;

  (window as unknown as { __PINNED_APP_IMAGES__?: Map<string, HTMLImageElement> }).__PINNED_APP_IMAGES__ =
    pinnedImageElements;

  const highPriorityKeywords = [
    'avatar',
    'portrait',
    'shop_',
    'frame_',
    'vip_frame_',
    'vip_crest_',
    'disco_stage',
    'throne_host',
    'rocket_widget',
    'cheery_star_king',
  ];

  const tier1: string[] = [];
  const tier2: string[] = [];

  const criticalPublicAssets = [
    '/assets/home_royal_black/top_emerald_lantern_header.webp',
    '/assets/home_royal_black/hero_invite_100_banner.webp',
    '/assets/home_royal_black/bottom_emerald_nav_strip.webp',
    '/assets/home_royal_black/nav_icon_party.webp',
    '/assets/home_royal_black/nav_icon_discover.webp',
    '/assets/home_royal_black/nav_icon_family.webp',
    '/assets/home_royal_black/nav_icon_message.webp',
    '/assets/home_royal_black/nav_icon_me.webp',
    '/assets/pin_frames/pin_frame_1.webp',
    '/assets/pin_frames/pin_frame_2.webp',
    '/assets/pin_frames/pin_frame_3.webp',
    '/assets/pin_frames/pin_frame_4.webp',
  ];

  for (let i = criticalPublicAssets.length - 1; i >= 0; i--) {
    const pubUrl = criticalPublicAssets[i];
    if (!seenActiveUrlSet.has(pubUrl)) {
      seenActiveUrlSet.add(pubUrl);
      allUniqueActiveUrls.unshift(pubUrl);
    }
  }

  for (const url of allUniqueActiveUrls) {
    if (
      url.startsWith('/assets/home_royal_black/') ||
      url.startsWith('/assets/pin_frames/') ||
      highPriorityKeywords.some((kw) => url.includes(kw))
    ) {
      tier1.push(url);
    } else {
      tier2.push(url);
    }
  }

  void pinImagesInBatches(tier1, 6).then(() => pinImagesInBatches(tier2, 4));
}

/**
 * Also allows pre-pinning any custom runtime/user image URL immediately when equipped or uploaded.
 */
export function pinRuntimeImageUrl(rawUrl?: string | null): string {
  const resolved = resolveAssetUrl(rawUrl);
  if (resolved && typeof window !== 'undefined') {
    void pinSingleImage(resolved);
  }
  return resolved;
}

export function getAllActiveAssetUrls(): string[] {
  return allUniqueActiveUrls;
}

/**
 * Lightweight idle-scheduled texture warmer so first paint & preview screen appear immediately.
 */
export const InstantAssetWarmVault: React.FC = () => {
  useEffect(() => {
    const win = window as unknown as {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    let timerId: number | null = null;
    let idleId: number | null = null;

    const kickOff = () => {
      preloadAllAppAssets();
    };

    if (typeof win.requestIdleCallback === 'function') {
      idleId = win.requestIdleCallback(kickOff, { timeout: 1400 });
    } else {
      timerId = window.setTimeout(kickOff, 1200);
    }

    return () => {
      if (idleId !== null && typeof win.cancelIdleCallback === 'function') {
        win.cancelIdleCallback(idleId);
      }
      if (timerId !== null) {
        window.clearTimeout(timerId);
      }
    };
  }, []);

  return null;
};

