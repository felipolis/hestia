import type { Locale, SignInInput, SignInResult, SignInSecondStepInput } from '@hestia/contracts';
import { Injectable } from '@nestjs/common';
import { sql } from 'kysely';
import { type Connection, Database } from '../database/database.js';
import { EmailSender, type Recipient } from '../emails/email-sender.js';
import { PasswordHasher } from '../security/password-hasher.js';
import { RateLimiter } from '../security/rate-limiter.js';
import { Refusal } from '../security/refusal.js';
import { Secrets } from '../security/secrets.js';
import { Accounts } from './accounts.js';
import type { Client } from './client.js';
import { DEVICE_DAYS } from './cookies.js';
import { SecondFactor } from './second-factor.js';
import { Sessions } from './sessions.js';
import { Tickets } from './tickets.js';

/** What the browser keeps once someone is in. */
export interface SignedIn {
  sessionToken: string;
  deviceToken: string;
  locale: Locale;
}

export type PasswordOutcome =
  { signedIn: SignedIn } | { next: Extract<SignInResult, { status: 'second-step' }> };

@Injectable()
export class SignIn {
  constructor(
    private readonly database: Database,
    private readonly accounts: Accounts,
    private readonly tickets: Tickets,
    private readonly sessions: Sessions,
    private readonly secondFactor: SecondFactor,
    private readonly emails: EmailSender,
    private readonly secrets: Secrets,
    private readonly hasher: PasswordHasher,
    private readonly limiter: RateLimiter,
  ) {}

  async withPassword(
    { email, password }: SignInInput,
    client: Client,
    deviceToken: string | undefined,
  ): Promise<PasswordOutcome> {
    await this.limiter.hit(`sign-in:${client.address}`, { hits: 50, minutes: 15 });
    // With the address in the key, a stranger failing on purpose does not lock the owner out.
    await this.limiter.hit(`sign-in:${email}:${client.address}`, { hits: 10, minutes: 15 });
    const user = await this.accounts.findByEmail(email);
    const known = user !== undefined && (await this.isKnownDevice(user.id, deviceToken));
    // Someone guessing from many places. A browser the owner already used is never held back.
    if (!known) await this.limiter.hit(`sign-in:${email}`, { hits: 500, minutes: 60 });

    const matches = await this.hasher.verify(password, user?.password_hash);
    if (!user || !matches) throw new Refusal('WRONG_CREDENTIALS');
    if (!known && !user.authenticator_secret) {
      await this.limiter.hit(`sign-in-code:${user.id}`, { hits: 10, minutes: 60 });
    }

    return this.database.transaction().execute(async (transaction) => {
      const current = await this.accounts.lock(transaction, user.id);
      // The password changed since it was checked: the old one no longer opens anything.
      if (current.password_hash !== user.password_hash) throw new Refusal('WRONG_CREDENTIALS');
      if (current.authenticator_secret) {
        const ticketId = await this.tickets.open(transaction, {
          purpose: 'sign-in-authenticator',
          userId: user.id,
        });
        return { next: { status: 'second-step', ticketId, method: 'authenticator' } };
      }
      if (known) return { signedIn: await this.complete(transaction, user, client, deviceToken) };
      const code = this.secrets.newSixDigits();
      await this.emails.send(transaction, user, { kind: 'code', purpose: 'sign-in', code });
      const ticketId = await this.tickets.open(transaction, {
        purpose: 'sign-in-email',
        userId: user.id,
        code,
      });
      return { next: { status: 'second-step', ticketId, method: 'email' } };
    });
  }

  async withSecondStep(
    input: SignInSecondStepInput,
    client: Client,
    deviceToken: string | undefined,
  ): Promise<SignedIn> {
    const ticket =
      input.method === 'email'
        ? await this.tickets.attemptCode('sign-in-email', input.ticketId, input.code)
        : await this.tickets.attempt('sign-in-authenticator', input.ticketId);
    const owner = await this.accounts.getById(ticket.userId ?? '');
    if (input.method !== 'email') {
      await this.secondFactor.countAttempt(owner, 'sign-in');
    }
    return this.database.transaction().execute(async (transaction) => {
      const user = await this.accounts.lock(transaction, owner.id);
      if (input.method === 'authenticator') {
        await this.secondFactor.useAuthenticatorCode(transaction, user.id, input.code);
      } else if (input.method === 'recovery') {
        await this.secondFactor.useRecoveryCode(transaction, user, input.code);
      }
      await this.tickets.consume(transaction, ticket.id);
      return this.complete(transaction, user, client, deviceToken);
    });
  }

  /** Opens the session, remembers the browser and warns the owner when it is a new one. */
  async complete(
    connection: Connection,
    user: Recipient & { id: string },
    client: Client,
    deviceToken: string | undefined,
    { firstTime = false } = {},
  ): Promise<SignedIn> {
    const known = await this.isKnownDevice(user.id, deviceToken, connection);
    if (!known && !firstTime) {
      await this.accounts.notify(connection, user, 'new-device', client.device);
    }
    // A token that lost its trust never gets it back: a copy of it may be in other hands.
    const token = known && deviceToken ? deviceToken : this.secrets.newToken();
    const tokenHash = this.secrets.hashToken(token);
    await connection
      .insertInto('known_devices')
      .values({ user_id: user.id, token_hash: tokenHash })
      .onConflict((conflict) =>
        conflict.columns(['user_id', 'token_hash']).doUpdateSet({ last_seen_at: sql`now()` }),
      )
      .execute();
    const sessionToken = await this.sessions.open(connection, user.id, client.device, tokenHash);
    return { sessionToken, deviceToken: token, locale: user.locale };
  }

  private async isKnownDevice(
    userId: string,
    token: string | undefined,
    connection: Connection = this.database,
  ): Promise<boolean> {
    if (!token) return false;
    const device = await connection
      .selectFrom('known_devices')
      .select('user_id')
      .where('user_id', '=', userId)
      .where('token_hash', '=', this.secrets.hashToken(token))
      .where('last_seen_at', '>', sql<Date>`now() - make_interval(days => ${DEVICE_DAYS})`)
      .executeTakeFirst();
    return device !== undefined;
  }
}
