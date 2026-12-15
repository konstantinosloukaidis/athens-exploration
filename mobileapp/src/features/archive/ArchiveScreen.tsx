import { useTranslation } from 'react-i18next';
import { ScrollView, Text, View } from 'react-native';
import Badge from '../../components/Badge';
import Button from '../../components/Button';
import EmptyState from '../../components/EmptyState';
import Notice from '../../components/Notice';
import Tabs from '../../components/Tabs';
import type { LobbyMode, LobbySummary } from '../../models/lobby';
import { sharedStyles } from '../../theme/styles';
import LobbyCard from '../lobbies/LobbyCard';
import { archiveStyles as styles } from './archive.styles';

type ArchiveScreenProps = {
  mode: LobbyMode;
  lobbies: LobbySummary[];
  loading: boolean;
  error?: string;
  onSelectMode(mode: LobbyMode): void;
  onOpenLobby?: (lobby: LobbySummary) => void;
  onRetry?(): void;
};

export default function ArchiveScreen({
  mode,
  lobbies,
  loading,
  error,
  onSelectMode,
  onOpenLobby,
  onRetry,
}: ArchiveScreenProps) {
  const { t } = useTranslation();

  return (
    <ScrollView
      style={sharedStyles.fill}
      contentContainerStyle={sharedStyles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.heading}>
        <View style={sharedStyles.fill}>
          <Text style={[sharedStyles.heading, styles.title]}>{t('archive.title')}</Text>
          <Text style={[sharedStyles.body, styles.subtitle]}>{t('archive.subtitle')}</Text>
        </View>
        {!loading && !error && (
          <Badge label={t('archive.count', { count: lobbies.length })} tone="muted" style={styles.countBadge} />
        )}
      </View>

      <Tabs<LobbyMode>
        value={mode}
        options={[
          { value: 'city', label: t('lobbies.cityTab') },
          { value: 'museum', label: t('lobbies.museumTab') },
        ]}
        onSelect={onSelectMode}
      />

      {loading ? (
        <Text style={sharedStyles.body}>{t('api.loading')}</Text>
      ) : error ? (
        <>
          <Notice icon="error" title={t('api.requestFailedTitle')} description={error} tone="error" />
          <Button label={t('api.retry')} onPress={onRetry} style={styles.action} />
        </>
      ) : lobbies.length === 0 ? (
        <EmptyState icon="history-edu" title={t('archive.emptyTitle')} description={t('archive.emptyBody')} />
      ) : (
        <View style={styles.lobbies}>
          {lobbies.map((lobby) => (
            <LobbyCard key={lobby.id} lobby={lobby} onOpenLobby={onOpenLobby} />
          ))}
        </View>
      )}
    </ScrollView>
  );
}
