import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  CreateReportInput,
  Report,
  UpdateReportInput,
} from '../../core/report/interfaces/report.interface';
import { OutboxItem } from '../../core/sync/interfaces/outbox-item.interface';

function reportsCacheKey(userId: string): string {
  return `@georeporte_reports_cache_v1_${userId}`;
}

function outboxKey(userId: string): string {
  return `@georeporte_outbox_v1_${userId}`;
}

function lastSyncKey(userId: string): string {
  return `@georeporte_last_sync_v1_${userId}`;
}

function safeParseArray<T>(raw: string | null): T[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

/**
 * Persistencia offline-first en AsyncStorage aislada por usuario.
 * Gestiona caché de reportes, marca de última sincronización y cola outbox con coalescing.
 */
export class OfflineStorageService {
  async loadCachedReports(userId: string): Promise<Report[]> {
    const raw = await AsyncStorage.getItem(reportsCacheKey(userId));
    return safeParseArray<Report>(raw);
  }

  async saveCachedReports(userId: string, reports: readonly Report[]): Promise<void> {
    await AsyncStorage.setItem(reportsCacheKey(userId), JSON.stringify(reports));
  }

  async loadOutbox(userId: string): Promise<OutboxItem[]> {
    const raw = await AsyncStorage.getItem(outboxKey(userId));
    return safeParseArray<OutboxItem>(raw);
  }

  async saveOutbox(userId: string, items: readonly OutboxItem[]): Promise<void> {
    await AsyncStorage.setItem(outboxKey(userId), JSON.stringify(items));
  }

  async enqueueOutbox(userId: string, item: OutboxItem): Promise<OutboxItem[]> {
    const current = await this.loadOutbox(userId);
    const existingIndex = current.findIndex((entry) => entry.reportId === item.reportId);

    if (existingIndex === -1) {
      const next = [...current, item];
      await this.saveOutbox(userId, next);
      return next;
    }

    const existing = current[existingIndex];
    const next = [...current];

    if (item.operation === 'update' && existing.operation === 'create') {
      next[existingIndex] = {
        ...existing,
        payload: {
          ...(existing.payload as CreateReportInput),
          ...(item.payload as UpdateReportInput),
        },
        queuedAt: item.queuedAt,
      };
    } else if (item.operation === 'update' && existing.operation === 'update') {
      next[existingIndex] = {
        ...existing,
        payload: {
          ...(existing.payload as UpdateReportInput),
          ...(item.payload as UpdateReportInput),
        },
        queuedAt: item.queuedAt,
      };
    } else if (item.operation === 'delete' && existing.operation === 'create') {
      next.splice(existingIndex, 1);
    } else if (item.operation === 'delete' && existing.operation === 'update') {
      next[existingIndex] = item;
    } else {
      next[existingIndex] = item;
    }

    await this.saveOutbox(userId, next);
    return next;
  }

  async removeOutboxItem(userId: string, outboxId: string): Promise<OutboxItem[]> {
    const current = await this.loadOutbox(userId);
    const next = current.filter((item) => item.id !== outboxId);
    await this.saveOutbox(userId, next);
    return next;
  }

  async getLastSyncAt(userId: string): Promise<string | null> {
    return AsyncStorage.getItem(lastSyncKey(userId));
  }

  async setLastSyncAt(userId: string, iso: string): Promise<void> {
    await AsyncStorage.setItem(lastSyncKey(userId), iso);
  }

  async clearUserCache(userId: string): Promise<void> {
    await AsyncStorage.multiRemove([
      reportsCacheKey(userId),
      outboxKey(userId),
      lastSyncKey(userId),
    ]);
  }
}

export const offlineStorageService = new OfflineStorageService();

