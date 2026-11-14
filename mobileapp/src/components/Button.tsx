import { MaterialIcons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { Pressable, Text, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import { sharedStyles } from '../theme/styles';
import { theme } from '../theme/tokens';
import { componentStyles } from './components.styles';

type ButtonContentProps = {
  label: string;
  icon?: ComponentProps<typeof MaterialIcons>['name'];
  iconSize?: number;
  iconPosition?: 'start' | 'end';
  variant?: 'primary' | 'outline' | 'text' | 'secondary';
  disabled?: boolean;
  labelStyle?: StyleProp<TextStyle>;
};

type ButtonProps = ButtonContentProps & {
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
};

export function ButtonContent({
  label,
  icon,
  iconSize = 18,
  iconPosition = 'start',
  variant = 'primary',
  disabled = false,
  labelStyle,
}: ButtonContentProps) {
  const color = disabled
    ? theme.colors.outline
    : variant === 'primary' || variant === 'secondary' ? theme.colors.surface : theme.colors.primaryContainer;
  const iconElement = icon && <MaterialIcons name={icon} size={iconSize} color={color} />;

  return (
    <>
      {iconPosition === 'start' && iconElement}
      <Text style={[
        sharedStyles.label,
        disabled ? componentStyles.disabledLabel : variant === 'primary' || variant === 'secondary' ? componentStyles.primaryLabel : componentStyles.outlineLabel,
        labelStyle,
      ]}>{label}</Text>
      {iconPosition === 'end' && iconElement}
    </>
  );
}

export default function Button({ onPress, style, disabled = false, variant = 'primary', ...content }: ButtonProps) {
  const isDisabled = disabled || !onPress;

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled }}
      style={({ pressed }) => [
        sharedStyles.button,
        variant === 'outline' && componentStyles.outlineButton,
        variant === 'text' && componentStyles.textButton,
        variant === 'secondary' && componentStyles.secondaryButton,
        style,
        isDisabled && componentStyles.disabledButton,
        pressed && componentStyles.pressedButton,
      ]}
    >
      <ButtonContent {...content} variant={variant} disabled={isDisabled} />
    </Pressable>
  );
}
