import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, Text, View } from 'react-native';
import Badge from '../../components/Badge';
import Button from '../../components/Button';
import Card from '../../components/Card';
import DetailRow from '../../components/DetailRow';
import Notice from '../../components/Notice';
import type { LobbyDetails } from '../../models/lobby';
import { sharedStyles } from '../../theme/styles';
import { lobbyRoomStyles as styles } from './lobbyRoom.styles';

type LobbyRoomScreenProps = {
  details: LobbyDetails | null;
  currentAccountId: number;
  loading: boolean;
  error?: string;
  invitationToken?: string;
  invitationLoading?: boolean;
  invitationError?: string;
  invitationCopied?: boolean;
  onRetry(): void;
  onSetReadiness(ready: boolean): void;
  onStart(): void;
  onEnter?: () => void;
  onLoadInvitation?: () => void;
  onCopyInvitation?: () => void;
  onShareInvitation?: () => void;
};

const statusKeys: Record<string, string> = {
  waiting: 'lobbyRoom.statusWaiting',
  inRoute: 'lobbyRoom.statusInRoute',
  playing: 'lobbyRoom.statusInRoute',
  finished: 'lobbyRoom.statusFinished',
};

export default function LobbyRoomScreen({
  details,
  currentAccountId,
  loading,
  error,
  invitationToken,
  invitationLoading,
  invitationError,
  invitationCopied,
  onRetry,
  onSetReadiness,
  onStart,
  onEnter,
  onLoadInvitation,
  onCopyInvitation,
  onShareInvitation,
}: LobbyRoomScreenProps) {
  const { t } = useTranslation();
  const failure = error && (
    <>
      <Notice icon="error" title={t('api.requestFailedTitle')} description={error} tone="error" />
      <Button label={t('api.retry')} disabled={loading} onPress={onRetry} style={styles.action} />
    </>
  );
  const body = (children: ReactNode) => (
    <ScrollView style={sharedStyles.fill} contentContainerStyle={sharedStyles.content} showsVerticalScrollIndicator={false}>
      <Text style={[sharedStyles.heading, styles.heading]}>{t('lobbyRoom.title')}</Text>
      {children}
    </ScrollView>
  );

  if (!details) {
    return body(
      failure || (
        <Text style={sharedStyles.body}>{loading ? t('lobbyRoom.loading') : t('api.loading')}</Text>
      ),
    );
  }

  const { game } = details;
  const currentParticipant = details.participants.find((participant) => participant.accountId === currentAccountId);
  const started = details.playSessionId !== null || details.status === 'inRoute';
  const canSetReadiness = game?.mode === 'city' && currentParticipant && !started;
  const canStart = game && currentParticipant?.gameMaster && details.everyoneReady && !started;
  let otherNumber = 0;

  return body(
    <>
      {failure}

      {loading && <Text style={sharedStyles.body}>{t('lobbyRoom.loading')}</Text>}
      <Card style={styles.section}>
        <DetailRow icon="schedule" label={t('lobbyRoom.status')} value={t(statusKeys[details.status] ?? 'lobbyRoom.statusUnknown')} />
        <Text style={sharedStyles.label}>{t('lobbyRoom.game')}</Text>
        {game ? (
          <>
            <Text style={sharedStyles.heading}>{game.title}</Text>
            <View style={styles.badges}>
              <Badge label={t(`lobbyRoom.${game.mode}Mode`)} tone="highlight" />
            </View>
          </>
        ) : (
          <Notice
            icon="info"
            title={t('lobbyRoom.game')}
            description={t('lobbyRoom.unconfigured')}
          />
        )}
        <DetailRow
          icon="group"
          label={t('lobbyRoom.capacity')}
          value={t('lobbyRoom.capacityValue', { count: details.capacity })}
        />
      </Card>

      <Card style={styles.section}>
        <Text style={sharedStyles.label}>{t('lobbyRoom.participants')}</Text>
        {details.participants.map((participant) => {
          const isYou = participant.accountId === currentAccountId;
          return (
            <View key={participant.accountId} style={styles.row}>
              <Text style={sharedStyles.body}>
                {isYou ? t('lobbyRoom.you') : t('lobbyRoom.explorer', { number: ++otherNumber })}
                {participant.gameMaster ? ` · ${t('lobbyRoom.gameMaster')}` : ''}
              </Text>
              <Badge
                label={t(participant.ready ? 'lobbyRoom.ready' : 'lobbyRoom.notReady')}
                tone={participant.ready ? 'highlight' : 'muted'}
              />
            </View>
          );
        })}
      </Card>

      {!started && (invitationToken || invitationError || onLoadInvitation) && (
        <Card style={styles.section}>
          <Text style={sharedStyles.label}>{t('lobbyRoom.invitationTitle')}</Text>
          {invitationError && (
            <Notice icon="error" title={t('api.requestFailedTitle')} description={invitationError} tone="error" />
          )}
          {invitationToken ? (
            <>
              <Text selectable style={styles.token}>{invitationToken}</Text>
              <Text style={sharedStyles.body}>{t('lobbyRoom.invitationHint')}</Text>
              {(onCopyInvitation || onShareInvitation) && (
                <View style={styles.invitationActions}>
                  {onCopyInvitation && (
                    <Button
                      label={t(invitationCopied ? 'lobbyRoom.invitationCopied' : 'lobbyRoom.copyInvitation')}
                      icon={invitationCopied ? 'check' : 'content-copy'}
                      variant="outline"
                      onPress={onCopyInvitation}
                      style={styles.invitationButton}
                    />
                  )}
                  {onShareInvitation && (
                    <Button
                      label={t('lobbyRoom.shareInvitation')}
                      icon="share"
                      variant="outline"
                      onPress={onShareInvitation}
                      style={styles.invitationButton}
                    />
                  )}
                </View>
              )}
            </>
          ) : onLoadInvitation ? (
            <Button
              label={t(invitationLoading ? 'lobbyRoom.loadingInvitation' : 'lobbyRoom.showInvitation')}
              icon="vpn-key"
              variant="outline"
              disabled={loading || Boolean(invitationLoading)}
              onPress={onLoadInvitation}
              style={styles.action}
            />
          ) : null}
        </Card>
      )}

      {started && (
        <Notice
          icon="flag"
          title={t(details.status === 'finished' ? 'lobbyRoom.statusFinished' : 'lobbyRoom.started')}
          description={details.playSessionId !== null ? t('lobbyRoom.session', { id: details.playSessionId }) : t('lobbyRoom.startedNoSession')}
        />
      )}
      {canSetReadiness && currentParticipant && (
        <Button
          label={t(currentParticipant.ready ? 'lobbyRoom.markNotReady' : 'lobbyRoom.markReady')}
          variant="outline"
          disabled={loading}
          onPress={() => onSetReadiness(!currentParticipant.ready)}
          style={styles.action}
        />
      )}
      {game && !started && currentParticipant?.gameMaster && !details.everyoneReady && (
        <Text style={sharedStyles.body}>{t('lobbyRoom.waitingForReady')}</Text>
      )}
      {canStart && <Button label={t('lobbyRoom.start')} disabled={loading} onPress={onStart} style={styles.action} />}
      {started && onEnter && (
        <Button label={t('lobbyRoom.enter')} disabled={loading} onPress={onEnter} style={styles.action} />
      )}
    </>,
  );
}
