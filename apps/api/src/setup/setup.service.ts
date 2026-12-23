import type {
  Category,
  CategoryInput,
  Currency,
  HomeSettingsInput,
  HomeSetup,
  PaymentMethod,
  PaymentMethodInput,
} from '@hestia/contracts';
import { Injectable } from '@nestjs/common';
import { sql } from 'kysely';
import pg from 'pg';
import type { HestiaTransaction } from '../database/database.js';
import { HomeDatabase, type HomeMember } from '../database/home-database.js';
import { Refusal } from '../security/refusal.js';

const MAX_ITEMS = 100;
const UNIQUE_VIOLATION = '23505';

function toColumns(input: PaymentMethodInput) {
  const card = input.kind === 'credit_card' ? input : null;
  return {
    kind: input.kind,
    name: input.name,
    color: input.color,
    closing_day: card?.closingDay ?? null,
    due_day: card?.dueDay ?? null,
  };
}

/** What a person arranges once and uses every month: categories, cards and other ways to pay. */
@Injectable()
export class SetupService {
  constructor(private readonly homes: HomeDatabase) {}

  read({ userId, homeId }: HomeMember): Promise<HomeSetup> {
    return this.homes.run(userId, async (transaction) => {
      const home = await transaction
        .selectFrom('homes')
        .select(['opening_balance', 'currency', 'onboarded_at'])
        .where('id', '=', homeId)
        .executeTakeFirstOrThrow();
      const categories = await transaction
        .selectFrom('categories')
        .select(['id', 'direction', 'name', 'icon', 'color', 'archived'])
        .where('home_id', '=', homeId)
        // “Outros” closes the list, also after the categories the person adds.
        .orderBy(sql`lower(name) IN ('outros', 'other')`)
        .orderBy('id')
        .execute();
      const methods = await transaction
        .selectFrom('payment_methods')
        .selectAll()
        .where('home_id', '=', homeId)
        .orderBy('id')
        .execute();
      return {
        currency: home.currency as Currency,
        openingBalance: home.opening_balance,
        onboarded: home.onboarded_at !== null,
        categories: categories as Category[],
        paymentMethods: methods.map(
          (method): PaymentMethod => ({
            id: method.id,
            kind: method.kind,
            name: method.name,
            color: method.color as PaymentMethod['color'],
            closingDay: method.closing_day,
            dueDay: method.due_day,
            archived: method.archived,
          }),
        ),
      };
    });
  }

  async saveSettings({ userId, homeId }: HomeMember, input: HomeSettingsInput): Promise<void> {
    await this.homes.run(userId, (transaction) =>
      transaction
        .updateTable('homes')
        .set({
          opening_balance: input.openingBalance,
          onboarded_at: sql`coalesce(onboarded_at, now())`,
        })
        .where('id', '=', homeId)
        .execute(),
    );
  }

  /** Only the way of writing: every amount keeps its number. */
  async changeCurrency({ userId, homeId }: HomeMember, currency: Currency): Promise<void> {
    await this.homes.run(userId, (transaction) =>
      transaction.updateTable('homes').set({ currency }).where('id', '=', homeId).execute(),
    );
  }

  addCategory({ userId, homeId }: HomeMember, input: CategoryInput): Promise<{ id: string }> {
    return this.save(userId, async (transaction) => {
      await this.checkRoom(transaction, 'categories', homeId);
      return transaction
        .insertInto('categories')
        .values({ home_id: homeId, ...input })
        .returning('id')
        .executeTakeFirst();
    });
  }

  updateCategory(
    { userId, homeId }: HomeMember,
    id: string,
    { name, icon, color }: CategoryInput,
  ): Promise<{ id: string }> {
    return this.save(userId, (transaction) =>
      transaction
        .updateTable('categories')
        .set({ name, icon, color })
        .where('home_id', '=', homeId)
        .where('id', '=', id)
        .returning('id')
        .executeTakeFirst(),
    );
  }

  addPaymentMethod(
    { userId, homeId }: HomeMember,
    input: PaymentMethodInput,
  ): Promise<{ id: string }> {
    return this.save(userId, async (transaction) => {
      await this.checkRoom(transaction, 'payment_methods', homeId);
      return transaction
        .insertInto('payment_methods')
        .values({ home_id: homeId, ...toColumns(input) })
        .returning('id')
        .executeTakeFirst();
    });
  }

  updatePaymentMethod(
    { userId, homeId }: HomeMember,
    id: string,
    input: PaymentMethodInput,
  ): Promise<{ id: string }> {
    return this.save(userId, (transaction) =>
      transaction
        .updateTable('payment_methods')
        .set(toColumns(input))
        .where('home_id', '=', homeId)
        .where('id', '=', id)
        .returning('id')
        .executeTakeFirst(),
    );
  }

  /** Archived, it leaves the choices and stays on the old entries that use it. */
  archive(
    { userId, homeId }: HomeMember,
    table: 'categories' | 'payment_methods',
    id: string,
    archived: boolean,
  ): Promise<{ id: string }> {
    return this.save(userId, (transaction) =>
      transaction
        .updateTable(table)
        .set({ archived })
        .where('home_id', '=', homeId)
        .where('id', '=', id)
        .returning('id')
        .executeTakeFirst(),
    );
  }

  /** Only what no entry uses: the rest is archived, so that the past keeps its names. */
  async delete(
    { userId, homeId }: HomeMember,
    table: 'categories' | 'payment_methods',
    id: string,
  ): Promise<void> {
    const column = table === 'categories' ? 'category_id' : 'payment_method_id';
    await this.homes.run(userId, async (transaction) => {
      for (const user of ['entries', 'series'] as const) {
        const used = await transaction
          .selectFrom(user)
          .select('id')
          .where('home_id', '=', homeId)
          .where(column, '=', id)
          .limit(1)
          .executeTakeFirst();
        if (used) throw new Refusal('IN_USE');
      }
      const { numDeletedRows } = await transaction
        .deleteFrom(table)
        .where('home_id', '=', homeId)
        .where('id', '=', id)
        .executeTakeFirst();
      if (numDeletedRows === 0n) throw new Refusal('NOT_FOUND');
    });
  }

  private async save(
    userId: string,
    work: (transaction: HestiaTransaction) => Promise<{ id: string } | undefined>,
  ): Promise<{ id: string }> {
    try {
      const saved = await this.homes.run(userId, work);
      if (!saved) throw new Refusal('NOT_FOUND');
      return saved;
    } catch (error) {
      if (error instanceof pg.DatabaseError && error.code === UNIQUE_VIOLATION) {
        throw new Refusal('NAME_TAKEN', { name: { code: 'nameTaken' } });
      }
      throw error;
    }
  }

  private async checkRoom(
    transaction: HestiaTransaction,
    table: 'categories' | 'payment_methods',
    homeId: string,
  ): Promise<void> {
    const { count } = await transaction
      .selectFrom(table)
      .select((expression) => expression.fn.countAll<number>().as('count'))
      .where('home_id', '=', homeId)
      .executeTakeFirstOrThrow();
    if (count >= MAX_ITEMS) throw new Refusal('LIMIT_REACHED');
  }
}
