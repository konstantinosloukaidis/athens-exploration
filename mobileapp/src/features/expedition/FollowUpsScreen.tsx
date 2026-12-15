import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';
import Button from '../../components/Button';
import Card from '../../components/Card';
import Notice from '../../components/Notice';
import type { ExpeditionFollowUp } from '../../models/playSession';
import { sharedStyles } from '../../theme/styles';
import { optionalFollowUpsStyles as styles } from './optionalFollowUps.styles';

type Props = {
  question: ExpeditionFollowUp;
  loading: boolean;
  locked?: boolean;
  onAnswer(position: number): void;
  onContinue(): void;
  onSkip(): void;
};

export default function FollowUpsScreen({ question, loading, locked = false, onAnswer, onContinue, onSkip }: Props) {
  const { t } = useTranslation();
  const disabled = loading || locked;
  const answered = question.selectedOptionPosition !== null;
  const correct = answered && question.selectedOptionPosition === question.correctOptionPosition;
  return (
    <Card style={styles.card}>
      <Text style={[sharedStyles.body, styles.description]}>{t('expedition.followUps.description')}</Text>
      <Text style={[sharedStyles.heading, styles.question]}>{question.prompt}</Text>
      <Text style={[sharedStyles.label, styles.choose]}>{t('expedition.followUps.choose')}</Text>
      <View style={styles.options}>
        {question.options.map((option) => {
          const selected = question.selectedOptionPosition === option.position;
          const revealCorrect = answered && question.correctOptionPosition === option.position;
          return (
            <Button
              key={option.position}
              label={option.text}
              variant={selected || revealCorrect ? 'secondary' : 'outline'}
              icon={revealCorrect ? 'check-circle' : selected ? 'radio-button-checked' : undefined}
              disabled={disabled || answered}
              onPress={() => onAnswer(option.position)}
              style={styles.option}
              labelStyle={styles.optionLabel}
            />
          );
        })}
      </View>
      {answered && (
        <Notice
          icon={correct ? 'check-circle' : 'error'}
          title={t(correct ? 'expedition.followUps.correct' : 'expedition.followUps.incorrect')}
          description={question.explanation ?? ''}
          tone={correct ? 'neutral' : 'error'}
        />
      )}
      <View style={styles.actions}>
        <Button
          label={t('expedition.followUps.skip')}
          variant="outline"
          disabled={loading}
          onPress={onSkip}
          style={styles.action}
        />
        <Button
          label={t('expedition.followUps.continue')}
          disabled={disabled || !answered}
          onPress={onContinue}
          style={styles.action}
        />
      </View>
    </Card>
  );
}
