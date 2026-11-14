import { MaterialIcons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import type { ReactNode } from 'react';
import { Image, Pressable, Text, View } from 'react-native';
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
  const router = useRouter();
  const { mode } = useLocalSearchParams();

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
        <Pressable
          onPress={() => router.navigate('/')}
          accessibilityRole="tab"
          accessibilityLabel={t('navigation.explore')}
          accessibilityState={{ selected: activeTab === 'explore' }}
          style={({ pressed }) => [styles.navigationItem, activeTab === 'explore' && styles.activeNavigationItem, pressed && styles.pressedNavigationItem]}
        >
          <MaterialIcons
            name="explore"
            size={24}
            color={activeTab === 'explore' ? theme.colors.primaryContainer : theme.colors.textSecondary}
          />
          <Text style={activeTab === 'explore' ? styles.activeNavigationLabel : styles.navigationLabel}>
            {t('navigation.explore')}
          </Text>
        </Pressable>
        <Pressable
          onPress={() => router.navigate({ pathname: '/lobbies/[mode]', params: { mode: mode === 'museum' ? 'museum' : 'city' } })}
          accessibilityRole="tab"
          accessibilityLabel={t('navigation.lobbies')}
          accessibilityState={{ selected: activeTab === 'lobbies' }}
          style={({ pressed }) => [styles.navigationItem, activeTab === 'lobbies' && styles.activeNavigationItem, pressed && styles.pressedNavigationItem]}
        >
          <MaterialIcons
            name="groups"
            size={24}
            color={activeTab === 'lobbies' ? theme.colors.primaryContainer : theme.colors.textSecondary}
          />
          <Text style={activeTab === 'lobbies' ? styles.activeNavigationLabel : styles.navigationLabel}>
            {t('navigation.lobbies')}
          </Text>
        </Pressable>
        <View style={styles.navigationItem}>
          <MaterialIcons name="history-edu" size={24} color={theme.colors.textSecondary} />
          <Text style={styles.navigationLabel}>{t('navigation.archive')}</Text>
        </View>
      </View>
    </SafeAreaView>
  );
}
