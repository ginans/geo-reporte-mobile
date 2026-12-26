import { MaterialCommunityIcons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, View } from 'react-native';
import { ActivityIndicator, Text } from 'react-native-paper';

import { APP_MESSAGES } from '../../constants/messages.constants';
import { statusPalette } from '../../theme/app-theme';
import { offlineBannerStyles as styles } from './styles/offline-banner.styles';

interface OfflineBannerProps {
  readonly isOnline: boolean;
  readonly outboxCount: number;
  readonly isSyncing: boolean;
  readonly onSyncNow: () => void;
}

export function OfflineBanner({
  isOnline,
  outboxCount,
  isSyncing,
  onSyncNow,
}: OfflineBannerProps) {
  if (isOnline && outboxCount === 0) {
    return null;
  }

  if (!isOnline) {
    return (
      <View
        testID="offline-banner"
        style={[
          styles.banner,
          {
            backgroundColor: statusPalette.offline.backgroundColor,
            borderBottomColor: statusPalette.offline.borderColor,
          },
        ]}
      >
        <MaterialCommunityIcons
          name="cloud-off-outline"
          size={18}
          color={statusPalette.offline.textColor}
        />
        <Text
          style={[styles.message, { color: statusPalette.offline.textColor }]}
        >
          {APP_MESSAGES.network.offlineBanner}
          {outboxCount > 0 ? ` (${outboxCount} pendiente${outboxCount === 1 ? '' : 's'})` : ''}
        </Text>
      </View>
    );
  }

  return (
    <View
      testID="pending-sync-banner"
      style={[
        styles.banner,
        {
          backgroundColor: statusPalette.pending.backgroundColor,
          borderBottomColor: statusPalette.pending.borderColor,
        },
      ]}
    >
      <MaterialCommunityIcons
        name="cloud-upload-outline"
        size={18}
        color={statusPalette.pending.textColor}
      />
      <Text style={[styles.message, { color: statusPalette.pending.textColor }]}>
        {outboxCount} cambio{outboxCount === 1 ? '' : 's'} pendiente
        {outboxCount === 1 ? '' : 's'} de sincronización
      </Text>
      <Pressable
        testID="banner-sync-btn"
        onPress={onSyncNow}
        disabled={isSyncing}
        accessibilityRole="button"
        accessibilityLabel="Sincronizar cambios pendientes ahora"
        style={({ pressed }) => [
          styles.syncButton,
          pressed && styles.pressed,
          isSyncing && styles.disabled,
        ]}
      >
        {isSyncing ? (
          <ActivityIndicator size={14} color={statusPalette.pending.textColor} />
        ) : (
          <Text style={[styles.syncButtonText, { color: statusPalette.pending.textColor }]}>
            Sincronizar ahora
          </Text>
        )}
      </Pressable>
    </View>
  );
}
