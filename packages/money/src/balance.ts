import type { Cents } from './cents.js';
import { type Month, monthRange } from './month.js';

export interface MonthTotals {
  month: Month;
  income: Cents;
  expense: Cents;
  paidIncome: Cents;
  paidExpense: Cents;
}

export interface MonthBalance extends MonthTotals {
  /** What comes in minus what goes out, in this month alone. */
  result: Cents;
  /** What is left at the end of the month once everything in it is paid. */
  expectedBalance: Cents;
  /** What there is counting only what was already received and paid. */
  currentBalance: Cents;
}

/**
 * Carries the balance from month to month, from the first one with entries up to `until`.
 * Nothing is stored: fixing an old month fixes every month after it.
 */
export function carryBalances(
  openingBalance: Cents,
  totals: readonly MonthTotals[],
  until: Month,
): MonthBalance[] {
  const byMonth = new Map(totals.map((entry) => [entry.month, entry]));
  const first = [...byMonth.keys(), until].reduce((a, b) => (a < b ? a : b));
  let expectedBalance = openingBalance;
  let currentBalance = openingBalance;
  return monthRange(first, until).map((month) => {
    const entry = byMonth.get(month) ?? {
      month,
      income: 0,
      expense: 0,
      paidIncome: 0,
      paidExpense: 0,
    };
    const result = entry.income - entry.expense;
    expectedBalance += result;
    currentBalance += entry.paidIncome - entry.paidExpense;
    return { ...entry, result, expectedBalance, currentBalance };
  });
}

/**
 * How strong the fire of the month burns, from 0 to 1: the share of what the person has this
 * month (what was carried over plus what comes in) that is still theirs at the end.
 */
export function fireStrength({ expectedBalance, expense }: MonthBalance): number {
  const available = expectedBalance + expense;
  if (expectedBalance <= 0 || available <= 0) return 0;
  return Math.min(1, expectedBalance / available);
}
