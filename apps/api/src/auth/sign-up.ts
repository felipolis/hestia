import type { EmailCodeInput, Locale, SignUpInput, Ticket } from '@hestia/contracts';
import { Injectable } from '@nestjs/common';
import { sql } from 'kysely';
import { Database } from '../database/database.js';
import { EmailSender } from '../emails/email-sender.js';
import { RateLimiter } from '../security/rate-limiter.js';
import { Refusal } from '../security/refusal.js';
import { Secrets } from '../security/secrets.js';
import { addStarterSetup } from '../setup/starter-setup.js';
import { Accounts } from './accounts.js';
import type { Client } from './client.js';
import { Tickets } from './tickets.js';

@Injectable()
export class SignUp {
  constructor(
    private readonly database: Database,
    private readonly accounts: Accounts,
    private readonly tickets: Tickets,
    private readonly emails: EmailSender,
    private readonly secrets: Secrets,
    private readonly limiter: RateLimiter,
  ) {}

  /** Answers the same whether or not the e-mail has an account; only its owner finds out. */
  async start({ name, email, password }: SignUpInput, client: Client): Promise<Ticket> {
    await this.limiter.hit(`sign-up:${client.address}`, { hits: 20, minutes: 60 });
    await this.limiter.hitEmail('sign-up', email, client.address);
    const passwordHash = await this.accounts.hashNewPassword(password, { name, email });
    const existing = await this.accounts.findByEmail(email);
    const code = this.secrets.newSixDigits();
    const ticketId = await this.database.transaction().execute(async (transaction) => {
      const message = existing
        ? ({ kind: 'already-registered' } as const)
        : ({ kind: 'code', purpose: 'sign-up', code } as const);
      await this.emails.send(transaction, existing ?? { email, locale: client.locale }, message);
      return this.tickets.open(transaction, {
        purpose: 'sign-up',
        // Without a code, no answer opens it.
        ...(!existing && { code }),
        payload: { name, email, passwordHash, locale: client.locale },
      });
    });
    return { ticketId };
  }

  /** The account only exists once the e-mail is proved. */
  async finish({ ticketId, code }: EmailCodeInput): Promise<string> {
    const { payload } = await this.tickets.attemptCode('sign-up', ticketId, code);
    const { name = '', email = '', passwordHash = '' } = payload;
    const locale = payload.locale as Locale;
    return this.database.transaction().execute(async (transaction) => {
      await this.tickets.consume(transaction, ticketId);
      const user = await transaction
        .insertInto('users')
        .values({
          ...{ name, email, locale },
          password_hash: passwordHash,
          terms_accepted_at: sql`now()`,
        })
        .onConflict((conflict) => conflict.column('email').doNothing())
        .returning('id')
        .executeTakeFirst();
      if (!user) throw new Refusal('WRONG_CODE');
      await addStarterSetup(transaction, user.id, locale);
      return user.id;
    });
  }
}
