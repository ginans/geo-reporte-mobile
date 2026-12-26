import { useCallback, useEffect, useState } from 'react';

import {
  networkMetricsService,
  NetworkMetricsSnapshot,
} from '../infra/debug/network-metrics.service';

export function useNetworkMetrics() {
  const [metrics, setMetrics] = useState<NetworkMetricsSnapshot>(() =>
    networkMetricsService.getSnapshot(),
  );

  useEffect(() => {
    return networkMetricsService.subscribe((snapshot) => {
      setMetrics(snapshot);
    });
  }, []);

  const clearMetrics = useCallback(() => {
    networkMetricsService.clear();
  }, []);

  return {
    metrics,
    clearMetrics,
  };
}
