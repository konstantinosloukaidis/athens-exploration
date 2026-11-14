import { StyleSheet } from 'react-native';
import { theme } from '../../theme/tokens';

export const gameCatalogStyles = StyleSheet.create({
  body: { fontSize: 14, lineHeight: 22 },
  mode: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: theme.spacing.sm,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: theme.radii.pill,
    backgroundColor: theme.colors.surface,
    alignSelf: 'flex-start',
  },
  previewHint: { fontSize: 12, lineHeight: 18 },
  media: { height: 160, borderRadius: theme.radii.control },
  caption: { fontFamily: theme.fonts.bodyMedium, fontSize: 11 },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  badge: { fontFamily: theme.fonts.bodyMedium, color: theme.colors.text },
  threads: { padding: 12, borderRadius: theme.radii.control, backgroundColor: theme.colors.surfaceContainerLow, gap: theme.spacing.xs },
  thread: { fontSize: 12, lineHeight: 18 },
  action: { minHeight: 48, marginTop: 6 },
  actionLabel: { fontSize: 14 },
});
