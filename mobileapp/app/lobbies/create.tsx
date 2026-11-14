import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import GameCatalogScreen from '../../src/features/games/GameCatalogScreen';
import { findGamePreview } from '../../src/features/games/previewData';

export default function CreateLobbyRoute() {
  const router = useRouter();
  const { gameId } = useLocalSearchParams();
  const game = findGamePreview(gameId);

  if (gameId !== undefined && !game) return <Redirect href="/lobbies/create" />;

  return (
    <GameCatalogScreen
      initialGameId={game?.id}
      onConfigure={(selectedId) => router.push({ pathname: '/lobbies/settings/[gameId]', params: { gameId: selectedId } })}
      onBack={() => {
        if (router.canGoBack()) router.back();
        else router.replace({ pathname: '/lobbies/[mode]', params: { mode: 'city' } });
      }}
    />
  );
}
