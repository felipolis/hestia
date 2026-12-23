import type { ErrorCode, FieldProblem } from '@hestia/contracts';

/** What the site finds by itself, without an answer from the API. */
type LocalCode =
  | 'OFFLINE'
  | 'PASSKEY_CANCELLED'
  | 'WRONG_PASSWORD'
  | 'FILE_TOO_LARGE'
  | 'FILE_UNREADABLE'
  | 'FILE_WITHOUT_MONTHS'
  | 'FILE_TOO_FAR_AHEAD';
export type ProblemCode = ErrorCode | LocalCode;

interface Details {
  fields?: Record<string, FieldProblem>;
  /** What fills the blanks of the sentence. */
  values?: Record<string, string>;
}

/** Something the person has to hear about. It carries a code: the words depend on the language. */
export class Problem extends Error {
  readonly code: ProblemCode;
  readonly fields: Record<string, FieldProblem>;
  readonly values: Record<string, string>;

  constructor(code: ProblemCode, { fields = {}, values = {} }: Details = {}) {
    super(code);
    this.code = code;
    this.fields = fields;
    this.values = values;
  }
}
