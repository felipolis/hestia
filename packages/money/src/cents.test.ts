import { describe, expect, it } from 'vitest';
import { MAX_CENTS, parseCents, splitCents } from './cents.js';

describe('parseCents', () => {
  it.each([
    ['92,40', 9240],
    ['R$ 5.200,75', 520075],
    ['US$ 5.200,75', 520075],
    ['-$1,234.56', -123456],
    ['€ 92,40', 9240],
    ['1234,5', 123450],
    ['1234.56', 123456],
    ['1,234,567.89', 123456789],
    ['1.234', 123400],
    ['1.234.567,89', 123456789],
    ['-10', -1000],
    ['0', 0],
    ['-0', 0],
    ['0,29', 29],
  ])('reads %s', (text, cents) => {
    expect(parseCents(text)).toBe(cents);
  });

  it.each(['', 'abc', '1,234', '12.34,56', '1,2,3', '1e5', '9999999999,99'])(
    'refuses %s',
    (text) => {
      expect(parseCents(text)).toBeNull();
    },
  );
});

describe('splitCents', () => {
  it('never loses or invents a cent', () => {
    for (const total of [1, 100, 27900, 99999, MAX_CENTS]) {
      for (const parts of [1, 2, 3, 7, 12, 72]) {
        const split = splitCents(total, parts);
        expect(split).toHaveLength(parts);
        expect(split.reduce((sum, part) => sum + part, 0)).toBe(total);
        expect(Math.max(...split) - Math.min(...split)).toBeLessThanOrEqual(1);
      }
    }
  });

  it('gives the leftover to the first parts', () => {
    expect(splitCents(10000, 3)).toEqual([3334, 3333, 3333]);
  });
});
