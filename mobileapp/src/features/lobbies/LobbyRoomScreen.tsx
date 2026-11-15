import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, Text, View } from 'react-native';
import Badge from '../../components/Badge';
import Button from '../../components/Button';
import Card from '../../components/Card';
import DetailRow from '../../components/DetailRow';
import Notice from '../../components/Notice';
import type { PreparedGame } from '../../models/game';
import type { LobbyDetails } from '../../models/lobby';
import { sharedStyles } from '../../theme/styles';
import { lobbyRoomStyles as styles } from './lobbyRoom.styles';

type LobbyRoomScreenProps = {
  details: LobbyDetails | null;
  game: PreparedGame | null;
  currentAccountId: number;
  loading: boolean;
  loadError?: string;
  mutationError?: string;
  mutating: boolean;
  onRetry(): void;
  onSetReadiness(ready: boolean): void;
  onStart(): void;
};

const statusKeys: Record<string, string> = {
  waiting: 'lobbyRoom.statusWaiting',
  inRoute: 'lobbyRoom.statusInRoute',
};

export default function LobbyRoomScreen({
  details,
  game: loadedGame,
  currentAccountId,
  loading,
  loadError,
  mutationError,
  mutating,
  onRetry,
  onSetReadiness,
  onStart,
}: LobbyRoomScreenProps) {
  const { t } = useTranslation();
  const retry = <Button label={t('api.retry')} onPress={onRetry} style={styles.action} />;
  const body = (children: ReactNode) => (
    <ScrollView style={sharedStyles.fill} contentContainerStyle={sharedStyles.content} showsVerticalScrollIndicator={false}>
      <Text style={[sharedStyles.heading, styles.heading]}>{t('lobbyRoom.title')}</Text>
      {children}
    </ScrollView>
  );

  if (!details) {
    return body(
      loadError ? (
        <>
          <Notice icon="error" title={t('api.requestFailedTitle')} description={loadError} tone="error" />
          {retry}
        </>
      ) : (
        <Text style={sharedStyles.body}>{loading ? t('lobbyRoom.loading') : t('api.loading')}</Text>
      ),
    );
  }

  // Never show settings for a version other than the one the lobby selected.
  const game =
    loadedGame && details.game && loadedGame.id === details.game.id && loadedGame.version === details.game.version
      ? loadedGame
      : null;
  const currentParticipant = details.participants.find((participant) => participant.accountId === currentAccountId);
  const started = details.playSessionId !== null || details.status === 'inRoute';
  const canSetReadiness = game?.mode === 'city' && !!currentParticipant && !started;
  const canStart = !!game && !!currentParticipant?.gameMaster && details.everyoneReady && !started;
  let otherNumber = 0;

  return body(
    <>
      {loadError && (
        <>
          <Notice icon="error" title={t('api.requestFailedTitle')} description={loadError} tone="error" />
          {retry}
        </>
      )}

      {loading && <Text style={sharedStyles.body}>{t('lobbyRoom.loading')}</Text>}
      <Card style={styles.section}>
        <DetailRow icon="schedule" label={t('lobbyRoom.status')} value={t(statusKeys[details.status] ?? 'lobbyRoom.statusUnknown')} />
        <Text style={sharedStyles.label}>{t('lobbyRoom.game')}</Text>
        {game ? (
          <>
            <Text style={sharedStyles.heading}>{game.title}</Text>
            <View style={styles.badges}>
              <Badge label={t(`lobbies.${game.mode}Tab`)} tone="highlight" />
              <Badge label={t('lobbyRoom.version', { version: game.version })} />
            </View>
            <DetailRow
              icon="timer"
              label={t('gameSettings.duration')}
              value={t('gameCatalog.duration', { minutes: game.settings.durationMinutes })}
            />
            <DetailRow
              icon="group"
              label={t('gameSettings.capacity')}
              value={t('gameSettings.capacityValue', { count: game.settings.playerCapacity })}
            />
            <DetailRow
              icon="groups"
              label={t('gameSettings.party')}
              value={t('gameSettings.partyValue', { players: game.settings.playersPerTeam, teams: game.settings.teamCount })}
            />
            {game.mode === 'city' ? (
              <DetailRow
                icon="alt-route"
                label={t('gameSettings.activeThreads')}
                value={t('gameSettings.activeThreadValue', { count: game.settings.maxActiveThreads })}
              />
            ) : (
              <DetailRow icon="quiz" label={t('gameSettings.questions')} value={t('gameSettings.questionCount', { count: game.settings.questionCount })} />
            )}
          </>
        ) : (
          <Notice
            icon="info"
            title={t('lobbyRoom.game')}
            description={t(details.game ? 'lobbyRoom.versionUnavailable' : 'lobbyRoom.unconfigured')}
            tone={details.game ? 'error' : 'neutral'}
          />
        )}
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

      {started && (
        <Notice
          icon="flag"
          title={t('lobbyRoom.started')}
          description={details.playSessionId !== null ? t('lobbyRoom.session', { id: details.playSessionId }) : t('lobbyRoom.startedNoSession')}
        />
      )}
      {mutationError && <Notice icon="error" title={t('api.requestFailedTitle')} description={mutationError} tone="error" />}

      {canSetReadiness && currentParticipant && (
        <Button
          label={t(currentParticipant.ready ? 'lobbyRoom.markNotReady' : 'lobbyRoom.markReady')}
          variant="outline"
          disabled={mutating}
          onPress={() => onSetReadiness(!currentParticipant.ready)}
          style={styles.action}
        />
      )}
      {!!game && !started && !!currentParticipant?.gameMaster && !details.everyoneReady && (
        <Text style={sharedStyles.body}>{t('lobbyRoom.waitingForReady')}</Text>
      )}
      {canStart && <Button label={t('lobbyRoom.start')} disabled={mutating} onPress={onStart} style={styles.action} />}
    </>,
  );
}
