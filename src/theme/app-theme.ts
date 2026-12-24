import { MD3LightTheme, MD3Theme } from 'react-native-paper';

/**
 * Tokens de diseño de GeoReporte alineados a los 5 principios de UI:
 * - Jerarquía visual: contraste tipográfico y acentos semánticos.
 * - Balance: superficies neutras limpias sobre canvas suave.
 * - Contraste: combinaciones texto/fondo >= 4.5:1 (WCAG AA).
 * - Ritmo: escala de espaciado base 4px y radios consistentes.
 * - Proporción: áreas táctiles mínimas de 44x44 px.
 */
export const geoPalette = {
  canvas: '#F4F7FA',
  surface: '#FFFFFF',
  surfaceMuted: '#EBF1F6',
  border: '#D5E0EA',
  inkPrimary: '#0F1E2E',
  inkSecondary: '#475B6D',
  inkMuted: '#64748B',
  brandPrimary: '#0B5ED7',
  brandPrimarySoft: '#E7F0FD',
  brandAccent: '#0D9488',
  brandAccentSoft: '#E6F7F5',
  danger: '#B42318',
  dangerSoft: '#FEE4E2',
} as const;

export interface StatusStyleToken {
  readonly label: string;
  readonly textColor: string;
  readonly backgroundColor: string;
  readonly borderColor: string;
  readonly icon: string;
}

export const statusPalette = {
  pending: {
    label: 'Pendiente',
    textColor: '#9A3412',
    backgroundColor: '#FFF1E6',
    borderColor: '#FDBA74',
    icon: 'clock-outline',
  },
  in_review: {
    label: 'En revisión',
    textColor: '#0B4A9E',
    backgroundColor: '#E7F0FD',
    borderColor: '#93C5FD',
    icon: 'magnify-scan',
  },
  resolved: {
    label: 'Resuelto',
    textColor: '#0F5C43',
    backgroundColor: '#E6F7F0',
    borderColor: '#6EE7B7',
    icon: 'check-circle-outline',
  },
  offline: {
    label: 'Sin conexión',
    textColor: '#7A271A',
    backgroundColor: '#FEE4E2',
    borderColor: '#FCA5A5',
    icon: 'cloud-off-outline',
  },
} as const satisfies Record<string, StatusStyleToken>;

export const priorityPalette = {
  low: {
    label: 'Baja',
    textColor: '#334155',
    backgroundColor: '#F1F5F9',
    borderColor: '#CBD5E1',
  },
  medium: {
    label: 'Media',
    textColor: '#92400E',
    backgroundColor: '#FEF3C7',
    borderColor: '#FCD34D',
  },
  high: {
    label: 'Alta',
    textColor: '#991B1B',
    backgroundColor: '#FEE2E2',
    borderColor: '#FCA5A5',
  },
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const radii = {
  sm: 8,
  md: 12,
  lg: 16,
  pill: 999,
} as const;

export const touchTargets = {
  minSize: 44,
} as const;

export const typography = {
  screenTitle: { fontSize: 22, fontWeight: '700' as const, lineHeight: 28 },
  sectionTitle: { fontSize: 16, fontWeight: '700' as const, lineHeight: 22 },
  cardTitle: { fontSize: 15, fontWeight: '600' as const, lineHeight: 20 },
  body: { fontSize: 14, fontWeight: '400' as const, lineHeight: 20 },
  caption: { fontSize: 12, fontWeight: '500' as const, lineHeight: 16 },
  label: { fontSize: 11, fontWeight: '700' as const, lineHeight: 14 },
} as const;

export const appTheme: MD3Theme = {
  ...MD3LightTheme,
  colors: {
    ...MD3LightTheme.colors,
    primary: geoPalette.brandPrimary,
    onPrimary: '#FFFFFF',
    primaryContainer: geoPalette.brandPrimarySoft,
    onPrimaryContainer: '#083B8A',
    secondary: geoPalette.brandAccent,
    onSecondary: '#FFFFFF',
    secondaryContainer: geoPalette.brandAccentSoft,
    onSecondaryContainer: '#0A5C55',
    background: geoPalette.canvas,
    surface: geoPalette.surface,
    onSurface: geoPalette.inkPrimary,
    surfaceVariant: geoPalette.surfaceMuted,
    onSurfaceVariant: geoPalette.inkSecondary,
    outline: geoPalette.border,
    error: geoPalette.danger,
    onError: '#FFFFFF',
    errorContainer: geoPalette.dangerSoft,
    onErrorContainer: '#7A271A',
  },
};
