import { useEffect, useReducer } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, Text, View } from 'react-native';
import AppChrome from '../../components/AppChrome';
import Badge from '../../components/Badge';
import Button from '../../components/Button';
import EmptyState from '../../components/EmptyState';
import ExpandableCard from '../../components/ExpandableCard';
import Notice from '../../components/Notice';
import PageHeading from '../../components/PageHeading';
import type { GameId } from '../../models/game';
import type { PreparedGame } from '../../models/game';
import { useGameSetupStore } from '../../stores/gameSetupStore';
import { sharedStyles } from '../../theme/styles';
import { catalogReducer } from './catalogState';
import { gameCatalogStyles as styles } from './gameCatalog.styles';

type GameCatalogScreenProps = {
  games: PreparedGame[];
  loading: boolean;
  error?: string;
  onBack(): void;
  onRetry?(): void;
  onConfigure?: (gameId: GameId) => void;
};

export default function GameCatalogScreen({
  games,
  loading,
  error,
  onBack,
  onRetry,
  onConfigure,
}: GameCatalogScreenProps) {
  const { t } = useTranslation();
  const selectedGameId = useGameSetupStore((state) => state.selectedGameId);
  const selectGame = useGameSetupStore((state) => state.selectGame);
  const [expandedIds, dispatch] = useReducer(catalogReducer, []);

  useEffect(() => {
    if (selectedGameId) dispatch({ type: 'expand', id: selectedGameId });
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
        {loading ? (
          <Text style={sharedStyles.body}>{t('api.loading')}</Text>
        ) : error ? (
          <>
            <Notice icon="error" title={t('api.requestFailedTitle')} description={error} tone="error" />
            <Button label={t('api.retry')} onPress={onRetry} style={styles.action} />
          </>
        ) : games.length === 0 ? (
          <EmptyState icon="explore" title={t('gameCatalog.emptyTitle')} description={t('gameCatalog.emptyBody')} />
        ) : games.map((game) => {
          const selected = selectedGameId === game.id;
          const expanded = expandedIds.includes(game.id);
          const structure = game.mode === 'city'
            ? t('gameCatalog.structure', {
              count: game.settings.threadCount,
              threads: game.settings.threadCount,
              locations: game.settings.locationsPerThread.reduce((total, count) => total + count, 0),
            })
            : t('gameCatalog.questions', { count: game.settings.questionCount });
          return (
            <ExpandableCard
              key={game.id}
              title={game.title}
              summary={
                <View style={styles.badges}>
                  {game.demo && <Badge label={t('gameCatalog.demo')} tone="highlight" style={styles.badge} />}
                  <Badge icon="alt-route" label={structure} style={styles.badge} />
                  <Badge icon="schedule" label={t('gameCatalog.duration', { minutes: game.settings.durationMinutes })} style={styles.badge} />
                  <Badge icon="groups" label={t('gameCatalog.capacity', { count: game.settings.playerCapacity })} style={styles.badge} />
                </View>
              }
              expanded={expanded}
              selected={selected}
              selectedLabel={t('gameCatalog.selected')}
              toggleLabel={t(expanded ? 'gameCatalog.collapse' : 'gameCatalog.expand', { title: game.title })}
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
              <Text style={[sharedStyles.body, styles.body]}>{game.description}</Text>
            </ExpandableCard>
          );
        })}
      </ScrollView>
    </AppChrome>
  );
}
