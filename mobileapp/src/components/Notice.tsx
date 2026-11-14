import { MaterialIcons } from '@expo/vector-icons';
import type { ComponentProps, ReactNode } from 'react';
import { Text, View } from 'react-native';
import { sharedStyles } from '../theme/styles';
import { theme } from '../theme/tokens';
import Card from './Card';
import { componentStyles } from './components.styles';

type NoticeProps = {
  icon: ComponentProps<typeof MaterialIcons>['name'];
  title: string;
  description: string;
  tone?: 'neutral' | 'error';
  children?: ReactNode;
};

export default function Notice({ icon, title, description, tone = 'neutral', children }: NoticeProps) {
  const error = tone === 'error';

  return (
    <Card style={[componentStyles.notice, error && componentStyles.errorNotice]}>
      <View style={componentStyles.noticeHeading}>
        <View style={componentStyles.noticeIcon}>
          <MaterialIcons name={icon} size={22} color={error ? theme.colors.error : theme.colors.outline} />
        </View>
        <View style={componentStyles.noticeContent}>
          <Text style={[sharedStyles.heading, componentStyles.noticeTitle, error && componentStyles.errorText]}>{title}</Text>
          <Text style={[sharedStyles.body, componentStyles.noticeDescription, error && componentStyles.errorText]}>
            {description}
          </Text>
        </View>
      </View>
      {children}
    </Card>
  );
}
