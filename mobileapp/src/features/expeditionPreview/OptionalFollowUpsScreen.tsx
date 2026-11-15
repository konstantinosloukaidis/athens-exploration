import { useTranslation } from 'react-i18next';
import { ScrollView, Text, View } from 'react-native';
import Button from '../../components/Button';
import Card from '../../components/Card';
import Notice from '../../components/Notice';
import { sharedStyles } from '../../theme/styles';
import type { PreviewFollowUp } from './previewData';
import { optionalFollowUpsStyles as styles } from '../expedition/optionalFollowUps.styles';

type OptionalFollowUpsScreenProps = {
  followUp: PreviewFollowUp;
  selectedOptionIndex?: number;
  answered: boolean;
  correctOptionIndex: number;
  onSelectOption(index: number): void;
  onContinueLocationPlay(): void;
  onSkip(): void;
};

export default function OptionalFollowUpsScreen({
  followUp,
  selectedOptionIndex,
  answered,
  correctOptionIndex,
  onSelectOption,
  onContinueLocationPlay,
  onSkip,
}: OptionalFollowUpsScreenProps) {
  const { t } = useTranslation();
  const hasSelection = selectedOptionIndex !== undefined;
  const answeredCorrectly = hasSelection && selectedOptionIndex === correctOptionIndex;

  return (
    <ScrollView
      style={sharedStyles.fill}
      contentContainerStyle={sharedStyles.content}
      showsVerticalScrollIndicator={false}
    >
      <Card style={styles.card}>
        <Text style={[sharedStyles.heading, styles.title]}>{t('expeditionPreview.followUps.title')}</Text>
        <Text style={[sharedStyles.body, styles.description]}>{t('expeditionPreview.followUps.description')}</Text>
        <Notice
          icon="info"
          title={t('expeditionPreview.common.previewLabel')}
          description={t('expeditionPreview.common.simulationNotice')}
        />
        <Text style={[sharedStyles.heading, styles.question]}>{t(followUp.questionKey)}</Text>
        <Text style={[sharedStyles.label, styles.choose]}>{t('expeditionPreview.followUps.choose')}</Text>

        <View style={styles.options}>
          {followUp.optionKeys.map((optionKey, index) => {
            const selected = selectedOptionIndex === index;
            const revealCorrect = answered && !answeredCorrectly && index === correctOptionIndex;

            return (
              <Button
                key={optionKey}
                label={t(optionKey)}
                onPress={() => onSelectOption(index)}
                disabled={answered}
                variant={selected || revealCorrect ? 'secondary' : 'outline'}
                icon={revealCorrect ? 'check-circle' : selected ? 'radio-button-checked' : undefined}
                style={styles.option}
                labelStyle={styles.optionLabel}
              />
            );
          })}
        </View>

        {answered && hasSelection && (
          <Notice
            icon={answeredCorrectly ? 'check-circle' : 'error'}
            title={t('expeditionPreview.followUps.title')}
            description={t(answeredCorrectly
              ? 'expeditionPreview.followUps.correct'
              : 'expeditionPreview.followUps.incorrect')}
            tone={answeredCorrectly ? 'neutral' : 'error'}
          />
        )}

        <View style={styles.actions}>
          <Button
            label={t('expeditionPreview.followUps.skip')}
            variant="outline"
            onPress={onSkip}
            disabled={answered}
            style={styles.action}
          />
          <Button
            label={t('expeditionPreview.followUps.continue')}
            icon="arrow-forward"
            iconPosition="end"
            onPress={onContinueLocationPlay}
            style={styles.action}
          />
        </View>
      </Card>
    </ScrollView>
  );
}
