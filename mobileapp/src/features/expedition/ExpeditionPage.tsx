import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, Text } from 'react-native';
import Button from '../../components/Button';
import DetailRow from '../../components/DetailRow';
import Notice from '../../components/Notice';
import { sharedStyles } from '../../theme/styles';
import { threadSelectionOverviewStyles as styles } from './threadSelectionOverview.styles';

type Props = {
  title: string;
  loading: boolean;
  error?: string;
  countdown?: string | null;
  expired?: boolean;
  offline?: boolean;
  superseded?: boolean;
  onRetry(): void;
  onBack(): void;
  onTakeover?: () => void;
  children?: ReactNode;
};

export default function ExpeditionPage({
  title,
  loading,
  error,
  countdown,
  expired = false,
  offline = false,
  superseded = false,
  onRetry,
  onBack,
  onTakeover,
  children,
}: Props) {
  const { t } = useTranslation();
  return (
    <ScrollView style={sharedStyles.fill} contentContainerStyle={sharedStyles.content} showsVerticalScrollIndicator={false}>
      <Button label={t('expedition.back')} icon="arrow-back" variant="text" disabled={loading} onPress={onBack} />
      <Text style={[sharedStyles.heading, styles.title]}>{title}</Text>
      {countdown && !expired && (
        <DetailRow icon="schedule" label={t('expedition.timeRemaining')} value={countdown} />
      )}
      {expired && (
        <Notice
          icon="timer-off"
          title={t('expedition.expiredBannerTitle')}
          description={t('expedition.expiredBannerDescription')}
          tone="error"
        />
      )}
      {offline && (
        <>
          <Notice
            icon="wifi-off"
            title={t('expedition.offline.title')}
            description={t('expedition.offline.description')}
            tone="error"
          />
          <Button label={t('expedition.offline.reconnect')} variant="outline" disabled={loading} onPress={onRetry} />
        </>
      )}
      {superseded && (
        <>
          <Notice
            icon="devices"
            title={t('expedition.takeover.supersededTitle')}
            description={t('expedition.takeover.supersededDescription')}
            tone="error"
          />
          {onTakeover && (
            <Button
              label={t('expedition.takeover.action')}
              disabled={loading || offline || expired}
              onPress={onTakeover}
            />
          )}
        </>
      )}
      {error && !offline && !superseded && (
        <>
          <Notice icon="error" title={t('api.requestFailedTitle')} description={error} tone="error" />
          <Button label={t('api.retry')} variant="outline" disabled={loading} onPress={onRetry} />
        </>
      )}
      {loading && <Text style={sharedStyles.body}>{t('api.loading')}</Text>}
      {children}
    </ScrollView>
  );
}
