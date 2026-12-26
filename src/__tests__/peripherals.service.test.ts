jest.mock('react-native', () => ({
  Platform: { OS: 'android' },
}));

const mockGetCameraPerms = jest.fn();
const mockReqCameraPerms = jest.fn();
const mockGetGalleryPerms = jest.fn();
const mockReqGalleryPerms = jest.fn();
const mockLaunchCamera = jest.fn();
const mockLaunchGallery = jest.fn();

jest.mock('expo-image-picker', () => ({
  PermissionStatus: { GRANTED: 'granted', DENIED: 'denied', UNDETERMINED: 'undetermined' },
  getCameraPermissionsAsync: (...args: unknown[]) => mockGetCameraPerms(...args),
  requestCameraPermissionsAsync: (...args: unknown[]) => mockReqCameraPerms(...args),
  getMediaLibraryPermissionsAsync: (...args: unknown[]) => mockGetGalleryPerms(...args),
  requestMediaLibraryPermissionsAsync: (...args: unknown[]) => mockReqGalleryPerms(...args),
  launchCameraAsync: (...args: unknown[]) => mockLaunchCamera(...args),
  launchImageLibraryAsync: (...args: unknown[]) => mockLaunchGallery(...args),
}));

const mockManipulateAsync = jest.fn();
jest.mock('expo-image-manipulator', () => ({
  SaveFormat: { JPEG: 'jpeg' },
  manipulateAsync: (...args: unknown[]) => mockManipulateAsync(...args),
}));

jest.mock('expo-file-system', () => {
  class MockDirectory {
    exists = true;
    uri = 'file:///docs/report-photos';
    create = jest.fn();
  }
  class MockFile {
    uri: string;
    exists = true;
    size = 12_345;
    constructor(...parts: unknown[]) {
      this.uri = parts.map((p) => (typeof p === 'string' ? p : (p as { uri?: string }).uri ?? '')).join('/');
    }
    copy = jest.fn(async () => undefined);
    delete = jest.fn();
  }
  return {
    Directory: MockDirectory,
    File: MockFile,
    Paths: { document: 'file:///docs' },
  };
});

const mockGetLocationPerms = jest.fn();
const mockReqLocationPerms = jest.fn();
const mockHasServicesEnabled = jest.fn();
const mockGetLastKnown = jest.fn();
const mockGetCurrentPos = jest.fn();
const mockReverseGeocode = jest.fn(async () => [] as Array<Record<string, unknown>>);

jest.mock('expo-location', () => ({
  PermissionStatus: { GRANTED: 'granted', DENIED: 'denied', UNDETERMINED: 'undetermined' },
  Accuracy: { High: 5 },
  getForegroundPermissionsAsync: (...args: unknown[]) => mockGetLocationPerms(...args),
  requestForegroundPermissionsAsync: (...args: unknown[]) => mockReqLocationPerms(...args),
  hasServicesEnabledAsync: (...args: unknown[]) => mockHasServicesEnabled(...args),
  getLastKnownPositionAsync: (...args: unknown[]) => mockGetLastKnown(...args),
  getCurrentPositionAsync: (...args: unknown[]) => mockGetCurrentPos(...args),
  reverseGeocodeAsync: () => mockReverseGeocode(),
}));

jest.mock('expo-network', () => ({
  getNetworkStateAsync: jest.fn(async () => ({
    isConnected: true,
    isInternetReachable: true,
    type: 'WIFI',
  })),
  addNetworkStateListener: jest.fn(() => ({ remove: jest.fn() })),
}));

const mockNotificationAsync = jest.fn(async (_type?: unknown) => undefined);
const mockImpactAsync = jest.fn(async (_style?: unknown) => undefined);
jest.mock('expo-haptics', () => ({
  NotificationFeedbackType: { Success: 'success', Warning: 'warning', Error: 'error' },
  ImpactFeedbackStyle: { Light: 'light' },
  notificationAsync: (...args: unknown[]) => mockNotificationAsync(...args),
  impactAsync: (...args: unknown[]) => mockImpactAsync(...args),
}));

import { PermissionStatus } from '../core/device/enums/permission-status.enum';
import { enrichmentService } from '../infra/api/enrichment.service';
import {
  CameraService,
  MAX_IMAGE_SIZE_BYTES,
  validateImageSize,
} from '../infra/device/camera.service';
import {
  formatCoordinates,
  isValidCoordinates,
  LocationService,
} from '../infra/device/location.service';
import { PeripheralsService } from '../infra/device/peripherals.service';

describe('Peripherals (Camera, Location & Facade)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('valida tamaño máximo de imagen y permisos bloqueados/denegados en cámara', async () => {
    expect(validateImageSize('file:///a.jpg', MAX_IMAGE_SIZE_BYTES + 1).valid).toBe(false);
    expect(validateImageSize('file:///a.jpg', 1024).valid).toBe(true);

    const camera = new CameraService();
    mockGetCameraPerms.mockResolvedValueOnce({ status: 'denied', canAskAgain: true });
    mockReqCameraPerms.mockResolvedValueOnce({ status: 'denied', canAskAgain: false });
    const blocked = await camera.capturePhotoFromCamera();
    expect(blocked.ok).toBe(false);
    expect(blocked.status).toBe(PermissionStatus.Blocked);

    mockLaunchGallery.mockResolvedValueOnce({ canceled: true, assets: [] });
    const cancelled = await camera.pickPhotoFromGallery();
    expect(cancelled.status).toBe('cancelled');
  });

  it('optimiza fotografía y genera dataUrl comprimido al capturar', async () => {
    const camera = new CameraService();
    mockGetCameraPerms.mockResolvedValueOnce({ status: 'granted', canAskAgain: true });
    mockLaunchCamera.mockResolvedValueOnce({
      canceled: false,
      assets: [{ uri: 'file:///tmp/raw.jpg', width: 2048, fileSize: 800_000, fileName: 'bache.jpg' }],
    });
    mockManipulateAsync
      .mockResolvedValueOnce({ uri: 'file:///tmp/opt.jpg', width: 1080, height: 720 })
      .mockResolvedValueOnce({
        uri: 'file:///tmp/thumb.jpg',
        width: 640,
        height: 427,
        base64: 'QUJDREVGRw==',
      });

    const result = await camera.capturePhotoFromCamera();
    expect(result.ok).toBe(true);
    expect(result.data?.width).toBe(1080);
    expect(result.data?.fileName).toBe('bache.jpg');
    expect(result.data?.dataUrl).toBe('data:image/jpeg;base64,QUJDREVGRw==');
  });

  it('selecciona imagen desde galería, rechaza >15 MB, elimina foto local y delega en Facade', async () => {
    const camera = new CameraService();
    const facade = new PeripheralsService();

    // Galería válida (en Android usa System Photo Picker directo sin pedir permiso global)
    mockLaunchGallery.mockResolvedValueOnce({
      canceled: false,
      assets: [{ uri: 'file:///tmp/gal.jpg', width: 1600, fileSize: 500_000, fileName: 'vereda.jpg' }],
    });
    mockManipulateAsync
      .mockResolvedValueOnce({ uri: 'file:///tmp/gal-opt.jpg', width: 1080, height: 810 })
      .mockResolvedValueOnce({
        uri: 'file:///tmp/gal-thumb.jpg',
        width: 640,
        height: 480,
        base64: 'VkVSRURB',
      });
    const galleryOk = await camera.pickPhotoFromGallery();
    expect(galleryOk.ok).toBe(true);
    expect(galleryOk.data?.fileName).toBe('vereda.jpg');
    expect(galleryOk.data?.dataUrl).toBe('data:image/jpeg;base64,VkVSRURB');

    // Cámara > 15 MB rechazada
    mockGetCameraPerms.mockResolvedValueOnce({ status: 'granted', canAskAgain: true });
    mockLaunchCamera.mockResolvedValueOnce({
      canceled: false,
      assets: [{ uri: 'file:///tmp/huge.jpg', width: 4000, fileSize: MAX_IMAGE_SIZE_BYTES + 1024 }],
    });
    const hugeCamera = await facade.capturePhoto();
    expect(hugeCamera.ok).toBe(false);
    expect(hugeCamera.message).toMatch(/15 MB/);

    // Galería > 15 MB rechazada
    mockLaunchGallery.mockResolvedValueOnce({
      canceled: false,
      assets: [{ uri: 'file:///tmp/huge-gal.jpg', width: 4000, fileSize: MAX_IMAGE_SIZE_BYTES + 2048 }],
    });
    const hugeGallery = await facade.pickPhoto();
    expect(hugeGallery.ok).toBe(false);
    expect(hugeGallery.message).toMatch(/15 MB/);

    // Limpieza segura de archivo local
    await expect(camera.deleteLocalPhoto(null)).resolves.toBeUndefined();
    await expect(camera.deleteLocalPhoto('file:///external/keep.jpg')).resolves.toBeUndefined();
    await expect(camera.deleteLocalPhoto('file:///docs/report-photos/report-1.jpg')).resolves.toBeUndefined();
  });

  it('valida coordenadas GPS, maneja permisos bloqueados, timeout y servicios apagados', async () => {
    expect(isValidCoordinates(-33.4489, -70.6693)).toBe(true);
    expect(isValidCoordinates(0, 0)).toBe(false);
    expect(isValidCoordinates(999, -70)).toBe(false);
    expect(formatCoordinates(-33.448912, -70.669345)).toBe('-33.44891, -70.66935');

    const loc = new LocationService();
    mockGetLocationPerms.mockResolvedValueOnce({ status: 'denied', canAskAgain: false });
    mockReqLocationPerms.mockResolvedValueOnce({ status: 'denied', canAskAgain: false });
    const blocked = await loc.captureCurrentGps();
    expect(blocked.status).toBe(PermissionStatus.Blocked);

    mockGetLocationPerms.mockResolvedValueOnce({ status: 'granted', canAskAgain: true });
    mockHasServicesEnabled.mockResolvedValueOnce(false);
    const disabled = await loc.captureCurrentGps();
    expect(disabled.status).toBe(PermissionStatus.Unavailable);

    mockGetLocationPerms.mockResolvedValueOnce({ status: 'granted', canAskAgain: true });
    mockHasServicesEnabled.mockResolvedValueOnce(true);
    mockGetLastKnown.mockResolvedValueOnce(null).mockResolvedValueOnce(null);
    mockGetCurrentPos.mockImplementationOnce(() => new Promise(() => undefined));
    const timedOut = await loc.captureCurrentGps(20);
    expect(timedOut.ok).toBe(false);
    expect(timedOut.status).toBe('error');
  });

  it('PeripheralsService enriquece GPS con Nominatim/Open-Meteo y degrada si fallan APIs', async () => {
    const facade = new PeripheralsService();
    mockGetLocationPerms.mockResolvedValue({ status: 'granted', canAskAgain: true });
    mockHasServicesEnabled.mockResolvedValue(true);
    mockGetLastKnown.mockResolvedValueOnce({
      coords: { latitude: -33.4489, longitude: -70.6693, accuracy: 6.2 },
      timestamp: Date.now(),
    });
    jest.spyOn(enrichmentService, 'enrichLocationContext').mockResolvedValueOnce({
      address: 'Virginia Opazo 23',
      commune: 'Santiago',
      weather: {
        temperatureC: 24,
        weatherCode: 0,
        conditionLabel: 'Despejado',
        windSpeedKmh: 9,
        fetchedAt: new Date().toISOString(),
      },
    });

    const enriched = await facade.captureLocationWithContext();
    expect(enriched.ok).toBe(true);
    expect(enriched.data?.location.address).toBe('Virginia Opazo 23');
    expect(enriched.data?.weather?.conditionLabel).toBe('Despejado');

    mockGetLastKnown.mockResolvedValueOnce({
      coords: { latitude: -33.4489, longitude: -70.6693, accuracy: 8 },
      timestamp: Date.now(),
    });
    jest.spyOn(enrichmentService, 'enrichLocationContext').mockRejectedValueOnce(new Error('offline'));
    mockReverseGeocode.mockResolvedValueOnce([
      { street: 'Alameda', streetNumber: '1200', district: 'Santiago' },
    ]);
    const degraded = await facade.captureLocationWithContext();
    expect(degraded.ok).toBe(true);
    expect(degraded.data?.location.latitude).toBe(-33.4489);
    expect(degraded.data?.location.address).toBe('Alameda 1200');
    expect(degraded.data?.weather).toBeNull();

    await facade.notifySuccess();
    expect(mockNotificationAsync).toHaveBeenCalledTimes(1);
    const net = await facade.getNetworkStatus();
    expect(net.isConnected).toBe(true);
  });
});
