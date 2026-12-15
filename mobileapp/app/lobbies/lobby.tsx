import { Redirect, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Share } from 'react-native';
import { ApiError } from '../../src/api/client';
import { LobbiesApi } from '../../src/api/lobbies';
import { getSessionClient } from '../../src/api/sessionClient';
import LobbyRoomScreen from '../../src/features/lobbies/LobbyRoomScreen';
import type { LobbyDetails } from '../../src/models/lobby';
import { useAuthStore } from '../../src/stores/authStore';
import { useLobbyStore } from '../../src/stores/lobbyStore';

export default function LobbyRoomRoute() {
  const { lobbyId } = useLocalSearchParams();
  const { t } = useTranslation();
  const router = useRouter();
  const id = typeof lobbyId === 'string' && /^[1-9][0-9]*$/.test(lobbyId) ? Number(lobbyId) : undefined;
  const validId = id !== undefined && Number.isSafeInteger(id);
  const lobbiesApi = useMemo(() => new LobbiesApi(getSessionClient()), []);
  const accountId = useAuthStore((state) => state.account?.id);
  const details = useLobbyStore((state) => state.details);
  const setDetails = useLobbyStore((state) => state.setDetails);
  const playSessionId = details?.game?.mode === 'city' ? details.playSessionId : null;
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>();
  const [invitationToken, setInvitationToken] = useState<string>();
  const [invitationLoading, setInvitationLoading] = useState(false);
  const [invitationError, setInvitationError] = useState<string>();
  const [invitationCopied, setInvitationCopied] = useState(false);

  const request = useCallback(async (action: () => Promise<LobbyDetails>) => {
    setLoading(true);
    setError(undefined);
    try {
      setDetails(await action());
    } catch (failure: unknown) {
      setError(failure instanceof ApiError
        ? failure.detail || t('api.requestFailed', { status: failure.status })
        : t('api.networkFailed'));
    } finally {
      setLoading(false);
    }
  }, [setDetails, t]);

  useFocusEffect(useCallback(() => {
    if (!validId || id === undefined) return;
    setDetails(null);
    setInvitationToken(undefined);
    setInvitationError(undefined);
    setInvitationCopied(false);
    void request(() => lobbiesApi.details(id));
  }, [validId, id, lobbiesApi, request, setDetails]));

  const loadInvitation = useCallback(async () => {
    if (!validId || id === undefined) return;
    setInvitationLoading(true);
    setInvitationError(undefined);
    setInvitationCopied(false);
    try {
      const result = await lobbiesApi.invitation(id);
      setInvitationToken(result.invitationToken);
    } catch (failure: unknown) {
      setInvitationError(failure instanceof ApiError
        ? failure.detail || t('api.requestFailed', { status: failure.status })
        : t('api.networkFailed'));
    } finally {
      setInvitationLoading(false);
    }
  }, [validId, id, lobbiesApi, t]);

  const copyInvitation = useCallback(async () => {
    if (!invitationToken) return;
    const clipboard = typeof navigator !== 'undefined' ? navigator.clipboard : undefined;
    if (clipboard?.writeText) {
      await clipboard.writeText(invitationToken).catch(() => undefined);
      setInvitationCopied(true);
      return;
    }
    await Share.share({ message: invitationToken }).catch(() => undefined);
  }, [invitationToken]);

  const shareInvitation = useCallback(async () => {
    if (!invitationToken) return;
    await Share.share({
      message: t('lobbyRoom.shareMessage', { token: invitationToken }),
    }).catch(() => undefined);
  }, [invitationToken, t]);

  if (!validId || id === undefined) return <Redirect href="/lobbies" />;

  return (
    <LobbyRoomScreen
      details={details?.id === id ? details : null}
      currentAccountId={accountId ?? 0}
      loading={loading}
      error={error}
      invitationToken={invitationToken}
      invitationLoading={invitationLoading}
      invitationError={invitationError}
      invitationCopied={invitationCopied}
      onRetry={() => request(() => lobbiesApi.details(id))}
      onSetReadiness={(ready) => request(() => lobbiesApi.setReadiness(id, ready))}
      onStart={() => request(() => lobbiesApi.start(id))}
      onEnter={playSessionId
        ? () => router.push({ pathname: '/play/threads', params: { sessionId: playSessionId } })
        : undefined}
      onLoadInvitation={loadInvitation}
      onCopyInvitation={copyInvitation}
      onShareInvitation={shareInvitation}
    />
  );
}
