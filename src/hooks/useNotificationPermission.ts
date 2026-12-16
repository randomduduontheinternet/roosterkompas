import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import {
  getNotificationPermission,
  requestNotificationPermission,
} from '@/services/notifications';

export function useNotificationPermission() {
  const [granted, setGranted] = useState<boolean | null>(null);

  const refresh = useCallback(async () => {
    try {
      const value = await getNotificationPermission();
      setGranted(value);
      return value;
    } catch {
      setGranted(false);
      return false;
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      refresh().catch(() => undefined);
    }, [refresh]),
  );

  const request = useCallback(async () => {
    try {
      const value = await requestNotificationPermission();
      setGranted(value);
      return value;
    } catch {
      setGranted(false);
      return false;
    }
  }, []);

  return { granted, request, refresh };
}
