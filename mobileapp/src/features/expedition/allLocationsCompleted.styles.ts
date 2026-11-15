import { StyleSheet } from 'react-native';
import { theme } from '../../theme/tokens';

export const allLocationsCompletedStyles = StyleSheet.create({
  title: { fontSize: 24, lineHeight: 32 },
  card: { gap: theme.spacing.sm, borderRadius: 32 },
  description: { fontSize: 14, lineHeight: 22 },
  progress: { fontSize: 12 },
  sessionCap: { fontSize: 12 },
  actions: { gap: theme.spacing.sm, marginTop: theme.spacing.xs },
});
