import { Injectable } from '@nestjs/common';
import { sql } from 'kysely';
import { Database, type HestiaTransaction } from './database.js';

/** Who is asking, and the home whose money they are looking at. */
export interface HomeMember {
  userId: string;
  homeId: string;
}

/** The only way to the money tables: tells Postgres who is asking before anything else runs. */
@Injectable()
export class HomeDatabase {
  constructor(private readonly database: Database) {}

  run<Result>(
    userId: string,
    work: (transaction: HestiaTransaction) => Promise<Result>,
  ): Promise<Result> {
    return this.database.transaction().execute(async (transaction) => {
      await sql`SELECT set_config('app.user_id', ${userId}, true)`.execute(transaction);
      return work(transaction);
    });
  }
}
