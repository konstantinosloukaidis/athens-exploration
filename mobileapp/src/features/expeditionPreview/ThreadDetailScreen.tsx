import { useTranslation } from 'react-i18next';
import { ScrollView, Text, View } from 'react-native';
import Button from '../../components/Button';
import Card from '../../components/Card';
import Notice from '../../components/Notice';
import { sharedStyles } from '../../theme/styles';
import type { PreviewLocation } from './previewData';
import { threadDetailStyles as styles } from '../expedition/threadDetail.styles';

type ThreadDetailScreenProps = {
  location: PreviewLocation;
  questionNumber: number;
  questionCount: number;
  completed: boolean;
  onSimulateArrival(): void;
  onBack(): void;
};

export function ThreadDetailScreen({
  location,
  questionNumber,
  questionCount,
  completed,
  onSimulateArrival,
  onBack,
}: ThreadDetailScreenProps) {
  const { t } = useTranslation();

  return (
    <ScrollView style={sharedStyles.fill} contentContainerStyle={sharedStyles.content} showsVerticalScrollIndicator={false}>
      <Text style={[sharedStyles.heading, styles.title]}>{t('expeditionPreview.clue.title')}</Text>
      <Text style={[sharedStyles.detail, styles.question]}>
        {t('expeditionPreview.clue.question', { current: questionNumber, total: questionCount })}
      </Text>
      <Notice
        icon="info"
        title={t('expeditionPreview.common.previewLabel')}
        description={t('expeditionPreview.common.simulationNotice')}
      />

      <Card style={styles.clueCard}>
        {completed && (
          <Text style={[sharedStyles.heading, styles.location]}>{t(location.titleKey)}</Text>
        )}
        <Text style={[sharedStyles.body, styles.clueText]}>{t(location.clueKey)}</Text>
        <Text style={[sharedStyles.detail, styles.status]}>
          {t(completed ? 'expeditionPreview.clue.arrivalSimulated' : 'expeditionPreview.clue.arrivalPending')}
        </Text>
      </Card>

      <View style={styles.actions}>
        {!completed ? (
          <Button label={t('expeditionPreview.clue.simulateArrival')} onPress={onSimulateArrival} />
        ) : (
          <Button
            label={t('expeditionPreview.clue.continue')}
            icon="arrow-forward"
            iconPosition="end"
            onPress={onBack}
          />
        )}
      </View>
    </ScrollView>
  );
}

export default ThreadDetailScreen;
