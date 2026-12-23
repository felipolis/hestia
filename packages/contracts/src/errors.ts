/** Every refusal the API gives. The words for each one live in the site, in every language. */
export const ERROR_CODES = [
  'INVALID_INPUT',
  'NOT_FOUND',
  'NOT_SIGNED_IN',
  'WRONG_CREDENTIALS',
  'WRONG_CODE',
  'CODE_EXHAUSTED',
  'WEAK_PASSWORD',
  'PASSKEY_REFUSED',
  'CONFIRM_IDENTITY',
  'TOO_MANY_ATTEMPTS',
  'FOREIGN_ORIGIN',
  'NAME_TAKEN',
  'IN_USE',
  'LIMIT_REACHED',
  'UNEXPECTED',
] as const;
export type ErrorCode = (typeof ERROR_CODES)[number];

/** What may be wrong with one field. */
export const FIELD_PROBLEMS = [
  'invalid',
  'invalidMonth',
  'invalidDate',
  'invalidAmount',
  'invalidEmail',
  'invalidDay',
  'negativeAmount',
  'amountTooHigh',
  'tooShort',
  'tooLong',
  'forbiddenCharacter',
  'missingPassword',
  'missingPersonName',
  'missingName',
  'missingDescription',
  'sixDigits',
  'termsNotAccepted',
  'tooFewInstallments',
  'pastLastInstallment',
  'endsBeforeStart',
  'nothingToImport',
  'tooManyEntries',
  'weakPassword',
  'monthTooFar',
  'nameTaken',
] as const;
export type FieldProblemCode = (typeof FIELD_PROBLEMS)[number];
export interface FieldProblem {
  code: FieldProblemCode;
  /** The smallest or largest accepted, when the problem is one of size. */
  limit?: number;
}

export interface ErrorBody {
  code: ErrorCode;
  /** The problem of each refused field, by its path. */
  fields?: Record<string, FieldProblem>;
}

interface Issue {
  message: string;
  path?: readonly (PropertyKey | { key: PropertyKey })[] | undefined;
  minimum?: number | bigint;
  maximum?: number | bigint;
}

/** Reads what a schema found wrong. The schemas here give a code in the place of a message. */
export function toFieldProblems(issues: readonly Issue[]): Record<string, FieldProblem> {
  const fields: Record<string, FieldProblem> = {};
  for (const { message, path = [], minimum, maximum } of issues) {
    const name = path.map((part) => String(typeof part === 'object' ? part.key : part)).join('.');
    const code = FIELD_PROBLEMS.find((known) => known === message) ?? 'invalid';
    const limit = maximum ?? minimum;
    fields[name] ??= { code, ...(limit !== undefined && { limit: Number(limit) }) };
  }
  return fields;
}

/** Checks the code while it is being written: a schema takes any text. */
export const problem = (code: FieldProblemCode): FieldProblemCode => code;
