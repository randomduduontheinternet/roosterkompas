export type AuthTokens = {
  accessToken: string;
  refreshToken: string;
  idToken: string;
  /** Epoch in milliseconden. */
  expiresAt: number;
};

export type AuthAccount = {
  personId: string;
  name: string;
  className?: string;
  schoolName: string;
  /** Tenant uit de id_token, handig voor diagnose en accountwissel. */
  tenant?: string;
  /** Basis-URL van de Magister-API, eindigt op /api/. */
  apiBase: string;
};

export type AuthSession = {
  version: 1;
  tokens: AuthTokens;
  account: AuthAccount;
};

export type SchoolSearchResult = {
  id: string;
  name: string;
};

export type AuthFlow = {
  codeVerifier: string;
  codeChallenge: string;
  state: string;
  nonce: string;
};

export type LoginSchool = {
  /** GUID uit de schoolzoeker of een domein zoals voorbeeld.magister.net. */
  tenant: string;
  name: string;
  /** Alleen bekend bij directe domeininvoer. */
  domain?: string;
};

export type TokenResponse = {
  access_token: string;
  id_token?: string;
  refresh_token?: string;
  expires_in?: number;
  token_type?: string;
};
