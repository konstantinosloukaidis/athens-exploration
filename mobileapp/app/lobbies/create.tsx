import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect } from 'react';
import GameCatalogScreen from '../../src/features/games/GameCatalogScreen';
import { findGamePreview } from '../../src/features/games/previewData';
import { useGameSetupStore } from '../../src/stores/gameSetupStore';

export default function CreateLobbyRoute() {
  const router = useRouter();
  const { gameId } = useLocalSearchParams();
  const game = findGamePreview(gameId);
  const selectGame = useGameSetupStore((state) => state.selectGame);

  useEffect(() => {
    if (game) selectGame(game.id);
  }, [game, selectGame]);

  if (gameId !== undefined && !game) return <Redirect href="/lobbies/create" />;

  return (
    <GameCatalogScreen
      onConfigure={(selectedId) => router.push({ pathname: '/lobbies/settings/[gameId]', params: { gameId: selectedId } })}
      onBack={() => {
        if (router.canGoBack()) router.back();
        else router.replace({ pathname: '/lobbies/[mode]', params: { mode: 'city' } });
      }}
    />
  );
}
