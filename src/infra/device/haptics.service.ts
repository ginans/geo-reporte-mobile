import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

/**
 * Servicio seguro de retroalimentación táctil (haptics).
 * Se degrada silenciosamente en web o dispositivos sin motor háptico.
 */
export class HapticsService {
  async triggerSuccess(): Promise<void> {
    if (Platform.OS === 'web') return;
    try {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {
      // no-op si el hardware no soporta haptics
    }
  }

  async triggerWarning(): Promise<void> {
    if (Platform.OS === 'web') return;
    try {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    } catch {
      // no-op
    }
  }

  async triggerError(): Promise<void> {
    if (Platform.OS === 'web') return;
    try {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } catch {
      // no-op
    }
  }

  async triggerLightImpact(): Promise<void> {
    if (Platform.OS === 'web') return;
    try {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } catch {
      // no-op
    }
  }
}

export const hapticsService = new HapticsService();
