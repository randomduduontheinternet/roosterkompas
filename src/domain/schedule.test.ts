import { describe, expect, it } from 'vitest';

import { lessonsForDate, detectScheduleChanges, lessonSignature, nextLesson } from './schedule';
import type { Lesson } from './types';

function lesson(overrides: Partial<Lesson> = {}): Lesson {
  return {
    id: 'les-1',
    subjectId: 'wa',
    start: new Date(2026, 2, 9, 8, 20).toISOString(),
    end: new Date(2026, 2, 9, 9, 30).toISOString(),
    room: 'A1',
    teacher: 'Dhr. Bakker',
    status: 'normal',
    ...overrides,
  };
}

describe('roosterhulpjes', () => {
  it('selecteert de lessen van één dag op tijd', () => {
    const items = [
      lesson({ id: 'a', start: new Date(2026, 2, 9, 9, 0).toISOString() }),
      lesson({ id: 'b', start: new Date(2026, 2, 9, 8, 0).toISOString() }),
      lesson({ id: 'c', start: new Date(2026, 2, 10, 8, 0).toISOString() }),
    ];
    const result = lessonsForDate(items, new Date(2026, 2, 9, 12, 0));
    expect(result.map((item) => item.id)).toEqual(['b', 'a']);
  });

  it('vindt de eerstvolgende les die nog niet voorbij is', () => {
    const items = [
      lesson({ id: 'oud', end: new Date(2026, 2, 9, 9, 30).toISOString() }),
      lesson({ id: 'nu', end: new Date(2026, 2, 9, 11, 0).toISOString() }),
    ];
    expect(nextLesson(items, new Date(2026, 2, 9, 10, 0))?.id).toBe('nu');
  });
});

describe('uitvaldetectie', () => {
  it('meldt niets bij de eerste lading', () => {
    expect(detectScheduleChanges([lesson()], {})).toEqual([]);
  });

  it('detecteert een nieuwe uitval', () => {
    const previous = lesson();
    const cancelled = lesson({ status: 'cancelled', changeNote: 'Docent afwezig' });
    const known = { [previous.id]: lessonSignature(previous) };
    const changes = detectScheduleChanges([cancelled], known);
    expect(changes).toHaveLength(1);
    expect(changes[0].status).toBe('cancelled');
  });

  it('detecteert een lokaalwijziging', () => {
    const previous = lesson();
    const changed = lesson({
      status: 'changed',
      room: 'B22',
      originalRoom: 'A1',
    });
    const known = { [previous.id]: lessonSignature(previous) };
    expect(detectScheduleChanges([changed], known)).toHaveLength(1);
  });

  it('meldt geen gewone les als die ongewijzigd is', () => {
    const previous = lesson();
    const known = { [previous.id]: lessonSignature(previous) };
    expect(detectScheduleChanges([lesson()], known)).toHaveLength(0);
  });
});
