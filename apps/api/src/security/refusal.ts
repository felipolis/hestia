import type { ErrorBody, ErrorCode, FieldProblem } from '@hestia/contracts';
import { HttpException, HttpStatus } from '@nestjs/common';

const STATUS: Record<ErrorCode, HttpStatus> = {
  INVALID_INPUT: HttpStatus.BAD_REQUEST,
  NOT_FOUND: HttpStatus.NOT_FOUND,
  NOT_SIGNED_IN: HttpStatus.UNAUTHORIZED,
  WRONG_CREDENTIALS: HttpStatus.UNPROCESSABLE_ENTITY,
  WRONG_CODE: HttpStatus.UNPROCESSABLE_ENTITY,
  CODE_EXHAUSTED: HttpStatus.UNPROCESSABLE_ENTITY,
  WEAK_PASSWORD: HttpStatus.UNPROCESSABLE_ENTITY,
  PASSKEY_REFUSED: HttpStatus.UNPROCESSABLE_ENTITY,
  CONFIRM_IDENTITY: HttpStatus.FORBIDDEN,
  TOO_MANY_ATTEMPTS: HttpStatus.TOO_MANY_REQUESTS,
  FOREIGN_ORIGIN: HttpStatus.FORBIDDEN,
  NAME_TAKEN: HttpStatus.CONFLICT,
  IN_USE: HttpStatus.CONFLICT,
  LIMIT_REACHED: HttpStatus.CONFLICT,
  UNEXPECTED: HttpStatus.INTERNAL_SERVER_ERROR,
};

/** A request the server understood and will not do, with a code the site puts in words. */
export class Refusal extends HttpException {
  constructor(code: ErrorCode, fields?: Record<string, FieldProblem>) {
    const body: ErrorBody = { code, ...(fields && { fields }) };
    super(body, STATUS[code]);
  }
}
