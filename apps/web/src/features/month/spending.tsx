'use client';

import type { Entry } from '@juno/contracts';
import type { Cents } from '@juno/money';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Segmented } from '@/design/choices';
import { CategoryTile, ColorDot } from '@/design/swatches';
import { useFormat } from '@/i18n/use-format';
import { useSetup } from '@/lib/use-setup';
import { groupEntries } from './groups';
import { useGroupName } from './use-group-name';

/** Where the money of the month went, from the largest slice to the smallest. */
export function Spending({
  expenses,
  previousByCategory,
}: {
  expenses: Entry[];
  previousByCategory: Record<string, number>;
}) {
  const t = useTranslations('month');
  const format = useFormat();
  const nameOf = useGroupName();
  const setup = useSetup();
  const [view, setView] = useState<'category' | 'payment'>('category');
  const groups = groupEntries(expenses, view, setup).sort((a, b) => b.total - a.total);
  const total = groups.reduce((sum, group) => sum + group.total, 0);
  const largest = groups[0]?.total || 1;
  const hasPrevious = Object.keys(previousByCategory).length > 0;
  const compare = (now: Cents, before: Cents) => {
    if (before === 0) return t('newThisMonth');
    const change = Math.round(((now - before) / before) * 100);
    if (change === 0) return t('sameAsLast');
    return t(change > 0 ? 'moreThanLast' : 'lessThanLast', { percent: Math.abs(change) });
  };
  return (
    <section aria-label={t('whereItWent')} className="rounded-card bg-surface p-5">
      <h2 className="mb-3 font-semibold text-2xl">{t('whereItWent')}</h2>
      <Segmented
        label={t('seeBy')}
        hideLabel
        options={[
          { value: 'category', label: t('byCategory') },
          { value: 'payment', label: t('byPayment') },
        ]}
        value={view}
        onChange={setView}
      />
      <ul className="mt-5 flex flex-col gap-4">
        {groups.map(({ total: amount, ...group }) => (
          <li key={group.key} className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3">
            {group.method ? (
              <ColorDot color={group.method.color} className="size-4" />
            ) : (
              <CategoryTile
                icon={group.category?.icon ?? 'receipt'}
                color={group.category?.color ?? 'slate'}
              />
            )}
            <div className="min-w-0">
              <p className="flex items-baseline justify-between gap-3">
                <span className="truncate font-semibold">{nameOf(group)}</span>
                <span className="font-semibold font-display">{format.money(amount)}</span>
              </p>
              <span className="mt-1 mb-0.5 block h-2.5 rounded-r-full bg-sunken">
                <span
                  className="block h-full min-w-1 rounded-r-[4px] bg-pond transition-[width] duration-500"
                  style={{ width: `${(amount / largest) * 100}%` }}
                />
              </span>
              <p className="flex justify-between gap-3 text-soft text-xs">
                <span>
                  {view === 'category' &&
                    hasPrevious &&
                    compare(amount, previousByCategory[group.key || 'none'] ?? 0)}
                </span>
                <span>{total > 0 && `${Math.round((amount / total) * 100)}%`}</span>
              </p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
