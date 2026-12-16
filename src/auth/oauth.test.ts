import { describe, expect, it } from 'vitest';

import { MagisterAuthError } from './errors';
import {
  buildAuthorizeUrl,
  decodeIdToken,
  parseCallbackUrl,
  parseHostMeta,
  parseTenantSearch,
  parseTokenResponse,
  normalizeSchoolDomain,
  validateCallback,
} from './oauth';

function base64Url(value: string): string {
  return btoa(value).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function idToken(payload: Record<string, unknown>): string {
  return [
    base64Url(JSON.stringify({ alg: 'none', typ: 'JWT' })),
    base64Url(JSON.stringify(payload)),
    'signature',
  ].join('.');
}

describe('authorize-url', () => {
  it('bevat PKCE, state, nonce en optioneel de schooltenant', () => {
    const url = new URL(
      buildAuthorizeUrl({
        codeChallenge: 'challenge',
        state: 'state-1',
        nonce: 'nonce-1',
        tenant: 'tenant-guid',
      }),
    );

    expect(url.origin).toBe('https://accounts.magister.net');
    expect(url.searchParams.get('client_id')).toBe('M6LOAPP');
    expect(url.searchParams.get('redirect_uri')).toBe(
      'm6loapp://oauth2redirect/',
    );
    expect(url.searchParams.get('response_type')).toBe('code id_token');
    expect(url.searchParams.get('code_challenge_method')).toBe('S256');
    expect(url.searchParams.get('acr_values')).toBe('tenant:tenant-guid');
    expect(url.searchParams.get('scope')).toContain('offline_access');
  });

  it('laat acr_values weg als er geen tenant is', () => {
    const url = new URL(
      buildAuthorizeUrl({
        codeChallenge: 'challenge',
        state: 'state-1',
        nonce: 'nonce-1',
      }),
    );
    expect(url.searchParams.get('acr_values')).toBeNull();
  });
});

describe('callback verwerken', () => {
  it('leest code, state en id_token uit het fragment', () => {
    const parsed = parseCallbackUrl(
      'm6loapp://oauth2redirect/#code=abc123&state=state-1&id_token=token',
    );
    expect(parsed).toEqual({
      code: 'abc123',
      state: 'state-1',
      idToken: 'token',
      error: undefined,
      errorDescription: undefined,
    });
  });

  it('leest ook een query-string callback', () => {
    const parsed = parseCallbackUrl(
      'm6loapp://oauth2redirect/?code=abc123&state=state-1',
    );
    expect(parsed.code).toBe('abc123');
    expect(parsed.state).toBe('state-1');
  });

  it('weigert een afwijkende state', () => {
    expect(() =>
      validateCallback(
        { code: 'abc', state: 'ander' },
        { state: 'verwacht' },
      ),
    ).toThrowError(MagisterAuthError);
  });

  it('controleert de nonce in het id_token', () => {
    expect(() =>
      validateCallback(
        {
          code: 'abc',
          state: 'state-1',
          idToken: idToken({ nonce: 'goed' }),
        },
        { state: 'state-1', nonce: 'goed' },
      ),
    ).not.toThrow();

    expect(() =>
      validateCallback(
        {
          code: 'abc',
          state: 'state-1',
          idToken: idToken({ nonce: 'fout' }),
        },
        { state: 'state-1', nonce: 'goed' },
      ),
    ).toThrowError(MagisterAuthError);
  });

  it('leest de tenant uit de id_token', () => {
    const claims = decodeIdToken(
      idToken({
        nonce: 'n',
        'urn:magister:claims:iam:tenant': 'school-tenant',
      }),
    );
    expect(claims['urn:magister:claims:iam:tenant']).toBe('school-tenant');
  });
});

describe('tokenantwoorden', () => {
  it('accepteert een refresh-antwoord zonder id_token', () => {
    const parsed = parseTokenResponse({
      access_token: 'access',
      refresh_token: 'refresh',
      expires_in: 3600,
      token_type: 'Bearer',
    });
    expect(parsed.access_token).toBe('access');
    expect(parsed.id_token).toBeUndefined();
    expect(parsed.expires_in).toBe(3600);
  });

  it('weigert een antwoord zonder access_token', () => {
    expect(() => parseTokenResponse({ refresh_token: 'refresh' })).toThrowError(
      MagisterAuthError,
    );
  });
});

describe('schoolzoeker en host-meta', () => {
  it('ontdubbelt en trimt schoolnamen', () => {
    const schools = parseTenantSearch([
      { displayName: ' Voorbeeld College ', id: '1' },
      { displayName: 'Voorbeeld College', id: '1' },
      { displayName: 'Het Testlyceum', id: '2' },
    ]);
    expect(schools).toEqual([
      { id: '1', name: 'Voorbeeld College' },
      { id: '2', name: 'Het Testlyceum' },
    ]);
  });

  it('leest het API-adres uit host-meta en voegt een slash toe', () => {
    expect(
      parseHostMeta({
        links: [
          {
            rel: 'magister-api',
            href: 'https://school.magister.net/api',
          },
        ],
      }),
    ).toBe('https://school.magister.net/api/');
  });

  it('accepteert één link-object in plaats van een array', () => {
    expect(
      parseHostMeta({
        links: { rel: 'magister-api', href: 'https://school.magister.net/api/' },
      }),
    ).toBe('https://school.magister.net/api/');
  });

  it('normaliseert schooldomeinen', () => {
    expect(normalizeSchoolDomain(' Voorbeeld.Magister.net ')).toBe('voorbeeld');
    expect(normalizeSchoolDomain('https://voorbeeld.magister.net/')).toBe(
      'voorbeeld',
    );
    expect(normalizeSchoolDomain('voorbeeld')).toBe('voorbeeld');
    expect(normalizeSchoolDomain('niet geldig!')).toBeNull();
  });
});
