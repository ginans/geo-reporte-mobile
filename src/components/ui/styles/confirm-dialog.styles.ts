import { StyleSheet } from 'react-native';

import { geoPalette, radii, spacing, touchTargets, typography } from '../../../theme/app-theme';

export const confirmDialogStyles = StyleSheet.create({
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
    gap: spacing.md,
  },
  title: {
    ...typography.sectionTitle,
    color: geoPalette.inkPrimary,
  },
  message: {
    ...typography.body,
    color: geoPalette.inkSecondary,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  button: {
    borderRadius: radii.md,
  },
  buttonContent: {
    minHeight: touchTargets.minSize,
    paddingHorizontal: spacing.sm,
  },
});
