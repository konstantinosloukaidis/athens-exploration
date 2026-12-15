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
  gpsAccuracyMeters?: number | null;
  gpsAcquiring?: boolean;
  gpsUncertain?: boolean;
  permissionBlocked?: boolean;
  onOpenSettings?(): void;
  onRecalibrate?(): void;
  onVerifyArrival(): void;
  onContinue(): void;
};

export default function ClueScreen({
  location,
  totalLocations,
  loading,
  locked = false,
  gpsAccuracyMeters,
  gpsAcquiring,
  gpsUncertain,
  permissionBlocked,
  onOpenSettings,
  onRecalibrate,
  onVerifyArrival,
  onContinue,
}: Props) {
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
        {!location.completed && (gpsAcquiring || gpsAccuracyMeters !== undefined) && (
          <Text style={[sharedStyles.detail, styles.status]}>
            {gpsAcquiring
              ? t('location.acquiring')
              : typeof gpsAccuracyMeters === 'number'
                ? t('location.ready', { meters: Math.round(gpsAccuracyMeters) })
                : t('location.readyNoAccuracy')}
          </Text>
        )}
        {!location.completed && !gpsAcquiring && gpsUncertain && (
          <Text style={[sharedStyles.detail, styles.status]}>
            {t('location.uncertain')}
          </Text>
        )}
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
        {!location.completed && !gpsAcquiring && gpsUncertain && onRecalibrate && (
          <Button
            label={t('location.recalibrate')}
            variant="outline"
            disabled={loading}
            onPress={onRecalibrate}
          />
        )}
        {!location.completed && permissionBlocked && onOpenSettings && (
          <Button
            label={t('location.openSettings')}
            variant="outline"
            disabled={loading}
            onPress={onOpenSettings}
          />
        )}
      </View>
    </>
  );
}
