import { sql } from 'kysely';
import { DEVICE_DAYS } from '../auth/cookies.js';
import type { Database } from '../database/database.js';

/** Throws away what no longer opens anything: old sessions, codes, browsers and counts. */
export async function cleanUp(database: Database): Promise<void> {
  const now = sql<Date>`now()`;
  await database.deleteFrom('sessions').where('expires_at', '<', now).execute();
  await database.deleteFrom('tickets').where('expires_at', '<', now).execute();
  await database
    .deleteFrom('known_devices')
    .where('last_seen_at', '<', sql<Date>`now() - make_interval(days => ${DEVICE_DAYS})`)
    .execute();
  await database
    .deleteFrom('rate_limits')
    .where('window_start', '<', sql<Date>`now() - interval '1 day'`)
    .execute();
}
