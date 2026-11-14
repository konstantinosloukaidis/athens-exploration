import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';
import Badge from '../../components/Badge';
import Button from '../../components/Button';
import Card from '../../components/Card';
import IconLabel from '../../components/IconLabel';
import { sharedStyles } from '../../theme/styles';
import { lobbyStyles as styles } from './lobbies.styles';
import type { LobbyPreview } from './types';

type LobbyCardProps = {
  lobby: LobbyPreview;
  onOpenLobby?: (lobby: LobbyPreview) => void;
};

const statusLabels = {
  inRoute: 'lobbies.inRoute',
  waiting: 'lobbies.waiting',
  slotOpen: 'lobbies.slotOpen',
} as const;

export default function LobbyCard({ lobby, onOpenLobby }: LobbyCardProps) {
  const { t } = useTranslation();

  return (
    <Card>
      <View style={styles.cardHeading}>
        <Text style={[sharedStyles.heading, styles.cardTitle]}>{lobby.title}</Text>
        <Badge label={t(statusLabels[lobby.status])} />
      </View>
      <View style={styles.details}>
        <IconLabel
          icon={lobby.isGameMaster ? 'star' : 'person'}
          label={t(lobby.isGameMaster ? 'lobbies.gameMaster' : 'lobbies.invitedExplorer')}
        />
        <IconLabel icon="groups" label={t('lobbies.playerCount', { count: lobby.playerCount, capacity: lobby.capacity })} />
        {lobby.availability && (
          <Badge label={t(`lobbies.${lobby.availability}`)} tone="highlight" style={styles.availability} />
        )}
      </View>
      {lobby.inviteCode && (
        <Text style={[sharedStyles.detail, styles.inviteCode]}>{t('lobbies.inviteCode', { code: lobby.inviteCode })}</Text>
      )}
      <Button
        label={t('lobbies.enter')}
        icon="arrow-forward"
        iconPosition="end"
        onPress={onOpenLobby ? () => onOpenLobby(lobby) : undefined}
        style={styles.enterButton}
      />
    </Card>
  );
}
