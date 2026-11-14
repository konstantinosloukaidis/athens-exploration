import { MaterialIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type ImageSourcePropType,
} from 'react-native';
import AppChrome from '../../components/AppChrome';
import type { LobbyMode } from '../lobbies/types';
import { theme } from '../../theme/tokens';

const cityImage = require('../../../assets/modes/city.jpg');
const museumImage = require('../../../assets/modes/museum.jpg');

type ModeCardProps = {
  title: string;
  description: string;
  action: string;
  image: ImageSourcePropType;
  onPress(): void;
};

function ModeCard({ title, description, action, image, onPress }: ModeCardProps) {
  return (
    <Pressable style={styles.card} onPress={onPress} accessibilityRole="button">
      <View style={styles.cardImage}>
        <Image source={image} style={StyleSheet.absoluteFill} resizeMode="cover" accessibilityLabel={title} />
        <View style={styles.imageCaption}>
          <Text style={styles.cardTitle}>{title}</Text>
        </View>
      </View>
      <Text style={styles.description}>{description}</Text>
      <View style={styles.action}>
        <Text style={styles.actionLabel}>{action}</Text>
        <MaterialIcons name="arrow-forward" size={20} color={theme.colors.surface} />
      </View>
    </Pressable>
  );
}

export default function ModeSelectionScreen({ onSelectMode }: { onSelectMode(mode: LobbyMode): void }) {
  const { t } = useTranslation();

  return (
    <AppChrome activeTab="explore">
      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.cards}
        showsVerticalScrollIndicator={false}
      >
        <ModeCard
          title={t('modeSelection.cityTitle')}
          description={t('modeSelection.cityDescription')}
          action={t('modeSelection.cityAction')}
          image={cityImage}
          onPress={() => onSelectMode('city')}
        />
        <ModeCard
          title={t('modeSelection.museumTitle')}
          description={t('modeSelection.museumDescription')}
          action={t('modeSelection.museumAction')}
          image={museumImage}
          onPress={() => onSelectMode('museum')}
        />
      </ScrollView>
    </AppChrome>
  );
}

const styles = StyleSheet.create({
  content: { flex: 1 },
  cards: { padding: theme.spacing.md, gap: theme.spacing.lg },
  card: {
    minHeight: 380,
    padding: 20,
    borderRadius: theme.radii.card,
    backgroundColor: theme.colors.surface,
    shadowColor: theme.colors.text,
    shadowOpacity: 0.12,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  cardImage: { height: 176, overflow: 'hidden', borderRadius: 20, justifyContent: 'flex-end' },
  imageCaption: {
    minHeight: 48,
    justifyContent: 'flex-end',
    padding: 12,
    backgroundColor: 'rgba(24, 28, 30, 0.62)',
  },
  cardTitle: { color: theme.colors.surface, fontFamily: 'Outfit_700Bold', fontSize: 18 },
  description: {
    flex: 1,
    marginTop: 12,
    paddingHorizontal: 4,
    color: theme.colors.textSecondary,
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    lineHeight: 20,
  },
  action: {
    height: 56,
    marginTop: 16,
    borderRadius: theme.radii.pill,
    backgroundColor: theme.colors.primaryContainer,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.sm,
    shadowColor: theme.colors.primary,
    shadowOpacity: 0.2,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  actionLabel: { color: theme.colors.surface, fontFamily: 'Inter_700Bold', fontSize: 14 },
});
