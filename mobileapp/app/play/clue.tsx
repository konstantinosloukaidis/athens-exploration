import { Redirect, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import ClueScreen from '../../src/features/expedition/ClueScreen';
import ExpeditionPage from '../../src/features/expedition/ExpeditionPage';
import { usePlaySessionController } from '../../src/features/expedition/usePlaySessionController';
import { useForegroundLocation } from '../../src/features/location/useLocation';
import { validateLocationReading, type LocationErrorCode } from '../../src/models/location';
import { useLocationStore } from '../../src/stores/locationStore';

function locationErrorKey(code: LocationErrorCode | null): string {
  if (code === 'services_disabled') return 'location.servicesDisabled';
  if (code === 'permission_blocked') return 'location.permissionBlocked';
  if (code === 'permission_denied') return 'location.permissionDenied';
  return 'location.unavailable';
}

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
  const {
    status: gpsStatus,
    currentLocation,
    fetchCurrentPosition,
    openSettings,
  } = useForegroundLocation({ watch: Boolean(session && location && !location.completed) });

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

  const gpsUncertain = Boolean(currentLocation && !validateLocationReading(currentLocation).valid);

  const acquireValidatedReading = useCallback(async () => {
    const reading = await fetchCurrentPosition();
    if (!reading) {
      setError(t(locationErrorKey(useLocationStore.getState().errorCode)));
      return null;
    }
    const validation = validateLocationReading(reading);
    if (!validation.valid) {
      setError(t(validation.reason === 'stale' ? 'location.stale' : 'location.uncertain'));
      return null;
    }
    return reading;
  }, [fetchCurrentPosition, t]);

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
          gpsAccuracyMeters={currentLocation?.accuracy}
          gpsAcquiring={gpsStatus === 'requesting'}
          gpsUncertain={gpsUncertain}
          permissionBlocked={gpsStatus === 'permission_blocked'}
          onOpenSettings={() => { void openSettings(); }}
          onRecalibrate={async () => {
            setError(undefined);
            await acquireValidatedReading();
          }}
          onVerifyArrival={async () => {
            setLoading(true);
            setError(undefined);
            try {
              const reading = await acquireValidatedReading();
              if (!reading || reading.accuracy === null) return;
              const next = await api.verifyArrival(
                id,
                location.id,
                reading.latitude,
                reading.longitude,
                reading.accuracy,
                reading.timestamp,
              );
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
