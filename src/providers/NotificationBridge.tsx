import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { useEffect } from 'react';

const handled = new Set<string>();

function openResponse(response: Notifications.NotificationResponse) {
  const identifier = response.notification.request.identifier;
  if (handled.has(identifier)) return;
  handled.add(identifier);

  const data = response.notification.request.content.data as Record<string, unknown>;
  if (data.type === 'schedule' && typeof data.date === 'string') {
    router.push({ pathname: '/rooster', params: { date: data.date } });
    return;
  }
  if (data.type === 'test' && typeof data.testId === 'string') {
    router.push(`/toets/${data.testId}`);
  }
}

export function NotificationBridge() {
  useEffect(() => {
    const subscription = Notifications.addNotificationResponseReceivedListener(openResponse);

    let last: Notifications.NotificationResponse | null = null;
    try {
      last = Notifications.getLastNotificationResponse();
    } catch {
      last = null;
    }

    if (last) {
      const response = last;
      const timer = setTimeout(() => {
        openResponse(response);
        try {
          Notifications.clearLastNotificationResponse();
        } catch {
          // De response is al opgeruimd.
        }
      }, 450);
      return () => {
        clearTimeout(timer);
        subscription.remove();
      };
    }

    return () => subscription.remove();
  }, []);

  return null;
}
