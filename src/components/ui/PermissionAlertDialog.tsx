import { MaterialCommunityIcons } from '@expo/vector-icons';
import React from 'react';
import { Linking, Modal, Platform, Pressable, View } from 'react-native';
import { Button, Surface, Text } from 'react-native-paper';

import { geoPalette } from '../../theme/app-theme';
import { permissionAlertDialogStyles as styles } from './styles/permission-alert-dialog.styles';

export type PermissionDialogKind = 'camera' | 'location';

interface PermissionAlertDialogProps {
  readonly visible: boolean;
  readonly kind: PermissionDialogKind;
  readonly message: string;
  readonly onDismiss: () => void;
}

export function PermissionAlertDialog({
  visible,
  kind,
  message,
  onDismiss,
}: PermissionAlertDialogProps) {
  const isCamera = kind === 'camera';
  const title = isCamera ? 'Permiso de cámara bloqueado' : 'Permiso de ubicación bloqueado';
  const icon = isCamera ? 'camera-off-outline' : 'map-marker-off-outline';

  const handleOpenSettings = () => {
    if (Platform.OS !== 'web') {
      void Linking.openSettings().catch(() => undefined);
    }
    onDismiss();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onDismiss}>
      <Pressable style={styles.backdrop} onPress={onDismiss}>
        <Pressable
          testID="permission-alert-dialog"
          style={styles.cardWrapper}
          onPress={(event) => event.stopPropagation()}
        >
          <Surface style={styles.card} elevation={4}>
            <View style={styles.iconCircle}>
              <MaterialCommunityIcons name={icon} size={26} color={geoPalette.brandPrimary} />
            </View>
            <Text style={styles.title}>{title}</Text>
            <Text style={styles.message}>{message}</Text>
            <View style={styles.actions}>
              <Button
                mode="outlined"
                onPress={onDismiss}
                contentStyle={styles.buttonContent}
                style={styles.button}
              >
                Continuar sin permiso
              </Button>
              {Platform.OS !== 'web' ? (
                <Button
                  mode="contained"
                  onPress={handleOpenSettings}
                  contentStyle={styles.buttonContent}
                  style={styles.button}
                >
                  Abrir Configuración
                </Button>
              ) : null}
            </View>
          </Surface>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
