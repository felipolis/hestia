import { addMonths } from '@hestia/money';
import type { Selectable } from 'kysely';
import type { Database } from '../database/database.js';
import type { Schema } from '../database/schema.js';
import { countOccurrences, MONTHS_APART, shiftDate } from './series-plan.js';

type Recurring = Pick<
  Selectable<Schema['series']>,
  'kind' | 'start_month' | 'end_month' | 'next_occurrence'
>;

const countMissing = (series: Recurring): number =>
  countOccurrences(series.kind, series.start_month, series.end_month) - series.next_occurrence;

/** Writes the months the forecast has just reached for everything that repeats. */
export async function extendSeries(database: Database): Promise<number> {
  const recurring = await database
    .selectFrom('series')
    .select(['id', 'kind', 'start_month', 'end_month', 'next_occurrence'])
    .where('kind', '!=', 'installments')
    .execute();
  // Asked of each one, not of the calendar: a night the job did not run leaves nothing behind.
  const behind = recurring.filter((series) => countMissing(series) > 0);
  let written = 0;
  for (const { id } of behind) written += await extendOne(database, id);
  return written;
}

function extendOne(database: Database, id: string): Promise<number> {
  return database.transaction().execute(async (transaction) => {
    // Read again under the lock: the person may have just ended or changed it.
    const series = await transaction
      .selectFrom('series')
      .selectAll()
      .where('id', '=', id)
      .forUpdate()
      .executeTakeFirst();
    if (!series) return 0;
    const count = countMissing(series);
    if (count <= 0) return 0;
    await transaction
      .insertInto('entries')
      .values(
        Array.from({ length: count }, (_, index) => {
          const occurrence = series.next_occurrence + index;
          const months = occurrence * MONTHS_APART[series.kind];
          return {
            home_id: series.home_id,
            direction: series.direction,
            description: series.description,
            amount: series.amount,
            month: addMonths(series.start_month, months),
            date: shiftDate(series.first_date, months),
            category_id: series.category_id,
            payment_method_id: series.payment_method_id,
            note: series.note,
            estimated: series.variable,
            series_id: series.id,
            occurrence,
          };
        }),
      )
      .execute();
    await transaction
      .updateTable('series')
      .set({ next_occurrence: series.next_occurrence + count })
      .where('id', '=', id)
      .execute();
    return count;
  });
}
