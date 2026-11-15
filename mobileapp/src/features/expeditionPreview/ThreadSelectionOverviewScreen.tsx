import { useTranslation } from 'react-i18next';
import { ScrollView, Text, View } from 'react-native';
import Badge from '../../components/Badge';
import Button from '../../components/Button';
import Card from '../../components/Card';
import Notice from '../../components/Notice';
import { sharedStyles } from '../../theme/styles';
import type { PreviewLocationId, PreviewThread, PreviewThreadId } from './previewData';
import { threadSelectionOverviewStyles as styles } from '../expedition/threadSelectionOverview.styles';

type ThreadSelectionOverviewScreenProps = {
  activeThreadId: PreviewThreadId;
  threads: PreviewThread[];
  completedLocationIds: PreviewLocationId[];
  onSelectThread(id: PreviewThreadId): void;
  onContinue(): void;
};

export function ThreadSelectionOverviewScreen({
  activeThreadId,
  threads,
  completedLocationIds,
  onSelectThread,
  onContinue,
}: ThreadSelectionOverviewScreenProps) {
  const { t } = useTranslation();

  return (
    <ScrollView style={sharedStyles.fill} contentContainerStyle={sharedStyles.content} showsVerticalScrollIndicator={false}>
      <Text style={[sharedStyles.heading, styles.title]}>{t('expeditionPreview.threads.title')}</Text>
      <Text style={[sharedStyles.body, styles.description]}>{t('expeditionPreview.threads.description')}</Text>
      <Notice
        icon="info"
        title={t('expeditionPreview.common.previewLabel')}
        description={t('expeditionPreview.common.simulationNotice')}
      />

      <View style={styles.threads}>
        {threads.map((thread) => {
          const completed = thread.locationIds.filter((id) => completedLocationIds.includes(id)).length;
          const total = thread.locationIds.length;
          const complete = completed === total;
          const active = thread.id === activeThreadId && !complete;
          const statusLabel = active
            ? t('expeditionPreview.threads.active')
            : complete
              ? t('expeditionPreview.threads.complete')
              : t('expeditionPreview.threads.available');

          return (
            <Card key={thread.id} style={[styles.threadCard, active && styles.activeThreadCard]}>
              <View style={styles.threadHeading}>
                <Text style={[sharedStyles.heading, styles.threadTitle]}>{t(thread.titleKey)}</Text>
                <Badge
                  label={statusLabel}
                  tone={active ? 'success' : complete ? 'highlight' : 'muted'}
                />
              </View>
              <Text style={[sharedStyles.body, styles.progress]}>
                {t('expeditionPreview.threads.progress', { completed, total })}
              </Text>
              {!active && !complete && (
                <Button
                  label={t('expeditionPreview.threads.activate')}
                  variant="outline"
                  onPress={() => onSelectThread(thread.id)}
                  style={styles.activateAction}
                />
              )}
            </Card>
          );
        })}
      </View>

      <View style={styles.actions}>
        <Text style={[sharedStyles.body, styles.limit]}>{t('expeditionPreview.threads.limit')}</Text>
        <Button
          label={t('expeditionPreview.threads.continue')}
          icon="arrow-forward"
          iconPosition="end"
          onPress={onContinue}
          disabled={!threads.some((thread) => thread.id === activeThreadId
            && thread.locationIds.some((id) => !completedLocationIds.includes(id)))}
        />
      </View>
    </ScrollView>
  );
}

export default ThreadSelectionOverviewScreen;
