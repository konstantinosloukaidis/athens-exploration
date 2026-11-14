import { MaterialIcons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { sharedStyles } from '../theme/styles';
import { theme } from '../theme/tokens';
import { componentStyles } from './components.styles';

type IconLabelProps = {
  icon: ComponentProps<typeof MaterialIcons>['name'];
  label: string;
  style?: StyleProp<ViewStyle>;
};

export default function IconLabel({ icon, label, style }: IconLabelProps) {
  return (
    <View style={[componentStyles.iconLabel, style]}>
      <MaterialIcons name={icon} size={18} color={theme.colors.primaryContainer} />
      <Text style={sharedStyles.detail}>{label}</Text>
    </View>
  );
}
