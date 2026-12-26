import { StyleSheet } from 'react-native';

import { geoPalette, radii, spacing, touchTargets, typography } from '../../../theme/app-theme';

export const appHeaderStyles = StyleSheet.create({
  container: {
    backgroundColor: geoPalette.surface,
    borderBottomWidth: 1,
    borderBottomColor: geoPalette.border,
  },
  bar: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    gap: spacing.xs,
  },
  iconBtn: {
    width: touchTargets.minSize,
    height: touchTargets.minSize,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleBlock: {
    flex: 1,
    paddingHorizontal: spacing.xs,
  },
  title: {
    ...typography.sectionTitle,
    color: geoPalette.inkPrimary,
  },
  subtitle: {
    ...typography.caption,
    color: geoPalette.inkMuted,
  },
  rightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingRight: spacing.xs,
  },
  syncBtn: {
    minWidth: touchTargets.minSize,
    minHeight: 36,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm,
    borderRadius: radii.pill,
    backgroundColor: geoPalette.brandPrimarySoft,
  },
  syncCount: {
    ...typography.label,
    color: geoPalette.brandPrimary,
  },
  netPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: spacing.sm,
    paddingVertical: 5,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  netDot: {
    width: 7,
    height: 7,
    borderRadius: radii.pill,
  },
  netText: {
    ...typography.label,
  },
  pressed: {
    backgroundColor: geoPalette.surfaceMuted,
  },
});
