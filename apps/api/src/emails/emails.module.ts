import { Global, Module } from '@nestjs/common';
import { JobSender } from '../jobs/job-sender.js';
import { EmailSender } from './email-sender.js';

@Global()
@Module({ providers: [JobSender, EmailSender], exports: [EmailSender] })
export class EmailsModule {}
