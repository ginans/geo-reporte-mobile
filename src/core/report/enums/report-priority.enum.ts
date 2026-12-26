export enum ReportPriority {
  Low = 'low',
  Medium = 'medium',
  High = 'high',
}

export const REPORT_PRIORITY_LABELS: Record<ReportPriority, string> = {
  [ReportPriority.Low]: 'Baja',
  [ReportPriority.Medium]: 'Media',
  [ReportPriority.High]: 'Alta',
};

export const REPORT_PRIORITIES: readonly ReportPriority[] = [
  ReportPriority.Low,
  ReportPriority.Medium,
  ReportPriority.High,
];
