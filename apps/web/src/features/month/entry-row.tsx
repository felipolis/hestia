'use client';

import { faNoteSticky } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import type { Category, Entry, PaymentMethod } from '@hestia/contracts';
import { monthOf, today } from '@hestia/money';
import clsx from 'clsx';
import { useTranslations } from 'next-intl';
import { Button as AriaButton, Checkbox } from 'react-aria-components';
import { HearthMark } from '@/design/brand';
import { Money } from '@/design/money';
import { CategoryTile, ColorDot } from '@/design/swatches';
import { useFormat } from '@/i18n/use-format';

function useRepeatText({ repeat }: Entry): string | null {
  const t = useTranslations('entry');
  const format = useFormat();
  if (repeat.kind === 'installments') {
    return t('installment', { number: repeat.number, count: repeat.count });
  }
  if (repeat.kind === 'monthly' && repeat.until) {
    return t('until', { month: format.month(repeat.until) });
  }
  return repeat.kind === 'yearly' ? t('everyYear') : null;
}

/** The date of a card purchase or of an installment is the day it was bought, not a due date. */
function isOverdue({ direction, date, month, paid }: Entry, method?: PaymentMethod): boolean {
  if (direction === 'income' || paid || !date || method?.kind === 'credit_card') return false;
  return monthOf(date) === month && date < today();
}

/** An arch that lights up when the entry is paid. */
function PaidCheck({ entry, onChange }: { entry: Entry; onChange: (paid: boolean) => void }) {
  const t = useTranslations('entry');
  const done = entry.direction === 'income' ? 'received' : 'paid';
  return (
    <Checkbox
      aria-label={t(done, { name: entry.description })}
      isSelected={entry.paid}
      onChange={onChange}
      className="group relative z-10 grid size-11 shrink-0 place-items-center"
    >
      <span
        className={clsx(
          'relative h-7.5 w-7 rounded-arch transition-colors',
          'group-data-[focus-visible]:outline-3 group-data-[focus-visible]:outline-iris group-data-[focus-visible]:outline-offset-2',
          !entry.paid && 'border-2 border-edge group-data-[hovered]:border-ember',
        )}
      >
        {entry.paid && <HearthMark className="h-full w-full motion-safe:animate-rise" />}
      </span>
    </Checkbox>
  );
}

export function EntryRow({
  entry,
  category,
  method,
  onPaidChange,
  onOpen,
}: {
  entry: Entry;
  category?: Category;
  method?: PaymentMethod;
  onPaidChange: (paid: boolean) => void;
  onOpen: () => void;
}) {
  const t = useTranslations();
  const format = useFormat();
  const repeat = useRepeatText(entry);
  const isLate = isOverdue(entry, method);
  const date = entry.date && format.day(entry.date);
  const day = date && isLate ? t('entry.overdue', { day: date }) : date;
  return (
    <li className="relative grid grid-cols-[auto_auto_minmax(0,1fr)_auto] items-center gap-x-2.5 py-1.5 pr-4 pl-1.5 has-[button[data-hovered]]:bg-sunken/60 @2xl:grid-cols-[auto_auto_minmax(0,1fr)_8rem_minmax(0,8rem)_8rem]">
      <AriaButton
        aria-label={t('common.edit', { name: entry.description })}
        onPress={onOpen}
        className="focus-ring absolute inset-0 rounded-xl -outline-offset-3!"
      />
      <PaidCheck entry={entry} onChange={onPaidChange} />
      <CategoryTile icon={category?.icon ?? 'receipt'} color={category?.color ?? 'slate'} />
      <div className="min-w-0">
        <p className="truncate font-semibold">
          {entry.description}
          {entry.note && (
            <FontAwesomeIcon
              icon={faNoteSticky}
              title={entry.note}
              className="ml-2 text-honey text-xs"
            />
          )}
        </p>
        <p className="flex min-w-0 items-center gap-1.5 text-sm text-soft">
          {method && <ColorDot color={method.color} className="size-2.5 @2xl:hidden" />}
          {/* The category goes last: when there is no room, its picture still tells it. */}
          <span className="truncate">
            {repeat && <span className="@2xl:hidden">{repeat} · </span>}
            <span className={clsx(isLate && 'font-semibold text-ember-ink')}>{day}</span>
            <span className={clsx(day && '@max-[22rem]:hidden')}>
              {day && ' · '}
              {category?.name ?? t('groups.noCategory')}
            </span>
          </span>
        </p>
      </div>
      <span className="hidden truncate text-sm text-soft @2xl:block">{repeat}</span>
      <span className="hidden min-w-0 items-center gap-2 text-sm @2xl:flex">
        {method && (
          <>
            <ColorDot color={method.color} />
            <span className="truncate">{method.name}</span>
          </>
        )}
      </span>
      <p className="text-right">
        <Money
          cents={entry.amount}
          className={clsx('font-bold font-display text-lg', entry.estimated && 'text-soft')}
        />
        {entry.estimated && <span className="block text-soft text-xs">{t('entry.estimated')}</span>}
      </p>
    </li>
  );
}
