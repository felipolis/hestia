import type { PaymentMethod } from '@hestia/contracts';
import { addMonths, billMonth, monthOf, today } from '@hestia/money';
import { describe, expect, it } from 'vitest';
import { type Draft, decideMonth, startDraft } from './draft';

const cycle = { closingDay: 3, dueDay: 10 };
const card: PaymentMethod = {
  id: 'card',
  kind: 'credit_card',
  name: 'Nubank',
  color: 'grape',
  archived: false,
  ...cycle,
};
const now = monthOf(today());
const draft = (changes: Partial<Draft> = {}): Draft => ({
  ...startDraft({ month: now, direction: 'expense', paymentMethodId: null }, null),
  ...changes,
});

describe('decideMonth', () => {
  it('follows the date, by the bill when it is a card', () => {
    const bought = draft({ date: '2026-12-15' });
    expect(decideMonth(bought, undefined, now)).toBe('2026-12');
    expect(decideMonth(bought, card, now)).toBe('2027-01');
  });

  it('counts the installments already gone', () => {
    const fourth = draft({ date: '2026-12-15', repeat: 'installments', startAt: 4 });
    expect(decideMonth(fourth, card, now)).toBe('2027-04');
  });

  it('takes a card purchase with no date as one of today, only in the current month', () => {
    expect(decideMonth(draft(), card, now)).toBe(billMonth(today(), cycle));
    const ahead = addMonths(now, 3);
    expect(decideMonth(draft({ month: ahead }), card, ahead)).toBe(ahead);
  });

  it('leaves alone the month the person chose', () => {
    const chosen = draft({ date: '2026-12-15', month: '2026-11', monthIsChosen: true });
    expect(decideMonth(chosen, card, now)).toBe('2026-11');
  });
});
