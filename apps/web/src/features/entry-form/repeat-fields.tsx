'use client';

import { faCalendarDay, faRepeat, faScissors, faTag } from '@fortawesome/free-solid-svg-icons';
import { MAX_INSTALLMENTS } from '@hestia/contracts';
import { splitCents } from '@hestia/money';
import { useTranslations } from 'next-intl';
import { Segmented, Switch } from '@/design/choices';
import { Select } from '@/design/select';
import { useFormat } from '@/i18n/use-format';
import type { Draft } from './draft';
import { MonthSelect } from './month-select';

const KINDS = [
  { value: 'once', label: 'once', icon: faTag },
  { value: 'monthly', label: 'monthly', icon: faRepeat },
  { value: 'yearly', label: 'yearly', icon: faCalendarDay },
  { value: 'installments', label: 'installments', icon: faScissors },
] as const;
const AMOUNT_IS = [
  { value: 'total', label: 'amountTotal' },
  { value: 'each', label: 'amountEach' },
] as const;

const numbers = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, index) => {
    const value = String(from + index);
    return { value, label: value };
  });

/** "3 payments of R$ 400.00", before saving. */
function Summary({ draft: { amount, count, amountIs } }: { draft: Draft }) {
  const t = useTranslations('repeat');
  const format = useFormat();
  const [largest = 0] = amountIs === 'total' ? splitCents(amount, count) : [amount];
  const total = amountIs === 'total' ? amount : amount * count;
  return (
    <p className="font-medium text-soft">
      {t('summary', { count, each: format.money(largest), total: format.money(total) })}
    </p>
  );
}

/** How often the entry comes back, and until when. */
export function RepeatFields({
  draft,
  onChange,
}: {
  draft: Draft;
  onChange: (changes: Partial<Draft>) => void;
}) {
  const t = useTranslations('repeat');
  const format = useFormat();
  return (
    <div className="flex flex-col gap-4">
      <Segmented
        label={t('label')}
        options={KINDS.map(({ value, label, icon }) => ({ value, icon, label: t(label) }))}
        value={draft.repeat}
        onChange={(repeat) => onChange({ repeat })}
      />
      {draft.repeat === 'monthly' && (
        <div className="flex flex-col gap-3 rounded-control bg-surface p-4">
          <Switch isSelected={draft.variable} onChange={(variable) => onChange({ variable })}>
            {t('variesMonthly')}
          </Switch>
          <Switch
            isSelected={draft.until !== null}
            onChange={(ends) => onChange({ until: ends ? draft.month : null })}
          >
            {t('ends')}
          </Switch>
          {draft.until !== null && (
            <MonthSelect
              label={t('lastMonth')}
              name="repeat.until"
              value={draft.until}
              from={draft.month}
              onChange={(until) => onChange({ until })}
            />
          )}
        </div>
      )}
      {draft.repeat === 'yearly' && (
        <div className="flex flex-col gap-3 rounded-control bg-surface p-4">
          <Switch isSelected={draft.variable} onChange={(variable) => onChange({ variable })}>
            {t('variesYearly')}
          </Switch>
          <p className="font-medium text-soft">
            {t('yearlyText', { month: format.monthName(draft.month) })}
          </p>
        </div>
      )}
      {draft.repeat === 'installments' && (
        <div className="flex flex-col gap-4 rounded-control bg-surface p-4">
          <Segmented
            label={t('amountIs')}
            options={AMOUNT_IS.map(({ value, label }) => ({ value, label: t(label) }))}
            value={draft.amountIs}
            onChange={(amountIs) => onChange({ amountIs })}
          />
          <div className="grid grid-cols-2 gap-4">
            <Select
              label={t('count')}
              name="repeat.count"
              options={numbers(2, MAX_INSTALLMENTS)}
              value={String(draft.count)}
              onChange={(count) =>
                onChange({ count: Number(count), startAt: Math.min(draft.startAt, Number(count)) })
              }
            />
            <Select
              label={t('startAt')}
              name="repeat.startAt"
              options={numbers(1, draft.count).map(({ value }) => ({
                value,
                label: t('ordinal', { number: Number(value) }),
              }))}
              value={String(draft.startAt)}
              onChange={(startAt) => onChange({ startAt: Number(startAt) })}
            />
          </div>
          <Summary draft={draft} />
        </div>
      )}
    </div>
  );
}
