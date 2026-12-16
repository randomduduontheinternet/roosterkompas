import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import { MagisterApiError, MagisterAuthError, describeAuthError } from '@/auth/errors';
import { restoreAuthSession, expireSession } from '@/auth/session';
import { useAuthStore } from '@/auth/useAuthStore';
import type { SchoolSnapshot, Subject } from '@/domain/types';
import { useAppStore } from '@/store/useAppStore';

import { fetchLiveSchoolSnapshot } from './live/source';
import { fetchSchoolSnapshot } from './mock/source';
import { queryClient } from './queryClient';

export function useSchoolData() {
  const overrides = useAppStore((state) => state.scheduleOverrides);
  const dataSource = useAppStore((state) => state.dataSource);
  const session = useAuthStore((state) => state.session);
  const status = useAuthStore((state) => state.status);

  const sourceKey =
    dataSource === 'live'
      ? (['school', 'live', session?.account.personId ?? 'pending'] as const)
      : (['school', 'demo'] as const);

  return useQuery({
    queryKey: [...sourceKey, overrides],
    queryFn: async (): Promise<SchoolSnapshot> => {
      if (dataSource === 'demo') {
        return fetchSchoolSnapshot(overrides);
      }

      await restoreAuthSession();
      const activeSession = useAuthStore.getState().session;
      if (!activeSession) {
        throw new MagisterAuthError(
          'session_expired',
          'Geen geldige Magister-sessie.',
        );
      }

      try {
        const snapshot = await fetchLiveSchoolSnapshot(activeSession, overrides);
        useAppStore.getState().setLiveError(null);
        return snapshot;
      } catch (error) {
        const message = describeAuthError(error);
        useAppStore.getState().setLiveError(message);

        if (
          (error instanceof MagisterAuthError &&
            (error.code === 'refresh_rejected' ||
              error.code === 'session_expired')) ||
          (error instanceof MagisterApiError && error.status === 401)
        ) {
          await expireSession();
          await queryClient.cancelQueries({ queryKey: ['school', 'live'] });
          throw error;
        }

        const cached =
          queryClient.getQueryData<SchoolSnapshot>([...sourceKey, overrides]) ??
          queryClient.getQueryData<SchoolSnapshot>([...sourceKey]);
        if (cached && cached.subjects.length > 0) {
          return { ...cached, fallbackReason: message };
        }

        const demo = await fetchSchoolSnapshot(overrides);
        return {
          ...demo,
          isDemo: true,
          fallbackReason: `${message} Je ziet tijdelijk demo-data.`,
        };
      }
    },
    enabled: dataSource === 'demo' || status === 'authenticated',
    placeholderData: keepPreviousData,
    staleTime: dataSource === 'live' ? 30_000 : 60_000,
    refetchInterval: 120_000,
    refetchOnWindowFocus: true,
    retry: (failureCount, error) => {
      if (
        error instanceof MagisterAuthError ||
        (error instanceof MagisterApiError && error.status === 401)
      ) {
        return false;
      }
      return failureCount < 1;
    },
  });
}

export function useSubjectMap(subjects: Subject[] | undefined) {
  return useMemo(
    () => new Map((subjects ?? []).map((subject) => [subject.id, subject])),
    [subjects],
  );
}
