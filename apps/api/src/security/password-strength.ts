import { readFileSync } from 'node:fs';

// The passwords long enough for us among the million most used (SecLists, MIT license).
const COMMON = new Set(
  readFileSync(new URL('../../data/common-passwords.txt', import.meta.url), 'utf8')
    .trimEnd()
    .split('\n'),
);
const SEQUENCES = [
  'abcdefghijklmnopqrstuvwxyz',
  '01234567890123456789',
  'qwertyuiopasdfghjklzxcvbnm',
];

/** Whether a password would fall to the first guesses: known, repeated or in a row. */
export function isWeakPassword(password: string, owner: { name: string; email: string }): boolean {
  const lower = password.normalize('NFKC').toLowerCase();
  const letters = lower.replace(/[^\p{L}\p{N}]/gu, '');
  const personal = [owner.email, owner.email.split('@')[0] ?? '', owner.name, 'hestia'];
  const withoutPersonal = personal
    .map((word) => word.toLowerCase().replace(/[^\p{L}\p{N}]/gu, ''))
    .filter((word) => word.length >= 3)
    .reduce((rest, word) => rest.replaceAll(word, ''), letters);
  return (
    COMMON.has(lower) ||
    new Set(lower).size < 5 ||
    /^(.{1,7}?)\1+$/u.test(lower) ||
    withoutPersonal.length < 5 ||
    SEQUENCES.some((sequence) => (sequence + sequence).includes(letters))
  );
}
