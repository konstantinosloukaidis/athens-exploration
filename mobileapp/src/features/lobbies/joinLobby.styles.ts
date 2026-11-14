import { StyleSheet } from 'react-native';
import { theme } from '../../theme/tokens';

export const joinLobbyStyles = StyleSheet.create({
  introduction: { gap: theme.spacing.sm, paddingTop: theme.spacing.sm, paddingBottom: theme.spacing.xs },
  dispatch: { alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 5, fontSize: 11 },
  title: { fontSize: 24, lineHeight: 32 },
  body: { fontSize: 14, lineHeight: 22 },
  form: { padding: 20, gap: theme.spacing.md, borderRadius: 32 },
  tokenInput: { fontSize: 14 },
  action: { minHeight: 52, gap: theme.spacing.sm },
  actionLabel: { fontFamily: theme.fonts.headingBold, fontSize: 18 },
});
