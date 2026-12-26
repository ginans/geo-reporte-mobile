import { MaterialCommunityIcons } from '@expo/vector-icons';
import React from 'react';
import { Image, Pressable, View } from 'react-native';
import { Text } from 'react-native-paper';

import { REPORT_CATEGORY_META } from '../../core/report/enums/report-category.enum';
import { SyncState } from '../../core/report/enums/sync-state.enum';
import { Report } from '../../core/report/interfaces/report.interface';
import { formatCoordinates } from '../../infra/device/location.service';
import { geoPalette } from '../../theme/app-theme';
import { reportCardStyles as styles } from './styles/report-card.styles';
import { PriorityBadge, ReportStatusBadge, SyncStateBadge } from '../ui/StatusBadge';

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>['name'];

const SHORT_DATE_FORMATTER = new Intl.DateTimeFormat('es-CL', {
  day: '2-digit',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
});

function formatReportDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return SHORT_DATE_FORMATTER.format(date);
}

interface ReportCardProps {
  readonly report: Report;
  readonly onPress: (report: Report) => void;
}

export const ReportCard = React.memo(function ReportCard({ report, onPress }: ReportCardProps) {
  const photoSource = report.photoUri || report.photoDataUrl;
  const categoryMeta = REPORT_CATEGORY_META[report.category];

  const locationLabel = report.location
    ? report.location.address ||
      report.location.commune ||
      formatCoordinates(report.location.latitude, report.location.longitude)
    : 'Sin ubicación GPS';

  return (
    <Pressable
      testID={`report-card-${report.id}`}
      onPress={() => onPress(report)}
      accessibilityRole="button"
      accessibilityLabel={`Ver detalle de ${report.title}`}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      {photoSource ? (
        <Image source={{ uri: photoSource }} style={styles.thumbnail} resizeMode="cover" />
      ) : (
        <View style={styles.placeholderThumb}>
          <MaterialCommunityIcons
            name={categoryMeta.icon as IconName}
            size={28}
            color={geoPalette.brandPrimary}
          />
          <Text style={styles.thumbLabel} numberOfLines={1}>
            {categoryMeta.label}
          </Text>
        </View>
      )}

      <View style={styles.content}>
        <View style={styles.badgeRow}>
          <ReportStatusBadge status={report.status} />
          <PriorityBadge priority={report.priority} />
          {report.syncState !== SyncState.Synced ? (
            <SyncStateBadge syncState={report.syncState} />
          ) : null}
        </View>

        <Text style={styles.title} numberOfLines={1}>
          {report.title}
        </Text>
        <Text style={styles.description} numberOfLines={2}>
          {report.description}
        </Text>

        <View style={styles.footerRow}>
          <View style={styles.metaChip}>
            <MaterialCommunityIcons
              name={report.location ? 'map-marker-outline' : 'map-marker-off-outline'}
              size={13}
              color={geoPalette.inkMuted}
            />
            <Text style={styles.metaText} numberOfLines={1}>
              {locationLabel}
            </Text>
          </View>

          {report.weather ? (
            <View style={styles.weatherChip}>
              <MaterialCommunityIcons
                name="thermometer"
                size={13}
                color={geoPalette.brandAccent}
              />
              <Text style={styles.weatherText}>{Math.round(report.weather.temperatureC)}°C</Text>
            </View>
          ) : null}

          <Text style={styles.dateText}>{formatReportDate(report.createdAt)}</Text>
        </View>
      </View>
    </Pressable>
  );
});
