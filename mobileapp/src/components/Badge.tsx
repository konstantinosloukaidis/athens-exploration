import { MaterialIcons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { Text, type StyleProp, type TextStyle } from 'react-native';
import { sharedStyles } from '../theme/styles';
import { theme } from '../theme/tokens';
import { componentStyles } from './components.styles';

type BadgeProps = {
  label: string;
  icon?: ComponentProps<typeof MaterialIcons>['name'];
  tone?: 'muted' | 'highlight' | 'success';
  style?: StyleProp<TextStyle>;
};

export default function Badge({ label, icon, tone = 'muted', style }: BadgeProps) {
  return (
    <Text style={[
      sharedStyles.label,
      componentStyles.badge,
      tone === 'highlight' && componentStyles.highlightedBadge,
      tone === 'success' && componentStyles.successBadge,
      style,
    ]}>
      {icon && <MaterialIcons name={icon} size={14} color={tone === 'success' ? theme.colors.onSecondaryContainer : theme.colors.primaryContainer} />}
      {icon && ' '}
      {label}
    </Text>
  );
}
