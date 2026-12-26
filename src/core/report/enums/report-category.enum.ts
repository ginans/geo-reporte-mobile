export enum ReportCategory {
  Pothole = 'pothole',
  Streetlight = 'streetlight',
  Dumping = 'dumping',
  Signage = 'signage',
  WaterLeak = 'water_leak',
  Other = 'other',
}

export interface ReportCategoryMeta {
  readonly value: ReportCategory;
  readonly label: string;
  readonly description: string;
  readonly icon: string;
}

export const REPORT_CATEGORY_META: Record<ReportCategory, ReportCategoryMeta> = {
  [ReportCategory.Pothole]: {
    value: ReportCategory.Pothole,
    label: 'Bache',
    description: 'Daño o hundimiento en calzada o vereda.',
    icon: 'road-variant',
  },
  [ReportCategory.Streetlight]: {
    value: ReportCategory.Streetlight,
    label: 'Luminaria',
    description: 'Foco apagado, intermitente o poste dañado.',
    icon: 'lightbulb-outline',
  },
  [ReportCategory.Dumping]: {
    value: ReportCategory.Dumping,
    label: 'Microbasural',
    description: 'Acumulación ilegal de basura o escombros.',
    icon: 'delete-outline',
  },
  [ReportCategory.Signage]: {
    value: ReportCategory.Signage,
    label: 'Señalética',
    description: 'Señal de tránsito dañada, caída o ilegible.',
    icon: 'sign-caution',
  },
  [ReportCategory.WaterLeak]: {
    value: ReportCategory.WaterLeak,
    label: 'Fuga de agua',
    description: 'Filtración o rotura en vía pública.',
    icon: 'water-alert-outline',
  },
  [ReportCategory.Other]: {
    value: ReportCategory.Other,
    label: 'Otro',
    description: 'Otra incidencia urbana que requiere revisión.',
    icon: 'alert-circle-outline',
  },
};

export const REPORT_CATEGORIES: readonly ReportCategoryMeta[] = Object.values(REPORT_CATEGORY_META);
