import { z } from 'zod';

import { MagisterAuthError } from './errors';
import type { SchoolSearchResult, TokenResponse } from './types';

export const MAGISTER_AUTHORITY = 'https://accounts.magister.net';
export const MAGISTER_CLIENT_ID = 'M6LOAPP';
export const MAGISTER_REDIRECT_URI = 'm6loapp://oauth2redirect/';
export const MAGISTER_SCOPES =
  'openid profile offline_access magister.mobile magister.ecs';
export const MAGISTER_TOKEN_ENDPOINT = `${MAGISTER_AUTHORITY}/connect/token`;
export const MAGISTER_REVOCATION_ENDPOINT = `${MAGISTER_AUTHORITY}/connect/revocation`;
export const MAGISTER_HOST_META =
  'https://magister.net/.well-known/host-meta.json?rel=magister-api';

const TENANT_CLAIM = 'urn:magister:claims:iam:tenant';

export const tokenResponseSchema = z.object({
  access_token: z.string().min(1),
  id_token: z.string().min(1).optional().nullable(),
  refresh_token: z.string().min(1).optional().nullable(),
  expires_in: z.coerce.number().positive().optional().nullable(),
  token_type: z.string().optional().nullable(),
});

export const idTokenClaimsSchema = z
  .object({
    sub: z.string().optional(),
    iss: z.string().optional(),
    nonce: z.string().optional(),
    name: z.string().optional(),
    preferred_username: z.string().optional(),
    email: z.string().optional(),
    [TENANT_CLAIM]: z.string().optional(),
    tenant: z.string().optional(),
  })
  .passthrough();

export type IdTokenClaims = z.infer<typeof idTokenClaimsSchema>;

const tenantSearchSchema = z.array(
  z
    .object({
      displayName: z.string().min(1),
      id: z.string().min(1),
    })
    .passthrough(),
);

const hostMetaSchema = z
  .object({
    links: z
      .union([
        z.array(
          z
            .object({
              rel: z.string().optional(),
              href: z.string().min(1),
            })
            .passthrough(),
        ),
        z
          .object({
            rel: z.string().optional(),
            href: z.string().min(1),
          })
          .passthrough(),
      ])
      .optional(),
  })
  .passthrough();

export function buildAuthorizeUrl(options: {
  codeChallenge: string;
  state: string;
  nonce: string;
  tenant?: string;
  loginHint?: string;
}): string {
  const params = new URLSearchParams({
    client_id: MAGISTER_CLIENT_ID,
    redirect_uri: MAGISTER_REDIRECT_URI,
    scope: MAGISTER_SCOPES,
    response_type: 'code id_token',
    state: options.state,
    nonce: options.nonce,
    code_challenge: options.codeChallenge,
    code_challenge_method: 'S256',
    prompt: 'select_account',
  });

  if (options.tenant) {
    params.set('acr_values', `tenant:${options.tenant}`);
  }
  if (options.loginHint) {
    params.set('login_hint', options.loginHint);
  }

  return `${MAGISTER_AUTHORITY}/connect/authorize?${params.toString()}`;
}

export function isMagisterCallback(url: string): boolean {
  return (
    url.startsWith(MAGISTER_REDIRECT_URI) ||
    url.startsWith('m6loapp://oauth2redirect')
  );
}

function decodeParam(value: string): string {
  try {
    return decodeURIComponent(value.replace(/\+/g, ' '));
  } catch {
    return value;
  }
}

function parseParamString(raw: string): Record<string, string> {
  const result: Record<string, string> = {};
  for (const part of raw.split('&')) {
    if (!part) continue;
    const index = part.indexOf('=');
    const key = decodeParam(index >= 0 ? part.slice(0, index) : part);
    const value = index >= 0 ? decodeParam(part.slice(index + 1)) : '';
    if (key && result[key] === undefined) result[key] = value;
  }
  return result;
}

export type CallbackParams = {
  code?: string;
  state?: string;
  idToken?: string;
  error?: string;
  errorDescription?: string;
};

/** Leest zowel query- als fragmentparameters; het fragment wint bij dubbele sleutels. */
export function parseCallbackUrl(url: string): CallbackParams {
  const hashIndex = url.indexOf('#');
  const queryIndex = url.indexOf('?');
  const queryPart =
    queryIndex >= 0
      ? url.slice(queryIndex + 1, hashIndex >= 0 ? hashIndex : undefined)
      : '';
  const hashPart = hashIndex >= 0 ? url.slice(hashIndex + 1) : '';
  const params = { ...parseParamString(queryPart), ...parseParamString(hashPart) };

  return {
    code: params.code || undefined,
    state: params.state || undefined,
    idToken: params.id_token || undefined,
    error: params.error || undefined,
    errorDescription: params.error_description || undefined,
  };
}

function base64UrlToUtf8(value: string): string {
  const normalized = value.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=');
  const binary = atob(padded);
  let encoded = '';
  for (let index = 0; index < binary.length; index += 1) {
    encoded += `%${binary.charCodeAt(index).toString(16).padStart(2, '0')}`;
  }
  try {
    return decodeURIComponent(encoded);
  } catch {
    return binary;
  }
}

export function decodeIdToken(token: string): IdTokenClaims {
  const parts = token.split('.');
  if (parts.length < 2) {
    throw new MagisterAuthError('invalid_response', 'Ongeldig id_token ontvangen.');
  }
  try {
    const payload = base64UrlToUtf8(parts[1]);
    return idTokenClaimsSchema.parse(JSON.parse(payload));
  } catch (error) {
    if (error instanceof MagisterAuthError) throw error;
    throw new MagisterAuthError('invalid_response', 'Ongeldig id_token ontvangen.');
  }
}

export function validateCallback(
  callback: CallbackParams,
  expected: { state: string; nonce?: string },
  idToken?: string,
): void {
  if (callback.error) {
    throw new MagisterAuthError(
      'token_rejected',
      callback.errorDescription ?? callback.error,
    );
  }
  if (!callback.state || callback.state !== expected.state) {
    throw new MagisterAuthError(
      'state_mismatch',
      'De state van de inlogpoging klopt niet.',
    );
  }
  if (!callback.code) {
    throw new MagisterAuthError(
      'invalid_callback',
      'Geen autorisatiecode ontvangen.',
    );
  }

  const token = idToken ?? callback.idToken;
  if (token && expected.nonce) {
    const claims = decodeIdToken(token);
    if (claims.nonce && claims.nonce !== expected.nonce) {
      throw new MagisterAuthError(
        'nonce_mismatch',
        'De nonce van de inlogpoging klopt niet.',
      );
    }
  }
}

export function parseTokenResponse(value: unknown): TokenResponse {
  const parsed = tokenResponseSchema.safeParse(value);
  if (!parsed.success) {
    throw new MagisterAuthError(
      'invalid_response',
      'Magister stuurde een ongeldig tokenantwoord.',
    );
  }
  return {
    access_token: parsed.data.access_token,
    id_token: parsed.data.id_token ?? undefined,
    refresh_token: parsed.data.refresh_token ?? undefined,
    expires_in: parsed.data.expires_in ?? 3600,
    token_type: parsed.data.token_type ?? undefined,
  };
}

export function parseTenantSearch(value: unknown): SchoolSearchResult[] {
  const parsed = tenantSearchSchema.safeParse(value);
  if (!parsed.success) {
    throw new MagisterAuthError(
      'invalid_response',
      'De schoolzoeker gaf een onverwacht antwoord.',
    );
  }
  const seen = new Set<string>();
  const results: SchoolSearchResult[] = [];
  for (const item of parsed.data) {
    const name = item.displayName.trim();
    const key = `${item.id}|${name}`;
    if (seen.has(key)) continue;
    seen.add(key);
    results.push({ id: item.id, name });
  }
  return results;
}

export function parseHostMeta(value: unknown): string {
  const parsed = hostMetaSchema.safeParse(value);
  if (!parsed.success) {
    throw new MagisterAuthError(
      'invalid_response',
      'Magister gaf geen geldig API-adres terug.',
    );
  }
  const links = parsed.data.links
    ? Array.isArray(parsed.data.links)
      ? parsed.data.links
      : [parsed.data.links]
    : [];
  const link = links.find((item) => item.rel === 'magister-api') ?? links[0];
  if (!link?.href) {
    throw new MagisterAuthError(
      'invalid_response',
      'Magister gaf geen API-adres terug.',
    );
  }
  return normalizeApiBase(link.href);
}

export function normalizeApiBase(value: string): string {
  const trimmed = value.trim();
  return trimmed.endsWith('/') ? trimmed : `${trimmed}/`;
}

export function getTenantFromClaims(claims: IdTokenClaims): string | undefined {
  return claims[TENANT_CLAIM] ?? claims.tenant ?? undefined;
}

/** Accepteert `voorbeeld`, `voorbeeld.magister.net` of een volledige URL. */
export function normalizeSchoolDomain(input: string): string | null {
  let value = input.trim().toLowerCase();
  if (!value) return null;
  value = value.replace(/^https?:\/\//, '');
  value = value.split('/')[0] ?? value;
  value = value.split(':')[0] ?? value;
  value = value.replace(/\.magister\.net$/, '');
  if (!/^[a-z0-9][a-z0-9-]*$/.test(value)) return null;
  return value;
}
