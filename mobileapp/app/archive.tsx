import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ApiError } from '../src/api/client';
import { LobbiesApi } from '../src/api/lobbies';
import { getSessionClient } from '../src/api/sessionClient';
import ArchiveScreen from '../src/features/archive/ArchiveScreen';
import type { LobbySummary } from '../src/models/lobby';
import { parseLobbyMode, useLobbyModeStore } from '../src/stores/lobbyModeStore';

export default function ArchiveRoute() {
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

  const load = useCallback(() => {
    let active = true;
    setLoading(true);
    setError(undefined);
    api.list(mode).then((result) => {
      if (active) setLobbies(result.filter((lobby) => lobby.status === 'finished'));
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

  useFocusEffect(load);

  return (
    <ArchiveScreen
      mode={mode}
      lobbies={lobbies}
      loading={loading}
      error={error}
      onSelectMode={setMode}
      onRetry={() => setRetryVersion((version) => version + 1)}
      onOpenLobby={(lobby) => router.push({
        pathname: '/lobbies/lobby',
        params: { lobbyId: String(lobby.id) },
      })}
    />
  );
}
