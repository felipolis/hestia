import type { Locale } from '@hestia/contracts';
import { en } from './letters/en.js';
import type { Letter, Letters } from './letters/letters.js';
import { ptBR } from './letters/pt-br.js';

export type CodePurpose = 'sign-up' | 'sign-in' | 'password-reset' | 'change-email';

/** What a job in the e-mail queue holds. The words are in `letters/`, never in who sends it. */
export type EmailMessage =
  | { kind: 'code'; purpose: CodePurpose; code: string }
  | { kind: 'already-registered' }
  | { kind: 'no-account' }
  | { kind: 'notice'; notice: SecurityNotice; device?: string };

export type SecurityNotice =
  | 'new-device'
  | 'password-changed'
  | 'password-reset'
  | 'second-factor-tries'
  | 'email-changed'
  | 'authenticator-on'
  | 'authenticator-off'
  | 'recovery-code-used'
  | 'recovery-codes-renewed'
  | 'passkey-added'
  | 'passkey-removed'
  | 'account-deleted';

const LETTERS: Record<Locale, Letters> = { en, 'pt-BR': ptBR };

// The old address can no longer reset anything, and a deleted account has nothing to reset.
const PAST_RESETTING: SecurityNotice[] = ['email-changed', 'account-deleted'];

function toLetter(message: EmailMessage, letters: Letters): Letter {
  switch (message.kind) {
    case 'code': {
      const letter = letters.codes[message.purpose];
      return { ...letter, subject: `${message.code} ${letter.subject}` };
    }
    case 'already-registered':
      return letters.alreadyRegistered;
    case 'no-account':
      return letters.noAccount;
    case 'notice': {
      const { notice, device } = message;
      const letter = letters.notices[notice];
      const warning = PAST_RESETTING.includes(notice) ? letters.answerUs : letters.resetPassword;
      const body = [letter.body, device && letters.device(device), warning];
      return { ...letter, body: body.filter(Boolean).join(' ') };
    }
  }
}

const escapeHtml = (text: string) =>
  text.replace(/[&<>"']/g, (character) => `&#${character.charCodeAt(0)};`);

export function renderEmail(
  message: EmailMessage,
  locale: Locale,
): { subject: string; text: string; html: string } {
  const letters = LETTERS[locale];
  const { subject, title, body } = toLetter(message, letters);
  const code = message.kind === 'code' && message.code;
  const codeBlock = code
    ? `<p style="margin:24px 0;padding:18px;border-radius:16px;background:#fff0b8;color:#2e0f33;font-size:34px;font-weight:800;letter-spacing:8px;text-align:center">${code}</p><p style="margin:0;font-size:14px;color:#7a5f7d">${letters.codeLasts} ${letters.codeIsSecret}</p>`
    : '';
  return {
    subject,
    text: [title, body, ...(code ? [code, letters.codeLasts] : []), 'Hestia'].join('\n\n'),
    html: `<!doctype html><html lang="${locale}"><body style="margin:0;padding:32px 16px;background:#f7e9f0;font-family:Figtree,'Segoe UI',Helvetica,Arial,sans-serif;color:#2e0f33"><div style="max-width:440px;margin:0 auto;padding:40px 32px;background:#ffffff;border-radius:200px 200px 28px 28px"><p style="margin:24px 0 20px;text-align:center;font-weight:800;font-size:20px;color:#d8391a">hestia</p><h1 style="margin:0 0 12px;font-size:26px;line-height:1.15;text-align:center">${escapeHtml(title)}</h1><p style="margin:0;font-size:16px;line-height:1.5">${escapeHtml(body)}</p>${codeBlock}</div></body></html>`,
  };
}
