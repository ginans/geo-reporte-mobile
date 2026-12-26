import { StyleSheet } from 'react-native';

import { geoPalette, spacing, typography } from '../theme/app-theme';

export const appStyles = StyleSheet.create({
  appShell: {
    flex: 1,
    backgroundColor: geoPalette.canvas,
  },
  contentArea: {
    flex: 1,
  },
  loadingScreen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    backgroundColor: geoPalette.canvas,
  },
  loadingText: {
    ...typography.body,
    color: geoPalette.inkSecondary,
  },
});
