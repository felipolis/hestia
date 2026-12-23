import type { CodePurpose, SecurityNotice } from '../messages.js';

export interface Letter {
  subject: string;
  title: string;
  body: string;
}

/** Everything the e-mails say, in one language. */
export interface Letters {
  /** The subject comes after the code itself. */
  codes: Record<CodePurpose, Letter>;
  codeLasts: string;
  codeIsSecret: string;
  alreadyRegistered: Letter;
  noAccount: Letter;
  notices: Record<SecurityNotice, Letter>;
  device: (name: string) => string;
  /** What to do when it was someone else. */
  resetPassword: string;
  answerUs: string;
}
