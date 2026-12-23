import { Injectable } from '@nestjs/common';
import { sql } from 'kysely';
import { type Connection, Database } from '../database/database.js';
import type { TicketPurpose } from '../database/schema.js';
import { Refusal } from '../security/refusal.js';
import { Secrets } from '../security/secrets.js';

const MINUTES = 10;
const MAX_ATTEMPTS = 5;

interface NewTicket {
  purpose: TicketPurpose;
  userId?: string;
  code?: string;
  payload?: Record<string, string>;
}

export interface OpenTicket {
  id: string;
  userId: string | null;
  payload: Record<string, string>;
}

/** Steps waiting for an answer. Each takes few guesses, lasts minutes and is spent only once. */
@Injectable()
export class Tickets {
  constructor(
    private readonly database: Database,
    private readonly secrets: Secrets,
  ) {}

  async open(
    connection: Connection,
    { purpose, userId, code, payload }: NewTicket,
  ): Promise<string> {
    const id = crypto.randomUUID();
    await connection
      .insertInto('tickets')
      .values({
        id,
        purpose,
        user_id: userId ?? null,
        code_hash: code ? this.secrets.hashCode(id, code) : null,
        payload: JSON.stringify(payload ?? {}),
        expires_at: sql<Date>`now() + make_interval(mins => ${MINUTES})`,
      })
      .execute();
    return id;
  }

  /**
   * Spends one guess before looking at it, outside any transaction: requests that arrive
   * together each count, and a refusal later on does not give the guess back.
   */
  async attempt(
    purpose: TicketPurpose,
    id: string,
  ): Promise<OpenTicket & { codeHash: Buffer | null }> {
    const ticket = await this.database
      .updateTable('tickets')
      .set({ attempts: sql`attempts + 1` })
      .where('id', '=', id)
      .where('purpose', '=', purpose)
      .where('expires_at', '>', sql<Date>`now()`)
      .where('attempts', '<=', MAX_ATTEMPTS)
      .returning(['id', 'user_id', 'payload', 'code_hash', 'attempts'])
      .executeTakeFirst();
    if (!ticket) throw new Refusal('WRONG_CODE');
    if (ticket.attempts > MAX_ATTEMPTS) throw new Refusal('CODE_EXHAUSTED');
    return {
      id: ticket.id,
      userId: ticket.user_id,
      payload: ticket.payload,
      codeHash: ticket.code_hash,
    };
  }

  async attemptCode(purpose: TicketPurpose, id: string, code: string): Promise<OpenTicket> {
    const { codeHash, ...ticket } = await this.attempt(purpose, id);
    if (!codeHash?.equals(this.secrets.hashCode(id, code))) throw new Refusal('WRONG_CODE');
    return ticket;
  }

  /** Spends the ticket for good. Of two requests that got here together, only one goes on. */
  async consume(connection: Connection, id: string): Promise<void> {
    const { numDeletedRows } = await connection
      .deleteFrom('tickets')
      .where('id', '=', id)
      .executeTakeFirst();
    if (numDeletedRows === 0n) throw new Refusal('WRONG_CODE');
  }
}
