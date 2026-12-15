import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ApiError } from '../../api/client';
import { PlaySessionsApi } from '../../api/playSessions';
import { getSessionClient } from '../../api/sessionClient';
import type { PlaySessionDetails } from '../../models/playSession';
import { isSupersededDeviceError, useConnectivity, useSessionCountdown } from './sessionState';

/** Manages play session requests, connectivity loss, countdown expiry, and device takeover. */
export function usePlaySessionController(sessionId: number, validId: boolean) {
  const { t } = useTranslation();
  const api = useMemo(() => new PlaySessionsApi(getSessionClient()), []);
  const [session, setSession] = useState<PlaySessionDetails | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>();
  const [superseded, setSuperseded] = useState(false);
  const { offline, markOffline, markOnline } = useConnectivity();
  const activeSession = session?.status === 'playing' || session?.status === 'completed';
  const countdown = useSessionCountdown(session?.deadline, activeSession);
  const expiryRefreshedRef = useRef(false);

  const handleFailure = useCallback((failure: unknown, fallbackKey = 'api.networkFailed') => {
    if (failure instanceof ApiError) {
      markOnline();
      if (isSupersededDeviceError(failure)) {
        setSuperseded(true);
        setError(undefined);
        return;
      }
      setError(failure.detail || t('api.requestFailed', { status: failure.status }));
      return;
    }
    if (fallbackKey === 'api.networkFailed') {
      markOffline();
    }
    setError(t(fallbackKey));
  }, [markOffline, markOnline, t]);

  const run = useCallback(async (action: (client: PlaySessionsApi) => Promise<PlaySessionDetails>) => {
    setLoading(true);
    setError(undefined);
    try {
      const next = await action(api);
      markOnline();
      setSuperseded(false);
      setSession(next);
    } catch (failure) {
      handleFailure(failure);
    } finally {
      setLoading(false);
    }
  }, [api, handleFailure, markOnline]);

  const load = useCallback(() => run((client) => client.details(sessionId)), [run, sessionId]);
  const takeover = useCallback(() => run((client) => client.takeover(sessionId)), [run, sessionId]);

  useEffect(() => {
    expiryRefreshedRef.current = false;
  }, [sessionId]);

  useEffect(() => {
    if (validId && countdown.expired && activeSession && !offline && !expiryRefreshedRef.current) {
      expiryRefreshedRef.current = true;
      void load();
    }
  }, [validId, countdown.expired, activeSession, offline, load]);

  return {
    api,
    session,
    setSession,
    loading,
    setLoading,
    error,
    setError,
    offline,
    superseded,
    countdown,
    locked: offline || countdown.expired || superseded,
    handleFailure,
    markOnline,
    run,
    load,
    takeover,
  };
}
