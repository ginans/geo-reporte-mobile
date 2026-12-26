import React, { useCallback, useEffect, useState } from 'react';
import { Platform, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import {
  ActivityIndicator,
  Provider as PaperProvider,
  Snackbar,
  Text,
} from 'react-native-paper';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AppHeader } from './src/components/navigation/AppHeader';
import { AppTabKey, BottomTabBar } from './src/components/navigation/BottomTabBar';
import { SideMenuDrawer } from './src/components/navigation/SideMenuDrawer';
import { ConfirmDialog } from './src/components/ui/ConfirmDialog';
import { OfflineBanner } from './src/components/ui/OfflineBanner';
import {
  PermissionAlertDialog,
  PermissionDialogKind,
} from './src/components/ui/PermissionAlertDialog';
import { ReportStatus } from './src/core/report/enums/report-status.enum';
import {
  CreateReportInput,
  Report,
  ReportFilters,
  UpdateReportInput,
} from './src/core/report/interfaces/report.interface';
import { useAuthSession } from './src/hooks/useAuthSession';
import { useNetworkMetrics } from './src/hooks/useNetworkMetrics';
import { useNetworkStatus } from './src/hooks/useNetworkStatus';
import { useReports } from './src/hooks/useReports';
import { AuthScreen } from './src/screens/AuthScreen';
import { ReportDetailScreen } from './src/screens/ReportDetailScreen';
import { ReportFormScreen } from './src/screens/ReportFormScreen';
import { ReportsListScreen } from './src/screens/ReportsListScreen';
import { SummaryScreen } from './src/screens/SummaryScreen';
import { appTheme, geoPalette } from './src/theme/app-theme';
import { appStyles as styles } from './src/styles/app.styles';

function GeoReporteApp() {
  const {
    session,
    isRestoring,
    isSubmitting,
    authError,
    dataSourceMode,
    login,
    register,
    logout,
    clearAuthError,
  } = useAuthSession();

  const { isOnline } = useNetworkStatus();
  const { metrics, clearMetrics } = useNetworkMetrics();
  const reportsVm = useReports({ session, isOnline });

  const [activeTab, setActiveTab] = useState<AppTabKey>('reports');
  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);
  const [editingReport, setEditingReport] = useState<Report | null>(null);
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [reportPendingDelete, setReportPendingDelete] = useState<Report | null>(null);
  const [logoutDialogVisible, setLogoutDialogVisible] = useState(false);
  const [permissionDialog, setPermissionDialog] = useState<{
    visible: boolean;
    kind: PermissionDialogKind;
    message: string;
  }>({ visible: false, kind: 'camera', message: '' });
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
  }, []);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const nextHash = selectedReportId ? `#/reporte/${selectedReportId}` : `#/${activeTab}`;
    if (window.location.hash !== nextHash) {
      window.history.replaceState(null, '', nextHash);
    }
  }, [activeTab, selectedReportId]);

  const handleSelectTab = useCallback((tab: AppTabKey) => {
    setSelectedReportId(null);
    if (tab !== 'create') {
      setEditingReport(null);
    }
    setActiveTab(tab);
  }, []);

  const handleSelectReport = useCallback((report: Report) => {
    setSelectedReportId(report.id);
  }, []);

  const handleOpenCreateNew = useCallback(() => {
    setEditingReport(null);
    setSelectedReportId(null);
    setActiveTab('create');
  }, []);

  const handleEditReport = useCallback((report: Report) => {
    setEditingReport(report);
    setSelectedReportId(null);
    setActiveTab('create');
  }, []);

  const handleSubmitCreate = useCallback(
    async (input: CreateReportInput): Promise<boolean> => {
      const outcome = await reportsVm.createReport(input);
      showToast(outcome.message);
      if (outcome.ok) {
        setActiveTab('reports');
      }
      return outcome.ok;
    },
    [reportsVm, showToast],
  );

  const handleSubmitUpdate = useCallback(
    async (id: string, input: UpdateReportInput): Promise<boolean> => {
      const outcome = await reportsVm.updateReport(id, input);
      showToast(outcome.message);
      if (outcome.ok) {
        setEditingReport(null);
        setSelectedReportId(id);
      }
      return outcome.ok;
    },
    [reportsVm, showToast],
  );

  const handleChangeStatus = useCallback(
    async (id: string, status: ReportStatus) => {
      const outcome = await reportsVm.changeStatus(id, status);
      showToast(outcome.message);
    },
    [reportsVm, showToast],
  );

  const handleConfirmDelete = useCallback(async () => {
    if (!reportPendingDelete) return;
    const targetId = reportPendingDelete.id;
    const outcome = await reportsVm.deleteReport(targetId);
    setReportPendingDelete(null);
    showToast(outcome.message);
    if (outcome.ok && selectedReportId === targetId) {
      setSelectedReportId(null);
      setActiveTab('reports');
    }
  }, [reportPendingDelete, reportsVm, selectedReportId, showToast]);

  const handleSyncNow = useCallback(async () => {
    const result = await reportsVm.syncNow();
    showToast(result.message);
  }, [reportsVm, showToast]);

  const handleQuickFilter = useCallback(
    (patch: Partial<ReportFilters>) => {
      reportsVm.updateFilters(patch);
      setSelectedReportId(null);
      setEditingReport(null);
      setActiveTab('reports');
    },
    [reportsVm],
  );

  const handlePermissionBlocked = useCallback((kind: PermissionDialogKind, message: string) => {
    setPermissionDialog({ visible: true, kind, message });
  }, []);

  const handleConfirmLogout = useCallback(async () => {
    setLogoutDialogVisible(false);
    setDrawerVisible(false);
    setSelectedReportId(null);
    setEditingReport(null);
    setActiveTab('reports');
    await logout();
  }, [logout]);

  if (isRestoring) {
    return (
      <View style={styles.loadingScreen}>
        <ActivityIndicator size="large" color={geoPalette.brandPrimary} />
        <Text style={styles.loadingText}>Iniciando GeoReporte...</Text>
      </View>
    );
  }

  if (!session) {
    return (
      <AuthScreen
        dataSourceMode={dataSourceMode}
        isSubmitting={isSubmitting}
        authError={authError}
        onLogin={login}
        onRegister={register}
        onClearError={clearAuthError}
      />
    );
  }

  const selectedReport = selectedReportId ? reportsVm.getReportById(selectedReportId) : null;
  const showingDetail = Boolean(selectedReport);

  const headerTitle = showingDetail
    ? 'Detalle de incidencia'
    : activeTab === 'reports'
      ? 'GeoReporte'
      : activeTab === 'create'
        ? editingReport
          ? 'Editar reporte'
          : 'Nuevo reporte'
        : 'Resumen y métricas';

  const headerSubtitle = showingDetail && selectedReport
    ? `/reporte/${selectedReport.id.slice(0, 12)}`
    : activeTab === 'reports'
      ? `${reportsVm.stats.total} incidencia${reportsVm.stats.total === 1 ? '' : 's'} · ${
          session.user.mode === 'supabase' ? 'Supabase' : 'Local'
        }`
      : undefined;

  return (
    <View style={styles.appShell}>
      <AppHeader
        title={headerTitle}
        subtitle={headerSubtitle}
        canGoBack={showingDetail}
        isOnline={isOnline}
        outboxCount={reportsVm.outboxCount}
        onBack={() => setSelectedReportId(null)}
        onOpenMenu={() => setDrawerVisible(true)}
        onSyncPress={() => void handleSyncNow()}
      />

      <OfflineBanner
        isOnline={isOnline}
        outboxCount={reportsVm.outboxCount}
        isSyncing={reportsVm.isSyncing}
        onSyncNow={() => void handleSyncNow()}
      />

      <View style={styles.contentArea}>
        {showingDetail && selectedReport ? (
          <ReportDetailScreen
            report={selectedReport}
            isMutating={reportsVm.isMutating}
            onChangeStatus={(id, status) => void handleChangeStatus(id, status)}
            onEdit={handleEditReport}
            onRequestDelete={(report) => setReportPendingDelete(report)}
          />
        ) : activeTab === 'reports' ? (
          <ReportsListScreen
            reports={reportsVm.reports}
            total={reportsVm.total}
            filters={reportsVm.filters}
            isInitialLoading={reportsVm.isInitialLoading}
            isRefreshing={reportsVm.isRefreshing}
            isLoadingMore={reportsVm.isLoadingMore}
            error={reportsVm.error}
            onUpdateFilters={reportsVm.updateFilters}
            onResetFilters={reportsVm.resetFilters}
            onRefresh={() => void reportsVm.refresh()}
            onLoadMore={() => void reportsVm.loadMore()}
            onSelectReport={handleSelectReport}
            onCreateNew={handleOpenCreateNew}
          />
        ) : activeTab === 'create' ? (
          <ReportFormScreen
            editingReport={editingReport}
            isMutating={reportsVm.isMutating}
            onSubmitCreate={handleSubmitCreate}
            onSubmitUpdate={handleSubmitUpdate}
            onCancelEdit={() => {
              const backToId = editingReport?.id ?? null;
              setEditingReport(null);
              if (backToId) {
                setSelectedReportId(backToId);
              } else {
                setActiveTab('reports');
              }
            }}
            onPermissionBlocked={handlePermissionBlocked}
            onToast={showToast}
          />
        ) : (
          <SummaryScreen
            reports={reportsVm.allCachedReports}
            stats={reportsVm.stats}
            outboxCount={reportsVm.outboxCount}
            lastSyncAt={reportsVm.lastSyncAt}
            isOnline={isOnline}
            isSyncing={reportsVm.isSyncing}
            metrics={metrics}
            onSyncNow={() => void handleSyncNow()}
            onClearMetrics={clearMetrics}
          />
        )}
      </View>

      {!showingDetail ? (
        <BottomTabBar
          activeTab={activeTab}
          reportsCount={reportsVm.stats.pending}
          onSelectTab={handleSelectTab}
        />
      ) : null}

      <SideMenuDrawer
        visible={drawerVisible}
        user={session.user}
        isOnline={isOnline}
        outboxCount={reportsVm.outboxCount}
        isSyncing={reportsVm.isSyncing}
        lastSyncAt={reportsVm.lastSyncAt}
        metrics={metrics}
        onClose={() => setDrawerVisible(false)}
        onApplyQuickFilter={handleQuickFilter}
        onSyncNow={() => void handleSyncNow()}
        onLogoutPress={() => setLogoutDialogVisible(true)}
      />

      <ConfirmDialog
        visible={Boolean(reportPendingDelete)}
        title="Eliminar reporte"
        message={
          reportPendingDelete
            ? `¿Seguro que deseas eliminar "${reportPendingDelete.title}"? Esta acción no se puede deshacer.`
            : ''
        }
        confirmLabel="Eliminar"
        destructive
        loading={reportsVm.isMutating}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setReportPendingDelete(null)}
      />

      <ConfirmDialog
        visible={logoutDialogVisible}
        title="Cerrar sesión"
        message="Tus reportes pendientes de sincronización permanecerán guardados en la caché local."
        confirmLabel="Salir"
        destructive
        onConfirm={() => void handleConfirmLogout()}
        onCancel={() => setLogoutDialogVisible(false)}
      />

      <PermissionAlertDialog
        visible={permissionDialog.visible}
        kind={permissionDialog.kind}
        message={permissionDialog.message}
        onDismiss={() => setPermissionDialog((prev) => ({ ...prev, visible: false }))}
      />

      <Snackbar
        visible={Boolean(toastMessage)}
        onDismiss={() => setToastMessage(null)}
        duration={3200}
        action={{ label: 'OK', onPress: () => setToastMessage(null) }}
      >
        {toastMessage ?? ''}
      </Snackbar>
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <PaperProvider theme={appTheme}>
        <StatusBar style="dark" />
        <GeoReporteApp />
      </PaperProvider>
    </SafeAreaProvider>
  );
}
