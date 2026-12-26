import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import { AuthSession } from '../../core/auth/interfaces/auth-session.interface';

const SESSION_KEY = 'georeporte_auth_session_v1';

async function canUseSecureStore(): Promise<boolean> {
  if (Platform.OS === 'web') {
    return false;
  }
  try {
    return await SecureStore.isAvailableAsync();
  } catch {
    return false;
  }
}

export class SessionStorageService {
  async loadSession(): Promise<AuthSession | null> {
    const raw = await this.readRaw();
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw) as AuthSession;
      if (!parsed || typeof parsed.accessToken !== 'string' || !parsed.user?.id) {
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  }

  async saveSession(session: AuthSession): Promise<void> {
    const serialized = JSON.stringify(session);
    if (await canUseSecureStore()) {
      try {
        await SecureStore.setItemAsync(SESSION_KEY, serialized);
        return;
      } catch {
        // fallback a AsyncStorage si el almacén seguro del entorno no está disponible
      }
    }
    await AsyncStorage.setItem(SESSION_KEY, serialized);
  }

  async clearSession(): Promise<void> {
    if (await canUseSecureStore()) {
      try {
        await SecureStore.deleteItemAsync(SESSION_KEY);
      } catch {
        // continuar limpiando respaldo en AsyncStorage
      }
    }
    await AsyncStorage.removeItem(SESSION_KEY);
  }

  private async readRaw(): Promise<string | null> {
    if (await canUseSecureStore()) {
      try {
        const value = await SecureStore.getItemAsync(SESSION_KEY);
        if (value) return value;
      } catch {
        // fallback a AsyncStorage
      }
    }
    return AsyncStorage.getItem(SESSION_KEY);
  }
}

export const sessionStorageService = new SessionStorageService();
