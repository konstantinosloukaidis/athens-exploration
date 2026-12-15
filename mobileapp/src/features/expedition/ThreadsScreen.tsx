import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';
import Badge from '../../components/Badge';
import Button from '../../components/Button';
import Card from '../../components/Card';
import type { PlaySessionDetails } from '../../models/playSession';
import { sharedStyles } from '../../theme/styles';
import { threadSelectionOverviewStyles as styles } from './threadSelectionOverview.styles';

type Props = {
  session: PlaySessionDetails;
  loading: boolean;
  locked?: boolean;
  onSelectThread(position: number): void;
  onContinue(): void;
};

export default function ThreadsScreen({ session, loading, locked = false, onSelectThread, onContinue }: Props) {
  const { t, i18n } = useTranslation();
  const disabled = loading || locked;
  return (
    <>
      <Text style={sharedStyles.heading}>{session.title}</Text>
      <Text style={[sharedStyles.body, styles.description]}>{t('expedition.threads.description')}</Text>
      <Text style={sharedStyles.detail}>
        {t('expedition.deadline', { time: new Date(session.deadline).toLocaleTimeString(i18n.language) })}
      </Text>
      <View style={styles.threads}>
        {session.threads.map((thread) => {
          const complete = thread.completedLocations === thread.totalLocations;
          const active = thread.position === session.activeThreadPosition && !complete;
          return (
            <Card key={thread.position} style={[styles.threadCard, active && styles.activeThreadCard]}>
              <View style={styles.threadHeading}>
                <Text style={[sharedStyles.heading, styles.threadTitle]}>
                  {t('expedition.threads.thread', { number: thread.position })}
                </Text>
                <Badge
                  label={t(`expedition.threads.${complete ? 'complete' : active ? 'active' : 'available'}`)}
                  tone={active ? 'success' : complete ? 'highlight' : 'muted'}
                />
              </View>
              <Text style={[sharedStyles.body, styles.progress]}>
                {t('expedition.progress', { completed: thread.completedLocations, total: thread.totalLocations })}
              </Text>
              {!active && !complete && (
                <Button
                  label={t('expedition.threads.activate')}
                  variant="outline"
                  disabled={disabled}
                  onPress={() => onSelectThread(thread.position)}
                />
              )}
            </Card>
          );
        })}
      </View>
      <View style={styles.actions}>
        <Text style={[sharedStyles.body, styles.limit]}>{t('expedition.threads.limit')}</Text>
        <Button
          label={t('expedition.threads.continue')}
          icon="arrow-forward"
          iconPosition="end"
          disabled={disabled || session.currentLocationId === null}
          onPress={onContinue}
        />
      </View>
    </>
  );
}
