import * as SecureStore from 'expo-secure-store';
import { z } from 'zod';

import type { AuthSession } from './types';

const SESSION_KEY = 'roosterkompas.auth.session.v1';
const CHUNK_SIZE = 1600;

const sessionSchema = z.object({
  version: z.literal(1),
  tokens: z.object({
    accessToken: z.string().min(1),
    refreshToken: z.string().min(1),
    idToken: z.string().min(1),
    expiresAt: z.number().positive(),
  }),
  account: z.object({
    personId: z.string().min(1),
    name: z.string().min(1),
    className: z.string().optional(),
    schoolName: z.string().min(1),
    tenant: z.string().optional(),
    apiBase: z.string().min(1),
  }),
});

function chunk(value: string): string[] {
  const chunks: string[] = [];
  for (let index = 0; index < value.length; index += CHUNK_SIZE) {
    chunks.push(value.slice(index, index + CHUNK_SIZE));
  }
  return chunks.length > 0 ? chunks : [''];
}

async function secureSet(key: string, value: string): Promise<void> {
  await SecureStore.setItemAsync(key, value, {
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  });
}

async function secureDelete(key: string): Promise<void> {
  await SecureStore.deleteItemAsync(key).catch(() => undefined);
}

export async function saveStoredSession(session: AuthSession): Promise<void> {
  const previousCount = Number(
    (await SecureStore.getItemAsync(`${SESSION_KEY}.count`)) ?? '0',
  );
  const parts = chunk(JSON.stringify(session));
  for (let index = 0; index < parts.length; index += 1) {
    await secureSet(`${SESSION_KEY}.${index}`, parts[index] ?? '');
  }
  await secureSet(`${SESSION_KEY}.count`, String(parts.length));

  for (let index = parts.length; index < previousCount; index += 1) {
    await secureDelete(`${SESSION_KEY}.${index}`);
  }
}

export async function readStoredSession(): Promise<AuthSession | null> {
  const countRaw = await SecureStore.getItemAsync(`${SESSION_KEY}.count`);
  let raw: string | null = null;

  if (countRaw) {
    const count = Number(countRaw);
    if (!Number.isInteger(count) || count < 1 || count > 50) {
      await clearStoredSession();
      return null;
    }
    const parts = await Promise.all(
      Array.from({ length: count }, (_, index) =>
        SecureStore.getItemAsync(`${SESSION_KEY}.${index}`),
      ),
    );
    if (parts.some((part) => part == null)) {
      await clearStoredSession();
      return null;
    }
    raw = parts.join('');
  } else {
    raw = await SecureStore.getItemAsync(SESSION_KEY);
  }

  if (!raw) return null;

  try {
    const parsed = sessionSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) {
      await clearStoredSession();
      return null;
    }
    return parsed.data;
  } catch {
    await clearStoredSession();
    return null;
  }
}

export async function clearStoredSession(): Promise<void> {
  const countRaw = await SecureStore.getItemAsync(`${SESSION_KEY}.count`);
  const count = Number(countRaw ?? '0');
  if (Number.isInteger(count) && count > 0 && count <= 50) {
    await Promise.all(
      Array.from({ length: count }, (_, index) =>
        secureDelete(`${SESSION_KEY}.${index}`),
      ),
    );
  }
  await secureDelete(`${SESSION_KEY}.count`);
  await secureDelete(SESSION_KEY);
}
