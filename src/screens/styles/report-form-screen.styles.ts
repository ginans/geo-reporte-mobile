import { StyleSheet } from 'react-native';

import { geoPalette, radii, spacing, touchTargets, typography } from '../../theme/app-theme';

export const reportFormScreenStyles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: geoPalette.canvas,
  },
  scrollContent: {
    padding: spacing.lg,
    gap: spacing.lg,
    paddingBottom: spacing.xxxl + spacing.lg,
  },
  sectionCard: {
    backgroundColor: geoPalette.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: geoPalette.border,
    padding: spacing.lg,
    gap: spacing.md,
  },
  sectionTitle: {
    ...typography.sectionTitle,
    color: geoPalette.inkPrimary,
  },
  sectionHint: {
    ...typography.caption,
    color: geoPalette.inkMuted,
  },
  fieldLabel: {
    ...typography.caption,
    color: geoPalette.inkSecondary,
    fontWeight: '700',
  },
  textarea: {
    minHeight: 100,
  },
  optionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  categoryChip: {
    minHeight: touchTargets.minSize,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: geoPalette.border,
    backgroundColor: geoPalette.surface,
  },
  categoryChipSelected: {
    backgroundColor: geoPalette.brandPrimary,
    borderColor: geoPalette.brandPrimary,
  },
  chipText: {
    ...typography.caption,
  },
  chipTextSelected: {
    fontWeight: '700',
  },
  priorityRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  priorityBtn: {
    flex: 1,
    minHeight: touchTargets.minSize,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: geoPalette.border,
    backgroundColor: geoPalette.surface,
  },
  priorityText: {
    ...typography.caption,
    color: geoPalette.inkSecondary,
  },
  actionRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  flexBtn: {
    flex: 1,
    borderRadius: radii.md,
  },
  fullBtn: {
    borderRadius: radii.md,
  },
  btnContent: {
    minHeight: touchTargets.minSize,
  },
  inlineLoader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  photoPreviewBox: {
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: geoPalette.border,
    overflow: 'hidden',
    backgroundColor: geoPalette.canvas,
  },
  photoPreview: {
    width: '100%',
    height: 190,
  },
  photoFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    gap: spacing.sm,
  },
  photoMeta: {
    ...typography.caption,
    color: geoPalette.inkSecondary,
    flex: 1,
  },
  removeBtn: {
    minHeight: 36,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.xs,
  },
  removeText: {
    ...typography.caption,
    color: geoPalette.danger,
    fontWeight: '700',
  },
  gpsCard: {
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: geoPalette.border,
    backgroundColor: geoPalette.canvas,
    padding: spacing.md,
    gap: spacing.sm,
  },
  gpsRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  gpsTextBlock: {
    flex: 1,
    gap: 2,
  },
  gpsAddress: {
    ...typography.cardTitle,
    fontSize: 14,
    color: geoPalette.inkPrimary,
  },
  gpsMeta: {
    ...typography.caption,
    color: geoPalette.inkSecondary,
  },
  clearIconBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weatherStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: geoPalette.border,
    paddingTop: spacing.sm,
  },
  weatherStripText: {
    ...typography.caption,
    color: geoPalette.brandAccent,
    fontWeight: '600',
    flex: 1,
  },
  submitBlock: {
    gap: spacing.sm,
  },
  submitContent: {
    minHeight: touchTargets.minSize + 6,
  },
  pressed: {
    opacity: 0.8,
  },
});
