import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import AppChrome from '../../components/AppChrome';
import Badge from '../../components/Badge';
import Button from '../../components/Button';
import Card from '../../components/Card';
import IconLabel from '../../components/IconLabel';
import InputField from '../../components/InputField';
import Notice from '../../components/Notice';
import { sharedStyles } from '../../theme/styles';
import JoinLobbyPreview from './JoinLobbyPreview';
import { joinLobbyStyles as styles } from './joinLobby.styles';

type JoinLobbyScreenProps = {
  onVerify?: (invitation: { code: string; link: string }) => void;
};

export default function JoinLobbyScreen({ onVerify }: JoinLobbyScreenProps) {
  const { t } = useTranslation();
  const [code, setCode] = useState('');
  const [link, setLink] = useState('');
  const [showLink, setShowLink] = useState(false);

  function clearInvitation() {
    setCode('');
    setLink('');
  }

  return (
    <AppChrome activeTab="lobbies">
      <KeyboardAvoidingView style={sharedStyles.fill} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView
          style={sharedStyles.fill}
          contentContainerStyle={sharedStyles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.introduction}>
            <Badge label={t('joinLobby.dispatch')} tone="success" style={styles.dispatch} />
            <Text style={[sharedStyles.heading, styles.title]}>{t('joinLobby.title')}</Text>
            <Text style={[sharedStyles.body, styles.body]}>{t('joinLobby.description')}</Text>
          </View>

          <Card style={styles.form}>
            <InputField
              label={t('joinLobby.passcodeLabel')}
              hint={t('joinLobby.passcodeHint')}
              placeholder={t('joinLobby.passcodePlaceholder')}
              value={code}
              onChangeText={setCode}
              autoCapitalize="characters"
              autoCorrect={false}
              style={styles.codeInput}
              trailingAction={<Button label={t('joinLobby.paste')} icon="content-paste" iconSize={16} style={styles.paste} />}
            />
            <Button
              label={t('joinLobby.toggleLink')}
              icon="link"
              variant="text"
              onPress={() => setShowLink(!showLink)}
              style={styles.linkToggle}
            />
            {showLink && (
              <InputField
                label={t('joinLobby.linkLabel')}
                placeholder={t('joinLobby.linkPlaceholder')}
                value={link}
                onChangeText={setLink}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="url"
              />
            )}
            <Button
              label={t('joinLobby.verify')}
              icon="arrow-forward"
              iconPosition="end"
              iconSize={20}
              onPress={onVerify ? () => onVerify({ code, link: showLink ? link : '' }) : undefined}
              disabled={!code.trim() && !(showLink && link.trim())}
              style={styles.action}
              labelStyle={styles.actionLabel}
            />
          </Card>

          <View style={styles.previewHeading}>
            <Text style={[sharedStyles.label, styles.previewLabel]}>{t('joinLobby.previewLabel')}</Text>
            <Text style={[sharedStyles.body, styles.previewHint]}>{t('joinLobby.previewHint')}</Text>
          </View>
          <JoinLobbyPreview />
          <Notice
            icon="error"
            title={t('joinLobby.invalidTitle')}
            description={t('joinLobby.invalidDescription', { code: 'MUM-09' })}
            tone="error"
          >
            <View style={styles.constraint}>
              <IconLabel icon="info" label={t('joinLobby.constraintTitle')} />
              <Text style={[sharedStyles.body, styles.constraintBody]}>{t('joinLobby.constraintBody')}</Text>
              <Button label={t('joinLobby.clear')} icon="replay" variant="outline" onPress={clearInvitation} style={styles.clear} />
            </View>
          </Notice>
          <Notice icon="lock" title={t('joinLobby.protocolTitle')} description={t('joinLobby.protocolBody')} />
        </ScrollView>
      </KeyboardAvoidingView>
    </AppChrome>
  );
}
