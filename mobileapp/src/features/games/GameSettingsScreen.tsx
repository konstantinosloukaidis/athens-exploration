import { useTranslation } from 'react-i18next';
import { ScrollView, Text, View } from 'react-native';
import AppChrome from '../../components/AppChrome';
import Badge from '../../components/Badge';
import Button from '../../components/Button';
import Card from '../../components/Card';
import DetailRow from '../../components/DetailRow';
import IconButton from '../../components/IconButton';
import Notice from '../../components/Notice';
import PageHeading from '../../components/PageHeading';
import type { PreparedGame } from '../../models/game';
import { sharedStyles } from '../../theme/styles';
import { gameSettingsStyles as styles } from './gameSettings.styles';

type GameSettingsScreenProps = {
  game?: PreparedGame;
  loading: boolean;
  creating: boolean;
  error?: string;
  onRetry?(): void;
  onCreate(): void;
  onChangeGame(): void;
};

export default function GameSettingsScreen({
  game,
  loading,
  creating,
  error,
  onRetry,
  onCreate,
  onChangeGame,
}: GameSettingsScreenProps) {
  const { t } = useTranslation();

  return (
    <AppChrome activeTab="lobbies">
      <ScrollView style={sharedStyles.fill} contentContainerStyle={sharedStyles.spaciousContent} showsVerticalScrollIndicator={false}>
        <PageHeading
          backLabel={t('gameSettings.back')}
          onBack={onChangeGame}
          badge={t('gameCatalog.step', { current: 3, total: 4 })}
          title={t('gameSettings.title')}
          description={t('gameSettings.description')}
        />
        {loading ? (
          <Text style={sharedStyles.body}>{t('api.loading')}</Text>
        ) : error && !game ? (
          <>
            <Notice icon="error" title={t('api.requestFailedTitle')} description={error} tone="error" />
            <Button label={t('api.retry')} onPress={onRetry} style={styles.confirmButton} />
          </>
        ) : game ? (
          <>
            <Card style={styles.gameCard}>
              <View style={styles.gameHeading}>
                <View style={sharedStyles.fill}>
                  <Text style={[sharedStyles.heading, styles.gameTitle]}>{game.title}</Text>
                  <Text style={sharedStyles.body}>{game.description}</Text>
                </View>
                <IconButton icon="edit" label={t('gameSettings.changeGame')} onPress={onChangeGame} />
              </View>
              <View style={styles.stats}>
                {game.mode === 'city' ? (
                  <>
                    <DetailRow
                      icon="alt-route"
                      label={t('gameSettings.threads')}
                      value={t('gameSettings.threadCount', { count: game.settings.threadCount })}
                    />
                    <DetailRow
                      icon="flag"
                      label={t('gameSettings.checkpoints')}
                      value={t('gameSettings.siteCount', {
                        count: game.settings.locationsPerThread.reduce((total, count) => total + count, 0),
                      })}
                    />
                  </>
                ) : (
                  <DetailRow
                    icon="quiz"
                    label={t('gameSettings.questions')}
                    value={t('gameSettings.questionCount', { count: game.settings.questionCount })}
                  />
                )}
                <DetailRow
                  icon="schedule"
                  label={t('gameSettings.duration')}
                  value={t('gameCatalog.duration', { minutes: game.settings.durationMinutes })}
                />
                <DetailRow
                  icon="groups"
                  label={t('gameSettings.capacity')}
                  value={t('gameSettings.capacityValue', { count: game.settings.playerCapacity })}
                />
              </View>
            </Card>
            <View style={styles.parameters}>
              <View style={styles.sectionHeading}>
                <Text style={[sharedStyles.heading, styles.sectionTitle]}>{t('gameSettings.parameters')}</Text>
                <Badge label={t('gameSettings.fixed')} tone="success" />
              </View>
              {game.mode === 'city' && (
                <Card style={styles.parameterCard}>
                  <DetailRow
                    stacked
                    icon="alt-route"
                    label={t('gameSettings.activeThreads')}
                    value={t('gameSettings.activeThreadValue', { count: game.settings.maxActiveThreads })}
                  />
                </Card>
              )}
              <Card style={styles.parameterCard}>
                <DetailRow
                  stacked
                  icon="groups"
                  label={t('gameSettings.party')}
                  value={t('gameSettings.partyValue', {
                    teams: game.settings.teamCount,
                    players: game.settings.playersPerTeam,
                  })}
                />
              </Card>
              <Card style={styles.parameterCard}>
                <DetailRow
                  stacked
                  icon="hourglass-bottom"
                  label={t('gameSettings.sessionCap')}
                  value={t('gameCatalog.duration', { minutes: game.settings.durationMinutes })}
                />
              </Card>
            </View>
            {error && <Notice icon="error" title={t('api.requestFailedTitle')} description={error} tone="error" />}
            <View style={styles.confirmation}>
              <Button
                label={t('gameSettings.confirm')}
                icon="arrow-forward"
                iconPosition="end"
                onPress={onCreate}
                disabled={creating}
                style={styles.confirmButton}
                labelStyle={styles.confirmLabel}
              />
            </View>
          </>
        ) : null}
      </ScrollView>
    </AppChrome>
  );
}
