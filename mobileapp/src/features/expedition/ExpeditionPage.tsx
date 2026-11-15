import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, Text } from 'react-native';
import Button from '../../components/Button';
import Notice from '../../components/Notice';
import { sharedStyles } from '../../theme/styles';
import { threadSelectionOverviewStyles as styles } from './threadSelectionOverview.styles';

type Props = {
  title: string;
  loading: boolean;
  error?: string;
  onRetry(): void;
  onBack(): void;
  children?: ReactNode;
};

export default function ExpeditionPage({ title, loading, error, onRetry, onBack, children }: Props) {
  const { t } = useTranslation();
  return (
    <ScrollView style={sharedStyles.fill} contentContainerStyle={sharedStyles.content} showsVerticalScrollIndicator={false}>
      <Button label={t('expedition.back')} icon="arrow-back" variant="text" disabled={loading} onPress={onBack} />
      <Text style={[sharedStyles.heading, styles.title]}>{title}</Text>
      {error && (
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
