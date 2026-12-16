import type { SchoolSnapshot } from '@/domain/types';

/** Korte, consistente bronvermelding voor schermfooters. */
export function dataSourceLabel(
  snapshot?: Pick<SchoolSnapshot, 'isDemo' | 'fallbackReason'>,
): string {
  if (!snapshot) return 'Roosterkompas';
  if (snapshot.fallbackReason) return 'Demo-noodweergave';
  return snapshot.isDemo ? 'Demo-data' : 'Live via Magister';
}
