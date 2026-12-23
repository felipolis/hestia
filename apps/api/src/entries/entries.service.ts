import type {
  CreateEntryInput,
  Entry,
  EntryRepeat,
  EntryScope,
  MonthView,
  PayBillInput,
  Series,
  SeriesKind,
  UpdateEntryInput,
} from '@hestia/contracts';
import {
  addMonths,
  carryBalances,
  type Month,
  type MonthBalance,
  monthOf,
  today,
} from '@hestia/money';
import { Injectable } from '@nestjs/common';
import { type Selectable, sql } from 'kysely';
import pg from 'pg';
import type { HestiaTransaction } from '../database/database.js';
import { HomeDatabase, type HomeMember } from '../database/home-database.js';
import type { Schema } from '../database/schema.js';
import { Refusal } from '../security/refusal.js';
import {
  forecastEnd,
  MONTHS_APART,
  planInstallments,
  planRecurring,
  type SeriesPlan,
  shiftDate,
} from './series-plan.js';

const FOREIGN_KEY_VIOLATION = '23503';
const MAX_SERIES = 1000;
const NO_CATEGORY = 'none';

/** An entry next to what its series says about it. */
interface EntryRow extends Selectable<Schema['entries']> {
  kind: SeriesKind | null;
  variable: boolean | null;
  end_month: Month | null;
  installment_count: number | null;
}

type LockedEntry = Pick<EntryRow, 'series_id' | 'occurrence'> & { kind?: SeriesKind };

@Injectable()
export class EntriesService {
  constructor(private readonly homes: HomeDatabase) {}

  async readMonth({ userId, homeId }: HomeMember, month: Month): Promise<MonthView> {
    if (month > forecastEnd()) throw new Refusal('NOT_FOUND');
    return this.homes.run(userId, async (transaction) => {
      const balance = (await this.readBalances(transaction, homeId, month)).at(-1);
      if (!balance) throw new Error('No balance for the month');
      const entries = await this.listEntries(transaction, homeId, month);
      return {
        balance,
        previousByCategory: await this.sumByCategory(transaction, homeId, addMonths(month, -1)),
        entries,
        unsettled: await this.listUnsettled(transaction, homeId, month),
        resting: await this.listResting(transaction, homeId, month, entries),
      };
    });
  }

  async readForecast(
    { userId, homeId }: HomeMember,
    { from, to }: { from: Month; to: Month },
  ): Promise<MonthBalance[]> {
    if (from > to || to > forecastEnd()) throw new Refusal('INVALID_INPUT');
    const balances = await this.homes.run(userId, (transaction) =>
      this.readBalances(transaction, homeId, to),
    );
    return balances.filter(({ month }) => month >= from);
  }

  create({ userId, homeId }: HomeMember, input: CreateEntryInput): Promise<{ id: string }> {
    return this.write(userId, (transaction) => this.insert(transaction, homeId, input));
  }

  private async insert(
    transaction: HestiaTransaction,
    homeId: string,
    input: CreateEntryInput,
  ): Promise<{ id: string }> {
    if (input.month > forecastEnd())
      throw new Refusal('INVALID_INPUT', { month: { code: 'monthTooFar' } });
    const { repeat } = input;
    const common = {
      home_id: homeId,
      direction: input.direction,
      description: input.description,
      category_id: input.categoryId,
      payment_method_id: input.paymentMethodId,
      note: input.note,
    };
    if (repeat.kind === 'once') {
      const { amount, month, date, paid } = input;
      return transaction
        .insertInto('entries')
        .values({ ...common, amount, month, date, paid, series_id: null, occurrence: null })
        .returning('id')
        .executeTakeFirstOrThrow();
    }
    await this.checkRoom(transaction, homeId);
    const plan: SeriesPlan =
      repeat.kind === 'installments'
        ? planInstallments({ ...input, repeat })
        : planRecurring({ ...input, repeat });
    const [first] = plan.entries;
    if (!first) throw new Error('A series without entries');
    const { id: seriesId } = await transaction
      .insertInto('series')
      .values({
        ...common,
        kind: repeat.kind,
        amount: first.amount,
        variable: plan.variable,
        start_month: plan.startMonth,
        end_month: plan.endMonth,
        first_date: input.date,
        installment_count: plan.installmentCount,
        next_occurrence: plan.nextOccurrence,
      })
      .returning('id')
      .executeTakeFirstOrThrow();
    const rows = await transaction
      .insertInto('entries')
      .values(
        plan.entries.map((entry) => ({
          ...common,
          ...entry,
          paid: entry === first && input.paid,
          series_id: seriesId,
        })),
      )
      .returning(['id', 'occurrence'])
      .execute();
    return { id: rows.find((row) => row.occurrence === first.occurrence)?.id ?? '' };
  }

  /** Changes one entry or, when it repeats, also the ones after it not paid yet. */
  async update({ userId, homeId }: HomeMember, id: string, input: UpdateEntryInput): Promise<void> {
    const shared = {
      description: input.description,
      amount: input.amount,
      category_id: input.categoryId,
      payment_method_id: input.paymentMethodId,
      note: input.note,
    };
    await this.write(userId, async (transaction) => {
      const entry = await this.lock(transaction, homeId, id);
      const { month, date, paid, repeat, direction = entry.direction } = input;
      if (entry.series_id && (repeat || input.direction)) throw new Refusal('INVALID_INPUT');
      if (repeat && repeat.kind !== 'once') {
        // It starts repeating from here: a series takes its place.
        await transaction.deleteFrom('entries').where('id', '=', id).execute();
        await this.insert(transaction, homeId, { ...input, direction, repeat });
        return;
      }
      if (month !== entry.month && month > forecastEnd())
        throw new Refusal('INVALID_INPUT', { month: { code: 'monthTooFar' } });
      // An estimate stops being one once someone writes its value or pays it.
      const estimated = entry.estimated && !paid && input.amount === entry.amount;
      await transaction
        .updateTable('entries')
        .set({ ...shared, direction, month, date, paid, estimated })
        .where('id', '=', id)
        .execute();
      if (!entry.series_id) return;
      const following = transaction
        .updateTable('entries')
        .where('series_id', '=', entry.series_id)
        .where('occurrence', '>', entry.occurrence)
        .where('paid', '=', false);
      if (input.scope === 'following') {
        await following.set(shared).execute();
        await transaction
          .updateTable('series')
          .set(shared)
          .where('id', '=', entry.series_id)
          .execute();
        if (date !== entry.date && month === entry.month)
          await this.moveFollowing(transaction, entry, date);
      } else if (entry.variable && input.amount !== entry.amount) {
        // The light bill changed: the newest value is the best guess for the next months.
        const { amount } = input;
        await following.where('estimated', '=', true).set({ amount }).execute();
        await transaction
          .updateTable('series')
          .set({ amount })
          .where('id', '=', entry.series_id)
          .execute();
      }
    });
  }

  /** A new day for a bill is a new day for the next ones; a purchase keeps one date for all. */
  private async moveFollowing(
    transaction: HestiaTransaction,
    { series_id: seriesId, occurrence: from, kind }: LockedEntry,
    date: string | null,
  ): Promise<void> {
    if (!seriesId || !kind || from === null) return;
    const dateAt = (occurrence: number) =>
      kind === 'installments' ? date : shiftDate(date, (occurrence - from) * MONTHS_APART[kind]);
    const following = await transaction
      .selectFrom('entries')
      .select(['id', 'occurrence'])
      .where('series_id', '=', seriesId)
      .where('occurrence', '>', from)
      .where('paid', '=', false)
      .execute();
    for (const { id, occurrence } of following) {
      await transaction
        .updateTable('entries')
        .set({ date: dateAt(occurrence ?? from) })
        .where('id', '=', id)
        .execute();
    }
    await transaction
      .updateTable('series')
      .set({ first_date: dateAt(0) })
      .where('id', '=', seriesId)
      .execute();
  }

  async setPaid({ userId, homeId }: HomeMember, id: string, paid: boolean): Promise<void> {
    await this.write(userId, async (transaction) => {
      const { numUpdatedRows } = await transaction
        .updateTable('entries')
        .set({ paid, ...(paid && { estimated: false }) })
        .where('home_id', '=', homeId)
        .where('id', '=', id)
        .executeTakeFirst();
      if (numUpdatedRows === 0n) throw new Refusal('NOT_FOUND');
    });
  }

  /** Pays, or takes back, everything a card or other method holds in the month. */
  async payBill(
    { userId, homeId }: HomeMember,
    month: Month,
    { paymentMethodId, paid }: PayBillInput,
  ): Promise<void> {
    await this.write(userId, (transaction) =>
      transaction
        .updateTable('entries')
        .set({ paid, ...(paid && { estimated: false }) })
        .where('home_id', '=', homeId)
        .where('month', '=', month)
        .where('direction', '=', 'expense')
        .where('payment_method_id', '=', paymentMethodId)
        .execute(),
    );
  }

  /** With the following ones, those already paid stay: that money did move. */
  async delete({ userId, homeId }: HomeMember, id: string, scope: EntryScope): Promise<void> {
    await this.write(userId, async (transaction) => {
      const entry = await this.lock(transaction, homeId, id);
      if (scope === 'this' || !entry.series_id || entry.occurrence === null) {
        await transaction.deleteFrom('entries').where('id', '=', id).execute();
        return;
      }
      const { occurrence, series_id: seriesId } = entry;
      await transaction
        .deleteFrom('entries')
        .where('series_id', '=', seriesId)
        .where((where) =>
          where.or([
            where('occurrence', '=', occurrence),
            where.and([where('occurrence', '>', occurrence), where('paid', '=', false)]),
          ]),
        )
        .execute();
      const remaining = await transaction
        .selectFrom('entries')
        .select('occurrence')
        .where('series_id', '=', seriesId)
        .orderBy('occurrence', 'desc')
        .limit(1)
        .executeTakeFirst();
      if (remaining?.occurrence == null) {
        await transaction.deleteFrom('series').where('id', '=', seriesId).execute();
      } else if (entry.start_month) {
        // Installments count from one; what goes on counts from zero.
        const turns = remaining.occurrence - (entry.kind === 'installments' ? 1 : 0);
        const offset = turns * MONTHS_APART[entry.kind ?? 'monthly'];
        await transaction
          .updateTable('series')
          .set({ end_month: addMonths(entry.start_month, offset) })
          .where('id', '=', seriesId)
          .execute();
      }
    });
  }

  listSeries({ userId, homeId }: HomeMember): Promise<Series[]> {
    const currentMonth = monthOf(today());
    return this.homes.run(userId, async (transaction) => {
      const rows = await transaction
        .selectFrom('series')
        .leftJoinLateral(
          (query) =>
            query
              .selectFrom('entries')
              .select((expression) => [
                expression.fn.countAll<number>().as('remaining_count'),
                sql<number>`coalesce(sum(amount), 0)::bigint`.as('remaining_amount'),
                sql<string | null>`(array_agg(id ORDER BY occurrence))[1]`.as('next_id'),
                sql<string | null>`(array_agg(month ORDER BY occurrence))[1]`.as('next_month'),
              ])
              .whereRef('entries.series_id', '=', 'series.id')
              .where('month', '>=', currentMonth)
              .where('paid', '=', false)
              .as('remaining'),
          (join) => join.onTrue(),
        )
        .selectAll()
        .where('series.home_id', '=', homeId)
        .orderBy('series.id')
        .execute();
      return rows.map((row) => ({
        id: row.id,
        kind: row.kind,
        direction: row.direction,
        description: row.description,
        amount: row.amount,
        variable: row.variable,
        categoryId: row.category_id,
        paymentMethodId: row.payment_method_id,
        startMonth: row.start_month,
        endMonth: row.end_month,
        installmentCount: row.installment_count,
        remainingCount: row.remaining_count ?? 0,
        remainingAmount: row.remaining_amount ?? 0,
        nextEntryId: row.next_id,
        nextMonth: row.next_month,
      }));
    });
  }

  private async readBalances(
    transaction: HestiaTransaction,
    homeId: string,
    until: Month,
  ): Promise<MonthBalance[]> {
    const { opening_balance } = await transaction
      .selectFrom('homes')
      .select('opening_balance')
      .where('id', '=', homeId)
      .executeTakeFirstOrThrow();
    const sumWhere = (condition: ReturnType<typeof sql<boolean>>) =>
      sql<number>`coalesce(sum(amount) FILTER (WHERE ${condition}), 0)::bigint`;
    const totals = await transaction
      .selectFrom('entries')
      .select([
        'month',
        sumWhere(sql`direction = 'income'`).as('income'),
        sumWhere(sql`direction = 'expense'`).as('expense'),
        sumWhere(sql`direction = 'income' AND paid`).as('paidIncome'),
        sumWhere(sql`direction = 'expense' AND paid`).as('paidExpense'),
      ])
      .where('home_id', '=', homeId)
      .where('month', '<=', until)
      .groupBy('month')
      .execute();
    return carryBalances(opening_balance, totals, until);
  }

  private async sumByCategory(
    transaction: HestiaTransaction,
    homeId: string,
    month: Month,
  ): Promise<Record<string, number>> {
    const rows = await transaction
      .selectFrom('entries')
      .select(['category_id', sql<number>`sum(amount)::bigint`.as('total')])
      .where('home_id', '=', homeId)
      .where('month', '=', month)
      .where('direction', '=', 'expense')
      .groupBy('category_id')
      .execute();
    return Object.fromEntries(rows.map((row) => [row.category_id ?? NO_CATEGORY, row.total]));
  }

  private async listEntries(
    transaction: HestiaTransaction,
    homeId: string,
    month: Month,
  ): Promise<Entry[]> {
    const rows = await this.selectEntries(transaction, homeId)
      .where('month', '=', month)
      .orderBy('entries.date', (order) => order.asc().nullsLast())
      .orderBy('entries.id')
      .execute();
    return rows.map((row) => this.describe(row));
  }

  private listUnsettled(
    transaction: HestiaTransaction,
    homeId: string,
    month: Month,
  ): Promise<MonthView['unsettled']> | [] {
    if (month !== monthOf(today())) return [];
    return transaction
      .selectFrom('entries')
      .select((expression) => ['month', expression.fn.countAll<number>().as('count')])
      .where('home_id', '=', homeId)
      .where('month', '<', month)
      .where('paid', '=', false)
      .groupBy('month')
      .orderBy('month', 'desc')
      .execute();
  }

  private async listResting(
    transaction: HestiaTransaction,
    homeId: string,
    month: Month,
    here: Entry[],
  ): Promise<Entry[]> {
    const rows = await this.selectEntries(transaction, homeId)
      .distinctOn('entries.series_id')
      .where('kind', '=', 'yearly')
      .where('month', '>', month)
      // Further than that it has not begun yet, or skips this turn.
      .where('month', '<=', addMonths(month, MONTHS_APART.yearly))
      .orderBy('entries.series_id')
      .orderBy('month')
      .execute();
    const present = new Set(here.map(({ repeat }) => 'seriesId' in repeat && repeat.seriesId));
    return rows
      .map((row) => this.describe(row))
      .filter(({ repeat }) => !('seriesId' in repeat && present.has(repeat.seriesId)))
      .sort((a, b) => a.month.localeCompare(b.month));
  }

  private selectEntries(transaction: HestiaTransaction, homeId: string) {
    return transaction
      .selectFrom('entries')
      .leftJoin('series', 'series.id', 'entries.series_id')
      .selectAll('entries')
      .select(['kind', 'variable', 'end_month', 'installment_count'])
      .where('entries.home_id', '=', homeId);
  }

  private describe(row: EntryRow): Entry {
    return {
      id: row.id,
      direction: row.direction,
      description: row.description,
      amount: row.amount,
      month: row.month,
      date: row.date,
      categoryId: row.category_id,
      paymentMethodId: row.payment_method_id,
      note: row.note,
      paid: row.paid,
      estimated: row.estimated,
      repeat: this.describeRepeat(row),
    };
  }

  private describeRepeat(row: EntryRow): EntryRepeat {
    const { series_id: seriesId, occurrence, kind } = row;
    if (!seriesId || !kind || occurrence === null) return { kind: 'once' };
    const variable = row.variable ?? false;
    switch (kind) {
      case 'monthly':
        return { kind, seriesId, variable, until: row.end_month };
      case 'yearly':
        return { kind, seriesId, variable };
      case 'installments':
        return { kind, seriesId, number: occurrence, count: row.installment_count ?? occurrence };
    }
  }

  /** The entry and its series, both held until the change is done. */
  private async lock(transaction: HestiaTransaction, homeId: string, id: string) {
    const found = await transaction
      .selectFrom('entries')
      .select('series_id')
      .where('home_id', '=', homeId)
      .where('id', '=', id)
      .executeTakeFirst();
    // The series first, always: two changes to it wait in line instead of deadlocking.
    const series = found?.series_id
      ? await transaction
          .selectFrom('series')
          .select(['kind', 'variable', 'start_month'])
          .where('id', '=', found.series_id)
          .forUpdate()
          .executeTakeFirst()
      : undefined;
    const entry = await transaction
      .selectFrom('entries')
      .select(['amount', 'direction', 'month', 'date', 'estimated', 'series_id', 'occurrence'])
      .where('home_id', '=', homeId)
      .where('id', '=', id)
      .forUpdate()
      .executeTakeFirst();
    if (!entry) throw new Refusal('NOT_FOUND');
    return { ...entry, ...series };
  }

  private async checkRoom(transaction: HestiaTransaction, homeId: string): Promise<void> {
    const { count } = await transaction
      .selectFrom('series')
      .select((expression) => expression.fn.countAll<number>().as('count'))
      .where('home_id', '=', homeId)
      .executeTakeFirstOrThrow();
    if (count >= MAX_SERIES) throw new Refusal('LIMIT_REACHED');
  }

  /** A category or method that is not of this home breaks a reference: to the person, it is not there. */
  private async write<Result>(
    userId: string,
    work: (transaction: HestiaTransaction) => Promise<Result>,
  ): Promise<Result> {
    try {
      return await this.homes.run(userId, work);
    } catch (error) {
      if (error instanceof pg.DatabaseError && error.code === FOREIGN_KEY_VIOLATION) {
        throw new Refusal('NOT_FOUND');
      }
      throw error;
    }
  }
}
