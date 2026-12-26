import { StyleSheet } from 'react-native';

import { geoPalette, radii, spacing, touchTargets, typography } from '../../theme/app-theme';

export const reportDetailScreenStyles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: geoPalette.canvas,
  },
  scrollContent: {
    padding: spacing.lg,
    gap: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  heroPhoto: {
    width: '100%',
    height: 230,
    borderRadius: radii.lg,
    backgroundColor: geoPalette.surfaceMuted,
  },
  heroPlaceholder: {
    width: '100%',
    height: 150,
    borderRadius: radii.lg,
    backgroundColor: geoPalette.brandPrimarySoft,
    borderWidth: 1,
    borderColor: geoPalette.border,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  heroPlaceholderText: {
    ...typography.cardTitle,
    color: geoPalette.brandPrimary,
  },
  card: {
    backgroundColor: geoPalette.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: geoPalette.border,
    padding: spacing.lg,
    gap: spacing.md,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  title: {
    ...typography.screenTitle,
    color: geoPalette.inkPrimary,
  },
  description: {
    ...typography.body,
    color: geoPalette.inkSecondary,
    lineHeight: 22,
  },
  syncErrorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.sm,
    borderRadius: radii.md,
    backgroundColor: geoPalette.dangerSoft,
  },
  syncErrorText: {
    ...typography.caption,
    color: geoPalette.danger,
    flex: 1,
  },
  timestamps: {
    borderTopWidth: 1,
    borderTopColor: geoPalette.border,
    paddingTop: spacing.sm,
    gap: 2,
  },
  metaText: {
    ...typography.caption,
    color: geoPalette.inkMuted,
  },
  sectionTitle: {
    ...typography.sectionTitle,
    color: geoPalette.inkPrimary,
  },
  statusButtons: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  statusBtn: {
    flex: 1,
    minHeight: touchTargets.minSize,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: spacing.xs,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: geoPalette.border,
    backgroundColor: geoPalette.surface,
  },
  statusBtnText: {
    ...typography.caption,
    color: geoPalette.inkSecondary,
    textAlign: 'center',
  },
  infoList: {
    gap: spacing.sm,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  infoText: {
    flex: 1,
  },
  infoLabel: {
    ...typography.label,
    color: geoPalette.inkMuted,
  },
  infoValue: {
    ...typography.body,
    color: geoPalette.inkPrimary,
  },
  weatherBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radii.md,
    backgroundColor: geoPalette.brandAccentSoft,
  },
  weatherTextBlock: {
    flex: 1,
  },
  weatherTitle: {
    ...typography.cardTitle,
    fontSize: 14,
    color: geoPalette.brandAccent,
  },
  actions: {
    gap: spacing.sm,
  },
  actionBtn: {
    borderRadius: radii.md,
  },
  actionContent: {
    minHeight: touchTargets.minSize + 4,
  },
  deleteBtn: {
    borderColor: geoPalette.dangerSoft,
  },
  pressed: {
    opacity: 0.8,
  },
});
