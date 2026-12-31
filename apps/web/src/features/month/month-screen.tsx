'use client';

import type { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import {
  faCircleCheck,
  faCreditCard,
  faPlus,
  faRepeat,
  faShapes,
} from '@fortawesome/free-solid-svg-icons';
import { type Month, monthOf, today } from '@juno/money';
import { useQuery } from '@tanstack/react-query';
import clsx from 'clsx';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Button } from '@/design/button';
import { Segmented } from '@/design/choices';
import { useEntryDialog } from '@/features/entry-form/entry-dialog';
import { EmptyState, LoadProblem } from '@/features/shell/screen-parts';
import { useFormat } from '@/i18n/use-format';
import { queries } from '@/lib/queries';
import { usePreference } from '@/lib/use-preference';
import { useSetup } from '@/lib/use-setup';
import { AdjustBalanceDialog } from './adjust-balance';
import { EntryGroups, EntryList } from './entry-groups';
import { GROUPINGS, type Grouping, groupEntries } from './groups';
import { MonthFigures } from './month-figures';
import { MonthHero } from './month-hero';
import { MonthPicker } from './month-picker';
import { RestingRows } from './resting';
import { Spending } from './spending';
import { Unsettled } from './unsettled';

const GROUPING_CHOICES: {
  value: Grouping;
  label: 'byRepeat' | 'byPayment' | 'byCategory' | 'byStatus';
  icon: IconDefinition;
}[] = [
  { value: 'repeat', label: 'byRepeat', icon: faRepeat },
  { value: 'payment', label: 'byPayment', icon: faCreditCard },
  { value: 'category', label: 'byCategory', icon: faShapes },
  { value: 'status', label: 'byStatus', icon: faCircleCheck },
];

export function MonthScreen({ month }: { month: Month }) {
  const t = useTranslations('month');
  const format = useFormat();
  const { data, error, refetch } = useQuery(queries.month(month));
  const setup = useSetup();
  const { create } = useEntryDialog();
  const [isAdjusting, setIsAdjusting] = useState(false);
  const current = monthOf(today());
  const [grouping, setGrouping] = usePreference('grouping', GROUPINGS, 'repeat');

  if (error && !data) return <LoadProblem error={error} onRetry={refetch} />;
  if (!data) return <MonthSkeleton />;

  const incomes = data.entries.filter(({ direction }) => direction === 'income');
  const expenses = data.entries.filter(({ direction }) => direction === 'expense');
  const restingIncomes = data.resting.filter(({ direction }) => direction === 'income');
  const restingExpenses = data.resting.filter(({ direction }) => direction === 'expense');
  return (
    <div className="flex flex-col gap-4 lg:gap-5">
      <MonthHero
        balance={data.balance}
        picker={<MonthPicker month={month} />}
        isPast={month < current}
        onAdjust={month === current ? () => setIsAdjusting(true) : undefined}
      />
      <Unsettled months={data.unsettled} />
      <MonthFigures balance={data.balance} />

      <div className="grid grid-cols-1 items-start gap-x-5 gap-y-8 pt-3 xl:grid-cols-[minmax(0,1fr)_21rem] 2xl:grid-cols-[minmax(0,1fr)_24rem]">
        <section aria-labelledby="expenses" className="order-2 min-w-0 xl:order-1">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 id="expenses" className="font-semibold text-2xl">
              {t('expenses')}
            </h2>
            {expenses.length > 0 && (
              <Segmented
                label={t('groupBy')}
                hideLabel
                options={GROUPING_CHOICES.map(({ value, label, icon }) => ({
                  ...{ value, icon },
                  label: t(label),
                }))}
                value={grouping}
                onChange={setGrouping}
                className="max-w-full"
              />
            )}
          </div>
          {expenses.length === 0 && (
            <EmptyState
              mood="hello"
              title={t('noExpenses')}
              action={
                <Button icon={faPlus} onPress={() => create({ month })}>
                  {t('addExpense')}
                </Button>
              }
            >
              {t('noExpensesText', { month: format.month(month) })}
            </EmptyState>
          )}
          <div className={clsx(expenses.length === 0 && restingExpenses.length > 0 && 'mt-4')}>
            <EntryGroups
              month={month}
              groups={groupEntries(expenses, grouping, setup)}
              resting={restingExpenses}
            />
          </div>
        </section>

        <div className="order-1 flex min-w-0 flex-col gap-5 xl:order-2">
          <section aria-label={t('income')} className="overflow-hidden rounded-card bg-surface">
            <header className="flex items-center justify-between gap-3 px-5 pt-4 pb-2">
              <h2 className="font-semibold text-2xl">{t('income')}</h2>
              <Button
                size="small"
                look="secondary"
                icon={faPlus}
                onPress={() => create({ month, direction: 'income' })}
              >
                {t('addIncome')}
              </Button>
            </header>
            {incomes.length > 0 ? (
              <EntryList month={month} entries={incomes} />
            ) : (
              <p className="px-5 pb-5 text-soft">{t('noIncome', { month: format.month(month) })}</p>
            )}
            {restingIncomes.length > 0 && <RestingRows month={month} entries={restingIncomes} />}
          </section>
          {expenses.length > 0 && (
            <div className="hidden xl:block">
              <Spending expenses={expenses} previousByCategory={data.previousByCategory} />
            </div>
          )}
        </div>
        {expenses.length > 0 && (
          <div className="order-3 xl:hidden">
            <Spending expenses={expenses} previousByCategory={data.previousByCategory} />
          </div>
        )}
      </div>
      <AdjustBalanceDialog
        currentBalance={data.balance.currentBalance}
        isOpen={isAdjusting}
        onClose={() => setIsAdjusting(false)}
      />
    </div>
  );
}

function MonthSkeleton() {
  const t = useTranslations('month');
  return (
    <div aria-busy className="flex animate-pulse flex-col gap-4 lg:gap-5">
      <span className="sr-only">{t('opening')}</span>
      <div className="h-120 rounded-[2rem] bg-sky-far md:h-93" />
      <div className="grid gap-3 sm:grid-cols-3">
        {['a', 'b', 'c'].map((key) => (
          <div key={key} className="h-34 rounded-card bg-sunken" />
        ))}
      </div>
      <div className="h-96 rounded-card bg-surface" />
    </div>
  );
}
