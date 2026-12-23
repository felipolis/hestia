import { z } from 'zod';
import { problem } from './errors.js';
import type { Locale } from './locale.js';
import { idSchema, text } from './primitives.js';

export const PASSWORD_MIN = 15;
export const PASSWORD_MAX = 128;

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .max(254, problem('tooLong'))
  .pipe(z.email(problem('invalidEmail')));
export const newPasswordSchema = z
  .string()
  .min(PASSWORD_MIN, problem('tooShort'))
  .max(PASSWORD_MAX, problem('tooLong'));
const currentPasswordSchema = z.string().min(1, problem('missingPassword')).max(PASSWORD_MAX);
export const sixDigitsSchema = z
  .string()
  .trim()
  .regex(/^\d{6}$/, problem('sixDigits'));
const recoveryCodeSchema = z.string().trim().min(10).max(20);

export const signUpSchema = z.object({
  name: text(60, 'missingPersonName'),
  email: emailSchema,
  password: newPasswordSchema,
  acceptedTerms: z.literal(true, problem('termsNotAccepted')),
});
export const emailCodeSchema = z.object({ ticketId: idSchema, code: sixDigitsSchema });
export const signInSchema = z.object({ email: emailSchema, password: currentPasswordSchema });
export const signInSecondStepSchema = z.discriminatedUnion('method', [
  z.object({ method: z.literal('email'), ticketId: idSchema, code: sixDigitsSchema }),
  z.object({ method: z.literal('authenticator'), ticketId: idSchema, code: sixDigitsSchema }),
  z.object({ method: z.literal('recovery'), ticketId: idSchema, code: recoveryCodeSchema }),
]);
export const passwordResetRequestSchema = z.object({ email: emailSchema });
export const passwordResetSchema = z.object({
  ticketId: idSchema,
  code: sixDigitsSchema,
  password: newPasswordSchema,
  /** Asked only of accounts with the authenticator on: e-mail alone never gets past it. */
  secondFactor: z.string().trim().max(20).optional(),
});

/** What the browser answers in a passkey ceremony; the server checks every byte of it. */
export const passkeyResponseSchema = z.object({
  ticketId: idSchema,
  response: z.looseObject({
    id: z
      .string()
      .max(2048)
      .regex(/^[\w-]+$/),
    type: z.literal('public-key'),
  }),
});
export const passkeyRegistrationSchema = passkeyResponseSchema.extend({
  name: text(60, 'missingName'),
});

export const confirmIdentitySchema = z.discriminatedUnion('method', [
  z.object({ method: z.literal('password'), password: currentPasswordSchema }),
  z.object({ method: z.literal('authenticator'), code: sixDigitsSchema }),
]);
export const changePasswordSchema = z.object({ password: newPasswordSchema });
export const changeEmailSchema = z.object({ email: emailSchema });
export const authenticatorCodeSchema = z.object({ code: sixDigitsSchema });
export const updateProfileSchema = z.object({ name: text(60, 'missingPersonName') });

export type SignUpInput = z.infer<typeof signUpSchema>;
export type EmailCodeInput = z.infer<typeof emailCodeSchema>;
export type SignInInput = z.infer<typeof signInSchema>;
export type SignInSecondStepInput = z.infer<typeof signInSecondStepSchema>;
export type PasswordResetInput = z.infer<typeof passwordResetSchema>;
export type PasskeyResponseInput = z.infer<typeof passkeyResponseSchema>;
export type PasskeyRegistrationInput = z.infer<typeof passkeyRegistrationSchema>;
export type ConfirmIdentityInput = z.infer<typeof confirmIdentitySchema>;

export interface Ticket {
  ticketId: string;
}
export type SignInResult =
  | { status: 'signed-in' }
  | { status: 'second-step'; ticketId: string; method: 'email' | 'authenticator' };
export type PasswordResetResult = { status: 'done' } | { status: 'second-factor-required' };
export interface PasskeyCeremony extends Ticket {
  options: Record<string, unknown>;
}
export interface Me {
  id: string;
  name: string;
  email: string;
  locale: Locale;
  onboarded: boolean;
  authenticatorEnabled: boolean;
  hasPasskey: boolean;
}
export interface SessionSummary {
  id: string;
  /** Its browser and system, or nothing when they are not known. */
  device: string;
  createdAt: string;
  lastSeenAt: string;
  current: boolean;
}
export interface PasskeySummary {
  id: string;
  name: string;
  createdAt: string;
  lastUsedAt: string | null;
}
export interface AuthenticatorSetup {
  secret: string;
  uri: string;
}
export interface RecoveryCodes {
  codes: string[];
}
