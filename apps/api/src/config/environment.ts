import { Module } from '@nestjs/common';
import { z } from 'zod';

const sharedSchema = z.object({
  /** 32 random bytes in base64. Every other key of the server comes out of this one. */
  MASTER_SECRET: z.base64().refine((text) => Buffer.from(text, 'base64').length === 32, {
    message: 'must hold exactly 32 bytes in base64',
  }),
});
const apiSchema = sharedSchema.extend({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().default(4901),
  /** Where people open the site: cookies, passkeys and the origin check all hang on it. */
  SITE_URL: z.url(),
  /**
   * How many proxies write down the address of who is asking, counted from the outside. The site
   * itself only passes it along, so it does not count. Too high, and anyone can make one up.
   */
  TRUSTED_PROXIES: z.coerce.number().int().min(0).default(1),
  APP_DATABASE_URL: z.string().min(1),
});
const workerSchema = sharedSchema.extend({
  WORKER_DATABASE_URL: z.string().min(1),
  SMTP_URL: z.string().min(1),
  MAIL_FROM: z.string().min(1),
});

function parse<Output>(schema: z.ZodType<Output>, variables: NodeJS.ProcessEnv): Output {
  const parsed = schema.safeParse(variables);
  if (!parsed.success) throw new Error(`Bad environment:\n${z.prettifyError(parsed.error)}`);
  return parsed.data;
}

/** What both processes need. Each one's own class adds the rest, and never sees the other's. */
export abstract class Environment {
  readonly masterSecret: Buffer;

  constructor({ MASTER_SECRET }: z.infer<typeof sharedSchema>) {
    this.masterSecret = Buffer.from(MASTER_SECRET, 'base64');
  }
}

export class ApiEnvironment extends Environment {
  readonly production: boolean;
  readonly port: number;
  readonly siteUrl: URL;
  readonly trustedProxies: number;
  readonly databaseUrl: string;

  constructor(variables: NodeJS.ProcessEnv) {
    const data = parse(apiSchema, variables);
    super(data);
    this.production = data.NODE_ENV === 'production';
    this.port = data.PORT;
    this.siteUrl = new URL(data.SITE_URL);
    this.trustedProxies = data.TRUSTED_PROXIES;
    this.databaseUrl = data.APP_DATABASE_URL;
    if (this.production && this.siteUrl.protocol !== 'https:') {
      throw new Error('Bad environment: SITE_URL must be https in production');
    }
  }
}

/** The worker's credential crosses every home, so the API must not hold it. */
export class WorkerEnvironment extends Environment {
  readonly databaseUrl: string;
  readonly smtpUrl: string;
  readonly mailFrom: string;

  constructor(variables: NodeJS.ProcessEnv) {
    const data = parse(workerSchema, variables);
    super(data);
    this.databaseUrl = data.WORKER_DATABASE_URL;
    this.smtpUrl = data.SMTP_URL;
    this.mailFrom = data.MAIL_FROM;
  }
}

@Module({
  providers: [
    { provide: ApiEnvironment, useFactory: () => new ApiEnvironment(process.env) },
    { provide: Environment, useExisting: ApiEnvironment },
  ],
  exports: [ApiEnvironment, Environment],
})
export class ApiEnvironmentModule {}

@Module({
  providers: [
    { provide: WorkerEnvironment, useFactory: () => new WorkerEnvironment(process.env) },
    { provide: Environment, useExisting: WorkerEnvironment },
  ],
  exports: [WorkerEnvironment, Environment],
})
export class WorkerEnvironmentModule {}
