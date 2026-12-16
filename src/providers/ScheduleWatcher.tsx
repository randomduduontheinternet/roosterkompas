import { useEffect, useRef, useState } from 'react';

import { useSchoolData } from '@/data/queries';
import {
  detectScheduleChanges,
  lessonSignature,
} from '@/domain/schedule';
import {
  configureNotifications,
  getNotificationPermission,
  sendScheduleNotification,
} from '@/services/notifications';
import { useAppStore } from '@/store/useAppStore';

/**
 * Vergelijkt elk rooster met de vorige stand en stuurt één lokale melding per
 * nieuwe uitval of wijziging. De eerste lading wordt stil opgeslagen.
 */
export function ScheduleWatcher() {
  const { data } = useSchoolData();
  const [hydrated, setHydrated] = useState(() => useAppStore.persist.hasHydrated());
  const notified = useRef<Set<string>>(new Set());

  useEffect(() => {
    configureNotifications().catch(() => undefined);
  }, []);

  useEffect(() => {
    if (hydrated) return;
    setHydrated(useAppStore.persist.hasHydrated());
    const unsubscribe = useAppStore.persist.onFinishHydration(() => setHydrated(true));
    return unsubscribe;
  }, [hydrated]);

  useEffect(() => {
    if (!data || !hydrated) return;

    const known = useAppStore.getState().knownStatuses;
    const nextKnown = Object.fromEntries(
      data.lessons.map((lesson) => [lesson.id, lessonSignature(lesson)]),
    );
    const subjects = new Map(data.subjects.map((subject) => [subject.id, subject]));

    if (Object.keys(known).length === 0) {
      useAppStore.getState().setKnownStatuses(nextKnown);
      return;
    }

    const changes = detectScheduleChanges(data.lessons, known).filter((lesson) => {
      const key = `${lesson.id}|${lessonSignature(lesson)}`;
      if (notified.current.has(key)) return false;
      notified.current.add(key);
      return true;
    });

    if (changes.length > 0) {
      getNotificationPermission()
        .then((granted) => {
          if (!granted) return;
          for (const lesson of changes) {
            const subject = subjects.get(lesson.subjectId);
            if (subject) {
              sendScheduleNotification(lesson, subject).catch(() => undefined);
            }
          }
        })
        .catch(() => undefined);
    }

    const changed =
      Object.keys(nextKnown).length !== Object.keys(known).length ||
      Object.entries(nextKnown).some(([id, signature]) => known[id] !== signature);
    if (changed) {
      useAppStore.getState().setKnownStatuses(nextKnown);
    }
  }, [data, hydrated]);

  return null;
}
