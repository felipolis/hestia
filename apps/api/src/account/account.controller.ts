import {
  type AuthenticatorSetup,
  authenticatorCodeSchema,
  type ConfirmIdentityInput,
  changeEmailSchema,
  changePasswordSchema,
  confirmIdentitySchema,
  type EmailCodeInput,
  emailCodeSchema,
  idParamSchema,
  type Locale,
  type Me,
  type PasskeyCeremony,
  type PasskeyRegistrationInput,
  type PasskeySummary,
  passkeyRegistrationSchema,
  type RecoveryCodes,
  type SessionSummary,
  type Ticket,
  updateLocaleSchema,
  updateProfileSchema,
} from '@hestia/contracts';
import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Put,
  Res,
} from '@nestjs/common';
import type { Response } from 'express';
import { Accounts } from '../auth/accounts.js';
import { Cookies } from '../auth/cookies.js';
import { Passkeys } from '../auth/passkeys.js';
import { CurrentSession, RecentlyConfirmed } from '../auth/session.guard.js';
import type { Session } from '../auth/sessions.js';
import { AccountService } from './account.service.js';

@Controller('account')
export class AccountController {
  constructor(
    private readonly account: AccountService,
    private readonly accounts: Accounts,
    private readonly passkeys: Passkeys,
    private readonly cookies: Cookies,
  ) {}

  @Get()
  describe(@CurrentSession() session: Session): Promise<Me> {
    return this.account.describe(session);
  }

  @HttpCode(HttpStatus.NO_CONTENT)
  @Patch()
  rename(
    @CurrentSession() session: Session,
    @Body({ schema: updateProfileSchema }) { name }: { name: string },
  ): Promise<void> {
    return this.account.rename(session.userId, name);
  }

  @HttpCode(HttpStatus.NO_CONTENT)
  @Put('locale')
  async changeLocale(
    @CurrentSession() session: Session,
    @Body({ schema: updateLocaleSchema }) { locale }: { locale: Locale },
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    await this.account.changeLocale(session.userId, locale);
    this.cookies.writeLocale(response, locale);
  }

  @RecentlyConfirmed()
  @HttpCode(HttpStatus.NO_CONTENT)
  @Delete()
  async delete(
    @CurrentSession() session: Session,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    await this.accounts.delete(session.userId);
    this.cookies.clearSession(response);
  }

  @RecentlyConfirmed()
  @Header('Content-Disposition', 'attachment; filename="hestia.json"')
  @Get('export')
  export(@CurrentSession() session: Session): Promise<Record<string, unknown>> {
    return this.account.export(session);
  }

  @HttpCode(HttpStatus.NO_CONTENT)
  @Post('confirm-identity')
  confirmIdentity(
    @CurrentSession() session: Session,
    @Body({ schema: confirmIdentitySchema }) input: ConfirmIdentityInput,
  ): Promise<void> {
    return this.account.confirmIdentity(session, input);
  }

  @RecentlyConfirmed()
  @HttpCode(HttpStatus.NO_CONTENT)
  @Put('password')
  changePassword(
    @CurrentSession() session: Session,
    @Body({ schema: changePasswordSchema }) { password }: { password: string },
  ): Promise<void> {
    return this.account.changePassword(session, password);
  }

  @RecentlyConfirmed()
  @Post('email')
  startEmailChange(
    @CurrentSession() session: Session,
    @Body({ schema: changeEmailSchema }) { email }: { email: string },
  ): Promise<Ticket> {
    return this.account.startEmailChange(session.userId, email);
  }

  @RecentlyConfirmed()
  @HttpCode(HttpStatus.NO_CONTENT)
  @Post('email/code')
  finishEmailChange(
    @CurrentSession() session: Session,
    @Body({ schema: emailCodeSchema }) input: EmailCodeInput,
  ): Promise<void> {
    return this.account.finishEmailChange(session.userId, input);
  }

  @RecentlyConfirmed()
  @Post('authenticator')
  startAuthenticator(@CurrentSession() session: Session): Promise<AuthenticatorSetup> {
    return this.account.startAuthenticator(session.userId);
  }

  @RecentlyConfirmed()
  @Post('authenticator/code')
  async enableAuthenticator(
    @CurrentSession() session: Session,
    @Body({ schema: authenticatorCodeSchema }) { code }: { code: string },
  ): Promise<RecoveryCodes> {
    return { codes: await this.account.enableAuthenticator(session, code) };
  }

  @RecentlyConfirmed()
  @HttpCode(HttpStatus.NO_CONTENT)
  @Delete('authenticator')
  disableAuthenticator(@CurrentSession() session: Session): Promise<void> {
    return this.account.disableAuthenticator(session.userId);
  }

  @RecentlyConfirmed()
  @Post('recovery-codes')
  async renewRecoveryCodes(@CurrentSession() session: Session): Promise<RecoveryCodes> {
    return { codes: await this.account.renewRecoveryCodes(session.userId) };
  }

  @Get('passkeys')
  listPasskeys(@CurrentSession() session: Session): Promise<PasskeySummary[]> {
    return this.account.listPasskeys(session.userId);
  }

  @RecentlyConfirmed()
  @Post('passkeys')
  startPasskey(@CurrentSession() session: Session): Promise<PasskeyCeremony> {
    return this.passkeys.startRegistration(session.userId);
  }

  @RecentlyConfirmed()
  @HttpCode(HttpStatus.NO_CONTENT)
  @Post('passkeys/answer')
  finishPasskey(
    @CurrentSession() session: Session,
    @Body({ schema: passkeyRegistrationSchema }) input: PasskeyRegistrationInput,
  ): Promise<void> {
    return this.passkeys.finishRegistration(session.userId, input);
  }

  @RecentlyConfirmed()
  @HttpCode(HttpStatus.NO_CONTENT)
  @Delete('passkeys/:id')
  removePasskey(
    @CurrentSession() session: Session,
    @Param({ schema: idParamSchema }) { id }: { id: string },
  ): Promise<void> {
    return this.passkeys.remove(session.userId, id);
  }

  @Get('sessions')
  listSessions(@CurrentSession() session: Session): Promise<SessionSummary[]> {
    return this.account.listSessions(session);
  }

  @HttpCode(HttpStatus.NO_CONTENT)
  @Delete('sessions')
  closeOtherSessions(@CurrentSession() session: Session): Promise<void> {
    return this.account.closeOtherSessions(session);
  }

  @HttpCode(HttpStatus.NO_CONTENT)
  @Delete('sessions/:id')
  closeSession(
    @CurrentSession() session: Session,
    @Param({ schema: idParamSchema }) { id }: { id: string },
  ): Promise<void> {
    return this.account.closeSession(session.userId, id);
  }
}
