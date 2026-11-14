import { useTranslation } from 'react-i18next';
import { ScrollView, Text, View } from 'react-native';
import AppChrome from '../../components/AppChrome';
import Badge from '../../components/Badge';
import Button from '../../components/Button';
import Card from '../../components/Card';
import DetailRow from '../../components/DetailRow';
import IconButton from '../../components/IconButton';
import Notice from '../../components/Notice';
import PageHeading from '../../components/PageHeading';
import SummaryCard from '../../components/SummaryCard';
import type { GamePreview } from '../../models/game';
import { sharedStyles } from '../../theme/styles';
import { gameSettingsStyles as styles } from './gameSettings.styles';

type GameSettingsScreenProps = {
  game: GamePreview;
  onChangeGame(): void;
};

export default function GameSettingsScreen({ game, onChangeGame }: GameSettingsScreenProps) {
  const { t } = useTranslation();
  const key = `gameCatalog.games.${game.id}`;

  return (
    <AppChrome activeTab="lobbies">
      <ScrollView style={sharedStyles.fill} contentContainerStyle={sharedStyles.spaciousContent} showsVerticalScrollIndicator={false}>
        <PageHeading
          backLabel={t('gameSettings.back')}
          onBack={onChangeGame}
          badge={t('gameCatalog.step', { current: 3, total: 4 })}
          title={t('gameSettings.title')}
          description={t('gameSettings.description')}
        />
        <SummaryCard
          image={game.image}
          title={t(`${key}.title`)}
          subtitle={t(`${key}.district`)}
          labels={
            <View style={styles.labels}>
              <Badge label={t('gameCatalog.cooperative')} tone="highlight" />
              <Badge label={t('lobbies.cityTab')} />
            </View>
          }
          action={<IconButton icon="edit" label={t('gameSettings.changeGame')} onPress={onChangeGame} />}
        >
          <View style={styles.stats}>
            <DetailRow icon="alt-route" label={t('gameSettings.threads')} value={t('gameSettings.threadCount', { count: 2 })} />
            <DetailRow icon="flag" label={t('gameSettings.checkpoints')} value={t('gameSettings.siteCount', { count: 3 })} />
            <DetailRow icon="schedule" label={t('gameSettings.duration')} value={t('gameCatalog.duration', { minutes: 30 })} />
          </View>
        </SummaryCard>
        <View style={styles.parameters}>
          <View style={styles.sectionHeading}>
            <Text style={[sharedStyles.heading, styles.sectionTitle]}>{t('gameSettings.parameters')}</Text>
            <Badge label={t('gameSettings.fixed')} tone="success" />
          </View>
          <Card style={styles.parameterCard}>
            <DetailRow stacked icon="alt-route" label={t('gameSettings.activeThreads')} value={t('gameSettings.activeThreadValue')} />
          </Card>
          <Card style={styles.parameterCard}>
            <DetailRow stacked icon="groups" label={t('gameSettings.party')} value={t('gameSettings.partyValue')} />
          </Card>
          <Card style={styles.parameterCard}>
            <DetailRow stacked icon="hourglass-bottom" label={t('gameSettings.sessionCap')} value={t('gameSettings.sessionCapValue')} />
          </Card>
        </View>
        <Notice icon="info" title={t('gameSettings.previewTitle')} description={t('gameSettings.previewDescription')} />
        <View style={styles.confirmation}>
          <Button label={t('gameSettings.confirm')} icon="arrow-forward" iconPosition="end" style={styles.confirmButton} labelStyle={styles.confirmLabel} />
          <Text style={[sharedStyles.detail, styles.confirmHint]}>{t('gameSettings.confirmHint')}</Text>
        </View>
      </ScrollView>
    </AppChrome>
  );
}
