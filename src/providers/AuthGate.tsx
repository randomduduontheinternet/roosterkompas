import { router, usePathname } from 'expo-router';
import { useEffect } from 'react';

import { restoreAuthSession } from '@/auth/session';
import { useAuthStore } from '@/auth/useAuthStore';
import { useAppStore } from '@/store/useAppStore';

/**
 * Herstelt de opgeslagen Magister-sessie en dwingt een login af zodra de app
 * in live-modus staat zonder geldige sessie.
 */
export function AuthGate() {
  const status = useAuthStore((state) => state.status);
  const dataSource = useAppStore((state) => state.dataSource);
  const pathname = usePathname();

  useEffect(() => {
    restoreAuthSession().catch(() => undefined);
  }, []);

  useEffect(() => {
    if (status !== 'anonymous') return;
    if (dataSource !== 'live') return;
    if (pathname === '/inloggen') return;
    router.push('/inloggen?forced=1');
  }, [status, dataSource, pathname]);

  return null;
}
