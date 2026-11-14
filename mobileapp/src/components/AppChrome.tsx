import { MaterialIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import type { ReactNode } from 'react';
import { Image, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { theme } from '../theme/tokens';
import { chromeStyles as styles } from './AppChrome.styles';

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
