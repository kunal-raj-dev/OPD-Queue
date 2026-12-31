// TEMPORARY MOCK HOOK — Replace with Member 1's Supabase Realtime hook when feat/backend-sync merges.
// Exact contract: useClinicQueue(clinicId) -> { snapshot, isLoading, error, retry }

import { useCallback, useEffect, useState } from 'react';
import type { QueueSnapshot } from '../types/queue';
import { loadCachedSnapshot, subscribeClinicMock } from '../services/queueService';

export interface UseClinicQueueResult {
  snapshot: QueueSnapshot | null;
  isLoading: boolean;
  error: string | null;
  retry: () => void;
}

export function useClinicQueue(clinicId: string): UseClinicQueueResult {
  const [snapshot, setSnapshot] = useState<QueueSnapshot | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [retryCounter, setRetryCounter] = useState<number>(0);

  const retry = useCallback(() => {
    setError(null);
    setIsLoading(true);
    setRetryCounter((count) => count + 1);
  }, []);

  useEffect(() => {
    let isMounted = true;
    let unsubscribe: (() => void) | null = null;

    try {
      unsubscribe = subscribeClinicMock(clinicId, (nextSnapshot) => {
        if (!isMounted) return;
        setSnapshot(nextSnapshot);
        setIsLoading(false);
        setError(null);
      });
    } catch (err) {
      if (!isMounted) return;
      const message = err instanceof Error ? err.message : 'Unable to load clinic queue.';
      setError(message);
      setIsLoading(false);
    }

    const handleNetworkChange = () => {
      if (!isMounted) return;
      const latest = loadCachedSnapshot(clinicId);
      setSnapshot(latest);
    };

    window.addEventListener('online', handleNetworkChange);
    window.addEventListener('offline', handleNetworkChange);

    return () => {
      isMounted = false;
      unsubscribe?.();
      window.removeEventListener('online', handleNetworkChange);
      window.removeEventListener('offline', handleNetworkChange);
    };
  }, [clinicId, retryCounter]);

  return { snapshot, isLoading, error, retry };
}
