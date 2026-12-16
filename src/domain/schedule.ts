import { startOfDay } from './dates';
import type { Lesson } from './types';

export function lessonSignature(lesson: Lesson): string {
  return [lesson.status, lesson.room, lesson.start, lesson.end].join('|');
}

export function lessonsForDate(lessons: Lesson[], date: Date): Lesson[] {
  const day = startOfDay(date).getTime();
  return lessons
    .filter((lesson) => startOfDay(new Date(lesson.start)).getTime() === day)
    .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime());
}

/** Lessen waarvan het einde nog niet voorbij is. */
export function upcomingLessons(lessons: Lesson[], now = new Date()): Lesson[] {
  return lessons
    .filter((lesson) => new Date(lesson.end).getTime() > now.getTime())
    .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime());
}

export function nextLesson(lessons: Lesson[], now = new Date()): Lesson | null {
  return upcomingLessons(lessons, now)[0] ?? null;
}

export function pickLessonToSimulate(lessons: Lesson[], now = new Date()): Lesson | null {
  const threshold = now.getTime() + 2 * 60_000;
  const candidates = lessons
    .filter(
      (lesson) =>
        lesson.status === 'normal' && new Date(lesson.start).getTime() > threshold,
    )
    .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime());
  return candidates[0] ?? null;
}

export function detectScheduleChanges(
  lessons: Lesson[],
  known: Record<string, string>,
): Lesson[] {
  const hasKnown = Object.keys(known).length > 0;
  if (!hasKnown) return [];
  return lessons.filter((lesson) => {
    const previous = known[lesson.id];
    if (!previous) return false;
    return previous !== lessonSignature(lesson) && lesson.status !== 'normal';
  });
}

export function countChangesToday(lessons: Lesson[], now = new Date()): number {
  return lessonsForDate(lessons, now).filter((lesson) => lesson.status !== 'normal').length;
}
