import { MaterialIcons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { Text, View } from 'react-native';
import { sharedStyles } from '../theme/styles';
import { theme } from '../theme/tokens';
import { componentStyles } from './components.styles';

type EmptyStateProps = {
  icon: ComponentProps<typeof MaterialIcons>['name'];
  title: string;
  description: string;
};

export default function EmptyState({ icon, title, description }: EmptyStateProps) {
  return (
    <View style={componentStyles.emptyState}>
      <MaterialIcons name={icon} size={36} color={theme.colors.primaryContainer} />
      <Text style={[sharedStyles.heading, componentStyles.emptyTitle]}>{title}</Text>
      <Text style={[sharedStyles.body, componentStyles.emptyDescription]}>{description}</Text>
    </View>
  );
}
