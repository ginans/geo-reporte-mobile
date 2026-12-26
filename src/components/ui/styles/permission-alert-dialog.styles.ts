import { StyleSheet } from 'react-native';

import { geoPalette, radii, spacing, touchTargets, typography } from '../../../theme/app-theme';

export const permissionAlertDialogStyles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 30, 46, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  cardWrapper: {
    width: '100%',
    maxWidth: 400,
  },
  card: {
    backgroundColor: geoPalette.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: geoPalette.border,
    padding: spacing.xl,
    alignItems: 'center',
    gap: spacing.md,
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: radii.pill,
    backgroundColor: geoPalette.brandPrimarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    ...typography.sectionTitle,
    color: geoPalette.inkPrimary,
    textAlign: 'center',
  },
  message: {
    ...typography.body,
    color: geoPalette.inkSecondary,
    textAlign: 'center',
  },
  actions: {
    width: '100%',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  button: {
    borderRadius: radii.md,
  },
  buttonContent: {
    minHeight: touchTargets.minSize,
  },
});
