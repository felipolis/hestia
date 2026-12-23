import { describe, expect, it } from 'vitest';
import { addMonths, dateIn, isMonth, monthRange, monthsBetween, today } from './month.js';

describe('month', () => {
  it('knows what a month is', () => {
    expect(isMonth('2026-12')).toBe(true);
    for (const text of ['2026-13', '2026-00', '2026-1', '12/2026', '1999-01', '2026-12-01']) {
      expect(isMonth(text)).toBe(false);
    }
  });

  it('crosses the year both ways', () => {
    expect(addMonths('2026-12', 1)).toBe('2027-01');
    expect(addMonths('2026-01', -1)).toBe('2025-12');
    expect(addMonths('2026-05', 24)).toBe('2028-05');
    expect(monthsBetween('2025-10', '2027-02')).toBe(16);
  });

  it('lists the months of a range, both ends included', () => {
    expect(monthRange('2026-11', '2027-01')).toEqual(['2026-11', '2026-12', '2027-01']);
    expect(monthRange('2026-11', '2026-10')).toEqual([]);
  });

  it('keeps a day inside a shorter month', () => {
    expect(dateIn('2026-02', 31)).toBe('2026-02-28');
    expect(dateIn('2028-02', 31)).toBe('2028-02-29');
    expect(dateIn('2026-12', 5)).toBe('2026-12-05');
  });

  it('uses the Brazilian day near midnight', () => {
    expect(today(new Date('2027-01-01T01:30:00Z'))).toBe('2026-12-31');
  });
});
