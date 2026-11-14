import { MaterialIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';
import Badge from '../../components/Badge';
import Button from '../../components/Button';
import Card from '../../components/Card';
import DetailTile from '../../components/DetailTile';
import { sharedStyles } from '../../theme/styles';
import { theme } from '../../theme/tokens';
import { joinLobbyStyles as styles } from './joinLobby.styles';

// TODO: Remove this design-preview card when invitation lookup is connected.
export default function JoinLobbyPreview({ onConfirm }: { onConfirm?: () => void }) {
  const { t } = useTranslation();

  return (
    <Card style={styles.previewCard}>
      <View style={styles.accent} pointerEvents="none" />
      <View style={styles.previewTitleRow}>
        <View style={styles.previewTitleContent}>
          <Badge label={t('joinLobby.verified')} tone="success" style={styles.verified} />
          <Text style={[sharedStyles.heading, styles.previewTitle]}>{t('joinLobby.previewTitle')}</Text>
          <Text style={[sharedStyles.body, styles.landmarks]}>{t('joinLobby.previewLandmarks')}</Text>
        </View>
        <View style={styles.landmarkIcon}>
          <MaterialIcons name="account-balance" size={26} color={theme.colors.primary} />
        </View>
      </View>
      <View style={styles.metadata}>
        <DetailTile icon="security" label={t('lobbies.gameMaster')} value={t('joinLobby.previewHost')} />
        <DetailTile icon="explore" label={t('joinLobby.missionMode')} value={t('lobbies.cityTab')} />
      </View>
      <View style={styles.capacity}>
        <View style={styles.explorers}>
          <View style={styles.avatars}>
            <View style={styles.avatar}>
              <Text style={[sharedStyles.label, styles.avatarLabel]}>{t('joinLobby.previewHostInitial')}</Text>
            </View>
            <View style={[styles.avatar, styles.openAvatar]}>
              <Text style={[sharedStyles.label, styles.openAvatarLabel]}>{t('joinLobby.openSeat')}</Text>
            </View>
          </View>
          <Text style={[sharedStyles.label, styles.capacityLabel]}>
            {t('joinLobby.explorersActive', { count: 1, capacity: 2 })}
          </Text>
        </View>
        <Badge label={t('joinLobby.spotsOpen', { count: 1 })} tone="success" style={styles.openSpot} />
      </View>
      <Button
        label={t('joinLobby.confirm')}
        icon="login"
        iconSize={20}
        variant="secondary"
        onPress={onConfirm}
        style={styles.action}
        labelStyle={styles.actionLabel}
      />
    </Card>
  );
}
