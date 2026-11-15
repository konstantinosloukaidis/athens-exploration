import { useTranslation } from 'react-i18next';
import { ScrollView, Text, View } from 'react-native';
import Badge from '../../components/Badge';
import Button from '../../components/Button';
import Card from '../../components/Card';
import DetailRow from '../../components/DetailRow';
import Notice from '../../components/Notice';
import { sharedStyles } from '../../theme/styles';
import { expeditionPartyLobbyStyles as styles } from './expeditionPartyLobby.styles';

type ExpeditionPartyLobbyScreenProps = {
  selfReady: boolean;
  partnerReady: boolean;
  onSetSelfReady(ready: boolean): void;
  onSimulatePartnerReady(): void;
  onStart(): void;
};

export function ExpeditionPartyLobbyScreen({
  selfReady,
  partnerReady,
  onSetSelfReady,
  onSimulatePartnerReady,
  onStart,
}: ExpeditionPartyLobbyScreenProps) {
  const { t } = useTranslation();
  const canStart = selfReady && partnerReady;
  const participants = [
    {
      nameKey: 'expeditionPreview.lobby.you',
      roleKey: 'expeditionPreview.lobby.gameMaster',
      ready: selfReady,
    },
    {
      nameKey: 'expeditionPreview.lobby.partner',
      roleKey: 'expeditionPreview.lobby.explorer',
      ready: partnerReady,
    },
  ];

  return (
    <ScrollView
      style={sharedStyles.fill}
      contentContainerStyle={sharedStyles.content}
      showsVerticalScrollIndicator={false}
    >
      <Text style={[sharedStyles.heading, styles.title]}>{t('expeditionPreview.lobby.title')}</Text>
      <Text style={[sharedStyles.body, styles.description]}>{t('expeditionPreview.lobby.description')}</Text>
      <Notice
        icon="info"
        title={t('expeditionPreview.common.previewLabel')}
        description={t('expeditionPreview.common.simulationNotice')}
      />

      <View style={styles.participants}>
        {participants.map((participant) => (
          <Card key={participant.nameKey} style={styles.participantCard}>
            <View style={styles.participantHeading}>
              <DetailRow
                icon="person"
                label={t(participant.nameKey)}
                value={t(participant.roleKey)}
                stacked
              />
              <Badge
                label={participant.ready ? t('expeditionPreview.lobby.ready') : t('expeditionPreview.lobby.waiting')}
                tone={participant.ready ? 'success' : 'muted'}
              />
            </View>
          </Card>
        ))}
      </View>

      <View style={styles.actions}>
        <Button
          label={selfReady ? t('expeditionPreview.lobby.unreadyAction') : t('expeditionPreview.lobby.readyAction')}
          onPress={() => onSetSelfReady(!selfReady)}
        />
        <Button
          label={t('expeditionPreview.lobby.simulatePartner')}
          variant="outline"
          onPress={onSimulatePartnerReady}
        />
        {!canStart && (
          <Text style={[sharedStyles.body, styles.waitingText]}>{t('expeditionPreview.lobby.waitingForReady')}</Text>
        )}
        <Button
          label={t('expeditionPreview.lobby.start')}
          onPress={onStart}
          disabled={!canStart}
        />
      </View>
    </ScrollView>
  );
}

export default ExpeditionPartyLobbyScreen;
