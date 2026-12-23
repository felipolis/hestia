import type { CreateEntryInput } from '@hestia/contracts';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { planInstallments, planRecurring } from './series-plan.js';

const base: Omit<CreateEntryInput, 'repeat'> = {
  direction: 'expense',
  description: 'Teste',
  amount: 10000,
  month: '2026-12',
  date: '2026-12-31',
  categoryId: null,
  paymentMethodId: null,
  note: '',
  paid: true,
};

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-21T12:00:00Z') });
});
afterEach(() => {
  vi.useRealTimers();
});

describe('planRecurring', () => {
  it('goes as far as the forecast when it has no end', () => {
    const plan = planRecurring({
      ...base,
      repeat: { kind: 'monthly', variable: true, until: null },
    });
    expect(plan.entries).toHaveLength(25);
    expect(plan.entries.at(-1)?.month).toBe('2028-12');
    expect(plan.nextOccurrence).toBe(25);
    expect(plan.entries.map((entry) => entry.estimated).slice(0, 3)).toEqual([false, true, true]);
  });

  it('stops at its last month and keeps the day in shorter ones', () => {
    const repeat = { kind: 'monthly', variable: false, until: '2027-02' } as const;
    const plan = planRecurring({ ...base, repeat });
    expect(plan.entries.map((entry) => entry.date)).toEqual([
      '2026-12-31',
      '2027-01-31',
      '2027-02-28',
    ]);
  });
});

describe('planInstallments', () => {
  it('splits a total without losing a cent', () => {
    const repeat = { kind: 'installments', count: 3, startAt: 1, amountIs: 'total' } as const;
    const { entries } = planInstallments({ ...base, repeat });
    expect(entries.map((entry) => entry.amount)).toEqual([3334, 3333, 3333]);
    expect(entries.map((entry) => entry.month)).toEqual(['2026-12', '2027-01', '2027-02']);
  });

  it('picks up a purchase already half paid', () => {
    const repeat = { kind: 'installments', count: 10, startAt: 4, amountIs: 'each' } as const;
    const plan = planInstallments({ ...base, repeat });
    expect(plan.startMonth).toBe('2026-09');
    expect(plan.endMonth).toBe('2027-06');
    expect(plan.entries).toHaveLength(7);
    expect(plan.entries[0]).toMatchObject({ occurrence: 4, month: '2026-12', amount: 10000 });
    expect(plan.entries.at(-1)).toMatchObject({ occurrence: 10, month: '2027-06' });
  });
});
