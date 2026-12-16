export type AuthErrorCode =
  | 'cancelled'
  | 'network'
  | 'timeout'
  | 'token_rejected'
  | 'refresh_rejected'
  | 'session_expired'
  | 'state_mismatch'
  | 'nonce_mismatch'
  | 'invalid_callback'
  | 'invalid_response'
  | 'account_unavailable'
  | 'api_unavailable';

export class MagisterAuthError extends Error {
  readonly code: AuthErrorCode;
  readonly status?: number;

  constructor(code: AuthErrorCode, message: string, status?: number) {
    super(message);
    this.name = 'MagisterAuthError';
    this.code = code;
    this.status = status;
  }
}

export class MagisterApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'MagisterApiError';
    this.status = status;
  }
}

export class MagisterSchemaError extends Error {
  constructor(message = 'Magister gaf een onverwacht antwoord.') {
    super(message);
    this.name = 'MagisterSchemaError';
  }
}

function isAbortError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'name' in error &&
    (error as { name?: string }).name === 'AbortError'
  );
}

export function describeAuthError(error: unknown): string {
  if (error instanceof MagisterAuthError) {
    switch (error.code) {
      case 'network':
        return 'Geen internetverbinding. Controleer je verbinding en probeer het opnieuw.';
      case 'timeout':
        return 'Magister reageerde niet op tijd. Probeer het zo nog eens.';
      case 'token_rejected':
        return 'Magister weigerde de inlogpoging. Probeer opnieuw of gebruik je schoolaccount.';
      case 'refresh_rejected':
      case 'session_expired':
        return 'Je Magister-sessie is verlopen. Log opnieuw in om live-data te gebruiken.';
      case 'state_mismatch':
      case 'nonce_mismatch':
      case 'invalid_callback':
        return 'De inlogcontrole klopte niet. Sluit het venster en probeer opnieuw.';
      case 'account_unavailable':
        return 'Inloggen lukte, maar je Magister-account kon niet worden geladen. Probeer het opnieuw.';
      case 'api_unavailable':
        return 'Magister is tijdelijk niet bereikbaar. Probeer het later opnieuw.';
      case 'invalid_response':
        return 'Magister stuurde een onverwacht antwoord. Probeer het later opnieuw.';
      case 'cancelled':
        return 'Inloggen is geannuleerd.';
      default:
        return 'Inloggen lukte niet. Probeer het opnieuw.';
    }
  }

  if (isAbortError(error)) {
    return 'Magister reageerde niet op tijd. Probeer het zo nog eens.';
  }

  if (error instanceof MagisterApiError) {
    if (error.status === 401) {
      return 'Je Magister-sessie is verlopen. Log opnieuw in.';
    }
    if (error.status === 403) {
      return 'Magister gaf geen toegang tot dit onderdeel (403).';
    }
    if (error.status === 429) {
      return 'Magister ontvangt te veel verzoeken. Probeer het over een minuut opnieuw.';
    }
    if (error.status >= 500) {
      return 'Magister heeft momenteel een storing. Probeer het later opnieuw.';
    }
    return 'Magister kon dit onderdeel niet laden. Probeer het opnieuw.';
  }

  if (error instanceof MagisterSchemaError) {
    return 'Magister stuurde gegevens die de app niet herkent. Probeer het later opnieuw.';
  }

  if (error instanceof TypeError) {
    return 'Geen internetverbinding. Controleer je verbinding en probeer het opnieuw.';
  }

  return 'Live-data laden lukte niet. Probeer het opnieuw.';
}
