import { StyleSheet } from 'react-native';

import { geoPalette, radii, spacing, touchTargets, typography } from '../../../theme/app-theme';

export const reportFilterBarStyles = StyleSheet.create({
  container: {
    paddingTop: spacing.md,
    paddingBottom: spacing.xs,
    gap: spacing.sm,
  },
  searchbar: {
    marginHorizontal: spacing.lg,
    backgroundColor: geoPalette.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: geoPalette.border,
    minHeight: touchTargets.minSize + 4,
  },
  searchInput: {
    ...typography.body,
  },
  chipRow: {
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
  },
  chip: {
    minHeight: touchTargets.minSize,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: geoPalette.border,
    backgroundColor: geoPalette.surface,
  },
  chipPressed: {
    opacity: 0.8,
  },
  chipText: {
    ...typography.caption,
  },
  chipTextActive: {
    fontWeight: '700',
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: 2,
  },
  countText: {
    ...typography.caption,
    color: geoPalette.inkMuted,
  },
  resetBtn: {
    minHeight: 32,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.xs,
  },
  resetText: {
    ...typography.caption,
    color: geoPalette.brandPrimary,
    fontWeight: '700',
  },
});
