import { StyleSheet } from 'react-native';
import { theme } from '../../theme/tokens';

export const authStyles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.colors.background },
  fill: { flex: 1 },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.xl,
  },
  contentWidth: { width: '100%', maxWidth: 480, gap: theme.spacing.lg },
  brand: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: theme.spacing.sm },
  logo: { width: 48, height: 48, resizeMode: 'contain' },
  brandName: { color: theme.colors.primary, fontFamily: theme.fonts.headingBold, fontSize: 18 },
  introduction: { alignItems: 'center', gap: theme.spacing.sm, paddingHorizontal: theme.spacing.sm },
  title: { color: theme.colors.text, fontFamily: theme.fonts.headingBold, fontSize: 30, lineHeight: 38, textAlign: 'center' },
  description: { color: theme.colors.textSecondary, fontFamily: theme.fonts.bodyRegular, fontSize: 15, lineHeight: 23, textAlign: 'center' },
  form: { width: '100%', maxWidth: 480, gap: theme.spacing.md, padding: theme.spacing.lg },
  input: { fontSize: 15 },
  action: { minHeight: 54, marginTop: theme.spacing.xs },
  actionLabel: { fontSize: 15 },
  error: { width: '100%', maxWidth: 480 },
});
