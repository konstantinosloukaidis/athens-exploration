import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';
import Badge from '../../components/Badge';
import Button from '../../components/Button';
import Card from '../../components/Card';
import IconLabel from '../../components/IconLabel';
import type { LobbySummary } from '../../models/lobby';
import { sharedStyles } from '../../theme/styles';
import { lobbyStyles as styles } from './lobbies.styles';

type LobbyCardProps = {
  lobby: LobbySummary;
  onOpenLobby?: (lobby: LobbySummary) => void;
};

const statusLabels = {
  waiting: 'lobbies.waiting',
  inRoute: 'lobbies.inRoute',
  finished: 'lobbies.finished',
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
      </View>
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
