import { z } from 'zod';
import { categoryIconSchema, colorSchema } from './appearance.js';
import type { Currency } from './currency.js';
import { problem } from './errors.js';
import { balanceSchema, directionSchema, text } from './primitives.js';

export const PAYMENT_KINDS = ['credit_card', 'pix', 'boleto', 'debit', 'cash', 'transfer'] as const;

const daySchema = z.int().min(1, problem('invalidDay')).max(31, problem('invalidDay'));
const paymentMethodFields = {
  name: text(40, 'missingName'),
  color: colorSchema,
};

export const paymentMethodInputSchema = z.discriminatedUnion('kind', [
  z.object({
    ...paymentMethodFields,
    kind: z.literal('credit_card'),
    closingDay: daySchema,
    dueDay: daySchema,
  }),
  z.object({
    ...paymentMethodFields,
    kind: z.enum(PAYMENT_KINDS).exclude(['credit_card']),
  }),
]);
export const categoryInputSchema = z.object({
  name: text(40, 'missingName'),
  direction: directionSchema,
  icon: categoryIconSchema,
  color: colorSchema,
});
export const archiveSchema = z.object({ archived: z.boolean() });
export const homeSettingsSchema = z.object({ openingBalance: balanceSchema });

export type PaymentKind = (typeof PAYMENT_KINDS)[number];
export type PaymentMethodInput = z.infer<typeof paymentMethodInputSchema>;
export type CategoryInput = z.infer<typeof categoryInputSchema>;
export type HomeSettingsInput = z.infer<typeof homeSettingsSchema>;

export interface PaymentMethod {
  id: string;
  kind: PaymentKind;
  name: string;
  color: CategoryInput['color'];
  closingDay: number | null;
  dueDay: number | null;
  archived: boolean;
}
export interface Category extends CategoryInput {
  id: string;
  archived: boolean;
}
export interface HomeSetup {
  currency: Currency;
  openingBalance: number;
  onboarded: boolean;
  paymentMethods: PaymentMethod[];
  categories: Category[];
}
