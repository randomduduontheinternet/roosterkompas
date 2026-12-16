import { MagisterSchemaError } from '@/auth/errors';
import { atTime, startOfDay } from '@/domain/dates';
import type {
  EloAssignment,
  Grade,
  GradeKind,
  Homework,
  Lesson,
  LessonStatus,
  SchoolSnapshot,
  StudyGuide,
  Subject,
  Test,
} from '@/domain/types';
import { firstPlainText, htmlToPlainTextOrUndefined } from '@/utils/html';

import {
  appointmentSchema,
  assignmentSchema,
  gradeSchema,
  type RawAppointment,
  type RawSubjectRef,
  studyGuideSchema,
  subjectRefSchema,
} from './schemas';

export const LIVE_SUBJECT_PREFIX = 'live-vak-';
export const LIVE_LESSON_PREFIX = 'live-les-';
export const LIVE_HOMEWORK_PREFIX = 'live-hw-';
export const LIVE_TEST_PREFIX = 'live-toets-';
export const LIVE_ASSIGNMENT_PREFIX = 'live-opdracht-';
export const LIVE_STUDYGUIDE_PREFIX = 'live-studiewijzer-';

const SUBJECT_COLORS = [
  '#6366F1',
  '#0EA5E9',
  '#8B5CF6',
  '#10B981',
  '#14B8A6',
  '#F59E0B',
  '#84CC16',
  '#22C55E',
  '#EF4444',
  '#F97316',
  '#06B6D4',
  '#3B82F6',
  '#A855F7',
  '#EC4899',
  '#64748B',
];

const SHORT_NAMES: Record<string, string> = {
  nederlands: 'NL',
  engels: 'EN',
  duits: 'DU',
  frans: 'FA',
  spaans: 'SP',
  wiskunde: 'WI',
  'wiskunde a': 'WA',
  'wiskunde b': 'WB',
  'wiskunde c': 'WC',
  'wiskunde d': 'WD',
  economie: 'EC',
  bedrijfseconomie: 'BEC',
  geschiedenis: 'GS',
  aardrijkskunde: 'AK',
  biologie: 'BI',
  scheikunde: 'SK',
  natuurkunde: 'NA',
  nlt: 'NLT',
  ckv: 'CKV',
  'kunst algemeen': 'KU',
  muziek: 'MU',
  drama: 'DR',
  lichamelijke: 'LO',
  'lichamelijke opvoeding': 'LO',
  lo: 'LO',
  levensbeschouwing: 'LB',
  maatschappijleer: 'MA',
  maatschappijwetenschappen: 'MAW',
  informatica: 'IN',
  filosofie: 'FI',
  grieks: 'GR',
  latijn: 'LA',
};

/** Magister CalendarType: 13 = les, 16 = rooster. */
const LESSON_TYPES = new Set([13, 16]);

export type SubjectSeed = {
  sourceId: string;
  name: string;
  short?: string;
  order?: number;
};

export type MappedAppointments = {
  lessons: Lesson[];
  homework: Homework[];
  tests: Test[];
  skipped: number;
};

export type MappedGrades = {
  grades: Grade[];
  skipped: number;
};

type GradeRecord = {
  item: unknown;
  subjectHint?: RawSubjectRef;
};

function hashString(value: string): number {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) >>> 0;
  }
  return hash;
}

function colorFor(name: string): string {
  return SUBJECT_COLORS[hashString(name) % SUBJECT_COLORS.length] ?? '#64748B';
}

function slug(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function subjectIdentity(
  ref: RawSubjectRef | null | undefined,
): SubjectSeed | null {
  if (!ref) return null;
  const name = (ref.Omschrijving ?? ref.Naam ?? ref.Afkorting ?? '').trim();
  if (!name) return null;
  const sourceId = ref.Id ?? `naam:${slug(name)}`;
  return {
    sourceId,
    name,
    short: ref.Afkorting?.trim() || undefined,
    order: ref.Volgnr ?? undefined,
  };
}

function subjectFromName(
  name: string | null | undefined,
  abbreviation?: string | null,
): SubjectSeed | null {
  const cleaned = name?.trim();
  if (!cleaned) return null;
  return {
    sourceId: `naam:${slug(cleaned)}`,
    name: cleaned,
    short: abbreviation?.trim() || undefined,
  };
}

/**
 * Voegt een vak samen met bestaande vakken en geeft de sleutel terug waaronder
 * het vak uiteindelijk in de snapshot staat. Dat voorkomt dat een cijfer of
 * ELO-opdracht naar een niet-bestaand vak verwijst als hetzelfde vak eerder
 * via een Id of een andere naam binnenkwam.
 */
function mergeSubject(
  seeds: Map<string, SubjectSeed>,
  seed: SubjectSeed | null,
): string | null {
  if (!seed) return null;
  const existing = seeds.get(seed.sourceId);
  if (!existing) {
    const normalized = seed.name.trim().toLowerCase();
    const byName = [...seeds.entries()].find(
      ([, item]) => item.name.trim().toLowerCase() === normalized,
    );
    if (byName) {
      const [key, current] = byName;
      seeds.set(key, {
        ...current,
        short: current.short ?? seed.short,
        order: current.order ?? seed.order,
      });
      return key;
    }
    seeds.set(seed.sourceId, seed);
    return seed.sourceId;
  }
  seeds.set(seed.sourceId, {
    ...existing,
    short: existing.short ?? seed.short,
    order: existing.order ?? seed.order,
  });
  return seed.sourceId;
}

export function liveSubjectId(sourceId: string): string {
  return `${LIVE_SUBJECT_PREFIX}${sourceId}`;
}

export function deriveShortName(name: string): string {
  const normalized = name.trim().toLowerCase();
  if (SHORT_NAMES[normalized]) return SHORT_NAMES[normalized];
  if (normalized.startsWith('lichamelijke')) return 'LO';
  if (normalized.startsWith('wiskunde')) return 'WI';

  const words = name
    .replace(/[^a-zA-Z0-9À-ÿ ]/g, ' ')
    .split(/\s+/)
    .filter((word) => word.length > 1);
  if (words.length >= 2) {
    return words
      .slice(0, 3)
      .map((word) => word[0])
      .join('')
      .toUpperCase();
  }
  return name.replace(/\s+/g, '').slice(0, 3).toUpperCase();
}

export function buildSubjects(seeds: Map<string, SubjectSeed>): Subject[] {
  return [...seeds.values()]
    .sort((a, b) => {
      const orderA = a.order ?? Number.MAX_SAFE_INTEGER;
      const orderB = b.order ?? Number.MAX_SAFE_INTEGER;
      if (orderA !== orderB) return orderA - orderB;
      return a.name.localeCompare(b.name, 'nl');
    })
    .map((seed) => ({
      id: liveSubjectId(seed.sourceId),
      name: seed.name,
      short: seed.short ?? deriveShortName(seed.name),
      color: colorFor(seed.name),
      target: 6.5,
    }));
}

export function parseAppointmentItems(value: unknown): RawAppointment[] {
  let items: unknown[];
  if (Array.isArray(value)) {
    items = value;
  } else if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    const candidate = record.Items ?? record.items;
    if (!Array.isArray(candidate)) {
      throw new MagisterSchemaError('Het roosterantwoord van Magister is onbekend.');
    }
    items = candidate;
  } else {
    throw new MagisterSchemaError('Het roosterantwoord van Magister is onbekend.');
  }

  const parsed: RawAppointment[] = [];
  for (const item of items) {
    const result = appointmentSchema.safeParse(item);
    if (result.success) parsed.push(result.data);
  }
  if (items.length > 0 && parsed.length === 0) {
    throw new MagisterSchemaError('Geen enkele afspraak uit Magister kon worden gelezen.');
  }
  return parsed;
}

function parseDate(value: string | null | undefined): Date | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  const normalized = /^\d{4}-\d{2}-\d{2}$/.test(trimmed)
    ? `${trimmed}T00:00:00`
    : trimmed.replace(/(\.\d{3})\d+/, '$1');
  const date = new Date(normalized);
  return Number.isNaN(date.getTime()) ? null : date;
}

function firstSubject(event: RawAppointment): SubjectSeed | null {
  for (const subject of event.Vakken ?? []) {
    const identity = subjectIdentity(subject);
    if (identity) return identity;
  }
  return null;
}

function lessonStatus(status: number): LessonStatus {
  if (status === 4 || status === 5) return 'cancelled';
  if (status === 3 || status === 9 || status === 10) return 'changed';
  return 'normal';
}

function changeNoteFor(status: number): string | undefined {
  switch (status) {
    case 3:
      return 'Roosterwijziging';
    case 4:
    case 5:
      return 'Les uitgevallen';
    case 9:
      return 'Les verplaatst';
    case 10:
      return 'Gewijzigd en verplaatst';
    default:
      return undefined;
  }
}

function roomFor(event: RawAppointment): string {
  const room = event.Lokalen?.find((item) => item.Naam?.trim())?.Naam?.trim();
  return room || event.Lokatie?.trim() || '—';
}

function teacherFor(event: RawAppointment): string {
  const teacher = event.Docenten?.find((item) => item.Naam?.trim());
  return teacher?.Naam?.trim() || teacher?.Docentcode?.trim() || 'Onbekend';
}

function estimateMinutes(text: string): number {
  const words = text.split(/\s+/).filter(Boolean).length;
  if (words === 0) return 30;
  const estimate = 10 + words * 0.6;
  return Math.min(90, Math.max(15, Math.round(estimate / 5) * 5));
}

function splitTopics(text: string, testId: string): Test['topics'] {
  const cleaned = text
    .replace(/\r/g, '')
    .split(/\n|;/)
    .flatMap((part) => (part.includes(',') ? part.split(',') : [part]))
    .map((part) =>
      part
        .replace(/^[\s•*\-–—]+/, '')
        .replace(/^\d+[.)]\s*/, '')
        .trim(),
    )
    .filter((part) => part.length > 1);

  const unique = [...new Set(cleaned)].slice(0, 8);
  if (unique.length === 0) {
    return [
      {
        id: `${LIVE_TEST_PREFIX}${testId}-stof`,
        label: 'Leerstof doornemen',
      },
    ];
  }
  return unique.map((label, index) => ({
    id: `${LIVE_TEST_PREFIX}${testId}-topic-${index}`,
    label,
  }));
}

function testWeight(infoType: number): number {
  if (infoType === 3) return 3;
  if (infoType === 2) return 2;
  return 1;
}

function testLabel(infoType: number): string {
  switch (infoType) {
    case 2:
      return 'Proefwerk';
    case 3:
      return 'Tentamen';
    case 4:
      return 'Schriftelijke overhoring';
    case 5:
      return 'Mondelinge overhoring';
    default:
      return 'Toets';
  }
}

export function mapAppointments(
  events: RawAppointment[],
  seeds: Map<string, SubjectSeed>,
  now = new Date(),
): MappedAppointments {
  const lessons: Lesson[] = [];
  const homework: Homework[] = [];
  const tests: Test[] = [];
  const seenLessons = new Set<string>();
  const seenHomework = new Set<string>();
  const seenTests = new Set<string>();

  for (const event of events) {
    const subject = firstSubject(event);
    if (!subject) continue;
    const subjectKey = mergeSubject(seeds, subject);
    const subjectId = liveSubjectId(subjectKey ?? subject.sourceId);
    const start = parseDate(event.Start);
    const end = parseDate(event.Einde);
    const infoType = event.InfoType ?? 0;

    if (infoType === 1) {
      if (event.Afgerond) continue;
      const dueBase = end ?? start;
      if (!dueBase) continue;
      const due = event.DuurtHeleDag ? atTime(startOfDay(dueBase), 23, 59) : dueBase;
      const title = firstPlainText(event.Omschrijving) ?? 'Huiswerk';
      const description = firstPlainText(event.Inhoud, event.Aantekening);
      const id = `${LIVE_HOMEWORK_PREFIX}${event.Id}`;
      if (seenHomework.has(id)) continue;
      seenHomework.add(id);
      homework.push({
        id,
        subjectId,
        title,
        description,
        due: due.toISOString(),
        estimatedMinutes: estimateMinutes(`${title} ${description ?? ''}`),
      });
    }

    if (infoType >= 2 && infoType <= 5) {
      const date = start ?? end;
      if (!date) continue;
      const id = `${LIVE_TEST_PREFIX}${event.Id}`;
      if (seenTests.has(id)) continue;
      seenTests.add(id);
      const content = firstPlainText(event.Inhoud, event.Aantekening) ?? '';
      tests.push({
        id,
        subjectId,
        title: firstPlainText(event.Omschrijving) ?? testLabel(infoType),
        date: date.toISOString(),
        weight: testWeight(infoType),
        weightEstimated: true,
        topics: splitTopics(content, event.Id),
      });
    }

    if (!start || !end || event.DuurtHeleDag) continue;
    if (!LESSON_TYPES.has(event.Type ?? 0)) continue;
    if (end.getTime() <= start.getTime()) continue;

    const id = `${LIVE_LESSON_PREFIX}${event.Id}`;
    if (seenLessons.has(id)) continue;
    seenLessons.add(id);
    lessons.push({
      id,
      subjectId,
      start: start.toISOString(),
      end: end.toISOString(),
      room: roomFor(event),
      teacher: teacherFor(event),
      status: lessonStatus(event.Status ?? 0),
      changeNote: changeNoteFor(event.Status ?? 0),
    });
  }

  lessons.sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime());
  homework.sort((a, b) => new Date(a.due).getTime() - new Date(b.due).getTime());
  tests.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  return { lessons, homework, tests, skipped: 0 };
}

function readItems(value: unknown): unknown[] {
  if (Array.isArray(value)) return value;
  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    const items = record.Items ?? record.items;
    if (Array.isArray(items)) return items;
  }
  return [];
}

export type MappedAssignments = {
  assignments: EloAssignment[];
  skipped: number;
};

/** Magister ELO-opdrachten (`/opdrachten`). */
export function mapAssignments(
  value: unknown,
  seeds: Map<string, SubjectSeed>,
  now = new Date(),
): MappedAssignments {
  const assignments: EloAssignment[] = [];
  const seen = new Set<string>();
  let skipped = 0;

  for (const record of readItems(value)) {
    const parsed = assignmentSchema.safeParse(record);
    if (!parsed.success) {
      skipped += 1;
      continue;
    }
    const item = parsed.data;
    const title = firstPlainText(item.Titel);
    if (!title) {
      skipped += 1;
      continue;
    }

    const subject = subjectFromName(item.Vak);
    const subjectKey = mergeSubject(seeds, subject);
    const due = parseDate(item.InleverenVoor);
    const completedAt = parseDate(item.IngeleverdOp);
    const completed =
      item.Afgesloten === true ||
      completedAt != null ||
      Boolean(item.Beoordeling?.trim());

    const id = `${LIVE_ASSIGNMENT_PREFIX}${item.Id}`;
    if (seen.has(id)) continue;
    seen.add(id);

    assignments.push({
      id,
      subjectId: subjectKey ? liveSubjectId(subjectKey) : undefined,
      title,
      description: htmlToPlainTextOrUndefined(item.Omschrijving),
      due: due?.toISOString(),
      completed,
      completedAt: completedAt?.toISOString(),
      source: 'magister',
    });
  }

  assignments.sort((a, b) => {
    if (a.completed !== b.completed) return a.completed ? 1 : -1;
    const dueA = a.due ? new Date(a.due).getTime() : Number.MAX_SAFE_INTEGER;
    const dueB = b.due ? new Date(b.due).getTime() : Number.MAX_SAFE_INTEGER;
    return dueA - dueB || a.title.localeCompare(b.title, 'nl');
  });

  // `now` blijft in de signature voor toekomstige statusberekeningen.
  void now;
  return { assignments, skipped };
}

export function mapStudyGuides(value: unknown): StudyGuide[] {
  const guides: StudyGuide[] = [];
  const seen = new Set<string>();

  for (const record of readItems(value)) {
    const parsed = studyGuideSchema.safeParse(record);
    if (!parsed.success) continue;
    const item = parsed.data;
    if (item.IsZichtbaar === false) continue;

    const title = firstPlainText(item.Titel);
    if (!title) continue;
    const id = `${LIVE_STUDYGUIDE_PREFIX}${item.Id}`;
    if (seen.has(id)) continue;
    seen.add(id);

    const start = parseDate(item.Van);
    const end = parseDate(item.TotEnMet);
    guides.push({
      id,
      title,
      description: htmlToPlainTextOrUndefined(item.Omschrijving),
      start: start?.toISOString(),
      end: end?.toISOString(),
      archived: item.InLeerlingArchief === true,
    });
  }

  guides.sort((a, b) => {
    const startA = a.start ? new Date(a.start).getTime() : 0;
    const startB = b.start ? new Date(b.start).getTime() : 0;
    return startB - startA || a.title.localeCompare(b.title, 'nl');
  });

  return guides;
}

function parseGradeNumber(value: string | number | null | undefined): number | null {
  if (value == null) return null;
  const normalized = String(value).trim().replace(',', '.');
  if (!/^\d+(\.\d+)?$/.test(normalized)) return null;
  const number = Number(normalized);
  if (!Number.isFinite(number) || number < 1 || number > 10) return null;
  return number;
}

function inferGradeKind(description: string, weight: number): GradeKind {
  const text = description.toLowerCase();
  if (text.includes('mondeling')) return 'mondeling';
  if (text.includes('praktis') || /\bpo\b/.test(text)) {
    return 'praktijk';
  }
  if (
    text.includes('proefwerk') ||
    text.includes('tentamen') ||
    text.includes('toets') ||
    text.includes('so ') ||
    text.startsWith('so') ||
    text.includes('schriftelijke')
  ) {
    return 'toets';
  }
  return weight >= 2 ? 'toets' : 'opdracht';
}

function subjectFromGrade(
  item: Record<string, unknown>,
  hint?: RawSubjectRef,
): RawSubjectRef | null {
  const vak = item.Vak;
  if (typeof vak === 'string') {
    const name = vak.trim();
    if (name) return { Naam: name };
  } else if (vak && typeof vak === 'object') {
    const parsed = subjectRefSchema.safeParse(vak);
    if (parsed.success) return parsed.data;
  }

  const name =
    typeof item.VakNaam === 'string' && item.VakNaam.trim()
      ? item.VakNaam
      : undefined;
  const abbreviation =
    typeof item.VakAfkorting === 'string' && item.VakAfkorting.trim()
      ? item.VakAfkorting
      : undefined;
  if (name || abbreviation) {
    return { Naam: name ?? abbreviation, Afkorting: abbreviation };
  }

  return hint ?? null;
}

export function extractGradeRecords(value: unknown): GradeRecord[] {
  if (Array.isArray(value)) {
    return value.map((item) => ({ item }));
  }
  if (!value || typeof value !== 'object') {
    throw new MagisterSchemaError('Het cijferantwoord van Magister is onbekend.');
  }
  const record = value as Record<string, unknown>;
  const direct = record.Items ?? record.items;
  if (Array.isArray(direct)) return direct.map((item) => ({ item }));

  const nested = record.CijferOverzicht;
  if (nested && typeof nested === 'object') {
    const nestedRecords = extractGradeRecords(nested);
    if (nestedRecords.length > 0) return nestedRecords;
  }

  const vakken = record.CijferVakken;
  if (Array.isArray(vakken)) {
    const records: GradeRecord[] = [];
    for (const vak of vakken) {
      if (!vak || typeof vak !== 'object') continue;
      const vakRecord = vak as Record<string, unknown>;
      const cijfers = vakRecord.Cijfers;
      if (!Array.isArray(cijfers)) continue;
      const hintParsed = subjectRefSchema.safeParse(vakRecord.Vak ?? vakRecord);
      const hint = hintParsed.success ? hintParsed.data : undefined;
      for (const cijfer of cijfers) {
        records.push({ item: cijfer, subjectHint: hint });
      }
    }
    return records;
  }

  throw new MagisterSchemaError('Het cijferantwoord van Magister is onbekend.');
}

export function collectMissingGradeColumnIds(value: unknown): string[] {
  const records = extractGradeRecords(value);
  const ids = new Set<string>();
  for (const record of records) {
    const parsed = gradeSchema.safeParse(record.item);
    if (!parsed.success) continue;
    const grade = parsed.data;
    if (grade.Weging != null) continue;
    if (grade.TeltMee === false) continue;
    if (grade.Vrijstelling || grade.VakOntheffing || grade.VakVrijstelling) continue;
    const columnId = grade.CijferKolom?.Id;
    if (columnId) ids.add(String(columnId));
  }
  return [...ids];
}

export function mapGrades(
  value: unknown,
  weights: Record<string, number>,
  seeds: Map<string, SubjectSeed>,
  now = new Date(),
): MappedGrades {
  const records = extractGradeRecords(value);
  const grades: Grade[] = [];
  const seen = new Set<string>();
  let skipped = 0;

  for (const record of records) {
    const parsed = gradeSchema.safeParse(record.item);
    if (!parsed.success) {
      skipped += 1;
      continue;
    }
    const item = parsed.data;
    if (item.Vrijstelling || item.VakOntheffing || item.VakVrijstelling) continue;

    const valueNumber =
      parseGradeNumber(item.CijferStr) ?? parseGradeNumber(item.Waarde);
    if (valueNumber == null) {
      skipped += 1;
      continue;
    }

    const subjectRef = subjectFromGrade(
      record.item as Record<string, unknown>,
      record.subjectHint,
    );
    const identity = subjectIdentity(subjectRef);
    if (!identity) {
      skipped += 1;
      continue;
    }
    const subjectKey = mergeSubject(seeds, identity);

    const columnId = item.CijferKolom?.Id ? String(item.CijferKolom.Id) : undefined;
    const directWeight = item.Weging ?? undefined;
    const fetchedWeight = columnId ? weights[columnId] : undefined;
    const counts = item.TeltMee !== false;
    const weight = counts ? Math.max(0.1, directWeight ?? fetchedWeight ?? 1) : 0;

    const id = item.CijferId ? String(item.CijferId) : `cijfer-${grades.length}`;
    if (seen.has(id)) continue;
    seen.add(id);

    const description =
      firstPlainText(
        item.CijferKolom?.KolomKop,
        item.CijferKolom?.KolomNaam,
        item.CijferKolom?.KolomOmschrijving,
        item.WerkInformatieOmschrijving,
        item.CijferPeriode?.Naam,
      ) ?? 'Cijfer';
    const dateValue =
      item.DatumIngevoerd?.trim() ||
      item.CijferPeriode?.Einde?.trim() ||
      now.toISOString();
    const date = parseDate(dateValue) ?? now;

    grades.push({
      id: `live-cijfer-${id}`,
      subjectId: liveSubjectId(subjectKey ?? identity.sourceId),
      value: valueNumber,
      weight,
      date: date.toISOString(),
      description,
      kind: inferGradeKind(description, weight),
    });
  }

  grades.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  return { grades, skipped };
}

export function buildLiveSnapshot(input: {
  appointments: unknown;
  gradeItems: unknown;
  gradeWeights?: Record<string, number>;
  assignments?: unknown;
  studyGuides?: unknown;
  dataWarnings?: string[];
  now?: Date;
}): SchoolSnapshot {
  const now = input.now ?? new Date();
  const seeds = new Map<string, SubjectSeed>();
  const gradeResult = mapGrades(
    input.gradeItems,
    input.gradeWeights ?? {},
    seeds,
    now,
  );
  const events = parseAppointmentItems(input.appointments);
  const appointmentResult = mapAppointments(events, seeds, now);
  const assignmentResult = mapAssignments(input.assignments, seeds, now);
  const studyGuides = mapStudyGuides(input.studyGuides);

  return {
    subjects: buildSubjects(seeds),
    lessons: appointmentResult.lessons,
    grades: gradeResult.grades,
    homework: appointmentResult.homework,
    tests: appointmentResult.tests,
    assignments: assignmentResult.assignments,
    studyGuides,
    dataWarnings: input.dataWarnings ?? [],
    isDemo: false,
  };
}
