import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';
import Badge from '../../components/Badge';
import Button from '../../components/Button';
import Card from '../../components/Card';
import type { PlaySessionDetails } from '../../models/playSession';
import { sharedStyles } from '../../theme/styles';
import { allLocationsCompletedStyles as styles } from './allLocationsCompleted.styles';

type Props = {
  session: PlaySessionDetails;
  loading: boolean;
  locked?: boolean;
  expired?: boolean;
  onFollowUps(): void;
  onFinish(): void;
};

export default function FinishScreen({ session, loading, locked = false, expired = false, onFollowUps, onFinish }: Props) {
  const { t } = useTranslation();
  const isExpired = session.status === 'expired' || (expired && session.status !== 'finished');
  const closed = session.status === 'finished' || isExpired;
  const completed = session.threads.reduce((sum, thread) => sum + thread.completedLocations, 0);
  const total = session.threads.reduce((sum, thread) => sum + thread.totalLocations, 0);
  const followUpsAvailable = session.followUps.some((question) => question.selectedOptionPosition === null);
  const answeredFollowUps = session.followUps.filter((question) => question.selectedOptionPosition !== null).length;
  return (
    <>
      <Card style={styles.card}>
        <Text style={[sharedStyles.body, styles.description]}>
          {t(`expedition.finish.${isExpired ? 'expired' : session.status === 'finished' ? 'finished' : 'description'}`)}
        </Text>
        <Text style={[sharedStyles.detail, styles.progress]}>{t('expedition.progress', { completed, total })}</Text>
        <Text style={[sharedStyles.detail, styles.sessionCap]}>
          {t('gameCatalog.duration', { minutes: session.durationMinutes })}
        </Text>
        <View style={styles.actions}>
          {!closed && followUpsAvailable && (
            <Button label={t('expedition.finish.followUps')} variant="outline" disabled={loading || locked} onPress={onFollowUps} />
          )}
          <Button
            label={t(closed ? 'expedition.finish.back' : 'expedition.finish.finish')}
            disabled={loading || (!closed && locked)}
            onPress={onFinish}
          />
        </View>
      </Card>
      {closed && (
        <Card style={styles.resultsCard}>
          <Text style={[sharedStyles.heading, styles.resultsHeading]}>{t('expedition.finish.resultsTitle')}</Text>
          {session.locations.map((location) => (
            <View key={location.id} style={styles.locationRow}>
              <Text style={[sharedStyles.body, styles.locationLabel]}>
                {t('expedition.finish.locationLabel', { thread: location.threadPosition, location: location.position })}
              </Text>
              <Badge
                label={t(location.completed ? 'expedition.finish.locationCompleted' : 'expedition.finish.locationUnfinished')}
                tone={location.completed ? 'highlight' : 'muted'}
              />
            </View>
          ))}
          {session.followUps.length > 0 && (
            <Text style={[sharedStyles.detail, styles.followUpsSummary]}>
              {t('expedition.finish.followUpsSummary', { answered: answeredFollowUps, total: session.followUps.length })}
            </Text>
          )}
        </Card>
      )}
    </>
  );
}
