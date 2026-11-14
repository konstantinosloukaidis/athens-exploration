import { MaterialIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import type { ReactNode } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { theme } from '../theme/tokens';

const brandLogo = require('../../assets/ui/brand-logo.png');
const profileAvatar = require('../../assets/ui/profile-avatar.jpg');

type AppChromeProps = {
  activeTab: 'explore' | 'lobbies';
  children: ReactNode;
};

export default function AppChrome({ activeTab, children }: AppChromeProps) {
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

      {children}

      <View style={styles.navigation}>
        <View style={[styles.navigationItem, activeTab === 'explore' && styles.activeNavigationItem]}>
          <MaterialIcons
            name="explore"
            size={24}
            color={activeTab === 'explore' ? theme.colors.primaryContainer : theme.colors.textSecondary}
          />
          <Text style={activeTab === 'explore' ? styles.activeNavigationLabel : styles.navigationLabel}>
            {t('navigation.explore')}
          </Text>
        </View>
        <View style={[styles.navigationItem, activeTab === 'lobbies' && styles.activeNavigationItem]}>
          <MaterialIcons
            name="groups"
            size={24}
            color={activeTab === 'lobbies' ? theme.colors.primaryContainer : theme.colors.textSecondary}
          />
          <Text style={activeTab === 'lobbies' ? styles.activeNavigationLabel : styles.navigationLabel}>
            {t('navigation.lobbies')}
          </Text>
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
