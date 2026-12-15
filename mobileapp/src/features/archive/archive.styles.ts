import { StyleSheet } from 'react-native';
import { theme } from '../../theme/tokens';

export const archiveStyles = StyleSheet.create({
  heading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: theme.spacing.sm },
  title: { fontSize: 26 },
  subtitle: { marginTop: 2, fontSize: 13 },
  countBadge: { overflow: 'hidden', paddingHorizontal: 10, paddingVertical: 7, fontSize: 11 },
  action: { minHeight: 50 },
  lobbies: { gap: theme.spacing.md },
});
