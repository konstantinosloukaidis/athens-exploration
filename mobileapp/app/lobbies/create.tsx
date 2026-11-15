import { useEffect, useMemo, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ApiError } from '../../src/api/client';
import { GamesApi } from '../../src/api/games';
import { getSessionClient } from '../../src/api/sessionClient';
import GameCatalogScreen from '../../src/features/games/GameCatalogScreen';
import type { PreparedGame } from '../../src/models/game';
import { useGameSetupStore } from '../../src/stores/gameSetupStore';

export default function CreateLobbyRoute() {
  const router = useRouter();
  const { gameId } = useLocalSearchParams();
  const { t } = useTranslation();
  const selectGame = useGameSetupStore((state) => state.selectGame);
  const api = useMemo(() => new GamesApi(getSessionClient()), []);
  const [games, setGames] = useState<PreparedGame[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>();
  const [retryVersion, setRetryVersion] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(undefined);
    api.list('city').then((result) => {
      if (active) setGames(result);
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
  }, [api, retryVersion, t]);

  useEffect(() => {
    const id = typeof gameId === 'string' && /^[1-9][0-9]*$/.test(gameId) ? Number(gameId) : undefined;
    if (id !== undefined && Number.isSafeInteger(id) && games.some((game) => game.id === id)) {
      selectGame(id);
    }
  }, [gameId, games, selectGame]);

  return (
    <GameCatalogScreen
      games={games}
      loading={loading}
      error={error}
      onRetry={() => setRetryVersion((version) => version + 1)}
      onConfigure={(selectedId) => router.push({ pathname: '/lobbies/settings/[gameId]', params: { gameId: String(selectedId) } })}
      onBack={() => {
        if (router.canGoBack()) router.back();
        else router.replace('/lobbies');
      }}
    />
  );
}
