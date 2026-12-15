import { Redirect, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import ExpeditionPage from '../../src/features/expedition/ExpeditionPage';
import FinishScreen from '../../src/features/expedition/FinishScreen';
import { usePlaySessionController } from '../../src/features/expedition/usePlaySessionController';
import { useLobbyModeStore } from '../../src/stores/lobbyModeStore';

export default function FinishRoute() {
  const { sessionId } = useLocalSearchParams<{ sessionId: string }>();
  const id = Number(sessionId);
  const validId = Number.isSafeInteger(id) && id > 0;
  const router = useRouter();
  const { t } = useTranslation();
  const refreshLobbies = useLobbyModeStore((state) => state.refreshLobbies);
  const {
    api,
    session,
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
  } = usePlaySessionController(id, validId);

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
              await api.finish(id);
              markOnline();
              leave();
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
