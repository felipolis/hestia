import type { PasswordResetInput, PasswordResetResult, Ticket } from '@hestia/contracts';
import { Injectable } from '@nestjs/common';
import { Database } from '../database/database.js';
import { EmailSender } from '../emails/email-sender.js';
import { RateLimiter } from '../security/rate-limiter.js';
import { Secrets } from '../security/secrets.js';
import { Accounts } from './accounts.js';
import type { Client } from './client.js';
import { SecondFactor } from './second-factor.js';
import { Tickets } from './tickets.js';

@Injectable()
export class PasswordReset {
  constructor(
    private readonly database: Database,
    private readonly accounts: Accounts,
    private readonly tickets: Tickets,
    private readonly secondFactor: SecondFactor,
    private readonly emails: EmailSender,
    private readonly secrets: Secrets,
    private readonly limiter: RateLimiter,
  ) {}

  /** Answers the same whether or not the e-mail has an account. */
  async start(email: string, client: Client): Promise<Ticket> {
    await this.limiter.hit(`password-reset:${client.address}`, { hits: 20, minutes: 60 });
    await this.limiter.hitEmail('password-reset', email, client.address);
    const user = await this.accounts.findByEmail(email);
    const code = this.secrets.newSixDigits();
    const ticketId = await this.database.transaction().execute(async (transaction) => {
      const message = user
        ? ({ kind: 'code', purpose: 'password-reset', code } as const)
        : ({ kind: 'no-account' } as const);
      await this.emails.send(transaction, user ?? { email, locale: client.locale }, message);
      return this.tickets.open(transaction, {
        purpose: 'password-reset',
        ...(user && { userId: user.id, code }),
      });
    });
    return { ticketId };
  }

  /** The e-mail alone never gets past the authenticator: whoever has one must show it here too. */
  async finish(input: PasswordResetInput): Promise<PasswordResetResult> {
    const ticket = await this.tickets.attemptCode('password-reset', input.ticketId, input.code);
    const user = await this.accounts.getById(ticket.userId ?? '');
    const secondFactor = input.secondFactor?.replace(/\s/g, '');
    if (user.authenticator_secret && !secondFactor) return { status: 'second-factor-required' };
    const passwordHash = await this.accounts.hashNewPassword(input.password, user);
    if (user.authenticator_secret) await this.secondFactor.countAttempt(user, 'password-reset');
    await this.database.transaction().execute(async (transaction) => {
      await this.accounts.lock(transaction, user.id);
      if (user.authenticator_secret && secondFactor) {
        if (/^\d{6}$/.test(secondFactor)) {
          await this.secondFactor.useAuthenticatorCode(transaction, user.id, secondFactor);
        } else {
          await this.secondFactor.useRecoveryCode(transaction, user, secondFactor);
        }
      }
      await this.tickets.consume(transaction, ticket.id);
      // Whoever got in with the old password may have left a passkey behind.
      await transaction.deleteFrom('passkeys').where('user_id', '=', user.id).execute();
      await this.accounts.setPassword(transaction, user, passwordHash, {
        notice: 'password-reset',
      });
    });
    return { status: 'done' };
  }
}
