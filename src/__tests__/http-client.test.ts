import { networkMetricsService } from '../infra/debug/network-metrics.service';
import { HttpClient, HttpError } from '../infra/http/http-client';

function makeResponse(status: number, body: unknown, headers: Record<string, string> = {}) {
  const headerObj = new Headers(headers);
  const raw = body === null ? '' : JSON.stringify(body);
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: headerObj,
    text: async () => raw,
  } as Response;
}

describe('HttpClient & NetworkMetricsService', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    networkMetricsService.clear();
  });

  afterAll(() => {
    global.fetch = originalFetch;
  });

  it('aplica interceptores de request y response y maneja 200 JSON / 204', async () => {
    const mockFetch = jest
      .fn()
      .mockResolvedValueOnce(makeResponse(200, { ok: true }))
      .mockResolvedValueOnce(makeResponse(204, null));
    global.fetch = mockFetch as unknown as typeof fetch;

    const client = new HttpClient();
    const removeReq = client.addRequestInterceptor((cfg) => ({
      ...cfg,
      headers: { ...cfg.headers, 'X-Test-Trace': 'trace-123' },
    }));
    client.addResponseInterceptor((res) => ({
      ...res,
      data: res.data,
    }));

    const res200 = await client.get<{ ok: boolean }>('https://api.example.com/items?secret=1');
    expect(res200.status).toBe(200);
    expect(res200.data).toEqual({ ok: true });
    expect(res200.attempts).toBe(1);

    const calledHeaders = mockFetch.mock.calls[0][1].headers as Record<string, string>;
    expect(calledHeaders.Accept).toBe('application/json');
    expect(calledHeaders['X-Test-Trace']).toBe('trace-123');

    const res204 = await client.delete('https://api.example.com/items/1');
    expect(res204.status).toBe(204);
    expect(res204.data).toBeNull();

    removeReq();
    const snapshot = networkMetricsService.getSnapshot();
    expect(snapshot.totalRequests).toBe(2);
    expect(snapshot.entries[1].url).toBe('https://api.example.com/items');
  });

  it('no reintenta errores 4xx (401/403/404/422) y mapea a HttpError', async () => {
    for (const [status, expectedCode] of [
      [401, 'UNAUTHORIZED'],
      [403, 'FORBIDDEN'],
      [404, 'NOT_FOUND'],
      [422, 'VALIDATION'],
    ] as const) {
      const mockFetch = jest
        .fn()
        .mockResolvedValue(makeResponse(status, { message: `Error ${status}` }));
      global.fetch = mockFetch as unknown as typeof fetch;

      const client = new HttpClient();
      await expect(
        client.get('https://api.example.com/protected', { retries: 2, retryDelayMs: 50 }),
      ).rejects.toMatchObject({ status, code: expectedCode });

      expect(mockFetch).toHaveBeenCalledTimes(1);
    }
  });

  it('reintenta errores transitorios 503 con backoff y notifica al Observer', async () => {
    const snapshots: number[] = [];
    const unsubscribe = networkMetricsService.subscribe((s) => snapshots.push(s.totalRequests));

    const mockFetch = jest
      .fn()
      .mockResolvedValueOnce(makeResponse(503, { message: 'Temporal' }))
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockResolvedValueOnce(makeResponse(200, { recovered: true }));
    global.fetch = mockFetch as unknown as typeof fetch;

    const client = new HttpClient();
    const res = await client.get<{ recovered: boolean }>('https://api.example.com/flaky', {
      retries: 2,
      retryDelayMs: 50,
    });

    expect(res.data.recovered).toBe(true);
    expect(res.attempts).toBe(3);
    expect(mockFetch).toHaveBeenCalledTimes(3);
    expect(networkMetricsService.getSnapshot().retryCount).toBe(2);
    expect(snapshots.length).toBeGreaterThanOrEqual(2);
    unsubscribe();
  });

  it('cancela solicitudes con AbortController externo sin reintentar', async () => {
    const controller = new AbortController();
    const mockFetch = jest.fn().mockImplementation((_url, init: RequestInit) => {
      return new Promise((_resolve, reject) => {
        init.signal?.addEventListener('abort', () => {
          const err = new Error('Aborted');
          err.name = 'AbortError';
          reject(err);
        });
      });
    });
    global.fetch = mockFetch as unknown as typeof fetch;

    const client = new HttpClient();
    const promise = client.get('https://api.example.com/slow', {
      signal: controller.signal,
      retries: 2,
    });
    setTimeout(() => controller.abort(), 15);

    await expect(promise).rejects.toMatchObject({ code: 'ABORTED' });
    expect(mockFetch).toHaveBeenCalledTimes(1);
  });

  it('lanza HttpError TIMEOUT cuando vence timeoutMs', async () => {
    const mockFetch = jest.fn().mockImplementation((_url, init: RequestInit) => {
      return new Promise((_resolve, reject) => {
        init.signal?.addEventListener('abort', () => {
          const err = new Error('Aborted');
          err.name = 'AbortError';
          reject(err);
        });
      });
    });
    global.fetch = mockFetch as unknown as typeof fetch;

    const client = new HttpClient();
    await expect(
      client.get('https://api.example.com/hang', { timeoutMs: 1_000, retries: 0 }),
    ).rejects.toBeInstanceOf(HttpError);

    expect(networkMetricsService.getSnapshot().entries[0].errorCode).toBe('TIMEOUT');
  });
});
