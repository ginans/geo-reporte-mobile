import React, { useCallback } from 'react';
import { FlatList, RefreshControl, View } from 'react-native';
import { ActivityIndicator, FAB } from 'react-native-paper';

import { ReportCard } from '../components/reports/ReportCard';
import { ReportFilterBar } from '../components/reports/ReportFilterBar';
import { EmptyStateView } from '../components/ui/EmptyStateView';
import { ReportListSkeleton } from '../components/ui/ReportListSkeleton';
import { APP_MESSAGES } from '../constants/messages.constants';
import { Report, ReportFilters } from '../core/report/interfaces/report.interface';
import { geoPalette } from '../theme/app-theme';
import { reportsListScreenStyles as styles } from './styles/reports-list-screen.styles';

interface ReportsListScreenProps {
  readonly reports: readonly Report[];
  readonly total: number;
  readonly filters: ReportFilters;
  readonly isInitialLoading: boolean;
  readonly isRefreshing: boolean;
  readonly isLoadingMore: boolean;
  readonly error: string | null;
  readonly onUpdateFilters: (patch: Partial<ReportFilters>) => void;
  readonly onResetFilters: () => void;
  readonly onRefresh: () => void;
  readonly onLoadMore: () => void;
  readonly onSelectReport: (report: Report) => void;
  readonly onCreateNew: () => void;
}

export function ReportsListScreen({
  reports,
  total,
  filters,
  isInitialLoading,
  isRefreshing,
  isLoadingMore,
  error,
  onUpdateFilters,
  onResetFilters,
  onRefresh,
  onLoadMore,
  onSelectReport,
  onCreateNew,
}: ReportsListScreenProps) {
  const hasFilters = Boolean(
    filters.query?.trim() ||
      (filters.status && filters.status !== 'all') ||
      (filters.category && filters.category !== 'all') ||
      filters.onlyPendingSync,
  );

  const keyExtractor = useCallback((item: Report) => item.id, []);

  const renderItem = useCallback(
    ({ item }: { item: Report }) => <ReportCard report={item} onPress={onSelectReport} />,
    [onSelectReport],
  );

  const renderEmpty = () => {
    if (isInitialLoading) {
      return <ReportListSkeleton />;
    }
    if (error) {
      return (
        <EmptyStateView
          testID="reports-error-state"
          icon="cloud-alert-outline"
          title={APP_MESSAGES.empty.errorTitle}
          subtitle={error}
          tone="error"
          actionLabel="Reintentar"
          actionTestID="reports-retry-btn"
          onAction={onRefresh}
        />
      );
    }
    if (hasFilters) {
      return (
        <EmptyStateView
          testID="reports-no-results-state"
          icon="magnify-close"
          title={APP_MESSAGES.empty.noResultsTitle}
          subtitle={APP_MESSAGES.empty.noResultsSubtitle}
          actionLabel="Limpiar filtros"
          actionTestID="reports-clear-filters-btn"
          onAction={onResetFilters}
        />
      );
    }
    return (
      <EmptyStateView
        testID="reports-empty-state"
        icon="clipboard-plus-outline"
        title={APP_MESSAGES.empty.noReportsTitle}
        subtitle={APP_MESSAGES.empty.noReportsSubtitle}
        actionLabel="Crear primer reporte"
        actionTestID="reports-create-first-btn"
        onAction={onCreateNew}
      />
    );
  };

  return (
    <View style={styles.root}>
      <FlatList
        data={isInitialLoading && reports.length === 0 ? [] : reports}
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        ListHeaderComponent={
          <ReportFilterBar
            filters={filters}
            totalResults={total}
            onUpdateFilters={onUpdateFilters}
            onResetFilters={onResetFilters}
          />
        }
        ListEmptyComponent={renderEmpty}
        ListFooterComponent={
          isLoadingMore ? (
            <View style={styles.footerLoader}>
              <ActivityIndicator size="small" color={geoPalette.brandPrimary} />
            </View>
          ) : (
            <View style={styles.footerSpacer} />
          )
        }
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        contentContainerStyle={styles.listContent}
        initialNumToRender={8}
        maxToRenderPerBatch={8}
        windowSize={7}
        onEndReachedThreshold={0.4}
        onEndReached={onLoadMore}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={onRefresh}
            colors={[geoPalette.brandPrimary]}
            tintColor={geoPalette.brandPrimary}
          />
        }
      />

      <FAB
        testID="fab-new-report"
        icon="plus"
        label="Nuevo"
        accessibilityLabel="Crear nuevo reporte"
        onPress={onCreateNew}
        style={styles.fab}
        color="#FFFFFF"
      />
    </View>
  );
}
