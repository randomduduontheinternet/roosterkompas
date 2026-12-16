import type { ScheduleOverrides, SchoolSnapshot } from '@/domain/types';
import { buildSchoolSnapshot } from './fixtures';

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Demo-bron. De live-bron (`fetchLiveSchoolSnapshot`) heeft dezelfde
 * interface; de UI hoeft geen onderscheid te maken.
 */
export async function fetchSchoolSnapshot(
  overrides: ScheduleOverrides,
): Promise<SchoolSnapshot> {
  await wait(160 + Math.random() * 160);
  return buildSchoolSnapshot(overrides, new Date());
}
