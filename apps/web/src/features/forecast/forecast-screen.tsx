'use client';

import type { Month, MonthBalance } from '@juno/money';
import { useQuery } from '@tanstack/react-query';
import clsx from 'clsx';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Notice } from '@/design/notice';
import { EmptyState, LoadProblem, ScreenTitle } from '@/features/shell/screen-parts';
import { useFormat } from '@/i18n/use-format';
import { queries } from '@/lib/queries';
import { ForecastChart } from './forecast-chart';

function useOutlook(balances: MonthBalance[]): { tone: 'tip' | 'good'; text: string } {
  const t = useTranslations('forecast');
  const format = useFormat();
  const [first] = balances;
  const last = balances.at(-1);
  if (!first || !last) return { tone: 'tip', text: '' };
  const firstRed = balances.find(({ expectedBalance }) => expectedBalance < 0);
  if (firstRed) {
    return {
      tone: 'tip',
      text: t('runsOut', { month: format.month(firstRed.month) }),
    };
  }
  const change = last.expectedBalance - first.expectedBalance;
  const month = format.month(last.month);
  if (change === 0) return { tone: 'good', text: t('same', { month }) };
  const amount = format.money(Math.abs(change));
  return change > 0
    ? { tone: 'good', text: t('grows', { amount, month }) }
    : { tone: 'tip', text: t('shrinks', { amount, month }) };
}

/** Where the money is heading, in a sentence. */
function Outlook({ balances }: { balances: MonthBalance[] }) {
  const t = useTranslations('forecast');
  const { tone, text } = useOutlook(balances);
  return (
    <Notice tone={tone}>
      {text} {t('basis')}
    </Notice>
  );
}

export function ForecastScreen({ from, to }: { from: Month; to: Month }) {
  const t = useTranslations('forecast');
  const { data, error, refetch } = useQuery(queries.forecast(from, to));
  if (error && !data) return <LoadProblem error={error} onRetry={refetch} />;
  if (!data) return null;
  if (data.every(({ income, expense }) => income === 0 && expense === 0)) {
    return (
      <>
        <ScreenTitle>{t('title')}</ScreenTitle>
        <EmptyState mood="searching" title={t('emptyTitle')}>
          {t('emptyText')}
        </EmptyState>
      </>
    );
  }
  return (
    <>
      <ScreenTitle>{t('title')}</ScreenTitle>
      <div className="flex flex-col gap-5">
        <ForecastChart balances={data} />
        <Outlook balances={data} />
        <MonthTable balances={data} />
      </div>
    </>
  );
}

/** The numbers of the chart, for whoever prefers to read them. */
function MonthTable({ balances }: { balances: MonthBalance[] }) {
  const t = useTranslations('forecast');
  const format = useFormat();
  return (
    <div className="overflow-x-auto rounded-card bg-surface p-2">
      <table className="w-full text-right max-sm:text-sm">
        <caption className="sr-only">{t('table')}</caption>
        <thead>
          <tr className="text-sm text-soft">
            <th scope="col" className="px-2 py-3 sm:px-4 text-left font-semibold">
              {t('month')}
            </th>
            <th scope="col" className="hidden px-2 py-3 sm:px-4 font-semibold sm:table-cell">
              {t('income')}
            </th>
            <th scope="col" className="hidden px-2 py-3 sm:px-4 font-semibold sm:table-cell">
              {t('expense')}
            </th>
            <th scope="col" className="px-2 py-3 sm:px-4 font-semibold">
              {t('result')}
            </th>
            <th scope="col" className="px-2 py-3 sm:px-4 font-semibold">
              {t('left')}
            </th>
          </tr>
        </thead>
        <tbody className="divide-y-2 divide-sunken">
          {balances.map(({ month, income, expense, result, expectedBalance }) => (
            <tr key={month}>
              <th scope="row" className="px-2 py-3 sm:px-4 text-left font-semibold">
                <Link
                  href={`/month/${month}`}
                  className="focus-ring rounded-md underline-offset-4 hover:underline"
                >
                  {format.month(month)}
                </Link>
              </th>
              <td className="hidden px-2 py-3 sm:px-4 sm:table-cell">{format.money(income)}</td>
              <td className="hidden px-2 py-3 sm:px-4 sm:table-cell">{format.money(expense)}</td>
              <td className="px-2 py-3 sm:px-4">{format.money(result)}</td>
              <td
                className={clsx(
                  'px-2 py-3 sm:px-4 font-semibold font-display sm:text-lg',
                  expectedBalance < 0 && 'text-alarm-ink',
                )}
              >
                {format.money(expectedBalance)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
