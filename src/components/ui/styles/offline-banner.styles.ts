import { StyleSheet } from 'react-native';

import { radii, spacing, statusPalette, touchTargets, typography } from '../../../theme/app-theme';

export const offlineBannerStyles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
  },
  message: {
    ...typography.caption,
    flex: 1,
  },
  syncButton: {
    minHeight: touchTargets.minSize,
    paddingHorizontal: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: statusPalette.pending.borderColor,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  syncButtonText: {
    ...typography.caption,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.78,
  },
  disabled: {
    opacity: 0.6,
  },
});
