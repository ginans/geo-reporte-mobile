export interface WeatherSnapshot {
  readonly temperatureC: number;
  readonly weatherCode: number;
  readonly conditionLabel: string;
  readonly windSpeedKmh: number;
  readonly fetchedAt: string;
}
