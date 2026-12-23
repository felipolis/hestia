import { Injectable, type OnApplicationShutdown, type OnModuleInit } from '@nestjs/common';
import { fromKysely, PgBoss } from 'pg-boss';
import { ApiEnvironment } from '../config/environment.js';
import type { Connection } from '../database/database.js';

/** Puts jobs in the queue inside the caller's transaction: both are kept, or neither is. */
@Injectable()
export class JobSender implements OnModuleInit, OnApplicationShutdown {
  private readonly boss: PgBoss;

  constructor(environment: ApiEnvironment) {
    this.boss = new PgBoss({
      connectionString: environment.databaseUrl,
      schema: 'jobs',
      max: 1,
      // The worker looks after the queues; this side only writes to them.
      migrate: false,
      createSchema: false,
      supervise: false,
      schedule: false,
      registerInstance: false,
    });
    this.boss.on('error', (error) => console.error('job queue:', error));
  }

  async onModuleInit(): Promise<void> {
    await this.boss.start();
  }

  async onApplicationShutdown(): Promise<void> {
    await this.boss.stop({ graceful: false });
  }

  async send(connection: Connection, queue: string, data: object): Promise<void> {
    await this.boss.send(queue, data, { db: fromKysely(connection) });
  }
}
