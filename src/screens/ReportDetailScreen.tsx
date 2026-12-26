import { MaterialCommunityIcons } from '@expo/vector-icons';
import React from 'react';
import { Image, Pressable, ScrollView, View } from 'react-native';
import { Button, Surface, Text } from 'react-native-paper';

import {
  CategoryBadge,
  PriorityBadge,
  ReportStatusBadge,
  SyncStateBadge,
} from '../components/ui/StatusBadge';
import { REPORT_CATEGORY_META } from '../core/report/enums/report-category.enum';
import {
  REPORT_STATUS_LABELS,
  REPORT_STATUSES,
  ReportStatus,
} from '../core/report/enums/report-status.enum';
import { Report } from '../core/report/interfaces/report.interface';
import { formatCoordinates } from '../infra/device/location.service';
import { geoPalette, statusPalette } from '../theme/app-theme';
import { reportDetailScreenStyles as styles } from './styles/report-detail-screen.styles';

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>['name'];

const FULL_DATE_FORMATTER = new Intl.DateTimeFormat('es-CL', {
  dateStyle: 'medium',
  timeStyle: 'short',
});

function formatFullDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return FULL_DATE_FORMATTER.format(date);
}

interface ReportDetailScreenProps {
  readonly report: Report;
  readonly isMutating: boolean;
  readonly onChangeStatus: (id: string, status: ReportStatus) => void;
  readonly onEdit: (report: Report) => void;
  readonly onRequestDelete: (report: Report) => void;
}

export function ReportDetailScreen({
  report,
  isMutating,
  onChangeStatus,
  onEdit,
  onRequestDelete,
}: ReportDetailScreenProps) {
  const photoSource = report.photoUri || report.photoDataUrl;
  const categoryMeta = REPORT_CATEGORY_META[report.category];

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      {photoSource ? (
        <Image source={{ uri: photoSource }} style={styles.heroPhoto} resizeMode="cover" />
      ) : (
        <View style={styles.heroPlaceholder}>
          <MaterialCommunityIcons
            name={categoryMeta.icon as IconName}
            size={44}
            color={geoPalette.brandPrimary}
          />
          <Text style={styles.heroPlaceholderText}>{categoryMeta.label}</Text>
        </View>
      )}

      <Surface style={styles.card} elevation={1}>
        <View style={styles.badgeRow}>
          <ReportStatusBadge status={report.status} testID="detail-status-badge" />
          <PriorityBadge priority={report.priority} />
          <CategoryBadge category={report.category} />
          <SyncStateBadge syncState={report.syncState} />
        </View>

        <Text style={styles.title}>{report.title}</Text>
        <Text style={styles.description}>{report.description}</Text>

        {report.syncError ? (
          <View style={styles.syncErrorBox}>
            <MaterialCommunityIcons name="alert-outline" size={16} color={geoPalette.danger} />
            <Text style={styles.syncErrorText}>{report.syncError}</Text>
          </View>
        ) : null}

        <View style={styles.timestamps}>
          <Text style={styles.metaText}>Creado: {formatFullDate(report.createdAt)}</Text>
          <Text style={styles.metaText}>Actualizado: {formatFullDate(report.updatedAt)}</Text>
        </View>
      </Surface>

      <Surface style={styles.card} elevation={1}>
        <Text style={styles.sectionTitle}>Cambiar estado rápidamente</Text>
        <View style={styles.statusButtons}>
          {REPORT_STATUSES.map((status) => {
            const active = report.status === status;
            const token = statusPalette[status];
            return (
              <Pressable
                key={status}
                testID={`detail-status-btn-${status}`}
                onPress={() => {
                  if (!active && !isMutating) onChangeStatus(report.id, status);
                }}
                disabled={isMutating}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                style={({ pressed }) => [
                  styles.statusBtn,
                  active && {
                    backgroundColor: token.backgroundColor,
                    borderColor: token.borderColor,
                  },
                  pressed && styles.pressed,
                ]}
              >
                <MaterialCommunityIcons
                  name={token.icon as IconName}
                  size={16}
                  color={active ? token.textColor : geoPalette.inkMuted}
                />
                <Text
                  style={[
                    styles.statusBtnText,
                    active && { color: token.textColor, fontWeight: '700' },
                  ]}
                >
                  {REPORT_STATUS_LABELS[status]}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </Surface>

      <Surface style={styles.card} elevation={1}>
        <Text style={styles.sectionTitle}>Ubicación y contexto climático</Text>
        {report.location ? (
          <View style={styles.infoList}>
            <InfoRow
              icon="map-marker-outline"
              label="Dirección"
              value={report.location.address || 'No disponible'}
            />
            <InfoRow
              icon="city-variant-outline"
              label="Comuna / Sector"
              value={report.location.commune || 'No especificada'}
            />
            <InfoRow
              icon="crosshairs-gps"
              label="Coordenadas"
              value={formatCoordinates(report.location.latitude, report.location.longitude)}
            />
            <InfoRow
              icon="radar"
              label="Precisión GPS"
              value={
                report.location.accuracyMeters !== null
                  ? `±${report.location.accuracyMeters} metros`
                  : 'No reportada'
              }
            />
          </View>
        ) : (
          <Text style={styles.metaText}>Este reporte no incluye coordenadas GPS.</Text>
        )}

        {report.weather ? (
          <View style={styles.weatherBox}>
            <MaterialCommunityIcons
              name="weather-partly-cloudy"
              size={22}
              color={geoPalette.brandAccent}
            />
            <View style={styles.weatherTextBlock}>
              <Text style={styles.weatherTitle}>
                {report.weather.conditionLabel} · {report.weather.temperatureC.toFixed(1)}°C
              </Text>
              <Text style={styles.metaText}>
                Viento: {report.weather.windSpeedKmh.toFixed(1)} km/h (Open-Meteo)
              </Text>
            </View>
          </View>
        ) : null}
      </Surface>

      <View style={styles.actions}>
        <Button
          testID="detail-edit-btn"
          mode="contained"
          icon="pencil-outline"
          onPress={() => onEdit(report)}
          disabled={isMutating}
          contentStyle={styles.actionContent}
          style={styles.actionBtn}
        >
          Editar reporte
        </Button>
        <Button
          testID="detail-delete-btn"
          mode="outlined"
          icon="delete-outline"
          textColor={geoPalette.danger}
          onPress={() => onRequestDelete(report)}
          disabled={isMutating}
          contentStyle={styles.actionContent}
          style={[styles.actionBtn, styles.deleteBtn]}
        >
          Eliminar reporte
        </Button>
      </View>
    </ScrollView>
  );
}

function InfoRow({
  icon,
  label,
  value,
}: {
  readonly icon: IconName;
  readonly label: string;
  readonly value: string;
}) {
  return (
    <View style={styles.infoRow}>
      <MaterialCommunityIcons name={icon} size={18} color={geoPalette.brandPrimary} />
      <View style={styles.infoText}>
        <Text style={styles.infoLabel}>{label}</Text>
        <Text style={styles.infoValue}>{value}</Text>
      </View>
    </View>
  );
}
