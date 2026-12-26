import { ReportStatus } from '../../core/report/enums/report-status.enum';
import { SyncState } from '../../core/report/enums/sync-state.enum';
import { IReportRepository } from '../../core/report/interfaces/report-repository.interface';
import {
  CreateReportInput,
  Report,
  ReportFilters,
  ReportPageResult,
  ReportPagination,
  UpdateReportInput,
} from '../../core/report/interfaces/report.interface';
import { offlineStorageService } from '../storage/offline-storage.service';
import { applyReportFilters } from './report.mapper';

const DEFAULT_PAGE_SIZE = 15;

export class LocalReportAdapter implements IReportRepository {
  constructor(private readonly userId: string) {}

  async list(filters?: ReportFilters, pagination?: ReportPagination): Promise<ReportPageResult> {
    const stored = await offlineStorageService.loadCachedReports(this.userId);
    const filtered = applyReportFilters(stored, filters);

    const page = Math.max(1, pagination?.page ?? 1);
    const pageSize = Math.max(1, pagination?.pageSize ?? DEFAULT_PAGE_SIZE);
    const start = (page - 1) * pageSize;
    const items = filtered.slice(start, start + pageSize);

    return {
      items,
      total: filtered.length,
      page,
      hasMore: start + items.length < filtered.length,
    };
  }

  async getById(id: string): Promise<Report | null> {
    const stored = await offlineStorageService.loadCachedReports(this.userId);
    return stored.find((report) => report.id === id) ?? null;
  }

  async create(input: CreateReportInput): Promise<Report> {
    const stored = await offlineStorageService.loadCachedReports(this.userId);
    const now = new Date().toISOString();

    const report: Report = {
      id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      userId: this.userId,
      title: input.title.trim(),
      description: input.description.trim(),
      category: input.category,
      priority: input.priority,
      status: ReportStatus.Pending,
      photoUri: input.photoUri ?? null,
      photoDataUrl: input.photoDataUrl ?? null,
      location: input.location ?? null,
      weather: input.weather ?? null,
      syncState: SyncState.Synced,
      createdAt: now,
      updatedAt: now,
    };

    await offlineStorageService.saveCachedReports(this.userId, [report, ...stored]);
    return report;
  }

  async update(id: string, input: UpdateReportInput): Promise<Report> {
    const stored = await offlineStorageService.loadCachedReports(this.userId);
    const index = stored.findIndex((report) => report.id === id);
    if (index === -1) {
      throw new Error('No se encontró el reporte solicitado en almacenamiento local.');
    }

    const current = stored[index];
    const updated: Report = {
      ...current,
      title: input.title !== undefined ? input.title.trim() : current.title,
      description: input.description !== undefined ? input.description.trim() : current.description,
      category: input.category ?? current.category,
      priority: input.priority ?? current.priority,
      status: input.status ?? current.status,
      photoUri: input.photoUri !== undefined ? input.photoUri : current.photoUri,
      photoDataUrl: input.photoDataUrl !== undefined ? input.photoDataUrl : current.photoDataUrl,
      location: input.location !== undefined ? input.location : current.location,
      weather: input.weather !== undefined ? input.weather : current.weather,
      updatedAt: new Date().toISOString(),
    };

    const next = [...stored];
    next[index] = updated;
    await offlineStorageService.saveCachedReports(this.userId, next);
    return updated;
  }

  async delete(id: string): Promise<void> {
    const stored = await offlineStorageService.loadCachedReports(this.userId);
    const next = stored.filter((report) => report.id !== id);
    await offlineStorageService.saveCachedReports(this.userId, next);
  }
}
