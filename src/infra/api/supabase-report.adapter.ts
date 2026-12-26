import { envConfig } from '../../config/env.config';
import { AuthSession } from '../../core/auth/interfaces/auth-session.interface';
import { IReportRepository } from '../../core/report/interfaces/report-repository.interface';
import {
  CreateReportInput,
  Report,
  ReportFilters,
  ReportPageResult,
  ReportPagination,
  UpdateReportInput,
} from '../../core/report/interfaces/report.interface';
import { httpClient } from '../http/http-client';
import {
  mapCreateInputToRow,
  mapRowToReport,
  mapUpdateInputToRow,
  parseContentRangeTotal,
  SupabaseReportRow,
} from './report.mapper';

const DEFAULT_PAGE_SIZE = 15;

function escapePostgrestIlike(value: string): string {
  return value.replace(/[*,()]/g, '').trim();
}

export class SupabaseReportAdapter implements IReportRepository {
  private readonly baseUrl: string;
  private readonly accessToken: string;
  private readonly userId: string;

  constructor(session: AuthSession) {
    this.baseUrl = `${envConfig.supabaseUrl}/rest/v1/reports`;
    this.accessToken = session.accessToken;
    this.userId = session.user.id;
  }

  async list(
    filters?: ReportFilters,
    pagination?: ReportPagination,
    signal?: AbortSignal,
  ): Promise<ReportPageResult> {
    const page = Math.max(1, pagination?.page ?? 1);
    const pageSize = Math.max(1, pagination?.pageSize ?? DEFAULT_PAGE_SIZE);
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    const params = new URLSearchParams();
    params.set('select', '*');
    params.set('order', 'created_at.desc');

    if (filters?.status && filters.status !== 'all') {
      params.set('status', `eq.${filters.status}`);
    }
    if (filters?.category && filters.category !== 'all') {
      params.set('category', `eq.${filters.category}`);
    }
    const cleanQuery = filters?.query ? escapePostgrestIlike(filters.query) : '';
    if (cleanQuery) {
      params.set(
        'or',
        `(title.ilike.*${cleanQuery}*,description.ilike.*${cleanQuery}*,address.ilike.*${cleanQuery}*,commune.ilike.*${cleanQuery}*)`,
      );
    }

    const response = await httpClient.get<SupabaseReportRow[]>(
      `${this.baseUrl}?${params.toString()}`,
      {
        headers: {
          ...this.authHeaders(),
          Range: `${from}-${to}`,
          Prefer: 'count=exact',
        },
        signal,
      },
    );

    const rows = Array.isArray(response.data) ? response.data : [];
    const items = rows.map(mapRowToReport);
    const total = parseContentRangeTotal(response.headers.get('content-range'), items.length);

    return {
      items,
      total,
      page,
      hasMore: from + items.length < total,
    };
  }

  async getById(id: string): Promise<Report | null> {
    const response = await httpClient.get<SupabaseReportRow[]>(
      `${this.baseUrl}?id=eq.${encodeURIComponent(id)}&select=*`,
      { headers: this.authHeaders() },
    );
    const row = Array.isArray(response.data) ? response.data[0] : undefined;
    return row ? mapRowToReport(row) : null;
  }

  async create(input: CreateReportInput): Promise<Report> {
    const payload = mapCreateInputToRow(this.userId, input);
    const response = await httpClient.post<SupabaseReportRow[]>(this.baseUrl, payload, {
      headers: {
        ...this.authHeaders(),
        Prefer: 'return=representation',
      },
    });
    const row = Array.isArray(response.data) ? response.data[0] : undefined;
    if (!row) {
      throw new Error('La API remota no devolvió el reporte creado.');
    }
    return mapRowToReport(row);
  }

  async update(id: string, input: UpdateReportInput): Promise<Report> {
    const payload = mapUpdateInputToRow(input);
    const response = await httpClient.patch<SupabaseReportRow[]>(
      `${this.baseUrl}?id=eq.${encodeURIComponent(id)}`,
      payload,
      {
        headers: {
          ...this.authHeaders(),
          Prefer: 'return=representation',
        },
      },
    );
    const row = Array.isArray(response.data) ? response.data[0] : undefined;
    if (!row) {
      throw new Error('No se encontró el reporte a actualizar en el servidor.');
    }
    return mapRowToReport(row);
  }

  async delete(id: string): Promise<void> {
    await httpClient.delete(`${this.baseUrl}?id=eq.${encodeURIComponent(id)}`, {
      headers: this.authHeaders(),
    });
  }

  private authHeaders(): Record<string, string> {
    return {
      apikey: envConfig.supabaseAnonKey,
      Authorization: `Bearer ${this.accessToken}`,
      'X-Client-Info': 'georeporte-mobile/1.0.0',
    };
  }
}
