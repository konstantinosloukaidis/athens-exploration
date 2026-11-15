import { StyleSheet } from 'react-native';
import { theme } from '../../theme/tokens';

export const threadSelectionOverviewStyles = StyleSheet.create({
  title: { fontSize: 24, lineHeight: 32 },
  description: { fontSize: 14, lineHeight: 22 },
  threads: { gap: theme.spacing.sm },
  threadCard: { gap: theme.spacing.sm },
  activeThreadCard: { borderWidth: 1, borderColor: theme.colors.primaryContainer },
  threadHeading: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: theme.spacing.sm },
  threadTitle: { flex: 1, fontSize: 18, lineHeight: 24 },
  progress: { fontSize: 12 },
  activateAction: { marginTop: theme.spacing.xs },
  actions: { gap: theme.spacing.sm },
  limit: { fontSize: 12, textAlign: 'center' },
});
