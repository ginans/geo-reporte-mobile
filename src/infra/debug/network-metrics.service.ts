export interface NetworkMetricEntry {
  readonly id: string;
  readonly method: string;
  readonly url: string;
  readonly status: number | null;
  readonly durationMs: number;
  readonly attempts: number;
  readonly fromCache: boolean;
  readonly ok: boolean;
  readonly errorCode?: string;
  readonly timestamp: string;
}

export interface NetworkMetricsSnapshot {
  readonly entries: readonly NetworkMetricEntry[];
  readonly totalRequests: number;
  readonly cacheHits: number;
  readonly retryCount: number;
  readonly averageLatencyMs: number;
}

export type NetworkMetricsListener = (snapshot: NetworkMetricsSnapshot) => void;

const MAX_ENTRIES = 50;

/**
 * Servicio singleton con patrón Observer para registrar métricas de red
 * (latencia, reintentos y hits de caché) en memoria de forma acotada.
 */
export class NetworkMetricsService {
  private entries: NetworkMetricEntry[] = [];
  private listeners = new Set<NetworkMetricsListener>();
  private totalRequests = 0;
  private cacheHits = 0;
  private retryCount = 0;
  private sequence = 0;

  record(input: Omit<NetworkMetricEntry, 'id' | 'timestamp'>): NetworkMetricEntry {
    const entry: NetworkMetricEntry = {
      ...input,
      id: `net-${Date.now()}-${++this.sequence}`,
      timestamp: new Date().toISOString(),
    };

    this.totalRequests += 1;
    if (entry.fromCache) {
      this.cacheHits += 1;
    }
    if (entry.attempts > 1) {
      this.retryCount += entry.attempts - 1;
    }

    this.entries = [entry, ...this.entries].slice(0, MAX_ENTRIES);
    this.notify();
    return entry;
  }

  getSnapshot(): NetworkMetricsSnapshot {
    const networkEntries = this.entries.filter((entry) => !entry.fromCache);
    const totalDuration = networkEntries.reduce((sum, entry) => sum + entry.durationMs, 0);
    const averageLatencyMs =
      networkEntries.length > 0 ? Math.round(totalDuration / networkEntries.length) : 0;

    return {
      entries: [...this.entries],
      totalRequests: this.totalRequests,
      cacheHits: this.cacheHits,
      retryCount: this.retryCount,
      averageLatencyMs,
    };
  }

  clear(): void {
    this.entries = [];
    this.totalRequests = 0;
    this.cacheHits = 0;
    this.retryCount = 0;
    this.notify();
  }

  subscribe(listener: NetworkMetricsListener): () => void {
    this.listeners.add(listener);
    listener(this.getSnapshot());
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify(): void {
    const snapshot = this.getSnapshot();
    this.listeners.forEach((listener) => {
      listener(snapshot);
    });
  }
}

export const networkMetricsService = new NetworkMetricsService();
