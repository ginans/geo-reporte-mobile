import { StyleSheet } from 'react-native';

import { geoPalette, radii, spacing, touchTargets, typography } from '../../../theme/app-theme';

export const sideMenuDrawerStyles = StyleSheet.create({
  overlay: {
    flex: 1,
    flexDirection: 'row',
  },
  drawer: {
    width: '82%',
    maxWidth: 320,
    backgroundColor: geoPalette.surface,
    borderRightWidth: 1,
    borderRightColor: geoPalette.border,
    paddingHorizontal: spacing.lg,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 30, 46, 0.45)',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  brandIcon: {
    width: 34,
    height: 34,
    borderRadius: radii.md,
    backgroundColor: geoPalette.brandPrimary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTitle: {
    ...typography.sectionTitle,
    color: geoPalette.inkPrimary,
  },
  closeBtn: {
    width: touchTargets.minSize,
    height: touchTargets.minSize,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollBody: {
    gap: spacing.lg,
    paddingBottom: spacing.lg,
  },
  userCard: {
    backgroundColor: geoPalette.canvas,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: geoPalette.border,
    padding: spacing.md,
    gap: 4,
  },
  userName: {
    ...typography.cardTitle,
    color: geoPalette.inkPrimary,
  },
  userEmail: {
    ...typography.caption,
    color: geoPalette.inkMuted,
  },
  modePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
    marginTop: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radii.pill,
    backgroundColor: geoPalette.brandPrimarySoft,
  },
  modeText: {
    ...typography.label,
    color: geoPalette.brandPrimary,
  },
  section: {
    gap: spacing.sm,
  },
  sectionTitle: {
    ...typography.caption,
    color: geoPalette.inkMuted,
    textTransform: 'uppercase',
    fontWeight: '700',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  netBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  netBadgeText: {
    ...typography.label,
  },
  metaText: {
    ...typography.caption,
    color: geoPalette.inkSecondary,
  },
  menuItem: {
    minHeight: touchTargets.minSize,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.sm,
    borderRadius: radii.md,
  },
  menuItemText: {
    ...typography.body,
    color: geoPalette.inkPrimary,
  },
  metricsGrid: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  metricBox: {
    flex: 1,
    backgroundColor: geoPalette.canvas,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: geoPalette.border,
    padding: spacing.sm,
    alignItems: 'center',
  },
  metricValue: {
    ...typography.cardTitle,
    color: geoPalette.brandPrimary,
  },
  metricLabel: {
    ...typography.label,
    color: geoPalette.inkMuted,
  },
  footer: {
    borderTopWidth: 1,
    borderTopColor: geoPalette.border,
    paddingTop: spacing.md,
  },
  actionBtn: {
    borderRadius: radii.md,
  },
  actionContent: {
    minHeight: touchTargets.minSize,
  },
  logoutBtn: {
    borderColor: geoPalette.dangerSoft,
  },
  pressed: {
    backgroundColor: geoPalette.surfaceMuted,
  },
});
