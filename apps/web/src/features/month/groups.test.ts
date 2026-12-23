import type { Entry } from '@hestia/contracts';
import { describe, expect, it } from 'vitest';
import { groupEntries } from './groups';

const entry = (id: string, changes: Partial<Entry>): Entry => ({
  id,
  direction: 'expense',
  description: id,
  amount: 1000,
  month: '2026-12',
  date: null,
  categoryId: null,
  paymentMethodId: null,
  note: '',
  paid: false,
  estimated: false,
  repeat: { kind: 'once' },
  ...changes,
});
const monthly = { kind: 'monthly', seriesId: 's', variable: false, until: null } as const;
const setup = { categories: [], paymentMethods: [] };

describe('groupEntries', () => {
  it('follows the order of the spreadsheet', () => {
    const entries = [
      entry('gift', {}),
      entry('sofa', { repeat: { kind: 'installments', seriesId: 's', number: 3, count: 10 } }),
      entry('course', { repeat: { ...monthly, until: '2027-06' } }),
      entry('music', { repeat: monthly }),
      entry('light', { repeat: { ...monthly, variable: true }, paid: true }),
    ];
    const groups = groupEntries(entries, 'repeat', setup);
    expect(groups.map(({ entries: [first] }) => first?.id)).toEqual([
      ...['light', 'music', 'course', 'sofa', 'gift'],
    ]);
    expect(groups[0]).toMatchObject({ total: 1000, paid: 1000 });
  });

  it('never leaves an entry out', () => {
    const entries = [entry('a', { paid: true }), entry('b', { categoryId: null })];
    for (const grouping of ['repeat', 'payment', 'category', 'status'] as const) {
      const groups = groupEntries(entries, grouping, setup);
      expect(groups.flatMap((group) => group.entries)).toHaveLength(2);
    }
  });
});
