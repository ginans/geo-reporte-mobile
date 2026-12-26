import { Platform } from 'react-native';

import { envConfig } from '../../config/env.config';
import { WeatherSnapshot } from '../../core/report/interfaces/weather-snapshot.interface';
import { networkMetricsService } from '../debug/network-metrics.service';
import { httpClient } from '../http/http-client';

export interface ReverseGeocodeResult {
  readonly address?: string;
  readonly commune?: string;
}

export interface LocationEnrichmentResult extends ReverseGeocodeResult {
  readonly weather: WeatherSnapshot | null;
}

interface CacheEntry<T> {
  readonly value: T;
  readonly expiresAt: number;
}

interface NominatimResponse {
  readonly display_name?: string;
  readonly address?: {
    readonly road?: string;
    readonly house_number?: string;
    readonly suburb?: string;
    readonly neighbourhood?: string;
    readonly city_district?: string;
    readonly municipality?: string;
    readonly town?: string;
    readonly city?: string;
    readonly village?: string;
  };
}

interface OpenMeteoResponse {
  readonly current?: {
    readonly temperature_2m?: number;
    readonly weather_code?: number;
    readonly wind_speed_10m?: number;
  };
}

const GEOCODE_CACHE_TTL_MS = 15 * 60_000;
const WEATHER_CACHE_TTL_MS = 10 * 60_000;

export function mapWmoWeatherCodeToLabel(code: number): string {
  if (code === 0) return 'Despejado';
  if (code === 1) return 'Mayormente despejado';
  if (code === 2) return 'Parcialmente nublado';
  if (code === 3) return 'Nublado';
  if (code === 45 || code === 48) return 'Neblina';
  if (code >= 51 && code <= 57) return 'Llovizna';
  if (code >= 61 && code <= 67) return 'Lluvia';
  if (code >= 71 && code <= 77) return 'Nieve';
  if (code >= 80 && code <= 82) return 'Chubascos';
  if (code >= 85 && code <= 86) return 'Chubascos de nieve';
  if (code >= 95 && code <= 99) return 'Tormenta eléctrica';
  return 'Condición variable';
}

/**
 * Servicio de enriquecimiento contextual a partir de coordenadas GPS:
 * - OpenStreetMap Nominatim (geocodificación inversa: calle y comuna).
 * - Open-Meteo (temperatura, viento y condición climática).
 * Incluye caché en memoria con TTL para evitar llamadas redundantes.
 */
export class EnrichmentService {
  private readonly geocodeCache = new Map<string, CacheEntry<ReverseGeocodeResult>>();
  private readonly weatherCache = new Map<string, CacheEntry<WeatherSnapshot>>();

  async reverseGeocode(
    latitude: number,
    longitude: number,
    signal?: AbortSignal,
  ): Promise<ReverseGeocodeResult> {
    const key = `${latitude.toFixed(4)},${longitude.toFixed(4)}`;
    const url = `${envConfig.nominatimUrl}/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}&accept-language=es`;
    const cached = this.readCache(this.geocodeCache, key);
    if (cached) {
      networkMetricsService.record({
        method: 'GET',
        url: `${envConfig.nominatimUrl}/reverse`,
        status: 200,
        durationMs: 0,
        attempts: 1,
        fromCache: true,
        ok: true,
      });
      return cached;
    }

    const response = await httpClient.get<NominatimResponse>(url, {
      headers: Platform.OS !== 'web' ? { 'User-Agent': 'GeoReporte-IPSS/1.0' } : undefined,
      timeoutMs: 8_000,
      retries: 1,
      signal,
    });

    const addr = response.data?.address;
    const roadLine = [addr?.road, addr?.house_number].filter(Boolean).join(' ').trim();
    const fallbackName = response.data?.display_name?.split(',').slice(0, 2).join(',').trim();
    const address = roadLine || fallbackName || undefined;
    const commune =
      addr?.suburb ||
      addr?.city_district ||
      addr?.municipality ||
      addr?.town ||
      addr?.city ||
      addr?.village ||
      addr?.neighbourhood ||
      undefined;

    const result: ReverseGeocodeResult = { address, commune };
    this.writeCache(this.geocodeCache, key, result, GEOCODE_CACHE_TTL_MS);
    return result;
  }

  async fetchCurrentWeather(
    latitude: number,
    longitude: number,
    signal?: AbortSignal,
  ): Promise<WeatherSnapshot> {
    const key = `${latitude.toFixed(2)},${longitude.toFixed(2)}`;
    const url = `${envConfig.openMeteoUrl}/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,weather_code,wind_speed_10m&timezone=auto`;
    const cached = this.readCache(this.weatherCache, key);
    if (cached) {
      networkMetricsService.record({
        method: 'GET',
        url: `${envConfig.openMeteoUrl}/forecast`,
        status: 200,
        durationMs: 0,
        attempts: 1,
        fromCache: true,
        ok: true,
      });
      return cached;
    }

    const response = await httpClient.get<OpenMeteoResponse>(url, {
      timeoutMs: 8_000,
      retries: 1,
      signal,
    });

    const current = response.data?.current;
    const weatherCode = typeof current?.weather_code === 'number' ? current.weather_code : 0;
    const snapshot: WeatherSnapshot = {
      temperatureC: typeof current?.temperature_2m === 'number' ? current.temperature_2m : 0,
      weatherCode,
      conditionLabel: mapWmoWeatherCodeToLabel(weatherCode),
      windSpeedKmh: typeof current?.wind_speed_10m === 'number' ? current.wind_speed_10m : 0,
      fetchedAt: new Date().toISOString(),
    };

    this.writeCache(this.weatherCache, key, snapshot, WEATHER_CACHE_TTL_MS);
    return snapshot;
  }

  async enrichLocationContext(
    latitude: number,
    longitude: number,
    signal?: AbortSignal,
  ): Promise<LocationEnrichmentResult> {
    const [geocodeSettled, weatherSettled] = await Promise.allSettled([
      this.reverseGeocode(latitude, longitude, signal),
      this.fetchCurrentWeather(latitude, longitude, signal),
    ]);

    const geocode = geocodeSettled.status === 'fulfilled' ? geocodeSettled.value : {};
    const weather = weatherSettled.status === 'fulfilled' ? weatherSettled.value : null;

    return {
      address: geocode.address,
      commune: geocode.commune,
      weather,
    };
  }

  clearCaches(): void {
    this.geocodeCache.clear();
    this.weatherCache.clear();
  }

  private readCache<T>(cache: Map<string, CacheEntry<T>>, key: string): T | null {
    const entry = cache.get(key);
    if (!entry) return null;
    if (entry.expiresAt <= Date.now()) {
      cache.delete(key);
      return null;
    }
    return entry.value;
  }

  private writeCache<T>(
    cache: Map<string, CacheEntry<T>>,
    key: string,
    value: T,
    ttlMs: number,
  ): void {
    cache.set(key, {
      value,
      expiresAt: Date.now() + ttlMs,
    });
  }
}

export const enrichmentService = new EnrichmentService();
