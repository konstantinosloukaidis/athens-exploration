import { StyleSheet } from 'react-native';
import { theme } from '../../theme/tokens';

export const threadDetailStyles = StyleSheet.create({
  title: { fontSize: 24, lineHeight: 32 },
  question: { fontSize: 12, textAlign: 'center' },
  clueCard: { gap: theme.spacing.sm },
  location: { fontSize: 18, lineHeight: 24 },
  clueText: { fontSize: 14, lineHeight: 22 },
  status: { fontSize: 12 },
  actions: { gap: theme.spacing.sm },
});
