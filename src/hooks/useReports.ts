import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { APP_MESSAGES } from '../constants/messages.constants';
import { AuthSession } from '../core/auth/interfaces/auth-session.interface';
import { ReportStatus } from '../core/report/enums/report-status.enum';
import {
  CreateReportInput,
  Report,
  ReportFilters,
  UpdateReportInput,
} from '../core/report/interfaces/report.interface';
import { peripheralsService } from '../infra/device/peripherals.service';
import { HttpError } from '../infra/http/http-client';
import { offlineStorageService } from '../infra/storage/offline-storage.service';
import { computeReportStats, reportSyncManager } from '../infra/sync/report-sync.manager';
import { useDebouncedValue } from './useDebouncedValue';

export interface UseReportsOptions {
  readonly session: AuthSession | null;
  readonly isOnline: boolean;
  readonly pageSize?: number;
}

export interface ReportMutationOutcome {
  readonly ok: boolean;
  readonly queuedOffline: boolean;
  readonly report?: Report;
  readonly message: string;
}

const DEFAULT_PAGE_SIZE = 15;
const SEARCH_DEBOUNCE_MS = 350;

const INITIAL_FILTERS: ReportFilters = {
  query: '',
  status: 'all',
  category: 'all',
  onlyPendingSync: false,
};

function mergeUniqueById(existing: readonly Report[], incoming: readonly Report[]): Report[] {
  const byId = new Map<string, Report>();
  for (const item of existing) {
    byId.set(item.id, item);
  }
  for (const item of incoming) {
    byId.set(item.id, item);
  }
  return Array.from(byId.values());
}

/**
 * ViewModel principal de reportes (MVVM / estado reactivo):
 * - Carga inmediata desde caché local offline-first.
 * - Búsqueda con debounce y cancelación de solicitudes en vuelo (AbortController).
 * - Paginación / infinite scroll y pull-to-refresh.
 * - Mutaciones optimistas con encolado offline y feedback háptico.
 * - Sincronización automática al recuperar conectividad.
 */
export function useReports({
  session,
  isOnline,
  pageSize = DEFAULT_PAGE_SIZE,
}: UseReportsOptions) {
  const [reports, setReports] = useState<Report[]>([]);
  const [allCachedForStats, setAllCachedForStats] = useState<Report[]>([]);
  const [filters, setFilters] = useState<ReportFilters>(INITIAL_FILTERS);
  const [page, setPage] = useState<number>(1);
  const [total, setTotal] = useState<number>(0);
  const [hasMore, setHasMore] = useState<boolean>(false);
  const [isInitialLoading, setIsInitialLoading] = useState<boolean>(false);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [isLoadingMore, setIsLoadingMore] = useState<boolean>(false);
  const [isMutating, setIsMutating] = useState<boolean>(false);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [outboxCount, setOutboxCount] = useState<number>(0);
  const [lastSyncAt, setLastSyncAt] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const debouncedQuery = useDebouncedValue(filters.query ?? '', SEARCH_DEBOUNCE_MS);
  const activeAbortRef = useRef<AbortController | null>(null);
  const previousOnlineRef = useRef<boolean>(isOnline);
  const syncInFlightRef = useRef<boolean>(false);

  const effectiveFilters = useMemo<ReportFilters>(
    () => ({
      query: debouncedQuery,
      status: filters.status ?? 'all',
      category: filters.category ?? 'all',
      onlyPendingSync: filters.onlyPendingSync ?? false,
    }),
    [debouncedQuery, filters.status, filters.category, filters.onlyPendingSync],
  );

  const stats = useMemo(() => computeReportStats(allCachedForStats), [allCachedForStats]);

  const refreshMetadata = useCallback(async (userId: string) => {
    const [cachedAll, outbox, lastSync] = await Promise.all([
      offlineStorageService.loadCachedReports(userId),
      offlineStorageService.loadOutbox(userId),
      offlineStorageService.getLastSyncAt(userId),
    ]);
    setAllCachedForStats(cachedAll);
    setOutboxCount(outbox.length);
    setLastSyncAt(lastSync);
  }, []);

  const loadReports = useCallback(
    async (options?: {
      readonly targetPage?: number;
      readonly mode?: 'initial' | 'refresh' | 'more';
    }) => {
      if (!session) {
        setReports([]);
        setAllCachedForStats([]);
        setTotal(0);
        setHasMore(false);
        setOutboxCount(0);
        setLastSyncAt(null);
        setError(null);
        return;
      }

      const targetPage = options?.targetPage ?? 1;
      const mode = options?.mode ?? 'initial';

      activeAbortRef.current?.abort();
      const controller = new AbortController();
      activeAbortRef.current = controller;

      setError(null);

      if (mode === 'initial') {
        setIsInitialLoading(true);
        const cachedPage = await reportSyncManager.getCachedReportsPage(
          session.user.id,
          effectiveFilters,
          { page: 1, pageSize },
        );
        if (!controller.signal.aborted) {
          setReports([...cachedPage.items]);
          setTotal(cachedPage.total);
          setHasMore(cachedPage.hasMore);
          setPage(1);
          await refreshMetadata(session.user.id);
        }
      } else if (mode === 'refresh') {
        setIsRefreshing(true);
      } else {
        setIsLoadingMore(true);
      }

      try {
        const result = await reportSyncManager.syncAndFetchReports(
          session,
          effectiveFilters,
          { page: targetPage, pageSize },
          isOnline,
          controller.signal,
        );

        if (controller.signal.aborted) return;

        setReports((prev) =>
          targetPage === 1 ? [...result.items] : mergeUniqueById(prev, result.items),
        );
        setTotal(result.total);
        setPage(result.page);
        setHasMore(result.hasMore);
        await refreshMetadata(session.user.id);
      } catch (err) {
        if (controller.signal.aborted || (err instanceof HttpError && err.code === 'ABORTED')) {
          return;
        }
        const message =
          err instanceof Error ? err.message : APP_MESSAGES.network.unknownError;
        setError(message);
      } finally {
        if (activeAbortRef.current === controller) {
          activeAbortRef.current = null;
        }
        if (mode === 'initial') setIsInitialLoading(false);
        else if (mode === 'refresh') setIsRefreshing(false);
        else setIsLoadingMore(false);
      }
    },
    [session, effectiveFilters, isOnline, pageSize, refreshMetadata],
  );

  useEffect(() => {
    void loadReports({ targetPage: 1, mode: 'initial' });
    return () => {
      activeAbortRef.current?.abort();
    };
  }, [loadReports]);

  const refresh = useCallback(async () => {
    await loadReports({ targetPage: 1, mode: 'refresh' });
  }, [loadReports]);

  const loadMore = useCallback(async () => {
    if (!hasMore || isLoadingMore || isInitialLoading || isRefreshing) return;
    await loadReports({ targetPage: page + 1, mode: 'more' });
  }, [hasMore, isLoadingMore, isInitialLoading, isRefreshing, loadReports, page]);

  const updateFilters = useCallback((patch: Partial<ReportFilters>) => {
    setFilters((prev) => ({ ...prev, ...patch }));
  }, []);

  const resetFilters = useCallback(() => {
    setFilters(INITIAL_FILTERS);
  }, []);

  const createReport = useCallback(
    async (input: CreateReportInput): Promise<ReportMutationOutcome> => {
      if (!session) {
        return {
          ok: false,
          queuedOffline: false,
          message: APP_MESSAGES.network.unauthorized,
        };
      }
      setIsMutating(true);
      setError(null);
      try {
        const result = await reportSyncManager.createReport(session, input, isOnline);
        void peripheralsService.notifySuccess();
        await refreshMetadata(session.user.id);
        await loadReports({ targetPage: 1, mode: 'refresh' });
        return {
          ok: true,
          queuedOffline: result.queuedOffline,
          report: result.report,
          message: result.queuedOffline
            ? APP_MESSAGES.sync.queuedOffline
            : 'Reporte registrado correctamente.',
        };
      } catch (err) {
        void peripheralsService.notifyError();
        const message =
          err instanceof Error ? err.message : APP_MESSAGES.network.unknownError;
        setError(message);
        return { ok: false, queuedOffline: false, message };
      } finally {
        setIsMutating(false);
      }
    },
    [session, isOnline, refreshMetadata, loadReports],
  );

  const updateReport = useCallback(
    async (id: string, input: UpdateReportInput): Promise<ReportMutationOutcome> => {
      if (!session) {
        return {
          ok: false,
          queuedOffline: false,
          message: APP_MESSAGES.network.unauthorized,
        };
      }
      setIsMutating(true);
      setError(null);
      try {
        const result = await reportSyncManager.updateReport(session, id, input, isOnline);
        void peripheralsService.notifySuccess();
        await refreshMetadata(session.user.id);
        await loadReports({ targetPage: 1, mode: 'refresh' });
        return {
          ok: true,
          queuedOffline: result.queuedOffline,
          report: result.report,
          message: result.queuedOffline
            ? 'Cambio guardado sin conexión. Se sincronizará al reconectar.'
            : 'Reporte actualizado correctamente.',
        };
      } catch (err) {
        void peripheralsService.notifyError();
        const message =
          err instanceof Error ? err.message : APP_MESSAGES.network.unknownError;
        setError(message);
        return { ok: false, queuedOffline: false, message };
      } finally {
        setIsMutating(false);
      }
    },
    [session, isOnline, refreshMetadata, loadReports],
  );

  const changeStatus = useCallback(
    async (id: string, status: ReportStatus): Promise<ReportMutationOutcome> => {
      return updateReport(id, { status });
    },
    [updateReport],
  );

  const deleteReport = useCallback(
    async (id: string): Promise<ReportMutationOutcome> => {
      if (!session) {
        return {
          ok: false,
          queuedOffline: false,
          message: APP_MESSAGES.network.unauthorized,
        };
      }
      setIsMutating(true);
      setError(null);
      const localPhotoUri =
        reports.find((item) => item.id === id)?.photoUri ??
        allCachedForStats.find((item) => item.id === id)?.photoUri;

      try {
        const result = await reportSyncManager.deleteReport(session, id, isOnline);
        if (localPhotoUri) {
          void peripheralsService.removeLocalPhoto(localPhotoUri);
        }
        void peripheralsService.notifySuccess();
        await refreshMetadata(session.user.id);
        await loadReports({ targetPage: 1, mode: 'refresh' });
        return {
          ok: true,
          queuedOffline: result.queuedOffline,
          message: result.queuedOffline
            ? 'Eliminación en cola. Se aplicará en el servidor al reconectar.'
            : 'Reporte eliminado correctamente.',
        };
      } catch (err) {
        void peripheralsService.notifyError();
        const message =
          err instanceof Error ? err.message : APP_MESSAGES.network.unknownError;
        setError(message);
        return { ok: false, queuedOffline: false, message };
      } finally {
        setIsMutating(false);
      }
    },
    [session, isOnline, reports, allCachedForStats, refreshMetadata, loadReports],
  );

  const syncNow = useCallback(async (): Promise<{
    readonly ok: boolean;
    readonly message: string;
    readonly syncedCount: number;
    readonly failedCount: number;
  }> => {
    if (!session) {
      return {
        ok: false,
        message: APP_MESSAGES.network.unauthorized,
        syncedCount: 0,
        failedCount: 0,
      };
    }
    if (!isOnline) {
      void peripheralsService.notifyWarning();
      return {
        ok: false,
        message: APP_MESSAGES.network.offlineBanner,
        syncedCount: 0,
        failedCount: 0,
      };
    }
    if (syncInFlightRef.current) {
      return {
        ok: true,
        message: 'Sincronización en curso...',
        syncedCount: 0,
        failedCount: 0,
      };
    }

    syncInFlightRef.current = true;
    setIsSyncing(true);
    try {
      const summary = await reportSyncManager.flushOutbox(session);
      await refreshMetadata(session.user.id);
      await loadReports({ targetPage: 1, mode: 'refresh' });

      if (summary.failedCount > 0) {
        void peripheralsService.notifyWarning();
        return {
          ok: false,
          message: APP_MESSAGES.sync.syncPartial,
          syncedCount: summary.syncedCount,
          failedCount: summary.failedCount,
        };
      }

      if (summary.syncedCount > 0) {
        void peripheralsService.notifySuccess();
        return {
          ok: true,
          message: `${APP_MESSAGES.sync.syncSuccess} (${summary.syncedCount})`,
          syncedCount: summary.syncedCount,
          failedCount: 0,
        };
      }

      return {
        ok: true,
        message: APP_MESSAGES.sync.alreadyUpToDate,
        syncedCount: 0,
        failedCount: 0,
      };
    } finally {
      syncInFlightRef.current = false;
      setIsSyncing(false);
    }
  }, [session, isOnline, refreshMetadata, loadReports]);

  useEffect(() => {
    const wasOffline = !previousOnlineRef.current;
    previousOnlineRef.current = isOnline;

    if (wasOffline && isOnline && session && outboxCount > 0) {
      void syncNow();
    }
  }, [isOnline, session, outboxCount, syncNow]);

  const getReportById = useCallback(
    (id: string): Report | null => {
      return (
        reports.find((item) => item.id === id) ??
        allCachedForStats.find((item) => item.id === id) ??
        null
      );
    },
    [reports, allCachedForStats],
  );

  return {
    reports,
    allCachedReports: allCachedForStats,
    stats,
    filters,
    debouncedQuery,
    page,
    total,
    hasMore,
    isInitialLoading,
    isRefreshing,
    isLoadingMore,
    isMutating,
    isSyncing,
    outboxCount,
    lastSyncAt,
    error,
    updateFilters,
    resetFilters,
    refresh,
    loadMore,
    createReport,
    updateReport,
    changeStatus,
    deleteReport,
    syncNow,
    getReportById,
  };
}
