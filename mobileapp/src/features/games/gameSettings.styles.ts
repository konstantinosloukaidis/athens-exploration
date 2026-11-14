import { StyleSheet } from 'react-native';
import { theme } from '../../theme/tokens';

export const gameSettingsStyles = StyleSheet.create({
  gameCard: { gap: theme.spacing.md },
  gameHeading: { flexDirection: 'row', alignItems: 'flex-start', gap: theme.spacing.md },
  gameTitle: { fontSize: 20, lineHeight: 28 },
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
