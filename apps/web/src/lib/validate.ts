import { toFieldProblems } from '@hestia/contracts';
import type { ZodType } from 'zod';
import { Problem } from './problem';

/** Checks on the spot what the API would refuse, with the same rules and the same words. */
export function validate<Output>(schema: ZodType<Output>, input: unknown): Output {
  const result = schema.safeParse(input);
  if (result.success) return result.data;
  throw new Problem('INVALID_INPUT', { fields: toFieldProblems(result.error.issues) });
}
