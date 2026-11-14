import { StyleSheet } from 'react-native';
import { theme } from '../../theme/tokens';

export const gameCatalogStyles = StyleSheet.create({
  body: { fontSize: 14, lineHeight: 22 },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  badge: { fontFamily: theme.fonts.bodyMedium, color: theme.colors.text },
  action: { minHeight: 48, marginTop: 6 },
  actionLabel: { fontSize: 14 },
});
