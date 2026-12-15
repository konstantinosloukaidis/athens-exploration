import { useEffect, useMemo, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import PersonalLobbiesScreen from '../../src/features/lobbies/PersonalLobbiesScreen';
import { ApiError } from '../../src/api/client';
import { LobbiesApi } from '../../src/api/lobbies';
import { getSessionClient } from '../../src/api/sessionClient';
import type { LobbySummary } from '../../src/models/lobby';
import { parseLobbyMode, useLobbyModeStore } from '../../src/stores/lobbyModeStore';
import { useExpeditionPreviewStore } from '../../src/stores/expeditionPreviewStore';
import { useTranslation } from 'react-i18next';

export default function PersonalLobbiesRoute() {
  const router = useRouter();
  const { mode: modeParam } = useLocalSearchParams<{ mode?: string }>();
  const requestedMode = parseLobbyMode(modeParam);
  const { t } = useTranslation();
  const mode = useLobbyModeStore((state) => state.mode);
  const setMode = useLobbyModeStore((state) => state.setMode);
  const refreshVersion = useLobbyModeStore((state) => state.refreshVersion);
  const api = useMemo(() => new LobbiesApi(getSessionClient()), []);
  const [lobbies, setLobbies] = useState<LobbySummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>();
  const [retryVersion, setRetryVersion] = useState(0);

  useEffect(() => {
    if (requestedMode) setMode(requestedMode);
  }, [requestedMode, setMode]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(undefined);
    api.list(mode).then((result) => {
      if (active) setLobbies(result);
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
  }, [api, mode, refreshVersion, retryVersion, t]);

  return (
    <PersonalLobbiesScreen
      mode={mode}
      lobbies={lobbies}
      loading={loading}
      error={error}
      onRetry={() => setRetryVersion((version) => version + 1)}
      onCreateLobby={mode === 'city' ? () => router.push('/lobbies/create') : undefined}
      onJoinLobby={() => router.push('/lobbies/join')}
      onPreviewExpedition={() => {
        useExpeditionPreviewStore.getState().reset();
        router.push('/preview/lobby');
      }}
      onOpenLobby={(lobby) => router.push({
        pathname: '/lobbies/lobby',
        params: { lobbyId: String(lobby.id) },
      })}
      onSelectMode={setMode}
    />
  );
}
