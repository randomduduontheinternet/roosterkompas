import * as Calendar from 'expo-calendar/legacy';
import { Platform } from 'react-native';

import type { Homework, Subject } from '@/domain/types';
import { htmlToPlainTextOrUndefined } from '@/utils/html';

import { selectWritableCalendar } from './calendarSelection';

export { selectWritableCalendar } from './calendarSelection';

/**
 * De klassieke expo-calendar API wordt door Expo Go ondersteund. De nieuwe
 * `ExpoCalendar.createEvent`-API is in Expo Go een stub die direct throwt;
 * daarom gebruiken we bewust `expo-calendar/legacy`.
 */
export class CalendarPermissionError extends Error {
  constructor() {
    super(
      Platform.OS === 'android'
        ? 'Geen toegang tot de agenda. Sta Roosterkompas toe je agenda te gebruiken via Instellingen › Apps › Roosterkompas › Machtigingen.'
        : 'Geen toegang tot de agenda. Sta Roosterkompas toe je agenda te gebruiken via de iPhone-instellingen.',
    );
    this.name = 'CalendarPermissionError';
  }
}

export class CalendarUnavailableError extends Error {
  constructor() {
    super(
      Platform.OS === 'android'
        ? 'Geen schrijfbare agenda gevonden. Open de Agenda-app, bijvoorbeeld Google Agenda, en zorg dat minimaal één agenda is aangevinkt.'
        : 'Geen schrijfbare agenda gevonden. Open de Agenda-app en zet een agenda aan, bijvoorbeeld iCloud of Op mijn iPhone.',
    );
    this.name = 'CalendarUnavailableError';
  }
}

export async function ensureCalendarPermission(): Promise<boolean> {
  const current = await Calendar.getCalendarPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  const requested = await Calendar.requestCalendarPermissionsAsync();
  return requested.granted;
}

/** Haal een beschrijfbare agenda op, inclusief permissiecheck. */
async function getWritableCalendar(): Promise<Calendar.Calendar> {
  const granted = await ensureCalendarPermission();
  if (!granted) throw new CalendarPermissionError();

  let defaultCalendar: Calendar.Calendar | null = null;
  if (Platform.OS === 'ios') {
    try {
      defaultCalendar = await Calendar.getDefaultCalendarAsync();
    } catch {
      // Niet elke iOS-installatie heeft een standaardagenda. We vallen terug
      // op de volledige lijst en kiezen daar een beschrijfbare agenda uit.
    }
  }

  const calendars = await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT);
  const writable = selectWritableCalendar(calendars, defaultCalendar);
  if (!writable) throw new CalendarUnavailableError();
  return writable;
}

export type CreatedEvent = {
  eventId: string;
  calendarId: string;
};

export async function createHomeworkEvent(input: {
  homework: Homework;
  subject: Subject;
  start: Date;
  end: Date;
}): Promise<CreatedEvent> {
  const { homework, subject, start, end } = input;
  const calendar = await getWritableCalendar();

  const eventId = await Calendar.createEventAsync(calendar.id, {
    title: `${subject.short} · ${homework.title}`,
    startDate: start,
    endDate: end,
    notes: [
      subject.name,
      htmlToPlainTextOrUndefined(homework.description),
      'Gepland met Roosterkompas.',
    ]
      .filter(Boolean)
      .join('\n\n'),
    alarms: [{ relativeOffset: -60 }, { relativeOffset: -1440 }],
  });

  return { eventId, calendarId: calendar.id };
}

export async function deleteCalendarEvent(eventId: string): Promise<void> {
  await Calendar.deleteEventAsync(eventId);
}
