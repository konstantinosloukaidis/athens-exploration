import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import GameSettingsScreen from '../../../src/features/games/GameSettingsScreen';
import { findGamePreview } from '../../../src/features/games/previewData';

export default function GameSettingsRoute() {
  const router = useRouter();
  const { gameId } = useLocalSearchParams();
  const game = findGamePreview(gameId);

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
