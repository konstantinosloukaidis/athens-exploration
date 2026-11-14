import { MaterialIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type ImageSourcePropType,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { theme } from '../../theme/tokens';

const cityImage = require('../../../assets/modes/city.jpg');
const museumImage = require('../../../assets/modes/museum.jpg');
const brandLogo = require('../../../assets/ui/brand-logo.png');
const profileAvatar = require('../../../assets/ui/profile-avatar.jpg');

type ModeCardProps = {
  title: string;
  description: string;
  action: string;
  image: ImageSourcePropType;
};

function ModeCard({ title, description, action, image }: ModeCardProps) {
  return (
    <View style={styles.card}>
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
    </View>
  );
}

export default function ModeSelectionScreen() {
  const { t } = useTranslation();

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <View style={styles.brand}>
          <Image source={brandLogo} style={styles.brandLogo} accessibilityLabel={t('header.brandAlt')} />
          <Text style={styles.brandName}>{t('header.brandAlt')}</Text>
        </View>
        <View style={styles.headerActions}>
          <View style={styles.language} accessible accessibilityLabel={t('header.languageLabel')}>
            <MaterialIcons name="language" size={18} color={theme.colors.primaryContainer} />
            <Text style={styles.languageCode}>{t('header.languageCode')}</Text>
            <MaterialIcons name="expand-more" size={18} color={theme.colors.outline} />
          </View>
          <View style={styles.avatarRing} accessible accessibilityLabel={t('header.profileAlt')}>
            <Image source={profileAvatar} style={styles.avatar} />
          </View>
        </View>
      </View>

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
        />
        <ModeCard
          title={t('modeSelection.museumTitle')}
          description={t('modeSelection.museumDescription')}
          action={t('modeSelection.museumAction')}
          image={museumImage}
        />
      </ScrollView>

      <View style={styles.navigation}>
        <View style={[styles.navigationItem, styles.activeNavigationItem]}>
          <MaterialIcons name="explore" size={24} color={theme.colors.primaryContainer} />
          <Text style={styles.activeNavigationLabel}>{t('navigation.explore')}</Text>
        </View>
        <View style={styles.navigationItem}>
          <MaterialIcons name="groups" size={24} color={theme.colors.textSecondary} />
          <Text style={styles.navigationLabel}>{t('navigation.lobbies')}</Text>
        </View>
        <View style={styles.navigationItem}>
          <MaterialIcons name="history-edu" size={24} color={theme.colors.textSecondary} />
          <Text style={styles.navigationLabel}>{t('navigation.archive')}</Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.colors.background },
  header: {
    height: 64,
    paddingHorizontal: theme.spacing.md,
    backgroundColor: theme.colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: theme.colors.primary,
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
    zIndex: 1,
  },
  brand: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, flexShrink: 1 },
  brandLogo: { width: 32, height: 32 },
  brandName: {
    color: theme.colors.primaryContainer,
    fontFamily: 'Outfit_700Bold',
    fontSize: 13,
    letterSpacing: 0.3,
  },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
  language: {
    height: 36,
    paddingHorizontal: 12,
    borderRadius: theme.radii.pill,
    backgroundColor: theme.colors.surfaceContainerLow,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  languageCode: { color: theme.colors.text, fontFamily: 'Inter_700Bold', fontSize: 12 },
  avatarRing: {
    padding: 2,
    borderRadius: theme.radii.pill,
    borderWidth: 2,
    borderColor: theme.colors.primaryFixed,
  },
  avatar: { width: 32, height: 32, borderRadius: theme.radii.pill },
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
  navigation: {
    height: 80,
    paddingHorizontal: theme.spacing.md,
    backgroundColor: theme.colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    shadowColor: theme.colors.primary,
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: -4 },
    elevation: 8,
  },
  navigationItem: {
    minWidth: 72,
    height: 56,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: theme.radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  activeNavigationItem: { backgroundColor: theme.colors.primaryFixed },
  navigationLabel: { color: theme.colors.textSecondary, fontFamily: 'Inter_700Bold', fontSize: 12 },
  activeNavigationLabel: { color: theme.colors.primaryContainer, fontFamily: 'Inter_700Bold', fontSize: 12 },
});
