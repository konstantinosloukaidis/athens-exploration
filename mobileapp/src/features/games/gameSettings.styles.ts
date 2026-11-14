import { StyleSheet } from 'react-native';
import { theme } from '../../theme/tokens';

export const gameSettingsStyles = StyleSheet.create({
  labels: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.xs },
  stats: { gap: theme.spacing.sm },
  parameters: { gap: 10 },
  sectionHeading: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: theme.spacing.sm, justifyContent: 'space-between' },
  sectionTitle: { fontSize: 18 },
  parameterCard: { borderRadius: theme.radii.control },
  confirmation: { gap: theme.spacing.sm },
  confirmButton: { minHeight: 56 },
  confirmLabel: { fontSize: 14 },
  confirmHint: { textAlign: 'center', lineHeight: 18 },
});
