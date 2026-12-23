import type { Direction, ImportInput, ImportResult } from '@hestia/contracts';
import { Injectable } from '@nestjs/common';
import type { HestiaTransaction } from '../database/database.js';
import { HomeDatabase, type HomeMember } from '../database/home-database.js';
import { Refusal } from '../security/refusal.js';
import { forecastEnd } from './series-plan.js';

const MAX_NEW_NAMES = 60;

/** Brings in the months a person kept in a spreadsheet, all of them or none. */
@Injectable()
export class ImportService {
  constructor(private readonly homes: HomeDatabase) {}

  async import({ userId, homeId }: HomeMember, input: ImportInput): Promise<ImportResult> {
    if (input.entries.some(({ month }) => month > forecastEnd()))
      throw new Refusal('INVALID_INPUT');
    return this.homes.run(userId, async (transaction) => {
      // One import at a time in each home; the same one again only repeats its answer.
      await transaction
        .selectFrom('homes')
        .select('id')
        .where('id', '=', homeId)
        .forUpdate()
        .execute();
      const done = await transaction
        .selectFrom('imports')
        .select('imported')
        .where('home_id', '=', homeId)
        .where('id', '=', input.id)
        .executeTakeFirst();
      if (done) return done;
      const categories = await this.matchCategories(transaction, homeId, input);
      const methods = await this.matchPaymentMethods(transaction, homeId, input);
      await transaction
        .insertInto('entries')
        .values(
          input.entries.map((entry) => ({
            home_id: homeId,
            direction: entry.direction,
            description: entry.description,
            amount: entry.amount,
            month: entry.month,
            date: null,
            category_id: entry.category
              ? (categories.get(this.categoryKey(entry.direction, entry.category)) ?? null)
              : null,
            payment_method_id: methods.get(entry.paymentMethod?.toLowerCase() ?? '') ?? null,
            paid: entry.paid,
            series_id: null,
            occurrence: null,
          })),
        )
        .execute();
      if (input.openingBalance !== null) {
        await transaction
          .updateTable('homes')
          .set({ opening_balance: input.openingBalance })
          .where('id', '=', homeId)
          .execute();
      }
      const imported = input.entries.length;
      await transaction
        .insertInto('imports')
        .values({ home_id: homeId, id: input.id, imported })
        .execute();
      return { imported };
    });
  }

  private async matchCategories(
    transaction: HestiaTransaction,
    homeId: string,
    { entries }: ImportInput,
  ): Promise<Map<string, string>> {
    const existing = await transaction
      .selectFrom('categories')
      .select(['id', 'direction', 'name'])
      .where('home_id', '=', homeId)
      .execute();
    const byKey = new Map(
      existing.map((row) => [this.categoryKey(row.direction, row.name), row.id]),
    );
    const missing = new Map(
      entries.flatMap(({ direction, category }) => {
        const key = category && this.categoryKey(direction, category);
        return key && !byKey.has(key) ? [[key, { direction, name: category }] as const] : [];
      }),
    );
    if (missing.size > MAX_NEW_NAMES) throw new Refusal('LIMIT_REACHED');
    if (missing.size === 0) return byKey;
    const created = await transaction
      .insertInto('categories')
      .values(
        [...missing.values()].map(({ direction, name }) => ({
          home_id: homeId,
          direction,
          name,
          icon: 'receipt',
          color: 'slate',
        })),
      )
      .returning(['id', 'direction', 'name'])
      .execute();
    for (const row of created) byKey.set(this.categoryKey(row.direction, row.name), row.id);
    return byKey;
  }

  private async matchPaymentMethods(
    transaction: HestiaTransaction,
    homeId: string,
    { entries }: ImportInput,
  ): Promise<Map<string, string>> {
    const existing = await transaction
      .selectFrom('payment_methods')
      .select(['id', 'name'])
      .where('home_id', '=', homeId)
      .execute();
    const byName = new Map(existing.map((row) => [row.name.toLowerCase(), row.id]));
    const missing = new Map(
      entries.flatMap(({ paymentMethod }) => {
        const key = paymentMethod?.toLowerCase();
        return paymentMethod && key && !byName.has(key) ? [[key, paymentMethod] as const] : [];
      }),
    );
    if (missing.size > MAX_NEW_NAMES) throw new Refusal('LIMIT_REACHED');
    if (missing.size === 0) return byName;
    const created = await transaction
      .insertInto('payment_methods')
      .values(
        [...missing.values()].map((name) => {
          const card = /cr[ée]dit|cart[ãa]o/i.test(name);
          return {
            home_id: homeId,
            kind: card ? ('credit_card' as const) : ('transfer' as const),
            name,
            color: card ? 'grape' : 'slate',
            // A guess the person corrects on the card's page: the sheet does not say the days.
            closing_day: card ? 1 : null,
            due_day: card ? 10 : null,
          };
        }),
      )
      .returning(['id', 'name'])
      .execute();
    for (const row of created) byName.set(row.name.toLowerCase(), row.id);
    return byName;
  }

  private categoryKey(direction: Direction, name: string): string {
    return `${direction}:${name.toLowerCase()}`;
  }
}
