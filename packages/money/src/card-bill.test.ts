import { describe, expect, it } from 'vitest';
import { billMonth } from './card-bill.js';

describe('billMonth', () => {
  const closesBeforeDue = { closingDay: 3, dueDay: 10 };
  const closesLateInMonth = { closingDay: 28, dueDay: 5 };

  it('goes to the bill of the same month before it closes', () => {
    expect(billMonth('2026-12-02', closesBeforeDue)).toBe('2026-12');
  });

  it('goes to the next bill from the closing day on', () => {
    expect(billMonth('2026-12-03', closesBeforeDue)).toBe('2027-01');
    expect(billMonth('2026-12-20', closesBeforeDue)).toBe('2027-01');
  });

  it('is due the month after when the card closes later than it is due', () => {
    expect(billMonth('2026-12-10', closesLateInMonth)).toBe('2027-01');
    expect(billMonth('2026-12-28', closesLateInMonth)).toBe('2027-02');
  });

  it('closes on the last day of a shorter month', () => {
    expect(billMonth('2026-02-27', { closingDay: 31, dueDay: 7 })).toBe('2026-03');
    expect(billMonth('2026-02-28', { closingDay: 31, dueDay: 7 })).toBe('2026-04');
  });
});
