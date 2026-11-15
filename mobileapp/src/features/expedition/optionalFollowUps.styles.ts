import { StyleSheet } from 'react-native';
import { theme } from '../../theme/tokens';

export const optionalFollowUpsStyles = StyleSheet.create({
  card: { padding: 20, gap: theme.spacing.md, borderRadius: 32 },
  title: { fontSize: 24, lineHeight: 32 },
  description: { fontSize: 14, lineHeight: 22 },
  question: { fontSize: 17, lineHeight: 24 },
  choose: { fontSize: 12 },
  options: { gap: theme.spacing.sm },
  option: { minHeight: 50, justifyContent: 'flex-start', paddingHorizontal: 16 },
  optionLabel: { fontSize: 14, lineHeight: 20 },
  feedback: { marginTop: theme.spacing.xs },
  actions: { flexDirection: 'row', gap: theme.spacing.sm },
  action: { flex: 1, minHeight: 50 },
});
