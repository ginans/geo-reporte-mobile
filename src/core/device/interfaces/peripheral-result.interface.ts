import { PermissionStatus } from '../enums/permission-status.enum';

export interface PhotoCaptureResult {
  readonly uri: string;
  readonly dataUrl: string;
  readonly fileName: string;
  readonly width: number;
  readonly height: number;
  readonly sizeBytes: number | null;
}

export interface GpsCaptureResult {
  readonly latitude: number;
  readonly longitude: number;
  readonly accuracyMeters: number | null;
  readonly capturedAt: string;
}

export interface NetworkStatusSnapshot {
  readonly isConnected: boolean;
  readonly isInternetReachable: boolean;
  readonly networkType: string;
  readonly checkedAt: string;
}

export interface PeripheralResult<T> {
  readonly ok: boolean;
  readonly status: PermissionStatus | 'cancelled' | 'error';
  readonly data?: T;
  readonly message?: string;
}
