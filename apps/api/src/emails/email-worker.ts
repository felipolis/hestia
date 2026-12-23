import { Injectable } from '@nestjs/common';
import { createTransport } from 'nodemailer';
import { WorkerEnvironment } from '../config/environment.js';
import { Secrets } from '../security/secrets.js';
import type { SealedEmail } from './email-sender.js';
import { type EmailMessage, renderEmail } from './messages.js';

/** Delivers the e-mails waiting in the queue. */
@Injectable()
export class EmailWorker {
  private readonly transport;

  constructor(
    private readonly environment: WorkerEnvironment,
    private readonly secrets: Secrets,
  ) {
    this.transport = createTransport(environment.smtpUrl);
  }

  async deliver({ to, locale, sealed }: SealedEmail): Promise<void> {
    const plain = this.secrets.decrypt(Buffer.from(sealed, 'base64'), to).toString();
    const message = JSON.parse(plain) as EmailMessage;
    await this.transport.sendMail({
      from: this.environment.mailFrom,
      to,
      ...renderEmail(message, locale),
    });
  }
}
