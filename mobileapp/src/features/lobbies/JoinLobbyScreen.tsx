import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import Button from '../../components/Button';
import Card from '../../components/Card';
import InputField from '../../components/InputField';
import Notice from '../../components/Notice';
import { sharedStyles } from '../../theme/styles';
import { joinLobbyStyles as styles } from './joinLobby.styles';
import PageHeading from "../../components/PageHeading";

type JoinLobbyScreenProps = {
  joining: boolean;
  error?: string;
  onJoin(invitationToken: string): void;
  onBack(): void;
  onClearError?(): void;
};

export default function JoinLobbyScreen({ joining, error, onJoin, onBack, onClearError }: JoinLobbyScreenProps) {
  const { t } = useTranslation();
  const [invitationToken, setInvitationToken] = useState('');

  return (
    <KeyboardAvoidingView style={sharedStyles.fill} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView
        style={sharedStyles.fill}
        contentContainerStyle={sharedStyles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <PageHeading
            backLabel={t('gameCatalog.back')}
            onBack={onBack}
            badge={t('joinLobby.dispatch')}
            title={t('joinLobby.title')}
            description={t('joinLobby.description')}
        />

        <Card style={styles.form}>
          <InputField
            label={t('joinLobby.invitationTokenLabel')}
            hint={t('joinLobby.invitationTokenHint')}
            placeholder={t('joinLobby.invitationTokenPlaceholder')}
            value={invitationToken}
            onChangeText={(value) => {
              setInvitationToken(value);
              onClearError?.();
            }}
            maxLength={8}
            autoCapitalize="none"
            autoCorrect={false}
            style={styles.tokenInput}
          />
          <Button
            label={t('joinLobby.join')}
            icon="arrow-forward"
            iconPosition="end"
            iconSize={20}
            onPress={() => onJoin(invitationToken.trim())}
            disabled={!invitationToken.trim() || joining}
            style={styles.action}
            labelStyle={styles.actionLabel}
          />
        </Card>

        {joining && <Text style={sharedStyles.body}>{t('api.loading')}</Text>}
        {error && <Notice icon="error" title={t('api.requestFailedTitle')} description={error} tone="error" />}
        <Notice icon="lock" title={t('joinLobby.protocolTitle')} description={t('joinLobby.protocolBody')} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
