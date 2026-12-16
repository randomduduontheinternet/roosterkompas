import { queryClient } from '@/data/queryClient';
import { useAppStore } from '@/store/useAppStore';

import {
  discoverApiBase,
  fetchAccount,
  refreshTokens,
  revokeToken,
} from './api';
import { MagisterAuthError } from './errors';
import { decodeIdToken, getTenantFromClaims } from './oauth';
import { clearStoredSession, readStoredSession, saveStoredSession } from './storage';
import type { AuthAccount, AuthSession, AuthTokens, LoginSchool } from './types';
import { useAuthStore } from './useAuthStore';

const EXPIRY_MARGIN_MS = 120_000;

let restorePromise: Promise<void> | null = null;
let refreshPromise: Promise<AuthSession> | null = null;

function toTokens(input: {
  accessToken: string;
  refreshToken: string;
  idToken: string;
  expiresIn?: number;
}): AuthTokens {
  return {
    accessToken: input.accessToken,
    refreshToken: input.refreshToken,
    idToken: input.idToken,
    expiresAt: Date.now() + (input.expiresIn ?? 3600) * 1000,
  };
}

export async function restoreAuthSession(): Promise<void> {
  if (!restorePromise) {
    restorePromise = (async () => {
      try {
        const stored = await readStoredSession();
        if (stored) {
          useAuthStore.getState().setSession(stored);
        } else {
          useAuthStore.getState().clearSession();
        }
      } catch {
        useAuthStore.getState().clearSession();
      }
    })();
  }
  return restorePromise;
}

/**
 * Maakt na een geslaagde code-uitwisseling de volledige sessie: id_token
 * controleren, API-adres ontdekken en het account ophalen.
 */
export async function completeLogin(input: {
  tokens: {
    access_token: string;
    refresh_token?: string | null;
    id_token?: string | null;
    expires_in?: number | null;
  };
  fallbackIdToken?: string;
  expectedNonce: string;
  school: LoginSchool;
}): Promise<AuthSession> {
  const idToken = input.tokens.id_token ?? input.fallbackIdToken;
  if (!idToken) {
    throw new MagisterAuthError(
      'invalid_response',
      'Magister stuurde geen id_token mee.',
    );
  }

  const claims = decodeIdToken(idToken);
  if (claims.nonce && claims.nonce !== input.expectedNonce) {
    throw new MagisterAuthError(
      'nonce_mismatch',
      'De nonce van de inlogpoging klopt niet.',
    );
  }

  if (!input.tokens.access_token) {
    throw new MagisterAuthError(
      'invalid_response',
      'Magister stuurde geen access_token mee.',
    );
  }
  if (!input.tokens.refresh_token) {
    throw new MagisterAuthError(
      'invalid_response',
      'Magister stuurde geen refresh_token mee. Controleer of offline_access is toegestaan.',
    );
  }

  const apiBase = await discoverApiBase(input.tokens.access_token);
  const accountInfo = await fetchAccount(apiBase, input.tokens.access_token);

  const account: AuthAccount = {
    personId: accountInfo.personId,
    name: accountInfo.name,
    className: accountInfo.className,
    schoolName: input.school.name,
    tenant: getTenantFromClaims(claims) ?? input.school.tenant,
    apiBase,
  };

  const session: AuthSession = {
    version: 1,
    tokens: toTokens({
      accessToken: input.tokens.access_token,
      refreshToken: input.tokens.refresh_token,
      idToken,
      expiresIn: input.tokens.expires_in ?? undefined,
    }),
    account,
  };

  await saveStoredSession(session);
  useAuthStore.getState().setSession(session);
  return session;
}

async function performRefresh(session: AuthSession): Promise<AuthSession> {
  const current = useAuthStore.getState().session ?? session;
  const response = await refreshTokens(current.tokens.refreshToken);

  let idToken = current.tokens.idToken;
  let tenant = current.account.tenant;
  if (response.id_token) {
    idToken = response.id_token;
    try {
      tenant = getTenantFromClaims(decodeIdToken(response.id_token)) ?? tenant;
    } catch {
      // Een ontbrekende/afwijkende claim mag de vernieuwing niet blokkeren.
    }
  }

  const next: AuthSession = {
    ...current,
    tokens: toTokens({
      accessToken: response.access_token,
      refreshToken: response.refresh_token ?? current.tokens.refreshToken,
      idToken,
      expiresIn: response.expires_in ?? undefined,
    }),
    account: { ...current.account, tenant },
  };

  await saveStoredSession(next);
  useAuthStore.getState().setSession(next);
  return next;
}

export async function ensureFreshSession(session: AuthSession): Promise<AuthSession> {
  if (session.tokens.expiresAt - EXPIRY_MARGIN_MS > Date.now()) return session;

  if (!refreshPromise) {
    refreshPromise = performRefresh(session)
      .catch(async (error: unknown) => {
        if (
          error instanceof MagisterAuthError &&
          (error.code === 'refresh_rejected' || error.code === 'token_rejected')
        ) {
          await expireSession();
        }
        throw error;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }

  return refreshPromise;
}

/** Wist de lokale sessie; de UI vraagt daarna om opnieuw in te loggen. */
export async function expireSession(): Promise<void> {
  await clearStoredSession().catch(() => undefined);
  useAuthStore.getState().clearSession();
  useAppStore.getState().setLiveError(
    'Je Magister-sessie is verlopen. Log opnieuw in om live-data te gebruiken.',
  );
}

export async function logout(): Promise<void> {
  const session = useAuthStore.getState().session;
  if (session) {
    await revokeToken(session.tokens.refreshToken);
  }
  await clearStoredSession().catch(() => undefined);
  useAuthStore.getState().clearSession();
  useAppStore.getState().setDataSource('demo');
  useAppStore.getState().setLiveError(null);
  await queryClient.cancelQueries({ queryKey: ['school', 'live'] });
  queryClient.removeQueries({ queryKey: ['school', 'live'] });
  queryClient.removeQueries({ queryKey: ['live'] });
}
