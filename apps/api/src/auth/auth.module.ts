import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { OriginGuard } from '../security/origin.guard.js';
import { Accounts } from './accounts.js';
import { AuthController } from './auth.controller.js';
import { Cookies } from './cookies.js';
import { Passkeys } from './passkeys.js';
import { PasswordReset } from './password-reset.js';
import { SecondFactor } from './second-factor.js';
import { SessionGuard } from './session.guard.js';
import { Sessions } from './sessions.js';
import { SignIn } from './sign-in.js';
import { SignUp } from './sign-up.js';
import { Tickets } from './tickets.js';

@Module({
  controllers: [AuthController],
  providers: [
    ...[
      Accounts,
      Cookies,
      Passkeys,
      PasswordReset,
      SecondFactor,
      Sessions,
      SignIn,
      SignUp,
      Tickets,
    ],
    // In this order, for every route of the API.
    { provide: APP_GUARD, useClass: OriginGuard },
    { provide: APP_GUARD, useClass: SessionGuard },
  ],
  exports: [Accounts, Cookies, Passkeys, SecondFactor, Sessions, Tickets],
})
export class AuthModule {}
