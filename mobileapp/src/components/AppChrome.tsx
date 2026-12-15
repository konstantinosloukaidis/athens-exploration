import { MaterialIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import type React from 'react';
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, findNodeHandle, Image, Platform, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ApiError } from '../api/client';
import { signOut } from '../features/auth/session';
import { useAuthStore } from '../stores/authStore';
import { theme } from '../theme/tokens';
import { chromeStyles as styles } from './AppChrome.styles';
import ProfileMenu from './ProfileMenu';

const brandLogo = require('../../assets/ui/brand-logo.png');
const profileAvatar = require('../../assets/ui/profile-avatar.jpg');

type AppChromeProps = {
  activeTab: 'explore' | 'lobbies' | 'archive';
  children: React.ReactNode;
};

export default function AppChrome({ activeTab, children }: AppChromeProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const account = useAuthStore((state) => state.account);
  const [profileVisible, setProfileVisible] = useState(false);
  const [profileFocused, setProfileFocused] = useState(false);
  const [logoutPending, setLogoutPending] = useState(false);
  const [logoutError, setLogoutError] = useState<string>();
  const logoutInFlight = useRef(false);
  const profileToggle = useRef<React.ElementRef<typeof Pressable>>(null);
  const wasProfileVisible = useRef(false);

  useEffect(() => {
    if (wasProfileVisible.current && !profileVisible && profileToggle.current) {
      if (Platform.OS === 'web') {
        (profileToggle.current as unknown as { focus?: () => void }).focus?.();
      } else {
        const handle = findNodeHandle(profileToggle.current);
        if (handle != null) AccessibilityInfo.setAccessibilityFocus(handle);
      }
    }
    wasProfileVisible.current = profileVisible;
  }, [profileVisible]);

  const handleLogout = async () => {
    if (logoutInFlight.current) return;
    logoutInFlight.current = true;
    setLogoutPending(true);
    setLogoutError(undefined);
    try {
      await signOut();
      setProfileVisible(false);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        setLogoutError(undefined);
        setProfileVisible(false);
      } else {
        setLogoutError(error instanceof ApiError && error.detail ? error.detail : 'auth.logoutFailed');
      }
    } finally {
      logoutInFlight.current = false;
      setLogoutPending(false);
    }
  };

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
          <Pressable
            ref={profileToggle}
            onPress={() => {
              setLogoutError(undefined);
              setProfileVisible((visible) => !visible);
            }}
            onFocus={() => setProfileFocused(true)}
            onBlur={() => setProfileFocused(false)}
            accessibilityRole="button"
            accessibilityLabel={t('header.profileAlt')}
            accessibilityState={{ expanded: profileVisible }}
            style={({ pressed }) => [
              styles.avatarRing,
              profileFocused && styles.avatarFocused,
              pressed && styles.pressedNavigationItem,
            ]}
          >
            <Image source={profileAvatar} style={styles.avatar} accessible={false} />
          </Pressable>
        </View>
      </View>

      <ProfileMenu
        visible={profileVisible}
        email={account?.email ?? ''}
        pending={logoutPending}
        error={logoutError}
        onDismiss={() => {
          setLogoutError(undefined);
          setProfileVisible(false);
        }}
        onLogout={handleLogout}
      />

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
          onPress={() => router.navigate('/lobbies')}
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
        <Pressable
          onPress={() => router.navigate('/archive')}
          accessibilityRole="tab"
          accessibilityLabel={t('navigation.archive')}
          accessibilityState={{ selected: activeTab === 'archive' }}
          style={({ pressed }) => [styles.navigationItem, activeTab === 'archive' && styles.activeNavigationItem, pressed && styles.pressedNavigationItem]}
        >
          <MaterialIcons
            name="history-edu"
            size={24}
            color={activeTab === 'archive' ? theme.colors.primaryContainer : theme.colors.textSecondary}
          />
          <Text style={activeTab === 'archive' ? styles.activeNavigationLabel : styles.navigationLabel}>
            {t('navigation.archive')}
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}
