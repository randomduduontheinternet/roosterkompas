import { MagisterAuthError } from './errors';

const DEFAULT_TIMEOUT = 20_000;

export async function fetchWithTimeout(
  url: string,
  init: RequestInit = {},
  timeoutMs = DEFAULT_TIMEOUT,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch (error) {
    if (
      typeof error === 'object' &&
      error !== null &&
      'name' in error &&
      (error as { name?: string }).name === 'AbortError'
    ) {
      throw new MagisterAuthError(
        'timeout',
        'Magister reageerde niet op tijd.',
      );
    }
    throw new MagisterAuthError(
      'network',
      'Geen internetverbinding met Magister.',
    );
  } finally {
    clearTimeout(timer);
  }
}

export async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

export function formBody(values: Record<string, string>): string {
  return new URLSearchParams(values).toString();
}
