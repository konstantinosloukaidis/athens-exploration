import type { ReactNode } from 'react';
import { Text, TextInput, View, type TextInputProps } from 'react-native';
import { sharedStyles } from '../theme/styles';
import { theme } from '../theme/tokens';
import { componentStyles } from './components.styles';

type InputFieldProps = TextInputProps & {
  label: string;
  hint?: string;
  trailingAction?: ReactNode;
};

export default function InputField({ label, hint, trailingAction, style, ...input }: InputFieldProps) {
  return (
    <View style={componentStyles.field}>
      <View style={componentStyles.fieldHeading}>
        <Text style={[sharedStyles.label, componentStyles.fieldLabel]}>{label}</Text>
        {hint && <Text style={componentStyles.fieldHint}>{hint}</Text>}
      </View>
      <View style={componentStyles.fieldRow}>
        <TextInput
          accessibilityLabel={label}
          placeholderTextColor={theme.colors.outline}
          {...input}
          style={[componentStyles.input, style]}
        />
        {trailingAction}
      </View>
    </View>
  );
}
