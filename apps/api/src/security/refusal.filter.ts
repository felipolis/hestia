import type { ErrorCode } from '@hestia/contracts';
import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  Logger,
} from '@nestjs/common';
import type { Response } from 'express';
import { Refusal } from './refusal.js';

const CODE_BY_STATUS: Record<number, ErrorCode> = {
  400: 'INVALID_INPUT',
  404: 'NOT_FOUND',
  413: 'INVALID_INPUT',
};

/** Answers every error in the same shape, and keeps what went wrong inside for the log only. */
@Catch()
export class RefusalFilter implements ExceptionFilter {
  private readonly logger = new Logger(RefusalFilter.name);

  catch(error: unknown, host: ArgumentsHost): void {
    const refusal = this.toRefusal(error);
    host
      .switchToHttp()
      .getResponse<Response>()
      .status(refusal.getStatus())
      .json(refusal.getResponse());
  }

  private toRefusal(error: unknown): Refusal {
    if (error instanceof Refusal) return error;
    const status =
      error instanceof HttpException
        ? error.getStatus()
        : // What Express itself refuses, like a body that is not JSON.
          ((error as { status?: number } | null)?.status ?? 500);
    const code = CODE_BY_STATUS[status];
    if (code) return new Refusal(code);
    this.logger.error(error instanceof Error ? error.stack : error);
    return new Refusal('UNEXPECTED');
  }
}
