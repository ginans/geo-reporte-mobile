import * as Network from 'expo-network';
import { Platform } from 'react-native';

import { NetworkStatusSnapshot } from '../../core/device/interfaces/peripheral-result.interface';

export type NetworkStatusListener = (snapshot: NetworkStatusSnapshot) => void;

function mapNativeNetworkState(state: Network.NetworkState): NetworkStatusSnapshot {
  const isConnected = state.isConnected !== false;
  const isInternetReachable =
    state.isInternetReachable === false ? false : isConnected;

  return {
    isConnected,
    isInternetReachable,
    networkType: String(state.type ?? 'UNKNOWN'),
    checkedAt: new Date().toISOString(),
  };
}

function readWebNetworkState(): NetworkStatusSnapshot {
  const online = typeof navigator !== 'undefined' ? navigator.onLine : true;
  return {
    isConnected: online,
    isInternetReachable: online,
    networkType: online ? 'WEB' : 'NONE',
    checkedAt: new Date().toISOString(),
  };
}

/**
 * Servicio reactivo de conectividad basado en expo-network (nativo)
 * y eventos online/offline del navegador (web).
 */
export class NetworkService {
  async getNetworkStatus(): Promise<NetworkStatusSnapshot> {
    if (Platform.OS === 'web') {
      return readWebNetworkState();
    }
    try {
      const state = await Network.getNetworkStateAsync();
      return mapNativeNetworkState(state);
    } catch {
      return {
        isConnected: true,
        isInternetReachable: true,
        networkType: 'UNKNOWN',
        checkedAt: new Date().toISOString(),
      };
    }
  }

  subscribe(listener: NetworkStatusListener): () => void {
    if (Platform.OS === 'web') {
      if (typeof window === 'undefined') {
        listener(readWebNetworkState());
        return () => undefined;
      }
      const emit = () => listener(readWebNetworkState());
      emit();
      window.addEventListener('online', emit);
      window.addEventListener('offline', emit);
      return () => {
        window.removeEventListener('online', emit);
        window.removeEventListener('offline', emit);
      };
    }

    let active = true;
    void this.getNetworkStatus().then((snapshot) => {
      if (active) listener(snapshot);
    });

    const subscription = Network.addNetworkStateListener((state) => {
      if (active) listener(mapNativeNetworkState(state));
    });

    return () => {
      active = false;
      subscription.remove();
    };
  }
}

export const networkService = new NetworkService();
