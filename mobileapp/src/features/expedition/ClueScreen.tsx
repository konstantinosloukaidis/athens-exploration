import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';
import Button from '../../components/Button';
import Card from '../../components/Card';
import Notice from '../../components/Notice';
import type { ExpeditionLocation } from '../../models/playSession';
import { sharedStyles } from '../../theme/styles';
import { threadDetailStyles as styles } from './threadDetail.styles';

type Props = {
  location: ExpeditionLocation;
  totalLocations: number;
  loading: boolean;
  locked?: boolean;
  onVerifyArrival(): void;
  onContinue(): void;
};

export default function ClueScreen({ location, totalLocations, loading, locked = false, onVerifyArrival, onContinue }: Props) {
  const { t } = useTranslation();
  const explanation = location.explanation?.trim();
  const disabled = loading || locked;
  return (
    <>
      <Text style={[sharedStyles.detail, styles.question]}>
        {t('expedition.clue.location', { current: location.position, total: totalLocations })}
      </Text>
      <Card style={styles.clueCard}>
        <Text style={[sharedStyles.body, styles.clueText]}>{location.clue}</Text>
        <Text style={[sharedStyles.detail, styles.status]}>
          {t(location.completed ? 'expedition.clue.verified' : 'expedition.clue.pending')}
        </Text>
      </Card>
      {location.completed && explanation ? (
        <Notice
          icon="info"
          title={t('expedition.clue.explanationTitle')}
          description={explanation}
          tone="neutral"
        />
      ) : null}
      <View style={styles.actions}>
        <Button
          label={t(location.completed ? 'expedition.clue.continue' : 'expedition.clue.verify')}
          disabled={disabled}
          onPress={location.completed ? onContinue : onVerifyArrival}
        />
      </View>
    </>
  );
}
