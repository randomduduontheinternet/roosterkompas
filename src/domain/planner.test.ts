import { describe, expect, it } from 'vitest';

import type { Homework, Lesson } from './types';
import { buildStudyPlan } from './planner';

function homework(overrides: Partial<Homework> & Pick<Homework, 'id' | 'due'>): Homework {
  return {
    subjectId: 'wa',
    title: 'Taak',
    estimatedMinutes: 30,
    ...overrides,
  };
}

function lesson(start: Date, end: Date): Lesson {
  return {
    id: `les-${start.getTime()}`,
    subjectId: 'nl',
    start: start.toISOString(),
    end: end.toISOString(),
    room: 'A1',
    teacher: 'Docent',
    status: 'normal',
  };
}

const monday = new Date(2026, 2, 9, 12, 0);

describe('studieplanner', () => {
  it('plant een taak in het studievenster na de laatste les', () => {
    const result = buildStudyPlan({
      lessons: [
        lesson(
          new Date(2026, 2, 9, 13, 0),
          new Date(2026, 2, 9, 14, 30),
        ),
      ],
      homework: [homework({ id: 'hw-1', due: new Date(2026, 2, 10, 23, 59).toISOString() })],
      includeWeekend: false,
      studyStart: '15:30',
      studyEnd: '20:00',
      now: monday,
    });

    expect(result.suggestions).toHaveLength(1);
    const start = new Date(result.suggestions[0].start);
    expect(start.getDay()).toBe(1);
    expect(start.getHours()).toBe(15);
    expect(start.getMinutes()).toBe(30);
    expect(result.suggestions[0].minutes).toBe(30);
  });

  it('plant nooit na de deadline', () => {
    const result = buildStudyPlan({
      lessons: [],
      homework: [
        homework({
          id: 'hw-1',
          due: new Date(2026, 2, 9, 13, 0).toISOString(),
          estimatedMinutes: 30,
        }),
      ],
      includeWeekend: false,
      studyStart: '15:30',
      studyEnd: '20:00',
      now: monday,
    });

    expect(result.suggestions).toHaveLength(0);
    expect(result.unscheduledHomeworkIds).toEqual(['hw-1']);
  });

  it('plant niet in het verleden', () => {
    const result = buildStudyPlan({
      lessons: [],
      homework: [
        homework({
          id: 'hw-1',
          due: new Date(2026, 2, 10, 23, 59).toISOString(),
        }),
      ],
      includeWeekend: false,
      studyStart: '15:30',
      studyEnd: '20:00',
      now: new Date(2026, 2, 9, 19, 0),
    });

    const start = new Date(result.suggestions[0].start);
    expect(start.getTime()).toBeGreaterThanOrEqual(
      new Date(2026, 2, 9, 19, 0).getTime(),
    );
  });

  it('slaat het weekend over als dat is ingesteld', () => {
    const result = buildStudyPlan({
      lessons: [],
      homework: [
        homework({
          id: 'hw-1',
          due: new Date(2026, 2, 11, 23, 59).toISOString(),
        }),
      ],
      includeWeekend: false,
      studyStart: '15:30',
      studyEnd: '20:00',
      now: new Date(2026, 2, 7, 10, 0), // zaterdag
    });

    expect(result.suggestions).toHaveLength(1);
    expect(new Date(result.suggestions[0].start).getDay()).toBe(1);
  });

  it('respecteert de pauze rond etenstijd', () => {
    const result = buildStudyPlan({
      lessons: [],
      homework: [
        homework({
          id: 'hw-1',
          due: new Date(2026, 2, 10, 23, 59).toISOString(),
          estimatedMinutes: 60,
        }),
      ],
      includeWeekend: false,
      studyStart: '17:00',
      studyEnd: '20:00',
      now: monday,
      breakStart: '17:30',
      breakEnd: '18:15',
    });

    expect(result.suggestions).toHaveLength(1);
    const start = new Date(result.suggestions[0].start);
    expect(start.getHours()).toBe(18);
    expect(start.getMinutes()).toBe(15);
  });

  it('plant taken in deadlinevolgorde', () => {
    const result = buildStudyPlan({
      lessons: [],
      homework: [
        homework({
          id: 'later',
          due: new Date(2026, 2, 11, 23, 59).toISOString(),
        }),
        homework({
          id: 'eerst',
          due: new Date(2026, 2, 9, 23, 59).toISOString(),
        }),
      ],
      includeWeekend: false,
      studyStart: '15:30',
      studyEnd: '20:00',
      now: monday,
    });

    expect(result.suggestions.map((item) => item.homeworkId)).toEqual([
      'eerst',
      'later',
    ]);
  });

  it('geeft taken die niet passen terug als niet-ingepland', () => {
    const result = buildStudyPlan({
      lessons: [],
      homework: [
        homework({
          id: 'groot',
          due: new Date(2026, 2, 10, 23, 59).toISOString(),
          estimatedMinutes: 240,
        }),
      ],
      includeWeekend: false,
      studyStart: '19:00',
      studyEnd: '20:00',
      now: monday,
    });

    expect(result.suggestions).toHaveLength(0);
    expect(result.unscheduledHomeworkIds).toEqual(['groot']);
  });
});
