import { StyleSheet } from 'react-native';

import { geoPalette, spacing } from '../../theme/app-theme';

export const reportsListScreenStyles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: geoPalette.canvas,
  },
  listContent: {
    flexGrow: 1,
    paddingBottom: 92,
  },
  separator: {
    height: spacing.md,
  },
  footerLoader: {
    paddingVertical: spacing.lg,
    alignItems: 'center',
  },
  footerSpacer: {
    height: spacing.lg,
  },
  fab: {
    position: 'absolute',
    right: spacing.lg,
    bottom: spacing.lg,
    backgroundColor: geoPalette.brandPrimary,
  },
});
