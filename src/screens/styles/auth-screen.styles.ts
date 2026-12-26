import { StyleSheet } from 'react-native';

import { geoPalette, radii, spacing, touchTargets, typography } from '../../theme/app-theme';

export const authScreenStyles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: geoPalette.canvas,
  },
  scrollContent: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  container: {
    width: '100%',
    maxWidth: 440,
    gap: spacing.xl,
  },
  brandBlock: {
    alignItems: 'center',
    gap: spacing.sm,
  },
  logoCircle: {
    width: 72,
    height: 72,
    borderRadius: radii.lg,
    backgroundColor: geoPalette.brandPrimary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: geoPalette.inkPrimary,
  },
  brandSubtitle: {
    ...typography.body,
    color: geoPalette.inkSecondary,
    textAlign: 'center',
    maxWidth: 340,
  },
  modeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
    borderRadius: radii.pill,
    backgroundColor: geoPalette.brandPrimarySoft,
    marginTop: spacing.xs,
  },
  modeBadgeText: {
    ...typography.caption,
    color: geoPalette.brandPrimary,
    fontWeight: '700',
  },
  card: {
    backgroundColor: geoPalette.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: geoPalette.border,
    padding: spacing.xl,
    gap: spacing.md,
  },
  modeSwitcher: {
    flexDirection: 'row',
    gap: spacing.xs,
    backgroundColor: geoPalette.surfaceMuted,
    padding: 4,
    borderRadius: radii.md,
  },
  switchBtn: {
    flex: 1,
    borderRadius: radii.sm,
  },
  switchContent: {
    minHeight: touchTargets.minSize,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: geoPalette.dangerSoft,
    borderRadius: radii.md,
    padding: spacing.md,
  },
  errorText: {
    ...typography.caption,
    color: geoPalette.danger,
    flex: 1,
  },
  primaryBtn: {
    borderRadius: radii.md,
  },
  primaryBtnContent: {
    minHeight: touchTargets.minSize + 4,
  },
  configWarningBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: '#FFF1E6',
    borderWidth: 1,
    borderColor: '#FDBA74',
    borderRadius: radii.md,
    padding: spacing.md,
  },
  configWarningText: {
    ...typography.caption,
    color: '#9A3412',
    flex: 1,
  },
});
