import { Directory, File, Paths } from 'expo-file-system';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';

import { APP_MESSAGES } from '../../constants/messages.constants';
import { PermissionStatus } from '../../core/device/enums/permission-status.enum';
import {
  PeripheralResult,
  PhotoCaptureResult,
} from '../../core/device/interfaces/peripheral-result.interface';

export const MAX_IMAGE_WIDTH = 1080;
export const JPEG_QUALITY = 0.7;
export const UPLOAD_THUMB_MAX_WIDTH = 640;
export const UPLOAD_THUMB_QUALITY = 0.55;
export const MAX_IMAGE_SIZE_MB = 15;
export const MAX_IMAGE_SIZE_BYTES = MAX_IMAGE_SIZE_MB * 1024 * 1024;
export const PHOTOS_DIR_NAME = 'report-photos';

const UUID_FILENAME_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}(\.[a-z0-9]+)?$/i;

function mapPickerPermission(response: {
  status: ImagePicker.PermissionStatus;
  canAskAgain?: boolean;
}): PermissionStatus {
  if (response.status === ImagePicker.PermissionStatus.GRANTED) {
    return PermissionStatus.Granted;
  }
  if (response.status === ImagePicker.PermissionStatus.DENIED) {
    return response.canAskAgain === false ? PermissionStatus.Blocked : PermissionStatus.Denied;
  }
  return PermissionStatus.Denied;
}

function buildFriendlyPhotoName(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `Reporte_${pad(now.getDate())}-${pad(now.getMonth() + 1)}_${pad(now.getHours())}-${pad(now.getMinutes())}.jpg`;
}

function extractFileNameFromUri(uri?: string | null): string | null {
  if (!uri || uri.startsWith('data:') || uri.startsWith('blob:')) {
    return null;
  }
  const clean = uri.split('?')[0] ?? '';
  const segment = clean.split('/').pop()?.trim();
  if (!segment) return null;
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

export function getPhotoDisplayName(
  originalFileName?: string | null,
  sourceUri?: string | null,
): string {
  const candidate = originalFileName?.trim();
  if (candidate && !UUID_FILENAME_REGEX.test(candidate)) {
    return candidate;
  }
  const fromUri = extractFileNameFromUri(sourceUri);
  if (fromUri && !UUID_FILENAME_REGEX.test(fromUri)) {
    return fromUri;
  }
  return buildFriendlyPhotoName();
}

function resolveSourceSizeBytes(uri: string, assetFileSize?: number): number | null {
  if (typeof assetFileSize === 'number' && assetFileSize > 0) {
    return assetFileSize;
  }
  if (Platform.OS !== 'web') {
    try {
      const file = new File(uri);
      if (typeof file.size === 'number' && file.size > 0) {
        return file.size;
      }
    } catch {
      return null;
    }
  }
  return null;
}

export function validateImageSize(
  uri: string,
  assetFileSize?: number,
): { readonly valid: boolean; readonly error?: string } {
  const sizeBytes = resolveSourceSizeBytes(uri, assetFileSize);
  if (sizeBytes !== null && sizeBytes > MAX_IMAGE_SIZE_BYTES) {
    return {
      valid: false,
      error: `La imagen supera el límite máximo permitido de ${MAX_IMAGE_SIZE_MB} MB.`,
    };
  }
  return { valid: true };
}

/**
 * Servicio encapsulado para captura de fotografía (cámara) y selección desde galería
 * con flujo explícito checkPermissions -> requestPermissions, compresión JPEG y
 * generación de dataUrl liviano para reducir payload de red.
 */
export class CameraService {
  async checkCameraPermissions(): Promise<PermissionStatus> {
    if (Platform.OS === 'web') {
      return PermissionStatus.Granted;
    }
    try {
      const response = await ImagePicker.getCameraPermissionsAsync();
      return mapPickerPermission(response);
    } catch {
      return PermissionStatus.Unavailable;
    }
  }

  async requestCameraPermissions(): Promise<PermissionStatus> {
    const current = await this.checkCameraPermissions();
    if (current === PermissionStatus.Granted || current === PermissionStatus.Unavailable) {
      return current;
    }
    try {
      const response = await ImagePicker.requestCameraPermissionsAsync();
      return mapPickerPermission(response);
    } catch {
      return PermissionStatus.Unavailable;
    }
  }

  async checkGalleryPermissions(): Promise<PermissionStatus> {
    if (Platform.OS === 'web') {
      return PermissionStatus.Granted;
    }
    try {
      const response = await ImagePicker.getMediaLibraryPermissionsAsync();
      return mapPickerPermission(response);
    } catch {
      return PermissionStatus.Unavailable;
    }
  }

  async requestGalleryPermissions(): Promise<PermissionStatus> {
    const current = await this.checkGalleryPermissions();
    if (current === PermissionStatus.Granted || current === PermissionStatus.Unavailable) {
      return current;
    }
    try {
      const response = await ImagePicker.requestMediaLibraryPermissionsAsync();
      return mapPickerPermission(response);
    } catch {
      return PermissionStatus.Unavailable;
    }
  }

  async optimizeAndPersistPhoto(
    sourceUri: string,
    originalWidth?: number,
    originalFileName?: string | null,
  ): Promise<PhotoCaptureResult> {
    const fullActions =
      !originalWidth || originalWidth > MAX_IMAGE_WIDTH
        ? [{ resize: { width: MAX_IMAGE_WIDTH } }]
        : [];

    const manipulated = await manipulateAsync(sourceUri, fullActions, {
      compress: JPEG_QUALITY,
      format: SaveFormat.JPEG,
      base64: Platform.OS === 'web',
    });

    const thumbActions =
      manipulated.width > UPLOAD_THUMB_MAX_WIDTH
        ? [{ resize: { width: UPLOAD_THUMB_MAX_WIDTH } }]
        : [];

    const compact = await manipulateAsync(manipulated.uri, thumbActions, {
      compress: UPLOAD_THUMB_QUALITY,
      format: SaveFormat.JPEG,
      base64: true,
    });

    const displayName = getPhotoDisplayName(originalFileName, sourceUri);
    const dataUrl = compact.base64
      ? `data:image/jpeg;base64,${compact.base64}`
      : manipulated.base64
        ? `data:image/jpeg;base64,${manipulated.base64}`
        : '';

    if (Platform.OS === 'web') {
      const estimatedBytes = compact.base64
        ? Math.round((compact.base64.length * 3) / 4)
        : manipulated.base64
          ? Math.round((manipulated.base64.length * 3) / 4)
          : null;

      return {
        uri: dataUrl || manipulated.uri,
        dataUrl,
        fileName: displayName,
        width: manipulated.width,
        height: manipulated.height,
        sizeBytes: estimatedBytes,
      };
    }

    const photosDir = new Directory(Paths.document, PHOTOS_DIR_NAME);
    if (!photosDir.exists) {
      photosDir.create({ idempotent: true });
    }

    const persistedName = `report-${Date.now()}-${Math.random().toString(36).slice(2, 6)}.jpg`;
    const sourceFile = new File(manipulated.uri);
    const destinationFile = new File(photosDir, persistedName);
    await sourceFile.copy(destinationFile);

    const sizeBytes = typeof destinationFile.size === 'number' ? destinationFile.size : null;

    this.safeDeleteFile(sourceFile, destinationFile.uri);
    if (compact.uri !== manipulated.uri) {
      this.safeDeleteFile(new File(compact.uri), destinationFile.uri);
    }

    return {
      uri: destinationFile.uri,
      dataUrl,
      fileName: displayName,
      width: manipulated.width,
      height: manipulated.height,
      sizeBytes,
    };
  }

  async deleteLocalPhoto(photoUri?: string | null): Promise<void> {
    if (Platform.OS === 'web' || !photoUri || !photoUri.includes(PHOTOS_DIR_NAME)) {
      return;
    }
    try {
      const file = new File(photoUri);
      if (file.exists) {
        file.delete();
      }
    } catch {
      // limpieza best-effort
    }
  }

  async capturePhotoFromCamera(): Promise<PeripheralResult<PhotoCaptureResult>> {
    try {
      const permission = await this.requestCameraPermissions();
      if (permission === PermissionStatus.Blocked) {
        return {
          ok: false,
          status: PermissionStatus.Blocked,
          message: APP_MESSAGES.permissions.cameraBlocked,
        };
      }
      if (permission === PermissionStatus.Denied) {
        return {
          ok: false,
          status: PermissionStatus.Denied,
          message: APP_MESSAGES.permissions.cameraDenied,
        };
      }
      if (permission === PermissionStatus.Unavailable) {
        return {
          ok: false,
          status: PermissionStatus.Unavailable,
          message: 'La cámara no está disponible en este dispositivo.',
        };
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        allowsEditing: false,
        quality: 1,
      });

      if (result.canceled || !result.assets?.[0]) {
        return { ok: false, status: 'cancelled' };
      }

      const asset = result.assets[0];
      const sizeCheck = validateImageSize(asset.uri, asset.fileSize);
      if (!sizeCheck.valid) {
        return { ok: false, status: 'error', message: sizeCheck.error };
      }

      const optimized = await this.optimizeAndPersistPhoto(
        asset.uri,
        asset.width,
        asset.fileName,
      );
      return { ok: true, status: PermissionStatus.Granted, data: optimized };
    } catch (error) {
      return {
        ok: false,
        status: 'error',
        message:
          error instanceof Error
            ? error.message
            : 'No se pudo capturar la fotografía con la cámara.',
      };
    }
  }

  async pickPhotoFromGallery(): Promise<PeripheralResult<PhotoCaptureResult>> {
    try {
      // En Android usamos el System Photo Picker (legacy: false), que permite al usuario
      // elegir imágenes puntuales sin exigir permiso global sobre toda la galería.
      if (Platform.OS !== 'android') {
        const permission = await this.requestGalleryPermissions();
        if (permission === PermissionStatus.Blocked) {
          return {
            ok: false,
            status: PermissionStatus.Blocked,
            message: APP_MESSAGES.permissions.galleryDenied,
          };
        }
        if (permission === PermissionStatus.Denied) {
          return {
            ok: false,
            status: PermissionStatus.Denied,
            message: APP_MESSAGES.permissions.galleryDenied,
          };
        }
        if (permission === PermissionStatus.Unavailable) {
          return {
            ok: false,
            status: PermissionStatus.Unavailable,
            message: 'La galería no está disponible en este dispositivo.',
          };
        }
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: false,
        quality: 1,
        legacy: false,
      });

      if (result.canceled || !result.assets?.[0]) {
        return { ok: false, status: 'cancelled' };
      }

      const asset = result.assets[0];
      const sizeCheck = validateImageSize(asset.uri, asset.fileSize);
      if (!sizeCheck.valid) {
        return { ok: false, status: 'error', message: sizeCheck.error };
      }

      const optimized = await this.optimizeAndPersistPhoto(
        asset.uri,
        asset.width,
        asset.fileName,
      );
      return { ok: true, status: PermissionStatus.Granted, data: optimized };
    } catch (error) {
      return {
        ok: false,
        status: 'error',
        message:
          error instanceof Error
            ? error.message
            : 'No se pudo seleccionar la imagen desde la galería.',
      };
    }
  }

  private safeDeleteFile(file: File, protectedUri: string): void {
    try {
      if (file.exists && file.uri !== protectedUri) {
        file.delete();
      }
    } catch {
      // limpieza best-effort de temporales
    }
  }
}

export const cameraService = new CameraService();
