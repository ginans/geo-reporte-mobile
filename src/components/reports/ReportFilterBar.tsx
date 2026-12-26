import { MaterialCommunityIcons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Searchbar, Text } from 'react-native-paper';

import {
  REPORT_CATEGORIES,
  ReportCategory,
} from '../../core/report/enums/report-category.enum';
import {
  REPORT_STATUS_LABELS,
  REPORT_STATUSES,
  ReportStatus,
} from '../../core/report/enums/report-status.enum';
import { ReportFilters } from '../../core/report/interfaces/report.interface';
import { geoPalette } from '../../theme/app-theme';
import { reportFilterBarStyles as styles } from './styles/report-filter-bar.styles';

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>['name'];

interface ReportFilterBarProps {
  readonly filters: ReportFilters;
  readonly totalResults: number;
  readonly onUpdateFilters: (patch: Partial<ReportFilters>) => void;
  readonly onResetFilters: () => void;
}

export function ReportFilterBar({
  filters,
  totalResults,
  onUpdateFilters,
  onResetFilters,
}: ReportFilterBarProps) {
  const hasActiveFilter = Boolean(
    filters.query?.trim() ||
      (filters.status && filters.status !== 'all') ||
      (filters.category && filters.category !== 'all') ||
      filters.onlyPendingSync,
  );

  return (
    <View style={styles.container}>
      <Searchbar
        testID="reports-searchbar"
        placeholder="Buscar por título, calle o comuna..."
        value={filters.query ?? ''}
        onChangeText={(query) => onUpdateFilters({ query })}
        style={styles.searchbar}
        inputStyle={styles.searchInput}
        elevation={0}
      />

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipRow}
      >
        <FilterChip
          label="Todos"
          active={!filters.status || filters.status === 'all'}
          onPress={() => onUpdateFilters({ status: 'all' })}
        />
        {REPORT_STATUSES.map((status) => (
          <FilterChip
            key={status}
            label={REPORT_STATUS_LABELS[status]}
            active={filters.status === status}
            onPress={() => onUpdateFilters({ status: status as ReportStatus })}
          />
        ))}
      </ScrollView>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipRow}
      >
        <FilterChip
          label="Todas las categorías"
          active={!filters.category || filters.category === 'all'}
          onPress={() => onUpdateFilters({ category: 'all' })}
          variant="muted"
        />
        {REPORT_CATEGORIES.map((category) => (
          <FilterChip
            key={category.value}
            label={category.label}
            icon={category.icon as IconName}
            active={filters.category === category.value}
            onPress={() => onUpdateFilters({ category: category.value as ReportCategory })}
            variant="muted"
          />
        ))}
      </ScrollView>

      <View style={styles.summaryRow}>
        <Text style={styles.countText}>
          {totalResults} reporte{totalResults === 1 ? '' : 's'}
          {filters.onlyPendingSync ? ' · solo pendientes de sync' : ''}
        </Text>
        {hasActiveFilter ? (
          <Pressable
            testID="filters-reset-btn"
            onPress={onResetFilters}
            accessibilityRole="button"
            style={styles.resetBtn}
          >
            <MaterialCommunityIcons name="filter-off-outline" size={14} color={geoPalette.brandPrimary} />
            <Text style={styles.resetText}>Limpiar filtros</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

function FilterChip({
  label,
  icon,
  active,
  variant = 'primary',
  onPress,
}: {
  readonly label: string;
  readonly icon?: IconName;
  readonly active: boolean;
  readonly variant?: 'primary' | 'muted';
  readonly onPress: () => void;
}) {
  const activeBg =
    variant === 'primary' ? geoPalette.brandPrimary : geoPalette.brandAccent;
  const textColor = active ? '#FFFFFF' : geoPalette.inkSecondary;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      style={({ pressed }) => [
        styles.chip,
        active && { backgroundColor: activeBg, borderColor: activeBg },
        pressed && styles.chipPressed,
      ]}
    >
      {icon ? <MaterialCommunityIcons name={icon} size={15} color={textColor} /> : null}
      <Text style={[styles.chipText, { color: textColor }, active && styles.chipTextActive]}>
        {label}
      </Text>
    </Pressable>
  );
}
