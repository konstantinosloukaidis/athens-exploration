import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect } from 'react';
import GameSettingsScreen from '../../../src/features/games/GameSettingsScreen';
import { findGamePreview } from '../../../src/features/games/previewData';
import { useGameSetupStore } from '../../../src/stores/gameSetupStore';

export default function GameSettingsRoute() {
  const router = useRouter();
  const { gameId } = useLocalSearchParams();
  const game = findGamePreview(gameId);
  const selectGame = useGameSetupStore((state) => state.selectGame);

  useEffect(() => {
    if (game) selectGame(game.id);
  }, [game, selectGame]);

  if (!game) return <Redirect href="/lobbies/create" />;

  return (
    <GameSettingsScreen
      game={game}
      onChangeGame={() => {
        if (router.canGoBack()) router.back();
        else router.replace({ pathname: '/lobbies/create', params: { gameId: game.id } });
      }}
    />
  );
}
