import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

const STEP_SECONDS = 30;
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

/** RFC 4226: the six digits of one counter. */
function codeAt(secret: Buffer, step: number): string {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(step));
  const digest = createHmac('sha1', secret).update(counter).digest();
  const offset = digest.readUInt8(digest.length - 1) & 0x0f;
  return String((digest.readUInt32BE(offset) & 0x7fffffff) % 1_000_000).padStart(6, '0');
}

export function newAuthenticatorSecret(): Buffer {
  return randomBytes(20);
}

/** Base32, the way authenticator apps read a secret. */
export function toBase32(bytes: Buffer): string {
  const bits = [...bytes].map((byte) => byte.toString(2).padStart(8, '0')).join('');
  return (bits.match(/.{1,5}/g) ?? [])
    .map((chunk) => ALPHABET[Number.parseInt(chunk.padEnd(5, '0'), 2)])
    .join('');
}

/**
 * RFC 6238: the step whose code this is, or null. Takes the step before and the one after, for
 * clocks a little off, and never one already used.
 */
export function matchingStep(
  secret: Buffer,
  code: string,
  lastStep: number | null,
  now = Date.now(),
): number | null {
  const current = Math.floor(now / 1000 / STEP_SECONDS);
  const given = Buffer.from(code);
  for (const step of [current, current - 1, current + 1]) {
    const expected = Buffer.from(codeAt(secret, step));
    const matches = given.length === expected.length && timingSafeEqual(given, expected);
    if (matches && (lastStep === null || step > lastStep)) return step;
  }
  return null;
}
