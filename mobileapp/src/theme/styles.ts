import { StyleSheet } from 'react-native';
import { theme } from './tokens';

export const sharedStyles = StyleSheet.create({
  fill: { flex: 1 },
  content: { padding: theme.spacing.md, gap: theme.spacing.md },
  spaciousContent: { padding: theme.spacing.md, gap: theme.spacing.lg },
  card: {
    borderRadius: theme.radii.card,
    backgroundColor: theme.colors.surface,
    shadowColor: theme.colors.text,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  heading: { color: theme.colors.text, fontFamily: theme.fonts.headingBold },
  body: { color: theme.colors.textSecondary, fontFamily: theme.fonts.bodyRegular },
  detail: { color: theme.colors.textSecondary, fontFamily: theme.fonts.bodyMedium, fontSize: 12 },
  label: { fontFamily: theme.fonts.bodyBold, fontSize: 12 },
  button: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: theme.radii.pill,
    backgroundColor: theme.colors.primaryContainer,
  },
});
