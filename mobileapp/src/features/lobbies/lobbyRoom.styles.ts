import { StyleSheet } from 'react-native';
import { theme } from '../../theme/tokens';

export const lobbyRoomStyles = StyleSheet.create({
  heading: { fontSize: 26 },
  section: { gap: theme.spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: theme.spacing.sm },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm },
  action: { minHeight: 50 },
});
