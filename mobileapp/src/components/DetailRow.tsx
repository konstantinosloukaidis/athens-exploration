import { MaterialIcons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { Text, View } from 'react-native';
import { sharedStyles } from '../theme/styles';
import { theme } from '../theme/tokens';
import { componentStyles as styles } from './components.styles';

type DetailRowProps = {
  icon: ComponentProps<typeof MaterialIcons>['name'];
  label: string;
  value: string;
  stacked?: boolean;
};

export default function DetailRow({ icon, label, value, stacked = false }: DetailRowProps) {
  return (
    <View style={styles.detailRow}>
      <View style={stacked && styles.detailRowIcon}>
        <MaterialIcons name={icon} size={stacked ? 20 : 16} color={theme.colors.primary} />
      </View>
      <View style={[styles.detailRowContent, stacked && styles.stackedDetailContent]}>
        <Text style={[sharedStyles.detail, styles.detailRowLabel, stacked && styles.stackedDetailLabel]}>{label}</Text>
        <Text style={[sharedStyles.label, styles.detailRowValue, stacked && styles.stackedDetailValue]}>{value}</Text>
      </View>
    </View>
  );
}
