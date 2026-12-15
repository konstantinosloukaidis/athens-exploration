import { Redirect, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ApiError } from '../../src/api/client';
import { PlaySessionsApi } from '../../src/api/playSessions';
import { getSessionClient } from '../../src/api/sessionClient';
import ExpeditionPage from '../../src/features/expedition/ExpeditionPage';
import ThreadsScreen from '../../src/features/expedition/ThreadsScreen';
import type { PlaySessionDetails } from '../../src/models/playSession';

export default function ThreadsRoute() {
  const { sessionId } = useLocalSearchParams<{ sessionId?: string }>();
  const id = typeof sessionId === 'string' && /^[1-9][0-9]*$/.test(sessionId) ? Number(sessionId) : undefined;
  const validId = id !== undefined && Number.isSafeInteger(id);
  const router = useRouter();
  const { t } = useTranslation();
  const api = useMemo(() => new PlaySessionsApi(getSessionClient()), []);
  const [session, setSession] = useState<PlaySessionDetails | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>();

  const request = useCallback(async (action: () => Promise<PlaySessionDetails>) => {
    setLoading(true);
    setError(undefined);
    try {
      setSession(await action());
    } catch (failure) {
      setError(failure instanceof ApiError
        ? failure.detail || t('api.requestFailed', { status: failure.status })
        : t('api.networkFailed'));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useFocusEffect(useCallback(() => {
    if (validId && id !== undefined) void request(() => api.details(id));
  }, [validId, id, api, request]));

  if (!validId || id === undefined) return <Redirect href="/lobbies" />;
  if (session && session.status !== 'playing') {
    return <Redirect href={{ pathname: '/play/finish', params: { sessionId: id } }} />;
  }

  return (
    <ExpeditionPage
      title={t('expedition.threads.title')}
      loading={loading}
      error={error}
      onRetry={() => request(() => api.details(id))}
      onBack={() => router.replace(session
        ? { pathname: '/lobbies/lobby', params: { lobbyId: session.lobbyId } }
        : '/lobbies')}
    >
      {session && (
        <ThreadsScreen
          session={session}
          loading={loading}
          onSelectThread={(position) => request(() => api.selectThread(id, position))}
          onContinue={() => {
            if (session.currentLocationId !== null) router.replace({
              pathname: '/play/clue',
              params: { sessionId: id, locationId: session.currentLocationId },
            });
          }}
        />
      )}
    </ExpeditionPage>
  );
}
