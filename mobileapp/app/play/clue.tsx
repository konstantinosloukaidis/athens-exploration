import { Redirect, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import * as Location from 'expo-location';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import ClueScreen from '../../src/features/expedition/ClueScreen';
import ExpeditionPage from '../../src/features/expedition/ExpeditionPage';
import { usePlaySessionController } from '../../src/features/expedition/usePlaySessionController';

export default function ClueRoute() {
  const { sessionId, locationId } = useLocalSearchParams<{ sessionId: string; locationId: string }>();
  const id = Number(sessionId);
  const validId = Number.isSafeInteger(id) && id > 0;
  const router = useRouter();
  const { t } = useTranslation();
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
  } = usePlaySessionController(id, validId);
  const location = session?.locations.find((item) => item.id === Number(locationId));
  const thread = session?.threads.find((item) => item.position === location?.threadPosition);

  useFocusEffect(useCallback(() => {
    if (validId) void load();
  }, [validId, load]));

  if (!validId) return <Redirect href="/lobbies" />;
  if (session?.status === 'finished' || session?.status === 'expired') {
    return <Redirect href={{ pathname: '/play/finish', params: { sessionId: id } }} />;
  }
  if (session && (!location || !thread)) {
    return <Redirect href={{ pathname: '/play/threads', params: { sessionId: id } }} />;
  }

  return (
    <ExpeditionPage
      title={t('expedition.clue.title')}
      loading={loading}
      error={error}
      countdown={countdown.formatted}
      expired={countdown.expired}
      offline={offline}
      superseded={superseded}
      onRetry={load}
      onTakeover={takeover}
      onBack={() => router.replace({ pathname: '/play/threads', params: { sessionId: id } })}
    >
      {session && location && thread && (
        <ClueScreen
          location={location}
          totalLocations={thread.totalLocations}
          loading={loading}
          locked={locked}
          onVerifyArrival={async () => {
            setLoading(true);
            setError(undefined);
            try {
              const permission = await Location.requestForegroundPermissionsAsync();
              if (!permission.granted) {
                setError(t('expedition.clue.permissionDenied'));
                return;
              }
              const { coords } = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
              const next = await api.verifyArrival(id, location.id, coords.latitude, coords.longitude);
              markOnline();
              setSession(next);
            } catch (failure) {
              handleFailure(failure, 'expedition.clue.verificationFailed');
            } finally {
              setLoading(false);
            }
          }}
          onContinue={() => {
            const hasFollowUps = session.followUps.some(
              (question) => question.locationId === location.id && question.selectedOptionPosition === null,
            );
            router.replace({
              pathname: hasFollowUps ? '/play/follow-ups' : session.status === 'completed' ? '/play/finish' : '/play/threads',
              params: { sessionId: id, locationId: location.id },
            });
          }}
        />
      )}
    </ExpeditionPage>
  );
}
