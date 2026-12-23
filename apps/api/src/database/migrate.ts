// Creates or updates the tables and the job queues. May run again over what is already there.
import { resolve } from 'node:path';
import { runner } from 'node-pg-migrate';
import pg from 'pg';
import { PgBoss } from 'pg-boss';
import { QUEUES } from '../jobs/queues.ts';

const databaseUrl = process.env.OWNER_DATABASE_URL;
if (!databaseUrl) throw new Error('OWNER_DATABASE_URL is missing');

await runner({
  databaseUrl,
  dir: resolve(import.meta.dirname, '../../migrations'),
  direction: 'up',
  migrationsTable: 'migrations',
  verbose: false,
});

const boss = new PgBoss({ connectionString: databaseUrl, schema: 'jobs', supervise: false });
boss.on('error', (error) => console.error(error));
await boss.start();
for (const { name, ...options } of QUEUES) {
  await boss.createQueue(name, options);
  await boss.updateQueue(name, options);
}
await boss.stop({ graceful: false });

const client = new pg.Client(databaseUrl);
await client.connect();
await client.query(`
  GRANT USAGE ON SCHEMA jobs TO hestia_app, hestia_worker;
  GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA jobs TO hestia_worker;
  GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA jobs TO hestia_worker;
  GRANT SELECT ON jobs.queue, jobs.version TO hestia_app;
  GRANT SELECT, INSERT ON jobs.job, jobs.job_common TO hestia_app;
`);
await client.end();
