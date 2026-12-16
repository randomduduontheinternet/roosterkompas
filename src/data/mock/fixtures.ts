import {
  addDays,
  atTime,
  dateAtMinutes,
  dateKey,
  parseTimeToMinutes,
  startOfDay,
  startOfWeek,
} from '@/domain/dates';
import type {
  EloAssignment,
  Grade,
  Homework,
  Lesson,
  ScheduleOverrides,
  SchoolSnapshot,
  StudyGuide,
  Subject,
  Test,
} from '@/domain/types';
import { SUBJECTS } from './subjects';

type TemplateLesson = {
  subjectId: string;
  start: string;
  end: string;
  room: string;
  teacher: string;
};

const WEEK_TEMPLATE: Record<number, TemplateLesson[]> = {
  1: [
    { subjectId: 'ckv', start: '08:20', end: '09:30', room: 'A10', teacher: 'Mevr. Smit' },
    { subjectId: 'nl', start: '09:30', end: '10:40', room: 'B12', teacher: 'Dhr. De Boer' },
    { subjectId: 'ec', start: '11:00', end: '12:10', room: 'B21', teacher: 'Dhr. Jansen' },
    { subjectId: 'fa', start: '12:10', end: '13:20', room: 'B17', teacher: 'Mevr. Dubois' },
    { subjectId: 'bec', start: '13:45', end: '14:55', room: 'B21', teacher: 'Mevr. Van Dijk' },
  ],
  2: [
    { subjectId: 'nl', start: '09:30', end: '10:40', room: 'T3', teacher: 'Dhr. De Boer' },
    { subjectId: 'ckv', start: '11:00', end: '12:10', room: 'A10', teacher: 'Mevr. Smit' },
    { subjectId: 'wa', start: '12:10', end: '13:20', room: 'M27', teacher: 'Dhr. Bakker' },
    { subjectId: 'en', start: '13:45', end: '14:55', room: 'M19', teacher: 'Mevr. Johnson' },
  ],
  3: [
    { subjectId: 'lo', start: '11:00', end: '12:10', room: 'G2', teacher: 'Dhr. Visser' },
    { subjectId: 'en', start: '12:10', end: '13:20', room: 'A9', teacher: 'Mevr. Johnson' },
    { subjectId: 'gs', start: '13:45', end: '14:55', room: 'A15', teacher: 'Dhr. Mulder' },
  ],
  4: [
    { subjectId: 'fa', start: '08:20', end: '09:30', room: 'B17', teacher: 'Mevr. Dubois' },
    { subjectId: 'bec', start: '09:30', end: '10:40', room: 'B21', teacher: 'Mevr. Van Dijk' },
    { subjectId: 'nl', start: '11:00', end: '12:10', room: 'B12', teacher: 'Dhr. De Boer' },
    { subjectId: 'ec', start: '12:10', end: '13:20', room: 'B22', teacher: 'Dhr. Jansen' },
    { subjectId: 'gs', start: '13:45', end: '14:55', room: 'T7', teacher: 'Dhr. Mulder' },
    { subjectId: 'lo', start: '14:55', end: '16:05', room: 'G2', teacher: 'Dhr. Visser' },
  ],
  5: [
    { subjectId: 'en', start: '09:30', end: '10:40', room: 'BEN', teacher: 'Mevr. Johnson' },
    { subjectId: 'ec', start: '11:00', end: '12:10', room: 'B23', teacher: 'Dhr. Jansen' },
    { subjectId: 'wa', start: '12:10', end: '13:20', room: 'M23', teacher: 'Dhr. Bakker' },
    { subjectId: 'fa', start: '13:45', end: '14:55', room: 'B17', teacher: 'Mevr. Dubois' },
  ],
};

function buildLessons(overrides: ScheduleOverrides, now: Date): Lesson[] {
  const monday = startOfWeek(now);
  const lessons: Lesson[] = [];

  for (const weekOffset of [-1, 0, 1]) {
    for (let weekday = 1; weekday <= 5; weekday += 1) {
      const day = addDays(monday, weekOffset * 7 + weekday - 1);
      const template = WEEK_TEMPLATE[weekday] ?? [];
      template.forEach((item, index) => {
        const start = dateAtMinutes(day, parseTimeToMinutes(item.start));
        const end = dateAtMinutes(day, parseTimeToMinutes(item.end));
        lessons.push({
          id: `l-${dateKey(day)}-${index}`,
          subjectId: item.subjectId,
          start: start.toISOString(),
          end: end.toISOString(),
          room: item.room,
          teacher: item.teacher,
          status: 'normal',
        });
      });
    }
  }

  const upcoming = lessons
    .filter(
      (lesson) =>
        new Date(lesson.start).getTime() > now.getTime() &&
        new Date(lesson.start).getTime() < addDays(now, 4).getTime(),
    )
    .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime());

  // Eén zichtbare uitval en één lokaalwijziging, zodat de demo direct leeft.
  if (upcoming.length >= 2) {
    const cancelled = upcoming[1];
    cancelled.status = 'cancelled';
    cancelled.changeNote = 'Docent afwezig';
  }
  if (upcoming.length >= 4) {
    const changed = upcoming[3];
    if (changed.status === 'normal') {
      changed.originalRoom = changed.room;
      changed.room = 'B22';
      changed.status = 'changed';
      changed.changeNote = 'Lokaal gewijzigd';
    }
  }

  const cancelledIds = new Set(overrides.cancelledLessonIds);
  return lessons.map((lesson) => {
    if (cancelledIds.has(lesson.id)) {
      return {
        ...lesson,
        status: 'cancelled',
        changeNote: 'Uitval gemeld',
      };
    }
    const customRoom = overrides.changedRooms[lesson.id];
    if (customRoom && customRoom !== lesson.room && lesson.status !== 'cancelled') {
      return {
        ...lesson,
        originalRoom: lesson.originalRoom ?? lesson.room,
        room: customRoom,
        status: 'changed',
        changeNote: 'Lokaal gewijzigd',
      };
    }
    return lesson;
  });
}

function daysFromNow(now: Date, days: number): Date {
  return addDays(startOfDay(now), days);
}

function buildHomework(now: Date): Homework[] {
  const due = (days: number) => atTime(daysFromNow(now, days), 23, 59).toISOString();

  return [
    {
      id: 'hw-ec-1',
      subjectId: 'ec',
      title: '§ 2.1 Het bbp: opgaven 2.1 t/m 2.4',
      description: 'Lees § 2.1 en maak de opgaven. Nakijken met het antwoordenboek.',
      due: due(0),
      estimatedMinutes: 30,
    },
    {
      id: 'hw-nl-1',
      subjectId: 'nl',
      title: 'Leesvaart H3: tekst 2 en vragen',
      description: 'Markeer signaalwoorden en beantwoord vraag 1 t/m 5.',
      due: due(0),
      estimatedMinutes: 25,
    },
    {
      id: 'hw-wa-1',
      subjectId: 'wa',
      title: '§ 4.3: opgaven 12 t/m 18',
      description: 'Oefen met rekenen met formules. Werk netjes uit.',
      due: due(1),
      estimatedMinutes: 45,
    },
    {
      id: 'hw-en-1',
      subjectId: 'en',
      title: 'Vocabulary unit 4 (blz. 48–49)',
      description: 'Leer de woordjes. Overhoor jezelf daarna.',
      due: due(1),
      estimatedMinutes: 20,
    },
    {
      id: 'hw-du-1',
      subjectId: 'du',
      title: 'Wortschatz Kapitel 3 herhalen',
      due: due(-1),
      estimatedMinutes: 20,
    },
    {
      id: 'hw-gs-1',
      subjectId: 'gs',
      title: '§ 3.2: leerdoelen 1–4',
      description: 'Maak een korte samenvatting in je schrift.',
      due: due(2),
      estimatedMinutes: 40,
    },
    {
      id: 'hw-bec-1',
      subjectId: 'bec',
      title: '§ 3.2: opgaven 3.9 t/m 3.11',
      due: due(3),
      estimatedMinutes: 35,
    },
    {
      id: 'hw-fa-1',
      subjectId: 'fa',
      title: 'Apprendre 5 + luisterfragment',
      description: 'Luister twee keer en noteer de moeilijke woorden.',
      due: due(4),
      estimatedMinutes: 25,
    },
    {
      id: 'hw-bi-1',
      subjectId: 'bi',
      title: '§ 2.4: samenvatting maken',
      due: due(5),
      estimatedMinutes: 30,
    },
    {
      id: 'hw-ak-1',
      subjectId: 'ak',
      title: 'Opdracht 4: klimaatgrafiek',
      description: 'Gebruik de atlas en werk de grafiek af.',
      due: due(6),
      estimatedMinutes: 35,
    },
    {
      id: 'hw-sk-1',
      subjectId: 'sk',
      title: '§ 3.3: opgaven 24 en 25',
      due: due(7),
      estimatedMinutes: 30,
    },
  ];
}

function buildAssignments(now: Date): EloAssignment[] {
  const due = (days: number) => atTime(daysFromNow(now, days), 17, 0).toISOString();

  return [
    {
      id: 'elo-ckv-1',
      subjectId: 'ckv',
      title: 'Werkstuk: kunststroming kiezen',
      description: 'Kies een kunststroming en lever je onderbouwing in via ELO.',
      due: due(3),
      completed: false,
      source: 'demo',
    },
    {
      id: 'elo-nl-1',
      subjectId: 'nl',
      title: 'Boekverslag 2 inleveren',
      description: 'Gebruik de opbouw uit de studiewijzer. Minimaal 600 woorden.',
      due: due(5),
      completed: false,
      source: 'demo',
    },
    {
      id: 'elo-ec-1',
      subjectId: 'ec',
      title: 'Praktische opdracht: eigen budget',
      description: 'Lever je Excel-bestand en conclusie in.',
      due: due(7),
      completed: false,
      source: 'demo',
    },
    {
      id: 'elo-bi-1',
      subjectId: 'bi',
      title: 'Practicumverslag osmose',
      description: 'Verwerk je metingen in een grafiek en trek een conclusie.',
      due: due(2),
      completed: false,
      source: 'demo',
    },
    {
      id: 'elo-en-1',
      subjectId: 'en',
      title: 'Spreekopdracht: my future',
      description: 'Ingeleverd. Je docent heeft feedback gegeven.',
      due: due(-4),
      completed: true,
      completedAt: due(-4),
      source: 'demo',
    },
    {
      id: 'elo-wa-1',
      subjectId: 'wa',
      title: 'Rekentool hoofdstuk 3',
      description: 'Afgerond met een voldoende.',
      due: due(-1),
      completed: true,
      completedAt: due(-1),
      source: 'demo',
    },
  ];
}

function buildStudyGuides(now: Date): StudyGuide[] {
  const day = (days: number) => daysFromNow(now, days).toISOString();

  return [
    {
      id: 'studiewijzer-wa',
      subjectId: 'wa',
      title: 'Wiskunde A · H3 en H4',
      description:
        'Planning per paragraaf, oefenopgaven en een voorbereidingschecklist voor het proefwerk.',
      start: day(-14),
      end: day(10),
    },
    {
      id: 'studiewijzer-nl',
      subjectId: 'nl',
      title: 'Nederlands · Leesvaart H3',
      description:
        'Teksten, signaalwoorden en oefenvragen. Gebruik de checklist in de app.',
      start: day(-7),
      end: day(14),
    },
    {
      id: 'studiewijzer-ec',
      subjectId: 'ec',
      title: 'Economie · Praktische opdracht',
      description: 'Stappenplan, rubric en inleverdeadline voor je budgetopdracht.',
      start: day(-3),
      end: day(9),
    },
    {
      id: 'studiewijzer-oud',
      subjectId: 'gs',
      title: 'Geschiedenis · Tijdvak 4',
      description: 'Afgeronde studiewijzer met bronnen en samenvattingen.',
      start: day(-60),
      end: day(-25),
      archived: true,
    },
  ];
}

function buildTests(now: Date): Test[] {
  const testDate = (days: number, hours: number, minutes = 0) =>
    atTime(daysFromNow(now, days), hours, minutes).toISOString();

  return [
    {
      id: 'toets-wa',
      subjectId: 'wa',
      title: 'Proefwerk H3 + H4',
      date: testDate(3, 8, 20),
      weight: 3,
      topics: [
        { id: 'wa-1', label: '§ 4.1 Lineaire verbanden' },
        { id: 'wa-2', label: '§ 4.2 Exponentiële groei' },
        { id: 'wa-3', label: '§ 4.3 Rekenen met formules' },
        { id: 'wa-4', label: '§ 4.4 Gemengde opgaven' },
        { id: 'wa-5', label: 'Oefentoets maken' },
      ],
    },
    {
      id: 'toets-ec',
      subjectId: 'ec',
      title: 'Proefwerk H2: Het bbp',
      date: testDate(5, 11),
      weight: 2,
      topics: [
        { id: 'ec-1', label: '§ 2.1 Het bbp' },
        { id: 'ec-2', label: '§ 2.2 Inkomen en bestedingen' },
        { id: 'ec-3', label: '§ 2.3 Overheid en economie' },
        { id: 'ec-4', label: 'Oefenopgaven maken' },
      ],
    },
    {
      id: 'toets-nl',
      subjectId: 'nl',
      title: 'Leesvaart H3',
      date: testDate(8, 9, 30),
      weight: 2,
      topics: [
        { id: 'nl-1', label: 'Tekst 1 en 2' },
        { id: 'nl-2', label: 'Signaalwoorden en verbanden' },
        { id: 'nl-3', label: 'Oefentoets maken' },
      ],
    },
    {
      id: 'toets-en',
      subjectId: 'en',
      title: 'Unit 4: vocabulary & grammar',
      date: testDate(10, 13, 45),
      weight: 2,
      topics: [
        { id: 'en-1', label: 'Vocabulary unit 4' },
        { id: 'en-2', label: 'Present perfect' },
        { id: 'en-3', label: 'Listening practice' },
      ],
    },
  ];
}

function buildGrades(now: Date): Grade[] {
  const gradeDate = (days: number) => daysFromNow(now, -days).toISOString();

  return [
    { id: 'g-nl-1', subjectId: 'nl', value: 6.4, weight: 2, date: gradeDate(32), description: 'Boektoets 1', kind: 'toets' },
    { id: 'g-nl-2', subjectId: 'nl', value: 7.1, weight: 3, date: gradeDate(18), description: 'Schrijfopdracht', kind: 'opdracht' },
    { id: 'g-nl-3', subjectId: 'nl', value: 6.8, weight: 2, date: gradeDate(6), description: 'Leesvaart H2', kind: 'toets' },
    { id: 'g-en-1', subjectId: 'en', value: 7.8, weight: 2, date: gradeDate(29), description: 'Luistertoets unit 3', kind: 'toets' },
    { id: 'g-en-2', subjectId: 'en', value: 8.1, weight: 3, date: gradeDate(12), description: 'Spreekopdracht', kind: 'mondeling' },
    { id: 'g-wa-1', subjectId: 'wa', value: 5.4, weight: 3, date: gradeDate(35), description: 'Proefwerk H1', kind: 'toets' },
    { id: 'g-wa-2', subjectId: 'wa', value: 6.2, weight: 2, date: gradeDate(20), description: '§ 2.3 opdracht', kind: 'opdracht' },
    { id: 'g-wa-3', subjectId: 'wa', value: 5.9, weight: 3, date: gradeDate(7), description: 'Proefwerk H2', kind: 'toets' },
    { id: 'g-ec-1', subjectId: 'ec', value: 7.2, weight: 2, date: gradeDate(30), description: 'Proefwerk H1', kind: 'toets' },
    { id: 'g-ec-2', subjectId: 'ec', value: 6.9, weight: 3, date: gradeDate(17), description: 'Praktische opdracht', kind: 'opdracht' },
    { id: 'g-ec-3', subjectId: 'ec', value: 7.5, weight: 2, date: gradeDate(5), description: '§ 1.5 opgaven', kind: 'opdracht' },
    { id: 'g-bec-1', subjectId: 'bec', value: 6.1, weight: 2, date: gradeDate(26), description: 'Proefwerk H2', kind: 'toets' },
    { id: 'g-bec-2', subjectId: 'bec', value: 6.8, weight: 2, date: gradeDate(9), description: '§ 3.1 opdracht', kind: 'opdracht' },
    { id: 'g-gs-1', subjectId: 'gs', value: 7.4, weight: 2, date: gradeDate(28), description: 'Proefwerk tijdvak 5', kind: 'toets' },
    { id: 'g-gs-2', subjectId: 'gs', value: 7.0, weight: 3, date: gradeDate(11), description: 'Bronnenopdracht', kind: 'opdracht' },
    { id: 'g-ak-1', subjectId: 'ak', value: 6.7, weight: 2, date: gradeDate(22), description: 'Topografie en klimaat', kind: 'toets' },
    { id: 'g-bi-1', subjectId: 'bi', value: 6.9, weight: 2, date: gradeDate(24), description: 'Practicum cellen', kind: 'praktijk' },
    { id: 'g-bi-2', subjectId: 'bi', value: 7.3, weight: 2, date: gradeDate(8), description: '§ 2.3 opdracht', kind: 'opdracht' },
    { id: 'g-du-1', subjectId: 'du', value: 7.0, weight: 2, date: gradeDate(19), description: 'Wortschatz Kapitel 2', kind: 'toets' },
    { id: 'g-fa-1', subjectId: 'fa', value: 5.8, weight: 2, date: gradeDate(27), description: 'Luistertoets', kind: 'toets' },
    { id: 'g-fa-2', subjectId: 'fa', value: 6.4, weight: 3, date: gradeDate(13), description: 'Apprendre 3', kind: 'toets' },
    { id: 'g-sk-1', subjectId: 'sk', value: 6.5, weight: 2, date: gradeDate(21), description: 'Practicum zuren', kind: 'praktijk' },
    { id: 'g-na-1', subjectId: 'na', value: 6.2, weight: 2, date: gradeDate(23), description: 'Proefwerk H2', kind: 'toets' },
    { id: 'g-nlt-1', subjectId: 'nlt', value: 7.6, weight: 2, date: gradeDate(15), description: 'Onderzoek waterkwaliteit', kind: 'opdracht' },
    { id: 'g-ckv-1', subjectId: 'ckv', value: 8.0, weight: 1, date: gradeDate(16), description: 'Cultuurverslag', kind: 'opdracht' },
    { id: 'g-lo-1', subjectId: 'lo', value: 7.5, weight: 1, date: gradeDate(14), description: 'Coopertest', kind: 'praktijk' },
  ];
}

export function buildSchoolSnapshot(
  overrides: ScheduleOverrides,
  now = new Date(),
): SchoolSnapshot {
  return {
    subjects: SUBJECTS.map((subject: Subject) => ({ ...subject })),
    lessons: buildLessons(overrides, now),
    grades: buildGrades(now),
    homework: buildHomework(now),
    tests: buildTests(now),
    assignments: buildAssignments(now),
    studyGuides: buildStudyGuides(now),
    dataWarnings: [],
    isDemo: true,
  };
}
