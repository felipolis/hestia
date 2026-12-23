import type {
  PasskeyCeremony,
  PasskeyRegistrationInput,
  PasskeyResponseInput,
} from '@hestia/contracts';
import { Injectable } from '@nestjs/common';
import {
  type AuthenticationResponseJSON,
  generateAuthenticationOptions,
  generateRegistrationOptions,
  type RegistrationResponseJSON,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
} from '@simplewebauthn/server';
import { sql } from 'kysely';
import { ApiEnvironment } from '../config/environment.js';
import { Database } from '../database/database.js';
import { RateLimiter } from '../security/rate-limiter.js';
import { Refusal } from '../security/refusal.js';
import { Accounts } from './accounts.js';
import type { Client } from './client.js';
import { type SignedIn, SignIn } from './sign-in.js';
import { Tickets } from './tickets.js';

const MAX_PASSKEYS = 10;

/** Sign-in with the fingerprint, face or PIN of the device. The key only works on our address. */
@Injectable()
export class Passkeys {
  private readonly rpID: string;
  private readonly origin: string;

  constructor(
    environment: ApiEnvironment,
    private readonly database: Database,
    private readonly accounts: Accounts,
    private readonly tickets: Tickets,
    private readonly signIn: SignIn,
    private readonly limiter: RateLimiter,
  ) {
    this.rpID = environment.siteUrl.hostname;
    this.origin = environment.siteUrl.origin;
  }

  async startSignIn(client: Client): Promise<PasskeyCeremony> {
    await this.limiter.hit(`passkey:${client.address}`, { hits: 60, minutes: 15 });
    const options = await generateAuthenticationOptions({
      rpID: this.rpID,
      userVerification: 'required',
    });
    const ticketId = await this.tickets.open(this.database, {
      purpose: 'passkey-sign-in',
      payload: { challenge: options.challenge },
    });
    return { ticketId, options: { ...options } };
  }

  async finishSignIn(
    { ticketId, response }: PasskeyResponseInput,
    client: Client,
    deviceToken: string | undefined,
  ): Promise<SignedIn> {
    const ticket = await this.tickets.attempt('passkey-sign-in', ticketId);
    const passkey = await this.database
      .selectFrom('passkeys')
      .select(['id', 'user_id', 'credential_id', 'public_key', 'counter', 'transports'])
      .where('credential_id', '=', response.id)
      .executeTakeFirst();
    if (!passkey) throw new Refusal('PASSKEY_REFUSED');
    const verification = await this.check(() =>
      verifyAuthenticationResponse({
        response: response as unknown as AuthenticationResponseJSON,
        expectedChallenge: ticket.payload.challenge ?? '',
        expectedOrigin: this.origin,
        expectedRPID: this.rpID,
        requireUserVerification: true,
        credential: {
          id: passkey.credential_id,
          publicKey: new Uint8Array(passkey.public_key),
          counter: passkey.counter,
          transports: passkey.transports,
        },
      }),
    );
    return this.database.transaction().execute(async (transaction) => {
      const user = await this.accounts.lock(transaction, passkey.user_id);
      await this.tickets.consume(transaction, ticket.id);
      const { numUpdatedRows } = await transaction
        .updateTable('passkeys')
        .set({ counter: verification.authenticationInfo.newCounter, last_used_at: sql`now()` })
        .where('id', '=', passkey.id)
        .executeTakeFirst();
      if (numUpdatedRows === 0n) throw new Refusal('PASSKEY_REFUSED');
      return this.signIn.complete(transaction, user, client, deviceToken);
    });
  }

  async startRegistration(userId: string): Promise<PasskeyCeremony> {
    const user = await this.accounts.getById(userId);
    const existing = await this.database
      .selectFrom('passkeys')
      .select('credential_id')
      .where('user_id', '=', userId)
      .execute();
    if (existing.length >= MAX_PASSKEYS) throw new Refusal('LIMIT_REACHED');
    const options = await generateRegistrationOptions({
      rpName: 'Hestia',
      rpID: this.rpID,
      userID: new TextEncoder().encode(userId),
      userName: user.email,
      userDisplayName: user.name,
      attestationType: 'none',
      excludeCredentials: existing.map(({ credential_id }) => ({ id: credential_id })),
      authenticatorSelection: { residentKey: 'required', userVerification: 'required' },
    });
    const ticketId = await this.tickets.open(this.database, {
      purpose: 'passkey-registration',
      userId,
      payload: { challenge: options.challenge },
    });
    return { ticketId, options: { ...options } };
  }

  async finishRegistration(
    userId: string,
    { ticketId, response, name }: PasskeyRegistrationInput,
  ): Promise<void> {
    const ticket = await this.tickets.attempt('passkey-registration', ticketId);
    if (ticket.userId !== userId) throw new Refusal('PASSKEY_REFUSED');
    const verification = await this.check(() =>
      verifyRegistrationResponse({
        response: response as unknown as RegistrationResponseJSON,
        expectedChallenge: ticket.payload.challenge ?? '',
        expectedOrigin: this.origin,
        expectedRPID: this.rpID,
        requireUserVerification: true,
      }),
    );
    const { credential } = verification.registrationInfo;
    const user = await this.accounts.getById(userId);
    await this.database.transaction().execute(async (transaction) => {
      await this.tickets.consume(transaction, ticket.id);
      await transaction
        .insertInto('passkeys')
        .values({
          user_id: userId,
          credential_id: credential.id,
          public_key: Buffer.from(credential.publicKey),
          counter: credential.counter,
          transports: credential.transports ?? [],
          name,
        })
        .execute();
      await this.accounts.notify(transaction, user, 'passkey-added');
    });
  }

  async remove(userId: string, passkeyId: string): Promise<void> {
    const user = await this.accounts.getById(userId);
    await this.database.transaction().execute(async (transaction) => {
      const { numDeletedRows } = await transaction
        .deleteFrom('passkeys')
        .where('user_id', '=', userId)
        .where('id', '=', passkeyId)
        .executeTakeFirst();
      if (numDeletedRows === 0n) throw new Refusal('NOT_FOUND');
      await this.accounts.notify(transaction, user, 'passkey-removed');
    });
  }

  /** The library throws on what it finds wrong; the person only learns that it was refused. */
  private async check<Result extends { verified: boolean }>(
    verify: () => Promise<Result>,
  ): Promise<Exclude<Result, { verified: false }>> {
    const result = await verify().catch(() => null);
    if (!result?.verified) throw new Refusal('PASSKEY_REFUSED');
    return result as Exclude<Result, { verified: false }>;
  }
}
