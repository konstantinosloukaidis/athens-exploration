import { useTranslation } from 'react-i18next';
import { ScrollView, Text, View } from 'react-native';
import Button from '../../components/Button';
import Card from '../../components/Card';
import Notice from '../../components/Notice';
import { sharedStyles } from '../../theme/styles';
import { allLocationsCompletedStyles as styles } from '../expedition/allLocationsCompleted.styles';

type AllLocationsCompletedScreenProps = {
  completedLocationCount: number;
  totalLocationCount: number;
  sessionCapMinutes: number;
  followUpsAvailable: boolean;
  onOpenFollowUps(): void;
  onFinish(): void;
};

export default function AllLocationsCompletedScreen({
  completedLocationCount,
  totalLocationCount,
  sessionCapMinutes,
  followUpsAvailable,
  onOpenFollowUps,
  onFinish,
}: AllLocationsCompletedScreenProps) {
  const { t } = useTranslation();

  return (
    <ScrollView
      style={sharedStyles.fill}
      contentContainerStyle={sharedStyles.content}
      showsVerticalScrollIndicator={false}
    >
      <Text style={[sharedStyles.heading, styles.title]}>{t('expeditionPreview.finish.title')}</Text>
      <Notice
        icon="info"
        title={t('expeditionPreview.common.previewLabel')}
        description={t('expeditionPreview.common.simulationNotice')}
      />

      <Card style={styles.card}>
        <Text style={[sharedStyles.body, styles.description]}>{t('expeditionPreview.finish.description')}</Text>
        <Text style={[sharedStyles.detail, styles.progress]}>
          {t('expeditionPreview.finish.progress', {
            completed: completedLocationCount,
            total: totalLocationCount,
          })}
        </Text>
        <Text style={[sharedStyles.detail, styles.sessionCap]}>
          {t('gameCatalog.duration', { minutes: sessionCapMinutes })}
        </Text>

        <View style={styles.actions}>
          {followUpsAvailable && (
            <Button
              label={t('expeditionPreview.finish.followUps')}
              variant="outline"
              onPress={onOpenFollowUps}
            />
          )}
          <Button label={t('expeditionPreview.finish.finish')} onPress={onFinish} />
        </View>
      </Card>
    </ScrollView>
  );
}
