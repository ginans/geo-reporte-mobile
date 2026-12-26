import * as Location from 'expo-location';
import { Platform } from 'react-native';

import { APP_MESSAGES } from '../../constants/messages.constants';
import { PermissionStatus } from '../../core/device/enums/permission-status.enum';
import {
  GpsCaptureResult,
  PeripheralResult,
} from '../../core/device/interfaces/peripheral-result.interface';

export const GPS_TIMEOUT_MS = 8_000;
export const FRESH_CACHE_MAX_AGE_MS = 120_000;
export const FRESH_CACHE_MAX_ACCURACY_M = 200;
export const FALLBACK_CACHE_MAX_AGE_MS = 600_000;

function mapLocationPermission(response: {
  status: Location.PermissionStatus;
  canAskAgain?: boolean;
}): PermissionStatus {
  if (response.status === Location.PermissionStatus.GRANTED) {
    return PermissionStatus.Granted;
  }
  if (response.status === Location.PermissionStatus.DENIED) {
    return response.canAskAgain === false ? PermissionStatus.Blocked : PermissionStatus.Denied;
  }
  return PermissionStatus.Denied;
}

export function isValidCoordinates(latitude: number, longitude: number): boolean {
  return (
    typeof latitude === 'number' &&
    typeof longitude === 'number' &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    !(latitude === 0 && longitude === 0) &&
    latitude >= -90 &&
    latitude <= 90 &&
    longitude >= -180 &&
    longitude <= 180
  );
}

export function formatCoordinates(latitude: number, longitude: number): string {
  return `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;
}

/**
 * Servicio de geolocalización GPS con flujo checkPermissions -> requestPermissions,
 * verificación de servicios activos, estrategia Fresh-Cache-First en nativo y
 * timeout controlado para evitar bloqueos en terreno.
 */
export class LocationService {
  async checkLocationPermissions(): Promise<PermissionStatus> {
    try {
      const response = await Location.getForegroundPermissionsAsync();
      return mapLocationPermission(response);
    } catch {
      return PermissionStatus.Unavailable;
    }
  }

  async requestLocationPermissions(): Promise<PermissionStatus> {
    const current = await this.checkLocationPermissions();
    if (current === PermissionStatus.Granted || current === PermissionStatus.Unavailable) {
      return current;
    }
    try {
      const response = await Location.requestForegroundPermissionsAsync();
      return mapLocationPermission(response);
    } catch {
      return PermissionStatus.Unavailable;
    }
  }

  async captureCurrentGps(timeoutMs = GPS_TIMEOUT_MS): Promise<PeripheralResult<GpsCaptureResult>> {
    try {
      const permission = await this.requestLocationPermissions();
      if (permission === PermissionStatus.Blocked) {
        return {
          ok: false,
          status: PermissionStatus.Blocked,
          message: APP_MESSAGES.permissions.locationBlocked,
        };
      }
      if (permission === PermissionStatus.Denied) {
        return {
          ok: false,
          status: PermissionStatus.Denied,
          message: APP_MESSAGES.permissions.locationDenied,
        };
      }
      if (permission === PermissionStatus.Unavailable) {
        return {
          ok: false,
          status: PermissionStatus.Unavailable,
          message: APP_MESSAGES.permissions.locationUnavailable,
        };
      }

      if (Platform.OS !== 'web') {
        const servicesEnabled = await Location.hasServicesEnabledAsync();
        if (!servicesEnabled) {
          return {
            ok: false,
            status: PermissionStatus.Unavailable,
            message: APP_MESSAGES.permissions.locationUnavailable,
          };
        }
      }

      const position = await this.fetchPositionWithTimeout(timeoutMs);
      if (!position) {
        return {
          ok: false,
          status: 'error',
          message: APP_MESSAGES.permissions.locationUnavailable,
        };
      }

      const { latitude, longitude, accuracy } = position.coords;
      if (!isValidCoordinates(latitude, longitude)) {
        return {
          ok: false,
          status: 'error',
          message: APP_MESSAGES.permissions.locationUnavailable,
        };
      }

      return {
        ok: true,
        status: PermissionStatus.Granted,
        data: {
          latitude,
          longitude,
          accuracyMeters: typeof accuracy === 'number' && Number.isFinite(accuracy)
            ? Math.round(accuracy)
            : null,
          capturedAt: new Date(position.timestamp || Date.now()).toISOString(),
        },
      };
    } catch (error) {
      return {
        ok: false,
        status: 'error',
        message:
          error instanceof Error ? error.message : APP_MESSAGES.permissions.locationUnavailable,
      };
    }
  }

  async reverseGeocodeNative(
    latitude: number,
    longitude: number,
  ): Promise<{ readonly address?: string; readonly commune?: string }> {
    if (Platform.OS === 'web') {
      return {};
    }
    try {
      const results = await Location.reverseGeocodeAsync({ latitude, longitude });
      const first = results?.[0];
      if (!first) return {};

      const streetLine = [first.street, first.streetNumber].filter(Boolean).join(' ').trim();
      const address = streetLine || first.name || undefined;
      const commune = first.district || first.city || first.subregion || undefined;
      return { address, commune };
    } catch {
      return {};
    }
  }

  private async fetchPositionWithTimeout(
    timeoutMs: number,
  ): Promise<Location.LocationObject | null> {
    if (Platform.OS !== 'web') {
      try {
        const freshCached = await Location.getLastKnownPositionAsync({
          maxAge: FRESH_CACHE_MAX_AGE_MS,
          requiredAccuracy: FRESH_CACHE_MAX_ACCURACY_M,
        });
        if (freshCached) {
          return freshCached;
        }
      } catch {
        // continuar a lectura GNSS activa
      }
    }

    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    const timeoutPromise = new Promise<null>((resolve) => {
      timeoutId = setTimeout(() => resolve(null), timeoutMs);
    });

    try {
      const current = await Promise.race([
        Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.High,
        }),
        timeoutPromise,
      ]);

      if (current) {
        return current;
      }

      if (Platform.OS !== 'web') {
        return await Location.getLastKnownPositionAsync({
          maxAge: FALLBACK_CACHE_MAX_AGE_MS,
        });
      }

      return null;
    } finally {
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
    }
  }
}

export const locationService = new LocationService();
