import { useCallback, useEffect, useState } from 'react';
import { ApiError } from '../../api/client';

const SUPERSEDED_CODES = new Set([
  'DEVICE_SUPERSEDED',
  'SESSION_AUTHORITY_REVOKED',
  'AUTHORITY_FENCE_VIOLATION',
  'STALE_DEVICE',
]);

/** Computes remaining whole seconds until an ISO deadline, or null if invalid. */
export function getRemainingSeconds(deadline?: string | null, nowMs = Date.now()): number | null {
  if (!deadline) return null;
  const targetMs = Date.parse(deadline);
  if (!Number.isFinite(targetMs)) return null;
  return Math.max(0, Math.ceil((targetMs - nowMs) / 1000));
}

/** Formats remaining seconds as MM:SS (or H:MM:SS when >= 1 hour). */
export function formatRemainingTime(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  const pad = (value: number) => String(value).padStart(2, '0');
  if (hours > 0) return `${hours}:${pad(minutes)}:${pad(seconds)}`;
  return `${pad(minutes)}:${pad(seconds)}`;
}

/** Returns true when an error indicates another device holds write authority. */
export function isSupersededDeviceError(error: unknown): boolean {
  if (!(error instanceof ApiError) || !error.code) return false;
  return SUPERSEDED_CODES.has(error.code)
    || error.code.includes('SUPERSEDED')
    || error.code.includes('AUTHORITY');
}

/** Tracks live remaining time and expiry against a server-provided deadline. */
export function useSessionCountdown(deadline?: string | null, active = true) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const remainingSeconds = active ? getRemainingSeconds(deadline, nowMs) : null;
  const expired = remainingSeconds !== null && remainingSeconds <= 0;

  useEffect(() => {
    if (!active || !deadline || !Number.isFinite(Date.parse(deadline))) return undefined;
    setNowMs(Date.now());
    const timer = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, [active, deadline]);

  return {
    remainingSeconds,
    formatted: remainingSeconds !== null ? formatRemainingTime(remainingSeconds) : null,
    expired,
  };
}

/** Tracks online/offline status from browser events and network request outcomes. */
export function useConnectivity() {
  const [offline, setOffline] = useState(() => (
    typeof navigator !== 'undefined' && typeof navigator.onLine === 'boolean' ? !navigator.onLine : false
  ));

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return undefined;
    const handleOnline = () => setOffline(false);
    const handleOffline = () => setOffline(true);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const markOffline = useCallback(() => setOffline(true), []);
  const markOnline = useCallback(() => setOffline(false), []);

  return { offline, markOffline, markOnline };
}
