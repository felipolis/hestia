import { execFileSync } from 'node:child_process';
import type { ErrorCode, Locale, SignInResult, Ticket } from '@hestia/contracts';
import type { NestExpressApplication } from '@nestjs/platform-express';
import pg from 'pg';
import type { EmailMessage } from '../../dist/emails/messages.js';
import { Secrets } from '../../dist/security/secrets.js';

const SITE = 'http://localhost:4900';
const url = (role: string) => `postgres://${role}:local@127.0.0.1:4932/hestia_test`;
export const PASSWORD = 'café com pão na varanda';

Object.assign(process.env, {
  NODE_ENV: 'test',
  SITE_URL: SITE,
  OWNER_DATABASE_URL: url('hestia_owner'),
  APP_DATABASE_URL: url('hestia_app'),
  WORKER_DATABASE_URL: url('hestia_worker'),
  MASTER_SECRET: Buffer.alloc(32, 7).toString('base64'),
  SMTP_URL: 'smtp://127.0.0.1:4926',
  MAIL_FROM: 'Hestia <oi@hestia.local>',
});

export interface Answer<Body> {
  status: number;
  body: Body;
}

/** The real API on a database of its own, asked over HTTP the way the site asks. */
export class Hestia {
  private constructor(
    private readonly app: NestExpressApplication,
    readonly owner: pg.Client,
    private readonly address: string,
  ) {}

  static async start(): Promise<Hestia> {
    execFileSync(process.execPath, ['dist/database/migrate.js'], { stdio: 'pipe' });
    const owner = new pg.Client(url('hestia_owner'));
    await owner.connect();
    await owner.query('TRUNCATE users, homes, tickets, rate_limits CASCADE; DELETE FROM jobs.job');
    const { createApp } = await import('../../dist/create-app.js');
    const app = await createApp();
    await app.listen(0, '127.0.0.1');
    return new Hestia(app, owner, await app.getUrl());
  }

  async stop(): Promise<void> {
    await this.owner.end();
    await this.app.close();
  }

  browser({ address = '203.0.113.1', locale = 'pt-BR' as Locale } = {}): Browser {
    return new Browser(this.address, address, locale);
  }

  /** Every e-mail sent to an address so far, newest first. */
  async emailsTo(address: string): Promise<EmailMessage[]> {
    const { rows } = await this.owner.query(
      `SELECT data FROM jobs.job WHERE data->>'to' = $1 ORDER BY created_on DESC`,
      [address],
    );
    const secrets = this.app.get(Secrets);
    return rows.map(({ data }) =>
      JSON.parse(secrets.decrypt(Buffer.from(data.sealed, 'base64'), address).toString()),
    );
  }

  async codeSentTo(address: string): Promise<string> {
    const [newest] = await this.emailsTo(address);
    if (newest?.kind !== 'code') throw new Error(`No code sent to ${address}`);
    return newest.code;
  }

  /** A person with an account, signed in. */
  async newPerson(email: string, locale?: Locale): Promise<Browser> {
    const browser = this.browser({ locale });
    const input = { name: 'Marina', email, password: PASSWORD, acceptedTerms: true };
    const { body } = await browser.post<Ticket>('/auth/sign-up', input);
    const code = await this.codeSentTo(email);
    const done = await browser.post<SignInResult>('/auth/sign-up/code', { ...body, code });
    if (done.body.status !== 'signed-in') throw new Error(JSON.stringify(done));
    // Many people sign up from the same address in the tests.
    await this.owner.query('DELETE FROM rate_limits');
    return browser;
  }
}

export class Browser {
  readonly cookies = new Map<string, string>();

  constructor(
    private readonly server: string,
    private readonly address: string,
    private readonly locale: Locale,
  ) {}

  get = <Body>(path: string) => this.ask<Body>('GET', path);
  post = <Body = { code: ErrorCode }>(path: string, body?: unknown) =>
    this.ask<Body>('POST', path, body);
  put = <Body = { code: ErrorCode }>(path: string, body?: unknown) =>
    this.ask<Body>('PUT', path, body);
  patch = <Body = { code: ErrorCode }>(path: string, body?: unknown) =>
    this.ask<Body>('PATCH', path, body);
  delete = <Body = { code: ErrorCode }>(path: string) => this.ask<Body>('DELETE', path);

  async ask<Body>(
    method: string,
    path: string,
    body?: unknown,
    headers: Record<string, string> = { origin: SITE },
  ): Promise<Answer<Body>> {
    const response = await fetch(this.server + path, {
      method,
      headers: {
        ...headers,
        'x-forwarded-for': this.address,
        'accept-language': this.locale,
        cookie: [...this.cookies].map((pair) => pair.join('=')).join('; '),
        ...(body !== undefined && { 'content-type': 'application/json' }),
      },
      ...(body !== undefined && { body: JSON.stringify(body) }),
    });
    for (const line of response.headers.getSetCookie()) {
      const [name = '', value = ''] = (line.split(';')[0] ?? '').split('=');
      if (value) this.cookies.set(name, value);
      else this.cookies.delete(name);
    }
    const text = await response.text();
    return { status: response.status, body: (text ? JSON.parse(text) : undefined) as Body };
  }
}
