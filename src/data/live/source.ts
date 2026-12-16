import { MagisterApiError } from '@/auth/errors';
import { fetchWithTimeout, readJson } from '@/auth/http';
import { ensureFreshSession } from '@/auth/session';
import type { AuthSession } from '@/auth/types';
import { addDays, dateKey, startOfWeek } from '@/domain/dates';
import type { ScheduleOverrides, SchoolSnapshot } from '@/domain/types';

import {
  buildLiveSnapshot,
  collectMissingGradeColumnIds,
  extractGradeRecords,
} from './mappers';
import {
  gradeExtraInfoSchema,
  schoolyearSchema,
} from './schemas';

type Schoolyear = {
  id: string;
  begin?: Date;
  einde?: Date;
  hoofd: boolean;
};

const gradeWeightCache = new Map<string, number>();

function errorLabel(error: unknown): string {
  if (error instanceof MagisterApiError) return `${error.status}`;
  if (error instanceof Error) return error.name || 'fout';
  return 'onbekende fout';
}

function attemptLabel(path: string): string {
  return path.replace(/\?.*$/, '');
}

async function apiGet(
  session: AuthSession,
  path: string,
): Promise<unknown> {
  const url = path.startsWith('http')
    ? path
    : `${session.account.apiBase}${path.replace(/^\/?api\//, '')}`;

  const response = await fetchWithTimeout(url, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${session.tokens.accessToken}`,
    },
  });

  if (response.status === 401) {
    throw new MagisterApiError(
      response.status,
      'De Magister-sessie is verlopen.',
    );
  }
  if (!response.ok) {
    throw new MagisterApiError(
      response.status,
      response.status === 403
        ? 'Magister weigerde toegang tot dit onderdeel (403).'
        : `Magister gaf status ${response.status}.`,
    );
  }

  return readJson(response);
}

function parseDate(value: string | null | undefined): Date | undefined {
  if (!value) return undefined;
  const normalized =
    value.length === 10
      ? `${value}T00:00:00`
      : value.replace(/(\.\d{3})\d+/, '$1');
  const date = new Date(normalized);
  return Number.isNaN(date.getTime()) ? undefined : date;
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

function pickSchoolyear(value: unknown, now: Date): Schoolyear | null {
  const years: Schoolyear[] = [];
  for (const item of readItems(value)) {
    const parsed = schoolyearSchema.safeParse(item);
    if (!parsed.success) continue;
    years.push({
      id: String(parsed.data.Id),
      begin: parseDate(parsed.data.Begin ?? parsed.data.Start),
      einde: parseDate(parsed.data.Einde),
      hoofd: parsed.data.isHoofdAanmelding === true,
    });
  }
  if (years.length === 0) return null;

  const active = years.filter(
    (year) =>
      year.begin != null &&
      year.einde != null &&
      year.begin.getTime() <= now.getTime() &&
      year.einde.getTime() >= now.getTime(),
  );
  if (active.length > 0) {
    return active.find((year) => year.hoofd) ?? active[0] ?? null;
  }

  return (
    [...years].sort(
      (a, b) =>
        Number(b.hoofd) - Number(a.hoofd) ||
        (b.begin?.getTime() ?? 0) - (a.begin?.getTime() ?? 0),
    )[0] ?? null
  );
}

async function fetchSchoolyearId(
  session: AuthSession,
  personId: string,
  now: Date,
  warnings: string[],
): Promise<string | null> {
  const paths = [
    `leerlingen/${personId}/aanmeldingen`,
    `personen/${personId}/aanmeldingen`,
  ];
  const attempts: string[] = [];

  for (const path of paths) {
    try {
      const value = await apiGet(session, path);
      const year = pickSchoolyear(value, now);
      if (year) return year.id;
      attempts.push(`${attemptLabel(path)} → geen actief schooljaar`);
    } catch (error) {
      if (
        error instanceof MagisterApiError &&
        error.status === 401
      ) {
        throw error;
      }
      attempts.push(`${attemptLabel(path)} → ${errorLabel(error)}`);
    }
  }

  warnings.push(
    `Schooljaar ophalen mislukt (${attempts.join('; ')}). Cijfers worden overgeslagen; rooster en huiswerk blijven werken.`,
  );
  return null;
}

function extractWeight(value: unknown): number | null {
  const records =
    value && typeof value === 'object' && !Array.isArray(value)
      ? Array.isArray((value as Record<string, unknown>).Items)
        ? ((value as Record<string, unknown>).Items as unknown[])
        : [value]
      : Array.isArray(value)
        ? value
        : [];

  for (const record of records) {
    const parsed = gradeExtraInfoSchema.safeParse(record);
    if (!parsed.success) continue;
    const weight = parsed.data.Weging;
    if (weight != null && weight > 0) return weight;
  }
  return null;
}

async function fetchGradeWeights(
  session: AuthSession,
  personId: string,
  schoolyearId: string,
  gradeItems: unknown,
  warnings: string[],
): Promise<Record<string, number>> {
  const columnIds = [...new Set(collectMissingGradeColumnIds(gradeItems))].slice(
    0,
    40,
  );
  const weights: Record<string, number> = {};
  let failed = 0;

  await Promise.all(
    columnIds.map(async (columnId) => {
      const cacheKey = `${session.account.apiBase}|${schoolyearId}|${columnId}`;
      const cached = gradeWeightCache.get(cacheKey);
      if (cached != null) {
        weights[columnId] = cached;
        return;
      }
      try {
        const value = await apiGet(
          session,
          `personen/${personId}/aanmeldingen/${schoolyearId}/cijfers/extracijferkolominfo/${columnId}`,
        );
        const weight = extractWeight(value);
        if (weight != null) {
          gradeWeightCache.set(cacheKey, weight);
          weights[columnId] = weight;
        }
      } catch (error) {
        if (error instanceof MagisterApiError && error.status === 401) {
          throw error;
        }
        // Zonder weging valt de mapper terug op 1; één ontbrekend cijfer mag
        // het hele overzicht niet blokkeren.
        failed += 1;
      }
    }),
  );

  if (failed > 0) {
    warnings.push(
      `Voor ${failed} ${failed === 1 ? 'cijfer' : 'cijfers'} kon de weging niet worden opgehaald. De app rekent daar met weging 1,0.`,
    );
  }

  return weights;
}

async function fetchGradeItems(
  session: AuthSession,
  personId: string,
  schoolyearId: string,
  now: Date,
  warnings: string[],
): Promise<unknown> {
  const query = new URLSearchParams({
    actievePerioden: 'false',
    alleenBerekendeKolommen: 'false',
    alleenPTAKolommen: 'false',
    peildatum: dateKey(now),
  }).toString();

  const candidates = [
    `personen/${personId}/aanmeldingen/${schoolyearId}/cijfers/cijferoverzichtvooraanmelding?${query}`,
    `leerlingen/${personId}/aanmeldingen/${schoolyearId}/cijfers/cijferoverzichtvooraanmelding?${query}`,
    `personen/${personId}/cijfers/laatste?top=100&skip=0`,
  ];

  const attempts: string[] = [];
  let firstResult: unknown = null;
  let firstCount = 0;

  const countGrades = (value: unknown): number => {
    try {
      return extractGradeRecords(value).length;
    } catch {
      return 0;
    }
  };

  for (const [index, path] of candidates.entries()) {
    try {
      const value = await apiGet(session, path);
      const count = countGrades(value);
      if (index === 0 || firstResult == null) {
        firstResult = value;
        firstCount = count;
      }
      if (count > 0) {
        if (index > 0) {
          warnings.push(
            `Cijfers zijn via een alternatieve route opgehaald (${attemptLabel(path)}).`,
          );
        }
        return value;
      }
      attempts.push(`${attemptLabel(path)} → 0 cijfers`);
    } catch (error) {
      if (error instanceof MagisterApiError && error.status === 401) throw error;
      attempts.push(`${attemptLabel(path)} → ${errorLabel(error)}`);
    }
  }

  if (firstResult != null) {
    if (firstCount === 0) {
      warnings.push(
        `Magister gaf geen cijfers terug voor dit schooljaar (${attempts.join('; ')}).`,
      );
    }
    return firstResult;
  }

  warnings.push(
    `Cijfers ophalen mislukt via alle routes (${attempts.join('; ')}). Rooster en huiswerk blijven werken.`,
  );
  return [];
}

async function fetchOptionalJson(
  session: AuthSession,
  paths: string[],
  label: string,
  warnings: string[],
): Promise<unknown> {
  const attempts: string[] = [];

  for (const path of paths) {
    try {
      return await apiGet(session, path);
    } catch (error) {
      if (error instanceof MagisterApiError && error.status === 401) throw error;
      attempts.push(`${attemptLabel(path)} → ${errorLabel(error)}`);
    }
  }

  warnings.push(
    `${label} konden niet worden opgehaald (${attempts.join('; ')}). De rest van je Magister-gegevens blijft beschikbaar.`,
  );
  return [];
}

function fetchAssignments(
  session: AuthSession,
  personId: string,
  now: Date,
  warnings: string[],
): Promise<unknown> {
  const start = dateKey(addDays(now, -120));
  const end = dateKey(addDays(now, 60));
  return fetchOptionalJson(
    session,
    [
      `personen/${personId}/opdrachten?startdatum=${start}&einddatum=${end}&top=100&skip=0`,
    ],
    'ELO-opdrachten',
    warnings,
  );
}

function fetchStudyGuides(
  session: AuthSession,
  personId: string,
  now: Date,
  warnings: string[],
): Promise<unknown> {
  const peildatum = dateKey(now);
  return fetchOptionalJson(
    session,
    [
      `personen/${personId}/studiewijzers?peildatum=${peildatum}`,
      `leerlingen/${personId}/studiewijzers?peildatum=${peildatum}`,
    ],
    'Studiewijzers',
    warnings,
  );
}

export async function fetchLiveSchoolSnapshot(
  session: AuthSession,
  _overrides: ScheduleOverrides,
): Promise<SchoolSnapshot> {
  const fresh = await ensureFreshSession(session);
  const now = new Date();
  const personId = fresh.account.personId;
  const warnings: string[] = [];

  const from = dateKey(addDays(startOfWeek(now), -7));
  const to = dateKey(addDays(startOfWeek(now), 35));

  const appointments = await apiGet(
    fresh,
    `personen/${personId}/afspraken?van=${from}&tot=${to}`,
  );

  const [schoolyearId, assignments, studyGuides] = await Promise.all([
    fetchSchoolyearId(fresh, personId, now, warnings),
    fetchAssignments(fresh, personId, now, warnings),
    fetchStudyGuides(fresh, personId, now, warnings),
  ]);

  let gradeItems: unknown = [];
  if (schoolyearId) {
    gradeItems = await fetchGradeItems(fresh, personId, schoolyearId, now, warnings);
  }

  const gradeWeights = schoolyearId
    ? await fetchGradeWeights(
        fresh,
        personId,
        schoolyearId,
        gradeItems,
        warnings,
      )
    : {};

  return buildLiveSnapshot({
    appointments,
    gradeItems,
    gradeWeights,
    assignments,
    studyGuides,
    dataWarnings: warnings,
    now,
  });
}
