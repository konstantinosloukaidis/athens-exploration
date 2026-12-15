import { StyleSheet } from 'react-native';
import { theme } from '../../theme/tokens';

export const lobbyRoomStyles = StyleSheet.create({
  heading: { fontSize: 26 },
  section: { gap: theme.spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: theme.spacing.sm },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm },
  token: { fontFamily: theme.fonts.bodyBold, fontSize: 16, color: theme.colors.primary, letterSpacing: 1 },
  invitationActions: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm },
  invitationButton: { flex: 1, minWidth: 120 },
  action: { minHeight: 50 },
});
