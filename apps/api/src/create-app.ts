import 'reflect-metadata';
import { toFieldProblems } from '@hestia/contracts';
import { StandardSchemaValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import cookieParser from 'cookie-parser';
import { json } from 'express';
import helmet from 'helmet';
import type { ZodType } from 'zod';
import { createSchema } from 'zod-openapi';
import { AppModule } from './app.module.js';
import { ApiEnvironment } from './config/environment.js';
import { RefusalFilter } from './security/refusal.filter.js';
import { Refusal } from './security/refusal.js';

/** The API ready to listen, set up the same way for people and for the tests. */
export async function createApp(): Promise<NestExpressApplication> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bodyParser: false,
    logger: ['error', 'warn'],
  });
  const environment = app.get(ApiEnvironment);

  app.set('trust proxy', environment.trustedProxies);
  app.use(helmet());
  app.use(cookieParser());
  // A whole spreadsheet fits in the import; nothing else needs that much.
  app.use('/import', json({ limit: '2mb' }));
  app.use(json({ limit: '64kb' }));
  app.use(
    (_: unknown, response: { setHeader(name: string, value: string): void }, next: () => void) => {
      // Money never stays in a shared cache.
      response.setHeader('Cache-Control', 'no-store');
      next();
    },
  );
  app.useGlobalFilters(new RefusalFilter());
  app.useGlobalPipes(
    new StandardSchemaValidationPipe({
      exceptionFactory: (issues) => new Refusal('INVALID_INPUT', toFieldProblems(issues)),
    }),
  );
  app.enableShutdownHooks();
  if (!environment.production) addDocs(app);
  return app;
}

/** The OpenAPI document, at /docs: what the future mobile apps will be built from. */
function addDocs(app: NestExpressApplication): void {
  const config = new DocumentBuilder().setTitle('Hestia').setOpenAPIVersion('3.1.0').build();
  const document = SwaggerModule.createDocument(app, config, {
    standardSchemaConverter: (schema, { schemaType }) =>
      createSchema(schema as ZodType, { io: schemaType, openapiVersion: '3.1.0' }),
  });
  SwaggerModule.setup('docs', app, document);
}
