import React from 'react';
import { Modal, Pressable, View } from 'react-native';
import { Button, Surface, Text } from 'react-native-paper';

import { geoPalette } from '../../theme/app-theme';
import { confirmDialogStyles as styles } from './styles/confirm-dialog.styles';

interface ConfirmDialogProps {
  readonly visible: boolean;
  readonly title: string;
  readonly message: string;
  readonly confirmLabel?: string;
  readonly cancelLabel?: string;
  readonly destructive?: boolean;
  readonly loading?: boolean;
  readonly onConfirm: () => void;
  readonly onCancel: () => void;
}

export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  destructive = false,
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={loading ? undefined : onCancel}
    >
      <Pressable
        style={styles.backdrop}
        onPress={loading ? undefined : onCancel}
        accessibilityRole="button"
        accessibilityLabel="Cerrar diálogo"
      >
        <Pressable
          testID="confirm-dialog"
          style={styles.cardWrapper}
          onPress={(event) => event.stopPropagation()}
        >
          <Surface style={styles.card} elevation={4}>
            <Text style={styles.title}>{title}</Text>
            <Text style={styles.message}>{message}</Text>
            <View style={styles.actions}>
              <Button
                testID="confirm-dialog-cancel"
                mode="outlined"
                onPress={onCancel}
                disabled={loading}
                contentStyle={styles.buttonContent}
                style={styles.button}
              >
                {cancelLabel}
              </Button>
              <Button
                testID="confirm-dialog-accept"
                mode="contained"
                onPress={onConfirm}
                loading={loading}
                disabled={loading}
                buttonColor={destructive ? geoPalette.danger : geoPalette.brandPrimary}
                textColor="#FFFFFF"
                contentStyle={styles.buttonContent}
                style={styles.button}
              >
                {confirmLabel}
              </Button>
            </View>
          </Surface>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
