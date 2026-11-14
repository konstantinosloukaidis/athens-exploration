import { MaterialIcons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { Pressable, type AccessibilityState } from 'react-native';
import { theme } from '../theme/tokens';
import { componentStyles } from './components.styles';

type IconButtonProps = {
  icon: ComponentProps<typeof MaterialIcons>['name'];
  label: string;
  onPress?: () => void;
  accessibilityState?: AccessibilityState;
};

export default function IconButton({ icon, label, onPress, accessibilityState }: IconButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ ...accessibilityState, disabled: !onPress }}
      style={({ pressed }) => [componentStyles.iconButton, pressed && componentStyles.pressedButton]}
    >
      <MaterialIcons name={icon} size={20} color={onPress ? theme.colors.textSecondary : theme.colors.outline} />
    </Pressable>
  );
}
