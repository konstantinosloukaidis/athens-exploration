import { Redirect, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ApiError } from '../../src/api/client';
import { PlaySessionsApi } from '../../src/api/playSessions';
import { getSessionClient } from '../../src/api/sessionClient';
import ExpeditionPage from '../../src/features/expedition/ExpeditionPage';
import FinishScreen from '../../src/features/expedition/FinishScreen';
import type { PlaySessionDetails } from '../../src/models/playSession';
import { useLobbyModeStore } from '../../src/stores/lobbyModeStore';

export default function FinishRoute() {
  const { sessionId } = useLocalSearchParams<{ sessionId: string }>();
  const id = Number(sessionId);
  const validId = Number.isSafeInteger(id) && id > 0;
  const router = useRouter();
  const { t } = useTranslation();
  const api = useMemo(() => new PlaySessionsApi(getSessionClient()), []);
  const refreshLobbies = useLobbyModeStore((state) => state.refreshLobbies);
  const [session, setSession] = useState<PlaySessionDetails | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>();

  const load = useCallback(async () => {
    setLoading(true);
    setError(undefined);
    try {
      setSession(await api.details(id));
    } catch (failure) {
      setError(failure instanceof ApiError
        ? failure.detail || t('api.requestFailed', { status: failure.status })
        : t('api.networkFailed'));
    } finally {
      setLoading(false);
    }
  }, [api, id, t]);

  useFocusEffect(useCallback(() => {
    if (validId) void load();
  }, [validId, load]));

  if (!validId) return <Redirect href="/lobbies" />;
  if (session?.status === 'playing') {
    return <Redirect href={{ pathname: '/play/threads', params: { sessionId: id } }} />;
  }

  const leave = () => {
    refreshLobbies();
    router.replace('/lobbies');
  };

  return (
    <ExpeditionPage
      title={t(session?.status === 'expired' ? 'expedition.finish.expiredTitle' : 'expedition.finish.title')}
      loading={loading}
      error={error}
      onRetry={load}
      onBack={leave}
    >
      {session && (
        <FinishScreen
          session={session}
          loading={loading}
          onFollowUps={() => router.replace({ pathname: '/play/follow-ups', params: { sessionId: id } })}
          onFinish={async () => {
            if (session.status === 'finished' || session.status === 'expired') {
              leave();
              return;
            }
            setLoading(true);
            setError(undefined);
            try {
              setSession(await api.finish(id));
              refreshLobbies();
            } catch (failure) {
              setError(failure instanceof ApiError
                ? failure.detail || t('api.requestFailed', { status: failure.status })
                : t('api.networkFailed'));
            } finally {
              setLoading(false);
            }
          }}
        />
      )}
    </ExpeditionPage>
  );
}
