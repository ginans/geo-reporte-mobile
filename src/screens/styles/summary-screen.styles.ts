import { StyleSheet } from 'react-native';

import {
  geoPalette,
  radii,
  spacing,
  statusPalette,
  touchTargets,
  typography,
} from '../../theme/app-theme';

export const summaryScreenStyles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: geoPalette.canvas,
  },
  scrollContent: {
    padding: spacing.lg,
    gap: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  kpiCard: {
    width: '47.5%',
    flexGrow: 1,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: geoPalette.border,
    padding: spacing.lg,
    gap: 4,
  },
  kpiValue: {
    fontSize: 28,
    fontWeight: '800',
  },
  kpiLabel: {
    ...typography.caption,
    color: geoPalette.inkSecondary,
    fontWeight: '700',
  },
  card: {
    backgroundColor: geoPalette.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: geoPalette.border,
    padding: spacing.lg,
    gap: spacing.md,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  sectionTitle: {
    ...typography.sectionTitle,
    color: geoPalette.inkPrimary,
    flexShrink: 1,
  },
  bodyText: {
    ...typography.body,
    color: geoPalette.inkSecondary,
  },
  bold: {
    fontWeight: '700',
    color: geoPalette.inkPrimary,
  },
  caption: {
    ...typography.caption,
    color: geoPalette.inkMuted,
  },
  btn: {
    borderRadius: radii.md,
  },
  btnContent: {
    minHeight: touchTargets.minSize,
  },
  categoryList: {
    gap: spacing.sm,
  },
  categoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  categoryLabelRow: {
    width: 118,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  categoryLabel: {
    ...typography.caption,
    color: geoPalette.inkPrimary,
  },
  barTrack: {
    flex: 1,
    height: 10,
    borderRadius: radii.pill,
    backgroundColor: geoPalette.surfaceMuted,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: radii.pill,
    backgroundColor: geoPalette.brandPrimary,
  },
  categoryCount: {
    ...typography.caption,
    fontWeight: '700',
    color: geoPalette.inkPrimary,
    width: 24,
    textAlign: 'right',
  },
  metricsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  metricPill: {
    flex: 1,
    minWidth: 70,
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
  logList: {
    gap: spacing.xs,
  },
  logItem: {
    paddingVertical: spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: geoPalette.surfaceMuted,
    gap: 2,
  },
  logTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  logMethod: {
    ...typography.label,
    color: geoPalette.brandPrimary,
    minWidth: 42,
  },
  logUrl: {
    ...typography.caption,
    color: geoPalette.inkPrimary,
    flex: 1,
  },
  cacheTag: {
    ...typography.label,
    color: geoPalette.brandAccent,
  },
  statusTag: {
    ...typography.label,
    color: statusPalette.resolved.textColor,
  },
  logMeta: {
    ...typography.label,
    color: geoPalette.inkMuted,
  },
  permRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.xs,
  },
  permLabel: {
    ...typography.body,
    color: geoPalette.inkPrimary,
    flex: 1,
  },
  permStatus: {
    ...typography.caption,
    fontWeight: '700',
  },
});
