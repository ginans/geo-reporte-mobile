import { MaterialCommunityIcons } from '@expo/vector-icons';
import React, { useCallback, useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Button, Surface, Text } from 'react-native-paper';

import { PermissionStatus } from '../core/device/enums/permission-status.enum';
import {
  REPORT_CATEGORIES,
  ReportCategory,
} from '../core/report/enums/report-category.enum';
import { Report, ReportStats } from '../core/report/interfaces/report.interface';
import { NetworkMetricsSnapshot } from '../infra/debug/network-metrics.service';
import {
  peripheralsService,
  PermissionsSummary,
} from '../infra/device/peripherals.service';
import { geoPalette, statusPalette } from '../theme/app-theme';
import { summaryScreenStyles as styles } from './styles/summary-screen.styles';

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>['name'];

interface SummaryScreenProps {
  readonly reports: readonly Report[];
  readonly stats: ReportStats;
  readonly outboxCount: number;
  readonly lastSyncAt: string | null;
  readonly isOnline: boolean;
  readonly isSyncing: boolean;
  readonly metrics: NetworkMetricsSnapshot;
  readonly onSyncNow: () => void;
  readonly onClearMetrics: () => void;
}

const PERMISSION_LABELS: Record<PermissionStatus, string> = {
  [PermissionStatus.Granted]: 'Concedido',
  [PermissionStatus.Denied]: 'Pendiente / Denegado',
  [PermissionStatus.Blocked]: 'Bloqueado',
  [PermissionStatus.Unavailable]: 'No disponible',
};

function formatLastSync(iso: string | null): string {
  if (!iso) return 'Nunca';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Nunca';
  return date.toLocaleString('es-CL', { dateStyle: 'short', timeStyle: 'short' });
}

export function SummaryScreen({
  reports,
  stats,
  outboxCount,
  lastSyncAt,
  isOnline,
  isSyncing,
  metrics,
  onSyncNow,
  onClearMetrics,
}: SummaryScreenProps) {
  const [permissions, setPermissions] = useState<PermissionsSummary | null>(null);

  const loadPermissions = useCallback(async () => {
    const summary = await peripheralsService.checkAllPermissions();
    setPermissions(summary);
  }, []);

  useEffect(() => {
    void loadPermissions();
  }, [loadPermissions]);

  const countsByCategory = reports.reduce<Record<ReportCategory, number>>(
    (acc, item) => {
      acc[item.category] = (acc[item.category] ?? 0) + 1;
      return acc;
    },
    {
      [ReportCategory.Pothole]: 0,
      [ReportCategory.Streetlight]: 0,
      [ReportCategory.Dumping]: 0,
      [ReportCategory.Signage]: 0,
      [ReportCategory.WaterLeak]: 0,
      [ReportCategory.Other]: 0,
    },
  );

  const maxCategoryCount = Math.max(1, ...Object.values(countsByCategory));
  const recentEntries = metrics.entries.slice(0, 8);

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.kpiGrid}>
        <KpiCard
          label="Total"
          value={stats.total}
          color={geoPalette.brandPrimary}
          bg={geoPalette.brandPrimarySoft}
          icon="clipboard-text-outline"
        />
        <KpiCard
          label="Pendientes"
          value={stats.pending}
          color={statusPalette.pending.textColor}
          bg={statusPalette.pending.backgroundColor}
          icon="clock-outline"
        />
        <KpiCard
          label="En revisión"
          value={stats.inReview}
          color={statusPalette.in_review.textColor}
          bg={statusPalette.in_review.backgroundColor}
          icon="magnify-scan"
        />
        <KpiCard
          label="Resueltos"
          value={stats.resolved}
          color={statusPalette.resolved.textColor}
          bg={statusPalette.resolved.backgroundColor}
          icon="check-circle-outline"
        />
      </View>

      <Surface style={styles.card} elevation={1}>
        <View style={styles.cardHeader}>
          <Text style={styles.sectionTitle}>Sincronización Offline-First</Text>
          <Text style={styles.caption}>Última sync: {formatLastSync(lastSyncAt)}</Text>
        </View>
        <Text style={styles.bodyText}>
          Cambios en cola outbox: <Text style={styles.bold}>{outboxCount}</Text> · Estado:{' '}
          <Text style={styles.bold}>{isOnline ? 'En línea' : 'Sin conexión'}</Text>
        </Text>
        <Button
          testID="summary-sync-btn"
          mode="contained-tonal"
          icon="cloud-sync-outline"
          onPress={onSyncNow}
          loading={isSyncing}
          disabled={isSyncing || !isOnline}
          contentStyle={styles.btnContent}
          style={styles.btn}
        >
          Sincronizar cola ahora
        </Button>
      </Surface>

      <Surface style={styles.card} elevation={1}>
        <Text style={styles.sectionTitle}>Distribución por categoría</Text>
        <View style={styles.categoryList}>
          {REPORT_CATEGORIES.map((category) => {
            const count = countsByCategory[category.value];
            const widthPercent = `${Math.round((count / maxCategoryCount) * 100)}%` as const;
            return (
              <View key={category.value} style={styles.categoryRow}>
                <View style={styles.categoryLabelRow}>
                  <MaterialCommunityIcons
                    name={category.icon as IconName}
                    size={16}
                    color={geoPalette.inkSecondary}
                  />
                  <Text style={styles.categoryLabel}>{category.label}</Text>
                </View>
                <View style={styles.barTrack}>
                  <View style={[styles.barFill, { width: count > 0 ? widthPercent : '0%' }]} />
                </View>
                <Text style={styles.categoryCount}>{count}</Text>
              </View>
            );
          })}
        </View>
      </Surface>

      <Surface style={styles.card} elevation={1}>
        <View style={styles.cardHeader}>
          <Text style={styles.sectionTitle}>Observabilidad y Optimización HTTP</Text>
          <Button
            mode="text"
            compact
            onPress={onClearMetrics}
            disabled={metrics.entries.length === 0}
          >
            Limpiar métricas
          </Button>
        </View>

        <View style={styles.metricsRow}>
          <MetricPill label="Requests" value={String(metrics.totalRequests)} />
          <MetricPill label="Latencia" value={`${metrics.averageLatencyMs} ms`} />
          <MetricPill label="Cache hits" value={String(metrics.cacheHits)} />
          <MetricPill label="Reintentos" value={String(metrics.retryCount)} />
        </View>

        {recentEntries.length === 0 ? (
          <Text style={styles.caption}>
            Aún no se registran solicitudes HTTP en esta sesión.
          </Text>
        ) : (
          <View style={styles.logList}>
            {recentEntries.map((entry) => (
              <View key={entry.id} style={styles.logItem}>
                <View style={styles.logTop}>
                  <Text style={styles.logMethod}>{entry.method}</Text>
                  <Text style={styles.logUrl} numberOfLines={1}>
                    {entry.url}
                  </Text>
                  {entry.fromCache ? (
                    <Text style={styles.cacheTag}>CACHÉ</Text>
                  ) : (
                    <Text
                      style={[
                        styles.statusTag,
                        !entry.ok && { color: geoPalette.danger },
                      ]}
                    >
                      {entry.status ?? entry.errorCode ?? 'ERR'}
                    </Text>
                  )}
                </View>
                <Text style={styles.logMeta}>
                  {entry.durationMs} ms · intento{entry.attempts === 1 ? '' : 's'}:{' '}
                  {entry.attempts}
                </Text>
              </View>
            ))}
          </View>
        )}
      </Surface>

      <Surface style={styles.card} elevation={1}>
        <View style={styles.cardHeader}>
          <Text style={styles.sectionTitle}>Estado de permisos del dispositivo</Text>
          <Button mode="text" compact icon="refresh" onPress={() => void loadPermissions()}>
            Actualizar
          </Button>
        </View>
        <PermissionRow icon="camera-outline" label="Cámara" status={permissions?.camera} />
        <PermissionRow icon="image-outline" label="Galería" status={permissions?.gallery} />
        <PermissionRow icon="map-marker-outline" label="Ubicación GPS" status={permissions?.location} />
      </Surface>
    </ScrollView>
  );
}

function KpiCard({
  label,
  value,
  color,
  bg,
  icon,
}: {
  readonly label: string;
  readonly value: number;
  readonly color: string;
  readonly bg: string;
  readonly icon: IconName;
}) {
  return (
    <View style={[styles.kpiCard, { backgroundColor: bg }]}>
      <MaterialCommunityIcons name={icon} size={22} color={color} />
      <Text style={[styles.kpiValue, { color }]}>{value}</Text>
      <Text style={styles.kpiLabel}>{label}</Text>
    </View>
  );
}

function MetricPill({ label, value }: { readonly label: string; readonly value: string }) {
  return (
    <View style={styles.metricPill}>
      <Text style={styles.metricValue}>{value}</Text>
      <Text style={styles.metricLabel}>{label}</Text>
    </View>
  );
}

function PermissionRow({
  icon,
  label,
  status,
}: {
  readonly icon: IconName;
  readonly label: string;
  readonly status?: PermissionStatus;
}) {
  const isGranted = status === PermissionStatus.Granted;
  const isBlocked = status === PermissionStatus.Blocked;
  const color = isGranted
    ? statusPalette.resolved.textColor
    : isBlocked
      ? geoPalette.danger
      : geoPalette.inkSecondary;

  return (
    <View style={styles.permRow}>
      <MaterialCommunityIcons name={icon} size={18} color={geoPalette.inkSecondary} />
      <Text style={styles.permLabel}>{label}</Text>
      <Text style={[styles.permStatus, { color }]}>
        {status ? PERMISSION_LABELS[status] : 'Verificando...'}
      </Text>
    </View>
  );
}
