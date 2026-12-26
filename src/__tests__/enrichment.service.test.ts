jest.mock('react-native', () => ({
  Platform: { OS: 'android' },
}));

import {
  EnrichmentService,
  mapWmoWeatherCodeToLabel,
} from '../infra/api/enrichment.service';
import { networkMetricsService } from '../infra/debug/network-metrics.service';
import { httpClient } from '../infra/http/http-client';

describe('EnrichmentService', () => {
  const service = new EnrichmentService();

  beforeEach(() => {
    service.clearCaches();
    networkMetricsService.clear();
  });

  it('traduce códigos WMO de Open-Meteo a etiquetas claras en español', () => {
    expect(mapWmoWeatherCodeToLabel(0)).toBe('Despejado');
    expect(mapWmoWeatherCodeToLabel(2)).toBe('Parcialmente nublado');
    expect(mapWmoWeatherCodeToLabel(63)).toBe('Lluvia');
    expect(mapWmoWeatherCodeToLabel(95)).toBe('Tormenta eléctrica');
    expect(mapWmoWeatherCodeToLabel(999)).toBe('Condición variable');
  });

  it('resuelve dirección con Nominatim y reutiliza caché en memoria', async () => {
    const getSpy = jest.spyOn(httpClient, 'get').mockResolvedValue({
      status: 200,
      headers: new Headers(),
      durationMs: 42,
      attempts: 1,
      data: {
        address: {
          road: 'Av. Providencia',
          house_number: '1980',
          suburb: 'Providencia',
        },
      },
    });

    const first = await service.reverseGeocode(-33.4263, -70.6167);
    const second = await service.reverseGeocode(-33.42631, -70.61671);

    expect(first).toEqual({ address: 'Av. Providencia 1980', commune: 'Providencia' });
    expect(second).toEqual(first);
    expect(getSpy).toHaveBeenCalledTimes(1);
    expect(networkMetricsService.getSnapshot().cacheHits).toBe(1);
  });

  it('obtiene clima desde Open-Meteo y usa caché por zona', async () => {
    const getSpy = jest.spyOn(httpClient, 'get').mockResolvedValue({
      status: 200,
      headers: new Headers(),
      durationMs: 38,
      attempts: 1,
      data: {
        current: {
          temperature_2m: 23.4,
          weather_code: 1,
          wind_speed_10m: 12.1,
        },
      },
    });

    const first = await service.fetchCurrentWeather(-33.4489, -70.6693);
    const second = await service.fetchCurrentWeather(-33.4485, -70.6691);

    expect(first.temperatureC).toBe(23.4);
    expect(first.conditionLabel).toBe('Mayormente despejado');
    expect(first.windSpeedKmh).toBe(12.1);
    expect(second).toEqual(first);
    expect(getSpy).toHaveBeenCalledTimes(1);
  });

  it('degrada limpiamente cuando falla una de las dos APIs externas', async () => {
    jest
      .spyOn(httpClient, 'get')
      .mockRejectedValueOnce(new Error('Nominatim caído'))
      .mockResolvedValueOnce({
        status: 200,
        headers: new Headers(),
        durationMs: 25,
        attempts: 1,
        data: {
          current: {
            temperature_2m: 19.5,
            weather_code: 0,
            wind_speed_10m: 7.2,
          },
        },
      });

    const result = await service.enrichLocationContext(-33.45, -70.66);
    expect(result.address).toBeUndefined();
    expect(result.commune).toBeUndefined();
    expect(result.weather?.temperatureC).toBe(19.5);
  });
});
