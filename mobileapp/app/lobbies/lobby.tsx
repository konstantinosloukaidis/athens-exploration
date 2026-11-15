import { Redirect, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ApiError } from '../../src/api/client';
import { LobbiesApi } from '../../src/api/lobbies';
import { getSessionClient } from '../../src/api/sessionClient';
import LobbyRoomScreen from '../../src/features/lobbies/LobbyRoomScreen';
import type { LobbyDetails } from '../../src/models/lobby';
import { useAuthStore } from '../../src/stores/authStore';
import { useLobbyStore } from '../../src/stores/lobbyStore';

export default function LobbyRoomRoute() {
  const { lobbyId } = useLocalSearchParams();
  const { t } = useTranslation();
  const router = useRouter();
  const id = typeof lobbyId === 'string' && /^[1-9][0-9]*$/.test(lobbyId) ? Number(lobbyId) : undefined;
  const validId = id !== undefined && Number.isSafeInteger(id);
  const lobbiesApi = useMemo(() => new LobbiesApi(getSessionClient()), []);
  const accountId = useAuthStore((state) => state.account?.id);
  const details = useLobbyStore((state) => state.details);
  const setDetails = useLobbyStore((state) => state.setDetails);
  const playSessionId = details?.game?.mode === 'city' ? details.playSessionId : null;
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>();

  const request = useCallback(async (action: () => Promise<LobbyDetails>) => {
    setLoading(true);
    setError(undefined);
    try {
      setDetails(await action());
    } catch (failure: unknown) {
      setError(failure instanceof ApiError
        ? failure.detail || t('api.requestFailed', { status: failure.status })
        : t('api.networkFailed'));
    } finally {
      setLoading(false);
    }
  }, [setDetails, t]);

  useFocusEffect(useCallback(() => {
    if (!validId || id === undefined) return;
    setDetails(null);
    void request(() => lobbiesApi.details(id));
  }, [validId, id, lobbiesApi, request, setDetails]));

  if (!validId || id === undefined) return <Redirect href="/lobbies" />;

  return (
    <LobbyRoomScreen
      details={details?.id === id ? details : null}
      currentAccountId={accountId ?? 0}
      loading={loading}
      error={error}
      onRetry={() => request(() => lobbiesApi.details(id))}
      onSetReadiness={(ready) => request(() => lobbiesApi.setReadiness(id, ready))}
      onStart={() => request(() => lobbiesApi.start(id))}
      onEnter={playSessionId
        ? () => router.push({ pathname: '/play/threads', params: { sessionId: playSessionId } })
        : undefined}
    />
  );
}
