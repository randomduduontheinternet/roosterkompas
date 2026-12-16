import { accountSchema, type RawAccount } from '@/data/live/schemas';

import { MagisterAuthError } from './errors';
import { fetchWithTimeout, formBody, readJson } from './http';
import {
  MAGISTER_AUTHORITY,
  MAGISTER_CLIENT_ID,
  MAGISTER_HOST_META,
  MAGISTER_REDIRECT_URI,
  MAGISTER_REVOCATION_ENDPOINT,
  MAGISTER_TOKEN_ENDPOINT,
  parseHostMeta,
  parseTenantSearch,
  parseTokenResponse,
} from './oauth';
import type { SchoolSearchResult, TokenResponse } from './types';

type AccountInfo = {
  personId: string;
  name: string;
  className?: string;
  schoolName?: string;
};

export async function searchSchools(
  query: string,
): Promise<SchoolSearchResult[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  const url = `${MAGISTER_AUTHORITY}/challenges/tenant/search?key=${encodeURIComponent(
    trimmed,
  )}&sessionId=null`;
  const response = await fetchWithTimeout(url, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
      'x-client-id': MAGISTER_CLIENT_ID,
    },
  });

  if (!response.ok) {
    throw new MagisterAuthError(
      response.status >= 500 ? 'api_unavailable' : 'invalid_response',
      'De schoolzoeker is niet beschikbaar.',
      response.status,
    );
  }

  return parseTenantSearch(await readJson(response));
}

export async function exchangeCode(
  code: string,
  codeVerifier: string,
): Promise<TokenResponse> {
  const response = await fetchWithTimeout(MAGISTER_TOKEN_ENDPOINT, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: formBody({
      grant_type: 'authorization_code',
      code,
      redirect_uri: MAGISTER_REDIRECT_URI,
      client_id: MAGISTER_CLIENT_ID,
      code_verifier: codeVerifier,
    }),
  });

  if (!response.ok) {
    throw new MagisterAuthError(
      'token_rejected',
      'Magister weigerde de autorisatiecode.',
      response.status,
    );
  }

  return parseTokenResponse(await readJson(response));
}

export async function refreshTokens(refreshToken: string): Promise<TokenResponse> {
  const response = await fetchWithTimeout(MAGISTER_TOKEN_ENDPOINT, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: formBody({
      grant_type: 'refresh_token',
      refresh_token: refreshToken,
      client_id: MAGISTER_CLIENT_ID,
    }),
  });

  if (!response.ok) {
    throw new MagisterAuthError(
      'refresh_rejected',
      'Magister weigerde de sessie te vernieuwen.',
      response.status,
    );
  }

  const parsed = parseTokenResponse(await readJson(response));
  return {
    ...parsed,
    // Magister roteert refresh-tokens. Als er geen nieuwe meekwam, blijft de
    // oude geldig tot hij alsnog wordt vervangen.
    refresh_token: parsed.refresh_token ?? refreshToken,
  };
}

export async function discoverApiBase(accessToken: string): Promise<string> {
  const response = await fetchWithTimeout(MAGISTER_HOST_META, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!response.ok) {
    throw new MagisterAuthError(
      'api_unavailable',
      'Het Magister-API-adres is niet bereikbaar.',
      response.status,
    );
  }

  return parseHostMeta(await readJson(response));
}

function joinName(parts: (string | null | undefined)[]): string {
  return parts
    .map((part) => part?.trim())
    .filter((part): part is string => Boolean(part))
    .join(' ');
}

export async function fetchAccount(
  apiBase: string,
  accessToken: string,
): Promise<AccountInfo> {
  const response = await fetchWithTimeout(`${apiBase}account?noCache=0`, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (response.status === 401 || response.status === 403) {
    throw new MagisterAuthError(
      'refresh_rejected',
      'De Magister-sessie is verlopen.',
      response.status,
    );
  }
  if (!response.ok) {
    throw new MagisterAuthError(
      'account_unavailable',
      'Het Magister-account kon niet worden geladen.',
      response.status,
    );
  }

  const parsed = accountSchema.safeParse(await readJson(response));
  if (!parsed.success) {
    throw new MagisterAuthError(
      'invalid_response',
      'Het Magister-account had een onbekende vorm.',
    );
  }

  const account: RawAccount = parsed.data;
  const name =
    joinName([
      account.Persoon.Roepnaam,
      account.Persoon.Tussenvoegsel,
      account.Persoon.Achternaam,
    ]) || joinName([account.Persoon.OfficieleVoornamen]) || 'Leerling';

  const groups = (account.Groep ?? [])
    .map((group) => group.Naam?.trim())
    .filter((group): group is string => Boolean(group));

  return {
    personId: String(account.Persoon.Id),
    name,
    className: groups.slice(0, 2).join(' · ') || undefined,
  };
}

/** Intrekken mag mislukken; de lokale sessie wordt sowieso gewist. */
export async function revokeToken(token: string): Promise<void> {
  try {
    await fetchWithTimeout(
      MAGISTER_REVOCATION_ENDPOINT,
      {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: formBody({
          token,
          token_type_hint: 'refresh_token',
          client_id: MAGISTER_CLIENT_ID,
        }),
      },
      8_000,
    );
  } catch {
    // Bewust stil: uitloggen lokaal gaat altijd door.
  }
}
