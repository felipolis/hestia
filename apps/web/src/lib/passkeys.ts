import type { PasskeyCeremony } from '@hestia/contracts';
import {
  type PublicKeyCredentialCreationOptionsJSON,
  type PublicKeyCredentialRequestOptionsJSON,
  startAuthentication,
  startRegistration,
} from '@simplewebauthn/browser';
import { api } from './api';
import { Problem } from './problem';

/** Runs what the browser does with the passkey; giving up halfway is not an error to explain. */
async function withDevice<Answer>(ceremony: () => Promise<Answer>): Promise<Answer> {
  try {
    return await ceremony();
  } catch {
    throw new Problem('PASSKEY_CANCELLED');
  }
}

export async function signInWithPasskey(): Promise<void> {
  const { ticketId, options } = await api.post<PasskeyCeremony>('/auth/passkey');
  const optionsJSON = options as unknown as PublicKeyCredentialRequestOptionsJSON;
  const response = await withDevice(() => startAuthentication({ optionsJSON }));
  await api.post('/auth/passkey/answer', { ticketId, response });
}

export async function addPasskey(name: string): Promise<void> {
  const { ticketId, options } = await api.post<PasskeyCeremony>('/account/passkeys');
  const optionsJSON = options as unknown as PublicKeyCredentialCreationOptionsJSON;
  const response = await withDevice(() => startRegistration({ optionsJSON }));
  await api.post('/account/passkeys/answer', { ticketId, response, name });
}
