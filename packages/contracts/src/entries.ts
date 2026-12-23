import type { MonthBalance } from '@hestia/money';
import { z } from 'zod';
import { problem } from './errors.js';
import {
  amountSchema,
  balanceSchema,
  dateSchema,
  directionSchema,
  idSchema,
  monthSchema,
  optionalText,
  text,
} from './primitives.js';

export const MAX_INSTALLMENTS = 120;
/** How far ahead recurring entries are written, and so how far a person may look. */
export const FORECAST_MONTHS = 24;

export const repeatSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('once') }),
  z.object({
    kind: z.literal('monthly'),
    /** The bill changes every month (light, water): future months are an estimate. */
    variable: z.boolean(),
    until: monthSchema.nullable(),
  }),
  /** Comes back every year in the same month, like a car tax. */
  z.object({ kind: z.literal('yearly'), variable: z.boolean() }),
  z
    .object({
      kind: z.literal('installments'),
      count: z.int().min(2, problem('tooFewInstallments')).max(MAX_INSTALLMENTS),
      /** Which installment the first month holds: 4 when three were paid before Hestia. */
      startAt: z.int().min(1),
      amountIs: z.enum(['total', 'each']),
    })
    .refine(({ count, startAt }) => startAt <= count, {
      message: problem('pastLastInstallment'),
      path: ['startAt'],
    }),
]);

const entryFields = {
  description: text(80, 'missingDescription'),
  amount: amountSchema,
  /** The month the entry weighs on: for a card, the month its bill is due. */
  month: monthSchema,
  date: dateSchema.nullable(),
  categoryId: idSchema.nullable(),
  paymentMethodId: idSchema.nullable(),
  note: optionalText(280),
  paid: z.boolean(),
};

const endsAfterStart = ({
  month,
  repeat,
}: {
  month: string;
  repeat?: z.infer<typeof repeatSchema>;
}) => repeat?.kind !== 'monthly' || (repeat.until ?? month) >= month;
const endsBeforeStart = { message: problem('endsBeforeStart'), path: ['repeat.until'] };

export const createEntrySchema = z
  .object({ ...entryFields, direction: directionSchema, repeat: repeatSchema })
  .refine(endsAfterStart, endsBeforeStart);
export const scopeSchema = z.enum(['this', 'following']);
export const updateEntrySchema = z
  .object({
    ...entryFields,
    scope: scopeSchema,
    /** Only for an entry that does not repeat yet: what it is, and whether it starts repeating. */
    direction: directionSchema.optional(),
    repeat: repeatSchema.optional(),
  })
  .refine(endsAfterStart, endsBeforeStart);
export const deleteEntryQuerySchema = z.object({ scope: scopeSchema });
export const setPaidSchema = z.object({ paid: z.boolean() });
export const payBillSchema = z.object({ paymentMethodId: idSchema, paid: z.boolean() });
export const forecastQuerySchema = z.object({ from: monthSchema, to: monthSchema });
export const importSchema = z.object({
  /** Made up by the browser, so that sending the same import twice adds it once. */
  id: idSchema,
  openingBalance: balanceSchema.nullable(),
  entries: z
    .array(
      z.object({
        month: monthSchema,
        direction: directionSchema,
        description: text(80, 'missingDescription'),
        amount: amountSchema,
        paid: z.boolean(),
        category: optionalText(40).nullable(),
        paymentMethod: optionalText(40).nullable(),
      }),
    )
    .min(1, problem('nothingToImport'))
    .max(5000, problem('tooManyEntries')),
});

export type RepeatInput = z.infer<typeof repeatSchema>;
export type CreateEntryInput = z.infer<typeof createEntrySchema>;
export type UpdateEntryInput = z.infer<typeof updateEntrySchema>;
export type EntryScope = z.infer<typeof scopeSchema>;
export type PayBillInput = z.infer<typeof payBillSchema>;
export type ImportInput = z.infer<typeof importSchema>;

export type EntryRepeat =
  | { kind: 'once' }
  | { kind: 'monthly'; seriesId: string; variable: boolean; until: string | null }
  | { kind: 'yearly'; seriesId: string; variable: boolean }
  | { kind: 'installments'; seriesId: string; number: number; count: number };

export interface Entry {
  id: string;
  direction: 'income' | 'expense';
  description: string;
  amount: number;
  month: string;
  date: string | null;
  categoryId: string | null;
  paymentMethodId: string | null;
  note: string;
  paid: boolean;
  /** A value nobody confirmed yet, copied from the month before. */
  estimated: boolean;
  repeat: EntryRepeat;
}
export interface MonthView {
  balance: MonthBalance;
  /** Expenses of the month before by category, to compare. */
  previousByCategory: Record<string, number>;
  entries: Entry[];
  /** In the current month: the earlier ones with something still not paid or received. */
  unsettled: { month: string; count: number }[];
  /** What comes back every year but not this month: the next time of each, soonest first. */
  resting: Entry[];
}
export type SeriesKind = Exclude<RepeatInput['kind'], 'once'>;
export interface Series {
  id: string;
  kind: SeriesKind;
  direction: 'income' | 'expense';
  description: string;
  amount: number;
  variable: boolean;
  categoryId: string | null;
  paymentMethodId: string | null;
  startMonth: string;
  /** The last month it appears in; null when it goes on for good. */
  endMonth: string | null;
  installmentCount: number | null;
  /** Entries still to be paid from the current month on, and how much they add up to. */
  remainingCount: number;
  remainingAmount: number;
  nextEntryId: string | null;
  nextMonth: string | null;
}
export interface ImportResult {
  imported: number;
}
