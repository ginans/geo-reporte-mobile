import { useCallback, useEffect, useState } from 'react';

import { NetworkStatusSnapshot } from '../core/device/interfaces/peripheral-result.interface';
import { peripheralsService } from '../infra/device/peripherals.service';

const INITIAL_SNAPSHOT: NetworkStatusSnapshot = {
  isConnected: true,
  isInternetReachable: true,
  networkType: 'UNKNOWN',
  checkedAt: new Date().toISOString(),
};

export function useNetworkStatus() {
  const [snapshot, setSnapshot] = useState<NetworkStatusSnapshot>(INITIAL_SNAPSHOT);

  useEffect(() => {
    return peripheralsService.subscribeNetwork((next) => {
      setSnapshot(next);
    });
  }, []);

  const refreshNetworkStatus = useCallback(async () => {
    const latest = await peripheralsService.getNetworkStatus();
    setSnapshot(latest);
    return latest;
  }, []);

  const isOnline = snapshot.isConnected && snapshot.isInternetReachable;

  return {
    snapshot,
    isOnline,
    networkType: snapshot.networkType,
    refreshNetworkStatus,
  };
}
