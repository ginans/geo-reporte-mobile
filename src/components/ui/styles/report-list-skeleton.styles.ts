import { StyleSheet } from 'react-native';

import { geoPalette, radii, spacing } from '../../../theme/app-theme';

export const reportListSkeletonStyles = StyleSheet.create({
  container: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    gap: spacing.md,
  },
  card: {
    flexDirection: 'row',
    gap: spacing.md,
    backgroundColor: geoPalette.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: geoPalette.border,
    padding: spacing.md,
  },
  thumb: {
    width: 76,
    height: 76,
    borderRadius: radii.md,
    backgroundColor: geoPalette.surfaceMuted,
  },
  content: {
    flex: 1,
    gap: spacing.sm,
  },
  badgeRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  pill: {
    height: 18,
    borderRadius: radii.pill,
    backgroundColor: geoPalette.surfaceMuted,
  },
  pillWide: {
    width: 82,
  },
  pillShort: {
    width: 68,
  },
  titleLine: {
    height: 15,
    width: '82%',
    borderRadius: radii.sm,
    backgroundColor: geoPalette.surfaceMuted,
  },
  bodyLine: {
    height: 11,
    width: '96%',
    borderRadius: radii.sm,
    backgroundColor: geoPalette.surfaceMuted,
  },
  bodyLineShort: {
    width: '60%',
  },
});
