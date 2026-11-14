import { useEffect, useReducer } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, Text, View } from 'react-native';
import AppChrome from '../../components/AppChrome';
import Badge from '../../components/Badge';
import Button from '../../components/Button';
import CardMedia from '../../components/CardMedia';
import ExpandableCard from '../../components/ExpandableCard';
import IconLabel from '../../components/IconLabel';
import Notice from '../../components/Notice';
import PageHeading from '../../components/PageHeading';
import type { GameId } from '../../models/game';
import { useGameSetupStore } from '../../stores/gameSetupStore';
import { sharedStyles } from '../../theme/styles';
import { catalogReducer } from './catalogState';
import { gameCatalogStyles as styles } from './gameCatalog.styles';
import { gameCatalogPreviews } from './previewData';

type GameCatalogScreenProps = {
  onBack(): void;
  onConfigure?: (gameId: GameId) => void;
};

export default function GameCatalogScreen({ onBack, onConfigure }: GameCatalogScreenProps) {
  const { t } = useTranslation();
  const selectedGameId = useGameSetupStore((state) => state.selectedGameId);
  const selectGame = useGameSetupStore((state) => state.selectGame);
  const [expandedIds, dispatch] = useReducer(catalogReducer, [selectedGameId]);

  useEffect(() => {
    dispatch({ type: 'expand', id: selectedGameId });
  }, [selectedGameId]);

  return (
    <AppChrome activeTab="lobbies">
      <ScrollView style={sharedStyles.fill} contentContainerStyle={sharedStyles.spaciousContent} showsVerticalScrollIndicator={false}>
        <PageHeading
          backLabel={t('gameCatalog.back')}
          onBack={onBack}
          badge={t('gameCatalog.step', { current: 2, total: 4 })}
          title={t('gameCatalog.title')}
          description={t('gameCatalog.description')}
        />
        <View style={styles.mode}>
          <IconLabel icon="near-me" label={t('lobbies.cityTab')} />
          <Badge label={t('gameCatalog.validated')} tone="success" />
        </View>
        <Text style={[sharedStyles.body, styles.previewHint]}>{t('gameCatalog.previewHint')}</Text>

        {gameCatalogPreviews.map((game) => {
          const key = `gameCatalog.games.${game.id}`;
          const selected = selectedGameId === game.id;
          const expanded = expandedIds.includes(game.id);
          return (
            <ExpandableCard
              key={game.id}
              title={t(`${key}.title`)}
              media={<CardMedia image={game.image} caption={t(`${key}.district`)} accessibilityLabel={t(`${key}.title`)} style={styles.media} captionStyle={styles.caption} />}
              summary={
                <View style={styles.badges}>
                  <Badge icon="alt-route" label={t('gameCatalog.structure', { threads: 2, locations: 3 })} style={styles.badge} />
                  <Badge icon="schedule" label={t('gameCatalog.duration', { minutes: 30 })} style={styles.badge} />
                  <Badge icon="groups" label={t('gameCatalog.cooperative')} style={styles.badge} />
                </View>
              }
              expanded={expanded}
              selected={selected}
              selectedLabel={t('gameCatalog.selected')}
              toggleLabel={t(expanded ? 'gameCatalog.collapse' : 'gameCatalog.expand', { title: t(`${key}.title`) })}
              onToggle={() => dispatch({ type: 'toggle', id: game.id })}
              footer={
                <Button
                  label={t(selected ? 'gameCatalog.configure' : 'gameCatalog.select')}
                  icon={selected ? 'arrow-forward' : 'radio-button-unchecked'}
                  iconPosition={selected ? 'end' : 'start'}
                  variant={selected ? 'primary' : 'outline'}
                  onPress={selected
                    ? onConfigure ? () => onConfigure(game.id) : undefined
                    : () => selectGame(game.id)}
                  style={styles.action}
                  labelStyle={styles.actionLabel}
                />
              }
            >
              <Text style={[sharedStyles.body, styles.body]}>{t(`${key}.description`)}</Text>
              <View style={styles.threads}>
                <Text style={[sharedStyles.body, styles.thread]}>{t(`${key}.threadA`)}</Text>
                <Text style={[sharedStyles.body, styles.thread]}>{t(`${key}.threadB`)}</Text>
              </View>
            </ExpandableCard>
          );
        })}
        <Notice icon="info" title={t('gameCatalog.nextTitle')} description={t('gameCatalog.nextDescription')} />
      </ScrollView>
    </AppChrome>
  );
}
