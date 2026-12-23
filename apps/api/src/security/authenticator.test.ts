import { describe, expect, it } from 'vitest';
import { matchingStep, toBase32 } from './authenticator.js';

// The test values of RFC 6238, appendix B (SHA-1), cut to six digits.
const secret = Buffer.from('12345678901234567890');

describe('authenticator', () => {
  it.each([
    [59, '287082'],
    [1111111109, '081804'],
    [1111111111, '050471'],
    [1234567890, '005924'],
    [2000000000, '279037'],
    [20000000000, '353130'],
  ])('matches RFC 6238 at %s seconds', (seconds, code) => {
    expect(matchingStep(secret, code, null, seconds * 1000)).toBe(Math.floor(seconds / 30));
  });

  it('takes one step of clock drift, not two', () => {
    expect(matchingStep(secret, '287082', null, 89_000)).toBe(1);
    expect(matchingStep(secret, '287082', null, 120_000)).toBeNull();
  });

  it('refuses a code already used', () => {
    expect(matchingStep(secret, '287082', 1, 59_000)).toBeNull();
  });

  it('refuses what is not a code', () => {
    expect(matchingStep(secret, '', null, 59_000)).toBeNull();
    expect(matchingStep(secret, '28708', null, 59_000)).toBeNull();
  });

  it('writes the secret as RFC 4648 says', () => {
    expect(toBase32(Buffer.from('foobar'))).toBe('MZXW6YTBOI');
  });
});
