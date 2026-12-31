'use client';

import type { Cents, MonthBalance } from '@juno/money';
import clsx from 'clsx';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useFormat } from '@/i18n/use-format';

/** A round step that cuts the range in about four. */
function niceStep(range: number): number {
  const rough = range / 4;
  const power = 10 ** Math.floor(Math.log10(Math.max(rough, 100)));
  return ([1, 2, 5, 10].find((factor) => factor * power >= rough) ?? 10) * power;
}

/** A row of columns of water, one a month: how high each is tells what should be left at its end. */
export function ForecastChart({ balances }: { balances: MonthBalance[] }) {
  const t = useTranslations('forecast');
  const format = useFormat();
  const [pointed, setPointed] = useState(0);
  const values = balances.map(({ expectedBalance }) => expectedBalance);
  const step = niceStep(Math.max(0, ...values) - Math.min(0, ...values));
  const top = Math.max(1, Math.ceil(Math.max(0, ...values) / step)) * step;
  const bottom = Math.floor(Math.min(0, ...values) / step) * step;
  const range = top - bottom;
  const ticks = Array.from({ length: Math.round(range / step) + 1 }, (_, i) => bottom + i * step);
  const height = (cents: Cents) => `${(Math.abs(cents) / range) * 100}%`;
  const zero = `${(-bottom / range) * 100}%`;
  const shown = balances[pointed] ?? balances[0];
  if (!shown) return null;
  return (
    <figure className="overflow-hidden rounded-[2rem] bg-surface p-5 sm:p-7">
      <figcaption
        aria-live="polite"
        className="mb-6 flex flex-wrap items-end justify-between gap-4"
      >
        <div>
          <p className="text-soft">{t('leftAtEnd', { month: format.month(shown.month) })}</p>
          <p className="font-display font-semibold text-4xl tracking-tight sm:text-5xl">
            {format.money(shown.expectedBalance)}
          </p>
        </div>
        <dl className="flex gap-6 text-sm">
          <div>
            <dt className="text-soft">{t('income')}</dt>
            <dd className="font-semibold font-display text-lg">{format.money(shown.income)}</dd>
          </div>
          <div>
            <dt className="text-soft">{t('expense')}</dt>
            <dd className="font-semibold font-display text-lg">{format.money(shown.expense)}</dd>
          </div>
        </dl>
      </figcaption>
      <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3">
        <div aria-hidden className="relative h-64 w-14 text-right text-soft text-xs">
          {ticks.map((tick) => (
            <span
              key={tick}
              className="absolute right-0 translate-y-1/2 whitespace-nowrap"
              style={{ bottom: `${((tick - bottom) / range) * 100}%` }}
            >
              {format.shortMoney(tick)}
            </span>
          ))}
        </div>
        <div className="relative h-64">
          {ticks.map((tick) => (
            <span
              key={tick}
              aria-hidden
              className={clsx('absolute inset-x-0 h-px', tick === 0 ? 'bg-edge' : 'bg-sunken')}
              style={{ bottom: `${((tick - bottom) / range) * 100}%` }}
            />
          ))}
          <ul className="absolute inset-0 grid auto-cols-fr grid-flow-col">
            {balances.map(({ month, expectedBalance }, index) => {
              const isNegative = expectedBalance < 0;
              return (
                <li key={month} className="relative">
                  <Link
                    href={`/month/${month}`}
                    aria-label={`${format.month(month)}: ${format.money(expectedBalance)}`}
                    onMouseEnter={() => setPointed(index)}
                    onFocus={() => setPointed(index)}
                    className="focus-ring absolute inset-0 rounded-lg"
                  >
                    <span
                      className={clsx(
                        'absolute inset-x-[14%] mx-auto block max-w-11 transition-colors',
                        isNegative ? 'rounded-b-[4px]' : 'rounded-t-full',
                        index === pointed ? 'bg-beak' : isNegative ? 'bg-alarm' : 'bg-pond',
                      )}
                      style={
                        isNegative
                          ? { top: `calc(100% - ${zero})`, height: height(expectedBalance) }
                          : { bottom: zero, height: height(expectedBalance) }
                      }
                    />
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
        <span />
        <ul
          aria-hidden
          className="mt-2 grid auto-cols-fr grid-flow-col text-center text-soft text-xs"
        >
          {balances.map(({ month }, index) => (
            <li key={month} className={clsx(index === pointed && 'font-semibold text-ink')}>
              <span className="sm:hidden">{format.shortMonth(month).charAt(0).toUpperCase()}</span>
              <span className="max-sm:hidden">{format.shortMonth(month)}</span>
              {/* Near the end of a year only January says it: two years side by side would not fit. */}
              {(month.endsWith('-01') || (index === 0 && month.slice(5) < '10')) && (
                <span className="block">{month.slice(0, 4)}</span>
              )}
            </li>
          ))}
        </ul>
      </div>
    </figure>
  );
}
