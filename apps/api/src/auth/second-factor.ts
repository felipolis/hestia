import { randomBytes } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { type Connection, Database } from '../database/database.js';
import { EmailSender, type Recipient } from '../emails/email-sender.js';
import { matchingStep, toBase32 } from '../security/authenticator.js';
import { RateLimiter } from '../security/rate-limiter.js';
import { Refusal } from '../security/refusal.js';
import { Secrets } from '../security/secrets.js';

const RECOVERY_CODES = 10;
const SUSPICIOUS_TRIES = 10;

/** The authenticator app and the recovery codes that stand in for it. */
@Injectable()
export class SecondFactor {
  constructor(
    private readonly database: Database,
    private readonly secrets: Secrets,
    private readonly limiter: RateLimiter,
    private readonly emails: EmailSender,
  ) {}

  /** Counted for the person, not the ticket: a new ticket gives no new guesses. */
  async countAttempt(
    user: Recipient & { id: string },
    purpose: 'sign-in' | 'password-reset' | 'account',
  ): Promise<void> {
    await this.limiter.hit(`second-factor:${purpose}:${user.id}`, { hits: 10, minutes: 15 });
    if (purpose !== 'sign-in') return;
    // Whoever gets here has the password: the owner hears about it, and can still reset it.
    const tries = await this.limiter.hit(`second-factor-day:${user.id}`, {
      hits: 50,
      minutes: 24 * 60,
    });
    if (tries === SUSPICIOUS_TRIES) {
      await this.emails.send(this.database, user, {
        kind: 'notice',
        notice: 'second-factor-tries',
      });
    }
  }

  async useAuthenticatorCode(connection: Connection, userId: string, code: string): Promise<void> {
    // The row stays locked until the step is written, so one code never works twice.
    const user = await connection
      .selectFrom('users')
      .select(['authenticator_secret', 'authenticator_last_step'])
      .where('id', '=', userId)
      .forUpdate()
      .executeTakeFirst();
    if (!user?.authenticator_secret) throw new Refusal('WRONG_CODE');
    const secret = this.secrets.decrypt(user.authenticator_secret, userId);
    const step = matchingStep(secret, code, user.authenticator_last_step);
    if (step === null) throw new Refusal('WRONG_CODE');
    await connection
      .updateTable('users')
      .set({ authenticator_last_step: step })
      .where('id', '=', userId)
      .execute();
  }

  async useRecoveryCode(
    connection: Connection,
    user: Recipient & { id: string },
    code: string,
  ): Promise<void> {
    const { numDeletedRows } = await connection
      .deleteFrom('recovery_codes')
      .where('user_id', '=', user.id)
      .where('code_hash', '=', this.hashRecoveryCode(user.id, code))
      .executeTakeFirst();
    if (numDeletedRows === 0n) throw new Refusal('WRONG_CODE');
    await this.emails.send(connection, user, {
      kind: 'notice',
      notice: 'recovery-code-used',
    });
  }

  async renewRecoveryCodes(connection: Connection, userId: string): Promise<string[]> {
    const codes = Array.from({ length: RECOVERY_CODES }, () => {
      const code = toBase32(randomBytes(10)).slice(0, 12).toLowerCase();
      return `${code.slice(0, 4)}-${code.slice(4, 8)}-${code.slice(8)}`;
    });
    await connection.deleteFrom('recovery_codes').where('user_id', '=', userId).execute();
    await connection
      .insertInto('recovery_codes')
      .values(
        codes.map((code) => ({ user_id: userId, code_hash: this.hashRecoveryCode(userId, code) })),
      )
      .execute();
    return codes;
  }

  private hashRecoveryCode(userId: string, code: string): Buffer {
    return this.secrets.hashCode(userId, code.toLowerCase().replace(/[^a-z2-7]/g, ''));
  }
}
