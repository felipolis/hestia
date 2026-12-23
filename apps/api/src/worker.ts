import 'reflect-metadata';
import { type INestApplicationContext, Module } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { PgBoss } from 'pg-boss';
import { WorkerEnvironment, WorkerEnvironmentModule } from './config/environment.js';
import { Database } from './database/database.js';
import type { SealedEmail } from './emails/email-sender.js';
import { EmailWorker } from './emails/email-worker.js';
import { extendSeries } from './entries/series-extender.js';
import { cleanUp } from './jobs/clean-up.js';
import { CLEAN_UP_QUEUE, EMAIL_QUEUE, EXTEND_SERIES_QUEUE } from './jobs/queues.js';
import { Secrets } from './security/secrets.js';

const EVERY_NIGHT = '0 4 * * *';

@Module({
  imports: [WorkerEnvironmentModule],
  providers: [
    Secrets,
    EmailWorker,
    {
      provide: Database,
      inject: [WorkerEnvironment],
      useFactory: (environment: WorkerEnvironment) => new Database(environment.databaseUrl),
    },
  ],
})
class WorkerModule {}

/** Runs what does not need anyone waiting: the e-mails and the work of every night. */
async function start(app: INestApplicationContext): Promise<void> {
  const database = app.get(Database);
  const emails = app.get(EmailWorker);
  const boss = new PgBoss({
    connectionString: app.get(WorkerEnvironment).databaseUrl,
    schema: 'jobs',
    migrate: false,
    createSchema: false,
  });
  boss.on('error', (error) => console.error('job queue:', error));
  await boss.start();
  await boss.work<SealedEmail>(EMAIL_QUEUE, { pollingIntervalSeconds: 1 }, async ([job]) => {
    if (job) await emails.deliver(job.data);
  });
  await boss.work(EXTEND_SERIES_QUEUE, async () => {
    await extendSeries(database);
  });
  await boss.work(CLEAN_UP_QUEUE, () => cleanUp(database));
  const timeZone = { tz: 'America/Sao_Paulo' };
  await boss.schedule(EXTEND_SERIES_QUEUE, EVERY_NIGHT, null, timeZone);
  await boss.schedule(CLEAN_UP_QUEUE, EVERY_NIGHT, null, timeZone);

  const stop = async () => {
    await boss.stop();
    await app.close();
  };
  process.once('SIGTERM', stop);
  process.once('SIGINT', stop);
}

await start(await NestFactory.createApplicationContext(WorkerModule));
