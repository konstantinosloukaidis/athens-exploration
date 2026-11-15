import { Redirect, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ApiError } from '../../src/api/client';
import { GamesApi } from '../../src/api/games';
import { LobbiesApi } from '../../src/api/lobbies';
import { getSessionClient } from '../../src/api/sessionClient';
import LobbyRoomScreen from '../../src/features/lobbies/LobbyRoomScreen';
import type { LobbyDetails } from '../../src/models/lobby';
import { useAuthStore } from '../../src/stores/authStore';
import { useLobbyStore } from '../../src/stores/lobbyStore';

export default function LobbyRoomRoute() {
  const { lobbyId } = useLocalSearchParams();
  const { t } = useTranslation();
  const id = typeof lobbyId === 'string' && /^[1-9][0-9]*$/.test(lobbyId) ? Number(lobbyId) : undefined;
  const validId = id !== undefined && Number.isSafeInteger(id);
  const client = useMemo(() => getSessionClient(), []);
  const lobbiesApi = useMemo(() => new LobbiesApi(client), [client]);
  const gamesApi = useMemo(() => new GamesApi(client), [client]);
  const accountId = useAuthStore((state) => state.account?.id);
  const details = useLobbyStore((state) => state.details);
  const game = useLobbyStore((state) => state.game);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string>();
  const [mutating, setMutating] = useState(false);
  const [mutationError, setMutationError] = useState<string>();
  const [retryVersion, setRetryVersion] = useState(0);
  const mutatingRef = useRef(false);
  const routeIdRef = useRef<number | undefined>(undefined);

  const requestError = (error: unknown) => error instanceof ApiError
    ? t('api.requestFailed', { status: error.status })
    : t('api.networkFailed');

  useEffect(() => {
    if (!validId || id === undefined) return;
    let active = true;
    routeIdRef.current = id;
    mutatingRef.current = false;
    setMutating(false);
    useLobbyStore.getState().clear();
    setLoading(true);
    setLoadError(undefined);
    setMutationError(undefined);
    (async () => {
      try {
        const loaded = await lobbiesApi.details(id);
        const loadedGame = loaded.game ? await gamesApi.details(loaded.game.id) : null;
        if (!active) return;
        if (loaded.game && (!loadedGame || loadedGame.id !== loaded.game.id || loadedGame.version !== loaded.game.version)) {
          setLoadError(t('lobbyRoom.versionUnavailable'));
          return;
        }
        useLobbyStore.getState().setActiveLobby(loaded, loadedGame);
      } catch (error: unknown) {
        if (!active) return;
        setLoadError(requestError(error));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
      routeIdRef.current = undefined;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gamesApi, id, lobbiesApi, retryVersion, t, validId]);

  if (!validId || id === undefined) return <Redirect href="/lobbies" />;

  const mutate = async (request: () => Promise<LobbyDetails>) => {
    if (mutatingRef.current) return;
    mutatingRef.current = true;
    setMutating(true);
    setMutationError(undefined);
    try {
      const response = await request();
      if (routeIdRef.current !== id) return;
      const stored = useLobbyStore.getState().game;
      if (response.game?.id !== stored?.id || response.game?.version !== stored?.version) {
        setMutationError(t('lobbyRoom.versionUnavailable'));
        return;
      }
      useLobbyStore.getState().updateDetails(response);
    } catch (error: unknown) {
      if (routeIdRef.current === id) setMutationError(requestError(error));
    } finally {
      if (routeIdRef.current === id) {
        mutatingRef.current = false;
        setMutating(false);
      }
    }
  };

  const current = details?.id === id;
  return (
    <LobbyRoomScreen
      details={current ? details : null}
      game={current ? game : null}
      currentAccountId={accountId ?? 0}
      loading={loading}
      loadError={loadError}
      mutationError={mutationError}
      mutating={mutating}
      onRetry={() => setRetryVersion((version) => version + 1)}
      onSetReadiness={(ready) => mutate(() => lobbiesApi.setReadiness(id, ready))}
      onStart={() => mutate(() => lobbiesApi.start(id))}
    />
  );
}
