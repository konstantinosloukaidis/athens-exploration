import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ApiError } from '../../../src/api/client';
import { GamesApi } from '../../../src/api/games';
import { LobbiesApi } from '../../../src/api/lobbies';
import { getSessionClient } from '../../../src/api/sessionClient';
import GameSettingsScreen from '../../../src/features/games/GameSettingsScreen';
import type { PreparedGame } from '../../../src/models/game';
import { useLobbyModeStore } from '../../../src/stores/lobbyModeStore';

export default function GameSettingsRoute() {
  const router = useRouter();
  const { gameId } = useLocalSearchParams();
  const { t } = useTranslation();
  const id = typeof gameId === 'string' && /^[1-9][0-9]*$/.test(gameId) ? Number(gameId) : undefined;
  const validId = id !== undefined && Number.isSafeInteger(id);
  const client = useMemo(() => getSessionClient(), []);
  const gamesApi = useMemo(() => new GamesApi(client), [client]);
  const lobbiesApi = useMemo(() => new LobbiesApi(client), [client]);
  const setMode = useLobbyModeStore((state) => state.setMode);
  const refreshLobbies = useLobbyModeStore((state) => state.refreshLobbies);
  const [game, setGame] = useState<PreparedGame>();
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string>();
  const [retryVersion, setRetryVersion] = useState(0);

  useEffect(() => {
    if (!validId || id === undefined) return;
    let active = true;
    setLoading(true);
    setGame(undefined);
    setError(undefined);
    gamesApi.details(id).then((result) => {
      if (active) setGame(result);
    }).catch((requestError: unknown) => {
      if (!active) return;
      setError(requestError instanceof ApiError
        ? requestError.detail || t('api.requestFailed', { status: requestError.status })
        : t('api.networkFailed'));
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [gamesApi, id, retryVersion, t, validId]);

  if (!validId) return <Redirect href="/lobbies/create" />;

  return (
    <GameSettingsScreen
      game={game}
      loading={loading}
      creating={creating}
      error={error}
      onRetry={() => setRetryVersion((version) => version + 1)}
      onCreate={async () => {
        if (!game) return;
        setCreating(true);
        setError(undefined);
        try {
          await lobbiesApi.create({
            gameId: game.id,
            version: game.version,
            followUpsEnabled: game.mode === 'city' && game.settings.optionalFollowUpsUnscored,
          });
          setMode(game.mode);
          refreshLobbies();
          router.replace('/lobbies');
        } catch (requestError) {
          setError(requestError instanceof ApiError
            ? requestError.detail || t('api.requestFailed', { status: requestError.status })
            : t('api.networkFailed'));
        } finally {
          setCreating(false);
        }
      }}
      onChangeGame={() => {
        if (router.canGoBack()) router.back();
        else router.replace('/lobbies/create');
      }}
    />
  );
}
