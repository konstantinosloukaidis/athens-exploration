import type { ReactNode } from 'react';
import { Pressable, View, type StyleProp, type ViewStyle } from 'react-native';
import { sharedStyles } from '../theme/styles';
import { componentStyles } from './components.styles';

type CardProps = {
  children: ReactNode;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
};

export default function Card({ children, onPress, style }: CardProps) {
  const cardStyle = [sharedStyles.card, componentStyles.card, style];

  return onPress ? (
    <Pressable style={cardStyle} onPress={onPress} accessibilityRole="button">
      {children}
    </Pressable>
  ) : (
    <View style={cardStyle}>{children}</View>
  );
}
