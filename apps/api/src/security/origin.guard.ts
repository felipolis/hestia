import { type CanActivate, type ExecutionContext, Injectable } from '@nestjs/common';
import type { Request } from 'express';
import { ApiEnvironment } from '../config/environment.js';
import { Refusal } from './refusal.js';

const READS = new Set(['GET', 'HEAD', 'OPTIONS']);

/** Another site cannot use the person's cookie to change anything (CSRF). */
@Injectable()
export class OriginGuard implements CanActivate {
  constructor(private readonly environment: ApiEnvironment) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    if (READS.has(request.method)) return true;
    if (request.headers.origin !== this.environment.siteUrl.origin) {
      throw new Refusal('FOREIGN_ORIGIN');
    }
    return true;
  }
}
