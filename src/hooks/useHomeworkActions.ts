import * as Haptics from 'expo-haptics';
import { useCallback, useState } from 'react';
import { Alert, Linking } from 'react-native';

import { formatDateLong, formatTime } from '@/domain/dates';
import { calendarStartForHomework } from '@/domain/planner';
import type { Homework, Subject } from '@/domain/types';
import {
  CalendarPermissionError,
  CalendarUnavailableError,
  createHomeworkEvent,
  deleteCalendarEvent,
} from '@/services/calendar';
import { useAppStore } from '@/store/useAppStore';

export function useHomeworkActions() {
  const planned = useAppStore((state) => state.plannedHomework);
  const studyStart = useAppStore((state) => state.studyStart);
  const setPlanned = useAppStore((state) => state.setPlannedHomework);
  const removePlanned = useAppStore((state) => state.removePlannedHomework);
  const toggleHomework = useAppStore((state) => state.toggleHomework);
  const [busyId, setBusyId] = useState<string | null>(null);

  const toggleDone = useCallback(
    (homeworkId: string) => {
      Haptics.selectionAsync().catch(() => undefined);
      toggleHomework(homeworkId);
    },
    [toggleHomework],
  );

  const handleAgenda = useCallback(
    async (homework: Homework, subject: Subject) => {
      if (busyId) return;
      const existing = planned[homework.id];

      if (existing) {
        Alert.alert(
          'Uit agenda verwijderen?',
          `${subject.name} · ${homework.title}`,
          [
            { text: 'Annuleer', style: 'cancel' },
            {
              text: 'Verwijder',
              style: 'destructive',
              onPress: async () => {
                setBusyId(homework.id);
                try {
                  await deleteCalendarEvent(existing.eventId);
                } catch {
                  // De afspraak is misschien al handmatig verwijderd.
                } finally {
                  removePlanned(homework.id);
                  setBusyId(null);
                  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
                    () => undefined,
                  );
                }
              },
            },
          ],
        );
        return;
      }

      setBusyId(homework.id);
      try {
        const { start, end } = calendarStartForHomework(
          homework.due,
          homework.estimatedMinutes,
          new Date(),
          studyStart,
        );
        const event = await createHomeworkEvent({ homework, subject, start, end });
        setPlanned(homework.id, {
          ...event,
          start: start.toISOString(),
          end: end.toISOString(),
        });
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
          () => undefined,
        );
        Alert.alert(
          'In je agenda gezet',
          `${formatDateLong(start)} · ${formatTime(start)}–${formatTime(end)}\n\nJe krijgt een herinnering een dag en een uur van tevoren.`,
        );
      } catch (error) {
        if (error instanceof CalendarPermissionError) {
          Alert.alert(
            'Agenda-toegang nodig',
            'Geef Roosterkompas toegang tot je agenda om huiswerk in te plannen.',
            [
              { text: 'Niet nu', style: 'cancel' },
              { text: 'Open instellingen', onPress: () => Linking.openSettings() },
            ],
          );
        } else if (error instanceof CalendarUnavailableError) {
          Alert.alert(
            'Geen schrijfbare agenda',
            error.message,
            [
              { text: 'Sluit', style: 'cancel' },
              { text: 'Open instellingen', onPress: () => Linking.openSettings() },
            ],
          );
        } else {
          Alert.alert(
            'Agenda',
            'De afspraak kon niet worden toegevoegd. Controleer je agenda-toegang en probeer het opnieuw.',
          );
        }
      } finally {
        setBusyId(null);
      }
    },
    [busyId, planned, removePlanned, setPlanned, studyStart],
  );

  return { planned, busyId, toggleDone, handleAgenda };
}
