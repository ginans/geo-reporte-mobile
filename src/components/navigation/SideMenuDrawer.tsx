import { MaterialCommunityIcons } from '@expo/vector-icons';
import React from 'react';
import { Modal, Pressable, ScrollView, View } from 'react-native';
import { Button, Divider, Text } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AuthUser } from '../../core/auth/interfaces/auth-session.interface';
import {
  REPORT_CATEGORIES,
  ReportCategory,
} from '../../core/report/enums/report-category.enum';
import { ReportStatus } from '../../core/report/enums/report-status.enum';
import { ReportFilters } from '../../core/report/interfaces/report.interface';
import { NetworkMetricsSnapshot } from '../../infra/debug/network-metrics.service';
import { geoPalette, spacing, statusPalette } from '../../theme/app-theme';
import { sideMenuDrawerStyles as styles } from './styles/side-menu-drawer.styles';

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>['name'];

interface SideMenuDrawerProps {
  readonly visible: boolean;
  readonly user: AuthUser;
  readonly isOnline: boolean;
  readonly outboxCount: number;
  readonly isSyncing: boolean;
  readonly lastSyncAt: string | null;
  readonly metrics: NetworkMetricsSnapshot;
  readonly onClose: () => void;
  readonly onApplyQuickFilter: (patch: Partial<ReportFilters>) => void;
  readonly onSyncNow: () => void;
  readonly onLogoutPress: () => void;
}

function formatSyncTime(iso: string | null): string {
  if (!iso) return 'Sin sincronizaciones aún';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Sin sincronizaciones aún';
  return date.toLocaleString('es-CL', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function SideMenuDrawer({
  visible,
  user,
  isOnline,
  outboxCount,
  isSyncing,
  lastSyncAt,
  metrics,
  onClose,
  onApplyQuickFilter,
  onSyncNow,
  onLogoutPress,
}: SideMenuDrawerProps) {
  const insets = useSafeAreaInsets();
  const isSupabase = user.mode === 'supabase';
  const netToken = isOnline ? statusPalette.resolved : statusPalette.offline;

  const selectFilter = (patch: Partial<ReportFilters>) => {
    onApplyQuickFilter(patch);
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View
          testID="side-menu-drawer"
          style={[
            styles.drawer,
            {
              paddingTop: insets.top + spacing.lg,
              paddingBottom: insets.bottom + spacing.lg,
            },
          ]}
        >
          <View style={styles.headerRow}>
            <View style={styles.brandRow}>
              <View style={styles.brandIcon}>
                <MaterialCommunityIcons name="map-marker-radius" size={20} color="#FFFFFF" />
              </View>
              <Text style={styles.brandTitle}>GeoReporte</Text>
            </View>
            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Cerrar menú"
              style={({ pressed }) => [styles.closeBtn, pressed && styles.pressed]}
            >
              <MaterialCommunityIcons name="close" size={22} color={geoPalette.inkSecondary} />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollBody}>
            <View style={styles.userCard}>
              <Text style={styles.userName}>{user.fullName}</Text>
              <Text style={styles.userEmail} numberOfLines={1}>
                {user.email}
              </Text>
              <View style={styles.modePill}>
                <MaterialCommunityIcons
                  name={isSupabase ? 'database-check-outline' : 'harddisk'}
                  size={13}
                  color={geoPalette.brandPrimary}
                />
                <Text style={styles.modeText}>
                  {isSupabase ? 'Supabase REST' : 'Modo Local'}
                </Text>
              </View>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Conectividad y Sincronización</Text>
              <View style={styles.statusRow}>
                <View
                  style={[
                    styles.netBadge,
                    {
                      backgroundColor: netToken.backgroundColor,
                      borderColor: netToken.borderColor,
                    },
                  ]}
                >
                  <MaterialCommunityIcons
                    name={isOnline ? 'wifi' : 'wifi-off'}
                    size={14}
                    color={netToken.textColor}
                  />
                  <Text style={[styles.netBadgeText, { color: netToken.textColor }]}>
                    {isOnline ? 'En línea' : 'Sin conexión'}
                  </Text>
                </View>
                <Text style={styles.metaText}>Cola: {outboxCount}</Text>
              </View>
              <Text style={styles.metaText}>Última sync: {formatSyncTime(lastSyncAt)}</Text>
              <Button
                testID="drawer-sync-btn"
                mode="outlined"
                icon="cloud-sync-outline"
                onPress={onSyncNow}
                loading={isSyncing}
                disabled={isSyncing || !isOnline}
                contentStyle={styles.actionContent}
                style={styles.actionBtn}
              >
                Sincronizar ahora
              </Button>
            </View>

            <Divider />

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Filtros rápidos</Text>
              <MenuItem
                icon="format-list-bulleted"
                label="Todos los reportes"
                onPress={() =>
                  selectFilter({ status: 'all', category: 'all', onlyPendingSync: false })
                }
              />
              <MenuItem
                icon="clock-outline"
                label="Pendientes"
                onPress={() =>
                  selectFilter({ status: ReportStatus.Pending, onlyPendingSync: false })
                }
              />
              <MenuItem
                icon="magnify-scan"
                label="En revisión"
                onPress={() =>
                  selectFilter({ status: ReportStatus.InReview, onlyPendingSync: false })
                }
              />
              <MenuItem
                icon="check-circle-outline"
                label="Resueltos"
                onPress={() =>
                  selectFilter({ status: ReportStatus.Resolved, onlyPendingSync: false })
                }
              />
              <MenuItem
                icon="cloud-upload-outline"
                label={`Pendientes de sync (${outboxCount})`}
                onPress={() =>
                  selectFilter({ status: 'all', category: 'all', onlyPendingSync: true })
                }
              />
            </View>

            <Divider />

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Categorías</Text>
              {REPORT_CATEGORIES.map((category) => (
                <MenuItem
                  key={category.value}
                  icon={category.icon as IconName}
                  label={category.label}
                  onPress={() =>
                    selectFilter({
                      category: category.value as ReportCategory,
                      onlyPendingSync: false,
                    })
                  }
                />
              ))}
            </View>

            <Divider />

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Telemetría HTTP</Text>
              <View style={styles.metricsGrid}>
                <View style={styles.metricBox}>
                  <Text style={styles.metricValue}>{metrics.totalRequests}</Text>
                  <Text style={styles.metricLabel}>Requests</Text>
                </View>
                <View style={styles.metricBox}>
                  <Text style={styles.metricValue}>{metrics.averageLatencyMs} ms</Text>
                  <Text style={styles.metricLabel}>Latencia</Text>
                </View>
                <View style={styles.metricBox}>
                  <Text style={styles.metricValue}>{metrics.cacheHits}</Text>
                  <Text style={styles.metricLabel}>Cache hits</Text>
                </View>
              </View>
            </View>
          </ScrollView>

          <View style={styles.footer}>
            <Button
              testID="drawer-logout-btn"
              mode="outlined"
              icon="logout"
              textColor={geoPalette.danger}
              onPress={() => {
                onClose();
                onLogoutPress();
              }}
              contentStyle={styles.actionContent}
              style={[styles.actionBtn, styles.logoutBtn]}
            >
              Cerrar sesión
            </Button>
          </View>
        </View>

        <Pressable
          style={styles.backdrop}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Cerrar menú lateral"
        />
      </View>
    </Modal>
  );
}

function MenuItem({
  icon,
  label,
  onPress,
}: {
  readonly icon: IconName;
  readonly label: string;
  readonly onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="menuitem"
      style={({ pressed }) => [styles.menuItem, pressed && styles.pressed]}
    >
      <MaterialCommunityIcons name={icon} size={20} color={geoPalette.inkSecondary} />
      <Text style={styles.menuItemText}>{label}</Text>
    </Pressable>
  );
}
