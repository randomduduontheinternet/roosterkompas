import * as Crypto from 'expo-crypto';

import type { AuthFlow } from './types';

function toBase64Url(value: string): string {
  return value.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

function randomBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return toBase64Url(btoa(binary));
}

export async function createAuthFlow(): Promise<AuthFlow> {
  const verifierBytes = await Crypto.getRandomBytesAsync(48);
  const stateBytes = await Crypto.getRandomBytesAsync(32);
  const nonceBytes = await Crypto.getRandomBytesAsync(16);

  const codeVerifier = randomBase64Url(verifierBytes);
  const digest = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    codeVerifier,
    { encoding: Crypto.CryptoEncoding.BASE64 },
  );

  return {
    codeVerifier,
    codeChallenge: toBase64Url(digest),
    state: randomBase64Url(stateBytes),
    nonce: toHex(nonceBytes),
  };
}
