export type DataSourceMode = 'local' | 'supabase';

const DEFAULT_NOMINATIM_URL = 'https://nominatim.openstreetmap.org';
const DEFAULT_OPEN_METEO_URL = 'https://api.open-meteo.com/v1';
const DEFAULT_HTTP_TIMEOUT_MS = 10_000;

function stripTrailingSlash(value: string | undefined): string {
  return (value ?? '').trim().replace(/\/+$/, '');
}

function parsePositiveInt(raw: string | undefined, fallback: number): number {
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function parseDataSource(raw: string | undefined): DataSourceMode {
  return raw?.trim().toLowerCase() === 'supabase' ? 'supabase' : 'local';
}

export interface EnvConfig {
  readonly dataSource: DataSourceMode;
  readonly supabaseUrl: string;
  readonly supabaseAnonKey: string;
  readonly nominatimUrl: string;
  readonly openMeteoUrl: string;
  readonly httpTimeoutMs: number;
}

export const envConfig: EnvConfig = {
  dataSource: parseDataSource(process.env.EXPO_PUBLIC_DATA_SOURCE),
  supabaseUrl: stripTrailingSlash(process.env.EXPO_PUBLIC_SUPABASE_URL),
  supabaseAnonKey: (process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '').trim(),
  nominatimUrl: stripTrailingSlash(process.env.EXPO_PUBLIC_NOMINATIM_URL) || DEFAULT_NOMINATIM_URL,
  openMeteoUrl: stripTrailingSlash(process.env.EXPO_PUBLIC_OPEN_METEO_URL) || DEFAULT_OPEN_METEO_URL,
  httpTimeoutMs: parsePositiveInt(process.env.EXPO_PUBLIC_HTTP_TIMEOUT_MS, DEFAULT_HTTP_TIMEOUT_MS),
};

export function isSupabaseConfigured(config: EnvConfig = envConfig): boolean {
  return Boolean(config.supabaseUrl && config.supabaseAnonKey);
}

export function getActiveDataSource(config: EnvConfig = envConfig): DataSourceMode {
  if (config.dataSource === 'local') {
    return 'local';
  }
  return isSupabaseConfigured(config) ? 'supabase' : 'local';
}
