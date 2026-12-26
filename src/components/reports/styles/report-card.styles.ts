import { StyleSheet } from 'react-native';

import { geoPalette, radii, spacing, typography } from '../../../theme/app-theme';

export const reportCardStyles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    gap: spacing.md,
    backgroundColor: geoPalette.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: geoPalette.border,
    padding: spacing.md,
  },
  pressed: {
    opacity: 0.85,
    backgroundColor: geoPalette.canvas,
  },
  thumbnail: {
    width: 76,
    height: 76,
    borderRadius: radii.md,
    backgroundColor: geoPalette.surfaceMuted,
  },
  placeholderThumb: {
    width: 76,
    height: 76,
    borderRadius: radii.md,
    backgroundColor: geoPalette.brandPrimarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xs,
    gap: 2,
  },
  thumbLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: geoPalette.brandPrimary,
  },
  content: {
    flex: 1,
    gap: 5,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  title: {
    ...typography.cardTitle,
    color: geoPalette.inkPrimary,
  },
  description: {
    ...typography.body,
    color: geoPalette.inkSecondary,
    fontSize: 13,
    lineHeight: 18,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: 2,
  },
  metaChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  metaText: {
    ...typography.caption,
    color: geoPalette.inkMuted,
    flexShrink: 1,
  },
  weatherChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  weatherText: {
    ...typography.caption,
    color: geoPalette.brandAccent,
    fontWeight: '700',
  },
  dateText: {
    ...typography.label,
    color: geoPalette.inkMuted,
  },
});
