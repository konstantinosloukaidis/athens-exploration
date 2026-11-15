import { StyleSheet } from 'react-native';
import { theme } from '../../theme/tokens';

export const lobbyStyles = StyleSheet.create({
  heading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: theme.spacing.sm },
  title: { fontSize: 26 },
  subtitle: { marginTop: 2, fontSize: 13 },
  activeCount: { overflow: 'hidden', paddingHorizontal: 10, paddingVertical: 7, fontSize: 11 },
  inviteNotice: {
    gap: theme.spacing.sm,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: theme.radii.control,
    backgroundColor: theme.colors.surface,
  },
  actions: { flexDirection: 'row', gap: theme.spacing.sm },
  action: { flex: 1, minHeight: 50 },
  previewAction: { gap: theme.spacing.xs },
  previewDescription: { fontSize: 12 },
  lobbies: { gap: theme.spacing.md },
  cardHeading: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: theme.spacing.sm },
  cardTitle: { flex: 1, fontSize: 17 },
  details: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: theme.spacing.sm, marginTop: 12 },
  enterButton: { marginTop: 14 },
});
