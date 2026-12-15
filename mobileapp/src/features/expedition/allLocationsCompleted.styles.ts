import { StyleSheet } from 'react-native';
import { theme } from '../../theme/tokens';

export const allLocationsCompletedStyles = StyleSheet.create({
  title: { fontSize: 24, lineHeight: 32 },
  card: { gap: theme.spacing.sm, borderRadius: 32 },
  description: { fontSize: 14, lineHeight: 22 },
  progress: { fontSize: 12 },
  sessionCap: { fontSize: 12 },
  resultsCard: { gap: theme.spacing.sm, borderRadius: 32, marginTop: theme.spacing.md },
  resultsHeading: { fontSize: 16 },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.sm,
    paddingVertical: 6,
  },
  locationLabel: { flex: 1, fontSize: 13 },
  followUpsSummary: { fontSize: 12, marginTop: theme.spacing.xs },
  actions: { gap: theme.spacing.sm, marginTop: theme.spacing.xs },
});
