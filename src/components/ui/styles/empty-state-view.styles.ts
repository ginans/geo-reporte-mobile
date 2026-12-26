import { StyleSheet } from 'react-native';

import { geoPalette, radii, spacing, touchTargets, typography } from '../../../theme/app-theme';

export const emptyStateViewStyles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xxl,
    paddingVertical: spacing.xxxl,
    gap: spacing.md,
  },
  iconCircle: {
    width: 68,
    height: 68,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  title: {
    ...typography.sectionTitle,
    color: geoPalette.inkPrimary,
    textAlign: 'center',
  },
  subtitle: {
    ...typography.body,
    color: geoPalette.inkSecondary,
    textAlign: 'center',
    maxWidth: 320,
  },
  button: {
    borderRadius: radii.md,
    marginTop: spacing.xs,
  },
  buttonContent: {
    minHeight: touchTargets.minSize,
    paddingHorizontal: spacing.lg,
  },
});
