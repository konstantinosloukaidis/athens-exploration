import { useTranslation } from 'react-i18next';
import { ScrollView, Text, View } from 'react-native';
import AppChrome from '../../components/AppChrome';
import Badge from '../../components/Badge';
import Button from '../../components/Button';
import EmptyState from '../../components/EmptyState';
import IconLabel from '../../components/IconLabel';
import Tabs from '../../components/Tabs';
import { sharedStyles } from '../../theme/styles';
import LobbyCard from './LobbyCard';
import { lobbyStyles as styles } from './lobbies.styles';
import type { LobbyMode, LobbyPreview } from './types';

type PersonalLobbiesScreenProps = {
  mode: LobbyMode;
  lobbies: LobbyPreview[];
  onSelectMode(mode: LobbyMode): void;
  onCreateLobby?: () => void;
  onJoinLobby?: () => void;
  onOpenLobby?: (lobby: LobbyPreview) => void;
};

export default function PersonalLobbiesScreen({
  mode,
  lobbies,
  onSelectMode,
  onCreateLobby,
  onJoinLobby,
  onOpenLobby,
}: PersonalLobbiesScreenProps) {
  const { t } = useTranslation();

  return (
    <AppChrome activeTab="lobbies">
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
          <Badge label={t('lobbies.activeCount', { count: lobbies.length })} tone="highlight" style={styles.activeCount} />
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

        {lobbies.length === 0 ? (
          <EmptyState icon="explore" title={t('lobbies.emptyTitle')} description={t('lobbies.emptyBody')} />
        ) : (
          <View style={styles.lobbies}>
            {lobbies.map((lobby) => (
              <LobbyCard key={lobby.id} lobby={lobby} onOpenLobby={onOpenLobby} />
            ))}
          </View>
        )}
      </ScrollView>
    </AppChrome>
  );
}
