export type WritableCalendarLike = {
  id: string;
  allowsModifications: boolean;
  isPrimary?: boolean;
  source?: {
    isLocalAccount?: boolean;
  } | null;
};

/**
 * Kies een agenda die echt beschrijfbaar is; sla alleen-lezen agenda's over.
 * Puur gehouden zodat de keuze los van de native calendar-API testbaar is.
 */
export function selectWritableCalendar<T extends WritableCalendarLike>(
  calendars: readonly T[],
  defaultCalendar?: T | null,
): T | null {
  const writable = calendars.filter((calendar) => calendar.allowsModifications);
  if (writable.length === 0) return null;

  if (
    defaultCalendar?.allowsModifications &&
    writable.some((calendar) => calendar.id === defaultCalendar.id)
  ) {
    return defaultCalendar;
  }

  return (
    writable.find((calendar) => calendar.isPrimary) ??
    writable.find((calendar) => calendar.source?.isLocalAccount) ??
    writable[0] ??
    null
  );
}
