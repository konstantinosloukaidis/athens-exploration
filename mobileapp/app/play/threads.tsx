import { Redirect, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import ExpeditionPage from '../../src/features/expedition/ExpeditionPage';
import ThreadsScreen from '../../src/features/expedition/ThreadsScreen';
import { usePlaySessionController } from '../../src/features/expedition/usePlaySessionController';

export default function ThreadsRoute() {
  const { sessionId } = useLocalSearchParams<{ sessionId?: string }>();
  const id = typeof sessionId === 'string' && /^[1-9][0-9]*$/.test(sessionId) ? Number(sessionId) : undefined;
  const validId = id !== undefined && Number.isSafeInteger(id);
  const router = useRouter();
  const { t } = useTranslation();
  const {
    session,
    loading,
    error,
    offline,
    superseded,
    countdown,
    locked,
    run,
    load,
    takeover,
  } = usePlaySessionController(id ?? 0, validId);

  useFocusEffect(useCallback(() => {
    if (validId) void load();
  }, [validId, load]));

  if (!validId || id === undefined) return <Redirect href="/lobbies" />;
  if (session && session.status !== 'playing') {
    return <Redirect href={{ pathname: '/play/finish', params: { sessionId: id } }} />;
  }

  return (
    <ExpeditionPage
      title={t('expedition.threads.title')}
      loading={loading}
      error={error}
      countdown={countdown.formatted}
      expired={countdown.expired}
      offline={offline}
      superseded={superseded}
      onRetry={load}
      onTakeover={takeover}
      onBack={() => router.replace(session
        ? { pathname: '/lobbies/lobby', params: { lobbyId: session.lobbyId } }
        : '/lobbies')}
    >
      {session && (
        <ThreadsScreen
          session={session}
          loading={loading}
          locked={locked}
          onSelectThread={(position) => run((client) => client.selectThread(id, position))}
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
