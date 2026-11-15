import { StyleSheet } from 'react-native';
import { theme } from '../../theme/tokens';

export const expeditionPartyLobbyStyles = StyleSheet.create({
  title: { fontSize: 24, lineHeight: 32 },
  description: { fontSize: 14, lineHeight: 22 },
  participants: { gap: theme.spacing.sm },
  participantCard: { gap: theme.spacing.sm },
  participantHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: theme.spacing.sm },
  actions: { gap: theme.spacing.sm },
  waitingText: { fontSize: 12, textAlign: 'center' },
});
