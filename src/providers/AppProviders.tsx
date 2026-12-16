import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import type { ReactNode } from 'react';

import { asyncStoragePersister, queryClient } from '@/data/queryClient';
import { AppThemeProvider } from '@/theme/theme';

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <AppThemeProvider>
      <PersistQueryClientProvider
        client={queryClient}
        persistOptions={{
          persister: asyncStoragePersister,
          maxAge: 1000 * 60 * 60 * 24,
          buster: 'roosterkompas-v2',
        }}
      >
        {children}
      </PersistQueryClientProvider>
    </AppThemeProvider>
  );
}
