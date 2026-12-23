import { Injectable } from '@nestjs/common';
import { sql } from 'kysely';
import { type Connection, Database } from '../database/database.js';
import type { HomeMember } from '../database/home-database.js';
import { Secrets } from '../security/secrets.js';
import { SESSION_DAYS } from './cookies.js';

const IDLE_DAYS = 14;

export interface Session extends HomeMember {
  id: string;
  confirmedAt: Date;
}

/** Who is signed in, and where. A session ends the moment its row is gone. */
@Injectable()
export class Sessions {
  constructor(
    private readonly database: Database,
    private readonly secrets: Secrets,
  ) {}

  async open(
    connection: Connection,
    userId: string,
    device: string,
    deviceTokenHash: Buffer,
  ): Promise<string> {
    const token = this.secrets.newToken();
    await connection
      .insertInto('sessions')
      .values({
        user_id: userId,
        token_hash: this.secrets.hashToken(token),
        device,
        device_token_hash: deviceTokenHash,
        expires_at: sql<Date>`now() + make_interval(days => ${IDLE_DAYS})`,
      })
      .execute();
    return token;
  }

  /** The session of a token, its deadline pushed forward at most once an hour. */
  async find(token: string): Promise<Session | null> {
    const hash = this.secrets.hashToken(token);
    const row = await this.database
      .selectFrom('sessions')
      .select(['id', 'user_id', 'confirmed_at'])
      .select(sql<boolean>`last_seen_at < now() - interval '1 hour'`.as('stale'))
      .where('token_hash', '=', hash)
      .where('expires_at', '>', sql<Date>`now()`)
      .executeTakeFirst();
    if (!row) return null;
    if (row.stale) {
      await this.database
        .updateTable('sessions')
        .set({
          last_seen_at: sql`now()`,
          expires_at: sql`least(
            now() + make_interval(days => ${IDLE_DAYS}),
            created_at + make_interval(days => ${SESSION_DAYS})
          )`,
        })
        .where('id', '=', row.id)
        .execute();
    }
    const homeId = await this.findHome(row.user_id);
    return { id: row.id, userId: row.user_id, homeId, confirmedAt: row.confirmed_at };
  }

  async confirm(sessionId: string): Promise<void> {
    await this.database
      .updateTable('sessions')
      .set({ confirmed_at: sql`now()` })
      .where('id', '=', sessionId)
      .execute();
  }

  async close(connection: Connection, userId: string, sessionId: string): Promise<void> {
    await connection
      .deleteFrom('sessions')
      .where('user_id', '=', userId)
      .where('id', '=', sessionId)
      .execute();
  }

  /** Ends a session from afar: its browser has to prove itself again, with a code. */
  async closeAndForget(
    connection: Connection,
    userId: string,
    sessionId: string,
  ): Promise<boolean> {
    const session = await connection
      .deleteFrom('sessions')
      .where('user_id', '=', userId)
      .where('id', '=', sessionId)
      .returning('device_token_hash')
      .executeTakeFirst();
    if (session?.device_token_hash) {
      await connection
        .deleteFrom('known_devices')
        .where('user_id', '=', userId)
        .where('token_hash', '=', session.device_token_hash)
        .execute();
    }
    return session !== undefined;
  }

  /** Signs out everywhere, except for the session given, and forgets the trusted browsers. */
  async closeOthers(connection: Connection, userId: string, keep?: string): Promise<void> {
    await connection
      .deleteFrom('sessions')
      .where('user_id', '=', userId)
      .$if(keep !== undefined, (query) => query.where('id', '!=', keep as string))
      .execute();
    await connection.deleteFrom('known_devices').where('user_id', '=', userId).execute();
  }

  private findHome(userId: string): Promise<string> {
    return this.database.transaction().execute(async (transaction) => {
      await sql`SELECT set_config('app.user_id', ${userId}, true)`.execute(transaction);
      const { home_id } = await transaction
        .selectFrom('home_members')
        .select('home_id')
        .orderBy('home_id')
        .executeTakeFirstOrThrow();
      return home_id;
    });
  }
}
