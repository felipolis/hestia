import { Controller, Get, Module } from '@nestjs/common';
import { sql } from 'kysely';
import { AccountModule } from './account/account.module.js';
import { AuthModule } from './auth/auth.module.js';
import { Public } from './auth/session.guard.js';
import { Database } from './database/database.js';
import { DatabaseModule } from './database/database.module.js';
import { EmailsModule } from './emails/emails.module.js';
import { EntriesModule } from './entries/entries.module.js';
import { SecurityModule } from './security/security.module.js';
import { SetupModule } from './setup/setup.module.js';

@Controller('health')
class HealthController {
  constructor(private readonly database: Database) {}

  /** Ready to serve: the process is up and reaches the database. */
  @Public()
  @Get()
  async check(): Promise<{ status: 'ok' }> {
    await sql`SELECT 1`.execute(this.database);
    return { status: 'ok' };
  }
}

@Module({
  imports: [
    DatabaseModule,
    SecurityModule,
    EmailsModule,
    AuthModule,
    AccountModule,
    SetupModule,
    EntriesModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
