import { useEffect, useRef, useState } from 'react';

/**
 * Target 60 FPS lock:
 * 120Hz / 144Hz ProMotion displays invoke requestAnimationFrame every ~6.9ms - 8.3ms.
 * Gating frame execution with a 15.2ms minimum delta keeps 60Hz panels locked smoothly
 * at 60fps without skipping VSync while capping 90Hz/120Hz/144Hz devices cleanly at 60fps.
 */
export const TARGET_FPS = 60;
export const TARGET_FRAME_INTERVAL_MS = 1000 / TARGET_FPS;
export const FRAME_GATE_60FPS_MS = 15.2;

export function shouldRenderFrame60Fps(lastRenderMs: number, now: number): boolean {
  if (typeof document !== 'undefined' && document.hidden) {
    return false;
  }
  return now - lastRenderMs >= FRAME_GATE_60FPS_MS;
}

/**
 * Leading-edge tap gate for high-frequency interactive taps (gifts, combos, bets, room cards):
 * Fires immediately on valid human input while dropping duplicate sub-cooldown bounce/spam taps.
 */
export function useTapCooldownGuard(defaultCooldownMs = 65) {
  const lastTapByKeyRef = useRef<Record<string, number>>({});

  return (key = 'default', cooldownMs = defaultCooldownMs): boolean => {
    const now = performance.now();
    const prev = lastTapByKeyRef.current[key] || 0;
    if (now - prev < cooldownMs) {
      return false;
    }
    lastTapByKeyRef.current[key] = now;
    return true;
  };
}

/**
 * Trailing-edge debounce hook for rapid text input / filter changes.
 */
export function useDebouncedValue<T>(value: T, delayMs = 150): T {
  const [debounced, setDebounced] = useState<T>(value);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebounced(value);
    }, delayMs);
    return () => window.clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}
