import {
  type CreateEntryInput,
  type Direction,
  type Entry,
  type EntryScope,
  MAX_INSTALLMENTS,
  type PaymentMethod,
  type RepeatInput,
  type UpdateEntryInput,
} from '@hestia/contracts';
import { addMonths, billMonth, type Cents, type Month, monthOf, today } from '@hestia/money';

type RepeatKind = RepeatInput['kind'];

/** The form as it is being filled in. */
export interface Draft {
  direction: Direction;
  description: string;
  amount: Cents;
  month: Month;
  /** The person chose the month: guesses leave it alone. */
  monthIsChosen: boolean;
  date: string;
  categoryId: string | null;
  paymentMethodId: string | null;
  note: string;
  paid: boolean;
  repeat: RepeatKind;
  variable: boolean;
  until: Month | null;
  count: number;
  startAt: number;
  amountIs: 'total' | 'each';
}

export interface DraftStart {
  month: Month;
  direction: Direction;
  paymentMethodId: string | null;
}

export function startDraft(start: DraftStart, entry: Entry | null): Draft {
  return {
    description: '',
    amount: 0,
    monthIsChosen: false,
    categoryId: null,
    note: '',
    paid: false,
    ...start,
    ...entry,
    date: entry?.date ?? '',
    repeat: 'once',
    variable: false,
    until: null,
    count: 2,
    startAt: 1,
    amountIs: 'total',
  };
}

/** The month the entry falls in, by its date and its card. The person may still move it. */
export function decideMonth(
  draft: Draft,
  method: PaymentMethod | undefined,
  /** The month on the screen; null for an entry that already has its own. */
  shown: Month | null,
): Month {
  if (draft.monthIsChosen) return draft.month;
  const cycle = method?.closingDay &&
    method.dueDay && { closingDay: method.closingDay, dueDay: method.dueDay };
  if (draft.date) {
    if (!cycle) return monthOf(draft.date);
    const first = billMonth(draft.date, cycle);
    // The fourth installment weighs three bills after the purchase.
    return draft.repeat === 'installments' ? addMonths(first, draft.startAt - 1) : first;
  }
  if (!shown) return draft.month;
  // With no date, a card purchase is one made today: the bill may already be closed.
  return cycle && shown === monthOf(today()) ? billMonth(today(), cycle) : shown;
}

function toRepeat(draft: Draft): RepeatInput {
  switch (draft.repeat) {
    case 'once':
      return { kind: 'once' };
    case 'monthly':
      return { kind: 'monthly', variable: draft.variable, until: draft.until };
    case 'yearly':
      return { kind: 'yearly', variable: draft.variable };
    case 'installments':
      return {
        kind: 'installments',
        count: Math.min(draft.count, MAX_INSTALLMENTS),
        startAt: draft.startAt,
        amountIs: draft.amountIs,
      };
  }
}

function toFields(draft: Draft) {
  const { description, amount, month, date, categoryId, paymentMethodId, note, paid } = draft;
  return {
    description,
    amount,
    month,
    date: date || null,
    categoryId,
    paymentMethodId,
    note,
    paid,
  };
}

export function toCreateInput(draft: Draft): CreateEntryInput {
  return { ...toFields(draft), direction: draft.direction, repeat: toRepeat(draft) };
}

export function toUpdateInput(draft: Draft, entry: Entry, scope: EntryScope): UpdateEntryInput {
  if (entry.repeat.kind !== 'once') return { ...toFields(draft), scope };
  return { ...toFields(draft), scope, direction: draft.direction, repeat: toRepeat(draft) };
}
