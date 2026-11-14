import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import PersonalLobbiesScreen from '../../src/features/lobbies/PersonalLobbiesScreen';
import { cityLobbyPreviews, museumLobbyPreviews } from '../../src/features/lobbies/previewData';
import type { LobbyMode } from '../../src/features/lobbies/types';

export default function PersonalLobbiesRoute() {
  const { mode } = useLocalSearchParams<{ mode?: string }>();
  const router = useRouter();

  if (mode !== 'city' && mode !== 'museum') return <Redirect href="/" />;

  const lobbyMode: LobbyMode = mode;
  return (
    <PersonalLobbiesScreen
      mode={lobbyMode}
      lobbies={mode === 'city' ? cityLobbyPreviews : museumLobbyPreviews}
      onCreateLobby={mode === 'city' ? () => router.push('/lobbies/create') : undefined}
      onJoinLobby={() => router.push({ pathname: '/lobbies/join', params: { mode: lobbyMode } })}
      onSelectMode={(selectedMode) =>
        router.push({ pathname: '/lobbies/[mode]', params: { mode: selectedMode } })
      }
    />
  );
}
