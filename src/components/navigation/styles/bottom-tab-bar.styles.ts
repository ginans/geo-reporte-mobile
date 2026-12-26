import { StyleSheet } from 'react-native';

import { geoPalette, radii, spacing, touchTargets, typography } from '../../../theme/app-theme';

export const bottomTabBarStyles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: geoPalette.surface,
    borderTopWidth: 1,
    borderTopColor: geoPalette.border,
    paddingTop: spacing.xs,
  },
  tabButton: {
    flex: 1,
    minHeight: Math.max(touchTargets.minSize, 52),
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    paddingVertical: spacing.xs,
  },
  iconPill: {
    paddingHorizontal: spacing.lg,
    paddingVertical: 3,
    borderRadius: radii.pill,
    position: 'relative',
  },
  iconPillActive: {
    backgroundColor: geoPalette.brandPrimarySoft,
  },
  badge: {
    position: 'absolute',
    top: -3,
    right: 6,
    minWidth: 18,
    height: 18,
    borderRadius: radii.pill,
    paddingHorizontal: 4,
    backgroundColor: geoPalette.brandPrimary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  label: {
    ...typography.caption,
  },
  labelActive: {
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.75,
  },
});
