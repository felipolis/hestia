import {
  type EmailCodeInput,
  emailCodeSchema,
  type PasskeyCeremony,
  type PasskeyResponseInput,
  type PasswordResetInput,
  type PasswordResetResult,
  passkeyResponseSchema,
  passwordResetRequestSchema,
  passwordResetSchema,
  type SignInInput,
  type SignInResult,
  type SignInSecondStepInput,
  type SignUpInput,
  signInSchema,
  signInSecondStepSchema,
  signUpSchema,
  type Ticket,
} from '@hestia/contracts';
import { Body, Controller, HttpCode, HttpStatus, Post, Req, Res } from '@nestjs/common';
import type { Request, Response } from 'express';
import { Database } from '../database/database.js';
import { RateLimiter } from '../security/rate-limiter.js';
import { Accounts } from './accounts.js';
import { type Client, FromClient } from './client.js';
import { Cookies } from './cookies.js';
import { Passkeys } from './passkeys.js';
import { PasswordReset } from './password-reset.js';
import { CurrentSession, Public } from './session.guard.js';
import { type Session, Sessions } from './sessions.js';
import { type SignedIn, SignIn } from './sign-in.js';
import { SignUp } from './sign-up.js';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly database: Database,
    private readonly accounts: Accounts,
    private readonly signUp: SignUp,
    private readonly signIn: SignIn,
    private readonly passwordReset: PasswordReset,
    private readonly passkeys: Passkeys,
    private readonly sessions: Sessions,
    private readonly cookies: Cookies,
    private readonly limiter: RateLimiter,
  ) {}

  @Public()
  @Post('sign-up')
  startSignUp(
    @Body({ schema: signUpSchema }) input: SignUpInput,
    @FromClient() client: Client,
  ): Promise<Ticket> {
    return this.signUp.start(input, client);
  }

  @Public()
  @Post('sign-up/code')
  async finishSignUp(
    @Body({ schema: emailCodeSchema }) input: EmailCodeInput,
    @FromClient() client: Client,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<SignInResult> {
    await this.countCode(client);
    const user = await this.accounts.getById(await this.signUp.finish(input));
    const deviceToken = this.cookies.readDevice(request);
    const signedIn = await this.database
      .transaction()
      .execute((transaction) =>
        this.signIn.complete(transaction, user, client, deviceToken, { firstTime: true }),
      );
    return this.welcome(response, signedIn);
  }

  @Public()
  @HttpCode(HttpStatus.OK)
  @Post('sign-in')
  async startSignIn(
    @Body({ schema: signInSchema }) input: SignInInput,
    @FromClient() client: Client,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<SignInResult> {
    const outcome = await this.signIn.withPassword(input, client, this.cookies.readDevice(request));
    return 'signedIn' in outcome ? this.welcome(response, outcome.signedIn) : outcome.next;
  }

  @Public()
  @HttpCode(HttpStatus.OK)
  @Post('sign-in/second-step')
  async finishSignIn(
    @Body({ schema: signInSecondStepSchema }) input: SignInSecondStepInput,
    @FromClient() client: Client,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<SignInResult> {
    await this.countCode(client);
    const deviceToken = this.cookies.readDevice(request);
    return this.welcome(response, await this.signIn.withSecondStep(input, client, deviceToken));
  }

  @Public()
  @Post('passkey')
  startPasskeySignIn(@FromClient() client: Client): Promise<PasskeyCeremony> {
    return this.passkeys.startSignIn(client);
  }

  @Public()
  @HttpCode(HttpStatus.OK)
  @Post('passkey/answer')
  async finishPasskeySignIn(
    @Body({ schema: passkeyResponseSchema }) input: PasskeyResponseInput,
    @FromClient() client: Client,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<SignInResult> {
    const deviceToken = this.cookies.readDevice(request);
    return this.welcome(response, await this.passkeys.finishSignIn(input, client, deviceToken));
  }

  @Public()
  @Post('password-reset')
  startPasswordReset(
    @Body({ schema: passwordResetRequestSchema }) { email }: { email: string },
    @FromClient() client: Client,
  ): Promise<Ticket> {
    return this.passwordReset.start(email, client);
  }

  @Public()
  @HttpCode(HttpStatus.OK)
  @Post('password-reset/code')
  async finishPasswordReset(
    @Body({ schema: passwordResetSchema }) input: PasswordResetInput,
    @FromClient() client: Client,
  ): Promise<PasswordResetResult> {
    await this.countCode(client);
    return this.passwordReset.finish(input);
  }

  @HttpCode(HttpStatus.NO_CONTENT)
  @Post('sign-out')
  async signOut(
    @CurrentSession() session: Session,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    await this.sessions.close(this.database, session.userId, session.id);
    this.cookies.clearSession(response);
  }

  /** Each ticket takes few guesses; this stops someone from trying many tickets. */
  private async countCode(client: Client): Promise<void> {
    await this.limiter.hit(`answers:${client.address}`, { hits: 60, minutes: 15 });
  }

  private welcome(
    response: Response,
    { sessionToken, deviceToken, locale }: SignedIn,
  ): SignInResult {
    this.cookies.writeSession(response, sessionToken);
    this.cookies.writeDevice(response, deviceToken);
    this.cookies.writeLocale(response, locale);
    return { status: 'signed-in' };
  }
}
