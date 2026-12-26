import { getActiveDataSource } from '../../config/env.config';
import { AuthSession } from '../../core/auth/interfaces/auth-session.interface';
import { ReportStatus } from '../../core/report/enums/report-status.enum';
import { SyncState } from '../../core/report/enums/sync-state.enum';
import {
  CreateReportInput,
  Report,
  ReportFilters,
  ReportPageResult,
  ReportPagination,
  ReportStats,
  UpdateReportInput,
} from '../../core/report/interfaces/report.interface';
import { OutboxItem, SyncResultSummary } from '../../core/sync/interfaces/outbox-item.interface';
import { LocalReportAdapter } from '../api/local-report.adapter';
import { applyReportFilters } from '../api/report.mapper';
import { SupabaseReportAdapter } from '../api/supabase-report.adapter';
import { HttpError } from '../http/http-client';
import { offlineStorageService } from '../storage/offline-storage.service';

export interface MutationResult {
  readonly report: Report;
  readonly queuedOffline: boolean;
}

export interface DeleteResult {
  readonly queuedOffline: boolean;
}

const DEFAULT_PAGE_SIZE = 15;

export function computeReportStats(reports: readonly Report[]): ReportStats {
  let pending = 0;
  let inReview = 0;
  let resolved = 0;
  let pendingSync = 0;

  for (const report of reports) {
    if (report.status === ReportStatus.Pending) pending += 1;
    else if (report.status === ReportStatus.InReview) inReview += 1;
    else if (report.status === ReportStatus.Resolved) resolved += 1;

    if (report.syncState !== SyncState.Synced) {
      pendingSync += 1;
    }
  }

  return {
    total: reports.length,
    pending,
    inReview,
    resolved,
    pendingSync,
  };
}

function isRemoteSession(session: AuthSession): boolean {
  return getActiveDataSource() === 'supabase' && session.user.mode === 'supabase';
}

function shouldQueueForOffline(error: unknown): boolean {
  if (error instanceof HttpError) {
    return error.isTransient;
  }
  return false;
}

function createOutboxId(): string {
  return `outbox-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function createTempReportId(): string {
  return `temp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Orquestador offline-first: combina caché local inmediata, escritura optimista
 * y cola outbox FIFO con reintento automático al recuperar conectividad.
 */
export class ReportSyncManager {
  async getCachedReportsPage(
    userId: string,
    filters?: ReportFilters,
    pagination?: ReportPagination,
  ): Promise<ReportPageResult> {
    const localAdapter = new LocalReportAdapter(userId);
    return localAdapter.list(filters, pagination);
  }

  async syncAndFetchReports(
    session: AuthSession,
    filters?: ReportFilters,
    pagination?: ReportPagination,
    isOnline = true,
    signal?: AbortSignal,
  ): Promise<ReportPageResult> {
    const userId = session.user.id;
    if (!isRemoteSession(session) || !isOnline) {
      return this.getCachedReportsPage(userId, filters, pagination);
    }

    const remoteAdapter = new SupabaseReportAdapter(session);
    const page = Math.max(1, pagination?.page ?? 1);
    const pageSize = Math.max(1, pagination?.pageSize ?? DEFAULT_PAGE_SIZE);

    const remotePage = await remoteAdapter.list(filters, { page, pageSize }, signal);
    const [cached, outbox] = await Promise.all([
      offlineStorageService.loadCachedReports(userId),
      offlineStorageService.loadOutbox(userId),
    ]);

    const merged = this.mergeRemoteWithPending(cached, remotePage.items, outbox, page === 1);
    await Promise.all([
      offlineStorageService.saveCachedReports(userId, merged),
      offlineStorageService.setLastSyncAt(userId, new Date().toISOString()),
    ]);

    const hasLocalOnlyFilters = Boolean(filters?.onlyPendingSync);
    if (hasLocalOnlyFilters) {
      return this.getCachedReportsPage(userId, filters, { page, pageSize });
    }

    const filteredPending = applyReportFilters(
      merged.filter((item) => item.syncState !== SyncState.Synced),
      filters,
    );
    const remoteIds = new Set(remotePage.items.map((item) => item.id));
    const pendingExtras = filteredPending.filter((item) => !remoteIds.has(item.id));
    const pendingById = new Map(filteredPending.map((item) => [item.id, item]));

    const combinedItems = [
      ...(page === 1 ? pendingExtras : []),
      ...remotePage.items.map((item) => pendingById.get(item.id) ?? item),
    ];

    return {
      items: combinedItems,
      total: remotePage.total + (page === 1 ? pendingExtras.length : 0),
      page: remotePage.page,
      hasMore: remotePage.hasMore,
    };
  }

  async createReport(
    session: AuthSession,
    input: CreateReportInput,
    isOnline = true,
  ): Promise<MutationResult> {
    const userId = session.user.id;
    if (!isRemoteSession(session)) {
      const localAdapter = new LocalReportAdapter(userId);
      const report = await localAdapter.create(input);
      return { report, queuedOffline: false };
    }

    const now = new Date().toISOString();
    const optimistic: Report = {
      id: createTempReportId(),
      userId,
      title: input.title.trim(),
      description: input.description.trim(),
      category: input.category,
      priority: input.priority,
      status: ReportStatus.Pending,
      photoUri: input.photoUri ?? null,
      photoDataUrl: input.photoDataUrl ?? null,
      location: input.location ?? null,
      weather: input.weather ?? null,
      syncState: SyncState.PendingCreate,
      createdAt: now,
      updatedAt: now,
    };

    const cached = await offlineStorageService.loadCachedReports(userId);
    await offlineStorageService.saveCachedReports(userId, [optimistic, ...cached]);

    if (!isOnline) {
      await offlineStorageService.enqueueOutbox(userId, {
        id: createOutboxId(),
        reportId: optimistic.id,
        operation: 'create',
        payload: input,
        attempts: 0,
        queuedAt: now,
      });
      return { report: optimistic, queuedOffline: true };
    }

    try {
      const remoteAdapter = new SupabaseReportAdapter(session);
      const savedRemote = await remoteAdapter.create(input);
      const syncedReport: Report = {
        ...savedRemote,
        photoUri: input.photoUri ?? savedRemote.photoUri,
        syncState: SyncState.Synced,
      };
      await this.replaceCachedReport(userId, optimistic.id, syncedReport);
      await offlineStorageService.setLastSyncAt(userId, new Date().toISOString());
      return { report: syncedReport, queuedOffline: false };
    } catch (error) {
      if (!shouldQueueForOffline(error)) {
        await this.removeCachedReport(userId, optimistic.id);
        throw error;
      }

      const errorMessage = error instanceof Error ? error.message : 'Error de red';
      const queuedReport: Report = {
        ...optimistic,
        syncError: errorMessage,
      };
      await this.replaceCachedReport(userId, optimistic.id, queuedReport);
      await offlineStorageService.enqueueOutbox(userId, {
        id: createOutboxId(),
        reportId: optimistic.id,
        operation: 'create',
        payload: input,
        attempts: 1,
        lastError: errorMessage,
        queuedAt: now,
      });
      return { report: queuedReport, queuedOffline: true };
    }
  }

  async updateReport(
    session: AuthSession,
    id: string,
    input: UpdateReportInput,
    isOnline = true,
  ): Promise<MutationResult> {
    const userId = session.user.id;
    if (!isRemoteSession(session)) {
      const localAdapter = new LocalReportAdapter(userId);
      const report = await localAdapter.update(id, input);
      return { report, queuedOffline: false };
    }

    const cached = await offlineStorageService.loadCachedReports(userId);
    const existing = cached.find((item) => item.id === id);
    if (!existing) {
      throw new Error('No se encontró el reporte solicitado en la caché local.');
    }

    const now = new Date().toISOString();
    const isLocalPendingCreate = existing.syncState === SyncState.PendingCreate;
    const optimistic: Report = {
      ...existing,
      title: input.title !== undefined ? input.title.trim() : existing.title,
      description:
        input.description !== undefined ? input.description.trim() : existing.description,
      category: input.category ?? existing.category,
      priority: input.priority ?? existing.priority,
      status: input.status ?? existing.status,
      photoUri: input.photoUri !== undefined ? input.photoUri : existing.photoUri,
      photoDataUrl: input.photoDataUrl !== undefined ? input.photoDataUrl : existing.photoDataUrl,
      location: input.location !== undefined ? input.location : existing.location,
      weather: input.weather !== undefined ? input.weather : existing.weather,
      syncState: isLocalPendingCreate ? SyncState.PendingCreate : SyncState.PendingUpdate,
      syncError: undefined,
      updatedAt: now,
    };

    await this.replaceCachedReport(userId, id, optimistic);

    if (!isOnline || isLocalPendingCreate) {
      await offlineStorageService.enqueueOutbox(userId, {
        id: createOutboxId(),
        reportId: id,
        operation: 'update',
        payload: input,
        attempts: 0,
        queuedAt: now,
      });
      return { report: optimistic, queuedOffline: true };
    }

    try {
      const remoteAdapter = new SupabaseReportAdapter(session);
      const savedRemote = await remoteAdapter.update(id, input);
      const syncedReport: Report = {
        ...savedRemote,
        photoUri: optimistic.photoUri,
        syncState: SyncState.Synced,
      };
      await this.replaceCachedReport(userId, id, syncedReport);
      await offlineStorageService.setLastSyncAt(userId, new Date().toISOString());
      return { report: syncedReport, queuedOffline: false };
    } catch (error) {
      if (!shouldQueueForOffline(error)) {
        await this.replaceCachedReport(userId, id, existing);
        throw error;
      }

      const errorMessage = error instanceof Error ? error.message : 'Error de red';
      const queuedReport: Report = {
        ...optimistic,
        syncError: errorMessage,
      };
      await this.replaceCachedReport(userId, id, queuedReport);
      await offlineStorageService.enqueueOutbox(userId, {
        id: createOutboxId(),
        reportId: id,
        operation: 'update',
        payload: input,
        attempts: 1,
        lastError: errorMessage,
        queuedAt: now,
      });
      return { report: queuedReport, queuedOffline: true };
    }
  }

  async deleteReport(
    session: AuthSession,
    id: string,
    isOnline = true,
  ): Promise<DeleteResult> {
    const userId = session.user.id;
    if (!isRemoteSession(session)) {
      const localAdapter = new LocalReportAdapter(userId);
      await localAdapter.delete(id);
      return { queuedOffline: false };
    }

    const cached = await offlineStorageService.loadCachedReports(userId);
    const existing = cached.find((item) => item.id === id);
    await this.removeCachedReport(userId, id);

    // Si nunca llegó al servidor, el coalescing elimina la operación create pendiente.
    if (existing?.syncState === SyncState.PendingCreate) {
      await offlineStorageService.enqueueOutbox(userId, {
        id: createOutboxId(),
        reportId: id,
        operation: 'delete',
        attempts: 0,
        queuedAt: new Date().toISOString(),
      });
      return { queuedOffline: false };
    }

    if (!isOnline) {
      await offlineStorageService.enqueueOutbox(userId, {
        id: createOutboxId(),
        reportId: id,
        operation: 'delete',
        attempts: 0,
        queuedAt: new Date().toISOString(),
      });
      return { queuedOffline: true };
    }

    try {
      const remoteAdapter = new SupabaseReportAdapter(session);
      await remoteAdapter.delete(id);
      await offlineStorageService.setLastSyncAt(userId, new Date().toISOString());
      return { queuedOffline: false };
    } catch (error) {
      if (!shouldQueueForOffline(error)) {
        if (existing) {
          const current = await offlineStorageService.loadCachedReports(userId);
          await offlineStorageService.saveCachedReports(userId, [existing, ...current]);
        }
        throw error;
      }

      const errorMessage = error instanceof Error ? error.message : 'Error de red';
      await offlineStorageService.enqueueOutbox(userId, {
        id: createOutboxId(),
        reportId: id,
        operation: 'delete',
        attempts: 1,
        lastError: errorMessage,
        queuedAt: new Date().toISOString(),
      });
      return { queuedOffline: true };
    }
  }

  async flushOutbox(session: AuthSession): Promise<SyncResultSummary> {
    const userId = session.user.id;
    if (!isRemoteSession(session)) {
      return {
        syncedCount: 0,
        failedCount: 0,
        remainingCount: 0,
        errors: [],
        finishedAt: new Date().toISOString(),
      };
    }

    const remoteAdapter = new SupabaseReportAdapter(session);
    const initialQueue = await offlineStorageService.loadOutbox(userId);
    const remaining: OutboxItem[] = [];
    const errors: string[] = [];
    const idRemap = new Map<string, string>();
    let syncedCount = 0;

    for (const rawItem of initialQueue) {
      const targetId = idRemap.get(rawItem.reportId) ?? rawItem.reportId;

      try {
        if (rawItem.operation === 'create') {
          const payload = rawItem.payload as CreateReportInput;
          const savedRemote = await remoteAdapter.create(payload);
          const cached = await offlineStorageService.loadCachedReports(userId);
          const localVersion = cached.find((entry) => entry.id === targetId);
          const syncedReport: Report = {
            ...savedRemote,
            photoUri: localVersion?.photoUri ?? savedRemote.photoUri,
            syncState: SyncState.Synced,
            syncError: undefined,
          };
          await this.replaceCachedReport(userId, targetId, syncedReport);
          idRemap.set(targetId, savedRemote.id);
          syncedCount += 1;
        } else if (rawItem.operation === 'update') {
          const payload = rawItem.payload as UpdateReportInput;
          const savedRemote = await remoteAdapter.update(targetId, payload);
          const cached = await offlineStorageService.loadCachedReports(userId);
          const localVersion = cached.find((entry) => entry.id === targetId);
          await this.replaceCachedReport(userId, targetId, {
            ...savedRemote,
            photoUri: localVersion?.photoUri ?? savedRemote.photoUri,
            syncState: SyncState.Synced,
            syncError: undefined,
          });
          syncedCount += 1;
        } else if (rawItem.operation === 'delete') {
          await remoteAdapter.delete(targetId);
          await this.removeCachedReport(userId, targetId);
          syncedCount += 1;
        }
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Error al sincronizar';
        errors.push(errorMessage);
        remaining.push({
          ...rawItem,
          reportId: targetId,
          attempts: rawItem.attempts + 1,
          lastError: errorMessage,
        });

        if (rawItem.operation !== 'delete') {
          const cached = await offlineStorageService.loadCachedReports(userId);
          const target = cached.find((entry) => entry.id === targetId);
          if (target) {
            await this.replaceCachedReport(userId, targetId, {
              ...target,
              syncState: SyncState.Error,
              syncError: errorMessage,
            });
          }
        }
      }
    }

    await offlineStorageService.saveOutbox(userId, remaining);
    if (syncedCount > 0) {
      await offlineStorageService.setLastSyncAt(userId, new Date().toISOString());
    }

    return {
      syncedCount,
      failedCount: remaining.length,
      remainingCount: remaining.length,
      errors,
      finishedAt: new Date().toISOString(),
    };
  }

  private mergeRemoteWithPending(
    cached: readonly Report[],
    remoteItems: readonly Report[],
    outbox: readonly OutboxItem[],
    isFirstPage: boolean,
  ): Report[] {
    const deletedIds = new Set(
      outbox.filter((item) => item.operation === 'delete').map((item) => item.reportId),
    );
    const pendingById = new Map<string, Report>();

    for (const item of cached) {
      if (item.syncState !== SyncState.Synced && !deletedIds.has(item.id)) {
        pendingById.set(item.id, item);
      }
    }

    const byId = new Map<string, Report>();

    if (!isFirstPage) {
      for (const item of cached) {
        if (!deletedIds.has(item.id)) {
          byId.set(item.id, item);
        }
      }
    }

    for (const remote of remoteItems) {
      if (deletedIds.has(remote.id)) continue;
      byId.set(remote.id, pendingById.get(remote.id) ?? remote);
    }

    for (const [id, pending] of pendingById.entries()) {
      if (!byId.has(id)) {
        byId.set(id, pending);
      }
    }

    return Array.from(byId.values()).sort(
      (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt),
    );
  }

  private async replaceCachedReport(
    userId: string,
    targetId: string,
    replacement: Report,
  ): Promise<void> {
    const cached = await offlineStorageService.loadCachedReports(userId);
    const exists = cached.some((item) => item.id === targetId);
    const next = exists
      ? cached.map((item) => (item.id === targetId ? replacement : item))
      : [replacement, ...cached];
    await offlineStorageService.saveCachedReports(userId, next);
  }

  private async removeCachedReport(userId: string, targetId: string): Promise<void> {
    const cached = await offlineStorageService.loadCachedReports(userId);
    const next = cached.filter((item) => item.id !== targetId);
    await offlineStorageService.saveCachedReports(userId, next);
  }
}

export const reportSyncManager = new ReportSyncManager();
