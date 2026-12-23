'use client';

import type { Cents, MonthBalance } from '@hestia/money';
import clsx from 'clsx';
import { useTranslations } from 'next-intl';
import { Money } from '@/design/money';
import { useFormat } from '@/i18n/use-format';

function Figure({
  label,
  cents,
  detail,
  progress,
  className,
}: {
  label: string;
  cents: Cents;
  detail: string;
  /** From 0 to 1, when there is a way to go. */
  progress?: number;
  className: string;
}) {
  return (
    <div className={clsx('flex flex-col rounded-card px-5 py-4 text-coal', className)}>
      <dt className="font-semibold">{label}</dt>
      <dd className="font-display font-extrabold text-3xl tracking-tight xl:text-4xl">
        <Money cents={cents} />
      </dd>
      <dd className="mt-auto pt-3 text-sm">
        {progress !== undefined && (
          <span className="mb-1.5 block h-2 overflow-hidden rounded-full bg-coal/15">
            <span
              className="block h-full rounded-full bg-coal transition-[width] duration-500"
              style={{ width: `${progress * 100}%` }}
            />
          </span>
        )}
        {detail}
      </dd>
    </div>
  );
}

const share = (part: Cents, whole: Cents) => (whole > 0 ? part / whole : 0);

/** What comes in, what goes out and the difference: the summary of the old spreadsheet. */
export function MonthFigures({ balance }: { balance: MonthBalance }) {
  const { income, paidIncome, expense, paidExpense, result } = balance;
  const t = useTranslations('month');
  const format = useFormat();
  const missing = expense - paidExpense;
  const describeExpense = () => {
    if (expense === 0) return t('nothingYet');
    return missing > 0 ? t('missing', { amount: format.money(missing) }) : t('allPaid');
  };
  const describeResult = () => {
    if (result === 0) return t('evenResult');
    return t(result > 0 ? 'positiveResult' : 'negativeResult');
  };
  return (
    <dl className="grid gap-3 sm:grid-cols-3">
      <Figure
        label={t('income')}
        cents={income}
        progress={share(paidIncome, income)}
        detail={income > 0 ? t('received', { amount: format.money(paidIncome) }) : t('nothingYet')}
        className="bg-mint"
      />
      <Figure
        label={t('expenses')}
        cents={expense}
        progress={share(paidExpense, expense)}
        detail={describeExpense()}
        className="bg-rose"
      />
      <Figure label={t('balance')} cents={result} detail={describeResult()} className="bg-butter" />
    </dl>
  );
}
