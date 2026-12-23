import { isMonth, MAX_CENTS } from '@hestia/money';
import { z } from 'zod';
import { type FieldProblemCode, problem } from './errors.js';

export const idSchema = z.uuid();
export const monthSchema = z
  .string()
  .refine(isMonth, problem('invalidMonth'))
  .meta({ example: '2026-12' });
export const dateSchema = z.iso
  .date(problem('invalidDate'))
  .refine((date) => date >= '2000-01-01' && date <= '2099-12-31', problem('invalidDate'));
export const amountSchema = z
  .int(problem('invalidAmount'))
  .min(0, problem('negativeAmount'))
  .max(MAX_CENTS, problem('amountTooHigh'))
  .meta({ description: 'Whole cents', example: 9240 });
export const balanceSchema = z.int(problem('invalidAmount')).min(-MAX_CENTS).max(MAX_CENTS);
export const directionSchema = z.enum(['income', 'expense']);

export const idParamSchema = z.object({ id: idSchema });
export const monthParamSchema = z.object({ month: monthSchema });

export function optionalText(max: number) {
  return (
    z
      .string()
      .trim()
      .max(max, problem('tooLong'))
      // PostgreSQL keeps every character but this one.
      .refine((value) => !value.includes('\0'), problem('forbiddenCharacter'))
  );
}

export function text(max: number, whenEmpty: FieldProblemCode) {
  return optionalText(max).min(1, whenEmpty);
}

export type Direction = z.infer<typeof directionSchema>;
