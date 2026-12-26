const memoryStorage = new Map<string, string>();
const secureMemoryStorage = new Map<string, string>();

jest.mock('react-native', () => ({
  Platform: { OS: 'android' },
}));

jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(async (key: string) => memoryStorage.get(key) ?? null),
    setItem: jest.fn(async (key: string, value: string) => {
      memoryStorage.set(key, value);
    }),
    removeItem: jest.fn(async (key: string) => {
      memoryStorage.delete(key);
    }),
    multiRemove: jest.fn(async (keys: string[]) => {
      keys.forEach((k) => memoryStorage.delete(k));
    }),
  },
}));

jest.mock('expo-secure-store', () => ({
  isAvailableAsync: jest.fn(async () => true),
  getItemAsync: jest.fn(async (key: string) => secureMemoryStorage.get(key) ?? null),
  setItemAsync: jest.fn(async (key: string, value: string) => {
    secureMemoryStorage.set(key, value);
  }),
  deleteItemAsync: jest.fn(async (key: string) => {
    secureMemoryStorage.delete(key);
  }),
}));

import { AuthSession } from '../core/auth/interfaces/auth-session.interface';
import { ReportCategory } from '../core/report/enums/report-category.enum';
import { ReportPriority } from '../core/report/enums/report-priority.enum';
import { ReportStatus } from '../core/report/enums/report-status.enum';
import { SyncState } from '../core/report/enums/sync-state.enum';
import { AuthService } from '../infra/api/auth.service';
import { SupabaseReportRow } from '../infra/api/report.mapper';
import { SupabaseReportAdapter } from '../infra/api/supabase-report.adapter';
import { httpClient, HttpError } from '../infra/http/http-client';
import { offlineStorageService } from '../infra/storage/offline-storage.service';
import { computeReportStats, ReportSyncManager } from '../infra/sync/report-sync.manager';

const SESSION: AuthSession = {
  accessToken: 'token-abc',
  refreshToken: 'refresh-xyz',
  expiresAt: Date.now() + 3_600_000,
  user: {
    id: 'user-1',
    email: 'usertest@georeporte.dev',
    fullName: 'UserTest Inspector',
  },
};

function makeRow(overrides: Partial<SupabaseReportRow> = {}): SupabaseReportRow {
  const now = new Date().toISOString();
  return {
    id: 'uuid-1',
    user_id: SESSION.user.id,
    title: 'Bache en calzada',
    description: 'Hundimiento peligroso en pista derecha de la avenida.',
    category: ReportCategory.Pothole,
    priority: ReportPriority.High,
    status: ReportStatus.Pending,
    photo_data_url: null,
    latitude: -33.4489,
    longitude: -70.6693,
    accuracy_meters: 5,
    address: 'Alameda 1200',
    commune: 'Santiago',
    weather_temp_c: 22.1,
    weather_condition: 'Despejado',
    weather_code: 0,
    created_at: now,
    updated_at: now,
    ...overrides,
  };
}

describe('OfflineStorage, SupabaseAdapter, ReportSyncManager & AuthService', () => {
  beforeEach(() => {
    memoryStorage.clear();
    secureMemoryStorage.clear();
    jest.restoreAllMocks();
  });

  it('aplica coalescing en la cola outbox (create+update, update+update, create+delete)', async () => {
    await offlineStorageService.enqueueOutbox('u1', {
      id: 'o1',
      reportId: 'r1',
      operation: 'create',
      payload: {
        title: 'Bache inicial',
        description: 'Descripción inicial de prueba.',
        category: ReportCategory.Pothole,
        priority: ReportPriority.Medium,
      },
      attempts: 0,
      queuedAt: '2026-01-01T00:00:00.000Z',
    });

    await offlineStorageService.enqueueOutbox('u1', {
      id: 'o2',
      reportId: 'r1',
      operation: 'update',
      payload: { title: 'Bache actualizado' },
      attempts: 0,
      queuedAt: '2026-01-01T00:01:00.000Z',
    });

    let queue = await offlineStorageService.loadOutbox('u1');
    expect(queue).toHaveLength(1);
    expect(queue[0].operation).toBe('create');
    expect(queue[0].payload?.title).toBe('Bache actualizado');

    await offlineStorageService.enqueueOutbox('u1', {
      id: 'o3',
      reportId: 'r1',
      operation: 'delete',
      attempts: 0,
      queuedAt: '2026-01-01T00:02:00.000Z',
    });

    queue = await offlineStorageService.loadOutbox('u1');
    expect(queue).toHaveLength(0);

    await offlineStorageService.enqueueOutbox('u1', {
      id: 'o4',
      reportId: 'r2',
      operation: 'update',
      payload: { status: ReportStatus.InReview },
      attempts: 0,
      queuedAt: '2026-01-01T00:03:00.000Z',
    });
    await offlineStorageService.enqueueOutbox('u1', {
      id: 'o5',
      reportId: 'r2',
      operation: 'delete',
      attempts: 0,
      queuedAt: '2026-01-01T00:04:00.000Z',
    });

    queue = await offlineStorageService.loadOutbox('u1');
    expect(queue).toHaveLength(1);
    expect(queue[0].operation).toBe('delete');
  });

  it('SupabaseReportAdapter soporta list con Content-Range y CRUD completo', async () => {
    const adapter = new SupabaseReportAdapter(SESSION);
    jest.spyOn(httpClient, 'get').mockResolvedValueOnce({
      status: 200,
      headers: new Headers({ 'content-range': '0-0/3' }),
      durationMs: 20,
      attempts: 1,
      data: [makeRow()],
    });
    jest.spyOn(httpClient, 'post').mockResolvedValueOnce({
      status: 201,
      headers: new Headers(),
      durationMs: 25,
      attempts: 1,
      data: [makeRow({ id: 'uuid-created' })],
    });
    jest.spyOn(httpClient, 'patch').mockResolvedValueOnce({
      status: 200,
      headers: new Headers(),
      durationMs: 20,
      attempts: 1,
      data: [makeRow({ id: 'uuid-created', status: ReportStatus.Resolved })],
    });
    jest.spyOn(httpClient, 'delete').mockResolvedValueOnce({
      status: 204,
      headers: new Headers(),
      durationMs: 18,
      attempts: 1,
      data: null,
    });

    const page = await adapter.list(
      { query: 'Bache', status: ReportStatus.Pending, category: ReportCategory.Pothole },
      { page: 1, pageSize: 1 },
    );
    expect(page.total).toBe(3);
    expect(page.hasMore).toBe(true);
    expect(page.items[0].location?.commune).toBe('Santiago');

    const created = await adapter.create({
      title: 'Bache en calzada',
      description: 'Hundimiento peligroso en pista derecha de la avenida.',
      category: ReportCategory.Pothole,
      priority: ReportPriority.High,
    });
    expect(created.id).toBe('uuid-created');

    const updated = await adapter.update('uuid-created', { status: ReportStatus.Resolved });
    expect(updated.status).toBe(ReportStatus.Resolved);

    await expect(adapter.delete('uuid-created')).resolves.toBeUndefined();
  });

  it('ReportSyncManager encola offline, remapea ID temporal al sincronizar y calcula stats', async () => {
    const manager = new ReportSyncManager();

    // 1. Crear offline -> queda en caché y en outbox
    const offlineResult = await manager.createReport(
      SESSION,
      {
        title: 'Luminaria apagada en esquina',
        description: 'Poste sin luz hace dos noches seguidas en el sector.',
        category: ReportCategory.Streetlight,
        priority: ReportPriority.Medium,
      },
      false,
    );
    expect(offlineResult.queuedOffline).toBe(true);
    expect(offlineResult.report.syncState).toBe(SyncState.PendingCreate);

    const cachedPage = await manager.getCachedReportsPage(SESSION.user.id);
    expect(cachedPage.total).toBe(1);

    // 2. Actualizar offline sobre pending_create -> coalescing mantiene create
    await manager.updateReport(
      SESSION,
      offlineResult.report.id,
      { status: ReportStatus.InReview },
      false,
    );
    expect(await offlineStorageService.loadOutbox(SESSION.user.id)).toHaveLength(1);

    // 3. Flush online -> reemplaza temp id por UUID real
    jest.spyOn(httpClient, 'post').mockResolvedValueOnce({
      status: 201,
      headers: new Headers(),
      durationMs: 30,
      attempts: 1,
      data: [
        makeRow({
          id: 'remote-uuid-99',
          title: 'Luminaria apagada en esquina',
          category: ReportCategory.Streetlight,
          status: ReportStatus.InReview,
        }),
      ],
    });

    const summary = await manager.flushOutbox(SESSION);
    expect(summary.syncedCount).toBe(1);
    expect(summary.failedCount).toBe(0);

    const syncedCache = await offlineStorageService.loadCachedReports(SESSION.user.id);
    expect(syncedCache[0].id).toBe('remote-uuid-99');
    expect(syncedCache[0].syncState).toBe(SyncState.Synced);

    const stats = computeReportStats(syncedCache);
    expect(stats).toEqual({ total: 1, pending: 0, inReview: 1, resolved: 0, pendingSync: 0 });
  });

  it('ReportSyncManager encola automáticamente si ocurre error transitorio de red', async () => {
    const manager = new ReportSyncManager();
    jest.spyOn(httpClient, 'post').mockRejectedValueOnce(
      new HttpError({ status: 503, code: 'SERVER_ERROR', userMessage: 'No disponible' }),
    );

    const result = await manager.createReport(
      SESSION,
      {
        title: 'Señalética caída en cruce',
        description: 'Disco Pare doblado tras choque menor en la intersección.',
        category: ReportCategory.Signage,
        priority: ReportPriority.High,
      },
      true,
    );
    expect(result.queuedOffline).toBe(true);
    expect(result.report.syncError).toBe('No disponible');
    expect(await offlineStorageService.loadOutbox(SESSION.user.id)).toHaveLength(1);
  });

  it('AuthService valida credenciales, registra, restaura y cierra sesión en Supabase', async () => {
    const auth = new AuthService();

    await expect(
      auth.register({ fullName: 'User123', email: 'usertest@georeporte.dev', password: 'Password1' }),
    ).rejects.toThrow(/solo puede contener letras/i);

    jest.spyOn(httpClient, 'post').mockResolvedValueOnce({
      status: 200,
      headers: new Headers(),
      durationMs: 40,
      attempts: 1,
      data: {
        access_token: 'jwt-123',
        refresh_token: 'ref-123',
        expires_in: 3600,
        user: {
          id: 'u-auth-1',
          email: 'usertest@georeporte.dev',
          user_metadata: { full_name: 'UserTest Inspector' },
        },
      },
    });

    const session = await auth.login({ email: 'usertest@georeporte.dev', password: 'Password1' });
    expect(session.user.fullName).toBe('UserTest Inspector');

    const restored = await auth.restoreSession();
    expect(restored?.accessToken).toBe('jwt-123');

    jest.spyOn(httpClient, 'post').mockResolvedValueOnce({
      status: 204,
      headers: new Headers(),
      durationMs: 12,
      attempts: 1,
      data: null,
    });
    await auth.logout(session);
    expect(await auth.restoreSession()).toBeNull();
  });
});
