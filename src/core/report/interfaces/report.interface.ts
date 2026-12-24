import { ReportCategory } from '../enums/report-category.enum';
import { ReportPriority } from '../enums/report-priority.enum';
import { ReportStatus } from '../enums/report-status.enum';
import { SyncState } from '../enums/sync-state.enum';
import { ReportLocation } from './report-location.interface';
import { WeatherSnapshot } from './weather-snapshot.interface';

export interface Report {
  readonly id: string;
  readonly userId: string;
  readonly title: string;
  readonly description: string;
  readonly category: ReportCategory;
  readonly priority: ReportPriority;
  readonly status: ReportStatus;
  readonly photoUri: string | null;
  readonly photoDataUrl: string | null;
  readonly location: ReportLocation | null;
  readonly weather: WeatherSnapshot | null;
  readonly syncState: SyncState;
  readonly syncError?: string;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface CreateReportInput {
  readonly title: string;
  readonly description: string;
  readonly category: ReportCategory;
  readonly priority: ReportPriority;
  readonly photoUri?: string | null;
  readonly photoDataUrl?: string | null;
  readonly location?: ReportLocation | null;
  readonly weather?: WeatherSnapshot | null;
}

export interface UpdateReportInput {
  readonly title?: string;
  readonly description?: string;
  readonly category?: ReportCategory;
  readonly priority?: ReportPriority;
  readonly status?: ReportStatus;
  readonly photoUri?: string | null;
  readonly photoDataUrl?: string | null;
  readonly location?: ReportLocation | null;
  readonly weather?: WeatherSnapshot | null;
}

export interface ReportFilters {
  readonly query?: string;
  readonly status?: ReportStatus | 'all';
  readonly category?: ReportCategory | 'all';
  readonly onlyPendingSync?: boolean;
}

export interface ReportPagination {
  readonly page: number;
  readonly pageSize: number;
}

export interface ReportPageResult {
  readonly items: readonly Report[];
  readonly total: number;
  readonly page: number;
  readonly hasMore: boolean;
}

export interface ReportStats {
  readonly total: number;
  readonly pending: number;
  readonly inReview: number;
  readonly resolved: number;
  readonly pendingSync: number;
}
