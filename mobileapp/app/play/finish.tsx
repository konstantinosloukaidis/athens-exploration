import { Redirect, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import ExpeditionPage from '../../src/features/expedition/ExpeditionPage';
import FinishScreen from '../../src/features/expedition/FinishScreen';
import { usePlaySessionController } from '../../src/features/expedition/usePlaySessionController';
import { useLobbyModeStore } from '../../src/stores/lobbyModeStore';

export default function FinishRoute() {
  const { sessionId } = useLocalSearchParams<{ sessionId?: string }>();
  const id = typeof sessionId === 'string' && /^[1-9][0-9]*$/.test(sessionId) ? Number(sessionId) : undefined;
  const validId = id !== undefined && Number.isSafeInteger(id);
  const router = useRouter();
  const { t } = useTranslation();
  const refreshLobbies = useLobbyModeStore((state) => state.refreshLobbies);
  const {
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
    locked,
    handleFailure,
    markOnline,
    load,
    takeover,
  } = usePlaySessionController(id ?? 0, validId);

  useFocusEffect(useCallback(() => {
    if (validId && id !== undefined) void load();
  }, [validId, id, load]));

  if (!validId || id === undefined) return <Redirect href="/lobbies" />;
  if (session?.status === 'playing') {
    return <Redirect href={{ pathname: '/play/threads', params: { sessionId: id } }} />;
  }

  const leave = () => {
    refreshLobbies();
    router.replace('/lobbies');
  };

  const isExpired = session?.status === 'expired' || (countdown.expired && session?.status !== 'finished');

  return (
    <ExpeditionPage
      title={t(isExpired ? 'expedition.finish.expiredTitle' : 'expedition.finish.title')}
      loading={loading}
      error={error}
      countdown={countdown.formatted}
      expired={countdown.expired}
      offline={offline}
      superseded={superseded}
      onRetry={load}
      onTakeover={takeover}
      onBack={leave}
    >
      {session && (
        <FinishScreen
          session={session}
          loading={loading}
          locked={locked}
          expired={countdown.expired}
          onFollowUps={() => router.replace({ pathname: '/play/follow-ups', params: { sessionId: id } })}
          onFinish={async () => {
            if (session.status === 'finished' || isExpired) {
              leave();
              return;
            }
            setLoading(true);
            setError(undefined);
            try {
              setSession(await api.finish(id));
              markOnline();
              refreshLobbies();
            } catch (failure) {
              handleFailure(failure);
            } finally {
              setLoading(false);
            }
          }}
        />
      )}
    </ExpeditionPage>
  );
}
