import { ReportCategory } from '../../core/report/enums/report-category.enum';
import { ReportPriority } from '../../core/report/enums/report-priority.enum';
import { ReportStatus } from '../../core/report/enums/report-status.enum';
import { SyncState } from '../../core/report/enums/sync-state.enum';
import {
  CreateReportInput,
  Report,
  ReportFilters,
  UpdateReportInput,
} from '../../core/report/interfaces/report.interface';

export interface SupabaseReportRow {
  readonly id: string;
  readonly user_id: string;
  readonly title: string;
  readonly description: string;
  readonly category: ReportCategory;
  readonly priority: ReportPriority;
  readonly status: ReportStatus;
  readonly photo_data_url: string | null;
  readonly latitude: number | null;
  readonly longitude: number | null;
  readonly accuracy_meters: number | null;
  readonly address: string | null;
  readonly commune: string | null;
  readonly weather_temp_c: number | null;
  readonly weather_condition: string | null;
  readonly weather_code: number | null;
  readonly created_at: string;
  readonly updated_at: string;
}

export function mapRowToReport(row: SupabaseReportRow): Report {
  const hasLocation = typeof row.latitude === 'number' && typeof row.longitude === 'number';
  const hasWeather =
    typeof row.weather_temp_c === 'number' && typeof row.weather_condition === 'string';

  return {
    id: row.id,
    userId: row.user_id,
    title: row.title,
    description: row.description,
    category: row.category,
    priority: row.priority,
    status: row.status,
    photoUri: null,
    photoDataUrl: row.photo_data_url,
    location: hasLocation
      ? {
          latitude: row.latitude as number,
          longitude: row.longitude as number,
          accuracyMeters: row.accuracy_meters ?? null,
          address: row.address ?? undefined,
          commune: row.commune ?? undefined,
          capturedAt: row.created_at,
        }
      : null,
    weather: hasWeather
      ? {
          temperatureC: row.weather_temp_c as number,
          weatherCode: row.weather_code ?? 0,
          conditionLabel: row.weather_condition as string,
          windSpeedKmh: 0,
          fetchedAt: row.created_at,
        }
      : null,
    syncState: SyncState.Synced,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapCreateInputToRow(
  userId: string,
  input: CreateReportInput,
): Partial<SupabaseReportRow> {
  return {
    user_id: userId,
    title: input.title.trim(),
    description: input.description.trim(),
    category: input.category,
    priority: input.priority,
    status: ReportStatus.Pending,
    photo_data_url: input.photoDataUrl ?? null,
    latitude: input.location?.latitude ?? null,
    longitude: input.location?.longitude ?? null,
    accuracy_meters: input.location?.accuracyMeters ?? null,
    address: input.location?.address ?? null,
    commune: input.location?.commune ?? null,
    weather_temp_c: input.weather?.temperatureC ?? null,
    weather_condition: input.weather?.conditionLabel ?? null,
    weather_code: input.weather?.weatherCode ?? null,
  };
}

export function mapUpdateInputToRow(input: UpdateReportInput): Partial<SupabaseReportRow> {
  const row: Record<string, unknown> = {};

  if (input.title !== undefined) row.title = input.title.trim();
  if (input.description !== undefined) row.description = input.description.trim();
  if (input.category !== undefined) row.category = input.category;
  if (input.priority !== undefined) row.priority = input.priority;
  if (input.status !== undefined) row.status = input.status;
  if (input.photoDataUrl !== undefined) row.photo_data_url = input.photoDataUrl;

  if (input.location !== undefined) {
    row.latitude = input.location?.latitude ?? null;
    row.longitude = input.location?.longitude ?? null;
    row.accuracy_meters = input.location?.accuracyMeters ?? null;
    row.address = input.location?.address ?? null;
    row.commune = input.location?.commune ?? null;
  }

  if (input.weather !== undefined) {
    row.weather_temp_c = input.weather?.temperatureC ?? null;
    row.weather_condition = input.weather?.conditionLabel ?? null;
    row.weather_code = input.weather?.weatherCode ?? null;
  }

  return row as Partial<SupabaseReportRow>;
}

export function parseContentRangeTotal(contentRange: string | null, fallbackLength: number): number {
  if (!contentRange) return fallbackLength;
  const parts = contentRange.split('/');
  if (parts.length !== 2) return fallbackLength;
  const total = Number.parseInt(parts[1], 10);
  return Number.isFinite(total) && total >= 0 ? total : fallbackLength;
}

export function applyReportFilters(
  reports: readonly Report[],
  filters?: ReportFilters,
): Report[] {
  const query = filters?.query?.trim().toLowerCase() ?? '';
  const statusFilter = filters?.status ?? 'all';
  const categoryFilter = filters?.category ?? 'all';
  const onlyPendingSync = filters?.onlyPendingSync === true;

  return reports
    .filter((report) => {
      if (statusFilter !== 'all' && report.status !== statusFilter) {
        return false;
      }
      if (categoryFilter !== 'all' && report.category !== categoryFilter) {
        return false;
      }
      if (onlyPendingSync && report.syncState === SyncState.Synced) {
        return false;
      }
      if (query) {
        const haystack = [
          report.title,
          report.description,
          report.location?.address ?? '',
          report.location?.commune ?? '',
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(query)) {
          return false;
        }
      }
      return true;
    })
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
}
