import type { Locale } from '@hestia/contracts';
import { Injectable } from '@nestjs/common';
import type { Connection } from '../database/database.js';
import { JobSender } from '../jobs/job-sender.js';
import { EMAIL_QUEUE } from '../jobs/queues.js';
import { Secrets } from '../security/secrets.js';
import type { EmailMessage } from './messages.js';

/** Who an e-mail is for, and the language to write it in. */
export interface Recipient {
  email: string;
  locale: Locale;
}
export interface SealedEmail {
  to: string;
  locale: Locale;
  /** Encrypted: a job waits in the database, and codes must not be readable there. */
  sealed: string;
}

@Injectable()
export class EmailSender {
  constructor(
    private readonly jobs: JobSender,
    private readonly secrets: Secrets,
  ) {}

  async send(
    connection: Connection,
    { email, locale }: Recipient,
    message: EmailMessage,
  ): Promise<void> {
    const sealed = this.secrets.encrypt(JSON.stringify(message), email).toString('base64');
    await this.jobs.send(connection, EMAIL_QUEUE, {
      to: email,
      locale,
      sealed,
    } satisfies SealedEmail);
  }
}
