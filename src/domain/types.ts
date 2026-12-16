export type ThemePreference = 'system' | 'light' | 'dark';

/** Modern = vertrouwde tab-balk. Klassiek = blauwe zijbalk met ELO. */
export type InterfaceStyle = 'modern' | 'classic';

export type LessonStatus = 'normal' | 'cancelled' | 'changed';

export type GradeKind = 'toets' | 'opdracht' | 'mondeling' | 'praktijk';

export type Subject = {
  id: string;
  name: string;
  /** Korte naam, gebruikt in agenda-afspraken en badges. */
  short: string;
  color: string;
  /** Standaarddoelcijfer; de gebruiker kan dit per vak aanpassen. */
  target: number;
};

export type Lesson = {
  id: string;
  subjectId: string;
  start: string;
  end: string;
  room: string;
  teacher: string;
  status: LessonStatus;
  /** Alleen bij status 'changed': oorspronkelijk lokaal. */
  originalRoom?: string;
  changeNote?: string;
};

export type Grade = {
  id: string;
  subjectId: string;
  value: number;
  weight: number;
  date: string;
  description: string;
  kind: GradeKind;
};

export type Homework = {
  id: string;
  subjectId: string;
  title: string;
  description?: string;
  due: string;
  estimatedMinutes: number;
};

export type TestTopic = {
  id: string;
  label: string;
};

export type Test = {
  id: string;
  subjectId: string;
  title: string;
  date: string;
  weight: number;
  /** Bij live-data is de weging afgeleid van het toetstype. */
  weightEstimated?: boolean;
  topics: TestTopic[];
};

/** ELO-opdracht uit Magister of een opdracht die als huiswerk is afgeleid. */
export type EloAssignment = {
  id: string;
  subjectId?: string;
  title: string;
  description?: string;
  due?: string;
  completed: boolean;
  completedAt?: string;
  source: 'magister' | 'afspraak' | 'demo';
};

export type StudyGuide = {
  id: string;
  subjectId?: string;
  title: string;
  description?: string;
  start?: string;
  end?: string;
  archived?: boolean;
};

export type SchoolSnapshot = {
  subjects: Subject[];
  lessons: Lesson[];
  grades: Grade[];
  homework: Homework[];
  tests: Test[];
  /** ELO-opdrachten; optioneel voor compatibiliteit met oudere cache. */
  assignments?: EloAssignment[];
  studyGuides?: StudyGuide[];
  /** Nederlandse waarschuwingen over mislukte live-endpoints. */
  dataWarnings?: string[];
  isDemo: boolean;
  /** Alleen gevuld als live-data tijdelijk niet lukte en demo als noodoplossing dient. */
  fallbackReason?: string;
};

export type DataSource = 'demo' | 'live';

export type ScheduleOverrides = {
  cancelledLessonIds: string[];
  changedRooms: Record<string, string>;
};

export type PlannedEvent = {
  eventId: string;
  calendarId: string;
  start: string;
  end: string;
};

export type PlannerSettings = {
  includeWeekend: boolean;
  studyStart: string;
  studyEnd: string;
};
