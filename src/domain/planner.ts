import {
  addDays,
  addMinutes,
  ceilToMinutes,
  dateAtMinutes,
  isWeekend,
  minutesSinceMidnight,
  parseTimeToMinutes,
  sameDay,
  startOfDay,
} from './dates';
import type { Homework, Lesson, PlannerSettings } from './types';

export type PlanSuggestion = {
  homeworkId: string;
  start: string;
  end: string;
  minutes: number;
};

export type PlannerResult = {
  suggestions: PlanSuggestion[];
  unscheduledHomeworkIds: string[];
};

export type PlannerInput = PlannerSettings & {
  lessons: Lesson[];
  homework: Homework[];
  now?: Date;
  maxSessionMinutes?: number;
  horizonDays?: number;
  breakStart?: string;
  breakEnd?: string;
};

type Slot = {
  start: Date;
  end: Date;
  cursor: Date;
};

const DEFAULT_BREAK_START = '17:30';
const DEFAULT_BREAK_END = '18:15';

function intervalWithoutBreak(
  startMinutes: number,
  endMinutes: number,
  breakStart: number,
  breakEnd: number,
): Array<[number, number]> {
  if (breakEnd <= startMinutes || breakStart >= endMinutes) {
    return [[startMinutes, endMinutes]];
  }
  const result: Array<[number, number]> = [];
  if (breakStart > startMinutes) {
    result.push([startMinutes, Math.min(breakStart, endMinutes)]);
  }
  if (breakEnd < endMinutes) {
    result.push([Math.max(breakEnd, startMinutes), endMinutes]);
  }
  return result;
}

/**
 * Bouwt een uitlegbaar studieplan: urgente taken eerst, in vrije blokken
 * na de laatste les en binnen het ingestelde studievenster.
 */
export function buildStudyPlan(input: PlannerInput): PlannerResult {
  const now = input.now ?? new Date();
  const maxSession = input.maxSessionMinutes ?? 90;
  const horizon = Math.min(21, Math.max(1, input.horizonDays ?? 14));
  const breakStart = parseTimeToMinutes(input.breakStart ?? DEFAULT_BREAK_START);
  const breakEnd = parseTimeToMinutes(input.breakEnd ?? DEFAULT_BREAK_END);

  let studyStart = parseTimeToMinutes(input.studyStart);
  let studyEnd = parseTimeToMinutes(input.studyEnd);
  if (studyEnd <= studyStart) {
    studyStart = 15 * 60 + 30;
    studyEnd = 20 * 60;
  }

  const tasks = [...input.homework].sort(
    (a, b) =>
      new Date(a.due).getTime() - new Date(b.due).getTime() ||
      b.estimatedMinutes - a.estimatedMinutes,
  );

  if (tasks.length === 0) {
    return { suggestions: [], unscheduledHomeworkIds: [] };
  }

  const slots: Slot[] = [];
  const firstDay = startOfDay(now);

  for (let offset = 0; offset < horizon; offset += 1) {
    const day = addDays(firstDay, offset);
    if (!input.includeWeekend && isWeekend(day)) continue;

    const dayLessons = input.lessons.filter((lesson) =>
      sameDay(new Date(lesson.start), day),
    );
    const lastLessonEnd = dayLessons.reduce(
      (latest, lesson) => Math.max(latest, minutesSinceMidnight(new Date(lesson.end))),
      0,
    );

    let earliest = Math.max(studyStart, lastLessonEnd > 0 ? lastLessonEnd + 10 : 0);
    if (offset === 0) {
      earliest = Math.max(earliest, minutesSinceMidnight(now) + 15);
    }
    earliest = Math.ceil(earliest / 5) * 5;

    if (earliest >= studyEnd) continue;

    for (const [intervalStart, intervalEnd] of intervalWithoutBreak(
      earliest,
      studyEnd,
      breakStart,
      breakEnd,
    )) {
      if (intervalEnd - intervalStart < 15) continue;
      const start = dateAtMinutes(day, intervalStart);
      const end = dateAtMinutes(day, intervalEnd);
      slots.push({ start, end, cursor: start });
    }
  }

  const suggestions: PlanSuggestion[] = [];
  const unscheduledHomeworkIds: string[] = [];

  for (const task of tasks) {
    const minutes = Math.min(120, Math.max(15, task.estimatedMinutes || 30));
    if (minutes > maxSession * 2) {
      unscheduledHomeworkIds.push(task.id);
      continue;
    }
    const due = new Date(task.due);
    let assigned = false;

    for (const slot of slots) {
      if (slot.cursor.getTime() < now.getTime()) {
        slot.cursor = ceilToMinutes(now, 5);
      }
      const end = addMinutes(slot.cursor, minutes);
      if (end.getTime() > slot.end.getTime()) continue;
      if (end.getTime() > due.getTime()) continue;
      if (slot.cursor.getTime() >= due.getTime()) continue;

      suggestions.push({
        homeworkId: task.id,
        start: slot.cursor.toISOString(),
        end: end.toISOString(),
        minutes,
      });
      slot.cursor = addMinutes(end, 5);
      assigned = true;
      break;
    }

    if (!assigned) {
      unscheduledHomeworkIds.push(task.id);
    }
  }

  suggestions.sort(
    (a, b) => new Date(a.start).getTime() - new Date(b.start).getTime(),
  );

  return { suggestions, unscheduledHomeworkIds };
}

/**
 * Kiest een praktisch moment voor één huiswerktaak. Valt de deadline vandaag
 * al (bijna) weg, dan plannen we zo snel mogelijk; anders op de dag van de
 * deadline rond het ingestelde studiemoment.
 */
export function calendarStartForHomework(
  due: string,
  estimatedMinutes: number,
  now = new Date(),
  studyStart = '15:30',
): { start: Date; end: Date } {
  const dueDate = new Date(due);
  const dueDay = startOfDay(dueDate);
  const today = startOfDay(now);
  let start = dateAtMinutes(dueDay, parseTimeToMinutes(studyStart));

  const deadlinePassed =
    dueDay.getTime() < today.getTime() ||
    (sameDay(dueDay, now) && dueDate.getTime() < now.getTime());

  if (deadlinePassed || start.getTime() < now.getTime()) {
    start = ceilToMinutes(addMinutes(now, 30), 15);
    if (start.getHours() >= 22) {
      start = addMinutes(now, 30);
    }
  }

  const minutes = Math.min(120, Math.max(20, estimatedMinutes || 30));
  return { start, end: addMinutes(start, minutes) };
}
