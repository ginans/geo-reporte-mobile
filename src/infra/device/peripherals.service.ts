import { PermissionStatus } from '../../core/device/enums/permission-status.enum';
import {
  NetworkStatusSnapshot,
  PeripheralResult,
  PhotoCaptureResult,
} from '../../core/device/interfaces/peripheral-result.interface';
import { ReportLocation } from '../../core/report/interfaces/report-location.interface';
import { WeatherSnapshot } from '../../core/report/interfaces/weather-snapshot.interface';
import { enrichmentService } from '../api/enrichment.service';
import { cameraService } from './camera.service';
import { hapticsService } from './haptics.service';
import { locationService } from './location.service';
import { networkService, NetworkStatusListener } from './network.service';

export interface LocationWithContext {
  readonly location: ReportLocation;
  readonly weather: WeatherSnapshot | null;
}

export interface PermissionsSummary {
  readonly camera: PermissionStatus;
  readonly gallery: PermissionStatus;
  readonly location: PermissionStatus;
}

/**
 * Facade unificada de periféricos del dispositivo: desacopla la capa de UI/hooks
 * de los módulos nativos de Expo (cámara, galería, GPS, red y haptics) y del
 * enriquecimiento externo (Nominatim + Open-Meteo).
 */
export class PeripheralsService {
  capturePhoto(): Promise<PeripheralResult<PhotoCaptureResult>> {
    return cameraService.capturePhotoFromCamera();
  }

  pickPhoto(): Promise<PeripheralResult<PhotoCaptureResult>> {
    return cameraService.pickPhotoFromGallery();
  }

  removeLocalPhoto(uri?: string | null): Promise<void> {
    return cameraService.deleteLocalPhoto(uri);
  }

  async captureLocationWithContext(
    signal?: AbortSignal,
  ): Promise<PeripheralResult<LocationWithContext>> {
    const gpsResult = await locationService.captureCurrentGps();
    if (!gpsResult.ok || !gpsResult.data) {
      return {
        ok: false,
        status: gpsResult.status,
        message: gpsResult.message,
      };
    }

    const { latitude, longitude, accuracyMeters, capturedAt } = gpsResult.data;

    let address: string | undefined;
    let commune: string | undefined;
    let weather: WeatherSnapshot | null = null;

    if (!signal?.aborted) {
      try {
        const enriched = await enrichmentService.enrichLocationContext(
          latitude,
          longitude,
          signal,
        );
        address = enriched.address;
        commune = enriched.commune;
        weather = enriched.weather;
      } catch {
        // degradación controlada: conservar siempre las coordenadas GPS capturadas
      }

      if (!address && !signal?.aborted) {
        const fallback = await locationService.reverseGeocodeNative(latitude, longitude);
        address = fallback.address ?? address;
        commune = fallback.commune ?? commune;
      }
    }

    return {
      ok: true,
      status: PermissionStatus.Granted,
      data: {
        location: {
          latitude,
          longitude,
          accuracyMeters,
          address,
          commune,
          capturedAt,
        },
        weather,
      },
    };
  }

  getNetworkStatus(): Promise<NetworkStatusSnapshot> {
    return networkService.getNetworkStatus();
  }

  subscribeNetwork(listener: NetworkStatusListener): () => void {
    return networkService.subscribe(listener);
  }

  async checkAllPermissions(): Promise<PermissionsSummary> {
    const [camera, gallery, location] = await Promise.all([
      cameraService.checkCameraPermissions(),
      cameraService.checkGalleryPermissions(),
      locationService.checkLocationPermissions(),
    ]);
    return { camera, gallery, location };
  }

  notifySuccess(): Promise<void> {
    return hapticsService.triggerSuccess();
  }

  notifyWarning(): Promise<void> {
    return hapticsService.triggerWarning();
  }

  notifyError(): Promise<void> {
    return hapticsService.triggerError();
  }

  tapFeedback(): Promise<void> {
    return hapticsService.triggerLightImpact();
  }
}

export const peripheralsService = new PeripheralsService();
