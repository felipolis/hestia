import { describe, expect, it } from 'vitest';
import { isWeakPassword } from './password-strength.js';

const owner = { name: 'Marina', email: 'marina.souza@example.com' };

describe('isWeakPassword', () => {
  it.each([
    'aaaaaaaaaaaaaaaa',
    'senha12senha12senha12',
    'marina.souza@example.com',
    'MarinaMarinaMarina1',
    'hestia hestia hestia',
    '1234567890123456',
    'abcdefghijklmnop',
    'qwertyuiopasdfgh',
  ])('refuses %s', (password) => {
    expect(isWeakPassword(password, owner)).toBe(true);
  });

  it.each(['café com pão na varanda', 'tr0uble-Kettle-91-orbit', 'minha avó planta manjericão'])(
    'takes %s',
    (password) => {
      expect(isWeakPassword(password, owner)).toBe(false);
    },
  );
});
