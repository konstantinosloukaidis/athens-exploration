import { useTranslation } from 'react-i18next';
import { ScrollView, Text, View } from 'react-native';
import Badge from '../../components/Badge';
import Button from '../../components/Button';
import EmptyState from '../../components/EmptyState';
import IconLabel from '../../components/IconLabel';
import Notice from '../../components/Notice';
import Tabs from '../../components/Tabs';
import type { LobbyMode, LobbySummary } from '../../models/lobby';
import { sharedStyles } from '../../theme/styles';
import LobbyCard from './LobbyCard';
import { lobbyStyles as styles } from './lobbies.styles';

type PersonalLobbiesScreenProps = {
  mode: LobbyMode;
  lobbies: LobbySummary[];
  loading: boolean;
  error?: string;
  onSelectMode(mode: LobbyMode): void;
  onCreateLobby?: () => void;
  onJoinLobby?: () => void;
  onPreviewExpedition?: () => void;
  onOpenLobby?: (lobby: LobbySummary) => void;
  onRetry?(): void;
};

export default function PersonalLobbiesScreen({
  mode,
  lobbies,
  loading,
  error,
  onSelectMode,
  onCreateLobby,
  onJoinLobby,
  onPreviewExpedition,
  onOpenLobby,
  onRetry,
}: PersonalLobbiesScreenProps) {
  const { t } = useTranslation();

  return (
    <ScrollView
      style={sharedStyles.fill}
      contentContainerStyle={sharedStyles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.heading}>
        <View style={sharedStyles.fill}>
          <Text style={[sharedStyles.heading, styles.title]}>{t('lobbies.title')}</Text>
          <Text style={[sharedStyles.body, styles.subtitle]}>{t('lobbies.subtitle')}</Text>
        </View>
        {!loading && !error && (
          <Badge label={t('lobbies.activeCount', { count: lobbies.filter((lobby) => lobby.status !== 'finished').length })} tone="highlight" style={styles.activeCount} />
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

      <IconLabel icon="vpn-key" label={t('lobbies.directInvitesOnly')} style={styles.inviteNotice} />

      <View style={styles.actions}>
        <Button label={t('lobbies.create')} icon="add" iconSize={20} onPress={onCreateLobby} style={styles.action} />
        <Button label={t('lobbies.join')} icon="vpn-key" variant="outline" onPress={onJoinLobby} style={styles.action} />
      </View>
      {mode === 'city' && onPreviewExpedition && (
        <View style={styles.previewAction}>
          <Button
            label={t('lobbies.previewCity')}
            icon="visibility"
            variant="outline"
            onPress={onPreviewExpedition}
            style={styles.action}
          />
          <Text style={[sharedStyles.body, styles.previewDescription]}>{t('lobbies.previewDescription')}</Text>
        </View>
      )}

      {loading ? (
        <Text style={sharedStyles.body}>{t('api.loading')}</Text>
      ) : error ? (
        <>
          <Notice icon="error" title={t('api.requestFailedTitle')} description={error} tone="error" />
          <Button label={t('api.retry')} onPress={onRetry} style={styles.action} />
        </>
      ) : lobbies.length === 0 ? (
        <EmptyState
          icon="explore"
          title={t('lobbies.emptyTitle')}
          description={t(mode === 'museum' ? 'lobbies.emptyBodyMuseum' : 'lobbies.emptyBody')}
        />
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
