import { StyleSheet } from 'react-native';
import { theme } from '../theme/tokens';

export const profileMenuStyles = StyleSheet.create({
  overlay: { flex: 1, alignItems: 'flex-end' },
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(24, 28, 30, 0.18)',
  },
  menu: {
    width: '90%',
    maxWidth: 360,
    marginTop: theme.spacing.sm,
    marginRight: theme.spacing.sm,
    padding: theme.spacing.md,
    gap: theme.spacing.md,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radii.card,
    shadowColor: theme.colors.primary,
    shadowOpacity: 0.16,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  email: {
    width: '100%',
    flexShrink: 1,
    flexWrap: 'wrap',
    color: theme.colors.text,
    fontFamily: theme.fonts.bodyMedium,
    fontSize: 16,
    lineHeight: 24,
  },
  logoutButton: { width: '100%' },
});
