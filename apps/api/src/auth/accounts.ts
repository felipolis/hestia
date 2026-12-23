import { Injectable } from '@nestjs/common';
import { sql } from 'kysely';
import { type Connection, Database } from '../database/database.js';
import { EmailSender, type Recipient } from '../emails/email-sender.js';
import type { SecurityNotice } from '../emails/messages.js';
import { PasswordHasher } from '../security/password-hasher.js';
import { isWeakPassword } from '../security/password-strength.js';
import { Refusal } from '../security/refusal.js';
import { Sessions } from './sessions.js';

/** What every way of signing in and changing an account has in common. */
@Injectable()
export class Accounts {
  constructor(
    private readonly database: Database,
    private readonly hasher: PasswordHasher,
    private readonly emails: EmailSender,
    private readonly sessions: Sessions,
  ) {}

  findByEmail(email: string) {
    return this.database
      .selectFrom('users')
      .selectAll()
      .where('email', '=', email)
      .executeTakeFirst();
  }

  async getById(userId: string) {
    const user = await this.database
      .selectFrom('users')
      .selectAll()
      .where('id', '=', userId)
      .executeTakeFirst();
    if (!user) throw new Refusal('NOT_SIGNED_IN');
    return user;
  }

  /**
   * Holds the account until the transaction ends. Whoever opens a session takes it first, so that
   * a password change going on at the same time either sees the session or stops it.
   */
  async lock(connection: Connection, userId: string) {
    const user = await connection
      .selectFrom('users')
      .selectAll()
      .where('id', '=', userId)
      .forUpdate()
      .executeTakeFirst();
    if (!user) throw new Refusal('NOT_SIGNED_IN');
    return user;
  }

  hashNewPassword(password: string, owner: { name: string; email: string }): Promise<string> {
    if (isWeakPassword(password, owner)) {
      throw new Refusal('WEAK_PASSWORD', { password: { code: 'weakPassword' } });
    }
    return this.hasher.hash(password);
  }

  /** A new password ends everything opened with the old one, except where the change was made. */
  async setPassword(
    connection: Connection,
    user: Recipient & { id: string },
    passwordHash: string,
    {
      keepSession,
      notice = 'password-changed',
    }: { keepSession?: string; notice?: SecurityNotice } = {},
  ): Promise<void> {
    await connection
      .updateTable('users')
      .set({ password_hash: passwordHash })
      .where('id', '=', user.id)
      .execute();
    await this.sessions.closeOthers(connection, user.id, keepSession);
    await this.dropTickets(connection, user.id);
    await this.notify(connection, user, notice);
  }

  async dropTickets(connection: Connection, userId: string): Promise<void> {
    await connection.deleteFrom('tickets').where('user_id', '=', userId).execute();
  }

  async notify(
    connection: Connection,
    recipient: Recipient,
    notice: SecurityNotice,
    device?: string,
  ): Promise<void> {
    await this.emails.send(connection, recipient, {
      kind: 'notice',
      notice,
      ...(device && { device }),
    });
  }

  async delete(userId: string): Promise<void> {
    const user = await this.getById(userId);
    await this.database.transaction().execute(async (transaction) => {
      await sql`SELECT delete_user(${userId})`.execute(transaction);
      await this.notify(transaction, user, 'account-deleted');
    });
  }
}
