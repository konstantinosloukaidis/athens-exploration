import { useMemo, useState } from 'react';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ApiError } from '../../src/api/client';
import { LobbiesApi } from '../../src/api/lobbies';
import { getSessionClient } from '../../src/api/sessionClient';
import JoinLobbyScreen from '../../src/features/lobbies/JoinLobbyScreen';
import { useLobbyModeStore } from '../../src/stores/lobbyModeStore';

export default function JoinLobbyRoute() {
  const router = useRouter();
  const { t } = useTranslation();
  const api = useMemo(() => new LobbiesApi(getSessionClient()), []);
  const setMode = useLobbyModeStore((state) => state.setMode);
  const refreshLobbies = useLobbyModeStore((state) => state.refreshLobbies);
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState<string>();

  return (
    <JoinLobbyScreen
      joining={joining}
      error={error}
      onJoin={async (invitationToken) => {
        setJoining(true);
        setError(undefined);
        try {
          const lobby = await api.join(invitationToken);
          if (lobby.game?.mode) setMode(lobby.game.mode);
          refreshLobbies();
          router.replace('/lobbies');
        } catch (requestError) {
          setError(requestError instanceof ApiError
            ? requestError.detail || t('api.requestFailed', { status: requestError.status })
            : t('api.networkFailed'));
        } finally {
          setJoining(false);
        }
      }}
      onBack={() => {
        if (router.canGoBack()) router.back();
        else router.replace('/lobbies');
      }}
    />
  );
}
