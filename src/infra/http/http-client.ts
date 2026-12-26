import { envConfig } from '../../config/env.config';
import { APP_MESSAGES } from '../../constants/messages.constants';
import { networkMetricsService } from '../debug/network-metrics.service';

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export type HttpErrorCode =
  | 'TIMEOUT'
  | 'ABORTED'
  | 'NETWORK'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'VALIDATION'
  | 'RATE_LIMIT'
  | 'SERVER_ERROR'
  | 'UNKNOWN';

export interface HttpErrorOptions {
  readonly status: number | null;
  readonly code: HttpErrorCode;
  readonly userMessage: string;
  readonly details?: unknown;
}

export class HttpError extends Error {
  readonly status: number | null;
  readonly code: HttpErrorCode;
  readonly userMessage: string;
  readonly details?: unknown;

  constructor(options: HttpErrorOptions) {
    super(options.userMessage);
    this.name = 'HttpError';
    this.status = options.status;
    this.code = options.code;
    this.userMessage = options.userMessage;
    this.details = options.details;
  }

  get isTransient(): boolean {
    if (this.code === 'TIMEOUT' || this.code === 'NETWORK' || this.code === 'RATE_LIMIT') {
      return true;
    }
    if (this.status !== null && (this.status === 408 || this.status === 429 || this.status >= 500)) {
      return true;
    }
    return false;
  }
}

export interface HttpRequestConfig {
  readonly method: HttpMethod;
  readonly url: string;
  readonly headers?: Record<string, string>;
  readonly body?: unknown;
  readonly timeoutMs?: number;
  readonly retries?: number;
  readonly retryDelayMs?: number;
  readonly signal?: AbortSignal;
  readonly skipMetrics?: boolean;
}

export interface HttpResponse<T> {
  readonly status: number;
  readonly headers: Headers;
  readonly data: T;
  readonly durationMs: number;
  readonly attempts: number;
}

export type RequestInterceptor = (
  config: HttpRequestConfig,
) => HttpRequestConfig | Promise<HttpRequestConfig>;

export type ResponseInterceptor = <T>(
  response: HttpResponse<T>,
  config: HttpRequestConfig,
) => HttpResponse<T> | Promise<HttpResponse<T>>;

const DEFAULT_RETRIES = 2;
const DEFAULT_RETRY_DELAY_MS = 300;

function mapStatusToError(status: number, details: unknown): HttpError {
  if (status === 401) {
    return new HttpError({
      status,
      code: 'UNAUTHORIZED',
      userMessage: APP_MESSAGES.network.unauthorized,
      details,
    });
  }
  if (status === 403) {
    return new HttpError({
      status,
      code: 'FORBIDDEN',
      userMessage: APP_MESSAGES.network.forbidden,
      details,
    });
  }
  if (status === 404) {
    return new HttpError({
      status,
      code: 'NOT_FOUND',
      userMessage: APP_MESSAGES.network.notFound,
      details,
    });
  }
  if (status === 408) {
    return new HttpError({
      status,
      code: 'TIMEOUT',
      userMessage: APP_MESSAGES.network.timeout,
      details,
    });
  }
  if (status === 429) {
    return new HttpError({
      status,
      code: 'RATE_LIMIT',
      userMessage: APP_MESSAGES.network.serverError,
      details,
    });
  }
  if (status === 400 || status === 422) {
    const serverMessage = extractServerMessage(details);
    return new HttpError({
      status,
      code: 'VALIDATION',
      userMessage: serverMessage || APP_MESSAGES.network.unknownError,
      details,
    });
  }
  if (status >= 500) {
    return new HttpError({
      status,
      code: 'SERVER_ERROR',
      userMessage: APP_MESSAGES.network.serverError,
      details,
    });
  }
  return new HttpError({
    status,
    code: 'UNKNOWN',
    userMessage: extractServerMessage(details) || APP_MESSAGES.network.unknownError,
    details,
  });
}

function extractServerMessage(details: unknown): string | undefined {
  if (!details || typeof details !== 'object') return undefined;
  const candidate = details as Record<string, unknown>;
  for (const key of ['error_description', 'msg', 'message', 'error']) {
    const value = candidate[key];
    if (typeof value === 'string' && value.trim().length > 0) {
      return value.trim();
    }
  }
  return undefined;
}

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(
        new HttpError({
          status: null,
          code: 'ABORTED',
          userMessage: 'Solicitud cancelada.',
        }),
      );
      return;
    }

    const onAbort = () => {
      clearTimeout(timer);
      reject(
        new HttpError({
          status: null,
          code: 'ABORTED',
          userMessage: 'Solicitud cancelada.',
        }),
      );
    };

    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);

    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

function safeParseResponseBody(response: Response): Promise<unknown> {
  if (response.status === 204 || response.status === 205) {
    return Promise.resolve(null);
  }
  return response.text().then((raw) => {
    if (!raw || !raw.trim()) return null;
    try {
      return JSON.parse(raw) as unknown;
    } catch {
      return raw;
    }
  });
}

function shouldRetry(error: HttpError): boolean {
  if (error.code === 'ABORTED') return false;
  return error.isTransient;
}

function sanitizeMetricUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    return `${parsed.origin}${parsed.pathname}`;
  } catch {
    return rawUrl.split('?')[0] ?? rawUrl;
  }
}

/**
 * Cliente HTTP centralizado con interceptores, timeout por AbortController,
 * cancelación externa, reintentos con backoff exponencial y métricas de latencia.
 */
export class HttpClient {
  private readonly requestInterceptors: RequestInterceptor[] = [];
  private readonly responseInterceptors: ResponseInterceptor[] = [];

  constructor() {
    this.addRequestInterceptor((config) => ({
      ...config,
      headers: {
        Accept: 'application/json',
        'X-Client-App': 'GeoReporte/1.0.0',
        ...config.headers,
      },
    }));
  }

  addRequestInterceptor(interceptor: RequestInterceptor): () => void {
    this.requestInterceptors.push(interceptor);
    return () => {
      const idx = this.requestInterceptors.indexOf(interceptor);
      if (idx >= 0) this.requestInterceptors.splice(idx, 1);
    };
  }

  addResponseInterceptor(interceptor: ResponseInterceptor): () => void {
    this.responseInterceptors.push(interceptor);
    return () => {
      const idx = this.responseInterceptors.indexOf(interceptor);
      if (idx >= 0) this.responseInterceptors.splice(idx, 1);
    };
  }

  async request<T>(initialConfig: HttpRequestConfig): Promise<HttpResponse<T>> {
    let config: HttpRequestConfig = initialConfig;
    for (const interceptor of this.requestInterceptors) {
      config = await interceptor(config);
    }

    const maxRetries = Math.max(0, config.retries ?? DEFAULT_RETRIES);
    const retryDelayMs = Math.max(50, config.retryDelayMs ?? DEFAULT_RETRY_DELAY_MS);
    const timeoutMs = Math.max(1_000, config.timeoutMs ?? envConfig.httpTimeoutMs);
    const startedAt = Date.now();

    let lastError: HttpError | null = null;
    let attempts = 0;

    while (attempts <= maxRetries) {
      attempts += 1;
      const attemptController = new AbortController();
      let timedOut = false;

      const forwardExternalAbort = () => {
        attemptController.abort();
      };

      if (config.signal?.aborted) {
        throw new HttpError({
          status: null,
          code: 'ABORTED',
          userMessage: 'Solicitud cancelada.',
        });
      }

      config.signal?.addEventListener('abort', forwardExternalAbort, { once: true });

      const timeoutTimer = setTimeout(() => {
        timedOut = true;
        attemptController.abort();
      }, timeoutMs);

      try {
        const hasBody = config.body !== undefined && config.method !== 'GET';
        const headers: Record<string, string> = {
          ...(hasBody ? { 'Content-Type': 'application/json' } : {}),
          ...config.headers,
        };

        const rawResponse = await fetch(config.url, {
          method: config.method,
          headers,
          body: hasBody ? JSON.stringify(config.body) : undefined,
          signal: attemptController.signal,
        });

        const parsedBody = await safeParseResponseBody(rawResponse);

        if (!rawResponse.ok) {
          throw mapStatusToError(rawResponse.status, parsedBody);
        }

        const durationMs = Date.now() - startedAt;
        let response: HttpResponse<T> = {
          status: rawResponse.status,
          headers: rawResponse.headers,
          data: parsedBody as T,
          durationMs,
          attempts,
        };

        for (const interceptor of this.responseInterceptors) {
          response = await interceptor(response, config);
        }

        if (!config.skipMetrics) {
          networkMetricsService.record({
            method: config.method,
            url: sanitizeMetricUrl(config.url),
            status: response.status,
            durationMs,
            attempts,
            fromCache: false,
            ok: true,
          });
        }

        return response;
      } catch (err) {
        const httpError = this.normalizeError(err, timedOut, config.signal?.aborted === true);
        lastError = httpError;

        if (attempts <= maxRetries && shouldRetry(httpError)) {
          const backoffMs = retryDelayMs * Math.pow(2, attempts - 1);
          await sleep(backoffMs, config.signal);
          continue;
        }

        const durationMs = Date.now() - startedAt;
        if (!config.skipMetrics) {
          networkMetricsService.record({
            method: config.method,
            url: sanitizeMetricUrl(config.url),
            status: httpError.status,
            durationMs,
            attempts,
            fromCache: false,
            ok: false,
            errorCode: httpError.code,
          });
        }

        throw httpError;
      } finally {
        clearTimeout(timeoutTimer);
        config.signal?.removeEventListener('abort', forwardExternalAbort);
      }
    }

    throw (
      lastError ??
      new HttpError({
        status: null,
        code: 'UNKNOWN',
        userMessage: APP_MESSAGES.network.unknownError,
      })
    );
  }

  get<T>(url: string, config?: Omit<HttpRequestConfig, 'method' | 'url'>): Promise<HttpResponse<T>> {
    return this.request<T>({ ...config, method: 'GET', url });
  }

  post<T>(
    url: string,
    body?: unknown,
    config?: Omit<HttpRequestConfig, 'method' | 'url' | 'body'>,
  ): Promise<HttpResponse<T>> {
    return this.request<T>({ ...config, method: 'POST', url, body });
  }

  patch<T>(
    url: string,
    body?: unknown,
    config?: Omit<HttpRequestConfig, 'method' | 'url' | 'body'>,
  ): Promise<HttpResponse<T>> {
    return this.request<T>({ ...config, method: 'PATCH', url, body });
  }

  delete<T = null>(
    url: string,
    config?: Omit<HttpRequestConfig, 'method' | 'url'>,
  ): Promise<HttpResponse<T>> {
    return this.request<T>({ ...config, method: 'DELETE', url });
  }

  private normalizeError(error: unknown, timedOut: boolean, externallyAborted: boolean): HttpError {
    if (error instanceof HttpError) {
      return error;
    }
    if (timedOut) {
      return new HttpError({
        status: null,
        code: 'TIMEOUT',
        userMessage: APP_MESSAGES.network.timeout,
        details: error,
      });
    }
    if (externallyAborted || (error instanceof Error && error.name === 'AbortError')) {
      return new HttpError({
        status: null,
        code: 'ABORTED',
        userMessage: 'Solicitud cancelada.',
        details: error,
      });
    }
    if (error instanceof TypeError || error instanceof Error) {
      return new HttpError({
        status: null,
        code: 'NETWORK',
        userMessage: APP_MESSAGES.network.offlineBanner,
        details: error.message,
      });
    }
    return new HttpError({
      status: null,
      code: 'UNKNOWN',
      userMessage: APP_MESSAGES.network.unknownError,
      details: error,
    });
  }
}

export const httpClient = new HttpClient();
