import { CreateReportInput, UpdateReportInput } from '../../report/interfaces/report.interface';

export type OutboxOperationType = 'create' | 'update' | 'delete';

export interface OutboxItem {
  readonly id: string;
  readonly reportId: string;
  readonly operation: OutboxOperationType;
  readonly payload?: CreateReportInput | UpdateReportInput;
  readonly attempts: number;
  readonly lastError?: string;
  readonly queuedAt: string;
}

export interface SyncResultSummary {
  readonly syncedCount: number;
  readonly failedCount: number;
  readonly remainingCount: number;
  readonly errors: readonly string[];
  readonly finishedAt: string;
}
