export interface ReportLocation {
  readonly latitude: number;
  readonly longitude: number;
  readonly accuracyMeters: number | null;
  readonly address?: string;
  readonly commune?: string;
  readonly capturedAt: string;
}
