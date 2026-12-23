import { Global, Module } from '@nestjs/common';
import { ApiEnvironment, ApiEnvironmentModule } from '../config/environment.js';
import { Database } from './database.js';
import { HomeDatabase } from './home-database.js';

@Global()
@Module({
  imports: [ApiEnvironmentModule],
  providers: [
    {
      provide: Database,
      inject: [ApiEnvironment],
      useFactory: (environment: ApiEnvironment) => new Database(environment.databaseUrl),
    },
    HomeDatabase,
  ],
  exports: [Database, HomeDatabase, ApiEnvironmentModule],
})
export class DatabaseModule {}
