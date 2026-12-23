import { describe, expect, it } from 'vitest';
import { carryBalances, fireStrength, type MonthTotals } from './balance.js';

const totals = (month: string, income: number, expense: number, paid = true): MonthTotals => ({
  month,
  income,
  expense,
  paidIncome: paid ? income : 0,
  paidExpense: paid ? expense : 0,
});

describe('carryBalances', () => {
  it('carries what was left into the balance', () => {
    const [october] = carryBalances(64000, [totals('2025-10', 520000, 435050)], '2025-10');
    expect(october?.result).toBe(84950);
    expect(october?.expectedBalance).toBe(148950);
  });

  it('carries the balance over months without entries', () => {
    const months = carryBalances(
      1000,
      [totals('2026-01', 500, 200), totals('2026-03', 0, 300)],
      '2026-04',
    );
    expect(months.map((entry) => entry.expectedBalance)).toEqual([1300, 1300, 1000, 1000]);
  });

  it('tells what is expected from what already happened', () => {
    const [month] = carryBalances(0, [totals('2026-01', 500, 200, false)], '2026-01');
    expect(month?.expectedBalance).toBe(300);
    expect(month?.currentBalance).toBe(0);
  });

  it('does not depend on the order it receives the months', () => {
    const months = [totals('2026-03', 1, 0), totals('2026-01', 5, 2), totals('2026-02', 0, 9)];
    expect(carryBalances(0, months, '2026-03')).toEqual(
      carryBalances(0, months.toReversed(), '2026-03'),
    );
  });
});

describe('fireStrength', () => {
  const strength = (opening: number, income: number, expense: number) => {
    const [month] = carryBalances(opening, [totals('2026-01', income, expense)], '2026-01');
    return month ? fireStrength(month) : Number.NaN;
  };

  it('goes from full to out as the money goes', () => {
    expect(strength(0, 1000, 0)).toBe(1);
    expect(strength(0, 1000, 500)).toBe(0.5);
    expect(strength(0, 1000, 1000)).toBe(0);
    expect(strength(0, 1000, 1500)).toBe(0);
    expect(strength(0, 0, 0)).toBe(0);
  });
});
