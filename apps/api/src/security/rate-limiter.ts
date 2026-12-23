import { Injectable } from '@nestjs/common';
import { sql } from 'kysely';
import { Database } from '../database/database.js';
import { Refusal } from './refusal.js';

export interface Limit {
  hits: number;
  minutes: number;
}

/** Counts attempts in Postgres, so every copy of the API shares the same count. */
@Injectable()
export class RateLimiter {
  constructor(private readonly database: Database) {}

  /**
   * Counts one attempt, says how many there were and refuses past the limit. Counting and reading
   * are a single step.
   */
  async hit(key: string, { hits, minutes }: Limit): Promise<number> {
    const window = minutes * 60_000;
    const { hits: count } = await this.database
      .insertInto('rate_limits')
      .values({ key, window_start: new Date(Math.floor(Date.now() / window) * window), hits: 1 })
      .onConflict((conflict) =>
        conflict.columns(['key', 'window_start']).doUpdateSet({ hits: sql`rate_limits.hits + 1` }),
      )
      .returning('hits')
      .executeTakeFirstOrThrow();
    if (count > hits) throw new Refusal('TOO_MANY_ATTEMPTS');
    return count;
  }

  /**
   * An e-mail anyone can ask for. Few from the same place, and a ceiling so that nobody floods an
   * inbox. Each purpose counts apart: asking for one never keeps the owner from another.
   */
  async hitEmail(purpose: string, email: string, askedFrom: string): Promise<void> {
    await this.hit(`${purpose}:${email}:${askedFrom}`, { hits: 5, minutes: 60 });
    await this.hit(`${purpose}:${email}`, { hits: 25, minutes: 60 });
  }
}
