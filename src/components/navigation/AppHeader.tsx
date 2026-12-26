import { MaterialCommunityIcons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, View } from 'react-native';
import { Text } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { geoPalette, statusPalette } from '../../theme/app-theme';
import { appHeaderStyles as styles } from './styles/app-header.styles';

interface AppHeaderProps {
  readonly title: string;
  readonly subtitle?: string;
  readonly canGoBack?: boolean;
  readonly isOnline: boolean;
  readonly outboxCount: number;
  readonly onBack?: () => void;
  readonly onOpenMenu?: () => void;
  readonly onSyncPress?: () => void;
}

export function AppHeader({
  title,
  subtitle,
  canGoBack = false,
  isOnline,
  outboxCount,
  onBack,
  onOpenMenu,
  onSyncPress,
}: AppHeaderProps) {
  const insets = useSafeAreaInsets();
  const netToken = isOnline ? statusPalette.resolved : statusPalette.offline;

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.bar}>
        {canGoBack ? (
          <Pressable
            testID="header-back-btn"
            onPress={onBack}
            accessibilityRole="button"
            accessibilityLabel="Volver"
            style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
          >
            <MaterialCommunityIcons name="arrow-left" size={24} color={geoPalette.inkPrimary} />
          </Pressable>
        ) : (
          <Pressable
            testID="header-menu-btn"
            onPress={onOpenMenu}
            accessibilityRole="button"
            accessibilityLabel="Abrir menú lateral"
            style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
          >
            <MaterialCommunityIcons name="menu" size={24} color={geoPalette.inkPrimary} />
          </Pressable>
        )}

        <View style={styles.titleBlock}>
          <Text style={styles.title} numberOfLines={1}>
            {title}
          </Text>
          {subtitle ? (
            <Text style={styles.subtitle} numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
        </View>

        <View style={styles.rightRow}>
          {outboxCount > 0 && onSyncPress ? (
            <Pressable
              testID="header-sync-btn"
              onPress={onSyncPress}
              accessibilityRole="button"
              accessibilityLabel={`Sincronizar ${outboxCount} pendientes`}
              style={({ pressed }) => [styles.syncBtn, pressed && styles.pressed]}
            >
              <MaterialCommunityIcons name="cloud-sync-outline" size={18} color={geoPalette.brandPrimary} />
              <Text style={styles.syncCount}>{outboxCount}</Text>
            </Pressable>
          ) : null}

          <View
            testID="header-network-pill"
            style={[
              styles.netPill,
              {
                backgroundColor: netToken.backgroundColor,
                borderColor: netToken.borderColor,
              },
            ]}
          >
            <View style={[styles.netDot, { backgroundColor: netToken.textColor }]} />
            <Text style={[styles.netText, { color: netToken.textColor }]}>
              {isOnline ? 'Online' : 'Offline'}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}
