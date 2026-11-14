import type React from 'react';
import { useTranslation } from 'react-i18next';
import { Image, KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Button from '../../components/Button';
import Card from '../../components/Card';
import InputField from '../../components/InputField';
import Notice from '../../components/Notice';
import { authStyles as styles } from './auth.styles';

const brandLogo = require('../../../assets/ui/brand-logo.png');

type LoginScreenProps = {
  email: string;
  password: string;
  pending: boolean;
  error?: string;
  onEmailChange(value: string): void;
  onPasswordChange(value: string): void;
  onSubmit(): void;
};

export default function LoginScreen({
  email, password, pending, error, onEmailChange, onPasswordChange, onSubmit,
}: LoginScreenProps): React.JSX.Element {
  const { t } = useTranslation();

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView
          style={styles.fill}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.contentWidth}>
            <View style={styles.brand}>
              <Image source={brandLogo} style={styles.logo} accessibilityLabel={t('header.brandAlt')} />
              <Text style={styles.brandName}>{t('header.brandAlt')}</Text>
            </View>
            <View style={styles.introduction}>
              <Text accessibilityRole="header" style={styles.title}>{t('auth.loginTitle')}</Text>
              <Text style={styles.description}>{t('auth.loginBody')}</Text>
            </View>
            <Card style={styles.form}>
              <InputField
                label={t('auth.email')}
                value={email}
                onChangeText={onEmailChange}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="email"
                textContentType="emailAddress"
                editable={!pending}
                style={styles.input}
              />
              <InputField
                label={t('auth.password')}
                value={password}
                onChangeText={onPasswordChange}
                secureTextEntry
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="current-password"
                textContentType="password"
                returnKeyType="go"
                onSubmitEditing={onSubmit}
                editable={!pending}
                style={styles.input}
              />
              <Button
                label={pending ? t('auth.signingIn') : t('auth.signIn')}
                icon="arrow-forward"
                iconPosition="end"
                onPress={onSubmit}
                disabled={pending || !email.trim() || !password}
                style={styles.action}
                labelStyle={styles.actionLabel}
              />
            </Card>
            {error && (
              <View
                style={styles.error}
                accessible
                accessibilityRole="alert"
                accessibilityLiveRegion="polite"
                accessibilityLabel={error}
              >
                <Notice icon="error" title={t('auth.signIn')} description={error} tone="error" />
              </View>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
