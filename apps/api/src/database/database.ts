import type { OnApplicationShutdown } from '@nestjs/common';
import { Kysely, PostgresDialect, type Transaction } from 'kysely';
import pg from 'pg';
import type { Schema } from './schema.js';

const types = new pg.TypeOverrides();
// Whole numbers come as numbers; one too big to be exact is a bug worth stopping at.
types.setTypeParser(pg.types.builtins.INT8, (text) => {
  const number = Number(text);
  if (!Number.isSafeInteger(number)) throw new Error(`bigint out of range: ${text}`);
  return number;
});
// A date is a day of the calendar, not an instant in some time zone.
types.setTypeParser(pg.types.builtins.DATE, (text) => text);

export type HestiaTransaction = Transaction<Schema>;
/** Either the database itself or a transaction already open on it. */
export type Connection = Kysely<Schema>;

export class Database extends Kysely<Schema> implements OnApplicationShutdown {
  constructor(connectionString: string) {
    const pool = new pg.Pool({
      connectionString,
      types,
      max: 10,
      statement_timeout: 10_000,
      idle_in_transaction_session_timeout: 15_000,
    });
    // A connection lost while idle: the pool opens another one.
    pool.on('error', (error) => console.error('postgres connection lost:', error.message));
    super({ dialect: new PostgresDialect({ pool }) });
  }

  async onApplicationShutdown(): Promise<void> {
    await this.destroy();
  }
}
