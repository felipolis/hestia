import { type CreateEntryInput, FORECAST_MONTHS, type SeriesKind } from '@hestia/contracts';
import {
  addMonths,
  type Cents,
  dateIn,
  type Month,
  monthOf,
  monthsBetween,
  splitCents,
  today,
} from '@hestia/money';

/** The last month recurring entries are written up to. */
export function forecastEnd(): Month {
  return addMonths(monthOf(today()), FORECAST_MONTHS);
}

interface PlannedEntry {
  occurrence: number;
  month: Month;
  date: string | null;
  amount: Cents;
  estimated: boolean;
}

export interface SeriesPlan {
  startMonth: Month;
  endMonth: Month | null;
  installmentCount: number | null;
  variable: boolean;
  nextOccurrence: number;
  entries: PlannedEntry[];
}

type Repeating<Kind> = Omit<CreateEntryInput, 'repeat'> & {
  repeat: Extract<CreateEntryInput['repeat'], { kind: Kind }>;
};

/** The same day, months later; the last one when the month is shorter. */
export function shiftDate(date: string | null, months: number): string | null {
  return date && dateIn(addMonths(monthOf(date), months), Number(date.slice(8)));
}

/** How many months go by between one occurrence and the next. */
export const MONTHS_APART: Record<SeriesKind, number> = { monthly: 1, yearly: 12, installments: 1 };

/** How many occurrences a series that goes on has, from its start to where entries are written. */
export function countOccurrences(kind: SeriesKind, start: Month, end: Month | null): number {
  const apart = MONTHS_APART[kind];
  // One full turn past the last month in sight, so that every month knows when it comes back.
  const horizon = addMonths(forecastEnd(), apart - 1);
  const last = end && end < horizon ? end : horizon;
  return Math.floor(monthsBetween(start, last) / apart) + 1;
}

/** An entry that comes back every month or every year, until it ends or as far as we write. */
export function planRecurring(input: Repeating<'monthly' | 'yearly'>): SeriesPlan {
  const { repeat, month, date, amount } = input;
  const until = repeat.kind === 'monthly' ? repeat.until : null;
  const apart = MONTHS_APART[repeat.kind];
  const count = Math.max(1, countOccurrences(repeat.kind, month, until));
  return {
    startMonth: month,
    endMonth: until,
    installmentCount: null,
    variable: repeat.variable,
    nextOccurrence: count,
    entries: Array.from({ length: count }, (_, occurrence) => ({
      occurrence,
      month: addMonths(month, occurrence * apart),
      date: shiftDate(date, occurrence * apart),
      amount,
      estimated: repeat.variable && occurrence > 0,
    })),
  };
}

/** A purchase in installments: all of them at once, each keeping the date of the purchase. */
export function planInstallments(input: Repeating<'installments'>): SeriesPlan {
  const { repeat, month, date, amount } = input;
  const { count, startAt, amountIs } = repeat;
  const amounts = amountIs === 'total' ? splitCents(amount, count) : Array(count).fill(amount);
  const startMonth = addMonths(month, 1 - startAt);
  return {
    startMonth,
    endMonth: addMonths(startMonth, count - 1),
    installmentCount: count,
    variable: false,
    nextOccurrence: count + 1,
    entries: Array.from({ length: count - startAt + 1 }, (_, index) => ({
      occurrence: startAt + index,
      month: addMonths(month, index),
      date,
      amount: amounts[startAt + index - 1],
      estimated: false,
    })),
  };
}
