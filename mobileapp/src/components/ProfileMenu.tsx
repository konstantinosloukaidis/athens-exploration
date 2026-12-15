import type React from 'react';
import { useEffect } from 'react';
import { Modal, Platform, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import Button from './Button';
import Notice from './Notice';
import { profileMenuStyles as styles } from './ProfileMenu.styles';

type ProfileMenuProps = {
  visible: boolean;
  email: string;
  pending: boolean;
  error?: string;
  onDismiss(): void;
  onLogout(): void;
};

export default function ProfileMenu({
  visible, email, pending, error, onDismiss, onLogout,
}: ProfileMenuProps): React.JSX.Element | null {
  const { t } = useTranslation();
  useEffect(() => {
    if (!visible || Platform.OS !== 'web') return;
    const dismissOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onDismiss();
    };
    globalThis.addEventListener('keydown', dismissOnEscape);
    return () => globalThis.removeEventListener('keydown', dismissOnEscape);
  }, [visible, onDismiss]);

  if (!visible) return null;

  return (
    <Modal transparent visible onRequestClose={onDismiss} animationType="fade">
      <SafeAreaView style={styles.overlay} edges={['top', 'left', 'right']}>
        <Pressable
          style={styles.backdrop}
          onPress={onDismiss}
          accessibilityRole="button"
          accessibilityLabel={t('auth.closeProfile')}
        />
        <View style={styles.menu} accessibilityViewIsModal>
          <Text style={styles.email} selectable>{email}</Text>
          <Button
            label={t(pending ? 'auth.loggingOut' : 'auth.logout')}
            icon="logout"
            disabled={pending}
            style={styles.logoutButton}
            onPress={onLogout}
          />
          {error && (
            <Notice
              icon="error-outline"
              title={t('auth.logoutFailed')}
              description={error === 'auth.logoutFailed' ? t('auth.logoutRetry') : error}
              tone="error"
            />
          )}
        </View>
      </SafeAreaView>
    </Modal>
  );
}
