import {
  type CanActivate,
  createParamDecorator,
  type ExecutionContext,
  Injectable,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { Refusal } from '../security/refusal.js';
import { Cookies } from './cookies.js';
import { type Session, Sessions } from './sessions.js';

const CONFIRMED_MINUTES = 10;
const PUBLIC = 'public';
const CONFIRMED = 'confirmed';

interface SignedInRequest extends Request {
  session?: Session;
}

/** Opens a route to people who are not signed in. Every other route is closed by default. */
export const Public = () => SetMetadata(PUBLIC, true);

/** Asks for a proof of identity given in the last minutes. */
export const RecentlyConfirmed = () => SetMetadata(CONFIRMED, true);

export const CurrentSession = createParamDecorator(
  (_: unknown, context: ExecutionContext): Session => {
    const { session } = context.switchToHttp().getRequest<SignedInRequest>();
    if (!session) throw new Refusal('NOT_SIGNED_IN');
    return session;
  },
);

@Injectable()
export class SessionGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly cookies: Cookies,
    private readonly sessions: Sessions,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (this.isMarked(PUBLIC, context)) return true;
    const request = context.switchToHttp().getRequest<SignedInRequest>();
    const token = this.cookies.readSession(request);
    const session = token ? await this.sessions.find(token) : null;
    if (!session) throw new Refusal('NOT_SIGNED_IN');
    if (
      this.isMarked(CONFIRMED, context) &&
      Date.now() - session.confirmedAt.getTime() > CONFIRMED_MINUTES * 60_000
    ) {
      throw new Refusal('CONFIRM_IDENTITY');
    }
    request.session = session;
    return true;
  }

  private isMarked(mark: string, context: ExecutionContext): boolean {
    return (
      this.reflector.getAllAndOverride<boolean>(mark, [context.getHandler(), context.getClass()]) ??
      false
    );
  }
}
