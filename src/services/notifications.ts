import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { dateKey, formatDateLong, formatTime } from '@/domain/dates';
import type { Lesson, Subject, Test } from '@/domain/types';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

const CHANNEL_ID = 'roosterwijzigingen';

export async function configureNotifications(): Promise<void> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Roosterwijzigingen',
      description: 'Meldingen over uitval en gewijzigde lessen',
      importance: Notifications.AndroidImportance.HIGH,
      sound: 'default',
      vibrationPattern: [0, 250, 250, 250],
      enableVibrate: true,
      showBadge: true,
      lightColor: '#4F46E5',
    });
  }
}

function permissionIsGranted(
  permission: Notifications.NotificationPermissionsStatus,
): boolean {
  return (
    permission.granted ||
    permission.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL
  );
}

export async function getNotificationPermission(): Promise<boolean> {
  const permission = await Notifications.getPermissionsAsync();
  return permissionIsGranted(permission);
}

export async function requestNotificationPermission(): Promise<boolean> {
  await configureNotifications();
  const current = await Notifications.getPermissionsAsync();
  if (permissionIsGranted(current)) return true;
  if (!current.canAskAgain) return false;

  const requested = await Notifications.requestPermissionsAsync({
    ios: {
      allowAlert: true,
      allowBadge: false,
      allowSound: true,
    },
  });
  return permissionIsGranted(requested);
}

function notificationBody(lesson: Lesson): string {
  const day = formatDateLong(lesson.start);
  const time = `${formatTime(lesson.start)}–${formatTime(lesson.end)}`;
  if (lesson.status === 'cancelled') {
    return `${day} · ${time} · ${lesson.room} valt uit.`;
  }
  const roomChange = lesson.originalRoom
    ? `Lokaal ${lesson.room} (was ${lesson.originalRoom}).`
    : `Lokaal ${lesson.room}.`;
  return `${day} · ${time} · ${roomChange}`;
}

export async function sendScheduleNotification(
  lesson: Lesson,
  subject: Subject,
): Promise<string> {
  return Notifications.scheduleNotificationAsync({
    content: {
      title:
        lesson.status === 'cancelled'
          ? `Lesuitval: ${subject.name}`
          : `Roosterwijziging: ${subject.name}`,
      body: notificationBody(lesson),
      sound: 'default',
      data: {
        type: 'schedule',
        date: dateKey(new Date(lesson.start)),
      },
    },
    // Op Android hoort een directe melding bij ons eigen kanaal; anders valt
    // hij terug op het standaardkanaal zonder onze hoge importantie.
    trigger: Platform.OS === 'android' ? { channelId: CHANNEL_ID } : null,
  });
}

export async function sendTestNotification(): Promise<string> {
  return Notifications.scheduleNotificationAsync({
    content: {
      title: 'Testmelding · Roosterkompas',
      body: 'Meldingen werken. Je krijgt nu een seintje bij uitval of wijzigingen.',
      sound: 'default',
    },
    trigger: Platform.OS === 'android' ? { channelId: CHANNEL_ID } : null,
  });
}

export class ReminderTooLateError extends Error {
  constructor() {
    super('Deze toets is al begonnen of de herinneringstijd is verstreken.');
    this.name = 'ReminderTooLateError';
  }
}

export async function scheduleTestReminder(
  test: Test,
  subject: Subject,
): Promise<string> {
  const testDate = new Date(test.date);
  const reminder = new Date(testDate);
  reminder.setDate(reminder.getDate() - 1);
  reminder.setHours(17, 0, 0, 0);

  if (reminder.getTime() <= Date.now()) {
    const morning = new Date(testDate);
    morning.setHours(7, 30, 0, 0);
    if (morning.getTime() <= Date.now()) {
      throw new ReminderTooLateError();
    }
    reminder.setTime(morning.getTime());
  }

  return Notifications.scheduleNotificationAsync({
    content: {
      title: `Toets: ${subject.name}`,
      body: `Toets: ${test.title} · ${formatDateLong(testDate)} om ${formatTime(testDate)}. Check je checklist.`,
      sound: 'default',
      data: {
        type: 'test',
        testId: test.id,
      },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: reminder,
      channelId: Platform.OS === 'android' ? CHANNEL_ID : undefined,
    },
  });
}

export async function cancelNotification(notificationId: string): Promise<void> {
  try {
    await Notifications.cancelScheduledNotificationAsync(notificationId);
  } catch {
    // De melding kan al afgegaan of opgeruimd zijn; dat is geen probleem.
  }
}
