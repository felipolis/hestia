import type {
  AuthenticatorSetup,
  ConfirmIdentityInput,
  EmailCodeInput,
  Locale,
  Me,
  PasskeySummary,
  SessionSummary,
  Ticket,
} from '@hestia/contracts';
import { Injectable } from '@nestjs/common';
import { sql } from 'kysely';
import { Accounts } from '../auth/accounts.js';
import { SecondFactor } from '../auth/second-factor.js';
import { type Session, Sessions } from '../auth/sessions.js';
import { Tickets } from '../auth/tickets.js';
import { Database } from '../database/database.js';
import { HomeDatabase } from '../database/home-database.js';
import { EmailSender } from '../emails/email-sender.js';
import { matchingStep, newAuthenticatorSecret, toBase32 } from '../security/authenticator.js';
import { PasswordHasher } from '../security/password-hasher.js';
import { RateLimiter } from '../security/rate-limiter.js';
import { Refusal } from '../security/refusal.js';
import { Secrets } from '../security/secrets.js';

@Injectable()
export class AccountService {
  constructor(
    private readonly database: Database,
    private readonly homes: HomeDatabase,
    private readonly accounts: Accounts,
    private readonly sessions: Sessions,
    private readonly tickets: Tickets,
    private readonly secondFactor: SecondFactor,
    private readonly emails: EmailSender,
    private readonly secrets: Secrets,
    private readonly hasher: PasswordHasher,
    private readonly limiter: RateLimiter,
  ) {}

  async describe({ userId, homeId }: Session): Promise<Me> {
    const user = await this.accounts.getById(userId);
    const passkeys = await this.listPasskeys(userId);
    const home = await this.homes.run(userId, (transaction) =>
      transaction
        .selectFrom('homes')
        .select('onboarded_at')
        .where('id', '=', homeId)
        .executeTakeFirstOrThrow(),
    );
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      locale: user.locale,
      onboarded: home.onboarded_at !== null,
      authenticatorEnabled: user.authenticator_secret !== null,
      hasPasskey: passkeys.length > 0,
    };
  }

  async rename(userId: string, name: string): Promise<void> {
    await this.database.updateTable('users').set({ name }).where('id', '=', userId).execute();
  }

  /** The language of the screens and of the e-mails. */
  async changeLocale(userId: string, locale: Locale): Promise<void> {
    await this.database.updateTable('users').set({ locale }).where('id', '=', userId).execute();
  }

  /** Proves again who is at the keyboard, before a sensitive change. */
  async confirmIdentity(session: Session, input: ConfirmIdentityInput): Promise<void> {
    const user = await this.accounts.getById(session.userId);
    if (input.method === 'authenticator') {
      await this.secondFactor.countAttempt(user, 'account');
      await this.database
        .transaction()
        .execute((transaction) =>
          this.secondFactor.useAuthenticatorCode(transaction, session.userId, input.code),
        );
    } else {
      await this.limiter.hit(`confirm:${session.userId}`, { hits: 10, minutes: 15 });
      if (!(await this.hasher.verify(input.password, user.password_hash))) {
        throw new Refusal('WRONG_CREDENTIALS');
      }
    }
    await this.sessions.confirm(session.id);
  }

  async changePassword(session: Session, password: string): Promise<void> {
    const user = await this.accounts.getById(session.userId);
    const passwordHash = await this.accounts.hashNewPassword(password, user);
    await this.database
      .transaction()
      .execute((transaction) =>
        this.accounts.setPassword(transaction, user, passwordHash, { keepSession: session.id }),
      );
  }

  async startEmailChange(userId: string, email: string): Promise<Ticket> {
    await this.limiter.hit(`change-email:${userId}`, { hits: 10, minutes: 60 });
    await this.limiter.hitEmail('change-email', email, userId);
    const { locale } = await this.accounts.getById(userId);
    const taken = await this.accounts.findByEmail(email);
    const code = this.secrets.newSixDigits();
    const ticketId = await this.database.transaction().execute(async (transaction) => {
      const message = taken
        ? ({ kind: 'already-registered' } as const)
        : ({ kind: 'code', purpose: 'change-email', code } as const);
      await this.emails.send(transaction, { email, locale }, message);
      return this.tickets.open(transaction, {
        purpose: 'change-email',
        userId,
        ...(!taken && { code }),
        payload: { email },
      });
    });
    return { ticketId };
  }

  async finishEmailChange(userId: string, { ticketId, code }: EmailCodeInput): Promise<void> {
    const ticket = await this.tickets.attemptCode('change-email', ticketId, code);
    if (ticket.userId !== userId) throw new Refusal('WRONG_CODE');
    const before = await this.accounts.getById(userId);
    const newEmail = ticket.payload.email ?? '';
    await this.database.transaction().execute(async (transaction) => {
      await this.tickets.consume(transaction, ticketId);
      const { numUpdatedRows } = await transaction
        .updateTable('users')
        .set({ email: newEmail })
        .where('id', '=', userId)
        .where(({ not, exists, selectFrom }) =>
          not(
            exists(
              selectFrom('users as other').select('other.id').where('other.email', '=', newEmail),
            ),
          ),
        )
        .executeTakeFirst();
      if (numUpdatedRows === 0n) throw new Refusal('WRONG_CODE');
      // A reset code on its way to the old address must not open the account any more.
      await this.accounts.dropTickets(transaction, userId);
      await this.accounts.notify(transaction, before, 'email-changed');
    });
  }

  async startAuthenticator(userId: string): Promise<AuthenticatorSetup> {
    const user = await this.accounts.getById(userId);
    const secret = newAuthenticatorSecret();
    await this.database
      .updateTable('users')
      .set({ pending_authenticator_secret: this.secrets.encrypt(secret, userId) })
      .where('id', '=', userId)
      .execute();
    const text = toBase32(secret);
    const label = encodeURIComponent(`Hestia:${user.email}`);
    return { secret: text, uri: `otpauth://totp/${label}?secret=${text}&issuer=Hestia` };
  }

  /** Only turns on once the app shows a right code, so nobody locks themselves out. */
  async enableAuthenticator(session: Session, code: string): Promise<string[]> {
    const { userId } = session;
    await this.secondFactor.countAttempt(await this.accounts.getById(userId), 'account');
    return this.database.transaction().execute(async (transaction) => {
      const user = await transaction
        .selectFrom('users')
        .select(['email', 'locale', 'pending_authenticator_secret'])
        .where('id', '=', userId)
        .forUpdate()
        .executeTakeFirstOrThrow();
      const pending = user.pending_authenticator_secret;
      const step = pending && matchingStep(this.secrets.decrypt(pending, userId), code, null);
      if (!step) throw new Refusal('WRONG_CODE');
      await transaction
        .updateTable('users')
        .set({
          authenticator_secret: pending,
          authenticator_last_step: step,
          pending_authenticator_secret: null,
        })
        .where('id', '=', userId)
        .execute();
      await this.sessions.closeOthers(transaction, userId, session.id);
      await this.accounts.dropTickets(transaction, userId);
      await this.accounts.notify(transaction, user, 'authenticator-on');
      return this.secondFactor.renewRecoveryCodes(transaction, userId);
    });
  }

  async disableAuthenticator(userId: string): Promise<void> {
    const user = await this.accounts.getById(userId);
    await this.database.transaction().execute(async (transaction) => {
      await transaction
        .updateTable('users')
        .set({ authenticator_secret: null, authenticator_last_step: null })
        .where('id', '=', userId)
        .execute();
      await transaction.deleteFrom('recovery_codes').where('user_id', '=', userId).execute();
      await this.accounts.dropTickets(transaction, userId);
      await this.accounts.notify(transaction, user, 'authenticator-off');
    });
  }

  async renewRecoveryCodes(userId: string): Promise<string[]> {
    const user = await this.accounts.getById(userId);
    if (!user.authenticator_secret) throw new Refusal('NOT_FOUND');
    return this.database.transaction().execute(async (transaction) => {
      await this.accounts.notify(transaction, user, 'recovery-codes-renewed');
      return this.secondFactor.renewRecoveryCodes(transaction, userId);
    });
  }

  async listPasskeys(userId: string): Promise<PasskeySummary[]> {
    const rows = await this.database
      .selectFrom('passkeys')
      .select(['id', 'name', 'created_at', 'last_used_at'])
      .where('user_id', '=', userId)
      .orderBy('id')
      .execute();
    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      createdAt: row.created_at.toISOString(),
      lastUsedAt: row.last_used_at?.toISOString() ?? null,
    }));
  }

  async listSessions(session: Session): Promise<SessionSummary[]> {
    const rows = await this.database
      .selectFrom('sessions')
      .select(['id', 'device', 'created_at', 'last_seen_at'])
      .where('user_id', '=', session.userId)
      .where('expires_at', '>', sql<Date>`now()`)
      .orderBy('last_seen_at', 'desc')
      .execute();
    return rows.map((row) => ({
      id: row.id,
      device: row.device,
      createdAt: row.created_at.toISOString(),
      lastSeenAt: row.last_seen_at.toISOString(),
      current: row.id === session.id,
    }));
  }

  async closeSession(userId: string, sessionId: string): Promise<void> {
    const closed = await this.database
      .transaction()
      .execute((transaction) => this.sessions.closeAndForget(transaction, userId, sessionId));
    if (!closed) throw new Refusal('NOT_FOUND');
  }

  async closeOtherSessions(session: Session): Promise<void> {
    await this.database
      .transaction()
      .execute((transaction) => this.sessions.closeOthers(transaction, session.userId, session.id));
  }

  /** Everything Hestia knows about the person, for them to take away (LGPD). */
  async export(session: Session): Promise<Record<string, unknown>> {
    const { userId, homeId } = session;
    const user = await this.accounts.getById(userId);
    const home = await this.homes.run(userId, async (transaction) => ({
      openingBalanceInCents: (
        await transaction
          .selectFrom('homes')
          .select('opening_balance')
          .where('id', '=', homeId)
          .executeTakeFirstOrThrow()
      ).opening_balance,
      categories: await transaction
        .selectFrom('categories')
        .selectAll()
        .where('home_id', '=', homeId)
        .execute(),
      paymentMethods: await transaction
        .selectFrom('payment_methods')
        .selectAll()
        .where('home_id', '=', homeId)
        .execute(),
      series: await transaction
        .selectFrom('series')
        .selectAll()
        .where('home_id', '=', homeId)
        .execute(),
      entries: await transaction
        .selectFrom('entries')
        .selectAll()
        .where('home_id', '=', homeId)
        .orderBy('month')
        .execute(),
    }));
    return {
      account: {
        name: user.name,
        email: user.email,
        locale: user.locale,
        createdAt: user.created_at,
        termsAcceptedAt: user.terms_accepted_at,
        authenticatorEnabled: user.authenticator_secret !== null,
      },
      sessions: await this.listSessions(session),
      passkeys: await this.listPasskeys(userId),
      ...home,
    };
  }
}
