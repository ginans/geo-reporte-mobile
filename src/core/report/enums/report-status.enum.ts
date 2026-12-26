export enum ReportStatus {
  Pending = 'pending',
  InReview = 'in_review',
  Resolved = 'resolved',
}

export const REPORT_STATUS_LABELS: Record<ReportStatus, string> = {
  [ReportStatus.Pending]: 'Pendiente',
  [ReportStatus.InReview]: 'En revisión',
  [ReportStatus.Resolved]: 'Resuelto',
};

export const REPORT_STATUSES: readonly ReportStatus[] = [
  ReportStatus.Pending,
  ReportStatus.InReview,
  ReportStatus.Resolved,
];
