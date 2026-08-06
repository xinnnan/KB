// AES-256-GCM encryption for API keys stored in system_config.
// Master key lives in env (CONFIG_ENCRYPTION_KEY, 32-byte hex).
// Each value uses a fresh random IV; auth tag is stored alongside.

import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

const ALGO = 'aes-256-gcm';
const KEY_BYTES = 32;
const IV_BYTES = 12;

function getMasterKey(): Buffer {
  const hex = process.env.CONFIG_ENCRYPTION_KEY;
  if (!hex) {
    throw new Error(
      'CONFIG_ENCRYPTION_KEY is not set. Generate with `openssl rand -hex 32` and add to .env.local.'
    );
  }
  const buf = Buffer.from(hex, 'hex');
  if (buf.length !== KEY_BYTES) {
    throw new Error(
      `CONFIG_ENCRYPTION_KEY must be ${KEY_BYTES} bytes (${KEY_BYTES * 2} hex chars); got ${buf.length} bytes.`
    );
  }
  return buf;
}

export interface EncryptedPayload {
  /** Base64-encoded ciphertext. */
  value: string;
  /** Base64-encoded IV. */
  iv: string;
  /** Base64-encoded GCM auth tag. */
  authTag: string;
}

export function encrypt(plaintext: string): EncryptedPayload {
  const key = getMasterKey();
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv(ALGO, key, iv);
  const ciphertext = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return {
    value: ciphertext.toString('base64'),
    iv: iv.toString('base64'),
    authTag: authTag.toString('base64'),
  };
}

export function decrypt(payload: EncryptedPayload): string {
  const key = getMasterKey();
  const decipher = createDecipheriv(ALGO, key, Buffer.from(payload.iv, 'base64'));
  decipher.setAuthTag(Buffer.from(payload.authTag, 'base64'));
  const ciphertext = Buffer.from(payload.value, 'base64');
  const plaintext = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  return plaintext.toString('utf8');
}
